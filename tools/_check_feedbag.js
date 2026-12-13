const{spawn}=require('child_process');const path=require('path'),fs=require('fs');
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe',PORT=9476;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const p=spawn(CH,['--headless=new','--disable-gpu','--remote-debugging-port='+PORT,'--window-size=1150,880','--user-data-dir='+path.join(__dirname,'results','_fb'+Date.now()),'http://localhost:8765/index.html'],{stdio:'ignore'});
let tab=null;
for(let i=0;i<80;i++){try{const l=await(await fetch(`http://localhost:${PORT}/json`)).json();tab=l.find(t=>t.type==='page'&&t.url.includes('index'));if(tab)break}catch(e){}await sleep(400)}
const ws=new WebSocket(tab.webSocketDebuggerUrl);let id=0;const P={};const logs=[];
ws.onmessage=e=>{const d=JSON.parse(e.data);if(d.id&&P[d.id]){P[d.id](d);delete P[d.id]}
if(d.method==='Runtime.exceptionThrown')logs.push('EXC '+(d.params.exceptionDetails.exception&&d.params.exceptionDetails.exception.description||'').slice(0,300))};
await new Promise(r=>ws.onopen=r);
const send=(m,pr)=>{const i=++id;ws.send(JSON.stringify({id:i,method:m,params:pr}));return new Promise(r=>P[i]=r)};
await send('Page.enable');await send('Runtime.enable');
const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true});if(r.result&&r.result.exceptionDetails)return 'EVERR '+(r.result.exceptionDetails.exception&&r.result.exceptionDetails.exception.description||r.result.exceptionDetails.text);return r.result&&r.result.result&&r.result.result.value};
for(let i=0;i<60;i++){if(await ev("typeof goRanch==='function'"))break;await sleep(500)}
await ev("(()=>{const bl=document.getElementById('bootLoader');if(bl)bl.style.display='none';ST.name='t';ST.nameLocked=1;ST.avatar='bunny';ST.leaves=99999;return 1})()");
await sleep(1000);await ev("closeModal&&closeModal()");
console.log('袋價:',await ev("JSON.stringify(Object.entries(LIVESTOCK).map(([k,A])=>[k,feedBagPrice(A)]))"));
console.log('開店:',await ev("(()=>{animalShop();return document.querySelectorAll('[data-fbuy]').length})()"),'個飼料袋商品');
console.log('買雞袋:',await ev("(()=>{document.querySelector('[data-fbuy=\"chicken\"]').click();return JSON.stringify(ranchData().bags)})()"));
await sleep(300);
// 領養雞，無玉米無牧草 → 應用飼料袋
console.log('餵袋:',await ev("(()=>{ranchData().pens[0]={a:'chicken',st:'idle',t0:0};penTap(0);return penState(ranchData().pens[0])+' bag='+ranchData().bags.chicken})()"));
// 袋沒了且有牧草 → 用牧草
console.log('餵草:',await ev("(()=>{ranchData().pens[0]={a:'chicken',st:'idle',t0:0};farmData('farm').barn.pasture=3;penTap(0);return penState(ranchData().pens[0])+' grass='+barnHave('pasture')})()"));
const s=await send('Page.captureScreenshot',{format:'png'});
fs.writeFileSync('tools/results/feedshop.png',Buffer.from(s.result.data,'base64'));
console.log('LOGS:',logs.join('|')||'(none)');
p.kill();process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
