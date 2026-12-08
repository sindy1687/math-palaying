/* 煙花素材 fw_sheet.png → 依 alpha 分群切出每個爆點 fw_0.png, fw_1.png ...
   執行：node _srv.js 開著 → node tools/_cut_fw.js */
const { spawn } = require('child_process');
const path = require('path'); const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9388', '--window-size=1200,800', '--user-data-dir=' + path.join(__dirname, 'results', '_fw' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9388/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(1500);

  const out = await ev(`(async () => {
    const img = new Image(); img.src = 'http://localhost:8765/tools/results/_src/fw_sheet.png';
    await img.decode();
    const W = img.naturalWidth, H = img.naturalHeight;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0);
    const d = cx.getImageData(0, 0, W, H).data;
    // 密度過濾：16px 格內 alpha>40 像素 ≥6 才算（孤立星點剔除），不膨脹直接連通
    const gs = 16, GW = Math.ceil(W / gs), GH = Math.ceil(H / gs);
    const cellN = new Uint16Array(GW * GH);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
      if (d[(y * W + x) * 4 + 3] > 40) cellN[((y / gs) | 0) * GW + ((x / gs) | 0)]++;
    const m = new Uint8Array(GW * GH); for (let i = 0; i < GW * GH; i++) m[i] = cellN[i] >= 6 ? 1 : 0;
    const lbl = new Int32Array(GW * GH).fill(-1); const comps = [];
    for (let i = 0; i < GW * GH; i++) { if (!m[i] || lbl[i] >= 0) continue;
      const q = [i], id = comps.length; let minx = 1e9, miny = 1e9, maxx = -1, maxy = -1;
      while (q.length) { const c = q.pop(); if (lbl[c] >= 0 || !m[c]) continue; lbl[c] = id;
        const cy = (c / GW) | 0, cx2 = c % GW; minx = Math.min(minx, cx2); miny = Math.min(miny, cy); maxx = Math.max(maxx, cx2); maxy = Math.max(maxy, cy);
        for (const [dy, dx] of [[1,0],[-1,0],[0,1],[0,-1]]) { const ny = cy + dy, nx = cx2 + dx;
          if (ny >= 0 && ny < GH && nx >= 0 && nx < GW) q.push(ny * GW + nx); } }
      comps.push({ cells: [id], minx: minx * gs, miny: miny * gs, maxx: (maxx + 1) * gs, maxy: (maxy + 1) * gs }); }
    // 合併：bbox 間距 ≤ 40px 的視為同一顆煙花（爆點＋環繞星點）
    let merged = true;
    while (merged) { merged = false;
      outer: for (let i = 0; i < comps.length; i++) for (let j = i + 1; j < comps.length; j++) {
        const a = comps[i], b = comps[j];
        const gap = Math.max(b.minx - a.maxx, a.minx - b.maxx, b.miny - a.maxy, a.miny - b.maxy, 0);
        const gx = Math.max(b.minx - a.maxx, a.minx - b.maxx, 0), gy = Math.max(b.miny - a.maxy, a.miny - b.maxy, 0);
        if (gx <= 40 && gy <= 40) { a.cells.push(...b.cells); a.minx = Math.min(a.minx, b.minx); a.miny = Math.min(a.miny, b.miny); a.maxx = Math.max(a.maxx, b.maxx); a.maxy = Math.max(a.maxy, b.maxy); comps.splice(j, 1); merged = true; break outer; } } }
    // 以真實 alpha 像素重算每個合併群的 bbox
    const res = comps.map(c => { const inComp = gy => gx => false;
      let rminx = W, rminy = H, rmaxx = 0, rmaxy = 0, px = 0;
      for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) { if (!c.cells.includes(lbl[gy * GW + gx])) continue;
        for (let y = gy * gs; y < Math.min(H, gy * gs + gs); y++) for (let x = gx * gs; x < Math.min(W, gx * gs + gs); x++)
          if (d[(y * W + x) * 4 + 3] > 40) { px++; rminx = Math.min(rminx, x); rminy = Math.min(rminy, y); rmaxx = Math.max(rmaxx, x); rmaxy = Math.max(rmaxy, y); } }
      return { px, x: rminx, y: rminy, w: rmaxx - rminx + 1, h: rmaxy - rminy + 1 }; });
    return res.filter(c => c.px > 150 && c.w > 24 && c.h > 24).sort((a, b) => b.px - a.px).map(c => c.x + ',' + c.y + ',' + c.w + ',' + c.h + ' px' + c.px);
  })()`);
  console.log('clusters:', out);

  const rects = (Array.isArray(out) ? out : []).map(s => s.split(' ')[0].split(',').map(Number));
  const files = [];
  for (let i = 0; i < rects.length; i++) {
    const [x, y, w, h] = rects[i], pad = 4;
    const name = 'fw_' + i;
    const b64 = await ev(`(async () => {
      const img = new Image(); img.src = 'http://localhost:8765/tools/results/_src/fw_sheet.png'; await img.decode();
      const cv = document.createElement('canvas'); cv.width = ${w + pad * 2}; cv.height = ${h + pad * 2};
      cv.getContext('2d').drawImage(img, ${x - pad}, ${y - pad}, ${w + pad * 2}, ${h + pad * 2}, 0, 0, ${w + pad * 2}, ${h + pad * 2});
      return cv.toDataURL('image/png').split(',')[1];
    })()`);
    fs.writeFileSync(path.join(__dirname, '..', 'assets', 'mb', name + '.png'), Buffer.from(b64, 'base64'));
    files.push(name + '.png ' + (w + pad * 2) + 'x' + (h + pad * 2));
  }
  console.log(files.join('\n'));
  ws.close(); p.kill(); process.exit(0);
})();
