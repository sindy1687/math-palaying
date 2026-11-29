/* ================= 月光森林舞會（首頁裝扮活動） ================= */
const MB_OPEN_TS = new Date('2026-12-18T00:00:00+08:00').getTime(); // 台灣時間開放
const MB_END_TS = new Date('2026-12-26T00:00:00+08:00').getTime(); // 12/25 整天可玩，26 日結束
const MB_FW_S = new Date('2026-12-24T00:00:00+08:00').getTime(); // 平安夜煙花（僅 12/24）
const MB_FW_E = new Date('2026-12-25T00:00:00+08:00').getTime();
const MB_MC_S = MB_FW_S, MB_MC_E = MB_END_TS; // 「Merry Christmas!」12/24 與 12/25 都顯示
const MB_CLOSED = false; // 管理員手動關閉旗標
let MB_PREV = null, MB_SNAP = null; // 管理員活動預覽：'1218'|'1225'，預覽期間存檔暫停寫入
const mbOpen = () => MB_PREV ? true : (Date.now() >= MB_OPEN_TS && Date.now() < MB_END_TS && !MB_CLOSED);
const mbMc = () => MB_PREV ? MB_PREV === '1225' : (Date.now() >= MB_MC_S && Date.now() < MB_MC_E && !MB_CLOSED);
const mbFw = () => MB_PREV ? MB_PREV === '1225' : (Date.now() >= MB_FW_S && Date.now() < MB_FW_E && !MB_CLOSED);
const MB_SLOTS = { tl: '左上角', tr: '右上角', tt: '標題上方', trt: '標題右側', bl: '左下角', br: '右下角' };
const MBI = { // 裝飾：n名稱 img素材 price月光星星 slots適用位置 cls額外樣式
  light: { n: '暖金燈串', img: 'mb_lights', price: 0, slots: ['tt'] },
  lights2: { n: '彩色燈串', img: 'mb_lights', price: 0, slots: ['tt'], cls: 'mb-hue' },
  gift: { n: '紅蝴蝶結禮盒', img: 'mb_gifts', price: 0, slots: ['bl', 'br'] },
  branchl: { n: '左上積雪松枝', img: 'mb_branchl', price: 3, slots: ['tl'] },
  branchr: { n: '右上積雪松枝', img: 'mb_branchr', price: 3, slots: ['tr'] },
  star: { n: '金星吊飾', img: 'mb_star', price: 2, slots: ['tl', 'tr', 'trt'] },
  wreath: { n: '聖誕花環', img: 'mb_wreath', price: 3, slots: ['tl', 'tr'] },
  moon: { n: '滿月吊飾', img: 'mb_moon', price: 4, slots: ['trt'] },
  lantern: { n: '復古提燈', img: 'mb_lantern', price: 4, slots: ['trt', 'br'] },
  garland: { n: '紅蝴蝶結松枝花綵', img: 'mb_garland', price: 5, slots: ['tt'] },
  tree: { n: '積雪聖誕樹', img: 'mb_tree', price: 5, slots: ['bl', 'br'] },
  gifts: { n: '舞會禮物堆', img: 'mb_gifts', price: 3, slots: ['bl', 'br'] },
  owl: { n: '提燈貓頭鷹', img: 'mb_owl', price: 5, slots: ['br'] },
  holly: { n: '積雪冬青枝', img: 'mb_holly', price: 2, slots: ['bl', 'br'] },
  bell: { n: '金鈴噹', img: 'mb_bell', price: 3, slots: ['tl', 'tr', 'trt'] },
  cane: { n: '拐杖糖', img: 'mb_cane', price: 2, slots: ['tl', 'tr'] },
  snowflake: { n: '雪花吊飾', img: 'mb_snowflake', price: 2, slots: ['tl', 'tr', 'trt'] },
  sock: { n: '聖誕襪', img: 'mb_sock', price: 2, slots: ['tt', 'trt'] },
  snowfox: { n: '狐狸雪人', img: 'mb_snowfox', price: 4, slots: ['bl', 'br'] },
  snowbun: { n: '兔子雪人', img: 'mb_snowbun', price: 4, slots: ['bl', 'br'] },
  house: { n: '薑餅小屋', img: 'mb_house', price: 5, slots: ['bl', 'br'] },
  sleigh: { n: '禮物雪橇', img: 'mb_sleigh', price: 5, slots: ['bl', 'br'] },
  bunarch: { n: '兔耳迎賓拱門', img: 'mb_bunarch', price: 6, slots: ['bl', 'br'] },
  farm: { n: '雪國小菜園', img: 'mb_farm', price: 6, slots: ['bl', 'br'] },
  cottage: { n: '雪中小屋', img: 'mb_cottage', price: 6, slots: ['bl', 'br'] },
  trophy: { n: '舞會金盃', img: 'mb_trophy', price: 6, slots: ['bl', 'br', 'trt'] },
  octo: { n: '聖誕章魚', img: 'mb_octo', price: 5, slots: ['bl', 'br'] },
  letter: { n: '舞會信箋', img: 'mb_letter', price: 3, slots: ['bl', 'br'] },
  popper: { n: '舞會禮花筒', img: 'mb_popper', price: 4, slots: ['bl', 'br'] },
  cottage2: { n: '粉蝶結雪屋', img: 'mb_cottage2', price: 6, slots: ['bl', 'br'] },
};
const MB_TASKS = [
  { id: 'lights', n: '點亮燈串', e: '💡', d: '觀察「金、金、紅」的規律，把燈泡放進缺少的位置', reward: 'lights2', stars: 3 },
  { id: 'candy', n: '分裝舞會禮物', e: '🍬', d: '把 24 顆糖分到 6 個禮物盒，每盒一樣多', reward: 'gifts', stars: 3 },
  { id: 'time', n: '算出開舞時間', e: '🕖', d: '把 18:45 往後移 35 分鐘，寫出開舞時間', reward: 'owl', stars: 4 },
];
function mbData() {
  ST.mball = ST.mball || {}; const m = ST.mball;
  m.slots = m.slots || {}; m.tasks = m.tasks || {}; m.daily = m.daily || {};
  if (m.stars === undefined) m.stars = 0;
  if (m.anim === undefined) m.anim = 1;
  return m;
}
const mbHave = id => (ST.items && ST.items['mb_' + id]) || 0;
const mbPlaced = (id, slots) => Object.values(slots || mbData().slots).filter(x => x === id).length;
const mbAdd = (id, n = 1) => { ST.items = ST.items || {}; ST.items['mb_' + id] = mbHave(id) + n; };
/* ---------- 聖誕森林居民（大地圖上可解鎖的聖誕造型居民） ---------- */
const MB_VILL = { // n名稱 img聖誕素材 kind一般造型(animal) how解鎖條件 go前往入口 sc活動期間站哪張圖
  fox:   { n: '舞會主持狐狸', img: 'mb_fox',    kind: 'fox',      how: '到舞會「領取迎賓禮」就能邀請她', go: 'gift',   sc: 'home'   },
  owl:   { n: '提燈貓頭鷹',   img: 'mb_owlbig', kind: 'owl',      how: '到星燈舞會廣場完成「算出開舞時間」', go: 'time', sc: 'plaza'  },
  hedge: { n: '市集刺蝟',     img: 'mb_hedge',  kind: 'hedgehog', how: '到雪夜禮物市集完成「點亮燈串」',   go: 'lights', sc: 'market' },
  bun:   { n: '送禮兔子',     img: 'mb_bun',    kind: 'bunny',    how: '到雪夜禮物市集完成「分裝舞會禮物」', go: 'candy', sc: 'market' },
};
const MB_VILL_TASK = { lights: 'hedge', candy: 'bun', time: 'owl' };
// 大地圖造型：活動期間預設聖誕版（vlook[k]!==0）；結束後只有設為 1 的才穿聖誕裝
const mbVillX = (k, m) => { m = m || mbData(); const v = m.vlook && m.vlook[k]; return v === 1 || (mbOpen() && v !== 0); };
function mbResBtn(k, cls) { // 居民按鈕：大地圖與活動地圖共用（活動期間穿聖誕裝）
  const r = MB_VILL[k], x = mbVillX(k);
  return `<button class="mbres ${cls || 'mr-' + k}" data-mbres="${k}" aria-label="${r.n}">${x ? `<img src="assets/mb/${r.img}.webp" alt="">` : `<svg viewBox="-60 -140 120 145" aria-hidden="true">${typeof animal === 'function' ? animal(r.kind, 0, 0, 1, {}) : ''}</svg>`}</button>`;
}
function mbVillGrant(k) { // 首次達成條件自動發放（每帳號限一次）
  const m = mbData(); m.vill = m.vill || {};
  if (m.vill[k]) return; m.vill[k] = 1; save();
  setTimeout(() => toast(`🎄 解鎖聖誕居民「${MB_VILL[k].n}」！到森林圖鑑可換大地圖造型`), 800);
}
function mbResidentInfo(k) {
  const r = MB_VILL[k], m = mbData(), got = m.vill && m.vill[k], x = mbVillX(k, m), before = !MB_PREV && Date.now() < MB_OPEN_TS;
  const art = x ? `<img class="mbres-big" src="assets/mb/${r.img}.webp" alt="">`
    : `<svg class="mbres-big" viewBox="-60 -140 120 145" aria-hidden="true">${typeof animal === 'function' ? animal(r.kind, 0, 0, 1, {}) : ''}</svg>`;
  modal(`<h2>${x ? '🎄' : '🌿'} ${r.n}</h2><div class="center">${art}</div>
    ${got ? '<p class="mnote center">聖誕造型已解鎖！到「森林圖鑑 → 森林朋友 → 聖誕系列」可以更換大地圖造型。</p>'
      : mbOpen() ? `<p class="mnote">${r.how}。達成後會自動解鎖聖誕造型！</p><div class="row center"><button class="btn main" id="mrGo">去看看</button></div>`
      : before ? '<p class="mnote center">牠是森林裡的居民，平常就在村子附近活動。</p>'
      : '<p class="mnote center">聖誕舞會已經結束，這套聖誕造型無法再取得。</p>'}`);
  const g = $('#mrGo'); if (g) g.onclick = () => { closeModal(); ({ gift: mballPage, candy: mbTaskCandy, lights: mbTaskLights, time: mbTaskTime })[r.go](); };
}
function mbVillBookHTML() { // 森林圖鑑 → 森林朋友 → 聖誕系列
  const m = mbData(), ended = !mbOpen() && !MB_PREV;
  if (!MB_PREV && Date.now() < MB_OPEN_TS && !Object.keys(m.vill || {}).length) return ''; // 12/18 前不顯示聖誕系列
  return `<h3 class="mbvill-t">🎄 聖誕系列</h3><div class="fgrid">${Object.entries(MB_VILL).map(([k, r]) => {
    const got = m.vill && m.vill[k], on = m.vlook && m.vlook[k] === 1;
    return `<div class="fc mbvc ${got ? '' : 'lock'}"><img src="assets/mb/${r.img}.webp" alt=""><b>${r.n}</b>
      <span>${got ? (on ? '聖誕造型展示中' : '已解鎖') : ended ? '活動已結束' : '🔒 ' + r.how}</span>
      ${got ? `<button class="btn sm" data-vlook="${k}">${on ? '用一般造型' : '設為大地圖造型'}</button>` : ''}</div>`;
  }).join('')}</div>`;
}
const mbImg = (id, cls) => `<img class="${cls || 'mbit'} ${MBI[id].cls || ''}" src="assets/mb/${MBI[id].img}.webp" alt="" draggable="false">`;
/* ---------- 活動入口 ---------- */
const mbStar = () => '<img class="mbstaric" src="assets/mb/mb_starico.webp" alt="⭐">';
function mbGateArt() { return (Date.now() < MB_END_TS || MB_PREV) ? '<span class="mb-poster" aria-hidden="true"><img src="assets/mb/mb_poster.webp" alt=""></span>' : '<span class="mb-portal" aria-hidden="true"><img src="assets/mb/mb_portal.webp" alt=""></span>'; }
function mbEntryLabel() { return mbOpen() ? '進入月光森林舞會' : (Date.now() < MB_OPEN_TS ? '12/18 開放' : '已結束・裝飾保留中'); }
function mbIntro() {
  const before = !MB_PREV && Date.now() < MB_OPEN_TS;
  modal(`<h2>🌙 月光森林舞會</h2><div class="mbintro">${before ? '<img class="mb-portalbig" src="assets/mb/mb_portal.webp" alt="">' : '<span class="mb-anim mbi-anim"></span>'}</div>
    ${before ? `<p class="mnote">狐狸和兔子要在雪地裡開舞會了！<b>12 月 18 日</b>舞會之門開啟後，可以領迎賓禮、玩舞會數學任務、賺月光星星換裝飾，再把聖誕裝飾掛到你的舞會首頁。</p>
    <p class="center"><span class="mbnote">傳送門還在沉睡中，時間到再來玩！</span></p>`
    : `<p class="mnote">舞會已經結束了。領到的裝飾都還在背包裡，儲存好的布置會繼續顯示，隨時可以更換或收回。</p>
    <div class="row center"><button class="btn main" id="mbVEdit">🎀 查看我的布置</button></div>`}`);
  if ($('#mbVEdit')) $('#mbVEdit').onclick = () => mbEditHome();
}
function mbCardHTML(slots, edit) {
  const m = mbData();
  return `<div class="mbcard ${edit ? 'mbedit' : ''}" id="mbCard">
    <span class="mb-anim" ${m.anim ? '' : 'style="animation:none"'}></span>
    ${Object.keys(MB_SLOTS).map(s => {
      const it = slots[s];
      return `<button class="mbslot ms-${s} ${edit ? 'editable' : ''}" data-ms="${s}" aria-label="${MB_SLOTS[s]}">${it ? mbImg(it, 'mbplace') : (edit ? '<span class="msplus">＋</span>' : '')}</button>`;
    }).join('')}
    ${m.outfit ? '<img class="mbchar fox" src="assets/mb/mb_fox.webp" alt=""><img class="mbchar bun" src="assets/mb/mb_bun.webp" alt="">' : ''}
  </div>`;
}
/* ---------- 活動主頁 ---------- */
function mballPage(edit) {
  if (edit) return mbEditHome();
  const m = mbData();
  const doneN = MB_TASKS.filter(t => m.tasks[t.id]).length;
  modal(`<h2>🌙 月光森林舞會</h2>
    <div class="mbwrap">
      <img class="mbtitle" src="assets/mb/mb_banner.webp" alt="">
      ${mbCardHTML(m.slots, edit)}
      <div class="mbbar"><span class="mbstar">${mbStar()}月光星星 × ${m.stars}</span>${m.outfit ? '<span class="tagown">狐兔聖誕雙人套裝 展示中</span>' : ''}</div>
      ${edit ? `<div class="mbslots">${Object.entries(MB_SLOTS).map(([s, n]) => `<button class="bagcat" data-msp="${s}">${n}</button>`).join('')}</div>
        <div class="row center wrap"><button class="btn main" id="mbSave">💾 儲存布置</button><button class="btn" id="mbCancel">↩ 取消編輯</button></div>` : `
        <div class="row center wrap">
          <button class="btn main" id="mbEdit">🎀 裝扮首頁</button>
          <button class="btn" id="mbTasks">🎯 舞會任務 ${doneN}/3</button>
          <button class="btn" id="mbShop">🛍️ 活動商店</button>
          ${m.gift ? '' : '<button class="btn" id="mbGift">🎁 領迎賓禮</button>'}
        </div>
        <div class="row center wrap"><label class="mbanim"><input type="checkbox" id="mbAnim" ${m.anim ? 'checked' : ''}> 首頁動畫</label></div>`}
    </div>`, 'wide mbm');
  {
    $('#mbEdit').onclick = () => { sfx('tap'); mbEditHome(); };
    $('#mbTasks').onclick = () => { sfx('tap'); mbTasksPage(); };
    $('#mbShop').onclick = () => { sfx('tap'); mbShopPage(); };
    if ($('#mbGift')) $('#mbGift').onclick = () => { const mm = mbData(); mm.gift = 1; mbAdd('light'); mbAdd('gift'); save(); hud(); sfx('win'); mbVillGrant('fox');
      modal(`<h2>🎁 迎賓禮領到了！</h2><div class="center"><img class="mbpop" src="assets/mb/mb_popper.webp" alt=""></div>
        <p class="mnote center">獲得「暖金燈串 ×1」和「紅蝴蝶結禮盒 ×1」，已放進背包。點「裝扮首頁」把它們掛上去吧！</p>
        <div class="row center"><button class="btn main" id="mbGGo">🎀 去裝扮首頁</button><button class="btn" id="mbGOk">先逛逛</button></div>`);
      $('#mbGGo').onclick = () => mbEditHome(); $('#mbGOk').onclick = () => mballPage(); };
    if ($('#mbAnim')) $('#mbAnim').onchange = e => { m.anim = e.target.checked ? 1 : 0; save(); mballPage(); };
  }
}
function mbBindCancel(work) {
  $('#mby').onclick = () => mbReopen(work);
  $('#mbn').onclick = () => mballPage();
  $('#mbs').onclick = () => { mbData().slots = work; save(); sfx('win'); toast('✨ 布置儲存好了！'); mballPage(); };
}
function mbRebindEdit(work) { document.querySelectorAll('[data-ms]').forEach(b => b.onclick = () => mbSlotMenu(b.dataset.ms, work)); document.querySelectorAll('[data-msp]').forEach(b => b.onclick = () => mbSlotMenu(b.dataset.msp, work)); }
/* ---------- 槽位操作 ---------- */
function mbSlotMenu(s, work) {
  const cur = work[s];
  const owned = Object.keys(MBI).filter(k => mbHave(k) > mbPlaced(k, work) && MBI[k].slots.includes(s));
  const other = Object.keys(MBI).filter(k => mbHave(k) > 0 && !MBI[k].slots.includes(s));
  modal(`<h2>🎀 ${MB_SLOTS[s]}${cur ? `・${MBI[cur].n}` : ''}</h2>
    ${cur ? `<div class="center"><span class="mbframe">${mbImg(cur, 'mbit big')}</span></div><div class="row center wrap">
      <button class="btn" id="msBack">收回背包</button>
      ${Object.keys(MB_SLOTS).filter(x => x !== s && MBI[cur].slots.includes(x)).map(x => `<button class="btn" data-move="${x}">${work[x] ? '替換' : '移到'}${MB_SLOTS[x]}</button>`).join('')}
    </div>` : ''}
    ${owned.length ? `<h3>可以放這裡（背包）</h3><div class="mbpick">${owned.map(k => `<button class="mbpi" data-pick="${k}">${mbImg(k)}<b>${MBI[k].n}</b><small>可擺 ${mbHave(k) - mbPlaced(k, work)}／持有 ${mbHave(k)}</small></button>`).join('')}</div>` : cur ? '' : '<p class="mnote">背包裡沒有適合這個位置的裝飾。完成舞會任務或到活動商店兌換吧！</p>'}
    <div class="row center"><button class="btn" id="msClose">關閉</button></div>`);
  $('#msClose').onclick = () => mbReopen(work);
  if (cur) {
    $('#msBack').onclick = () => { delete work[s]; sfx('tap'); mbReopen(work); };
    document.querySelectorAll('[data-move]').forEach(b => b.onclick = () => { work[b.dataset.move] = cur; delete work[s]; sfx('tap'); mbReopen(work); });
  }
  document.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => { work[s] = b.dataset.pick; sfx('tap'); mbReopen(work); });
}
function mbReopen(work) { // 回到編輯中的活動頁（帶 working copy）；大地圖編輯時改為重渲地圖
  if (MB_EDIT_WORK !== null) { MB_EDIT_WORK = work; try { closeModal(); } catch (e) {} goHome(); return; }
  const m = mbData(); modal(`<h2>🌙 月光森林舞會</h2><div class="mbwrap">${mbCardHTML(work, true)}
    <div class="mbbar"><span class="mbstar">${mbStar()}月光星星 × ${m.stars}</span></div>
    <div class="mbslots">${Object.entries(MB_SLOTS).map(([s, n]) => `<button class="bagcat" data-msp="${s}">${n}</button>`).join('')}</div>
    <div class="row center wrap"><button class="btn main" id="mbSave">💾 儲存布置</button><button class="btn" id="mbCancel">↩ 取消編輯</button></div></div>`, 'wide mbm');
  mbRebindEdit(work);
  $('#mbSave').onclick = () => { m.slots = work; save(); sfx('win'); toast('✨ 布置儲存好了，每次開舞會都是這個樣子！'); mballPage(); };
  $('#mbCancel').onclick = () => {
    if (JSON.stringify(work) !== JSON.stringify(m.slots)) { modal(`<h2>放棄修改嗎？</h2><p class="mnote">布置還沒有儲存。</p><div class="row center"><button class="btn" id="mby">繼續編輯</button><button class="btn" id="mbn">放棄</button><button class="btn main" id="mbs">儲存</button></div>`); mbBindCancel(work); }
    else mballPage();
  };
}
/* ---------- 舞會任務 ---------- */
function mbTasksPage() {
  const m = mbData();
  const doneN = MB_TASKS.filter(t => m.tasks[t.id]).length;
  modal(`<h2>🎯 舞會數學任務</h2>
    <div class="mbboard"><div class="mbtaskl">${MB_TASKS.map(t => {
    const done = m.tasks[t.id], day = m.daily[t.id] === dayKey();
    return `<button class="mbtask ${done ? 'done' : ''}" data-mt="${t.id}"><span class="mbe">${t.e}</span><div class="binfo"><b>${t.n}${done ? ' ✅' : ''}</b><small>${t.d}</small><small class="mbrew">${done ? `已領首次獎勵・${day ? '今日挑戰已完成' : '今日重玩 +2 ⭐'}` : `首次獎勵：${MBI[t.reward].n} + ${t.stars} ⭐`}</small></div></button>`;
  }).join('')}</div></div>
  ${doneN === 3 ? `<div class="badge new mbmedalbox"><img class="mbmedal" src="assets/mb/mb_medal.webp" alt=""><span>🦊🐰 三項任務都完成了！「狐兔聖誕雙人套裝」已穿在舞會主角身上囉！</span></div>` : ''}
  <div class="row center"><button class="btn" id="mtBack">← 回舞會</button></div>`);
  if (!m.outfit && doneN === 3) { m.outfit = 1; save(); }
  $('#mtBack').onclick = () => mballPage();
  document.querySelectorAll('[data-mt]').forEach(b => b.onclick = () => { sfx('tap'); ({ lights: mbTaskLights, candy: mbTaskCandy, time: mbTaskTime })[b.dataset.mt](); });
}
function mbTaskDone(tid) {
  const m = mbData(), t = MB_TASKS.find(x => x.id === tid);
  let msg = [];
  if (!m.tasks[tid]) { m.tasks[tid] = 1; mbAdd(t.reward); m.stars += t.stars; msg.push(`${MBI[t.reward].n} ×1、月光星星 ×${t.stars}`); }
  if (m.daily[tid] !== dayKey()) { m.daily[tid] = dayKey(); if (m.tasks[tid] && msg.length === 0) { m.stars += 2; msg.push('每日挑戰 月光星星 ×2'); } }
  save(); hud(); sfx('win');
  if (MB_VILL_TASK[tid]) mbVillGrant(MB_VILL_TASK[tid]);
  if (/^mb(market|plaza)$/.test(SCREEN)) mbSceneGo(SCREEN.slice(2)); // 人在活動地圖：即時更新（廣場亮燈／小橋開放）
  const doneN = MB_TASKS.filter(x => m.tasks[x.id]).length;
  modal(`<h2>🎉 過關！</h2><div class="center"><img class="mbpop" src="assets/mb/mb_popper.webp" alt=""></div><p class="mnote center">${msg.length ? '獲得：' + msg.join('、') : '再練習一次，明天還有每日挑戰獎勵！'}</p>
    ${!m.outfit && doneN === 3 ? '<div class="badge new mbmedalbox"><img class="mbmedal" src="assets/mb/mb_medal.webp" alt=""><span>🦊🐰 三項任務都完成了！「狐兔聖誕雙人套裝」解鎖！</span></div>' : ''}
    <div class="row center"><button class="btn" id="mtNext">回任務列表</button><button class="btn main" id="mtHome">回舞會首頁</button></div>`);
  if (!m.outfit && doneN === 3) { m.outfit = 1; save(); }
  $('#mtNext').onclick = mbTasksPage; $('#mtHome').onclick = () => mballPage();
}
function mbTaskLights() {
  const seq = ['金', '金', '紅', '金', '金', null, '金', '金', '紅'], pick = { v: null, i: null };
  const draw = () => { modal(`<h2>💡 點亮燈串</h2><p class="mnote">燈串的燈泡照「金、金、紅」的規律排，有一顆掉下來了。把對的顏色放回去！</p>
    <div class="mbwire">${seq.map((c, i) => pick.i === i ? `<button class="mbbulb put ${pick.v === '紅' ? 'r' : 'g'}" data-pt="${i}">${pick.v === '紅' ? '🔴' : '🟡'}</button>` : c ? `<span class="mbbulb ${c === '紅' ? 'r' : 'g'}">${c === '紅' ? '🔴' : '🟡'}</span>` : `<button class="mbbulb hole" data-pt="${i}">▢</button>`).join('')}</div>
    <div class="row center wrap"><b>挑一顆燈泡：</b><button class="btn" data-pc="金">🟡 金</button><button class="btn" data-pc="紅">🔴 紅</button><button class="btn" data-pc="藍">🔵 藍</button></div>
    <div class="row center"><button class="btn" id="mlBack">回任務</button><button class="btn main" id="mlGo" ${pick.i === null ? 'disabled' : ''}>檢查燈串</button></div><p class="mnote" id="mlMsg"></p>`);
    $('#mlBack').onclick = mbTasksPage;
    document.querySelectorAll('[data-pc]').forEach(b => b.onclick = () => { pick.v = b.dataset.pc; pick.i = seq.indexOf(null); draw(); });
    document.querySelectorAll('[data-pt]').forEach(b => b.onclick = () => { if (pick.i === +b.dataset.pt) { pick.i = null; pick.v = null; draw(); } });
    $('#mlGo').onclick = () => { if (pick.v === '紅') mbTaskDone('lights'); else { $('#mlMsg').textContent = '還不對喔！圈出每三顆一組，再看看空格的位置。'; sfx('bad'); } };
  };
  draw();
}
function mbTaskCandy() {
  const N = 24, B = 6, box = [0, 0, 0, 0, 0, 0];
  const left = () => N - box.reduce((a, b) => a + b, 0);
  const draw = () => { modal(`<h2>🍬 分裝舞會禮物</h2><p class="mnote">有 ${N} 顆糖要分進 ${B} 個禮物盒，每盒要一樣多。點盒子放糖，再點盒子上的糖可以拿回來。</p>
    <div class="mbpool">糖果池：${'🍬'.repeat(left())}<b>${left()}</b></div>
    <div class="mbboxes">${box.map((n, i) => `<button class="mboxx" data-bx="${i}"><span class="bxc">${'🍬'.repeat(n)}</span><b>第${i + 1}盒 ${n}</b></button>`).join('')}</div>
    <div class="row center">每盒分到 <input id="mcAns" class="sqn" type="number" inputmode="numeric" min="0" max="24"> 顆</div>
    <div class="row center"><button class="btn" id="mcBack">回任務</button><button class="btn main" id="mcGo">檢查</button></div><p class="mnote" id="mcMsg"></p>`);
    $('#mcBack').onclick = mbTasksPage;
    document.querySelectorAll('[data-bx]').forEach(b => b.onclick = () => { const i = +b.dataset.bx; if (left() > 0) box[i]++; else if (box[i] > 0) box[i]--; else return toast('糖果池沒有糖了'); sfx('tap'); draw(); });
    $('#mcGo').onclick = () => { const v = +$('#mcAns').value;
      if (left() > 0) { $('#mcMsg').textContent = '糖果還沒分完，池子裡還有 ' + left() + ' 顆。'; return sfx('bad'); }
      if (!box.every(x => x === box[0])) { $('#mcMsg').textContent = '每盒數量還不一樣多，把多的盒子點一下拿回來重分。'; return sfx('bad'); }
      if (v !== box[0]) { $('#mcMsg').textContent = '糖分對了，但答案寫錯囉——每盒放了幾顆？'; return sfx('bad'); }
      mbTaskDone('candy'); };
  };
  draw();
}
function mbTaskTime() {
  let mv = 0;
  const fmt = t => `${String(18 + Math.floor((45 + t) / 60)).padStart(2, '0')}:${String((45 + t) % 60).padStart(2, '0')}`;
  const draw = () => { modal(`<h2>🕖 算出開舞時間</h2><p class="mnote">舞會要從 <b>18:45</b> 往後移 <b>35 分鐘</b>。拖動時間軸到對的位置，再寫出開舞時間。</p>
    <div class="mbtl"><input type="range" id="mtSlider" min="0" max="90" step="5" value="${mv}"><div class="mbtlv"><span>18:45</span><b id="mtShow">+${mv} 分 → ${fmt(mv)}</b><span>20:15</span></div></div>
    <div class="row center">開舞時間 <input id="mtAns" class="sqn" style="width:90px" placeholder="19:20" maxlength="5"></div>
    <div class="row center"><button class="btn" id="mtBack">回任務</button><button class="btn main" id="mtGo">檢查</button></div><p class="mnote" id="mtMsg"></p>`);
    $('#mtBack').onclick = mbTasksPage;
    $('#mtSlider').oninput = e => { mv = +e.target.value; $('#mtShow').textContent = `+${mv} 分 → ${fmt(mv)}`; };
    $('#mtGo').onclick = () => { const v = ($('#mtAns').value || '').replace(/[：.\s]/g, ':');
      if (mv !== 35) { $('#mtMsg').textContent = `時間軸移了 ${mv} 分鐘，要移 35 分鐘喔。先看看離 19:00 還有幾分鐘。`; return sfx('bad'); }
      if (v !== '19:20') { $('#mtMsg').textContent = '時間軸對了，但寫出的時間不對。18:45 + 35 分是幾點幾分？'; return sfx('bad'); }
      mbTaskDone('time'); };
  };
  draw();
}
/* ---------- 活動商店 ---------- */
function mbShopPage() {
  const m = mbData();
  modal(`<h2>🛍️ 舞會活動商店</h2><div class="mbbar"><span class="mbstar">${mbStar()}月光星星 × ${m.stars}</span><span class="mbnote">完成舞會任務＆每日挑戰可以賺星星</span></div>
    <div class="shopgrid">${Object.keys(MBI).filter(k => MBI[k].price > 0).map(k => { const it = MBI[k], have = mbHave(k), can = m.stars >= it.price;
    return `<div class="si">${mbImg(k, 'mbit')}<b>${it.n}</b><small class="fuse">可放：${it.slots.map(s => MB_SLOTS[s]).join('、')}</small>${have ? `<span class="tagown">背包有 ${have}</span>` : ''}<button class="btn sm ${can ? 'main' : ''}" data-mb="${k}" ${can ? '' : 'disabled'}>${it.price} ⭐</button>${can ? '' : `<span class="lack">還差 ${it.price - m.stars} ⭐</span>`}</div>`; }).join('')}</div>
    <div class="row center"><button class="btn" id="msBack2">← 回舞會</button></div>`);
  $('#msBack2').onclick = () => mballPage();
  document.querySelectorAll('[data-mb]').forEach(b => b.onclick = () => { const k = b.dataset.mb, it = MBI[k]; if (mbData().stars < it.price) return;
    mbData().stars -= it.price; mbAdd(k); save(); hud(); sfx('buy'); toast(`換到「${it.n}」了！去「裝扮首頁」把它掛上吧`); mbShopPage(); });
}
/* ---------- 首頁聖誕換裝 ---------- */
const MB_VIL = { // 村莊八個地標 → 聖誕版素材（活動期間替換）
  'vil-pond': 'mb/mb_pond.webp', 'vil-board': 'mb/mb_board.webp', 'vil-shop': 'mb/mb_cottage2.webp', 'vil-house': 'mb/mb_cottage.webp',
  'vil-farm': 'mb/mb_farm.webp', 'vil-portal': 'mb/mb_portal.webp', 'vil-map': 'mb/mb_scroll.webp', 'vil-arch': 'mb/mb_bunarch.webp',
  'vil-plaque': 'mb/mb_gbanner.webp', 'vil-btn-green': 'mb/mb_plaque.webp'
};
const mbVilArt = n => mbOpen() && MB_VIL[n] ? MB_VIL[n] : n + '.webp';
const mbAnimOff = () => !mbData().anim || document.documentElement.classList.contains('am-off');
function mbHomeLayer() { // 首頁疊層：大地圖裝飾＋雪景粒子＋平安夜祝福與煙花（mc=祝福 fw=煙花鈕）
  const m = mbData(), work = MB_EDIT_WORK, slots = work || m.slots || {}, has = Object.keys(slots).length;
  const mc = mbMc(), fw = mbFw(), off = mbAnimOff(), ed = !!work;
  return `<div class="mbx-layer ${ed ? 'mbedit' : ''}">
    ${MB_PREV ? `<div class="mbprev">👁 預覽中｜${MB_PREV === '1218' ? '12/18 開幕版' : '12/25 聖誕節版'}<button class="btn sm" id="mbPrevX">退出預覽</button></div>` : ''}
    ${mc ? '<div class="mbmc">✦ Merry Christmas! ✦</div>' : ''}
    ${mbOpen() && !off ? `<div class="mbsnow">${[...Array(12)].map((_, i) => `<i style="left:${(i * 83 + 5) % 100}%;animation-duration:${7 + (i * 5) % 6}s;animation-delay:${-(i * 1.3).toFixed(1)}s"></i>`).join('')}</div>` : ''}
    ${fw && !off ? `<canvas id="mbFw" class="mbfw"></canvas><button class="btn sm mbfwbtn" id="mbFwBtn">🎆 ${MB_PREV ? '試放煙花' : '放煙花'}</button>` : ''}
    ${mc && off ? '<div class="mbtwk"><i>✦</i><i>✧</i><i>✦</i><i>✧</i><i>✦</i></div>' : ''}
    <div class="mbmap-box">${Object.keys(MB_SLOTS).map(s => { // 大地圖裝飾：顯示時不擋地標點擊（pointer-events:none），編輯時才可點
      const it = slots[s]; if (!it && !ed) return '';
      return `<button class="mbslot ms-${s} mbmap ${ed ? 'editable' : ''}" data-ms="${s}" aria-label="${MB_SLOTS[s]}">${it ? mbImg(it, 'mbplace') : '<span class="msplus">＋</span>'}</button>`;
    }).join('')}${Object.keys(MB_VILL).map(k => { // 森林居民：活動期間各自站在村莊／市集／舞會廣場
      if (mbOpen() && MB_VILL[k].sc !== 'home') return '';
      return mbResBtn(k);
    }).join('')}${mbOpen() ? '<button class="mbto mbt-market" id="mbToMarket" aria-label="前往雪夜禮物市集"><span class="mbto-t">🎁 雪夜禮物市集</span></button>' : ''}</div>
    ${ed ? `<div class="mbeditbar">${Object.entries(MB_SLOTS).map(([s, n]) => `<button class="bagcat" data-msp="${s}">${n}</button>`).join('')}
      <button class="btn main sm" id="mbMapSave">💾 儲存布置</button><button class="btn sm" id="mbMapCancel">↩ 取消編輯</button></div>` : ''}
  </div>`;
}
function mbHomeBind() {
  const px = $('#mbPrevX'); if (px) px.onclick = () => mbPreviewExit();
  { // 裝飾層對齊 SVG 地圖「實際繪圖區」（viewBox letterbox 在元素內留白，% 座標要對齊圖稿而非元素框）
    const svg = document.querySelector('.village-glade-map'), box = document.querySelector('.mbmap-box'), host = svg && svg.closest('.full-scene');
    if (svg && box && host) {
      const r = svg.getBoundingClientRect(), c = host.getBoundingClientRect(), vb = (svg.getAttribute('viewBox') || '0 0 1 1').split(/\s+/).map(Number);
      const sc = Math.min(r.width / (vb[2] || 1), r.height / (vb[3] || 1)), w = (vb[2] || 1) * sc, h = (vb[3] || 1) * sc;
      box.style.cssText = `left:${r.left - c.left + (r.width - w) / 2}px;top:${r.top - c.top + (r.height - h) / 2}px;width:${w}px;height:${h}px;`;
    }
  }
  document.querySelectorAll('.mbx-layer [data-mbres]').forEach(b => b.onclick = () => { sfx('tap'); mbResidentInfo(b.dataset.mbres); });
  const tm = $('#mbToMarket'); if (tm) tm.onclick = () => { sfx('page'); mbSceneGo('market'); };
  if (MB_EDIT_WORK) { // 大地圖編輯模式：槽位按鈕、位置鈕、儲存／取消
    document.querySelectorAll('.mbx-layer [data-ms], .mbx-layer [data-msp]').forEach(b => b.onclick = () => { sfx('tap'); mbSlotMenu(b.dataset.ms || b.dataset.msp, MB_EDIT_WORK); });
    const fin = ok => { if (ok) { mbData().slots = MB_EDIT_WORK; save(); sfx('win'); toast('✨ 布置儲存好了，每次回首頁都能看到！'); } MB_EDIT_WORK = null; try { closeModal(); } catch (e) {} goHome(); };
    const sv = $('#mbMapSave'); if (sv) sv.onclick = () => fin(true);
    const cc = $('#mbMapCancel'); if (cc) cc.onclick = () => {
      if (JSON.stringify(MB_EDIT_WORK) === JSON.stringify(mbData().slots)) return fin(false);
      modal(`<h2>放棄修改嗎？</h2><p class="mnote">布置還沒有儲存。</p><div class="row center"><button class="btn" id="mby">繼續編輯</button><button class="btn" id="mbn">放棄</button><button class="btn main" id="mbs">儲存</button></div>`);
      $('#mby').onclick = () => mbReopen(MB_EDIT_WORK);
      $('#mbn').onclick = () => fin(false);
      $('#mbs').onclick = () => fin(true);
    };
  }
  if (!mbFw() || mbAnimOff()) return;
  const m = mbData(), today = dayKey();
  if (m.fwDay !== today) { m.fwDay = today; save(); setTimeout(() => mbFireworks(4000), 700); }
  const b = $('#mbFwBtn'); if (b) b.onclick = () => { sfx('coin'); mbFireworks(4000); };
}
/* ---------- 三張連動地圖：村莊 → 雪夜禮物市集 → 星燈舞會廣場（12/26 關閉入口） ---------- */
const MB_SCENES = { market: '雪夜禮物市集', plaza: '星燈舞會廣場' };
const mbSceneOpen = name => mbOpen() && (name === 'market' || name === 'plaza');
function mbSceneGo(name) { // 進活動地圖；plaza 需先完成市集任一任務（預覽可直接看）
  if (!mbSceneOpen(name)) { toast('🌙 聖誕活動已結束，市集和舞會廣場休息中'); return goHome(); }
  if (name === 'plaza') {
    const t = mbData().tasks || {}, open = t.candy || t.lights;
    if (!open && !MB_PREV) return mbBridgeLock();
  }
  setScreen(`<div class="full-scene mbscene mbsc-${name}">
    <img class="mbsc-bg" src="assets/mb/mb_${name === 'market' ? 'market' : 'ball'}.webp" alt="${MB_SCENES[name]}">
    <div class="mbsc-box">${mbSceneInner(name)}</div>
    <div class="mbsc-name">🌙 ${MB_SCENES[name]}</div>
    <button class="btn sm mbback" id="mbBack">🏡 返回村莊</button>
  </div>`, 'mb' + name);
  mbSceneBind(name);
}
function mbSceneInner(name) {
  const t = mbData().tasks || {};
  if (name === 'market') return `
    ${mbResBtn('bun', 'm2-bun')}${mbResBtn('hedge', 'm2-hedge')}
    <button class="mbto mbt-plaza" data-go="plaza"><span class="mbto-t">🌉 ${t.candy || t.lights ? '走過小橋→星燈舞會廣場' : '小橋（幫兔子或刺蝟完成一項任務就會開放）'}</span></button>`;
  const lit = !!t.time; // 開舞時間答對 → 廣場亮燈、狐狸兔子跳舞
  return `
    ${mbResBtn('owl', 'm3-owl')}
    ${lit ? `<img class="mbsc-dancer mxd-fox" src="assets/mb/mb_fox.webp" alt=""><img class="mbsc-dancer mxd-bun" src="assets/mb/mb_bun.webp" alt=""><div class="mbsc-tw">${[[20, 12], [38, 22], [55, 10], [70, 24], [84, 14], [30, 40], [62, 38]].map(p => `<i style="left:${p[0]}%;top:${p[1]}%;animation-delay:${(p[0] % 10) * .18}s">✦</i>`).join('')}</div>` : ''}`;
}
function mbSceneBind(name) {
  const img = document.querySelector('.mbsc-bg'), box = document.querySelector('.mbsc-box');
  const fit = () => { // 按鈕層對齊背景圖實際顯示框（contain letterbox）
    if (!img || !box) return; const iw = img.naturalWidth || 16, ih = img.naturalHeight || 9;
    const r = img.getBoundingClientRect(), c = img.parentElement.getBoundingClientRect();
    const sc = Math.min(r.width / iw, r.height / ih), w = iw * sc, h = ih * sc;
    box.style.cssText = `left:${r.left - c.left + (r.width - w) / 2}px;top:${r.top - c.top + (r.height - h) / 2}px;width:${w}px;height:${h}px;`;
  };
  fit(); if (img && !img.complete) img.addEventListener('load', fit);
  document.querySelectorAll('.mbscene [data-mbres]').forEach(b => b.onclick = () => { sfx('tap'); mbResidentInfo(b.dataset.mbres); });
  document.querySelectorAll('.mbscene [data-go]').forEach(b => b.onclick = () => { sfx('page'); mbSceneGo(b.dataset.go); });
  const bk = $('#mbBack'); if (bk) bk.onclick = () => { sfx('tap'); goHome(); };
}
function mbBridgeLock() { // 小橋未開放：完成兔子或刺蝟任一任務
  modal(`<h2>🌉 小橋還沒開放</h2><p class="mnote">通往「星燈舞會廣場」的小橋被雪堆擋住了。<br>在市集幫 <b>送禮兔子</b> 分裝禮物，或幫 <b>市集刺蝟</b> 點亮燈串，<b>完成其中一項</b>就能通過！</p>
    <div class="row center"><button class="btn main" id="mbBridgeOk">好</button></div>`);
  $('#mbBridgeOk').onclick = () => closeModal();
}

/* ---------- 大地圖裝扮模式 ---------- */
let MB_EDIT_WORK = null; // 非 null = 正在大地圖上編輯（working copy）
function mbEditHome() { // 在村莊大地圖上直接裝扮
  const m = mbData(), first = !m.tut;
  if (first) { m.tut = 1; save(); }
  MB_EDIT_WORK = Object.assign({}, m.slots);
  try { closeModal(); } catch (e) {}
  goHome();
  if (first) setTimeout(() => toast('點地圖上的 ＋ 或下方位置按鈕選裝飾，最後按「儲存布置」！'), 400);
}
let _mbFwRAF = 0, _mbFwImgs = null;
function mbFireworks(dur = 4000) { // 素材爆點煙花：fw_0~3 爆點＋fw_4 散星，上半部綻放、靜音、不擋按鈕
  if (!_mbFwImgs) { _mbFwImgs = []; for (let i = 0; i < 5; i++) { const im = new Image(); im.src = 'assets/mb/fw_' + i + '.webp'; _mbFwImgs.push(im); } }
  const dpr = Math.min(devicePixelRatio || 1, 2), parts = [];
  let W = 0, H = 0, g = null;
  const canvas = () => { // 首頁可能被重渲，每幀重取 canvas
    const cv = document.getElementById('mbFw'); if (!cv) return null;
    if (cv.width !== Math.round(cv.offsetWidth * dpr)) { W = cv.width = Math.round(cv.offsetWidth * dpr); H = cv.height = Math.round(cv.offsetHeight * dpr); }
    g = cv.getContext('2d'); return cv;
  };
  const spawn = () => {
    const idx = Math.random() < 0.8 ? (Math.random() * 4) | 0 : 4;
    parts.push({ im: _mbFwImgs[idx], x: (0.12 + Math.random() * 0.76) * W, y: (0.10 + Math.random() * 0.48) * H, s: (0.8 + Math.random() * 1.0) * dpr * (W / 760), t: 0 });
  };
  if (!canvas()) return;
  const t0 = Date.now(); spawn();
  const iv = setInterval(() => { if (Date.now() - t0 < dur - 500) spawn(); else clearInterval(iv); }, 420);
  cancelAnimationFrame(_mbFwRAF);
  (function frame() {
    if (!canvas()) return;
    g.clearRect(0, 0, W, H);
    let live = 0;
    for (const p of parts) {
      if (p.t >= 1) continue; live++;
      if (!p.im.complete || !p.im.naturalWidth) continue;
      p.t += 1 / 96; // 約 1.6 秒生命
      const t = Math.min(1, p.t), grow = 1 - Math.pow(1 - Math.min(1, t / 0.4), 3);
      const sc = p.s * (0.2 + 0.8 * grow), al = t < 0.12 ? t / 0.12 : t > 0.6 ? (1 - t) / 0.4 : 1;
      const w = p.im.naturalWidth * sc, h = p.im.naturalHeight * sc;
      g.globalAlpha = Math.max(0, Math.min(1, al));
      g.drawImage(p.im, p.x - w / 2, p.y - h / 2, w, h);
    }
    g.globalAlpha = 1;
    if (Date.now() - t0 < dur + 1800 && live) _mbFwRAF = requestAnimationFrame(frame); else g.clearRect(0, 0, W, H);
  })();
}
/* ---------- 入口狀態自動更新 ---------- */
let _mbWasOpen = null, _mbWasMc = null;
function mbTick() {
  const o = mbOpen(), e = mbMc();
  if (o !== _mbWasOpen || e !== _mbWasMc) {
    _mbWasOpen = o; _mbWasMc = e;
    const sm = document.querySelector('#wgBall small'); if (sm) sm.textContent = mbEntryLabel();
    const art = document.querySelector('#wgBall .mb-anim, #wgBall .mb-portal, #wgBall .mb-poster'); if (art) art.outerHTML = mbGateArt();
    if (SCREEN === 'home' && typeof goHome === 'function') goHome(); // 跨午夜在首頁時即時換主題
    if (!o && /^mb(market|plaza)$/.test(SCREEN) && typeof goHome === 'function') goHome(); // 活動關閉時人在市集/廣場 → 帶回村莊
    if (typeof music !== 'undefined' && music && typeof bgmPlay === 'function') bgmPlay(); // 活動窗翻轉：換背景音樂
  }
}
setInterval(mbTick, 30000);
setTimeout(mbTick, 2500); // 首頁在 mball.js 載入前已渲染時，補跑一次換主題

/* ---------- 管理員活動預覽 ---------- */
/* 口令不放在前端程式碼：帶老師 token 送 GAS 'mbpreview' action 比對，通過才回傳模式。 */
async function mbPreviewGo(pw, msgEl) {
  const msg = t => { if (msgEl) msgEl.textContent = t; };
  const fail = t => { msg(t); try { toast(t); } catch (e) {} };
  if (!pw) return msg('請輸入預覽口令');
  if (typeof TCH !== 'object' || !TCH.get().tok) return fail('⚠️ 請先登入老師專區（管理員）');
  msg('驗證中…');
  const j = await TCH.call('mbpreview', { pw });
  if (j && j.ok && j.mode) return mbPreviewEnter(j.mode);
  if (j && (j.ok || j.err === 'bad id' || j.err === 'no name')) return fail('⚠️ 雲端程式是舊版，請重新部署 leaderboard.gs');
  fail(j && j.err === 'pw' ? '⚠️ 口令不對' : j && j.err === 'admin' ? '⚠️ 這個功能只有管理員能用' : (typeof tErr === 'function' ? tErr(j) : '⚠️ 連不上雲端，請檢查網路'));
}
function mbPreviewEnter(mode) {
  if (!MB_PREV) { try { MB_SNAP = JSON.stringify(ST); } catch (e) { MB_SNAP = null; } }
  MB_PREV = mode; _mbWasOpen = _mbWasMc = null;
  sfx('win'); toast(`👁 預覽中｜${mode === '1218' ? '12/18 開幕版' : '12/25 聖誕節版'}（預覽資料不寫入存檔）`);
  try { closeModal(); } catch (e) {}
  if (typeof goHome === 'function') goHome();
  if (mode === '1225') setTimeout(() => { try { mbFireworks(4000); } catch (e) {} }, 700); // 預覽一進入就自動試播
}
function mbPreviewExit() {
  if (!MB_PREV) return;
  MB_PREV = null;
  if (MB_SNAP) { try { ST = JSON.parse(MB_SNAP); } catch (e) {} MB_SNAP = null; }
  _mbWasOpen = _mbWasMc = null;
  save(); if (typeof hud === 'function') hud();
  if (typeof goHome === 'function') goHome(); else { try { closeModal(); } catch (e) {} }
  toast('已退出預覽，依現在時間顯示正式首頁');
}
/* 預覽期間暫停寫檔與雲端同步：存檔保留進入前的樣子，退出時整份還原 */
save = (o => function () { if (MB_PREV) return; return o.apply(this, arguments); })(save);
if (typeof syTick === 'function') syTick = (o => function (w) { if (MB_PREV) return 'preview'; return o.apply(this, arguments); })(syTick);
