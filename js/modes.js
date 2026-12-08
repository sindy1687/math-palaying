'use strict';
/* ================= 一～九年級：五種玩法＋年級結局 ================= */
const MR = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const MP = a => a[Math.floor(Math.random() * a.length)];
const MS = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
const fr = (n, d) => { const g = gcd(n, d) || 1; return `${n / g}/${d / g}`; };
const frH = (n, d) => d === 1 ? `${n}` : `<span class="fr"><i>${n}</i><i>${d}</i></span>`;
const parseInt2 = id => { const el = document.getElementById(id); if (!el) return null; const m = el.value.replace(/[－−]/g, '-').match(/-?\d+/); return m ? parseInt(m[0], 10) : null; };

/* ---------- 年級名稱 ---------- */
const GNAME = { 1: '嫩芽花園', 2: '蜜糖丘陵', 3: '溪流工坊', 4: '晶石山谷', 5: '月光港灣', 6: '星空古樹', 7: '古藤學院', 8: '幾何遺跡', 9: '晨曦群島' };
WORLD9.forEach(G => { G.name = GNAME[G.g]; });
const GTHEME = { 1: ['meadow', 'bunny', '小兔老師'], 2: ['farm', 'bear', '小熊老師'], 3: ['pond', 'capy', '水豚老師'], 4: ['workshop', 'hedgehog', '刺蝟老師'], 5: ['pond', 'fox', '狐狸老師'], 6: ['forest', 'owl', '貓頭鷹老師'], 7: ['forest', 'squirrel', '松鼠老師'], 8: ['workshop', 'capy', '水豚老師'], 9: ['meadow', 'fox', '狐狸老師'] };
const LANDMARK = { 1: ['花園門', 'f_s67'], 2: ['麵包鐘塔', 'house1'], 3: ['溪流水車', 'pond_s'], 4: ['晶石橋', 'f_q111'], 5: ['港灣燈塔', 'f_n70'], 6: ['星空古樹', 'f_q71'], 7: ['學院鐘盤', 'house2'], 8: ['遺跡石門', 'f_s72'], 9: ['群島燈塔', 'house3'] };

/* ================= 數線冒險（KINDS.nl） ================= */
/* 位置都用「第幾小格」k 表示，值 = k / d */
function nlLab(q, k) {
  const v = k / q.d;
  if (q.fmt === 'int' || q.fmt === 'neg') return String(k);
  if (Number.isInteger(v)) return String(v);
  if (q.fmt === 'dec') return v.toFixed(1);
  return '';
}
function nlVal(q, k) { if (q.fmt === 'int' || q.fmt === 'neg') return String(k); if (q.fmt === 'dec') return (k / q.d).toFixed(1); return k % q.d === 0 ? String(k / q.d) : fr(k, q.d); }
KINDS.nl = {
  html(q) {
    const btns = q.mode === 'jump' ? `<div class="jbtns">${q.btns.map(b => `<button class="btn jb ${b.v > 0 ? 'main' : ''}" data-nj="${b.v}">${b.t}</button>`).join('')}<button class="btn jb ghost" data-nj="0">↩ 退回一步</button></div>` : '';
    const ans = q.mode === 'jump' ? `<div class="ansrow">${q.who || '停在'} <input class="num big" id="a0" inputmode="text" autocomplete="off" placeholder="?"> ${q.unit || ''}</div>`
      : `<div class="ansrow">${q.mode === 'seg' ? '👆 點數線上的一段（兩個整數之間）' : '👆 點數線或拖動標記，放到正確的位置'}　<b id="nlRead" class="mir"></b></div>`;
    return `<div class="jl"><div class="jwrap" id="jwrap"><svg id="nlsvg"></svg></div>${btns}${ans}</div>`;
  },
  bind(q) {
    CUR.nl = { pos: q.mode === 'jump' ? q.start : null, steps: [] }; this.draw(q, CUR.nl.pos);
    WSQ('[data-nj]').forEach(b => b.onclick = () => {
      if (CUR.busy) return; const S = CUR.nl, v = +b.dataset.nj, from = S.pos;
      if (!v) { if (!S.steps.length) return; S.pos -= S.steps.pop(); sfx('tap'); }
      else { if (S.pos + v > q.hi || S.pos + v < q.lo) return toast('數線到這裡就結束了！'); S.steps.push(v); S.pos += v; sfx(Math.abs(v) >= q.d * 5 || Math.abs(v) >= 5 ? 'ok' : 'tap'); }
      this.draw(q, from);
    });
    const inp = $('#a0'); if (inp) { inp.addEventListener('input', () => inp.classList.remove('bad')); inp.addEventListener('keydown', e => { if (e.key === 'Enter') check(); }); }
    const svg = $('#nlsvg');
    if (q.mode !== 'jump') { let dragging = false;
      const at = e => { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const p = pt.matrixTransform(svg.getScreenCTM().inverse()); const k = (p.x - 30) / this.U(q) + q.lo; return q.mode === 'seg' ? Math.max(q.lo, Math.min(q.hi - 1, Math.floor(k))) : Math.max(q.lo, Math.min(q.hi, Math.round(k))); };
      svg.addEventListener('pointerdown', e => { if (CUR.busy) return; dragging = true; const k = at(e); const from = CUR.nl.pos; CUR.nl.pos = k; this.draw(q, from); sfx('tap'); });
      svg.addEventListener('pointermove', e => { if (!dragging || CUR.busy) return; const k = at(e); if (k !== CUR.nl.pos) { CUR.nl.pos = k; this.draw(q, k); } });
      window.addEventListener('pointerup', () => dragging = false); }
  },
  U: q => Math.max(30, Math.min(130, 680 / (q.hi - q.lo))),
  draw(q, from) {
    const U = this.U(q), X = k => 30 + (k - q.lo) * U, Y = 130, W = X(q.hi) + 34, S = CUR.nl;
    let s = `<path d="M${X(q.lo) - 12} ${Y} L${X(q.hi) + 12} ${Y}" stroke="#8b6a4f" stroke-width="4" stroke-linecap="round"/>`;
    if (q.mode === 'seg' && S.pos !== null) s += `<rect x="${X(S.pos)}" y="${Y - 14}" width="${U}" height="28" rx="8" fill="#ffe27a" opacity=".85"/>`;
    for (let k = q.lo; k <= q.hi; k++) { const major = (q.fmt === 'int' || q.fmt === 'neg') ? k % 10 === 0 || k === q.lo || k === q.hi || (q.hi - q.lo <= 24) : k % q.d === 0, x = X(k), lab = q.labAll || major ? nlLab(q, k) : '';
      s += `<path d="M${x} ${Y - (k % q.d === 0 || (q.fmt === 'int' && k % 10 === 0) ? 18 : 9)} L${x} ${Y + (k % q.d === 0 ? 18 : 9)}" stroke="${k === 0 && q.fmt === 'neg' ? '#c0563c' : '#8b6a4f'}" stroke-width="${k % q.d === 0 ? 3.4 : 2}"/>`;
      if (lab !== '') s += `<text x="${x}" y="${Y + 42}" text-anchor="middle" font-size="${(k % q.d === 0 && q.d > 1) || k % 10 === 0 ? 20 : 15}" font-weight="${k % 10 === 0 || q.d > 1 ? 900 : 600}" fill="${k < 0 ? '#3f6fb0' : '#6b4a33'}">${lab}</text>`; }
    if (q.mode === 'jump') { let p = q.start; S.steps.forEach((v, i) => { const x0 = X(p), x1 = X(p + v), h = Math.min(80, 18 + Math.abs(v) * U * 0.35);
      s += `<path d="M${x0} ${Y - 4} Q${(x0 + x1) / 2} ${Y - h * 2} ${x1} ${Y - 4}" fill="none" stroke="${v > 0 ? '#e88aa8' : '#7cb7e0'}" stroke-width="3.4" ${i === S.steps.length - 1 ? 'class="jarc"' : ''}/><text x="${(x0 + x1) / 2}" y="${Y - h - 6}" text-anchor="middle" font-size="15" font-weight="900" fill="${v > 0 ? '#d0607f' : '#3f86b8'}">${v > 0 ? '＋' : '－'}${Math.abs(v) / q.d}</text>`; p += v; }); }
    const hero0 = q.hero && SC_DIM[q.hero] ? `<svg x="-30" y="-64" width="60" height="64" viewBox="0 0 ${SC_DIM[q.hero].join(' ')}"><use href="#sc-${q.hero}"/></svg>` : `<circle r="12" fill="#f6a9c4" stroke="#8b6a4f" stroke-width="3"/>`;
    /* 青蛙原圖頭朝左：翻成頭朝右（＋的方向）；移動時有跳起來的動畫 */
    const hero = `<g class="${from != null && from !== S.pos ? 'nlhop' : ''}"><g${/frog/.test(q.hero || '') ? ' transform="scale(-1 1)"' : ''}>${hero0}</g></g>`;
    if (S.pos !== null && q.mode !== 'seg') s += `<g id="nlh" style="transform:translate(${X(from == null ? S.pos : from)}px,${Y - 6}px);transition:transform .4s cubic-bezier(.3,1.4,.5,1)">${q.mode === 'place' ? `<path d="M0 0 L-10 -18 L10 -18Z" fill="#f0a92b"/>` : ''}<g transform="translate(0 ${q.mode === 'place' ? -16 : 0})">${hero}</g></g>`;
    const svg = $('#nlsvg'); if (!svg) return; svg.setAttribute('viewBox', `0 0 ${W} 190`); svg.setAttribute('width', W); svg.setAttribute('height', 190); svg.innerHTML = s;
    requestAnimationFrame(() => { const g = $('#nlh'); if (g) g.style.transform = `translate(${X(S.pos)}px,${Y - 6}px)`; const w = $('#jwrap'); if (w && S.pos !== null) w.scrollTo({ left: X(S.pos) - w.clientWidth / 2, behavior: 'smooth' }); });
    const r = $('#nlRead'); if (r) r.innerHTML = S.pos === null ? '' : q.mode === 'seg' ? `你選了 ${S.pos} 和 ${S.pos + 1} 之間` : '已放好，按「確認答案」';
  },
  check(q) {
    const S = CUR.nl;
    if (q.mode === 'jump') { const v = parseInt2('a0'); if (!S.steps.length) return { empty: true, msg: '先按按鈕，讓角色移動！' }; if (v === null) return { empty: true, msg: '把停下來的數字填進格子！' };
      const moved = S.pos - q.start, need = q.target - q.start;
      if (moved !== need) return { ok: false, why: Math.sign(moved) !== Math.sign(need) && moved ? '方向好像反了，再看一次題目要往哪邊走。' : `你移動了 ${Math.abs(moved) / q.d}，題目要移動 ${Math.abs(need) / q.d}，可以按「退回一步」修正。` };
      if (v * 1 !== q.target / q.d) { $('#a0').classList.add('bad'); return { ok: false, why: '再看看角色腳下的數字。' }; }
      CUR.lbType = 'jump'; CUR.lbt = (CUR.lbt || 0) + S.steps.length; return { ok: true }; }
    if (S.pos === null) return { empty: true, msg: '先在數線上點一下！' };
    if (S.pos === q.target) return { ok: true };
    return { ok: false, why: q.mode === 'seg' ? q.whyTip || '先找出比它小、比它大的完全平方數。' : q.whyTip || `每一小格是 ${frH(1, q.d)}，從 0 開始一格一格數。` };
  },
  show(q) { const from = CUR.nl.pos; CUR.nl.pos = q.target; if (q.mode === 'jump') { CUR.nl.steps = [q.target - q.start]; const el = $('#a0'); if (el) el.value = q.target / q.d; } this.draw(q, from); },
  ans: q => q.ansText || nlVal(q, q.target)
};
const NLQ = (o) => Object.assign({ kind: 'nl', d: 1, fmt: 'int', how: '👇 在數線上操作，答案在最下面', explain: '' }, o);
const NL = {
  1: () => Array.from({ length: 5 }, (_, i) => { const back = i >= 3, s = back ? MR(9, 20) : MR(0, 12), n = MR(2, 7), t = back ? s - n : s + n;
    return NLQ({ mode: 'jump', lo: 0, hi: 20, start: s, target: t, hero: 'ch_frog4', btns: [{ v: -1, t: '⬅ 後退 1' }, { v: 1, t: '前進 1 ➡' }, { v: 2, t: '前進 2 ➡' }],
      text: `小青蛙在荷葉 <b>${s}</b>，${back ? `往後退 <b>${n}</b> 格` : `往前跳 <b>${n}</b> 格`}。會停在哪片荷葉？`, explain: `${s} ${back ? '－' : '＋'} ${n} ＝ <b>${t}</b>` }); }),
  2: () => Array.from({ length: 5 }, (_, i) => { let s, b; do { s = i < 2 ? MR(80, 99) : MR(105, 175); b = MR(11, 25); } while (s + b > 200 || b % 10 === 0);
    return NLQ({ mode: 'jump', lo: Math.floor(s / 10) * 10 - 2, hi: Math.min(202, Math.ceil((s + b + 1) / 10) * 10 + 6), start: s, target: s + b, hero: 'au_squirrel', btns: [{ v: 1, t: '🐿️ 跳 1' }, { v: 10, t: '🐿️ 跳 10' }],
      text: `<span class="bigeq">${s} ＋ ${b} ＝ □</span>松鼠從 <b>${s}</b> 出發，選擇跳 1 或跳 10，跳到答案！`, explain: `${s} ＋ ${b} ＝ <b>${s + b}</b>（可以先跳 10 再跳 1，也可以反過來）` }); }),
  3: () => Array.from({ length: 5 }, () => { const d = MP([3, 4, 5, 6, 8]), n = MR(1, d - 1);
    return NLQ({ mode: 'place', lo: 0, hi: d, d, fmt: 'frac', target: n, hero: 'au_acorn', text: `溪石橋從 0 到 1 平分成 <b>${d}</b> 段。把橡實放在 ${frH(n, d)} 的石頭上！`, explain: `每一段是 ${frH(1, d)}，從 0 數 ${n} 段就是 ${frH(n, d)}` }); }),
  4: () => Array.from({ length: 5 }, () => { const t = MR(3, 29); return NLQ({ mode: 'place', lo: 0, hi: 30, d: 10, fmt: 'dec', target: t, hero: 'au_pinecone', text: `每一小格是 0.1。把礦車停在 <b>${(t / 10).toFixed(1)}</b>！`, explain: `${Math.floor(t / 10)} 再往右 ${t % 10} 小格 → <b>${(t / 10).toFixed(1)}</b>` }); }),
  5: () => Array.from({ length: 5 }, () => { const [a, b] = MP([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [2, 5]]), k = MP([2, 3]), d = b * k;
    return NLQ({ mode: 'place', lo: 0, hi: d, d, fmt: 'frac', target: a * k, hero: 'au_acorn', text: `渡船在 ${frH(a, b)} 和 ${frH(a * k, d)} 停在同一個碼頭。數線平分成 ${d} 格，把渡船放到那個碼頭！`, explain: `${frH(a, b)} ＝ ${frH(a * k, d)}（分子分母同乘 ${k}）` }); }),
  6: () => Array.from({ length: 5 }, () => { const n = MP([1, 2, 3, 4, 5, 6, 8, 10, 12, 14, 15, 16, 18]), v = n / 20, form = MP(['dec', 'frac', 'pct']);
    const lab = form === 'dec' ? `<b>${String(v)}</b>` : form === 'pct' ? `<b>${Math.round(v * 100)}%</b>` : frH(...fr(n, 20).split('/').map(Number));
    return NLQ({ mode: 'place', lo: 0, hi: 20, d: 20, fmt: 'frac', target: n, hero: 'au_ginkgo', text: `0 到 1 之間平分成 20 小格（每格 0.05）。把星光放在 ${lab} 的位置！`, explain: `${v} ＝ ${fr(n, 20)} ＝ ${Math.round(v * 100)}%` }); }),
  7: () => Array.from({ length: 5 }, () => { let s, n, t; do { s = MR(-6, 8); n = MR(3, 9) * MP([-1, 1]); t = s + n; } while (t < -10 || t > 10);
    return NLQ({ mode: 'jump', fmt: 'neg', lo: -10, hi: 10, start: s, target: t, hero: 'pet_hedgehog', who: '升降梯停在', unit: '樓', btns: [{ v: -5, t: '⬇ 下 5' }, { v: -1, t: '⬇ 下 1' }, { v: 1, t: '⬆ 上 1' }, { v: 5, t: '⬆ 上 5' }],
      text: `升降梯在 <b>${s}</b> 樓，${n > 0 ? `往上 <b>${n}</b>` : `往下 <b>${-n}</b>`} 層。（地下樓層是負數）停在幾樓？`, explain: `${s} ${n > 0 ? '＋' : '－'} ${Math.abs(n)} ＝ <b>${t}</b>` }); }),
  8: () => Array.from({ length: 5 }, () => { const n = MP([2, 3, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15, 17, 18, 19, 20, 22, 24, 26, 28, 30, 33, 35, 40, 45, 50, 55, 60, 70, 80, 90]), k = Math.floor(Math.sqrt(n));
    return NLQ({ mode: 'seg', lo: 0, hi: 10, target: k, labAll: true, text: `<b>√${n}</b> 位在哪兩個整數之間？點數線上的那一段。`, whyTip: `${k}² ＝ ${k * k}，${k + 1}² ＝ ${(k + 1) ** 2}，${n} 在哪兩個中間？`, ansText: `${k} 和 ${k + 1} 之間`, explain: `${k}² ＝ ${k * k} ＜ ${n} ＜ ${(k + 1) ** 2} ＝ ${k + 1}²，所以 √${n} 在 <b>${k} 和 ${k + 1}</b> 之間` }); }),
  9: () => Array.from({ length: 5 }, () => { const T = MP([4, 5, 8, 10]), r = MR(0, T), ev = MP([['紅球', '藍球', '袋子裡有', '顆', '抽到紅球'], ['正面', '反面', '轉盤分成', '格', '轉到紅色']]);
    return NLQ({ mode: 'place', lo: 0, hi: T, d: T, fmt: 'frac', target: r, hero: 'au_apple', text: ev[0] === '紅球' ? `袋子裡有 <b>${r}</b> 顆紅球、<b>${T - r}</b> 顆藍球，隨便抽 1 顆。把「抽到紅球」的機率標在 0～1 的數線上！` : `轉盤平分成 <b>${T}</b> 格，其中 <b>${r}</b> 格是紅色。把「轉到紅色」的機率標在數線上！`, explain: `機率 ＝ ${r} ÷ ${T} ＝ ${r === 0 ? '0（不可能）' : r === T ? '1（一定會）' : fr(r, T)}` }); })
};

/* ================= 森數接牌 UNO（KINDS.uno） ================= */
const UCOL = ['#f28b8b', '#8fd18a', '#8cc4f0', '#f6d36b'];
const UVAL = {
  1: () => { const vs = MS([3, 4, 5, 6, 7, 8, 9]).slice(0, 5); return vs.map(v => ({ v, labs: [`${v}`, '🌰'.repeat(v), (a => `${a}＋${v - a}`)(MR(1, v - 1)), (a => `${v + a}－${a}`)(MR(1, 4))] })); },
  2: () => { const base = MR(105, 185); const vs = MS([0, 1, 10, 3, 20, -1, 7]).slice(0, 5).map(x => base + x).filter((v, i, a) => a.indexOf(v) === i && v <= 200);
    return vs.map(v => ({ v, labs: [`${v}`, `${v - 1} 的下一個數`, `${Math.floor(v / 10)} 袋 ${v % 10} 顆`, `${v + 1} 的前一個數`] })); },
  3: () => { const vs = MS([4, 5, 6, 7, 8, 9, 12]).slice(0, 5); return vs.map(v => { const d = MP([2, 3, 4]), a = MR(2, 4); return { v, labs: [`${v}`, `${v * d}÷${d}`, v % a === 0 ? `${a}×${v / a}` : `${v - a}＋${a}`, `${v * 2}÷2`] }; }); },
  4: () => { const vs = MS([12, 14, 16, 18, 20, 24]).slice(0, 5); return vs.map(v => ({ v, labs: [`${v}`, `(${v / 2 - 2}＋2)×2`, `${v + 6}－6`, `(${v}÷2)×2`] })); },
  5: () => { const vs = MS([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [2, 5]]).slice(0, 5); return vs.map(([a, b]) => ({ v: `${a}/${b}`, labs: [frH(a, b), frH(a * 2, b * 2), frH(a * 3, b * 3), frH(a * 4, b * 4)] })); },
  6: () => { const vs = MS([[1, 4], [1, 2], [3, 4], [1, 5], [2, 5], [1, 10]]).slice(0, 5); return vs.map(([a, b]) => ({ v: `${a}/${b}`, labs: [frH(a, b), String(a / b), `${Math.round(a / b * 100)}%`, frH(a * 2, b * 2)] })); },
  7: () => { const vs = MS([-3, -2, 2, 3, 4, 5, 6]).slice(0, 5); return vs.map(v => { const a = MR(1, 6); return { v, labs: [`${v}`, `x＋${a}＝${v + a} 的 x`, `${v - a}＋${a}`.replace('＋-', '－'), `2x＝${2 * v} 的 x`] }; }); },
  8: () => { const vs = MS([2, 3, 4, 5, 6, 7]).slice(0, 5); return vs.map(v => ({ v, labs: [`${v}`, `√${v * v}`, `${v * v}÷${v}`, v === 4 ? '2²' : v === 9 ? '3²' : `√${(v - 1) ** 2}＋1`] })); },
  9: () => { const vs = MS([[1, 2], [1, 4], [3, 4], [1, 5], [1, 10]]).slice(0, 5); return vs.map(([a, b]) => ({ v: `${a}/${b}`, labs: [frH(a, b), String(a / b), `${Math.round(a / b * 100)}%`, a === 1 && b === 2 ? '擲硬幣正面' : a === 1 && b === 4 ? '抽到 4 色中的紅色' : frH(a * 2, b * 2)] })); }
};
function genUno(g) {
  return genUno0(g);   /* 每局重新洗牌 */
}
function genUno0(g) {
  const V = UVAL[g](), cards = [];
  V.forEach((x, vi) => x.labs.forEach((l, li) => cards.push({ v: String(x.v), l, c: (vi + li) % 4 })));
  return [{ kind: 'uno', noGo: true, deck: MS(cards), vals: V.map(x => ({ v: String(x.v), l: x.labs[0] })), text: '🃏 新的牌局（每局重新洗牌）：出一張跟中間<b>同顏色</b>或<b>同數值</b>的牌！出牌前要先算出這張牌等於多少。先出完手牌的人贏。', how: '👇 點你的手牌出牌，沒有能出的就抽一張', explain: '' }];
}
KINDS.uno = {
  html() { return `<div class="uno"><div class="uopp" id="uopp"></div><div class="umid"><button class="ucard back udraw" id="udraw">抽牌<br><small id="uleft"></small></button><div id="utop"></div><div class="umsg" id="umsg"></div></div><div class="uhand" id="uhand"></div><div class="uver" id="uver"></div><div class="ansrow" id="ustat"></div></div>`; },
  bind(q) {
    const deck = q.deck.slice(), U = CUR.un = { deck, me: deck.splice(0, 5), op: deck.splice(0, 5), top: deck.shift(), turn: 'me', ver: 0, wrong: 0, done: false, extra: false, turns: 0 };
    $('#udraw').onclick = () => this.draw(q); this.render(q);
  },
  can(U, c) { return c.c === U.top.c || c.v === U.top.v; },
  card: (c, x = '') => `<span class="ucard ${x}" style="--uc:${UCOL[c.c]}">${c.l}</span>`,
  render(q) {
    const U = CUR.un; if (!$('#uhand')) return;
    $('#uopp').innerHTML = `<span class="uname">🦊 對手（${U.op.length} 張）</span>${U.op.map(() => '<span class="ucard back sm"></span>').join('')}`;
    $('#utop').innerHTML = this.card(U.top, 'top');
    $('#uleft').textContent = `剩 ${U.deck.length}`;
    $('#uhand').innerHTML = U.me.map((c, i) => `<button class="ucard ${U.turn === 'me' && this.can(U, c) ? 'ok' : ''}" data-uc="${i}" style="--uc:${UCOL[c.c]}">${c.l}</button>`).join('');
    $('#ustat').innerHTML = `✔ 計算驗證 <b>${Math.min(U.ver, 3)}/3</b>　${U.turn === 'me' ? '👉 輪到你' : '⏳ 對手思考中…'}`;
    WSQ('[data-uc]').forEach(b => b.onclick = () => this.pick(q, +b.dataset.uc));
  },
  pick(q, i) {
    const U = CUR.un; if (U.done || U.turn !== 'me' || CUR.busy) return; const c = U.me[i];
    if (!this.can(U, c)) { sfx('bad'); $('#umsg').textContent = '這張不能出：要同顏色或同數值喔！'; return; }
    this.verify(q, c, ok => { U.turns++; U.me.splice(i, 1); U.top = c; sfx('ok'); $('#umsg').innerHTML = '你出牌了！'; this.after(q); });
  },
  verify(q, c, cb) {
    const U = CUR.un, opts = MS([q.vals.find(x => x.v === c.v)].concat(MS(q.vals.filter(x => x.v !== c.v)).slice(0, 2)));
    $('#uver').innerHTML = `<div class="uvq">🧮 這張 ${this.card(c, 'sm')} 等於多少？${opts.map(o => `<button class="btn sm" data-uv="${o.v}">${o.l}</button>`).join('')}</div>`;
    WSQ('[data-uv]').forEach(b => b.onclick = () => {
      if (b.dataset.uv === c.v) { U.ver++; $('#uver').innerHTML = ''; cb(); }
      else { U.wrong++; b.disabled = true; b.classList.add('wrong'); sfx('bad'); say('再算一次～', 2); }
    });
  },
  draw(q) {
    const U = CUR.un; if (U.done || U.turn !== 'me' || CUR.busy) return; if (!U.deck.length) { U.deck = MS(q.deck.slice()); }
    const c = U.deck.shift(); U.me.push(c); U.turns++; sfx('tap'); $('#umsg').textContent = this.can(U, c) ? '抽到能出的牌了，可以出！' : '抽到了，換對手。';
    if (!this.can(U, c)) { U.turn = 'op'; this.render(q); setTimeout(() => this.opTurn(q), 900); } else this.render(q);
  },
  after(q) {
    const U = CUR.un;
    if (!U.me.length) return this.end(q, true);
    U.turn = 'op'; this.render(q); setTimeout(() => this.opTurn(q), 900);
  },
  opTurn(q) {
    const U = CUR.un; if (!U || U.done || !$('#uhand')) return;
    const i = U.op.findIndex(c => this.can(U, c));
    if (i >= 0) { U.top = U.op.splice(i, 1)[0]; $('#umsg').innerHTML = `對手出了 ${this.card(U.top, 'sm')}`; sfx('tap'); }
    else { if (!U.deck.length) U.deck = MS(q.deck.slice()); U.op.push(U.deck.shift()); $('#umsg').textContent = '對手沒牌可出，抽了一張。'; }
    if (!U.op.length) return this.end(q, false);
    U.turn = 'me'; this.render(q);
    if (!U.me.some(c => this.can(U, c))) $('#umsg').innerHTML += '<br>你沒有能出的牌，抽一張吧！';
  },
  end(q, win) {
    const U = CUR.un; U.win = win; this.render(q);
    if (U.ver < 3) { U.turn = 'x'; $('#umsg').innerHTML = `${win ? '🎉 你出完了！' : '對手先出完了。'}再完成 ${3 - U.ver} 次計算驗證就過關！`;
      const c = MP(q.deck); this.verify(q, c, () => this.end(q, win)); return; }
    U.done = true; CUR.tries = U.wrong ? 1 : 0; CUR.lbType = 'uno'; CUR.lbWin = win; CUR.lbt = U.turns || 0;
    q.explain = `${win ? '🏆 你贏了這一局！' : '這局對手先出完，但你完成了計算驗證，一樣過關！'}<br>計算驗證 ${U.ver} 次${U.wrong ? `（算錯 ${U.wrong} 次後修正）` : '，全部一次就對'}。`;
    check();
  },
  check(q) { return CUR.un && CUR.un.done ? { ok: true } : { empty: true, msg: '先把這一局玩完！' }; },
  show() {}, ans: () => '完成一局'
};

/* ================= 森林解謎（KINDS.pz） ================= */
const CLUE = {
  1: () => MS([() => { const a = MR(1, 4), s = MR(1, 3); return [`花園小路的規律：${[0, 1, 2, 3].map(i => a + s * i).join('、')}、□，□ 是多少？`, a + s * 4]; }, () => { const a = MR(2, 6), b = MR(2, 6); return [`左邊花圃 ${a} 朵、右邊 ${b} 朵，一共幾朵？`, a + b]; }, () => { const a = MR(6, 10), b = MR(1, 5); return [`有 ${a} 顆石頭，搬走 ${b} 顆，剩幾顆？`, a - b]; }, () => { const n = MR(2, 4); return [`${'🔺🟢'.repeat(n)} 這條路上有幾個 🔺？`, n]; }]).slice(0, 3).map(f => f()),
  2: () => MS([() => { const b = MR(2, 9), o = MR(1, 9); return [`烤盤上有 ${b} 袋麵包（每袋 10 個）和 ${o} 個散的，一共幾個？`, b * 10 + o]; }, () => { const h = MR(7, 9), k = MR(2, 3); return [`麵包 ${h} 點放進烤箱，要烤 ${k} 小時，幾點出爐？`, h + k]; }, () => { const n = MR(110, 198); return [`鐘塔的數字：${n - 1}、${n}、□，□ 是多少？`, n + 1]; }, () => { const k = MR(2, 5), n = MR(2, 5); return [`每袋 ${k} 個麵包，${n} 袋共幾個？`, k * n]; }]).slice(0, 3).map(f => f()),
  3: () => MS([() => { const a = MR(80, 150), b = MR(20, 60); return [`水車木條長 ${a} 公分，鋸掉 ${b} 公分，剩幾公分？`, a - b]; }, () => { const a = MR(2, 8) * 100; return [`水桶裝了 ${a} 毫升，還要幾毫升才滿 1 公升？`, 1000 - a]; }, () => { const n = MR(3, 6), k = MR(3, 6); return [`水車有 ${n * k} 個齒，每 ${k} 個一組，有幾組？`, n]; }]).map(f => f()),
  4: () => MS([() => ['直角是幾度？', 90], () => { const a = MR(30, 80); return [`一直線是 180 度，其中一個角是 ${a} 度，另一個角是幾度？`, 180 - a]; }, () => ['晶石轉了一圈的 1/4，轉了幾度？', 90], () => { const a = MR(2, 9), b = MR(2, 9); return [`橋板長 ${a} 公尺、寬 ${b} 公尺，面積是幾平方公尺？`, a * b]; }]).slice(0, 3).map(f => f()),
  5: () => MS([() => { const [a, b, c] = MP([[12, 18, 6], [8, 12, 4], [15, 25, 5], [16, 24, 8]]); return [`${a} 和 ${b} 的最大公因數是多少？`, c]; }, () => { const [a, b, c] = MP([[4, 6, 12], [3, 4, 12], [6, 8, 24], [5, 6, 30]]); return [`A 船每 ${a} 天來一次、B 船每 ${b} 天來一次，幾天後會再一起來？`, c]; }, () => { const [n, c] = MP([[12, 6], [18, 6], [16, 5], [20, 6]]); return [`${n} 有幾個因數？`, c]; }]).map(f => f()),
  6: () => MS([() => { const v = MR(4, 8) * 10, t = MR(2, 4); return [`時速 ${v} 公里，走 ${t} 小時，共走幾公里？`, v * t]; }, () => { const v = MR(3, 9) * 10, t = MR(2, 4); return [`${v * t} 公里要 ${t} 小時到，時速是多少公里？`, v]; }, () => { const v = MR(4, 6) * 10, t = MR(2, 5); return [`路程 ${v * t} 公里、時速 ${v} 公里，要幾小時？`, t]; }]).map(f => f()),
  7: () => MS([() => { const x = MR(2, 12), a = MR(3, 9); return [`x ＋ ${a} ＝ ${x + a}，x 是多少？`, x]; }, () => { const x = MR(2, 9), a = MR(2, 5); return [`${a}x ＝ ${a * x}，x 是多少？`, x]; }, () => { const x = MR(2, 8), a = MR(2, 4), b = MR(1, 9); return [`${a}x ＋ ${b} ＝ ${a * x + b}，x 是多少？`, x]; }]).map(f => f()),
  8: () => MS([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15]]).slice(0, 3).map(([a, b, c], i) => i === 2 ? [`直角三角形斜邊 ${c}、一股 ${a}，另一股是多少？`, b] : [`直角三角形兩股是 ${a} 和 ${b}，斜邊是多少？`, c]),
  9: () => MS([() => { const s = MP([100, 200, 500]), d = MR(2, 9); return [`地圖比例尺 1:${s}，圖上 ${d} 公分是實際幾公分？`, s * d]; }, () => { const k = MR(2, 4), a = MR(2, 6); return [`兩個相似三角形，小的一邊 ${a}，大的放大 ${k} 倍，對應邊是多少？`, a * k]; }, () => { const n = MR(2, 5) * 10; return [`轉盤轉到藍色的機率是 1/2，轉 ${n} 次大約幾次是藍色？`, n / 2]; }]).map(f => f())
};
const PZNAME = { 1: ['花園小路', '🌼'], 2: ['麵包鐘塔', '🕰️'], 3: ['溪流水車', '⚙️'], 4: ['晶石橋', '💎'], 5: ['港灣船班表', '⛵'], 6: ['星光路線圖', '🗺️'], 7: ['學院鐘盤', '🕰️'], 8: ['遺跡石板', '🧱'], 9: ['寶藏地圖', '🏴'] };
function genPz(g) { const [nm, ic] = PZNAME[g]; return [{ kind: 'pz', noGo: true, g, ic, clues: CLUE[g]().map(([t, a]) => ({ t, a })), text: `🔍 ${nm}的機關上了 3 道鎖！點線索卡、算出密碼，轉動機關打開每一道鎖。`, how: '👇 點線索 → 輸入密碼 → 轉動機關', explain: '' }]; }
KINDS.pz = {
  html(q) { return `<div class="pz"><div class="pzm" id="pzm"></div><div class="pzc" id="pzc"></div><div class="ansrow"><span id="pzq"></span><input class="num big" id="pzin" inputmode="numeric" autocomplete="off" placeholder="密碼"><button class="btn main" id="pzgo">⚙️ 轉動機關</button></div></div>`; },
  bind(q) { CUR.pz = { cur: 0, ok: [], wrong: 0, w: [0, 0, 0] }; this.render(q);
    $('#pzgo').onclick = () => this.turn(q); $('#pzin').addEventListener('keydown', e => { if (e.key === 'Enter') this.turn(q); }); },
  render(q) {
    const P = CUR.pz; if (!$('#pzm')) return;
    $('#pzm').innerHTML = `<div class="pzbig">${q.ic}</div>${q.clues.map((c, i) => `<div class="lock ${P.ok.includes(i) ? 'open' : ''}"><span class="gear ${P.ok.includes(i) ? 'spin' : ''}">⚙️</span><b>${P.ok.includes(i) ? '🔓' : '🔒'}</b><small>${P.ok.includes(i) ? c.a : '第 ' + (i + 1) + ' 道'}</small></div>`).join('')}`;
    $('#pzc').innerHTML = q.clues.map((c, i) => `<button class="clue ${i === P.cur ? 'on' : ''} ${P.ok.includes(i) ? 'done' : ''}" data-cl="${i}">📜 線索 ${i + 1}${P.ok.includes(i) ? ' ✓' : ''}</button>`).join('');
    $('#pzq').innerHTML = P.ok.length === 3 ? '🎉 三道鎖都打開了！' : `<b>線索 ${P.cur + 1}：</b>${q.clues[P.cur].t}`;
    WSQ('[data-cl]').forEach(b => b.onclick = () => { if (P.ok.includes(+b.dataset.cl)) return; P.cur = +b.dataset.cl; sfx('tap'); this.render(q); $('#pzin').focus(); });
  },
  turn(q) {
    const P = CUR.pz; if (CUR.busy || P.ok.length === 3) return; const v = parseInt2('pzin'); if (v === null) return toast('先輸入密碼數字！');
    const c = q.clues[P.cur];
    if (v === c.a) { P.ok.push(P.cur); sfx('coin'); $('#pzin').value = ''; P.cur = [0, 1, 2].find(i => !P.ok.includes(i)) ?? P.cur; this.render(q);
      if (P.ok.length === 3) { sfx('win'); CUR.tries = P.wrong ? 1 : 0; CUR.lbType = 'pz'; CUR.lbt = P.wrong; q.explain = q.clues.map((c, i) => `線索 ${i + 1}：${c.t} → <b>${c.a}</b>`).join('<br>'); setTimeout(() => check(), 700); } }
    else { P.wrong++; P.w[P.cur]++; sfx('bad'); $('#pzin').classList.add('shake'); setTimeout(() => $('#pzin') && $('#pzin').classList.remove('shake'), 500);
      setFb('retry', P.w[P.cur] >= 2 ? `機關沒有轉動。提示：密碼是 ${String(c.a).length} 位數，再仔細算一次。` : '機關沒有轉動，再算一次！'); }
  },
  check() { return CUR.pz && CUR.pz.ok.length === 3 ? { ok: true } : { empty: true, msg: '還有鎖沒打開喔！' }; },
  show() {}, ans: q => q.clues.map(c => c.a).join('、')
};

/* ================= 生活工坊（KINDS.wk） ================= */
const WK = {
  1: () => { const red = MR(2, 6), all = red + MR(2, 6); return { w: 'count', items: [['🌷', '紅花'], ['🌼', '黃花']], target: [red, all - red], text: `花店訂單：一共要 <b>${all}</b> 朵花，其中紅花 <b>${red}</b> 朵。把花種進花盆！`, vq: '黃花種了幾朵？', va: all - red, explain: `${all} － ${red} ＝ <b>${all - red}</b> 朵黃花` }; },
  2: () => { const p = MR(23, 88), pay = 100; return MP([{ w: 'coins', coins: [1, 5, 10, 50], target: p, text: `麵包 <b>${p}</b> 元。客人要你幫忙拿出剛好的錢放進托盤！`, vq: '托盤裡一共是幾元？', va: p, explain: `拼出 ${p} 元` }, { w: 'coins', coins: [1, 5, 10, 50], target: pay - p, text: `麵包 <b>${p}</b> 元，客人付了 100 元。把要找的錢放進托盤！`, vq: '找回幾元？', va: pay - p, explain: `100 － ${p} ＝ <b>${pay - p}</b> 元` }]); },
  3: () => { const t = MR(2, 9) * 100 + MP([0, 50]); return { w: 'cup', max: 1000, step: 50, target: t, text: `水車訂單：要 <b>${t}</b> 毫升的水。按按鈕倒水，倒到刻度！`, vq: `再加幾毫升就是 1000 毫升（1 公升）？`, va: 1000 - t, explain: `1000 － ${t} ＝ <b>${1000 - t}</b>` }; },
  4: () => { const a = MP([6, 8, 10, 12, 15, 16, 18, 20]); return { w: 'grid', cols: 8, rows: 6, target: a, rect: true, text: `用方格拼出面積 <b>${a}</b> 格的<b>長方形</b>橋板（點方格塗色，再點一次取消）。`, vq: '你拼的長方形，周長是幾格邊？', va: null, explain: '' }; },
  5: () => { const L = MR(2, 5), W = MR(2, 4), H = MR(2, 3); return { w: 'box', target: [L, W, H], text: `貨櫃長 <b>${L}</b>、寬 <b>${W}</b>、高 <b>${H}</b>。用積木把貨櫃裝滿（調整長、寬、高的積木數）！`, vq: '貨櫃的體積是幾個積木？', va: L * W * H, explain: `${L} × ${W} × ${H} ＝ <b>${L * W * H}</b>` }; },
  6: () => { const [a, b] = MP([[1, 4], [2, 3], [3, 2], [1, 1], [3, 7]]), k = 10 / (a + b) >= 1 && Number.isInteger(10 / (a + b)) ? 10 / (a + b) : 1, A = a * k, B = b * k; return { w: 'count', items: [['💜', '紫色藥水'], ['💙', '藍色藥水']], target: [A, B], ratio: [a, b], text: `星光藥水配方：紫色和藍色的比是 <b>${a}:${b}</b>，一共 <b>${A + B}</b> 滴。滴進藥瓶！`, vq: '藍色藥水占全部的百分之幾？', va: Math.round(B / (A + B) * 100), explain: `${B} ÷ ${A + B} ＝ <b>${Math.round(B / (A + B) * 100)}%</b>` }; },
  7: () => { const x = MR(2, 8), k = MR(1, 5); return { w: 'bal', x, k, target: x + k, text: `天平左邊有一袋未知重量 x 和 <b>${k}</b> 個 1 公斤砝碼。在右邊放砝碼，讓天平平衡！`, vq: '平衡時 x 是幾公斤？', va: x, explain: `x ＋ ${k} ＝ ${x + k}，所以 x ＝ <b>${x}</b>` }; },
  8: () => { const [a, b, c] = [3, 4, 5]; return { w: 'grid', cols: 7, rows: 7, target: c * c, square: true, text: `直角三角形兩股是 ${a} 和 ${b}。用方格拼一個正方形，面積是 ${a}² ＋ ${b}² ＝ ${a * a + b * b} 格！`, vq: '這個正方形的邊長（也就是斜邊）是多少？', va: c, explain: `${a}² ＋ ${b}² ＝ ${c * c} ＝ ${c}²，斜邊是 <b>${c}</b>` }; },
  9: () => { const r = MR(1, 7); return { w: 'spin', n: 8, target: r, text: `做一個轉盤：分成 8 格，轉到紅色的機率要是 ${frH(r, 8)}。設定紅色格數！`, vq: '轉 80 次，大約會轉到紅色幾次？', va: r * 10, explain: `80 × ${frH(r, 8)} ＝ <b>${r * 10}</b>` }; }
};
function genWk(g) { return [Object.assign({ kind: 'wk', how: '👇 在工坊裡動手做，再回答下面的問題' }, WK[g]())]; }
KINDS.wk = {
  html(q) { return `<div class="wk"><div class="wkv" id="wkv"></div><div class="wkc" id="wkc"></div><div class="ansrow">${q.vq} <input class="num big" id="a0" inputmode="numeric" autocomplete="off" placeholder="?"></div></div>`; },
  bind(q) {
    const S = CUR.wk = { n: q.w === 'count' ? [0, 0] : q.w === 'coins' ? [] : q.w === 'box' ? [1, 1, 1] : q.w === 'grid' ? new Set() : 0, pour: -1 };
    this.draw(q); const inp = $('#a0'); inp.addEventListener('input', () => inp.classList.remove('bad')); inp.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
  },
  step(q, f) { if (CUR.busy) return; f(); sfx('tap'); this.draw(q); },
  draw(q) {
    const S = CUR.wk, V = $('#wkv'), C = $('#wkc'); if (!V) return;
    const stp = (lab, i, val, min, max) => `<div class="wst"><b>${lab}</b><button class="btn sm" data-ws="${i}" data-d="-1">－</button><span class="wsv">${val}</span><button class="btn sm main" data-ws="${i}" data-d="1">＋</button></div>`;
    if (q.w === 'count') {
      if (q.ratio) {
        const total = q.target[0] + q.target[1], colors = [['#c785ee', '#9c4dcc', '#64288e'], ['#80d4ff', '#3198e5', '#1762ac']];
        const previous = [...V.querySelectorAll('.potion-liquid')].map(el => el.dataset.level);
        V.innerHTML = q.items.map(([e, n], i) => {
          const level = Math.min(100, S.n[i] / total * 100), start = previous[i] == null ? level : +previous[i];
          return `<div class="pot potion-pot"><div class="potion-vial ${S.pour === i ? 'pouring' : ''}" role="img" aria-label="${n}，${S.n[i]} 滴"><div class="potion-liquid-mask" aria-hidden="true"><div class="potion-liquid" data-level="${level}" style="height:${start}%;--potion-light:${colors[i][0]};--potion-color:${colors[i][1]};--potion-deep:${colors[i][2]}"></div></div><span class="potion-stream" style="--potion-color:${colors[i][1]}" aria-hidden="true"></span><img class="potion-art" src="assets/potion-bottle-empty.webp" alt="" draggable="false"></div><small>${n}</small></div>`;
        }).join('');
        requestAnimationFrame(() => V.querySelectorAll('.potion-liquid').forEach(el => { el.style.height = el.dataset.level + '%'; }));
        S.pour = -1;
      } else {
        V.innerHTML = q.items.map(([e, n], i) => `<div class="pot"><div class="potin crate"><svg class="crbg" viewBox="0 0 ${SC_DIM.crate2.join(' ')}" preserveAspectRatio="none"><use href="#sc-crate2"/></svg><div class="crin">${e.repeat(S.n[i]) || '<span class="dim">空的</span>'}</div></div><small>${n}</small></div>`).join('');
      }
      C.innerHTML = q.items.map(([e, n], i) => stp(e + ' ' + n, i, S.n[i])).join('');
      WSQ('[data-ws]').forEach(b => b.onclick = () => this.step(q, () => {
        const i = +b.dataset.ws, before = S.n[i], max = q.ratio ? q.target[0] + q.target[1] : 20;
        S.n[i] = Math.max(0, Math.min(max, S.n[i] + +b.dataset.d));
        S.pour = q.ratio && S.n[i] > before ? i : -1;
      }));
    }
    if (q.w === 'coins') { V.innerHTML = `<div class="ctray">${S.n.length ? S.n.map((c, i) => `<button class="coin cimg c${c}" data-v="${c}" data-rm="${i}">${c}</button>`).join('') : '<span class="dim">托盤空空的（點錢幣放進來，點托盤上的錢幣拿回去）</span>'}</div>`;
      C.innerHTML = q.coins.map(c => `<button class="coin cimg c${c} big" data-v="${c}" data-add="${c}">${c}</button>`).join('');
      WSQ('[data-add]').forEach(b => b.onclick = () => this.step(q, () => { if (S.n.length < 20) S.n.push(+b.dataset.add); }));
      WSQ('[data-rm]').forEach(b => b.onclick = () => this.step(q, () => S.n.splice(+b.dataset.rm, 1))); }
    if (q.w === 'cup') { const h = S.n / q.max * 100;
      V.innerHTML = `<div class="cup"><div class="water" style="height:${h}%"></div>${[...Array(10)].map((_, i) => `<i style="bottom:${(i + 1) * 10}%"><span>${(i + 1) * 100}</span></i>`).join('')}</div>`;
      C.innerHTML = `<button class="btn" data-cp="-50">－50 毫升</button><button class="btn main" data-cp="50">＋50 毫升</button><button class="btn main" data-cp="100">＋100 毫升</button>`;
      WSQ('[data-cp]').forEach(b => b.onclick = () => this.step(q, () => { S.n = Math.max(0, Math.min(q.max, S.n + +b.dataset.cp)); })); }
    if (q.w === 'grid') { V.innerHTML = `<div class="grid" style="grid-template-columns:repeat(${q.cols},1fr)">${[...Array(q.cols * q.rows)].map((_, i) => `<button class="gc ${S.n.has(i) ? 'on' : ''}" data-gc="${i}"></button>`).join('')}</div>`;
      C.innerHTML = `<span class="acc">已塗 ${S.n.size} 格</span><button class="btn sm" data-gclr="1">🧹 清空</button>`;
      WSQ('[data-gc]').forEach(b => b.onclick = () => this.step(q, () => { const i = +b.dataset.gc; S.n.has(i) ? S.n.delete(i) : S.n.add(i); }));
      WSQ('[data-gclr]').forEach(b => b.onclick = () => this.step(q, () => S.n.clear())); }
    if (q.w === 'box') { const [L, W, H] = S.n; let cubes = ''; for (let z = 0; z < H; z++) for (let y = W - 1; y >= 0; y--) for (let x = 0; x < L; x++) { const px = 120 + x * 26 + y * 13, py = 170 - z * 26 - y * 13; cubes += `<g transform="translate(${px} ${py})"><path d="M0 0 h26 v26 h-26z" fill="#f3cf98" stroke="#8a5a2b"/><path d="M0 0 l13 -13 h26 l-13 13z" fill="#f9e3bd" stroke="#8a5a2b"/><path d="M26 0 l13 -13 v26 l-13 13z" fill="#d8a964" stroke="#8a5a2b"/></g>`; }
      V.innerHTML = `<svg viewBox="0 0 420 220" class="boxv">${cubes}</svg>`; C.innerHTML = stp('長', 0, L) + stp('寬', 1, W) + stp('高', 2, H);
      WSQ('[data-ws]').forEach(b => b.onclick = () => this.step(q, () => { const i = +b.dataset.ws; S.n[i] = Math.max(1, Math.min(6, S.n[i] + +b.dataset.d)); })); }
    if (q.w === 'bal') { const L = q.x + q.k, R = S.n, tilt = Math.max(-12, Math.min(12, (R - L) * 3));
      V.innerHTML = `<svg viewBox="0 0 420 220" class="balv"><path d="M210 200 L190 220 L230 220Z" fill="#8a5a2b"/><path d="M210 60 L210 200" stroke="#8a5a2b" stroke-width="8"/><g transform="rotate(${tilt} 210 60)"><path d="M60 60 L360 60" stroke="#8a5a2b" stroke-width="8"/><path d="M60 60 L40 110 M60 60 L80 110 M360 60 L340 110 M360 60 L380 110" stroke="#8a5a2b" stroke-width="2"/><path d="M30 110 h60 a30 10 0 0 1 -60 0z" fill="#e8c58f" stroke="#8a5a2b"/><path d="M330 110 h60 a30 10 0 0 1 -60 0z" fill="#e8c58f" stroke="#8a5a2b"/><g transform="rotate(${-tilt} 60 110)"><rect x="30" y="72" width="30" height="34" rx="6" fill="#c9995c" stroke="#8a5a2b"/><text x="45" y="95" text-anchor="middle" font-weight="900">x</text>${[...Array(q.k)].map((_, i) => `<rect x="${64 + (i % 3) * 10}" y="${96 - Math.floor(i / 3) * 10}" width="9" height="9" fill="#9aa6b8" stroke="#555"/>`).join('')}</g><g transform="rotate(${-tilt} 360 110)">${[...Array(R)].map((_, i) => `<rect x="${336 + (i % 5) * 10}" y="${96 - Math.floor(i / 5) * 10}" width="9" height="9" fill="#9aa6b8" stroke="#555"/>`).join('')}</g></g></svg>`;
      C.innerHTML = stp('右邊砝碼（1 公斤）', 0, R); WSQ('[data-ws]').forEach(b => b.onclick = () => this.step(q, () => { S.n = Math.max(0, Math.min(20, S.n + +b.dataset.d)); })); }
    if (q.w === 'spin') { const n = q.n; let s = ''; for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2 - Math.PI / 2, a1 = (i + 1) / n * Math.PI * 2 - Math.PI / 2; s += `<path d="M100 100 L${100 + 90 * Math.cos(a0)} ${100 + 90 * Math.sin(a0)} A90 90 0 0 1 ${100 + 90 * Math.cos(a1)} ${100 + 90 * Math.sin(a1)}Z" fill="${i < S.n ? '#f28b8b' : '#8cc4f0'}" stroke="#fff" stroke-width="3"/>`; }
      V.innerHTML = `<svg viewBox="0 0 200 200" class="spinv">${s}<path d="M100 100 L100 30" stroke="#5b3a22" stroke-width="5"/><circle cx="100" cy="100" r="8" fill="#5b3a22"/></svg>`;
      C.innerHTML = stp('紅色格數', 0, S.n); WSQ('[data-ws]').forEach(b => b.onclick = () => this.step(q, () => { S.n = Math.max(0, Math.min(n, S.n + +b.dataset.d)); })); }
  },
  built(q) {
    const S = CUR.wk;
    if (q.w === 'count') {
      if (q.ratio) {
        const [purple, blue] = S.n, [purpleUnit, blueUnit] = q.ratio, targetTotal = q.target[0] + q.target[1], currentTotal = purple + blue;
        if (purple === q.target[0] && blue === q.target[1]) return '';
        if (currentTotal > 0 && purple * blueUnit === blue * purpleUnit) {
          const difference = Math.abs(targetTotal - currentTotal), groups = difference / (purpleUnit + blueUnit);
          return `比例 ${purpleUnit}:${blueUnit} 正確，但目前共 ${currentTotal} 滴，${currentTotal < targetTotal ? '還差' : '超過'} ${difference} 滴。${currentTotal < targetTotal ? '再加入' : '減少'} ${groups} 組（紫色 ${purpleUnit} 滴、藍色 ${blueUnit} 滴），讓總量符合 ${targetTotal} 滴。`;
        }
        return `紫色和藍色要是 ${purpleUnit}:${blueUnit}，一共 ${targetTotal} 滴。現在是 ${purple}:${blue}，共 ${currentTotal} 滴；請調整比例和總滴數。`;
      }
      return S.n[0] === q.target[0] && S.n[0] + S.n[1] === q.target[0] + q.target[1] ? '' : `現在紅花 ${S.n[0]} 朵、一共 ${S.n[0] + S.n[1]} 朵，再對一次訂單。`;
    }
    if (q.w === 'coins') { const t = S.n.reduce((a, b) => a + b, 0); return t === q.target ? '' : `托盤裡是 ${t} 元，${t < q.target ? '不夠' : '太多了'}，再數一數。`; }
    if (q.w === 'cup') return S.n === q.target ? '' : `現在是 ${S.n} 毫升，看一下刻度。`;
    if (q.w === 'box') return S.n.join() === q.target.join() ? '' : '長、寬、高的積木數要跟貨櫃一樣。';
    if (q.w === 'bal') return S.n === q.x + q.k ? '' : `天平${S.n < q.x + q.k ? '左邊比較重' : '右邊比較重'}，再調整砝碼。`;
    if (q.w === 'spin') return S.n === q.target ? '' : `現在紅色是 ${S.n} 格，機率是 ${S.n}/8。`;
    if (q.w === 'grid') { const c = [...S.n], xs = c.map(i => i % q.cols), ys = c.map(i => Math.floor(i / q.cols)); if (!c.length) return '先塗方格！';
      const w = Math.max(...xs) - Math.min(...xs) + 1, h = Math.max(...ys) - Math.min(...ys) + 1;
      if (c.length !== q.target) return `你塗了 ${c.length} 格，要 ${q.target} 格。`;
      if (w * h !== c.length) return '要拼成沒有缺角的長方形喔！';
      if (q.square && w !== h) return '要拼成正方形（長和寬一樣）！';
      if (!q.keepVa) { q.va = q.square ? w : 2 * (w + h); q.explain = q.square ? q.explain : `長 ${w}、寬 ${h} → 周長 2 ×（${w}＋${h}）＝ <b>${2 * (w + h)}</b>`; } return ''; }
    return '';
  },
  check(q) {
    const why = this.built(q); const v = numVal('a0');
    if (why && v !== null && v === q.va) return { ok: false, marks: [true], why: `答案正確（${q.va}${q.ratio ? '%' : ''}）！不過作品還要完成：${why}` };
    if (why) return { ok: false, why };
    if (v === null) return { empty: true, msg: '作品完成了！把下面的問題答案填進格子。' };
    if (v !== q.va) { $('#a0').classList.add('bad'); return { ok: false, why: '作品做對了！下面的問題再算一次。' }; }
    if (q.w === 'coins') { CUR.lbType = 'coins'; CUR.lbt = (CUR.lbt || 0) + CUR.wk.n.length; }
    return { ok: true };
  },
  show(q) { const S = CUR.wk;
    if (q.w === 'count') S.n = q.target.slice(); if (q.w === 'cup' || q.w === 'spin') S.n = q.target; if (q.w === 'bal') S.n = q.x + q.k; if (q.w === 'box') S.n = q.target.slice();
    if (q.w === 'coins') { let t = q.target; S.n = []; [50, 10, 5, 1].forEach(c => { while (t >= c) { S.n.push(c); t -= c; } }); }
    if (q.w === 'grid') { const side = q.square ? Math.sqrt(q.target) : [2, 3, 4].find(w => q.target % w === 0 && q.target / w <= q.cols) || 2, len = q.square ? side : q.target / side; S.n = new Set(); for (let y = 0; y < side; y++) for (let x = 0; x < len; x++) S.n.add(y * q.cols + x); this.built(q); }
    this.draw(q); $('#a0').value = q.va; },
  ans: q => String(q.va)
};

/* ================= 互動答題（沒有課本題庫的年級） ================= */
function genQuiz(g) {
  const pool = CLUE[g]().concat(CLUE[g](), CLUE[g]()); const seen = new Set(), qs = [];
  for (const [t, a] of pool) { if (seen.has(t)) continue; seen.add(t); qs.push({ kind: 'num', text: t, answer: a, explain: `答案是 <b>${a}</b>`, hint: `<div class="pnote">把題目裡的數字圈起來，想想要用加、減、乘、除哪一種。</div>` }); if (qs.length === 5) break; }
  return qs;
}
/* ================= 年級結局 ================= */
function genFinale(g) {
  const a = NL[g]()[0], b = genWk(g)[0], c = genPz(g)[0];
  return [Object.assign(a, { text: '🏁 結局任務 1/3：' + a.text }), Object.assign(b, { text: '🏁 結局任務 2/3：' + b.text }), Object.assign(c, { text: `🏁 結局任務 3/3：修復${LANDMARK[g][0]}！` + c.text })];
}

/* ================= 註冊玩法 ================= */
const MODES = [['quiz', '互動答題', '📝'], ['nl', '數線冒險', '📏'], ['uno', '森數接牌 UNO', '🃏'], ['pz', '森林解謎', '🔍'], ['wk', '生活工坊', '🛠️']];
const MODE_SUB = {
  1: ['單元題庫', '青蛙跳荷葉', '橡實 5 的接牌', '花園小路規律', '照訂單種花'], 2: ['單元題庫', '松鼠跳到 200', '數到 200 接牌', '麵包鐘塔', '麵包店收銀'], 3: ['數學練習', '溪石分數橋', '乘除接牌', '水車零件', '量出水量'],
  4: ['單元題庫', '小數礦車', '括號算式接牌', '晶石橋角度', '方格橋板'], 5: ['數學練習', '分數渡船', '等值分數接牌', '港灣船班', '貨櫃體積'], 6: ['數學練習', '星光補給線', '分數小數百分率', '準時路線', '星光藥水比例'],
  7: ['數學練習', '地下升降梯', '方程式接牌', '學院鐘盤', '等量天平'], 8: ['數學練習', '平方根定位', '平方與根號接牌', '畢氏石板', '斜邊方格'], 9: ['數學練習', '機率航線', '機率三種寫法', '比例尺寶藏', '機率轉盤']
};
const modeId = (g, m) => `g${g}m_${m}`;
const MODE_GEN = { quiz: genQuiz, nl: g => NL[g](), uno: genUno, pz: genPz, wk: genWk, fin: genFinale };
for (let g = 1; g <= 9; g++) {
  [...MODES.map(m => m[0]), 'fin'].forEach((m, i) => {
    if (m === 'quiz' && (g === 1 || g === 2 || g === 4)) return;
    const id = modeId(g, m);
    BANK_BY[id] = { id, grade: g, group: `${g} 年級・${GNAME[g]}`, title: m === 'fin' ? `年級結局：修復${LANDMARK[g][0]}` : `${MODES[i][1]}：${MODE_SUB[g][i]}`, game: true, ws: true, mode: m, theme: GTHEME[g], gen: () => MODE_GEN[m](g) };
  });
}
const modeIds = g => MODES.map(m => (m[0] === 'quiz' && (g === 1 || g === 2 || g === 4)) ? null : modeId(g, m[0])).filter(Boolean);
const modeStars = (g, m) => m === 'quiz' && GMAP && GMAP[g] ? Math.min(3, Math.max(0, ...GMAP[g].map.map(id => gNodeStars(g, id)))) : m === 'quiz' && g === 4 ? Math.max(0, ...STAGES.map(k => ST.best[k] || 0)) : (ST.best['bank:' + modeId(g, m)] || 0);
const modeDone = g => modeDoneAll(g);

function goGrade(g) { goGradeMap(g); }

/* ================= 更多小遊戲：釣魚配對、記憶翻牌、倍數迷宮、分數披薩、座標尋寶 ================= */
const swOk = () => { sfx('ok'); };
/* ---------- 池塘釣魚配對 ---------- */
KINDS.fish = {
  html(q) { return `<div class="fishw"><div class="pond2" id="pond2"></div><div class="ansrow">釣到：<b id="fishSel" class="mir">？ ＋ ？</b></div></div>`; },
  bind(q) { CUR.fs = []; this.draw(q); },
  draw(q) {
    $('#pond2').innerHTML = q.nums.map((n, i) => `<button class="fish ${CUR.fs.includes(i) ? 'hook' : ''}" data-fi="${i}" style="animation-delay:${-i * 0.7}s"><span>🐟</span><b>${n}</b></button>`).join('');
    $('#fishSel').textContent = `${CUR.fs[0] !== undefined ? q.nums[CUR.fs[0]] : '？'} ＋ ${CUR.fs[1] !== undefined ? q.nums[CUR.fs[1]] : '？'}`;
    WSQ('[data-fi]').forEach(b => b.onclick = () => { if (CUR.busy) return; const i = +b.dataset.fi, k = CUR.fs.indexOf(i);
      if (k >= 0) CUR.fs.splice(k, 1); else { if (CUR.fs.length >= 2) CUR.fs.shift(); CUR.fs.push(i); } sfx('tap'); this.draw(q); });
  },
  check(q) { if (CUR.fs.length < 2) return { empty: true, msg: '要釣兩隻魚喔！' }; const s = q.nums[CUR.fs[0]] + q.nums[CUR.fs[1]];
    if (s === q.target) { q.explain = `${q.nums[CUR.fs[0]]} ＋ ${q.nums[CUR.fs[1]]} ＝ <b>${q.target}</b>`; return { ok: true }; }
    return { ok: false, why: `${q.nums[CUR.fs[0]]} ＋ ${q.nums[CUR.fs[1]]} ＝ ${s}，${s < q.target ? '還不夠' : '太多了'}。` }; },
  show(q) { for (let i = 0; i < q.nums.length; i++) for (let j = i + 1; j < q.nums.length; j++) if (q.nums[i] + q.nums[j] === q.target) { CUR.fs = [i, j]; this.draw(q); return; } },
  ans: q => `合起來是 ${q.target} 的兩隻魚`
};
function genFish(g) {
  const T = { 1: [10, 1], 2: [100, 10], 3: [100, 1], 4: [1000, 10] }[Math.min(4, g)];
  return Array.from({ length: 5 }, () => { const target = g === 1 ? MP([10, 12, 15, 20]) : T[0], u = T[1];
    const a = MR(1, target / u - 1) * u, nums = [a, target - a]; let guard = 0; while (nums.length < 7 && guard++ < 500) { const n = MR(1, target / u + 4) * u; if (n !== target && !nums.includes(n) && !nums.some(x => x + n === target)) nums.push(n); }
    return { kind: 'fish', target, nums: MS(nums), text: `🎣 釣兩隻魚，魚身上的數<b>合起來等於 ${target}</b>！`, how: '👇 點兩隻魚把牠們釣起來，再按確認', hint: `<div class="pnote">先選一隻，想想「${target} 減掉牠」是多少，再找那隻魚。</div>`, explain: '' }; });
}
/* ---------- 乘法記憶翻牌 ---------- */
KINDS.memo = {
  html() { return `<div class="memw"><div class="memg" id="memg"></div><div class="ansrow" id="memst">配對</div></div>`; },
  bind(q) { CUR.mm = { open: [], got: [], miss: 0, lock: false }; this.draw(q); },
  draw(q) { const M = CUR.mm;
    $('#memg').innerHTML = q.cards.map((c, i) => { const up = M.open.includes(i) || M.got.includes(c.p); return `<button class="mem ${up ? 'up' : ''} ${M.got.includes(c.p) ? 'got' : ''}" data-mm="${i}"><span>${up ? c.t : '🍃'}</span></button>`; }).join('');
    $('#memst').innerHTML = `配對成功 <b>${M.got.length}</b> / ${q.cards.length / 2}　翻錯 ${M.miss} 次`;
    WSQ('[data-mm]').forEach(b => b.onclick = () => this.flip(q, +b.dataset.mm)); },
  flip(q, i) { const M = CUR.mm, c = q.cards[i]; if (M.lock || CUR.busy || M.open.includes(i) || M.got.includes(c.p)) return;
    M.open.push(i); sfx('tap'); this.draw(q);
    if (M.open.length === 2) { const [a, b] = M.open.map(k => q.cards[k]);
      if (a.p === b.p) { M.got.push(a.p); M.open = []; sfx('coin'); this.draw(q); if (M.got.length === q.cards.length / 2) { CUR.tries = M.miss > q.cards.length / 2 ? 1 : 0; q.explain = q.pairs.map(([e, v]) => `${e} ＝ ${v}`).join('、'); sfx('win'); setTimeout(() => check(), 500); } }
      else { M.miss++; M.lock = true; setTimeout(() => { M.open = []; M.lock = false; this.draw(q); }, 900); } } },
  check() { return CUR.mm && CUR.mm.got.length * 2 === CUR.qs[CUR.i].cards.length ? { ok: true } : { empty: true, msg: '把所有的牌都配對完！' }; },
  show() {}, ans: () => '全部配對'
};
function genMemo(g) {
  const pairs = []; const used = new Set();
  while (pairs.length < 6) { const a = MR(g <= 2 ? 2 : 3, 9), b = MR(2, 9), v = a * b; if (used.has(v)) continue; used.add(v); pairs.push([`${a}×${b}`, v]); }
  const cards = MS(pairs.flatMap(([e, v], p) => [{ t: e, p }, { t: String(v), p }]));
  return [{ kind: 'memo', noGo: true, pairs, cards, text: '🧠 翻開兩張牌，<b>算式和答案相符</b>就能收下！記住每個數字藏在哪裡。', how: '👇 點牌翻開，全部配對就過關', explain: '' }];
}
/* ---------- 倍數迷宮 ---------- */
KINDS.maze = {
  html() { return `<div class="mzw"><div class="mzg" id="mzg"></div><div class="jbtns"><button class="btn jb" data-mv="up">⬆</button><button class="btn jb" data-mv="left">⬅</button><button class="btn jb" data-mv="down">⬇</button><button class="btn jb" data-mv="right">➡</button></div><div class="ansrow" id="mzst">迷宮</div></div>`; },
  bind(q) { CUR.mz = { at: q.start, path: [q.start], miss: 0 }; this.draw(q);
    WSQ('[data-mv]').forEach(b => b.onclick = () => { const d = { up: -q.n, down: q.n, left: -1, right: 1 }[b.dataset.mv], at = CUR.mz.at; if ((b.dataset.mv === 'left' && at % q.n === 0) || (b.dataset.mv === 'right' && at % q.n === q.n - 1)) return; this.go(q, at + d); });
    this.key = e => { if (SCREEN !== 'task' || !CUR.mz) return; const m = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.key]; if (m) { e.preventDefault(); const b = document.querySelector(`[data-mv="${m}"]`); if (b) b.click(); } };
    window.removeEventListener('keydown', KINDS.maze._k || (() => {})); KINDS.maze._k = this.key; window.addEventListener('keydown', this.key); },
  draw(q) { const Z = CUR.mz;
    $('#mzg').style.gridTemplateColumns = `repeat(${q.n},1fr)`;
    $('#mzg').innerHTML = q.cells.map((v, i) => `<button class="mzc ${Z.path.includes(i) ? 'path' : ''} ${i === q.goal ? 'goal' : ''} ${i === Z.at ? 'here' : ''}" data-mz="${i}">${i === Z.at ? '🦊' : i === q.goal ? '🏁' : v}</button>`).join('');
    $('#mzst').innerHTML = `只能踩 <b>${q.k} 的倍數</b>，走到 🏁！　踩錯 ${Z.miss} 次`;
    WSQ('[data-mz]').forEach(b => b.onclick = () => this.go(q, +b.dataset.mz)); },
  go(q, j) { const Z = CUR.mz, at = Z.at; if (CUR.busy || j < 0 || j >= q.cells.length) return;
    const adj = (j === at - q.n || j === at + q.n || (j === at - 1 && at % q.n) || (j === at + 1 && at % q.n !== q.n - 1)); if (!adj) return toast('只能走到旁邊的石板喔！');
    if (j !== q.goal && q.cells[j] % q.k) { Z.miss++; sfx('bad'); const b = document.querySelector(`[data-mz="${j}"]`); if (b) { b.classList.add('shake', 'no'); } setFb('retry', `${q.cells[j]} 不是 ${q.k} 的倍數（${q.cells[j]} ÷ ${q.k} 有餘數），換一條路！`); setTimeout(() => this.draw(q), 500); return; }
    Z.at = j; if (!Z.path.includes(j)) Z.path.push(j); sfx('tap'); this.draw(q);
    if (j === q.goal) { CUR.tries = Z.miss ? 1 : 0; q.explain = `你踩過的石板：${Z.path.filter(i => i !== q.start && i !== q.goal).map(i => q.cells[i]).join('、')}，都是 ${q.k} 的倍數！`; sfx('win'); setTimeout(() => check(), 400); } },
  check() { return CUR.mz && CUR.mz.at === CUR.qs[CUR.i].goal ? { ok: true } : { empty: true, msg: '還沒走到終點喔！' }; },
  show() {}, ans: q => `${q.k} 的倍數的路`
};
function genMaze(g) {
  return [3, 4, 6].map(k0 => { const k = g <= 3 ? MP([2, 3, 5]) : g <= 4 ? k0 : MP([4, 6, 7, 8, 9]), n = 5, N = n * n, start = N - n, goal = n - 1;
    let path = [start], at = start; while (at !== goal) { const opts = []; if (at % n < n - 1) opts.push(at + 1); if (at >= n) opts.push(at - n); at = MP(opts); path.push(at); }
    const mult = () => k * MR(2, Math.floor(60 / k) + 1), non = () => { let v; do { v = MR(10, 70); } while (v % k === 0); return v; };
    const cells = Array.from({ length: N }, (_, i) => path.includes(i) ? mult() : Math.random() < 0.18 ? mult() : non());
    return { kind: 'maze', noGo: true, n, k, start, goal, cells, text: `🌀 小狐狸要走出迷宮，<b>只能踩 ${k} 的倍數</b>！用方向鍵或點旁邊的石板前進。`, how: '👇 方向鍵／點石板移動', explain: '' }; });
}
/* ---------- 分數披薩店 ---------- */
KINDS.pizza = {
  html(q) { return `<div class="pzaw"><svg viewBox="0 0 240 240" class="pza" id="pza"></svg><div class="ansrow">交給客人：<b id="pzaSel" class="mir"></b></div></div>`; },
  bind(q) { CUR.pc = new Set(); this.draw(q); },
  draw(q) { const d = q.d; let s = '<circle cx="120" cy="120" r="112" fill="#e8b36a"/>';
    for (let i = 0; i < d; i++) { const a0 = i / d * Math.PI * 2 - Math.PI / 2, a1 = (i + 1) / d * Math.PI * 2 - Math.PI / 2, on = CUR.pc.has(i), off = on ? 10 : 0, am = (a0 + a1) / 2;
      s += `<g transform="translate(${Math.cos(am) * off} ${Math.sin(am) * off})" data-ps="${i}" style="cursor:pointer"><path d="M120 120 L${120 + 104 * Math.cos(a0)} ${120 + 104 * Math.sin(a0)} A104 104 0 0 1 ${120 + 104 * Math.cos(a1)} ${120 + 104 * Math.sin(a1)}Z" fill="${on ? '#ffd86b' : '#f6c27a'}" stroke="#a0522d" stroke-width="3"/><circle cx="${120 + 62 * Math.cos(am)}" cy="${120 + 62 * Math.sin(am)}" r="9" fill="#d9534f"/></g>`; }
    $('#pza').innerHTML = s; $('#pzaSel').innerHTML = `${CUR.pc.size} 片 ＝ ${frH(CUR.pc.size, d)}`;
    document.querySelectorAll('#pza [data-ps]').forEach(g => g.onclick = () => { if (CUR.busy) return; const i = +g.dataset.ps; CUR.pc.has(i) ? CUR.pc.delete(i) : CUR.pc.add(i); sfx('tap'); this.draw(q); }); },
  check(q) { const n = CUR.pc.size; if (!n) return { empty: true, msg: '點披薩片，把要給客人的選起來！' };
    if (n * q.b === q.a * q.d) { q.explain = `${frH(n, q.d)} ＝ ${frH(q.a, q.b)}，一樣多！`; return { ok: true }; }
    return { ok: false, why: `你給了 ${frH(n, q.d)}，客人要 ${frH(q.a, q.b)}。披薩切成 ${q.d} 片，${frH(1, q.b)} 是幾片？` }; },
  show(q) { CUR.pc = new Set([...Array(q.a * q.d / q.b).keys()]); this.draw(q); },
  ans: q => `${q.a * q.d / q.b} 片（${frH(q.a * q.d / q.b, q.d)}）`
};
function genPizza(g) { return Array.from({ length: 5 }, () => { const [a, b] = MP([[1, 2], [1, 4], [3, 4], [1, 3], [2, 3], [1, 2], [5, 6]]), k = MP([2, 2, 3]).valueOf(), d = b * (b >= 4 ? 2 : k);
  return { kind: 'pizza', a, b, d, text: `🍕 客人點了 ${frH(a, b)} 個披薩，但櫃檯的披薩切成 <b>${d}</b> 片。點出要給客人的披薩片！`, how: '👇 點披薩片選起來，再按確認', hint: `<div class="pnote">先想 ${frH(1, b)} 是幾片：${d} ÷ ${b} ＝ ${d / b} 片。</div>`, explain: '' }; }); }
/* ---------- 座標尋寶 ---------- */
KINDS.coord = {
  html() { return `<div class="cow"><svg id="cosvg" class="cosvg"></svg><div class="ansrow" id="coRead">👆 點格線的交叉點放寶箱</div></div>`; },
  bind(q) { CUR.co = null; this.draw(q); const svg = $('#cosvg');
    svg.addEventListener('pointerdown', e => { if (CUR.busy) return; const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const p = pt.matrixTransform(svg.getScreenCTM().inverse());
      const x = Math.round((p.x - 160) / 26), y = Math.round((160 - p.y) / 26); if (x < q.lo || x > q.hi || y < q.lo || y > q.hi) return; CUR.co = [x, y]; sfx('tap'); this.draw(q); }); },
  draw(q) { let s = ''; for (let i = q.lo; i <= q.hi; i++) { const v = 160 + i * 26, h = 160 - i * 26;
      s += `<path d="M${v} ${160 - q.hi * 26} V${160 - q.lo * 26} M${160 + q.lo * 26} ${h} H${160 + q.hi * 26}" stroke="${i === 0 ? '#6b4a33' : '#cdb894'}" stroke-width="${i === 0 ? 3 : 1}"/>`;
      if (i) s += `<text x="${v}" y="${176}" font-size="11" text-anchor="middle" fill="#6b4a33">${i}</text><text x="${148}" y="${h + 4}" font-size="11" text-anchor="end" fill="#6b4a33">${i}</text>`; }
    if (q.from) s += `<circle cx="${160 + q.from[0] * 26}" cy="${160 - q.from[1] * 26}" r="9" fill="#8cc4f0" stroke="#3f6fb0" stroke-width="2"/>`;
    if (CUR.co) s += `<text x="${160 + CUR.co[0] * 26}" y="${160 - CUR.co[1] * 26 + 9}" font-size="26" text-anchor="middle">🧰</text>`;
    const svg = $('#cosvg'); const lo = 160 + q.lo * 26 - 20, hi = 160 + q.hi * 26 + 20; svg.setAttribute('viewBox', `${lo} ${320 - hi} ${hi - lo} ${hi - lo}`); svg.innerHTML = s;
    $('#coRead').innerHTML = CUR.co ? `寶箱放在 <b class="mir">(${CUR.co[0]}, ${CUR.co[1]})</b>` : '👆 點格線的交叉點放寶箱'; },
  check(q) { if (!CUR.co) return { empty: true, msg: '先點地圖放寶箱！' }; if (CUR.co[0] === q.t[0] && CUR.co[1] === q.t[1]) return { ok: true };
    return { ok: false, why: `你放在 (${CUR.co[0]}, ${CUR.co[1]})。座標是 (左右, 上下)：先看 x 往右幾格，再看 y 往上幾格。` }; },
  show(q) { CUR.co = q.t.slice(); this.draw(q); }, ans: q => `(${q.t[0]}, ${q.t[1]})`
};
function genCoord(g) { const neg = g >= 6, lo = neg ? -5 : 0, hi = neg ? 5 : 6;
  return Array.from({ length: 5 }, (_, i) => { const r = () => MR(lo, hi);
    if (i < 2) { const t = [r(), r()]; return { kind: 'coord', lo, hi, t, text: `🗺️ 寶箱藏在 <b>(${t[0]}, ${t[1]})</b>，在地圖上點出來！`, how: '👇 點格線交叉點', explain: `x ＝ ${t[0]}（左右），y ＝ ${t[1]}（上下）` }; }
    if (i < 4) { const f = [MR(lo + 2, hi - 2), MR(lo + 2, hi - 2)], pick = v => { const ok = [-3, -2, -1, 1, 2, 3].filter(d => v + d >= lo && v + d <= hi); return MP(ok); }, dx = pick(f[0]), dy = pick(f[1]), t = [f[0] + dx, f[1] + dy];   /* 寶箱一定在地圖範圍內 */
      return { kind: 'coord', lo, hi, t, from: f, text: `🗺️ 從藍點 <b>(${f[0]}, ${f[1]})</b> 出發，${dx > 0 ? '向右' : '向左'} <b>${Math.abs(dx)}</b> 格，再${dy > 0 ? '向上' : '向下'} <b>${Math.abs(dy)}</b> 格。寶箱在哪？`, how: '👇 點格線交叉點', explain: `(${f[0]}${dx > 0 ? '+' : ''}${dx}, ${f[1]}${dy > 0 ? '+' : ''}${dy}) ＝ <b>(${t[0]}, ${t[1]})</b>` }; }
    const a = [MR(1, hi), MR(neg ? 1 : 0, hi)], t = neg ? [-a[0], a[1]] : [hi - a[0] + 0, a[1]];
    return neg ? { kind: 'coord', lo, hi, t, from: a, text: `🗺️ 寶箱和藍點 <b>(${a[0]}, ${a[1]})</b> 以 y 軸為對稱軸左右對稱，寶箱在哪？`, how: '👇 點格線交叉點', explain: `對稱於 y 軸：x 變號 → <b>(${t[0]}, ${t[1]})</b>` }
      : { kind: 'coord', lo, hi, t: [a[1], a[0]], text: `🗺️ 寶箱在 <b>(${a[1]}, ${a[0]})</b>（注意先 x 後 y），點出來！`, how: '👇 點格線交叉點', explain: `先往右 ${a[1]}，再往上 ${a[0]}` }; }); }

/* ---------- 註冊新玩法並放進每個年級的關卡地圖 ---------- */
const EXTRA = { fish: ['🎣', '池塘釣魚配對', genFish, [1, 2, 3, 4]], memo: ['🧠', '乘法記憶翻牌', genMemo, [2, 3, 4]], maze: ['🌀', '倍數迷宮', genMaze, [3, 4, 5, 6]], pizza: ['🍕', '分數披薩店', genPizza, [3, 4, 5, 6]], coord: ['🗺️', '座標尋寶', genCoord, [5, 6, 7, 8, 9]] };
Object.entries(EXTRA).forEach(([m, [ic, nm, gen, gs]]) => gs.forEach(g => { const id = modeId(g, m);
  BANK_BY[id] = { id, grade: g, group: `${g} 年級・${GNAME[g]}`, title: nm, game: true, ws: true, mode: m, theme: GTHEME[g], gen: () => gen(g), node: { icon: ic, name: nm, sub: '小遊戲' } }; }));
const NODE_INFO = { quiz: ['📝', '互動答題'], nl: ['📏', '數線冒險'], uno: ['🃏', '森數接牌 UNO'], pz: ['🔐', '森林密室逃脫'], wk: ['🛠️', '生活工坊'] };
for (let g = 1; g <= 9; g++) MODES.forEach((m, i) => { const B = BANK_BY[modeId(g, m[0])]; if (B) B.node = { icon: NODE_INFO[m[0]][0], name: MODE_SUB[g][i], sub: NODE_INFO[m[0]][1] }; });
for (let g = 1; g <= 9; g++) { const B = BANK_BY[modeId(g, 'fin')]; B.node = { icon: '🏁', name: `修復${LANDMARK[g][0]}`, sub: '年級結局' }; }
WORLD9.forEach(G => { if (!G.theme) G.theme = { 7: 'treehouse', 8: 'mushroom', 9: 'lake' }[G.g]; if (!G.icon) G.icon = { 7: '📚', 8: '🏛️', 9: '🏝️' }[G.g]; });
const FIN_NEED = 5;
function gameIdsOf(g) { return ['quiz', 'nl', 'fish', 'memo', 'uno', 'maze', 'pizza', 'pz', 'coord', 'wk'].map(m => modeId(g, m)).filter(id => BANK_BY[id]); }
function modeDoneAll(g) { return gameIdsOf(g).filter(id => setStars(id) > 0).length; }
function buildGradeMaps() {
  for (let g = 1; g <= 9; g++) {
    const games = gameIdsOf(g);
    let map;
    if (GMAP[g]) { map = GMAP[g].map.slice(); const step = Math.max(2, Math.floor(map.length / (games.length + 1))); games.forEach((id, i) => map.splice(Math.min(map.length, (i + 1) * step + i), 0, id)); }
    else if (g === 4) { map = STAGES.slice(); games.forEach((id, i) => map.splice(Math.min(map.length, (i + 1) * 2 + i), 0, id)); }
    else map = games.slice();
    map.push(modeId(g, 'fin'));
    GMAP[g] = { map, lv: GMAP[g] ? GMAP[g].lv : {} };
  }
}


/* ================= 徽章收藏冊（使用者提供的 100 枚徽章圖 + 40 枚珍藏徽章） ================= */
const M100_SHEET = 'assets/edc7fbfb941e.webp';
try { const d = document.createElement('div'); d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; d.innerHTML = `<svg width="0" height="0"><defs><image id="m100" href="${M100_SHEET}" width="1280" height="1280"/></defs></svg>`; (document.body || document.documentElement).appendChild(d); } catch (e) {}
const RAR = [{ n: '普通', c: 'r0' }, { n: '稀有', c: 'r1' }, { n: '史詩', c: 'r2' }, { n: '傳說', c: 'r3' }, { n: '神話', c: 'r4' }];
const MSERIES = [
  { n: '動物', ic: '🐱', items: ['貓咪', '兔子'] }, { n: '植物', ic: '🌻', items: ['繡球花', '向日葵'] },
  { n: '數學', ic: '🧮', items: ['算盤', '圓規'] }, { n: '學習成就', ic: '🏆', items: ['獎盃', '書本'] },
  { n: '魔法', ic: '🪄', items: ['魔法帽', '星星魔杖'] }, { n: '自然', ic: '☀️', items: ['太陽', '月亮'] },
  { n: '美食', ic: '🍰', items: ['蛋糕', '冰淇淋'] }, { n: '冒險', ic: '🗺️', items: ['藏寶圖', '寶箱'] },
  { n: '人物職業', ic: '🧑‍🍳' }, { n: '特殊收藏', ic: '🦄' }, { n: '珍藏徽章', ic: '🎖️' }];
const JOBS = [['探險家', 0], ['廚師', 0], ['科學家', 1], ['畫家', 0], ['發明家', 2], ['圖書管理員', 1], ['護理師', 1], ['園丁', 0], ['太空人', 3], ['騎士', 2]];
const ZNAMES = ['野狼', '小鹿', '貓頭鷹', '獅子', '海豚', '熊貓', '兔兔', '企鵝', '小熊貓', '招財貓', '櫻花', '向日葵', '百合', '繡球花', '扶桑花', '薰衣草', '雛菊', '玫瑰', '多肉', '四葉草',
  '騎士', '魔法師', '發明家', '治療師', '忍者', '吟遊詩人', '學者', '探險家', '占星師', '廚師', '獎盃', '皇冠', '書本', '燈泡', '靶心', '雙劍', '燒瓶', '學士帽', '星光蝴蝶', '彩虹雲朵'];
const ZRAR = i => [0, 0, 1, 2, 1, 0, 0, 1, 2, 0, 0, 0, 0, 1, 2, 1, 0, 1, 2, 3, 1, 2, 1, 1, 3, 0, 0, 0, 2, 0, 2, 3, 0, 0, 1, 1, 2, 3, 3, 1][i];
/* 數據 */
const mStats = () => {
  const bv = Object.values(ST.best); let self = 0; Object.values(ST.rec).forEach(r => self += r.self || 0);
  return { done: bv.filter(v => v >= 1).length, three: bv.filter(v => v >= 3).length, stars: bv.reduce((a, v) => a + (v || 0), 0), self, perf: ST.perf || 0,
    got: Object.keys(ST.md || {}).filter(k => k[0] === 'm').length };
};
const SPECIAL = [ // [名稱, 稀有度, 說明, 取值, 目標]
  ['星光蝴蝶', 3, '收集 20 枚徽章', s => s.got, 20], ['彩虹獨角獸', 3, '收集 40 枚徽章', s => s.got, 40], ['星空龍', 4, '收集 70 枚徽章', s => s.got, 70],
  ['寶石狐狸', 3, '星星總數 50 顆', s => s.stars, 50], ['森林守護鹿', 3, '累計自己答對 300 題', s => s.self, 300], ['鳳凰', 4, '累計自己答對 1000 題', s => s.self, 1000],
  ['冰晶狼', 4, '全部自己答對 20 次', s => s.perf, 20], ['雲朵天馬', 3, '全部自己答對 5 次', s => s.perf, 5], ['森林樹精', 4, '星星總數 300 顆', s => s.stars, 300],
  ['神秘皇冠', 4, '集滿其他 99 枚徽章', s => s.got, 99]];
const ACH = [[s => s.three, [1, 5, 15, 30, 60], '關拿到三星'], [s => s.done, [1, 10, 25, 50, 100], '關過關']];
/* 目錄：100 枚 */
const MCAT = [];
MSERIES.slice(0, 8).forEach((S, r) => S.items.forEach((it, h) => RAR.forEach((R, t) => {
  const i = r * 10 + h * 5 + t;
  MCAT[i] = { id: 'm' + i, s: r, name: it, tier: t, r: t, item: r * 2 + h, ach: r === 3 ? ACH[h] : null };
})));
JOBS.forEach(([n, rr], c) => MCAT[80 + c] = { id: 'm' + (80 + c), s: 8, name: n, r: rr, job: true });
SPECIAL.forEach((sp, c) => MCAT[90 + c] = { id: 'm' + (90 + c), s: 9, name: sp[0], r: sp[1], sp });
const ZCAT = ZNAMES.map((n, i) => ({ id: 'z' + i, s: 10, name: n, r: ZRAR(i), z: i }));
const mHas = id => !!(ST.md && ST.md[id]);
const mImg = (M, size = 80) => M.z !== undefined
  ? `<svg class="medal" viewBox="${(M.z % 10) * 192} ${Math.floor(M.z / 10) * 192} 192 192" width="${size}" height="${size}"><use href="#mdsheet"/></svg>`
  : `<svg class="medal" viewBox="${(+M.id.slice(1) % 10) * 128} ${Math.floor(+M.id.slice(1) / 10) * 128} 128 128" width="${size}" height="${size}"><use href="#m100"/></svg>`;
const mName = M => M.tier !== undefined ? `${M.name}・${RAR[M.tier].n}` : M.name;
const capTxt = r => ['2 星過關可抽到', '2 星過關可抽到', '3 星過關可抽到', '全部自己答對可抽到', '已三星的關卡再次全部自己答對'][r];
function mHow(M) {
  const s = mStats();
  if (M.ach) return `${M.ach[1][M.tier]} ${M.ach[2]}（目前 ${Math.min(M.ach[0](s), M.ach[1][M.tier])}）`;
  if (M.sp) return `${M.sp[2]}（目前 ${Math.min(M.sp[3](s), M.sp[4])}）`;
  if (M.farm) return `開心農場累積採收 20 次（目前 ${Math.min((ST.farm && ST.farm.harvests) || 0, 20)}/20）`;
  if (M.sign) return `${M.sign[1]}（目前 ${Math.min((ST.sign && ST.sign.total) || 0, M.sign[3])}/${M.sign[3]}）`;
  if (M.z !== undefined) return '第一次把一關打到三星';
  return capTxt(M.r) + (M.tier ? `，要先有「${RAR[M.tier - 1].n}」` : '');
}
/* 過關發徽章：回傳新拿到的徽章 */
const SIGN_Z = { 19: ['嫩芽報到章', '第一次完成每日簽到', s => s >= 1, 1], 38: ['花開蝴蝶', '累計簽到 7 個不同日期', s => s >= 7, 7] };
Object.entries(SIGN_Z).forEach(([i, v]) => { ZCAT[i].name = v[0]; ZCAT[i].sign = v; ZCAT[i].r = i == 19 ? 0 : 1; });
function signMedal() { const t = (ST.sign && ST.sign.total) || 0; ST.md = ST.md || {};
  for (const i of [19, 38]) { const M = ZCAT[i]; if (!mHas(M.id) && M.sign[2](t)) { ST.md[M.id] = Date.now(); return Object.assign({}, M, { why: M.sign[1] + '！' }); } } return null; }
/* 過關發徽章：每次最多 1 枚；優先：本關三星珍藏 → 達成的成就 → 抽獎 */
function awardMedals(stars, perfect, prevBest) {
  ST.md = ST.md || {};
  if (perfect) ST.perf = (ST.perf || 0) + 1;
  const give = M => { ST.md[M.id] = Date.now(); save(); return [M]; };
  if (stars >= 3 && prevBest < 3) { const z = ZCAT.filter(M => !mHas(M.id) && !M.sign && !M.farm); if (z.length) return give(z[Math.floor(Math.random() * z.length)]); }
  const s = mStats();
  for (const M of MCAT) { if (mHas(M.id)) continue;
    if (M.ach && M.ach[0](s) >= M.ach[1][M.tier] && (M.tier === 0 || mHas('m' + (+M.id.slice(1) - 1)))) return give(M);
    if (M.sp && M.sp[3](s) >= M.sp[4]) return give(M); }
  const cap = perfect ? (prevBest >= 3 ? 4 : 3) : stars >= 3 ? 2 : stars >= 2 ? 1 : -1;
  if (cap >= 0) { const cands = [];
    for (let it = 0; it < 16; it++) { if (it === 6 || it === 7) continue;
      const base = Math.floor(it / 2) * 10 + (it % 2) * 5; let t = 0; while (t < 5 && mHas('m' + (base + t))) t++;
      if (t < 5 && t <= cap) cands.push(MCAT[base + t]); }
    MCAT.slice(80, 90).forEach(M => { if (!mHas(M.id) && M.r <= cap) cands.push(M); });
    if (cands.length) return give(cands[Math.floor(Math.random() * cands.length)]); }
  save(); return [];
}
/* 只累積進度時：顯示最接近的目標 */
function medalHint() {
  const s = mStats(); let best = null;
  MCAT.forEach(M => { if (mHas(M.id)) return; let cur, need, what;
    if (M.ach) { if (M.tier && !mHas('m' + (+M.id.slice(1) - 1))) return; cur = M.ach[0](s); need = M.ach[1][M.tier]; what = M.ach[2]; }
    else if (M.sp) { cur = M.sp[3](s); need = M.sp[4]; what = M.sp[2].replace(/^\D*\d+\s*/, ''); }
    else return;
    const left = need - cur; if (left > 0 && (!best || left / need < best.f)) best = { f: left / need, left, M, what: M.ach ? M.ach[2] : M.sp[2] };
  });
  if (!best) return '下一枚徽章就在前面，繼續加油！';
  const unit = best.M.ach ? `再 ${best.left} ${best.what.startsWith('關') ? '' : ''}${best.what}` : `${best.what}（還差 ${best.left}）`;
  return `🌱 ${best.M.ach ? `再完成 ${best.left} ${best.what}` : `目標：${best.what}，還差 ${best.left}`}，就能獲得「${mName(best.M)}」！`;
}
const mChip = r => `<i class="rar ${RAR[r].c}">${RAR[r].n}</i>`;
function medalBookHTML(si) {
  const S = MSERIES[si], list = si === 10 ? ZCAT : MCAT.slice(si * 10, si * 10 + 10);
  const tot = MCAT.filter(M => mHas(M.id)).length, ztot = ZCAT.filter(M => mHas(M.id)).length;
  return `<p class="mnote">已收集 <b>${tot}</b> / 100 枚・珍藏 <b>${ztot}</b> / 40 枚　<span class="rlegend">${RAR.map((R, i) => mChip(i)).join('')}</span></p>
  <p class="mnote small">每次過關<b>最多拿 1 枚</b>新徽章：先發本關第一次三星的珍藏徽章，再發已達成的成就徽章，最後才是抽獎（2 星最高稀有、3 星最高史詩、全部自己答對最高傳說）。沒拿到的會保留進度，下次過關再判定。每日簽到也能拿徽章喔！</p>
  <div class="mser">${MSERIES.map((x, i) => { const L = i === 10 ? ZCAT : MCAT.slice(i * 10, i * 10 + 10); return `<button class="tab ${i === si ? 'on' : ''}" data-ms="${i}">${x.ic} ${x.n} <small>${L.filter(M => mHas(M.id)).length}/${L.length}</small></button>`; }).join('')}</div>
  <div class="mgrid ${si === 10 ? 'z' : ''}">${list.map(M => { const h = mHas(M.id);
    return `<div class="mc ${h ? '' : 'lock'} ${RAR[M.r].c}"><button class="badge-preview" data-forest-badge="${M.id}" aria-label="放大查看${mName(M)}">${mImg(M, 84)}</button><b>${h ? mName(M) : '未收藏'}</b>${mChip(M.r)}<span class="how">${h ? '已收集 ✓' : mHow(M)}</span>${h ? `<button class="btn sm medal-pin" data-pin-badge="${M.id}" aria-pressed="${ST.badgePin === M.id}">${ST.badgePin === M.id ? '卸下徽章' : '裝備徽章'}</button>` : ''}</div>`; }).join('')}</div>`;
}

/* ================= 隨機出題：每局重新抽題、平均使用題庫、選項重排 ================= */
const ROUND_N = 10;          /* 課本題庫每局約抽幾題（題庫不多時全部出） */
/* 同一大題的小題（例如 二、1(1)、二、1(2)）、「同上」接續題要綁在一起 */
const qGroupKey = q => { const s = String(q.src || ''), m = s.match(/^(.*?[一二三四五六七八九十]+、\d+)(?=\(|\s|$)/); return m ? m[1] : s + '|' + String(q.text || '').replace(/<[^>]+>/g, '').slice(0, 40); };
/* 需要前文才能作答的題目（同上、承上題、依上圖…）：單獨出現時缺條件 */
const Q_NEEDCTX = /^(同上|承上|根據上題|根據上述|依上圖|依上表|如上圖|如上表|上題中)/, Q_TODO = [];
function qGroups(qs) {
  const gs = [];
  qs.forEach(q => { const k = qGroupKey(q), last = gs[gs.length - 1], t = String(q.text || '');
    if (last && (last.k === k || /^(同上|也就是|那 \d|那\d)/.test(t))) last.qs.push(q);
    else if (Q_NEEDCTX.test(t.replace(/<[^>]+>/g, '').trim())) { Q_TODO.push({ id: CUR && CUR.id, src: q.src, t: t.replace(/<[^>]+>/g, '').slice(0, 60) }); }   /* 缺少前題條件：不進隨機題庫，標記待修正 */
    else gs.push({ k, qs: [q] }); });
  return gs;
}
/* 數字換成同樣位數的隨機數（算式題變化題用），結果不能是負數 */
function varyExpr(e) {
  const toks = String(e).replace(/\s/g, '').split(/([+\-x×*÷/])/), ev = typeof ev3 === 'function' ? ev3 : G1.calc, orig = ev(e);
  for (let t = 0; t < 60; t++) {
    const out = toks.map((k, i) => { if (i % 2) return k; const m = k.match(/^(\d+)(?:\.(\d))?$/); if (!m) return k; const L = m[1].length;
      const lo = L === 1 ? (+m[1] === 0 ? 0 : 1) : Math.pow(10, L - 1), hi = Math.pow(10, L) - 1; let n = urnd(lo, hi);
      if (L === 1 && +m[1] !== 0 && n < 2 && /[x×*÷/]/.test(toks[i - 1] || '') ) n = urnd(2, 9);
      return m[2] !== undefined ? n + '.' + urnd(1, 9) : String(n); }).join('');
    let ok = true, acc = null, op = '+';   /* 加減由左算到右，每一步都不能是負數 */
    if (!/[x×*÷/]/.test(out)) out.split(/([+\-])/).forEach((k, i) => { if (i % 2) { op = k; return; } const v = +k; acc = acc === null ? v : op === '+' ? acc + v : acc - v; if (acc < 0) ok = false; });
    const v = ev(out); if (ok && v >= 0 && Number.isFinite(v) && out !== String(e).replace(/\s/g, '') && (Number.isInteger(orig) === Number.isInteger(v))) return out;
  }
  return null;
}
/* 抽出這一局的題目 */
function drawRound(id, qs) {
  const set = BANK_BY[id];
  if (set && !set.game && !set.mode && !set.node && qs.length > 1) {
    const gs = qGroups(qs); ST.qUse = ST.qUse || {}; const U = ST.qUse[id] = ST.qUse[id] || {};
    let pick;
    if (qs.length <= ROUND_N + 2) pick = ushuffle(gs);
    else { const order = ushuffle(gs).sort((a, b) => (U[a.k] || 0) - (U[b.k] || 0)); pick = []; let n = 0; for (const g of order) { if (n >= ROUND_N) break; pick.push(g); n += g.qs.length; } pick = ushuffle(pick); }
    pick.forEach(g => { U[g.k] = (U[g.k] || 0) + 1; });
    qs = pick.flatMap(g => g.qs.length === 1 && g.qs[0].vary && Math.random() < 0.5 ? [g.qs[0].vary() || g.qs[0]] : g.qs);
  }
  return qs.map(q => shuffleChoice(q));
}
/* 選擇題：選項重新排列，答案跟著移動 */
function shuffleChoice(q) {
  if (q.kind !== 'choice' || !Array.isArray(q.options) || q.options.length < 2 || q.noShuf || typeof q.answer !== 'number') return q;
  const ix = ushuffle(q.options.map((_, i) => i)), a = q.options[q.answer];
  q.options = ix.map(i => q.options[i]); q.answer = q.options.indexOf(a); return q;
}
const qSavable = qs => qs.every(q => Object.entries(q).every(([k, v]) => k === 'vary' || typeof v !== 'function'));

/* 背景音樂（使用者提供：the mountain），獨立的 MP3 檔 */
const BGM_SRC = 'assets/bgm.mp3';
