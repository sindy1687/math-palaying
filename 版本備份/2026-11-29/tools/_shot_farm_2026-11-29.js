const { spawn } = require('child_process');
const path = require('path'); const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9372', '--window-size=1100,900', '--user-data-dir=' + path.join(__dirname, 'results', '_shot' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 120; i++) { try { tabs = await (await fetch('http://127.0.0.1:9372/json')).json(); if (tabs && tabs.length) break; } catch (e) {} await sleep(500); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); return r.result.result && r.result.result.value; };
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4000);
  await ev(`(function(){ST.avatar='bear';ST.name='小測';ST.grade=4;ST.lbCode='K7QM-3XPA';ST.nameLocked=1;ST.leaves=99999;const F=farmData();F.tut=4;F.plots[0]={c:'carrot',t0:Date.now()-60000,dur:3600000,water:true,fert:false};F.plots[1]={c:'tomato',t0:Date.now()-500000,dur:3600000,water:true,fert:false};save();goFarm();document.getElementById('mbox').classList.add('hidden');return 'ok'})()`);
  await sleep(1500);
  console.log(await ev(`JSON.stringify([...document.querySelectorAll('.fcard')].map(c=>{const i=c.querySelector('img'),b=c.querySelector('b'),p=c.querySelector('.farm-stage-picture');const ir=i?i.getBoundingClientRect():null,br=b.getBoundingClientRect(),pr=p.getBoundingClientRect();return {n:b.textContent,img:ir?[Math.round(ir.width),Math.round(ir.height),Math.round(ir.bottom)]:null,pic:[Math.round(pr.height),Math.round(pr.bottom)],lbl:[Math.round(br.top),Math.round(br.height)],cardH:Math.round(c.getBoundingClientRect().height)}}))`));
  console.log(await ev(`(function(){const i=document.querySelectorAll('.fcard img')[4];const cs=getComputedStyle(i);return JSON.stringify({h:cs.height,mh:cs.maxHeight,mw:cs.maxWidth,cls:i.className,style:i.getAttribute('style')})})()`));
  await ev(`document.querySelector('[data-fstep="3"]').click()`);
  await sleep(400);
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(__dirname, 'results', '_farm_tut.png'), Buffer.from(shot.result.data, 'base64'));
  ws.close(); p.kill(); console.log('saved'); process.exit(0);
})();
