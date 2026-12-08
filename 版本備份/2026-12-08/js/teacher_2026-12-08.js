'use strict';
/* ================= 老師專區 =================
 * 多老師帳號登入（管理員＝帳號「管理員」＋老師密碼）、全班學習紀錄總表、個人明細與弱點分析、老師帳號管理。
 * 後端：cloud/leaderboard.gs 的 tlogin / tstudents / tstu / tlist / tmake / treset / tdrop / tlogout。
 * 學生資料本來就會自動同步到雲端（save.json），這裡只是讀出來整理給老師看。 */

/* 老師專區圖示：黑板＋老師（不用 👩‍🏫 emoji，小尺寸渲染醜） */
const TCH_IC = '<svg class="tchic" viewBox="0 0 48 44" aria-hidden="true"><rect x="4" y="5" width="30" height="22" rx="4" fill="#5aa86e" stroke="#7a5230" stroke-width="3.4"/><path d="M10 12h12M10 17h8" stroke="#eaf7ee" stroke-width="2.6" stroke-linecap="round"/><path d="M11 27v9M27 27v9" stroke="#7a5230" stroke-width="3.4" stroke-linecap="round"/><circle cx="39.5" cy="14" r="5.4" fill="#ffd9a8" stroke="#c98d46" stroke-width="2.6"/><path d="M33.5 33c0-4.6 2.6-7.5 6-7.5s6 2.9 6 7.5z" fill="#e0704f" stroke="#a8492f" stroke-width="2.4"/><path d="M34 23 24 16" stroke="#c9a24e" stroke-width="2.6" stroke-linecap="round"/></svg>';
let TCH_PW = '';          // 登入時的密碼只放記憶體，用來自動解開檢測區自己的密碼閘（重整後要重打一次）
const TCH = {
  get() { try { return JSON.parse(localStorage.getItem('mfv-teach') || 'null') || {}; } catch (e) { return {}; } },
  set(v) { try { v ? localStorage.setItem('mfv-teach', JSON.stringify(v)) : localStorage.removeItem('mfv-teach'); } catch (e) {} },
  async call(action, data = {}) {
    if (!gasUrl()) return { ok: false, err: 'nourl' };
    const j = await gasSend(Object.assign({ action: action, tok: TCH.get().tok }, data));
    return j || { ok: false, err: 'net' };
  }
};
const tEsc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const tAgo = t => { if (!t) return '還沒同步過'; const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? '剛剛' : m < 60 ? m + ' 分鐘前' : m < 1440 ? Math.floor(m / 60) + ' 小時前' : Math.floor(m / 1440) + ' 天前'; };
const tDay = t => t ? new Date(t).toLocaleString('zh-TW', { timeZone: 'Asia/Taipei', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
const tErr = j => !j ? '⚠️ 連不上雲端。' : ({ nourl: '⚠️ 還沒設定雲端服務網址。', net: '⚠️ 連不上雲端，請檢查網路。', nokey: '⚠️ 雲端還沒設定老師密碼，請更新 Apps Script。', locked: '⚠️ 密碼錯太多次，鎖定 10 分鐘。', login: '⚠️ 登入逾時，請重新登入。', admin: '⚠️ 這個功能只有管理員能用。', badid: '⚠️ 資料格式不對。', 'bad action': '⚠️ 雲端程式還是舊版，請更新 Apps Script。' }[j.err]) || ('⚠️ ' + (j.msg || j.err || '錯誤'));
const tLvName = k => (typeof AREAS !== 'undefined' && AREAS[k] && AREAS[k].name) || String(k).replace(/^bank:/, '');
const tBack = () => { if (ST && ST.avatar) closeModal(); else lbLogin(1); };

/* ---------- 登入 ---------- */
async function teacherZone() {
  if (TCH.get().tok) return tHome('list');
  /* 已通過檢測區教師密碼（FM_TPW）→ 直接用管理員身分登入，不用重打 */
  if (typeof FM_TEACH !== 'undefined' && FM_TEACH && typeof FM_TPW !== 'undefined' && FM_TPW) {
    const j = await TCH.call('tlogin', { acc: 'admin', pw: FM_TPW });
    if (j.ok && j.tok) { TCH.set({ tok: j.tok, acc: j.acc, name: j.name, admin: j.admin }); TCH_PW = FM_TPW; return tHome('list'); }
  }
  tLoginForm();
}
function tLoginForm(msg = '') {
  modal(`<h2>${TCH_IC} 老師專區</h2><p class="mnote">登入後可以看到全班學生的學習紀錄（資料來自學生自動上傳的雲端存檔）。<b>管理員</b>請輸入「管理員」＋老師密碼，或已設為管理員的帳號；其他老師輸入管理員建立的帳號密碼。</p>
    <div class="lgform"><div class="lgfld"><span>帳號</span><input id="tAcc" autocomplete="username" placeholder="管理員 或 老師帳號"></div>
    <div class="lgfld"><span>密碼</span><input id="tPw" type="password" autocomplete="current-password"></div></div>
    <div class="mnote center" id="tMsg">${msg}</div>
    <div class="row center"><button class="btn main" id="tGo">登入</button><button class="btn" id="tBack">返回</button></div>`);
  $('#tBack').onclick = () => { sfx('tap'); tBack(); };
  const go = async () => {
    const acc = $('#tAcc').value.trim(), pw = $('#tPw').value;
    if (!acc || !pw) { $('#tMsg').textContent = '請輸入帳號和密碼。'; return; }
    $('#tMsg').textContent = '登入中…';
    const j = await TCH.call('tlogin', { acc: acc, pw: pw });
    if (j.ok && j.tok) { TCH.set({ tok: j.tok, acc: j.acc, name: j.name, admin: j.admin }); TCH_PW = pw; sfx('ok'); tHome('list'); }
    else { sfx('bad'); $('#tMsg').innerHTML = j.err === 'pw' ? '⚠️ 帳號或密碼不對。<br><small>還沒有帳號？先用「管理員」＋老師密碼登入，到「老師帳號」分頁建立。</small>' : tErr(j); }
  };
  $('#tGo').onclick = go;
  $('#tAcc').onkeydown = e => { if (e.key === 'Enter') $('#tPw').focus(); };
  $('#tPw').onkeydown = e => { if (e.key === 'Enter') go(); };
  setTimeout(() => { try { $('#tAcc').focus(); } catch (e) {} }, 60);
}

/* ---------- 主畫面 ---------- */
async function tHome(tab = 'list') {
  const me = TCH.get(); if (!me.tok) return tLoginForm();
  modal(`<h2>${TCH_IC} 老師專區</h2><p class="mnote">${tEsc(me.name || me.acc)} 老師${me.admin ? '（管理員）' : ''}，您好！</p>
    <div class="tabs"><button class="tab ${tab === 'list' ? 'on' : ''}" id="tTabL">📋 全班總表</button><button class="tab ${tab === 'exam' ? 'on' : ''}" id="tTabX">📝 檢測</button>${me.admin ? `<button class="tab ${tab === 'acc' ? 'on' : ''}" id="tTabA">👥 老師帳號</button>` : ''}</div>
    <div id="tPanel"><p class="mnote">讀取中…</p></div>
    ${me.admin && typeof mbPreviewGo === 'function' ? `<div class="mbpv"><span>🌙 活動預覽</span><input id="tMbPv" placeholder="輸入預覽口令後按 Enter" enterkeyhint="go" autocomplete="off"><small id="tMbPvMsg"></small></div>` : ''}
    <div class="row center"><button class="btn sm" id="tRe">🔄 重新整理</button><button class="btn sm" id="tOut">🚪 登出</button><button class="btn sm" id="tBack">返回</button></div>`, 'wide fmm');
  $('#tTabL').onclick = () => { sfx('tap'); tHome('list'); };
  $('#tTabX').onclick = () => { sfx('tap'); tHome('exam'); };
  if ($('#tTabA')) $('#tTabA').onclick = () => { sfx('tap'); tHome('acc'); };
  if ($('#tMbPv')) $('#tMbPv').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); mbPreviewGo($('#tMbPv').value.trim(), $('#tMbPvMsg')); } };
  $('#tRe').onclick = () => { sfx('tap'); tHome(tab); };
  $('#tBack').onclick = () => { sfx('tap'); tBack(); };
  $('#tOut').onclick = async () => { await TCH.call('tlogout'); TCH.set(null); TCH_PW = ''; toast('已登出老師專區'); tBack(); };
  if (tab === 'acc') return tAccPanel();
  if (tab === 'exam') return tExamPanel();
  const j = await TCH.call('tstudents');
  const p = $('#tPanel'); if (!p || !p.isConnected) return;
  if (!j.ok) { p.innerHTML = `<p class="mnote">${tErr(j)}</p>`; if (j.err === 'login') TCH.set(null); return; }
  if (j.admin !== undefined && j.admin !== me.admin) { me.admin = j.admin; TCH.set(me); return tHome(tab); }
  p.innerHTML = `<p class="mnote">共 ${j.total} 位學生，依最後上線排序。點學生可以看詳細學習紀錄。</p>
    ${me.admin && j.rows.length ? `<div class="row wrap"><label><input type="checkbox" id="tSelAll"> 全選</label><button class="btn sm tdel" id="tSelDel" disabled>🗑️ 刪除勾選的學生</button><small class="dim">刪除會清掉雲端存檔、排行榜、金鑰與帳號綁定，無法復原。</small></div><div class="mnote" id="tSelBox"></div>` : ''}
    ${j.rows.map(r => `<article class="excard trow" data-tstu="${r.u}">
      <div>${me.admin ? `<input type="checkbox" class="tsel" value="${tEsc(r.u)}"> ` : ''}<b>${tEsc(r.n)}</b> <small class="dim">${String(r.u).slice(-6)}</small>${r.code ? ' <span title="已領取森林金鑰">🔑</span>' : ''}${r.a ? ' ' + tEsc(r.a) : ''}</div>
      <span>${r.g ? 'G' + r.g + '・' : ''}Lv.${advLv(r.x)}・${r.x} XP｜⭐ ${r.s == null ? '—' : r.s}｜🏅 ${r.b == null ? '—' : r.b}｜過關 ${r.c == null ? '—' : r.c}</span>
      <small>最後同步：${tAgo(r.t)}</small></article>`).join('') || '<p class="dim">還沒有學生同步資料。學生打開遊戲並連上網路後，就會出現在這裡。</p>'}`;
  p.querySelectorAll('[data-tstu]').forEach(el => el.onclick = () => { sfx('tap'); tStu(el.dataset.tstu); });
  if (me.admin && p.querySelector('#tSelAll')) {
    const sync = () => { const all = p.querySelectorAll('.tsel'), on = p.querySelectorAll('.tsel:checked');
      p.querySelector('#tSelAll').checked = on.length > 0 && on.length === all.length;
      p.querySelector('#tSelDel').disabled = !on.length; };
    p.querySelector('#tSelAll').onclick = e => { p.querySelectorAll('.tsel').forEach(c => c.checked = e.target.checked); sync(); };
    p.querySelectorAll('.tsel').forEach(c => { c.onclick = e => e.stopPropagation(); c.onchange = sync; });
    p.querySelector('#tSelDel').onclick = () => {
      const us = Array.from(p.querySelectorAll('.tsel:checked')).map(c => c.value); if (!us.length) return;
      const names = us.map(u => { const el = p.querySelector(`[data-tstu="${u}"] b`); return el ? el.textContent : u; });
      const box = p.querySelector('#tSelBox');
      box.innerHTML = `⚠️ 確定刪除 ${us.length} 位學生？（${tEsc(names.slice(0, 8).join('、'))}${names.length > 8 ? ` 等 ${names.length} 位` : ''}）雲端存檔、排行榜、金鑰、帳號綁定都會一併刪除，<b>無法復原</b>。<button class="btn sm tdel" id="tSelYes">確定刪除</button> <button class="btn sm" id="tSelNo">取消</button>`;
      box.querySelector('#tSelNo').onclick = () => { box.innerHTML = ''; };
      box.querySelector('#tSelYes').onclick = async ev => {
        ev.target.disabled = true; ev.target.textContent = '刪除中…';
        const r = await TCH.call('tdelstu', { us });
        if (r.ok) { toast(`🗑️ 已刪除 ${(r.removed || []).length || 1} 位學生`); tHome('list'); }
        else box.innerHTML = tErr(r);
      };
    };
  }
}

/* ---------- 檢測：出卷、派卷、批改、看學生作答（檢測區的老師功能併進來） ---------- */
/* 登入老師專區後不用再打密碼：用老師 token 向雲端換檢測區密碼（舊版後端沒有 tkey 就退回原本的密碼閘） */
let TCH_K = '';
async function tchKey() {
  if (TCH_K) return TCH_K;
  const j = await TCH.call('tkey');
  return j && j.ok && j.k ? (TCH_K = j.k) : '';
}
function tExamPanel() {
  const p = $('#tPanel'); if (!p) return;
  const game = typeof openExam === 'function' || typeof loadMod === 'function';
  p.innerHTML = `<p class="mnote">出卷、派卷、批改、看學生作答，都在這裡。登入老師專區後直接點就能用，不用再打密碼。</p><div class="hubg">
    <button class="hubc formal" id="txFm"><b>🦉 正式檢測・教師管理</b><span>建立檢測卷、發布、雲端派卷<br>看學生作答、批改評語</span></button>
    <button class="hubc" id="txAdv"><b>🗺️ 冒險檢測・教師分頁</b><span>指派檢測任務、派送補強練習<br>逐題看每位學生的作答</span></button></div>
    ${game ? '' : '<p class="mnote">📱 這個頁面只能看學習紀錄，檢測功能請在遊戲裡開啟老師專區。</p>'}`;
  $('#txFm').onclick = async () => {
    sfx('ok');
    if (typeof fmOpen !== 'function' && typeof loadMod === 'function') { toast('🦉 檢測學院開門中…'); try { await loadMod('exam-formal'); } catch (e) { return toast('網路不穩，請再點一次'); } }
    if (typeof fmOpen !== 'function') return toast('請在遊戲中開啟');
    if (!FM_TEACH) { const k = await tchKey(); if (k) { FM_TEACH = true; FM_TPW = k; } }
    fmOpen('tch');
  };
  $('#txAdv').onclick = async () => {
    sfx('ok');
    if (typeof openExam !== 'function') return toast('請在遊戲中開啟');
    const k = await tchKey(); if (k) { try { sessionStorage.setItem('mfv-tkey', k); } catch (e) {} try { EXT_KEY = k; } catch (e) {} }
    openExam('tch');
  };
}

/* ---------- 個人明細 ---------- */
async function tStu(u) {
  modal(`<h2>📖 學生學習紀錄</h2><div id="tPanel"><p class="mnote">讀取中…</p></div>
    <div class="row center"><button class="btn sm" id="tBack">⬅ 回全班總表</button>${TCH.get().admin ? ' <button class="btn sm" id="tRen">✏️ 改名</button> <button class="btn sm tdel" id="tDel">🗑️ 刪除學生</button>' : ''}</div>
    <div class="mnote" id="tDelBox"></div>`, 'wide fmm');
  $('#tBack').onclick = () => { sfx('tap'); tHome('list'); };
  const j = await TCH.call('tstu', { u: u });
  const p = $('#tPanel'); if (!p || !p.isConnected) return;
  if (!j.ok) { p.innerHTML = `<p class="mnote">${tErr(j)}</p>`; return; }
  p.innerHTML = tStuHtml(j);
  tSubLoad(u);
  const db = $('#tDelBox');
  if ($('#tRen') && db) $('#tRen').onclick = () => {
    db.innerHTML = `✏️ 修改「${tEsc(j.n || u)}」的名稱：<input id="tRenName" maxlength="12" value="${tEsc(j.n || '')}" style="width:140px"> <button class="btn sm main" id="tRenYes">確定</button> <button class="btn sm" id="tRenNo">取消</button>`;
    $('#tRenNo').onclick = () => { db.innerHTML = ''; };
    $('#tRenYes').onclick = async ev => { const name = $('#tRenName').value.trim(); if (!name) return toast('請輸入名稱');
      ev.target.disabled = true; ev.target.textContent = '修改中…';
      const r = await TCH.call('trenstu', { u: u, name: name });
      if (r.ok) { toast(`✏️ 已把「${tEsc(j.n || u)}」改名為「${tEsc(name)}」`); tStu(u); }
      else { ev.target.disabled = false; ev.target.textContent = '確定'; db.innerHTML = tErr(r); } };
  };
  if ($('#tDel') && db) $('#tDel').onclick = () => {
    db.innerHTML = `⚠️ 確定刪除「${tEsc(j.n || u)}」？雲端存檔、排行榜、金鑰、帳號綁定都會一併刪除，<b>無法復原</b>。（學生若繼續玩，下次同步會重建一筆全新資料。） <button class="btn sm tdel" id="tDelYes">確定刪除</button> <button class="btn sm" id="tDelNo">取消</button>`;
    $('#tDelNo').onclick = () => { db.innerHTML = ''; };
    $('#tDelYes').onclick = async ev => {
      ev.target.disabled = true; ev.target.textContent = '刪除中…';
      const r = await TCH.call('tdelstu', { u: u });
      if (r.ok) { toast(`🗑️ 已刪除 ${r.n || j.n || u}`); tHome('list'); }
      else { db.innerHTML = tErr(r); }
    };
  };
}
/* 弱點分析：還沒過關的關卡、提示/重試很多的關卡、非數正確率低的單元 */
function tWeak(d) {
  const out = [], rec = d.rec || {}, best = d.best || {};
  Object.keys(rec).forEach(k => {
    if (/^bank:nm/.test(k)) return;
    const r = rec[k] || {}, help = (r.retry || 0) + (r.hint || 0) + (r.shown || 0);
    if (!(best[k] > 0) && (r.plays || 0) >= 2) out.push(`${tLvName(k)}：玩了 ${r.plays} 次還沒過關`);
    else if (help >= 3 && help > (r.self || 0) * 2) out.push(`${tLvName(k)}：重試／提示／看解答共 ${help} 次`);
  });
  const sum = (d.nonMath && d.nonMath.sum) || {};
  Object.keys(sum).forEach(k => { const x = sum[k]; if (x && x.acc != null && x.acc < 60) out.push(`非數單元 ${String(k).replace(/^nmu_/, '')}：正確率只有 ${x.acc}%`); });
  return out.slice(0, 12);
}
/* 名稱解析：bank:xxx → 題庫標題；md 徽章 id → 徽章名稱 */
const tBankName = k => { const id = String(k).replace(/^bank:/, ''); const B = typeof BANK_BY === 'object' && BANK_BY[id]; return (B && (B.title || B.name)) || id; };
const tKeyName = k => /^bank:/.test(k) ? tBankName(k) : tLvName(k);
const tMdName = id => { const M = (typeof MCAT === 'object' && MCAT[id]) || (typeof ZCAT === 'object' && ZCAT[+String(id).slice(1)]); return M ? M.name : id; };
const tPct = v => v == null ? '—' : Math.round(v) + '%';
/* 單筆檢測展開：弱觀念＋全部題目明細（學生答 vs 正解，錯題標紅） */
function tExDet(h) {
  const items = h.items || [], badN = items.filter(x => !x.ok).length;
  const tot = h.total || h.n || '—', pass = h.pass != null && h.score != null;
  return `<details class="tex"><summary>${tEsc(h.title || '檢測')}${h.paper ? ' ' + tEsc(h.paper) + ' 卷' : ''}　<b>${h.score != null ? h.score + '／' + tot : '—'}</b>${pass ? (h.score >= h.pass ? ' <span class="tok">達標</span>' : ' <span class="tbad">未達標</span>') : ''}　<small class="dim">${tEsc(h.date || (h.t ? tDay(h.t) : ''))}</small></summary>
    ${h.weak && h.weak.length ? `<p class="mnote">⚠️ 不熟觀念：${h.weak.map(tEsc).join('、')}</p>` : ''}
    ${h.good && h.good.length ? `<p class="mnote dim">✅ 已熟觀念：${h.good.map(tEsc).join('、')}</p>` : ''}
    ${items.length ? `<table class="ttab"><tr><th></th><th>題目</th><th>學生答</th><th>正解</th></tr>${items.map(x => `<tr${x.ok ? '' : ' class="twarn"'}><td>${x.ok ? '⭕' : '❌'}</td><td>${tEsc(x.t)}${x.ex ? `<br><small class="dim">${tEsc(x.ex)}</small>` : ''}</td><td>${tEsc(x.g)}</td><td>${tEsc(x.r)}</td></tr>`).join('')}</table><p class="dim">${badN ? `共 ${items.length} 題，錯 ${badN} 題（紅底）。` : `共 ${items.length} 題，全對！`}</p>` : '<p class="dim">沒有題目明細。</p>'}
  </details>`;
}
/* ---------- 雲端考卷：老師專區直接看，不用翻雲端資料夾 ---------- */
const T_SUBZH = { submitted: '📮 已交卷，待批改', returned: '🔁 退回訂正', resubmitted: '📮 已訂正，待檢查', done: '✅ 批改完成' };
const tAns = a => a == null || a === '' ? '（沒作答）' : Array.isArray(a) ? a.join(', ') : typeof a === 'object' ? JSON.stringify(a).slice(0, 60) : String(a);
async function tSubLoad(u) {
  const box = $('#tSubs'); if (!box) return;
  const j = await TCH.call('tsubs', { u });
  if (!box.isConnected) return;
  if (!j.ok) { box.innerHTML = ''; return; }
  box.innerHTML = (j.subs || []).map(s => `<article class="excard trow" data-tsub="${tEsc(s.sid)}" data-f="${tEsc(s.folder || '')}">
    <div><b>${tEsc(s.title)}</b></div>
    <span>${T_SUBZH[s.status] || tEsc(s.status)}｜${s.score != null ? `<b>${s.score}／${s.total} 分</b>` : '待批改'}${s.rounds > 1 ? `｜訂正 ${s.rounds - 1} 次` : ''}</span>
    <small>${tDay(s.upd)}</small></article>`).join('') || '<p class="dim">還沒有雲端考卷作答。</p>';
  box.querySelectorAll('[data-tsub]').forEach(el => el.onclick = () => { sfx('tap'); tSubView(el.dataset.tsub, el.dataset.f); });
}
async function tSubView(sid, folder) {
  const box = $('#tSubBox'); if (!box) return;
  box.innerHTML = '<p class="dim">⏳ 讀取考卷中…</p>';
  const j = await TCH.call('tsub', { sid });
  if (!box.isConnected) return;
  if (!j.ok) { box.innerHTML = `<p class="mnote">${tErr(j)}</p>`; return; }
  const sub = j.sub || {}, ex = j.exam || {}, rv = (sub.reviews || []).slice(-1)[0] || {}, round = (sub.rounds || []).slice(-1)[0] || {};
  const head = `<p class="mnote"><b>${tEsc(ex.title || sub.title)}</b>｜${T_SUBZH[sub.status] || tEsc(sub.status)}｜${sub.score != null ? `得分 <b>${sub.score}／${sub.total}</b>` : '待批改'}｜作答 ${(sub.rounds || []).length} 次｜批改 ${(sub.reviews || []).length} 次${(round.ink) ? '｜有手寫筆跡' : ''}${(j.folder || folder) ? ` <a class="btn sm" href="${tEsc(j.folder || folder)}" target="_blank" rel="noopener">📁 雲端資料夾</a>` : ''}</p>
    ${rv.tcomment ? `<p class="mnote">🦉 老師評語：${tEsc(rv.tcomment)}</p>` : ''}`;
  if ((sub.kind || ex.kind) === 'pages' || !(ex.items || []).length) {
    box.innerHTML = head + `<p class="mnote">📄 卷面書寫（${ex.pages || '—'} 頁）——手寫內容存在雲端資料夾，點上方「雲端資料夾」查看。</p>`;
    return;
  }
  const ans = round.answers || [], pts = rv.pts || [], cm = rv.comments || [];
  box.innerHTML = head + `<table class="ttab"><tr><th>題目</th><th>學生答</th><th>正解</th><th>得分</th></tr>${ex.items.map((it, i) => {
    const p = pts[i], full = p != null && p >= (+it.points || 0);
    return `<tr class="${p == null || full ? '' : 'twarn'}"><td>第 ${tEsc(it.no)} 題　${tEsc(String(it.text || '').replace(/<[^>]+>/g, '').slice(0, 60))}${it.concept ? `<br><small class="dim">${tEsc(it.concept)}</small>` : ''}</td><td>${tEsc(tAns(ans[i]))}</td><td>${tEsc(String(it.answer == null ? '' : it.answer))}</td><td>${p == null ? '待批' : p + '／' + it.points}${cm && cm[i] ? `<br><small>🦉 ${tEsc(cm[i])}</small>` : ''}</td></tr>`; }).join('')}</table>`;
}
function tStuHtml(j) {
  const d = j.data || {}, best = d.best || {}, rec = d.rec || {};
  const lvK = Object.keys(best).filter(k => !/^bank:nm/.test(k));
  const stars = lvK.reduce((a, k) => a + Math.min(3, +best[k] || 0), 0), clears = lvK.filter(k => (best[k] || 0) > 0).length;
  const triedK = Object.keys(rec).filter(k => !/^bank:nm/.test(k));
  const lvRows = triedK.concat(lvK.filter(k => triedK.indexOf(k) < 0)).map(k => {
    const r = rec[k] || {}, help = (r.retry || 0) + (r.hint || 0) + (r.shown || 0);
    return `<tr${!(best[k] > 0) && (r.plays || 0) ? ' class="twarn"' : ''}><td>${tEsc(tKeyName(k))}</td><td>${'★'.repeat(Math.min(3, +best[k] || 0)) || '—'}</td><td>${r.plays || 0}</td><td>${r.self || 0}</td><td>${r.retry || 0}</td><td>${r.hint || 0}</td><td>${r.shown || 0}</td></tr>`;
  }).join('');
  /* 今日狀態：今日任務＋進行中的題目 */
  const dl = d.daily || {}, dlIds = dl.ids || [], dlDone = dl.done || [];
  const resume = Object.entries(d.resume || {}).filter(([k, v]) => v && v.qs && v.i < v.qs.length);
  /* 每週：本週玩過的關卡明細 */
  const w = d.weekly || {}, lw = d.lastWeek || {}, wlv = Object.keys(w.lv || {});
  const wlvRows = wlv.map(k => { const x = w.lv[k] || {}; return { k, m: x.m || 0, t: x.t || 0 }; }).sort((a, b) => b.t - a.t);
  /* 非數 */
  const s = d.nonMath || {}, B = s.badges || {}, tiers = [0, 0, 0, 0, 0];
  Object.keys(B).forEach(k => { const b = B[k]; if (b) tiers[Math.min(4, +b.tier || 0)]++; });
  const sum = s.sum || {}, nmRows = Object.keys(sum).map(k => ({ k: k, x: sum[k] })).filter(o => o.x && o.x.acc != null).sort((a, b) => a.x.acc - b.x.acc)
    .map(o => `<tr${o.x.acc < 60 ? ' class="twarn"' : ''}><td>${tEsc(String(o.k).replace(/^nmu_/, ''))}</td><td>${o.x.acc}%</td><td>${o.x.rc == null ? '—' : o.x.rc + '%'}</td><td>${o.x.adv || 0}%</td><td>${'★'.repeat(Math.min(3, +o.x.tier || 0)) || '—'}</td><td class="dim">${(s.done && (s.done[o.k] || s.done[String(o.k).replace(/^nmu_/, '')])) ? tDay(s.done[o.k] || s.done[String(o.k).replace(/^nmu_/, '')]) : '—'}</td></tr>`).join('');
  const TIER = ['', '普通', '稀有', '史詩', '傳奇'];
  const nmBadgeRows = Object.values(B).filter(b => b && b.n).sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 8)
    .map(b => `<p class="mnote">🏅 ${tEsc(b.unit || b.n)} <small>${TIER[b.tier || 1] || ''}・${tDay(b.at)}</small></p>`).join('');
  const wqN = Object.keys(s.wq || {}).length;
  const nmAcc = Object.entries(s.acc || {}).filter(([k, v]) => v > 0).map(([k, v]) => `${tEsc(tBankName(k))} ${Math.round(v)}%`).join('・');
  const NMLOG = { reward: '領徽章獎勵', unlock: '解鎖', series: '系列收藏獎勵' };
  const nmLog = (s.log || []).slice(-5).reverse().map(x => `<p class="mnote"><small class="dim">${tDay(x.t)}</small>・${NMLOG[x.a] || tEsc(x.a)}${x.b ? ' ' + tEsc(String((B[x.b] || {}).n || x.b)) : ''}${x.tier ? '（' + (TIER[x.tier] || x.tier) + '）' : ''}${x.k ? ' ' + tEsc(x.k) : ''}</p>`).join('');
  /* 森林里程碑徽章（含獲得日期） */
  const mdRows = Object.entries(d.md || {}).sort((a, b) => (b[1] || 0) - (a[1] || 0)).slice(0, 12)
    .map(([id, t]) => `<p class="mnote">🎖️ ${tEsc(tMdName(id))} <small class="dim">${tDay(t)}</small></p>`).join('');
  /* 簽到近況 */
  const sign = d.sign || {}, sDays = (sign.days || []).slice(-8);
  /* 檢測：展開逐題 */
  const hist = ((d.exam || {}).hist || []).slice(-8).reverse();
  /* 農場與道具 */
  const F = d.farm || {}, barnN = Object.values(F.barn || {}).reduce((a, b) => a + (+b || 0), 0);
  const crystals = (d.items || {}).crystal || 0, fertN = (d.items || {}).fert || 0;
  /* 操作 */
  const ops = (j.ops || []).slice(-12).reverse();
  const weak = tWeak(d);
  const led = j.led || {};
  const opZh = o => (o.k === 'xp' ? '⭐ 經驗' : o.k === 'coin' ? '🍃 葉子' : o.k === 'item' ? '🎒 道具' : o.k) + (o.v ? ' ' + (o.v > 0 ? '+' : '') + o.v : '') + (o.key ? '・' + tEsc(String(o.key).replace(/^bank:/, '').slice(0, 30)) : '');
  return `
    <div class="excard"><div><b>${tEsc(d.name || j.n)}</b> <small class="dim">${String(j.u).slice(-6)}</small>${j.acc ? ' � ' + tEsc(j.acc) : ''}${d.nameLocked > 1 ? ' <small class="dim">改名 ' + (d.nameLocked - 1) + ' 次</small>' : ''}</div>
      <span>${d.grade ? 'G' + d.grade + '・' : ''}Lv.${advLv(d.xp || 0)}・${d.xp || 0} XP｜🍃 ${d.leaves || 0}｜⭐ ${stars}｜過關 ${clears}｜徽章 ${Object.keys(d.md || {}).length + Object.keys(d.badges || {}).length + Object.keys(B).length}</span>
      <span>🔑 森林金鑰：<b>${tEsc(j.code || '還沒領取')}</b>${led.xp ? `｜累計獲得 ${led.xp} XP・${led.coin || 0} 葉子` : ''}</span>
      <small>存檔版本 ${j.ver}・最後同步 ${j.updatedAt ? tDay(Date.parse(j.updatedAt)) : '—'}</small></div>
    ${weak.length ? `<div class="tweak"><b>⚠️ 可能需要加強</b><ul>${weak.map(x => `<li>${tEsc(x)}</li>`).join('')}</ul></div>` : '<p class="mnote">✅ 目前沒有明顯卡關的地方。</p>'}
    <h3>📌 今日狀態</h3>
    <p class="mnote">${dlIds.length ? `今日任務 ${dlDone.length}/${dlIds.length}：${dlIds.map(id => `${dlDone.indexOf(id) >= 0 ? '✅' : '⬜'} ${tEsc(AREAS[id] ? tLvName(id) : tBankName(id))}`).join('・')}${dl.allDone ? '（全部完成！' + (dl.streak ? '連續 ' + (dl.streak + 1) + ' 天' : '') + '）' : ''}` : '今日任務還沒產生（學生今天還沒打開遊戲）'}${resume.length ? `<br>▶️ 進行中：${resume.map(([k, v]) => `${tEsc(tBankName(k))} 第 ${v.i + 1}/${v.qs.length} 題`).join('・')}` : ''}</p>
    <h3>🗺️ 關卡與作答（${triedK.length} 關玩過）</h3>
    ${lvRows ? `<table class="ttab"><tr><th>關卡</th><th>星數</th><th>次數</th><th>自己完成</th><th>重試</th><th>提示</th><th>看解答</th></tr>${lvRows}</table>` : '<p class="dim">還沒有關卡紀錄。</p>'}
    <h3>📅 每週闖關</h3>
    ${w.wk ? `<p class="mnote">本週（${tEsc(w.wk)}）：挑戰 ${wlv.length} 關${lw.wk ? `｜上週（${tEsc(lw.wk)}）：闖關 ${lw.prog || 0}、星星 ${lw.sum || 0}` : ''}</p>
      ${wlvRows.length ? `<p class="mnote small dim">本週玩過：${wlvRows.map(x => `${tEsc(tKeyName(x.k))}（過 ${x.m}／試 ${x.t}）`).join('・')}</p>` : ''}` : '<p class="dim">本週還沒有闖關紀錄。</p>'}
    <h3>🏝️ 非數探索島</h3>
    ${Object.keys(B).length || Object.keys(sum).length || wqN ? `<p class="mnote">徽章 ${Object.keys(B).length} 個（普通 ${tiers[1]}・稀有 ${tiers[2]}・史詩 ${tiers[3]}・傳奇 ${tiers[4]}）・完成單元 ${Object.keys(s.done || {}).length}${wqN ? `・<b>錯題待回訪 ${wqN} 題</b>` : ''}${nmAcc ? `・挑戰成績：${nmAcc}` : ''}</p>
      ${nmRows ? `<table class="ttab"><tr><th>單元</th><th>正確率</th><th>認證</th><th>進階</th><th>徽章</th><th>完成日</th></tr>${nmRows}</table>` : '<p class="dim">還沒有單元成績。</p>'}
      ${nmBadgeRows ? `<h4>最近獲得徽章</h4>${nmBadgeRows}` : ''}
      ${nmLog ? `<h4>最近活動</h4>${nmLog}` : ''}` : '<p class="dim">還沒有非數探索紀錄。</p>'}
    <h3>🎖️ 森林徽章（里程碑）</h3>
    ${mdRows || '<p class="dim">還沒拿到森林徽章。</p>'}
    <h3>📅 簽到</h3>
    <p class="mnote">${sign.total ? `累計 ${sign.total} 天・連續 ${sign.streak || 0} 天・最後 ${tEsc(sign.last || '')}` : '還沒簽到過。'}${sDays.length ? `<br><small class="dim">最近：${sDays.map(d2 => tEsc(String(d2).slice(5))).join('・')}</small>` : ''}</p>
    <h3>📝 檢測歷史（點開看所有題目）</h3>
    ${hist.length ? hist.map(tExDet).join('') : '<p class="dim">還沒有檢測紀錄。</p>'}
    <h3>☁️ 雲端考卷</h3>
    <div id="tSubs"><p class="dim">讀取中…</p></div>
    <div id="tSubBox"></div>
    <h3>🌻 農場與道具</h3>
    <p class="mnote">${F.harvests ? `採收 ${F.harvests} 次・農場經驗 ${F.xp || 0}・倉庫作物 ${barnN} 份` : '還沒種過田'}${crystals || fertN ? `｜道具：💎 水晶 ${crystals}・✨ 肥料 ${fertN}` : ''}${Object.keys(d.owned || {}).length ? `｜家具 ${Object.keys(d.owned).length} 件` : ''}</p>
    <h3>🕘 最近操作</h3>
    ${ops.length ? ops.map(o => `<p class="mnote"><small class="dim">${tDay(o.t)}</small>・${opZh(o)}${o.res && o.res !== 'ok' ? '（' + tEsc(o.res) + '）' : ''}</p>`).join('') : '<p class="dim">還沒有操作紀錄。</p>'}`;
}

/* ---------- 管理員：老師帳號 ---------- */
async function tAccPanel() {
  const p = $('#tPanel'); if (!p || !p.isConnected) return;
  p.innerHTML = `<h3>➕ 新增老師帳號</h3>
    <div class="lgform"><div class="lgfld"><span>老師姓名</span><input id="taName" placeholder="例：王老師" maxlength="12"></div>
    <div class="lgfld"><span>帳號</span><input id="taAcc" placeholder="英文小寫或數字，3-20 字" maxlength="20" autocomplete="off"></div>
    <div class="lgfld"><span>密碼</span><input id="taPw" placeholder="至少 6 碼" maxlength="40" autocomplete="off"></div>
    <div class="lgfld"><span></span><label style="font-size:15px"><input type="checkbox" id="taAdm"> ⭐ 設為管理員（也能新增、停用其他老師帳號）</label></div></div>
    <div class="mnote center" id="taMsg"></div>
    <div class="row center"><button class="btn main" id="taAdd">➕ 新增帳號</button></div>
    <h3>👥 現有老師帳號</h3><div id="taList"><p class="mnote">讀取中…</p></div>
    <p class="mnote small">帳號格式：英文小寫、數字、底線，3-20 字。「管理員」帳號請用老師密碼登入，不能停用。⭐管理員帳號和老師密碼一樣可以管理帳號。</p>`;
  const reload = async () => {
    const j = await TCH.call('tlist'), L = $('#taList'); if (!L || !L.isConnected) return;
    if (!j.ok) { L.innerHTML = `<p class="mnote">${tErr(j)}</p>`; return; }
    L.innerHTML = j.rows.map(r => `<article class="excard"><div><b>${tEsc(r.name || r.acc)}</b> <small class="dim">${tEsc(r.acc)}</small>${r.admin ? ' <span class="tadm">⭐管理員</span>' : ''}${r.off ? ' <span class="toff">已停用</span>' : ''}</div>
      <small>建立 ${tDay(r.ct)}・最後登入 ${r.last ? tAgo(r.last) : '還沒登入過'}</small>
      <div class="row wrap"><button class="btn sm" data-trn="${tEsc(r.acc)}" data-nm="${tEsc(r.name || r.acc)}">✏️ 改名</button><button class="btn sm" data-tre="${tEsc(r.acc)}">🔑 重設密碼</button><button class="btn sm" data-tadm="${tEsc(r.acc)}" data-on="${r.admin ? 0 : 1}">${r.admin ? '⭐ 取消管理員' : '☆ 設為管理員'}</button><button class="btn sm" data-toff="${tEsc(r.acc)}" data-on="${r.off ? 1 : 0}">${r.off ? '✅ 啟用' : '⛔ 停用'}</button></div></article>`).join('')
      || '<p class="dim">還沒有其他老師帳號。</p>';
    L.querySelectorAll('[data-trn]').forEach(b => b.onclick = () => tRename(b.dataset.trn, b.dataset.nm));
    L.querySelectorAll('[data-tre]').forEach(b => b.onclick = () => tResetPw(b.dataset.tre));
    L.querySelectorAll('[data-tadm]').forEach(b => b.onclick = async () => {
      const j2 = await TCH.call('tadm', { acc: b.dataset.tadm, on: b.dataset.on === '1' });
      if (j2.ok) { sfx('ok'); reload(); } else toast(tErr(j2));
    });
    L.querySelectorAll('[data-toff]').forEach(b => b.onclick = async () => {
      const j2 = await TCH.call('tdrop', { acc: b.dataset.toff, on: b.dataset.on === '1' });
      if (j2.ok) { sfx('ok'); reload(); } else toast(tErr(j2));
    });
  };
  $('#taAdd').onclick = async () => {
    const name = $('#taName').value.trim(), acc = $('#taAcc').value.trim().toLowerCase(), pw = $('#taPw').value, m = $('#taMsg');
    if (!acc || pw.length < 6) { m.textContent = '請填帳號（3-20 字）和密碼（至少 6 碼）。'; return; }
    m.textContent = '建立中…';
    const j = await TCH.call('tmake', { acc: acc, name: name, pw: pw, adm: $('#taAdm').checked ? 1 : 0 });
    if (j.ok) { sfx('ok'); m.textContent = `✅ 已建立「${acc}」。把帳號密碼交給老師，請老師到遊戲首頁「老師專區」登入。`; $('#taAcc').value = $('#taPw').value = $('#taName').value = ''; reload(); }
    else { sfx('bad'); m.textContent = j.err === 'accfmt' ? '⚠️ 帳號格式不對（英文小寫、數字、底線，3-20 字；admin 保留給管理員）' : j.err === 'taken' ? '⚠️ 這個帳號已經有人用了。' : j.err === 'pwlen' ? '⚠️ 密碼要 6-40 碼。' : tErr(j); }
  };
  reload();
}
function tRename(acc, old) {
  modal(`<h2>✏️ 修改「${tEsc(acc)}」的名稱</h2>
    <div class="lgform"><div class="lgfld"><span>老師姓名</span><input id="tnName" value="${tEsc(old)}" maxlength="12"></div></div>
    <div class="mnote center" id="tnMsg"></div>
    <div class="row center"><button class="btn main" id="tnGo">儲存</button><button class="btn" id="tnX">取消</button></div>`);
  $('#tnX').onclick = () => { sfx('tap'); tHome('acc'); };
  $('#tnGo').onclick = async () => {
    const name = $('#tnName').value.trim(); if (!name) { $('#tnMsg').textContent = '請填名稱。'; return; }
    const j = await TCH.call('trename', { acc: acc, name: name });
    if (j.ok) { const t = TCH.get(); if (t.acc === acc) { t.name = name; TCH.set(t); } toast('已修改名稱'); tHome('acc'); }
    else $('#tnMsg').textContent = j.err === 'noacc' ? '找不到這個帳號。' : tErr(j);
  };
}
function tResetPw(acc) {
  modal(`<h2>🔑 重設「${tEsc(acc)}」的密碼</h2>
    <div class="lgform"><div class="lgfld"><span>新密碼</span><input id="trPw" placeholder="至少 6 碼" maxlength="40"></div></div>
    <div class="mnote center" id="trMsg"></div>
    <div class="row center"><button class="btn main" id="trGo">重設</button><button class="btn" id="trX">取消</button></div>`);
  $('#trX').onclick = () => { sfx('tap'); tHome('acc'); };
  $('#trGo').onclick = async () => {
    const pw = $('#trPw').value; if (pw.length < 6) { $('#trMsg').textContent = '至少 6 碼。'; return; }
    const j = await TCH.call('treset', { acc: acc, pw: pw });
    if (j.ok) { toast('已重設密碼'); tHome('acc'); } else $('#trMsg').textContent = tErr(j);
  };
}
