/* 把 tools/results/_cut/ 的裁切結果套回原檔，並更新 art-*.js 的 [w,h] 尺寸表。
   用法：node tools/_apply_cut.js [--dry] */
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const CUT = path.join(ROOT, 'tools/results/_cut');
const DRY = process.argv.includes('--dry');
const out = [];
(function w(d) { fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const f = path.join(d, e.name); if (e.isDirectory()) w(f); else out.push(f); }); })(path.join(CUT, 'assets'));
// 讀 webp/png 尺寸
function dims(f) {
  const b = fs.readFileSync(f);
  if (/\.png$/i.test(f)) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  let i = b.indexOf('VP8X'); if (i >= 0) return [b.readUIntLE(i + 12, 3) + 1, b.readUIntLE(i + 15, 3) + 1];
  i = b.indexOf('VP8 '); if (i >= 0) { const w = b.readUInt16LE(i + 14) & 0x3fff, h = b.readUInt16LE(i + 16) & 0x3fff; return [w, h]; }
  i = b.indexOf('VP8L'); if (i >= 0) { const v = b.readUInt32LE(i + 9); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; }
  return null;
}
const newDims = {};
let copied = 0;
for (const f of out) {
  const rel = path.relative(CUT, f).replace(/\\/g, '/');
  const dst = path.join(ROOT, rel);
  newDims[rel] = dims(f);
  if (!DRY) { fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(f, dst); }
  copied++;
}
console.log((DRY ? '[dry] ' : '') + 'copied:', copied);
// 更新 art-*.js 裡 [w,h,"assets/..."] 的 w,h
const artFiles = fs.readdirSync(path.join(ROOT, 'js')).filter(f => /^art-\d+\.js$/.test(f));
let patched = 0;
for (const af of artFiles) {
  const fp = path.join(ROOT, 'js', af);
  let s = fs.readFileSync(fp, 'utf8'), changed = false;
  s = s.replace(/\[(\d+),\s*(\d+),\s*"(assets\/[^"]+)"\]/g, (m, w, h, p2) => {
    const d = newDims[p2]; if (!d) return m;
    if (+w === d[0] && +h === d[1]) return m;
    changed = true; patched++;
    return `[${d[0]}, ${d[1]}, "${p2}"]`;
  });
  if (changed && !DRY) fs.writeFileSync(fp, s);
  if (changed) console.log('patched dims in', af);
}
console.log('dim entries patched:', patched);
