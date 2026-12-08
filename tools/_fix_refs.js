/* 更新引用：convert_list 裡轉成 .webp 的檔案，把程式裡的 .png/.jpg 引用改掉 */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const SKIP = /版本備份|node_modules|\.git[\\/]|tools[\\/]|incoming[\\/]|[\\/]\.devin|\.village-check/;
const walk = d => { const o = []; fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const p = path.join(d, e.name); if (SKIP.test(p)) return; e.isDirectory() ? o.push(...walk(p)) : o.push(p); }); return o; };
const SRC = walk(ROOT).filter(p => /\.(js|css|html|gs)$/i.test(p));
const list = fs.readFileSync(path.join(__dirname, 'results', '_convert_list.txt'), 'utf8').split('\n').map(s => s.trim()).filter(Boolean)
  .filter(f => !/\.gif$/i.test(f))
  .filter(f => fs.existsSync(path.join(ROOT, f.replace(/\.[^.]+$/, '.webp')))); // 只更新真的轉成功的

/* 動態模板：副檔名常數 */
const TMPL = [
  ['assets/items/${ic}.png', 'assets/items/${ic}.webp'],
  ['assets/mb/${MBI[k].img}.png', 'assets/mb/${MBI[k].img}.webp'],
  ['assets/mb/${MBI[id].img}.png', 'assets/mb/${MBI[id].img}.webp'],
  ['assets/mb/${r.img}.png', 'assets/mb/${r.img}.webp'],
  ["'market' : 'ball'}.jpg", "'market' : 'ball'}.webp"],
  ["'assets/mb/fw_' + i + '.png'", "'assets/mb/fw_' + i + '.webp'"],
  ['BPK_DIRS.front}.png', 'BPK_DIRS.front}.webp'],
  [".test(BAGIC[k]) ? '' : '.png'", ".test(BAGIC[k]) ? '' : '.webp'"],
];
let totalFiles = 0, totalSubs = 0;
for (const f of SRC) {
  const rel = f.replace(ROOT + path.sep, '').replace(/\\/g, '/');
  let s = fs.readFileSync(f, 'utf8'), n = 0;
  for (const [a, b] of TMPL) if (s.includes(a)) { n += s.split(a).length - 1; s = s.split(a).join(b); }
  for (const rel0 of list) {
    const esc = t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    for (const [pre, lb] of [[rel0, '\\w'], [rel0.replace(/^assets\//, ''), '\\w/-']]) {
      const rx = new RegExp('(?<![' + lb + '])' + esc(pre), 'g');
      const nw = pre.replace(/\.[^.]+$/, '.webp');
      s = s.replace(rx, m => { n++; return nw; });
    }
  }
  if (n) { fs.writeFileSync(f, s); totalFiles++; totalSubs += n; console.log(rel, '×' + n); }
}
console.log('files changed:', totalFiles, '| replacements:', totalSubs);
