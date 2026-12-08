/* 刪除未引用檔案＋已轉 webp 的原圖。
   每個檔案先複製到 版本備份/<台北日期>/_deleted/<原相對路徑>（保留原名）再刪。 */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const date = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
const BAK = path.join(ROOT, '版本備份', date, '_deleted');
const del = new Set();
/* 1) 稽核未引用清單 */
fs.readFileSync(path.join(__dirname, 'results', '_unused_list.txt'), 'utf8').split('\n').map(s => s.trim()).filter(Boolean).forEach(f => del.add(f));
/* 2) incoming/ 整區（含 js/html/json 等非圖片檔） */
const walk = d => { const o = []; fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const p = path.join(d, e.name); e.isDirectory() ? o.push(...walk(p)) : o.push(p); }); return o; };
if (fs.existsSync(path.join(ROOT, 'incoming'))) walk(path.join(ROOT, 'incoming')).forEach(f => del.add(f.replace(ROOT + path.sep, '').replace(/\\/g, '/')));
/* 3) 已轉 webp 的原圖（gif 除外） */
fs.readFileSync(path.join(__dirname, 'results', '_convert_list.txt'), 'utf8').split('\n').map(s => s.trim()).filter(Boolean)
  .filter(f => !/\.gif$/i.test(f)).forEach(f => {
    const w = path.join(ROOT, f.replace(/\.[^.]+$/, '.webp'));
    if (fs.existsSync(w) && fs.statSync(w).size > 50) del.add(f);
  });
let n = 0, bytes = 0, fail = 0;
for (const rel of del) {
  const src = path.join(ROOT, rel);
  if (!fs.existsSync(src)) continue;
  const dst = path.join(BAK, rel);
  try {
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
    bytes += fs.statSync(src).size;
    fs.unlinkSync(src);
    n++;
  } catch (e) { fail++; console.log('FAIL', rel, e.message); }
}
/* 清空目錄 */
const rmEmpty = d => { if (!fs.existsSync(d)) return; fs.readdirSync(d, { withFileTypes: true }).forEach(e => { if (e.isDirectory()) rmEmpty(path.join(d, e.name)); }); try { if (!fs.readdirSync(d).length) { fs.rmdirSync(d); console.log('rmdir', path.relative(ROOT, d)); } } catch (e) {} };
['incoming', 'assets/img', 'assets/src-sheets', 'assets/mb/line_stickers', 'assets/nm', 'assets/qb', 'assets/tool'].forEach(d => rmEmpty(path.join(ROOT, d)));
console.log('deleted:', n, '| freed:', (bytes / 1048576).toFixed(1), 'MB | fail:', fail);
