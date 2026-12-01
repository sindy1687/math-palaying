'use strict';
/* ================= 世界編輯器 → 主題換裝（老師後台） =================
 * 三欄：左=套用範圍（地圖→槽位）、中=畫面預覽（iframe 即時遊戲）、右=外觀配對。
 * 草稿存 localStorage(mfv-themes.drafts)；「一鍵套用」驗證後寫成發布檔
 * （localStorage.docs 即時生效＋雲端 themeset＋下載 data/themes.js 供打包）。
 * 依賴：js/theme.js（引擎）、teacher.js（分頁掛點）。 */

let TE = null; // {id, t, sel, map, dev}
const tNew_ = name => ({ id: 't' + Date.now().toString(36), name: name || '新主題', ver: 1, on: { look: 1, quest: 1 }, sched: { s: '', e: '' }, scope: {}, items: {}, adds: [], hist: [] });
const tWork = () => { const ls = themeLS(); ls.drafts = ls.drafts || {}; return ls.drafts; };
const tSaveDraft = t => { const d = tWork(); d[t.id] = t; const ls = themeLS(); ls.drafts = d; themeLSset(ls); tPvRefresh(); };
/* 預覽框原地重畫：草稿存在同一個 localStorage，叫 iframe 裡的遊戲重畫目前畫面就好（不重新載入整個遊戲） */
let _tPvT = 0;
function tPvRefresh() {
  clearTimeout(_tPvT); _tPvT = setTimeout(() => {
    const f = typeof $ === 'function' && $('#teFrame'); if (!f) return;
    try { const w = f.contentWindow; if (w && typeof w.themeRerender === 'function') { w.themeRerender(); setTimeout(() => teDragBind(f), 120); } } catch (e) {}
  }, 250);
}
const tDelDraft = id => { const d = tWork(); delete d[id]; const ls = themeLS(); ls.drafts = d; themeLSset(ls); };
const tThemes = () => Object.values(themeAll());
const tPubDoc = () => (themeLS().docs && themeLS().docs.v ? themeLS().docs : (window.MF_THEMES && MF_THEMES.v ? MF_THEMES : { v: 1, themes: [], live: null }));
const tDtVal = iso => { const d = iso ? new Date(iso) : null; return d && !isNaN(d) ? new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16) : ''; };

/* ---------- 入口（跟老師專區分開）：遊戲內 🎨 按鈕／theme.html 獨立頁；需管理員帳號 ---------- */
const TE_PAGE = !!(document.body && document.body.classList.contains('tepage'));
function themeBtnSync() { const b = typeof $ === 'function' && $('#themeBtn'); if (b) b.classList.toggle('hidden', !TCH.get().admin); }
function themeEditor() {
  const me = TCH.get();
  if (!me.tok) return tLoginForm('', themeEditor, '🎨 主題換裝・管理員登入');
  if (!me.admin) {
    modal(`<h2>🎨 主題換裝</h2><p class="mnote">主題換裝只有<b>管理員</b>能用。目前登入的是「${tEsc(me.name || me.acc)}」。</p>
      <div class="row center"><button class="btn main" id="teRelog">用管理員帳號登入</button><button class="btn" id="teBk">返回</button></div>`);
    $('#teRelog').onclick = async () => { await TCH.call('tlogout'); TCH.set(null); tLoginForm('', themeEditor, '🎨 主題換裝・管理員登入'); };
    $('#teBk').onclick = closeModal; return;
  }
  const foot = `<div class="row center tefoot"><small class="dim">${tEsc(me.name || me.acc)}（管理員）</small><button class="btn sm" id="teLogout">🚪 登出</button>${TE_PAGE ? '' : '<button class="btn sm" id="teBk">返回</button>'}</div>`;
  if (TE_PAGE) { // 獨立頁：登出放標題列，編輯器佔滿整頁
    closeModal(); $('#tpmain').innerHTML = '<div id="tPanel" class="tepanel"></div>';
    if (!$('#teLogout')) $('#tph .grow').insertAdjacentHTML('afterend', `<small class="dim">${tEsc(me.name || me.acc)}（管理員）</small><button class="chip" id="teLogout">🚪<span class="t"> 登出</span></button>`);
  }
  else modal('<h2>🎨 主題換裝</h2><div id="tPanel"></div>' + foot, 'wide fmm');
  $('#teLogout').onclick = async () => { await TCH.call('tlogout'); TCH.set(null); toast('已登出'); if (TE_PAGE) location.reload(); else closeModal(); };
  if ($('#teBk')) $('#teBk').onclick = closeModal;
  tThemePanel();
}
if (TE_PAGE) window.addEventListener('load', () => { $('#teOpen').onclick = themeEditor; themeEditor(); });
themeBtnSync(); // tadmin.js 比 main.js 晚載入：已登入管理員的 🎨 按鈕要在這裡補顯示

function tThemePanel() {
  const p = $('#tPanel'); if (!p) return;
  const me = TCH.get(); if (!me.admin) { p.innerHTML = '<p class="mnote">🎨 主題換裝只有管理員能用。</p>'; return; }
  const all = tThemes();
  if (!TE) TE = { id: all[0] ? all[0].id : null, sel: null, map: 'home', dev: 'd' };
  if (!TE.id && !all.length) { const t = tNew_('聖誕雪夜'); tSaveDraft(t); TE.id = t.id; }
  const t = themeAll()[TE.id] || all[0]; if (!t) { TE.id = null; return tThemePanel(); }
  TE.id = t.id;
  const pub = tPubDoc(), live = themeLive(), isDraft = !!(themeLS().drafts || {})[t.id];
  const maps = Object.keys(TSLOTS);
  const oldF = $('#teFrame'), oldSrc = oldF && oldF.getAttribute('src');
  const html = `<div class="tedit">
    <div class="tebar">
      <select id="teSel">${all.map(x => `<option value="${x.id}" ${x.id === t.id ? 'selected' : ''}>${tEsc(x.name)}${x.id === (live || {}).id ? ' 🔴' : ''}</option>`).join('')}</select>
      <button class="btn sm" id="teNew">＋新增</button><button class="btn sm" id="teDup">複製</button><button class="btn sm" id="teDel">🗑</button>
      <span class="tesep"></span>
      <label class="telab"><input type="checkbox" id="teLook" ${t.on.look !== 0 ? 'checked' : ''}>外觀主題</label>
      <label class="telab"><input type="checkbox" id="teQuest" ${t.on.quest !== 0 ? 'checked' : ''}>活動任務</label>
      <span class="tesep"></span>
      <label class="telab">排程<input type="datetime-local" id="teSchS" value="${tDtVal(t.sched && t.sched.s)}"></label>
      <label class="telab">～<input type="datetime-local" id="teSchE" value="${tDtVal(t.sched && t.sched.e)}"></label>
      <details class="tefx"><summary>🎆 演出</summary><label class="telab">煙火日<input id="teFw" value="${tEsc((t.fx || {}).fw || '')}" placeholder="12-24" size="5"></label><label class="telab">祝福日<input id="teMc" value="${tEsc((t.fx || {}).mc || '')}" placeholder="12-24" size="5"></label></details>
      <span class="tesep"></span>
      <button class="btn sm" id="teSave">💾 存草稿${isDraft ? '' : ''}</button>
      <button class="btn sm" id="tePlay">🎮 試玩</button>
      <button class="btn sm main" id="tePub">🚀 一鍵套用</button>
      <button class="btn sm" id="teOff">⏹ 恢復平日</button>
      ${pub.prev ? '<button class="btn sm" id="teBack">↩ 回上一版</button>' : ''}
      <button class="btn sm" id="teOut">⬇️ 匯出</button>
      <button class="btn sm" id="teWipe">🧹 清除編輯</button>
      ${live ? `<span class="telive">🔴 套用中：${tEsc((themeAll()[live.id] || {}).name || live.id)}${live.s ? `（${tDay(Date.parse(live.s))}～${live.e ? tDay(Date.parse(live.e)) : '手動結束'}）` : ''}</span>` : ''}
    </div>
    <div class="tecols">
      <div class="teleft"><b>套用範圍</b>${maps.map(m => `
        <div class="temap"><label class="telab temaph"><input type="checkbox" data-tem="${m}" ${(t.scope || {})[m] ? 'checked' : ''}><b>${TSLOTS[m].n}</b></label>
          <div class="teslots" id="tes-${m}">${TE.map === m ? TSLOTS[m].slots.map(s => tSlotRow(t, m, s)) : `<button class="btn sm tefold" data-tef="${m}">展開 ${TSLOTS[m].slots.length} 個項目</button>`}</div>
        </div>`).join('')}
        <div class="teadd"><b>＋主題裝飾（${TE.map}）</b>${(t.adds || []).filter(a => (a.map || 'home') === TE.map).map(a => `
          <div class="teslot"><span>🎀 ${tEsc(a.id)}</span><button class="btn sm tdel" data-tadel="${a.id}">移除</button></div>`).join('') || '<small class="dim">還沒有新增裝飾</small>'}
          <button class="btn sm" id="teAddDeco">＋在「${TSLOTS[TE.map].n}」新增裝飾</button></div>
      </div>
      <div class="temid">
        <div class="tepbar"><button class="btn sm ${TE.dev === 'd' ? 'main' : ''}" data-ted="d">🖥 桌機</button><button class="btn sm ${TE.dev === 'm' ? 'main' : ''}" data-ted="m">📱 手機</button>
          <button class="btn sm ${TE.plain ? 'main' : ''}" id="tePlain">👁 平日版</button>
          <button class="btn sm" id="teHit">▣ 點擊範圍</button><button class="btn sm" id="teRePv">↻ 重載</button>
          <label class="telab">試玩日期<input type="date" id="teTDate" value="${TE.tdate || ''}"></label><small class="dim">預覽內可直接拖曳調整位置</small></div>
        <iframe id="teFrame" class="${TE.dev === 'm' ? 'mob' : ''}" src="index.html?${TE.plain ? '' : 'tpv=' + t.id}${TE.tdate ? (TE.plain ? '' : '&') + 'tdate=' + TE.tdate : ''}"></iframe>
      </div>
      <div class="teright">${tSlotEditor(t)}</div>
    </div></div>`;
  const nf = /src="([^"]*)"/.exec(html.slice(html.indexOf('id="teFrame"')))[1];
  if (oldF && oldF.isConnected && oldSrc === nf && p.querySelector('.tedit')) { // 預覽網址沒變：iframe 不動（避免整個遊戲重新載入）
    const tmp = document.createElement('div'); tmp.innerHTML = html;
    ['.tebar', '.teleft', '.tepbar', '.teright'].forEach(k => { const a = p.querySelector(k), b = tmp.querySelector(k); if (a && b) a.replaceWith(b); });
    oldF.className = TE.dev === 'm' ? 'mob' : '';
  } else p.innerHTML = html;
  /* --- 上方操作 --- */
  $('#teSel').onchange = e => { TE.id = e.target.value; TE.sel = null; tThemePanel(); };
  $('#teNew').onclick = () => { const n = prompt('主題名稱', '新主題'); if (n === null) return; const x = tNew_(n.trim() || '新主題'); tSaveDraft(x); TE.id = x.id; TE.sel = null; tThemePanel(); };
  $('#teDup').onclick = () => { const x = JSON.parse(JSON.stringify(t)); x.id = 't' + Date.now().toString(36); x.name = t.name + ' 複本'; x.ver = (t.ver || 1); tSaveDraft(x); TE.id = x.id; tThemePanel(); };
  $('#teDel').onclick = () => { if (!confirm(`刪除「${t.name}」的草稿？（已發布的版本不受影響）`)) return; tDelDraft(t.id); TE.id = null; TE.sel = null; tThemePanel(); };
  $('#teLook').onchange = e => { t.on.look = e.target.checked ? 1 : 0; tSaveDraft(t); tThemePanel(); };
  $('#teQuest').onchange = e => { t.on.quest = e.target.checked ? 1 : 0; tSaveDraft(t); tThemePanel(); };
  $('#teSchS').onchange = e => { t.sched.s = e.target.value ? new Date(e.target.value).toISOString() : ''; tSaveDraft(t); };
  $('#teSchE').onchange = e => { t.sched.e = e.target.value ? new Date(e.target.value).toISOString() : ''; tSaveDraft(t); };
  if ($('#teFw')) $('#teFw').onchange = e => { t.fx = t.fx || {}; t.fx.fw = e.target.value.trim(); tSaveDraft(t); };
  if ($('#teMc')) $('#teMc').onchange = e => { t.fx = t.fx || {}; t.fx.mc = e.target.value.trim(); tSaveDraft(t); };
  if ($('#tePlain')) $('#tePlain').onclick = () => { TE.plain = !TE.plain; tThemePanel(); };
  if ($('#teTDate')) $('#teTDate').onchange = e => { TE.tdate = e.target.value || ''; tThemePanel(); };
  $('#teSave').onclick = () => { tSaveDraft(t); sfx('ok'); toast('草稿存好了（這台裝置）'); tThemePanel(); };
  $('#tePlay').onclick = () => tPlayTheme(t);
  $('#tePub').onclick = () => tPubTheme(t);
  $('#teOff').onclick = () => tPubOff();
  if ($('#teBack')) $('#teBack').onclick = () => tPubBack();
  $('#teOut').onclick = () => tExportThemes();
  $('#teWipe').onclick = () => tWipeEdits();
  /* --- 左欄 --- */
  p.querySelectorAll('[data-tem]').forEach(c => c.onchange = () => { t.scope = t.scope || {}; t.scope[c.dataset.tem] = c.checked ? 1 : 0; tSaveDraft(t); });
  p.querySelectorAll('[data-tef]').forEach(b => b.onclick = () => { TE.map = b.dataset.tef; TE.sel = null; tThemePanel(); });
  p.querySelectorAll('[data-tsm]').forEach(c => c.onchange = () => { const s = c.dataset.tsm; if (c.value === 'keep') delete t.items[s]; else (t.items[s] = t.items[s] || {}).m = c.value; tSaveDraft(t); tSlotRefresh(t); });
  p.querySelectorAll('[data-tss]').forEach(b => b.onclick = () => { TE.sel = b.dataset.tss; tSlotRefresh(t); });
  p.querySelectorAll('[data-tadel]').forEach(b => b.onclick = () => { t.adds = (t.adds || []).filter(a => a.id !== b.dataset.tadel); tSaveDraft(t); tThemePanel(); });
  $('#teAddDeco').onclick = () => { const id = 'd' + Date.now().toString(36); t.adds = t.adds || []; t.adds.push({ id, map: TE.map, img: 'mb/mb_gifts.webp', x: 50, y: 60, w: 12, z: 3 }); TE.sel = 'add:' + id; tSaveDraft(t); tThemePanel(); };
  /* --- 中欄 --- */
  p.querySelectorAll('[data-ted]').forEach(b => b.onclick = () => { TE.dev = b.dataset.ted; tThemePanel(); });
  $('#teHit').onclick = () => teHitShow();
  $('#teRePv').onclick = () => { const f = $('#teFrame'); if (f) f.src = f.src; };
  const fr = $('#teFrame'); if (fr) fr.onload = () => teDragBind(fr);
  /* --- 右欄 --- */
  tBindEditor(t);
}

/* 清除這台裝置上所有主題編輯：草稿＋雲端快取＋本機發布，回到打包檔（data/themes.js）的設定 */
function tWipeEdits() {
  if (!confirm('刪除這台裝置上所有主題編輯設定？（草稿、本機發布紀錄都會清掉，回到內建的聖誕版設定；無法復原）')) return;
  try { localStorage.removeItem(TLS); } catch (e) {}
  TE = null; sfx('ok'); toast('🧹 已清除所有編輯設定');
  const f = $('#teFrame'); if (f) f.removeAttribute('src');
  tThemePanel();
}

/* ---------- 左欄：槽位列 ---------- */
function tSlotRow(t, m, s) {
  const it = (t.items || {})[s[0]] || {}, mode = it.m || 'keep';
  return `<div class="teslot ${TE.sel === s[0] ? 'on' : ''}"><button class="tesname" data-tss="${s[0]}" title="${s[0]}">${s[1]}${s[3] ? ' <small class="dim">必經</small>' : ''}</button>
    <select data-tsm="${s[0]}"><option value="keep" ${mode === 'keep' ? 'selected' : ''}>沿用平日</option><option value="swap" ${mode === 'swap' ? 'selected' : ''}>替換外觀</option><option value="hide" ${mode === 'hide' ? 'selected' : ''} ${s[2] === 'bg' ? 'disabled title="地圖背景不能隱藏"' : ''}>主題隱藏</option></select></div>`;
}
function tSlotRefresh(t) { const box = $('#tes-' + TE.map); if (box) box.innerHTML = TSLOTS[TE.map].slots.map(s => tSlotRow(t, TE.map, s)).join(''); const r = $('.teright'); if (r) r.innerHTML = tSlotEditor(t); tBindEditor(t);
  const p = $('#tPanel'); p.querySelectorAll('[data-tsm]').forEach(c => c.onchange = () => { const s = c.dataset.tsm; if (c.value === 'keep') delete t.items[s]; else (t.items[s] = t.items[s] || {}).m = c.value; tSaveDraft(t); tSlotRefresh(t); });
  p.querySelectorAll('[data-tss]').forEach(b => b.onclick = () => { TE.sel = b.dataset.tss; tSlotRefresh(t); }); }

/* ---------- 右欄：配對編輯 ---------- */
function tAssetsDl() { return `<datalist id="teAL">${(window.MF_ASSETS || []).map(a => `<option value="${a}">`).join('')}</datalist>`; }
function tSlotEditor(t) {
  if (!TE.sel) return `<b>外觀配對</b><p class="mnote">左邊點一個項目來編輯。每個項目可「沿用平日／替換外觀／主題隱藏」，替換時可調位置(%)、大小與點擊範圍。</p>${tAssetsDl()}`;
  if (TE.sel.startsWith('add:')) { const a = (t.adds || []).find(x => 'add:' + x.id === TE.sel); if (!a) return ''; return tAddEditor(t, a); }
  const s = TE.sel, it = (t.items || {})[s] || (t.items[s] = { m: 'swap' }), kind = TSLOT_KIND[s] || 'prop';
  return `<b>外觀配對｜${tEsc(TSLOT_NAME[s] || s)}</b><div class="teform">
    <label class="telab">模式 <select id="teM"><option value="swap" ${it.m === 'swap' ? 'selected' : ''}>替換外觀</option><option value="hide" ${it.m === 'hide' ? 'selected' : ''}>主題隱藏</option></select></label>
    <label class="telab">圖片 <input id="teImg" list="teAL" value="${tEsc(it.img || '')}" placeholder="mb/xxx.webp"></label>
    ${it.img ? `<img class="teprev" src="assets/${tEsc(it.img)}" onerror="this.style.display='none'">` : ''}
    <div class="terow"><label class="telab">x%<input type="number" id="teX" value="${it.x ?? ''}" step="0.5" min="0" max="100"></label>
    <label class="telab">y%<input type="number" id="teY" value="${it.y ?? ''}" step="0.5" min="0" max="100"></label>
    <label class="telab">寬%<input type="number" id="teW" value="${it.w ?? ''}" step="0.5" min="0" max="100"></label></div>
    <div class="terow"><label class="telab">層級<input type="number" id="teZ" value="${it.z ?? ''}" step="1"></label></div>
    <details><summary>點擊範圍（%）</summary><div class="terow">
      <label class="telab">x<input type="number" id="teHX" value="${(it.hit || {}).x ?? ''}" step="0.5"></label><label class="telab">y<input type="number" id="teHY" value="${(it.hit || {}).y ?? ''}" step="0.5"></label>
      <label class="telab">寬<input type="number" id="teHW" value="${(it.hit || {}).w ?? ''}" step="0.5"></label><label class="telab">高<input type="number" id="teHH" value="${(it.hit || {}).h ?? ''}" step="0.5"></label></div></details>
    <details><summary>逐格動畫</summary><label class="telab">幀圖（逗號分隔）<input id="teAnim" value="${tEsc((it.anim || []).join(','))}" placeholder="xqan_fox_walk_01.webp,xqan_fox_walk_02.webp"></label>
    <label class="telab">每格毫秒<input type="number" id="teMs" value="${it.ms || 150}" step="50" min="50"></label>
    <label class="telab"><input type="checkbox" id="teOnce" ${it.once ? 'checked' : ''}>只播一次（停在末幀）</label></details>
    <div class="row"><button class="btn sm" id="teUn">↩ 移除此項設定</button></div></div>${tAssetsDl()}`;
}
const T_ACTS = [['', '純裝飾（不能點）'], ['shop', '開家具商店'], ['farmshop', '開農場商店'], ['board', '開公告牌'], ['map', '去森林大地圖'], ['farm', '去開心農場'], ['tree', '去星空古樹'], ['port', '去月光港口'], ['exam', '去檢測區'], ['lb', '去排行榜'], ['task', '開數學關卡（要填關卡ID）'], ['msg', '顯示一段訊息']];
function tAddEditor(t, a) {
  const act = String(a.act || ''), ak = act.split(':')[0], av = act.includes(':') ? act.slice(ak.length + 1) : '';
  return `<b>主題裝飾｜${tEsc(a.id)}</b><div class="teform">
    <label class="telab">圖片 <input id="teImg" list="teAL" value="${tEsc(a.img || '')}" placeholder="mb/xxx.webp"></label>
    ${a.img ? `<img class="teprev" src="assets/${tEsc(a.img)}" onerror="this.style.display='none'">` : ''}
    <div class="terow"><label class="telab">x%<input type="number" id="teX" value="${a.x ?? 50}" step="0.5" min="0" max="100"></label>
    <label class="telab">y%<input type="number" id="teY" value="${a.y ?? 50}" step="0.5" min="0" max="100"></label>
    <label class="telab">寬%<input type="number" id="teW" value="${a.w ?? 10}" step="0.5" min="0" max="100"></label>
    <label class="telab">層級<input type="number" id="teZ" value="${a.z ?? 3}" step="1"></label></div>
    <label class="telab">入口動作 <select id="teAct">${T_ACTS.map(([v, n]) => `<option value="${v}" ${v === ak ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label class="telab ${/^(task|msg)$/.test(ak) ? '' : 'hidden'}" id="teActVW">${ak === 'task' ? '關卡ID' : '訊息內容'} <input id="teActV" value="${tEsc(av)}" placeholder="${ak === 'task' ? 'bridge' : '🎄 歡迎光臨！'}"></label>
    <label class="telab">名牌文字 <input id="teTxt" value="${tEsc(a.txt || '')}" placeholder="雪夜禮物市集（留空不顯示）"></label>
    <details><summary>逐格動畫</summary><label class="telab">幀圖（逗號分隔）<input id="teAnim" value="${tEsc((a.anim || []).join(','))}"></label>
    <label class="telab">每格毫秒<input type="number" id="teMs" value="${a.ms || 150}" step="50" min="50"></label>
    <label class="telab"><input type="checkbox" id="teOnce" ${a.once ? 'checked' : ''}>只播一次（停在末幀）</label></details></div>${tAssetsDl()}`;
}
function tBindEditor(t) {
  const g = id => $(id); if (!g('#teM') && !g('#teImg')) return;
  const it = TE.sel && TE.sel.startsWith('add:') ? (t.adds || []).find(a => 'add:' + a.id === TE.sel) : (TE.sel ? t.items[TE.sel] : null);
  if (!it) return;
  const num = (id, k, obj) => { const e = g(id); if (e) e.onchange = () => { const v = e.value === '' ? null : +e.value; if (v == null) delete obj[k]; else obj[k] = v; tSaveDraft(t); }; };
  if (g('#teM')) g('#teM').onchange = e => { it.m = e.target.value; tSaveDraft(t); tSlotRefresh(t); };
  if (g('#teImg')) g('#teImg').onchange = e => { it.img = e.target.value.trim(); tSaveDraft(t); };
  num('#teX', 'x', it); num('#teY', 'y', it); num('#teW', 'w', it); num('#teZ', 'z', it);
  ['HX', 'HY', 'HW', 'HH'].forEach((k, i) => { const e = g('#te' + k); if (e) e.onchange = () => { it.hit = it.hit || {}; const kk = ['x', 'y', 'w', 'h'][i]; if (e.value === '') delete it.hit[kk]; else it.hit[kk] = +e.value; tSaveDraft(t); }; });
  if (g('#teAnim')) g('#teAnim').onchange = e => { it.anim = e.target.value.split(',').map(x => x.trim()).filter(Boolean); tSaveDraft(t); };
  if (g('#teMs')) g('#teMs').onchange = e => { it.ms = +e.value || 150; tSaveDraft(t); };
  if (g('#teOnce')) g('#teOnce').onchange = e => { it.once = e.target.checked ? 1 : 0; tSaveDraft(t); };
  if (g('#teAct')) g('#teAct').onchange = e => { const k = e.target.value, v = (it.act || '').split(':').slice(1).join(':');
    it.act = k ? k + (/^(task|msg)$/.test(k) && v ? ':' + v : '') : ''; if (!k) delete it.act;
    const w = g('#teActVW'); if (w) { w.classList.toggle('hidden', !/^(task|msg)$/.test(k)); w.firstChild.textContent = k === 'task' ? '關卡ID ' : '訊息內容 '; } tSaveDraft(t); };
  if (g('#teActV')) g('#teActV').onchange = e => { const k = (it.act || '').split(':')[0]; it.act = k + (e.target.value.trim() ? ':' + e.target.value.trim() : ''); tSaveDraft(t); };
  if (g('#teTxt')) g('#teTxt').onchange = e => { it.txt = e.target.value.trim(); if (!it.txt) delete it.txt; tSaveDraft(t); };
  if (g('#teUn')) g('#teUn').onclick = () => { delete t.items[TE.sel]; TE.sel = null; tSaveDraft(t); tThemePanel(); };
}

/* ---------- 中欄：預覽（拖曳調整 + 點擊範圍顯示） ---------- */
function teHitShow() { // 在預覽框裡把可點元素描邊
  const f = $('#teFrame'); try { const d = f.contentDocument; if (d.getElementById('teHitCss')) return d.getElementById('teHitCss').remove();
    const s = d.createElement('style'); s.id = 'teHitCss'; s.textContent = '[data-ts],.vil-hit,[data-xl],[data-xe],.xqcabin,.xqbell{outline:2px dashed #ff5252 !important;outline-offset:1px}.vil-hit{fill:rgba(255,82,82,.12) !important}'; d.head.appendChild(s); } catch (e) {}
}
function teDragBind(f) { // 預覽內拖曳 [data-ts] → 更新草稿 x/y
  try {
    const d = f.contentDocument, w = f.contentWindow; if (!d || !w) return;
    const t = themeAll()[TE.id]; if (!t) return;
    const box = d.querySelector('.mbmap-box') || d.querySelector('.mbsc-box') || d.querySelector('.scene-box');
    d.querySelectorAll('[data-ts]').forEach(el => {
      el.addEventListener('pointerdown', ev => {
        if (!TE.sel || el.dataset.ts !== TE.sel) return;
        const it = TE.sel.startsWith('add:') ? (t.adds || []).find(a => 'add:' + a.id === TE.sel) : (t.items[TE.sel] = t.items[TE.sel] || { m: 'swap' });
        if (!it) return; ev.preventDefault();
        const r = (box || el.parentElement).getBoundingClientRect(), start = { x: ev.clientX, y: ev.clientY, it: { x: it.x, y: it.y } };
        const mv = e2 => { it.x = Math.max(0, Math.min(100, +((start.it.x ?? 50) + (e2.clientX - start.x) / r.width * 100).toFixed(1)));
          it.y = Math.max(0, Math.min(100, +((start.it.y ?? 50) + (e2.clientY - start.y) / r.height * 100).toFixed(1)));
          el.style.left = it.x + '%'; el.style.top = it.y + '%';
          const ix = f.ownerDocument.getElementById('teX'), iy = f.ownerDocument.getElementById('teY'); if (ix) ix.value = it.x; if (iy) iy.value = it.y; };
        const up = () => { w.removeEventListener('pointermove', mv); w.removeEventListener('pointerup', up); tSaveDraft(t); };
        w.addEventListener('pointermove', mv); w.addEventListener('pointerup', up);
      }, true);
      el.style.cursor = 'move';
    });
  } catch (e) {}
}
/* 試玩：遊戲內直接開預覽（這台裝置），teacher.html 則另開分頁 */
function tPlayTheme(t) {
  tSaveDraft(t); TPV = t.id;
  if (typeof goHome === 'function' && $('#screen')) { closeModal(); toast(`🎨 預覽「${t.name}」中——到控制台/老師區可退出`); goHome(); }
  else window.open('index.html?tpv=' + encodeURIComponent(t.id), '_blank');
}
function tPrevExit() { TPV = null; const ls = themeLS(); delete ls.tpv; themeLSset(ls); }

/* ---------- 發布：一鍵套用／恢復平日／回上一版／匯出 ---------- */
function tDocMake(live) { return { v: 1, ver: (tPubDoc().ver || 0) + 1, ts: Date.now(), themes: tThemes(), live }; }
async function tPublish(doc, msg) {
  const ls = themeLS(); doc.prev = ls.docs && ls.docs.v ? { ver: ls.docs.ver, ts: ls.docs.ts, themes: ls.docs.themes, live: ls.docs.live } : null;
  ls.docs = doc; themeLSset(ls);
  let cloud = ''; if (typeof gasSend === 'function' && TCH.get().tok) { const j = await TCH.call('themeset', { doc }).catch(() => null); cloud = j && j.ok ? '（雲端 v' + j.ver + '）' : '（雲端未更新：' + tErr(j) + '）'; }
  sfx('win'); toast((msg || '✅ 已套用') + cloud); tThemePanel();
}
/* 排程重疊檢查：與其他主題範圍相交且日期重疊 → 警告 */
function tConflicts(t) {
  const out = [], A = t.sched || {};
  const sA = A.s ? Date.parse(A.s) : -Infinity, eA = A.e ? Date.parse(A.e) : Infinity;
  tThemes().forEach(o => {
    if (o.id === t.id) return;
    const B = o.sched || {}, sB = B.s ? Date.parse(B.s) : -Infinity, eB = B.e ? Date.parse(B.e) : Infinity;
    if (sA >= eB || sB >= eA) return;
    const ov = Object.keys(t.scope || {}).filter(k => t.scope[k] && o.scope && o.scope[k]);
    if (ov.length) out.push(`與「${o.name}」排程重疊（${ov.map(k => TSLOTS[k].n).join('、')}）——到時後生效的會蓋掉先的`);
  });
  return out;
}
async function tPubTheme(t) {
  const r = await themeCheck(t);
  r.warn = r.warn.concat(tConflicts(t));
  const scopeN = Object.keys(t.scope || {}).filter(k => t.scope[k]).length;
  const swapN = Object.values(t.items || {}).filter(i => i.m === 'swap').length;
  const hideN = Object.values(t.items || {}).filter(i => i.m === 'hide').length;
  const addN = (t.adds || []).length;
  const sched = t.sched && t.sched.s ? `排程 ${tDay(Date.parse(t.sched.s))}${t.sched.e ? '～' + tDay(Date.parse(t.sched.e)) : '起'}` : '立即套用（手動恢復為止）';
  const sum = `範圍 ${scopeN} 張地圖｜換裝 ${swapN} 項｜隱藏 ${hideN} 項｜新增裝飾 ${addN} 件｜${sched}`;
  const list = r.bad.map(x => '⛔ ' + x).concat(r.warn.map(x => '⚠️ ' + x)).join('<br>');
  const go = () => { closeModal(); const live = { id: t.id }; if (t.sched && t.sched.s) live.s = t.sched.s; if (t.sched && t.sched.e) live.e = t.sched.e;
    tPublish(tDocMake(live), `🚀「${t.name}」已一鍵套用`); };
  modal(`<h2>🚀 套用「${tEsc(t.name)}」？</h2><p class="mnote"><b>變更摘要：</b>${sum}</p>${list ? `<p class="mnote">${list}</p>` : ''}<div class="row center"><button class="btn" id="tcNo">先不要</button><button class="btn main" id="tcYes">一鍵套用</button></div>`);
  $('#tcNo').onclick = closeModal; $('#tcYes').onclick = go;
}
async function tPubOff() { tPublish(tDocMake(null), '⏹ 已恢復平日外觀'); }
async function tPubBack() { const p = tPubDoc().prev; if (!p) return toast('沒有上一版了'); const doc = { v: 1, ver: (tPubDoc().ver || 0) + 1, ts: Date.now(), themes: p.themes || [], live: p.live || null }; await tPublish(doc, '↩ 已回到上一個發布版本'); }
function tExportThemes() { // 下載 data/themes.js（放進專案 data/ 後全班裝置都讀得到）
  const doc = tPubDoc(); const js = 'window.MF_THEMES=' + JSON.stringify(doc) + ';\n';
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([js], { type: 'text/javascript' })); a.download = 'themes.js'; a.click();
  toast('⬇️ 已下載 themes.js——放進 data/ 資料夾就完成離線發布');
}
