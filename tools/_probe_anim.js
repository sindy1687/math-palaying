const{spawn}=require('child_process');const path=require('path'),fs=require('fs');
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe',PORT=9478;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const p=spawn(CH,['--headless=new','--remote-debugging-port='+PORT,'--window-size=1150,880','--user-data-dir='+path.join(__dirname,'results','_an'+Date.now()),'http://localhost:8765/index.html'],{stdio:'ignore'});
let tab=null;
for(let i=0;i<80;i++){try{const l=await(await fetch(`http://localhost:${PORT}/json`)).json();tab=l.find(t=>t.type==='page'&&t.url.includes('index'));if(tab)break}catch(e){}await sleep(400)}
const ws=new WebSocket(tab.webSocketDebuggerUrl);let id=0;const P={};const logs=[];
ws.onmessage=e=>{const d=JSON.parse(e.data);if(d.id&&P[d.id]){P[d.id](d);delete P[d.id]}
if(d.method==='Runtime.exceptionThrown')logs.push('EXC '+(d.params.exceptionDetails.exception&&d.params.exceptionDetails.exception.description||d.params.exceptionDetails.text||'').slice(0,300))};
await new Promise(r=>ws.onopen=r);
const send=(m,pr)=>{const i=++id;ws.send(JSON.stringify({id:i,method:m,params:pr}));return new Promise(r=>P[i]=r)};
await send('Page.enable');await send('Runtime.enable');
const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true});if(r.result&&r.result.exceptionDetails)return 'EVERR '+(r.result.exceptionDetails.exception&&r.result.exceptionDetails.exception.description||r.result.exceptionDetails.text);return r.result&&r.result.result&&r.result.result.value};
for(let i=0;i<60;i++){if(await ev("typeof goWorld==='function'"))break;await sleep(500)}
await ev("(()=>{const bl=document.getElementById('bootLoader');if(bl)bl.style.display='none';ST.name='t';ST.nameLocked=1;ST.avatar='bunny';return 1})()");
await sleep(1500);await ev("closeModal&&closeModal()");
console.log('glade-fx:',await ev("document.querySelectorAll('.glade-fx *').length"));
console.log('glade-leaf:',await ev("document.querySelectorAll('.glade-leaf').length"));
console.log('vil-sway/anim markers:',await ev("document.querySelectorAll('.vm-art,.vil-anim,[class*=sway],[class*=spin],[class*=ripple],[class*=glow],[class*=paw],[class*=arch],[class*=star]').length"));
console.log('anim computed sample:',await ev("(()=>{const e=document.querySelector('.glade-leaf');return e?getComputedStyle(e).animationName:'none'})()"));
console.log('mbx-layer:',await ev("document.querySelectorAll('.mbx-layer').length"));
console.log('LOGS:',logs.join('|')||'(none)');
p.kill();process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
