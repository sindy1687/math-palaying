/* 開場畫面素材裁切：把 AI 產生的整張多格圖裁成單圖 .webp。
   用法：node tools/_boot_art.js
   來源（assets/ 內）：
     ChatGPT 圖像 ...11_15_29.png  → logo 2x3 六格 → incoming/logo-test/logo-N.webp
     exec-03f9...png / exec-678c...png / exec-2740...png → 各 3 橫條 → incoming/logo-test/bg-<名>-N.webp
   只裁切＋輸出 webp，不去背。 */
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9347;
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'incoming', 'logo-test');
const sleep = ms => new Promise(r => setTimeout(r, ms));

const JOBS = [
  // [來源檔, 欄, 列, 輸出前綴]
  ['exec-03f93817-84f2-415f-880c-e52f49611108.png', 1, 3, 'spring'],
  ['exec-678c1b75-f4af-48ed-83c0-d1297c13a186.png', 1, 3, 'summer'],
  ['exec-27408119-f770-44a8-b4ab-27e1c9bc3087.png', 1, 3, 'autumn'],
  ['ChatGPT 圖像 2026年11月28日 下午11_15_29.png', 2, 3, 'logo'],
];
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const first = pathToFileURL(path.join(ROOT, 'assets', JOBS[0][0])).href;
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--allow-file-access-from-files', `--remote-debugging-port=${PORT}`, first], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) { } await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify((r.result.exceptionDetails.exception || {}).description || r.result.exceptionDetails.text)); return r.result.result.value; };
  await send('Page.enable'); await sleep(800);
  for (const [name, COLS, ROWS, prefix] of JOBS) {
    const src = pathToFileURL(path.join(ROOT, 'assets', name)).href;
    await send('Page.navigate', { url: src });
    await sleep(1200);
    const out = await ev(`(async function(){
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
      const fn = `${prefix}-${i + 1}.webp`;
      fs.writeFileSync(path.join(OUT, fn), Buffer.from(b64.split(',')[1], 'base64'));
      console.log(`${fn}  (${d.W}x${d.H} src)`);
    });
  }
  ws.close(); p.kill(); process.exit(0);
})().catch(e => { console.log('ERR', e); process.exit(1); });
