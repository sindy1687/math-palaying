/* 產生 data/asset-index.js（window.MF_ASSETS）：主題編輯器的圖片選擇清單。資產變動時重跑 */
const fs = require('fs'), path = require('path');
const A = path.join(__dirname, '..', 'assets'), out = [];
(function walk(d) { fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const p = path.join(d, e.name);
  if (e.isDirectory()) walk(p); else if (/\.(webp|png|jpe?g|gif|svg)$/i.test(e.name)) out.push(path.relative(A, p).replace(/\\/g, '/')); }); })(A);
out.sort();
fs.writeFileSync(path.join(__dirname, '..', 'data', 'asset-index.js'), 'window.MF_ASSETS=' + JSON.stringify(out) + ';\n');
console.log('asset-index.js:', out.length, 'assets');
