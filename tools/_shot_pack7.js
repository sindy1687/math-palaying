const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--window-size=1280,860', '--remote-debugging-port=9377', '--user-data-dir=' + path.join(__dirname, 'results', '_p7' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9377/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); return r.result.result.value; };
  const clipShot = async (sel, pad, scale, name) => {
    const c = JSON.parse(await ev(`(function(){const el=document.querySelector('${sel}');if(!el)return 'NONE';const r=el.getBoundingClientRect();return JSON.stringify({x:r.x-${pad},y:r.y-${pad},w:r.width+${pad * 2},h:r.height+${pad * 2}})})()`));
    if (c === 'NONE' || c === undefined) { console.log(name, 'no element'); return; }
    const r = await send('Page.captureScreenshot', { format: 'png', clip: { x: c.x, y: c.y, width: c.w, height: c.h, scale } });
    fs.writeFileSync(path.join(__dirname, 'results', name), Buffer.from(r.result.data, 'base64'));
  };
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(3500);
  for (const [ava, tag] of [['octo', 'oct'], ['bear', 'bear']]) {
    await ev(`(function(){ST.avatar='${ava}';ST.name='小測';ST.grade=4;ST.lbCode='K7QM-3XPA';ST.nameLocked=1;save();hud();goHouse();setTimeout(()=>{furnMirror({},{},{},{},0,0)},400);return 1})()`);
    await sleep(2400);
    await clipShot('#mbox .mepack', 26, 2, `pk7_${tag}_mir.png`);
    await clipShot('#meAvatar', 12, 4, `pk7_${tag}_av.png`);
    await ev(`closeModal()`); await sleep(300);
  }
  ws.close(); p.kill(); process.exit(0);
})();
