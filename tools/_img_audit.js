/* 圖片引用稽核：每張圖 → literal(明文路徑) / stem(檔名被提及) / unused */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const IMG_EXT = /\.(png|jpe?g|gif|webp|avif|bmp|tiff?)$/i;
const SKIP = /版本備份|node_modules|.git[/]|tools[/]results|.devin/
const walk = d => {
  const o = [];
  fs.readdirSync(d, { withFileTypes: true }).forEach(e => {
    const p = path.join(d, e.name);
    if (SKIP.test(p)) return;
    e.isDirectory() ? o.push(...walk(p)) : o.push(p);
  });
  return o;
};
const rel = p => p.replace(ROOT + path.sep, '').replace(/\\/g, '/');
const all = walk(ROOT);
const isSrc = p => /\.(js|css|html|gs|json)$/i.test(p) && !/node_modules/.test(p);
const SRC = all.filter(isSrc);
const corpus = {};
SRC.forEach(f => { try { corpus[rel(f)] = fs.readFileSync(f, 'utf8'); } catch (e) {} });
const CKEYS = Object.keys(corpus);
const imgs = all.filter(f => IMG_EXT.test(f) && !/tools[\\/]/.test(f));
const out = { literal: [], stem: [], unused: [] };
const generic = new Set(['main', 'tab', 'bg', 'icon', 'logo', 'btn', 'img', 'image', 'a', 'b', 'tab1', 'tab2']);
for (const f of imgs) {
  const r = rel(f), base = path.basename(f), stem = base.replace(IMG_EXT, '');
  let lit = false, st = false;
  for (const k of CKEYS) {
    const c = corpus[k];
    if (c.includes(r)) { lit = true; break; }
    const dir = path.posix.dirname(r) + '/';
    if (!st && stem.length >= 4 && !/^\d+$/.test(stem) && !generic.has(stem.toLowerCase()) && c.includes(dir) && c.includes(stem)) st = true;
  }
  if (lit) out.literal.push(r); else if (st) out.stem.push(r); else out.unused.push(r);
}
console.log('SRC files:', CKEYS.length, '| imgs:', imgs.length);
console.log('literal:', out.literal.length, 'stem:', out.stem.length, 'unused:', out.unused.length);
fs.mkdirSync('tools/results', { recursive: true });
fs.writeFileSync('tools/results/_img_audit.json', JSON.stringify(out, null, 1));
const by = a => { const m = {}; a.forEach(r => { const d = path.posix.dirname(r); m[d] = (m[d] || 0) + 1; }); return m; };
console.log('--- unused by dir ---');
console.log(JSON.stringify(by(out.unused), null, 1));
console.log('--- stem-only (需人工確認) ---');
out.stem.forEach(r => console.log(' ', r));
