/* 冒險 RPG・第一條路線「古樹藤甲守衛」：村莊負責生活與學習，冒險地圖負責探索與戰鬥。
 * 數學操作直接改變戰況：分數條對齊才破盾、依份數放料才煮得成、算出需要/缺多少才合成得了。
 * 存檔 ST.adv = { bag, hp, hpT, q, gt, log }；胡蘿蔔與農場倉庫（ST.farm.barn.carrot）共用。
 * 底圖暫用聖誕活動的古樹/港口圖（ADV_MAPS[].bg），之後換成冒險版新圖只要改路徑或用主題換裝 adv.bg.<map>。 */
const ADV_IT = {
  berry:  { n: '野莓', e: '🫐', sell: 2, from: '古樹的藤甲史萊姆' },
  vine:   { n: '藤蔓', e: '🌿', sell: 3, from: '古樹的藤甲史萊姆' },
  twig:   { n: '木枝', e: '🪵', sell: 2, from: '古樹的枯木堆、史萊姆' },
  herb:   { n: '藥草', e: '🌱', sell: 3, from: '古樹的藥草叢、史萊姆' },
  ore:    { n: '礦石', e: '🪨', sell: 5, from: '古樹溪邊的礦石' },
  water:  { n: '清水', e: '💧', sell: 1, from: '公會食材鋪' },
  carrot: { n: '胡蘿蔔', e: '🥕', from: '開心農場、公會食材鋪' },
  soup:   { n: '野莓蘿蔔湯', e: '🍲', heal: 3, use: '回復 3 體力' },
  potion: { n: '療傷藥', e: '🧪', heal: 5, use: '回復 5 體力' },
  sword:  { n: '藤木劍', e: '🗡️', gear: 1, use: '破盾後追擊一次，多掉一份材料' },
  shield: { n: '藤編盾', e: '🛡️', gear: 1, use: '每場戰鬥擋下一次反擊' },
};
const ADV_RCP = { // per = 每做 1 份要的材料
  soup:   { at: 'kitchen', per: { berry: 3, carrot: 2 } },
  potion: { at: 'forge', per: { herb: 2, water: 1 } },
  sword:  { at: 'forge', per: { twig: 3, vine: 2, ore: 1 } },
  shield: { at: 'forge', per: { vine: 4, twig: 2 } },
};
const ADV_MON = {
  slime: { n: '藤甲史萊姆', drop: { berry: [3, 5], vine: [1, 2], herb: [1, 2], twig: [0, 2] } },
};
const ADV_MAPS = {
  tree: { n: '星空古樹', bg: 'adv/adv_tree.jpg',
    mons: [['slime', 52, 58], ['slime', 26, 42]],
    nodes: [['herb', 12, 62, 2], ['ore', 70, 48, 1], ['twig', 85, 30, 2]],
    spots: [['camp', '營地料理', 45, 78, 0, 'adv_cook.webp']] },
  port: { n: '月光港口', bg: 'mb/xq_map_port.webp',
    spots: [['forge', '合成工坊', 86, 22, 0, 'adv_forge.webp'], ['trade', '玩家交易所', 84, 74, 1, 'adv_chest.webp'], ['boss', '世界王・潮汐巨蟹', 50, 66, 1, 'adv_door.webp']] },
};
const ADV_Q = [ // 主線委託：古樹藤甲守衛（A.q.main = 目前步驟；0 = 還沒接）
  { id: 'accept', t: '在冒險公會接下委託' },
  { id: 'slime', t: '到星空古樹打倒一隻藤甲史萊姆', go: () => advMap('tree') },
  { id: 'soup', t: '回我的小屋料理台，煮好 2 份野莓蘿蔔湯', go: () => advKitchen() },
  { id: 'potion', t: '到月光港口的合成工坊做 1 瓶療傷藥', go: () => advMap('port') },
];
const ADV_HPMAX = 5, ADV_REGEN = 10 * 60e3, ADV_GATHER_CD = 20 * 60e3, ADV_DAILY = 3;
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
const advIc = (k, n) => `<span class="advic" title="${ADV_IT[k].n}">${ADV_IT[k].e}${n != null ? `<b>${n}</b>` : ''}</span>`;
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
function advHomeEntry() {
  const g = document.querySelector('#screen .village-glade'); if (!g || g.querySelector('.adv-guild')) return;
  const b = document.createElement('button'); b.className = 'adv-guild'; b.dataset.ts = 'adv.guild'; b.type = 'button'; b.setAttribute('aria-label', '冒險公會');
  b.innerHTML = `<img class="adv-guild-img" src="assets/adv/adv_arch.webp" alt=""><span class="adv-guild-t">冒險公會</span>${(q => !q.main || (!q.done && q.main) ? '<b class="xqmark">!</b>' : '')(advSt().q)}`;
  const arch = document.getElementById('hs-go-next'), gr = g.getBoundingClientRect();
  let x = 72, y = 60;
  if (arch) { const r = arch.getBoundingClientRect(); if (r.width) { x = (r.left - gr.left) / gr.width * 100 - 4; y = (r.top - gr.top + r.height * .45) / gr.height * 100; } }
  b.style.left = Math.max(2, Math.min(90, x)) + '%'; b.style.top = Math.max(4, Math.min(88, y)) + '%';
  g.appendChild(b);
  if (typeof themeNow === 'function' && typeof tItem === 'function') { const it = tItem(themeNow(), 'adv.guild'); if (it) { if (it.m === 'hide') b.style.display = 'none'; else tPos(b, it, g, 'adv.guild'); } }
  b.onclick = e => { e.stopPropagation(); sfx('page'); advGuild(); };
}

/* ---------- 冒險公會 ---------- */
function advGuild() {
  const A = advSt(), q = A.q, step = q.main;
  const qCard = q.done ? `<p class="advok">✅ 已完成「古樹藤甲守衛」。可以繼續打史萊姆收材料、做裝備！</p>`
    : !step ? `<p>古樹林間冒出會縮進藤甲的史萊姆，把居民的野莓都搶走了。<br>打倒牠、帶材料回家煮湯，再去港口做療傷藥補給。</p><button class="btn main" id="advAcc">📜 接下委託</button>`
    : `<ol class="advsteps">${ADV_Q.map((s, i) => `<li class="${i < step ? 'done' : i === step ? 'cur' : ''}">${i < step ? '✅' : i === step ? '👉' : '⬜'} ${s.t}${i === step && s.go ? ' <button class="btn sm main" data-advgo="' + i + '">前往</button>' : ''}</li>`).join('')}</ol><small class="mnote">完成獎勵：150 葉子幣＋藤編盾</small>`;
  const bagKs = Object.keys(ADV_IT).filter(k => advHave(k) > 0);
  const g = ST.grade || 4, mech = g <= 2 ? '數線跳格破盾' : g === 3 ? '同分母分數破盾' : g === 4 ? '等值分數破盾' : '異分母分數破盾';
  const recent = A.log.slice(-6).reverse();
  setScreen(`<div class="advg">
    <header class="advh"><h1>⚔️ 冒險公會</h1>${advHpBar()}<span class="grow"></span><span class="shop-balance">🍃 <b>${(ST.leaves || 0).toLocaleString()}</b></span><button class="btn sm" id="advHome">🏠 回森林村</button></header>
    <div class="advgrid">
      <section class="advc advq"><h2>📜 委託板・古樹藤甲守衛</h2>${qCard}
        <div class="advdaily">🗓️ 今日懸賞：打倒 ${ADV_DAILY} 隻藤甲史萊姆（${Math.min(q.dk || 0, ADV_DAILY)}/${ADV_DAILY}）${q.dr ? ' ✅ 已領 30 葉子幣' : (q.dk || 0) >= ADV_DAILY ? ' <button class="btn sm main" id="advDaily">領 30 🍃</button>' : ''}</div></section>
      <section class="advc"><h2>🗺️ 出發冒險</h2>
        <button class="advgo" data-advmap="tree"><b>🌳 星空古樹</b><small>藤甲史萊姆・藥草叢・礦石</small></button>
        <button class="advgo" data-advmap="port"><b>⚓ 月光港口</b><small>合成工坊・交易所・世界王</small></button>
        <p class="mnote">你是 ${g} 年級：史萊姆會用「${mech}」機關。想直接練題目，原本的關卡入口照常可以進。</p></section>
      <section class="advc"><h2>🎒 冒險背包</h2>${bagKs.length ? `<div class="advbag">${bagKs.map(k => `<div class="advbi">${advIc(k, advHave(k))}<small>${ADV_IT[k].n}</small>${ADV_IT[k].heal ? `<button class="btn sm" data-advuse="${k}">吃／用</button>` : ADV_IT[k].gear ? '<small class="tagown">已裝備</small>' : ''}</div>`).join('')}</div>` : '<p class="mnote">背包空空的，去古樹探險吧！</p>'}
        <button class="btn sm" id="advKit">🍳 料理台（我的小屋）</button></section>
      <section class="advc"><h2>🧺 公會食材鋪</h2>
        <div class="advshop">
          <div>${advIc('carrot')} 胡蘿蔔 單買 <b>8</b> 🍃 / 根 <button class="btn sm" data-advbuy="c1">買 1 根</button></div>
          <div>${advIc('carrot')} 胡蘿蔔 一包 5 根 <b>35</b> 🍃 <button class="btn sm" data-advbuy="c5">買一包</button></div>
          <div>${advIc('water')} 清水 <b>3</b> 🍃 / 瓶 <button class="btn sm" data-advbuy="w1">買 1 瓶</button></div>
        </div>
        ${q.cmp ? '<p class="advok">✅ 今日比價完成</p>' : `<div class="advcmp">🧮 比價小任務：哪一種買法，<b>每根</b>胡蘿蔔比較便宜？ <button class="btn sm" data-advcmp="1">單買</button><button class="btn sm" data-advcmp="5">一包 5 根</button><button class="btn sm" data-advcmp="0">一樣</button></div>`}
        <div class="advsell">${['berry', 'vine', 'twig', 'herb', 'ore'].filter(k => advHave(k) > 0).map(k => `<button class="btn sm" data-advsell="${k}">賣 1 ${ADV_IT[k].e}（${ADV_IT[k].sell} 🍃）</button>`).join('') || '<small class="mnote">多餘的材料可以在這裡賣掉</small>'}</div></section>
      <section class="advc advlock"><h2>👥 組隊・👑 大王挑戰・📜 公會任務</h2><p class="mnote">多人功能開發中：之後可以和同班同學組隊、一起打世界王、接班級週任務。</p></section>
      <section class="advc"><h2>📒 我的冒險紀錄</h2>${recent.length ? `<ul class="advlog">${recent.map(x => `<li>${x.ok ? '✅' : '🔁'} ${x.u}${x.first ? ' <b class="tagown">首次答對</b>' : ''}${x.solo ? ' <small>獨立完成</small>' : ''}${x.hint ? ' <small>用了提示</small>' : ''}${x.tries ? ` <small>重試 ${x.tries} 次</small>` : ''}</li>`).join('')}</ul>` : '<p class="mnote">還沒有紀錄。破盾、料理、合成時你自己做的每一步都會記在這裡。</p>'}</section>
    </div></div>`, 'advguild');
  $('#advHome').onclick = () => { sfx('tap'); goHome(); };
  const acc = $('#advAcc'); if (acc) acc.onclick = () => { A.q.main = 1; save(); sfx('win'); toast('📜 接下委託！先去星空古樹找藤甲史萊姆'); advGuild(); };
  document.querySelectorAll('[data-advgo]').forEach(b => b.onclick = () => { sfx('page'); ADV_Q[+b.dataset.advgo].go(); });
  document.querySelectorAll('[data-advmap]').forEach(b => b.onclick = () => { sfx('page'); advMap(b.dataset.advmap); });
  document.querySelectorAll('[data-advuse]').forEach(b => b.onclick = () => advUse(b.dataset.advuse, advGuild));
  $('#advKit').onclick = () => { sfx('tap'); advKitchen(); };
  const dl = $('#advDaily'); if (dl) dl.onclick = () => { A.q.dr = 1; ST.leaves = (ST.leaves || 0) + 30; save(); hud(); sfx('win'); toast('🗓️ 今日懸賞完成：+30 葉子幣'); advGuild(); };
  const BUY = { c1: ['carrot', 1, 8], c5: ['carrot', 5, 35], w1: ['water', 1, 3] };
  document.querySelectorAll('[data-advbuy]').forEach(b => b.onclick = () => { const [k, n, p] = BUY[b.dataset.advbuy];
    if ((ST.leaves || 0) < p) { sfx('bad'); return toast(`葉子幣不夠，還差 ${p - (ST.leaves || 0)} 🍃`); }
    ST.leaves -= p; advAdd(k, n); save(); hud(); sfx('buy'); toast(`買到 ${ADV_IT[k].n} × ${n}`); advGuild(); });
  document.querySelectorAll('[data-advsell]').forEach(b => b.onclick = () => { const k = b.dataset.advsell; advAdd(k, -1); ST.leaves = (ST.leaves || 0) + ADV_IT[k].sell; save(); hud(); sfx('buy'); advGuild(); });
  document.querySelectorAll('[data-advcmp]').forEach(b => b.onclick = () => { // 單買 8 元/根；一包 35÷5 = 7 元/根
    const ok = b.dataset.advcmp === '5'; A.q.ct = (A.q.ct || 0) + (ok ? 0 : 1);
    if (!ok) { sfx('bad'); return toast('再算算看：一包 35 葉子幣有 5 根，平均一根多少？'); }
    A.q.cmp = 1; ST.leaves = (ST.leaves || 0) + 5; advLog('shop', '比較單價', { ok: 1, tries: A.q.ct || 0 }); A.q.ct = 0; save(); hud(); sfx('win');
    toast('答對！35 ÷ 5 = 7，一包每根 7 葉子幣，比單買 8 便宜。+5 🍃'); advGuild(); });
}
function advUse(k, back) {
  const A = advSt(); if (!advHave(k)) return;
  if (A.hp >= ADV_HPMAX) { sfx('bad'); return toast('體力已經是滿的'); }
  advAdd(k, -1); A.hp = Math.min(ADV_HPMAX, A.hp + ADV_IT[k].heal); save(); sfx('ok'); toast(`${ADV_IT[k].e} 用了${ADV_IT[k].n}，體力 ${A.hp}/${ADV_HPMAX}`); back && back();
}

/* ---------- 冒險地圖 ---------- */
const advSlimeSVG = (shield = 1, cls = '') => `<svg viewBox="0 0 120 112" class="advslime ${cls}" aria-hidden="true"><ellipse cx="60" cy="104" rx="42" ry="6" fill="rgba(0,0,0,.2)"/><path d="M14 98 Q8 40 60 20 Q112 40 106 98 Z" fill="#9ad874" stroke="#4f8f3a" stroke-width="3"/><ellipse cx="42" cy="50" rx="11" ry="6" fill="#fff" opacity=".55"/><circle cx="45" cy="70" r="5.5" fill="#2d3b2a"/><circle cx="75" cy="70" r="5.5" fill="#2d3b2a"/><circle cx="47" cy="68" r="1.8" fill="#fff"/><circle cx="77" cy="68" r="1.8" fill="#fff"/><path d="M52 82 Q60 89 68 82" stroke="#2d3b2a" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="34" cy="80" rx="6" ry="3.5" fill="#f59a9a" opacity=".6"/><ellipse cx="86" cy="80" rx="6" ry="3.5" fill="#f59a9a" opacity=".6"/>${shield ? `<g class="advvine"><path d="M9 94 Q16 30 60 14 Q104 30 111 94" fill="none" stroke="#5a7d2a" stroke-width="10" stroke-linecap="round"/><path d="M16 58 Q60 36 104 58 M12 82 Q60 62 108 82" fill="none" stroke="#739f35" stroke-width="7" stroke-linecap="round"/><circle cx="30" cy="40" r="5" fill="#d94b5a"/><circle cx="90" cy="46" r="5" fill="#d94b5a"/><circle cx="60" cy="16" r="5" fill="#d94b5a"/></g>` : ''}</svg>`;
function advMap(name) {
  const M = ADV_MAPS[name], A = advSt(), now = Date.now(); closeModal();
  const bg = typeof themeArt === 'function' ? themeArt('adv.bg.' + name, M.bg) : M.bg;
  const mons = (M.mons || []).map(([k, x, y], i) => `<button class="advmon-m" style="left:${x}%;top:${y}%;animation-delay:${i * .7}s" data-advmon="${k}" aria-label="挑戰${ADV_MON[k].n}">${advSlimeSVG(1)}<span>${ADV_MON[k].n}</span>${A.q.main === 1 ? '<b class="xqmark">!</b>' : ''}</button>`).join('');
  const nodes = (M.nodes || []).map(([k, x, y]) => { const cd = (A.gt[name + k] || 0) - now;
    return `<button class="advnode ${cd > 0 ? 'cd' : ''}" style="left:${x}%;top:${y}%" data-advnode="${k}" aria-label="採集${ADV_IT[k].n}">${ADV_IT[k].e}<small>${cd > 0 ? '⏳' + fmtLeft(cd) : ADV_IT[k].n}</small></button>`; }).join('');
  const spots = (M.spots || []).map(([k, t, x, y, lock, img]) => `<button class="advspot ${lock ? 'lock' : ''} ${img ? 'hasimg' : ''}" style="left:${x}%;top:${y}%" data-advspot="${k}">${img ? `<img class="advspot-img" src="assets/adv/${img}" alt="">` : ''}<span>${t}</span>${lock ? '<small>多人・開發中</small>' : A.q.main === 3 && k === 'forge' ? '<b class="xqmark">!</b>' : ''}</button>`).join('');
  setScreen(`<div class="full-scene mbscene advsc advsc-${name}">
    <img class="mbsc-bg" data-ts="adv.bg.${name}" src="assets/${bg}" alt="${M.n}">
    <div class="mbsc-box">${mons}${nodes}${spots}</div>
    <div class="mbsc-name">⚔️ ${M.n}・冒險</div>
    <div class="xqnav"><button class="btn sm" id="advToG">🏰 冒險公會</button>${Object.keys(ADV_MAPS).map(m => `<button class="btn sm ${m === name ? 'main' : ''}" data-advmap="${m}">${ADV_MAPS[m].n}</button>`).join('')}</div>
    <div class="advmaphp">${advHpBar()}</div>
    <button class="btn sm mbback" id="advBack">🏠 回森林村</button>
  </div>`, 'adv' + name);
  const img = document.querySelector('.mbsc-bg'), box = document.querySelector('.mbsc-box');
  const fit = () => { if (!img || !box) return; const iw = img.naturalWidth || 16, ih = img.naturalHeight || 9;
    const r = img.getBoundingClientRect(), c = img.parentElement.getBoundingClientRect(), sc = Math.min(r.width / iw, r.height / ih), w = iw * sc, h = ih * sc;
    box.style.cssText = `left:${r.left - c.left + (r.width - w) / 2}px;top:${r.top - c.top + (r.height - h) / 2}px;width:${w}px;height:${h}px;`; };
  fit(); if (img && !img.complete) img.addEventListener('load', fit);
  $('#advBack').onclick = () => { sfx('tap'); goHome(); };
  $('#advToG').onclick = () => { sfx('page'); advGuild(); };
  document.querySelectorAll('.advsc [data-advmap]').forEach(b => b.onclick = () => { sfx('page'); advMap(b.dataset.advmap); });
  document.querySelectorAll('[data-advmon]').forEach(b => b.onclick = () => { sfx('tap'); advBattle(b.dataset.advmon, name); });
  document.querySelectorAll('[data-advnode]').forEach(b => b.onclick = () => { const k = b.dataset.advnode, node = M.nodes.find(n => n[0] === k);
    if ((A.gt[name + k] || 0) > Date.now()) { sfx('bad'); return toast(`${ADV_IT[k].n}還在長，等一下再來採`); }
    A.gt[name + k] = Date.now() + ADV_GATHER_CD; advAdd(k, node[3]); save(); sfx('ok'); toast(`採到 ${ADV_IT[k].e} ${ADV_IT[k].n} × ${node[3]}`); advMap(name); });
  document.querySelectorAll('[data-advspot]').forEach(b => b.onclick = () => { const k = b.dataset.advspot;
    if (k === 'forge') { sfx('tap'); return advForge(); }
    if (k === 'camp') { sfx('tap'); return advKitchen(); }
    sfx('bad'); toast(k === 'boss' ? '🦀 潮汐巨蟹還在海底睡覺：世界王要等多人連線開放' : '🏪 交易所要等多人連線開放，現在可以在公會食材鋪買賣'); });
}

/* ---------- 戰鬥：短回合操作＋即時動畫 ---------- */
const ADV_FP = { // [盾 s/d, 技能 c/e]；剩下的盾 = s/d − c/e
  3: [[5, 6, 2, 6], [7, 8, 3, 8], [4, 5, 2, 5], [3, 4, 1, 4], [5, 7, 2, 7]],
  4: [[3, 4, 1, 2], [5, 6, 1, 3], [7, 8, 1, 4], [5, 8, 1, 2], [5, 6, 1, 2]],
  5: [[5, 6, 1, 4], [2, 3, 1, 4], [3, 4, 1, 3], [4, 5, 1, 2], [3, 4, 1, 6]],
};
const ADV_UNIT = { nl: '數線加法（破盾）', 3: '同分母分數減法（破盾）', 4: '等值分數減法（破盾）', 5: '異分母分數減法（破盾）' };
let AB = null; // 目前戰鬥
function advBattle(mon, map) {
  const A = advSt();
  if (A.hp <= 0) { sfx('bad'); return toast('體力用完了：吃野莓蘿蔔湯或療傷藥，或休息一下（每 10 分鐘回 1）'); }
  const g = ST.grade || 4, band = g <= 2 ? 'nl' : g >= 5 ? 5 : g;
  AB = { mon, map, band, tries: 0, hint: 0, block: advHave('shield') > 0, round: 0 };
  if (band === 'nl') advNlRound(g);
  else { const [s, d, c, e] = advPick(ADV_FP[band]), L = d * e / advGcd(d, e);
    Object.assign(AB, { s, d, c, e, L, S: s * L / d, K: c * L / e, step: 1, marks: new Set() }); }
  setScreen(`<div class="full-scene advbt">
    <img class="advbt-bg" src="assets/${ADV_MAPS[map].bg}" alt="">
    <div class="advbt-top">${advHpBar()}<b>⚔️ ${ADV_MON[mon].n}</b><span class="grow"></span><button class="btn sm" id="advRun">🏃 撤退</button></div>
    <div class="advbt-stage" id="advStage">
      <div class="advhero" id="advHero">${typeof animal === 'function' ? `<svg viewBox="-48 -132 96 96">${animal(ST.avatar || 'bunny', 0, 0, 1, { cls: '' })}</svg>` : '🐰'}</div>
      <div class="advfoe" id="advFoe">${advSlimeSVG(1)}</div>
      <div class="advfx" id="advFx"></div>
    </div>
    <div class="advbt-panel" id="advPanel"></div></div>`, 'advbattle');
  $('#advRun').onclick = () => { sfx('tap'); advMap(map); };
  advPanel();
}
function advNlRound(g) { const L = g === 1 ? 10 : 20, a = advRand(g === 1 ? 0 : 3, g === 1 ? 5 : 10), b = advRand(g === 1 ? 1 : 3, g === 1 ? 4 : 9); Object.assign(AB, { L, a, b, pick: null }); }
function advPanel() {
  const P = $('#advPanel'); if (!P || !AB) return;
  setTimeout(() => { const bt = document.querySelector('.advbt'); if (bt && P.isConnected) bt.style.setProperty('--advpanel', (bt.clientHeight - P.offsetTop + 8) + 'px'); }, 0);
  if (AB.band === 'nl') {
    const { L, a, b } = AB;
    P.innerHTML = `<p class="advsay">藤甲有 <b>${2 - AB.round}</b> 道縫。你站在 <b>${a}</b>，技能卡「往前跳 <b>${b}</b> 格」。<br>點你會落在哪一格，就能打中縫隙！</p>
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
const advFx = (cls, ms = 700) => { const s = $('#advStage'); if (!s) return; s.classList.remove(cls); void s.offsetWidth; s.classList.add(cls); setTimeout(() => s && s.classList.remove(cls), ms); };
function advCounter(msg) { // 答錯：史萊姆反擊（藤編盾可擋一次），顯示哪裡沒對齊後重來
  AB.tries++; sfx('bad'); advFx('foe-hit');
  const A = advSt(), m = $('#advMsg');
  if (AB.block) { AB.block = false; m.innerHTML = `🛡️ 藤編盾擋下了反擊！${msg}`; return; }
  A.hp = Math.max(0, A.hp - 1); save();
  const hb = document.querySelector('.advbt-top .advhp'); if (hb) hb.outerHTML = advHpBar();
  if (A.hp <= 0) return advEnd(false);
  m.innerHTML = `💥 史萊姆反擊，體力 −1。${msg}`;
}
function advNlPick(t) {
  const { a, b } = AB, tk = document.querySelector(`[data-tk="${t}"]`);
  if (t !== a + b) { tk.classList.add('bad'); setTimeout(() => tk && tk.classList.remove('bad'), 900);
    return advCounter(`你點的是 ${t}。從 ${a} 往前跳 ${b} 格會到哪裡？${t < a + b ? '還要再往前' : '跳過頭了'}。`); }
  tk.classList.add('good'); advFx('hero-dash'); setTimeout(() => advFx('shake', 500), 250); sfx('ok');
  AB.round++;
  if (AB.round >= 2) return setTimeout(() => advEnd(true), 700);
  setTimeout(() => { advNlRound(ST.grade || 1); advPanel(); }, 800);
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
  sfx('win'); advFx('hero-dash'); setTimeout(() => { advFx('shake', 500); const f = $('#advFoe'); if (f) f.innerHTML = advSlimeSVG(0, 'broke'); }, 250);
  setTimeout(() => advEnd(true), 900);
}
function advEnd(win) {
  const A = advSt(), unit = ADV_UNIT[AB.band], P = $('#advPanel');
  advLog('battle', unit, { ok: win, tries: AB.tries, hint: AB.hint });
  if (!win) { save(); P.innerHTML = `<p class="advsay">😵 體力用完了，先撤退。材料沒有掉，吃料理或療傷藥就能回復。</p><div class="row center"><button class="btn main" id="advBk">回地圖</button><button class="btn" id="advGg">🏰 冒險公會</button></div>`;
    $('#advBk').onclick = () => advMap(AB.map); $('#advGg').onclick = advGuild; return; }
  const drop = {}; Object.entries(ADV_MON[AB.mon].drop).forEach(([k, [a, b]]) => { const n = advRand(a, b); if (n) drop[k] = n; });
  const chase = advHave('sword') > 0; if (chase) { const k = advPick(Object.keys(drop)); drop[k] += 1; }
  Object.entries(drop).forEach(([k, n]) => advAdd(k, n));
  A.q.dk = (A.q.dk || 0) + 1; A.kills = (A.kills || 0) + 1; save();
  const f = $('#advFoe'); if (f) f.classList.add('gone');
  const fx = $('#advFx'); if (fx) fx.innerHTML = Object.keys(drop).map((k, i) => `<span class="advdrop" style="--dx:${(i - 1.5) * 34}px;animation-delay:${i * .12}s">${ADV_IT[k].e}</span>`).join('');
  P.innerHTML = `<p class="advsay"><img class="advchest" src="assets/adv/adv_chest.webp" alt=""> 🎉 打倒${ADV_MON[AB.mon].n}！${chase ? '🗡️ 藤木劍追擊，多掉了一份材料！' : ''}</p>
    <div class="advbag">${Object.entries(drop).map(([k, n]) => `<div class="advbi">${advIc(k, '+' + n)}<small>${ADV_IT[k].n}</small></div>`).join('')}</div>
    <div class="row center"><button class="btn main" id="advBk">繼續探索</button><button class="btn" id="advGg">🏰 冒險公會</button>${A.q.main === 2 ? '<button class="btn" id="advKt">🍳 回小屋煮湯</button>' : ''}</div>`;
  advQStep('slime');
  $('#advBk').onclick = () => advMap(AB.map); $('#advGg').onclick = advGuild; const kt = $('#advKt'); if (kt) kt.onclick = advKitchen;
}

/* ---------- 小屋料理台：依份數調整食材 ---------- */
function advKitchen() {
  const R = ADV_RCP.soup.per, st = { srv: 2, pot: { berry: 0, carrot: 0 }, tries: 0, hint: 0 };
  const render = () => {
    const ks = Object.keys(R);
    modal(`<h2><img class="advhead-ic" src="assets/adv/adv_cook.webp" alt=""> 料理台・野莓蘿蔔湯</h2>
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
      <div class="advtabs">${ks.map(k => `<button class="btn sm ${k === st.k ? 'main' : ''}" data-fk="${k}">${ADV_IT[k].e} ${ADV_IT[k].n}</button>`).join('')}</div>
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
