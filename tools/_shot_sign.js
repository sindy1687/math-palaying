const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9471;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async()=>{
  const p = spawn(CH, ['--headless=new','--disable-gpu','--remote-debugging-port='+PORT,'--window-size=1150,880','--user-data-dir='+path.join(__dirname,'results','_sg'+Date.now()),'http://localhost:8765/index.html'], {stdio:'ignore'});
  let tab=null;
  for(let i=0;i<50;i++){try{tab=await(await fetch(`http://localhost:${PORT}/json`)).json().then(l=>l.find(t=>t.type==='page'&&t.url.includes('index.html')));if(tab)break}catch(e){}await sleep(400)}
  const ws=new WebSocket(tab.webSocketDebuggerUrl);let id=0;const P={};
  ws.onmessage=e=>{const d=JSON.parse(e.data);if(P[d.id]){P[d.id](d);delete P[d.id]}};
  await new Promise(r=>ws.onopen=r);
  const send=(m,pr)=>{const i=++id;ws.send(JSON.stringify({id:i,method:m,params:pr}));return new Promise(r=>P[i]=r)};
  await send('Page.enable');
  const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true});return r.result&&r.result.value};
  for(let i=0;i<60;i++){if(await ev("typeof goShop==='function'"))break;await sleep(500)}
  await ev("(()=>{const bl=document.getElementById('bootLoader');if(bl)bl.style.display='none';ST.name='測試';ST.nameLocked=1;ST.avatar='hedgehog';ST.leaves=99999;const S=shopData();S.name='橡果雜貨舖';goShop();return 'ok'})()");
  await sleep(2500); await ev("goShop()"); await sleep(600);
  await ev("(()=>{const b=document.querySelector('.shbanner');if(b)b.style.width='460px';return 'ok'})()");
  await sleep(400);
  const shot=await send('Page.captureScreenshot',{format:'png'});
  fs.writeFileSync('tools/results/shop-sign.png',Buffer.from(shot.result.data,'base64'));
  console.log('ok');p.kill();process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
