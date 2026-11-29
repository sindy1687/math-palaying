/* 圖片引用稽核 v2：合併語料一次掃完 */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const IMG_EXT = /\.(png|jpe?g|gif|webp|avif|bmp|tiff?)$/i;
const SKIP = /版本備份|node_modules|\.git[\\/]|tools[\\/]results|[\\/]\.devin/;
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
const corpus = {};
const BIG = [];
all.filter(p => /\.(js|css|html|gs|json)$/i.test(p) && !/node_modules/.test(p)).forEach(f => {
  try { const t = fs.readFileSync(f, 'utf8'); corpus[rel(f)] = t; BIG.push(t); } catch (e) {}
});
const ALL = BIG.join('\n');
const imgs = all.filter(f => IMG_EXT.test(f) && !/tools[\\/]/.test(f));
const out = { literal: [], stem: [], unused: [] };
const generic = new Set(['main', 'tab', 'bg', 'icon', 'logo', 'btn', 'img', 'image', 'a', 'b', 'tab1', 'tab2']);
for (const f of imgs) {
  const r = rel(f), base = path.basename(f), stem = base.replace(IMG_EXT, '');
  if (ALL.includes(r)) { out.literal.push(r); continue; }
  const dir = path.posix.dirname(r) + '/';
  const couldStem = stem.length >= 4 && !/^\d+$/.test(stem) && !generic.has(stem.toLowerCase());
  if (couldStem && ALL.includes(dir) && ALL.includes(stem)) { out.stem.push(r); continue; }
  out.unused.push(r);
}
console.log('imgs:', imgs.length, '| literal:', out.literal.length, 'stem:', out.stem.length, 'unused:', out.unused.length);
fs.writeFileSync('tools/results/_img_audit.json', JSON.stringify(out, null, 1));
const by = a => { const m = {}; a.forEach(r => { const d = path.posix.dirname(r); m[d] = (m[d] || 0) + 1; }); return m; };
console.log('--- unused by dir ---');
console.log(JSON.stringify(by(out.unused)));
fs.writeFileSync('tools/results/_unused_list.txt', out.unused.join('\n'));
fs.writeFileSync('tools/results/_stem_list.txt', out.stem.join('\n'));
fs.writeFileSync('tools/results/_literal_list.txt', out.literal.join('\n'));
/* 非 webp 中被引用的（要轉檔） */
const todo = [...out.literal, ...out.stem].filter(r => !/\.webp$/i.test(r));
fs.writeFileSync('tools/results/_convert_list.txt', todo.join('\n'));
console.log('non-webp referenced (convert):', todo.length);
