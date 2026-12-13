const{spawn}=require('child_process');const path=require('path');
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe',PORT=9472;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const p=spawn(CH,['--headless=new','--disable-gpu','--remote-debugging-port='+PORT,'--user-data-dir='+path.join(__dirname,'results','_pr'+Date.now()),'http://localhost:8765/index.html'],{stdio:'ignore'});
let tab=null;
for(let i=0;i<50;i++){try{tab=await(await fetch(`http://localhost:${PORT}/json`)).json().then(l=>l.find(t=>t.type==='page'));if(tab)break}catch(e){}await sleep(400)}
const ws=new WebSocket(tab.webSocketDebuggerUrl);let id=0;const P={};
ws.onmessage=e=>{const d=JSON.parse(e.data);if(d.id&&P[d.id]){P[d.id](d);delete P[d.id]}};
await new Promise(r=>ws.onopen=r);
const send=(m,pr)=>{const i=++id;ws.send(JSON.stringify({id:i,method:m,params:pr}));return new Promise(r=>P[i]=r)};
await send('Runtime.enable');
const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true});if(r.result&&r.result.exceptionDetails)return 'EVERR '+(r.result.exceptionDetails.exception&&r.result.exceptionDetails.exception.description||r.result.exceptionDetails.text);return r.result&&r.result.result&&r.result.result.value};
for(let i=0;i<60;i++){if(await ev("typeof goRanch==='function'"))break;await sleep(500)}
console.log('CROPS keys:',await ev("typeof CROPS+' | '+Object.keys(CROPS).length"));
console.log('CROPS.corn:',await ev("JSON.stringify(CROPS.corn)"));
console.log('LIVESTOCK.chicken:',await ev("JSON.stringify(LIVESTOCK.chicken)"));
console.log('GOODS:',await ev("typeof GOODS+' '+Object.keys(GOODS).join(',')"));
console.log('animalShop call:',await ev("try{animalShop();'ok'}catch(e){'ERR '+e.stack.slice(0,300)}"));
p.kill();process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
