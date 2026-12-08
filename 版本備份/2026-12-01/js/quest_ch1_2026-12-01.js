/* ===== 第一章｜小松鼠送信任務（任務進度、對話、怪物） ===== */
const Q1_STEPS = ['去村口找阿楓', '去補給店找刺蝟', '去古樹石門前找奧奧', '打敗古樹守衛', '去月光港口找波波', '把信交給藍篷船上的小湛'];
ADV_MON.moss = { n: '苔球怪', hp: 3, img: 'adv/quest/mob-puff.webp', drop: { berry: [1, 3], herb: [0, 1] } };
ADV_MON.guardian = { n: '古樹守衛', hp: 6, img: 'adv/quest/guardian_idle.png', drop: { herb: [1, 2] } };
ADV_MON.stonewarden = { n: '石像守衛', hp: 3, img: 'adv/quest/guardian.webp', drop: { ore: [1, 2], herb: [0, 1] } };
const qS = () => ST.q1 || (ST.q1 = { s: 0 });
/* 石像守衛隨機放在月光港口，不靠近世界王、攤位與出口（位置第一次生成後就記住） */
function qSwPos() {
  const Q = qS();
  if (!Q.sw) {
    const avoid = [[50, 66], [86, 22], [84, 74], [28, 80], [60, 86]], pts = [];
    for (let tries = 0; pts.length < 2 && tries < 4000; tries++) {
      const x = Math.round(10 + Math.random() * 80), y = Math.round(22 + Math.random() * 60);
      if ([...avoid, ...pts].every(([bx, by]) => Math.hypot((x - bx) * 1.78, y - by) > 22)) pts.push([x, y]);
    }
    Q.sw = pts; save();
  }
  return Q.sw;
}
/* 依任務進度調整星空古樹上的怪：苔球怪一直都在，守衛只在第三步之後出現 */
function qSyncMons() {
  const T = ADV_MAPS.tree, s = qS().s;
  T.mons = (T.mons || []).filter(m => m[0] !== 'guardian' && m[0] !== 'moss' && m[0] !== 'stonewarden');
  T.mons.push(['moss', 30, 70]);
  ADV_MAPS.port.mons = qSwPos().map(([x, y]) => ['stonewarden', x, y]);
  if (s === 3) T.mons.push(['guardian', 48, 42]);
}
/* qHud()：目前任務的收合小書圖示，實作在 quest_board.js（此檔載入順序在前，先給個空殼避免呼叫出錯） */
function qHud() {}
function qSet(s) { qS().s = s; save(); qSyncMons(); qHud(); }
function qTalk(who, text, after) {
  modal(`<div class="qtalk"><b>${who}</b><p>${text}</p><div class="row center"><button class="btn main" id="qOk">好</button></div></div>`);
  const ok = $('#qOk'); if (ok) ok.onclick = () => { closeModal(); if (after) after(); };
}
/* 首頁：公告板（阿楓）、商城（刺蝟）；第一次點會先對話 */
let Q_PASS = null;
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('#hs-board,#hs-shop'); if (!t) return;
  if (Q_PASS === t.id) { Q_PASS = null; return; }
  const s = qS().s;
  if (t.id === 'hs-board' && s === 0) {
    e.stopPropagation(); e.preventDefault();
    qTalk('🦊 狐狸阿楓・村口公告牌', '能幫我把這封信送給港口的小湛嗎？', () => { toast('接下委託：取得雪米的信'); qSet(1); });
  } else if (t.id === 'hs-shop' && s === 1) {
    e.stopPropagation(); e.preventDefault();
    qTalk('🦔 刺蝟店主・補給店', '帶上野莓乾，遇到苔球怪可以用它引開。', () => { toast('領取野莓乾 ×1'); qSet(2); Q_PASS = 'hs-shop'; t.click(); });
  }
}, true);
/* NPC：可以點來問話，問完任務會推進 */
const QN = { fox: { ic: '🦊', n: '阿楓' }, hedgehog: { ic: '🦔', n: '刺蝟' }, owl: { ic: '🦉', n: '奧奧' }, beaver: { ic: '🦦', n: '波波' }, rabbit: { ic: '🐇', n: '小湛' } };
function qNpcBtn(kind, x, y) {
  const b = document.createElement('button'); b.className = 'qnpc'; b.style.left = x + '%'; b.style.top = y + '%';
  b.innerHTML = `${QN[kind].ic}<span>${QN[kind].n}</span><i>！</i>`; b.setAttribute('aria-label', '和' + QN[kind].n + '說話');
  b.onclick = e => { e.stopPropagation(); qAsk(kind); };
  return b;
}
function qAsk(kind) {
  const s = qS().s, R = CH1_ROWS;
  if (kind === 'fox' && s === 0) return qTalk('🦊 狐狸阿楓・村口公告牌', R[0][1], () => { toast('接下委託：取得雪米的信'); qSet(1); qHomeNpc(); });
  if (kind === 'hedgehog' && s === 1) return qTalk('🦔 刺蝟店主・補給店', R[1][1], () => { toast('領取野莓乾 ×1'); qSet(2); qHomeNpc(); });
  if (kind === 'owl' && s === 2) return qTalk('🦉 貓頭鷹奧奧・古樹石門前', R[2][1], () => { qSet(3); advMap('tree'); });
  if (kind === 'beaver' && s === 4) return qTalk('🦦 水獺波波・碼頭', R[4][1], () => { qSet(5); advMap('port'); });
  if (kind === 'rabbit' && s === 5) return qTalk('🐇 白兔小湛・藍篷船旁', R[5][1], () => { qSet(6); toast('📮 第一章完成！拿到小湛的回信'); advMap('port'); });
}
/* 首頁：阿楓在公告板、刺蝟在補給店，NPC 站在建築旁邊 */
function qHomeNpc() {
  if (!WMW || !WMW.box || !WMW.box.isConnected) return;
  const s = qS().s, id = s === 0 ? 'hs-board' : s === 1 ? 'hs-shop' : null; if (!id) return;
  const el = document.getElementById(id); if (!el) return;
  const b = WMW.box.getBoundingClientRect(), r = el.getBoundingClientRect(); if (!b.width) return;
  WMW.box.querySelectorAll('.qnpc').forEach(n => n.remove());
  WMW.box.appendChild(qNpcBtn(s === 0 ? 'fox' : 'hedgehog', (r.left + r.width / 2 - b.left) / b.width * 100, Math.max(4, (r.top - b.top) / b.height * 100 - 4)));
}
{ const _goHome0 = goHome; goHome = function () { _goHome0(); try { qHomeNpc(); } catch (e) {} }; }
/* 星空古樹、月光港口：依任務進度放 NPC */
function qNpcOnMap(name) {
  const s = qS().s, box = document.querySelector('.mbsc-box'); if (!box) return;
  const spot = name === 'tree' && s === 2 ? ['owl', 60, 26] : name === 'port' && s === 4 ? ['beaver', 22, 52] : name === 'port' && s === 5 ? ['rabbit', 62, 52] : null;
  if (spot) box.appendChild(qNpcBtn(spot[0], spot[1], spot[2]));
}
const _advMap0 = advMap;
advMap = function (name) {
  qSyncMons(); _advMap0(name);
  qNpcOnMap(name); qHud();
};
/* 古樹守衛打贏：第四步完成 */
const _advEnd0 = advEnd;
advEnd = function (win) {
  const m = typeof AB !== 'undefined' && AB ? AB.mon : null;
  _advEnd0(win);
  if (win && m === 'guardian' && qS().s === 3) {
    qSet(4);
    setTimeout(() => qTalk('🗿 古樹守衛', '石門開了。海邊風大，披風帶上吧。', () => toast('🧣 取得古樹守護披風')), 900);
  }
};
(function () {
  const css = document.createElement('style');
  css.textContent = '.qtalk{text-align:center}.qtalk b{display:block;font-size:17px;color:#7a3e10}.qtalk p{font-size:18px;line-height:1.7;margin:10px 0 14px}' +
    '.qnpc{position:absolute;transform:translate(-50%,-100%);z-index:30;background:rgba(251,243,223,.95);border:3px solid #8a5a2b;border-radius:14px;padding:2px 8px 4px;font-size:26px;line-height:1.1;cursor:pointer;animation:qbob 1s ease-in-out infinite}'+
    '.qnpc span{display:block;font-size:12px;font-weight:800;color:#3b2612}.qnpc i{position:absolute;right:-8px;top:-10px;background:#f59e0b;color:#fff;border-radius:50%;width:22px;height:22px;font-style:normal;font-size:14px;line-height:22px;text-align:center;font-weight:900}'+
    '.qpin{width:36px;height:36px;border-radius:50%;border:3px solid #fff;background:#f59e0b;color:#fff;font-weight:900;font-size:20px;animation:qbob 1s ease-in-out infinite;cursor:pointer}' +
    '@keyframes qbob{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}';
  document.head.appendChild(css);
  try { qSyncMons(); qHud(); } catch (e) {}
})();
