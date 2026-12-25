// 驗證：植物速成卷（pct/ripen）＋畜牧藥劑（pct/finish）購買與使用全流程
const{spawn}=require('child_process');const path=require('path');
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe',PORT=9472;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const p=spawn(CH,['--headless=new','--disable-gpu','--remote-debugging-port='+PORT,'--window-size=1150,880','--user-data-dir='+path.join(__dirname,'results','_sc'+Date.now()),'http://localhost:8765/index.html'],{stdio:'ignore'});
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
for(let i=0;i<60;i++){if(await ev("typeof goRanch==='function'&&typeof boostPick==='function'"))break;await sleep(500)}
await ev("(()=>{const bl=document.getElementById('bootLoader');if(bl)bl.style.display='none';ST.name='測試';ST.nameLocked=1;ST.avatar='bunny';ST.leaves=99999;return 1})()");
await sleep(1200);await ev("(()=>{closeModal&&closeModal();return 1})()");
const T=async(name,x)=>{console.log(name.padEnd(24),await ev(x))};

/* ---- 速成卷（農場） ---- */
await T('資料表',`(()=>{const t=['growscroll_s','growscroll_m','growscroll_l'].map(k=>{const b=BST[k];return b?b.n+'/'+b.kind+(b.pct||'')+'/'+b.price+'🍃':'MISSING'});const a=['animalpotion_s','animalpotion_m','animalpotion_l'].map(k=>{const b=APOT[k];return b?b.n+'/'+b.kind+(b.pct||'')+'/'+b.price+'🍃':'MISSING'});return JSON.stringify({t,a})})()`);
await T('種子店列卷+圖',`(()=>{openShop('FARM');const rows=[...document.querySelectorAll('.si')].filter(s=>/速成卷/.test(s.textContent));const imgs=[...document.querySelectorAll('.si img')].filter(i=>/growscroll_[sml]/.test(i.src)).length;return JSON.stringify({rows:rows.length,imgs,buy:[...document.querySelectorAll('[data-fbuy^="boost:growscroll"]')].length})})()`);
await T('買高級卷',`(()=>{const b=document.querySelector('[data-fbuy="boost:growscroll_l"]');if(!b)return 'no btn';b.click();return 'items='+JSON.stringify(Object.keys(ST.items).filter(k=>/growscroll/.test(k)).map(k=>ST.items[k]))})()`);
await sleep(400);
await T('農場種田+澆水',`(()=>{closeModal();const F=farmData();F.seeds.carrot=3;F.water=9;F.lv=5;
Object.assign(F.plots[0],{c:'carrot',t0:null,dur:0,water:false,fert:false});
boostApply(BST.capsule,F.plots[0]);return JSON.stringify({st:plotState(F.plots[0]),left:growLeft(F.plots[0])})})()`);
await T('高級卷→立刻熟',`(()=>{const q=farmData().plots[0];boostApply(BST.growscroll_l,q);return plotState(q)})()`);
await T('中級卷80%',`(()=>{const F=farmData();Object.assign(F.plots[1],{c:'carrot',t0:Date.now(),dur:CROPS.carrot.h*3600e3,water:true});const before=growLeft(F.plots[1]);boostApply(BST.growscroll_m,F.plots[1]);return Math.round(growLeft(F.plots[1])/before*100)+'% left'})()`);

/* ---- 藥劑（牧場） ---- */
await ev("goRanch()");await sleep(800);
await T('動物店藥劑區',`(()=>{closeModal();animalShop();const rows=[...document.querySelectorAll('.si')].filter(s=>/藥劑/.test(s.textContent));const imgs=[...document.querySelectorAll('.si img')].filter(i=>/animalpotion_[sml]/.test(i.src)).length;return JSON.stringify({rows:rows.length,imgs,buy:[...document.querySelectorAll('[data-pbuy]')].length})})()`);
await T('買初級+高級藥',`(()=>{document.querySelector('[data-pbuy="animalpotion_s"]').click();return 1})()`);
await sleep(300);
await T('再買高級',`(()=>{document.querySelector('[data-pbuy="animalpotion_l"]').click();return JSON.stringify({s:ST.items.animalpotion_s,l:ST.items.animalpotion_l})})()`);
await T('領養+餵雞',`(()=>{closeModal();goRanch();const R=ranchData();R.pens[0]={a:'chicken',st:'idle',t0:0};farmData().barn.corn=5;feedPen(0);return penState(R.pens[0])})()`);
await T('點欄→藥劑modal',`(()=>{document.querySelector('[data-pen="0"]').click();const m=document.querySelector('#mbox h2');return m?m.textContent:'NO MODAL'})()`);
await T('初級藥預覽',`(()=>{document.querySelector('[data-apot="animalpotion_s"]').click();const t=document.querySelector('#mbox h2');const prev=document.querySelector('.bprev');return (t?t.textContent:'NO')+' | '+(prev?prev.textContent.trim():'no-prev')})()`);
await T('確認用→剩餘減半',`(()=>{document.querySelector('#apOk').click();const q=ranchData().pens[0];return JSON.stringify({st:penState(q),left:fmtLeft(penLeft(q)),have:ST.items.animalpotion_s})})()`);
await T('高級藥→可收',`(()=>{document.querySelector('[data-pen="0"]').click();document.querySelector('[data-apot="animalpotion_l"]').click();document.querySelector('#apOk').click();const q=ranchData().pens[0];return JSON.stringify({st:penState(q),have:ST.items.animalpotion_l})})()`);
await T('收成',`(()=>{document.querySelector('[data-pen="0"]').click();return JSON.stringify(ranchData().goods)})()`);
console.log('LOGS:');logs.slice(0,8).forEach(l=>console.log(' ',l));console.log('(none)'.repeat(!logs.length));
p.kill();process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
