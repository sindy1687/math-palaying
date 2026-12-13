const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9469;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async()=>{
  const p = spawn(CH, ['--headless=new','--disable-gpu','--remote-debugging-port='+PORT,'--window-size=1400,760','--user-data-dir='+path.join(__dirname,'results','_v2'+Date.now()),'http://localhost:8765/index.html'], {stdio:'ignore'});
  let tab=null;
  for(let i=0;i<50;i++){try{tab=await(await fetch(`http://localhost:${PORT}/json`)).json().then(l=>l.find(t=>t.type==='page'&&t.url.includes('index.html')));if(tab)break}catch(e){}await sleep(400)}
  const ws=new WebSocket(tab.webSocketDebuggerUrl);let id=0;const P={};
  ws.onmessage=e=>{const d=JSON.parse(e.data);if(P[d.id]){P[d.id](d);delete P[d.id]}};
  await new Promise(r=>ws.onopen=r);
  const send=(m,pr)=>{const i=++id;ws.send(JSON.stringify({id:i,method:m,params:pr}));return new Promise(r=>P[i]=r)};
  const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true});return r.result&&r.result.value};
  for(let i=0;i<60;i++){if(await ev("typeof goHome==='function'"))break;await sleep(500)}
  await ev("(()=>{const bl=document.getElementById('bootLoader');if(bl)bl.style.display='none';ST.name='測試';ST.nameLocked=1;ST.avatar='bunny';goHome();return 'ok'})()");
  await sleep(2000);
  console.log(await ev("JSON.stringify({store:!!document.getElementById('hs-store'),rect:document.getElementById('hs-store')?document.getElementById('hs-store').getBoundingClientRect().toJSON():null})"));
  const shot=await send('Page.captureScreenshot',{format:'png'});
  fs.writeFileSync('tools/results/village-store.png',Buffer.from(shot.result.data,'base64'));
  console.log('ok');p.kill();process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
