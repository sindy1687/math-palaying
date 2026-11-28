/* 把 logo 六格圖（assets/ChatGPT 圖像 ...11_15_29.png，2欄x3列）拼成 6 格橫幅
   assets/bl-logo-strip.webp（每格 768x341，保留 alpha，給開場標題逐格動畫用）。 */
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9348;
const ROOT = path.resolve(__dirname, '..');
const SRC = pathToFileURL(path.join(ROOT, 'assets', 'ChatGPT 圖像 2026年11月28日 下午11_15_29.png')).href;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--allow-file-access-from-files', `--user-data-dir=${path.join(require('os').tmpdir(), 'bootlogo-chrome')}`, `--remote-debugging-port=${PORT}`, SRC], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) { } await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify((r.result.exceptionDetails.exception || {}).description || r.result.exceptionDetails.text)); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: SRC }); await sleep(500);
  const out = await ev(`(async function(){
    for (let i = 0; i < 40 && !document.images[0]; i++) await new Promise(r => setTimeout(r, 250));
    const img = document.images[0]; await img.decode();
    const W = img.naturalWidth, H = img.naturalHeight, TW = W / 2 | 0, TH = H / 3 | 0;
    const cv = document.createElement('canvas'); cv.width = TW * 6; cv.height = TH;
    const ctx = cv.getContext('2d');
    let i = 0;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++)
      ctx.drawImage(img, c * TW, r * TH, TW, TH, i++ * TW, 0, TW, TH);
    const wb = await new Promise(q => cv.toBlob(q, 'image/webp', .92));
    const b64 = await new Promise(q => { const fr = new FileReader(); fr.onload = () => q(fr.result); fr.readAsDataURL(wb); });
    return JSON.stringify({ W, H, TW, TH, n: wb.size, b64 });
  })()`);
  const d = JSON.parse(out);
  fs.writeFileSync(path.join(ROOT, 'assets', 'bl-logo-strip.webp'), Buffer.from(d.b64.split(',')[1], 'base64'));
  console.log(`bl-logo-strip.webp  ${d.TW * 6}x${d.TH}  ${d.n}B  (src ${d.W}x${d.H})`);
  ws.close(); p.kill(); process.exit(0);
})().catch(e => { console.log('ERR', e); process.exit(1); });
