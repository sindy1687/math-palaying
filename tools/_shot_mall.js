const{spawn}=require('child_process');const path=require('path'),fs=require('fs');
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe',PORT=9480;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const p=spawn(CH,['--headless=new','--remote-debugging-port='+PORT,'--window-size=1150,880','--user-data-dir='+path.join(__dirname,'results','_ms'+Date.now()),'http://localhost:8765/index.html'],{stdio:'ignore'});
let tab=null;
for(let i=0;i<80;i++){try{const l=await(await fetch(`http://localhost:${PORT}/json`)).json();tab=l.find(t=>t.type==='page'&&t.url.includes('index'));if(tab)break}catch(e){}await sleep(400)}
const ws=new WebSocket(tab.webSocketDebuggerUrl);let id=0;const P={};
ws.onmessage=e=>{const d=JSON.parse(e.data);if(d.id&&P[d.id]){P[d.id](d);delete P[d.id]}};
await new Promise(r=>ws.onopen=r);
const send=(m,pr)=>{const i=++id;ws.send(JSON.stringify({id:i,method:m,params:pr}));return new Promise(r=>P[i]=r)};
await send('Page.enable');await send('Runtime.enable');
const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true});return r.result&&r.result.result&&r.result.result.value};
for(let i=0;i<60;i++){if(await ev("typeof openShop==='function'"))break;await sleep(500)}
await ev("(()=>{const bl=document.getElementById('bootLoader');if(bl)bl.style.display='none';ST.name='t';ST.nameLocked=1;ST.avatar='bunny';ST.leaves=3150;return 1})()");
await sleep(1200);await ev("closeModal&&closeModal()");await sleep(300);
await ev("openShop('I')");await sleep(800);
const s=await send('Page.captureScreenshot',{format:'png'});
fs.writeFileSync('tools/results/itemshop.png',Buffer.from(s.result.data,'base64'));
console.log('ok');p.kill();process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
