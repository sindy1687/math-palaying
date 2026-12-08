/* 批次 LINE 貼圖裁切：掃描 assets/ 建清單 → 開一次 Chrome 跑全部。
   模式：
     single — 單圖裁（透明圖只做 alpha 修邊；不透明底才 floodClear 去背）
     union  — 動畫幀組共用外框裁（避免跳動）
     skip   — 場景背景／動態圖／多格圖，不處理
   用法：node tools/_linecut_batch.js [--apply] [--only=prefix1,prefix2]
   預設輸出到 tools/results/_cut/（不改原檔）；--apply 直接覆寫原檔。
   需先開 node _srv.js（8765）。 */
const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ROOT = path.resolve(__dirname, '..');
const A = {};
process.argv.slice(2).forEach(x => { const m = x.match(/^--([a-zA-Z]+)(?:=(.*))?$/); if (m) A[m[1]] = m[2] === undefined ? true : m[2]; });
const OUT = path.resolve(ROOT, 'tools/results/_cut');
const TOL = 15, MARGIN = 2;

/* ---------- 1. 掃描分類 ---------- */
function isAnimatedWebp(buf) {
  return buf.length > 30 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.includes('ANIM');
}
function isAnim(file, buf) {
  if (/\.gif$/i.test(file)) return true;
  if (/\.png$/i.test(file)) return buf.includes('acTL'); // APNG
  if (/\.webp$/i.test(file)) return isAnimatedWebp(buf);
  return false;
}
const SKIP_NAME = [/src-sheets/i, /sheet/i, /strip/i, /ChatGPT/i, /^exec-/i, /^animals-/i];
// 精確檔名的場景圖
const SKIP_EXACT = new Set(['map.png', 'map.webp', 'map-meadow.webp', 'pond.webp', 'farm.webp', 'mb_scene.webp', 'mb_plaza.webp', 'home-meadow.webp', 'home-meadow-wide.webp', 'farm-meadow-wide.webp', 'village-clearing.png', 'village-watercolor.webp', 'vil-map.webp', 'otmach-full.webp']);
// 場景／疊層／定位圖（名稱模式；其餘不透明滿版靠自動偵測跳過）
const SKIP_BG = [/^xq_map_/, /scene/i, /meadow|clearing|watercolor/i,
  /^bl-|^banner|^mb_banner|^poster/i, /^grade-wide/i, /^pond/i, /^fp-pond/i,
  /^backpack_/i, /^egg-|^eggc-/i, /^otmach/i, /^mb_branch|^mb_garland|^mb_lights|^mb_frame/i,
  /^qb_/i, /^farm\.|^farm-meadow|^home-meadow|^mb_bg/i];
// 幀組／系列命名規則（共用外框，避免跳動或相對大小跑掉）
const GROUP_PAT = [
  /^(xqan_.+)_(\d{2})\.webp$/,
  /^(fbd-.+)-(\d)\.webp$/, /^(fnew)-(\d)\.webp$/, /^(fw)_(\d)\.webp$/,
  /^(fp-[fgh])(\d{2})\.webp$/, /^(fp-(?:rip|splash|bob))(\d)\.webp$/,
  /^(pet-xdog)(\d)\.webp$/, /^(cat)(\d)\.webp$/,
  /^(crop-.+)-(?:ripe|seed|sprout|water)\.webp$/,
  /^(flower_(?:blue|pink|purple))_(\d)\.webp$/, /^(leaf)_(\d)\.webp$/,
  /^(deer_xmas)_(\w+)\.webp$/, /^((?:bear|bunny|capy|deer|fox))-(?:jump|run|sit)\.webp$/,
];
function walk(d, out = []) {
  fs.readdirSync(d, { withFileTypes: true }).forEach(e => {
    const f = path.join(d, e.name);
    if (e.isDirectory()) { if (!/src-sheets|line_stickers|results/i.test(e.name)) walk(f, out); }
    else if (/\.(png|jpg|jpeg|webp|gif)$/i.test(e.name)) out.push(f);
  });
  return out;
}
const files = walk(path.join(ROOT, 'assets'));
const groups = {}; let jobs = []; const skips = [];
for (const f of files) {
  const rel = path.relative(ROOT, f).replace(/\\/g, '/'), base = path.basename(f);
  const buf = fs.readFileSync(f);
  let why = null;
  if (SKIP_NAME.some(r => r.test(base))) why = 'sheet/素材源';
  else if (SKIP_EXACT.has(base)) why = '背景場景';
  else if (SKIP_BG.some(r => r.test(base))) why = '背景場景/疊層';
  else if (isAnim(f, buf)) why = '動態圖檔';
  else if (/\.jpe?g$/i.test(base)) why = 'jpg無透明';
  if (why) { skips.push({ rel, why }); continue; }
  const g = GROUP_PAT.map(p => base.match(p)).find(Boolean);
  if (g) { const key = path.dirname(rel) + '|' + g[1]; (groups[key] = groups[key] || []).push(rel); continue; }
  jobs.push({ rel, mode: 'single' });
}
const groupList = Object.entries(groups).filter(([, v]) => v.length >= 2);
groupList.forEach(([k, v]) => jobs.push({ rel: k.split('|')[1], dir: k.split('|')[0], files: v.sort(), mode: 'union' }));
if (A.only) { const o = String(A.only).split(','); jobs = jobs.filter(j => o.some(p => j.rel.includes(p) || (j.files || []).some(f => f.includes(p)))); }
console.log(`single: ${jobs.filter(j => j.mode === 'single').length}  union groups: ${groupList.length} (${groupList.reduce((a, [, v]) => a + v.length, 0)} 幀)  skip: ${skips.length}`);

/* ---------- 2. Chrome + sticker.html 批次處理 ---------- */
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9437', '--user-data-dir=' + path.join(__dirname, 'results', '_lcb' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:9437/json`)).json(); if (tabs.length) break; } catch (e) { } await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m2, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m2, params: pr })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable');
  await send('Page.navigate', { url: 'http://localhost:8765/tools/linecut/sticker.html' });
  await sleep(2500);
  // 注入批次函式：載入→去背(僅不透明底)→取框→裁切→dataURL
  await ev(`window.__lc = {
    load: async b64 => { state.img = null; loadImageFromURL('data:image/png;base64,'+b64); await new Promise(r=>{const t=setInterval(()=>{if(state.img){clearInterval(t);r()}},50)}); return [state.img.naturalWidth, state.img.naturalHeight]; },
    /* 回傳 {box, opaque, cleared} — opaque 時已 floodClear */
    scan: () => {
      const img = state.img, w = img.naturalWidth, h = img.naturalHeight;
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const cx = cv.getContext('2d', { willReadFrequently: true });
      cx.drawImage(img, 0, 0); const d = cx.getImageData(0, 0, w, h);
      const cornerA = [0, w-1, (h-1)*w, h*w-1].map(i => d.data[i*4+3]);
      const opaque = cornerA.every(a => a >= 200);
      let bg = sampleBackground(d);
      if (opaque) { floodClear(d, bg, ${TOL}); }
      const box = contentBox(d, bg, ${TOL}, true);
      __lc._d = d; return JSON.stringify({ box, opaque, w, h });
    },
    /* 用 union 框直接從原圖裁（不透過 _d，保畫質） */
    cut: (x, y, w, h, fmt) => {
      const img = state.img;
      const src = document.createElement('canvas'); src.width = img.naturalWidth; src.height = img.naturalHeight;
      const sx = src.getContext('2d', { willReadFrequently: true }); sx.drawImage(img, 0, 0);
      const d = sx.getImageData(0, 0, src.width, src.height);
      const bg = sampleBackground(d);
      const cornerA = [0, src.width-1, (src.height-1)*src.width, src.height*src.width-1].map(i => d.data[i*4+3]);
      if (cornerA.every(a => a >= 200)) floodClear(d, bg, ${TOL});
      sx.putImageData(d, 0, 0);
      const out = document.createElement('canvas'); out.width = w; out.height = h;
      out.getContext('2d').drawImage(src, x, y, w, h, 0, 0, w, h);
      return out.toDataURL(fmt === 'png' ? 'image/png' : 'image/webp', 0.95);
    }
  }; 'ok'`);

  const stats = { ok: 0, noop: 0, fail: 0, skippedScene: 0 };
  const report = [];
  const saveTo = rel => A.apply ? path.join(ROOT, rel) : path.join(OUT, rel);
  for (const j of jobs) {
    try {
      if (j.mode === 'single') {
        const b64 = fs.readFileSync(path.join(ROOT, j.rel)).toString('base64');
        await ev(`__lc.load('${b64}')`);
        const s = JSON.parse(await ev('__lc.scan()'));
        if (!s.box || (s.box.w >= s.w * 0.995 && s.box.h >= s.h * 0.995)) { stats.noop++; report.push([j.rel, '滿版/無邊可裁']); continue; }
        if (s.opaque && s.box.w >= s.w * 0.97 && s.box.h >= s.h * 0.97) { stats.skippedScene++; report.push([j.rel, '不透明滿版→場景']); continue; }
        const m = MARGIN;
        const bx = Math.max(0, s.box.x - m), by = Math.max(0, s.box.y - m);
        const bw = Math.min(s.w - bx, s.box.w + m * 2), bh = Math.min(s.h - by, s.box.h + m * 2);
        const fmt = /\.png$/i.test(j.rel) ? 'png' : 'webp';
        const url = await ev(`__lc.cut(${bx},${by},${bw},${bh},'${fmt}')`);
        fs.mkdirSync(path.dirname(saveTo(j.rel)), { recursive: true });
        fs.writeFileSync(saveTo(j.rel), Buffer.from(url.split(',')[1], 'base64'));
        stats.ok++; report.push([j.rel, `${s.w}x${s.h}→${bw}x${bh}${s.opaque ? ' 去背' : ''}`]);
      } else {
        // union：百分比空間取各幀 box 聯集（尺寸不同也能共用比例框，保住相對大小/位置）
        const frames = [];
        for (const f of j.files) {
          const b64 = fs.readFileSync(path.join(ROOT, f)).toString('base64');
          await ev(`__lc.load('${b64}')`);
          const s = JSON.parse(await ev('__lc.scan()'));
          frames.push({ f, s });
        }
        let uni = null;
        frames.forEach(fr => {
          if (!fr.s.box) return;
          const b = fr.s.box, u = { x: b.x / fr.s.w, y: b.y / fr.s.h, x2: (b.x + b.w) / fr.s.w, y2: (b.y + b.h) / fr.s.h };
          uni = uni ? { x: Math.min(uni.x, u.x), y: Math.min(uni.y, u.y), x2: Math.max(uni.x2, u.x2), y2: Math.max(uni.y2, u.y2) } : u;
        });
        if (!uni) { stats.noop++; report.push([j.rel, '全空']); continue; }
        const m = MARGIN; let n = 0;
        for (const fr of frames) {
          if (!fr.s.box) continue;
          const bx = Math.max(0, Math.floor(uni.x * fr.s.w) - m), by = Math.max(0, Math.floor(uni.y * fr.s.h) - m);
          const bw = Math.min(fr.s.w - bx, Math.ceil(uni.x2 * fr.s.w) - bx + m * 2), bh = Math.min(fr.s.h - by, Math.ceil(uni.y2 * fr.s.h) - by + m * 2);
          if (bw >= fr.s.w * 0.995 && bh >= fr.s.h * 0.995) { stats.noop++; continue; }
          const b64 = fs.readFileSync(path.join(ROOT, fr.f)).toString('base64');
          await ev(`__lc.load('${b64}')`);
          const fmt = /\.png$/i.test(fr.f) ? 'png' : 'webp';
          const url = await ev(`__lc.cut(${bx},${by},${bw},${bh},'${fmt}')`);
          fs.mkdirSync(path.dirname(saveTo(fr.f)), { recursive: true });
          fs.writeFileSync(saveTo(fr.f), Buffer.from(url.split(',')[1], 'base64'));
          n++;
        }
        stats.ok += n; report.push([j.rel, `union% ${n} 幀`]);
      }
    } catch (e) { stats.fail++; report.push([j.rel, 'FAIL ' + e.message]); }
  }
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, '_report.json'), JSON.stringify({ stats, report, skips }, null, 1));
  console.log('done:', JSON.stringify(stats));
  console.log('report →', path.join(OUT, '_report.json'));
  ws.close(); p.kill(); process.exit(0);
})();
