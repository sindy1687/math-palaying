const{spawn}=require('child_process');const path=require('path');
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe',PORT=9483;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const p=spawn(CH,['--headless=new','--disable-gpu','--remote-debugging-port='+PORT,'--window-size=800,600','--user-data-dir='+path.join(__dirname,'results','_gc'+Date.now()),'about:blank'],{stdio:'ignore'});
let tab=null;
for(let i=0;i<50;i++){try{tab=await(await fetch(`http://localhost:${PORT}/json`)).json().then(l=>l.find(t=>t.type==='page'));if(tab)break}catch(e){}await sleep(300)}
const ws=new WebSocket(tab.webSocketDebuggerUrl);let id=0;const P={};
ws.onmessage=e=>{const d=JSON.parse(e.data);if(d.id&&P[d.id]){P[d.id](d);delete P[d.id]}};
await new Promise(r=>ws.onopen=r);
const send=(m,pr)=>{const i=++id;ws.send(JSON.stringify({id:i,method:m,params:pr}));return new Promise(r=>P[i]=r)};
await send('Runtime.enable');
for(const f of process.argv.slice(2)){
const r=await send('Runtime.evaluate',{expression:`new Promise(res=>{const i=new Image();i.onload=()=>res('OK '+i.naturalWidth+'x'+i.naturalHeight);i.onerror=e=>res('ERR');i.src='http://localhost:8765/${f}';setTimeout(()=>res('TIMEOUT'),8000)})`,awaitPromise:true,returnByValue:true});
console.log(f.slice(-30),r.result.result.value)}
p.kill();process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
