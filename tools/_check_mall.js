const{spawn}=require('child_process');const path=require('path'),fs=require('fs');
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe',PORT=9479;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const p=spawn(CH,['--headless=new','--remote-debugging-port='+PORT,'--window-size=1150,880','--user-data-dir='+path.join(__dirname,'results','_ml'+Date.now()),'http://localhost:8765/index.html'],{stdio:'ignore'});
let tab=null;
for(let i=0;i<80;i++){try{const l=await(await fetch(`http://localhost:${PORT}/json`)).json();tab=l.find(t=>t.type==='page'&&t.url.includes('index'));if(tab)break}catch(e){}await sleep(400)}
const ws=new WebSocket(tab.webSocketDebuggerUrl);let id=0;const P={};const logs=[];
ws.onmessage=e=>{const d=JSON.parse(e.data);if(d.id&&P[d.id]){P[d.id](d);delete P[d.id]}
if(d.method==='Runtime.exceptionThrown')logs.push('EXC '+(d.params.exceptionDetails.exception&&d.params.exceptionDetails.exception.description||'').slice(0,300))};
await new Promise(r=>ws.onopen=r);
const send=(m,pr)=>{const i=++id;ws.send(JSON.stringify({id:i,method:m,params:pr}));return new Promise(r=>P[i]=r)};
await send('Page.enable');await send('Runtime.enable');
const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true});if(r.result&&r.result.exceptionDetails)return 'EVERR '+(r.result.exceptionDetails.exception&&r.result.exceptionDetails.exception.description||r.result.exceptionDetails.text);return r.result&&r.result.result&&r.result.result.value};
for(let i=0;i<60;i++){if(await ev("typeof goWorld==='function'"))break;await sleep(500)}
await ev("(()=>{const bl=document.getElementById('bootLoader');if(bl)bl.style.display='none';ST.name='t';ST.nameLocked=1;ST.avatar='bunny';ST.leaves=9999;return 1})()");
await sleep(1500);await ev("closeModal&&closeModal()");
await ev(`(()=>{const b=document.getElementById('hs-mall');if(!b)return 'NO MARKER';b.dispatchEvent(new MouseEvent('click',{bubbles:true}));return 1})()`);
await sleep(600);
console.log('二次:',await ev("(()=>{closeModal();openShop('I');return document.querySelector('#mbox h2')?document.querySelector('#mbox h2').textContent:'no modal'})()"));
const s=await send('Page.captureScreenshot',{format:'png'});
fs.writeFileSync('tools/results/mall.png',Buffer.from(s.result.data,'base64'));
console.log('LOGS:',logs.join('|')||'(none)');
p.kill();process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
