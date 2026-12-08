const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--window-size=1280,860', '--remote-debugging-port=9374', '--user-data-dir=' + path.join(__dirname, 'results', '_p4' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9374/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); return r.result.result.value; };
  const clipShot = async (sel, pad, scale, name) => {
    const c = JSON.parse(await ev(`(function(){const r=document.querySelector('${sel}').getBoundingClientRect();return JSON.stringify({x:r.x-${pad},y:r.y-${pad},w:r.width+${pad * 2},h:r.height+${pad * 2}})})()`));
    const r = await send('Page.captureScreenshot', { format: 'png', clip: { x: c.x, y: c.y, width: c.w, height: c.h, scale } });
    fs.writeFileSync(path.join(__dirname, 'results', name), Buffer.from(r.result.data, 'base64'));
  };
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(3500);
  for (const [ava, tag] of [['octo', 'oct'], ['bear', 'bear']]) {
    await ev(`(function(){ST.avatar='${ava}';ST.name='小測';ST.grade=4;ST.lbCode='K7QM-3XPA';ST.nameLocked=1;save();hud();goFarm();document.getElementById('mbox').classList.add('hidden');return 1})()`);
    await sleep(1800);
    for (const [v, w, b, x] of [['d', 54, -8, 0], ['e', 52, -6, 14]]) {
      await ev(`(function(){const im=document.querySelector('.pk-fme');im.style.width='${w}px';im.style.bottom='${b}px';im.style.left='calc(50% + ${x}px)';return 1})()`);
      await sleep(700);
      await clipShot('.mepack', 40, 3, `pk4_${tag}_${v}.png`);
    }
  }
  ws.close(); p.kill(); process.exit(0);
})();
