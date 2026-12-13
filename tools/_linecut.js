/* LINE 貼圖裁切（驅動 tools/linecut/sticker.html 原工具頁面）
   用法：node tools/_linecut.js <圖片> [--cols=N --rows=M --out=WxH --margin=N --tol=N
         --nobg --notrim --auto --prefix=name --outdir=dir --fmt=webp|png --port=N]
   需先開 `node _srv.js`（8765）。輸出預設 webp 到同目錄 <prefix>_01.webp ... */
const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const A = {};
process.argv.slice(2).forEach(x => { const m = x.match(/^--([a-zA-Z]+)(?:=(.*))?$/); if (m) A[m[1]] = m[2] === undefined ? true : m[2]; else A._in = x; });
if (!A._in) { console.log('usage: node tools/_linecut.js <img> [--cols=N --rows=M --out=370x320 --margin=8 --tol=15 --nobg --notrim --auto --prefix=name --outdir=dir --fmt=webp]'); process.exit(1); }
const PORT = +A.port || 9431;
const IN = path.resolve(A._in);
const OUTDIR = path.resolve(A.outdir || path.dirname(IN));
const PREFIX = A.prefix || path.basename(IN).replace(/\.[^.]+$/, '') + '_';
const FMT = A.fmt || 'webp';
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=' + PORT, '--user-data-dir=' + path.join(__dirname, 'results', '_lc' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable');
  await send('Page.navigate', { url: 'http://localhost:8765/tools/linecut/sticker.html' });
  await sleep(2500);
  const b64 = fs.readFileSync(IN).toString('base64');
  const [ow, oh] = String(A.out || '370x320').split('x').map(Number);
  const opt = { cols: +A.cols || 0, rows: +A.rows || 0, outW: ow, outH: oh, margin: +(A.margin || 8), tol: +(A.tol || 15), removeBg: !A.nobg, trim: !A.notrim, auto: !!A.auto, cellW: +A.cellW || 0, cellH: +A.cellH || 0, offX: +A.offX || 0, offY: +A.offY || 0, gapX: +A.gapX || 0, gapY: +A.gapY || 0 };
  const r = await ev(`(async()=>{
    const $=s=>document.getElementById(s);
    loadImageFromURL('data:${/\.jpe?g$/i.test(IN) ? 'image/jpeg' : 'image/png'};base64,${b64}');
    await new Promise(r=>{const t=setInterval(()=>{if(state.img){clearInterval(t);r()}},80)});
    $('outW').value=${opt.outW};$('outH').value=${opt.outH};$('margin').value=${opt.margin};
    $('tolerance').value=${opt.tol};$('optRemoveBg').checked=${opt.removeBg};$('optTrim').checked=${opt.trim};
    ${opt.cols ? `$('cols').value=${opt.cols};` : ''}${opt.rows ? `$('rows').value=${opt.rows};` : ''}
    ${opt.cellW || opt.cellH ? '' : 'evenSplit();'}
    ${opt.cellW ? `$('cellW').value=${opt.cellW};` : ''}${opt.cellH ? `$('cellH').value=${opt.cellH};` : ''}
    ${opt.offX ? `$('offX').value=${opt.offX};` : ''}${opt.offY ? `$('offY').value=${opt.offY};` : ''}
    ${opt.gapX ? `$('gapX').value=${opt.gapX};` : ''}${opt.gapY ? `$('gapY').value=${opt.gapY};` : ''}
    state.detected=null;state.results.length=0;renderResults&&renderResults();
    ${opt.auto ? 'autoDetect(true);' : ''}
    ${A.rects ? `state.detected=${JSON.stringify((A.rects || '').split(';').filter(Boolean).map(s => { const [x, y, w, h] = s.split(',').map(Number); return { x, y, w, h }; }))};` : ''}
    ${A.dump ? 'return JSON.stringify({dump:(state.detected||cellRects(getGrid()))});' : ''}
    const n=(state.detected||cellRects(getGrid())).length;
    document.getElementById('gridCropBtn').click();
    return JSON.stringify({n,results:state.results.length});
  })()`);
  if (String(r).startsWith('EXC')) { console.log('crop failed:', r); ws.close(); p.kill(); process.exit(1); }
  const meta = JSON.parse(r);
  if (meta.dump) { console.log(JSON.stringify(meta.dump)); ws.close(); p.kill(); process.exit(0); }
  console.log('rects:', meta.n, 'cropped:', meta.results);
  const datas = await ev(`state.results.map(r=>r.canvas.toDataURL('image/${FMT === 'png' ? 'png' : 'webp'}',0.95))`);
  fs.mkdirSync(OUTDIR, { recursive: true });
  datas.forEach((d, i) => {
    const f = path.join(OUTDIR, PREFIX + String(i + 1).padStart(2, '0') + '.' + FMT);
    fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64'));
    console.log('ok', f, fs.statSync(f).size + 'B');
  });
  ws.close(); p.kill(); process.exit(0);
})();
