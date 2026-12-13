const{spawn}=require('child_process');const path=require('path');
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe',PORT=9475;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const p=spawn(CH,['--headless=new','--disable-gpu','--remote-debugging-port='+PORT,'--window-size=1150,880','--user-data-dir='+path.join(__dirname,'results','_sb'+Date.now()),'http://localhost:8765/index.html'],{stdio:'ignore'});
let tab=null;
for(let i=0;i<50;i++){try{tab=await(await fetch(`http://localhost:${PORT}/json`)).json().then(l=>l.find(t=>t.type==='page'&&t.url.includes('index.html')));if(tab)break}catch(e){}await sleep(400)}
const ws=new WebSocket(tab.webSocketDebuggerUrl);let id=0;const P={};
ws.onmessage=e=>{const d=JSON.parse(e.data);if(d.id&&P[d.id]){P[d.id](d);delete P[d.id]}};
await new Promise(r=>ws.onopen=r);
const send=(m,pr)=>{const i=++id;ws.send(JSON.stringify({id:i,method:m,params:pr}));return new Promise(r=>P[i]=r)};
await send('Page.enable');
const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true});return r.result&&r.result.result&&r.result.result.value};
for(let i=0;i<60;i++){if(await ev("typeof goGuild==='function'"))break;await sleep(500)}
console.log('空adv測試:',await ev("(()=>{const bl=document.getElementById('bootLoader');if(bl)bl.style.display='none';ST.name='測試';ST.nameLocked=1;ST.avatar='bunny';ST.adv={};const A=advData();goGuild();return JSON.stringify({lv:A.lv,hp:advStats(A.lv).hp})})()"));
await sleep(600);await ev("(()=>{closeModal();advFight('wolf');for(let i=0;i<2;i++)battleHit(1);return 1})()");await sleep(1200);
const r=await send('Page.captureScreenshot',{format:'png'});
require('fs').writeFileSync(path.join(__dirname,'results','battle_bg.png'),Buffer.from(r.result.data,'base64'));
p.kill();process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
