'use strict';
/* ===== 森林工坊：用自己種的作物、牧場產出即時合成「農場擺設」（做一次就永久擺放在開心農場） ===== */
const WORKSHOP = {
  strawdeco: { lv: 2, need: { rice: 6, pasture: 4 }, steps: ['稻米曬乾，取出稻稈', '和牧草一起綁成一束', '編成圈圈，掛在農場的角落'] },
  scarecrow: { lv: 3, need: { rice: 8, pasture: 6, wool: 2 }, steps: ['稻稈和牧草紮成人形身體', '用羊毛做成蓬鬆的頭髮', '穿上小帽子，立在田邊顧田'] },
  milletbouquet: { lv: 2, need: { millet: 6, mint: 2 }, steps: ['挑選飽滿的小米穗', '配上幾株薄荷葉當綠葉', '用麻繩綁起來，插進花瓶'] }
};

/* 染料：花朵染出來的中間材料（存在背包、不能賣），之後做服裝／家具配方用 */
const DYES = {
  dye_yellow: { n: '黃色染料', need: { sunflower: 1 }, steps: ['挑一朵盛開的向日葵', '把花瓣搗碎，加水煮出汁', '過濾後裝進玻璃罐'] },
  dye_red: { n: '紅色染料', need: { rose: 1 }, steps: ['摘下一朵紅玫瑰', '花瓣泡進熱水裡慢慢染色', '倒進玻璃罐，蓋上軟木塞'] },
  dye_purple: { n: '紫色染料', need: { lavender: 1 }, steps: ['剪下一束薰衣草', '花穗搗碎，加水小火熬煮', '濾出紫色汁液裝罐'] },
  dye_white: { n: '白色染料', need: { chamomile: 1 }, steps: ['選一束洋甘菊', '花瓣磨成細細的粉', '加水調勻，裝進罐子'] }
};
function dyeMake(k) {
  const D = DYES[k];
  if (!Object.entries(D.need).every(([m, n]) => matHave(m) >= n)) { sfx('bad'); return toast('花還不夠，到花園多種一點吧！'); }
  Object.entries(D.need).forEach(([m, n]) => matTake(m, n));
  ST.items = ST.items || {}; ST.items[k] = (ST.items[k] || 0) + 1; save(); hud(); sfx('win');
  toast(`🎨 做好了「${D.n}」！背包裡有 ${ST.items[k]} 罐`);
  goWorkshop();
}

function workshopMake(k) {
  const W = WORKSHOP[k], D = FDECO[k], F = farmData('farm');
  if (F.deco[k]) return;
  if (F.lv < W.lv) { sfx('bad'); return toast(`開心農場要 LV${W.lv} 才能做喔`); }
  if (!Object.entries(W.need).every(([m, n]) => matHave(m) >= n)) { sfx('bad'); return toast('材料還不夠，再收集一下吧！'); }
  Object.entries(W.need).forEach(([m, n]) => matTake(m, n));
  F.deco[k] = 1; save(); hud(); sfx('win');
  toast(`${D.e} 做好了「${D.n}」！已經擺在開心農場`);
  goWorkshop();
}

const WS_CATEGORIES = [['all', '全部'], ['top', '上衣'], ['hat', '帽子'], ['acc', '配件'], ['dye', '染料'], ['feed', '飼料'], ['deco', '農場擺設']];
const WS_PAGE_SIZE = 8;
const WS_BROWSER = { cat: 'all', page: 0, query: '', selected: null };
function wsFurnitureCard(k) {
  const W = WORKSHOP[k], D = FDECO[k], F = farmData('farm'), own = !!F.deco[k], locked = F.lv < W.lv, ok = Object.entries(W.need).every(([m, n]) => matHave(m) >= n);
  return `<div class="rcbook${locked ? ' rclocked' : ''}">
    <div class="rcpg l">
      <div class="rcframe wsframe">${fdecoArt(D)}</div>
      <div class="rcname">${D.n}</div>
      <div class="rclv">${locked ? `🔒 開心農場 Lv${W.lv} 開放` : `開心農場 Lv${W.lv}`}</div>
      <div class="rcmeta"><span>🪴 農場擺設</span><span>${own ? '✅ 已擁有' : '⚡ 即時完成'}</span></div>
    </div>
    <div class="rcpg r">
      <div class="rch"><img src="assets/ui/rc/basket.webp" alt="">材料</div>
      <ul class="rcneed">${Object.entries(W.need).map(([m, n]) => `<li>${matIcon(m, 18)} <span class="rcnm">${matName(m)}</span><span class="rcq">×${n}${matHave(m) < n ? `<em>（有${matHave(m)}）</em>` : ''}</span></li>`).join('')}</ul>
      <div class="rch"><img src="assets/ui/rc/hat.webp" alt="">作法</div>
      <ol class="rcsteps">${W.steps.map(s => `<li>${s}</li>`).join('')}</ol>
      ${own ? '<div class="rclock">✅ 已經擺在農場囉</div>' : locked ? `<div class="rclock">🔒 農場 Lv${W.lv} 開放</div>` : `<button class="rcstart" data-wmake="${k}" ${ok ? '' : 'disabled'}>${ok ? '立刻製作' : '材料不足'}</button>`}
    </div>
  </div>`;
}
function wsDyeCard(k) {
  const D = DYES[k], ok = Object.entries(D.need).every(([m, n]) => matHave(m) >= n), have = (ST.items || {})[k] || 0;
  return `<div class="rcbook">
    <div class="rcpg l">
      <div class="rcframe wsframe"><img src="assets/items/${k}.webp" alt="${D.n}"></div>
      <div class="rcname">${D.n}</div>
      <div class="rclv">花朵染出來的顏色</div>
      <div class="rcmeta"><span>🎒 持有 ×${have}</span><span>⚡ 即時完成</span></div>
    </div>
    <div class="rcpg r">
      <div class="rch"><img src="assets/ui/rc/basket.webp" alt="">材料</div>
      <ul class="rcneed">${Object.entries(D.need).map(([m, n]) => `<li>${matIcon(m, 18)} <span class="rcnm">${matName(m)}</span><span class="rcq">×${n}${matHave(m) < n ? `<em>（有${matHave(m)}）</em>` : ''}</span></li>`).join('')}</ul>
      <div class="rch"><img src="assets/ui/rc/hat.webp" alt="">作法</div>
      <ol class="rcsteps">${D.steps.map(s => `<li>${s}</li>`).join('')}</ol>
      <button class="rcstart" data-dye="${k}" ${ok ? '' : 'disabled'}>${ok ? '做 1 罐' : '材料不足'}</button>
    </div>
  </div>`;
}
const FEED_STEPS = ['', '把作物切碎、拌勻', '稻米、小米曬乾，磨成粗粉', '花瓣曬乾，撒進飼料裡增香', '用稀有的高級產出調成魔法配方'];
function feedMake(k, t) {
  const Rc = FEED_RECIPES[k] && FEED_RECIPES[k][t]; if (!Rc) return;
  if (!Object.entries(Rc.mats).every(([m, n]) => matHave(m) >= n)) { sfx('bad'); return toast('材料還不夠，再收集一下吧！'); }
  if (ST.leaves < Rc.coins) { sfx('bad'); return toast(`金幣不足（需要 ${Rc.coins} 🍃）`); }
  Object.entries(Rc.mats).forEach(([m, n]) => matTake(m, n)); ST.leaves -= Rc.coins;
  ranchData().bags[bagKey(k, t)] = bagHave(k, t) + 1; save(); hud(); sfx('win');
  toast(`🛠️ 做好了「${feedBagName(k, t)}」！牧場背包有 ${bagHave(k, t)} 袋`);
  goWorkshop();
}
const feedOk = (k, t) => { const Rc = FEED_RECIPES[k][t]; return Object.entries(Rc.mats).every(([m, n]) => matHave(m) >= n) && ST.leaves >= Rc.coins; };
function wsFeedCard(k, t) {
  const Rc = FEED_RECIPES[k][t], A = LIVESTOCK[k], ok = feedOk(k, t), tn = BREEDS[k][t].n;
  return `<div class="rcbook">
    <div class="rcpg l">
      <div class="rcframe wsframe"><img src="${feedBagImg(k, t)}" alt="${feedBagName(k, t)}"></div>
      <div class="rcname">${feedBagName(k, t)}</div>
      <div class="rclv">${A.n}${tn}以下都能吃</div>
      <div class="rcmeta"><span>🎒 持有 ×${bagHave(k, t)}</span><span>⚡ 即時完成</span></div>
    </div>
    <div class="rcpg r">
      <div class="rch"><img src="assets/ui/rc/basket.webp" alt="">材料</div>
      <ul class="rcneed">${Object.entries(Rc.mats).map(([m, n]) => `<li>${matIcon(m, 18)} <span class="rcnm">${matName(m)}</span><span class="rcq">×${n}${matHave(m) < n ? `<em>（有${matHave(m)}）</em>` : ''}</span></li>`).join('')}<li>🍃 <span class="rcnm">金幣</span><span class="rcq">×${Rc.coins}${ST.leaves < Rc.coins ? `<em>（有${ST.leaves}）</em>` : ''}</span></li></ul>
      <div class="rch"><img src="assets/ui/rc/hat.webp" alt="">作法</div>
      <ol class="rcsteps"><li>${FEED_STEPS[t]}</li><li>裝進袋子，縫上${A.n}的標籤</li></ol>
      <button class="rcstart" data-feedmake="${k}:${t}" ${ok ? '' : 'disabled'}>${ok ? '做 1 袋' : '材料不足'}</button>
    </div>
  </div>`;
}
function wsRows() {
  const F = farmData('farm'), rows = [];
  Object.entries(WORKSHOP).forEach(([k, W]) => {
    const D = FDECO[k], own = !!F.deco[k], locked = F.lv < W.lv, can = Object.entries(W.need).every(([m, n]) => matHave(m) >= n);
    rows.push({ id: 'deco:' + k, key: k, cat: 'deco', name: D.n, own, locked, can, art: fdecoArt(D), detail: wsFurnitureCard(k) });
  });
  if (typeof wearCraftCard === 'function') Object.keys(WEARS).filter(k => {
    const it = WEARS[k]; return !it.soon && it.need && (!it.gender || it.gender === kidGender());
  }).forEach(k => {
    const it = WEARS[k], own = clothOwn(k), locked = farmData('farm').lv < it.lv, can = wearNeedOk(it);
    rows.push({ id: 'wear:' + k, key: k, cat: it.slot, name: wearItemName(it), own, locked, can, art: wearThumb(it, 62), detail: wearCraftCard(k) });
  });
  Object.entries(DYES).forEach(([k, D]) => {
    const have = (ST.items || {})[k] || 0, can = Object.entries(D.need).every(([m, n]) => matHave(m) >= n);
    rows.push({ id: 'dye:' + k, key: k, cat: 'dye', name: D.n, own: have > 0, locked: false, can, art: `<img src="assets/items/${k}.webp" alt="">`, detail: wsDyeCard(k) });
  });
  Object.keys(FEED_RECIPES).forEach(k => [1, 2, 3, 4].forEach(t => {
    const have = bagHave(k, t);
    rows.push({ id: `feed:${k}:${t}`, key: `${k}_${t}`, cat: 'feed', name: feedBagName(k, t), own: have > 0, locked: false, can: feedOk(k, t), art: `<img src="${feedBagImg(k, t)}" alt="">`, detail: wsFeedCard(k, t) });
  }));
  return rows;
}
function drawWorkshopBrowser() {
  const all = wsRows(), category = WS_CATEGORIES.find(c => c[0] === WS_BROWSER.cat) || WS_CATEGORIES[0];
  const needle = WS_BROWSER.query.trim().toLocaleLowerCase();
  const rows = all.filter(r => (WS_BROWSER.cat === 'all' || r.cat === WS_BROWSER.cat) && (!needle || (r.name + ' ' + r.key).toLocaleLowerCase().includes(needle)))
    .sort((a, b) => Number(b.own) - Number(a.own) || Number(a.locked) - Number(b.locked) || Number(b.can) - Number(a.can) || a.name.localeCompare(b.name, 'zh-Hant'));
  const pages = Math.max(1, Math.ceil(rows.length / WS_PAGE_SIZE));
  WS_BROWSER.page = Math.min(WS_BROWSER.page, pages - 1);
  const selected = rows.find(r => r.id === WS_BROWSER.selected);
  const pageRows = rows.slice(WS_BROWSER.page * WS_PAGE_SIZE, (WS_BROWSER.page + 1) * WS_PAGE_SIZE);
  const grid = pageRows.map(r => `<button class="rcitem${r.own ? ' owned' : ''}${r.locked ? ' locked' : ''}" data-wsitem="${r.id}" aria-label="${r.name}">
      <span class="rcitem-art">${r.art}</span><b>${r.name}</b><small>${r.own ? '✅ 已擁有' : r.locked ? '🔒 等級未開放' : r.can ? '✨ 可製作' : '🧺 材料不足'}</small>
    </button>`).join('');
  const blanks = Array.from({ length: WS_PAGE_SIZE - pageRows.length }, () => '<span class="rcitem-empty" aria-hidden="true"></span>').join('');
  const content = selected
    ? `<div class="rcdetail">${selected.detail}<div class="row center"><button class="btn" id="wsBackToGrid">← 返回物品列表</button></div></div>`
    : rows.length
      ? `<div class="rcgrid">${grid}${blanks}</div>
         <div class="rcpager"><button class="btn sm" id="wsPrev" ${WS_BROWSER.page <= 0 ? 'disabled' : ''}>◀</button><span>第 ${WS_BROWSER.page + 1} / ${pages} 頁・${rows.length} 件</span><button class="btn sm" id="wsNext" ${WS_BROWSER.page >= pages - 1 ? 'disabled' : ''}>▶</button></div>`
      : '<p class="mnote center">沒有符合的物品，試試其他關鍵字或分類。</p>';
  modal(`<h2 class="rchead">森林工坊</h2>
    <div class="rcbrowser"><label class="rcsearch">🔍 <input id="wsSearch" type="search" value="${WS_BROWSER.query.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}" placeholder="搜尋工坊物品"></label>
      <div class="rctabs">${WS_CATEGORIES.map(([k, n]) => `<button class="rctab${WS_BROWSER.cat === k ? ' on' : ''}" data-wscat="${k}">${n}</button>`).join('')}</div>
      ${selected ? '' : `<p class="mnote center">已擁有與可製作物品會優先排列；選擇物品查看材料和作法。</p>`}${content}
    </div>
    <p class="mnote center">用自己種的作物和牧場產出製作擺設、服裝、染料與高級飼料；服裝完成後可到森林衣櫥試穿。</p>
    <div class="row center"><button class="btn" id="wsDress">👗 去換裝</button><button class="btn" id="wsFarm">🪴 去農場看看</button></div>`, 'rcpick workshop-m');
  $('#wsSearch').oninput = e => { WS_BROWSER.query = e.target.value; WS_BROWSER.page = 0; WS_BROWSER.selected = null; drawWorkshopBrowser(); const input = $('#wsSearch'); input.focus(); input.setSelectionRange(input.value.length, input.value.length); };
  document.querySelectorAll('[data-wscat]').forEach(b => b.onclick = () => { WS_BROWSER.cat = b.dataset.wscat; WS_BROWSER.page = 0; WS_BROWSER.selected = null; drawWorkshopBrowser(); });
  document.querySelectorAll('[data-wsitem]').forEach(b => b.onclick = () => { WS_BROWSER.selected = b.dataset.wsitem; drawWorkshopBrowser(); });
  if ($('#wsPrev')) $('#wsPrev').onclick = () => { WS_BROWSER.page--; drawWorkshopBrowser(); };
  if ($('#wsNext')) $('#wsNext').onclick = () => { WS_BROWSER.page++; drawWorkshopBrowser(); };
  if ($('#wsBackToGrid')) $('#wsBackToGrid').onclick = () => { WS_BROWSER.selected = null; drawWorkshopBrowser(); };
  document.querySelectorAll('[data-wmake]').forEach(b => b.onclick = () => workshopMake(b.dataset.wmake));
  document.querySelectorAll('[data-feedmake]').forEach(b => b.onclick = () => { const [k, t] = b.dataset.feedmake.split(':'); feedMake(k, +t); });
  document.querySelectorAll('[data-dye]').forEach(b => b.onclick = () => dyeMake(b.dataset.dye));
  document.querySelectorAll('[data-wear]').forEach(b => b.onclick = () => wearMake(b.dataset.wear));
  $('#wsDress').onclick = () => { sfx('tap'); if (typeof openDress === 'function') openDress(); };
  $('#wsFarm').onclick = () => { sfx('tap'); closeModal(); goFarm(); };
}
function goWorkshop() { drawWorkshopBrowser(); }
