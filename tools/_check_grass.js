const{spawn}=require('child_process');const path=require('path'),fs=require('fs');
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe',PORT=9474;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const p=spawn(CH,['--headless=new','--disable-gpu','--remote-debugging-port='+PORT,'--window-size=1150,880','--user-data-dir='+path.join(__dirname,'results','_gr'+Date.now()),'http://localhost:8765/index.html'],{stdio:'ignore'});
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
await sleep(1000);
await ev("closeModal&&closeModal()");
console.log('CROPS.pasture:',await ev("JSON.stringify(CROPS.pasture)"));
// 領養雞，只有牧草沒有玉米 → 餵食應自動用牧草
await ev("(()=>{goRanch();const R=ranchData();R.pens[0]={a:'chicken',st:'idle',t0:0};farmData('farm').barn.corn=0;farmData('farm').barn.pasture=5;drawPens();return 1})()");
await sleep(400);
await ev("penTap(0)");
await sleep(300);
console.log('餵牧草後狀態:',await ev("penState(ranchData().pens[0])"),'牧草剩:',await ev("barnHave('pasture')"));
// 專用飼料充足時用專用
await ev("(()=>{ranchData().pens[0].st='idle';ranchData().pens[0].t0=0;farmData('farm').barn.corn=3;penTap(0);return 1})()");
console.log('有玉米時狀態:',await ev("penState(ranchData().pens[0])"),'玉米剩:',await ev("barnHave('corn')"),'牧草剩:',await ev("barnHave('pasture')"));
// 牧草階段圖存在
console.log('草圖:',await ev("fetch('assets/crop-pasture-ripe.webp').then(r=>r.status)"));
console.log('牛棚:',await ev("fetch('assets/ranch/pen-barn.webp').then(r=>r.status)"));
const shot=await send('Page.captureScreenshot',{format:'png'});
fs.writeFileSync('tools/results/grass.png',Buffer.from(shot.result.data,'base64'));
console.log('LOGS:',logs.join('|')||'(none)');
p.kill();process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
