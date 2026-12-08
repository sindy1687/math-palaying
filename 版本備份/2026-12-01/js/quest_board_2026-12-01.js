/* ===== 森林公會｜委託板 + 任務書（分頁、追蹤、委託接取） ===== */
/* 追蹤與委託狀態存在 ST.qb */
/* 注意：函式一律用 qst 前綴，避免跟 main.js 既有的題庫系統（qb*／QB）撞名！ */
const QST_BOARD = [
  { id: 'berry', kind: '採集', name: '補給店缺野莓', where: '古樹步道', who: '刺蝟店主', does: '採野莓 ×3，交給刺蝟店主', reward: '20 森林幣＋橡果經驗果 ×1', open: true, need: { berry: 3 }, give: { xp1: 1 } },
  { id: 'moss', kind: '探索', name: '把苔球怪引開', where: '古樹步道', who: '刺蝟店主', does: '領野莓乾，把它放在草地標記處', reward: '25 XP＋野莓湯 ×1', open: false, why: '野莓乾道具尚未開放' },
  { id: 'bag', kind: '尋物', name: '找回裁縫的布袋', where: '森林市集', who: '雪米', does: '問雪米位置，調查古樹步道上方支路的寶箱', reward: '30 XP＋蘑菇帽', open: false, why: '森林市集與雪米尚未開放' },
  { id: 'bubble', kind: '討伐', name: '碼頭旁的泡泡蟹', where: '月光港口碼頭', who: '波波', does: '擊退泡泡蟹 ×2，回找波波交付', reward: '40 XP＋30 森林幣', open: false, why: '泡泡蟹尚未做好' },
  { id: 'reply', kind: '後續', name: '小湛的回信', where: '月光港口', who: '小湛', does: '拿回信，交給森林市集的雪米', reward: '30 XP＋森林餅乾 ×2', open: false, why: '森林市集與小湛任務線尚未開放' },
];
const QST_TABS = [['board', '委託'], ['done', '已完成']];
function qstSt() {
  const B = ST.qb || (ST.qb = { track: null, acc: [], done: [], sel: null, tab: 'board' });
  if (B.tab === 'main') B.tab = 'board'; if (B.sel === 'main') B.sel = null; if (B.track === 'main') B.track = null;
  return B;
}
function qTalk(who, text, after) {
  modal(`<div class="qtalk"><b>${who}</b><p>${text}</p><div class="row center"><button class="btn main" id="qOk">好</button></div></div>`);
  const ok = $('#qOk'); if (ok) ok.onclick = () => { closeModal(); if (after) after(); };
}
function qstHave(k) { return (typeof advHave === 'function' ? advHave(k) : ((ST.adv && ST.adv.bag && ST.adv.bag[k]) || 0)); }
function qstProgText(b) {
  if (!b.need) return '';
  return Object.entries(b.need).map(([k, n]) => `${ADV_IT[k].n} ${Math.min(qstHave(k), n)}／${n}`).join('、');
}
function qstCanTurnIn(b) { return b.need && Object.entries(b.need).every(([k, n]) => qstHave(k) >= n); }
function qstTurnIn(id) {
  const b = QST_BOARD.find(x => x.id === id); if (!b || !qstCanTurnIn(b)) return;
  Object.entries(b.need).forEach(([k, n]) => advAdd(k, -n));
  const m = b.reward.match(/(\d+)\s*森林幣/); if (m) ST.leaves = (ST.leaves || 0) + (+m[1]);
  const xpm = b.reward.match(/(\d+)\s*XP/); if (xpm && typeof advGiveXp === 'function') advGiveXp(+xpm[1], true);
  if (b.give) Object.entries(b.give).forEach(([k, n]) => advAdd(k, n));
  const B = qstSt(); B.acc = B.acc.filter(x => x !== id); B.done.push(id);
  if (B.track === id) B.track = null;
  save(); if (typeof hud === 'function') hud(); qHud(); sfx('win'); toast(`✅ 完成「${b.name}」，獲得 ${b.reward}`);
}
/* 追蹤中的任務一句話：收合成左上角小書本，點開才在右上角顯示 */
let QHUD_OPEN = false;
function qHud() {
  let btn = document.getElementById('questHud'), panel = document.getElementById('questHudPanel');
  if (!btn) { btn = document.createElement('button'); btn.id = 'questHud'; btn.type = 'button'; btn.setAttribute('aria-label', '目前任務'); btn.innerHTML = '📖'; document.body.appendChild(btn);
    btn.onclick = () => { QHUD_OPEN = !QHUD_OPEN; sfx('tap'); qHud(); }; }
  if (!panel) { panel = document.createElement('div'); panel.id = 'questHudPanel'; document.body.appendChild(panel); }
  const B = qstSt();
  let title = '', line = '';
  const b = QST_BOARD.find(x => x.id === B.track);
  if (b && B.acc.includes(b.id)) {
    title = b.kind + '｜' + b.name;
    line = qstCanTurnIn(b) ? `回${b.where}，交給${b.who}` : (b.where + '｜' + (b.need ? qstProgText(b) : b.does));
  }
  btn.style.display = line ? '' : 'none';
  const open = QHUD_OPEN && line;
  panel.style.display = open ? '' : 'none';
  panel.innerHTML = open ? `<small>${title}</small><b>${line}</b>` : '';
  btn.classList.toggle('on', open);
}
function qstList(tab) {
  const B = qstSt();
  if (tab === 'board') return QST_BOARD.filter(b => !B.done.includes(b.id));
  return QST_BOARD.filter(b => B.done.includes(b.id)).map(b => ({ id: b.id, name: b.name, kind: b.kind + '・已完成' }));
}
function qstDetail(id) {
  const b = QST_BOARD.find(x => x.id === id); if (!b) return '';
  const B = qstSt(), acc = B.acc.includes(b.id), done = B.done.includes(b.id);
  const canTurn = acc && qstCanTurnIn(b);
  return `<h3>${b.name}｜${b.kind}${done ? '・已完成' : acc ? '・進行中' : ''}</h3>
    <p>去 <b>${b.where}</b>，找 <b>${b.who}</b>。</p>
    <p>做：${b.does}</p>` +
    (acc && b.need ? `<p class="qb-todo">${canTurn ? `➜ 回${b.where}，交給${b.who}` : '➜ ' + qstProgText(b)}</p>` : '') +
    `<p>獎勵：${b.reward}</p>` +
    (b.open || done ? '' : `<p class="mnote">🔒 ${b.why}</p>`) +
    `<div class="row center">${done ? '' : canTurn
      ? `<button class="btn sm main" data-qbturnin="${b.id}">交付委託</button>`
      : acc
        ? `<button class="btn sm" data-qbtrack="${b.id}">${B.track === b.id ? '✓ 追蹤中' : '追蹤任務'}</button>`
        : `<button class="btn sm main" data-qbaccept="${b.id}" ${b.open ? '' : 'disabled'}>接受委託</button>`}</div>`;
}
function qstBook() {
  const B = qstSt();
  const tabs = `<div class="qb-tabs">${QST_TABS.map(([k, t]) => `<button class="btn sm ${B.tab === k ? 'main' : ''}" data-qbtab="${k}">${t}</button>`).join('')}</div>`;
  const list = qstList(B.tab);
  const rows = list.length ? list.map(q => `<li><button class="qb-row ${B.sel === q.id ? 'on' : ''}" data-qbsel="${q.id}">${q.kind}｜${q.name}</button></li>`).join('') : '<li class="mnote">這裡還沒有任務</li>';
  const sel = list.some(q => q.id === B.sel) ? B.sel : (list[0] ? list[0].id : null);
  return `<div class="qbook">${tabs}<div class="qb-page qb-l"><ul class="qb-list">${rows}</ul></div><div class="qb-page qb-r">${sel ? qstDetail(sel) : ''}</div></div>`;
}
function qstRender() { closeModal(); advGuildQuestPanel(); }
function qstWire(root = document) {
  root.querySelectorAll('[data-qbtab]').forEach(b => b.onclick = () => { const B = qstSt(); B.tab = b.dataset.qbtab; B.sel = null; save(); qstRender(); });
  root.querySelectorAll('[data-qbsel]').forEach(b => b.onclick = () => { qstSt().sel = b.dataset.qbsel; save(); qstRender(); });
  root.querySelectorAll('[data-qbtrack]').forEach(b => b.onclick = () => { qstSt().track = b.dataset.qbtrack; save(); qHud(); sfx('tap'); qstRender(); });
  root.querySelectorAll('[data-qbaccept]').forEach(b => b.onclick = () => {
    const id = b.dataset.qbaccept, B = qstSt();
    if (!B.acc.includes(id)) B.acc.push(id);
    B.track = id; B.sel = id; save(); qHud(); sfx('ok'); toast('接下委託：' + QST_BOARD.find(x => x.id === id).name); qstRender();
  });
  root.querySelectorAll('[data-qbturnin]').forEach(b => b.onclick = () => { qstTurnIn(b.dataset.qbturnin); qstRender(); });
}
/* 補給店：野莓 ×3 湊滿後，點刺蝟店主可以直接交付 */
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('#hs-shop'); if (!t) return;
  if (typeof Q_PASS !== 'undefined' && Q_PASS === t.id) return;
  const b = QST_BOARD.find(x => x.id === 'berry'), B = qstSt();
  if (b && B.acc.includes('berry') && qstCanTurnIn(b)) {
    e.stopPropagation(); e.preventDefault();
    qTalk('🦔 刺蝟店主・補給店', '野莓都採齊啦？謝謝你！', () => qstTurnIn('berry'));
  }
}, true);
function qstLvLine() {
  if (typeof advLvOf !== 'function') return '';
  const A = advSt(), lv = advLvOf(A.xp || 0);
  return `<div class="qb-lv">🐿️ Lv.${lv}　經驗 ${A.xp || 0}／${advLvNextAt(lv)}</div>`;
}
function advGuildQuestPanel() {
  qstSt();
  advGuildPanel('📜 任務書', qstLvLine() + qstBook(), () => qstWire());
}
if (typeof GI_PANEL === 'object') GI_PANEL.board = advGuildQuestPanel;
(function () {
  const css = document.createElement('style');
  css.textContent = '#questHud{position:fixed;left:12px;top:64px;z-index:850;width:44px;height:44px;border-radius:50%;background:rgba(251,243,223,.96);border:3px solid #8a5a2b;font-size:22px;line-height:1;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.25)}' +
    '#questHud.on{background:#f3e2b3}' +
    '#questHudPanel{position:fixed;right:12px;top:64px;z-index:850;max-width:min(280px,55vw);background:rgba(251,243,223,.96);border:3px solid #8a5a2b;border-radius:14px;padding:8px 12px;pointer-events:none;box-shadow:0 4px 14px rgba(0,0,0,.25)}' +
    '#questHudPanel small{display:block;color:#8a6a48;font-size:12px}#questHudPanel b{display:block;color:#3b2612;font-size:16px;margin-top:2px}' +
    '.qb-lv{text-align:center;font-weight:800;color:#7a5a2b;margin-bottom:6px}' +
    '.qb-tabs{display:flex;gap:6px;justify-content:center;margin-bottom:8px}' +
    '.qb-list{list-style:none;padding:0;margin:0}.qb-list li{margin:4px 0}' +
    '.qb-row{width:100%;text-align:left;background:transparent;border:2px solid transparent;border-radius:10px;padding:6px 8px;font-weight:700;cursor:pointer}' +
    '.qb-row.on{border-color:#8a5a2b;background:rgba(138,90,43,.12)}' +
    '.qb-steps li.done{color:#7a8a6a}.qb-steps li.cur{font-weight:900}';
  document.head.appendChild(css);
  try { qHud(); } catch (e) {}
})();
