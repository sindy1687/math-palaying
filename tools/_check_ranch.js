const{spawn}=require('child_process');const path=require('path'),fs=require('fs');
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe',PORT=9471;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const p=spawn(CH,['--headless=new','--disable-gpu','--remote-debugging-port='+PORT,'--window-size=1150,880','--user-data-dir='+path.join(__dirname,'results','_rn'+Date.now()),'http://localhost:8765/index.html'],{stdio:'ignore'});
let tab=null;
for(let i=0;i<50;i++){try{tab=await(await fetch(`http://localhost:${PORT}/json`)).json().then(l=>l.find(t=>t.type==='page'&&t.url.includes('index.html')));if(tab)break}catch(e){}await sleep(400)}
const ws=new WebSocket(tab.webSocketDebuggerUrl);let id=0;const P={};const logs=[];
ws.onmessage=e=>{const d=JSON.parse(e.data);if(d.id&&P[d.id]){P[d.id](d);delete P[d.id]}
if(d.method==='Runtime.exceptionThrown')logs.push('EXC '+(d.params.exceptionDetails.exception&&d.params.exceptionDetails.exception.description||d.params.exceptionDetails.text||'').slice(0,400));
if(d.method==='Runtime.consoleAPICalled'&&d.params.type==='error')logs.push('CON '+d.params.args.map(a=>a.value||a.description||'').join(' ').slice(0,300))};
await new Promise(r=>ws.onopen=r);
const send=(m,pr)=>{const i=++id;ws.send(JSON.stringify({id:i,method:m,params:pr}));return new Promise(r=>P[i]=r)};
await send('Page.enable');await send('Runtime.enable');
const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true});if(r.result&&r.result.exceptionDetails)return 'EVERR '+(r.result.exceptionDetails.exception&&r.result.exceptionDetails.exception.description||r.result.exceptionDetails.text);return r.result&&r.result.result&&r.result.result.value};
for(let i=0;i<60;i++){if(await ev("typeof goRanch==='function'"))break;await sleep(500)}
await ev("(()=>{const bl=document.getElementById('bootLoader');if(bl)bl.style.display='none';ST.name='測試';ST.nameLocked=1;ST.avatar='bunny';ST.leaves=99999;return 1})()");
await sleep(1200);
await ev("(()=>{closeModal&&closeModal();return 1})()");
await ev("goRanch()");await sleep(1000);
const T=async(name,x)=>{console.log(name.padEnd(22),await ev(x))};
await T('點空欄→動物商店',`(()=>{document.querySelector('[data-pen="0"]').click();const m=document.querySelector('#mbox h2'),g=document.querySelector('.animal-shop-grid');return JSON.stringify({title:m&&m.textContent,columns:g&&getComputedStyle(g).gridTemplateColumns.split(/\\s+/).length,cards:document.querySelectorAll('.animal-species-card').length,productionMinutes:Object.fromEntries(Object.entries(LIVESTOCK).map(([k,a])=>[k,a.cd/60000])),chickenInfo:document.querySelector('.animal-species-card .animal-shop-spec:nth-child(2)').textContent.trim()})})()`);
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
await T('手機店面2x2無溢位',`(()=>{const g=document.querySelector('.animal-shop-grid'),m=document.querySelector('#mbox'),cards=[...document.querySelectorAll('.animal-species-card')],bad=[...document.querySelectorAll('.animal-species-card,.animal-shop-spec,.animal-shop-modal .shopgrid')].filter(e=>e.scrollWidth>e.clientWidth).length;return JSON.stringify({columns:getComputedStyle(g).gridTemplateColumns.split(/\\s+/).length,cards:cards.length,overflow:bad,modalOverflow:m.scrollWidth>m.clientWidth,lockedFeedRows:document.querySelectorAll('.animal-shop-feed.locked').length})})()`);
await send('Emulation.clearDeviceMetricsOverride',{});
await T('孵化小雞',`(()=>{const b=document.querySelector('[data-aby="chicken"]');if(!b)return 'no btn';b.click();return ranchData().pens[0].animals[0].stage})()`);
await sleep(300);
await T('幼體不可餵食',`(()=>{farmData('farm').barn.corn=5;const before=barnHave('corn');feedPen(0,0);openRanchPenDetail(0);const feedButtonOnDetail=!!document.querySelector('[data-detail-feed-one]');closeModal();return JSON.stringify({stage:ranchData().pens[0].animals[0].stage,cornUnchanged:before===barnHave('corn'),feedButtonOnDetail})})()`);
await T('幼體成長→成體',`(()=>{const a=ranchData().pens[0].animals[0];a.bornAt=Date.now()-a.growTimeNeeded*1000;drawPens();return a.stage})()`);
await T('開啟雞群詳情',`(()=>{document.querySelector('[data-view-pen="0"]').click();return JSON.stringify({title:document.querySelector('#ranchDetailContent h2').textContent,slots:document.querySelectorAll('.ranch-detail-animal').length})})()`);
await T('詳情加養幼體',`(()=>{document.querySelector('[data-detail-add="0"]').click();return ranchData().pens[0].animals.length})()`);
await T('幼體成長進度',`(()=>{const a=ranchData().pens[0].animals[1];a.bornAt=Date.now()-a.growTimeNeeded*500;drawPens();return document.querySelector('.ranch-detail-animal.growing .ranch-detail-progress i').style.width})()`);
await T('新增到七隻',`(()=>{for(let i=2;i<PEN_CAPACITY;i++)buyBabyAnimal(0);const p=ranchData().pens[0];p.animals.forEach(a=>{a.bornAt=Date.now()-a.growTimeNeeded*1000;checkGrowth(a,p.a)});drawPens();return p.animals.length+'/'+PEN_CAPACITY})()`);
await T('滿欄阻擋購買',`(()=>{const p=ranchData().pens[0],before=ST.leaves;buyBabyAnimal(0);return JSON.stringify({count:p.animals.length,coinsUnchanged:ST.leaves===before,emptySlots:document.querySelectorAll('[data-detail-add="0"]').length})})()`);
await T('詳情更新保留焦點',`(()=>{const b=document.querySelector('[data-detail-feed="0"]');b.focus();drawPens();return document.activeElement&&document.activeElement.dataset.detailFeed})()`);
await T('單隻餵食',`(()=>{const p=ranchData().pens[0];document.querySelector('[data-detail-feed-one="0"]').click();const fed=p.animals[0].fed;p.animals[0].fed=false;p.animals[0].fedAt=0;p.animals[0].hungrySince=Date.now();drawPens();return fed})()`);
await T('缺料優先餵待最久',`(()=>{const p=ranchData().pens[0];CROPLANDS.forEach(l=>{const f=farmData(l);['corn','millet','rice','pasture'].forEach(k=>f.barn[k]=0)});farmData('farm').barn.corn=3;ranchData().bags.chicken=0;p.animals.forEach((a,i)=>{a.fed=false;a.fedAt=0;a.hungrySince=Date.now()-(i+1)*60000});feedPen(0);const fedIndexes=p.animals.map((a,i)=>a.fed?i:-1).filter(i=>i>=0),message=document.querySelector('#toast').textContent;p.animals.forEach(a=>{a.fed=false;a.fedAt=0;a.hungrySince=Date.now()});farmData('farm').barn.corn=20;drawPens();return JSON.stringify({fedIndexes,message})})()`);
await T('整欄餵食',`(()=>{farmData('farm').barn.corn=20;document.querySelector('[data-detail-feed="0"]').click();return ranchData().pens[0].animals.filter(a=>a.fed).length+'/'+PEN_CAPACITY})()`);
await T('生產進度條',`(()=>{const a=ranchData().pens[0].animals[0];a.fedAt=Date.now()-LIVESTOCK.chicken.cd/2;drawPens();return document.querySelector('.ranch-detail-animal.producing .ranch-detail-progress i').style.width})()`);
await T('整欄收成',`(()=>{const p=ranchData().pens[0];p.animals.forEach(a=>a.fedAt=Date.now()-LIVESTOCK.chicken.cd-100);drawPens();document.querySelector('[data-detail-collect="0"]').click();return JSON.stringify({eggs:ranchData().goods.egg,ready:p.animals.filter(a=>a.fed).length})})()`);
await T('舊存檔遷移',`(()=>{ranchData().pens[1]={a:'sheep',st:'making',t0:Date.now()};const a=ranchData().pens[1].animals[0];return JSON.stringify({stage:a.stage,fed:a.fed})})()`);
await T('產物袋',`(()=>{goodsBag();const m=document.querySelector('#mbox h2');return m?m.textContent:'NO MODAL'})()`);
await ev("closeModal();drawPens()");
const shot=await send('Page.captureScreenshot',{format:'png'});
fs.writeFileSync('tools/results/ranch2.png',Buffer.from(shot.result.data,'base64'));
console.log('LOGS:\n'+(logs.join('\n')||'(none)'));
p.kill();process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
