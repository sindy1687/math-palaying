/* 圖片引用健檢：掃 js/css/html/data 裡所有 assets/ 引用（含動態名稱池），
   核對檔案是否真實存在；也列出沒人引用的孤兒檔、以及殘留的非 webp 引用。
   用法：node tools/_check_imgs.js */
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const SKIP = new Set(['tools', '版本備份', 'incoming', 'site-checkout', 'node_modules', '.git', 'cloud']);

const SRC_DIRS = ['js', 'css', 'data'];
const SRC_FILES = ['index.html', 'teacher.html'];
const files = [];
for (const d of SRC_DIRS) for (const f of fs.readdirSync(path.join(ROOT, d), { recursive: true })) {
  const p = path.join(ROOT, d, String(f)); if (fs.statSync(p).isFile()) files.push(p);
}
for (const f of SRC_FILES) { const p = path.join(ROOT, f); if (fs.existsSync(p)) files.push(p); }

const allText = files.map(f => fs.readFileSync(f, 'utf8')).join('\n');
const refd = new Map();   /* file -> 來源 */
const dyn = [];           /* 帶 ${} 的樣板 */
const re = /assets\/[A-Za-z0-9_.${}\/-]+\.(?:webp|png|jpe?g|gif|svg|mp3|mp4|webm)/g;
let m;
for (const f of files) {
  const t = fs.readFileSync(f, 'utf8'), rel = path.relative(ROOT, f);
  while ((m = re.exec(t))) {
    const u = m[0];
    if (u.includes('${')) dyn.push([u, rel]); else {
      if (!refd.has(u)) refd.set(u, []);
      refd.get(u).push(rel);
    }
  }
}

/* ---- 動態名稱池（從程式碼裡把候選名稱挖出來）---- */
const grab = (file, rex) => [...allText.matchAll(rex)].map(x => x[1]);
const pools = new Set();
/* 飲料圖：main.js 的 'beverage-…' 檔名 */
grab('main.js', /'(beverage-[a-z-]+)'/g).forEach(n => pools.add(`assets/${n}.webp`));
/* 年級全景：grade-wide-${g}（g = 1..9） */
for (let g = 1; g <= 9; g++) pools.add(`assets/grade-wide-${g}.webp`);
/* 非數島：NM_NODE_ART / NM_DECO_ART / NM_REG.art 名稱池 + railSprite 類型 */
const nmSrc = fs.readFileSync(path.join(ROOT, 'js', 'nonmath.js'), 'utf8');
for (const arr of ['NM_NODE_ART', 'NM_DECO_ART']) {
  const mm = new RegExp(arr + "\\s*=\\s*\\[([^\\]]+)\\]").exec(nmSrc);
  if (mm) [...mm[1].matchAll(/'([^']+)'/g)].forEach(x => pools.add(`assets/${x[1]}.webp`));
}
[...nmSrc.matchAll(/art:\s*'([^']+)'/g)].forEach(x => pools.add(`assets/${x[1]}.webp`));
['portal', 'cave', 'portal2'].forEach(n => pools.add(`assets/${n}.webp`));
grab('questions.js', /railSprite\('([^']+)'/g).forEach(n => pools.add(`assets/${n}.webp`));

/* ---- 核對 ---- */
const missing = [], oldFmt = [];
for (const [u, srcs] of refd) {
  if (!fs.existsSync(path.join(ROOT, u))) missing.push(`${u}   <- ${[...new Set(srcs)].join(', ')}`);
  if (/\.(png|jpe?g|gif|svg)$/i.test(u)) oldFmt.push(`${u}   <- ${[...new Set(srcs)].join(', ')}`);
}
for (const u of pools) if (!fs.existsSync(path.join(ROOT, u))) missing.push(`${u}   <- 動態名稱池`);

/* assets/ 裡沒人用的檔案（不含子目錄副本） */
const used = new Set([...refd.keys(), ...pools]);
const orphans = [];
for (const f of fs.readdirSync(path.join(ROOT, 'assets'))) {
  const p = 'assets/' + f;
  if (fs.statSync(path.join(ROOT, p)).isFile() && !used.has(p)) orphans.push(p);
}

console.log(`靜態引用 ${refd.size} 個、動態樣板 ${dyn.length} 個、名稱池 ${pools.size} 個`);
console.log('\n== 找不到的檔案 =='); console.log(missing.length ? missing.join('\n') : '（無）');
console.log('\n== 殘留非 webp 引用 =='); console.log(oldFmt.length ? oldFmt.join('\n') : '（無）');
console.log('\n== 動態樣板（人工確認）=='); console.log(dyn.length ? dyn.map(([u, s]) => `${u}   <- ${s}`).join('\n') : '（無）');
console.log('\n== assets 裡沒人引用的檔案 =='); console.log(orphans.length ? orphans.join('\n') : '（無）');
process.exit(missing.length ? 1 : 0);
