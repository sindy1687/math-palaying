/* 把 data/exam-index.json 列出的檢測卷 bundle 合併，加上 party-news.json，
   打包成 data/site-data.js（window.MF_SITE_EXAMS / window.MF_PARTY_NEWS）。
   直接用檔案總管開 index.html（file://）時瀏覽器擋 fetch，
   fmSiteLoad / partyLoadNews 會改用 <script> 載入這個檔案。
   考卷或消息有更新時重跑一次：node tools/_pack_data.js */
const fs = require('fs'), path = require('path');
const D = path.join(__dirname, '..', 'data');
const index = JSON.parse(fs.readFileSync(path.join(D, 'exam-index.json'), 'utf8'));
const bundle = { kind: 'mf-formal-exam', v: 1, files: [], exams: [] };
for (const x of [].concat(index)) {
  const b = typeof x === 'string' ? JSON.parse(fs.readFileSync(path.join(D, x.replace(/^\.?\/?(data\/)?/, '')), 'utf8')) : x;
  if (b && b.items && b.title && !b.exams) bundle.exams.push(b);            // 單份檢測卷
  else { bundle.files.push(...(b && b.files || [])); bundle.exams.push(...(b && b.exams || [])); }
}
const news = JSON.parse(fs.readFileSync(path.join(D, 'party-news.json'), 'utf8'));
/* 同名／同 id 消息不可重複：發現就直接失敗，不產生 site-data.js */
const dup = key => { const seen = new Map(); for (const n of news) { const v = String(n[key] || '').trim(); if (v) seen.set(v, (seen.get(v) || 0) + 1); } return [...seen].filter(([, c]) => c > 1).map(([v, c]) => `${v}×${c}`); };
const bad = [...dup('id').map(v => 'id ' + v), ...dup('title').map(v => '標題「' + v + '」')];
if (bad.length) { console.error('party-news.json 有重複項目，請先修正：' + bad.join('、')); process.exit(1); }
fs.writeFileSync(path.join(D, 'site-data.js'),
  'window.MF_SITE_EXAMS=' + JSON.stringify(bundle) + ';\nwindow.MF_PARTY_NEWS=' + JSON.stringify(news) + ';\n');
console.log('site-data.js:', bundle.exams.length, 'exams,', bundle.files.length, 'files,', news.length, 'news');
