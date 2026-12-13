// 截讀取畫面（bootLoader）驗證動物奔跑新圖。連截 N 次（localStorage 輪替動物）
// node tools/_shot_boot.js [次數]
const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9473;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const N = +process.argv[2] || 3;
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=' + PORT, '--window-size=900,600', '--user-data-dir=' + path.join(__dirname, 'results', '_bs' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 50; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break } catch (e) { } await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const P = {};
  ws.onmessage = e => { const d = JSON.parse(e.data); if (d.id && P[d.id]) { P[d.id](d); delete P[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; P[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })) });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC'; return r.result.result.value; };
  await send('Page.enable');
  for (let i = 1; i <= N; i++) {
    await send('Page.navigate', { url: 'http://localhost:8765/index.html' });
    await sleep(1600);
    console.log('animal:', await ev(`(document.querySelector('#bootLoader .bl-strip img')||{}).src`));
    const s = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(`tools/results/boot_${i}.png`, Buffer.from(s.result.data, 'base64'));
    console.log('shot', i);
  }
  p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1) });
