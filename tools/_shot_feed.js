const{spawn}=require('child_process');const path=require('path'),fs=require('fs');
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe',PORT=9475;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const p=spawn(CH,['--headless=new','--disable-gpu','--remote-debugging-port='+PORT,'--window-size=1150,880','--user-data-dir='+path.join(__dirname,'results','_fd'+Date.now()),'http://localhost:8765/index.html'],{stdio:'ignore'});
let tab=null;
for(let i=0;i<80;i++){try{const l=await(await fetch(`http://localhost:${PORT}/json`)).json();tab=l.find(t=>t.type==='page'&&t.url.includes('index'));if(tab)break}catch(e){}await sleep(400)}
const ws=new WebSocket(tab.webSocketDebuggerUrl);let id=0;const P={};
ws.onmessage=e=>{const d=JSON.parse(e.data);if(d.id&&P[d.id]){P[d.id](d);delete P[d.id]}};
await new Promise(r=>ws.onopen=r);
const send=(m,pr)=>{const i=++id;ws.send(JSON.stringify({id:i,method:m,params:pr}));return new Promise(r=>P[i]=r)};
await send('Page.enable');await send('Runtime.enable');
const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true});return r.result&&r.result.result&&r.result.result.value};
for(let i=0;i<60;i++){if(await ev("typeof goRanch==='function'"))break;await sleep(500)}
await ev("(()=>{const bl=document.getElementById('bootLoader');if(bl)bl.style.display='none';ST.name='t';ST.nameLocked=1;ST.avatar='bunny';ST.leaves=99999;return 1})()");
await sleep(1200);await ev("closeModal&&closeModal()");
await ev("(()=>{goRanch();const R=ranchData();R.pens[0]={a:'chicken',st:'making',t0:Date.now()};R.pens[1]={a:'sheep',st:'making',t0:Date.now()};R.pens[2]={a:'pig',st:'idle',t0:0};R.pens[3]={a:'cow',st:'making',t0:Date.now()};drawPens();return 1})()");
await sleep(1200);
const s1=await send('Page.captureScreenshot',{format:'png'});
fs.writeFileSync('tools/results/ranch-feed.png',Buffer.from(s1.result.data,'base64'));
await ev("animalShop()");await sleep(800);
const s2=await send('Page.captureScreenshot',{format:'png'});
fs.writeFileSync('tools/results/ranch-feedshop.png',Buffer.from(s2.result.data,'base64'));
console.log('ok');p.kill();process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
