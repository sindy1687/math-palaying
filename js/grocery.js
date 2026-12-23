'use strict';
/* ===== 森林雜貨舖：NPC 貓頭鷹掌櫃經營的常態商店（種子／飼料／道具／裝飾）。商品與購買邏輯沿用既有資料 ===== */
const GS_TABS = [['seed', '種子', 'tseed'], ['feed', '飼料', 'tfeed'], ['item', '道具', 'titem'], ['deco', '裝飾', 'tdeco']];
const GS_FACE = { hi: 'f1', smile: 'f2', wow: 'f3', ask: 'f4', gift: 'f5' };
const GS_SAY = {
  open: ['歡迎光臨！今天想找點什麼呢？', '種子、飼料、小道具，貨架上都有喔！', '慢慢逛，看到喜歡的點一下就能買～'],
  seed: ['新鮮的種子，種下去就會長大喔！', '想種什麼呢？每包都是精挑細選的。'],
  feed: ['動物們餓了嗎？飼料袋一次備好最方便。', '吃得好，產出才會多喔！'],
  item: ['這些小道具能幫上大忙！', '加速、轉蛋券……看看需要哪一個？'],
  deco: ['把農場布置得漂漂亮亮吧！', '裝飾品每樣只要買一次就夠囉。'],
  buy: ['謝謝惠顧！歡迎再來～', '買好囉！記得拿去用喔。', '眼光真好！這個很受歡迎呢。'],
  poor: ['葉子幣好像不太夠呢……再去賺一點吧！', '嗯……這次先看看就好？'],
  poke: ['呼咕！被你發現我在偷懶啦。', '哇！嚇我一跳！', '需要幫忙就告訴我喔～'],
  order: ['今天有新的委託喔！看看哪一張你接得下來？', '備齊東西交給我，報酬比自己賣划算多囉！', '算對價錢還能多拿一點獎金～'],
  sell: ['東西放上貨架，我幫你顧攤！賣掉的錢會自動入帳喔。', '價格越高賣得越久，要有耐心～', '貨架滿了就升級店鋪，可以擺更多格！', '餐點、生鮮、道具都能上架，我來幫你吆喝～']
};
let GS_CAT = 'seed', GS_MOOD = 'hi', GS_LINE = '', GS_SELL_LINE = '';
const gsPick = a => a[Math.floor(Math.random() * a.length)];
const gsPrice = n => `<span class="gsprice"><img src="assets/ui/rc/leafcoin.svg" alt="">${n.toLocaleString()}</span>`;

/* 共用頭部：掌櫃橫幅＋購買／販售分頁（購買＝本檔，販售＝goShop 的玩家貨架） */
function gsTop(mood, line) {
  return `<div class="gstop"><img class="gsowl" src="${mood === 'order' ? 'assets/orders/owl.webp' : `assets/grocery/${GS_FACE[mood]}.webp`}" alt="貓頭鷹掌櫃" id="gsOwl" role="button" tabindex="0"><div class="gsbub"><span>${line}</span></div></div>`;
}
function gsModes(mode, balance) {
  return `<div class="gsbar"><div class="gsmodes" role="group" aria-label="購買或販售"><button class="gsmode${mode === 'buy' ? ' on' : ''}" data-gm="buy" aria-pressed="${mode === 'buy'}">🛒 購買</button><button class="gsmode${mode === 'sell' ? ' on' : ''}" data-gm="sell" aria-pressed="${mode === 'sell'}">🏷️ 販售</button><button class="gsmode${mode === 'order' ? ' on' : ''}" data-gm="order" aria-pressed="${mode === 'order'}">📋 委託</button></div>${balance ? `<span class="gsbal"><img src="assets/ui/rc/leafcoin.svg" alt=""><span class="gsbl">葉子幣 </span><b>${ST.leaves.toLocaleString()}</b></span>` : ''}</div>`;
}
function gsBindModes(onPoke) {
  document.querySelectorAll('[data-gm]').forEach(b => b.onclick = () => {
    if (b.classList.contains('on')) return;
    sfx('tap'); GS_MOOD = 'smile';
    if (b.dataset.gm === 'buy') { GS_LINE = gsPick(GS_SAY.open); goGrocery(); }
    else if (b.dataset.gm === 'order') { GS_MOOD = 'hi'; GS_LINE = gsPick(GS_SAY.order); goOrders(); }
    else goShop();
  });
  const owl = $('#gsOwl'); if (!owl) return;
  owl.onclick = onPoke; owl.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') onPoke(); };
}

function gsItems(cat) {
  const out = [];
  if (cat === 'seed') {
    CROPLANDS.filter(l => l === 'farm' || ST[l]).forEach(land => {
      const F = farmData(land);
      Object.entries(CROPS).filter(([k]) => landOfCrop(k) === land).forEach(([k, C]) => out.push({
        key: 'seed:' + k, name: C.n + '種子', icon: seedIcon(k, 72), price: C.seed, multi: true, lock: F.lv < C.lv ? `農場 LV${C.lv} 開放` : '',
        desc: `成熟約 ${C.h} 小時，可收 ${C.y || 1} ${C.u || '份'}，每${C.u || '份'}賣 ${C.sell} 葉子幣`, have: F.seeds[k] || 0,
        buy: q => { F.seeds[k] = (F.seeds[k] || 0) + q; if (typeof farmSeedBar === 'function') farmSeedBar(); }
      }));
    });
  } else if (cat === 'feed') {
    const R = ranchData();
    Object.entries(LIVESTOCK).forEach(([k, A]) => [0, 1].forEach(t => out.push({
      key: 'feed:' + bagKey(k, t), name: feedBagName(k, t), icon: `<img class="cimg" src="${feedBagImg(k, t)}" alt="">`, price: feedBagPriceT(A, t), multi: true,
      desc: Object.entries(A.feed).map(([f, n]) => `${CROPS[f].n}×${n}`).join('＋') + (t ? '（優良版，可餵優良種以下）' : '，餵食時自動使用'), have: bagHave(k, t),
      buy: q => { R.bags[bagKey(k, t)] = (R.bags[bagKey(k, t)] || 0) + q; }
    })));
    APOTS.forEach(b => out.push({
      key: 'apot:' + b.id, name: b.n, icon: `<img class="cimg" src="${bIcSrc(b.id)}" alt="">`, price: b.price, multi: true,
      desc: apotDesc(b), have: (ST.items || {})[b.id] || 0, buy: q => boostGive(b.id, q)
    }));
  } else if (cat === 'item') {
    Object.entries(ITEMS2).forEach(([k, it]) => out.push({
      key: 'item:' + k, name: it.name, icon: it.img ? `<img class="cimg" src="${it.img}" alt="">` : `<span class="gsemo">${it.icon}</span>`, price: it.price, multi: true,
      desc: it.desc, have: it.have ? it.have() : ((ST.items || {})[k] || 0),
      buy: q => { for (let i = 0; i < q; i++) { if (it.buy) it.buy(); else { ST.items = ST.items || {}; ST.items[k] = (ST.items[k] || 0) + 1; } } }
    }));
    BOOSTS.forEach(b => out.push({
      key: 'boost:' + b.id, name: b.n, icon: BAGIC[b.id] ? `<img class="cimg" src="${bIcSrc(b.id)}" alt="">` : `<span class="gsemo">${b.e}</span>`, price: b.price, multi: true,
      desc: boostDesc(b), have: (ST.items || {})[b.id] || 0, buy: q => boostGive(b.id, q)
    }));
  } else {
    const F = farmData();
    Object.entries(FDECO).filter(([, d]) => d.price).forEach(([k, d]) => out.push({
      key: 'deco:' + k, name: d.n, icon: `<svg viewBox="0 0 120 125">${scImg(d.img, 60, 118, d.tile ? 110 : 100)}</svg>`, price: d.price, multi: false,
      owned: !!F.deco[k], lock: d.lv && F.lv < d.lv ? `農場 LV${d.lv} 開放` : '', desc: '農場的柵欄、步道與擺設，買一次就能永久使用', buy: () => { F.deco[k] = 1; }
    }));
    Object.entries(CANS).filter(([, c]) => c[2]).forEach(([k, c]) => out.push({
      key: 'can:' + k, name: c[1], icon: farmCanArt(k), price: c[2], multi: false, owned: !!F.cans[k],
      desc: '澆水壺造型，買一次就能永久使用', buy: () => { F.cans[k] = 1; }
    }));
  }
  return out;
}

function goGrocery(cat) {
  if (cat) GS_CAT = cat;
  if (!GS_LINE) GS_LINE = gsPick(GS_SAY.open);
  const items = gsItems(GS_CAT);
  const tabs = GS_TABS.map(([k, n, img]) => `<button class="gstab${k === GS_CAT ? ' on' : ''}" data-gtab="${k}" aria-label="${n}" aria-pressed="${k === GS_CAT}"><img src="assets/grocery/${img}.webp" alt="${n}"></button>`).join('');
  const cells = items.map((it, i) => {
    const dim = it.lock || it.owned;
    return `<button class="gscell${dim ? ' dim' : ''}" data-gi="${i}" aria-label="${it.name}"><span class="gsart">${it.icon}</span><b>${it.name}</b>${it.owned ? '<em class="gstag">已擁有</em>' : it.lock ? `<em class="gstag lk">🔒 ${it.lock}</em>` : gsPrice(it.price)}</button>`;
  }).join('');
  modal(`${gsTop(GS_MOOD, GS_LINE)}
    ${gsModes('buy', true)}
    <div class="gstabs" role="group" aria-label="商品分類">${tabs}</div>
    <div class="gsshelf">${cells || '<p class="mnote">這一類暫時沒有商品</p>'}</div>
    <div class="gsfoot"><button class="btn sm" id="gsFurn">🛋️ 家具店</button><button class="btn sm" id="gsBag"><img src="assets/grocery/bag.webp" alt="" class="gsbagimg"></button></div>`, 'grocery-m');
  document.querySelectorAll('[data-gtab]').forEach(b => b.onclick = () => { GS_CAT = b.dataset.gtab; GS_MOOD = 'smile'; GS_LINE = gsPick(GS_SAY[GS_CAT]); sfx('tap'); goGrocery(); });
  document.querySelectorAll('[data-gi]').forEach(b => b.onclick = () => { sfx('tap'); gsPop(items[+b.dataset.gi]); });
  gsBindModes(() => { GS_MOOD = 'wow'; GS_LINE = gsPick(GS_SAY.poke); sfx('tap'); goGrocery(); });
  $('#gsFurn').onclick = () => { sfx('tap'); openShop('F'); };
  $('#gsBag').onclick = () => { sfx('tap'); openBag(); };
}

function gsPop(it) {
  if (it.owned || it.lock) { sfx('bad'); GS_MOOD = 'ask'; GS_LINE = it.owned ? '這個你已經有囉！' : `這個要「${it.lock}」才能買喔。`; return goGrocery(); }
  let q = 1;
  const max = () => Math.max(1, Math.min(99, Math.floor(ST.leaves / it.price)));
  const box = document.createElement('div'); box.className = 'gspop'; $('#mbox').appendChild(box);
  const draw = () => {
    const total = it.price * q, can = ST.leaves >= total;
    box.innerHTML = `<div class="gspc"><div class="gsart big">${it.icon}</div><b class="gspn">${it.name}</b><p class="gspd">${it.desc}</p>${it.have ? `<small class="gshave">目前持有 ×${it.have}</small>` : ''}
      ${it.multi ? `<div class="gsqty"><button class="btn sm" data-q="-1" aria-label="減少">－</button><b>${q}</b><button class="btn sm" data-q="1" aria-label="增加">＋</button></div>` : ''}
      <div class="gstotal">合計 ${gsPrice(total)}</div>${can ? '' : `<span class="gslack">還差 ${(total - ST.leaves).toLocaleString()} 葉子幣</span>`}
      <div class="gsact"><button class="btn sm" id="gsNo">取消</button><button class="gsbuy" id="gsYes" ${can ? '' : 'disabled'}><img src="assets/grocery/buy.webp" alt="購買"></button></div></div>`;
    box.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { sfx('tap'); q = Math.max(1, Math.min(99, q + +b.dataset.q)); draw(); });
    $('#gsNo').onclick = () => { sfx('tap'); box.remove(); };
    $('#gsYes').onclick = () => {
      if (ST.leaves < it.price * q) { sfx('bad'); GS_MOOD = 'ask'; GS_LINE = gsPick(GS_SAY.poor); return goGrocery(); }
      ST.leaves -= it.price * q; it.buy(q); ST.gsBuys = (ST.gsBuys || 0) + 1;
      save(); hud(); sfx('buy'); toast(`買到「${it.name}」${it.multi ? ' ×' + q : ''}！`);
      GS_MOOD = 'gift'; GS_LINE = gsPick(GS_SAY.buy); goGrocery();
    };
  };
  draw();
  box.onclick = e => { if (e.target === box) box.remove(); };
}

/* ===== 委託看板：老闆張貼的委託單，繳交指定物品換取高於市價的報酬 =====
   三張單固定分級（日常／進階／特殊），只從玩家目前做得到的物品中抽；完成後立刻補新單；24 小時到期換新。 */
const ORD_TIERS = [
  { n: '日常委託', rb: 'r0', cnt: [1, 2], qty: [1, 3], types: ['crop', 'good'], adj: 1 },
  { n: '進階委託', rb: 'r1', cnt: [2, 3], qty: [1, 4], types: ['crop', 'good', 'dish'], adj: 1 },
  { n: '特殊委託', rb: 'r2', cnt: [2, 3], qty: [1, 3], types: ['crop', 'good', 'dish'], adj: 1.3, needDish: true }
];
const ORD_MULT = { crop: [1.5, 2], good: [1.8, 2.3], dish: [2, 2.5] }; // 各類報酬倍率（相對販售分頁的系統價）
const ORD_MS = 24 * 3600e3, ORD_BONUS = 1.05;
const ORD_HINT = { crop: '到開心農場種植', good: '到牧場餵動物收成', dish: '到木屋廚房烹煮' };
let ORD_FX = null, ORD_NEW = -1, OTIMER = null;
const ordRnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const ordF = (a, b) => a + Math.random() * (b - a);

function ordPool() {
  const out = { crop: [], good: [], dish: [] };
  CROPLANDS.filter(l => l === 'farm' || ST[l]).forEach(land => { const F = farmData(land); Object.entries(CROPS).forEach(([k, C]) => { if (landOfCrop(k) === land && F.lv >= C.lv) out.crop.push(k); }); });
  const R = ranchData(); Object.values(LIVESTOCK).forEach(A => { if (R.lv >= A.lv && !out.good.includes(A.prod)) out.good.push(A.prod); });
  const K = kitchenData(); Object.entries(RECIPES).forEach(([k, r]) => { if (K.lv >= r.lv) out.dish.push(k); });
  return out;
}
function ordGen(tier, pool = ordPool()) {
  const T = ORD_TIERS[tier], types = T.types.filter(t => pool[t].length);
  if (!types.length) return null;
  const want = ordRnd(T.cnt[0], T.cnt[1]), items = [], used = new Set();
  for (let i = 0; i < want; i++) {
    const t = T.needDish && !i && pool.dish.length ? 'dish' : types[ordRnd(0, types.length - 1)];
    const list = pool[t].filter(k => !used.has(t + k)); if (!list.length) continue;
    const k = list[ordRnd(0, list.length - 1)]; used.add(t + k);
    let n = ordRnd(T.qty[0], T.qty[1]);
    if (t === 'crop' && CROPS[k].h > 6) n = Math.min(n, 2);
    if (t === 'dish') n = Math.min(n, 2);
    items.push({ t, k, n });
  }
  if (!items.length) return null;
  const sum = items.reduce((s, it) => { const [lo, hi] = ORD_MULT[it.t]; return s + shopUnit(it.t, it.k) * it.n * Math.min(4, ordF(lo, hi) * T.adj); }, 0);
  ST.orders.seq = (ST.orders.seq || 0) + 1;
  return { id: ST.orders.seq, tier, items, reward: Math.max(20, Math.round(sum / 10) * 10), exp: Date.now() + ORD_MS, bonus: 0 };
}
function ordBoard() {
  if (!ST.orders) ST.orders = { board: [], seq: 0 };
  const B = ST.orders.board, pool = ordPool(), now = Date.now(); let changed = false;
  for (let i = 0; i < ORD_TIERS.length; i++) if (!B[i] || B[i].exp <= now) { B[i] = ordGen(i, pool); changed = true; }
  if (changed) save();
  return B;
}
const ordPay = o => Math.round(o.reward * (o.bonus ? ORD_BONUS : 1) / 10) * 10;
const ordHave = it => Math.min(shopHave(it.t, it.k), it.n);
const ordOk = o => o.items.every(it => shopHave(it.t, it.k) >= it.n);
const ordClock = ms => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return `${h}:${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };

function goOrdersClassic() {
  if (!GS_LINE) GS_LINE = gsPick(GS_SAY.order);
  const B = ordBoard(), fx = ORD_FX, nw = ORD_NEW; ORD_FX = null; ORD_NEW = -1;
  const cards = ORD_TIERS.map((T, i) => {
    const o = B[i];
    if (!o) return `<div class="ordcard empty"><img class="ordrib" src="assets/orders/${T.rb}.webp" alt="${T.n}"><p class="mnote">目前沒有可以接的${T.n}，先去種田、養動物或做料理吧！</p></div>`;
    const ok = ordOk(o), miss = o.items.filter(it => shopHave(it.t, it.k) < it.n);
    const rows = o.items.map(it => { const g = shopHave(it.t, it.k) >= it.n;
      return `<li class="${g ? 'ok' : ''}"><span class="oic">${shopIcon(it.t, it.k, 38)}</span><span class="onm">${shopName(it.t, it.k)}</span><span class="oq">${ordHave(it)}／${it.n}</span>${g ? '<img class="ochk" src="assets/orders/check.webp" alt="已備齊">' : ''}</li>`; }).join('');
    const hint = ok ? '' : `<p class="ohint">還缺：${[...new Set(miss.map(it => ORD_HINT[it.t]))].join('、')}</p>`;
    return `<div class="ordcard${i === nw ? ' new' : ''}" data-oi="${i}"><img class="ordrib" src="assets/orders/${T.rb}.webp" alt="${T.n}">
      <ul class="orditems">${rows}</ul>${hint}
      <div class="ordrew"><img src="assets/orders/coins.webp" alt=""><b>${ordPay(o).toLocaleString()}</b>${o.bonus ? '<em>含數學加成 +5%</em>' : ''}</div>
      <div class="ordfoot"><span class="ordtime"><img src="assets/orders/stopw.webp" alt="剩餘時間"><b data-exp="${o.exp}">${ordClock(o.exp - Date.now())}</b></span>
        ${o.bonus ? '' : `<button class="btn sm ordmath" data-omath="${i}">🧮 算算看 +5%</button>`}
        <button class="ordsub" data-osub="${i}" ${ok ? '' : 'disabled'} aria-label="繳交委託"><img src="assets/orders/submit.webp" alt="繳交"></button></div></div>`;
  }).join('');
  const celebrate = fx ? `<div class="ordfx"><img class="ordban" src="assets/orders/done.webp" alt="委託完成"><b class="ordpay">＋${fx.toLocaleString()} 葉子幣</b>${[0, 1, 2, 3, 4].map(n => `<img class="ordcoin c${n}" src="assets/orders/coins.webp" alt="">`).join('')}<img class="ordsp" src="assets/orders/spark.webp" alt=""></div>` : '';
  modal(`${gsTop(GS_MOOD === 'hi' ? 'order' : GS_MOOD, GS_LINE)}
    ${gsModes('order', true)}
    <p class="ordnote">三張委託各有不同難度。繳交物品可以拿到比自己賣更多的葉子幣，24 小時沒完成會換新的。</p>
    <div class="ordlist">${cards}</div>${celebrate}`, 'grocery-m gsm-order');
  gsBindModes(() => { GS_MOOD = 'wow'; GS_LINE = gsPick(GS_SAY.poke); sfx('tap'); goOrders(); });
  document.querySelectorAll('[data-osub]').forEach(b => b.onclick = () => ordSubmit(+b.dataset.osub));
  document.querySelectorAll('[data-omath]').forEach(b => b.onclick = () => { sfx('tap'); ordMath(+b.dataset.omath); });
  if (fx) setTimeout(() => { const e = document.querySelector('.ordfx'); if (e) e.remove(); }, 2200);
  clearInterval(OTIMER); OTIMER = setInterval(() => {
    if (!document.querySelector('.gsm-order')) return clearInterval(OTIMER);
    let expired = false;
    document.querySelectorAll('.ordtime b').forEach(e => { const l = +e.dataset.exp - Date.now(); if (l <= 0) expired = true; else e.textContent = ordClock(l); });
    if (expired) goOrders();
  }, 1000);
}

/* 委託（設計稿版，2026-12-23）：寬螢幕用設計稿外框 assets/orders2/frame.webp（1310×933）；三張卡片橫排（綠／藍／金緞帶），
   卡片內容（物品圖、持有／需求、取得方式、獎勵、剩餘時間、算算看 +5%、繳交）依原本委託資料動態產生。窄螢幕沿用 goOrdersClassic。 */
const ORD_LABEL = ['日常委託', '進階委託', '高級委託'];
const ORD_HINT_IC = { crop: '🌱', good: '🐾', dish: '🍳' };
function goOrders() {
  if (window.matchMedia && matchMedia('(max-width:760px)').matches) return goOrdersClassic();
  if (!GS_LINE) GS_LINE = gsPick(GS_SAY.order);
  const B = ordBoard(), fx = ORD_FX, nw = ORD_NEW; ORD_FX = null; ORD_NEW = -1;
  const cards = ORD_TIERS.map((T, i) => {
    const o = B[i], rib = `<b class="od-rib r${i}">${ORD_LABEL[i] || T.n}</b>`;
    if (!o) return `${rib}<div class="od-card c${i} empty"><div class="od-emp"><img src="assets/orders2/bag.webp" alt="" draggable="false"><div><p>委託物品<b>—</b></p><p>需求數量<b>—</b></p></div></div>
      <p class="od-hint">目前沒有可以接的${ORD_LABEL[i] || T.n}，先去種田、養動物或做料理吧！</p>
      <div class="od-btns"><span class="od-calc off">算算看 +5%</span><span class="od-sub">繳交</span></div></div>`;
    const ok = ordOk(o), miss = o.items.filter(it => shopHave(it.t, it.k) < it.n);
    const rows = o.items.map(it => { const g = shopHave(it.t, it.k) >= it.n;
      return `<li class="${g ? 'ok' : ''}"><span class="od-pic">${shopIcon(it.t, it.k, 64)}</span><b class="od-nm">${shopName(it.t, it.k)}</b><span class="od-q">${ordHave(it)}/${it.n}</span></li>`; }).join('');
    const hint = ok ? '<p class="od-hint ok">✔ 物品都備齊了，可以繳交！</p>'
      : `<p class="od-hint">${[...new Set(miss.map(it => it.t))].map(t => `<span>${ORD_HINT_IC[t]} ${ORD_HINT[t]}</span>`).join('')}</p>`;
    return `${rib}<div class="od-card c${i} n${o.items.length}${i === nw ? ' new' : ''}" data-oi="${i}">
      <ul class="od-items">${rows}</ul>${hint}
      <div class="od-meta"><div class="od-rew"><img src="assets/orders2/coins.webp" alt="" draggable="false"><b>${ordPay(o).toLocaleString()}</b>${o.bonus ? '<em>含 +5%</em>' : ''}</div>
      <div class="od-time"><img src="assets/orders2/stopw.webp" alt="剩餘時間" draggable="false"><b data-exp="${o.exp}">${ordClock(o.exp - Date.now())}</b></div></div>
      <div class="od-btns">${o.bonus ? '<span class="od-calc done">✔ 已加 5%</span>' : `<button type="button" class="od-calc" data-omath="${i}">算算看 +5%</button>`}<button type="button" class="od-sub${ok ? ' ready' : ''}" data-osub="${i}" ${ok ? '' : 'disabled'} aria-label="繳交委託">繳交</button></div></div>`;
  }).join('');
  const celebrate = fx ? `<div class="ordfx"><img class="ordban" src="assets/orders/done.webp" alt="委託完成"><b class="ordpay">＋${fx.toLocaleString()} 葉子幣</b>${[0, 1, 2, 3, 4].map(n => `<img class="ordcoin c${n}" src="assets/orders/coins.webp" alt="">`).join('')}<img class="ordsp" src="assets/orders/spark.webp" alt=""></div>` : '';
  modal(`<h2 class="od-h">森林雜貨舖・委託</h2>
    <button type="button" class="od-owl" id="gsOwl" aria-label="貓頭鷹店長"></button><div class="od-bub"><span>${GS_LINE}</span></div>
    <button type="button" class="od-tab t-buy" data-gm="buy" aria-label="購買"></button><button type="button" class="od-tab t-sell" data-gm="sell" aria-label="販售"></button><button type="button" class="od-tab t-order on" aria-pressed="true" aria-label="委託"></button>
    <b class="od-leaf">葉子幣 <span id="odCoins">${ST.leaves.toLocaleString()}</span></b>
    ${cards}${celebrate}`, 'grocery-m gsm-order orders2');
  $('#mx').setAttribute('aria-label', '關閉');
  gsBindModes(() => { GS_MOOD = 'wow'; GS_LINE = gsPick(GS_SAY.poke); sfx('tap'); goOrders(); });
  document.querySelectorAll('[data-osub]').forEach(b => b.onclick = () => ordSubmit(+b.dataset.osub));
  document.querySelectorAll('[data-omath]').forEach(b => b.onclick = () => { sfx('tap'); ordMath(+b.dataset.omath); });
  if (fx) setTimeout(() => { const e = document.querySelector('.ordfx'); if (e) e.remove(); }, 2200);
  clearInterval(OTIMER); OTIMER = setInterval(() => {
    if (!document.querySelector('.orders2')) return clearInterval(OTIMER);
    let expired = false;
    document.querySelectorAll('.od-time b').forEach(e => { const l = +e.dataset.exp - Date.now(); if (l <= 0) expired = true; else e.textContent = ordClock(l); });
    const c = $('#odCoins'); if (c) c.textContent = ST.leaves.toLocaleString();
    if (expired) goOrders();
  }, 1000);
}

function ordSubmit(i) {
  const B = ordBoard(), o = B[i]; if (!o) return;
  if (!ordOk(o)) { sfx('bad'); GS_MOOD = 'ask'; GS_LINE = '東西還沒備齊喔，看看缺哪些吧。'; return goOrders(); }
  o.items.forEach(it => shopTake(it.t, it.k, it.n));
  const pay = ordPay(o);
  ST.leaves += pay; ST.orders.done = (ST.orders.done || 0) + 1;
  B[i] = ordGen(i);
  save(); hud(); sfx('win');
  GS_MOOD = 'gift'; GS_LINE = gsPick(['謝謝你！這個正是我要的！', '太棒了，客人一定很高興～', '委託完成！新的委託單已經貼上囉。']);
  ORD_FX = pay; ORD_NEW = i; goOrders();
}

function ordMath(i) {
  const o = ordBoard()[i]; if (!o || o.bonus) return;
  const it = o.items[0], p = shopUnit(it.t, it.k), ans = p * it.n;
  const box = document.createElement('div'); box.className = 'gspop'; $('#mbox').appendChild(box);
  box.innerHTML = `<div class="gspc"><b class="gspn">🧮 算算看</b><p class="gspd">${shopName(it.t, it.k)} ×${it.n}，每個 ${p.toLocaleString()} 葉子幣。<br>原價一共是多少葉子幣？</p>
    <input class="ordin" id="ordAns" type="number" inputmode="numeric" placeholder="輸入答案" aria-label="答案"><span class="gslack" id="ordMsg"></span>
    <p class="gshave">答對可以多拿 5% 獎金；答錯可以再試，不影響原本的報酬。</p>
    <div class="gsact"><button class="btn sm" id="ordNo">取消</button><button class="btn sm main" id="ordGo">檢查</button></div></div>`;
  const go = () => {
    const v = +$('#ordAns').value;
    if (v === ans) { o.bonus = 1; save(); sfx('win'); toast('答對了！獎金 +5%'); GS_MOOD = 'smile'; GS_LINE = '算得真準！獎金幫你加上去囉。'; goOrders(); }
    else { sfx('bad'); $('#ordMsg').textContent = '再算算看～'; $('#ordAns').select(); }
  };
  $('#ordNo').onclick = () => { sfx('tap'); box.remove(); };
  $('#ordGo').onclick = go; $('#ordAns').onkeydown = e => { if (e.key === 'Enter') go(); };
  setTimeout(() => $('#ordAns') && $('#ordAns').focus(), 50);
}
