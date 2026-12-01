/* 冒險 RPG・第一條路線「古樹藤甲守衛」：村莊負責生活與學習，冒險地圖負責探索與戰鬥。
 * 數學操作直接改變戰況：分數條對齊才破盾、依份數放料才煮得成、算出需要/缺多少才合成得了。
 * 存檔 ST.adv = { bag, hp, hpT, q, gt, log }；胡蘿蔔與農場倉庫（ST.farm.barn.carrot）共用。
 * 底圖暫用聖誕活動的古樹/港口圖（ADV_MAPS[].bg），之後換成冒險版新圖只要改路徑或用主題換裝 adv.bg.<map>。 */
const ADV_IT = {
  berry:  { n: '野莓', e: '🫐', img: 'items/berry.webp', sell: 2, from: '古樹的藤甲史萊姆' },
  vine:   { n: '藤蔓', e: '🌿', img: 'items/vine.webp', sell: 3, from: '古樹的藤甲史萊姆' },
  twig:   { n: '木枝', e: '🪵', img: 'items/planks.webp', sell: 2, from: '古樹的枯木堆、史萊姆' },
  herb:   { n: '藥草', e: '🌱', img: 'items/herb.webp', sell: 3, from: '古樹的藥草叢、史萊姆' },
  ore:    { n: '礦石', e: '🪨', img: 'items/ore.webp', sell: 5, from: '古樹溪邊的礦石' },
  water:  { n: '清水', e: '💧', img: 'items/water.webp', sell: 1, from: '公會食材鋪' },
  carrot: { n: '胡蘿蔔', e: '🥕', from: '開心農場、公會食材鋪' },
  soup:   { n: '野莓蘿蔔湯', e: '🍲', img: 'items/soup.webp', heal: 3, use: '回復 3 體力' },
  potion: { n: '療傷藥', e: '🧪', img: 'items/potion.webp', heal: 5, use: '戰鬥中回復 5 血量' },
  sword:  { n: '藤木劍', e: '🗡️', img: 'items/sword.webp', gear: 1, use: '破盾後追擊一次，多掉一份材料' },
  shield: { n: '藤編盾', e: '🛡️', img: 'items/shield.webp', gear: 1, use: '每場戰鬥擋下一次反擊' },
  xp1: { n: '橡果經驗果', e: '🌰', img: 'items/xp_acorn.webp', xp: 10, use: '使用後 +10 經驗值，在背包裡使用來升級', from: '新手委託、步道小寶箱' },
  xp2: { n: '青葉經驗卷', e: '📜', img: 'items/xp_scroll.webp', xp: 25, use: '使用後 +25 經驗值，在背包裡使用來升級', from: '公會委託、居民支線' },
  xp3: { n: '月光經驗晶', e: '🔮', img: 'items/xp_crystal.webp', xp: 60, use: '使用後 +60 經驗值，在背包裡使用來升級', from: '港口精英委託、探索寶箱' },
};
/* 角色等級：累積經驗值 70×(Lv-1) 升一級，超出部分繼續累積 */
const advLvOf = xp => { let L = 1; while (xp >= 70 * L) L++; return L; };
const advLvNextAt = L => 70 * L;
function advGiveXp(n, silent) {
  const A = advSt(); const before = advLvOf(A.xp || 0); A.xp = (A.xp || 0) + n; const after = advLvOf(A.xp);
  save(); if (!silent) { if (after > before) toast(`✨ 經驗 +${n}，升到 Lv.${after} 了！`); else toast(`✨ 經驗 +${n}（${A.xp}／${advLvNextAt(after)}）`); }
  return after > before;
}
const ADV_RCP = { // per = 每做 1 份要的材料
  soup:   { at: 'kitchen', per: { berry: 3, carrot: 2 } },
  potion: { at: 'forge', per: { herb: 2, water: 1 } },
  sword:  { at: 'forge', per: { twig: 3, vine: 2, ore: 1 } },
  shield: { at: 'forge', per: { vine: 4, twig: 2 } },
};
const ADV_MON = {
  slime: { n: '藤甲史萊姆', hp: 3, img: 'adv/adv_slime.webp', drop: { berry: [3, 5], vine: [1, 2], herb: [1, 2], twig: [0, 2] } },
};
const ADV_MAPS = {
  tree: { n: '星空古樹', bg: 'adv/maps/tree.webp',
    mons: [['slime', 52, 58], ['slime', 26, 42]],
    nodes: [['herb', 12, 62, 2], ['ore', 70, 48, 1], ['twig', 85, 30, 2], ['berry', 38, 60, 3]],
    spots: [['camp', '營地料理', 45, 78, 0, 'props/campfire.webp']],
    exits: [{ x: 72, y: 86, t: '🌀 前往月光港口', to: 'port', at: { x: 40, y: 80 } }] },
  port: { n: '月光港口', bg: 'adv/maps/port.webp',
    spots: [['forge', '合成工坊', 86, 22, 0, 'props/workshop.webp'], ['trade', '玩家交易所', 84, 74, 1, 'stalls/scales.webp'], ['boss', '世界王・潮汐巨蟹', 50, 66, 1, 'adv_crab.webp']],
    exits: [{ x: 28, y: 80, t: '🌀 前往星空古樹', to: 'tree', at: { x: 60, y: 86 } }] },
};
const ADV_Q = [ // 主線委託：古樹藤甲守衛（A.q.main = 目前步驟；0 = 還沒接）
  { id: 'accept', t: '在冒險公會接下委託' },
  { id: 'slime', t: '到星空古樹打倒一隻藤甲史萊姆', go: () => advMap('tree') },
  { id: 'soup', t: '回我的小屋料理台，煮好 2 份野莓蘿蔔湯', go: () => advKitchen() },
  { id: 'potion', t: '到月光港口的合成工坊做 1 瓶療傷藥', go: () => advMap('port') },
];
const ADV_HPMAX = 5, ADV_REGEN = 10 * 60e3, ADV_GATHER_CD = 20 * 60e3, ADV_DAILY = 3;
const ADV_MON_RESPAWN = 10 * 60e3; // 打倒的怪物過這段時間會再出現
const ADV_STACK = 99;                // 每一格最多放幾件同樣的道具
const ADV_BAG_START = 6, ADV_BAG_MAX = 20; // 背包起始格數、最多格數（每次擴充 +2 格）
const advDay = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
const advRand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const advPick = a => a[Math.floor(Math.random() * a.length)];
const advGcd = (a, b) => b ? advGcd(b, a % b) : a;
const advF = (n, d) => `<span class="frac"><b>${n}</b><i>${d}</i></span>`;

function advSt() {
  const A = ST.adv = ST.adv || {};
  A.bag = A.bag || {}; A.q = A.q || { main: 0 }; A.gt = A.gt || {}; A.log = A.log || [];
  if (A.hp == null) { A.hp = ADV_HPMAX; A.hpT = Date.now(); }
  if (A.hp >= ADV_HPMAX) A.hpT = Date.now();
  else { const k = Math.floor((Date.now() - (A.hpT || Date.now())) / ADV_REGEN); if (k > 0) { A.hp = Math.min(ADV_HPMAX, A.hp + k); A.hpT += k * ADV_REGEN; } }
  if (A.q.dd !== advDay()) { A.q.dd = advDay(); A.q.dk = 0; A.q.dr = 0; A.q.cmp = 0; }
  return A;
}
const advHave = k => k === 'carrot' ? ((typeof farmData === 'function' ? farmData() : ST.farm || { barn: {} }).barn.carrot || 0) : (advSt().bag[k] || 0);
function advAdd(k, n) {
  if (k === 'carrot') { const F = farmData(); F.barn.carrot = Math.max(0, (F.barn.carrot || 0) + n); return; }
  const b = advSt().bag; b[k] = Math.max(0, (b[k] || 0) + n); if (!b[k]) delete b[k];
}
const advEm = k => ADV_IT[k].img ? `<img class="advic-img" src="assets/adv/${ADV_IT[k].img}" alt="">` : ADV_IT[k].e;
const advIc = (k, n) => `<span class="advic" title="${ADV_IT[k].n}">${advEm(k)}${n != null ? `<b>${n}</b>` : ''}</span>`;
const advBar = (cur, max, ic, cls, id) => `<span class="${cls}"${id ? ` id="${id}"` : ''} aria-label="${cur}/${max}">${ic} ${'<i class="on"></i>'.repeat(cur)}${'<i></i>'.repeat(max - cur)}<b>${cur}/${max}</b></span>`;
const advHpBar = () => { const A = advSt(); return `<span class="advhp" aria-label="體力 ${A.hp}/${ADV_HPMAX}">❤️ ${'<i class="on"></i>'.repeat(A.hp)}${'<i></i>'.repeat(ADV_HPMAX - A.hp)}<b>${A.hp}/${ADV_HPMAX}</b></span>`; };
/* 學習紀錄：k=活動、u=單元；首次答對、提示、重試、獨立完成都記下來（老師端之後讀 ST.adv.log） */
function advLog(k, u, r) {
  const A = advSt(), first = r.ok && !A.log.some(x => x.k === k && x.u === u && x.ok);
  A.log.push({ t: Date.now(), k, u, ok: r.ok ? 1 : 0, tries: r.tries || 0, hint: r.hint || 0, first: first ? 1 : 0, solo: r.ok && !r.hint && !r.tries ? 1 : 0 });
  if (A.log.length > 300) A.log.splice(0, A.log.length - 300);
}
function advQStep(id) { // 完成主線某一步 → 前進；最後一步給獎勵
  const A = advSt(), i = A.q.main; if (!i || A.q.done || !ADV_Q[i] || ADV_Q[i].id !== id) return;
  A.q.main++; sfx('win');
  if (A.q.main >= ADV_Q.length) { A.q.done = 1; ST.leaves = (ST.leaves || 0) + 150; advAdd('shield', 1); toast('🎉 委託「古樹藤甲守衛」完成！獲得 150 葉子幣＋藤編盾'); }
  else toast(`✅ 委託進度：${ADV_Q[A.q.main].t}`);
  save(); hud();
}

/* ---------- 首頁入口：兔耳拱門（下一關）旁的冒險公會 ---------- */
function advHomeEntry() { return; // 首頁不再放冒險公會（已搬到星空古樹地圖）
  const g = document.querySelector('#screen .village-glade'); if (!g || g.querySelector('.adv-guild')) return;
  const b = document.createElement('button'); b.className = 'adv-guild'; b.dataset.ts = 'adv.guild'; b.type = 'button'; b.setAttribute('aria-label', '冒險公會');
  b.innerHTML = `<img class="adv-guild-img" src="assets/adv/props/arch.webp" alt=""><span class="adv-guild-t">冒險公會</span>${(q => !q.main || (!q.done && q.main) ? '<b class="xqmark">!</b>' : '')(advSt().q)}`;
  const arch = document.getElementById('hs-go-next'), gr = g.getBoundingClientRect();
  let x = 72, y = 60;
  if (arch) { const r = arch.getBoundingClientRect(); if (r.width) { x = (r.left - gr.left) / gr.width * 100 - 4; y = (r.top - gr.top + r.height * .45) / gr.height * 100; } }
  b.style.left = Math.max(2, Math.min(90, x)) + '%'; b.style.top = Math.max(4, Math.min(88, y)) + '%';
  g.appendChild(b);
  if (typeof themeNow === 'function' && typeof tItem === 'function') { const it = tItem(themeNow(), 'adv.guild'); if (it) { if (it.m === 'hide') b.style.display = 'none'; else tPos(b, it, g, 'adv.guild'); } }
  b.onclick = e => { e.stopPropagation(); sfx('page'); advGuild(); };
}

/* ---------- 冒險公會 ---------- */
/* 冒險公會：進門是一間大廳，點擺設開啟各個面板 */
function advGuildPanel(title, body, wire) { modal(`<h2>${title}</h2>${body}`); if (wire) wire(); }
/* 委託板（任務書）：由 js/quest_board.js 提供委託/已完成的列表面板 */
function advGuildMapPanel() {
  advGuildPanel('🗺️ 冒險板', '<div class="gi-list"><button class="advgo" data-advmap="tree"><b>🌳 星空古樹</b></button><button class="advgo" data-advmap="port"><b>⚓ 月光港口</b></button></div>', () => {
    document.querySelectorAll('[data-advmap]').forEach(b => b.onclick = () => { sfx('page'); advMap(b.dataset.advmap); });
  });
}
function advGuildShopPanel() {
  advGuildPanel('🛒 公會商店', `<p>🍃 葉子幣：<b>${(ST.leaves || 0).toLocaleString()}</b></p><div class="advshop"><div>${advIc('potion')} 療傷藥（戰鬥中補 ${ADV_IT.potion.heal} 血量）<b>20</b> 🍃 <button class="btn sm" data-advbuy="p1">買 1 瓶</button></div></div>`, () => {
    document.querySelectorAll('[data-advbuy]').forEach(b => b.onclick = () => {
      if ((ST.leaves || 0) < 20) { sfx('bad'); return toast(`葉子幣不夠，還差 ${20 - (ST.leaves || 0)} 🍃`); }
      ST.leaves -= 20; advAdd('potion', 1); save(); hud(); sfx('buy'); toast('買到療傷藥 × 1'); advGuildShopPanel(); });
  });
}
function advGuildTeamPanel() {
  advGuildPanel('👥 組隊面板', '<p class="mnote">多人功能開發中，之後可以在這裡：</p><ul class="advlog"><li>邀請同班同學組隊</li><li>一起挑戰世界王</li><li>接班級週任務</li></ul>');
}
const GI_PANEL = {
  board: () => { if (typeof advGuildQuestPanel === 'function') advGuildQuestPanel(); },
  map: advGuildMapPanel,
  shop: advGuildShopPanel,
  team: advGuildTeamPanel,
  bag: () => { sfx('tap'); advBag(advGuild); },
  badger: () => { sfx('tap'); toast('🦡 接待員：歡迎來到冒險公會！'); },
};
function advGuild() {
  if (typeof closeModal === 'function') closeModal();
  const OBJ = [
    ['board', '📜 任務書', 20, 62, 15, 'board'], ['map', '🗺️ 冒險板', 80, 60, 15, 'mapstand'], ['shop', '🛒 公會商店', 50, 73, 22, 'counter'],
    ['team', '👥 組隊', 26, 86, 14, 'table'], ['bag', '🎒 背包', 74, 86, 14, 'chest'], ['badger', '🦡 接待員', 60, 62, 11, 'badger'],
  ].map(([k, t, x, y, w, img]) => `<button class="gi-obj" style="left:${x}%;top:${y}%;width:${w}%" data-gi="${k}" aria-label="${t}"><img src="assets/adv/guild/${img}.png" alt=""><span>${t}</span></button>`).join('');
  setScreen(`<div class="full-scene guildin">
    <img class="gi-bg" src="assets/adv/guild/hall.webp" alt="冒險公會大廳">
    ${OBJ}
    <img class="gi-deco" src="assets/adv/guild/banner.png" alt="" style="left:10%;top:30%;width:8%">
    <img class="gi-deco" src="assets/adv/guild/bell.png" alt="" style="left:47%;top:63%;width:6%">
    <div class="gi-top"><b>⚔️ 冒險公會</b><span>🍃 ${(ST.leaves || 0).toLocaleString()}</span><button class="btn sm" data-gi="door">🏠 回森林村</button></div>
  </div>`, 'advguild');
  document.querySelectorAll('[data-gi]').forEach(b => b.onclick = () => {
    const k = b.dataset.gi; if (k === 'door') { sfx('tap'); return goHome(); } GI_PANEL[k]();
  });
}
(function () {
  const css = document.createElement('style');
  css.textContent = '.guildin{position:relative;overflow:hidden;background:#2a1a0c;width:100%;max-width:1100px;aspect-ratio:1672 / 941;margin:0 auto}' +
    '.guildin .gi-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}' +
    '.gi-obj{position:absolute;transform:translate(-50%,-50%);background:none;border:0;padding:0;cursor:pointer;text-align:center}' +
    '.gi-obj img{width:100%;display:block;filter:drop-shadow(0 6px 8px rgba(0,0,0,.35));transition:transform .15s}' +
    '.gi-obj:hover img,.gi-obj:focus img{transform:translateY(-4px)}' +
    '.gi-obj span{display:inline-block;margin-top:4px;background:rgba(251,243,223,.95);border:2px solid #8a5a2b;border-radius:999px;padding:2px 10px;font-weight:800;font-size:13px;color:#3b2612;white-space:nowrap}' +
    '.gi-top{position:absolute;left:12px;top:12px;display:flex;gap:10px;align-items:center;background:rgba(251,243,223,.94);border:3px solid #8a5a2b;border-radius:14px;padding:6px 12px;font-size:16px}' +
    '.gi-list{display:grid;gap:10px}.gi-list .advgo{text-align:left}.gi-deco{position:absolute;transform:translate(-50%,-50%);pointer-events:none}';
  document.head.appendChild(css);
})();

function advUse(k, back) {
  const A = advSt(); if (!advHave(k)) return;
  if (A.hp >= ADV_HPMAX) { sfx('bad'); return toast('體力已經是滿的'); }
  advAdd(k, -1); A.hp = Math.min(ADV_HPMAX, A.hp + ADV_IT[k].heal); save(); sfx('ok'); toast(`${ADV_IT[k].e} 用了${ADV_IT[k].n}，體力 ${A.hp}/${ADV_HPMAX}`); back && back();
}

/* ---------- 冒險地圖 ---------- */
const advSlimeSVG = (shield = 1, cls = '') => `<svg viewBox="0 0 120 112" class="advslime ${cls}" aria-hidden="true"><ellipse cx="60" cy="104" rx="42" ry="6" fill="rgba(0,0,0,.2)"/><path d="M14 98 Q8 40 60 20 Q112 40 106 98 Z" fill="#9ad874" stroke="#4f8f3a" stroke-width="3"/><ellipse cx="42" cy="50" rx="11" ry="6" fill="#fff" opacity=".55"/><circle cx="45" cy="70" r="5.5" fill="#2d3b2a"/><circle cx="75" cy="70" r="5.5" fill="#2d3b2a"/><circle cx="47" cy="68" r="1.8" fill="#fff"/><circle cx="77" cy="68" r="1.8" fill="#fff"/><path d="M52 82 Q60 89 68 82" stroke="#2d3b2a" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="34" cy="80" rx="6" ry="3.5" fill="#f59a9a" opacity=".6"/><ellipse cx="86" cy="80" rx="6" ry="3.5" fill="#f59a9a" opacity=".6"/>${shield ? `<g class="advvine"><path d="M9 94 Q16 30 60 14 Q104 30 111 94" fill="none" stroke="#5a7d2a" stroke-width="10" stroke-linecap="round"/><path d="M16 58 Q60 36 104 58 M12 82 Q60 62 108 82" fill="none" stroke="#739f35" stroke-width="7" stroke-linecap="round"/><circle cx="30" cy="40" r="5" fill="#d94b5a"/><circle cx="90" cy="46" r="5" fill="#d94b5a"/><circle cx="60" cy="16" r="5" fill="#d94b5a"/></g>` : ''}</svg>`;
function advMap(name) {
  const M = ADV_MAPS[name], A = advSt(), now = Date.now(); closeModal(); AWK = null;
  const bg = typeof themeArt === 'function' ? themeArt('adv.bg.' + name, M.bg) : M.bg;
  const alive = (M.mons || []).map((m, i) => [...m, i]).filter(m => !((A.mt || {})[name + m[3]] > now));
  const drops = ((A.drops || {})[name] || []).map(d => `<button class="advdrop-m" style="left:${d.x}%;top:${d.y}%" data-advpick="${d.u}" aria-label="撿起${ADV_IT[d.k].n}">${advEm(d.k)}<small>×${d.n}</small></button>`).join('');
  const mons = alive.map(([k, x, y, mi], i) => `<button class="advmon-m" style="left:${x}%;top:${y}%;animation-delay:${i * .7}s" data-advmon="${k}" data-mk="${mi}" aria-label="挑戰${ADV_MON[k].n}">${advBar(ADV_MON[k].hp, ADV_MON[k].hp, '💚', 'advmini')}<img class="advmon-img" src="assets/${ADV_MON[k].img}" alt=""><span>${ADV_MON[k].n}</span>${A.q.main === 1 ? '<b class="xqmark">!</b>' : ''}</button>`).join('');
  const nodes = (M.nodes || []).map(([k, x, y]) => { const cd = (A.gt[name + k] || 0) - now;
    return `<button class="advnode ${cd > 0 ? 'cd' : ''}" style="left:${x}%;top:${y}%" data-advnode="${k}" aria-label="採集${ADV_IT[k].n}">${advEm(k)}<small>${cd > 0 ? '⏳' + fmtLeft(cd) : ADV_IT[k].n}</small></button>`; }).join('');
  const SP = M.spots || [];
  const spots = SP.map(([k, t, x, y, lock, img]) => `<button class="advspot ${lock ? 'lock' : ''} ${img ? 'hasimg' : ''}" style="left:${x}%;top:${y}%" data-advspot="${k}">${img ? `<img class="advspot-img" src="assets/adv/${img}" alt="">` : ''}<span>${t}</span>${lock ? '<small>多人・開發中</small>' : A.q.main === 3 && k === 'forge' ? '<b class="xqmark">!</b>' : ''}</button>`).join('');
  const exits = (M.exits || []).map((x, i) => `<button class="advexit" style="left:${x.x}%;top:${x.y}%" data-advexit="${i}">${x.t}</button>`).join('');
  setScreen(`<div class="full-scene mbscene advsc advsc-${name}">
    <img class="mbsc-bg" data-ts="adv.bg.${name}" src="assets/${bg}" alt="${M.n}">
    <div class="mbsc-box">${mons}${nodes}${spots}${exits}${drops}</div>
    ${typeof miniMapHtml === 'function' ? miniMapHtml([{ t: 'me', x: ((advSt().pos || {})[name] || ADV_START[name] || { x: 50, y: 86 }).x, y: ((advSt().pos || {})[name] || ADV_START[name] || { x: 50, y: 86 }).y, e: '🐿️', id: 'am-me' }, ...(M.exits || []).map(x => ({ t: 'tp', x: x.x, y: x.y, e: '🌀' }))], `<img class="mm-bg" src="assets/${bg}" alt="">`) : ''}
    <div class="mbsc-name">⚔️ ${M.n}・冒險</div>
    <div class="xqnav"><button class="btn sm" id="advToG">🏰 冒險公會</button><button class="btn sm" id="advBagBtn">🎒 背包</button></div>
    <button class="btn sm mbback" id="advBack">🏠 回森林村</button>
  </div>`, 'adv' + name);
  const img = document.querySelector('.mbsc-bg'), box = document.querySelector('.mbsc-box');
  const fit = () => { if (!img || !box) return; const iw = img.naturalWidth || 16, ih = img.naturalHeight || 9;
    const r = img.getBoundingClientRect(), c = img.parentElement.getBoundingClientRect(), sc = Math.min(r.width / iw, r.height / ih), w = iw * sc, h = ih * sc;
    box.style.cssText = `left:${r.left - c.left + (r.width - w) / 2}px;top:${r.top - c.top + (r.height - h) / 2}px;width:${w}px;height:${h}px;`; };
  fit(); if (img && !img.complete) img.addEventListener('load', fit);
  $('#advBack').onclick = () => { sfx('tap'); goHome(); };
  $('#advToG').onclick = () => { sfx('page'); advGuild(); };
  $('#advBagBtn').onclick = () => { sfx('tap'); advBag(() => advMap(name)); };
  advWalkStart(name, box, alive, M.exits);
  document.querySelectorAll('.advsc [data-advmap]').forEach(b => b.onclick = () => { sfx('page'); advMap(b.dataset.advmap); });
  document.querySelectorAll('[data-advmon]').forEach(b => b.onclick = e => { e.stopPropagation(); sfx('tap'); const p = advPctOf(b); advWalkTo(p.x, p.y + 4, () => advBattle(b.dataset.advmon, name, +b.dataset.mk)); });
  document.querySelectorAll('[data-advpick]').forEach(b => b.onclick = e => { e.stopPropagation(); const p = advPctOf(b); advWalkTo(p.x, p.y + 2, () => advPickUp(name, b.dataset.advpick)); });
  document.querySelectorAll('[data-advexitgo]').forEach(b => b.onclick = () => { sfx('page'); advGoExit(M.exits[+b.dataset.advexitgo]); });
  document.querySelectorAll('[data-advexit]').forEach(b => b.onclick = e => { e.stopPropagation(); const x = M.exits[+b.dataset.advexit], p = advPctOf(b); advWalkTo(p.x, p.y + 4, () => advGoExit(x)); });
  document.querySelectorAll('[data-advnode]').forEach(b => b.onclick = e => { e.stopPropagation(); const k = b.dataset.advnode, node = M.nodes.find(n => n[0] === k), p = advPctOf(b);
    advWalkTo(p.x, p.y + 4, () => { if ((A.gt[name + k] || 0) > Date.now()) { sfx('bad'); return toast(`${ADV_IT[k].n}還在長，等一下再來採`); }
    if (!advCanAdd(k, node[3])) { sfx('bad'); return toast('背包格子滿了，先整理或擴充背包'); } A.gt[name + k] = Date.now() + ADV_GATHER_CD; advAdd(k, node[3]); save(); sfx('ok'); toast(`採到 ${ADV_IT[k].e} ${ADV_IT[k].n} × ${node[3]}`); advMap(name); }); });
  document.querySelectorAll('[data-advspot]').forEach(b => b.onclick = e => { e.stopPropagation(); const k = b.dataset.advspot, p = advPctOf(b);
    advWalkTo(p.x, p.y + 4, () => {
    if (k === 'forge') { sfx('tap'); return advForge(); }
    if (k === 'camp') { sfx('tap'); return advKitchen(); }
    sfx('bad'); toast(k === 'boss' ? '🦀 潮汐巨蟹還在海底睡覺：世界王要等多人連線開放' : '🏪 交易所要等多人連線開放，現在可以在公會食材鋪買賣'); }); });
}

/* ---------- 冒險地圖：松鼠可以走動（點地面走過去；點怪物、採集點、營地會先走到那裡再互動；也能用方向鍵 WASD） ---------- */
const ADV_WALK = { speed: 24, frames: ['squirrel/r2_1.webp', 'squirrel/r2_2.webp', 'squirrel/r2_3.webp', 'squirrel/r2_4.webp'], idle: 'squirrel/r1_1.webp' };
const ADV_START = { tree: { x: 50, y: 86 }, port: { x: 50, y: 80 } };
let AWK = null; // 目前地圖上的松鼠：{ el, name, x, y, tx, ty, on, keys, f, last, idle }
const advPctOf = el => ({ x: parseFloat(el.style.left), y: parseFloat(el.style.top) });
function advWalkTo(x, y, on) { if (!AWK) return; AWK.tx = Math.max(3, Math.min(97, x)); AWK.ty = Math.max(8, Math.min(96, y)); AWK.on = on || null; }
function advWalkSavePos(W) { const A = advSt(); A.pos = A.pos || {}; A.pos[W.name] = { x: W.x, y: W.y }; }
/* 遇怪：松鼠走到怪物附近就自動開戰（x 方向每 1% ≈ 1.78 個 y 單位，換算成同樣的距離） */
function advWalkEncounter(W) {
  for (const m of W.mons || []) {
    const d = Math.hypot((W.x - m.x) * 1.78, W.y - m.y);
    if (d > 12) m.cool = false;                       // 離開一段距離後才會再次遇到同一隻
    else if (!m.cool && d < 7) { m.cool = true; advWalkSavePos(W); advBattle(m.k, W.name, m.i); return true; }
  }
  return false;
}
/* 走到出口：切換到下一張地圖，松鼠出現在那張地圖的入口 */
function advGoExit(x) { const A = advSt(); A.pos = A.pos || {}; A.pos[x.to] = x.at; save(); sfx('page'); advMap(x.to); }
function advWalkExit(W) {
  const firstArm = !W.exitArmed;
  if (firstArm) { W.exitArmed = true; W.exitSkip = new Set(); }
  W.exitSkip = W.exitSkip || new Set();
  for (const x of W.exits || []) {
    const key = x.to + ':' + x.at;
    const d = Math.hypot((W.x - x.x) * 1.78, W.y - x.y);
    /* 剛走進這張地圖時，如果出生點本來就貼著另一個出口，先記錄跳過，不要立刻又把人送回去 */
    if (firstArm) { if (d < 5) W.exitSkip.add(key); continue; }
    if (d > 8) { W.exitSkip.delete(key); continue; }
    if (d < 5 && !W.exitSkip.has(key)) { W.exitSkip.add(key); advWalkSavePos(W); advGoExit(x); return true; }
  }
  return false;
}
function advPlaceWalk(W) { W.el.style.left = W.x + '%'; W.el.style.top = W.y + '%'; if (W.hp) { W.hp.style.left = W.x + '%'; W.hp.style.top = (W.y - 12) + '%'; } }
function advWalkLoop(ts) {
  const W = AWK; if (!W || !W.el.isConnected) return;
  const dt = Math.min(.05, (ts - (W.last || ts)) / 1000); W.last = ts;
  let dx = (W.keys.r ? 1 : 0) - (W.keys.l ? 1 : 0), dy = (W.keys.d ? 1 : 0) - (W.keys.u ? 1 : 0);
  if (dx || dy) { W.tx = null; const len = Math.hypot(dx, dy); dx /= len; dy /= len; }
  else if (W.tx != null) { dx = W.tx - W.x; dy = W.ty - W.y; const d = Math.hypot(dx, dy); if (d < .6) { dx = 0; dy = 0; } else { dx /= d; dy /= d; } }
  if (dx || dy) {
    W.x = Math.max(3, Math.min(97, W.x + dx * ADV_WALK.speed * dt)); W.y = Math.max(8, Math.min(96, W.y + dy * ADV_WALK.speed * dt));
    advPlaceWalk(W);
    const mm = document.querySelector('[data-mm="am-me"]'); if (mm) { mm.style.left = W.x + '%'; mm.style.top = W.y + '%'; }
    if (Math.abs(dx) > .05) W.el.style.transform = `translate(-50%,-92%) scaleX(${dx < 0 ? -1 : 1})`;
    W.f = (W.f || 0) + dt * 9; W.el.src = 'assets/adv/' + ADV_WALK.frames[Math.floor(W.f) % 4]; W.idle = false;
  } else {
    if (!W.idle) { W.idle = true; W.el.src = 'assets/adv/' + ADV_WALK.idle; }
    if (W.tx != null) { // 走到目的地：記住位置，再執行互動（互動可能會重畫地圖）
      W.tx = null; advWalkSavePos(W); const on = W.on; W.on = null;
      if (on) on();
      if (AWK !== W || !W.el.isConnected) return;
    }
  }
  if (advWalkEncounter(W)) return;
  if (advWalkExit(W)) return;
  advPickNear(W);
  requestAnimationFrame(advWalkLoop);
}
const ADV_KEYS = { arrowleft: 'l', a: 'l', arrowright: 'r', d: 'r', arrowup: 'u', w: 'u', arrowdown: 'd', s: 'd' };
addEventListener('keydown', e => { const k = ADV_KEYS[String(e.key).toLowerCase()]; if (!k || !AWK || !AWK.el.isConnected) return;
  if (/INPUT|TEXTAREA/.test(document.activeElement?.tagName || '')) return; AWK.keys[k] = 1; AWK.tx = null; e.preventDefault(); });
addEventListener('keyup', e => { const k = ADV_KEYS[String(e.key).toLowerCase()]; if (k && AWK) AWK.keys[k] = 0; });
function advWalkStart(name, box, mons, exits) {
  const A = advSt(), p = (A.pos || {})[name] || ADV_START[name] || { x: 50, y: 86 };
  const el = document.createElement('img'); el.id = 'advWalk'; el.className = 'advwalk'; el.alt = '松鼠冒險者';
  el.src = 'assets/adv/' + ADV_WALK.idle; el.style.left = p.x + '%'; el.style.top = p.y + '%';
  box.appendChild(el);
  const hp = document.createElement('div'); hp.className = 'advwalkhp'; hp.innerHTML = advHpBar(); box.appendChild(hp);
  AWK = { el, hp, name, x: p.x, y: p.y, tx: null, ty: null, on: null, keys: {}, f: 0, last: 0, idle: true, exits: exits || [],
    mons: (mons || []).map(([k, x, y, i]) => ({ k, x, y, i, cool: Math.hypot((p.x - x) * 1.78, p.y - y) < 12 })) };
  advPlaceWalk(AWK);
  box.onclick = e => { const r = box.getBoundingClientRect(); advWalkTo((e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100); };
  requestAnimationFrame(advWalkLoop);
}

/* ---------- 戰鬥：回合制（你解題攻擊，史萊姆每回合反擊；雙方都有血量） ---------- */
const ADV_FP = { // [盾 s/d, 技能 c/e]；剩下的盾 = s/d − c/e
  3: [[5, 6, 2, 6], [7, 8, 3, 8], [4, 5, 2, 5], [3, 4, 1, 4], [5, 7, 2, 7]],
  4: [[3, 4, 1, 2], [5, 6, 1, 3], [7, 8, 1, 4], [5, 8, 1, 2], [5, 6, 1, 2]],
  5: [[5, 6, 1, 4], [2, 3, 1, 4], [3, 4, 1, 3], [4, 5, 1, 2], [3, 4, 1, 6]],
};
const ADV_UNIT = { nl: '數線加法（破盾）', 3: '同分母分數減法（破盾）', 4: '等值分數減法（破盾）', 5: '異分母分數減法（破盾）' };
/* 目前戰鬥：phase = act（選行動）/ puzzle（解題）/ foe（史萊姆回合）/ over（結束） */
let AB = null;

const advFoeBar = () => `<span class="advfoehp" id="advFoeHp" aria-label="${ADV_MON[AB.mon].n}血量 ${AB.foeHp}/${AB.foeMax}">💚 ${'<i class="on"></i>'.repeat(AB.foeHp)}${'<i></i>'.repeat(AB.foeMax - AB.foeHp)}<b>${AB.foeHp}/${AB.foeMax}</b></span>`;
/* 更新血量列（主角與史萊姆） */
function advHud() {
  const hb = $('#advHeroHp'); if (hb && AB) hb.outerHTML = advBar(AB.hp, ADV_HPMAX, '❤️', 'advhp advpin', 'advHeroHp');
  const fb = $('#advFoeHp'); if (fb && AB) fb.outerHTML = advFoeBar();
}
function advBattle(mon, map, mk) {
  const g = ST.grade || 4, band = g <= 2 ? 'nl' : g >= 5 ? 5 : g;
  AB = { mon, map, mk, band, phase: 'act', hp: ADV_HPMAX, t0: Date.now(), foeHp: ADV_MON[mon].hp, foeMax: ADV_MON[mon].hp, tries: 0, hint: 0, block: advHave('shield') > 0, guard: false, msg: '' };
  setScreen(`<div class="full-scene advbt">
    <img class="advbt-bg" src="assets/adv/maps/battle.webp" alt="">
    <div class="advbt-top"><b>⚔️ ${ADV_MON[mon].n}</b><span class="grow"></span><button class="btn sm" id="advRun">🏃 撤退</button></div>
    <div class="advbt-stage" id="advStage">
      <div class="advhero" id="advHero">${advBar(AB.hp, ADV_HPMAX, '❤️', 'advhp advpin', 'advHeroHp')}<img class="advhero-img" id="advHeroImg" src="assets/adv/squirrel/r1_1.webp" alt="松鼠冒險者"></div>
      <div class="advfoe" id="advFoe">${advFoeBar()}<img class="advfoe-img" src="assets/${ADV_MON[mon].img}" alt="${ADV_MON[mon].n}"></div>
      <div class="advfx" id="advFx"></div>
    </div>
    <div class="advbt-panel" id="advPanel"></div></div>`, 'advbattle');
  $('#advRun').onclick = () => { sfx('tap'); advMap(map); };
  advPanel();
}

function advPanel() {
  const P = $('#advPanel'); if (!P || !AB) return;
  setTimeout(() => { const bt = document.querySelector('.advbt'); if (bt && P.isConnected) bt.style.setProperty('--advpanel', (bt.clientHeight - P.offsetTop + 8) + 'px'); }, 0);
  if (AB.phase === 'act') return advActPanel(P);
  if (AB.phase === 'puzzle' && AB.bq) return advQPanel(P);
  if (AB.phase === 'foe' || AB.phase === 'over') { P.innerHTML = `<p class="advsay">${AB.msg}</p>`; return; }
  if (AB.band === 'nl') {
    const { L, a, b } = AB;
    P.innerHTML = `<p class="advsay">打中藤甲的縫隙！你站在 <b>${a}</b>，技能卡「往前跳 <b>${b}</b> 格」。<br>點你會落在哪一格，就能打中縫隙！</p>
      <div class="advnl">${Array.from({ length: L + 1 }, (_, i) => `<button class="advtk ${i === a ? 'me' : ''}" data-tk="${i}">${i === a ? '<em>🐾</em>' : ''}<span>${i}</span></button>`).join('')}</div>
      <div class="row center"><button class="btn sm" id="advHint">💡 提示</button></div><div class="advmsg" id="advMsg"></div>`;
    P.querySelectorAll('[data-tk]').forEach(t => t.onclick = () => advNlPick(+t.dataset.tk));
  } else if (AB.step === 1) {
    const { S, L, K, c, e } = AB;
    P.innerHTML = `<p class="advsay">藤甲盾條還剩 ${advF(AB.s, AB.d)}。你的技能「${advF(c, e)} 藤斬」能削掉 ${advF(c, e)} 條。<br>點盾條上的格子，標出 ${advF(c, e)} 有多長，再揮出技能！</p>
      <div class="advbar" id="advBar">${Array.from({ length: L }, (_, i) => `<button class="advseg ${i < S ? 'on' : ''} ${AB.marks.has(i) ? 'cut' : ''}" data-seg="${i}" ${i < S ? '' : 'disabled'}></button>`).join('')}</div>
      <div class="advpiece ${AB.hint ? 'show' : ''}"><div class="advpiece-in" style="width:${100 * K / L}%">${advF(c, e)}</div></div>
      <div class="row center"><span class="mnote">已標 <b id="advCnt">${AB.marks.size}</b> 格（整條分成 ${L} 格）</span><button class="btn sm" id="advHint">💡 提示</button><button class="btn main" id="advCut">⚔️ 揮出 ${c}/${e} 藤斬</button></div><div class="advmsg" id="advMsg"></div>`;
    P.querySelectorAll('.advseg.on').forEach(sg => sg.onclick = () => { const i = +sg.dataset.seg; AB.marks.has(i) ? AB.marks.delete(i) : AB.marks.add(i); sg.classList.toggle('cut'); $('#advCnt').textContent = AB.marks.size; sfx('tap'); });
    $('#advCut').onclick = advCut;
  } else {
    const { S, K, L } = AB, rn = S - K, gg = advGcd(rn, L);
    if (!AB.cards) { const ok = [rn / gg, L / gg], cand = [ok, [rn, L], [K, L], [rn + 1, L], [Math.max(1, rn - 1), L], AB.d !== AB.e && AB.s > AB.c ? [AB.s - AB.c, Math.abs(AB.d - AB.e) || 1] : null].filter(Boolean);
      const seen = new Set(), out = []; cand.forEach(f => { const v = f[0] / f[1]; if (!seen.has(v) && f[0] > 0) { seen.add(v); out.push(f); } }); AB.cards = out.slice(0, 4).sort(() => Math.random() - .5); }
    P.innerHTML = `<p class="advsay">盾條裂開了！還剩下一段。選一張能<b>剛好</b>打掉剩下盾條的技能卡：</p>
      <div class="advbar small">${Array.from({ length: L }, (_, i) => `<i class="advseg ${i < rn ? 'on' : ''}"></i>`).join('')}</div>
      <div class="advcards">${AB.cards.map(([n, d], i) => `<button class="advcard" data-card="${i}"><small>技能卡</small>${advF(n, d)}<small>連擊</small></button>`).join('')}</div>
      <div class="row center"><button class="btn sm" id="advHint">💡 提示</button></div><div class="advmsg" id="advMsg"></div>`;
    P.querySelectorAll('[data-card]').forEach(b => b.onclick = () => advCard(AB.cards[+b.dataset.card]));
  }
  $('#advHint').onclick = () => { AB.hint++; sfx('tap'); const m = $('#advMsg');
    if (AB.band === 'nl') m.innerHTML = `💡 從 ${AB.a} 開始，一格一格往前數 ${AB.b} 下。`;
    else if (AB.step === 1) { $('.advpiece').classList.add('show'); m.innerHTML = `💡 下面這條就是技能 ${advF(AB.c, AB.e)} 的長度，跟盾條比一比，看它蓋住幾格。`; }
    else m.innerHTML = `💡 數一數剩下幾格綠色，整條一共 ${AB.L} 格。`; };
}

/* 行動選單：攻擊（解題）／防禦／吃東西 */
function advActPanel(P) {
  AB.bq = null;
  const items = ['potion'].filter(k => advHave(k) > 0);
  P.innerHTML = `<p class="advsay">${AB.msg ? AB.msg + '<br>' : ''}輪到你了！選一個行動：</p>
    <div class="advacts"><button class="btn main" id="actAtk">⚔️ 攻擊（解題）</button><button class="btn" id="actDef">🛡️ 防禦</button></div>
    <div class="advitems">${items.length ? items.map(k => `<button class="btn sm" data-ait="${k}">${advEm(k)} 用${ADV_IT[k].n}（+${ADV_IT[k].heal} 血量）</button>`).join('') : '<small class="mnote">背包裡沒有可以吃的</small>'}</div>
    <small class="mnote">答對一題就打中${ADV_MON[AB.mon].n}一下（它的血量見上方）；每回合它都會反擊，體力 −1。防禦可以擋下這一次反擊。</small>`;
  $('#actAtk').onclick = () => { sfx('tap'); AB.msg = ''; advStartPuzzle(); };
  $('#actDef').onclick = () => { sfx('tap'); AB.msg = ''; AB.guard = true; advFoeTurn('🛡️ 你擺出藤編架勢'); };
  P.querySelectorAll('[data-ait]').forEach(b => b.onclick = () => advItemUse(b.dataset.ait));
}
function advItemUse(k) {
  const A = advSt(); if (!advHave(k)) return;
  if (AB.hp >= ADV_HPMAX) { sfx('bad'); return toast('血量已經是滿的'); }
  advAdd(k, -1); AB.hp = Math.min(ADV_HPMAX, AB.hp + ADV_IT[k].heal); save(); sfx('ok');
  advPose('potion', 900); advFoeTurn(`${ADV_IT[k].e} 用了${ADV_IT[k].n}，血量 +${ADV_IT[k].heal}`);
}
const ADV_POSE = { idle: 'squirrel/r1_1.webp', sword: 'squirrel/r3_3.webp', shield: 'squirrel/r4_2.webp', potion: 'squirrel/r5_3.webp' };
let advPoseT = 0;
function advPose(k, ms = 800) { const im = $('#advHeroImg'); if (!im) return; im.src = 'assets/adv/' + ADV_POSE[k]; clearTimeout(advPoseT);
  advPoseT = setTimeout(() => { const i2 = $('#advHeroImg'); if (i2) i2.src = 'assets/adv/' + ADV_POSE.idle; }, ms); }
/* 題庫題：從使用者的課本題庫隨機抽「選擇題」與「填答題」，答對才會打中 */
/* 題庫題：從「題本」（qbAll，和題庫頁面同一份）抽本年級的選擇題與填答題；同一題不重複，全部做完才從頭來 */
function advBankQ(g) {
  const A = advSt(); A.qused = A.qused || {};
  const valid = q => q && ((q.kind === 'choice' && Array.isArray(q.options) && q.options.length >= 2 && typeof q.answer === 'number') || (q.kind === 'num' && typeof q.answer === 'number'));
  const sets = typeof qbAll === 'function' ? qbAll().filter(T => T.cat === 'math' && T.g === g).map(T => T.B) : Object.values(BANK_BY || {}).filter(B => B && B.grade === g && !B.game);
  const build = () => { const pool = []; sets.forEach(B => { let qs = []; try { qs = [].concat(B.gen() || []); } catch (e) { return; }
    qs.forEach((q, i) => { if (valid(q)) pool.push({ q, key: B.id + '|' + (q.src || '') + '|' + i }); }); }); return pool; };
  if (!sets.length) return null;
  const used = new Set(A.qused[g] || []);
  let pool = build().filter(p => !used.has(p.key));
  if (!pool.length) { used.clear(); pool = build(); }           // 全部做完了，重新開始
  if (!pool.length) return null;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  used.add(pick.key); A.qused[g] = [...used]; save();
  return pick.q;
}
function advQPanel(P) {
  const q = AB.bq, f0 = (q.fields && q.fields[0]) || {};
  const body = q.kind === 'choice'
    ? `<div class="advqopts">${q.options.map((o, j) => `<button class="advqo" data-qo="${j}">${o}</button>`).join('')}</div>`
    : `<div class="advqnum"><input id="advQa" type="number" inputmode="decimal" autocomplete="off" placeholder="${f0.pre || '答案'}"><span>${f0.post || q.unit || ''}</span><button class="btn main" id="advQgo">送出</button></div>`;
  P.innerHTML = `<p class="advsay">⚔️ 答對題目才能攻擊！<br><span class="advq">${q.text}</span></p>${q.pic ? `<div class="advqpic">${q.pic}</div>` : ''}${body}
    <div class="row center"><button class="btn sm" id="advHint">💡 提示</button></div><div class="advmsg" id="advMsg"></div>`;
  if (q.kind === 'choice') P.querySelectorAll('[data-qo]').forEach(b => b.onclick = () => advQPick(+b.dataset.qo, b));
  else { const inp = $('#advQa'); $('#advQgo').onclick = advQNum; inp.addEventListener('keydown', e => { if (e.key === 'Enter') advQNum(); }); setTimeout(() => inp && inp.focus(), 0); }
  $('#advHint').onclick = () => { AB.hint++; sfx('tap'); $('#advMsg').innerHTML = `💡 ${typeof q.hint === 'string' ? q.hint : '先看題目問的是「幾個」還是「共多少」，再列出算式。'}`; };
}
function advQPick(j, btn) {
  const q = AB.bq; if (!q || AB.phase !== 'puzzle') return;
  if (j === q.answer) { btn.classList.add('good'); return advQRight(); }
  btn.classList.add('bad'); advQWrong();
}
function advQNum() {
  const q = AB.bq, inp = $('#advQa'); if (!q || AB.phase !== 'puzzle' || !inp) return;
  const v = inp.value.trim(); if (v === '') return toast('先寫下答案喔');
  if (Number(v) === Number(q.answer)) return advQRight();
  inp.classList.add('bad'); advQWrong();
}
function advQRight() { AB.bq = null; sfx('ok'); advHit(1); }
function advQWrong() { sfx('bad'); advCounter('再檢查一次題目的條件和算式。'); }
/* 開始解題（攻擊）：沒有題庫題時才用下方的藤斬小遊戲 */
function advStartPuzzle() {
  const me = AB; if (!me) return;
  me.phase = 'puzzle';
  const bq = advBankQ(ST.grade || 4);
  if (bq) { me.bq = bq; advPanel(); return; }
  if (me.band === 'nl') advNlRound(ST.grade || 1);
  else { const [s, d, c, e] = advPick(ADV_FP[me.band]), L = d * e / advGcd(d, e);
    Object.assign(me, { s, d, c, e, L, S: s * L / d, K: c * L / e, step: 1, marks: new Set(), cards: null }); }
  advPanel();
}
/* 史萊姆回合：反擊（防禦則擋下；藤編盾可擋一次） */
function advFoeTurn(msg) {
  const me = AB; if (!me || me.phase === 'foe' || me.phase === 'over') return;
  me.phase = 'foe';
  if (me.mon === 'guardian') return advGuardTurn(msg);
  const A = advSt(); let line;
  if (me.guard) { me.guard = false; advPose('shield', 900); line = '🛡️ 史萊姆撞上藤編架勢，被擋下了！'; }
  else if (me.block) { me.block = false; line = '🛡️ 藤編盾擋下了史萊姆的反擊！'; }
  else { AB.hp = Math.max(0, AB.hp - 1); save(); line = '💥 史萊姆反擊，血量 −1。'; advFx('foe-hit'); }
  me.msg = msg ? `${msg}<br>${line}` : line;
  advHud();
  advPanel();
  if (AB.hp <= 0) return advEnd(false);
  setTimeout(() => { if (AB !== me || me.phase === 'over') return; me.phase = 'act'; advPanel(); }, 1100);
}
/* 解題成功：打中史萊姆，血量歸零就勝利，否則輪到史萊姆 */
function advHit(dmg = 1) {
  const me = AB; if (!me) return;
  if (me.mon === 'guardian') {
    if (me.shield && !me.exposed) return advFoeTurn('🛡️ 護盾擋住了這一擊！等它抬手露出藤結再打。');
    if (me.exposed) { dmg = 2; me.exposed = false; me.msg = ''; }
  }
  advPose('sword', 800);
  advLog('battle', ADV_UNIT[me.band], { ok: 1, tries: me.tries, hint: me.hint }); me.sT = me.tries; me.sH = me.hint; me.tries = 0; me.hint = 0;
  me.foeHp = Math.max(0, me.foeHp - dmg);
  advFx('hero-dash');
  setTimeout(() => { if (AB !== me) return; advFx('shake', 500); advHud(); }, 250);
  if (me.foeHp <= 0) {
    me.phase = 'over'; me.msg = `✅ 打中！${ADV_MON[me.mon].n}倒下了。`; advHud();
    setTimeout(() => { if (AB === me) advEnd(true); }, 900); return;
  }
  advFoeTurn(`✅ 打中${ADV_MON[me.mon].n}！傷害 ${dmg}`);
}
const advFx = (cls, ms = 700) => { const s = $('#advStage'); if (!s) return; s.classList.remove(cls); void s.offsetWidth; s.classList.add(cls); setTimeout(() => s && s.classList.remove(cls), ms);
  if (cls === 'hero-dash') { const fx = $('#advFx'); if (fx) { fx.innerHTML = '<img class="advslash" src="assets/adv/fx/slash.webp" alt="">'; setTimeout(() => { if (fx) fx.innerHTML = ''; }, 500); } } };
/* 古樹守衛：每隔一回合舉起石拳（按防禦擋下→藤結露出，下一題答對 2 倍傷害）；血量剩 3 以下時展開護盾 */
function advGuardTurn(msg) {
  const me = AB; const parts = []; me.gturn = (me.gturn || 0) + 1;
  if (me.foeHp <= 3 && !me.p2) { me.p2 = true; parts.push('🌿 守衛的身上長出護盾，要等它抬手露出藤結才打得中！'); }
  if (me.tele) {
    me.tele = false;
    if (me.guard) { me.guard = false; me.exposed = true; me.shield = false; advPose('shield', 900); parts.push('🛡️ 擋下石拳！藤結露出來了，下一題答對造成 2 倍傷害。'); }
    else { me.hp = Math.max(0, me.hp - 2); save(); advFx('foe-hit'); parts.push('💥 石拳重擊，血量 −2。'); }
  } else if (me.guard) { me.guard = false; advPose('shield', 900); parts.push('🛡️ 你擋下了守衛的掃地。'); }
  else { me.hp = Math.max(0, me.hp - 1); save(); advFx('foe-hit'); parts.push('💥 守衛掃地，血量 −1。'); }
  if (me.p2 && !me.exposed) me.shield = true;
  if (me.gturn % 2 === 0 && !me.tele) { me.tele = true; parts.push('⚠️ 石拳高舉！下一回合按「🛡️ 防禦」擋下，藤結就會露出來。'); }
  const line = parts.join('<br>');
  me.msg = msg ? `${msg}<br>${line}` : line;
  advHud(); advPanel();
  if (me.hp <= 0) return advEnd(false);
  setTimeout(() => { if (AB !== me || me.phase === 'over') return; me.phase = 'act'; advPanel(); }, 1100);
}
function advCounter(msg) { // 解題答錯：史萊姆反擊（藤編盾可擋一次），顯示哪裡沒對齊後重來
  AB.tries++; sfx('bad'); advFx('foe-hit');
  const A = advSt(), m = $('#advMsg');
  if (AB.block) { AB.block = false; m.innerHTML = `🛡️ 藤編盾擋下了反擊！${msg}`; return; }
  AB.hp = Math.max(0, AB.hp - 1); save();
  advHud();
  if (AB.hp <= 0) return advEnd(false);
  m.innerHTML = `💥 史萊姆反擊，血量 −1。${msg}`;
}
function advNlPick(t) {
  const { a, b } = AB, tk = document.querySelector(`[data-tk="${t}"]`);
  if (t !== a + b) { tk.classList.add('bad'); setTimeout(() => tk && tk.classList.remove('bad'), 900);
    return advCounter(`你點的是 ${t}。從 ${a} 往前跳 ${b} 格會到哪裡？${t < a + b ? '還要再往前' : '跳過頭了'}。`); }
  tk.classList.add('good'); sfx('ok');
  advHit(1);
}
function advCut() {
  const n = AB.marks.size;
  if (n !== AB.K) {
    document.querySelector('.advpiece').classList.add('show');
    return advCounter(`還沒對齊：你標了 ${n} 格，${advF(AB.c, AB.e)} 的長度是下面那一條，${n < AB.K ? '還不夠長' : '標太長了'}。`);
  }
  sfx('ok'); advFx('hero-dash'); setTimeout(() => advFx('shake', 500), 250);
  AB.step = 2; setTimeout(advPanel, 700);
}
function advCard([n, d]) {
  const rn = AB.S - AB.K;
  if (n * AB.L !== rn * d) return advCounter(`剩下的盾條是 ${AB.L} 格裡的幾格？${advF(n, d)} ${n * AB.L < rn * d ? '太短，打不破' : '太長，會揮空'}。`);
  sfx('win');
  advHit(1);
}
function advEnd(win) {
  const A = advSt(), me = AB, P = $('#advPanel');
  if (!me || !P) return;
  me.phase = 'over';
  if (!win) { advLog('battle', ADV_UNIT[me.band], { ok: 0, tries: me.tries, hint: me.hint }); save();
    P.innerHTML = `<p class="advsay">😵 松鼠倒下了，先撤退。材料沒有掉，體力不會扣，下次再來挑戰！</p><div class="row center"><button class="btn main" id="advBk">回地圖</button><button class="btn" id="advGg">🏰 冒險公會</button></div>`;
    $('#advBk').onclick = () => advMap(me.map); $('#advGg').onclick = advGuild; return; }
  const drop = {}; Object.entries(ADV_MON[me.mon].drop).forEach(([k, [a, b]]) => { const n = advRand(a, b); if (n) drop[k] = n; });
  const chase = advHave('sword') > 0 && Object.keys(drop).length > 0; if (chase) { const k = advPick(Object.keys(drop)); drop[k] += 1; }
  // 掉落物落在怪物倒下的地方，松鼠走過去撿起來（不直接進背包）
  const mon = (ADV_MAPS[me.map].mons || [])[me.mk] || [0, 50, 50];
  A.drops = A.drops || {}; const list = A.drops[me.map] = A.drops[me.map] || [];
  Object.entries(drop).forEach(([k, n], i, arr) => { const off = (i - (arr.length - 1) / 2) * 6;
    list.push({ u: Date.now() + '-' + i + '-' + Math.random().toString(36).slice(2, 6), k, n, x: Math.max(6, Math.min(94, mon[1] + off)), y: Math.max(12, Math.min(92, mon[2] + 4)) }); });
  if (me.mk != null) { A.mt = A.mt || {}; A.mt[me.map + me.mk] = Date.now() + ADV_MON_RESPAWN; }
  A.q.dk = (A.q.dk || 0) + 1; A.kills = (A.kills || 0) + 1; save();
  const f = $('#advFoe'); if (f) f.classList.add('gone');
  advQStep('slime');
  advWinScreen(me, drop, chase);
}

/* 勝利結算畫面：統計、掉落、光芒與星星特效 */
function advWinScreen(me, drop, chase) {
  const A = advSt(), secs = Math.round((Date.now() - (me.t0 || Date.now())) / 1000), mm = Math.floor(secs / 60), ss = String(secs % 60).padStart(2, '0');
  const sp = Array.from({ length: 24 }, (_, i) => `<i class="advsp" style="left:${(i * 37) % 100}%;animation-delay:${((i * .17) % 2.4).toFixed(2)}s;--sz:${10 + (i * 7) % 14}px">${['✦', '✧', '⭐', '✨'][i % 4]}</i>`).join('');
  setScreen(`<div class="full-scene advwin">
    <img class="advwin-bg" src="assets/adv/maps/battle.webp" alt="">
    <div class="advwin-rays"></div>
    <div class="advwin-sp">${sp}</div>
    <div class="advwin-card">
      <div class="advwin-title">🏆 勝利！</div>
      <p class="advwin-sub">打倒了${ADV_MON[me.mon].n}${chase ? '　🗡️ 藤木劍追擊，多掉了一份材料！' : ''}</p>
      <div class="advwin-stats">
        <div><b>${mm}:${ss}</b><small>用時</small></div>
        <div><b>${me.hp}/${ADV_HPMAX}</b><small>剩餘血量</small></div>
        <div><b>${me.sT || 0}</b><small>答錯次數</small></div>
        <div><b>${me.sH || 0}</b><small>用了提示</small></div>
      </div>
      <p class="advwin-h"><img class="advwin-bagic" src="assets/adv/items/lootbag.webp" alt="">獲得掉落</p>
      <div class="advwin-loot">${Object.entries(drop).map(([k, n], i) => `<div class="advwin-li" style="animation-delay:${(.4 + i * .15).toFixed(2)}s">${advEm(k)}<small>${ADV_IT[k].n} ×${n}</small></div>`).join('')}</div>
      <p class="mnote">掉落物散落在地圖上，走過去就能撿起來（背包滿了就先整理）。</p>
      <div class="row center"><button class="btn main" id="advWBk">繼續探索</button><button class="btn" id="advWBag">🎒 背包</button><button class="btn" id="advWGg">🏰 冒險公會</button>${A.q.main === 2 ? '<button class="btn" id="advWKt">🍳 回小屋煮湯</button>' : ''}</div>
    </div></div>`, 'advwin');
  $('#advWBk').onclick = () => advMap(me.map);
  $('#advWBag').onclick = () => advBag(() => advMap(me.map));
  $('#advWGg').onclick = advGuild;
  const kt = $('#advWKt'); if (kt) kt.onclick = advKitchen;
}

/* 背包：所有持有的道具，可吃、可賣 */
const advSlots = () => advSt().bagSlots || ADV_BAG_START;
const advSlotsUsed = () => Object.values(advSt().bag).reduce((a, c) => a + Math.ceil((c || 0) / ADV_STACK), 0);
const advExpandCost = () => 30 * ((advSlots() - ADV_BAG_START) / 2 + 1);
/* 能不能再放 n 件 k：看會不會超過格數（同一格最多 ADV_STACK 件）；田裡的胡蘿蔔不佔背包 */
const advCanAdd = (k, n) => { if (k === 'carrot') return true; const c = advHave(k);
  return advSlotsUsed() - Math.ceil(c / ADV_STACK) + Math.ceil((c + n) / ADV_STACK) <= advSlots(); };
/* 背包只有一個：冒險道具都在森林背包裡（開啟森林背包即可吃、賣、擴充格數） */
function advBag() { if (typeof openBag === 'function') return openBag('all'); }
function advExpand() {
  const cost = advExpandCost();
  if (advSlots() >= ADV_BAG_MAX) return toast('背包已經是最大了');
  if ((ST.leaves || 0) < cost) { sfx('bad'); return toast(`葉子幣不夠，擴充要 ${cost} 🍃`); }
  ST.leaves -= cost; advSt().bagSlots = advSlots() + 2; save(); hud(); sfx('buy'); toast(`背包擴充到 ${advSlots()} 格`);
}

/* 撿起掉落物（點它會先走過去；松鼠走到附近也會自動撿） */
function advPickUp(name, u) {
  const A = advSt(), list = (A.drops || {})[name] || [], d = list.find(x => x.u === u); if (!d) return;
  if (!advCanAdd(d.k, d.n)) { sfx('bad'); return toast('背包格子滿了，先整理或擴充背包'); }
  advAdd(d.k, d.n); A.drops[name] = list.filter(x => x !== d); save(); sfx('ok');
  toast(`撿到 ${ADV_IT[d.k].e} ${ADV_IT[d.k].n} × ${d.n}`);
  const el = document.querySelector(`[data-advpick="${u}"]`); if (el) el.remove();
}
function advPickNear(W) {
  const list = ((advSt().drops || {})[W.name]) || [];
  for (const d of list) if (Math.hypot((W.x - d.x) * 1.78, W.y - d.y) < 5 && advCanAdd(d.k, d.n)) { advPickUp(W.name, d.u); return; }
}

/* ---------- 小屋料理台：依份數調整食材 ---------- */
function advKitchen() {
  const R = ADV_RCP.soup.per, st = { srv: 2, pot: { berry: 0, carrot: 0 }, tries: 0, hint: 0 };
  const render = () => {
    const ks = Object.keys(R);
    modal(`<h2><img class="advhead-ic" src="assets/adv/props/cookstall.webp" alt=""> 料理台・野莓蘿蔔湯</h2>
      <div class="advrcp">📖 食譜：每 1 份要 ${ks.map(k => `${advIc(k)} ${R[k]} ${k === 'carrot' ? '根' : '顆'}`).join('＋')}　｜　做好可以補 ${ADV_IT.soup.heal} 體力</div>
      <div class="row center advsrv">要做 <button class="btn sm" data-srv="-1">－</button><b>${st.srv}</b> 份<button class="btn sm" data-srv="1">＋</button></div>
      <div class="advpot"><div class="advpot-in">${ks.map(k => (ADV_IT[k].e).repeat(Math.min(st.pot[k], 24))).join('') || '<small>鍋子是空的，把食材放進來</small>'}</div></div>
      ${ks.map(k => `<div class="advingr">${advIc(k)} ${ADV_IT[k].n}：鍋裡 <b>${st.pot[k]}</b>　<small>（持有 ${advHave(k)}）</small><span class="grow"></span><button class="btn sm" data-pk="${k}" data-pd="-1">－1</button><button class="btn sm" data-pk="${k}" data-pd="1">＋1</button><button class="btn sm" data-pk="${k}" data-pd="5">＋5</button></div>`).join('')}
      <div class="row center"><button class="btn sm" id="advKH">💡 提示</button><button class="btn main" id="advCook">🔥 下鍋</button></div><div class="advmsg" id="advMsg"></div>
      <p class="mnote">沒有食材？野莓：古樹的藤甲史萊姆；胡蘿蔔：開心農場或冒險公會食材鋪。</p>`, 'wide');
    document.querySelectorAll('[data-srv]').forEach(b => b.onclick = () => { st.srv = Math.max(1, Math.min(8, st.srv + +b.dataset.srv)); sfx('tap'); render(); });
    document.querySelectorAll('[data-pk]').forEach(b => b.onclick = () => { const k = b.dataset.pk, v = st.pot[k] + +b.dataset.pd;
      if (v > advHave(k)) { sfx('bad'); return $('#advMsg').innerHTML = `${ADV_IT[k].n}不夠了，只有 ${advHave(k)}。去${ADV_IT[k].from}拿。`; }
      st.pot[k] = Math.max(0, v); sfx('tap'); render(); });
    $('#advKH').onclick = () => { st.hint++; $('#advMsg').innerHTML = `💡 1 份要 ${R.berry} 顆野莓，${st.srv} 份就是 ${st.srv} 個 ${R.berry} 顆合起來。`; };
    $('#advCook').onclick = () => {
      const bad = Object.keys(R).filter(k => st.pot[k] !== R[k] * st.srv);
      if (bad.length) { st.tries++; sfx('bad'); return $('#advMsg').innerHTML = bad.map(k => `${ADV_IT[k].e} ${ADV_IT[k].n}${st.pot[k] < R[k] * st.srv ? '不夠' : '放太多了'}`).join('、') + `：做 ${st.srv} 份，每份要幾個？`; }
      Object.keys(R).forEach(k => advAdd(k, -st.pot[k])); advAdd('soup', st.srv);
      advLog('cook', '依份數算食材（乘法）', { ok: 1, tries: st.tries, hint: st.hint });
      const A = advSt(); A.q.soupN = (A.q.soupN || 0) + st.srv; save(); sfx('win');
      modal(`<h2>🍲 煮好了！</h2><div class="center advbig">${'🍲'.repeat(Math.min(st.srv, 8))}</div><p class="center">做了 ${st.srv} 份野莓蘿蔔湯，可以帶出門補體力。</p><div class="row center"><button class="btn main" id="advKO">好</button></div>`);
      $('#advKO').onclick = () => { closeModal(); if (SCREEN === 'advguild') advGuild(); };
      if (A.q.main === 2 && A.q.soupN >= 2) advQStep('soup');
    };
  };
  render();
}

/* ---------- 港口合成工坊：算需要多少、缺多少 ---------- */
function advForge(sel) {
  const ks = Object.keys(ADV_RCP).filter(k => ADV_RCP[k].at === 'forge'), st = { k: sel || ks[0], n: 1, tries: 0, hint: 0, need: {}, lack: {} };
  const render = () => {
    const R = ADV_RCP[st.k].per, mats = Object.keys(R), checked = mats.every(m => +st.need[m] === R[m] * st.n);
    const short = mats.filter(m => R[m] * st.n > advHave(m));
    modal(`<h2>⚒️ 合成工坊</h2>
      <div class="advtabs">${ks.map(k => `<button class="btn sm ${k === st.k ? 'main' : ''}" data-fk="${k}">${advEm(k)} ${ADV_IT[k].n}</button>`).join('')}</div>
      <p class="mnote">${ADV_IT[st.k].use}</p>
      <div class="row center advsrv">要做 <button class="btn sm" data-fn="-1">－</button><b>${st.n}</b> ${st.k === 'potion' ? '瓶' : '件'}<button class="btn sm" data-fn="1">＋</button></div>
      <table class="advtbl"><tr><th>材料</th><th>每做 1 個</th><th>一共需要</th><th>持有</th>${checked && short.length ? '<th>還缺</th>' : ''}</tr>
      ${mats.map(m => `<tr><td>${advIc(m)} ${ADV_IT[m].n}</td><td>${R[m]}</td><td><input class="advin" inputmode="numeric" data-need="${m}" value="${st.need[m] ?? ''}" ${checked ? 'disabled' : ''}></td><td>${advHave(m)}</td>${checked && short.length ? `<td>${short.includes(m) ? `<input class="advin" inputmode="numeric" data-lack="${m}" value="${st.lack[m] ?? ''}">` : '—'}</td>` : ''}</tr>`).join('')}</table>
      <div class="row center"><button class="btn sm" id="advFH">💡 提示</button>${!checked ? '<button class="btn main" id="advFC">✔ 確認配方</button>' : short.length ? '<button class="btn main" id="advFL">✔ 確認缺多少</button>' : `<button class="btn main" id="advFM">🔨 合成 ${st.n} ${st.k === 'potion' ? '瓶' : '件'}</button>`}</div>
      <div class="advmsg" id="advMsg"></div>`, 'wide');
    const rd = () => document.querySelectorAll('[data-need]').forEach(i => st.need[i.dataset.need] = i.value.trim()), rl = () => document.querySelectorAll('[data-lack]').forEach(i => st.lack[i.dataset.lack] = i.value.trim());
    document.querySelectorAll('[data-fk]').forEach(b => b.onclick = () => { sfx('tap'); advForge(b.dataset.fk); });
    document.querySelectorAll('[data-fn]').forEach(b => b.onclick = () => { st.n = Math.max(1, Math.min(9, st.n + +b.dataset.fn)); st.need = {}; st.lack = {}; sfx('tap'); render(); });
    $('#advFH').onclick = () => { st.hint++; $('#advMsg').innerHTML = !checked ? `💡 每做 1 個要的數量 × ${st.n}。` : '💡 還缺 = 一共需要 − 持有。'; };
    const fc = $('#advFC'); if (fc) fc.onclick = () => { rd(); if (mats.every(m => +st.need[m] === R[m] * st.n)) { sfx('ok'); render(); }
      else { st.tries++; sfx('bad'); $('#advMsg').innerHTML = '有的數量不對：' + mats.filter(m => +st.need[m] !== R[m] * st.n).map(m => ADV_IT[m].n).join('、') + `。做 ${st.n} 個，每個要多少？`; } };
    const fl = $('#advFL'); if (fl) fl.onclick = () => { rl(); const bad = short.filter(m => +st.lack[m] !== R[m] * st.n - advHave(m));
      if (bad.length) { st.tries++; sfx('bad'); return $('#advMsg').innerHTML = `再算算看：${bad.map(m => ADV_IT[m].n).join('、')} 還缺多少？`; }
      advLog('craft', '算需要量與缺少量（乘法、減法）', { ok: 1, tries: st.tries, hint: st.hint }); save(); sfx('ok');
      $('#advMsg').innerHTML = '✅ 算對了！去收集：' + short.map(m => `${ADV_IT[m].e}${ADV_IT[m].n} ${st.lack[m]} 個（${ADV_IT[m].from}）`).join('、'); };
    const fm = $('#advFM'); if (fm) fm.onclick = () => {
      mats.forEach(m => advAdd(m, -R[m] * st.n)); advAdd(st.k, st.n);
      advLog('craft', '算需要量與缺少量（乘法、減法）', { ok: 1, tries: st.tries, hint: st.hint }); save(); sfx('win');
      toast(`🔨 合成了 ${ADV_IT[st.k].e} ${ADV_IT[st.k].n} × ${st.n}`);
      if (st.k === 'potion') advQStep('potion');
      st.need = {}; st.lack = {}; st.tries = 0; st.hint = 0; render();
    };
  };
  render();
}

/* ---------- 掛鉤：首頁入口、小屋料理台按鈕 ---------- */
if (typeof goHome === 'function') { const _advGh = goHome; goHome = function () { const r = _advGh.apply(this, arguments); try { advHomeEntry(); } catch (e) { console.warn('[adv]', e); } return r; }; }
if (typeof goHouse === 'function') { const _advGo = goHouse; goHouse = function () { const r = _advGo.apply(this, arguments);
  try { const top = document.querySelector('.htop'); if (top && !VIEW && !top.querySelector('#advKitB')) { const b = document.createElement('button'); b.className = 'btn sm'; b.id = 'advKitB'; b.textContent = '🍳 料理台'; b.onclick = () => { sfx('tap'); advKitchen(); }; top.insertBefore(b, top.querySelector('#hshop')); } } catch (e) { console.warn('[adv]', e); }
  return r; }; }
if (typeof SCREEN !== 'undefined' && SCREEN === 'home') setTimeout(() => { try { advHomeEntry(); } catch (e) {} }, 0);
/* 任務書：雙頁樣式 */
(function () {
  const css = document.createElement('style');
  css.textContent = '.qbook{display:grid;grid-template-columns:1fr 1fr;border-radius:8px;overflow:hidden;box-shadow:0 10px 24px rgba(0,0,0,.35);background:#7a4b22;padding:8px}' +
    '.qb-page{background:linear-gradient(#fbf3df,#f1dfb8);padding:14px 16px;min-height:260px;color:#3b2612}' +
    '.qb-l{border-right:2px dashed #c9a46a}' +
    '.qb-page h3{margin:0;font-size:13px;color:#8a6a48;font-weight:700}.qb-page h2{margin:2px 0 8px;font-size:20px}' +
    '.qb-steps{list-style:none;padding:0;margin:0}.qb-steps li{padding:6px 0;border-bottom:1px dotted #c9a46a;font-size:15px}' +
    '.qb-steps li.done{color:#8a9a7a;text-decoration:line-through}.qb-steps li.cur{font-weight:900;color:#7a3e10}' +
    '.qb-npc{font-size:56px;text-align:center;margin-top:4px}.qb-page .qb-r h3{text-align:center;font-size:15px;color:#7a3e10}' +
    '.qb-say{font-size:17px;line-height:1.8;background:rgba(255,255,255,.55);border-radius:10px;padding:8px 10px}' +
    '.qb-todo{font-weight:800;color:#7a3e10;margin-top:12px}' +
    '@media (max-width:600px){.qbook{grid-template-columns:1fr}.qb-l{border-right:0;border-bottom:2px dashed #c9a46a}}';
  document.head.appendChild(css);
})();
