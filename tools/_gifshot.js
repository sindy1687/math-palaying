const{spawn}=require('child_process');const path=require('path');
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe',PORT=9485;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const f=process.argv[2],out=process.argv[3];
const p=spawn(CH,['--headless=new','--disable-gpu','--remote-debugging-port='+PORT,'--user-data-dir='+path.join(__dirname,'results','_gx'+Date.now()),'about:blank'],{stdio:'ignore'});
let tab=null;
for(let i=0;i<50;i++){try{tab=await(await fetch(`http://localhost:${PORT}/json`)).json().then(l=>l.find(t=>t.type==='page'));if(tab)break}catch(e){}await sleep(300)}
const ws=new WebSocket(tab.webSocketDebuggerUrl);let id=0;const P={};
ws.onmessage=e=>{const d=JSON.parse(e.data);if(d.id&&P[d.id]){P[d.id](d);delete P[d.id]}};
await new Promise(r=>ws.onopen=r);
const send=(m,pr)=>{const i=++id;ws.send(JSON.stringify({id:i,method:m,params:pr}));return new Promise(r=>P[i]=r)};
await send('Runtime.enable');
const r=await send('Runtime.evaluate',{expression:`new Promise(res=>{const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=640;c.height=360;c.getContext('2d').drawImage(i,0,0);res(c.toDataURL('image/png'))};i.onerror=()=>res('ERR');i.src='http://localhost:8765/${f}'})`,awaitPromise:true,returnByValue:true});
const d=r.result.result.value;if(d==='ERR'){console.log('decode fail');process.exit(1)}
require('fs').writeFileSync(path.join(__dirname,'results',out),Buffer.from(d.split(',')[1],'base64'));console.log('ok',out);
p.kill();process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
