/* 還原被誤刪的「動態組合」檔案：
   範圍 = _unused_list.txt 中位於 assets/ 頂層或 assets/{items,mb,tool}/ 的檔案，
   且目前同名 .webp 不存在（有 .webp 姊妹檔 = 已轉檔的原圖，維持刪除）。 */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const date = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
const BAK = path.join(ROOT, '版本備份', date, '_deleted');
let n = 0, skip = 0, miss = 0;
for (const rel of fs.readFileSync(path.join(__dirname, 'results', '_unused_list.txt'), 'utf8').split('\n').map(s => s.trim()).filter(Boolean)) {
  if (!/^assets\/(items\/|mb\/|tool\/)?[^/]+$/.test(rel)) continue;
  if (fs.existsSync(path.join(ROOT, rel.replace(/\.[^.]+$/, '.webp'))) && !/\.webp$/i.test(rel)) { skip++; continue; }
  const src = path.join(BAK, rel), dst = path.join(ROOT, rel);
  if (!fs.existsSync(src)) { miss++; console.log('MISS-BAK', rel); continue; }
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst); n++;
}
console.log('restored:', n, '| kept-deleted(已轉webp原圖):', skip, '| missing-in-backup:', miss);
