/* Split exam bundles in data/ so each file has <=100 items, update exam-index.json */
const fs = require('fs'), path = require('path');
const D = path.join(__dirname, '..', 'data');
const load = f => JSON.parse(fs.readFileSync(path.join(D, f), 'utf8'));

function chunk(bundle, groups, out) {
  // groups: array of arrays of exam indexes
  groups.forEach((idxs, i) => {
    const exams = idxs.map(i => bundle.exams[i]);
    const used = new Set(exams.flatMap(e => e.files || []));
    const files = bundle.files.filter(f => used.has(f.id));
    const items = exams.reduce((n, e) => n + e.items.length, 0);
    if (items > 100) throw new Error(out[i] + ' has ' + items + ' items');
    fs.writeFileSync(path.join(D, out[i]), JSON.stringify({ kind: bundle.kind, v: bundle.v, files, exams }, null, 1));
    console.log(out[i], '-> exams:', exams.map(e => e.unit).join(','), '| items:', items, '| files:', files.length);
  });
}

// by-grade1: exams 1-1(30) 1-2(28) 1-3(38) 1-4(25) -> 96 + 25
const g1 = load('by-grade1.json');
chunk(g1, [[0, 1, 2], [3]], ['by-grade1a.json', 'by-grade1b.json']);

// by-grades256: g2 (98) | g5: 5-1..5-4 (75) + 5-5..5-6 (37) | g6: 6-1..6-4 (71) + 6-5..6-6 (40)
const g256 = load('by-grades256.json');
const gIdx = g => g256.exams.map((e, i) => e.grade === g ? i : -1).filter(i => i >= 0);
const i2 = gIdx(2), i5 = gIdx(5), i6 = gIdx(6);
chunk(g256, [i2, i5.slice(0, 4), i5.slice(4), i6.slice(0, 4), i6.slice(4)],
  ['by-grade2.json', 'by-grade5a.json', 'by-grade5b.json', 'by-grade6a.json', 'by-grade6b.json']);

// verify: concatenated chunks deep-equal originals
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const c1 = ['by-grade1a.json', 'by-grade1b.json'].map(load);
if (!eq(c1.flatMap(b => b.exams), g1.exams) || !eq(c1.flatMap(b => b.files), g1.files)) throw new Error('g1 mismatch');
const c256 = ['by-grade2.json', 'by-grade5a.json', 'by-grade5b.json', 'by-grade6a.json', 'by-grade6b.json'].map(load);
if (!eq(c256.flatMap(b => b.exams), g256.exams)) throw new Error('g256 exams mismatch');
if (!eq([...c256.flatMap(b => b.files)].sort((a, b) => a.id < b.id ? -1 : 1), [...g256.files].sort((a, b) => a.id < b.id ? -1 : 1))) throw new Error('g256 files mismatch');
console.log('verify OK');

// update index + remove originals
const idx = load('exam-index.json').filter(f => f !== 'by-grade1.json' && f !== 'by-grades256.json');
idx.unshift('by-grade1a.json', 'by-grade1b.json', 'by-grade2.json', 'by-grade5a.json', 'by-grade5b.json', 'by-grade6a.json', 'by-grade6b.json');
fs.writeFileSync(path.join(D, 'exam-index.json'), JSON.stringify(idx, null, 1) + '\n');
fs.unlinkSync(path.join(D, 'by-grade1.json'));
fs.unlinkSync(path.join(D, 'by-grades256.json'));
console.log('exam-index.json:', idx.join(', '));
