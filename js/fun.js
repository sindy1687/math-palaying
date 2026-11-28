'use strict';
/* ================= 森林小樂園：釣魚・扭蛋機・運動會・小屋按讚 ================= */

/* ---------- 快速算式題（四選一，依年級難度） ---------- */
const _rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
function funMath(g) {
  g = Math.min(6, Math.max(1, g | 0 || 4));
  let q, a, dec = 0; const t = Math.random();
  if (g === 1) {
    if (t < .5) { const x = _rnd(3, 9), y = _rnd(2, 8); q = `${x} + ${y}`; a = x + y; }
    else { const m = _rnd(6, 18), n = _rnd(2, m - 1); q = `${m} − ${n}`; a = m - n; }
  } else if (g === 2) {
    if (t < .4) { const x = _rnd(2, 9), y = _rnd(2, 9); q = `${x} × ${y}`; a = x * y; }
    else { const x = _rnd(15, 95), y = _rnd(8, 80); if (t < .7) { q = `${x} + ${y}`; a = x + y; } else { const m = Math.max(x, y), n = Math.min(x, y); q = `${m} − ${n}`; a = m - n; } }
  } else if (g === 3) {
    if (t < .3) { const x = _rnd(3, 9), y = _rnd(3, 9); q = `${x} × ${y}`; a = x * y; }
    else if (t < .55) { const y = _rnd(2, 9), r = _rnd(2, 9); q = `${y * r} ÷ ${y}`; a = r; }
    else { const x = _rnd(120, 900), y = _rnd(60, 700); if (t < .8) { q = `${x} + ${y}`; a = x + y; } else { const m = Math.max(x, y), n = Math.min(x, y); q = `${m} − ${n}`; a = m - n; } }
  } else if (g === 4) {
    if (t < .3) { const x = _rnd(12, 96), y = _rnd(3, 9); q = `${x} × ${y}`; a = x * y; }
    else if (t < .5) { const y = _rnd(11, 39), r = _rnd(4, 15); q = `${y * r} ÷ ${y}`; a = r; }
    else { const x = _rnd(1200, 9800), y = _rnd(560, 9000); if (t < .75) { q = `${x} + ${y}`; a = x + y; } else { const m = Math.max(x, y), n = Math.min(x, y); q = `${m} − ${n}`; a = m - n; } }
  } else if (g === 5) {
    dec = 1;
    if (t < .35) { const x = _rnd(11, 99) / 10, y = _rnd(2, 9); q = `${x} × ${y}`; a = +(x * y).toFixed(1); }
    else if (t < .6) { const y = _rnd(2, 9) / 10, r = _rnd(3, 18); q = `${+(y * r).toFixed(1)} ÷ ${y}`; a = r; dec = 0; }
    else { const x = _rnd(120, 950) / 10, y = _rnd(45, 400) / 10; if (t < .8) { q = `${x} + ${y}`; a = +(x + y).toFixed(1); } else { const m = Math.max(x, y), n = Math.min(x, y); q = `${m} − ${n}`; a = +(m - n).toFixed(1); } }
  } else {
    if (t < .3) { const x = _rnd(3, 9), y = _rnd(3, 9), z = _rnd(3, 9); q = `${x} + ${y} × ${z}`; a = x + y * z; }
    else if (t < .55) { dec = 2; const x = _rnd(12, 48) / 4, y = _rnd(2, 8); q = `${x} × ${y}`; a = +(x * y).toFixed(2); if (a === Math.round(a)) { a = Math.round(a); dec = 0; } }
    else if (t < .75) { const y = _rnd(15, 45) / 10, r = _rnd(3, 12); q = `${+(y * r).toFixed(1)} ÷ ${y}`; a = r; }
    else { dec = 1; const x = _rnd(200, 900) / 10, y = _rnd(60, 300) / 10; q = `${x} − ${y}`; a = +(x - y).toFixed(1); }
  }
  const step = dec ? Math.pow(10, -dec) : 1, seen = new Set([a]), opts = [a];
  let guard = 0;
  while (opts.length < 4 && guard++ < 60) {
    let v = a + (Math.random() < .5 ? 1 : -1) * _rnd(1, 9) * step;
    if (Math.random() < .18) v = a * 10;
    v = dec ? +v.toFixed(dec) : Math.round(v);
    if (!seen.has(v) && v > -999) { seen.add(v); opts.push(v); }
  }
  while (opts.length < 4) { const v = a + opts.length * 11 + 1; if (!seen.has(v)) { seen.add(v); opts.push(v); } else opts.push(v + 7); }
  opts.sort(() => Math.random() - .5);
  return { t: `${q} = ？`, a, opts };
}

/* ================= 🎣 森林釣魚池 ================= */
const FISH = [
  { id: 'crucian', n: '小鯽魚', e: '🐟', r: 0, w: 50, lo: 5, hi: 18 },
  { id: 'smelt', n: '池公魚', e: '🐟', r: 0, w: 45, lo: 4, hi: 12 },
  { id: 'loach', n: '泥鰍', e: '🪱', r: 0, w: 40, lo: 8, hi: 20 },
  { id: 'cray', n: '小龍蝦', e: '🦞', r: 0, w: 35, lo: 6, hi: 15 },
  { id: 'frog', n: '樹蛙', e: '🐸', r: 1, w: 30, lo: 3, hi: 9 },
  { id: 'guppy', n: '孔雀魚', e: '🐠', r: 1, w: 26, lo: 2, hi: 6 },
  { id: 'turtle', n: '小烏龜', e: '🐢', r: 1, w: 20, lo: 8, hi: 22 },
  { id: 'koi', n: '錦鯉', e: '🐠', r: 2, w: 15, lo: 20, hi: 60 },
  { id: 'puffer', n: '河豚', e: '🐡', r: 2, w: 13, lo: 10, hi: 30 },
  { id: 'crab', n: '大閘蟹', e: '🦀', r: 2, w: 12, lo: 8, hi: 20 },
  { id: 'squid', n: '魷魚', e: '🦑', r: 2, w: 10, lo: 15, hi: 40 },
  { id: 'octo', n: '章魚哥', e: '🐙', r: 3, w: 7, lo: 20, hi: 55 },
  { id: 'dolphin', n: '微笑海豚', e: '🐬', r: 3, w: 4, lo: 60, hi: 120 },
  { id: 'goldkoi', n: '傳說金錦鯉', e: '✨', r: 4, w: 2, lo: 30, hi: 80 },
];
const FISH_CASTS = 12, FRW = [3, 6, 12, 25, 60], FRN = ['常見', '少見', '稀有', '史詩', '傳說'];
const fishSt = () => ST.fish || (ST.fish = { dex: {}, total: 0, day: '', used: 0 });
const fishLeft = () => { const f = fishSt(); if (f.day !== today()) { f.day = today(); f.used = 0; } return Math.max(0, FISH_CASTS - f.used); };
function fishPick() {
  const tot = FISH.reduce((a, f) => a + f.w, 0); let x = Math.random() * tot;
  for (const f of FISH) { x -= f.w; if (x <= 0) return f; }
  return FISH[0];
}
function fishOpen() {
  sfx('tap'); const f = fishSt(), kinds = Object.keys(f.dex).length;
  modal(`<h2>🎣 森林釣魚池</h2>
    <div class="fishpond" id="fpond"><div class="fwaves"></div><div class="fbobber" id="fbob">🎣</div><div class="fbite" id="fbite">❗</div></div>
    <p class="fishstat">今天還能釣 <b id="fleft">${fishLeft()}</b> 次・圖鑑 <b>${kinds}/${FISH.length}</b> 種・累計 <b>${f.total}</b> 隻</p>
    <div class="fishq" id="fq"></div>
    <div class="row center"><button class="btn main" id="fcast" ${fishLeft() ? '' : 'disabled'}>🎣 拋竿</button><button class="btn" id="fdex">📖 魚圖鑑</button></div>
    <p class="mnote small center">魚上鉤後答對算式才收竿；答錯魚會跑掉。釣到的魚會換成葉子幣！</p>`);
  $('#fdex').onclick = () => { sfx('tap'); fishDex(); };
  $('#fcast').onclick = fishCast;
}
function fishCast() {
  if (!fishLeft()) return;
  const f = fishSt(); f.used++; save(); sfx('tap');
  const bob = $('#fbob'), bite = $('#fbite'), q = $('#fq'), btn = $('#fcast');
  if (!bob) return;
  btn.disabled = true; q.innerHTML = ''; bob.className = 'fbobber cast'; $('#fleft').textContent = fishLeft();
  setTimeout(() => {
    if (!bob.isConnected) return;
    bob.classList.add('bite'); bite.classList.add('show'); sfx('ok');
    const m = funMath(ST.grade || 4);
    q.innerHTML = `<div class="fquiz"><b>${m.t}</b><div class="fqopts">${m.opts.map(v => `<button class="btn" data-v="${v}">${v}</button>`).join('')}</div></div>`;
    q.querySelectorAll('[data-v]').forEach(b => b.onclick = () => {
      const hit = String(b.dataset.v) === String(m.a);
      bob.className = 'fbobber'; bite.classList.remove('show');
      if (hit) fishCatch(); else { sfx('bad'); q.innerHTML = '<p class="fesc">💨 魚跑掉了！（正解是 ' + m.a + '）</p>'; }
      btn.disabled = !fishLeft();
    });
  }, 900 + Math.random() * 1800);
}
function fishCatch() {
  const f = fishSt(), sp = fishPick(), cm = Math.round(sp.lo + Math.random() * (sp.hi - sp.lo));
  const rec = f.dex[sp.id] || (f.dex[sp.id] = { n: 0, best: 0 });
  const isNew = !rec.n, isBest = cm > rec.best;
  rec.n++; rec.best = Math.max(rec.best, cm); f.total++;
  const gain = FRW[sp.r] + Math.floor(cm / 10);
  ST.leaves += gain; save(); hud(); sfx('win');
  if (sp.r >= 3) { try { celebrate(true); } catch (e) {} }
  $('#fq').innerHTML = `<div class="fcatch r${sp.r}"><div class="femoji">${sp.e}</div><b>${sp.n}</b>${rchip(sp.r)}<span class="fsize">${cm} cm${isNew ? ' <i class="fnew">新魚種！</i>' : isBest ? ' <i class="fnew">最大紀錄！</i>' : ''}</span><span class="fgain">+${gain} 🍃</span></div>`;
}
function fishDex() {
  const f = fishSt();
  modal(`<h2>📖 釣魚圖鑑 <small class="dim">${Object.keys(f.dex).length}/${FISH.length}</small></h2>
    <div class="fdexgrid">${FISH.map(sp => { const d = f.dex[sp.id];
      return `<div class="fdex ${d ? 'got r' + sp.r : ''}"><div class="femoji">${d ? sp.e : '❔'}</div><b>${d ? sp.n : '???'}</b>${d ? `<small>×${d.n}・最大 ${d.best}cm</small>${rchip(sp.r)}` : '<small>還沒釣到</small>'}</div>`; }).join('')}</div>
    <div class="row center"><button class="btn main" id="fdback">回釣魚池</button></div>`);
  $('#fdback').onclick = fishOpen;
}

/* ================= 🥚 森林扭蛋機 ================= */
const GACHA_COST = 60;
const gachaSt = () => ST.gacha || (ST.gacha = { day: '', free: 0, pulls: 0, best: -1 });
function gachaPool() {
  const pool = [], unowned = Object.keys(FURN).filter(k => FURN[k].price > 0 && !ST.owned[k]);
  unowned.forEach(k => { const r = FURN[k].r || 0; pool.push({ w: [40, 26, 16, 8, 3][r] || 10, k, type: 'furn' }); });
  pool.push({ w: 26, type: 'leaves', v: 30 }, { w: 9, type: 'leaves', v: 80 }, { w: 3, type: 'leaves', v: 150 });
  if (!(ST.items && ST.items.rename)) pool.push({ w: 2, type: 'item', v: 'rename' });
  return pool;
}
function gachaPull() {
  const pool = gachaPool(), tot = pool.reduce((a, p) => a + p.w, 0); let x = Math.random() * tot;
  for (const p of pool) { x -= p.w; if (x <= 0) return p; }
  return pool[0];
}
function gachaOpen() {
  sfx('tap'); const g = gachaSt(); if (g.day !== today()) { g.day = today(); g.free = 0; }
  const free = !g.free, can = ST.leaves >= GACHA_COST;
  modal(`<h2>🥚 森林扭蛋機</h2>
    <div class="gmachine" id="gmach"><div class="gdome"><span>🥚</span><span>🔮</span><span>⭐</span><span>🎁</span></div><div class="gbase">扭</div><div class="gcap" id="gcap"></div></div>
    <p class="center gstat">今天免費抽：${free ? '<b>還有 1 次！</b>' : '已用完'}・每抽 ${GACHA_COST} 🍃・目前 🍃 <b>${ST.leaves.toLocaleString()}</b>・已抽 ${g.pulls} 次</p>
    <div id="gout" class="gout"></div>
    <div class="row center"><button class="btn main" id="gpull" ${free || can ? '' : 'disabled'}>${free ? '🎁 免費抽一次！' : `🥚 抽一次（${GACHA_COST} 🍃）`}</button></div>
    <p class="mnote small center">獎品：還沒擁有的家具、葉子幣、改名卡。稀有家具中獎率較低但抽得到！</p>`);
  $('#gpull').onclick = gachaGo;
}
function gachaGo() {
  const g = gachaSt(); if (g.day !== today()) { g.day = today(); g.free = 0; }
  const free = !g.free;
  if (!free && ST.leaves < GACHA_COST) return;
  if (free) g.free = 1; else ST.leaves -= GACHA_COST;
  g.pulls++; save(); hud(); sfx('buy');
  const btn = $('#gpull'), cap = $('#gcap'), mach = $('#gmach'), out = $('#gout');
  btn.disabled = true; out.innerHTML = '';
  mach.classList.add('spin'); cap.className = 'gcap drop';
  setTimeout(() => {
    if (!cap.isConnected) return;
    mach.classList.remove('spin'); cap.classList.add('open');
    const p = gachaPull(); let html = '', r = 0;
    if (p.type === 'furn') { const f = FURN[p.k]; r = f.r || 0; ST.owned[p.k] = 1; html = `<div class="gprize r${r}"><svg viewBox="0 0 120 125">${f.draw()}</svg><b>${f.name}</b>${rchip(r)}<span>已放進小屋背包 🎒</span></div>`; }
    else if (p.type === 'leaves') { r = p.v >= 150 ? 3 : p.v >= 80 ? 1 : 0; ST.leaves += p.v; html = `<div class="gprize r${r}"><div class="femoji">🍃</div><b>葉子幣 ${p.v}</b>${rchip(r)}</div>`; }
    else { r = 4; ST.items = ST.items || {}; ST.items.rename = 1; html = `<div class="gprize r4"><div class="femoji">🎫</div><b>改名卡</b>${rchip(4)}<span>可以放一個新名字</span></div>`; }
    g.best = Math.max(g.best, r); save(); hud();
    out.innerHTML = html;
    sfx(r >= 3 ? 'win' : 'ok'); if (r >= 3) { try { celebrate(true); } catch (e) {} }
    const stillFree = g.free === 0, can = ST.leaves >= GACHA_COST;
    btn.disabled = !stillFree && !can; btn.innerHTML = stillFree ? '🎁 免費抽一次！' : `🥚 再抽一次（${GACHA_COST} 🍃）`;
    cap.className = 'gcap';
  }, 900);
}

/* ================= 🏃 森林運動會 ================= */
const RACE_STEPS = 10, RACE_LANES = ['bunny', 'cat', 'corgi', 'chick', 'hedgehog', 'deer', 'sheep'];
const raceSt = () => ST.race || (ST.race = { plays: 0, wins: 0, best: 0 });
function raceOpen() {
  sfx('tap'); const R = raceSt();
  modal(`<h2>🏃 森林運動會・算式接力賽</h2>
    <p class="center mnote">答對算式你的動物就前進一格，最先跑完 ${RACE_STEPS} 格獲勝！前三名有葉子幣獎勵。</p>
    <div class="racestat center">出賽 ${R.plays} 場・冠軍 ${R.wins} 場${R.best ? `・最佳 ${(R.best / 1000).toFixed(1)} 秒` : ''}</div>
    <div class="racetrack" id="rtrack"></div>
    <div class="raceq" id="rq"><button class="btn main" id="rstart">🏁 開始比賽</button></div>`, 'wide');
  const others = RACE_LANES.filter(k => k !== ST.avatar).sort(() => Math.random() - .5).slice(0, 3);
  const lanes = [{ k: ST.avatar || 'bear', n: ST.name || '我', me: 1 }, ...others.map(k => ({ k, n: PETS[k] || k, me: 0 }))];
  $('#rtrack').innerHTML = lanes.map((l, i) => `<div class="rlane"><span class="rname">${l.me ? '⭐ ' : ''}${lbEsc(l.n)}</span><div class="rpath"><div class="rflag">🏁</div><div class="rani" id="rani${i}"><svg viewBox="-70 -140 140 145">${animal(l.k, 0, 0, .9)}</svg></div></div></div>`).join('');
  $('#rstart').onclick = () => raceRun(lanes);
}
function raceRun(lanes) {
  const steps = lanes.map(() => 0), speeds = lanes.map((l, i) => l.me ? 0 : _rnd(1550, 2600));
  let done = false, t0 = 0, q = null;
  lanes.forEach((l, i) => { $('#rani' + i).style.left = '2%'; });
  const rq = $('#rq');
  const countdown = n => { rq.innerHTML = `<div class="rcount">${n > 0 ? n : 'GO!'}</div>`; sfx('tap'); if (n > 0) setTimeout(() => countdown(n - 1), 700); else setTimeout(start, 500); };
  const next = () => { q = funMath(ST.grade || 4); rq.innerHTML = `<div class="rquiz"><b>${q.t}</b><div class="rqopts">${q.opts.map(v => `<button class="btn" data-v="${v}">${v}</button>`).join('')}</div></div>`;
    rq.querySelectorAll('[data-v]').forEach(b => b.onclick = () => {
      if (done) return;
      if (String(b.dataset.v) === String(q.a)) { sfx('coin'); step(0); if (!done) next(); }
      else { sfx('bad'); b.classList.add('shake'); b.disabled = true; }
    }); };
  const step = i => { if (steps[i] >= RACE_STEPS) return; steps[i]++; const el = $('#rani' + i); if (el) el.style.left = (2 + steps[i] / RACE_STEPS * 88) + '%'; if (steps[i] >= RACE_STEPS) finishCheck(); };
  const cpuT = setInterval(() => { if (done) return; lanes.forEach((l, i) => { if (!l.me && Math.random() < 1000 / speeds[i] * 500) step(i); }); }, 500);
  const finishCheck = () => {
    if (steps[0] < RACE_STEPS && steps.filter((s, i) => i && s >= RACE_STEPS).length < 3) return;
    done = true; clearInterval(cpuT);
    const rank = 1 + steps.filter((s, i) => i && s >= RACE_STEPS).length;
    const R = raceSt(); R.plays++; const ms = Date.now() - t0, first = rank === 1;
    if (first) { R.wins++; if (!R.best || ms < R.best) R.best = ms; }
    const gain = [40, 20, 10, 5][Math.min(3, rank - 1)]; ST.leaves += gain; save(); hud();
    const medals = ['🥇', '🥈', '🥉', '4️⃣'];
    rq.innerHTML = `<div class="rresult"><div class="rmedal">${medals[rank - 1]}</div><b>${first ? '冠軍！' : `第 ${rank} 名`}</b><span>${(ms / 1000).toFixed(1)} 秒・+${gain} 🍃</span><div class="row center"><button class="btn main" id="ragain">再跑一次</button><button class="btn" id="rdone">好了</button></div></div>`;
    sfx(first ? 'win' : 'ok'); if (first) { try { celebrate(true); } catch (e) {} }
    $('#ragain').onclick = raceOpen; $('#rdone').onclick = closeModal;
  };
  const start = () => { t0 = Date.now(); next(); };
  countdown(3);
}

/* ================= 💌 小屋按讚・留言 ================= */
const HSTAMPS = ['👍', '🌟', '🌸', '🐾', '🎀', '🍀', '⚽', '🎈', '🌈', '💎'];
function hsLike() {
  if (!VIEW || !VIEW.u) return;
  const flag = 'mf-liked-' + VIEW.u;
  try { if (localStorage.getItem(flag)) return toast('已經按過讚了，下次再來支持他吧！'); } catch (e) {}
  sfx('tap'); toast('傳送中…');
  gasSend({ action: 'hsend', u: ST.uid, k: ST.lbKey, to: VIEW.u, type: 'like', v: '❤️', n: ST.name }).then(j => {
    if (j && j.ok) { try { localStorage.setItem(flag, '1'); } catch (e) {} sfx('ok'); toast(`送愛心給「${VIEW.n || '同學'}」了！❤️`); }
    else toast(j && j.err === 'auth' ? '需要先登入雲端才能按讚' : '傳送失敗，晚點再試');
  });
}
function hsStampModal() {
  if (!VIEW || !VIEW.u) return;
  modal(`<h2>💌 留貼紙給「${lbEsc(VIEW.n || '同學')}」</h2><p class="mnote center">選一個貼紙留在他的小屋，他看到會很開心！</p>
    <div class="stampgrid">${HSTAMPS.map(s => `<button class="stamp" data-s="${s}">${s}</button>`).join('')}</div>`);
  document.querySelectorAll('[data-s]').forEach(b => b.onclick = () => {
    closeModal(); sfx('tap'); toast('傳送中…');
    gasSend({ action: 'hsend', u: ST.uid, k: ST.lbKey, to: VIEW.u, type: 'stamp', v: b.dataset.s, n: ST.name }).then(j => {
      if (j && j.ok) { sfx('ok'); toast('貼紙送出去了！'); } else toast('傳送失敗，晚點再試');
    });
  });
}
async function hsGuestbook() {
  if (!gasUrl()) return toast('還沒連上雲端');
  sfx('tap');
  modal(`<h2>💌 我的小屋留言本</h2><p id="gbstat" class="center">讀取中…</p><div id="gblist" class="gblist"></div>`);
  const j = await gasSend({ action: 'hinbox', u: ST.uid, k: ST.lbKey });
  if (!$('#gbstat')) return;
  if (!j || !j.ok) { $('#gbstat').textContent = '讀不到留言（' + ((j && j.err) || 'net') + '）'; return; }
  $('#gbstat').innerHTML = `累積 <b>❤️ ${j.likes || 0}</b> 個愛心・<b>${(j.list || []).length}</b> 則留言`;
  $('#gblist').innerHTML = (j.list || []).length ? j.list.map(x => `<div class="gbrow"><span class="gbem">${lbEsc(x.v || '💌')}</span><div><b>${lbEsc(x.n || '同學')}</b><small>${syTime(x.t)}</small></div><span class="gbtype">${x.type === 'like' ? '按了愛心' : '留了貼紙'}</span></div>`).join('')
    : '<p class="dim center">還沒有留言。把「📤 分享代碼」傳給同學，請他們來參觀按讚吧！</p>';
}
