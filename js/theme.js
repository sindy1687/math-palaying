'use strict';
/* ================= 世界編輯器：主題換裝引擎 =================
 * 主題 = { id, name, ver, on:{look,quest}, sched:{s,e}(台灣 ISO), scope:{mapId:1},
 *          items:{slotId:{m:'keep'|'swap'|'hide', img, x,y,w,h, z, hit:{x,y,w,h}, anim:[], ms}},
 *          adds:[{id,map,img,x,y,w,h,z,anim,ms,act,txt}] }
 * 位置一律用「底圖百分比」(0~100)，原點=圖左上角；DOM 元素直接 %，SVG 元素換算成 viewBox 座標。
 * 來源：window.MF_THEMES（data/themes.js 打包檔）→ 雲端 theme doc 覆蓋 → localStorage 草稿/預覽。
 */

/* ---------- 槽位註冊表：可換裝的元素（data-ts="<id>" 標在渲染處） ---------- */
const TSLOTS = {
  home: { n: '森林村首頁', slots: [
    ['home.bg',      '大地圖背景',     'bg'],
    ['vil-pond',     '釣魚池',         'mark'],
    ['vil-board',    '公告牌',         'mark'],
    ['vil-shop',     '森林家具店',     'mark'],
    ['vil-house',    '我的小屋',       'mark'],
    ['vil-farm',     '開心農場',       'mark'],
    ['vil-portal',   '奇想探險島',     'mark'],
    ['vil-map',      '森林地圖',       'mark'],
    ['vil-arch',     '兔耳拱門(下一關)','mark'],
    ['adv.guild',    '冒險公會入口',   'mark'],
    ['vil-plaque',   '木牌底圖',       'img'],
    ['vil-btn-green','下一關按鈕底圖', 'img'],
    ['deco.vil-mushroom','草地蘑菇',   'deco'],
    ['deco.vil-flower',  '草地小花',   'deco'],
    ['deco.vil-lantern', '草地燈籠',   'deco'],
    ['deco.vil-butterfly','蝴蝶',      'deco'],
    ['deco.vil-firefly', '螢火蟲',     'deco'],
    ['xq.tree',      '舞會樹(活動)',   'quest'],
    ['xq.star',      '聖誕星(活動)',   'quest'],
    ['xq.fox',       '阿楓(活動NPC)',  'quest'],
    ['xq.bunny',     '雪米(活動NPC)',  'quest'],
    ['xq.market',    '雪夜市集入口',   'quest'],
  ]},
  tree: { n: '星空古樹', slots: [
    ['xq.bg.tree',   '古樹地圖背景',   'bg'],
    ['xq.npc.deer',  '麋鹿鈴鈴',       'npc'],
    ['xq.npc.owl',   '貓頭鷹奧奧',     'npc'],
  ]},
  port: { n: '月光港口', slots: [
    ['xq.bg.port',   '港口地圖背景',   'bg'],
    ['xq.npc.otter', '水獺波波',       'npc'],
    ['xq.npc.santa', '聖誕老人',       'npc'],
    ['xq.lamp.1', '藍燈①(古樹端)', 'lamp', 1], ['xq.lamp.2', '藍燈②', 'lamp', 1],
    ['xq.lamp.3', '藍燈③(任務)',  'lamp', 1], ['xq.lamp.4', '藍燈④', 'lamp', 1],
    ['xq.lamp.5', '藍燈⑤(港口端)','lamp', 1],
    ['xq.chest',     '小木屋木箱',     'prop', 1],
    ['xq.bell',      '按鈴',           'prop', 1],
  ]},
  'lv-bridge': { n: '關卡：小溪木橋', slots: [
    ['lv.bridge.scene','關卡場景(整體)', 'scene'],
    ['lv.bridge.flag', '中間旗子',       'prop'],
    ['lv.bridge.duck', '鴨鴨橋長',       'npc'],
    ['lv.bridge.pond', '池塘水面',       'prop'],
    ['lv.bridge.flower','花圃',          'deco'],
  ]},
};
const TSLOT_KIND = {}; Object.values(TSLOTS).forEach(m => m.slots.forEach(s => TSLOT_KIND[s[0]] = s[2]));
const TSLOT_REQ  = {}; Object.values(TSLOTS).forEach(m => m.slots.forEach(s => { if (s[3] || s[2] === 'bg') TSLOT_REQ[s[0]] = 1; })); // 任務必經／地圖背景：隱藏會警告
const TSLOT_NAME = {}; Object.values(TSLOTS).forEach(m => m.slots.forEach(s => TSLOT_NAME[s[0]] = s[1]));
/* 地圖 → 實際畫面上的找法 */
const TMAP = {
  home:  { screen: ['home'], box: '.mbmap-box' },            // 裝飾層座標系
  tree:  { screen: ['xqtree'], box: '.mbsc-box' },
  port:  { screen: ['xqport'], box: '.mbsc-box' },
  'lv-bridge': { screen: ['task'], box: '.scene-box', need: () => typeof CUR !== 'undefined' && CUR && CUR.id === 'bridge' },
};

/* ---------- 主題儲存 ---------- */
const TLS = 'mfv-themes';         // 草稿與本機發布快取
let TPV = null;                   // 預覽中的主題 id（編輯器/網址 ?tpv=）
let TDATE = null;                 // 試玩日期覆寫（?tdate=2026-12-24，排程/演出測試用）
try { const q = new URLSearchParams(location.search), u = q.get('tpv'); if (u) TPV = u; const d = q.get('tdate'); if (d && !isNaN(Date.parse(d))) TDATE = Date.parse(d); } catch (e) {}
function themeLS() { try { return JSON.parse(localStorage.getItem(TLS) || 'null') || {}; } catch (e) { return {}; } }
function themeLSset(v) { try { localStorage.setItem(TLS, JSON.stringify(v)); } catch (e) {} }
/* 所有主題定義：打包檔 + 雲端快取 + 本機草稿。同 id 取 ver 較大者（平手後者贏），草稿永遠優先——
 * 不然雲端上的舊發布檔會把打包檔的新內容蓋掉 */
function themeAll() {
  const out = {}, add = t => { if (t && t.id) { const o = out[t.id]; out[t.id] = o && (o.ver || 0) > (t.ver || 0) ? o : t; } };
  (window.MF_THEMES && MF_THEMES.themes || []).forEach(add);
  ((themeLS().docs || {}).themes || []).forEach(add);           // 雲端拉下來的快取
  Object.values(themeLS().drafts || {}).forEach(t => { if (t && t.id && (!out[t.id] || (t.ver || 0) >= (out[t.id].ver || 0))) out[t.id] = t; }); // 編輯中的草稿（比內建版舊的舊草稿不蓋過新版）
  return out;
}
/* 已發布狀態：{id, s?, e?} — s/e 缺省 = 手動套用中（立即生效直到恢復）。
 * 發布檔明確 live:null（恢復平日）時就停在平日，打包檔的 live 不復活 */
function themeLive() {
  const ls = themeLS();
  if (TPV && themeAll()[TPV]) return { id: TPV, prev: 1 };
  const pk = (window.MF_THEMES || {}), cd = ls.docs || {};
  if (cd.v && cd.live === null) return ls.live && ls.live.id ? ls.live : null;
  const c = cd.live || pk.live;
  return c && c.id ? c : (ls.live && ls.live.id ? ls.live : null);
}
function themeNow(tw = TDATE || Date.now()) { // 目前生效的主題（外觀開關開著的）
  const l = themeLive(); if (!l) return null;
  const t = themeAll()[l.id]; if (!t || !t.on || t.on.look === 0) return null;
  if (!l.prev) { // 正式套用才看排程；預覽直接生效
    if (l.s && tw < Date.parse(l.s)) return null;
    if (l.e && tw >= Date.parse(l.e)) return null;
  }
  return t;
}
const themeQuestOn = () => { const t = themeNow(); return !t || !t.on || t.on.quest !== 0; }; // 活動任務開關（外觀關閉≠任務關閉）
/* 預覽模式（?tpv=）：擋掉歡迎閘/老師區等開場對話，讓 iframe 直接看到地圖 */
if (TPV && typeof window !== 'undefined') {
  let _tc = 0; const _tiv = setInterval(() => {
    try { WG_SHOWN = true; } catch (e) {} // main.js 宣告後才生效：在 interval 裡重試
    try { if (typeof gModalOn === 'function' && gModalOn() && typeof closeModal === 'function') closeModal(); } catch (e) {}
    if (++_tc >= 8) clearInterval(_tiv); // 只擋開場前 4 秒，避免跟開場流程拉扯造成閃爍
  }, 500);
}

/* ---------- 套用 ---------- */
/* 單一槽位生效設定；沒配對 = 沿用平日 */
const tItem = (t, slot) => (t && t.items && t.items[slot]) || null;
/* 本機已知失效的主題圖：渲染端遇到也沿用平日（probe 失敗時登記） */
const T_BADIMG = new Set();
/* 圖片解析：給渲染處用。slot 有 swap+img 回主題圖，否則回原圖 */
function themeArt(slot, fallback) {
  const t = themeNow(); if (!t) return fallback;
  const it = tItem(t, slot);
  return it && it.m === 'swap' && it.img && !T_BADIMG.has(it.img) ? it.img : fallback;
}
/* 失效圖登記＋重繪目前畫面（同一批壞圖只重繪一次；重繪時 themeArt 避開失效圖→沿用平日） */
let _tRr = 0;
function tBadImg(img) {
  if (T_BADIMG.has(img)) return; T_BADIMG.add(img);
  console.warn('[theme] 主題圖載入失敗，沿用平日：' + img);
  if (typeof SCREEN === 'undefined' || _tRr) return;
  _tRr = setTimeout(() => { _tRr = 0; themeRerender(); }, 400); // 等這批壞圖全部登記完再重繪一次（probe 失敗時間有先後，太短會分批重繪）
}
/* 重畫目前畫面（不重新載入頁面）：失效圖補繪、編輯器改草稿後預覽框即時更新都用這個 */
function themeRerender() {
  if (typeof SCREEN === 'undefined') return;
  if (SCREEN === 'home' && typeof goHome === 'function') goHome();
  else if (/^xq/.test(SCREEN) && typeof xqGo === 'function') xqGo(SCREEN.slice(2));
  else if (SCREEN === 'task' && typeof CUR !== 'undefined' && CUR && typeof startTask === 'function') startTask(CUR.id);
}
/* 渲染後的 DOM 修正：root = setScreen/modal 的容器 */
function themeApply(root) {
  if (TPV && root && root.id === 'screen' && !root.querySelector('.tpvbar')) { // 預覽浮條：一鍵退出
    const b = document.createElement('button'); b.className = 'btn sm tpvbar'; b.textContent = `🎨 預覽中：${(themeAll()[TPV] || {}).name || TPV}｜點此退出`;
    b.onclick = () => { TPV = null; b.remove(); if (typeof goHome === 'function') goHome(); }; root.appendChild(b);
  }
  const t = themeNow(); if (!t || !root || typeof SCREEN === 'undefined') return;
  const map = Object.keys(TMAP).find(m => TMAP[m].screen.includes(SCREEN) && (!TMAP[m].need || TMAP[m].need()));
  if (!map || !(t.scope || {})[map]) return;
  const qOn = !t.on || t.on.quest !== 0; // 活動任務開關：關閉時藏起任務物件（外觀仍換）
  root.querySelectorAll('[data-ts]').forEach(el => {
    const slot = el.dataset.ts;
    if (!qOn && TSLOT_KIND[slot] === 'quest') { el.style.display = 'none'; return; }
    const it = tItem(t, slot); if (!it) return;
    if (it.m === 'hide') { if (TSLOT_KIND[slot] === 'bg') return; el.style.display = 'none'; return; } // 背景不能隱藏（會讓地圖消失）
    if (it.m === 'swap' && it.img) tSwapImg(el, it.img, root); // 換圖：預載成功才替換，失效自動沿用平日
    if (it.anim && it.anim.length > 1) tAnim(el, it);                       // 逐格動畫
    if (it.x != null || it.y != null || it.w != null) tPos(el, it, root, slot); // 位置/大小（不換裝也能只調位置）
    if (it.z != null) el.style.zIndex = it.z;
    if (it.hit) tHit(el, it.hit);                                           // 點擊範圍
  });
  themeAdds(root, map, t); // 主題期間新增裝飾
  themeFx(root, map, t);   // 指定日期的首頁演出（煙火/祝福）
}
/* 節日演出：t.fx={fw:'12-24',mc:'12-24'}，台灣日期符合時首頁自動煙火＋祝福（可試玩用 ?tdate= 測試） */
function themeFx(root, map, t) {
  const fx = t.fx || {}; if (!fx.fw && !fx.mc) return;
  if (map !== 'home') return;
  const md = new Date((TDATE || Date.now()) + 8 * 3600e3).toISOString().slice(5, 10), mmdd = v => String(v || '').replace(/^\d{4}-/, '');
  if (fx.mc && mmdd(fx.mc) === md && !root.querySelector('.mbmc')) {
    const d = document.createElement('div'); d.className = 'mbmc'; d.dataset.tadd = 'fxmc'; d.textContent = '✦ Merry Christmas! ✦';
    (root.querySelector('.mbx-layer') || root.querySelector('.full-scene') || root).appendChild(d);
  }
  if (fx.fw && mmdd(fx.fw) === md && typeof mbFireworks === 'function' && !root.dataset.tfxfw) { root.dataset.tfxfw = '1'; setTimeout(() => mbFireworks(4000), 800); }
}
/* 換圖（預載保險）：先存原圖，新圖載入成功才換；失敗沿用平日避免地圖消失。
 * home.bg 特例：寬版首頁底圖在 CSS（home-meadow-wide.webp），要換 .village-glade 容器的 background。 */
function tSwapImg(el, img, root) {
  if (T_BADIMG.has(img)) return; // 已知失效：元素已渲染平日圖，不再重試
  const url = 'assets/' + String(img).replace(/^assets\//, '');
  const set = u => {
    if (el.tagName === 'IMG') el.src = u;
    else if (el.tagName === 'image') { el.setAttribute('href', u); el.removeAttribute('visibility'); }
    else { const im = el.querySelector('img,image'); if (im) { if (im.tagName === 'IMG') im.src = u; else { im.setAttribute('href', u); im.removeAttribute('visibility'); } } }
  };
  const probe = new Image();
  probe.onload = () => {
    set(url);
    if (el.dataset.ts === 'home.bg') { // 寬版底圖在容器 CSS：一起換
      const host = el.closest('.village-glade') || document.querySelector('.village-glade');
      if (host) host.style.backgroundImage = `url("${url}")`;
    }
  };
  probe.onerror = () => tBadImg(img);
  probe.src = url;
}
/* DOM 百分比定位（x,y = 圖上中心點 %；w = 寬 %） */
function tPos(el, it, root, slot) {
  if (el.tagName === 'g' || el.closest('svg')) { // SVG：% → viewBox 座標
    const svg = el.closest('svg'), vb = (svg.getAttribute('viewBox') || '0 0 1 1').split(/\s+/).map(Number);
    const g = el.closest('g[transform]') || el, m = /translate\(([-\d.]+)[ ,]+([-\d.]+)/.exec(g.getAttribute('transform') || '');
    const nx = it.x != null ? vb[0] + vb[2] * it.x / 100 : (m ? +m[1] : 0), ny = it.y != null ? vb[1] + vb[3] * it.y / 100 : (m ? +m[2] : 0);
    g.setAttribute('transform', `translate(${nx} ${ny})`);
    if (it.w != null) { const im = el.querySelector('image') || (el.tagName === 'image' ? el : null); if (im) { const w = vb[2] * it.w / 100; im.setAttribute('width', w); im.setAttribute('x', -w / 2); } }
    return;
  }
  if (it.x != null) el.style.left = it.x + '%';
  if (it.y != null) el.style.top = it.y + '%';
  if (it.w != null) el.style.width = it.w + '%';
}
/* 點擊範圍：DOM→inset 矩形（%）；SVG→.vil-hit rect（viewBox 座標） */
function tHit(el, hit) {
  const rect = el.querySelector('.vil-hit') || (el.classList.contains('vil-hit') ? el : null);
  if (rect) { const svg = el.closest('svg'), vb = (svg.getAttribute('viewBox') || '0 0 1 1').split(/\s+/).map(Number);
    rect.setAttribute('x', vb[2] * hit.x / 100); rect.setAttribute('y', vb[3] * hit.y / 100);
    rect.setAttribute('width', vb[2] * hit.w / 100); rect.setAttribute('height', vb[3] * hit.h / 100); return; }
  el.dataset.tshit = `${hit.x}% ${hit.y}% ${hit.w}% ${hit.h}%`;
}
/* 逐格動畫：frames 在該元素 img 上輪播；once=1 播一輪停在末幀（送信類互動） */
let _tAnimT = 0;
function tAnim(el, it) {
  const im = el.tagName === 'IMG' ? el : el.querySelector('img'); if (!im) return;
  im.dataset.tanim = JSON.stringify(it.anim.map(p => 'assets/' + String(p).replace(/^assets\//, '')));
  im.dataset.tms = it.ms || 150; im.dataset.ti = 0; im.dataset.tonce = it.once ? '1' : '';
  if (!_tAnimT) _tAnimT = setInterval(() => {
    document.querySelectorAll('img[data-tanim]').forEach(x => {
      const f = JSON.parse(x.dataset.tanim || '[]'); if (f.length < 2) return;
      const ti = (+x.dataset.ti || 0) + 1;
      if (x.dataset.tonce && ti >= f.length) { x.src = f[f.length - 1]; x.dataset.ti = f.length - 1; return; }
      x.dataset.ti = ti % f.length; x.src = f[+x.dataset.ti];
    });
  }, 150);
}
/* 主題新增裝飾：插進各圖的對齊層（mbmap-box / mbsc-box / task 場景層）。
 * a.act = 入口動作（變成可點地標，像家具店）；a.txt = 圖下的名牌文字 */
function themeAdds(root, map, t) {
  const adds = (t.adds || []).filter(a => (a.map || map) === map); if (!adds.length) return;
  const box = root.querySelector(TMAP[map].box) || root.querySelector('.full-scene') || root;
  adds.forEach(a => {
    if (T_BADIMG.has(a.img) || box.querySelector(`[data-tadd="${a.id}"]`)) return;
    const src = 'assets/' + String(a.img).replace(/^assets\//, '');
    const d = document.createElement(a.txt ? 'div' : 'img'), im = a.txt ? document.createElement('img') : d;
    if (a.txt) { im.src = src; d.appendChild(im); const lb = document.createElement('span'); lb.className = 'taddlb'; lb.textContent = a.txt; d.appendChild(lb); }
    else d.src = src;
    im.onerror = () => { tBadImg(a.img); d.remove(); };
    d.className = 'tadd'; d.dataset.tadd = a.id; d.dataset.ts = 'add:' + a.id;
    d.style.cssText = `position:absolute;left:${a.x}%;top:${a.y}%;width:${a.w}%;transform:translate(-50%,-50%);z-index:${a.z || 3};pointer-events:${a.hit || a.act ? 'auto' : 'none'}`;
    if (a.act) { d.style.cursor = 'pointer'; d.onclick = e => { e.stopPropagation(); themeActGo(a.act); }; }
    if (a.anim && a.anim.length > 1) tAnim(d, a);
    box.appendChild(d);
  });
}
/* 主題入口動作（adds 的 a.act）：白名單導覽＋task:<關卡ID>＋msg:<訊息> */
function themeActGo(act) {
  const m = /^([a-z]+)(?::(.*))?$/i.exec(String(act || '')); if (!m) return;
  const k = m[1].toLowerCase(), v = m[2] || '', G = (n, ...a) => typeof window[n] === 'function' && window[n](...a);
  if (k === 'task' && v) return G('startTask', v);
  if (k === 'msg' && v) return G('toast', v) || (typeof toast === 'function' && toast(v));
  ({
    home: () => G('goHome'), world: () => G('goWorld'), farm: () => G('goFarm'),
    shop: () => G('openShop', 'F'), farmshop: () => G('openShop', 'FARM'),
    board: () => G('openBoard'), lb: () => G('openLB', 'adv'), exam: () => G('openExam', 'asg'),
    tree: () => G('xqGo', 'tree'), port: () => G('xqGo', 'port'),
  })[k]?.();
}

/* ---------- 發布前檢查 ---------- */
async function themeCheck(t) {
  const warn = [], bad = [], seen = {};
  const imgs = new Set();
  Object.entries(t.items || {}).forEach(([s, it]) => {
    if (it.m === 'swap' && it.img) imgs.add(it.img);
    ['x', 'y', 'w'].forEach(k => { if (it[k] != null && (it[k] < 0 || it[k] > 100)) bad.push(`${TSLOT_NAME[s] || s}：${k}=${it[k]} 跑出地圖範圍`); });
    if (it.m === 'hide' && TSLOT_KIND[s] === 'bg') bad.push(`${TSLOT_NAME[s]} 是地圖背景，不能隱藏（地圖會整個消失）`);
    else if (it.m === 'hide' && TSLOT_REQ[s]) bad.push(`${TSLOT_NAME[s]} 是任務必經物件，隱藏會讓玩家卡關`);
    if (it.hit && (it.hit.x < 0 || it.hit.y < 0 || it.hit.x + it.hit.w > 100 || it.hit.y + it.hit.h > 100)) warn.push(`${TSLOT_NAME[s] || s} 的點擊範圍超出底圖`);
    seen[s] = 1;
  });
  (t.adds || []).forEach(a => { if (a.img) imgs.add(a.img); (a.anim || []).forEach(f => imgs.add(f)); });
  await Promise.all([...imgs].map(async p => { // 圖檔失效檢查（file:// 下略過）
    if (location.protocol === 'file:') return;
    try { const r = await fetch('assets/' + String(p).replace(/^assets\//, ''), { method: 'HEAD' }); if (!r.ok) bad.push(`圖片不存在：${p}`); } catch (e) { warn.push(`圖片無法檢查：${p}`); }
  }));
  return { bad, warn };
}
/* 雲端同步：進遊戲時拉一次已發布主題（覆蓋打包檔） */
async function themeSync() {
  if (typeof gasSend !== 'function') return;
  const j = await gasSend({ action: 'theme' }).catch(() => null);
  if (j && j.ok && j.doc) {
    const ls = themeLS(); ls.docs = j.doc; themeLSset(ls);
    const sc = typeof $ === 'function' && $('#screen'); if (sc) themeApply(sc); // 拿到新版立刻重繪目前畫面
  }
}
if (typeof window !== 'undefined' && !window.__themeNoSync) setTimeout(() => themeSync(), 1500);
