const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9473;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async()=>{
  const p = spawn(CH, ['--headless=new','--disable-gpu','--remote-debugging-port='+PORT,'--window-size=1150,880','--user-data-dir='+path.join(__dirname,'results','_fd'+Date.now()),'http://localhost:8765/index.html'], {stdio:'ignore'});
  let tab=null;
  for(let i=0;i<50;i++){try{tab=await(await fetch(`http://localhost:${PORT}/json`)).json().then(l=>l.find(t=>t.type==='page'&&t.url.includes('index.html')));if(tab)break}catch(e){}await sleep(400)}
  const ws=new WebSocket(tab.webSocketDebuggerUrl);let id=0;const P={};
  ws.onmessage=e=>{const d=JSON.parse(e.data);if(P[d.id]){P[d.id](d);delete P[d.id]}};
  await new Promise(r=>ws.onopen=r);
  const send=(m,pr)=>{const i=++id;ws.send(JSON.stringify({id:i,method:m,params:pr}));return new Promise(r=>P[i]=r)};
  await send('Page.enable');
  const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true});return r.result&&r.result.value};
  for(let i=0;i<60;i++){if(await ev("typeof goShop==='function'"))break;await sleep(500)}
  await ev("(()=>{const bl=document.getElementById('bootLoader');if(bl)bl.style.display='none';ST.name='測試';ST.nameLocked=1;ST.avatar='hedgehog';ST.leaves=99999;farmData('farm').barn.carrot=8;const S=shopData();S.name='橡果雜貨舖';shopPut('crop','carrot',3);goShop();return 'ok'})()");
  await sleep(2600); await ev("goShop()"); await sleep(800);
  // 把 t0 撥回過去 46 分鐘 → 下一次 tick 全賣完（3 根 ×15分），觸發淡出
  await ev("(()=>{const S=shopData();S.slots[0].t0=Date.now()-46*60e3;return S.slots[0].t0})()");
  await sleep(1400); // tick 跑完、淡出動畫中
  const shot=await send('Page.captureScreenshot',{format:'png'});
  fs.writeFileSync('tools/results/shop-fade.png',Buffer.from(shot.result.data,'base64'));
  await sleep(1000);
  const shot2=await send('Page.captureScreenshot',{format:'png'});
  fs.writeFileSync('tools/results/shop-after.png',Buffer.from(shot2.result.data,'base64'));
  const st=await ev("JSON.stringify({slots:shopData().slots.length,leaves:ST.leaves,xp:shopData().xp})");
  console.log('ok',st);p.kill();process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
