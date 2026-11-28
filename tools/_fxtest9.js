// 水獺觀察簿測試：各年級題型 + 觀察章
const CDP = 'http://localhost:9223', URL = 'http://localhost:8765/index.html';
const { execFile } = require('child_process');
const ws = new WebSocket('ws://localhost:9223/devtools/page/PLACEHOLDER');
function mkws(t) { return new Promise((res, rej) => { const w = new WebSocket(t); w.onopen = () => res(w); w.onerror = rej; }); }
let id = 0; const pend = {};
async function send(w, m, p) { return new Promise((res, rej) => { const i = ++id; pend[i] = { res, rej }; w.send(JSON.stringify({ id: i, method: m, params: p })); }); }
async function evaljs(w, expr) { const r = await send(w, 'Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); return r.result ? r.result.value : undefined; }
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function getWs() {
  const l = await (await fetch(CDP + '/json')).json();
  const page = l.find(t => t.type === 'page' && t.url.includes('index.html'));
  return page.webSocketDebuggerUrl;
}
async function run() {
  execFile('powershell', ['-Command', 'Start-Process "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" -ArgumentList "--remote-debugging-port=9223","--headless=new","--window-size=1280,900","' + URL + '"'], () => { });
  await sleep(3500);
  const w = await mkws(await getWs());
  w.onmessage = e => { const d = JSON.parse(e.data); if (d.id && pend[d.id]) { pend[d.id].res(d.result || d); delete pend[d.id]; } };
  await send(w, 'Runtime.enable', {});
  // 等 ST
  for (let i = 0; i < 30; i++) { if (await evaljs(w, 'typeof ST!=="undefined"&&!!ST.avatar')) break; await sleep(400); }
  await evaljs(w, `ST.leaves=100;save();fishOpen()`);
  await sleep(600);

  // === 年級 2：數一數 ===
  await evaljs(w, `ST.grade=2;save();ST.fish.obs=null;obsBook()`);
  await sleep(400);
  console.log('COUNT_BOOK:', await evaljs(w, `(()=>{const b=document.querySelectorAll('.obrow');return b.length+'|'+document.querySelector('.obrow span').textContent})()`));
  await evaljs(w, `document.querySelector('[data-ob]').click()`);
  await sleep(400);
  const cq = await evaljs(w, `(()=>{const q=window._OB.q;return q.t+'|a'+q.a+'|b'+q.b+'|ans'+q.ans+'|opts'+document.querySelectorAll('.obopt').length+'|fish'+document.querySelectorAll('.obf').length})()`);
  console.log('COUNT_Q:', cq);
  const ans = +(cq.match(/ans(\d+)/)[1]);
  await evaljs(w, `[...document.querySelectorAll('.obopt')].find(b=>+b.dataset.v===${ans}).click()`);
  await sleep(500);
  console.log('COUNT_DONE:', await evaljs(w, `obsSt().prog`));

  // === 年級 5：算一算 ===
  await evaljs(w, `ST.grade=5;save();ST.fish.obs=null;obsBook()`);
  await sleep(400);
  await evaljs(w, `document.querySelector('[data-ob]').click()`);
  await sleep(400);
  console.log('FRAC_Q:', await evaljs(w, `(()=>{const q=window._OB.q;return q.t+'|T'+q.T+'|P'+q.P})()`));
  await evaljs(w, `(()=>{const q=window._OB.q;document.querySelectorAll('.obf.tgt').forEach(b=>b.click());document.querySelector('#obn').value=q.P;document.querySelector('#obd').value=q.T;document.querySelector('#obgo').click()})()`);
  await sleep(500);
  console.log('FRAC_DONE:', await evaljs(w, `(()=>{const o=obsSt();return o.prog+'|'+o.qs.map(q=>q.done)})()`));

  // === 年級 4：量一量 ===
  await evaljs(w, `ST.grade=4;save();ST.fish.obs=null;obsBook()`);
  await sleep(400);
  await evaljs(w, `document.querySelector('[data-ob]').click()`);
  await sleep(400);
  console.log('MEASURE_Q:', await evaljs(w, `(()=>{const q=window._OB.q;return q.t+'|len'+q.len+'|rule'+!!document.querySelector('#obrule')+'|fish'+!!document.querySelector('#obfish')})()`));
  // 模擬拖尺對準（設 ob-ok）+ 輸入正確長度
  await evaljs(w, `(()=>{const q=window._OB.q;document.querySelector('#obrule').classList.add('ob-ok');document.querySelector('#obn').value=q.len;document.querySelector('#obgo').click()})()`);
  await sleep(500);
  console.log('MEASURE_DONE:', await evaljs(w, `obsSt().prog`));

  // === 年級 8：讀一讀資料 ===
  await evaljs(w, `ST.grade=8;save();ST.fish.obs=null;obsBook()`);
  await sleep(400);
  await evaljs(w, `document.querySelector('[data-ob]').click()`);
  await sleep(400);
  const dq = await evaljs(w, `(()=>{const q=window._OB.q;return q.t+'|'+q.ca+'-'+q.ha+'|'+q.cb+'-'+q.hb+'|win:'+q.win+'|rate:'+q.rate})()`);
  console.log('DATA_Q:', dq);
  const win = dq.match(/win:(\w)/)[1], rate = dq.match(/rate:(\d+)/)[1];
  await evaljs(w, `(()=>{document.querySelector('.obpick[data-pick="${win}"]').click();document.querySelector('#obn').value=${rate};document.querySelector('#obgo').click()})()`);
  await sleep(500);
  console.log('DATA_DONE:', await evaljs(w, `(()=>{const o=obsSt();return o.prog+'|'+o.qs.map(q=>q.done)})()`));

  // === 完成 3 題 → 觀察章 ===
  await evaljs(w, `(()=>{obsBook();document.querySelectorAll('[data-ob]')[0].click()})()`);
  await sleep(400);
  await evaljs(w, `(()=>{const q=window._OB.q;document.querySelector('.obpick[data-pick="'+q.win+'"]').click();document.querySelector('#obn').value=q.rate;document.querySelector('#obgo').click()})()`);
  await sleep(400);
  await evaljs(w, `(()=>{obsBook();document.querySelectorAll('[data-ob]')[0].click()})()`);
  await sleep(400);
  await evaljs(w, `(()=>{const q=window._OB.q;document.querySelector('.obpick[data-pick="'+q.win+'"]').click();document.querySelector('#obn').value=q.rate;document.querySelector('#obgo').click()})()`);
  await sleep(600);
  console.log('STAMP:', await evaljs(w, `(()=>{const f=fishSt();return 'prog'+f.obs.prog+'|stampN'+f.stampN+'|stampDay'+f.stampDay})()`));

  // 截圖觀察簿
  await evaljs(w, `obsBook()`);
  await sleep(400);
  const shot = await send(w, 'Page.captureScreenshot', { format: 'png' });
  require('fs').writeFileSync('tools/results/obs-book.png', Buffer.from(shot.data, 'base64'));
  console.log('SHOT saved');
  process.exit(0);
}
run().catch(e => { console.log('ERR', e.message); process.exit(1); });
