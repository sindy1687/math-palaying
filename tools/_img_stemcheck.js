/* stem 命中複查：每個 stem-only 檔案列出命中的來源檔與片段，排除 .devin */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const audit = JSON.parse(fs.readFileSync('tools/results/_img_audit.json', 'utf8'));
const SKIP = /版本備份|node_modules|\.git[\\/]|tools[\\/]results|\.devin/;
const walk = d => { const o = []; fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const p = path.join(d, e.name); if (SKIP.test(p)) return; e.isDirectory() ? o.push(...walk(p)) : o.push(p); }); return o; };
const corpus = {};
walk(ROOT).filter(p => /\.(js|css|html|gs|json)$/i.test(p) && !/node_modules/.test(p) && !/[\\/]\.devin[\\/]/.test(p)).forEach(f => {
  try { corpus[f.replace(ROOT + path.sep, '').replace(/\\/g, '/')] = fs.readFileSync(f, 'utf8'); } catch (e) {}
});
const stems = audit.stem.filter(r => !r.startsWith('.devin/') && !r.startsWith('incoming/'));
for (const r of stems) {
  const base = path.posix.basename(r), stem = base.replace(/\.(png|jpe?g|gif|webp|avif|bmp|tiff?)$/i, ''), dir = path.posix.dirname(r) + '/';
  const hits = [];
  for (const [k, c] of Object.entries(corpus)) {
    let i = c.indexOf(stem);
    while (i !== -1) {
      hits.push(k + ' :: ' + c.slice(Math.max(0, i - 30), i + stem.length + 30).replace(/\s+/g, ' '));
      i = c.indexOf(stem, i + 1);
      if (hits.length > 6) break;
    }
    if (hits.length > 6) break;
  }
  console.log('### ' + r);
  hits.slice(0, 6).forEach(h => console.log('   ', h.slice(0, 150)));
}
