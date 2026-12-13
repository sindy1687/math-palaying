// 掃描 assets/ 裡沒被程式引用的檔案
// 明確路徑 + 動態模板（assets/x-${k}-y.webp 展開成 regex）都算「有用到」
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const SKIP_DIRS = new Set(['版本備份', 'node_modules', '.git', 'tools', 'assets']);

// 1) 收集語料：所有可能引用資產的文字檔（不掃 assets/ 自身、備份、tools）
const corpus = [];
(function walk(d) {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    if (f.name.startsWith('.')) continue;
    const p = path.join(d, f.name);
    if (f.isDirectory()) { if (!SKIP_DIRS.has(f.name)) walk(p); continue; }
    if (/\.(js|css|html|json|txt|md)$/i.test(f.name)) {
      try { corpus.push(fs.readFileSync(p, 'utf8')); } catch (e) {}
    }
  }
})(ROOT);
const text = corpus.join('\n');

// 2) 列出 assets/ 全部檔案（相對路徑用 / 分隔）
const all = [];
(function walk(d, rel) {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name), r = rel ? rel + '/' + f.name : f.name;
    if (f.isDirectory()) walk(p, r); else all.push(r);
  }
})(path.join(ROOT, 'assets'), '');

// 3) 明確引用的 assets/ 路徑
const used = new Set();
const LIT = /assets\/[A-Za-z0-9_\-\/\.()%\u4e00-\u9fff]+\.(webp|png|jpg|jpeg|gif|mp3|mp4|svg|woff2?|ttf|otf|json|js|css)/gi;
let m;
while ((m = LIT.exec(text))) used.add(decodeURIComponent(m[0]).replace(/^assets\//, '').replace(/\\/g, '/'));

// 4) 動態模板：assets/...${...}... → 轉 regex，檔名匹配即視為用到
const patterns = [];
const TPL = /assets\/[^'"`<>\s]*\$\{[^'"`<>]*?\.(webp|png|jpg|jpeg|gif|mp3|svg)/gi;
while ((m = TPL.exec(text))) patterns.push(m[0]);
// 額外補上 BAGIC/bIcSrc 與其他「assets/items/X」無 .webp 結尾模板
const TPL2 = /assets\/[^'"`<>\s]*\$\{[^'"`<>]*?\}/gi;
while ((m = TPL2.exec(text))) patterns.push(m[0]);
const regexes = patterns.map(p => {
  const rx = p.replace(/[.*+?^${}()|[\]\\]/g, c => c === '$' || c === '{' || c === '}' ? c : '\\' + c)
              .replace(/\$\{[^}]*\}/g, '[^/"\'\`]*');
  return { src: p, re: new RegExp('^' + rx.replace(/^assets\//, '').replace(/\$$/, '') + '(\\.webp|\\.png|\\.jpg|\\.mp3)?$', 'i') };
});

const hitByPat = new Set();
for (const f of all) {
  if (used.has(f)) continue;
  for (const { re } of regexes) if (re.test(f)) { hitByPat.add(f); break; }
}

// 5) basename 引用（例如 data 裡只存檔名）—— 寬鬆：檔名出現在語料就算用到
//    另加「路徑不含副檔名」（img:'shop/shop-b-03' 這種寫法，目錄+主檔名）
const BASE = {};
for (const f of all) { const b = path.basename(f); (BASE[b] = BASE[b] || []).push(f); }
const baseHit = new Set();
for (const b in BASE) if (text.includes(b)) BASE[b].forEach(f => { if (!used.has(f) && !hitByPat.has(f)) baseHit.add(f); });
for (const f of all) {
  if (used.has(f) || hitByPat.has(f) || baseHit.has(f)) continue;
  const stem = f.replace(/\.[^.]+$/, '');
  if (stem.includes('/') && stem.length >= 6 && text.includes(stem)) baseHit.add(f);
}

const unused = all.filter(f => !used.has(f) && !hitByPat.has(f) && !baseHit.has(f));
const fmt = n => n > 1e6 ? (n / 1e6).toFixed(1) + 'MB' : (n / 1e3).toFixed(0) + 'KB';
let tot = 0;
console.log(`assets 檔案 ${all.length} 個｜明確引用 ${used.size}｜動態模式命中 ${hitByPat.size}｜檔名提及 ${baseHit.size}｜疑似未用 ${unused.length}\n`);
for (const f of unused.sort()) {
  const sz = fs.statSync(path.join(ROOT, 'assets', f)).size; tot += sz;
  console.log(`  ${f}  ${fmt(sz)}`);
}
console.log(`\n疑似未用合計 ${fmt(tot)}`);
console.log('\n動態模式：'); regexes.forEach(r => console.log('  ' + r.src));
