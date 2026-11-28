'use strict';
/* ================= 老師專區 =================
 * 多老師帳號登入（管理員＝帳號「管理員」＋老師密碼）、全班學習紀錄總表、個人明細與弱點分析、老師帳號管理。
 * 後端：cloud/leaderboard.gs 的 tlogin / tstudents / tstu / tlist / tmake / treset / tdrop / tlogout。
 * 學生資料本來就會自動同步到雲端（save.json），這裡只是讀出來整理給老師看。 */

/* 老師專區圖示：黑板＋老師（不用 👩‍🏫 emoji，小尺寸渲染醜） */
const TCH_IC = '<svg class="tchic" viewBox="0 0 48 44" aria-hidden="true"><rect x="4" y="5" width="30" height="22" rx="4" fill="#5aa86e" stroke="#7a5230" stroke-width="3.4"/><path d="M10 12h12M10 17h8" stroke="#eaf7ee" stroke-width="2.6" stroke-linecap="round"/><path d="M11 27v9M27 27v9" stroke="#7a5230" stroke-width="3.4" stroke-linecap="round"/><circle cx="39.5" cy="14" r="5.4" fill="#ffd9a8" stroke="#c98d46" stroke-width="2.6"/><path d="M33.5 33c0-4.6 2.6-7.5 6-7.5s6 2.9 6 7.5z" fill="#e0704f" stroke="#a8492f" stroke-width="2.4"/><path d="M34 23 24 16" stroke="#c9a24e" stroke-width="2.6" stroke-linecap="round"/></svg>';
const TCH = {
  get() { try { return JSON.parse(localStorage.getItem('mfv-teach') || 'null') || {}; } catch (e) { return {}; } },
  set(v) { try { v ? localStorage.setItem('mfv-teach', JSON.stringify(v)) : localStorage.removeItem('mfv-teach'); } catch (e) {} },
  async call(action, data = {}) {
    if (!gasUrl()) return { ok: false, err: 'nourl' };
    const j = await gasSend(Object.assign({ action: action }, data));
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
    if (j.ok && j.tok) { TCH.set({ tok: j.tok, acc: j.acc, name: j.name, admin: j.admin }); return tHome('list'); }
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
    if (j.ok && j.tok) { TCH.set({ tok: j.tok, acc: j.acc, name: j.name, admin: j.admin }); sfx('ok'); tHome('list'); }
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
    <div class="tabs"><button class="tab ${tab === 'list' ? 'on' : ''}" id="tTabL">📋 全班總表</button>${me.admin ? `<button class="tab ${tab === 'acc' ? 'on' : ''}" id="tTabA">👥 老師帳號</button>` : ''}</div>
    <div id="tPanel"><p class="mnote">讀取中…</p></div>
    <div class="row center"><button class="btn sm" id="tRe">🔄 重新整理</button><button class="btn sm" id="tOut">🚪 登出</button><button class="btn sm" id="tBack">返回</button></div>`, 'wide fmm');
  $('#tTabL').onclick = () => { sfx('tap'); tHome('list'); };
  if ($('#tTabA')) $('#tTabA').onclick = () => { sfx('tap'); tHome('acc'); };
  $('#tRe').onclick = () => { sfx('tap'); tHome(tab); };
  $('#tBack').onclick = () => { sfx('tap'); tBack(); };
  $('#tOut').onclick = async () => { await TCH.call('tlogout'); TCH.set(null); toast('已登出老師專區'); tBack(); };
  if (tab === 'acc') return tAccPanel();
  const j = await TCH.call('tstudents');
  const p = $('#tPanel'); if (!p || !p.isConnected) return;
  if (!j.ok) { p.innerHTML = `<p class="mnote">${tErr(j)}</p>`; if (j.err === 'login') TCH.set(null); return; }
  if (j.admin !== undefined && j.admin !== me.admin) { me.admin = j.admin; TCH.set(me); return tHome(tab); }
  p.innerHTML = `<p class="mnote">共 ${j.total} 位學生，依最後上線排序。點學生可以看詳細學習紀錄。</p>
    ${j.rows.map(r => `<article class="excard trow" data-tstu="${r.u}">
      <div><b>${tEsc(r.n)}</b> <small class="dim">${String(r.u).slice(-6)}</small>${r.code ? ' <span title="已領取森林金鑰">🔑</span>' : ''}${r.a ? ' ' + tEsc(r.a) : ''}</div>
      <span>${r.g ? 'G' + r.g + '・' : ''}Lv.${advLv(r.x)}・${r.x} XP｜⭐ ${r.s == null ? '—' : r.s}｜🏅 ${r.b == null ? '—' : r.b}｜過關 ${r.c == null ? '—' : r.c}</span>
      <small>最後同步：${tAgo(r.t)}</small></article>`).join('') || '<p class="dim">還沒有學生同步資料。學生打開遊戲並連上網路後，就會出現在這裡。</p>'}`;
  p.querySelectorAll('[data-tstu]').forEach(el => el.onclick = () => { sfx('tap'); tStu(el.dataset.tstu); });
}

/* ---------- 個人明細 ---------- */
async function tStu(u) {
  modal(`<h2>📖 學生學習紀錄</h2><div id="tPanel"><p class="mnote">讀取中…</p></div>
    <div class="row center"><button class="btn sm" id="tBack">⬅ 回全班總表</button></div>`, 'wide fmm');
  $('#tBack').onclick = () => { sfx('tap'); tHome('list'); };
  const j = await TCH.call('tstu', { u: u });
  const p = $('#tPanel'); if (!p || !p.isConnected) return;
  if (!j.ok) { p.innerHTML = `<p class="mnote">${tErr(j)}</p>`; return; }
  p.innerHTML = tStuHtml(j);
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
function tStuHtml(j) {
  const d = j.data || {}, best = d.best || {}, rec = d.rec || {};
  const lvK = Object.keys(best).filter(k => !/^bank:nm/.test(k));
  const stars = lvK.reduce((a, k) => a + Math.min(3, +best[k] || 0), 0), clears = lvK.filter(k => (best[k] || 0) > 0).length;
  const triedK = Object.keys(rec).filter(k => !/^bank:nm/.test(k));
  const lvRows = triedK.concat(lvK.filter(k => triedK.indexOf(k) < 0)).map(k => {
    const r = rec[k] || {}, help = (r.retry || 0) + (r.hint || 0) + (r.shown || 0);
    return `<tr${!(best[k] > 0) && (r.plays || 0) ? ' class="twarn"' : ''}><td>${tEsc(tLvName(k))}</td><td>${'★'.repeat(Math.min(3, +best[k] || 0)) || '—'}</td><td>${r.plays || 0}</td><td>${r.self || 0}</td><td>${r.retry || 0}</td><td>${r.hint || 0}</td><td>${r.shown || 0}</td></tr>`;
  }).join('');
  const s = d.nonMath || {}, B = s.badges || {}, tiers = [0, 0, 0, 0, 0];
  Object.keys(B).forEach(k => { const b = B[k]; if (b) tiers[Math.min(4, +b.tier || 0)]++; });
  const sum = s.sum || {}, nmRows = Object.keys(sum).map(k => ({ k: k, x: sum[k] })).filter(o => o.x && o.x.acc != null).sort((a, b) => a.x.acc - b.x.acc)
    .map(o => `<tr${o.x.acc < 60 ? ' class="twarn"' : ''}><td>${tEsc(String(o.k).replace(/^nmu_/, ''))}</td><td>${o.x.acc}%</td><td>${o.x.rc == null ? '—' : o.x.rc + '%'}</td><td>${o.x.adv || 0}%</td><td>${'★'.repeat(Math.min(3, +o.x.tier || 0)) || '—'}</td></tr>`).join('');
  const w = d.weekly || {}, lw = d.lastWeek || {}, wlv = Object.keys(w.lv || {}).length;
  const sign = d.sign || {}, hist = ((d.exam || {}).hist || []).slice(-10).reverse();
  const ops = (j.ops || []).slice(-12).reverse();
  const weak = tWeak(d);
  const opZh = o => (o.k === 'xp' ? '⭐ 經驗' : o.k === 'coin' ? '🍃 葉子' : o.k === 'item' ? '🎒 道具' : o.k) + (o.v ? ' ' + (o.v > 0 ? '+' : '') + o.v : '') + (o.key ? '・' + tEsc(String(o.key).replace(/^bank:/, '').slice(0, 30)) : '');
  return `
    <div class="excard"><div><b>${tEsc(d.name || j.n)}</b> <small class="dim">${String(j.u).slice(-6)}</small>${j.code ? ' 🔑' : ''}${j.acc ? ' 📧 ' + tEsc(j.acc) : ''}</div>
      <span>${d.grade ? 'G' + d.grade + '・' : ''}Lv.${advLv(d.xp || 0)}・${d.xp || 0} XP｜🍃 ${d.leaves || 0}｜⭐ ${stars}｜過關 ${clears}｜徽章 ${Object.keys(d.md || {}).length + Object.keys(d.badges || {}).length + Object.keys(B).length}</span>
      <small>存檔版本 ${j.ver}・最後同步 ${j.updatedAt ? tDay(Date.parse(j.updatedAt)) : '—'}${d.nameLocked > 1 ? '・改名 ' + (d.nameLocked - 1) + ' 次' : ''}</small></div>
    ${weak.length ? `<div class="tweak"><b>⚠️ 可能需要加強</b><ul>${weak.map(x => `<li>${tEsc(x)}</li>`).join('')}</ul></div>` : '<p class="mnote">✅ 目前沒有明顯卡關的地方。</p>'}
    <h3>🗺️ 關卡與作答（${triedK.length} 關玩過）</h3>
    ${lvRows ? `<table class="ttab"><tr><th>關卡</th><th>星數</th><th>次數</th><th>自己完成</th><th>重試</th><th>提示</th><th>看解答</th></tr>${lvRows}</table>` : '<p class="dim">還沒有關卡紀錄。</p>'}
    <h3>📅 每週闖關</h3>
    ${w.wk ? `<p class="mnote">本週（${tEsc(w.wk)}）：挑戰 ${wlv} 關${lw.wk ? `｜上週（${tEsc(lw.wk)}）：闖關 ${lw.prog || 0}、星星 ${lw.sum || 0}` : ''}</p>` : '<p class="dim">本週還沒有闖關紀錄。</p>'}
    <h3>🏝️ 非數探索島</h3>
    ${Object.keys(B).length || Object.keys(sum).length ? `<p class="mnote">徽章 ${Object.keys(B).length} 個（普通 ${tiers[1]}・稀有 ${tiers[2]}・史詩 ${tiers[3]}・傳奇 ${tiers[4]}）・完成單元 ${Object.keys(s.done || {}).length}</p>
      ${nmRows ? `<table class="ttab"><tr><th>單元</th><th>正確率</th><th>認證</th><th>進階</th><th>徽章</th></tr>${nmRows}</table>` : '<p class="dim">還沒有單元成績。</p>'}` : '<p class="dim">還沒有非數探索紀錄。</p>'}
    <h3>📅 簽到</h3>
    <p class="mnote">${sign.total ? `累計 ${sign.total} 天・連續 ${sign.streak || 0} 天・最後 ${tEsc(sign.last || '')}` : '還沒簽到過。'}</p>
    <h3>📝 檢測歷史</h3>
    ${hist.length ? hist.map(h => `<p class="mnote">・${tEsc(h.title || h.id || '檢測')} ${h.score != null ? `${h.score}／${h.total || '—'} 分` : ''} <small class="dim">${tDay(h.t)}</small></p>`).join('') : '<p class="dim">還沒有檢測紀錄。</p>'}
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
      <div class="row wrap"><button class="btn sm" data-tre="${tEsc(r.acc)}">🔑 重設密碼</button><button class="btn sm" data-tadm="${tEsc(r.acc)}" data-on="${r.admin ? 0 : 1}">${r.admin ? '⭐ 取消管理員' : '☆ 設為管理員'}</button><button class="btn sm" data-toff="${tEsc(r.acc)}" data-on="${r.off ? 1 : 0}">${r.off ? '✅ 啟用' : '⛔ 停用'}</button></div></article>`).join('')
      || '<p class="dim">還沒有其他老師帳號。</p>';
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
