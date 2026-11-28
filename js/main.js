'use strict';
/* ================= 小工具：動畫、音效 ================= */
const $ = s => document.querySelector(s);
const EZ = { lin: p => p, io: p => p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2, out: p => 1 - Math.pow(1 - p, 3), in: p => p * p * p };
let tweens = [], SID = 0;
function tween(d, fn, ease = EZ.io) { return new Promise(res => tweens.push({ t: 0, d: Math.max(d, 1e-4), fn, ease, res, sid: SID })); }
const wait = s => tween(s, () => {});
let lastT = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(Math.max((now - lastT) / 1000, 0), 0.05); lastT = now;
  for (let i = tweens.length - 1; i >= 0; i--) {
    const t = tweens[i];
    if (t.sid !== SID) { tweens.splice(i, 1); continue; }
    t.t += dt; const p = Math.min(1, t.t / t.d); t.fn(t.ease(p));
    if (p >= 1) { tweens.splice(i, 1); t.res(); }
  }
}
let actx = null, soundOn = true, music = null;
function unlockAudio() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  const a = ac(); if (a) { if (a.state !== 'running') a.resume(); const o = a.createBufferSource(); o.buffer = a.createBuffer(1, 1, 22050); o.connect(a.destination); o.start(0); }
}
['touchend', 'pointerup', 'click', 'keydown'].forEach(ev => window.addEventListener(ev, unlockAudio, { passive: true }));
function ac() { try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state !== 'running') actx.resume(); return actx; } catch (e) { return null; } }
function sfx(type) {
  if (!soundOn) return; const a = ac(); if (!a) return;
  const N = { ok: [784, 988, 1319], bad: [440, 392], coin: [1568], tap: [880], win: [659, 784, 988, 1175, 1568], buy: [988, 1319] }[type] || [880];
  N.forEach((f, i) => {
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + i * (type === 'win' ? 0.1 : 0.07);
    o.type = type === 'bad' ? 'sine' : 'triangle'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(type === 'bad' ? 0.16 : 0.24, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.25);
  });
}
/* 背景音樂：使用者提供的音檔，預設開啟（第一次點畫面後開始），🎵 可以關掉並記住 */
let bgmEl = null;
const bgmPref = () => { try { return localStorage.getItem('bgm_on') !== '0'; } catch (e) { return true; } };
function bgmPlay() { if (!bgmEl) { bgmEl = new Audio(BGM_SRC); bgmEl.loop = true; bgmEl.volume = 0.35; } const pr = bgmEl.play(); if (pr && pr.catch) pr.catch(() => {}); music = bgmEl; const b = $('#musicBtn'); if (b) b.classList.add('on'); }
function bgmStop() { if (bgmEl) bgmEl.pause(); music = null; const b = $('#musicBtn'); if (b) b.classList.remove('on'); }
function toggleMusic() { unlockAudio && unlockAudio(); if (music) { bgmStop(); try { localStorage.setItem('bgm_on', '0'); } catch (e) {} } else { bgmPlay(); try { localStorage.setItem('bgm_on', '1'); } catch (e) {} } }
['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, function first(e) { if (e.target && e.target.closest && e.target.closest('#musicBtn')) return; document.removeEventListener('pointerdown', first, true); document.removeEventListener('keydown', first, true); if (bgmPref() && !music) bgmPlay(); }, true));
document.addEventListener('visibilitychange', () => { if (!bgmEl) return; if (document.hidden) bgmEl.pause(); else if (music) { const pr = bgmEl.play(); if (pr && pr.catch) pr.catch(() => {}); } });

/* ================= 存檔 ================= */
const SAVE = 'math-forest-village-v1';
const FRESH = () => ({ name: '', avatar: '', leaves: 0, best: {}, badges: {}, rec: {}, owned: { bed: 1, table: 1, pot: 1 },
  placed: [{ id: 'bed', x: 70, y: 250 }, { id: 'table', x: 360, y: 300 }, { id: 'pot', x: 600, y: 320 }] });
let ST, PL;
const PKEY = 'mfv-players', pkey = id => id === 'p1' ? SAVE : SAVE + ':' + id;
try { PL = JSON.parse(localStorage.getItem(PKEY) || 'null'); } catch (e) { PL = null; }
if (!PL || !PL.list || !PL.list.length) PL = { cur: 'p1', list: [{ id: 'p1' }] };
function loadPlayer() { try { ST = Object.assign(FRESH(), JSON.parse(localStorage.getItem(pkey(PL.cur)) || '{}')); } catch (e) { ST = FRESH(); } if (ST.name && ST.avatar && ST.nameLocked === undefined) ST.nameLocked = 1; }
loadPlayer();
function save() {
  try { localStorage.setItem(pkey(PL.cur), JSON.stringify(ST)); const me = PL.list.find(x => x.id === PL.cur); if (me) { me.name = ST.name; me.avatar = ST.avatar; } localStorage.setItem(PKEY, JSON.stringify(PL)); return true; }
  catch (e) { return false; }
}
function switchPlayer(id) { setTimeout(() => typeof gasPushChanged === 'function' && gasPushChanged(), 800); PL.cur = id; try { localStorage.setItem(PKEY, JSON.stringify(PL)); } catch (e) {} loadPlayer(); hud(); closeModal(); goHome(); if (!ST.avatar) openProfile(true); else toast(`👋 歡迎回來，${ST.name}！`); }
function addPlayer() { const id = 'p' + Date.now().toString(36); PL.list.push({ id }); switchPlayer(id); }

/* ================= 區域設定 ================= */
const AREAS = {
  place: { name: '松鼠數字樹洞', unit: '4-1-1 一億以內的數', tag: 'place', friend: 'squirrel', fname: '栗栗松鼠', badge: '位值小偵探', gen: genPlace, scene: scenePlace, parent: 'g4', next: 'big',
    setup: q => { boardShow(q.before ? q.before.n : null, q.before ? q.before.hi : []); placeTool(q); }, reveal: async q => { if (q.after) boardShow(q.after.n, q.after.hi); },
    hello: '樹洞就是定位板！從個位往左數～', secret: '從右往左：<b>個、十、百、千、萬、十萬、百萬、千萬</b>，再往左是億。<br>10 個一千萬是<b>一億</b>。讀數時<b>四位一讀</b>：中間連續的 0 只讀一次，後面的 0 不讀。' },
  big: { bubble: 'right', name: '貓頭鷹星光台', unit: '4-1-2 大數', tag: 'big', friend: 'owl', fname: '咕咕貓頭鷹', badge: '大數天文家', gen: genBig, scene: sceneBig, parent: 'g4', next: 'candy',
    setup: q => boardShow(q.before ? q.before.n : null, q.before ? q.before.hi : []), reveal: async q => { if (q.after) boardShow(q.after.n, q.after.hi); },
    hello: '萬、億、兆，每四位一區喔！', secret: '一億的 10 倍是十億、100 倍是一百億、1000 倍是一千億、10000 倍是<b>一兆</b>。<br>讀大數：從個位往左<b>每四位一區</b>：個、萬、億、兆。<br>「幾億幾萬」相加滿 10000 萬進 1 億，相減不夠就借 1 億換成 10000 萬。' },
  candy: { bubble: 'right', name: '兔兔糖果屋', unit: '概數・無條件捨去法', tag: 'floor', friend: 'pinkbun', fname: '棉花兔', badge: '捨去小幫手', gen: genCandy, scene: sceneCandy, parent: 'market', next: 'shop',
    setup: q => candySetup(q.vis), reveal: q => candyReveal(q.vis), hello: '幫我裝糖果～裝不滿的不能算喔！',
    secret: '取概數到某一位時，把那一位<b>後面的數全部捨去變成 0</b>，叫做「無條件捨去法」。<br>例：248579 取到千位 → <b>248000</b>。裝箱、包裝都用它！' },
  shop: { bubble: 'right', name: '熊熊雜貨店', unit: '概數・無條件進位法', tag: 'ceil', friend: 'honey', fname: '蜂蜜熊', badge: '進位小管家', gen: genShop, scene: sceneShop, parent: 'market', next: 'bridge',
    setup: q => shopSetup(q.vis), reveal: async () => shopStamp(true), hello: '歡迎光臨～錢一定要夠才能買喔！',
    secret: '那一位<b>後面只要不是全部 0，就把那一位 +1</b>，後面變 0，叫做「無條件進位法」。<br>例：248005 取到千位 → <b>249000</b>。付錢、準備材料都要「夠」！' },
  bridge: { bubble: '', name: '小溪木橋', unit: '概數・四捨五入法', tag: 'round', friend: 'duck', fname: '鴨鴨橋長', badge: '四捨五入橋長', gen: genBridge, scene: sceneBridge, parent: 'market', next: 'stall',
    setup: q => bridgeSetup(q.vis), reveal: q => bridgeReveal(q.vis), hello: '橡果球靠近哪一邊，就滾到哪一邊～',
    secret: '看<b>下一位</b>：0～4 捨去，5～9 進 1，叫做「四捨五入法」。<br>例：248790 取到千位 → <b>249000</b>。四捨五入得到的是<b>最接近</b>的概數！' },
  stall: { name: '狐狸果菜攤', unit: '概數・估算', tag: 'est', friend: 'fox', fname: '阿橘狐狸', badge: '估算小達人', gen: genStall, scene: sceneStall, parent: 'market', next: 'fog',
    setup: q => stallSetup(q.vis), reveal: q => stallReveal(q.vis), hello: '先取概數，再算一算大約多少！',
    secret: '要很快知道「<b>大約</b>」多少時，<b>先把每個數取概數，再加減</b>。<br>例：35809 ＋ 9087 取到千位：36000 ＋ 9000 ＝ <b>45000</b>。' },
  fog: { name: '迷霧森林大挑戰', unit: '概數・三種方法', tag: 'mix', friend: 'fairy', fname: '螢火精靈', badge: '概數森林守護者', gen: genFog, scene: sceneFog, parent: 'market', next: null,
    hello: '每答對一題，霧就會散開一點！', secret: '怎麼選方法？<br>' + '<span class="mword floor">無條件捨去法</span> 裝箱、裝袋：裝不滿的不算<br><span class="mword ceil">無條件進位法</span> 付錢：一定要夠<br><span class="mword round">四捨五入法</span> 問「大約、最接近」' }
};
Object.assign(AREAS, G1_AREAS);
const STAGES = ['place', 'big', 'candy', 'shop', 'bridge', 'stall', 'fog'];
const GAISHU = ['candy', 'shop', 'bridge', 'stall', 'fog'];
const badgeCount = () => STAGES.filter(k => ST.badges[k]).length;
const starTotal = () => Object.entries(ST.best).reduce((a, [k, v]) => /^bank:nm/.test(k) ? a : a + (v || 0), 0);   /* 手機、平板、電腦用同一個版面：依寬度等比例縮放，內容超出時往下捲動 */
  if (!pc) { if (fs.dataset.pcfit) { fs.style.height = ''; fs.style.bottom = ''; s.style.height = ''; delete fs.dataset.pcfit; } return; }
  const vb = (s.dataset.vb || s.getAttribute('viewBox')).split(' ').map(Number), [x0, y0, W, H] = vb;
  const m = s.getScreenCTM(); if (!m) return;
  let maxB = y0 + H, minT = y0;
  /* 首頁上方還有派對區、彩虹雲：往上延伸，讓上面的東西也看得到 */
  const top = minT < y0 ? Math.floor(minT - 24) : y0;
  [...s.children].forEach(c => { if (c.tagName === 'defs' || c.tagName === 'style' || c.dataset.gdel) return; const r = c.getBoundingClientRect(); if (!r.height || r.height > 4000) return; const b = (r.bottom - m.f) / m.d; if (b > maxB && b < y0 + H * 3) maxB = b; });
  let top2 = top, maxB2 = maxB, xl = x0, xr = x0 + W;
  const W2 = xr - xl, nh = Math.ceil(maxB2 - top2), cw = box.clientWidth, want = Math.max(box.clientHeight, Math.round(cw * nh / W2)) + (GED ? 170 : 0);
  s.setAttribute('viewBox', `${xl} ${top2} ${W2} ${nh}`); s.setAttribute('preserveAspectRatio', 'xMidYMin meet');
  fs.dataset.pcfit = 1; fs.style.bottom = 'auto'; fs.style.height = want + 'px'; s.style.height = want + 'px';
}
window.__gedReady = 1;
/* 手機／平板：連點左上角頭像 5 下，開啟或隱藏編輯按鈕 */
let gTapN = 0, gTapT = 0;
document.addEventListener('pointerdown', e => {
  if (!e.target.closest) return; const now = Date.now();
  const onMe = e.target.closest('#meBtn'), onModal = e.target.closest('#modal') && now - gTapT < 700 && gTapN > 0;
  if (!onMe && !onModal) return; if (onModal) { e.stopPropagation(); e.preventDefault(); } gTapN = now - gTapT < 600 ? gTapN + 1 : 1; gTapT = now;
  if (gTapN >= 5) { gTapN = 0; gSetShow(!gShow()); setTimeout(() => { if (typeof closeModal === 'function') closeModal(); }, 50); }
}, true);

/* ================= 滑鼠拖曳捲動：首頁、地圖等場景可以按住往上／往下拉 ================= */
(function () {
  let D = null, eat = false;
  const scroller = el => { for (let e = el; e && e !== document.body; e = e.parentElement) { if (e.scrollHeight > e.clientHeight + 2) { const o = getComputedStyle(e).overflowY; if (o === 'auto' || o === 'scroll') return e; } } return null; };
  const on = () => ['home', 'world', 'grade', 'market'].includes(SCREEN) && !(typeof GED !== 'undefined' && GED) && !(typeof MAPED !== 'undefined' && MAPED) && document.getElementById('modal').classList.contains('hidden');
  document.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || !on()) return;
    const scr = document.getElementById('screen'); if (!scr.contains(e.target)) return;
    const sc = scroller(e.target); if (!sc) return;
    D = { sc, y: e.clientY, top: sc.scrollTop, moved: false, last: e.clientY, t: performance.now(), v: 0 };
  }, true);
  document.addEventListener('pointermove', e => {
    if (!D) return; const dy = e.clientY - D.y;
    if (!D.moved && Math.abs(dy) < 6) return;
    if (!D.moved) { D.moved = true; document.body.classList.add('dragscr'); }
    const now = performance.now(); D.v = (e.clientY - D.last) / Math.max(1, now - D.t); D.last = e.clientY; D.t = now;
    D.sc.scrollTop = D.top - dy; e.preventDefault();
  }, true);
  const end = () => {
    if (!D) return; const d = D; D = null; document.body.classList.remove('dragscr');
    if (!d.moved) return; eat = true; setTimeout(() => { eat = false; }, 0);
    let v = -d.v * 16; const glide = () => { if (Math.abs(v) < 0.5) return; d.sc.scrollTop += v; v *= 0.92; requestAnimationFrame(glide); }; if (Math.abs(v) > 2) glide();
  };
  document.addEventListener('pointerup', end, true); document.addEventListener('pointercancel', end, true);
  document.addEventListener('click', e => { if (eat) { e.stopPropagation(); e.preventDefault(); eat = false; } }, true);
  document.addEventListener('dragstart', e => { if (D) e.preventDefault(); }, true);
})();

/* ================= 🎞️ AnimationManager：全站共用角色動畫管理 =================
 * 每個角色一筆紀錄：狀態、優先順序、方向、播放速度、下次隨機動作時間；畫面外自動暫停、離開頁面自動清除。
 * 動作來源：① 角色本身的姿勢影格（姿勢總圖、心情圖、引導角色姿勢、動畫 WebP）② 依物種設定的 CSS 肢體動作。
 * 新角色只要在 AM_REG 登錄「物種」和「影格」就能使用。 */
const AM_STATES = ['idle', 'blink', 'breathe', 'walk', 'run', 'jump', 'turn', 'lieDown', 'standUp', 'scratch', 'sleep', 'wakeUp', 'stretch', 'happy', 'sad', 'think', 'celebrate', 'pickUp', 'interact', 'work'];
const AM_PRI = { task: 4, move: 3, react: 2, rand: 1, base: 0 };
const AM_DUR = { blink: 260, breathe: 2600, walk: 1600, run: 900, jump: 750, turn: 650, lieDown: 700, standUp: 600, scratch: 1200, sleep: 4200, wakeUp: 900, stretch: 1300, happy: 1200, sad: 1500, think: 1700, celebrate: 1600, pickUp: 900, interact: 1100, work: 1800 };
const AM_SEQ = { sleep: ['lieDown', 'sleep', 'wakeUp', 'standUp'], lieDown: ['lieDown', 'standUp'], stretch: ['stretch'], celebrate: ['jump', 'celebrate'] };
/* 物種：每一種的隨機待機動作（權重）和速度都不一樣 */
const AM_PROF = {
  hop: { idle: { blink: 3, scratch: 2, jump: 2, turn: 1.5, stretch: 1, lieDown: 1, sleep: .6 }, sp: 1 },
  bird: { idle: { blink: 2, work: 3, jump: 1.5, turn: 2, stretch: 1.5, scratch: 1 }, sp: .8 },
  cat: { idle: { blink: 3, stretch: 2.5, scratch: 2, lieDown: 2, sleep: 1.2, turn: 1 }, sp: 1.25 },
  dog: { idle: { blink: 2, happy: 2.5, scratch: 2, jump: 1.2, turn: 1.5, lieDown: 1, sleep: .6 }, sp: .9 },
  bear: { idle: { blink: 3, stretch: 2, scratch: 2, think: 1, turn: 1, lieDown: .8, sleep: .5 }, sp: 1.3 },
  small: { idle: { blink: 2, scratch: 2, lieDown: 2.5, sleep: 1, turn: 1.5, jump: .5 }, sp: 1.1 },
  sheep: { idle: { blink: 2, scratch: 1.5, lieDown: 2, sleep: 1.2, jump: 1, turn: 1 }, sp: 1.2 },
  frog: { idle: { blink: 2, jump: 3.5, turn: 1, scratch: 1, lieDown: .6 }, sp: .9 },
  fly: { idle: { turn: 2, jump: 2, stretch: 1 }, sp: .7 },
  swim: { idle: { blink: 2, stretch: 2, turn: 1.5, happy: 1 }, sp: 1.1 },
  deer: { idle: { blink: 3, turn: 2, scratch: 1.5, jump: 1, lieDown: 1, stretch: 1 }, sp: 1.15 },
  plant: { idle: { happy: 1.5, stretch: 1 }, sp: 1.4 },
  kid: { idle: { blink: 3, stretch: 1.5, think: 1.5, turn: 1.5, scratch: 1, jump: .8 }, sp: 1.2 }
};
/* 角色登錄：名稱 → 物種（新增角色只要加一行） */
const AM_REG = { bunny: 'hop', pinkbun: 'hop', pet_bunny: 'hop', rabbit: 'hop', cr_rabbit: 'hop', sheep: 'sheep', pet_sheep: 'sheep', frog: 'frog',
  chick: 'bird', pet_chick: 'bird', cr_chick: 'bird', duck: 'bird', owl: 'bird', cat: 'cat', pet_cat: 'cat', whitecat: 'cat', witchcat: 'cat', blackcat: 'cat', pc: 'cat',
  fox: 'dog', corgi: 'dog', pet_corgi: 'dog', shiba: 'dog', bear: 'bear', panda: 'bear', deer: 'bear', pet_deer: 'bear', honey: 'bear', capy: 'bear',
  hedgehog: 'small', pet_hedgehog: 'small', squirrel: 'small', mouse: 'small', fawn: 'deer', octo: 'swim', bee: 'fly', bfly: 'fly', bf: 'fly', butterfly: 'fly', medal: 'kid' };
const amProfOf = k => { k = String(k || ''); if (AM_REG[k]) return AM_REG[k]; const b = k.replace(/^(pet_|cr_|ch_|sc-)/, '').replace(/\d+$/, '').replace(/_.*$/, ''); return AM_REG[b] || (/^bf/.test(k) ? 'fly' : 'kid'); };
/* 心情影格對照（姿勢總圖／心情圖／水豚／引導角色） */
const AM_MOOD = { happy: 'yay', celebrate: 'party', think: 'think', sad: 'sad', interact: 'wave', work: 'study', jump: 'jump', sleep: 'sleep' };
const AM_GDPOSE = { happy: 'happy', celebrate: 'happy', think: 'think', sad: 'think', interact: 'wave', walk: 'wave', work: 'talk', sleep: 'rest', lieDown: 'rest' };
const AM = {
  recs: [], level: 'full', io: null, t: null, wm: new WeakMap(), seq: 0,
  lvl() { try { return localStorage.getItem('mfv-anim') || (document.documentElement.classList.contains('rm') ? 'off' : 'full'); } catch (e) { return 'full'; } },
  setLevel(v) { this.level = v; try { localStorage.setItem('mfv-anim', v); } catch (e) { } const h = document.documentElement; h.classList.toggle('am-lite', v === 'lite'); h.classList.toggle('am-off', v === 'off'); if (typeof rmSet === 'function') { try { localStorage.setItem('mfv-rm', v === 'off' ? '1' : '0'); } catch (e) { } h.classList.toggle('rm', v === 'off'); } if (v !== 'full') this.recs.forEach(r => { this.home(r); }); },
  /* 登錄一個角色：el 是要動的元素 */
  add(el, o = {}) { if (!el || this.wm.has(el)) return this.wm.get(el); const r = { el, id: o.id || 'am' + (++this.seq), prof: o.prof || 'kid', kind: o.kind || '', frames: o.frames || null, state: 'idle', pri: 0, until: 0, q: [], next: performance.now() + 1200 + Math.random() * 7000, vis: true, wander: !!o.wander, ox: 0, dir: 1, sp: (AM_PROF[o.prof] || AM_PROF.kid).sp * (0.85 + Math.random() * 0.35) };
    this.wm.set(el, r); this.recs.push(r); el.classList.add('am', 'am-p-' + r.prof, 'am-idle'); el.style.setProperty('--amB', (2.3 + Math.random() * 1.6).toFixed(2) + 's'); el.style.setProperty('--amD', (-Math.random() * 3).toFixed(2) + 's');
    if (el.tagName === 'use' && el.parentNode && el.parentNode.setAttribute) el.parentNode.setAttribute('overflow', 'visible');
    if (this.io) try { this.io.observe(el); } catch (e) { } return r; },
  rec(x) { if (!x) return null; if (x.el) return x; return this.wm.get(x) || null; },
  /* 播放：優先順序比目前低就不播；任務 > 玩家移動 > 互動反應 > 隨機待機 > 基本待機 */
  play(x, state, o = {}) { const r = this.rec(x); if (!r || this.level === 'off') return false; const pri = o.pri != null ? o.pri : AM_PRI.react; if (pri < r.pri && performance.now() < r.until) return false;
    const seq = (o.seq !== false && AM_SEQ[state]) ? AM_SEQ[state].slice() : [state]; r.q = seq.slice(1); r.pri = pri; this.set(r, seq[0], o.dur); return true; },
  set(r, st, dur) { const el = r.el; AM_STATES.forEach(s => el.classList.remove('am-' + s)); void el.getBBox; el.classList.add('am-' + st); r.state = st; const d = (dur || AM_DUR[st] || 1200) * (st === 'sleep' ? 1 + Math.random() : r.sp); r.until = performance.now() + d; el.style.setProperty('--amT', (d / 1000).toFixed(2) + 's'); this.frame(r, st); },
  home(r) { r.q = []; r.pri = 0; r.until = 0; this.set(r, 'idle', 1e9); r.until = 0; },
  /* 影格：有姿勢圖的角色換成那張姿勢 */
  frame(r, st) { const f = r.frames; if (!f) return; try { f(st); } catch (e) { } },
  pick(r) { const P = (AM_PROF[r.prof] || AM_PROF.kid).idle, ctx = r.el.closest && (r.el.closest('#mbox,.shop,.shopw') ? 'shop' : r.el.closest('.pet') ? 'pet' : ''), W = Object.assign({}, P); if (ctx === 'shop') { W.work = (W.work || 0) + 2; W.interact = (W.interact || 0) + 2; } if (r.wander && this.level === 'full') W.walk = (W.walk || 0) + 3;
    const tot = Object.values(W).reduce((a, b) => a + b, 0); let x = Math.random() * tot; for (const [k, w] of Object.entries(W)) { x -= w; if (x <= 0) return k; } return 'blink'; },
  tick() { const now = performance.now(); if (this.level === 'off') return;
    this.recs = this.recs.filter(r => { if (!r.el.isConnected) { if (this.io) try { this.io.unobserve(r.el); } catch (e) { } this.wm.delete(r.el); return false; } return true; });
    for (const r of this.recs) { if (!r.vis || document.hidden) continue;
      if (r.el.classList.contains('gd') && !r.el.classList.contains('a-idle')) { if (r.state !== 'idle') { AM_STATES.forEach(s => r.el.classList.remove('am-' + s)); r.state = 'idle'; } r.pri = AM_PRI.react; r.until = now + 800; continue; }
      if (r.until && now >= r.until) { if (r.q.length) { this.set(r, r.q.shift()); continue; } if (r.state === 'walk' && r.ox) { this.walkBack(r); continue; } this.home(r); r.next = now + (3200 + Math.random() * 7000) * r.sp; continue; }
      if (this.level !== 'full' || r.pri > AM_PRI.rand || r.state !== 'idle' || now < r.next) continue;
      const st = this.pick(r); if (st === 'walk') { this.walk(r); continue; } if (st === 'turn') { r.dir = -r.dir; r.el.classList.toggle('am-flip', r.dir < 0); }
      this.play(r, st, { pri: AM_PRI.rand }); r.next = now + (3500 + Math.random() * 8000) * r.sp; } },
  /* NPC 自主散步：只在原地附近小範圍移動，不穿越建築、不擋路（不改點擊區） */
  walk(r) { const lim = r.lim || 26, nx = Math.max(-lim, Math.min(lim, r.ox + (Math.random() < .5 ? -1 : 1) * (10 + Math.random() * 16))); r.dir = nx < r.ox ? -1 : 1; r.el.classList.toggle('am-flip', r.dir < 0); r.ox = nx; r.el.style.translate = `${nx.toFixed(1)}px 0`; this.play(r, 'walk', { pri: AM_PRI.rand }); r.next = performance.now() + (4000 + Math.random() * 7000) * r.sp; },
  walkBack(r) { if (Math.random() < .5) { this.home(r); return; } r.dir = r.ox > 0 ? -1 : 1; r.el.classList.toggle('am-flip', r.dir < 0); r.ox = 0; r.el.style.translate = '0px 0'; this.play(r, 'walk', { pri: AM_PRI.rand }); },
  /* 一群角色一起反應（但每隻錯開一點點，不同步） */
  react(sel, state, pri = AM_PRI.react) { const els = typeof sel === 'string' ? [...document.querySelectorAll(sel)] : sel; els.forEach((el, i) => { const r = this.rec(el); if (r) setTimeout(() => this.play(r, state, { pri }), i * (90 + Math.random() * 120)); }); },
  inArea(state, pri) { this.react(this.recs.filter(r => r.vis && r.el.closest && r.el.closest('.task,.card,#help,.ws,.wsb,.ws-friend,#mxroot,.tbx')).map(r => r.el), state, pri); }
};
AM.level = AM.lvl(); document.documentElement.classList.toggle('am-lite', AM.level === 'lite'); document.documentElement.classList.toggle('am-off', AM.level === 'off');
try { AM.io = new IntersectionObserver(es => es.forEach(e => { const r = AM.wm.get(e.target); if (r) { r.vis = e.isIntersecting; e.target.classList.toggle('am-pause', !e.isIntersecting); } }), { rootMargin: '40px' }); } catch (e) { AM.io = null; }
AM.t = setInterval(() => AM.tick(), 250);
/* ---------- 自動找出畫面上的角色 ---------- */
function amScan(root) { root = root || document; if (!root.querySelectorAll) return;
  /* 姿勢總圖角色（玩家頭像、NPC 朋友）：換 viewBox 就是換姿勢 */
  root.querySelectorAll('svg.chimg').forEach(sv => { const g = sv.parentNode; if (!g || AM.wm.has(g)) return; const k = sv.dataset.k, base = sv.getAttribute('viewBox');
    AM.add(g, { prof: amProfOf(k), kind: k, wander: !!sv.closest('.full-scene'), frames: st => { const m = AM_MOOD[st]; if (m && typeof chKey === 'function' && (CH_MAP[k + ':' + m] || CH_MAP[k + ':' + m + '1'])) sv.setAttribute('viewBox', chVB(chKey(k, m))); else sv.setAttribute('viewBox', base); } }); });
  /* 心情圖角色（青蛙、貓、兔子…） */
  root.querySelectorAll('svg.imgch').forEach(sv => { const g = sv.parentNode, u = sv.querySelector('use'); if (!g || !u || AM.wm.has(g)) return; const k = sv.dataset.k, base = u.getAttribute('href'), M = IMGCH[k] || {};
    AM.add(g, { prof: amProfOf(k), kind: k, frames: st => { const m = AM_MOOD[st], fr = m && M[m]; u.setAttribute('href', fr ? '#sc-ch_' + k + fr[Math.floor(Math.random() * fr.length)] : base); } }); });
  /* 圖片角色：寵物、雞兔農場、蝴蝶、蜜蜂、水豚 */
  root.querySelectorAll('use[href^="#sc-pet_"],use[href^="#sc-cr_chick"],use[href^="#sc-cr_rabbit"],use[href^="#sc-bf"],use[href^="#sc-bfly"],use[href^="#sc-ch_bee"],use[href^="#sc-capy"],use[href^="#sc-pc"]').forEach(u => { if (AM.wm.has(u) || u.closest('.am')) return; const k = u.getAttribute('href').slice(4), inWorld = !!u.closest('.full-scene');
    let frames = null; if (/^ch_bee\d/.test(k)) { let i = 0; frames = st => { if (st === 'idle') return; i = (i + 1) % 9; if (SC_DIM['ch_bee' + i]) u.setAttribute('href', '#sc-ch_bee' + i); }; }
    if (/^capy\d/.test(k)) { const base = '#sc-' + k, map = { happy: 0, celebrate: 3, think: 20, work: 20, sad: 12, sleep: 12 }; frames = st => { const i = map[st]; u.setAttribute('href', i != null && SC_DIM['capy' + i] ? '#sc-capy' + i : base); }; }
    AM.add(u, { prof: amProfOf(k), kind: k, wander: inWorld && !/^bf/.test(k), frames }); });
  /* 引導角色（關卡老師）：用自己的姿勢圖 */
  root.querySelectorAll('.gd').forEach(el => { if (AM.wm.has(el)) return; AM.add(el, { prof: amProfOf((GD_BY[el.dataset.gid] || {}).img || (GD_BY[el.dataset.gid] || {}).svg || el.dataset.gid), kind: 'guide:' + el.dataset.gid, frames: st => { const g = GD_BY[el.dataset.gid] || (CUR && CUR.gd); if (!g || !(g.img || g.pb) || !el.classList.contains('a-idle')) return; const p = AM_GDPOSE[st] || 'idle'; el.innerHTML = gdPoseHtml(g, p); } }); });
  /* 地圖上有表情的花：搖擺 */
  root.querySelectorAll('.full-scene use[href="#sc-flowers"]').forEach(u => { if (!AM.wm.has(u)) AM.add(u, { prof: 'plant', kind: 'flower' }); });
  /* 小屋寵物 */
  root.querySelectorAll('.pet .petb').forEach(b => { if (AM.wm.has(b)) return; const k = b.closest('.pet').dataset.p; AM.add(b, { prof: amProfOf(k), kind: 'pet:' + k }); });
  /* 數學遊戲裡的角色：青蛙數線、農場動物 */
  root.querySelectorAll('#t9jl text[font-size="26"]').forEach(t => { if (!AM.wm.has(t)) AM.add(t, { prof: 'frog', kind: 'jline' }); });
}
let amMoT = 0; try { new MutationObserver(() => { if (amMoT) return; amMoT = setTimeout(() => { amMoT = 0; amScan(document); }, 120); }).observe(document.body, { childList: true, subtree: true }); } catch (e) { }
setTimeout(() => amScan(document), 300);
/* 引導角色原本是所有角色同時換姿勢 → 改成各自隨機（由 AM 管） */
window.GD_SYNC_OFF = true;
/* ---------- 寵物：走路方向、走到家具旁做對應動作 ---------- */
const AM_FURN = [[/床|窩|籃/, 'sleep'], [/墊|沙發|椅|地毯/, 'lieDown'], [/碗|盆|食|飼料/, 'work'], [/玩具|球|貓跳台|逗貓|滑梯|鞦韆/, 'happy'], [/書|桌/, 'think']];
setInterval(() => { if (typeof SCREEN === 'undefined' || SCREEN !== 'house' || AM.level !== 'full') return; if (typeof hdrag !== 'undefined' && (hdrag || (typeof bagDrag !== 'undefined' && bagDrag))) return;
  /* 走路：位置改變就播走路，往左走就轉向 */
  document.querySelectorAll('.pet').forEach(p => { const b = p.querySelector('.petb'), r = b && AM.wm.get(b); if (!r) return; const m = (p.style.transform || '').match(/translate\(([-\d.]+)px/); const x = m ? +m[1] : 0; if (r.lx != null && Math.abs(x - r.lx) > 2) { r.dir = x < r.lx ? -1 : 1; b.classList.toggle('am-flip', r.dir < 0); AM.play(r, x - r.lx > 60 || r.lx - x > 60 ? 'run' : 'walk', { pri: AM_PRI.move, dur: 1500 }); } r.lx = x; }); }, 400);
setInterval(() => { try { if (SCREEN !== 'house' || AM.level !== 'full' || hdrag) return; const ks = petsHere(); if (!ks.length || Math.random() < .35) return; const k = ks[Math.floor(Math.random() * ks.length)], P = PETPOS[k]; if (!P) return;
    const g = RG(roomKey()), spots = curList().map(it => { const f = FURN[it.id], nm = f && (f.name || f.n) || ''; const hit = AM_FURN.find(([re]) => re.test(nm)); if (!hit || kindOf(f) === 'wall') return null; const [fw, fd] = foot(f, g); return { u: Math.min(.92, Math.max(.08, (it.c + fw / 2) / g.c)), v: Math.min(.95, Math.max(.25, (it.r + fd + .3) / g.r)), st: hit[1], nm }; }).filter(Boolean);
    if (!spots.length) return; const s = spots[Math.floor(Math.random() * spots.length)]; P.u = s.u; P.v = s.v; P.hold = Date.now() + 9000; const el = document.querySelector(`.pet[data-p="${k}"]`); if (!el) return; const [x, y] = g.P(P.u, P.v); el.style.transform = `translate(${x}px,${y}px)`;
    setTimeout(() => { const b = el.querySelector('.petb'), r = b && AM.wm.get(b); if (r) AM.play(r, s.st, { pri: AM_PRI.react, dur: s.st === 'sleep' ? 2600 : 3200 }); }, 1700); } catch (e) { } }, 6500);
/* ---------- 數學遊戲同步 ---------- */
const AM_ACT = { cut: { cutgo: 'work', mark: 'work', markall: 'work', join: 'interact', drag: 'interact' }, trees: { sh: 'work' }, jline: { j: 'jump' }, obj: { pack: 'pickUp', take: 'pickUp', go: 'interact' }, fpair: { give: 'pickUp' }, pay: { add: 'pickUp', show: 'think' }, water: { pour: 'work', pourall: 'work', cup: 'work', tofull: 'work', add: 'work' }, chick: { sw: 'interact', next: 'think', fchk: 'think' }, fcake: { '*': 'work' }, share: { '*': 'pickUp' }, scene: { '*': 'interact' }, tape: { next: 'think', go: 'think' } };
{ const F9 = finishQ; finishQ = function (ok, ...x) { const r = F9.call(this, ok, ...x); try { AM.inArea(ok ? 'happy' : 'think', AM_PRI.react); } catch (e) { } return r; }; }
if (typeof finishTask === 'function') { const T9 = finishTask; finishTask = function (...x) { const r = T9.apply(this, x); try { setTimeout(() => AM.react(AM.recs.filter(q => q.vis).map(q => q.el), 'celebrate', AM_PRI.react), 300); } catch (e) { } return r; }; }
/* ---------- 效能設定：完整動畫／簡化動畫／關閉非必要動畫 ---------- */
function amSettingHtml() { const L = AM.level; return `<div class="amset"><b>🎞️ 角色動畫</b>${[['full', '完整動畫'], ['lite', '簡化動畫'], ['off', '關閉非必要動畫']].map(([k, n]) => `<button class="btn sm ${L === k ? 'main' : 'ghost'}" data-amlv="${k}">${n}</button>`).join('')}</div>`; }
document.addEventListener('click', e => { const b = e.target.closest('[data-amlv]'); if (!b) return; AM.setLevel(b.dataset.amlv); document.querySelectorAll('.amset [data-amlv]').forEach(x => { x.classList.toggle('main', x.dataset.amlv === AM.level); x.classList.toggle('ghost', x.dataset.amlv !== AM.level); }); toast({ full: '✨ 完整動畫', lite: '🐢 簡化動畫：只保留呼吸和必要動作', off: '⏸ 已關閉非必要動畫' }[AM.level]); });
/* ---------- 動畫素材檢查 ---------- */
function amAudit() { const rows = [], add = (who, name, kind, src, frames) => { const prof = amProfOf(who); const have = new Set(frames); rows.push({ who, name, kind, prof, src, frames: [...have], miss: AM_STATES.filter(s => !have.has(s) && !['idle', 'breathe'].includes(s)) }); };
  const moodOf = (ms) => { const out = ['idle']; Object.entries(AM_MOOD).forEach(([st, m]) => { if (ms.includes(m)) out.push(st); }); return out; };
  const chs = typeof CH_MAP !== 'undefined' ? [...new Set(Object.keys(CH_MAP).map(k => k.split(':')[0]))] : []; chs.forEach(k => add(k, k, '玩家頭像／NPC', '姿勢總圖', moodOf(Object.keys(CH_MAP).filter(x => x.startsWith(k + ':')).map(x => x.split(':')[1].replace(/\d+$/, '')))));
  Object.keys(IMGCH || {}).forEach(k => add(k, k, '心情圖角色', '心情影格', moodOf(Object.keys(IMGCH[k]))));
  (typeof GUIDES !== 'undefined' ? GUIDES : []).forEach(g => add(g.img || g.svg || g.id, g.name, '關卡引導角色', g.img ? '姿勢圖（6 張）' : g.pb ? '姿勢圖' : '向量圖', g.img || g.pb ? ['idle', 'happy', 'celebrate', 'think', 'sad', 'interact', 'work', 'sleep', 'lieDown'] : ['idle']));
  Object.keys(PETS || {}).forEach(k => add('pet_' + k, PETS[k], '寵物', ['bunny', 'corgi', 'sheep'].includes(k) ? '動畫 WebP（醒來→跳→轉身→跑）' : '靜態圖', ['bunny', 'corgi', 'sheep'].includes(k) ? ['idle', 'wakeUp', 'standUp', 'jump', 'turn', 'run', 'walk', 'happy', 'stretch'] : ['idle']));
  add('capy', '水豚', '可選角色', '姿勢圖', ['idle', 'happy', 'celebrate', 'think', 'work', 'sad', 'sleep']); add('ch_bee', '小蜜蜂', '數學遊戲／地圖', '9 格動畫', ['idle', 'interact', 'jump', 'turn']); add('bfly', '蝴蝶', '地圖動物', '靜態圖（5 色）', ['idle']);
  add('cr_chick', '小雞（雞兔農場）', '數學遊戲', '靜態圖', ['idle']); add('cr_rabbit', '兔子（雞兔農場）', '數學遊戲', '靜態圖', ['idle']);
  return rows; }
function amAuditDlg() { const R = amAudit(), Z = { idle: '待機', blink: '眨眼', breathe: '呼吸', walk: '走路', run: '跑步', jump: '跳躍', turn: '轉身', lieDown: '趴下', standUp: '站起', scratch: '搔癢', sleep: '睡覺', wakeUp: '睡醒', stretch: '伸懶腰', happy: '開心', sad: '失落', think: '思考', celebrate: '歡呼', pickUp: '拿取', interact: '互動', work: '工作' };
  modal(`<h2>🎞️ 角色動畫素材檢查</h2><p class="tbnote">全部角色都已接上動畫管理器（CSS 肢體動作＋可用的姿勢影格）。下面列出每個角色「已經有真正影格」的動作，以及還缺的影格素材；缺的動作目前用肢體動作代替，補上透明 WebP 序列圖後登錄即可。</p><div class="mdaudw"><table class="mdaud"><thead><tr><th>角色</th><th>類別</th><th>物種動作</th><th>素材</th><th>已有影格</th><th>缺少影格</th></tr></thead><tbody>${R.map(r => `<tr><td><b>${r.name}</b></td><td>${r.kind}</td><td>${r.prof}</td><td>${r.src}</td><td class="ok">${r.frames.map(s => Z[s]).join('、')}</td><td class="warn">${r.miss.map(s => Z[s]).join('、')}</td></tr>`).join('')}</tbody></table></div>`, 'mdauddlg'); }
/* 數學工具箱載入後（按需載入）才接上操作同步和設定 */
let amHooked = false; const amHookT = setInterval(() => { if (amHooked || typeof tbAct !== 'function' || typeof tbSettings !== 'function' || !(window.TOOLS_READY || (typeof TOOLS !== 'undefined' && TOOLS.mdcalc))) return; amHooked = true; clearInterval(amHookT);
  { const A9 = tbAct; tbAct = function (a, v) { const k = TB.k, r = A9(a, v); try { const m = AM_ACT[k]; const st = m && (m[a] || m['*']); if (st && AM.level !== 'off') { AM.inArea(st, AM_PRI.task); if (k === 'jline' && a === 'j') AM.react('#t9jl text[font-size="26"]', 'jump', AM_PRI.task); } } catch (e) { } return r; }; }
  { const S5 = typeof tbSettings === 'function' ? tbSettings : null; if (S5) tbSettings = function () { S5(); const box = document.getElementById('mbox'); if (!box) return; const d = document.createElement('div'); d.innerHTML = `<h3>🎞️ 角色動畫</h3>${amSettingHtml()}${tbTeach ? '<div class="tbrow"><button class="btn sm" id="amaudgo">🎞️ 角色動畫素材檢查</button></div>' : ''}`; box.appendChild(d); const b = d.querySelector('#amaudgo'); if (b) b.onclick = amAuditDlg; }; }
}, 400);

/* ================= 題目專屬互動欄（題目欄／互動欄／工具箱／答案輸入區）＋題目專屬日曆 =================
 * 版面：題目欄（完整題目文字）在最上面；題目專屬互動欄（原圖、題目專屬日曆、動態工具）在中間；
 *       工具箱在右邊（可收合，不會蓋住題目圖片）；答案輸入區在互動欄下方。
 * 規則：題目文字裡的圖、表、月曆都移到互動欄（照原本順序），題目欄留「見圖 1」字樣；
 *       每張圖都能放大、縮小、全螢幕、復原；換題時所有標記、縮放、日曆狀態全部清掉。
 * 日曆：一律依題目內容排（年份、月份、日期、星期、大小月、閏年、跨月、跨年），絕不使用系統今天的日期。
 *       題目已經附月曆圖時，直接在原圖上加透明的點選區，不改原圖的日期與星期排列。 */
const QL = { last: null, kp: false };

/* ---------- 日曆引擎（純計算，不碰系統日期） ---------- */
const QCAL = {
  WD: '日一二三四五六',
  leapY: y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0,
  dim(y, m, leap) { if (m === 2) return y ? (QCAL.leapY(y) ? 29 : 28) : (leap ? 29 : 28); return [31, 0, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]; },
  wd: (y, m, d) => new Date(Date.UTC(y, m - 1, d)).getUTCDay(),
  W: c => c === '天' ? 0 : '日一二三四五六'.indexOf(c),
  clean: s => String(s || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 65248)).replace(/\s+/g, ' '),
  parse(text) {
    const t = QCAL.clean(text), R = { t, yr: null, leap: null, dates: [], anchors: [], months: [], needWeek: false, need: false, incl: null, status: 'ok', note: '' };
    const my = t.match(/(\d{4})\s*年/), mr = t.match(/民國\s*(\d{2,3})\s*年/);
    if (mr) R.yr = +mr[1] + 1911; else if (my) R.yr = +my[1];
    R.leap = /不是閏年|非閏年|平年/.test(t) ? 0 : /閏年/.test(t) ? 1 : null;
    R.needWeek = /星期|禮拜|週[一二三四五六日末]/.test(t);
    const re = /(?:(\d{4})\s*年\s*)?(\d{1,2})\s*月(?:份)?\s*(?:(\d{1,2})\s*[日號])?|(\d{1,2})\s*[日號]/g;
    let m, curM = null, yi = 0, prevM = null, prevEnd = 0;
    while ((m = re.exec(t))) {
      const pre = t.slice(Math.max(0, m.index - 4), m.index);
      if (/(星期|禮拜|週)\s*$/.test(pre)) continue;
      let mo = m[2] ? +m[2] : curM, d = m[3] ? +m[3] : m[4] ? +m[4] : null;
      if (!mo || mo < 1 || mo > 12) { if (m[4]) continue; continue; }
      if (m[1]) { R.yr = R.yr || +m[1]; yi = +m[1] - R.yr; }
      else if (m[2] && prevM && +m[2] < prevM && (/到|至|~|～|—|－/.test(t.slice(prevEnd, m.index)) || /隔年|明年|跨年|第二年|新年/.test(t))) yi++;
      if (d != null && (d < 1 || d > 31)) continue;
      const D = { yi, m: mo, d, at: m.index };
      R.dates.push(D); curM = mo; if (m[2]) prevM = mo; prevEnd = m.index + m[0].length;
      const post = t.slice(prevEnd, prevEnd + 14).match(/^[\s，,、）)」]*(?:是|為|那天是|那一天是|正好是|剛好是|恰好是)?\s*(?:星期|禮拜|週)([日天一二三四五六])/);
      if (post && d) R.anchors.push({ yi, m: mo, d, w: QCAL.W(post[1]) });
    }
    const pa = /(?:星期|禮拜|週)([日天一二三四五六])[，,、\s]*(?:是\s*)?(\d{1,2})\s*月\s*(\d{1,2})\s*[日號]/g; let q;
    while ((q = pa.exec(t))) R.anchors.push({ yi: 0, m: +q[2], d: +q[3], w: QCAL.W(q[1]) });
    const ds = R.dates.filter(x => x.m);
    R.need = ds.length > 0 && /星期|禮拜|週[一二三四五六日末]|幾天|哪幾[日天號]|哪一天|哪天|幾月幾[日號]|天[後后前]|明天|昨天|後天|前天|經過|相隔|過了|隔了|共有幾|第幾天|月底|月初|日曆|月曆|之間|一共|總共/.test(t) && !/記作|寫作|怎麼寫|讀作/.test(t);
    R.incl = /包含|含頭尾|頭尾都算|連.{0,6}(當天|那天|第一天|頭尾|今天)|一共|總共|共(有|要|是)?幾天|共.{0,4}天/.test(t) ? true : /相隔|經過|過了|隔了|差.?幾天|幾天[後后前]|天[後后前]/.test(t) ? false : null;
    if (!ds.length) return R;
    /* 要顯示的月份：從最早到最晚（含「幾天後／前」跨出去的月份），最多 4 個月 */
    const key = x => x.yi * 12 + x.m - 1, ks = ds.map(key); let lo = Math.min(...ks), hi = Math.max(...ks);
    const after = t.match(/(\d+)\s*天[後后]/), before = t.match(/(\d+)\s*天前/);
    const lenOf = k => QCAL.dim(R.yr != null ? R.yr + Math.floor(k / 12) : null, (k % 12 + 12) % 12 + 1, R.leap);
    if (after) { const last = ds.filter(x => key(x) === hi).map(x => x.d || 1).pop() || 1; let rest = last + +after[1], k = hi; while (rest > lenOf(k) && k - lo < 3) { rest -= lenOf(k); k++; } hi = k; }
    if (before) { const first = ds.filter(x => key(x) === lo).map(x => x.d || 1)[0] || 1; let rest = first - +before[1], k = lo; while (rest < 1 && hi - k < 3) { k--; rest += lenOf(k); } lo = k; }
    hi = Math.min(hi, lo + 3);
    const febX = [];
    for (let k = lo; k <= hi; k++) { const mo = (k % 12 + 12) % 12 + 1, y = R.yr != null ? R.yr + Math.floor(k / 12) : null; if (mo === 2 && y == null && R.leap == null) febX.push(k); R.months.push({ k, y, m: mo, n: lenOf(k), off: null }); }
    /* 每個月 1 日是星期幾：有年份用真正的曆法；沒年份但有「某日是星期幾」就往前後推；都沒有就不標星期 */
    if (R.yr != null) R.months.forEach(M => { M.off = QCAL.wd(M.y, M.m, 1); });
    else if (R.anchors.length) {
      const A = R.anchors[0], ak = key(A);
      const dayIdx = (k, d) => { let s = 0; if (k >= ak) { for (let j = ak; j < k; j++) s += lenOf(j); return s + d - A.d; } for (let j = k; j < ak; j++) s -= lenOf(j); return s + d - A.d; };
      R.months.forEach(M => { M.off = ((A.w + dayIdx(M.k, 1)) % 7 + 7) % 7; });
      if (febX.length && (ak < febX[febX.length - 1] || ak > febX[0])) R.note = '題目沒說是不是閏年，2 月先用 28 天排。';
    }
    if (R.needWeek && R.yr == null && !R.anchors.length) { R.status = 'pend'; R.note = '題目沒有給年份，也沒有「某一天是星期幾」，沒辦法排出正確的星期；先用不標星期的日期板。'; }
    else if (!R.note && febX.length) R.note = '題目沒說年份，2 月先用 28 天（閏年才有 29 日）。';
    return R;
  }
};

/* ---------- 題目專屬日曆：狀態、畫面、操作 ---------- */
let QCS = null;
const QC_MODES = [['s', '🟢 起點'], ['e', '🔴 終點'], ['c', '⭕ 圈選'], ['p', '🖍️ 塗色']];
function qcNew(R, kind) { return { R, kind, marks: {}, mode: 's', incl: R.incl == null ? false : R.incl, undo: [], redo: [], show: false, formal: false }; }
function qcCalHtml(R) {
  let ord = 0, h = '';
  R.months.forEach(M => {
    const wk = M.off != null, cap = `${M.y ? M.y + ' 年 ' : ''}${M.m} 月（${M.n} 天）`;
    let s = `<table class="nmcal qcal ${wk ? '' : 'nowk'}"><caption>${cap}</caption>`;
    if (wk) s += '<tr>' + QCAL.WD.split('').map((w, i) => `<th class="${i === 0 || i === 6 ? 'we' : ''}">${w}</th>`).join('') + '</tr>';
    s += '<tr>' + (wk ? '<td class="qce"></td>'.repeat(M.off) : '');
    for (let d = 1; d <= M.n; d++) {
      const c = wk ? (M.off + d - 1) % 7 : (d - 1) % 7, men = R.dates.some(x => x.m === M.m && x.d === d && x.yi === Math.floor(M.k / 12));
      s += `<td data-qd="${M.m}/${d}" data-qi="${ord + d}" tabindex="0" class="${men ? 'qm' : ''}">${d}</td>`;
      if (c === 6 && d < M.n) s += '</tr><tr>';
    }
    ord += M.n; h += s + '</tr></table>';
  });
  return h;
}
function qcBarHtml(S) {
  const pend = S.R.status === 'pend' && S.kind === 'own';
  return `<div class="qcbar" data-qcbar>${QC_MODES.map(([k, l]) => `<button class="qcb ${S.mode === k ? 'on' : ''}" data-qc="mode" data-v="${k}">${l}</button>`).join('')}
    <label class="qcincl"><input type="checkbox" data-qc="incl" ${S.incl ? 'checked' : ''}> 頭尾都算</label>
    <button class="qcb" data-qc="undo" title="復原">↶ 復原</button><button class="qcb" data-qc="redo" title="重做">↷ 重做</button><button class="qcb" data-qc="clr">🧽 清除標記</button><button class="qcb" data-qc="reset">🔁 重新操作</button>
    ${S.formal ? '' : '<button class="qcb cnt" data-qc="count">🔢 數一數</button>'}</div>
    ${pend ? `<div class="qcpend">⚠️ 待確認：${S.R.note}</div>` : S.R.note && S.kind === 'own' ? `<div class="qcnote">ℹ️ ${S.R.note}</div>` : ''}<div class="qcinfo" data-qcinfo></div>`;
}
function qcCells() { return [...document.querySelectorAll('#wsBody [data-qi]')]; }
function qcPaint() {
  if (!QCS) return; const M = QCS.marks, ords = Object.keys(M).map(Number), s = ords.find(o => M[o] === 's'), e = ords.find(o => M[o] === 'e');
  const [a, b] = s != null && e != null ? [Math.min(s, e), Math.max(s, e)] : [null, null];
  qcCells().forEach(td => { const o = +td.dataset.qi, k = M[o]; td.classList.toggle('qs', k === 's'); td.classList.toggle('qe', k === 'e'); td.classList.toggle('qc', k === 'c'); td.classList.toggle('qp', k === 'p'); td.classList.toggle('qmid', a != null && o > a && o < b); });
  document.querySelectorAll('#wsBody [data-qc="mode"]').forEach(x => x.classList.toggle('on', x.dataset.v === QCS.mode));
  const inf = document.querySelector('#wsBody [data-qcinfo]'); if (!inf) return;
  const lab = o => { const td = document.querySelector(`#wsBody [data-qi="${o}"]`); return td ? td.dataset.qd.replace('/', ' 月 ') + ' 日' : ''; };
  const cn = ords.filter(o => M[o] === 'c' || M[o] === 'p').length;
  let h = '';
  if (s != null) h += `<span class="qk s">起點 ${lab(s)}</span>`; if (e != null) h += `<span class="qk e">終點 ${lab(e)}</span>`; if (cn) h += `<span class="qk c">已圈／塗 ${cn} 天</span>`;
  if (QCS.show && a != null) h += `<b class="qk n">${QCS.incl ? `頭尾都算：共 ${b - a + 1} 天` : `不算第一天：經過 ${b - a} 天`}</b>`;
  else if (QCS.show && a == null) h += '<span class="qk">先點「起點」和「終點」兩個日期，再按「數一數」。</span>';
  inf.innerHTML = h || '<span class="qk">選一種標記，再點日期（可以拖曳一次選起點到終點）。</span>';
}
function qcSnap() { QCS.undo.push(JSON.stringify(QCS.marks)); if (QCS.undo.length > 60) QCS.undo.shift(); QCS.redo = []; }
function qcMark(o, mode, quiet) {
  if (!QCS || (CUR && CUR.busy)) return; if (!quiet) qcSnap(); const M = QCS.marks;
  if (mode === 's' || mode === 'e') { Object.keys(M).forEach(k => { if (M[k] === mode) delete M[k]; }); if (M[o] === mode) delete M[o]; else M[o] = mode; }
  else M[o] = M[o] === mode ? undefined : mode;
  Object.keys(M).forEach(k => { if (!M[k]) delete M[k]; }); QCS.show = false;
  if (typeof sfx === 'function') sfx('tap'); qcPaint(); if (typeof tbMarkUsed === 'function') tbMarkUsed();
}
function qcCmd(a, v) {
  if (!QCS) return;
  if (a === 'mode') QCS.mode = v;
  else if (a === 'incl') { QCS.incl = !!v; }
  else if (a === 'undo') { if (!QCS.undo.length) return; QCS.redo.push(JSON.stringify(QCS.marks)); QCS.marks = JSON.parse(QCS.undo.pop()); QCS.show = false; }
  else if (a === 'redo') { if (!QCS.redo.length) return; QCS.undo.push(JSON.stringify(QCS.marks)); QCS.marks = JSON.parse(QCS.redo.pop()); QCS.show = false; }
  else if (a === 'clr') { if (!Object.keys(QCS.marks).length) return; qcSnap(); QCS.marks = {}; QCS.show = false; }
  else if (a === 'reset') { QCS.marks = {}; QCS.undo = []; QCS.redo = []; QCS.mode = 's'; QCS.show = false; QCS.incl = QCS.R.incl == null ? false : QCS.R.incl; const cb = document.querySelector('#wsBody [data-qc="incl"]'); if (cb) cb.checked = QCS.incl; qzSet(document.querySelector('#wsBody .qcalbox, #wsBody .qpic.hascal'), 1, false); }
  else if (a === 'count') QCS.show = true;
  if (typeof sfx === 'function') sfx('tap'); qcPaint();
}
function qcBind(root) {
  if (!root || root._qcb) return; root._qcb = 1;
  root.addEventListener('click', e => { const b = e.target.closest('[data-qc]'); if (!b || b.tagName === 'INPUT') return; e.stopPropagation(); qcCmd(b.dataset.qc, b.dataset.v); });
  root.addEventListener('change', e => { const b = e.target.closest('[data-qc="incl"]'); if (b) qcCmd('incl', b.checked); });
  let drag = null; const cellAt = e => { const el = document.elementFromPoint(e.clientX, e.clientY); return el && el.closest ? el.closest('[data-qi]') : null; };
  root.addEventListener('pointerdown', e => { const td = e.target.closest('[data-qi]'); if (!td || !QCS) return; e.preventDefault(); const o = +td.dataset.qi;
    drag = { o0: o, last: o, mode: QCS.mode, erase: QCS.mode === 'p' && QCS.marks[o] === 'p', moved: false }; qcSnap();
    if (QCS.mode === 'p' || QCS.mode === 'c') { if (drag.erase) delete QCS.marks[o]; else QCS.marks[o] = QCS.mode === 'c' && QCS.marks[o] === 'c' ? (drag.erase = true, undefined) : QCS.mode; Object.keys(QCS.marks).forEach(k => { if (!QCS.marks[k]) delete QCS.marks[k]; }); qcPaint(); }
    try { root.setPointerCapture(e.pointerId); } catch (er) { } });
  root.addEventListener('pointermove', e => { if (!drag) return; const td = cellAt(e); if (!td) return; const o = +td.dataset.qi; if (o === drag.last) return; drag.last = o; drag.moved = true;
    if (drag.mode === 'p' || drag.mode === 'c') { if (drag.erase) delete QCS.marks[o]; else QCS.marks[o] = drag.mode; qcPaint(); }
    else { qcCells().forEach(c => c.classList.toggle('qdrag', +c.dataset.qi >= Math.min(drag.o0, o) && +c.dataset.qi <= Math.max(drag.o0, o))); } });
  const up = e => { if (!drag) return; const d = drag; drag = null; qcCells().forEach(c => c.classList.remove('qdrag')); QCS.show = false;
    if (d.mode === 's' || d.mode === 'e') {
      const M = QCS.marks, setK = (o, k) => { Object.keys(M).forEach(x => { if (M[x] === k) delete M[x]; }); M[o] = k; };
      if (d.moved && d.last !== d.o0) { setK(Math.min(d.o0, d.last), 's'); setK(Math.max(d.o0, d.last), 'e'); }
      else { if (M[d.o0] === d.mode) delete M[d.o0]; else setK(d.o0, d.mode); if (d.mode === 's' && !Object.values(M).includes('e')) QCS.mode = 'e'; }
    }
    if (typeof sfx === 'function') sfx('tap'); qcPaint(); if (typeof tbMarkUsed === 'function') tbMarkUsed(); };
  root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
  root.addEventListener('keydown', e => { const td = e.target.closest('[data-qi]'); if (!td) return; const o = +td.dataset.qi, mv = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (mv) { e.preventDefault(); const n = document.querySelector(`#wsBody [data-qi="${o + mv}"]`); if (n) n.focus(); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); qcMark(o, QCS.mode); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); qcCmd(e.shiftKey ? 'redo' : 'undo'); } });
}
/* 原月曆圖：在每一個日期格加透明點選區（data-qi），不改原本的日期與星期排列 */
function qcOverlay(box) {
  let ord = 0, n = 0;
  box.querySelectorAll('table.nmcal').forEach(tb => { let mx = 0, mo = '';
    const cap = tb.querySelector('caption'); const cm = cap && cap.textContent.match(/(\d{1,2})\s*月/); if (cm) mo = cm[1]; else { const cw = cap && cap.textContent.match(/([一二三四五六七八九十]+)\s*月/); if (cw) mo = '　一二三四五六七八九十'.indexOf(cw[1]) > 0 ? String('　一二三四五六七八九十'.indexOf(cw[1])) : cw[1] === '十一' ? '11' : cw[1] === '十二' ? '12' : ''; }
    tb.querySelectorAll('td').forEach(td => { const m = (td.firstChild && td.firstChild.nodeType === 3 ? td.firstChild.textContent : td.textContent).trim().match(/^(\d{1,2})/); if (!m) return; const d = +m[1]; td.dataset.qi = ord + d; td.dataset.qd = (mo || '?') + '/' + d; td.tabIndex = 0; mx = Math.max(mx, d); n++; });
    tb.classList.add('qcov'); ord += mx; });
  return n;
}
function qcSetup(q) {
  QCS = null; const wb = document.getElementById('wsBody'); if (!wb) return;
  const R = QCAL.parse(q.text), formal = !!(CUR && CUR.formal);
  const pic = wb.querySelector('.qpic');
  if (pic && pic.querySelector('table.nmcal')) {
    if (!qcOverlay(pic)) return; QCS = qcNew(R, 'img'); QCS.formal = formal; pic.classList.add('hascal');
    const zb = pic.querySelector(':scope > .qzbar'); (zb || pic.firstChild).insertAdjacentHTML(zb ? 'afterend' : 'beforebegin', qcBarHtml(QCS)); qcBind(pic); qcPaint(); return;
  }
  if (!R.need || !R.months.length) return;
  QCS = qcNew(R, 'own'); QCS.formal = formal;
  const box = document.createElement('div'); box.className = 'qcalbox qzbox';
  box.innerHTML = `<div class="qclab">📅 題目專屬日曆<small>${R.yr != null ? '依題目的年份排' : R.anchors.length ? '依題目給的星期推算' : '題目沒給年份，所以不標星期'}</small></div>${qcBarHtml(QCS)}<div class="qzin">${qcCalHtml(R)}</div>`;
  qzBar(box);
  const ref = wb.querySelector('.wtool, #tbx, .wans'); if (pic) pic.after(box); else if (ref) ref.before(box); else wb.appendChild(box);
  qcBind(box); qcPaint();
}

/* ---------- 圖片縮放／全螢幕 ---------- */
function qzSet(box, z, full) {
  if (!box) return; const inn = box.querySelector(':scope > .qzin'); z = Math.max(0.5, Math.min(3, Math.round(z * 100) / 100)); box.dataset.z = z;
  if (inn) inn.style.zoom = z === 1 ? '' : z; if (full != null) { box.classList.toggle('qzfull', !!full); document.body.classList.toggle('qzfullon', !!document.querySelector('.qzfull')); }
  const lb = box.querySelector('[data-qzv]'); if (lb) lb.textContent = Math.round(z * 100) + '%';
}
function qzBar(box) {
  if (box.querySelector(':scope > .qzbar')) return;
  box.insertAdjacentHTML('afterbegin', `<div class="qzbar"><button data-qz="out" title="縮小">－</button><b data-qzv>100%</b><button data-qz="in" title="放大">＋</button><button data-qz="full" title="全螢幕">⛶ 全螢幕</button><button data-qz="reset" title="復原大小">↺ 復原</button></div>`);
  box.addEventListener('click', e => { const b = e.target.closest('[data-qz]'); if (!b || b.closest('.qzbox') !== box) return; e.stopPropagation(); const z = +(box.dataset.z || 1), a = b.dataset.qz;
    if (a === 'in') qzSet(box, z + 0.25); else if (a === 'out') qzSet(box, z - 0.25); else if (a === 'full') qzSet(box, z, !box.classList.contains('qzfull')); else qzSet(box, 1, false);
    if (typeof sfx === 'function') sfx('tap'); });
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('.qzfull').forEach(b => qzSet(b, +(b.dataset.z || 1), false)); });

/* ---------- 版面重排 ---------- */
const QL_PICSEL = '.g1pic,table,figure,canvas,img,svg';
function qlMovePics(q) {
  const card = document.getElementById('card'), qt = card && card.querySelector('.q'), wb = document.getElementById('wsBody'); if (!qt || !wb) return [];
  /* <p class="q"> 裡不能放 <div>，瀏覽器會把圖擠到 <p> 後面，所以 .q 裡面和它後面（到說明列為止）都要找 */
  const scope = [qt]; for (let n = qt.nextElementSibling; n && !n.matches('.how,.svbox,.row,#fb,.chead') && !n.querySelector('input.num,.opts,.fields,.taps,.bills,.cbtns,.methods,.mixin,.dials'); n = n.nextElementSibling) scope.push(n);
  const got = [], isPic = el => { if (el.closest('.frac,.tbq,.qpref')) return false; const tg = el.tagName.toLowerCase();
    if (tg === 'img' || tg === 'svg') { const r = el.getBoundingClientRect(), w = +(el.getAttribute('width') || 0), h = +(el.getAttribute('height') || 0); if ((el.classList && [...el.classList].some(c => /^(ic|emo|emj)/.test(c))) || (Math.max(r.width, w) < 44 && Math.max(r.height, h) < 44)) return false; } return true; };
  scope.forEach((root, ri) => { const cand = ri && root.matches(QL_PICSEL) ? [root] : [...root.querySelectorAll(QL_PICSEL)];
    cand.forEach(el => { if (got.some(g => g.contains(el))) return; if (isPic(el)) got.push(el); }); });
  const out = got.map((el, i) => { const ph = document.createElement('span'); ph.className = 'qpref'; ph.textContent = `（見下方🖼️圖${i + 1}）`;
    if (el.parentElement === card) { qt.appendChild(ph); el.remove(); } else el.replaceWith(ph); return el; });
  scope.slice(1).forEach(n => { if (n.parentElement && !n.textContent.trim() && !n.querySelector('img,svg,table,canvas,button,input')) n.remove(); });
  return out;
}
function qlKeypad() {
  return `<div class="qkpad ${QL.kp ? 'on' : ''}">${'7894561230'.split('').map(d => `<button data-kp="${d}">${d}</button>`).join('')}<button data-kp=".">.</button><button data-kp="/">/</button><button data-kp="-">－</button><button data-kp="bs">⌫</button><button data-kp="clr">清除</button><button data-kp="tab">下一格 ➜</button></div>`;
}
function qlLayout() {
  const task = document.querySelector('.task.ws-task'), wb = document.getElementById('wsBody'), card = document.getElementById('card');
  document.querySelectorAll('#ansbar').forEach(x => x.remove()); document.body.classList.remove('qzfullon');
  if (!task || !wb || !card || !CUR || !CUR.qs) { if (task) task.classList.remove('qlay'); QCS = null; return; }
  const q = CUR.qs[CUR.i]; if (!q) return;
  task.classList.add('qlay');
  /* 1) 題目文字裡的圖 → 互動欄（照順序）；共用圖（承上題）沿用前一題的圖 */
  const moved = qlMovePics(q);
  let pic = wb.querySelector(':scope > .qpic');
  if (!pic && !moved.length && QL.last && QL.last.set === CUR.id && QL.last.i === CUR.i - 1 && /承上|上圖|同上圖|依上題|上題的圖|同一張圖|前一題的圖/.test(QCAL.clean(q.text))) {
    wb.insertAdjacentHTML('afterbegin', `<div class="qpic qshared">${QL.last.html}</div>`); pic = wb.querySelector(':scope > .qpic'); }
  if (moved.length) { if (!pic) { pic = document.createElement('div'); pic.className = 'qpic'; wb.prepend(pic); } const first = pic.firstChild; moved.forEach((el, i) => { const f = document.createElement('div'); f.className = 'qfig'; f.dataset.n = i + 1; f.appendChild(el); pic.insertBefore(f, first); }); }
  if (pic) {
    const inn = document.createElement('div'); inn.className = 'qzin'; while (pic.firstChild) inn.appendChild(pic.firstChild); pic.appendChild(inn); pic.classList.add('qzbox');
    if (inn.querySelectorAll(':scope > .qfig').length > 1 || (moved.length && inn.children.length > moved.length)) pic.classList.add('qmulti');
    qzBar(pic); QL.last = { set: CUR.id, i: CUR.i, html: inn.innerHTML };
  } else QL.last = { set: CUR.id, i: CUR.i, html: '' };
  /* 2) 題目專屬日曆 */
  try { qcSetup(q); } catch (e) { console.warn('qcal', e); }
  /* 3) 答案輸入區：搬到互動欄下方（搬節點，事件都還在） */
  const bar = document.createElement('section'); bar.className = 'ansbar'; bar.id = 'ansbar';
  bar.innerHTML = `<div class="anslab">✏️ 答案輸入區</div>`;
  const body = [...card.children].find(c => c.querySelector && c.querySelector('input.num,.opts,.fields,.taps,.bills,.cbtns,.methods,.mixin,.dials') && !c.classList.contains('chead'));
  const row = card.querySelector(':scope > .row'), fb = document.getElementById('fb');
  if (body) bar.appendChild(body);
  const wa = wb.querySelector(':scope > .wans'); if (!body && wa && wa.querySelector('.signs')) { bar.appendChild(wa); card.querySelectorAll('.how').forEach(h => { h.innerHTML = h.innerHTML.replace('在圖上點一塊木牌', '在下面的答案輸入區點一塊木牌'); }); }
  const hasNum = !!bar.querySelector('input.num:not([type=hidden])');
  if (hasNum) bar.insertAdjacentHTML('beforeend', `<div class="kprow"><button class="btn sm ghost" data-kpt>⌨️ 數字鍵盤</button></div>${qlKeypad()}`);
  if (row) bar.appendChild(row); if (fb) bar.appendChild(fb);
  wb.appendChild(bar);   /* 答案輸入區放在互動欄裡面的最下方；提示和解說在互動欄下面（原本的位置） */
  if (hasNum) qlBindKp(bar);
  if (!bar.querySelector('.wans,input.num,.opts,.fields,.signs') && !hasNum) bar.classList.add('slim');
  /* 4) 把「答案寫在右邊／下面」的說明改成新的位置 */
  card.querySelectorAll('.how').forEach(h => { h.innerHTML = h.innerHTML.replace(/右邊的直式格子/g, '互動欄的直式格子').replace(/答案寫在下面的格子/g, '答案寫在互動區下方的答案輸入區'); });
  wb.querySelectorAll('.wsthink').forEach(x => { x.textContent = '✏️ 在下面的答案輸入區輸入答案'; });
}
function qlBindKp(bar) {
  let last = bar.querySelector('input.num:not([type=hidden])');
  bar.addEventListener('focusin', e => { if (e.target.matches('input.num')) last = e.target; });
  bar.addEventListener('click', e => {
    const t = e.target.closest('[data-kpt]'); if (t) { QL.kp = !QL.kp; bar.querySelector('.qkpad').classList.toggle('on', QL.kp); return; }
    const b = e.target.closest('[data-kp]'); if (!b || !last || last.disabled) return; const k = b.dataset.kp, ins = [...bar.querySelectorAll('input.num:not([type=hidden])')];
    if (k === 'bs') last.value = last.value.slice(0, -1); else if (k === 'clr') last.value = ''; else if (k === 'tab') { const j = ins.indexOf(last); last = ins[(j + 1) % ins.length]; last.focus(); return; } else last.value += k;
    last.dispatchEvent(new Event('input', { bubbles: true })); if (typeof sfx === 'function') sfx('tap');
  });
}
{ const SQ = showQ; showQ = function (...a) { document.querySelectorAll('#ansbar').forEach(x => x.remove()); QCS = null; const r = SQ.apply(this, a); try { qlLayout(); } catch (e) { console.warn('qlay', e); } return r; }; }
{ const FT = finishTask; finishTask = function (...a) { document.querySelectorAll('#ansbar').forEach(x => x.remove()); const t = document.querySelector('.task.qlay'); if (t) t.classList.remove('qlay'); QCS = null; return FT.apply(this, a); }; }

/* ---------- 工具箱的日曆工具：依題目初始化，絕不使用系統日期 ---------- */
/* 沒有意義的主要互動教具不出現（例如：質因數分解卻給「比長短」、因數題給「情境圖」） */
function qlToolUseless(k, q) { if (!k || !q) return false; const t = String(q.text || '').replace(/<[^>]+>/g, '');
  if (k === 'cmpb') return !/比|哪一[個邊種]|最[大小多少長短高重輕]|夠|誰|多少|相差|差/.test(t) || /質因數|分解|連續整數|正立方體|x|ｘ/.test(t);
  if (k === 'scene' || k === 'obj') return /因數|倍數|質數|表示什麼/.test(t) && !/每|袋|盒|包|組/.test(t);
  return false; }
const qcWill = q => { if (!q) return false; if (/nmcal/.test((q.pic || '') + (q.text || ''))) return true; const R = QCAL.parse(q.text); return R.need && R.months.length > 0; };
function qcPatchTool() {
  if (typeof tbSuggest === 'function' && !tbSuggest._q) { const F = tbSuggest; tbSuggest = function (q, ...a) { const r = F.call(this, q, ...a); return r === 'cal' && qcWill(q) ? null : r; }; tbSuggest._q = 1; }
  if (typeof mxPick === 'function' && !mxPick._q) { const F = mxPick; mxPick = function (q, ...a) { const r = F.call(this, q, ...a); if (r === 'cal' && qcWill(q)) return null; return qlToolUseless(r, q) ? null : r; }; mxPick._q = 1; }
  if (typeof TOOLS === 'undefined' || !TOOLS.cal || TOOLS.cal._q) return; const T = TOOLS.cal;
  T._q = 1; T.tip = '依題目的年份、月份排日曆。點兩個日期可以看相隔幾天；題目沒給年份時不標星期。按 ◀ ▶ 換月份。';
  T.init = function (q) { const R = QCAL.parse((q && q.text) || ''), M = R.months[0], an = R.anchors[0], m0 = M ? M.m : (R.dates[0] && R.dates[0].m) || 1;
    return { y: M ? M.y : R.yr, m: m0, k: M ? M.k : m0 - 1, off0: M ? M.off : null, an: an || null, yr: R.yr, leap: R.leap, sel: [] }; };
  const L = (S, j) => QCAL.dim(S.yr != null ? S.yr + Math.floor(j / 12) : null, (j % 12 + 12) % 12 + 1, S.leap);
  const ord = (S, k, d) => { let s = 0; if (k >= 0) { for (let j = 0; j < k; j++) s += L(S, j); } else { for (let j = k; j < 0; j++) s -= L(S, j); } return s + d; };
  const off = S => { if (S.y) return QCAL.wd(S.y, S.m, 1); if (!S.an) return null; const ak = S.an.yi * 12 + S.an.m - 1; return ((S.an.w + ord(S, S.k, 1) - ord(S, ak, S.an.d)) % 7 + 7) % 7; };
  const pk = v => String(v).split(':').map(Number), lab = v => { const [k, d] = pk(v); return `${(k % 12 + 12) % 12 + 1} 月 ${d} 日`; };
  const gap = S => { const [a, b] = S.sel.map(v => { const [k, d] = pk(v); return ord(S, k, d); }).sort((x, y) => x - y); return b - a; };
  T.html = function (S) { const f = off(S), n = L(S, S.k), wk = f != null;
    let g = `<table class="t9cal ${wk ? '' : 'nowk'}">` + (wk ? '<tr>' + QCAL.WD.split('').map(w => `<th>${w}</th>`).join('') + '</tr>' : '') + '<tr>' + (wk ? '<td></td>'.repeat(f) : '');
    for (let d = 1; d <= n; d++) { const c = wk ? (f + d - 1) % 7 : (d - 1) % 7, kk = `${S.k}:${d}`, on = S.sel.includes(kk); g += `<td class="${on ? 'on' : ''} ${wk && (c === 0 || c === 6) ? 'we' : ''}" data-ta="day" data-tv="${kk}">${d}</td>`; if (c === 6 && d < n) g += '</tr><tr>'; }
    let info = '';
    if (S.sel.length === 2) { const d = gap(S); info = `<div class="ckwin">相隔 ${d} 天；包含頭尾共 ${d + 1} 天</div>`; }
    else if (S.sel.length === 1) { const [k, d] = pk(S.sel[0]); info = k === S.k && wk ? `<div class="t9rule">${lab(S.sel[0])} 是星期${QCAL.WD[(f + d - 1) % 7]}</div>` : `<div class="t9rule">已選 ${lab(S.sel[0])}${wk ? '' : '（題目沒給年份，不標星期）'}</div>`; }
    return `<div class="tbrow">${tbBtn('mo', -1, '◀', 'sm')}<b class="t9mon">${S.y ? S.y + ' 年 ' : ''}${S.m} 月（${n} 天）</b>${tbBtn('mo', 1, '▶', 'sm')}${S.sel.length ? tbBtn('clr', 0, '清除', 'sm') : ''}</div>${wk ? '' : '<div class="t9rule">題目沒給年份和星期，所以這是不標星期的日期板</div>'}${g}</tr></table>${info}`; };
  T.read = function (S) { return S.sel.length === 2 ? `相隔 <b>${gap(S)}</b> 天` : '點兩個日期算天數'; };
  T.act = function (S, a, v) { if (a === 'mo') { S.k += v; S.m += v; if (S.m < 1) { S.m = 12; if (S.y) S.y--; } if (S.m > 12) { S.m = 1; if (S.y) S.y++; } return; }
    if (a === 'day') { v = String(v); if (S.sel.includes(v)) S.sel = S.sel.filter(x => x !== v); else { S.sel.push(v); if (S.sel.length > 2) S.sel.shift(); } return; } if (a === 'clr') { S.sel = []; return; } return false; };
}
{ const SQ2 = showQ; showQ = function (...a) { try { qcPatchTool(); } catch (e) { } return SQ2.apply(this, a); }; }
try { qcPatchTool(); } catch (e) { }
if (typeof loadMod === 'function') { const LM = loadMod; loadMod = function (...a) { return Promise.resolve(LM.apply(this, a)).then(r => { try { qcPatchTool(); } catch (e) { } return r; }); }; }

/* ---------- 點一點數一數：題目圖上有 data-cnt 的東西都可以點（再點一次取消），旁邊顯示已經點了幾個 ---------- */
function qlCountBind() {
  const wb = document.getElementById('wsBody'); if (!wb) return; const items = wb.querySelectorAll('[data-cnt]'); if (!items.length || wb.querySelector('.cntbar')) return;
  const box = items[0].closest('.qzin, .qpic, .g1pic') || wb; const hist = wb._cntH = [];
  box.insertAdjacentHTML('afterbegin', `<div class="cntbar"><span>👆 點一點，數一數：已點 <b class="cntn">0</b> 個</span><button type="button" class="cntb" data-cntu>↩ 復原</button><button type="button" class="cntb" data-cntc>🧽 清除</button></div>`);
  if (wb._cntL) return; wb._cntL = 1;
  const upd = () => { const n = wb.querySelectorAll('[data-cnt].cntck').length; wb.querySelectorAll('.cntn').forEach(x => x.textContent = n); };
  wb.addEventListener('click', e => {
    if (CUR && CUR.busy) return;
    const hist = wb._cntH || (wb._cntH = []), t = e.target.closest('[data-cnt]'), u = e.target.closest('[data-cntu]'), c = e.target.closest('[data-cntc]');
    if (t) { t.classList.toggle('cntck'); hist.push(t); if (typeof sfx === 'function') sfx('tap'); upd(); }
    else if (u) { const x = hist.pop(); if (x) { x.classList.toggle('cntck'); upd(); if (typeof sfx === 'function') sfx('tap'); } else if (typeof sfx === 'function') sfx('bad'); }
    else if (c) { wb.querySelectorAll('[data-cnt].cntck').forEach(x => x.classList.remove('cntck')); hist.length = 0; upd(); if (typeof sfx === 'function') sfx('tap'); }
  });
}
{ const SQ3 = showQ; showQ = function (...a) { const r = SQ3.apply(this, a); try { qlCountBind(); } catch (e) { console.warn('cnt', e); } return r; }; }

/* ---------- 全遊戲互動規則的安全網：看起來能點的按鈕，點了一定要有回饋 ----------
 * 點下去 350 毫秒內畫面沒有任何變化、也沒有音效，就讓按鈕輕輕搖一下，並在旁邊說明為什麼現在不能用。 */
{ let SFXN = 0; if (typeof sfx === 'function' && !sfx.__n) { const F = sfx; sfx = function () { SFXN++; return F.apply(this, arguments); }; sfx.__n = 1; }
  const why = b => { const t = (b.textContent || '') + ' ' + (b.title || '') + ' ' + (b.dataset.ta || '') + (b.dataset.qc || '') + (b.dataset.ck || '') + (b.dataset.ln || '') + (b.dataset.pg || '');
    if (b.dataset.nope) return b.dataset.nope; if (/上一步|復原|undo/.test(t)) return '還沒有可以復原的步驟'; if (/重做|redo/.test(t)) return '沒有可以重做的步驟'; if (/清除|clr|清空/.test(t)) return '已經是空的了';
    if (/好了|確認|檢查|提交|chk/.test(t)) return '先完成上面的作答，再按這裡'; if (/提示|tip|hint/.test(t)) return '提示已經全部打開了'; if (/放大|縮小|＋|－|\+|-/.test(t)) return '已經到最大（最小）了'; return '現在還不能用這個，先完成前面的步驟'; };
  let tipT = 0; const tip = (b, msg) => { let el = document.getElementById('nopeTip'); if (!el) { el = document.createElement('div'); el.id = 'nopeTip'; document.body.appendChild(el); } const r = b.getBoundingClientRect(); el.textContent = msg; el.style.left = Math.max(8, Math.min(innerWidth - 220, r.left + r.width / 2 - 100)) + 'px'; el.style.top = Math.max(8, r.top - 40) + 'px'; el.classList.add('on'); clearTimeout(tipT); tipT = setTimeout(() => el.classList.remove('on'), 1500); };
  document.addEventListener('click', e => { const b = e.target.closest('button,[role="button"],.btn'); if (!b || b.disabled || b.closest('#nopeTip')) return;
    let n = 0; const s0 = SFXN, mo = new MutationObserver(m => { n += m.filter(x => !(x.target && x.target.id === 'nopeTip') && !(x.type === 'attributes' && x.attributeName === 'style' && x.target.closest && x.target.closest('.hint-glow,.guide,.gd'))).length; }); mo.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
    const scr = typeof SCREEN !== 'undefined' ? SCREEN : '';
    setTimeout(() => { mo.disconnect(); if (n || SFXN !== s0 || (typeof SCREEN !== 'undefined' && SCREEN !== scr) || !document.body.contains(b)) return; b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); tip(b, why(b)); }, 350); }, true);
}

/* ================= 公告牌改版：森林冒險任務公會 =================
 * 所有任務都從實際題庫（BANK_BY）自動建立：年級、單元、類型、題數、星星、進度都不寫死。
 * 三種顯示模式（任務卡片／冒險地圖／簡潔列表）共用同一份教材與玩家進度。
 * 進度：ST.best / ST.rec / ST.resume（原本的）；收藏、上次挑戰：ST.quest；
 * 寶箱領取：ST.xpDone['qb:…']（雲端依編號合併，換裝置也不會重複領取）。
 * 素材：assets/qb/qb_{frame,scroll,card,chest,node,sign}.webp（每張 2 列 5 欄的合併圖）。 */
const QB = { g: 0, cat: 'math', view: '', open: {}, st: 'all', ty: 'all', q: '', quick: '', det: null, n: {} };
const QB_TH = { 1: ['嫩芽花園', '🌼', 0, 6], 2: ['蜜糖丘陵', '🍯', 8, 1], 3: ['溪流工坊', '⚙️', 1, 7], 4: ['晶石山谷', '💎', 4, 5], 5: ['月光港灣', '⚓', 7, 2], 6: ['星空古樹', '🌌', 5, 8] };   /* 名稱、圖示、年級木牌、單元寶箱 */
const QB_TY = { prac: ['基礎練習回', 0, 1], mix: ['綜合回', 3, 8], adv: ['進階挑戰', 5, 2], ult: ['終極挑戰', 9, 6], game: ['冒險小遊戲', 1, 5] };   /* 名稱、卡片框、地圖節點 */
const QB_STN = { lock: '尚未解鎖', fresh: '新解鎖', new: '尚未挑戰', prog: '進行中', fix: '尚待訂正', clear: '已通關', three: '三星通關', perfect: '完美通關' };
const QB_UNIT_REW = { leaf: 30, xp: 20, seed: 2 }, QB_GRADE_REW = { leaf: 150, xp: 60, seed: 5, furn: 1 }, QB_MYS_REW = { leaf: 25, xp: 15 };
const qbSp = (sh, i, cls = '', ex = '') => `<i class="qbsp qb-${sh} ${cls}" style="background-position:${(i % 5) * 25}% ${Math.floor(i / 5) * 100}%" ${ex}></i>`;
const qbEsc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function qbS() { ST.quest = ST.quest && typeof ST.quest === 'object' ? ST.quest : {}; const Q = ST.quest; Q.fav = Q.fav || {}; return Q; }

/* ---------- 由題庫自動建立任務 ---------- */
function qbType(B) {
  const g = B.group || '';
  if (B.mode === 'fin') return 'ult'; if (B.chal) return /總挑戰|年級/.test(B.title + g) ? 'ult' : 'adv';
  if (/綜合回/.test(g)) return 'mix'; if (/進階挑戰/.test(g)) return 'adv';
  if (B.game || B.mode || /互動遊戲|橡實倉庫|小任務/.test(g)) return 'game';
  if (/^(非數 )?\d-\d+-\d+/.test(g)) return 'prac'; return 'game';
}
function qbAll() {
  if (QB._all) return QB._all; const out = [];
  Object.values(typeof BANK_BY === 'object' ? BANK_BY : {}).forEach((B, ord) => {
    if (!B || !B.id || typeof B.gen !== 'function') return;
    const g0 = B.group || '', um = g0.match(/^(?:非數 )?(\d)-(\d+)/), gm = g0.match(/^(\d) 年級/);
    const grade = +(B.grade || (um && um[1]) || (gm && gm[1]) || (/開心農場/.test(g0) ? 2 : 0)); if (!(grade >= 1 && grade <= 6)) return;
    const ty = qbType(B), unit = um ? `${um[1]}-${um[2]}` : '', sub = (g0.match(/^(?:非數 )?\d-\d+-\d+\s*(.*)$/) || [])[1] || '';
    out.push({ id: B.id, B, cat: B.nm ? 'nm' : 'math', g: grade, unit, ty, sub, code: (g0.match(/^(?:非數 )?(\d-\d+(?:-\d+)?)/) || [])[1] || '', ord });
  });
  return QB._all = out;
}
function qbN(T) { if (QB.n[T.id] == null) { try { QB.n[T.id] = T.B.gen().length; } catch (e) { QB.n[T.id] = 0; } } return QB.n[T.id]; }
function qbGameName(T) {
  const th = QB_TH[T.g] || ['森林', '🌳'], t = T.B.title || '', sub = t.replace(/^練習回\s*/, '') || T.sub;
  if (T.cat === 'nm') return T.ty === 'prac' ? `🧭 ${T.sub.trim() || '探索'}・${t}` : T.ty === 'ult' ? `👑 傳奇探索・${th[0]}` : `🔮 探索試煉・${sub}`;
  return { prac: `${th[1]} ${th[0]}巡邏・${sub}`, mix: `💠 藍寶石試煉・${t}`, adv: `🔮 紫晶魔法門・${t}`, ult: `👑 傳奇終章・${th[0]}`, game: `🎮 ${t}` }[T.ty];
}
function qbStat(T) {
  const k = 'bank:' + T.id, st = +(ST.best && ST.best[k]) || 0, r = (ST.rec && ST.rec[k]) || null, n = qbN(T), R = ST.resume && ST.resume[T.id];
  const prog = R && R.qs && R.i > 0 && R.i < R.qs.length ? R.i : 0;
  let s = st >= 3 ? (r && r.plays && !(r.retry + r.hint + r.shown) ? 'perfect' : 'three') : st >= 1 ? (r && r.shown ? 'fix' : 'clear') : prog ? 'prog' : 'new';
  if (T.ty === 'ult' && T.cat === 'math' && typeof modeDoneAll === 'function' && typeof FIN_NEED !== 'undefined' && modeDoneAll(T.g) < FIN_NEED && !st) s = 'lock';
  else if (T.ty === 'ult' && s === 'new') s = 'fresh';
  if (prog && st) s = 'prog';
  return { st, n, done: st ? n : prog, prog, s, total: R && R.qs ? R.qs.length : n, plays: r ? r.plays : 0 };
}
const qbList = (cat, g) => qbAll().filter(T => T.cat === cat && (!g || T.g === g));
function qbUnits(cat, g) {
  const L = qbList(cat, g), U = {}, order = [];
  L.forEach(T => { const k = T.unit || '★'; if (!U[k]) { U[k] = []; order.push(k); } U[k].push(T); });
  const tyO = { prac: 0, mix: 1, adv: 2, game: 3, ult: 4 };
  order.sort((a, b) => a === '★' ? 1 : b === '★' ? -1 : a.localeCompare(b, 'en', { numeric: true }));
  return order.map(k => ({ k, g, cat, sets: U[k].slice().sort((a, b) => (tyO[a.ty] - tyO[b.ty]) || a.ord - b.ord) }));
}
function qbUnitName(U) {
  if (U.k === '★') return U.cat === 'nm' ? '年級總挑戰' : `${U.g} 年級冒險：小遊戲與年級結局`;
  const subs = [...new Set(U.sets.filter(T => T.ty === 'prac').map(T => T.sub.trim()).filter(Boolean))]; return subs.join('・') || '單元任務';
}
/* 單元寶箱：該單元的練習回、綜合回都拿到 1 星以上；年級寶庫：該年級每個單元寶箱都打開 */
const qbChestKey = U => `qb:${U.cat}:${U.k === '★' ? 'adv' + U.g : U.k}`, qbVaultKey = (cat, g) => `qb:${cat}:vault${g}`;
const qbClaimed = k => !!(ST.xpDone && ST.xpDone[k]);
function qbChestNeed(U) { return U.sets.filter(T => T.ty === 'prac' || T.ty === 'mix' || (U.k === '★' && T.ty === 'ult')); }
function qbChestState(U) { const need = qbChestNeed(U); if (!need.length) return null; const ok = need.filter(T => qbStat(T).st >= 1).length; return { need: need.length, ok, key: qbChestKey(U), claimed: qbClaimed(qbChestKey(U)), ready: ok >= need.length }; }
function qbVaultState(cat, g) { const C = qbUnits(cat, g).map(qbChestState).filter(Boolean); if (!C.length) return null; const ok = C.filter(c => c.claimed).length; return { need: C.length, ok, key: qbVaultKey(cat, g), claimed: qbClaimed(qbVaultKey(cat, g)), ready: ok >= C.length }; }

/* ---------- 老師指定任務（沿用非數教師後台的「作業指派」，數學單元的代碼是 M:年級-單元） ---------- */
function qbHw() { let C = null; try { C = typeof nmCfg === 'function' ? nmCfg() : JSON.parse(localStorage.getItem('mfv-nm-cfg') || 'null'); } catch (e) { } const now = Date.now();
  return ((C && C.hw) || []).filter(h => !h.due || new Date(h.due + 'T23:59:59').getTime() >= now - 86400000 * 3); }
function qbHwOf(T) { return qbHw().find(h => h.unit === 'M:' + T.unit || h.unit === 'S:' + T.id || (T.cat === 'nm' && typeof NM_UNITS !== 'undefined' && (NM_UNITS.find(U => U.key === h.unit) || {}).no === T.unit)); }
let QB_HWT = 0; function qbHwRefresh() { if (Date.now() - QB_HWT < 60000 || typeof gasUrl !== 'function' || !gasUrl() || typeof gasSend !== 'function') return; QB_HWT = Date.now();
  gasSend({ action: 'nmcfg', u: ST.uid || '' }).then(j => { if (j && j.ok && j.cfg) { try { localStorage.setItem('mfv-nm-cfg', JSON.stringify(Object.assign(JSON.parse(localStorage.getItem('mfv-nm-cfg') || '{}'), j.cfg))); } catch (e) { } if (typeof NM === 'object') NM.cfg = null; if (document.querySelector('.qbwrap')) qbRender(); } }).catch(() => { }); }

/* ---------- 神祕任務：同一年級拿到 4 個以上三星後出現，每天換一個 ---------- */
function qbMystery(cat, g) {
  const L = qbList(cat, g), three = L.filter(T => qbStat(T).st >= 3).length; if (three < 4) return null;
  const pool = L.filter(T => (T.ty === 'adv' || T.ty === 'mix') && qbStat(T).st < 3); const day = typeof dayKey === 'function' ? dayKey() : '';
  const key = `qb:mys:${cat}${g}:${day}`; if (!pool.length) return null; let h = 0; for (const c of day + g + cat) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const T = pool[h % pool.length]; return { T, key, claimed: qbClaimed(key) };
}

/* ---------- 畫面 ---------- */
function qbOpen(o) {
  o = o || {}; const Q = qbS(); QB._all = null;
  QB.g = o.g || QB.g || Math.min(6, Math.max(1, ST.grade || 4)); QB.cat = o.cat || QB.cat || 'math'; QB.view = Q.view || 'card'; QB.quick = o.quick || ''; QB.det = null;
  if (!QB.opened) { QB.opened = 1; const T = qbFirstTodo(QB.cat, QB.g); if (T) QB.open[`${QB.cat}${QB.g}:${T.unit || '★'}`] = 1; }
  modal('<div class="qbwrap"></div>', 'wide qbm'); qbRender(); qbHwRefresh(); const mb = document.getElementById('mbox'); if (mb) { mb.scrollTop = 0; requestAnimationFrame(() => { mb.scrollTop = 0; }); }
}
function qbFirstTodo(cat, g) { const Q = qbS(), last = Q.last && qbAll().find(T => T.id === Q.last && T.cat === cat && T.g === g); if (last && qbStat(last).st < 3) return last; return qbList(cat, g).find(T => qbStat(T).st < 1 && qbStat(T).s !== 'lock') || null; }
function qbStars(st, anim) { return `<span class="qbst ${anim && st >= 3 ? 'lit' : ''}">${[1, 2, 3].map(i => `<b class="${i <= st ? 'on' : ''}" style="--d:${i * 0.18}s">★</b>`).join('')}</span>`; }
function qbRew(T, S) { if (T.ty === 'game' && !T.B.mode) return '🍃 葉子幣'; if (!S.st) return `首次通關 XP+${T.ty === 'ult' ? (typeof XP_FIN !== 'undefined' ? XP_FIN : 60) : (typeof XP_FIRST !== 'undefined' ? XP_FIRST : 30)}・🍃約 ${S.n * 3 + 5}`; return S.st < 3 ? `三星有機會得到家具・複習 XP+${typeof XP_REVIEW !== 'undefined' ? XP_REVIEW : 10}` : `複習 XP+${typeof XP_REVIEW !== 'undefined' ? XP_REVIEW : 10}・🍃`; }
function qbCard(T) {
  const S = qbStat(T), Q = qbS(), hw = qbHwOf(T), ty = QB_TY[T.ty], fav = Q.fav[T.id];
  return `<div class="qbcard s-${S.s} t-${T.ty}" data-qbd="${T.id}" tabindex="0">${qbSp('card', ty[1], 'qbframe')}
    <div class="qbin"><div class="qbtop"><span class="qbcode">${qbEsc(T.code || (QB_TH[T.g] || [''])[0])}</span><span class="qbty">${ty[0]}</span>${fav ? '<span class="qbfav">❤</span>' : ''}</div>
      <b class="qbgame">${qbEsc(qbGameName(T))}</b><small class="qbori">📖 ${qbEsc(T.B.group.replace(/^(非數 )?\d-\d+(-\d+)?\s*/, '') || T.B.group)}｜${qbEsc(T.B.title)}</small>
      <div class="qbmeta"><span>${S.n} 題</span><span>完成 ${S.done}/${S.n}</span>${qbStars(S.st, 1)}</div>
      <div class="qbrw">🎁 ${qbRew(T, S)}</div>
      <div class="qbfoot"><span class="qbsn">${QB_STN[S.s]}</span><button class="qbgo" data-qbgo="${T.id}" ${S.s === 'lock' ? 'disabled' : ''}>${S.s === 'lock' ? '🔒 未解鎖' : S.s === 'prog' ? '▶ 繼續' : S.st ? '🔁 再挑戰' : '⚔️ 接取任務'}</button></div></div>
    ${hw ? `<span class="qbhw">📌 老師指定${hw.due ? `・${hw.due.slice(5).replace('-', '/')} 前` : ''}</span>` : ''}${S.st >= 1 ? `<span class="qbstamp">${S.st >= 3 ? '滿星' : '通關'}</span>` : ''}${S.s === 'fix' ? '<span class="qbstamp fix">訂正</span>' : ''}${S.s === 'lock' ? '<span class="qblock">🔒</span>' : ''}</div>`;
}
function qbChestHtml(C, sp, lab) {
  if (!C) return ''; const cls = C.claimed ? 'open' : C.ready ? 'ready' : 'lockc';
  return `<button class="qbchest ${cls}" data-qbc="${C.key}" title="${lab}">${C.claimed ? qbSp('node', 7) : qbSp('chest', sp)}<small>${C.claimed ? '已開啟' : C.ready ? '🎁 領取' : `${C.ok}/${C.need}`}</small></button>`;
}
function qbUnitHtml(U) {
  const k = `${U.cat}${U.g}:${U.k}`, open = QB.open[k], L = U.sets.filter(qbPass), C = qbChestState(U);
  if (!L.length && (QB.st !== 'all' || QB.ty !== 'all' || QB.q)) return '';
  const done = U.sets.filter(T => qbStat(T).st >= 1).length, stars = U.sets.reduce((a, T) => a + qbStat(T).st, 0);
  const rew = U.k === '★' ? '' : `<small class="qbrewp">寶箱：🍃${QB_UNIT_REW.leaf}・XP+${QB_UNIT_REW.xp}・種子×${QB_UNIT_REW.seed}${U.cat === 'nm' ? '・單元徽章在探索島領取' : ''}</small>`;
  return `<section class="qbunit ${open ? 'on' : ''}"><div class="qbuh" data-qbu="${k}">${qbSp('sign', U.k === '★' ? 9 : 4, 'qbuic')}<div class="qbut"><b>${U.k === '★' ? '🏰' : U.k} ${qbEsc(qbUnitName(U))}</b><small>已完成 ${done}/${U.sets.length}・⭐ ${stars}/${U.sets.length * 3}</small>${rew}</div>
    <div class="qbubar"><i style="width:${U.sets.length ? done / U.sets.length * 100 : 0}%"></i></div>${qbChestHtml(C, (QB_TH[U.g] || [])[3] || 0, '單元寶箱')}<span class="qbarr">${open ? '▲' : '▼'}</span></div>
    ${open ? `<div class="qbgrid">${L.map(qbCard).join('')}</div>` : ''}</section>`;
}
function qbPass(T) {
  const S = qbStat(T);
  if (QB.ty !== 'all' && T.ty !== QB.ty) return false;
  if (QB.st !== 'all') { const m = { new: ['new', 'fresh'], prog: ['prog'], fix: ['fix'], clear: ['clear', 'three', 'perfect', 'fix'], three: ['three', 'perfect'], notthree: ['new', 'fresh', 'prog', 'fix', 'clear'] }[QB.st] || []; if (!m.includes(S.s)) return false; }
  if (QB.q) { const t = (T.code + ' ' + T.B.group + ' ' + T.B.title + ' ' + qbGameName(T)).toLowerCase(); if (!QB.q.toLowerCase().split(/\s+/).every(w => t.includes(w))) return false; }
  return true;
}
function qbMapHtml(Us) {
  return `<div class="qbmap">${Us.map((U, ui) => { const C = qbChestState(U), L = U.sets.filter(qbPass); if (!L.length) return '';
    return `<div class="qbroad ${ui % 2 ? 'rev' : ''}"><div class="qbrlab">${U.k === '★' ? '🏰 年級冒險' : U.k}<small>${qbEsc(qbUnitName(U))}</small></div><div class="qbnodes">${qbSp('node', 0, 'qbstart')}${L.map(T => { const S = qbStat(T);
      return `<button class="qbnode s-${S.s}" data-qbd="${T.id}">${qbSp('node', S.st >= 3 && T.ty !== 'ult' ? 3 : QB_TY[T.ty][2])}<small>${qbEsc((T.ty === 'prac' ? T.B.title.replace(/^練習回\s*/, '') || T.sub : T.B.title).slice(0, 10))}</small>${qbStars(S.st)}${S.s === 'lock' ? '<span class="qblock">🔒</span>' : ''}</button>`; }).join('<span class="qbpath"></span>')}${C ? '<span class="qbpath"></span>' + qbChestHtml(C, (QB_TH[U.g] || [])[3] || 0, '單元寶箱') : ''}</div></div>`; }).join('')}
    ${(() => { const V = qbVaultState(QB.cat, QB.g); return V ? `<div class="qbroad vault"><div class="qbrlab">👑 年級寶庫<small>打開這個年級所有的單元寶箱</small></div><div class="qbnodes">${qbSp('node', 9, 'qbstart')}<span class="qbpath"></span>${qbChestHtml(V, 9, '年級寶庫')}</div></div>` : ''; })()}</div>`;
}
function qbListHtml(Us) {
  const rows = Us.map(U => U.sets.filter(qbPass).map(T => { const S = qbStat(T); return `<tr class="s-${S.s}"><td>${qbEsc(T.code || '—')}</td><td>${qbEsc(T.B.group)}<br><small>${qbEsc(T.B.title)}</small></td><td>${QB_TY[T.ty][0]}</td><td>${S.n}</td><td>${S.done}/${S.n}</td><td>${qbStars(S.st)}</td><td>${QB_STN[S.s]}</td><td><button class="btn sm" data-qbgo="${T.id}" ${S.s === 'lock' ? 'disabled' : ''}>${S.st ? '再挑戰' : '開始'}</button></td></tr>`; }).join('')).join('');
  return `<div class="tbl qbtbl"><table><tr><th>編號</th><th>教材名稱</th><th>類型</th><th>題數</th><th>完成</th><th>最高星星</th><th>狀態</th><th></th></tr>${rows || '<tr><td colspan="8">沒有符合條件的任務</td></tr>'}</table></div>`;
}
const QB_QUICK = [['cont', '繼續冒險', 'sign', 8], ['daily', '每日推薦', 'sign', 1], ['hw', '老師指定', 'sign', 6], ['star', '滿星挑戰', 'node', 3], ['fix', '錯題回訪', 'scroll', 3], ['fav', '任務收藏', 'sign', 3], ['mys', '神祕任務', 'node', 5], ['exam', '正式檢測', 'card', 2]];
function qbQuickList(k) {
  const L = qbList(QB.cat, QB.g);
  if (k === 'star') return L.filter(T => { const s = qbStat(T).st; return s >= 1 && s < 3; });
  if (k === 'fix') return L.filter(T => { const S = qbStat(T), r = ST.rec && ST.rec['bank:' + T.id]; return S.st < 3 && r && (r.shown || r.hint); }).sort((a, b) => ((ST.rec['bank:' + b.id] || {}).shown || 0) - ((ST.rec['bank:' + a.id] || {}).shown || 0));
  if (k === 'fav') return qbAll().filter(T => qbS().fav[T.id]);
  if (k === 'hw') return qbAll().filter(T => T.cat === QB.cat && qbHwOf(T));
  return [];
}
function qbRender() {
  const box = document.querySelector('.qbwrap'); if (!box) return; const g = QB.g, cat = QB.cat, th = QB_TH[g], Us = qbUnits(cat, g), L = qbList(cat, g);
  const ss = L.map(qbStat), done = ss.filter(s => s.st >= 1).length, stars = ss.reduce((a, s) => a + s.st, 0), full = ss.filter(s => s.st >= 3).length;
  const gd = typeof guideHtml === 'function' && typeof gdCur === 'function' ? (() => { try { return guideHtml(gdCur({ friend: 'hedgehog', fname: '刺蝟老師' }, 'board')); } catch (e) { return ''; } })() : '';
  const gname = (() => { try { return gdCur({ friend: 'hedgehog', fname: '刺蝟老師' }, 'board').name; } catch (e) { return '刺蝟老師'; } })();
  const tip = !L.length ? '這個年級的教材還在準備中，先到其他年級冒險吧！' : done === 0 ? `歡迎來到${th[0]}！先接取第一張任務卡，展開你的冒險。` : full === L.length ? '太厲害了！這個年級的任務全部滿星！' : `完成森林任務，收集更多冒險星星！還有 ${L.length - full} 個任務可以挑戰滿星。`;
  const V = qbVaultState(cat, g), M = qbMystery(cat, g);
  let body = '';
  if (QB.quick) {
    const nm = (QB_QUICK.find(x => x[0] === QB.quick) || [])[1] || '';
    let inner = '';
    if (QB.quick === 'mys') inner = M ? `<div class="qbmys">${qbSp('node', 5, 'qbmysic')}<div><b>🔮 今天的神祕任務</b><p>完成這張任務並拿到三星，就能打開神祕獎勵（🍃${QB_MYS_REW.leaf}・XP+${QB_MYS_REW.xp}）。</p>${M.claimed ? '<p class="qbok">✅ 今天的神祕獎勵已經領取</p>' : qbStat(M.T).st >= 3 ? `<button class="btn main" data-qbc="${M.key}">🎁 領取神祕獎勵</button>` : ''}</div></div><div class="qbgrid">${qbCard(M.T)}</div>` : `<p class="qbempty">在這個年級拿到 <b>4 個三星任務</b>，神祕任務就會出現（目前 ${full} 個）。</p>`;
    else { const QL2 = qbQuickList(QB.quick); inner = QL2.length ? `<div class="qbgrid">${QL2.map(qbCard).join('')}</div>` : `<p class="qbempty">${{ star: '目前沒有「通關但還沒滿星」的任務。', fix: '目前沒有需要訂正複習的任務，繼續保持！', fav: '還沒有收藏任務：打開任務卷軸，按「❤ 收藏」。', hw: '老師目前沒有指定任務。' }[QB.quick] || ''}</p>`; }
    body = `<div class="qbqhead"><button class="btn sm" data-qbq="">⬅ 回到任務牆</button><b>${nm}</b></div>${inner}`;
  } else if (!L.length) body = `<div class="qbempty big">${qbSp('sign', 5, 'qbemic')}<p>${cat === 'nm' ? `${th[0]}的非數教材還沒有匯入。老師可以在「非數探索島」的教師後台匯入教材。` : '這個年級的教材還在準備中。'}</p></div>`;
  else if (QB.view === 'map') body = qbMapHtml(Us);
  else if (QB.view === 'list') body = qbListHtml(Us);
  else body = Us.map(qbUnitHtml).join('') + (V ? `<section class="qbvault">${qbSp('node', 9, 'qbvic')}<div><b>👑 ${th[0]}・年級寶庫</b><small>打開這個年級所有的單元寶箱（${V.ok}/${V.need}）就能領取：🍃${QB_GRADE_REW.leaf}・XP+${QB_GRADE_REW.xp}・稀有家具×${QB_GRADE_REW.furn}・種子×${QB_GRADE_REW.seed}</small></div>${qbChestHtml(V, 9, '年級寶庫')}</section>` : '');
  box.innerHTML = `<header class="qbhero">${qbSp('frame', 6, 'qbheroL')}<div class="qbtitle"><h2>森林冒險任務公會</h2><small>選擇任務，展開你的學習冒險</small></div>${qbSp('frame', 9, 'qbheroR')}</header>
    <div class="qbcats"><button class="qbcat ${cat === 'math' ? 'on' : ''}" data-qbcat="math">⚔️ 數學冒險</button><button class="qbcat ${cat === 'nm' ? 'on' : ''}" data-qbcat="nm">🧭 非數探索</button></div>
    <nav class="qbgrades">${[1, 2, 3, 4, 5, 6].map(x => { const n = qbList(cat, x).length; return `<button class="qbgr ${x === g ? 'on' : ''} ${n ? '' : 'empty'}" data-qbg="${x}">${qbSp('frame', QB_TH[x][2], 'qbgric')}<span><b>${x}年級</b><small>${QB_TH[x][0]}</small></span></button>`; }).join('')}</nav>
    <div class="qbstats"><div class="qbsc"><small>已完成任務</small><b>${done}/${L.length}</b></div><div class="qbsc"><small>冒險星星</small><b>${stars}/${L.length * 3}</b></div><div class="qbsc"><small>滿星任務</small><b>${full}</b></div><div class="qbguide">${gd}<p><b>${qbEsc(gname)}</b>：${tip}</p></div></div>
    <div class="qbquick">${QB_QUICK.map(([k, n, sh, i]) => `<button class="qbqk ${QB.quick === k ? 'on' : ''} ${k === 'mys' && M && !M.claimed ? 'glow' : ''}" data-qbq="${k}">${qbSp(sh, i, 'qbqic')}<span>${n}</span>${k === 'hw' && qbQuickList('hw').length ? `<em>${qbQuickList('hw').length}</em>` : ''}</button>`).join('')}</div>
    ${QB.quick ? '' : `<div class="qbtools"><div class="qbviews">${[['card', '🃏 任務卡片'], ['map', '🗺️ 冒險地圖'], ['list', '📋 簡潔列表']].map(([k, n]) => `<button class="${QB.view === k ? 'on' : ''}" data-qbv="${k}">${n}</button>`).join('')}</div>
      <input class="qbsearch" placeholder="🔍 搜尋單元編號或名稱" value="${qbEsc(QB.q)}"><select data-qbf="st">${[['all', '全部狀態'], ['new', '尚未挑戰'], ['prog', '進行中'], ['fix', '尚待訂正'], ['clear', '已通關'], ['three', '三星通關'], ['notthree', '還沒滿星']].map(([k, n]) => `<option value="${k}" ${QB.st === k ? 'selected' : ''}>${n}</option>`).join('')}</select><select data-qbf="ty">${[['all', '全部類型']].concat(Object.entries(QB_TY).map(([k, v]) => [k, v[0]])).map(([k, n]) => `<option value="${k}" ${QB.ty === k ? 'selected' : ''}>${n}</option>`).join('')}</select>${QB.view === 'card' ? '<button class="btn sm" data-qbx="1">全部展開</button><button class="btn sm" data-qbx="0">全部收合</button>' : ''}</div>`}
    <div class="qbbody v-${QB.view}">${body}</div>${QB.det ? qbDetHtml(QB.det) : ''}`;
  qbBind(box);
}
function qbDetHtml(id) {
  const T = qbAll().find(x => x.id === id); if (!T) return ''; const S = qbStat(T), fav = qbS().fav[id], hw = qbHwOf(T);
  return `<div class="qbdet" data-qbclose="1"><div class="qbscroll sc${T.ty === 'ult' ? 6 : T.ty === 'adv' ? 1 : 3}">${qbSp('scroll', T.ty === 'ult' ? 6 : T.ty === 'adv' ? 1 : 3, 'qbscbg')}<button class="qbx" data-qbclose="1">✕</button><div class="qbscin">
    <small class="qbty2">${QB_TY[T.ty][0]}・${qbEsc(T.code)}</small><h3>${qbEsc(qbGameName(T))}</h3>
    <p class="qbori2">📖 原始教材：<b>${qbEsc(T.B.group)}</b>｜${qbEsc(T.B.title)}</p>
    <div class="qbdrow"><span>題數 <b>${S.n}</b></span><span>最高 ${qbStars(S.st, 1)}</span><span>${QB_STN[S.s]}</span></div>
    <div class="qbprog"><i style="width:${S.n ? S.done / S.n * 100 : 0}%"></i><span>學習進度 ${S.done}/${S.n}${S.prog ? `（上次做到第 ${S.prog + 1} 題）` : ''}</span></div>
    <p class="qbrw2">🎁 ${qbRew(T, S)}</p>${hw ? `<p class="qbhw2">📌 老師指定${hw.due ? `，期限 ${hw.due}` : ''}${hw.note ? `：${qbEsc(hw.note)}` : ''}</p>` : ''}
    <div class="qbdbtn">${S.s === 'lock' ? `<p class="qbempty">🔒 先完成 ${typeof FIN_NEED !== 'undefined' ? FIN_NEED : 5} 個${(QB_TH[T.g] || [''])[0]}小遊戲才能挑戰年級結局。</p>` : S.prog ? `<button class="btn main" data-qbgo="${id}">▶ 繼續上次的任務</button><button class="btn" data-qbre="${id}">🔁 重新挑戰</button>` : `<button class="btn main" data-qbgo="${id}">${S.st ? '🔁 再次挑戰' : '⚔️ 開始挑戰'}</button>`}<button class="btn ${fav ? 'on' : ''}" data-qbfav="${id}">${fav ? '💔 取消收藏' : '❤ 收藏'}</button></div></div></div></div>`;
}
function qbGo(id, fresh) {
  const T = qbAll().find(x => x.id === id); if (!T || qbStat(T).s === 'lock') { if (typeof sfx === 'function') sfx('bad'); return; }
  const Q = qbS(); Q.last = id; Q.lastT = Date.now(); save(); closeModal(); startTask(id, fresh ? false : undefined);
}
function qbBind(box) {
  const on = (sel, fn) => box.querySelectorAll(sel).forEach(el => el.addEventListener('click', e => { e.stopPropagation(); if (typeof sfx === 'function') sfx('tap'); fn(el, e); }));
  on('[data-qbcat]', el => { QB.cat = el.dataset.qbcat; QB.quick = ''; qbRender(); });
  on('[data-qbg]', el => { QB.g = +el.dataset.qbg; QB.quick = ''; const T = qbFirstTodo(QB.cat, QB.g); if (T) QB.open[`${QB.cat}${QB.g}:${T.unit || '★'}`] = 1; qbRender(); });
  on('[data-qbu]', el => { const k = el.dataset.qbu; QB.open[k] = !QB.open[k]; qbRender(); });
  on('[data-qbx]', el => { const o = el.dataset.qbx === '1'; qbUnits(QB.cat, QB.g).forEach(U => { QB.open[`${U.cat}${U.g}:${U.k}`] = o; }); qbRender(); });
  on('[data-qbv]', el => { QB.view = el.dataset.qbv; qbS().view = QB.view; save(); qbRender(); });
  on('[data-qbd]', el => { QB.det = el.dataset.qbd; qbRender(); });
  on('[data-qbgo]', el => qbGo(el.dataset.qbgo));
  on('[data-qbre]', el => qbGo(el.dataset.qbre, true));
  on('[data-qbfav]', el => { const Q = qbS(), id = el.dataset.qbfav; if (Q.fav[id]) delete Q.fav[id]; else Q.fav[id] = 1; save(); toast(Q.fav[id] ? '❤ 已收藏，可以在「任務收藏」找到' : '已取消收藏'); qbRender(); });
  on('[data-qbclose]', (el, e) => { if (e.target !== el && !el.classList.contains('qbx')) return; QB.det = null; qbRender(); });
  on('[data-qbc]', el => qbClaim(el.dataset.qbc));
  on('[data-qbq]', el => { const k = el.dataset.qbq;
    if (k === 'cont') { const Q = qbS(), T = Q.last && qbAll().find(x => x.id === Q.last), R = T ? T : qbFirstTodo(QB.cat, QB.g); if (R) { QB.det = R.id; QB.g = R.g; QB.cat = R.cat; QB.quick = ''; qbRender(); } else toast('還沒有冒險紀錄，先接取一張任務卡吧！'); return; }
    if (k === 'daily') { closeModal(); openToday(); return; }
    if (k === 'exam') { closeModal(); if (typeof openExam === 'function') openExam(); return; }
    QB.quick = QB.quick === k ? '' : k; qbRender(); });
  box.querySelectorAll('[data-qbd]').forEach(el => el.addEventListener('keydown', e => { if (e.key === 'Enter') { QB.det = el.dataset.qbd; qbRender(); } }));
  const s = box.querySelector('.qbsearch'); if (s) { s.addEventListener('compositionstart', () => { s._ime = 1; }); s.addEventListener('compositionend', () => { s._ime = 0; s.dispatchEvent(new Event('input')); }); } if (s) s.addEventListener('input', e => { if (e.isComposing || s._ime) return; QB.q = s.value.trim(); const pos = s.selectionStart; if (QB.q) qbUnits(QB.cat, QB.g).forEach(U => { QB.open[`${U.cat}${U.g}:${U.k}`] = 1; }); qbRender(); const s2 = document.querySelector('.qbsearch'); if (s2) { s2.focus(); try { s2.setSelectionRange(pos, pos); } catch (e) { } } });
  box.querySelectorAll('[data-qbf]').forEach(el => el.addEventListener('change', () => { QB[el.dataset.qbf] = el.value; if (el.value !== 'all') qbUnits(QB.cat, QB.g).forEach(U => { QB.open[`${U.cat}${U.g}:${U.k}`] = 1; }); qbRender(); }));
  const det = box.querySelector('.qbdet .qbgo, .qbdet .btn.main'); if (det) try { det.focus({ preventScroll: true }); } catch (e) { }
}

/* ---------- 寶箱領取（不會重複領取；雲端依編號合併） ---------- */
function qbClaim(key) {
  if (qbClaimed(key)) { toast('這個寶箱已經領取過了'); return; }
  let rew = null, sp = 0, title = '';
  const mU = key.match(/^qb:(math|nm):(\d-\d+|adv\d)$/), mV = key.match(/^qb:(math|nm):vault(\d)$/), mM = key.match(/^qb:mys:(math|nm)(\d):/);
  if (mU) { const g = mU[2].startsWith('adv') ? +mU[2].slice(3) : +mU[2][0], U = qbUnits(mU[1], g).find(u => qbChestKey(u) === key), C = U && qbChestState(U); if (!C || !C.ready) { toast(`先完成這個單元的練習回和綜合回（${C ? C.ok + '/' + C.need : ''}）`); return; } rew = QB_UNIT_REW; sp = (QB_TH[g] || [])[3] || 0; title = `${U.k === '★' ? '年級冒險' : U.k + ' 單元'}寶箱`; }
  else if (mV) { const V = qbVaultState(mV[1], +mV[2]); if (!V || !V.ready) { toast(`先打開這個年級所有的單元寶箱（${V ? V.ok + '/' + V.need : ''}）`); return; } rew = QB_GRADE_REW; sp = 9; title = `${QB_TH[+mV[2]][0]}・年級寶庫`; }
  else if (mM) { const M = qbMystery(mM[1], +mM[2]); if (!M || M.key !== key || qbStat(M.T).st < 3) { toast('先把神祕任務拿到三星'); return; } rew = QB_MYS_REW; sp = 8; title = '神祕任務獎勵'; }
  if (!rew) return;
  if (typeof xpEnsure === 'function') xpEnsure(); ST.xpDone = ST.xpDone || {}; ST.xpDone[key] = 1;
  const got = [];
  if (rew.leaf) { ST.leaves = (+ST.leaves || 0) + rew.leaf; got.push(`🍃 葉子幣 ×${rew.leaf}`); }
  if (rew.xp && typeof xpGain === 'function') { const r = xpGain(rew.xp, title); try { if (typeof syXpOp === 'function') syXpOp(r, 'first', key); } catch (e) { } got.push(`⭐ 經驗值 +${rew.xp}`); }
  if (rew.seed && typeof farmData === 'function' && typeof CROPS === 'object') { const F = farmData(), ks = Object.keys(CROPS).filter(k => (CROPS[k].lv || 1) <= (F.lv || 1)); for (let i = 0; i < rew.seed; i++) { const k = ks[Math.floor(Math.random() * ks.length)]; F.seeds[k] = (F.seeds[k] || 0) + 1; got.push(`${CROPS[k].e || '🌱'} ${CROPS[k].n}種子 ×1`); } }
  if (rew.furn && typeof awardFurniture === 'function') { const f = awardFurniture(3, true, 3); if (f && typeof FURN === 'object') got.push(`🛋️ 家具「${(FURN[f] || {}).n || f}」（放進小屋背包）`); }
  save(); if (typeof hud === 'function') hud(); if (typeof sfx === 'function') sfx('win');
  if (typeof lbMark === 'function') try { lbMark(); } catch (e) { }
  const box = document.querySelector('.qbwrap'); if (!box) return;
  box.insertAdjacentHTML('beforeend', `<div class="qbdet qbopen" data-qbclose="1"><div class="qbchestfx"><div class="qbcfx1">${qbSp('chest', sp, 'qbcbig')}</div><div class="qbcfx2">${qbSp('node', 7, 'qbcbig')}</div><h3>🎉 ${qbEsc(title)}打開了！</h3><ul>${got.map(x => `<li>${qbEsc(x)}</li>`).join('')}</ul><button class="btn main" data-qbok="1">太棒了！</button></div></div>`);
  const ok = box.querySelector('[data-qbok]'); ok.onclick = e => { e.stopPropagation(); qbRender(); };
  box.querySelector('.qbopen').onclick = e => { if (e.target.classList.contains('qbopen')) qbRender(); };
}

/* ---------- 接到原本的系統 ---------- */
openBoard = function (tab) { qbOpen(typeof tab === 'object' ? tab : {}); };
{ const ST0 = startTask; startTask = function (id, ...a) { try { if (typeof BANK_BY === 'object' && BANK_BY[id] && ST) { const Q = qbS(); Q.last = id; Q.lastT = Date.now(); } } catch (e) { } const B = typeof BANK_BY === 'object' && BANK_BY[id]; if (B && (B.nm || B.nmt) && typeof KINDS === 'object' && !KINDS.nmclk && typeof loadMod === 'function') { loadMod('nonmath').then(() => ST0.call(this, id, ...a)).catch(() => toast('網路不穩，請再點一次')); return; } return ST0.call(this, id, ...a); }; }

/* 進入關卡或學習檢測前，確定數學工具模組已經載入 */
(() => { const need = fn => function (...a) { if (window.TOOLS_READY) return fn.apply(this, a); try { toast('🎒 工具箱準備中…'); } catch (e) {} loadMod('math-tools').then(() => fn.apply(this, a)).catch(() => { try { toast('網路不穩，請再點一次'); } catch (e) {} }); };
  startTask = need(startTask); if (typeof exRun === 'function') exRun = need(exRun);
  const pre = () => setTimeout(() => loadMod('math-tools').catch(() => {}), 400); if (document.readyState === 'complete') pre(); else window.addEventListener('load', pre); })();
