/* 裁切素材圖 → 去背 PNG。
   用無頭 Chrome canvas：等分格 → 邊緣 flood-fill 去背景（黑/灰）→ 去紅雜點 → 內容 bbox 裁邊 → 統一畫布輸出。
   執行：node _srv.js 開著 → node tools/_cut_sheets.js */
const { spawn } = require('child_process');
const path = require('path'); const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ROOT = path.join(__dirname, '..');
const SRC = 'http://localhost:8765/tools/results/_src/';

const SHEETS = [
  { src: 'backpack_sheet.png', cols: 4, rows: 2, mode: 'black', out: 'assets', pad: 10,
    names: ['backpack_front', 'backpack_front_right', 'backpack_right', 'backpack_back_right', 'backpack_back', 'backpack_back_left', 'backpack_left', 'backpack_front_left'] },
  { src: 'seeds.jpg', cols: 4, rows: 5, mode: 'black', out: 'assets/items', pad: 6,
    names: ['seed_carrot', 'seed_potato', 'seed_corn', 'seed_tomato', 'seed_eggplant', 'seed_cabbage', 'seed_broccoli', 'seed_cucumber', 'seed_pumpkin', 'seed_berry', 'seed_star', 'item_seedling', 'tool_watering', 'tool_trowel', 'tool_hoe', 'tool_basket', 'tool_sprinkler', 'tool_shears', 'tool_tray', 'tool_gloves'] },
  { src: 'food.jpg', cols: 4, rows: 4, mode: 'black', out: 'assets/items', pad: 6,
    names: ['food_carrot', 'food_potato', 'food_corn', 'food_tomato', 'food_eggplant', 'food_cabbage', 'food_broccoli', 'food_cucumber', 'food_pumpkin', 'food_strawberry', 'food_starberry', 'food_flowers', 'food_bread', 'food_cake', 'food_jam', 'food_dogtreat'] },
  { src: 'mats.jpg', cols: 4, rows: 5, mode: 'black', out: 'assets/items', pad: 6,
    names: ['mat_logs', 'mat_stones', 'mat_herb', 'mat_petal', 'mat_pinecone', 'mat_bottle', 'mat_spice', 'mat_potion_blue', 'mat_stardust', 'mat_crystal', 'mat_potion_star', 'mat_scroll', 'mat_blueprint', 'mat_letter', 'mat_puzzle', 'mat_key', 'mat_map', 'mat_chest', 'mat_ticket', 'mat_cards'] },
  { src: 'math.jpg', cols: 4, rows: 4, mode: 'black', out: 'assets/items', pad: 6,
    names: ['math_numline', 'math_placehouse', 'math_bars1', 'math_pie', 'math_bars2', 'math_grid16', 'math_factree', 'math_coord', 'math_path', 'math_bars3', 'math_grid100', 'math_pricetag', 'math_clockpath', 'math_clocks', 'math_gridboard', 'math_scale'] },
  { src: 'furn2.jpg', cols: 4, rows: 5, mode: 'gray', out: 'assets/items', pad: 6,
    names: ['ic_table', 'ic_chair', 'ic_bed', 'ic_cabinet', 'ic_rug', 'ic_lamp', 'ic_plantpot', 'ic_curtain', 'ic_door', 'ic_wall', 'ic_floor', 'ic_shelf', 'ic_armchair', 'ic_moonlamp', 'ic_shirt', 'ic_hat', 'ic_scarf', 'ic_glasses', 'ic_portrait', 'ic_pack2'] },
  { src: 'pets.jpg', cols: 4, rows: 5, mode: 'black', out: 'assets/items', pad: 6,
    names: ['pet_dog1', 'pet_dog2', 'pet_bunny', 'pet_hedgehog', 'pet_cat', 'pet_bow', 'pet_ball', 'pet_bed', 'pet_food', 'pet_brush', 'it_letter', 'it_ticket_home', 'it_ticket_snow', 'it_gift', 'it_pawbag', 'it_pawcoin', 'bd_bronze', 'bd_silver', 'bd_purple', 'bd_gold'] },
  { src: 'mb_chars.jpg', cols: 2, rows: 2, mode: 'black', nored: 1, out: 'assets/mb', pad: 8,
    names: ['mb_fox', 'mb_bun', 'mb_owlbig', 'mb_hedge'] },
  { src: 'mb_orn.jpg', cols: 2, rows: 2, mode: 'black', nored: 1, out: 'assets/mb', pad: 8,
    names: ['mb_bell', 'mb_cane', 'mb_snowflake', 'mb_sock'] },
  { src: 'mb_scene.jpg', cols: 2, rows: 2, mode: 'black', nored: 1, out: 'assets/mb', pad: 8,
    names: ['mb_snowfox', 'mb_snowbun', 'mb_house', 'mb_sleigh'] },
  { src: 'mb_deco.png', cols: 4, rows: 3, mode: 'keep', out: 'assets/mb', pad: 8,
    names: ['mb_branchl', 'mb_branchr', 'mb_lights', 'mb_garland', 'mb_moon', 'mb_lantern', 'mb_star', 'mb_wreath', 'mb_tree', 'mb_gifts', 'mb_owl', 'mb_holly'] },
  { src: 'mb_dogs.png', cols: 5, rows: 2, mode: 'black', nored: 1, out: 'assets/items', pad: 8,
    names: ['pet_dogx_santa', 'pet_dogx_wave', 'pet_dogx_bow', 'pet_dogx_holly', 'pet_dogx_deer', 'pet_dogx_sleep', 'pet_dogx_scarf', 'pet_dogx_sad', 'pet_dogx_run', 'pet_dogx_bell'] },
  { src: 'mb_dog2.png', cols: 5, rows: 2, mode: 'black', nored: 1, out: 'assets/items', pad: 8,
    names: ['pet_dogy_gift', 'pet_dogy_santa', 'pet_dogy_wave', 'pet_dogy_deer', 'pet_dogy_bow', 'pet_dogy_sleep', 'pet_dogy_holly', 'pet_dogy_bow2', 'pet_dogy_run', 'pet_dogy_belly'] },
];

const PAGE_JS = `
async function cutSheet(cfg) {
  const img = new Image();
  await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = cfg.url; });
  const cw = Math.floor(img.naturalWidth / cfg.cols), ch = Math.floor(img.naturalHeight / cfg.rows);
  const cells = [];
  for (let r = 0; r < cfg.rows; r++) for (let c = 0; c < cfg.cols; c++) {
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    const g = cv.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, c * cw, r * ch, cw, ch, 0, 0, cw, ch);
    const D = g.getImageData(0, 0, cw, ch), P = D.data;
    const px = i => { const R = P[i], G = P[i + 1], B = P[i + 2], mx = Math.max(R, G, B), mn = Math.min(R, G, B); return { mx, sat: mx - mn }; };
    const seedOk = i => { const { mx, sat } = px(i); return cfg.mode === 'black' ? mx < 42 : sat < 26 && mx > 80 && mx < 218; };
    const growOk = i => { const { mx, sat } = px(i); return cfg.mode === 'black' ? mx < 78 : sat < 40 && mx > 45 && mx < 240; };
    // 邊緣 flood-fill（嚴格值當種子，寬鬆值沿去背區生長）
    if (cfg.mode === 'keep') { cells.push({ cv, x0: 0, y0: 0, w: cw, h: ch }); continue; }
    const seen = new Uint8Array(cw * ch), q = [];
    const push = (x, y, seed) => { const j = y * cw + x; if (!seen[j] && (seed ? seedOk(j * 4) : growOk(j * 4))) { seen[j] = 1; q.push(j); } };
    for (let x = 0; x < cw; x++) { push(x, 0, 1); push(x, ch - 1, 1); }
    for (let y = 0; y < ch; y++) { push(0, y, 1); push(cw - 1, y, 1); }
    while (q.length) { const j = q.pop(), x = j % cw, y = (j / cw) | 0;
      if (x > 0) push(x - 1, y); if (x < cw - 1) push(x + 1, y); if (y > 0) push(x, y - 1); if (y < ch - 1) push(x, y + 1); }
    for (let j = 0; j < cw * ch; j++) if (seen[j]) P[j * 4 + 3] = 0;
    // 紅色雜點（留在物件邊上的紅框線）
    for (let j = 0; j < cw * ch; j++) { const i = j * 4, R = P[i], G = P[i + 1], B = P[i + 2];
      if (!cfg.nored && P[i + 3] && R > 130 && R - G > 65 && R - B > 65) P[i + 3] = 0; }
    g.putImageData(D, 0, 0);
    // 內容 bbox
    const D2 = g.getImageData(0, 0, cw, ch), P2 = D2.data;
    let x0 = cw, x1 = 0, y0 = ch, y1 = 0;
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) if (P2[(y * cw + x) * 4 + 3] > 12) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 <= x0 || y1 <= y0) { x0 = 0; y0 = 0; x1 = cw; y1 = ch; }
    cells.push({ cv, x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1 });
  }
  // 統一畫布：取最大寬高＋pad，底部對齊置中
  const pad = cfg.pad || 6;
  const W = Math.max(...cells.map(c => c.w)) + pad * 2, H = Math.max(...cells.map(c => c.h)) + pad * 2;
  return cells.map(c => {
    const o = document.createElement('canvas'); o.width = W; o.height = H;
    o.getContext('2d').drawImage(c.cv, c.x0, c.y0, c.w, c.h, ((W - c.w) / 2) | 0, H - c.h - pad, c.w, c.h);
    return o.toDataURL('image/png');
  });
}
`;

(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9374', '--user-data-dir=' + path.join(__dirname, 'results', '_cut' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 120; i++) { try { tabs = await (await fetch('http://127.0.0.1:9374/json')).json(); if (tabs && tabs.length) break; } catch (e) {} await sleep(400); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails.text)); return r.result.result && r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(2500);
  await ev(PAGE_JS + '\nwindow.__cutDone=1');
  const only = process.argv[2];
  for (const cfg of SHEETS) {
    if (only && !cfg.src.includes(only)) continue;
    const urls = await ev(`cutSheet(${JSON.stringify({ url: SRC + cfg.src, cols: cfg.cols, rows: cfg.rows, mode: cfg.mode, pad: cfg.pad, nored: cfg.nored })})`);
    const dir = path.join(ROOT, cfg.out); fs.mkdirSync(dir, { recursive: true });
    urls.forEach((u, i) => fs.writeFileSync(path.join(dir, cfg.names[i] + '.png'), Buffer.from(u.split(',')[1], 'base64')));
    console.log(cfg.src, '→', cfg.names.length, 'files');
  }
  ws.close(); p.kill(); process.exit(0);
})();
