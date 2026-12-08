/* Split data asset folders into <100-file subfolders and rewrite JSON paths. */
const fs = require('fs'), path = require('path');
const D = path.join(__dirname, '..', 'data');

// unit -> new folder (relative to data/)
const MAP256 = {};
const add = (dir, units) => units.forEach(u => MAP256[u] = dir);
add('by-grade2a', ['2-1', '2-2', '2-3', '2-4']);
add('by-grade2b', ['2-5', '2-6']);
add('by-grade5a', ['5-1', '5-2', '5-3', '5-4']);
add('by-grade5b', ['5-5', '5-6']);
add('by-grade6a', ['6-1', '6-2', '6-3', '6-4']);
add('by-grade6b', ['6-5', '6-6']);

const MAP02 = {};
const add02 = (dir, units) => units.forEach(u => MAP02[u] = dir);
add02('by-series02-1', ['1-1', '1-2', '1-3', '1-4']);
add02('by-series02-2a', ['2-1', '2-2', '2-3']);
add02('by-series02-2b', ['2-4', '2-5', '2-6']);
add02('by-series02-3a', ['3-1', '3-2', '3-3']);
add02('by-series02-3b', ['3-4', '3-5', '3-6']);
add02('by-series02-4a', ['4-1a', '4-1b', '4-2', '4-3']);
add02('by-series02-4b', ['4-4', '4-5', '4-6']);
add02('by-series02-5a', ['5-1', '5-2', '5-3']);
add02('by-series02-5b', ['5-4', '5-5', '5-6']);
add02('by-series02-6a', ['6-1', '6-2', '6-3']);
add02('by-series02-6b', ['6-4', '6-5', '6-6']);

function moveDir(src, map) {
  const srcPath = path.join(D, src);
  for (const f of fs.readdirSync(srcPath)) {
    const m = f.match(/^(\d+-\d+[a-z]?)/);
    if (!m || !map[m[1]]) throw new Error('no target for ' + f);
    const dst = path.join(D, map[m[1]]);
    fs.mkdirSync(dst, { recursive: true });
    fs.renameSync(path.join(srcPath, f), path.join(dst, f));
  }
  fs.rmdirSync(srcPath);
  console.log(src, 'emptied & removed');
}
moveDir('by-grades256', MAP256);
moveDir('by-series02', MAP02);

// rewrite paths inside every json bundle that references the old dirs
const rewrite = (file, map, oldDir) => {
  const p = path.join(D, file);
  let s = fs.readFileSync(p, 'utf8');
  let n = 0;
  s = s.replace(new RegExp(oldDir + '/(\\d+-\\d+[a-z]?[^"\'\\s]*)', 'g'), (all, fn) => {
    const u = fn.match(/^(\d+-\d+[a-z]?)/)[1];
    n++;
    return map[u] + '/' + fn;
  });
  fs.writeFileSync(p, s);
  console.log(file, 'rewrote', n, 'paths');
};
['by-grade2.json', 'by-grade5a.json', 'by-grade5b.json', 'by-grade6a.json', 'by-grade6b.json']
  .forEach(f => rewrite(f, MAP256, 'by-grades256'));
rewrite('by-series02.json', MAP02, 'by-series02');

// verify: every referenced asset path must exist on disk
let bad = 0, checked = 0;
for (const f of fs.readdirSync(D).filter(x => x.endsWith('.json'))) {
  const b = JSON.parse(fs.readFileSync(path.join(D, f), 'utf8'));
  const urls = [];
  (b.files || []).forEach(x => { urls.push(x.url, ...(x.previews || [])); });
  (b.exams || []).forEach(e => (e.items || []).forEach(it => { urls.push(it.img, it.draw); }));
  for (const u of urls.filter(Boolean)) {
    checked++;
    const rel = u.replace(/^\.?\/?(data\/)?/, '');
    if (!fs.existsSync(path.join(D, rel))) { bad++; console.log('MISSING', f, '->', u); }
  }
}
console.log('checked', checked, 'paths, missing:', bad);
if (bad) process.exit(1);
console.log('all assets resolve OK');
