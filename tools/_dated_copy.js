// 把改過的檔案另存一份「檔名_日期」副本到 版本備份/YYYY-MM-DD/（原檔不動，網站照常讀原檔名）
// 用法：node tools/_dated_copy.js js/teacher.js cloud/leaderboard.gs
//       node tools/_dated_copy.js            ← 不給檔名就抓 git 顯示有改動／新增的檔案
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const day = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Taipei' });
let files = process.argv.slice(2);
if (!files.length) {
  files = execSync('git status --porcelain -uall', { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean)
    .map(l => l.slice(3).trim().replace(/^"|"$/g, '')).filter(f => !/^(tools\/results|版本備份)\//.test(f));
}
const out = path.join(ROOT, '版本備份', day);
files.forEach(f => {
  const src = path.resolve(ROOT, f);
  if (!fs.existsSync(src) || fs.statSync(src).isDirectory()) return console.log('略過', f);
  const rel = path.relative(ROOT, src), ext = path.extname(rel);
  const dst = path.join(out, path.dirname(rel), path.basename(rel, ext) + '_' + day + ext);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
  console.log('✓', path.relative(ROOT, dst));
});
