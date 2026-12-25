// 刪除雲端學生：node tools/_del_stu.js 名字1 名字2 ...
// 會在終端詢問老師帳號（Enter=admin）與老師密碼；密碼只傳給雲端，不寫檔。
const GAS = 'https://script.google.com/macros/s/AKfycbx5YGw52RWlCxy9D_ulkjNUWeClQbbEQnLGK8_7M0hDh9mC6nUn9QjcUu4emHDeBhsI3g/exec';
const readline = require('readline');
const ask = q => new Promise(r => { const rl = readline.createInterface({ input: process.stdin, output: process.stdout }); rl.question(q, a => { rl.close(); r(a.trim()); }); });
async function call(action, data = {}) {
  const r = await fetch(GAS, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ action }, data)) });
  return r.json();
}
(async () => {
  const names = process.argv.slice(2);
  if (!names.length) { console.log('用法：node tools/_del_stu.js 學生名稱 [學生名稱...]'); process.exit(1); }
  const acc = (await ask('老師帳號（Enter=admin）：')) || 'admin';
  const pw = await ask('老師密碼：');
  const login = await call('tlogin', { acc, pw });
  if (!login.ok || !login.tok) return console.log('登入失敗：', login.err || login);
  console.log(`已登入 ${login.name || login.acc}${login.admin ? '（管理員）' : ''}`);
  const tok = login.tok;
  const list = await call('tstudents', { tok });
  if (!list.ok) return console.log('讀取學生失敗：', list.err || list);
  const us = [], miss = [];
  for (const n of names) {
    const hits = list.rows.filter(r => r.n === n);
    if (!hits.length) { miss.push(n); continue; }
    hits.forEach(h => us.push(h.u));
  }
  if (miss.length) console.log('找不到：', miss.join('、'));
  if (!us.length) { console.log('沒有可刪的學生。'); process.exit(1); }
  console.log('準備刪除：', us.map(u => { const r = list.rows.find(x => x.u === u); return `${r ? r.n : u}（${u}）`; }).join('、'));
  const yes = (await ask('確定刪除？輸入 yes 確認：')) === 'yes';
  if (!yes) return console.log('已取消。');
  for (const u of us) {
    const r = await call('tdelstu', { tok, u });
    console.log(r.ok ? `✅ 已刪除 ${r.n || u}` : `❌ ${u} 刪除失敗：${r.err}`);
  }
  process.exit(0);
})().catch(e => { console.log('錯誤：', e.message); process.exit(1); });
