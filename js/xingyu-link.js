'use strict';
/* ===== 星語跨站世界（2026/12/25）：和「星語魔法學院」共用帳號與貨幣 =====
 * ・點上方的葉子幣 → 「⭐ 綁定星語帳號」：輸入一次星語帳號、密碼（只送給雲端比對，這台裝置不會存密碼）。
 * ・綁定後葉子幣＝星語金幣（1:1，同一個餘額）。第一次綁定時，這個角色原本的葉子幣會加進星語金幣（只會加一次）。
 * ・葉子幣照原本的方式同步到數學世界雲端，由雲端轉給星語；在星語賺到或花掉的金幣，約 1 分鐘內會出現在這裡。
 * ・換新裝置：登入畫面按「⭐ 用星語帳號登入」。
 * 綁定憑證只存在雲端，這台裝置只記「綁了哪個星語帳號」用來顯示。 */
(function () {
  const XY_KEY = () => 'mfv-xy-' + (ST && ST.uid || '');
  const XY_EVERY = 60000;
  let xyT = 0, xyBusy = false;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const xyGet = () => { try { return JSON.parse(localStorage.getItem(XY_KEY()) || 'null'); } catch (e) { return null; } };
  const xySet = v => { try { if (ST && ST.uid) localStorage.setItem(XY_KEY(), JSON.stringify(Object.assign({ t: Date.now() }, v || {}))); } catch (e) {} xyMark(); };
  const scan = () => { try { if (typeof syScan === 'function') syScan(ST); } catch (e) {} };
  const ready = () => typeof ST === 'object' && ST && ST.uid && ST.lbKey && ST.name && ST.avatar;
  /* 含密碼的請求只用 POST（不會放進網址） */
  async function postOnly(d) {
    const url = gasUrl(); if (!url) return null;
    try { const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(d) }); const j = await r.json(); return j && typeof j === 'object' ? j : null; } catch (e) { return null; }
  }
  /* 雲端回傳的帳本（葉子幣）：沿用同步核心的算法＝雲端確認的數值＋還沒送出的變化 */
  function takeLed(j) {
    if (!j || !j.led || !ready() || typeof syState !== 'function') return;
    const sv = syState(ST); if (!sv.base) return;
    const before = ST.leaves; scan(); syLedger(ST, sv, j.led);   /* 先把本機還沒記下的葉子幣變化排進待傳，才不會被雲端的數字蓋掉 */
    try { save(); } catch (e) {}
    if (ST.leaves !== before) { try { hud(); } catch (e) {} }
  }
  function takeXy(xy) {
    if (xy === undefined) return;
    if (xy && xy.u) xySet({ u: xy.u, err: xy.err || '', n: xy.n || 0 });
    else xySet({ off: xy && xy.off ? xy.off : '', none: 1 });
  }
  /* 定時向雲端問星語那邊的金幣（有綁定才問；正在同步或還有待傳的就讓一般同步順便帶回來） */
  async function xyPull(force) {
    if (xyBusy || !ready()) return;
    const s = xyGet(); if (!force && s && s.none) return;
    if (!force && document.hidden) return;
    if (typeof SY_BUSY === 'object' && SY_BUSY[PL.cur]) return;
    scan(); try { save(); } catch (e) {}
    if (typeof syState === 'function' && syState(ST).q.length) { if (typeof syTick === 'function') { await syTick('xy'); return { ok: true, via: 'sync' }; } return; }
    xyBusy = true;
    try { const j = await gasSend({ action: 'xypull', u: ST.uid, k: ST.lbKey }); if (j && j.ok) { takeXy(j.xy); takeLed(j); } return j; }
    finally { xyBusy = false; }
  }
  function xyLoop() { clearInterval(xyT); xyT = setInterval(() => xyPull(false), XY_EVERY); }
  /* 葉子幣旁邊的小標記 */
  function xyMark() {
    const c = document.getElementById('coinChip'); if (!c) return;
    let m = document.getElementById('xyMark'); const s = ready() ? xyGet() : null, on = !!(s && s.u);
    if (!m) { m = document.createElement('i'); m.id = 'xyMark'; m.className = 'xymark'; c.appendChild(m); }
    m.textContent = on ? '⭐' : ''; m.title = on ? '已和星語魔法學院共用（星語帳號：' + s.u + '）' : '';
    c.title = on ? '葉子幣＝星語金幣（點一下查看）' : '點一下：綁定星語帳號，葉子幣和星語金幣共用';
  }
  /* 主面板 */
  function xyPanel() {
    if (!ready()) { toast('請先建立角色並連上雲端，才能綁定星語帳號'); return; }
    const s = xyGet() || {};
    const linked = s.u ? `<div class="xybox on"><b>⭐ 已綁定星語帳號：${esc(s.u)}</b><p class="mnote">「${esc(ST.name)}」的葉子幣就是星語魔法學院的金幣（1 葉子幣＝1 金幣，同一個餘額）。在星語賺到或花掉的金幣，大約 1 分鐘內會出現在這裡。</p>${s.err ? `<p class="mnote">⚠️ 上次和星語連線沒有成功（${esc(s.err)}），葉子幣的變化先留在雲端，下次會再送。</p>` : ''}${s.n ? `<p class="mnote">⏳ 還有 ${s.n} 筆變化等著送到星語。</p>` : ''}<div class="row center"><button class="btn main" id="xySync">🔄 立即同步</button></div><p class="mnote">要換成別的星語帳號，請找老師（只有星語的超級GM 可以解除綁定）。</p></div>`
      : `<div class="xybox"><p class="mnote">綁定後，「${esc(ST.name)}」的葉子幣和星語魔法學院的金幣會變成<b>同一個錢包</b>（1 葉子幣＝1 金幣）：在這裡賺的葉子幣，到星語也能用；在星語賺的金幣，回來這裡也能用。</p>
        <p class="mnote">✔ 第一次綁定時，你現在的 <b>${(+ST.leaves || 0).toLocaleString()}</b> 葉子幣會加進星語金幣，兩邊的錢都保留，只會加一次。<br>✔ 一個星語帳號只能綁一個角色。<br>✔ 星語密碼只拿去給雲端比對，這台裝置不會存。</p>
        ${s.off ? `<p class="mnote">（之前綁定的星語帳號「${esc(s.off)}」已經被解除。）</p>` : ''}
        <div class="row center"><input id="xyU" maxlength="30" placeholder="星語帳號" autocomplete="username" style="font-size:18px;width:9em"><input id="xyP" type="password" maxlength="100" placeholder="星語密碼" autocomplete="current-password" style="font-size:18px;width:9em"></div>
        <div class="row center"><button class="btn main" id="xyGo">⭐ 綁定星語帳號</button></div></div>`;
    modal(`<h2>🍃 葉子幣 × ⭐ 星語金幣</h2>${linked}<div class="mnote center" id="xyMsg"></div><p class="mnote center">🌀 世界傳送門：<a href="https://sindy1687.github.io/English20261219-playing/" target="_blank" rel="noopener">前往星語魔法學院 ↗</a>（在新分頁打開，不會帶走帳號或密碼）</p>`, 'wide');
    const msg = t => { const el = document.getElementById('xyMsg'); if (el) el.textContent = t; };
    const sy = document.getElementById('xySync');
    if (sy) sy.onclick = async () => { sy.disabled = true; msg('同步中…'); if (typeof syTick === 'function') await syTick('manual'); const j = await xyPull(true); msg(j && j.ok ? '✅ 已同步，現在有 ' + (+ST.leaves || 0).toLocaleString() + ' 葉子幣（＝星語金幣）' : '⚠️ 連不上雲端，請稍後再試'); sy.disabled = false; };
    const go = document.getElementById('xyGo');
    if (go) {
      const pw = document.getElementById('xyP'); pw.onkeydown = e => { if (e.key === 'Enter') go.click(); };
      go.onclick = async () => {
        const xu = document.getElementById('xyU').value.trim(), xp = pw.value;
        if (!xu || !xp) { msg('請輸入星語帳號和密碼'); return; }
        go.disabled = true; msg('先把葉子幣同步到雲端…');
        if (typeof syTick === 'function') await syTick('manual');
        msg('綁定中…'); const j = await postOnly({ action: 'xylink', u: ST.uid, k: ST.lbKey, xu, xp }); pw.value = '';
        go.disabled = false;
        if (!j) { msg('⚠️ 連不上雲端，請確認有網路後再試。'); sfx('bad'); return; }
        if (!j.ok) { msg(j.err === 'xy' ? '⚠️ ' + (j.msg || '星語雲端拒絕了') : j.err === 'net' ? '⚠️ 數學世界的雲端連不上星語雲端，請老師確認已按「星語連線測試」允許連線。' : j.err === 'linked' ? '這個角色已經綁定星語帳號了。' : j.err === 'auth' ? '⚠️ 這個角色的金鑰和雲端不符，請用原本建立角色的裝置。' : j.err === 'norow' ? '⚠️ 雲端還沒有這個角色的資料，請先連上網路玩一下，再來綁定。' : '⚠️ 雲端服務需要更新到最新版，才能綁定星語帳號（請告訴老師）。原因：' + (j.err === 'no name' ? '數學世界的雲端還是舊版本，沒有綁定功能' : j.msg || j.err || '數學世界的雲端不認得綁定動作')); if (j.xy) takeXy(j.xy); sfx('bad'); return; }
        takeXy(j.xy); takeLed(j); sfx('win'); xyLoop();
        toast(j.first ? `⭐ 綁定成功！帶入 ${(+j.imported || 0).toLocaleString()} 葉子幣，現在共有 ${(+ST.leaves || 0).toLocaleString()}` : '⭐ 綁定成功！葉子幣和星語金幣已經共用');
        xyPanel();
      };
    }
  }
  /* 新裝置：用星語帳號登入（星語確認密碼後，用這個角色原本的登入碼登入） */
  function xyLoginForm(first) {
    modal(`<h2>⭐ 用星語帳號登入</h2><p class="mnote">如果你已經在別的裝置把數學世界的角色綁定了星語魔法學院的帳號，可以直接用星語帳號登入。</p>
      <div class="row center"><input id="xlU" maxlength="30" placeholder="星語帳號" autocomplete="username" style="font-size:18px;width:9em"><input id="xlP" type="password" maxlength="100" placeholder="星語密碼" autocomplete="current-password" style="font-size:18px;width:9em"></div>
      <div class="row center"><button class="btn main" id="xlGo">🚪 登入</button><button class="btn" id="xlBack">⬅ 回登入</button></div><div class="mnote center" id="xlMsg"></div>`, 'wide');
    if (first) document.getElementById('mx').style.display = 'none';
    const msg = t => { const el = document.getElementById('xlMsg'); if (el) el.textContent = t; };
    document.getElementById('xlBack').onclick = () => lbLogin(first);
    const go = document.getElementById('xlGo'), pw = document.getElementById('xlP');
    pw.onkeydown = e => { if (e.key === 'Enter') go.click(); };
    go.onclick = async () => {
      const xu = document.getElementById('xlU').value.trim(), xp = pw.value; if (!xu || !xp) { msg('請輸入星語帳號和密碼'); return; }
      go.disabled = true; msg('登入中…');
      const f = await postOnly({ action: 'xyfind', xu, xp }); pw.value = '';
      if (!f || !f.ok || !f.code) { go.disabled = false; msg(!f ? '⚠️ 連不上雲端，請確認有網路。' : f.err === 'xy' ? '⚠️ ' + (f.msg || '星語帳號或密碼錯誤') : f.err === 'net' ? '⚠️ 雲端暫時連不上星語，請稍後再試。' : '⚠️ 雲端服務需要更新到最新版（請告訴老師）。原因：' + (f.err === 'no name' ? '數學世界的雲端還是舊版本，沒有星語登入功能' : f.msg || f.err || '數學世界的雲端不認得這個動作')); sfx('bad'); return; }
      const j = await gasSend({ action: 'claim', code: f.code });
      go.disabled = false;
      if (!j || !j.ok || !j.u || !j.k) { msg(!j ? '⚠️ 連不上雲端，請確認有網路。' : '⚠️ 找不到這個角色的登入資料，請請老師幫忙。'); sfx('bad'); return; }
      syLoginWith(j, { lbCode: f.code }); setTimeout(() => { xyPull(true); xyLoop(); if (first) welcomeGate(); }, 400);
    };
  }
  /* 登入畫面加上「用星語帳號登入」（開網頁時登入畫面可能已經先開好了，boot 也會補一次） */
  function addLoginBtn(first) {
    const row = document.querySelector('#mbox #lbCode'); if (!row || document.getElementById('lbXy')) return;
    const b = document.createElement('button'); b.className = 'btn'; b.id = 'lbXy'; b.textContent = '⭐ 用星語帳號登入'; row.insertAdjacentElement('afterend', b);
    b.onclick = () => { try { sfx('tap'); } catch (e) {} xyLoginForm(first); };
  }
  const lbLogin0 = window.lbLogin;
  if (typeof lbLogin0 === 'function') window.lbLogin = function (first) {
    const r = lbLogin0.apply(this, arguments); addLoginBtn(first); return r;
  };
  /* 換玩家時重新顯示標記、問一次狀態 */
  const switch0 = window.switchPlayer;
  if (typeof switch0 === 'function') window.switchPlayer = function () { const r = switch0.apply(this, arguments); setTimeout(() => { xyMark(); xyPull(true); }, 1500); return r; };
  function boot() {
    const c = document.getElementById('coinChip'); if (c) { c.style.cursor = 'pointer'; c.addEventListener('click', () => { try { sfx('tap'); } catch (e) {} xyPanel(); }); }
    const st = document.createElement('style'); st.textContent = '#coinChip .xymark{font-style:normal;font-size:.8em;margin-left:2px}.xybox{background:#fffbe9;border:2px solid #f1dc9a;border-radius:14px;padding:10px 14px;margin:8px 0}.xybox.on{background:#eef8e2;border-color:#b9dc98}';
    document.head.appendChild(st);
    addLoginBtn(document.getElementById('mx') && document.getElementById('mx').style.display === 'none');
    xyMark(); setTimeout(() => xyPull(true), 5000); xyLoop();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) xyPull(false); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.XY = { panel: xyPanel, pull: xyPull, login: xyLoginForm };
})();
