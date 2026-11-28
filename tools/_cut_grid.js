/* 等分格線裁切（不去背、保留 alpha）：node tools/_cut_grid.js <來源圖> <欄> <列> <輸出資料夾> <名稱json陣列>
   適合格子內物件分成多個不相連元件的素材（_slice_sheet.js 的連通元件法會漏）。 */
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os'), { pathToFileURL } = require('url');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9400 + (Date.now() % 400 | 0);
const ROOT = path.resolve(__dirname, '..');
const [, , SRCP, COLS_, ROWS_, OUTDIR = 'assets', NAMES_J = '[]'] = process.argv, COLS = +COLS_, ROWS = +ROWS_;
const SRC = pathToFileURL(path.resolve(SRCP)).href;
const OUT = path.resolve(ROOT, OUTDIR);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NAMES = JSON.parse(NAMES_J);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--allow-file-access-from-files', `--user-data-dir=${os.tmpdir()}/cut-chrome-${Date.now()}`, `--remote-debugging-port=${PORT}`, SRC], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) { } await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify((r.result.exceptionDetails.exception || {}).description || r.result.exceptionDetails.text)); return r.result.result.value; };
  await send('Page.enable'); await sleep(500);
  const out = await ev(`(async function(){
    for (let i = 0; i < 40 && !document.images[0]; i++) await new Promise(r => setTimeout(r, 250));
    const img = document.images[0]; await img.decode();
    const W = img.naturalWidth, H = img.naturalHeight, TW = W / ${COLS} | 0, TH = H / ${ROWS} | 0;
    const res = [];
    for (let r = 0; r < ${ROWS}; r++) for (let c = 0; c < ${COLS}; c++) {
      const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH;
      cv.getContext('2d').drawImage(img, c * TW, r * TH, TW, TH, 0, 0, TW, TH);
      const wb = await new Promise(q => cv.toBlob(q, 'image/webp', .92));
      const b64 = await new Promise(q => { const fr = new FileReader(); fr.onload = () => q(fr.result); fr.readAsDataURL(wb); });
      res.push(b64);
    }
    return JSON.stringify({ W, H, res });
  })()`);
  const d = JSON.parse(out);
  d.res.forEach((b64, i) => {
    const fn = (NAMES[i] || `cell-${i + 1}`) + '.webp';
    fs.writeFileSync(path.join(OUT, fn), Buffer.from(b64.split(',')[1], 'base64'));
    console.log(`${fn}  (src ${d.W}x${d.H})`);
  });
  ws.close(); p.kill(); process.exit(0);
})().catch(e => { console.log('ERR', e.message || e); process.exit(1); });
