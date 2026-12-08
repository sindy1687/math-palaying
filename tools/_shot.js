// CDP screenshot tool: node tools/_shot.js <outname> <evalJs> [width] [height] [waitMs]
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9333;
const URL = 'http://localhost:8765/index.html';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const out = process.argv[2] || 'shot', evalJs = process.argv[3] || '';
  const W = +(process.argv[4] || 1400), H = +(process.argv[5] || 900), WAIT = +(process.argv[6] || 3500);
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--user-data-dir=${path.join(os.tmpdir(), 'shot-chrome-' + Date.now())}`, `--remote-debugging-port=${PORT}`, `--window-size=${W},${H}`, 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) { } await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  try {
    await send('Page.enable'); await send('Page.navigate', { url: URL }); await sleep(WAIT);
    if (evalJs) { const res = await ev(evalJs); if (res && res !== true) console.log('EVAL:', String(res).slice(0, 500)); await sleep(1200); }
    const clip = process.env.CLIP ? JSON.parse(process.env.CLIP) : null;
    const shot = await send('Page.captureScreenshot', clip ? { format: 'png', clip: { x: clip[0], y: clip[1], width: clip[2], height: clip[3], scale: clip[4] || 2 } } : { format: 'png' });
    fs.mkdirSync(path.join(__dirname, 'results'), { recursive: true });
    fs.writeFileSync(path.join(__dirname, 'results', out + '.png'), Buffer.from(shot.result.data, 'base64'));
    console.log('saved', out + '.png');
  } catch (e) { console.log('ERR', e.message); }
  ws.close(); p.kill(); process.exit(0);
})();
