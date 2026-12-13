const{spawn}=require('child_process');const path=require('path'),fs=require('fs');
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe',PORT=9470;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const p=spawn(CH,['--headless=new','--disable-gpu','--remote-debugging-port='+PORT,'--window-size=1150,880','--user-data-dir='+path.join(__dirname,'results','_rn'+Date.now()),'http://localhost:8765/index.html'],{stdio:'ignore'});
let tab=null;
for(let i=0;i<50;i++){try{tab=await(await fetch(`http://localhost:${PORT}/json`)).json().then(l=>l.find(t=>t.type==='page'&&t.url.includes('index.html')));if(tab)break}catch(e){}await sleep(400)}
const ws=new WebSocket(tab.webSocketDebuggerUrl);let id=0;const P={};const logs=[];
ws.onmessage=e=>{const d=JSON.parse(e.data);if(d.id&&P[d.id]){P[d.id](d);delete P[d.id]}
if(d.method==='Runtime.exceptionThrown')logs.push('EXC '+JSON.stringify(d.params.exceptionDetails).slice(0,500));
if(d.method==='Runtime.consoleAPICalled'&&d.params.type==='error')logs.push('CON '+d.params.args.map(a=>a.value||a.description||'').join(' ').slice(0,300))};
await new Promise(r=>ws.onopen=r);
const send=(m,pr)=>{const i=++id;ws.send(JSON.stringify({id:i,method:m,params:pr}));return new Promise(r=>P[i]=r)};
await send('Page.enable');await send('Runtime.enable');
const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true});if(r.result&&r.result.exceptionDetails)return 'EVERR '+r.result.exceptionDetails.text+' '+(r.result.exceptionDetails.exception&&r.result.exceptionDetails.exception.description||'');return r.result&&r.result.result&&r.result.result.value};
for(let i=0;i<60;i++){if(await ev("typeof goRanch==='function'"))break;await sleep(500)}
await ev("(()=>{const bl=document.getElementById('bootLoader');if(bl)bl.style.display='none';ST.name='測試';ST.nameLocked=1;ST.avatar='bunny';ST.leaves=99999;return 1})()");
await sleep(1500);
await ev("(()=>{closeModal&&closeModal();const m=document.querySelector('.modal,.ov');if(m)m.style.display='none';return 1})()");
await ev("try{goRanch()}catch(e){window.__re=e.message+'|'+e.stack.slice(0,400)}");
await sleep(1500);
console.log('ranchErr:',await ev("window.__re||'(none)'"));
console.log('view:',await ev("document.querySelector('#view')&&document.querySelector('#view').innerText.slice(0,120)"));
const shot=await send('Page.captureScreenshot',{format:'png'});
fs.writeFileSync('tools/results/ranch.png',Buffer.from(shot.result.data,'base64'));
console.log('LOGS:\n'+logs.join('\n'));
p.kill();process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
