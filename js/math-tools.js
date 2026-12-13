'use strict';
/* ================= 文字題自動配圖＋互動情節 ================= */
const AV_EM = [[/蘋果/, '🍎'], [/橘子|柳丁/, '🍊'], [/梨/, '🍐'], [/西瓜/, '🍉'], [/草莓/, '🍓'], [/香蕉/, '🍌'], [/糖果|糖/, '🍬'], [/餅乾/, '🍪'], [/蛋糕/, '🍰'], [/麵包/, '🍞'],
  [/鉛筆|筆/, '✏️'], [/書|本/, '📚'], [/貼紙/, '⭐'], [/花/, '🌸'], [/魚/, '🐟'], [/鳥/, '🐦'], [/雞蛋/, '🥚'], [/雞/, '🐔'], [/狗/, '🐶'], [/貓/, '🐱'], [/兔/, '🐰'], [/骨頭/, '🦴'],
  [/球/, '⚽'], [/車|巴士|火車/, '🚗'], [/蛋/, '🥚'], [/元|錢|硬幣/, '🪙'], [/人|學生|小朋友|座位|同學/, '🧒'], [/氣球/, '🎈'], [/橡實|堅果/, '🌰'], [/葉/, '🍃'], [/星/, '⭐'], [/票/, '🎫']];
const avEm = t => (AV_EM.find(([r]) => r.test(t)) || [0, '🌰'])[1];
const AV_LEAD = { seq: '數字小路被風吹亂了，幫我把石頭排好！', cmp: '我們來比一比，誰比較多？', add: '我收到好多東西，幫我算算看一共有多少！', sub: '有些東西被拿走了，還剩多少呢？', mul: '一份一份裝好，幫我算算看！', div: '要分給好朋友，每個人分幾個？', num: '這題有點難，我們一起動手想想看！' };
function avOp(t) {
  if (/→|□|（ ）|\(\s*\)|規律|依照順序|數到|倒著數/.test(t)) return 'seq';
  if (/哪一個|哪一種|比較|最大|最小|誰|夠不夠|夠嗎|都能/.test(t)) return 'cmp';
  if (/平分|每.*分|÷|分成|分給/.test(t)) return 'div';
  if (/每|倍|×|乘/.test(t)) return 'mul';
  if (/剩|少|拿走|用掉|吃掉|飛走|減|－|-|送給|走了/.test(t)) return 'sub';
  if (/一共|共有|合起來|加|＋|\+|又|再|多/.test(t)) return 'add';
  return 'num';
}
const avRow = (n, em, lab) => `<div class="avrow"><b class="avn">${lab}</b><div class="er">${Array.from({ length: n }, (_, k) => em === '🧒' && typeof girlImg === 'function' ? `<i class="avgirl">${girlImg(k * 5 + n, 40)}</i>` : `<i>${em}</i>`).join('')}</div></div>`;
const avBlocks = n => { const h = Math.floor(n / 100), t = Math.floor(n / 10) % 10, o = n % 10; return `<span class="avblk">${'<i class="bk b100"></i>'.repeat(h)}${'<i class="bk b10"></i>'.repeat(t)}${'<i class="bk b1"></i>'.repeat(o)}</span>`; };
function autoVis(q, A) {
  const t = q.text.replace(/<[^>]+>/g, ''), nums = (t.match(/\d+/g) || []).map(Number).filter(n => n < 1e7), em = avEm(t), mx = Math.max(0, ...nums);
  let vis = '', tool = null, op = avOp(t);
  /* 只在「有意義」的時候配圖：認得出題目裡的東西、沒有單位換算／時間日期／小數分數，數量也合理；否則不配圖，避免出現和題目無關的教具 */
  const known = AV_EM.some(([r]) => r.test(t)), measure = /公分|公尺|公里|公斤|公克|公升|毫升|平方|立方|點|分鐘|秒|小時|[0-9]\s*月|[0-9]\s*日|星期|年|度|%|％|分之|周長|面積|體積|角/.test(t), frac = /\d\.\d|\d\s*\/\s*\d/.test(t) || /frac|mixn/.test(q.text);
  if (op !== 'seq' && (!known || measure || frac || nums.length < (op === 'cmp' || op === 'num' ? 1 : 2) || nums.length > 3)) { q.av = 1; q.avSkip = 1; return; }
  if (op === 'seq') {
    const tn = t.replace(/（\s*）|\(\s*\)|□|＿+|_+/g, '?');
    let rows = (tn.match(/(?:(?:\d+|\?)\s*[→＞>]\s*)+(?:\d+|\?)/g) || []).map(m => m.split(/[→＞>]/).map(s => s.trim()));
    if (!rows.length) { const tk = tn.split(/[、，,\s]+/).map(s => s.trim()).filter(s => /^\d+$|^\?$/.test(s)); if (tk.length >= 3 && tk.includes('?')) rows = [tk]; }
    rows = rows.filter(r => r.length >= 3).slice(0, 4);
    if (rows.length) vis = rows.map((r, ri) => `<div class="avpath" data-r="${ri}">${r.slice(0, 10).map((s, i) => s !== '?' ? `<button class="avstone" data-i="${i}">${s}</button>` : `<button class="avstone q" data-i="${i}">?</button>`).join('<span class="avstep">›</span>')}<div class="avfrog">🐸</div></div>`).join('') + `<small class="avtip">👆 點石頭讓青蛙跳過去，數數看每一步多（少）多少</small>`;
    else op = 'num';
  }
  if (!vis && (!known || measure || frac)) { q.av = 1; q.avSkip = 1; return; }
  const per = +((t.match(/每[^\d，。！？]{0,6}(\d+)/) || [])[1] || 0), grpN = nums.find(n => n !== per) || 0;
  if (!vis && op === 'mul' && per && per <= 10 && grpN && grpN <= 10 && nums.length === 2) { tool = { t: 'groups', k: per, e: em, pn: em === '🧒' ? (/排/.test(t) ? '排' : '組') : (t.match(/每(.)/) || [])[1] || '盤' }; }
  if (!vis && !tool && nums.length && mx <= 20 && nums.length <= 3 && ['add', 'sub', 'num', 'cmp'].includes(op) && !/包|盒|箱|組|排|袋|束|串|打/.test(t)) vis = `<div class="g1pic avpic">${nums.map((n, i) => avRow(n, em, n)).join('')}</div><small class="avtip">👆 點一點圖片，一個一個數</small>`;
  if (!vis && !tool && nums.length && mx <= 999 && nums.length <= 3) {
    if (op === 'cmp') q.tbxWant = 1; else if (false) vis = `<div class="avcmp">${nums.map(n => `<div class="avcol"><div class="avbar" style="height:${20 + n / mx * 140}px"></div>${avBlocks(n)}<b>${n}</b></div>`).join('')}</div>`;
    else tool = { t: 'blocks' };
  }
  if (!vis && !tool && nums.length) q.tbxWant = 1; else if (false) vis = `<div class="avcmp">${nums.slice(0, 4).map(n => `<div class="avcol"><div class="avbar" style="height:${20 + n / (mx || 1) * 140}px"></div><b>${n.toLocaleString()}</b></div>`).join('')}</div>`;
  const tiles = nums.length >= 2 && ['add', 'sub', 'mul', 'div'].includes(op) ? `<div class="avexp"><span class="avexl">🧮 算式板</span>${[...new Set(nums)].slice(0, 5).map(n => `<button class="avt" data-v="${n}">${n}</button>`).join('')}${['＋', '－', '×', '÷', '（', '）'].map(o => `<button class="avt op" data-v="${o}">${o}</button>`).join('')}<button class="avt clr" data-v="⌫">⌫ 復原</button><button class="avt key" data-v="KEY">🔢</button><span class="avkeys" hidden>${'1234567890'.split('').map(d => `<button class="avt dg" data-v="${d}">${d}</button>`).join('')}</span><b class="avout" id="avout">點數字和符號，排出算式</b></div>` : '';
  const face = (() => { try { const g = (CUR && CUR.gd) || null, k = (g && g.svg) || A.friend; if (k && typeof GIMG !== 'undefined' && GIMG[k] && GIMG[k].idle) return `<img class="avface" src="${GIMG[k].idle}" alt="">`; } catch (e) { } return ''; })();
  const lead = (op === 'div' || op === 'mul') && /剩|破|壞|吃|送|用掉|拿走/.test(t) ? '這題有兩個步驟：先算剩下多少，再分一分！' : AV_LEAD[op];
  const story = `<div class="avstory">${face ? `<span class="avem">${face}</span>` : ''}<b>${(CUR && CUR.gname) || A.fname || '森林朋友'}：</b>${lead}</div><div class="avitems">${typeof GIRL_RE !== 'undefined' && GIRL_RE.test(t) ? '' : em}</div>`;
  q.pic = story + vis + tiles;
  if (tool) q.tool = tool;
  q.av = 1;
}
document.addEventListener('click', e => {
  const st = e.target.closest('.avstone');
  if (st) { const f = st.parentElement.querySelector('.avfrog'), r = st.getBoundingClientRect(), pr = st.parentElement.getBoundingClientRect(); if (f) { f.style.transform = `translate(${r.left - pr.left + r.width / 2 - 14}px,${r.top - pr.top - 26}px)`; f.classList.remove('hopa'); void f.offsetWidth; f.classList.add('hopa'); } st.parentElement.querySelectorAll('.avstone').forEach(s => s.classList.toggle('on', s === st)); sfx('tap'); return; }
  const tl = e.target.closest('.avt'); if (!tl) return;
  const o = document.getElementById('avout'); if (!o) return; CUR.avx = CUR.avx || [];
  if (tl.dataset.v === 'KEY') { const k = tl.parentElement.querySelector('.avkeys'); if (k) k.hidden = !k.hidden; return; }
  if (tl.dataset.v === '⌫') CUR.avx.pop(); else if (tl.classList.contains('dg') && CUR.avx.length && /^\d+$/.test(CUR.avx[CUR.avx.length - 1])) CUR.avx[CUR.avx.length - 1] += tl.dataset.v; else if (CUR.avx.length < 15) CUR.avx.push(tl.dataset.v);
  const ex = CUR.avx.join(' '); let val = ''; try { const js = CUR.avx.join('').replace(/＋/g, '+').replace(/－/g, '-').replace(/×/g, '*').replace(/÷/g, '/').replace(/（/g, '(').replace(/）/g, ')'); if (/^[\d+\-*/().]+$/.test(js) && /\d$|\)$/.test(js)) { const r = Function('return (' + js + ')')(); if (isFinite(r)) val = ` ＝ ${+r.toFixed(4)}`; } } catch (er) { }
  o.textContent = ex ? ex + val : '點數字和符號，排出算式'; sfx('tap');
});

/* ===== 錢幣互動工具（錢幣單元的題目都會出現）===== */
const MONEY_SETS = ['g1s1', 'g2a2', 'g2c2', 'g2gB'];
const MONEY_D = [1, 5, 10, 50, 100, 500, 1000];
function moneyTool(q) {
  if (/^g3|^g4[bcd]/.test((CUR && CUR.id) || '')) return { t: 'money', set: [1, 5, 10, 50, 100, 500, 1000] };
  const t = q.text.replace(/<[^>]+>/g, ''), nums = (t.match(/\d+/g) || []).map(Number);
  let set = MONEY_D.filter(d => nums.includes(d));
  if (set.length < 2) { const mx = Math.max(10, ...nums); set = MONEY_D.filter(d => d <= Math.max(50, mx)); }
  return { t: 'money', set };
}
function isMoneyQ(q) {
  const sid = CUR && CUR.id; const t = (q.text || '').replace(/<[^>]+>/g, '');
  if (!['num', 'multi', 'choice'].includes(q.kind) || q.tool || KINDS[q.kind]) return false;
  if (/^g3[a-d]|^g4[bcd]/.test(sid || '')) return !q.pic;   /* 三年級整數單元：都用錢幣工具 */
  return MONEY_SETS.includes(sid) || (/(\d+\s*元|錢幣|硬幣|鈔票)/.test(t) && /^g[12]/.test(sid || ''));
}
function moneyHtml(t) {
  return `<div class="mtool"><div class="mthead">💰 錢幣工具：點錢放進錢包，點錢包裡的錢可以拿出來</div>
  <div class="mtpal">${t.set.map(v => `<button class="mtadd" data-madd="${v}">${P1.coin(v)}<small>${v} 元</small></button>`).join('')}</div>
  <div class="mtwallet" id="mtw"><span class="dim">👛 錢包是空的</span></div>
  <div class="mtfoot"><b id="mtsum">共 0 元</b><button class="btn sm" data-mclr="1">🧹 清空</button></div></div>`;
}
function bindMoney(t) {
  const S = CUR.mt = {}; const W = document.getElementById('mtw'), sum = document.getElementById('mtsum'); if (!W) return;
  const draw = () => {
    const ks = Object.keys(S).map(Number).filter(v => S[v] > 0).sort((a, b) => b - a), tot = ks.reduce((a, v) => a + v * S[v], 0);
    W.innerHTML = ks.length ? ks.map(v => `<div class="mtgrp"><div class="mtstack">${Array.from({ length: Math.min(S[v], 12) }, () => `<button class="mtrm" data-mrm="${v}">${P1.coin(v)}</button>`).join('')}${S[v] > 12 ? `<i>…</i>` : ''}</div><small>${v} 元 × <b>${S[v]}</b></small></div>`).join('') : '<span class="dim">👛 錢包是空的</span>';
    sum.textContent = `共 ${tot} 元`;
  };
  document.querySelectorAll('[data-madd]').forEach(b => b.onclick = () => { const v = +b.dataset.madd; S[v] = (S[v] || 0) + 1; sfx('coin'); draw(); });
  W.onclick = e => { const b = e.target.closest('[data-mrm]'); if (!b) return; const v = +b.dataset.mrm; S[v] = Math.max(0, (S[v] || 0) - 1); sfx('tap'); draw(); };
  const c = document.querySelector('[data-mclr]'); if (c) c.onclick = () => { Object.keys(S).forEach(k => delete S[k]); sfx('tap'); draw(); };
  mdBindStandalone(sum.closest('.mtool'), '錢幣工具', () =>
    [Object.entries(S).reduce((total, [value, count]) => total + Number(value) * count, 0)]);
  draw();
}

/* ================= 直式除法格子（五年級除法題）：點格子，再按下面的 0～9 填數字 ================= */
/* 從題目找出「被除數 ÷ 除數」 */
function ldivOf(q) {
  const sid = (CUR && CUR.id) || '';
  if (!/^g5[aef]/.test(sid) || q.frac || q.mixed || q.simp || !['num', 'multi'].includes(q.kind)) return null;
  if (/class="frac"/.test(q.text || '') || /class="frac"/.test(q.explain || '')) return null;
  for (const s of [q.text || '', q.explain || '']) {
    const t = s.replace(/<[^>]+>/g, ' '), m = t.match(/(\d+(?:\.\d+)?)\s*(?:÷|\/)\s*(\d+(?:\.\d+)?)/);
    if (m && +m[2] > 1 && +m[1] >= +m[2] / 100) return { t: 'ldiv', a: m[1], b: m[2] };
  }
  return null;
}
function ldivHtml(t) {
  const q = CUR.qs[CUR.i], A = t.a.replace(/^0+(?=\d)/, ''), B = t.b, digs = A.replace('.', '').split(''), dot = A.includes('.') ? A.indexOf('.') : -1;
  const val = +A / +B, whole = Number.isInteger(+(val.toFixed(6))), num = q.kind === 'num' && !Number.isInteger(q.answer);
  const extra = !whole && num ? Math.min(3, Math.max(1, String(+q.answer).split('.')[1] ? String(+q.answer).split('.')[1].length - (dot < 0 ? 0 : digs.length - dot) : 1)) : 0;
  const n = digs.length + Math.max(0, extra), nb = B.length, qd = Math.max(1, String(Math.floor(val)).length + (extra || (dot >= 0 ? digs.length - dot : 0))), rows = Math.min(10, qd * 2);
  const cell = (r, c, txt = '', cls = '') => `<b class="ldc ${cls}" data-r="${r}" data-c="${c}">${txt}</b>`;
  let h = `<div class="ldiv" style="--n:${n};--nb:${nb}">`;
  /* 商 */
  h += `<div class="ldrow"><i class="ldsp" style="width:calc(${nb + 1} * var(--ldw))"></i>${Array.from({ length: n }, (_, c) => cell(0, c, '', 'in')).join('')}</div>`;
  /* 除數 ) 被除數 */
  h += `<div class="ldrow ldmain">${B.split('').map(d => `<b class="ldc fix">${d}</b>`).join('')}<b class="ldc ldbr">)</b>${Array.from({ length: n }, (_, c) => `<b class="ldc fix top">${digs[c] !== undefined ? digs[c] : ''}${dot >= 0 && c === dot - 1 ? '<em class="lddot">.</em>' : ''}</b>`).join('')}</div>`;
  /* 計算列 */
  for (let r = 1; r <= rows; r++) h += `<div class="ldrow ${r % 2 ? 'ldsub' : ''}"><i class="ldsp" style="width:calc(${nb + 1} * var(--ldw))"></i>${Array.from({ length: n }, (_, c) => cell(r, c, '', 'in')).join('')}</div>`;
  h += `</div><div class="ldpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(d => `<button class="ldk" data-k="${d}">${d}</button>`).join('')}<button class="ldk" data-k=".">.</button><button class="ldk wide" data-k="del">⌫</button><button class="ldk wide" data-k="clr">清空</button></div><small class="ldtip">👆 先點格子，再按數字。最上面一排寫商，下面寫乘出來的數和相減的結果</small>`;
  return h;
}
function bindLdiv(root, values = {}) {
  root = root || document.querySelector('.wtool') || document; const box = root.querySelector('.ldiv'); if (!box) return;
  const cells = [...box.querySelectorAll('.ldc.in')]; let sel = cells[0];
  const key = c => c.dataset.r + '_' + c.dataset.c;
  const write = (c, value) => {
    c.textContent = value;
    if (value) values[key(c)] = value; else delete values[key(c)];
  };
  cells.forEach(c => { c.textContent = values[key(c)] || ''; });
  const pick = c => { cells.forEach(x => x.classList.toggle('on', x === c)); sel = c; };
  pick(cells.find(c => c.dataset.r === '0'));
  cells.forEach(c => c.onclick = () => { pick(c); sfx('tap'); });
  root.querySelectorAll('.ldk:not([data-ta])').forEach(k => k.onclick = () => {
    const v = k.dataset.k; sfx('tap');
    if (v === 'clr') { cells.forEach(c => write(c, '')); return pick(cells[0]); }
    if (!sel) return;
    if (v === 'del') { if (sel.textContent) write(sel, ''); else { const p = cells[cells.indexOf(sel) - 1]; if (p && p.dataset.r === sel.dataset.r) { write(p, ''); pick(p); } } return; }
    if (v === '.') { write(sel, sel.textContent.replace('.', '') + '.'); return; }
    write(sel, v + (sel.textContent.endsWith('.') ? '.' : ''));
    const nx = cells[cells.indexOf(sel) + 1]; if (nx && nx.dataset.r === sel.dataset.r) pick(nx);
  });
  if (root.matches('.wtool')) mdBindStandalone(root, 'vboard', () => [mdColumnValue(values, 0)]);
}

/* ================= 🧰 教具工具箱（12 種核心教具＋倍數棋盤） =================
 * 共用規則：拿取（上方選教具）→ 操作（點、拖曳、加減）→ 觀察（上方即時讀數）
 * → ↩ 上一步 → 💡 怎麼用（只提示操作，不給答案）→ 🔄 重做 → 記錄（每關用過哪些教具、操作幾次）。 */
const TB = { k: null, S: null, undo: [], q: null, A: null, list: [], tip: false };
const tbClamp = (v, a, b) => Math.max(a, Math.min(b, v));
const tbNums = q => ((q.text || '').replace(/<[^>]+>/g, ' ').match(/\d+(?:\.\d+)?/g) || []).map(Number);
const tbInts = q => tbNums(q).filter(Number.isInteger);
const tbFracs = q => { const out = [], re = /(?:<span class="mixn">(\d+))?<span class="frac"><b>(\d+)<\/b><i>(\d+)<\/i><\/span>/g; let m; while ((m = re.exec(q.text || ''))) out.push({ n: (+m[1] || 0) * +m[3] + +m[2], d: +m[3] }); return out; };
const tbG = (a, b) => b ? tbG(b, a % b) : a;
const tbFr = (n, d) => { if (!d) return '0'; const g = tbG(n, d) || 1, N = n / g, D = d / g; return D === 1 ? String(N) : N > D ? `${Math.floor(N / D)}${frc(N % D, D)}` : frc(N, D); };
const tbRaw = (k, d, unit = '條') => `${frc(k, d)}${k >= d && d > 0 ? `<small>（滿 ${Math.floor(k / d)} ${unit}${k % d ? `又 ${k % d} 格` : ''}）</small>` : ''}`;
const tbStep = (k, v, lab) => `<span class="tbstep"><b>${lab}</b><button data-ta="${k}" data-tv="-1">－</button><em>${v}</em><button data-ta="${k}" data-tv="1">＋</button></span>`;
const tbBtn = (a, v, t, cls = '') => `<button class="tbb ${cls}" data-ta="${a}" data-tv="${v}">${t}</button>`;
function decFracInfo(q) {
  const text = (q && q.text || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
  if (/百分率|百分之|[%％]/.test(text) || q && q.kind === 'multi' && q.fields && q.fields.length > 3 && !q.frac && !q.mixed) return null;
  const decimal = text.match(/\d+\.\d+/);
  const pointToFrac = /數線上.{0,24}點用分數記作/.test(text);
  const toFrac = pointToFrac || !!decimal && (/用分數.{0,8}(?:表示|記作)|化成分數|改寫成分數|換成分數|最簡分數/.test(text) || /小數.{0,8}分數/.test(text));
  const toDec = /用小數.{0,8}(?:表示|記作)|分數.{0,8}(?:化成|改寫|換成)小數|化成小數|改寫成小數/.test(text);
  if (!toFrac && !toDec) return null;
  const reduce = (n, d) => { const g = tbG(Math.abs(n), Math.abs(d)) || 1; return { n: n / g, d: d / g }; };
  const fromDecimal = value => {
    const m = String(value).match(/^(\d+)(?:\.(\d+))?$/);
    if (!m) return null;
    const part = m[2] || '', d = 10 ** part.length;
    return reduce(+m[1] * d + +(part || 0), d);
  };
  if (toFrac) {
    let decimalText, value;
    if (decimal) {
      decimalText = decimal[0];
      value = fromDecimal(decimalText);
    } else if (q && Array.isArray(q.answer)) {
      const a = q.answer;
      value = q.mixed && a.length === 3 ? reduce(a[0] * a[2] + a[1], a[2]) : a.length >= 2 ? reduce(a[0], a[1]) : null;
      if (value) decimalText = String(value.n / value.d);
    }
    return value ? { direction: 'toFrac', decimal: decimalText, n: value.n, d: value.d } : null;
  }
  const found = q ? tbFracs(q)[0] : null;
  const f = found || (q && typeof q.answer === 'number' ? fromDecimal(q.answer) : null);
  return f && f.d ? { direction: 'toDec', n: f.n, d: f.d, explicit: !!found } : null;
}
function tbPaint(id, k) { const m = document.querySelector('#tbx .tbmain'); if (!m || m._dg === TB.k) return; m._dg = TB.k; let drag = false; const hit = e => { const el = document.elementFromPoint(e.clientX, e.clientY); return el && el.dataset && el.dataset.i != null && el.closest('#' + id) ? +el.dataset.i : null; };
  m.onpointerdown = e => { if (!e.target.closest('#' + id)) return; e.preventDefault(); drag = true; m.setPointerCapture(e.pointerId); TB.undo.push(JSON.stringify(TB.S)); TB.rev = true; const i = hit(e); if (i != null && TOOLS[k].act(TB.S, 'paint', i) !== false) tbRender(true); };
  m.onpointermove = e => { if (!drag) return; e.preventDefault(); const i = hit(e); if (i != null && TOOLS[k].act(TB.S, 'paint', i) !== false) tbRender(true); };
  m.onpointerup = m.onpointercancel = () => { if (drag) tbLog(); drag = false; }; }
const TB_COL = ['#f6a9c4', '#8fc8ee', '#ffd36b'];

const TOOLS = {
  /* 1. 數線 */
  nline: { n: '數線', ic: '🐰', tip: '按「進」往右跳、按「退」往左跳。加法往右，減法往左，看看小兔最後停在哪裡。',
    init(q) { const ns = tbInts(q), mx = Math.max(10, ...ns.filter(v => v <= 200)), hi = mx <= 20 ? 20 : Math.min(200, Math.ceil(mx / 10) * 10 + 10); return { lo: 0, hi, pos: ns.length && ns[0] <= hi ? ns[0] : 0, jumps: [] }; },
    html(S) { const n = S.hi - S.lo, U = n <= 20 ? 34 : n <= 60 ? 16 : 9, W = n * U + 60, X = v => 30 + (v - S.lo) * U, Y = 112;
      let s = `<svg viewBox="0 0 ${W} 150" width="${W}" height="150"><path d="M20 ${Y} H${W - 20}" stroke="#8b6a4f" stroke-width="3"/>`;
      for (let v = S.lo; v <= S.hi; v++) { const big = v % 10 === 0, lab = n <= 20 || big || (n <= 60 && v % 5 === 0); s += `<path d="M${X(v)} ${Y - (big ? 12 : 7)} V${Y + (big ? 12 : 7)}" stroke="#8b6a4f" stroke-width="${big ? 2.6 : 1.6}"/>` + (lab ? `<text x="${X(v)}" y="${Y + 30}" text-anchor="middle" font-size="${big ? 15 : 13}" font-weight="800" fill="#6b4a33">${v}</text>` : ''); }
      S.jumps.slice(-12).forEach(([a, b]) => { const h = Math.min(60, 14 + Math.abs(b - a) * U * 0.3); s += `<path d="M${X(a)} ${Y - 6} Q${(X(a) + X(b)) / 2} ${Y - 6 - h * 2} ${X(b)} ${Y - 6}" fill="none" stroke="${b > a ? '#e88aa8' : '#7cb7e0'}" stroke-width="3"/>`; });
      s += `<text x="${X(S.pos)}" y="${Y - 10}" text-anchor="middle" font-size="30">🐰</text></svg>`;
      return `<div class="tbscroll" id="tbnl">${s}</div><div class="tbrow">${tbBtn('j', -10, '⬅ 退 10')}${tbBtn('j', -1, '⬅ 退 1')}${tbBtn('j', 1, '進 1 ➡')}${tbBtn('j', 10, '進 10 ➡')}</div>`; },
    read: S => `小兔在 <b>${S.pos}</b>，跳了 ${S.jumps.length} 次`,
    act(S, a, v) { if (a !== 'j') return false; const to = tbClamp(S.pos + v, S.lo, S.hi); if (to === S.pos) return false; S.jumps.push([S.pos, to]); S.pos = to; },
    after(S) { const w = document.getElementById('tbnl'); if (w) { const n = S.hi - S.lo, U = n <= 20 ? 34 : n <= 60 ? 16 : 9; w.scrollLeft = 30 + (S.pos - S.lo) * U - w.clientWidth / 2; } } },
  /* 2. 十格板 */
  tenframe: { n: '十格板', ic: '🔟', tip: '點格子放圓點（從左上開始排）。一個十格板放滿就是 10，看看還差幾個湊成 10。',
    init(q) { const ns = tbInts(q).filter(v => v <= 20); return { k: ns.length ? ns[0] : 0 }; },
    html(S) { const fr = f => `<div class="tbten">${Array.from({ length: 10 }, (_, i) => { const j = f * 10 + i; return `<button class="tbtc" data-ta="cell" data-tv="${j}">${j < S.k ? `<i style="background:${f ? '#8fc8ee' : '#f37a8f'}"></i>` : ''}</button>`; }).join('')}</div>`;
      return `<div class="tbrow">${fr(0)}${fr(1)}</div><div class="tbrow">${tbBtn('add', -1, '－1')}${tbBtn('add', 1, '＋1')}${tbBtn('set', 0, '清空')}</div>`; },
    read: S => `一共 <b>${S.k}</b> 個　${S.k < 10 ? `（再 ${10 - S.k} 個就湊成 10）` : S.k === 10 ? '（剛好湊成 10！）' : `（10 和 ${S.k - 10}）`}`,
    act(S, a, v) { if (a === 'cell') S.k = v < S.k ? v : v + 1; else if (a === 'add') S.k = tbClamp(S.k + v, 0, 20); else if (a === 'set') S.k = 0; else return false; } },
  /* 3. 十進位積木 */
  base10: { n: '十進位積木', ic: '🧱', tip: '用「＋百、＋十、＋個」拿積木。10 個一可以換成 1 條十，10 條十可以換成 1 片百（借位時反過來換）。',
    init: () => ({ h: 0, t: 0, o: 0 }),
    html(S) { const sq = '<svg viewBox="0 0 44 44" width="44" height="44"><rect x="1" y="1" width="42" height="42" fill="#ffd36b" stroke="#b07a4f" stroke-width="1.5"/>' + Array.from({ length: 9 }, (_, i) => `<path d="M${5.2 * (i + 1) + 1} 1 V43 M1 ${4.2 * (i + 1) + 1} H43" stroke="#d9a650" stroke-width=".6"/>`).join('') + '</svg>';
      const rod = '<svg viewBox="0 0 8 44" width="8" height="44"><rect x="0.5" y="0.5" width="7" height="43" fill="#8fc8ee" stroke="#4f86b0"/>' + Array.from({ length: 9 }, (_, i) => `<path d="M0 ${4.4 * (i + 1)} H8" stroke="#4f86b0" stroke-width=".6"/>`).join('') + '</svg>';
      const one = '<i class="tbone"></i>';
      return `<div class="tbb10"><div class="tbcol"><small>百</small><div>${sq.repeat(S.h) || '　'}</div></div><div class="tbcol"><small>十</small><div>${rod.repeat(S.t) || '　'}</div></div><div class="tbcol"><small>一</small><div class="tbones">${one.repeat(S.o) || '　'}</div></div></div>
        <div class="tbrow">${tbBtn('h', 1, '＋百')}${tbBtn('h', -1, '－百')}${tbBtn('t', 1, '＋十')}${tbBtn('t', -1, '－十')}${tbBtn('o', 1, '＋個')}${tbBtn('o', -1, '－個')}</div>
        <div class="tbrow">${tbBtn('x', 'ot', '10 個 → 1 十', 'sm')}${tbBtn('x', 'to', '1 十 → 10 個', 'sm')}${tbBtn('x', 'th', '10 十 → 1 百', 'sm')}${tbBtn('x', 'ht', '1 百 → 10 十', 'sm')}</div>`; },
    read: S => `${S.h} 個百、${S.t} 個十、${S.o} 個一 ＝ <b>${S.h * 100 + S.t * 10 + S.o}</b>`,
    act(S, a, v) { if ('hto'.includes(a) && a.length === 1) { const nv = S[a] + v; if (nv < 0 || nv > 20) return false; S[a] = nv; return; }
      if (a !== 'x') return false; if (v === 'ot' && S.o >= 10) { S.o -= 10; S.t++; } else if (v === 'to' && S.t >= 1) { S.t--; S.o += 10; } else if (v === 'th' && S.t >= 10) { S.t -= 10; S.h++; } else if (v === 'ht' && S.h >= 1) { S.h--; S.t += 10; } else return false; } },
  /* 4. 乘法陣列 */
  array: { n: '乘法陣列', ic: '🔵', tip: '用「排數」和「每排幾個」排出陣列，數一數一共有幾個。也可以把陣列切成兩半來想。',
    init(q) { const ns = tbInts(q).filter(v => v >= 1 && v <= 12); return { r: ns[0] || 3, c: ns[1] || 4 }; },
    html(S) { const d = S.r * S.c > 80 ? 14 : 20; return `<div class="tbrow">${tbStep('r', S.r, '排數')}${tbStep('c', S.c, '每排')}</div><svg viewBox="0 0 ${S.c * d + 10} ${S.r * d + 10}" width="${S.c * d + 10}" height="${S.r * d + 10}">${Array.from({ length: S.r * S.c }, (_, i) => `<circle cx="${5 + d / 2 + (i % S.c) * d}" cy="${5 + d / 2 + Math.floor(i / S.c) * d}" r="${d * 0.36}" fill="${Math.floor(i / S.c) % 2 ? '#8fc8ee' : '#f6a9c4'}" stroke="#8b6a4f" stroke-width="1"/>`).join('')}</svg>`; },
    read: S => `${S.r} 排 × 每排 ${S.c} 個 ＝ <b>${S.r * S.c}</b> 個`,
    act(S, a, v) { if (a !== 'r' && a !== 'c') return false; const nv = tbClamp(S[a] + v, 1, 12); if (nv === S[a]) return false; S[a] = nv; } },
  /* 5. 除法分配籃 */
  share: { n: '分配籃', ic: '🧺', tip: '先設定「總數」和「籃子數」，再按「分一輪」，每個籃子各放 1 個。分到不夠再分一輪時，剩下的就是餘數。',
    init(q) { const ns = tbInts(q); let n = ns.find(v => v >= 2 && v <= 100) || 12, k = ns.find(v => v !== n && v >= 2 && v <= 10) || 3; if (k > n) [n, k] = [12, 3]; return { n, k, g: 0 }; },
    html(S) { const rem = S.n - S.g * S.k, pile = rem <= 60 ? '🍬'.repeat(rem) : `🍬 × ${rem}`;
      return `<div class="tbrow">${tbStep('n', S.n, '總數')}${tbBtn('n', 10, '＋10', 'sm')}${tbBtn('n', -10, '－10', 'sm')}${tbStep('k', S.k, '籃子')}</div><div class="tbpile">${pile || '（分完了）'}</div>
        <div class="tbbaskets">${Array.from({ length: S.k }, () => `<div class="tbbasket"><div>${S.g <= 20 ? '🍬'.repeat(S.g) : '🍬 × ' + S.g}</div><span>🧺 ${S.g}</span></div>`).join('')}</div>
        <div class="tbrow">${tbBtn('give', 1, '分一輪')}${tbBtn('give', 99, '全部分完')}</div>`; },
    read(S) { const rem = S.n - S.g * S.k; return `每籃 <b>${S.g}</b> 個，還剩 <b>${rem}</b> 個${rem < S.k ? '（不夠再分一輪了）' : ''}`; },
    act(S, a, v) { if (a === 'n' || a === 'k') { const nv = a === 'n' ? tbClamp(S.n + v, 1, 100) : tbClamp(S.k + v, 1, 10); if (nv === S[a]) return false; S[a] = nv; S.g = 0; return; }
      if (a !== 'give') return false; const max = Math.floor(S.n / S.k); if (S.g >= max) return false; S.g = v === 99 ? max : S.g + 1; } },
  /* 6. 直式計算板 */
  vboard: { n: '直式計算板', ic: '📝', tip: '點格子，再按下面的數字。從個位算起，進位的小數字寫在最上面一排；除法先寫商，再寫乘出來的數和相減的結果。',
    resultRow(S) { const digits = S.b.replace('.', '').length; return S.op === '×' && digits > 1 ? digits + 1 : 1; },
    result(S) {
      if (S.edit || !S.a || !S.b) return null;
      return mdColumnValue(S.cells, S.op === '÷' ? 0 : this.resultRow(S));
    },
    init(q) { const t = (q.text || '').replace(/<[^>]+>/g, ' ').replace(/（|）/g, ' '), m = /class="frac"/.test(q.text || '') ? null : t.match(/(\d+(?:\.\d+)?)\s*([＋+－\-×x÷/])\s*(\d+(?:\.\d+)?)/);
      let a, b, op; if (m) { a = m[1]; b = m[3]; op = { '＋': '+', '+': '+', '－': '-', '-': '-', '×': '×', x: '×', '÷': '÷', '/': '÷' }[m[2]]; }
      else { let ns = tbNums(q); if (ns.length > 2) ns = ns.filter(v => v !== 1); a = ns[0] != null ? String(ns[0]) : ''; b = ns[1] != null ? String(ns[1]) : ''; op = /除以|平分|平均|分給|分成|每.{0,6}裝|幾袋|幾包|幾盒/.test(t) ? '÷' : (/每|倍/.test(t) || (/(^|[^\d.])1\s*[^\d\s.]/.test(t) && /共|全部/.test(t))) ? '×' : /剩|少|相差|多多少|還有/.test(t) ? '-' : '+'; }
      if (/class="frac"/.test(q.text || '')) { a = ''; b = ''; if (/÷|除/.test(t)) op = '÷'; }
      if (op === '-' && +b > +a) [a, b] = [b, a]; if (op === '÷' && +b > +a && +b > 0) [a, b] = [b, a];
      return { a: a || '', b: b || '', op, cells: {}, sel: null, ent: a ? 'b' : 'a', edit: !(a && b) }; },
    html(S) { const opName = { '+': ['第一個數', '第二個數'], '-': ['被減數', '減數'], '×': ['被乘數', '乘數'], '÷': ['被除數', '除數'] }[S.op], opBtns = `<div class="tbrow">${['+', '-', '×', '÷'].map(o => tbBtn('op', o, { '+': '＋ 加法', '-': '－ 減法', '×': '× 乘法', '÷': '÷ 除法' }[o], S.op === o ? 'on sm' : 'sm')).join('')}</div>`;
      if (S.edit || !S.a || !S.b) return `<div class="tbent">${['a', 'b'].map((k, i) => `<button class="tbentb ${S.ent === k ? 'on' : ''}" data-ta="ent" data-tv="${k}"><small>${opName[i]}</small><b>${S[k] || '？'}</b></button>`).join(`<span class="tbop">${{ '+': '＋', '-': '－', '×': '×', '÷': '÷' }[S.op]}</span>`)}</div><div class="ldpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(d => `<button class="ldk" data-ta="num" data-tv="${d}">${d}</button>`).join('')}<button class="ldk" data-ta="num" data-tv=".">.</button><button class="ldk wide" data-ta="num" data-tv="del">⌫</button></div>${opBtns}<div class="tbrow">${tbBtn('go', 0, '✅ 排好直式', S.a && S.b ? '' : 'off')}</div>`;
      const save = TB.md ? `<div class="tbrow">${tbBtn('x:save', 0, '💾 存到答案暫存區', 'sm')}</div>` : '';
      if (S.op === '÷' && S.a && S.b) return ldivHtml({ t: 'ldiv', a: S.a, b: S.b }) + save + opBtns + `<div class="tbrow">${tbBtn('edit', 0, '✏️ 改數字', 'sm')}</div>`;
      let A = S.a, B = S.b; if (S.op !== '×') { const fa = (A.split('.')[1] || '').length, fb = (B.split('.')[1] || '').length, f = Math.max(fa, fb); if (f) { A = (+A).toFixed(f); B = (+B).toFixed(f); } }
      const da = A.replace('.', ''), db = B.replace('.', ''), pa = A.includes('.') ? A.length - 1 - A.indexOf('.') : 0, pb = B.includes('.') ? B.length - 1 - B.indexOf('.') : 0;
      const n = Math.max(da.length, db.length) + (S.op === '×' ? db.length : 1) + 1, mul = S.op === '×';
      const cell = (r, c, txt, cls) => `<b class="ldc ${cls}" ${cls.includes('in') ? `data-ta="sel" data-tv="${r}_${c}"` : ''}>${txt}</b>`, rowFix = (s, p, op = '') => Array.from({ length: n }, (_, c) => { const i = c - (n - s.length); return cell(0, c, c === 0 && op ? op : i >= 0 ? s[i] + (p && i === s.length - 1 - p ? '<em class="lddot">.</em>' : '') : '', 'fix'); }).join('');
      const ed = r => Array.from({ length: n }, (_, c) => { const k = r + '_' + c; return cell(r, c, S.cells[k] || '', 'in' + (S.sel === k ? ' on' : '') + (r === 0 ? ' small' : '')); }).join('');
      let h = `<div class="ldiv vb"><div class="ldrow">${ed(0)}</div><div class="ldrow">${rowFix(da, pa)}</div><div class="ldrow vbline">${rowFix(db, pb, { '+': '＋', '-': '－', '×': '×' }[S.op])}</div>`;
      const totalRows = this.resultRow(S); for (let r = 1; r <= totalRows; r++) h += `<div class="ldrow ${mul && db.length > 1 && r === db.length ? 'vbline' : ''}">${ed(r)}</div>`;
      return h + `</div>${save}<div class="ldpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(d => `<button class="ldk" data-ta="key" data-tv="${d}">${d}</button>`).join('')}<button class="ldk" data-ta="key" data-tv=".">.</button><button class="ldk wide" data-ta="key" data-tv="del">⌫</button></div>${opBtns}<div class="tbrow">${tbBtn('edit', 0, '✏️ 改數字', 'sm')}</div>`; },
    read: S => S.edit || !S.a || !S.b ? '先輸入要算的兩個數（點上面的格子，再按數字），再按「排好直式」' : `${S.a} ${{ '+': '＋', '-': '－', '×': '×', '÷': '÷' }[S.op]} ${S.b}：從${S.op === '÷' ? '最高位' : '個位'}開始，一位一位算`,
    act(S, a, v) { if (a === 'op') { if (S.op === v) return false; S.op = v; S.cells = {}; S.sel = null; if ((v === '-' || v === '÷') && +S.b > +S.a && !S.edit) [S.a, S.b] = [S.b, S.a]; return; }
      if (a === 'ent') { S.ent = v; return 'nosave'; } if (a === 'edit') { S.edit = true; S.ent = 'a'; return; }
      if (a === 'go') { if (!S.a || !S.b || +S.b === 0 && S.op === '÷') return false; S.edit = false; S.cells = {}; S.sel = null; return; }
      if (a === 'num') { let t = S[S.ent] || ''; if (v === 'del') t = t.slice(0, -1); else if (v === '.') { if (t.includes('.')) return false; t = (t || '0') + '.'; } else { if (t.replace('.', '').length >= 7) return false; t = t === '0' ? String(v) : t + v; } S[S.ent] = t; return; }
      if (a === 'sel') { S.sel = v; return 'nosave'; } if (a !== 'key' || !S.sel) return false;
      if (v === 'del') { delete S.cells[S.sel]; return; } if (v === '.') { S.cells[S.sel] = (S.cells[S.sel] || '').replace('.', '') + '.'; return; }
      S.cells[S.sel] = String(v); const [r, c] = S.sel.split('_').map(Number); if (c > 0) S.sel = r + '_' + (c - 1); },
    after(S) { if (S.op === '÷' && document.querySelector('#tbx .ldiv:not(.vb)')) bindLdiv(document.getElementById('tbx'), S.cells); } },
  /* 7. 分數條 */
  fbar: { n: '分數條', ic: '📏', tip: '用「分成幾份」切分數條，點格子塗色。分母不同時按「通分」把每一條切成一樣多份，再對齊比較或合起來。',
    init(q) { const fs = tbFracs(q).slice(0, 3); const bars = (fs.length ? fs : [{ n: 1, d: 2 }, { n: 1, d: 3 }]).map(f => ({ d: tbClamp(f.d, 1, 24), k: Math.min(f.n, f.d * 3), w: tbClamp(Math.ceil(f.n / f.d) || 1, 1, 3) })); return { bars }; },
    html(S) { return S.bars.map((b, j) => { const W = 280, cw = W / b.d, top = j === 0 && S.meas ? 30 : 0; let svg = `<svg viewBox="0 0 ${W * b.w + 4} ${34 + top}" width="${W * b.w + 4}" height="${34 + top}">`;
        if (top) { const L2 = S.bars[1].k / S.bars[1].d * W; for (let m = 0; m < S.meas; m++) { const x0 = 2 + m * L2, x1 = 2 + (m + 1) * L2; svg += `<path d="M${x0.toFixed(1)} ${top} Q${((x0 + x1) / 2).toFixed(1)} ${2} ${x1.toFixed(1)} ${top}" fill="none" stroke="#9b6fd0" stroke-width="2.5" ${S.measOver && m === S.meas - 1 ? 'stroke-dasharray="4 3"' : ''}/><text x="${((x0 + x1) / 2).toFixed(1)}" y="12" text-anchor="middle" font-size="12" font-weight="900" fill="#7a4fb0">${m + 1}</text>`; } }
        for (let i = 0; i < b.d * b.w; i++) svg += `<rect data-ta="seg" data-tv="${j}_${i}" x="${2 + i * cw}" y="${2 + top}" width="${cw}" height="30" fill="${i < b.k ? TB_COL[j] : '#fffaf2'}" stroke="#8b6a4f" stroke-width="${(i + 1) % b.d === 0 ? 2.4 : 1.2}" style="cursor:pointer"/>`;
        return `<div class="tbfrow"><span class="tbflab">${frc(b.k, b.d)}</span><div class="tbscroll">${svg}</svg></div><div class="tbrow sm">${tbStep('d' + j, b.d, '分成')}${tbBtn('w' + j, 1, '＋1 條', 'sm')}${tbBtn('w' + j, -1, '－1 條', 'sm')}</div></div>`; }).join('')
        + `<div class="tbrow">${tbBtn('tong', 0, '✂️ 通分')}${S.bars.length > 1 && S.bars[1].k ? tbBtn('meas', 1, '📏 用第二條量一次') + (S.meas ? tbBtn('meas', 0, '量尺歸零', 'sm') : '') : ''}${S.bars.length < 3 ? tbBtn('more', 1, '＋ 再拿一條') : ''}${S.bars.length > 1 ? tbBtn('more', -1, '－ 拿走一條') : ''}</div>`; },
    read(S) { const v = S.bars.map(b => tbRaw(b.k, b.d)), same = S.bars.every(b => b.d === S.bars[0].d), eq = S.bars.length > 1 && S.bars.every(b => b.k * S.bars[0].d === S.bars[0].k * b.d);
      let r = v.map((x, i) => `<span style="color:${['#c2577a', '#3f86b8', '#b8860b'][i]}">${x}</span>`).join('、');
      if (eq) r += '　✔ 一樣長（等值）'; else if (same && S.bars.length > 1) r += `　分母一樣了！數數看各塗了幾個 ${frc(1, S.bars[0].d)}`; else if (S.bars.length > 1) r += '　（分母不同，先通分再比較）';
      if (S.meas) r += `<br>📏 用第二條量第一條：量了 <b>${S.meas}</b> 次${S.measOver ? '，最後一次量不滿，剩下的是第二條的幾分之幾？' : ''}`;
      return r; },
    act(S, a, v) { let m;
      if (a === 'seg') { const [j, i] = String(v).split('_').map(Number), b = S.bars[j]; b.k = b.k === i + 1 ? i : i + 1; return; }
      if ((m = a.match(/^d(\d)$/))) { const b = S.bars[+m[1]], nd = tbClamp(b.d + v, 1, 24); if (nd === b.d) return false; b.k = Math.min(nd * b.w, Math.round(b.k * nd / b.d)); b.d = nd; return; }
      if ((m = a.match(/^w(\d)$/))) { const b = S.bars[+m[1]], nw = tbClamp(b.w + v, 1, 3); if (nw === b.w) return false; b.w = nw; b.k = Math.min(b.k, b.d * nw); return; }
      if (a === 'meas') { if (!v) { if (!S.meas) return false; S.meas = 0; S.measOver = false; return; } const [b1, b2] = S.bars, L1 = b1.k / b1.d, L2 = b2.k / b2.d; if (!L2 || S.measOver || (S.meas * L2) >= L1 - 1e-9) return false; S.meas++; S.measOver = S.meas * L2 > L1 + 1e-9; return; }
      if (a === 'tong') { const L = S.bars.reduce((x, b) => x / tbG(x, b.d) * b.d, 1); if (L > 48 || S.bars.every(b => b.d === L)) return false; S.bars.forEach(b => { b.k = b.k * L / b.d; b.d = L; }); return; }
      if (a === 'more') { if (v > 0 && S.bars.length < 3) S.bars.push({ d: 4, k: 1, w: 1 }); else if (v < 0 && S.bars.length > 1) S.bars.pop(); else return false; return; } return false; } },
  /* 8. 分數圓盤 */
  fpie: { n: '分數圓盤', ic: '🥧', tip: '用「分成幾等份」把圓切開，點一片一片塗色。塗了幾片、一共幾片，就是幾分之幾。',
    init(q) { const f = tbFracs(q)[0] || { n: 1, d: 4 }; return { d: tbClamp(f.d, 1, 12), k: Math.min(f.n, f.d * 3), w: tbClamp(Math.ceil(f.n / f.d) || 1, 1, 3) }; },
    html(S) { let s = ''; for (let p = 0; p < S.w; p++) { let g = ''; const R = 56, c = 60; for (let i = 0; i < S.d; i++) { const j = p * S.d + i, a0 = 2 * Math.PI * i / S.d - Math.PI / 2, a1 = 2 * Math.PI * (i + 1) / S.d - Math.PI / 2;
          g += S.d === 1 ? `<circle data-ta="sl" data-tv="${j}" cx="${c}" cy="${c}" r="${R}" fill="${j < S.k ? '#ffcf6b' : '#fffaf2'}" stroke="#8b6a4f" stroke-width="2"/>` : `<path data-ta="sl" data-tv="${j}" d="M${c},${c} L${(c + R * Math.cos(a0)).toFixed(1)},${(c + R * Math.sin(a0)).toFixed(1)} A${R},${R} 0 0 1 ${(c + R * Math.cos(a1)).toFixed(1)},${(c + R * Math.sin(a1)).toFixed(1)} Z" fill="${j < S.k ? '#ffcf6b' : '#fffaf2'}" stroke="#8b6a4f" stroke-width="1.8" style="cursor:pointer"/>`; }
        s += `<svg viewBox="0 0 120 120" width="120" height="120">${g}</svg>`; }
      return `<div class="tbrow">${s}</div><div class="tbrow">${tbStep('d', S.d, '分成幾等份')}${tbBtn('w', 1, '＋1 個圓', 'sm')}${tbBtn('w', -1, '－1 個圓', 'sm')}</div>`; },
    read: S => `塗了 ${S.k} 片，每個圓 ${S.d} 片 → <b>${frc(S.k, S.d)}</b>${S.k >= S.d ? `<small>（滿 ${Math.floor(S.k / S.d)} 個圓${S.k % S.d ? `又 ${S.k % S.d} 片` : ''}）</small>` : ''}`,
    act(S, a, v) { if (a === 'sl') { S.k = S.k === v + 1 ? v : v + 1; return; } if (a === 'd') { const nd = tbClamp(S.d + v, 1, 12); if (nd === S.d) return false; S.d = nd; S.k = Math.min(S.k, nd * S.w); return; }
      if (a === 'w') { const nw = tbClamp(S.w + v, 1, 3); if (nw === S.w) return false; S.w = nw; S.k = Math.min(S.k, S.d * nw); return; } return false; } },
  /* 9. 量角器 */
  protractor: { n: '量角器', ic: '📐', tip: '量角器的中心對準角的頂點，0° 的線對準一條邊。拖曳紅色的邊（或按按鈕）轉動，讀出另一條邊指到幾度。',
    init(q) { const ns = tbNums(q).filter(v => v > 0 && v <= 360); return { a: ns[0] && /度|°|角/.test(q.text || '') ? ns[0] : 60, full: (ns[0] || 0) > 180 }; },
    html(S) { const c = 160, cy = S.full ? 160 : 168, R = 140, H = S.full ? 320 : 190, P = (ang, r) => [c + r * Math.cos(-ang * Math.PI / 180), cy + r * Math.sin(-ang * Math.PI / 180)];
      let s = `<svg id="tbprot" viewBox="0 0 320 ${H}" width="320" height="${H}" style="touch-action:none;cursor:grab">` + (S.full ? `<circle cx="${c}" cy="${cy}" r="${R}" fill="#eaf5ff" stroke="#7aa7d6" stroke-width="2"/>` : `<path d="M${c - R} ${cy} A${R} ${R} 0 0 1 ${c + R} ${cy} Z" fill="#eaf5ff" stroke="#7aa7d6" stroke-width="2"/>`);
      for (let d = 0; d <= (S.full ? 355 : 180); d += 5) { const [x1, y1] = P(d, R), [x2, y2] = P(d, R - (d % 10 ? 7 : 14)); s += `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="#4f86b0" stroke-width="${d % 30 ? 1 : 2}"/>`; if (d % 30 === 0) { const [tx, ty] = P(d, R - 26); s += `<text x="${tx.toFixed(1)}" y="${(ty + 4).toFixed(1)}" text-anchor="middle" font-size="11" fill="#3f6f99" font-weight="700">${d}</text>`; } }
      const [ax, ay] = P(0, R + 6), [bx, by] = P(S.a, R + 6), [hx, hy] = P(S.a, R - 2), [m1, m2] = P(S.a / 2, 34);
      s += `<path d="M${c} ${cy} L${ax} ${ay}" stroke="#6b4a33" stroke-width="4" stroke-linecap="round"/><path d="M${c + 30} ${cy} A30 30 0 ${S.a > 180 ? 1 : 0} 0 ${(c + 30 * Math.cos(-S.a * Math.PI / 180)).toFixed(1)} ${(cy + 30 * Math.sin(-S.a * Math.PI / 180)).toFixed(1)}" fill="none" stroke="#f0a92b" stroke-width="3"/>`;
      s += `<path d="M${c} ${cy} L${bx.toFixed(1)} ${by.toFixed(1)}" stroke="#e05a6f" stroke-width="4" stroke-linecap="round"/><circle cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="10" fill="#e05a6f" stroke="#fff" stroke-width="2"/><circle cx="${c}" cy="${cy}" r="5" fill="#6b4a33"/><text x="${m1.toFixed(1)}" y="${(m2 + 4).toFixed(1)}" text-anchor="middle" font-size="13" font-weight="900" fill="#c07a10">${S.a}°</text></svg>`;
      return `<div class="tbrow">${s}</div><div class="tbrow">${tbBtn('a', -10, '－10°')}${tbBtn('a', -1, '－1°')}${tbBtn('a', 1, '＋1°')}${tbBtn('a', 10, '＋10°')}${tbBtn('full', 0, S.full ? '半圓量角器' : '全圓量角器', 'sm')}</div>`; },
    read: S => `角度 <b>${S.a}°</b>（${S.a < 90 ? '銳角' : S.a === 90 ? '直角' : S.a < 180 ? '鈍角' : S.a === 180 ? '平角' : S.a < 360 ? '大於平角' : '周角'}）`,
    act(S, a, v) { if (a === 'a') { const na = tbClamp(S.a + v, 0, S.full ? 360 : 180); if (na === S.a) return false; S.a = na; return; } if (a === 'full') { S.full = !S.full; S.a = Math.min(S.a, S.full ? 360 : 180); return; } if (a === 'set') { S.a = v; return; } return false; },
    after(S) { const m = document.querySelector('#tbx .tbmain'); if (!m || m._dg === TB.k) return; m._dg = TB.k; let drag = false;
      const at = e => { const svg = document.getElementById('tbprot'), r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 320 - 160, y = (S.full ? 160 : 168) - (e.clientY - r.top) / r.height * (S.full ? 320 : 190); let d = Math.round(Math.atan2(y, x) * 180 / Math.PI); if (d < 0) d = S.full ? d + 360 : (x > 0 ? 0 : 180); return d; };
      m.onpointerdown = e => { if (!e.target.closest('#tbprot')) return; drag = true; m.setPointerCapture(e.pointerId); e.preventDefault(); TB.undo.push(JSON.stringify(TB.S)); TB.rev = true; TB.S.a = at(e); tbLog(); tbRender(true); };
      m.onpointermove = e => { if (!drag) return; e.preventDefault(); const d = at(e); if (d !== TB.S.a) { TB.S.a = d; tbRender(true); } };
      m.onpointerup = () => { drag = false; }; } },
  /* 10. 面積拼板 */
  area: { n: '面積拼板', ic: '🟩', tip: '在方格上點或拖曳塗色（每格 1 平方單位），也可以設定長和寬直接畫長方形。看看面積和周長怎麼變。',
    init(q) { const ns = tbInts(q).filter(v => v >= 1 && v <= 12), S = { W: 12, H: 8, on: [], erase: false }; if (ns.length >= 2 && /面積|周長|長方形|正方形|平方/.test(q.text || '')) { const w = Math.min(12, ns[0]), h = Math.min(8, ns[1]); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) S.on.push(y * 12 + x); } S.rw = ns[0] && ns[0] <= 12 ? ns[0] : 4; S.rh = ns[1] && ns[1] <= 8 ? ns[1] : 3; return S; },
    html(S) { const z = 24, on = new Set(S.on); let s = `<svg id="tbarea" viewBox="0 0 ${S.W * z + 2} ${S.H * z + 2}" width="${S.W * z + 2}" height="${S.H * z + 2}" style="touch-action:none">`;
      for (let i = 0; i < S.W * S.H; i++) s += `<rect data-i="${i}" x="${1 + (i % S.W) * z}" y="${1 + Math.floor(i / S.W) * z}" width="${z}" height="${z}" fill="${on.has(i) ? '#9ed27c' : '#fffdf7'}" stroke="#c9b79c" stroke-width="1"/>`;
      return `<div class="tbrow">${s}</svg></div><div class="tbrow">${tbBtn('erase', 0, S.erase ? '🧽 擦掉中' : '🖌️ 塗色中', 'sm')}${tbStep('rw', S.rw, '長')}${tbStep('rh', S.rh, '寬')}${tbBtn('rect', 0, '畫長方形', 'sm')}${tbBtn('clear', 0, '清空', 'sm')}</div>`; },
    read(S) { const on = new Set(S.on); let p = 0; on.forEach(i => { const x = i % S.W, y = Math.floor(i / S.W); [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].forEach(([a, b]) => { if (a < 0 || b < 0 || a >= S.W || b >= S.H || !on.has(b * S.W + a)) p++; }); }); return `面積 <b>${on.size}</b> 平方單位，周長 <b>${p}</b> 單位`; },
    act(S, a, v) { if (a === 'erase') { S.erase = !S.erase; return 'nosave'; } if (a === 'rw' || a === 'rh') { const nv = tbClamp(S[a] + v, 1, a === 'rw' ? 12 : 8); if (nv === S[a]) return false; S[a] = nv; return 'nosave'; }
      if (a === 'rect') { S.on = []; for (let y = 0; y < S.rh; y++) for (let x = 0; x < S.rw; x++) S.on.push(y * S.W + x); return; } if (a === 'clear') { if (!S.on.length) return false; S.on = []; return; }
      if (a === 'paint') { const has = S.on.includes(v); if (S.erase && has) S.on = S.on.filter(x => x !== v); else if (!S.erase && !has) S.on.push(v); else return false; return; } return false; },
    after() { const m = document.querySelector('#tbx .tbmain'); if (!m || m._dg === TB.k) return; m._dg = TB.k; let drag = false;
      const hit = e => { const el = document.elementFromPoint(e.clientX, e.clientY); return el && el.dataset && el.dataset.i != null ? +el.dataset.i : null; };
      m.onpointerdown = e => { if (!e.target.closest('#tbarea')) return; drag = true; m.setPointerCapture(e.pointerId); e.preventDefault(); TB.undo.push(JSON.stringify(TB.S)); TB.rev = true; const i = hit(e); if (i != null && TOOLS.area.act(TB.S, 'paint', i) !== false) tbRender(true); };
      m.onpointermove = e => { if (!drag) return; e.preventDefault(); const i = hit(e); if (i != null && TOOLS.area.act(TB.S, 'paint', i) !== false) tbRender(true); };
      m.onpointerup = () => { if (drag) tbLog(); drag = false; }; } },
  /* 11. 立體積木 */
  cube: { n: '立體積木', ic: '🧊', tip: '調整長、寬、高，看看要幾個 1 立方單位的小積木才能堆滿（體積），以及外面一共有幾個正方形面（表面積）。',
    init(q) { const ns = tbInts(q).filter(v => v >= 1 && v <= 8); return { l: ns[0] || 3, w: ns[1] || 2, h: ns[2] || 2 }; },
    html(S) { const s = Math.max(S.l, S.w, S.h) > 5 ? 14 : 20, cx = 0.87 * s, ox = 20 + S.w * cx, oy = 20 + S.h * s, W = (S.l + S.w) * cx + 40, H = (S.l + S.w) * s * 0.5 + S.h * s + 40; let g = '';
      const P = (x, y, z) => [ox + (x - y) * cx, oy + (x + y) * s * 0.5 - z * s], poly = (pts, f) => `<polygon points="${pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}" fill="${f}" stroke="#4f6f99" stroke-width="1"/>`;
      for (let z = 0; z < S.h; z++) for (let y = 0; y < S.w; y++) for (let x = 0; x < S.l; x++) {
        g += poly([P(x, y, z + 1), P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)], '#cfe8ff') + poly([P(x, y + 1, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)], '#8fc8ee') + poly([P(x + 1, y, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x + 1, y, z + 1)], '#6aaee0'); }
      return `<div class="tbrow"><svg viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" width="${Math.min(300, W).toFixed(0)}">${g}</svg></div><div class="tbrow">${tbStep('l', S.l, '長')}${tbStep('w', S.w, '寬')}${tbStep('h', S.h, '高')}</div>`; },
    read: S => `${S.l} × ${S.w} × ${S.h}：體積 <b>${S.l * S.w * S.h}</b> 立方單位，表面積 <b>${2 * (S.l * S.w + S.w * S.h + S.l * S.h)}</b> 平方單位`,
    act(S, a, v) { if (!'lwh'.includes(a)) return false; const nv = tbClamp(S[a] + v, 1, 8); if (nv === S[a]) return false; S[a] = nv; } },
  /* 12. 比例長條 */
  ratio: { n: '比例長條', ic: '📊', tip: '設定兩種數量的比（幾份對幾份），再告訴它已知的是「總數」「甲」「乙」還是「相差」，看看 1 份是多少。',
    init(q) { const t = (q.text || '').replace(/<[^>]+>/g, ' '), m = t.match(/(\d+)\s*[：:]\s*(\d+)/), ns = tbNums(q).filter(v => !m || (v !== +m[1] && v !== +m[2])); return { a: m ? tbClamp(+m[1], 1, 12) : 2, b: m ? tbClamp(+m[2], 1, 12) : 3, v: ns[0] || 30, mode: /共|全部|總|合/.test(t) ? 'sum' : /相差|多|少/.test(t) ? 'diff' : 'sum' }; },
    unit(S) { const k = { sum: S.a + S.b, a: S.a, b: S.b, diff: Math.abs(S.a - S.b) }[S.mode]; return k ? S.v / k : null; },
    html(S) { const u = this.unit(S), f = x => u == null ? '?' : (Math.round(x * 100) / 100), bar = (n, col, lab) => `<div class="tbrbar"><b>${lab}</b><div>${Array.from({ length: n }, () => `<i style="background:${col}">${f(u)}</i>`).join('')}</div><em>${f(n * u)}</em></div>`;
      return bar(S.a, '#f6a9c4', '甲') + bar(S.b, '#8fc8ee', '乙') + `<div class="tbrow">${tbStep('a', S.a, '甲幾份')}${tbStep('b', S.b, '乙幾份')}</div><div class="tbrow">${tbStep('v', S.v, '已知的量')}${tbBtn('v', 10, '＋10', 'sm')}${tbBtn('v', -10, '－10', 'sm')}</div><div class="tbrow">${[['sum', '是總數'], ['a', '是甲'], ['b', '是乙'], ['diff', '是相差']].map(([k, t]) => tbBtn('mode', k, t, S.mode === k ? 'on sm' : 'sm')).join('')}</div>`; },
    read(S) { const u = this.unit(S), k = { sum: S.a + S.b, a: S.a, b: S.b, diff: Math.abs(S.a - S.b) }[S.mode]; return u == null ? '兩邊份數一樣，相差是 0 份，換一種已知的量' : `甲：乙 ＝ ${S.a}：${S.b}，${S.v} 是 ${k} 份 → 1 份 ＝ <b>${Math.round(u * 1000) / 1000}</b>`; },
    act(S, a, v) { if (a === 'a' || a === 'b') { const nv = tbClamp(S[a] + v, 1, 12); if (nv === S[a]) return false; S[a] = nv; return; } if (a === 'v') { const nv = Math.max(1, S.v + v); if (nv === S.v) return false; S.v = nv; return; } if (a === 'mode') { if (S.mode === v) return false; S.mode = v; return; } return false; } },
  /* 13. 倍數棋盤（百數板） */
  hboard: { n: '倍數棋盤', ic: '🔢', tip: '「倍數」模式：選兩個數，粉紅是第一個數的倍數、藍色是第二個數的倍數，紫色星星是公倍數。「因數」模式：看看哪些數能整除它。',
    init(q) { const ns = tbInts(q), t = q.text || ''; if (/質數|合數/.test(t) && !/質因數/.test(t)) return { mode: 'sieve', k1: 2, k2: 0, marks: [], pr: [], cx: [] }; if (/因數|整除|質數|公因/.test(t)) return { mode: 'fac', k1: ns.find(v => v >= 2 && v <= 100) || 24, k2: ns.filter(v => v >= 2 && v <= 100)[1] || 0, marks: [] }; const s = ns.filter(v => v >= 2 && v <= 20); return { mode: 'mul', k1: s[0] || 3, k2: s[1] || 0, marks: [] }; },
    html(S) { const tabs = `<div class="tbrow">${tbBtn('mode', 'mul', '倍數', S.mode === 'mul' ? 'on sm' : 'sm')}${tbBtn('mode', 'fac', '因數', S.mode === 'fac' ? 'on sm' : 'sm')}${tbBtn('mode', 'sieve', '🔍 篩質數', S.mode === 'sieve' ? 'on sm' : 'sm')}`;
      if (S.mode === 'sieve') { let g = ''; for (let i = 1; i <= 100; i++) g += `<button class="tbhc ${S.pr.includes(i) ? 'pr' : ''} ${S.cx.includes(i) || i === 1 ? 'cx' : ''}" data-ta="sv" data-tv="${i}">${i}</button>`; return tabs + `</div><div class="tbhb">${g}</div>`; }
      let g = ''; for (let i = 1; i <= 100; i++) { const a = S.mode === 'mul' ? i % S.k1 === 0 : S.k1 % i === 0, b = S.k2 ? (S.mode === 'mul' ? i % S.k2 === 0 : S.k2 % i === 0) : false, mk = S.marks.includes(i);
        g += `<button class="tbhc ${a && b ? 'ab' : a ? 'a' : b ? 'b' : ''} ${mk ? 'mk' : ''}" data-ta="mk" data-tv="${i}">${i}${a && b ? '<i>★</i>' : ''}</button>`; }
      return tabs + `${tbStep('k1', S.k1, '第一個數')}${tbStep('k2', S.k2 || '—', '第二個數')}</div><div class="tbhb">${g}</div>`; },
    read(S) { if (S.mode === 'sieve') return S.msg ? `⚠️ ${S.msg}` : S.pr.length ? `已圈出 <b>${S.pr.length}</b> 個質數，它們的倍數都劃掉了（不是質數）。下一個：最小、還沒被劃掉的數` : '1 不是質數。先圈 2，2 的倍數會自動劃掉；再圈下一個「最小、還沒被劃掉」的數'; const L = []; for (let i = 1; i <= 100; i++) { const a = S.mode === 'mul' ? i % S.k1 === 0 : S.k1 % i === 0, b = S.k2 ? (S.mode === 'mul' ? i % S.k2 === 0 : S.k2 % i === 0) : true; if (a && b) L.push(i); }
      return S.mode === 'mul' ? (S.k2 ? `${S.k1} 和 ${S.k2} 的公倍數（紫色★）在 100 以內有 <b>${L.length}</b> 個，找找最小的是哪一個` : `${S.k1} 的倍數（粉紅色）在 100 以內有 <b>${L.length}</b> 個`) : (S.k2 ? `${S.k1} 和 ${S.k2} 的公因數（紫色★）有 <b>${L.length}</b> 個，找找最大的是哪一個` : `${S.k1} 的因數（粉紅色）有 <b>${L.length}</b> 個`); },
    act(S, a, v) { S.msg = ''; if (a === 'sv') { if (S.pr.includes(v) || S.cx.includes(v)) return false; let nx = 2; while (S.pr.includes(nx) || S.cx.includes(nx)) nx++; if (v !== nx) { S.msg = v === 1 ? '1 只有 1 個因數，不是質數' : `${v} 還不是最小的喔，先看看比它小、還沒被劃掉的數`; return 'nosave'; } S.pr.push(v); for (let m = v * 2; m <= 100; m += v) if (!S.cx.includes(m)) S.cx.push(m); return; }
      if (a === 'mode') { if (S.mode === v) return false; S.mode = v; S.pr = S.pr || []; S.cx = S.cx || []; if (v === 'mul') { S.k1 = Math.min(S.k1, 20); S.k2 = Math.min(S.k2, 20); } return; }
      if (a === 'k1' || a === 'k2') { const max = S.mode === 'mul' ? 20 : 100, nv = tbClamp((S[a] || (a === 'k2' ? 1 : 2)) + v, a === 'k2' ? 1 : 2, max); S[a] = a === 'k2' && nv < 2 ? 0 : nv; return; }
      if (a === 'mk') { S.marks = S.marks.includes(v) ? S.marks.filter(x => x !== v) : S.marks.concat(v); return; } return false; } },

  /* 14. 魔法因數樹 */
  ftree: { n: '魔法因數樹', ic: '🌳', tip: '點一個還沒長成 ✔ 的數，再自己輸入一個質數去除它。能整除就會長出兩個樹枝；最後每片葉子都是質數（✔），把葉子乘起來就是質因數分解。',
    init(q) { const ns = tbInts(q).filter(v => v >= 4 && v <= 9999), pm = ((q.text || '').replace(/<[^>]+>/g, ' ').match(/(\d+)\s*×\s*(\d+)\s*做質因數分解/) || []), prod = pm[1] && +pm[1] * +pm[2] <= 9999 ? +pm[1] * +pm[2] : 0; return { nodes: [{ v: prod || ns.sort((a, b) => b - a)[0] || 36, k: null }], sel: 0, msg: '', set: !ns.length }; },
    html(S) { const isP = v => { if (v < 2) return false; for (let i = 2; i * i <= v; i++) if (v % i === 0) return false; return true; };
      const draw = i => { const n = S.nodes[i], p = isP(n.v); return `<li><button class="tbft ${p ? 'pr' : ''} ${S.sel === i ? 'on' : ''}" data-ta="sel" data-tv="${i}">${n.v}${p ? '<i>✔</i>' : ''}</button>${n.k ? `<ul>${draw(n.k[0])}${draw(n.k[1])}</ul>` : ''}</li>`; };
      return `<div class="tbrow">${tbStep('root', S.nodes[0].v, '要分解的數')}<span class="ftin"><input id="ftRoot" inputmode="numeric" maxlength="4" placeholder="最多 4 位" value="${S.nodes[0].v}" aria-label="輸入要分解的數"><button class="tbb sm" data-ta="rootgo" data-tv="0">確定</button></span></div><div class="tbscroll"><ul class="tbtree">${draw(0)}</ul></div><div class="tbrow"><span class="ftin">先點一個數，再輸入質數去除： <input id="ftDiv" inputmode="numeric" maxlength="4" placeholder="輸入質數" aria-label="輸入要去除的質數"><button class="tbb sm" data-ta="divin" data-tv="0">÷ 確定</button></span></div>${S.msg ? `<div class="ftmsg">⚠️ ${S.msg}</div>` : ''}`; },
    after() { ['ftRoot', 'ftDiv'].forEach(id => { const el = document.getElementById(id); if (el && !el._ft) { el._ft = 1; el.addEventListener('input', () => { el.value = el.value.replace(/\D/g, '').slice(0, 4); }); el.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const b = el.parentElement.querySelector('button'); if (b) b.click(); } }); } }); },
    _isP(v) { if (v < 2) return false; for (let i = 2; i * i <= v; i++) if (v % i === 0) return false; return true; },
    read(S) { const isP = v => { if (v < 2) return false; for (let i = 2; i * i <= v; i++) if (v % i === 0) return false; return true; }, L = S.nodes.filter(n => !n.k).map(n => n.v).sort((a, b) => a - b);
      if (S.msg) return '⚠️ ' + S.msg; if (L.length === 1) return `點選 ${S.nodes[0].v}，想想它可以被哪個質數整除？（看個位、各位數字和）`;
      return L.every(isP) ? `全部的葉子都是質數 ✔，把葉子用 × 連起來寫寫看` : `現在葉子是 <b>${L.join(' × ')}</b>，還有不是質數的葉子，繼續點它來分解`; },
    act(S, a, v) { S.msg = ''; if (a === 'root') { const nv = tbClamp(S.nodes[0].v + v, 4, 9999); S.nodes = [{ v: nv, k: null }]; S.sel = 0; return; }
      if (a === 'rootgo') { const el = document.getElementById('ftRoot'), nv = el && /^\d{1,4}$/.test(el.value.trim()) ? +el.value.trim() : 0; if (nv < 4 || nv > 9999) { S.msg = '請輸入 4 到 9999 的整數'; return 'nosave'; } S.nodes = [{ v: nv, k: null }]; S.sel = 0; return; }
      if (a === 'divin') { const el = document.getElementById('ftDiv'), d = el && /^\d{1,4}$/.test(el.value.trim()) ? +el.value.trim() : 0; if (d < 2) { S.msg = '先輸入一個質數，再按「÷ 確定」'; return 'nosave'; } if (!TOOLS.ftree._isP(d)) { S.msg = `${d} 不是質數，要用質數去除喔`; return 'nosave'; } return TOOLS.ftree.act(S, 'div', d); }
      if (a === 'sel') { if (!S.nodes[v] || S.nodes[v].k) return false; S.sel = v; return 'nosave'; }
      if (a === 'div') { if (S.nodes.filter(x => !x.k).every(x => TOOLS.ftree._isP(x.v))) { S.msg = '所有葉子都已經是質數了，不用再除囉！可以用「依序填入答案格」記錄結果'; return 'nosave'; } const n = S.nodes[S.sel]; if (!n || n.k) { S.msg = '先點一個還沒分解的數'; return 'nosave'; } if (n.v === v) { S.msg = `${v} 本身就是質數，不用再分了`; return 'nosave'; } if (n.v % v) { S.msg = `${n.v} 不能被 ${v} 整除，換一個質數試試`; return 'nosave'; }
        S.nodes.push({ v, k: null }, { v: n.v / v, k: null }); n.k = [S.nodes.length - 2, S.nodes.length - 1]; S.sel = S.nodes.length - 1; return; } return false; } },
  /* 15. 因數雙圈板 */
  venn: { n: '因數雙圈板', ic: '⭕', tip: '先點下面一個數字，再點它該放的地方：只在左圈（只是左邊數的因數）、中間（兩個都是＝公因數）、只在右圈，或圈外。',
    init(q) { const ns = tbInts(q).filter(v => v >= 2 && v <= 100); const a = ns[0] || 12, b = ns[1] || 18; return { a, b, put: {}, pick: 0, bad: 0, msg: '' }; },
    _c(S) { const s = new Set(); for (let i = 1; i <= Math.max(S.a, S.b); i++) if (S.a % i === 0 || S.b % i === 0) s.add(i); return [...s].sort((x, y) => x - y); },
    html(S) { const C = TOOLS.venn._c(S), Z = { A: [], M: [], B: [], O: [] }; Object.keys(S.put).forEach(k => Z[S.put[k]].push(k));
      const zb = (z, lab) => `<button class="tbvz z${z}" data-ta="zone" data-tv="${z}"><small>${lab}</small>${Z[z].map(v => `<i>${v}</i>`).join('')}</button>`;
      return `<div class="tbrow">${tbStep('a', S.a, '左圈')}${tbStep('b', S.b, '右圈')}</div><div class="tbvenn">${zb('A', `只是 ${S.a} 的因數`)}${zb('M', '兩個都是（公因數）')}${zb('B', `只是 ${S.b} 的因數`)}</div><div class="tbrow">${zb('O', '圈外')}</div><div class="tbrow tbchips">${C.filter(v => !S.put[v]).map(v => `<button class="tbchip ${S.pick === v ? 'on' : ''}" data-ta="pick" data-tv="${v}">${v}</button>`).join('') || '全部放好了！'}</div>`; },
    read(S) { if (S.msg) return '⚠️ ' + S.msg; const M = Object.keys(S.put).filter(k => S.put[k] === 'M').map(Number), left = TOOLS.venn._c(S).filter(v => !S.put[v]).length;
      return left ? `還有 ${left} 個數要放。想一想：它能整除 ${S.a} 嗎？能整除 ${S.b} 嗎？${S.bad ? `（放錯 ${S.bad} 次）` : ''}` : `中間（公因數）有 <b>${M.join('、')}</b>，最大的是哪一個？${S.bad ? `（放錯 ${S.bad} 次，下次更細心）` : ''}`; },
    act(S, a, v) { S.msg = ''; if (a === 'a' || a === 'b') { S[a] = tbClamp(S[a] + v, 2, 100); S.put = {}; S.pick = 0; return; }
      if (a === 'pick') { S.pick = v; return 'nosave'; }
      if (a === 'zone') { if (!S.pick) { S.msg = '先點下面的一個數字'; return 'nosave'; } const p = S.pick, fa = S.a % p === 0, fb = S.b % p === 0, ok = fa && fb ? 'M' : fa ? 'A' : fb ? 'B' : 'O';
        if (v !== ok) { S.bad++; S.msg = `${p} ${fa ? '能' : '不能'}整除 ${S.a}，${fb ? '能' : '不能'}整除 ${S.b}，再想想要放哪裡`; return 'nosave'; } S.put[p] = v; S.pick = 0; return; } return false; } },
  /* 16. 雙兔數線 */
  rabbits: { n: '雙兔數線', ic: '🐇', tip: '粉紅小兔每次跳第一個數那麼遠，藍色小兔每次跳第二個數那麼遠。兩隻都踩過的點就是公倍數（⭐）。數字大時數線會折成好幾行跑道，可以用「跳 5 下」或「落後的追一下」加快速度。',
    _cap(S) { return Math.min(S.a * S.b, 999); },
    _row(S) { return [24, 30, 40, 50, 60, 80, 100, 125, 150].find(r => r >= Math.max(S.a, S.b) && Math.ceil(TOOLS.rabbits._cap(S) / r) <= 7) || 150; },
    init(q) { const t = ((q && q.text) || '').replace(/<[^>]+>/g, ' ').replace(/\d+(?:\s*×\s*\d+)+/g, m => m.split('×').reduce((x, y) => x * (+y.trim() || 1), 1)),
        pm = t.match(/(\d+)\D{0,4}?[、或和]\D{0,4}?(\d+)/), ns = pm ? [+pm[1], +pm[2]] : (q ? tbInts(q) : []).filter(v => v >= 2 && v <= 99);
      const a = ns[0] >= 2 && ns[0] <= 99 ? ns[0] : 4, b = ns.find((v, i) => i > 0 && v !== a && v >= 2 && v <= 99) || (a === 6 ? 8 : 6); return { a, b, ja: 0, jb: 0 }; },
    html(S) { const pa = S.a * S.ja, pb = S.b * S.jb, hi = Math.max(pa, pb, 24), R = TOOLS.rabbits._row(S), rows = Math.max(1, Math.ceil(hi / R)), W = 680, RH = 96, U = (W - 70) / R, X = (v, r) => 40 + (v - r * R) * U, Y = r => 40 + r * RH,
        PA = Array.from({ length: S.ja }, (_, i) => (i + 1) * S.a), PB = Array.from({ length: S.jb }, (_, i) => (i + 1) * S.b), com = PA.filter(v => PB.includes(v)), rr = v => Math.min(rows - 1, Math.floor(v / R));
      let g = `<svg viewBox="0 0 ${W} ${Y(rows - 1) + 66}" width="${W}" height="${Y(rows - 1) + 66}">`;
      for (let r = 0; r < rows; r++) { const v0 = r * R, v1 = Math.min((r + 1) * R, hi), y = Y(r), st = R <= 30 ? 1 : 5;
        g += `<line x1="${X(v0, r)}" y1="${y}" x2="${X(v1, r)}" y2="${y}" stroke="#8a7a6a" stroke-width="2"/>`;
        for (let v = v0; v <= v1; v += st) { const big = v === v0 || v === v1 || v % (R <= 30 ? 5 : 10) === 0; g += `<line x1="${X(v, r)}" y1="${y - (big ? 8 : 4)}" x2="${X(v, r)}" y2="${y + (big ? 8 : 4)}" stroke="#8a7a6a"/>` + (big ? `<text x="${X(v, r)}" y="${y + 24}" font-size="11" text-anchor="middle" fill="#6a5a4a">${v}</text>` : ''); } }
      const arc = (v0, v1, col, d) => { let o = ''; for (let r = rr(v0); r <= rr(v1); r++) { const s0 = Math.max(v0, r * R), s1 = Math.min(v1, (r + 1) * R); if (s1 <= s0 && v1 !== v0) continue; const x0 = X(s0, r), x1 = X(s1, r), y = Y(r) + d * 4, h = Math.min(36, 8 + (x1 - x0) * 0.3); o += `<path d="M${x0} ${y} Q${(x0 + x1) / 2} ${y + d * h} ${x1} ${y}" fill="none" stroke="${col}" stroke-width="2.5"${s0 !== v0 || s1 !== v1 ? ' stroke-dasharray="5 3"' : ''}/>`; } return o; };
      PA.forEach(v => g += arc(v - S.a, v, '#f08ab0', -1)); PB.forEach(v => g += arc(v - S.b, v, '#6ab0e0', 1));
      PA.forEach(v => g += `<circle cx="${X(v, rr(v))}" cy="${Y(rr(v)) - 8}" r="3.2" fill="#f08ab0"/>`);
      PB.forEach(v => g += `<circle cx="${X(v, rr(v))}" cy="${Y(rr(v)) + 8}" r="3.2" fill="#6ab0e0"/>`);
      com.forEach(v => g += `<text x="${X(v, rr(v))}" y="${Y(rr(v)) - 30}" font-size="19" text-anchor="middle">⭐</text>`);
      g += `<text x="${X(pa, rr(pa))}" y="${Y(rr(pa)) - 12}" font-size="16" text-anchor="middle">🐰</text><text x="${X(pb, rr(pb))}" y="${Y(rr(pb)) + 32}" font-size="16" text-anchor="middle">🐇</text></svg>`;
      const lst = (lab, P) => `<div class="tbrow sm"><b>${lab}</b> ${P.length ? P.map(v => com.includes(v) ? `⭐<b>${v}</b>` : v).join('、') : '（還沒跳）'}</div>`;
      return `<div class="tbrow">${tbStep('a', S.a, '粉紅每次跳')}${tbStep('b', S.b, '藍色每次跳')}</div><div class="tbscroll">${g}</div>${lst('🐰 粉紅踩過：', PA)}${lst('🐇 藍色踩過：', PB)}<div class="tbrow">${tbBtn('ja', 1, '🐰 粉紅跳一下')}${tbBtn('jb', 1, '🐇 藍色跳一下')}${tbBtn('chase', 0, '🐢 落後的追一下', 'sm')}</div><div class="tbrow">${tbBtn('ja', 5, '粉紅跳 5 下', 'sm')}${tbBtn('jb', 5, '藍色跳 5 下', 'sm')}</div>`; },
    read(S) { const pa = S.a * S.ja, pb = S.b * S.jb, cap = TOOLS.rabbits._cap(S), PA = Array.from({ length: S.ja }, (_, i) => (i + 1) * S.a), com = PA.filter(v => v % S.b === 0 && v <= pb);
      if (!S.ja && !S.jb) return `讓兩隻小兔輪流跳，看看牠們會不會踩到同一個點${S.a * S.b > 300 ? '（數字比較大，可以用「跳 5 下」或「追一下」）' : ''}`;
      let r = `粉紅跳 ${S.ja} 次在 <b>${pa}</b>，藍色跳 ${S.jb} 次在 <b>${pb}</b>${com.length ? `　⭐ 一起踩過：<b>${com.join('、')}</b>` : pa === pb ? '' : `　落後的那隻再追一下`}`;
      if (Math.max(pa, pb) >= cap && !com.length) r += '　數線到盡頭了！這兩個數的公倍數太大，換「倍數棋盤」或「短除法台」更快'; else if (S.a * S.b > 400 && !com.length) r += '　（數字偏大時，「倍數棋盤」「短除法台」也很好用）';
      return r; },
    act(S, a, v) { const cap = TOOLS.rabbits._cap(S);
      if (a === 'a' || a === 'b') { const nv = tbClamp(S[a] + v, 2, 99); if (nv === S[a]) return false; S[a] = nv; S.ja = S.jb = 0; return; }
      if (a === 'ja' || a === 'jb') { const step = S[a === 'ja' ? 'a' : 'b']; let m = 0; while (m < (v === 5 ? 5 : 1) && (S[a] + 1) * step <= cap) { S[a]++; m++; } return m ? undefined : false; }
      if (a === 'chase') { const pa = S.a * S.ja, pb = S.b * S.jb; if (pa === pb) return false; const k = pa < pb ? 'ja' : 'jb', step = S[k === 'ja' ? 'a' : 'b'], tgt = Math.max(pa, pb), old = S[k]; while (S[k] * step < tgt && (S[k] + 1) * step <= cap) S[k]++; return S[k] !== old ? undefined : false; }
      return false; } },
  /* 17. 小數位值板 */
  dec: { n: '小數位值板', ic: '🔟', tip: '小數除以小數時，被除數和除數同時 ×10（小數點一起往右移一位），商不會變。一直移到除數變成整數，再用直式算。',
    init(q) { const t = (q.text || '').replace(/<[^>]+>/g, ' '), m = t.match(/(\d+(?:\.\d+)?)\s*[÷/]\s*(\d+(?:\.\d+)?)/), ns = tbNums(q).filter(v => !Number.isInteger(v)); return { a: m ? m[1] : String(ns[0] || '1.2'), b: m ? m[2] : String(ns[1] || tbNums(q).find(v => String(v) !== String(ns[0] || '1.2')) || '0.4'), sh: 0 }; },
    _m(x, k) { const [i, f = ''] = x.split('.'), d = (i + f + '0'.repeat(Math.max(0, k - f.length))), cut = i.length + k, r = (d.slice(0, cut).replace(/^0+(?=\d)/, '') || '0') + (d.slice(cut).replace(/0+$/, '') ? '.' + d.slice(cut).replace(/0+$/, '') : ''); return r; },
    html(S) { const A = TOOLS.dec._m(S.a, S.sh), B = TOOLS.dec._m(S.b, S.sh), H = ['千', '百', '十', '個', '.', '十分位', '百分位', '千分位'];
      const row = (x, lab) => { const [i, f = ''] = x.split('.'), c = Array(8).fill(''); i.padStart(4, ' ').slice(-4).split('').forEach((d, j) => c[j] = d.trim()); c[4] = f ? '•' : ''; f.split('').slice(0, 3).forEach((d, j) => c[5 + j] = d); return `<tr><th>${lab}</th>${c.map((d, j) => `<td class="${j === 4 ? 'dot' : ''}">${d}</td>`).join('')}</tr>`; };
      return `<div class="tbscroll"><table class="tbpv"><tr><th></th>${H.map(h => `<th>${h === '.' ? '' : h}</th>`).join('')}</tr>${row(A, '被除數')}${row(B, '除數')}</table></div><div class="tbrow">${tbBtn('sh', 1, '兩個都 ×10 →')}${tbBtn('sh', -1, '← 兩個都 ÷10', 'sm')}</div>`; },
    read(S) { const A = TOOLS.dec._m(S.a, S.sh), B = TOOLS.dec._m(S.b, S.sh); return `${S.a} ÷ ${S.b}　→　${A} ÷ ${B}${S.sh ? `（兩個都 ×${10 ** S.sh}）` : ''}${B.includes('.') ? '　除數還有小數點，再移一次' : '　除數變整數了！可以用直式算'}`; },
    act(S, a, v) { if (a === 'sh') { const n = S.sh + v; if (n < 0 || n > 3) return false; S.sh = n; return; } return false; } },
  /* 18. 分數面積板（分數乘法） */
  farea: { n: '分數面積板', ic: '🟪', tip: '粉紅色直條表示第一個分數，藍色橫條表示第二個分數，兩個重疊的紫色部分就是「兩個分數相乘」。數一數紫色有幾格、全部有幾格。',
    init(q) { const f = tbFracs(q).filter(x => x.d <= 12); const a = f[0] || { n: 2, d: 3 }, b = f[1] || { n: 3, d: 4 }; return { a: Math.min(a.n, a.d), b: a.d, c: Math.min(b.n, b.d), d: b.d }; },
    html(S) { const W = 240, H = 180, cw = W / S.b, rh = H / S.d; let g = `<svg viewBox="0 0 ${W + 4} ${H + 4}" width="${W + 4}" height="${H + 4}">`;
      for (let y = 0; y < S.d; y++) for (let x = 0; x < S.b; x++) { const A = x < S.a, B = y < S.c; g += `<rect x="${2 + x * cw}" y="${2 + y * rh}" width="${cw}" height="${rh}" fill="${A && B ? '#b49ae0' : A ? '#f9c6da' : B ? '#bfe0f7' : '#fffdf7'}" stroke="#a89a8a" stroke-width="1"/>`; }
      return `<div class="tbrow">${g}</svg></div><div class="tbrow">${tbStep('a', S.a, '粉紅塗幾份')}${tbStep('b', S.b, '直的分幾份')}</div><div class="tbrow">${tbStep('c', S.c, '藍色塗幾份')}${tbStep('d', S.d, '橫的分幾份')}</div>`; },
    read: S => `粉紅 ${frc(S.a, S.b)}，藍色 ${frc(S.c, S.d)}：紫色重疊 <b>${S.a * S.c}</b> 格，全部 <b>${S.b * S.d}</b> 格`,
    act(S, a, v) { const mx = { a: S.b, b: 12, c: S.d, d: 12 }[a]; if (!mx) return false; const nv = tbClamp(S[a] + v, a === 'a' || a === 'c' ? 0 : 1, mx); if (nv === S[a]) return false; S[a] = nv; S.a = Math.min(S.a, S.b); S.c = Math.min(S.c, S.d); } },
  /* 19. 百格填色板（小數方格板） */
  grid100: { n: '百格填色板', ic: '💯', tip: '一大格分成 100 小格。點或拖曳塗色，1 格是 0.01（1%），1 排 10 格是 0.1（10%）。',
    init: () => ({ on: [], erase: false }),
    html(S) { const z = 22, on = new Set(S.on); let s = `<svg id="tbg100" viewBox="0 0 ${10 * z + 2} ${10 * z + 2}" width="${10 * z + 2}" height="${10 * z + 2}" style="touch-action:none">`;
      for (let i = 0; i < 100; i++) s += `<rect data-i="${i}" x="${1 + (i % 10) * z}" y="${1 + Math.floor(i / 10) * z}" width="${z}" height="${z}" fill="${on.has(i) ? '#ffb4cf' : '#fffdf7'}" stroke="#c9b79c" stroke-width="1"/>`;
      return `<div class="tbrow">${s}</svg></div><div class="tbrow">${tbBtn('erase', 0, S.erase ? '🧽 擦掉中' : '🖌️ 塗色中', 'sm')}${tbBtn('row', 1, '＋塗一排（10 格）', 'sm')}${tbBtn('row', -1, '－擦一排', 'sm')}${tbBtn('clear', 0, '清空', 'sm')}</div>`; },
    read(S) { const k = S.on.length; return `塗了 <b>${k}</b> 格 ＝ <b>${frc(k, 100)}</b> ＝ <b>${(k / 100).toFixed(2).replace(/0$/, '').replace(/\.$/, '')}</b> ＝ <b>${k}%</b>`; },
    act(S, a, v) { if (a === 'erase') { S.erase = !S.erase; return 'nosave'; } if (a === 'clear') { if (!S.on.length) return false; S.on = []; return; }
      if (a === 'row') { const k = tbClamp(S.on.length + v * 10, 0, 100); if (k === S.on.length) return false; S.on = Array.from({ length: k }, (_, i) => i); return; }
      if (a === 'paint') { const has = S.on.includes(v); if (S.erase && has) S.on = S.on.filter(x => x !== v); else if (!S.erase && !has) S.on.push(v); else return false; return; } return false; },
    after() { tbPaint('tbg100', 'grid100'); } },
  /* 20. 小數與分數逐步轉換 */
  fconv: { n: '小數分數轉換站', ic: '🔁', tip: '先定位或標記分數，再由你選擇分母、約分或逐位除法；完成步驟後仍要自行填答案。',
    init(q) { const f = decFracInfo(q) || { direction: 'toDec', n: 3, d: 4 }; if (q) q._decFracToolDone = false;
      return { direction: f.direction, decimal: f.decimal || '', targetN: f.n, targetD: f.d, sourceN: f.n, sourceD: f.d, sourceExact: !!f.explicit, step: 0, n: 0, d: 0, denominator: 0, method: '', notice: '', done: false }; },
    _input(key) {
      const root = document.querySelector('#tbx') || document.querySelector('#mxroot');
      const el = root && root.querySelector(`[data-fc="${key}"]`);
      return el ? el.value.trim() : '';
    },
    _number(key) { const v = TOOLS.fconv._input(key); return v !== '' && /^\d+$/.test(v) ? +v : null; },
    _form(S) {
      const check = tbBtn('chk', 1, '確認這一步');
      if (S.direction === 'toFrac') {
        const digits = (S.decimal.split('.')[1] || '').slice(0, 3).split('');
        if (S.step === 0) return `<p>把小數點後的數字放到正確位值。</p><div class="tbrow">${digits.map((d, i) => `<label class="tbfc-input">數字 <b>${d}</b><select data-fc="pos${i}"><option value="">選位值</option><option value="1">十分位</option><option value="2">百分位</option><option value="3">千分位</option></select></label>`).join('')}</div>${check}`;
        if (S.step === 1) return `<p>依小數位數，選擇分數板的等分數。</p><div class="tbrow">${[10, 100, 1000].map(d => tbBtn('den', d, `切成 ${d} 等分`, S.denominator === d ? 'on' : '')).join('')}</div>${check}`;
        if (S.step === 2) return `<p>先寫出未約分的分數，再確認分子、分母。</p><div class="tbrow">${TOOLS.fconv._field('rawN', '分子')}${TOOLS.fconv._field('rawD', '分母')}</div>${check}`;
        if (S.step === 3) return `<p>目前分數：<b>${frc(S.n, S.d)}</b>。輸入一個公因數操作；若已最簡，按「完成約分」。</p><div class="tbrow">${TOOLS.fconv._field('factor', '公因數')}${tbBtn('applyFactor', 1, '同除這個數', 'sm')}${tbBtn('factorDone', 1, '完成約分', 'sm')}</div>${check}`;
      }
      if (S.step === 0) return `<p>把分數切成相同等分，並標出分子表示的部分。</p><div class="tbrow">${TOOLS.fconv._field('rawN', '塗色份數')}${TOOLS.fconv._field('rawD', '總等分')}</div>${check}`;
      if (S.step === 1) return `<p>分數板已標記。若能約分，逐步輸入公因數；不能再約時按「完成約分」。</p><div class="tbrow">${TOOLS.fconv._field('factor', '公因數')}${tbBtn('applyFactor', 1, '同除這個數', 'sm')}${tbBtn('factorDone', 1, '完成約分', 'sm')}</div>${check}`;
      if (S.step === 2) return `<p>選擇轉換方法，接著由你完成每一步。</p><div class="tbrow">${tbBtn('method', 'division', '分子 ÷ 分母', S.method === 'division' ? 'on' : '')}${tbBtn('method', 'equivalent', '擴成十分、百分或千分', S.method === 'equivalent' ? 'on' : '')}</div>${check}`;
      if (S.step === 3 && S.method === 'division') return `<p>先算整數商與餘數，再逐位把餘數化成小數。</p><div class="tbrow">${TOOLS.fconv._field('whole', '整數商')}${TOOLS.fconv._field('remainder', '餘數')}</div>${check}`;
      if (S.step === 4 && S.method === 'division') return `<p>目前餘數 ${S.rem}，除數 ${S.d}。把餘數乘 10，再選下一位商。</p><div class="tbrow">${Array.from({ length: 10 }, (_, i) => tbBtn('digit', i, String(i), 'sm')).join('')}</div>${check}`;
      if (S.step === 3) return `<p>選擇分子、分母同乘的數，讓新分母成為 10、100 或 1000。</p><div class="tbrow">${TOOLS.fconv._field('multiplier', '擴分倍數')}</div>${check}`;
      if (S.step === 4) return `<p>依新分母判斷小數位值。</p><div class="tbrow">${[['1', '十分位'], ['2', '百分位'], ['3', '千分位']].map(([v, n]) => tbBtn('place', v, n, S.place === +v ? 'on' : '')).join('')}</div>${check}`;
      return `<p>操作完成。請在題目答案格自行輸入轉換結果，再按檢查。</p>`;
    },
    _field(key, label) { return `<label class="tbfc-input">${label}<input type="number" min="0" step="1" inputmode="numeric" data-fc="${key}" style="width:88px;padding:7px;border:1px solid #c9b79c;border-radius:8px"></label>`; },
    html(S) {
      let visual = '';
      if (S.direction === 'toDec') {
        const d = S.d || S.sourceD, n = S.d ? S.n : 0, bar = k => `<div class="tbrow" style="display:flex;gap:2px;max-width:320px">${Array.from({ length: d }, (_, i) => `<span style="height:22px;flex:1;border:1px solid #c9b79c;background:${i < k ? '#f5a8c4' : '#fffdf7'}"></span>`).join('')}</div>`;
        if (d <= 100) {
          const whole = S.d ? Math.floor(n / d) : 0, remainder = S.d ? n % d : 0;
          visual = whole ? `${whole > 4 ? `<div class="tbrow">${whole} 個完整分數板</div>` : Array.from({ length: whole }, () => bar(d)).join('')}` : '';
          visual += bar(remainder);
        } else visual = `<div class="tbrow">${S.d ? `分數板已切成 ${d} 等分` : `分數板將切成 ${d} 等分`}</div>`;
        if (S.step >= 3 && S.method === 'division') visual += `<div class="tbrow">整數商：<b>${S.whole == null ? '—' : S.whole}</b>　已移動小數位：<b>${S.digits || '尚未開始'}</b></div>`;
        if (S.step >= 4 && S.method === 'equivalent') visual += `<div class="tbrow">等值分數：<b>${frc(S.equivN, S.equivD)}</b></div>`;
      }
      return `${visual}${TOOLS.fconv._form(S)}`;
    },
    read(S) {
      if (S.notice) return S.notice;
      if (S.done) return '✔ 必要操作已完成。請自行在題目答案格輸入結果並提交。';
      if (S.direction === 'toFrac') return ['定位每個小數位', '選分數板等分數', '寫出未約分分數', '逐步約分'][S.step] || '依照操作檢查自己的答案';
      return ['分割分數板並標記份數', '檢查是否需要約分', '選擇轉換方法', '操作整數商和餘數', '逐位完成除法'][S.step] || '依照操作檢查自己的答案';
    },
    act(S, a, v) {
      S.notice = '';
      if (a === 'den') { S.denominator = v; return; }
      if (a === 'method') { S.method = v; return; }
      if (a === 'place') { S.place = +v; return; }
      if (a === 'factorDone') { S.factorDone = true; return; }
      if (a === 'factor' || a === 'applyFactor') {
        const k = a === 'applyFactor' ? TOOLS.fconv._number('factor') : v;
        if (!k || k < 2 || S.n % k || S.d % k) { S.notice = '這不是分子和分母的公因數，請重新檢查。'; return; }
        S.n /= k; S.d /= k; S.factorDone = false; return;
      }
      if (a === 'digit') {
        if (S.rem == null || S.dp >= 9 || Math.floor(S.rem * 10 / S.d) !== v) { S.notice = '檢查餘數乘 10 後，再判斷這一位商。'; return; }
        S.rem = S.rem * 10 - v * S.d; S.digits = (S.digits || '') + v; S.dp++; return;
      }
      return false;
    },
    check(S, q) {
      const fail = msg => { S.notice = msg; return msg; };
      if (S.direction === 'toFrac') {
        if (S.step === 0) {
          const digits = (S.decimal.split('.')[1] || '').slice(0, 3).split('');
          if (!digits.length || digits.some((_, i) => TOOLS.fconv._number(`pos${i}`) !== i + 1)) return fail('檢查每個數字所在的位值，再試一次。');
          S.step++; S.notice = ''; TB.rev = true; return '✔ 位值定位完成，接著選分母。';
        }
        if (S.step === 1) {
          const denominator = 10 ** (S.decimal.split('.')[1] || '').length;
          if (S.denominator !== denominator) return fail('想想小數有幾位，再選相應的等分數。');
          S.step++; S.notice = ''; TB.rev = true; return '✔ 分數板等分數正確，接著寫出分數。';
        }
        if (S.step === 2) {
          const n = TOOLS.fconv._number('rawN'), d = TOOLS.fconv._number('rawD');
          if (n == null || d == null || d !== S.denominator || n * S.targetD !== S.targetN * d) return fail('檢查分子代表的份數，以及分母的等分數。');
          S.n = n; S.d = d; S.step++; S.notice = ''; TB.rev = true; return '✔ 等值分數正確，接著由你操作約分。';
        }
        if (S.step === 3) {
          if (S.factorDone && tbG(S.n, S.d) === 1) { S.step++; S.done = true; q._decFracToolDone = true; S.notice = ''; TB.rev = true; return '✔ 約分步驟完成。請在題目答案格自行輸入最簡分數。'; }
          S.factorDone = false; return fail(tbG(S.n, S.d) === 1 ? '請按「完成約分」確認這一步。' : '分子和分母還有公因數，繼續操作約分。');
        }
      } else {
        if (S.step === 0) {
          const n = TOOLS.fconv._number('rawN'), d = TOOLS.fconv._number('rawD');
          const matches = n != null && d != null && d > 0 && (S.sourceExact ? n === S.sourceN && d === S.sourceD : n * S.targetD === S.targetN * d);
          if (!matches) return fail('檢查塗色份數和總等分是否符合題目中的分數。');
          S.n = n; S.d = d; S.step++; S.notice = ''; TB.rev = true; return '✔ 分數板標記完成，接著檢查是否能約分。';
        }
        if (S.step === 1) {
          if (S.factorDone && tbG(S.n, S.d) === 1) { S.step++; S.factorDone = false; S.notice = ''; TB.rev = true; return '✔ 約分檢查完成，接著選擇轉換方法。'; }
          S.factorDone = false; return fail(tbG(S.n, S.d) === 1 ? '請按「完成約分」確認這一步。' : '分子和分母還有公因數，繼續操作約分。');
        }
        if (S.step === 2) {
          if (S.method !== 'division' && S.method !== 'equivalent') return fail('先選一種轉換方法，再繼續。');
          S.step++; S.notice = ''; TB.rev = true; return '✔ 方法已選擇，請完成下一步。';
        }
        if (S.step === 3 && S.method === 'division') {
          const whole = TOOLS.fconv._number('whole'), remainder = TOOLS.fconv._number('remainder');
          if (whole == null || remainder == null || remainder >= S.d || whole * S.d + remainder !== S.n) return fail('檢查整數商乘除數，再確認剩下的餘數。');
          S.whole = whole; S.rem = remainder; S.digits = ''; S.dp = 0; S.step++; S.notice = ''; TB.rev = true;
          if (!remainder) { S.done = true; q._decFracToolDone = true; return '✔ 除法完成。請自行把結果輸入題目答案格。'; }
          return '✔ 整數商與餘數正確，接著逐位除下去。';
        }
        if (S.step === 4 && S.method === 'division') {
          if (S.rem === 0) { S.done = true; q._decFracToolDone = true; S.notice = ''; TB.rev = true; return '✔ 逐位除法完成。請自行把小數輸入題目答案格。'; }
          return fail('再操作一位小數商，直到餘數為 0。');
        }
        if (S.step === 3 && S.method === 'equivalent') {
          const m = TOOLS.fconv._number('multiplier'), d = m == null ? 0 : S.d * m;
          if (!m || ![10, 100, 1000].includes(d)) return fail('選擇能讓新分母成為 10、100 或 1000 的倍數。');
          S.multiplier = m; S.equivN = S.n * m; S.equivD = d; S.step++; S.notice = ''; TB.rev = true; return '✔ 等值分數完成，接著判斷小數位值。';
        }
        if (S.step === 4 && S.method === 'equivalent') {
          const place = String(S.equivD).length - 1;
          if (S.place !== place) return fail('依新分母的 10、100 或 1000，檢查小數位值。');
          S.done = true; q._decFracToolDone = true; S.notice = ''; TB.rev = true; return '✔ 小數位值判斷完成。請自行在題目答案格輸入小數。';
        }
      }
      return fail('先完成目前步驟，再繼續操作。');
    } },
  /* 21. 速率軌道 */
  speed: { n: '速率解題軌道', ic: '🐢', tip: '先把題目中的數值放進速率、時間、距離欄，再選擇要求的量。逐步移動或分段，最後自行組算式並在作答欄提交答案。',
    init(q) {
      const t = (q.text || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
      const nr = '(\\d+(?:_\\d+\\/\\d+|\\/\\d+|\\.\\d+)?)';
      const val = x => { if (x.includes('_')) { const p = x.split('_'), f = p[1].split('/'); return +p[0] + +f[0] / +f[1]; } if (x.includes('/')) { const p = x.split('/'); return +p[0] / +p[1]; } return +x; };
      const reRate = new RegExp(`(?:時速|分速|秒速|每\\s*(?:小時|分鐘|分|秒))\\s*${nr}\\s*(公里|公尺|公分)?`);
      const mr = reRate.exec(t), mt = new RegExp(`${nr}\\s*(小時|分鐘|分|秒)`).exec(t);
      const unitTime = mt ? mt[2] : /分鐘/.test(t) ? '分鐘' : /秒/.test(t) ? '秒' : /分速|每\s*分/.test(t) ? '分' : '小時';
      const unitDist = /公尺/.test(t) ? '公尺' : /公分/.test(t) ? '公分' : '公里';
      const rates = mr ? [{ kind: 'rate', raw: mr[1], value: val(mr[1]), unit: `${mr[2] || unitDist}/${unitTime}`, start: mr.index, end: mr.index + mr[0].length }] : [];
      const times = mt ? [{ kind: 'time', raw: mt[1], value: val(mt[1]), unit: mt[2], start: mt.index, end: mt.index + mt[0].length }] : [];
      const reDist = new RegExp(`${nr}\\s*(公里|公尺|公分)`, 'g'), distances = [];
      let md; while ((md = reDist.exec(t))) { if (!mr || md.index < mr.index || md.index >= mr.index + mr[0].length) distances.push({ kind: 'distance', raw: md[1], value: val(md[1]), unit: md[2], start: md.index, end: md.index + md[0].length }); }
      const distance = distances[0] || null, target = /(?:時速|分速|秒速|速率)\s*(?:是\s*)?(?:多少|幾)|平均.{0,12}(?:每|1|一).{0,6}(?:小時|分鐘|分|秒)/.test(t) ? 'rate' : /幾\s*(?:小時|分鐘|分|秒)|多久/.test(t) ? 'time' : /幾\s*(?:公里|公尺|公分)|多少\s*(?:公里|公尺|公分)|共走|(?:路程|距離)\s*(?:是\s*)?(?:多少|幾)|求(?:路程|距離)/.test(t) ? 'distance' : null;
      const tokens = [...rates, ...times, ...(distance ? [distance] : [])].map(x => ({ kind: x.kind, value: x.value, label: `${x.raw} ${x.unit}` }));
      return { tokens, slots: { rate: null, time: null, distance: null }, selected: null, target: null, expectedTarget: target, unitTime, unitDist, unitChoice: null, moves: 0, divisions: 0, expr: [] };
    },
    html(S) {
      const names = { rate: '速率', time: '時間', distance: '距離' }, assigned = key => S.slots[key] == null ? '拖曳或選取數值放入' : S.tokens[S.slots[key]].label;
      const tokens = S.tokens.length ? S.tokens.map((x, i) => `<button class="btn sm ${S.selected === i ? 'on' : ''}" draggable="true" data-speed-chip="${i}" data-ta="spPick" data-tv="${i}">${x.label}</button>`).join('') : '<span class="tbnote">目前無法從題目辨認完整數值，請先確認題目條件。</span>';
      const slots = ['rate', 'time', 'distance'].map(k => `<button class="btn sm speed-slot" data-speed-slot="${k}" data-ta="spPlace" data-tv="${k}"><b>${names[k]}</b>：${assigned(k)}</button>`).join('');
      const placedCount = Object.keys(S.slots).filter(k => S.slots[k] != null).length;
      const needed = S.target === 'distance' ? ['rate', 'time'] : S.target === 'rate' ? ['distance', 'time'] : S.target === 'time' ? ['distance', 'rate'] : [];
      const ready = needed.length && needed.every(k => S.slots[k] != null);
      const v = k => S.slots[k] == null ? null : S.tokens[S.slots[k]].value, rate = v('rate'), time = v('time'), dist = v('distance');
      const max = S.target === 'rate' && time ? Math.max(1, Math.min(12, Math.ceil(time))) : Math.max(4, Math.min(12, Math.ceil(S.target === 'time' && rate ? dist / rate : time || 0)));
      const moveCount = Math.max(0, Math.min(max, S.moves)), W = 300, X = n => 14 + n / max * W;
      let g = `<svg viewBox="0 0 344 96" width="344" height="96" role="img" aria-label="速率時間軸"><rect x="10" y="40" width="308" height="26" rx="13" fill="#d9cbb8"/><line x1="14" y1="53" x2="314" y2="53" stroke="#fff" stroke-width="2" stroke-dasharray="8 6"/>`;
      for (let k = 0; k <= max; k++) g += `<line x1="${X(k)}" y1="66" x2="${X(k)}" y2="74" stroke="#8a7a6a"/><text x="${X(k)}" y="88" font-size="11" text-anchor="middle" fill="#6a5a4a">${k}</text>`;
      if (S.target === 'rate' && ready) {
        const n = Math.min(S.divisions, max), part = 300 / max;
        for (let i = 0; i < n; i++) g += `<rect x="${14 + i * part}" y="44" width="${part}" height="18" fill="#ffd36b" opacity=".7" stroke="#fff"/>`;
        g += `<text x="164" y="31" font-size="12" text-anchor="middle" fill="#6a5a4a">${dist} ${S.unitDist} 分成 ${S.divisions} 段時間</text>`;
      } else {
        const traveled = rate == null ? 0 : Math.round(rate * moveCount * 100) / 100;
        g += `<rect x="14" y="44" width="${Math.max(0, X(moveCount) - 14)}" height="18" rx="9" fill="#ffd36b" opacity=".7"/><text x="${X(moveCount)}" y="36" font-size="22" text-anchor="middle">🐢</text>`;
        if (ready && S.target === 'distance') g += `<text x="164" y="25" font-size="12" text-anchor="middle" fill="#6a5a4a">累計 ${moveCount} ${S.unitTime}，已走 ${traveled} ${S.unitDist}</text>`;
        if (ready && S.target === 'time') g += `<text x="164" y="25" font-size="12" text-anchor="middle" fill="#6a5a4a">累計 ${moveCount} ${S.unitTime}，走了 ${traveled} ${S.unitDist}（目標 ${dist}）</text>`;
      }
      g += '</svg>';
      const targets = ['rate', 'time', 'distance'].map(k => `<button class="btn sm ${S.target === k ? 'on' : ''}" data-ta="spTarget" data-tv="${k}">找${names[k]}</button>`).join('');
      const timeline = !S.target ? '' : `<div class="tbrow">${S.target === 'rate' ? tbBtn('spDivide', 1, '分出 1 個時間段', 'sm') : `${tbBtn('spMove', 1, `前進 1 ${S.unitTime}`, 'sm')}${tbBtn('spMove', 0.5, `前進 0.5 ${S.unitTime}`, 'sm')}${tbBtn('spMove', -0.5, '退回 0.5 格', 'sm')}`}${S.target === 'rate' ? tbBtn('spDivide', 0, '重新分段', 'sm') : ''}</div><div class="tbscroll">${g}</div>`;
      const expLabels = S.expr.map(x => x === '×' || x === '÷' ? x : S.slots[x] == null ? names[x] : S.tokens[S.slots[x]].label).join(' ');
      const outputUnit = S.target === 'rate' ? `${S.unitDist}/${S.unitTime}` : S.target === 'time' ? S.unitTime : S.unitDist;
      const unitOptions = S.target === 'rate' ? [...new Set([outputUnit, '公里/小時', '公尺/秒'])] : S.target === 'time' ? [...new Set([outputUnit, '小時', '分鐘', '秒'])] : [...new Set([outputUnit, '公里', '公尺', '公分'])];
      const unitRow = S.expr.length === 3 ? `<div class="tbnote"><b>步驟 5</b>：選出答案的單位。</div><div class="tbrow">${unitOptions.map(x => `<button class="btn sm ${S.unitChoice === x ? 'on' : ''}" data-ta="spUnit" data-tv="${x}">${x}</button>`).join('')}</div>` : '';
      const expr = ready ? `<div class="tbnote"><b>步驟 4</b>：組出你認為合適的算式。</div><div class="tbrow">${['rate', 'time', 'distance'].filter(k => S.slots[k] != null).map(k => `<button class="btn sm" data-ta="spExprVal" data-tv="${k}">${S.tokens[S.slots[k]].label}</button>`).join('')}${['×', '÷'].map(op => `<button class="btn sm" data-ta="spExprOp" data-tv="${op}">${op}</button>`).join('')}${tbBtn('spExprBack', 0, '⌫', 'sm')}${tbBtn('spExprClear', 0, '清空', 'sm')}</div><div class="tbread">你的算式：<b>${expLabels || '尚未輸入'}</b></div>${unitRow}<div class="tbnote">工具確認後，請在題目答案欄自行輸入計算結果。</div>` : '';
      return `<div class="tbnote"><b>步驟 1</b>：把題目中的已知數值拖曳或選取後放入欄位（也可點數值再點欄位）。</div><div class="tbrow">${tokens}</div><div class="tbrow">${slots}</div><div class="tbnote"><b>步驟 2</b>：選出題目要找的量。</div><div class="tbrow">${targets}</div>${S.target ? `<div class="tbnote"><b>步驟 3</b>：${ready ? (S.target === 'rate' ? '依已知時間把距離分段。' : '逐格操作時間軸，觀察每段距離。') : '先把這一步需要的已知量放進正確欄位。'}</div>${ready ? timeline : ''}${expr}` : ''}<span class="tbnote">已放入 ${placedCount}/3 個數值</span>`;
    },
    read(S) {
      if (!S.tokens.length) return '先讀出題目中的速率、時間、距離，再把已知數值配對到上方欄位。';
      if (S.target === 'distance' && S.slots.rate != null && S.slots.time != null) return `時間軸已操作 ${S.moves} 格。每前進一格才增加一次路程，想想目前走了多少。`;
      if (S.target === 'time' && S.slots.rate != null && S.slots.distance != null) return `時間軸已操作 ${S.moves} 格。觀察累計路程和題目路程的關係。`;
      if (S.target === 'rate' && S.slots.time != null && S.slots.distance != null) return `已分出 ${S.divisions} 段時間。觀察總距離如何平均分配。`;
      return '先把題目已知數值放到對應欄位，再選擇要找的量。';
    },
    check(S, q) {
      const count = Object.values(S.slots).filter(x => x != null).length;
      if (count < 2 || !S.expectedTarget) return '先從題目找出已知數值，並判斷題目要找的量。';
      if (S.target !== S.expectedTarget) return '再看一次題目最後問的是速率、時間還是距離，修正所求的量。';
      const need = S.target === 'distance' ? ['rate', 'time'] : S.target === 'rate' ? ['distance', 'time'] : ['distance', 'rate'];
      if (need.some(k => S.slots[k] == null) || need.some(k => S.tokens[S.slots[k]].kind !== k)) return '檢查已知數值是否放在正確的速率、時間或距離欄位。';
      const v = k => S.slots[k] == null ? null : S.tokens[S.slots[k]].value, r = v('rate'), t = v('time'), d = v('distance');
      if (S.target === 'distance' && Math.abs(S.moves - t) > 1e-6) return '時間軸還沒走完題目給的時間，或多走了幾格；調整後再試。';
      if (S.target === 'time' && Math.abs(r * S.moves - d) > 1e-6) return r * S.moves > d ? '時間軸走過題目給的距離了，退回幾格再檢查。' : '繼續移動時間軸，觀察累計距離何時和題目給的距離相同。';
      if (S.target === 'rate' && Math.abs(S.divisions - t) > 1e-6) return '依照題目給的時間，把距離分成相同時間段後再確認。';
      if (S.expr.length !== 3 || !['×', '÷'].includes(S.expr[1])) return '請自行組出由兩個已知量和一個運算符號構成的算式。';
      const [a, op, b] = S.expr, expected = S.target === 'distance' ? [['rate', '×', 'time'], ['time', '×', 'rate']] : S.target === 'rate' ? [['distance', '÷', 'time']] : [['distance', '÷', 'rate']];
      if (!expected.some(x => x[0] === a && x[1] === op && x[2] === b)) return '檢查算式中的數量和運算符號是否對應你要求的量。';
      const result = op === '×' ? v(a) * v(b) : v(a) / v(b);
      if (Number.isFinite(+q.answer) && Math.abs(result - +q.answer) > 1e-6) return '算式的結果和題目條件不一致，請重新檢查數字與單位。';
      const unit = S.target === 'rate' ? `${S.unitDist}/${S.unitTime}` : S.target === 'time' ? S.unitTime : S.unitDist;
      if (S.unitChoice !== unit) return '再檢查答案單位是否和題目中的距離、時間單位一致。';
      return '✔ 工具步驟完成。現在在題目答案欄自行輸入計算結果，再提交檢查。';
    },
    act(S, a, v) {
      if (a === 'spPick') { S.selected = +v; return; }
      if (a === 'spPlace') {
        if (S.selected == null || !S.tokens[S.selected]) return false;
        Object.keys(S.slots).forEach(k => { if (S.slots[k] === S.selected) S.slots[k] = null; });
        S.slots[v] = S.selected; S.selected = null; S.moves = 0; S.divisions = 0; S.expr = []; S.unitChoice = null; return;
      }
      if (a === 'spTarget') { S.target = v; S.unitChoice = null; S.moves = 0; S.divisions = 0; S.expr = []; return; }
      if (a === 'spMove') {
        if (v === 0) { if (!S.moves) return false; S.moves = 0; return; }
        const next = Math.max(0, Math.min(12, Math.round((S.moves + v) * 100) / 100));
        if (next === S.moves) return false; S.moves = next; return;
      }
      if (a === 'spDivide') { if (v === 0) { if (!S.divisions) return false; S.divisions = 0; return; } if (S.divisions >= 12) return false; S.divisions++; return; }
      if (a === 'spExprVal') { if (S.expr.length >= 3 || S.expr.length % 2 !== 0 || S.slots[v] == null) return false; S.expr.push(v); return; }
      if (a === 'spExprOp') { if (S.expr.length !== 1) return false; S.expr.push(v); return; }
      if (a === 'spExprBack') { if (!S.expr.length) return false; S.expr.pop(); S.unitChoice = null; return; }
      if (a === 'spExprClear') { if (!S.expr.length) return false; S.expr = []; S.unitChoice = null; return; }
      if (a === 'spUnit') { S.unitChoice = v; return; }
      return false;
    },
    after(S) {
      const host = document.querySelector('#tbx .tbmain, #mxroot'); if (!host || host._speedDrag) return; host._speedDrag = true;
      host.addEventListener('dragstart', e => { const chip = e.target.closest('[data-speed-chip]'); if (!chip || !e.dataTransfer) return; e.dataTransfer.setData('text/plain', chip.dataset.speedChip); });
      host.addEventListener('dragover', e => { if (e.target.closest('[data-speed-slot]')) e.preventDefault(); });
      host.addEventListener('drop', e => {
        const slot = e.target.closest('[data-speed-slot]'); if (!slot || !e.dataTransfer) return; e.preventDefault();
        const index = +e.dataTransfer.getData('text/plain'); if (!Number.isInteger(index)) return;
        const run = fn => typeof mxRun === 'function' ? mxRun(fn) : fn();
        run(() => { tbAct('spPick', index); tbAct('spPlace', slot.dataset.speedSlot); });
      });
    } },
  /* 22. 因數積木板 */
  facblock: { n: '因數積木板', ic: '🧩', tip: '把積木排成每排一樣多的長方形。剛好排滿（沒有多出來），「排數」和「每排幾個」就都是這個數的因數。按「記下來」收集所有排法。',
    init(q) { const n = tbInts(q).find(v => v >= 2 && v <= 60) || 12; return { n, r: 1, found: [] }; },
    html(S) { const c = Math.ceil(S.n / S.r), z = Math.max(9, Math.min(22, Math.floor(260 / Math.max(c, S.r)))); let g = `<svg viewBox="0 0 ${c * z + 4} ${S.r * z + 4}" width="${c * z + 4}" height="${S.r * z + 4}">`;
      for (let i = 0; i < S.n; i++) { const y = Math.floor(i / c), x = i % c, part = S.n % S.r && y === S.r - 1 && false; g += `<rect x="${2 + x * z}" y="${2 + y * z}" width="${z - 2}" height="${z - 2}" rx="3" fill="${S.n % c && i >= S.n - S.n % c ? '#ffd0a0' : '#9ed27c'}" stroke="#5f8a4a"/>`; }
      return `<div class="tbscroll tbrow">${g}</svg></div><div class="tbrow">${tbStep('n', S.n, '積木數')}${tbStep('r', S.r, '排成幾排')}${tbBtn('rec', 0, '✍️ 記下來', S.n % S.r ? 'off sm' : 'sm')}</div>${S.found.length ? `<div class="tbrow tbchips">${S.found.map(p => `<span class="tbchip">${p}</span>`).join('')}</div>` : ''}`; },
    read(S) { const c = Math.ceil(S.n / S.r); return S.n % S.r ? `排 ${S.r} 排，每排 ${c} 個，最後一排不滿（橘色）→ 排不成長方形，${S.r} <b>不是</b> ${S.n} 的因數` : `${S.r} 排 × 每排 ${S.n / S.r} 個 ＝ ${S.n}，剛好排滿！${S.found.length ? `已找到 ${S.found.length} 種排法` : '按「記下來」'}`; },
    act(S, a, v) { if (a === 'n') { const nv = tbClamp(S.n + v, 2, 60); if (nv === S.n) return false; S.n = nv; S.r = 1; S.found = []; return; } if (a === 'r') { const nv = tbClamp(S.r + v, 1, S.n); if (nv === S.r) return false; S.r = nv; return; }
      if (a === 'rec') { if (S.n % S.r) return false; const p = `${S.r} × ${S.n / S.r}`; if (S.found.includes(p)) return false; S.found.push(p); return; } return false; } },
  /* 23. 圓形切割器（圓面積） */
  circle: { n: '圓形切割器', ic: '🍕', tip: '把圓切成很多片扇形，再一上一下交錯排好，會變得很像長方形：長是圓周的一半（半徑 × 3.14），寬是半徑。切越多片越像！',
    init(q) { const r = tbNums(q).find(v => v > 0 && v <= 50) || 5; return { k: 8, re: false, r }; },
    html(S) { const R = 60, th = 2 * Math.PI / S.k, col = i => i % 2 ? '#8fc8ee' : '#f6a9c4', pt = (cx, cy, a) => `${(cx + R * Math.sin(a)).toFixed(1)},${(cy - R * Math.cos(a)).toFixed(1)}`; let g;
      if (!S.re) { g = `<svg viewBox="0 0 140 140" width="150" height="150">`; for (let i = 0; i < S.k; i++) g += `<path d="M70,70 L${pt(70, 70, i * th)} A${R},${R} 0 0 1 ${pt(70, 70, (i + 1) * th)} Z" fill="${col(i)}" stroke="#fff" stroke-width="1.5"/>`; g += `<line x1="70" y1="70" x2="130" y2="70" stroke="#5a4636" stroke-width="2"/><text x="100" y="64" font-size="11" text-anchor="middle" fill="#5a4636">半徑 ${S.r}</text></svg>`; }
      else { const s = R * th, n = S.k / 2, W = n * s + s / 2 + 20, H = R * Math.cos(th / 2) + 30; g = `<svg viewBox="0 0 ${W.toFixed(0)} ${(H + 20).toFixed(0)}" width="${Math.min(320, W).toFixed(0)}">`;
        for (let i = 0; i < S.k; i++) { const up = i % 2 === 0, x = 10 + s / 2 + Math.floor(i / 2) * s + (up ? 0 : s / 2), top = 10, bot = 10 + R * Math.cos(th / 2);
          g += up ? `<path d="M${x.toFixed(1)},${top} L${(x - s / 2).toFixed(1)},${bot.toFixed(1)} Q${x.toFixed(1)},${(bot + R * (1 - Math.cos(th / 2)) * 2).toFixed(1)} ${(x + s / 2).toFixed(1)},${bot.toFixed(1)} Z" fill="${col(i)}" stroke="#fff"/>` : `<path d="M${x.toFixed(1)},${bot.toFixed(1)} L${(x - s / 2).toFixed(1)},${top} Q${x.toFixed(1)},${(top - R * (1 - Math.cos(th / 2)) * 2).toFixed(1)} ${(x + s / 2).toFixed(1)},${top} Z" fill="${col(i)}" stroke="#fff"/>`; }
        g += `<text x="${(W / 2).toFixed(0)}" y="${(H + 12).toFixed(0)}" font-size="11" text-anchor="middle" fill="#5a4636">長 ≈ 圓周的一半　　寬 ≈ 半徑</text></svg>`; }
      return `<div class="tbrow">${g}</div><div class="tbrow">${tbBtn('k', -1, '少切一點', 'sm')}<span class="tbtag">${S.k} 片</span>${tbBtn('k', 1, '切更多片', 'sm')}${tbBtn('re', 0, S.re ? '⭕ 拼回圓形' : '🔀 交錯排成長方形')}</div><div class="tbrow">${tbStep('r', S.r, '半徑')}</div>`; },
    read: S => S.re ? `長方形的長 ≈ 半徑 × 3.14 ＝ <b>${Math.round(S.r * 314) / 100}</b>，寬 ＝ 半徑 ${S.r}，面積 ≈ 長 × 寬` : `把圓切成 ${S.k} 片一樣大的扇形，再按「交錯排成長方形」`,
    act(S, a, v) { if (a === 'k') { const nk = tbClamp(v > 0 ? S.k * 2 : S.k / 2, 4, 32); if (nk === S.k) return false; S.k = nk; return; } if (a === 're') { S.re = !S.re; return; } if (a === 'r') { const nv = tbClamp(S.r + v, 1, 50); if (nv === S.r) return false; S.r = nv; return; } return false; } },
  /* 24. 圓周拉直板（圓周長） */
  unroll: { n: '圓周展開器', ic: '🛞', tip: '讓圓在直線上滾一圈，滾過的長度就是圓周長。和直徑比一比：圓周長大約是直徑的 3.14 倍。',
    init(q) { const d = tbNums(q).find(v => v > 0 && v <= 10) || 2; return { d: Math.round(d), roll: 0 }; },
    html(S) { const U = Math.min(28, 90 / S.d) , Dp = S.d * U, C = Math.PI * Dp, W = C + Dp + 40, L = S.roll / 4 * C, cx = 20 + Dp / 2 + L, cy = 20 + Dp / 2, ang = S.roll * 90;
      let g = `<svg viewBox="0 0 ${W.toFixed(0)} ${(Dp + 70).toFixed(0)}" width="${Math.min(330, W).toFixed(0)}"><line x1="20" y1="${20 + Dp}" x2="${(20 + C + 4).toFixed(1)}" y2="${20 + Dp}" stroke="#8a7a6a" stroke-width="2"/>`;
      g += `<line x1="20" y1="${20 + Dp}" x2="${(20 + L).toFixed(1)}" y2="${20 + Dp}" stroke="#f08ab0" stroke-width="6" stroke-linecap="round"/>`;
      for (let k = 1; k <= 3; k++) g += `<line x1="${20 + k * Dp}" y1="${26 + Dp}" x2="${20 + k * Dp}" y2="${34 + Dp}" stroke="#6ab0e0" stroke-width="2"/><text x="${20 + k * Dp - Dp / 2}" y="${48 + Dp}" font-size="10" text-anchor="middle" fill="#3a7ab0">直徑${k}</text>`;
      g += `<rect x="20" y="${28 + Dp}" width="${3 * Dp}" height="4" fill="#bfe0f7"/><g transform="rotate(${ang} ${cx.toFixed(1)} ${cy.toFixed(1)})"><circle cx="${cx.toFixed(1)}" cy="${cy}" r="${Dp / 2}" fill="#fff3c4" stroke="#e0a830" stroke-width="3"/><line x1="${(cx - Dp / 2).toFixed(1)}" y1="${cy}" x2="${(cx + Dp / 2).toFixed(1)}" y2="${cy}" stroke="#6ab0e0" stroke-width="2"/><circle cx="${cx.toFixed(1)}" cy="${20 + Dp}" r="4" fill="#f08ab0"/></g></svg>`;
      return `<div class="tbscroll">${g}</div><div class="tbrow">${tbBtn('roll', 1, '滾 1/4 圈')}${tbBtn('roll', 0, '回起點', 'sm')}${tbStep('d', S.d, '直徑')}</div>`; },
    read: S => S.roll >= 4 ? `滾一圈的長度（粉紅）比 3 個直徑多一點點，大約是直徑的 <b>3.14</b> 倍 → 圓周長 ≈ ${S.d} × 3.14 ＝ <b>${Math.round(S.d * 314) / 100}</b>` : `直徑 ${S.d}。按「滾 1/4 圈」，看粉紅線（滾過的長度）會到哪裡`,
    act(S, a, v) { if (a === 'roll') { const n = v ? S.roll + 1 : 0; if (n > 4 || n === S.roll) return false; S.roll = n; return; } if (a === 'd') { const nv = tbClamp(S.d + v, 1, 10); if (nv === S.d) return false; S.d = nv; S.roll = 0; return; } return false; } },
  /* 25. 展開圖拼板（表面積） */
  net: { n: '展開圖', ic: '📦', tip: '把長方體展開，看清楚有 6 個面：上下一樣、前後一樣、左右一樣。把每一個面的面積加起來就是表面積。',
    init(q) { const ns = tbInts(q).filter(v => v >= 1 && v <= 10); return { l: ns[0] || 4, w: ns[1] || 3, h: ns[2] || 2, open: false }; },
    html(S) { const z = Math.min(18, 160 / (S.l + 2 * S.h), 150 / (2 * S.w + 2 * S.h)); let g;
      if (S.open) { const L = S.l * z, Wd = S.w * z, H = S.h * z, x0 = H + 6, F = (x, y, w, h, c, t) => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${c}" stroke="#5a7aa0" stroke-width="1.5"/><text x="${(x + w / 2).toFixed(1)}" y="${(y + h / 2 + 4).toFixed(1)}" font-size="10" text-anchor="middle" fill="#3a4a60">${t}</text>`;
        g = `<svg viewBox="0 0 ${(L + 2 * H + 12).toFixed(0)} ${(2 * Wd + 2 * H + 12).toFixed(0)}" width="${(L + 2 * H + 12).toFixed(0)}">` + F(x0, 6, L, H, '#ffe3a8', '後') + F(x0, 6 + H, L, Wd, '#cfe8ff', '上') + F(x0, 6 + H + Wd, L, H, '#ffe3a8', '前') + F(x0, 6 + 2 * H + Wd, L, Wd, '#cfe8ff', '下') + F(6, 6 + H, H, Wd, '#d9f3cc', '左') + F(x0 + L, 6 + H, H, Wd, '#d9f3cc', '右') + '</svg>'; }
      else { const s = 14, cx = .87 * s, P = (x, y, zz) => [20 + S.w * cx + (x - y) * cx, 20 + S.h * s + (x + y) * s * .5 - zz * s], poly = (p, f) => `<polygon points="${p.map(q => q.map(v => v.toFixed(1)).join(',')).join(' ')}" fill="${f}" stroke="#4f6f99"/>`;
        g = `<svg viewBox="0 0 ${((S.l + S.w) * cx + 40).toFixed(0)} ${((S.l + S.w) * s * .5 + S.h * s + 40).toFixed(0)}" width="${Math.min(240, (S.l + S.w) * cx + 40).toFixed(0)}">${poly([P(0, 0, S.h), P(S.l, 0, S.h), P(S.l, S.w, S.h), P(0, S.w, S.h)], '#cfe8ff')}${poly([P(0, S.w, 0), P(S.l, S.w, 0), P(S.l, S.w, S.h), P(0, S.w, S.h)], '#ffe3a8')}${poly([P(S.l, 0, 0), P(S.l, S.w, 0), P(S.l, S.w, S.h), P(S.l, 0, S.h)], '#d9f3cc')}</svg>`; }
      return `<div class="tbrow tbscroll">${g}</div><div class="tbrow">${tbBtn('open', 0, S.open ? '📦 折回去' : '✂️ 展開')}${tbStep('l', S.l, '長')}${tbStep('w', S.w, '寬')}${tbStep('h', S.h, '高')}</div>`; },
    read: S => S.open ? `上、下：${S.l}×${S.w}；前、後：${S.l}×${S.h}；左、右：${S.w}×${S.h} → 6 個面合起來 ＝ <b>${2 * (S.l * S.w + S.l * S.h + S.w * S.h)}</b>` : '長方體有幾個面？按「展開」看看每一個面',
    act(S, a, v) { if (a === 'open') { S.open = !S.open; return; } if (!'lwh'.includes(a)) return false; const nv = tbClamp(S[a] + v, 1, 10); if (nv === S[a]) return false; S[a] = nv; } },
  /* 26. 比例尺地圖 */
  scalemap: { n: '比例尺地圖', ic: '🗺️', tip: '比例尺 1：N 表示「地圖上 1 公分＝實際 N 公分」。用尺量出地圖上的距離，再乘以 N，最後換成公尺或公里。',
    _S: [100, 500, 1000, 2000, 5000, 10000, 20000, 25000, 50000, 100000, 200000, 500000, 1000000],
    init(q) { const t = (q.text || '').replace(/<[^>]+>/g, ' '), m = t.match(/1\s*[：:]\s*(\d+)/), N = m ? +m[1] : 10000, L = TOOLS.scalemap._S; return { N, i: L.includes(N) ? L.indexOf(N) : -1, cm: tbNums(q).find(v => v > 0 && v <= 15 && v !== 1) || 4 }; },
    html(S) { const U = 20, W = 15 * U + 40, x1 = 20, x2 = 20 + S.cm * U; let g = `<svg viewBox="0 0 ${W} 120" width="${W}" height="120"><rect x="6" y="4" width="${W - 12}" height="70" rx="10" fill="#e9f5df"/><path d="M14 50 Q80 20 150 44 T${W - 14} 30" stroke="#bfe0f7" stroke-width="8" fill="none"/>`;
      g += `<line x1="${x1}" y1="40" x2="${x2}" y2="40" stroke="#e06a8a" stroke-width="2" stroke-dasharray="5 4"/><text x="${x1}" y="36" font-size="18" text-anchor="middle">🏠</text><text x="${x2}" y="36" font-size="18" text-anchor="middle">🏫</text>`;
      g += `<rect x="16" y="82" width="${15 * U + 8}" height="30" fill="#ffe9a8" stroke="#c9a040"/>`; for (let k = 0; k <= 15 * 10; k++) { const x = 20 + k * U / 10, big = k % 10 === 0; g += `<line x1="${x}" y1="82" x2="${x}" y2="${big ? 96 : k % 5 === 0 ? 92 : 88}" stroke="#7a5a20" stroke-width="${big ? 1.2 : .6}"/>${big ? `<text x="${x}" y="108" font-size="9" text-anchor="middle" fill="#7a5a20">${k / 10}</text>` : ''}`; }
      return `<div class="tbscroll">${g}</svg></div><div class="tbrow">${tbStep('cm', S.cm, '地圖上幾公分')}${tbStep('i', '1：' + S.N, '比例尺')}</div>`; },
    read(S) { const r = S.cm * S.N, f = v => Math.round(v * 1000) / 1000; return `地圖上 ${S.cm} 公分 × ${S.N} ＝ 實際 <b>${f(r)}</b> 公分 ＝ <b>${f(r / 100)}</b> 公尺${r >= 100000 ? ` ＝ <b>${f(r / 100000)}</b> 公里` : ''}`; },
    act(S, a, v) { if (a === 'cm') { const nv = tbClamp(S.cm + v * .5, .5, 15); if (nv === S.cm) return false; S.cm = nv; return; } if (a === 'i') { const L = TOOLS.scalemap._S; let i = S.i < 0 ? L.findIndex(x => x > S.N) - (v > 0 ? 0 : 1) : S.i + v; if (i < 0 || i >= L.length) return false; S.i = i; S.N = L[i]; return; } return false; } },
  /* 27. 統計圖製作器 */
  chart: { n: '統計圖製作器', ic: '📈', tip: '點一根長條選取它，再用＋－調整數量。按「移多補少」把最高的移 1 給最低的，全部一樣高時的高度就是平均數。',
    init(q) { const ns = tbInts(q).filter(v => v >= 0 && v <= 100).slice(0, 7); return { v: ns.length >= 2 ? ns : [3, 5, 2, 6], sel: 0, line: false, o: null }; },
    html(S) { const n = S.v.length, mx = Math.max(10, ...S.v), H = 150, bw = Math.min(40, 260 / n), W = n * (bw + 10) + 50, Y = v => 10 + H - v / mx * H; let g = `<svg viewBox="0 0 ${W} ${H + 40}" width="${W}" height="${H + 40}">`;
      for (let k = 0; k <= 5; k++) { const v = Math.round(mx * k / 5); g += `<line x1="34" y1="${Y(v)}" x2="${W - 6}" y2="${Y(v)}" stroke="#eee3d3"/><text x="28" y="${Y(v) + 4}" font-size="10" text-anchor="end" fill="#8a7a6a">${v}</text>`; }
      S.v.forEach((v, i) => { const x = 44 + i * (bw + 10); g += S.line ? `<circle cx="${x + bw / 2}" cy="${Y(v)}" r="5" fill="${i === S.sel ? '#e06a8a' : '#6ab0e0'}" data-ta="sel" data-tv="${i}"/>` : `<rect x="${x}" y="${Y(v)}" width="${bw}" height="${H + 10 - Y(v)}" rx="4" fill="${i === S.sel ? '#f6a9c4' : '#8fc8ee'}" data-ta="sel" data-tv="${i}"/>`; g += `<text x="${x + bw / 2}" y="${Y(v) - 4}" font-size="11" text-anchor="middle" fill="#5a4636">${v}</text><text x="${x + bw / 2}" y="${H + 26}" font-size="11" text-anchor="middle" fill="#8a7a6a" data-ta="sel" data-tv="${i}">第${i + 1}</text>`; });
      if (S.line) g += `<polyline points="${S.v.map((v, i) => `${44 + i * (bw + 10) + bw / 2},${Y(v)}`).join(' ')}" fill="none" stroke="#6ab0e0" stroke-width="2"/>`;
      return `<div class="tbscroll tbrow">${g}</svg></div><div class="tbrow">${tbBtn('val', -1, '－', 'sm')}<span class="tbtag">第 ${S.sel + 1} 筆：${S.v[S.sel]}</span>${tbBtn('val', 1, '＋', 'sm')}${tbBtn('add', 1, '＋一筆', 'sm')}${tbBtn('add', -1, '－一筆', 'sm')}</div><div class="tbrow">${tbBtn('even', 0, '⚖️ 移多補少')}${tbBtn('line', 0, S.line ? '📊 改成長條圖' : '📈 改成折線圖', 'sm')}</div>`; },
    read(S) { const s = S.v.reduce((a, b) => a + b, 0), mn = Math.min(...S.v), mx = Math.max(...S.v); return `${S.v.length} 筆資料，總和 <b>${s}</b>；最大 ${mx}、最小 ${mn}${mx - mn <= 1 ? (mx === mn ? `　⚖️ 全部一樣高了！平均 ＝ <b>${mx}</b>` : '　差不多一樣高了，平均就在這附近') : '。平均數 ＝ 總和 ÷ 筆數'}`; },
    act(S, a, v) { if (a === 'sel') { S.sel = v; return 'nosave'; } if (a === 'val') { const nv = tbClamp(S.v[S.sel] + v, 0, 100); if (nv === S.v[S.sel]) return false; S.v[S.sel] = nv; return; }
      if (a === 'add') { if (v > 0 ? S.v.length >= 8 : S.v.length <= 2) return false; if (v > 0) S.v.push(0); else S.v.pop(); S.sel = Math.min(S.sel, S.v.length - 1); return; }
      if (a === 'line') { S.line = !S.line; return 'nosave'; } if (a === 'even') { const mx = Math.max(...S.v), mn = Math.min(...S.v); if (mx - mn <= 1) return false; S.v[S.v.indexOf(mx)]--; S.v[S.v.indexOf(mn)]++; return; } return false; } },
  /* 28. 單位換算器 */
  unit: { n: '單位換算器', ic: '📐', tip: '先選類別，點上面的單位選「原來的單位」，再點下面的單位選「要換成的單位」。看看每往旁邊一格要 ×10、×100 還是 ×1000。',
    _C: { len: ['長度', [['公里', 100000], ['公尺', 100], ['公分', 1], ['毫米', .1]]], area: ['面積', [['平方公里', 1e10], ['公頃', 1e8], ['公畝', 1e6], ['平方公尺', 1e4], ['平方公分', 1]]], vol: ['體積・容量', [['立方公尺', 1e6], ['公升', 1000], ['毫升（立方公分）', 1]]], wt: ['重量', [['公噸', 1e6], ['公斤', 1000], ['公克', 1]]], time: ['時間', [['時', 3600], ['分', 60], ['秒', 1]]] },
    init(q) { const t = (q.text || '').replace(/<[^>]+>/g, ' '), c = /平方|公頃|公畝/.test(t) ? 'area' : /立方|公升|毫升/.test(t) ? 'vol' : /公斤|公克|公噸/.test(t) ? 'wt' : /小時|分鐘|秒/.test(t) ? 'time' : 'len'; return { c, f: 0, t: 1, v: tbNums(q)[0] || 1 }; },
    html(S) { const U = TOOLS.unit._C[S.c][1], arr = U.slice(0, -1).map((u, i) => `×${Math.round(u[1] / U[i + 1][1])}`);
      return `<div class="tbrow">${Object.entries(TOOLS.unit._C).map(([k, c]) => tbBtn('c', k, c[0], S.c === k ? 'on sm' : 'sm')).join('')}</div><div class="tbladder">${U.map((u, i) => `<button class="tbu ${S.f === i ? 'f' : ''} ${S.t === i ? 't' : ''}" data-ta="pick" data-tv="${i}">${u[0]}${S.f === i ? '<small>原來</small>' : S.t === i ? '<small>換成</small>' : ''}</button>${i < arr.length ? `<i>${arr[i]} →</i>` : ''}`).join('')}</div><div class="tbrow">${tbStep('v', S.v, '數量')}${tbBtn('x', 10, '×10', 'sm')}${tbBtn('x', .1, '÷10', 'sm')}</div>`; },
    read(S) { const U = TOOLS.unit._C[S.c][1], r = S.v * U[S.f][1] / U[S.t][1]; return `${S.v} ${U[S.f][0]} ＝ <b>${Math.round(r * 1e6) / 1e6}</b> ${U[S.t][0]}（${S.f < S.t ? '大單位換小單位，數字變大' : '小單位換大單位，數字變小'}）`; },
    act(S, a, v) { if (a === 'c') { if (S.c === v) return false; S.c = v; S.f = 0; S.t = 1; return; } if (a === 'pick') { if (!(v >= 0 && v < TOOLS.unit._C[S.c][1].length)) return false; if (S.f === v || S.t === v) { [S.f, S.t] = [S.t, S.f]; return; } S.t = v; return; }
      if (a === 'v') { const nv = Math.round((S.v + v) * 1000) / 1000; if (nv < 0) return false; S.v = nv; return; } if (a === 'x') { S.v = Math.round(S.v * v * 1e6) / 1e6; return; } return false; } },
  /* 29. 時間工具 */
  clock: { n: '時間工具', ic: '⏰', tip: '撥動時針分針（按＋1 時、＋10 分、＋1 分）。先按「記下開始時間」，再撥到結束時間，就能看出經過多久。',
    init(q) { const t = (q.text || '').replace(/<[^>]+>/g, ' '), m = t.match(/(\d{1,2})\s*[時點:：]\s*(\d{1,2})?/); return { h: m ? +m[1] % 24 : 8, m: m && m[2] ? +m[2] % 60 : 0, st: null }; },
    html(S) { const ha = ((S.h % 12) + S.m / 60) * 30, ma = S.m * 6, hand = (a, l, w, c) => `<line x1="70" y1="70" x2="${(70 + l * Math.sin(a * Math.PI / 180)).toFixed(1)}" y2="${(70 - l * Math.cos(a * Math.PI / 180)).toFixed(1)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
      let g = `<svg viewBox="0 0 140 140" width="140" height="140"><circle cx="70" cy="70" r="64" fill="#fffdf7" stroke="#e0a830" stroke-width="4"/>`; for (let k = 1; k <= 12; k++) g += `<text x="${(70 + 50 * Math.sin(k * Math.PI / 6)).toFixed(1)}" y="${(74 - 50 * Math.cos(k * Math.PI / 6)).toFixed(1)}" font-size="12" text-anchor="middle" fill="#5a4636" font-weight="700">${k}</text>`;
      g += hand(ha, 32, 5, '#5a4636') + hand(ma, 48, 3, '#e06a8a') + '<circle cx="70" cy="70" r="4" fill="#5a4636"/></svg>';
      return `<div class="tbrow">${g}<span class="tbtag big">${S.h < 12 ? '上午' : '下午'} ${S.h % 12 || 12}:${String(S.m).padStart(2, '0')}</span></div><div class="tbrow">${tbBtn('h', 1, '＋1 時', 'sm')}${tbBtn('h', -1, '－1 時', 'sm')}${tbBtn('m', 10, '＋10 分', 'sm')}${tbBtn('m', 1, '＋1 分', 'sm')}${tbBtn('m', -1, '－1 分', 'sm')}</div><div class="tbrow">${tbBtn('st', 0, S.st == null ? '📍 記下開始時間' : '📍 重新記開始', 'sm')}</div>`; },
    read(S) { if (S.st == null) return '撥到開始的時間，按「記下開始時間」'; let d = S.h * 60 + S.m - S.st; if (d < 0) d += 1440; return `從 ${Math.floor(S.st / 60)}:${String(S.st % 60).padStart(2, '0')} 到現在，經過 <b>${Math.floor(d / 60)}</b> 小時 <b>${d % 60}</b> 分（＝ <b>${d}</b> 分）`; },
    act(S, a, v) { if (a === 'h') { S.h = (S.h + v + 24) % 24; return; } if (a === 'm') { let t = S.h * 60 + S.m + v; t = (t + 1440) % 1440; S.h = Math.floor(t / 60); S.m = t % 60; return; } if (a === 'st') { S.st = S.h * 60 + S.m; return; } return false; } },
  /* 30. 容量量杯 */
  cup: { n: '容量量杯', ic: '🥛', tip: '按按鈕倒水進量杯，看刻度讀出有多少毫升。1 公升 ＝ 1000 毫升。',
    init: () => ({ ml: 0, cap: 1000 }),
    html(S) { const H = 160, y = 10 + H - S.ml / S.cap * H; let g = `<svg viewBox="0 0 140 ${H + 20}" width="140" height="${H + 20}"><rect x="30" y="${y.toFixed(1)}" width="70" height="${(10 + H - y).toFixed(1)}" fill="#9fd4f5" opacity=".8"/><path d="M30 6 V${H + 10} H100 V6" fill="none" stroke="#6a8aa8" stroke-width="3"/>`;
      for (let k = 0; k <= 10; k++) { const yy = 10 + H - k / 10 * H; g += `<line x1="100" y1="${yy}" x2="${k % 5 ? 108 : 114}" y2="${yy}" stroke="#6a8aa8"/>${k % 2 === 0 ? `<text x="117" y="${yy + 4}" font-size="9" fill="#4a6a88">${k * S.cap / 10}</text>` : ''}`; }
      return `<div class="tbrow">${g}</svg></div><div class="tbrow">${tbBtn('ml', 100, '＋100 毫升', 'sm')}${tbBtn('ml', 10, '＋10 毫升', 'sm')}${tbBtn('ml', -10, '－10', 'sm')}${tbBtn('ml', -100, '－100', 'sm')}${tbBtn('cap', 0, S.cap === 1000 ? '換 2 公升量杯' : '換 1 公升量杯', 'sm')}</div>`; },
    read: S => `量杯裡有 <b>${S.ml}</b> 毫升 ＝ <b>${Math.floor(S.ml / 1000)}</b> 公升 <b>${S.ml % 1000}</b> 毫升`,
    act(S, a, v) { if (a === 'ml') { const n = tbClamp(S.ml + v, 0, S.cap); if (n === S.ml) return false; S.ml = n; return; } if (a === 'cap') { S.cap = S.cap === 1000 ? 2000 : 1000; S.ml = Math.min(S.ml, S.cap); return; } return false; } },
  /* 31. 重量天平 */
  balance: { n: '重量天平', ic: '⚖️', tip: '在左盤和右盤放砝碼，天平會往比較重的一邊傾斜；兩邊一樣重時就會平衡。1 公斤 ＝ 1000 公克。',
    _W: [1000, 500, 100, 50, 10],
    init: () => ({ L: [], R: [] }),
    html(S) { const sl = S.L.reduce((a, b) => a + b, 0), sr = S.R.reduce((a, b) => a + b, 0), tilt = Math.max(-12, Math.min(12, (sr - sl) / 50)), lab = v => v >= 1000 ? v / 1000 + 'kg' : v + 'g';
      const pan = (x, arr) => arr.map((v, i) => `<rect x="${x - 26 + (i % 4) * 13}" y="${-18 - Math.floor(i / 4) * 12}" width="12" height="11" rx="2" fill="${v >= 1000 ? '#a07040' : v >= 100 ? '#c9a040' : '#e0c070'}"/>`).join('');
      const g = `<svg viewBox="0 0 220 130" width="220" height="130"><polygon points="110,40 96,120 124,120" fill="#c9a87a"/><g transform="rotate(${tilt} 110 40)"><line x1="30" y1="40" x2="190" y2="40" stroke="#8a6a3a" stroke-width="5" stroke-linecap="round"/><g transform="translate(0 70)"><path d="M10 0 H70 L60 8 H20 Z" fill="#e0c070"/>${pan(42, S.L)}</g><g transform="translate(140 70)"><path d="M10 0 H70 L60 8 H20 Z" fill="#e0c070"/>${pan(42, S.R)}</g><line x1="40" y1="40" x2="40" y2="70" stroke="#8a6a3a"/><line x1="180" y1="40" x2="180" y2="70" stroke="#8a6a3a"/></g></svg>`;
      return `<div class="tbrow">${g}</div><div class="tbrow">${TOOLS.balance._W.map(w => tbBtn('L', w, '左＋' + lab(w), 'sm')).join('')}</div><div class="tbrow">${TOOLS.balance._W.map(w => tbBtn('R', w, '右＋' + lab(w), 'sm')).join('')}</div><div class="tbrow">${tbBtn('clr', 'L', '清空左盤', 'sm')}${tbBtn('clr', 'R', '清空右盤', 'sm')}</div>`; },
    read(S) { const sl = S.L.reduce((a, b) => a + b, 0), sr = S.R.reduce((a, b) => a + b, 0), f = v => v >= 1000 ? `${Math.floor(v / 1000)} 公斤 ${v % 1000} 公克` : `${v} 公克`; return `左盤 <b>${f(sl)}</b>，右盤 <b>${f(sr)}</b>　${sl === sr ? (sl ? '⚖️ 平衡了！' : '') : sl > sr ? '← 左邊比較重' : '右邊比較重 →'}`; },
    act(S, a, v) { if (a === 'L' || a === 'R') { if (S[a].length >= 16) return false; S[a].push(v); return; } if (a === 'clr') { if (!S[v].length) return false; S[v] = []; return; } return false; } },
  /* 32. 長度尺 */
  ruler: { n: '長度尺', ic: '📏', tip: '把鉛筆的一端對準 0，看另一端停在哪個刻度。1 公分 ＝ 10 毫米，大格是公分，小格是毫米。',
    init(q) { const n = tbNums(q).find(v => v > 0 && v <= 14); return { s: 0, len: n ? Math.round(n * 10) : 73 }; },
    html(S) { const U = 22, W = 15 * U + 30, x0 = 15 + S.s * U / 10, x1 = x0 + S.len * U / 10; let g = `<svg viewBox="0 0 ${W} 100" width="${W}" height="100"><rect x="${x0}" y="14" width="${Math.max(0, x1 - x0 - 14)}" height="18" fill="#ffd36b" stroke="#c9a040"/><polygon points="${x1 - 14},14 ${x1},23 ${x1 - 14},32" fill="#f3d9b0" stroke="#c9a040"/><rect x="${x0}" y="14" width="10" height="18" fill="#f6a9c4"/>`;
      g += `<rect x="10" y="44" width="${15 * U + 10}" height="40" fill="#fff6d8" stroke="#c9a040"/>`; for (let k = 0; k <= 150; k++) { const x = 15 + k * U / 10, big = k % 10 === 0; g += `<line x1="${x}" y1="44" x2="${x}" y2="${big ? 60 : k % 5 === 0 ? 55 : 50}" stroke="#7a5a20" stroke-width="${big ? 1.2 : .6}"/>${big ? `<text x="${x}" y="74" font-size="10" text-anchor="middle" fill="#7a5a20">${k / 10}</text>` : ''}`; }
      return `<div class="tbscroll">${g}</svg></div><div class="tbrow">${tbBtn('s', -10, '◀ 往左 1 公分', 'sm')}${tbBtn('s', 10, '往右 1 公分 ▶', 'sm')}${tbBtn('s', 0, '對準 0', 'sm')}${tbStep('len', (S.len / 10) + '', '鉛筆長')}</div>`; },
    read: S => `鉛筆從 ${S.s / 10} 公分量到 ${(S.s + S.len) / 10} 公分${S.s ? '（沒有對準 0，要相減喔）' : ''} → 長 <b>${Math.floor(S.len / 10)}</b> 公分 <b>${S.len % 10}</b> 毫米`,
    act(S, a, v) { if (a === 's') { const n = v ? tbClamp(S.s + v, 0, 150 - S.len) : 0; if (n === S.s) return false; S.s = n; return; } if (a === 'len') { const n = tbClamp(S.len + v, 5, 140); if (n === S.len) return false; S.len = n; S.s = Math.min(S.s, 150 - n); return; } return false; } },
};
/* 每個年級的工具箱 */
const TB_GRADE = { 1: ['tenframe', 'nline', 'base10', 'array', 'area', 'clock', 'ruler'], 2: ['base10', 'nline', 'array', 'share', 'vboard', 'area', 'clock', 'ruler', 'cup', 'balance', 'fpie'], 3: ['vboard', 'array', 'share', 'fpie', 'fbar', 'fconv', 'base10', 'area', 'grid100', 'clock', 'ruler', 'cup', 'balance', 'chart'],
  4: ['vboard', 'base10', 'fbar', 'fconv', 'protractor', 'area', 'nline', 'grid100', 'hboard', 'cube', 'clock', 'chart', 'ruler'], 5: ['vboard', 'hboard', 'facblock', 'ftree', 'venn', 'rabbits', 'fbar', 'farea', 'fconv', 'dec', 'grid100', 'area', 'cube', 'net', 'ratio', 'chart', 'unit', 'clock'],
  6: ['hboard', 'facblock', 'ftree', 'venn', 'rabbits', 'fbar', 'fpie', 'farea', 'fconv', 'dec', 'grid100', 'vboard', 'nline', 'ratio', 'speed', 'scalemap', 'circle', 'unroll', 'protractor', 'cube', 'net', 'area', 'chart', 'unit', 'clock', 'cup', 'balance', 'ruler'],
  7: ['nline', 'vboard', 'ratio', 'area', 'protractor', 'chart', 'unit'], 8: ['nline', 'vboard', 'ratio', 'area', 'protractor', 'chart', 'unit'], 9: ['nline', 'vboard', 'ratio', 'area', 'protractor', 'chart', 'unit'] };
/* 依題目推薦教具 */
function tbSuggest(q, A, list) {
  const t = (q.text || '').replace(/<[^>]+>/g, ' '), g = ((BANK_BY[CUR.id] || {}).group || A.unit || '') + ' ' + ((BANK_BY[CUR.id] || {}).title || ''), ns = tbNums(q), mx = Math.max(0, ...ns), has = k => list.includes(k) ? k : null;
  const two = re => (t.match(re) || []).length >= 2;
  if (/速率|時速|分速|秒速|速度/.test(t + g) && has('speed')) return 'speed';
  if (/比例尺|實際距離|地圖上/.test(t + g) && has('scalemap')) return 'scalemap';
  if (/圓周|直徑/.test(t) && !/面積/.test(t) && has('unroll')) return 'unroll';
  if (/圓/.test(t) && /面積/.test(t) && !/扇形/.test(t) && has('circle')) return 'circle';
  if (/展開圖|表面積/.test(t) && has('net')) return 'net';
  if (/平均|長條圖|折線圖|統計|眾數|中位數/.test(t + g) && has('chart')) return 'chart';
  if (/百分率|%|％/.test(t) && has('grid100')) return 'grid100';
  if (decFracInfo(q) && has('fconv')) return 'fconv';
  if (/時刻|經過多久|經過了|幾點|分鐘後|\d+\s*[點時]\s*\d+\s*分/.test(t) && !/速/.test(t) && has('clock')) return 'clock';
  if (A.grade <= 4 && /公升|毫升/.test(t) && has('cup')) return 'cup';
  if (A.grade <= 4 && /公斤|公克/.test(t) && has('balance')) return 'balance';
  if (A.grade <= 3 && /公分|毫米/.test(t) && !/面積|周長/.test(t) && has('ruler')) return 'ruler';
  if (two(/公里|公尺|公分|毫米|公頃|公畝|公噸|公斤|公克|公升|毫升/g) && /換|＝|=|是多少|幾/.test(t) && new Set(t.match(/公里|公尺|公分|毫米|公頃|公畝|公噸|公斤|公克|公升|毫升/g)).size >= 2 && /\d\s*(公里|公尺|公分|毫米|公頃|公畝|公噸|公斤|公克|公升|毫升)\s*[＝=]/.test(t) && has('unit')) return 'unit';
  if (/角度|幾度|量角|°|銳角|鈍角|直角|扇形|圓心角/.test(t + g)) if (has('protractor')) return 'protractor';
  if (/體積|表面積|立方|長方體|正方體/.test(t)) if (has('cube')) return 'cube';
  if (/面積|周長|平方公/.test(t)) if (has('area')) return 'area';
  if (/質因數|短除/.test(t)) return has('ftree') || has('hboard');
  if (/公因數|最大公因/.test(t)) return has('venn') || has('hboard');
  if (/公倍數|最小公倍/.test(t)) return has('rabbits') || has('hboard');
  if (/質數|合數/.test(t)) if (has('hboard')) return 'hboard';
  if (/因數|倍數|互質/.test(t + g) && !/\d\.\d/.test(t)) if (has('hboard')) return 'hboard';
  if (A.grade <= 4 && (/\d\.\d/.test(t) || /小數/.test(g + t)) && !/÷|×/.test(t) && has('grid100')) return 'grid100';
  if (/\d\.\d+\s*[÷/]\s*\d+\.\d/.test(t) && has('dec')) return 'dec';
  if (/比值|\d\s*[：:]\s*\d|比例|基準量|比較量|幾成|打.折|%/.test(t) && !/分數/.test(g)) if (has('ratio')) return 'ratio';
  if (tbFracs(q).length >= 2 && /×|乘/.test(t) && !/÷/.test(t) && has('farea')) return 'farea';
  if (q.frac || q.mixed || /class="frac"/.test(q.text || '') || /分數/.test(g)) return has(A.grade <= 3 && /認識|分數/.test(g) && list.includes('fpie') ? 'fpie' : 'fbar') || has('fpie');
  if (/÷|平分|平均|分給|每.{0,6}裝|分成/.test(t)) return ns.length >= 2 && mx <= 100 && Math.min(...ns) <= 10 ? (has('share') || has('vboard')) : has('vboard');
  if (/×|乘|倍|每/.test(t)) return ns.filter(v => v <= 12).length >= 2 && mx <= 12 ? (has('array') || has('vboard')) : has('vboard');
  if (ns.length >= 1 && /[＋+－\-]|加|減|共|剩|少|多/.test(t)) return mx <= 20 && A.grade <= 2 ? (has('tenframe') || has('nline')) : mx <= 100 && A.grade <= 3 ? (has('nline') || has('base10')) : mx <= 9999 && A.grade <= 4 ? (has('base10') || has('vboard')) : has('vboard');
  return null;
}
const TB_REL = { hboard: ['facblock', 'ftree', 'venn', 'rabbits'], facblock: ['hboard', 'ftree'], farea: ['fbar', 'area'], grid100: ['fconv', 'ratio', 'dec'], fconv: ['grid100', 'fbar', 'dec'], speed: ['ratio', 'nline', 'unit'], scalemap: ['ruler', 'unit', 'ratio'], circle: ['unroll', 'area', 'protractor'], unroll: ['circle', 'ruler'], net: ['cube', 'area'], chart: ['vboard', 'grid100'], unit: ['ruler', 'cup', 'balance'], clock: ['nline'], cup: ['unit', 'balance'], balance: ['unit', 'cup'], ruler: ['unit', 'nline'], ftree: ['hboard', 'venn'], venn: ['hboard', 'ftree'], rabbits: ['hboard', 'nline'], fbar: ['fpie', 'vboard', 'ratio'], fpie: ['fbar'], dec: ['vboard', 'base10'], vboard: ['base10', 'share', 'array', 'dec'], share: ['vboard', 'array'], array: ['vboard', 'area'], base10: ['vboard', 'nline'], nline: ['tenframe', 'base10'], tenframe: ['nline'], area: ['array', 'cube', 'circle'], cube: ['net', 'area'], ratio: ['fbar', 'grid100', 'speed'], protractor: ['circle', 'area'] };
const tbMask = h => { if (TB.rev) return h; const d = document.createElement('div'); d.innerHTML = h; d.querySelectorAll('b').forEach(x => { if (!x.parentElement.closest('.frac') && !x.parentElement.closest('b')) { x.className = 'tbq'; x.innerHTML = '？'; } }); return d.innerHTML; };
function tbScroller(el) { for (let e = el && el.parentElement; e && e !== document.body; e = e.parentElement) { const o = getComputedStyle(e).overflowY; if ((o === 'auto' || o === 'scroll') && e.scrollHeight > e.clientHeight) return e; } return document.scrollingElement; }
let tbLogT = 0;
function tbLog() { if (!TB.k || !CUR || !CUR.id) return; ST.toolUse = ST.toolUse || {}; const u = ST.toolUse[CUR.id] = ST.toolUse[CUR.id] || {}; u[TB.k] = (u[TB.k] || 0) + 1; clearTimeout(tbLogT); tbLogT = setTimeout(save, 1500); }

/* ================= 🎒 數學工具箱 UI：推薦／全部分頁、分類、翻頁、六種顯示模式、教師設定 ================= */
const TBSET_DEF = { mode: 'side', names: 1, tips: 1, anim: 1, zoom: 1, force: 0, allTools: 0, custom: {}, pos: null };
let TBSET = (() => { try { return Object.assign({}, TBSET_DEF, JSON.parse(localStorage.getItem('mf_tbset') || '{}')); } catch (e) { return Object.assign({}, TBSET_DEF); } })();
const tbSaveSet = () => { try { localStorage.setItem('mf_tbset', JSON.stringify(TBSET)); } catch (e) { } };
const TB_MODES = [['side', '側邊固定式', '電腦版右側顯示工具箱，題目與操作區同時看得到（預設）'], ['bottom', '底部展開式', '工具橫排在畫面底部，操作空間更大'], ['drawer', '抽屜收合式', '點背包圖示展開／收合，畫面更清爽'], ['float', '浮動視窗式', '工具箱可以拖曳移動位置，適合平板'], ['full', '全螢幕工具式', '選了教具就用全螢幕大畫面操作'], ['custom', '自訂工具組', '只顯示老師為這個年級勾選的工具']];
const TB_CATS = [['all', '全部'], ['num', '數與運算'], ['frac', '分數小數'], ['geo', '圖形與空間'], ['meas', '測量'], ['stat', '統計']];
const TB_CAT = { nline: 'num', tenframe: 'num', base10: 'num', array: 'num', share: 'num', vboard: 'num', hboard: 'num', facblock: 'num', ftree: 'num', venn: 'num', rabbits: 'num', ratio: 'num', speed: 'num',
  fbar: 'frac', fpie: 'frac', farea: 'frac', fconv: 'frac', dec: 'frac', grid100: 'frac',
  protractor: 'geo', area: 'geo', cube: 'geo', net: 'geo', circle: 'geo', unroll: 'geo', scalemap: 'geo',
  ruler: 'meas', unit: 'meas', clock: 'meas', cup: 'meas', balance: 'meas', chart: 'stat' };
/* 單元常用工具（依年級＋單元自動切換） */
const TB_UNIT = [[/加|減/, [1, 2], ['nline', 'tenframe', 'base10']], [/乘/, [2, 3], ['array', 'hboard', 'share']], [/除/, [2, 3, 4], ['share', 'vboard', 'array']], [/角/, [3, 4, 5], ['protractor', 'area']],
  [/質因數/, [5, 6], ['ftree', 'hboard', 'facblock']], [/因數|倍數/, [5, 6], ['hboard', 'facblock', 'venn', 'rabbits']], [/分數.{0,2}除|分數除法/, [6], ['fbar', 'nline', 'fpie']], [/通分|異分母|擴分|約分/, [4, 5], ['fbar', 'fpie', 'fconv']], [/分數/, [3, 4, 5, 6], ['fbar', 'fpie', 'farea']], [/小數/, [3, 4, 5, 6], ['grid100', 'dec', 'vboard']],
  [/比|比值|基準量/, [6], ['ratio', 'fbar', 'grid100']], [/面積|周長/, [3, 4, 5], ['area', 'array']], [/體積|表面積/, [5, 6], ['cube', 'net']], [/時間|時刻/, [1, 2, 3, 4], ['clock', 'nline']], [/長度|公分/, [1, 2, 3], ['ruler', 'unit']], [/統計|平均|圖表/, [3, 4, 5, 6], ['chart', 'grid100']]];
/* 2D 手繪風工具圖示 */
const TB_IC = {
  nline: '<path d="M4 30h40" stroke="#8a6a4a" stroke-width="3"/><path d="M10 26v8M18 26v8M26 26v8M34 26v8M42 26v8" stroke="#8a6a4a" stroke-width="2"/><path d="M10 26q8-14 16 0" fill="none" stroke="#f08ab0" stroke-width="3"/><path d="M26 26q8-14 16 0" fill="none" stroke="#f08ab0" stroke-width="3"/>',
  tenframe: '<rect x="4" y="12" width="40" height="22" rx="3" fill="#fff" stroke="#c98b4e" stroke-width="2"/><path d="M12 12v22M20 12v22M28 12v22M36 12v22M4 23h40" stroke="#c98b4e" stroke-width="1.5"/>' + [8, 16, 24, 32, 40].map(x => `<circle cx="${x}" cy="17.5" r="3" fill="#ef6a6a"/>`).join('') + '<circle cx="8" cy="28.5" r="3" fill="#ef6a6a"/><circle cx="16" cy="28.5" r="3" fill="#ef6a6a"/>',
  base10: '<rect x="4" y="8" width="20" height="20" fill="#8fc8ee" stroke="#3a7ab0"/><path d="M8 8v20M12 8v20M16 8v20M20 8v20M4 12h20M4 16h20M4 20h20M4 24h20" stroke="#3a7ab0" stroke-width=".7"/><rect x="28" y="8" width="5" height="20" fill="#ffd36b" stroke="#b08a2a"/><rect x="35" y="8" width="5" height="20" fill="#ffd36b" stroke="#b08a2a"/><rect x="28" y="32" width="5" height="5" fill="#9ed27c" stroke="#5f8a4a"/><rect x="35" y="32" width="5" height="5" fill="#9ed27c" stroke="#5f8a4a"/>',
  array: [0, 1, 2].map(r => [0, 1, 2, 3].map(c => `<circle cx="${10 + c * 9.5}" cy="${13 + r * 11}" r="3.6" fill="#ef6a6a"/>`).join('')).join(''),
  share: '<path d="M6 26h12l-2 10H8z" fill="#e0a860" stroke="#9a6a30"/><path d="M30 26h12l-2 10h-8z" fill="#e0a860" stroke="#9a6a30"/><circle cx="12" cy="22" r="4" fill="#ef5a5a"/><circle cx="36" cy="22" r="4" fill="#ef5a5a"/><circle cx="24" cy="12" r="4" fill="#ef5a5a"/><path d="M24 17l-8 3M24 17l8 3" stroke="#9a6a30" stroke-dasharray="2 2"/>',
  vboard: '<rect x="6" y="5" width="36" height="38" rx="6" fill="#eaf3ff" stroke="#6a8ec8" stroke-width="2"/><path d="M12 14h8M16 10v8M28 14h8M12 26l6 6M18 26l-6 6M28 29h8M32 25v0" stroke="#e06a8a" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="25.5" r="1.5" fill="#e06a8a"/><circle cx="32" cy="32.5" r="1.5" fill="#e06a8a"/>',
  hboard: '<rect x="5" y="5" width="38" height="38" rx="4" fill="#fff" stroke="#c98b4e" stroke-width="2"/>' + [0, 1, 2, 3].map(r => [0, 1, 2, 3].map(c => `<rect x="${8 + c * 8.5}" y="${8 + r * 8.5}" width="7" height="7" rx="1.5" fill="${(r * 4 + c) % 3 === 2 ? '#ffd36b' : (r * 4 + c) % 2 ? '#f9c6da' : '#f3eee8'}"/>`).join('')).join(''),
  facblock: '<rect x="6" y="10" width="11" height="11" rx="2" fill="#f6a9c4" stroke="#c0567a"/><rect x="18.5" y="10" width="11" height="11" rx="2" fill="#8fc8ee" stroke="#3a7ab0"/><rect x="31" y="10" width="11" height="11" rx="2" fill="#ffd36b" stroke="#b08a2a"/><rect x="6" y="23" width="11" height="11" rx="2" fill="#9ed27c" stroke="#5f8a4a"/><rect x="18.5" y="23" width="11" height="11" rx="2" fill="#b49ae0" stroke="#7a5ab0"/><rect x="31" y="23" width="11" height="11" rx="2" fill="#f6a9c4" stroke="#c0567a"/>',
  ftree: '<path d="M24 14L14 28M24 14l10 14M14 30l-6 8M14 30l6 8" stroke="#7aa05a" stroke-width="2.5"/><circle cx="24" cy="11" r="6" fill="#ffd36b" stroke="#b08a2a"/><circle cx="14" cy="29" r="5" fill="#9ed27c" stroke="#5f8a4a"/><circle cx="34" cy="29" r="5" fill="#9ed27c" stroke="#5f8a4a"/><circle cx="8" cy="39" r="4" fill="#9ed27c" stroke="#5f8a4a"/><circle cx="20" cy="39" r="4" fill="#9ed27c" stroke="#5f8a4a"/>',
  venn: '<circle cx="18" cy="24" r="13" fill="#f6a9c4" fill-opacity=".7" stroke="#c0567a" stroke-width="2"/><circle cx="30" cy="24" r="13" fill="#8fc8ee" fill-opacity=".7" stroke="#3a7ab0" stroke-width="2"/>',
  rabbits: '<path d="M4 34h40" stroke="#8a6a4a" stroke-width="2.5"/><path d="M6 34q6-12 12 0q6-12 12 0q6-12 12 0" fill="none" stroke="#f08ab0" stroke-width="2.5"/><path d="M6 34q9 10 18 0q9 10 18 0" fill="none" stroke="#6ab0e0" stroke-width="2.5"/><text x="24" y="16" font-size="12" text-anchor="middle">⭐</text>',
  ratio: '<rect x="4" y="12" width="40" height="9" rx="2" fill="#f6a9c4"/><path d="M14 12v9M24 12v9" stroke="#fff" stroke-width="1.5"/><rect x="4" y="25" width="30" height="9" rx="2" fill="#8fc8ee"/><path d="M14 25v9M24 25v9" stroke="#fff" stroke-width="1.5"/><text x="40" y="34" font-size="9" fill="#5a4636" font-weight="900">:</text>',
  speed: '<path d="M6 34a18 18 0 0 1 36 0" fill="#d9f3cc" stroke="#5f8a4a" stroke-width="2.5"/><path d="M24 34l9-12" stroke="#e05a5a" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="34" r="3" fill="#5a4636"/><path d="M10 34h4M34 34h4M24 18v4" stroke="#5f8a4a" stroke-width="2"/>',
  fbar: '<rect x="4" y="10" width="40" height="11" rx="2" fill="#fff" stroke="#c0567a" stroke-width="1.5"/><rect x="4" y="10" width="30" height="11" rx="2" fill="#f6a9c4"/><path d="M14 10v11M24 10v11M34 10v11" stroke="#c0567a"/><rect x="4" y="26" width="40" height="11" rx="2" fill="#fff" stroke="#3a7ab0" stroke-width="1.5"/><rect x="4" y="26" width="20" height="11" fill="#8fc8ee"/><path d="M24 26v11" stroke="#3a7ab0"/>',
  fpie: '<circle cx="24" cy="24" r="17" fill="#fff" stroke="#c0567a" stroke-width="2"/><path d="M24 24V7a17 17 0 0 1 17 17z" fill="#f6a9c4"/><path d="M24 24h17a17 17 0 0 1-17 17z" fill="#ffd36b"/><path d="M24 24v17A17 17 0 0 1 7 24z" fill="#8fc8ee"/>',
  farea: '<rect x="6" y="6" width="36" height="36" fill="#fff" stroke="#8a7a6a"/><rect x="6" y="6" width="24" height="36" fill="#f9c6da"/><rect x="6" y="6" width="36" height="18" fill="#bfe0f7" fill-opacity=".8"/><rect x="6" y="6" width="24" height="18" fill="#b49ae0"/><path d="M18 6v36M30 6v36M6 24h36" stroke="#8a7a6a"/>',
  fconv: '<rect x="3" y="12" width="17" height="24" rx="4" fill="#fff" stroke="#c98b4e" stroke-width="2"/><text x="11.5" y="22" font-size="9" text-anchor="middle" font-weight="900" fill="#5a4636">3</text><path d="M7 24.5h9" stroke="#5a4636"/><text x="11.5" y="33" font-size="9" text-anchor="middle" font-weight="900" fill="#5a4636">4</text><path d="M22 20h6l-2-3M28 28h-6l2 3" stroke="#e06a8a" stroke-width="2" fill="none"/><rect x="30" y="16" width="16" height="16" rx="4" fill="#effae8" stroke="#5f8a4a" stroke-width="2"/><text x="38" y="27.5" font-size="7.5" text-anchor="middle" font-weight="900" fill="#3f6a35">.75</text>',
  dec: '<rect x="4" y="14" width="12" height="20" rx="3" fill="#fff" stroke="#6a8ec8" stroke-width="2"/><rect x="26" y="14" width="12" height="20" rx="3" fill="#fff" stroke="#6a8ec8" stroke-width="2"/><text x="10" y="29" font-size="13" text-anchor="middle" font-weight="900" fill="#3a5a90">1</text><circle cx="21" cy="31" r="2.5" fill="#e06a8a"/><text x="32" y="29" font-size="13" text-anchor="middle" font-weight="900" fill="#3a5a90">5</text><path d="M36 9h8l-3-3" stroke="#e0a830" stroke-width="2" fill="none"/>',
  grid100: '<rect x="5" y="5" width="38" height="38" fill="#fff" stroke="#c98b4e" stroke-width="1.5"/><rect x="5" y="5" width="38" height="15.2" fill="#ffb4cf"/><rect x="5" y="20.2" width="15.2" height="3.8" fill="#ffb4cf"/>' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => `<path d="M${5 + i * 3.8} 5v38M5 ${5 + i * 3.8}h38" stroke="#d9c8b0" stroke-width=".6"/>`).join(''),
  protractor: '<path d="M4 36a20 20 0 0 1 40 0z" fill="#eaf5ff" stroke="#6a8ec8" stroke-width="2"/><path d="M24 36L10 22" stroke="#e05a5a" stroke-width="2.5"/><path d="M24 36h18" stroke="#3a5a90" stroke-width="2"/>' + [0, 30, 60, 90, 120, 150, 180].map(a => { const r = a * Math.PI / 180; return `<path d="M${(24 + 17 * Math.cos(r)).toFixed(1)} ${(36 - 17 * Math.sin(r)).toFixed(1)}L${(24 + 20 * Math.cos(r)).toFixed(1)} ${(36 - 20 * Math.sin(r)).toFixed(1)}" stroke="#6a8ec8" stroke-width="1.5"/>`; }).join(''),
  area: '<rect x="5" y="9" width="38" height="30" fill="#fff" stroke="#c9b79c"/><rect x="5" y="9" width="23" height="16" fill="#9ed27c"/>' + [1, 2, 3, 4, 5].map(i => `<path d="M${5 + i * 7.6} 9v30" stroke="#c9b79c" stroke-width=".8"/>`).join('') + [1, 2, 3].map(i => `<path d="M5 ${9 + i * 7.5}h38" stroke="#c9b79c" stroke-width=".8"/>`).join(''),
  cube: '<path d="M8 16l10-6 10 6-10 6z" fill="#cfe8ff" stroke="#4f6f99"/><path d="M8 16v11l10 6V22z" fill="#8fc8ee" stroke="#4f6f99"/><path d="M28 16v11l-10 6V22z" fill="#6aaee0" stroke="#4f6f99"/><path d="M22 28l10-6 10 6-10 6z" fill="#ffe3a8" stroke="#b08a2a"/><path d="M22 28v9l10 6v-9z" fill="#ffd36b" stroke="#b08a2a"/><path d="M42 28v9l-10 6v-9z" fill="#f0b840" stroke="#b08a2a"/>',
  net: '<rect x="17" y="4" width="14" height="10" fill="#ffe3a8" stroke="#5a7aa0"/><rect x="17" y="14" width="14" height="10" fill="#cfe8ff" stroke="#5a7aa0"/><rect x="17" y="24" width="14" height="10" fill="#ffe3a8" stroke="#5a7aa0"/><rect x="17" y="34" width="14" height="10" fill="#cfe8ff" stroke="#5a7aa0"/><rect x="7" y="14" width="10" height="10" fill="#d9f3cc" stroke="#5a7aa0"/><rect x="31" y="14" width="10" height="10" fill="#d9f3cc" stroke="#5a7aa0"/>',
  circle: '<circle cx="24" cy="24" r="18" fill="#fff" stroke="#c98b4e" stroke-width="2"/>' + [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i * Math.PI / 4, b = (i + 1) * Math.PI / 4; return `<path d="M24 24L${(24 + 18 * Math.sin(a)).toFixed(1)} ${(24 - 18 * Math.cos(a)).toFixed(1)}A18 18 0 0 1 ${(24 + 18 * Math.sin(b)).toFixed(1)} ${(24 - 18 * Math.cos(b)).toFixed(1)}z" fill="${i % 2 ? '#8fc8ee' : '#f6a9c4'}" stroke="#fff"/>`; }).join(''),
  unroll: '<path d="M4 38h40" stroke="#8a7a6a" stroke-width="2"/><path d="M4 38h22" stroke="#f08ab0" stroke-width="4" stroke-linecap="round"/><circle cx="34" cy="27" r="11" fill="#fff3c4" stroke="#e0a830" stroke-width="2.5"/><path d="M23 27h22" stroke="#6ab0e0" stroke-width="2"/>',
  scalemap: '<path d="M4 10l13-4 14 4 13-4v32l-13 4-14-4-13 4z" fill="#e9f5df" stroke="#7aa05a" stroke-width="2"/><path d="M17 6v32M31 10v32" stroke="#7aa05a" stroke-width="1"/><path d="M10 30q8-14 16-6t12-10" fill="none" stroke="#e06a8a" stroke-width="2" stroke-dasharray="3 2"/><circle cx="38" cy="14" r="3" fill="#e05a5a"/>',
  ruler: '<rect x="3" y="18" width="42" height="13" rx="2" fill="#ffd36b" stroke="#b08a2a" stroke-width="1.5" transform="rotate(-18 24 24)"/>' + [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => `<path d="M${7 + i * 4.4} 18v${i % 2 ? 4 : 7}" stroke="#7a5a20" stroke-width="1" transform="rotate(-18 24 24)"/>`).join(''),
  unit: '<rect x="3" y="11" width="18" height="12" rx="3" fill="#9ed27c" stroke="#5f8a4a"/><text x="12" y="20.5" font-size="8" text-anchor="middle" font-weight="900" fill="#2f5a25">m</text><rect x="27" y="25" width="18" height="12" rx="3" fill="#b49ae0" stroke="#7a5ab0"/><text x="36" y="34.5" font-size="8" text-anchor="middle" font-weight="900" fill="#4a2a80">cm</text><path d="M22 17h8l-2-3M26 31h-8l2 3" stroke="#e06a8a" stroke-width="2" fill="none"/>',
  clock: '<circle cx="24" cy="24" r="18" fill="#fff" stroke="#e05a5a" stroke-width="3"/><path d="M24 24V13M24 24l7 4" stroke="#5a4636" stroke-width="2.5" stroke-linecap="round"/><circle cx="24" cy="24" r="2" fill="#5a4636"/><path d="M24 8v3M24 37v3M8 24h3M37 24h3" stroke="#5a4636" stroke-width="1.5"/>',
  cup: '<path d="M10 8h22v32a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3z" fill="#fff" stroke="#6a8aa8" stroke-width="2"/><path d="M10 24h22v16a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3z" fill="#9fd4f5"/><path d="M32 14h5a3 3 0 0 1 0 14h-5" fill="none" stroke="#6a8aa8" stroke-width="2"/><path d="M10 16h5M10 22h4M10 28h5M10 34h4" stroke="#e05a5a" stroke-width="1.5"/>',
  balance: '<path d="M24 10v28M14 42h20" stroke="#b08a2a" stroke-width="3" stroke-linecap="round"/><path d="M8 14h32" stroke="#b08a2a" stroke-width="3" stroke-linecap="round"/><path d="M8 14l-5 12h10zM40 14l-5 12h10z" fill="none" stroke="#b08a2a" stroke-width="1.5"/><path d="M2 26a6 3 0 0 0 12 0zM34 26a6 3 0 0 0 12 0z" fill="#ffd36b" stroke="#b08a2a"/><circle cx="24" cy="9" r="3" fill="#ffd36b" stroke="#b08a2a"/>',
  chart: '<path d="M6 6v36h36" stroke="#8a7a6a" stroke-width="2" fill="none"/><rect x="10" y="26" width="6" height="16" fill="#f6a9c4"/><rect x="19" y="16" width="6" height="26" fill="#8fc8ee"/><rect x="28" y="22" width="6" height="20" fill="#ffd36b"/><rect x="37" y="10" width="5" height="32" fill="#9ed27c"/>'
};
const tbIcon = k => `<svg viewBox="0 0 48 48" class="tbic" aria-hidden="true">${TB_IC[k] || `<text x="24" y="32" font-size="24" text-anchor="middle">${TOOLS[k].ic}</text>`}</svg>`;
const tbMob = () => window.innerWidth <= 900 || window.innerHeight > window.innerWidth;
function tbMode() { const m = TBSET.mode; return m === 'side' || m === 'full' || m === 'custom' ? (tbMob() ? 'drawer' : 'side') : m; }
function tbAllowed() { const A = TB.A || {}, g = A.grade || 4, cus = TBSET.custom[g]; if (TBSET.mode === 'custom' && cus && cus.length) return cus.filter(k => TOOLS[k]); return TBSET.allTools ? Object.keys(TOOLS) : (TB_GRADE[g] || TB_GRADE[4]); }
function tbRec() { const L = tbAllowed(), A = TB.A || {}, grp = ((typeof BANK_BY !== 'undefined' && CUR && BANK_BY[CUR.id]) || {}).group || A.unit || '', out = [], add = k => { if (k && L.includes(k) && !out.includes(k) && out.length < 6) out.push(k); };
  if (TBSET.mode === 'custom' && (TBSET.custom[A.grade] || []).length) return L.slice(0, 6);
  add(TB.sug); const u = TB_UNIT.find(([re, gs]) => re.test(grp) && gs.includes(A.grade)); if (u) u[2].forEach(add); (TB_REL[TB.sug] || []).forEach(add); if (out.length < 4) L.forEach(k => out.length < 4 && add(k)); return out; }
/* ---------- 操作區（題目中間） ---------- */
function tbBox(q, A) {
  document.querySelectorAll('body > #tbx').forEach(e => e.remove()); document.body.classList.remove('tbfullon');
  TB.q = null; const plain = !KINDS[q.kind] && ['num', 'multi', 'choice', 'tap'].includes(q.kind);   // 遊戲／操作型關卡也有工具箱，只是不自動打開教具
  TB.q = q; TB.plain = plain; TB.A = A; TB.list = tbAllowed(); TB.k = null; TB.S = null; TB.undo = []; TB.redo = []; TB.tip = false; TB.saved = {}; TB.used = false; TB.full = false; TB.tab = 'rec'; TB.cat = 'all'; TB.pg = 0;
  let sug = null; try { sug = tbSuggest(q, A, TB.list); } catch (e) { sug = null; } TB.sug = sug; const own = q.tool || (q.pic && !q.tbxWant) || !plain;
  if (sug && (!own || q.tbxWant)) tbOpen(sug, true); else if (q.tbxWant && TB.list.includes('vboard') && tbNums(q).length >= 2) tbOpen('vboard', true);
  return `<div class="tbx ${plain ? '' : 'tbquiet'} ${TB.k ? 'hasK' : ''}" id="tbx"><div class="tbbody" id="tbbody">${tbInner()}</div></div>`;
}
function tbOpen(k, silent) {
  if (TB.k && TB.S) TB.saved[TB.k] = { S: TB.S, undo: TB.undo, redo: TB.redo, rev: TB.rev };
  const sv = TB.saved[k]; TB.k = k; if (sv) { TB.S = sv.S; TB.undo = sv.undo; TB.redo = sv.redo; TB.rev = sv.rev; } else { try { TB.S = TOOLS[k].init(TB.q); } catch (e) { TB.S = TOOLS[k].init({ kind: 'num', text: '', ans: 0 }); } TB.undo = []; TB.redo = []; TB.rev = false; }
  TB.tip = false; TB.fb = ''; if (TBSET.mode === 'full' && !silent) TB.full = true;
  if (!silent) { tbLog(); tbRender(); tbDock(); }
}
function tbInner() {
  if (!TB.k) return `<div class="tbempty">${tbIcon('vboard').replace('tbic', 'tbic sm')}<span>${tbMob() ? '點下面的 🎒 背包' : '點右邊工具箱的教具'}，就能在這裡動手操作</span></div>`;
  const T = TOOLS[TB.k], b = (a, t, cls = '') => tbBtn(a, 0, t, cls);
  return `<div class="tbophd">${tbIcon(TB.k)}<b>${T.n}</b><span class="grow"></span>${b('undo', '↩ 上一步', TB.undo.length ? 'sm' : 'off sm')}${b('redo', '↪ 重做', TB.redo.length ? 'sm' : 'off sm')}${b('reset', '🧹 清除', 'sm')}${TBSET.tips ? b('tip', '💡 提示', TB.tip ? 'on sm' : 'sm') : ''}${b('chk', '✅ 確認', 'sm')}${TBSET.zoom ? b('full', TB.full ? '🔍 縮小' : '🔍 放大', 'sm') : ''}${b('close', '✕', 'sm')}</div>
    ${TB.tip && TBSET.tips ? `<div class="tbtip">💡 ${T.tip}</div>` : ''}<div class="tbread" id="tbread">${tbMask(T.read(TB.S))}</div><div class="tbfb ${TB.fb ? (TB.fb[0] === '✔' ? 'ok' : 'go') : ''}" id="tbfb">${TB.fb || ''}</div><div class="tbmain">${T.html(TB.S)}${mdMainSaveHtml()}</div>`;
}
function tbRender(fast) {
  const b = document.getElementById('tbbody'); if (!b) return;
  if (fast && TB.k) { const m = b.querySelector('.tbmain'), r = b.querySelector('.tbread'); if (m && r) { m.style.minHeight = m.offsetHeight + 'px'; r.style.minHeight = r.offsetHeight + 'px'; const sl = [...m.querySelectorAll('.tbscroll')].map(x => x.scrollLeft); m.innerHTML = TOOLS[TB.k].html(TB.S) + mdMainSaveHtml(); r.innerHTML = tbMask(TOOLS[TB.k].read(TB.S)); const fb = b.querySelector('.tbfb'); if (fb) { fb.innerHTML = TB.fb || ''; fb.className = 'tbfb ' + (TB.fb ? (TB.fb[0] === '✔' ? 'ok' : 'go') : ''); }
    b.querySelectorAll('[data-ta="undo"],[data-ta="redo"]').forEach(u => u.classList.toggle('off', !TB[u.dataset.ta].length)); m.querySelectorAll('.tbscroll').forEach((x, i) => { x.scrollLeft = sl[i] || 0; }); if (TB.k !== 'nline' && TOOLS[TB.k].after) TOOLS[TB.k].after(TB.S); return; } }
  const box = document.getElementById('tbx'), sc = tbScroller(box), y0 = box ? box.getBoundingClientRect().top : 0;
  if (TB.k && !TB.full) b.style.minHeight = Math.max(parseFloat(b.style.minHeight) || 0, b.offsetHeight) + 'px'; else b.style.minHeight = '';
  box.classList.toggle('tbfull', !!TB.full); box.classList.toggle('hasK', !!TB.k); document.body.classList.toggle('tbfullon', !!TB.full);
  if (TB.full && box.parentElement !== document.body) { const ph = document.createElement('div'); ph.id = 'tbxph'; box.before(ph); document.body.appendChild(box); }
  else if (!TB.full && box.parentElement === document.body) { const ph = document.getElementById('tbxph'); if (ph) ph.replaceWith(box); else box.remove(); }
  b.innerHTML = tbInner(); if (sc && box && !TB.full) { const d = box.getBoundingClientRect().top - y0; if (Math.abs(d) > 1) sc.scrollTop += d; }
  if (TB.k && TOOLS[TB.k].after) TOOLS[TB.k].after(TB.S);
}
function tbAct(a, v) {
  if (a === 'close') { if (TB.k) TB.saved[TB.k] = { S: TB.S, undo: TB.undo, redo: TB.redo, rev: TB.rev }; TB.k = null; TB.full = false; tbRender(); return tbDock(); }
  if (a === 'tip') { TB.tip = !TB.tip; return tbRender(); }
  if (a === 'chk') { const T = TOOLS[TB.k]; TB.fb = T.check ? T.check(TB.S, TB.q) : (TB.rev ? '看看上面的讀數和圖，想想它和題目有什麼關係，再把答案填進答案格' : '先動手操作看看，再按確認'); TB.used = TB.used || !!TB.rev; sfx(TB.fb[0] === '✔' ? 'ok' : 'tap'); tbLog(); return tbRender(true); }
  if (a === 'full') { TB.full = !TB.full; return tbRender(); }
  if (a === 'undo') { if (!TB.undo.length) return; TB.redo.push(JSON.stringify(TB.S)); TB.S = JSON.parse(TB.undo.pop()); sfx('tap'); return tbRender(); }
  if (a === 'redo') { if (!TB.redo.length) return; TB.undo.push(JSON.stringify(TB.S)); TB.S = JSON.parse(TB.redo.pop()); sfx('tap'); return tbRender(); }
  if (a === 'reset') { TB.undo.push(JSON.stringify(TB.S)); TB.redo = []; TB.S = TOOLS[TB.k].init(TB.q); tbLog(); return tbRender(); }
  TB.fb = ''; const snap = JSON.stringify(TB.S), r = TOOLS[TB.k].act(TB.S, a, v);
  if (r === false) { sfx('bad'); return; }
  if (r !== 'nosave') { TB.rev = true; TB.used = true; TB.undo.push(snap); TB.redo = []; if (TB.undo.length > 60) TB.undo.shift(); tbLog(); }
  sfx(r === 'nosave' && TB.S.msg ? 'bad' : 'tap'); tbRender(true); if (TB.k === 'nline') TOOLS.nline.after(TB.S);
}
function tbBind() {
  const box = document.getElementById('tbx'); if (!box) return;
  box.onclick = e => { const b = e.target.closest('[data-ta]'); if (!b || !box.contains(b)) return; const raw = b.dataset.tv, v = raw !== '' && !isNaN(+raw) && !/_/.test(raw) ? +raw : raw; tbAct(b.dataset.ta, v); };
  if (TB.k && TOOLS[TB.k].after) TOOLS[TB.k].after(TB.S);
}
/* ---------- 工具箱（側邊／底部抽屜／浮動） ---------- */
function tbDockSync(on) { const old = document.getElementById('tbdock'), task = document.querySelector('.task'); if (!on || !TB.q || !task) { if (old) old.remove(); if (task) { task.classList.remove('hasdock'); task.style.paddingBottom = ''; } document.body.classList.remove('tbfullon'); return; }
  TB.open = tbMode() === 'side' || tbMode() === 'bottom' || tbMode() === 'float' ? true : !!TB.open; tbDock(true); }
function tbPer() { const m = tbMode(); return m === 'float' ? 4 : 6; }
function tbDock(first) {
  const task = document.querySelector('.task'); if (!task || !TB.q) return; let d = document.getElementById('tbdock');
  if (!d) { d = document.createElement('div'); d.id = 'tbdock'; task.appendChild(d); d.onclick = tbDockClick; tbSwipe(d); }
  const m = tbMode(), per = tbPer(); task.classList.toggle('hasdock', m === 'side'); task.classList.toggle('dockshut', m === 'side' && !TB.open); document.body.classList.toggle('tbfullon', !!TB.full);
  const allCount = tbAllowed().length, totalCount = Object.keys(TOOLS).length, list = TB.tab === 'rec' ? tbRec() : tbAllowed().filter(k => TB.cat === 'all' || TB_CAT[k] === TB.cat), pages = Math.max(1, Math.ceil(list.length / per)); TB.pg = Math.min(TB.pg, pages - 1);
  const cards = list.slice(TB.pg * per, TB.pg * per + per).map(k => `<button class="tbcard2 ${TB.k === k ? 'on' : ''} ${k === TB.sug ? 'sug' : ''} ${TBSET.anim && k === TB.sug && !TB.used && TB.k !== k ? 'pulse' : ''}" data-dk="tool" data-v="${k}" title="${TOOLS[k].n}" aria-label="${TOOLS[k].n}" aria-pressed="${TB.k === k}">${tbIcon(k)}${TBSET.names ? `<span>${TOOLS[k].n}</span>` : ''}${TB.k === k ? '<i class="tbok">✔</i>' : ''}</button>`).join('');
  d.className = `tbdock m-${m} ${TB.open ? 'open' : 'shut'} ${first && TBSET.anim ? 'anim' : ''}`;
  if (m === 'float' && TBSET.pos) { d.style.left = TBSET.pos[0] + 'px'; d.style.top = TBSET.pos[1] + 'px'; } else { d.style.left = ''; d.style.top = ''; }
  d.innerHTML = `<div class="tbdh" ${m === 'float' ? 'data-drag="1"' : ''}><button class="tbbag" data-dk="toggle" aria-label="工具箱">${tbBagSvg()}</button><b>數學工具箱</b><span class="grow"></span><button class="tbdi" data-dk="set" aria-label="設定">⚙️</button><button class="tbdi tbcol" data-dk="toggle" aria-label="收合">${TB.open ? (m === 'side' ? '▸' : '▾') : '▴'}</button></div>
    <div class="tbdbody"><div class="tbsummary">${totalCount} 種數學工具 · Tab 選擇，Enter 操作</div><div class="tbdtabs"><button class="${TB.tab === 'rec' ? 'on' : ''}" data-dk="tab" data-v="rec">⭐ 推薦</button><button class="${TB.tab === 'all' ? 'on' : ''}" data-dk="tab" data-v="all" aria-label="全部工具，共 ${allCount} 種" title="目前年級與設定下可使用的工具總數">▦ 全部 <small class="tbcount">(${allCount})</small></button></div>
    ${TB.tab === 'all' ? `<div class="tbcats">${TB_CATS.filter(([c]) => c === 'all' || tbAllowed().some(k => TB_CAT[k] === c)).map(([c, n]) => `<button class="${TB.cat === c ? 'on' : ''}" data-dk="cat" data-v="${c}">${n}</button>`).join('')}</div>` : ''}
    <div class="tbgrid2">${cards || '<small>這一類沒有工具</small>'}</div>
    ${pages > 1 ? `<div class="tbpg"><button data-dk="pg" data-v="-1" ${TB.pg ? '' : 'disabled'}>◀</button><span>${TB.pg + 1} / ${pages}</span><button data-dk="pg" data-v="1" ${TB.pg < pages - 1 ? '' : 'disabled'}>▶</button></div>` : ''}</div>`;
  if (m === 'float') tbDrag(d);
  requestAnimationFrame(() => { const fixed = m !== 'side' && m !== 'float'; task.style.paddingBottom = fixed ? (d.offsetHeight + 14) + 'px' : ''; });
}
const tbBagSvg = () => `<svg viewBox="0 0 48 48" width="34" height="34"><path d="M16 14v-3a8 8 0 0 1 16 0v3" fill="none" stroke="#8a5a2b" stroke-width="3"/><rect x="7" y="14" width="34" height="28" rx="8" fill="#ffc94a" stroke="#b07a20" stroke-width="2.5"/><rect x="7" y="20" width="34" height="7" fill="#f0a830"/><rect x="20" y="22" width="8" height="8" rx="2" fill="#fff3c4" stroke="#b07a20" stroke-width="1.5"/><path d="M12 34h8M28 34h8" stroke="#b07a20" stroke-width="2" stroke-linecap="round"/></svg>`;
function tbDockClick(e) {
  const b = e.target.closest('[data-dk]'); if (!b) return; const a = b.dataset.dk, v = b.dataset.v; sfx('tap');
  if (a === 'toggle') { TB.open = !TB.open; return tbDock(TB.open); }
  if (a === 'set') return tbSettings();
  if (a === 'tab') { TB.tab = v; TB.pg = 0; return tbDock(); }
  if (a === 'cat') { TB.cat = v; TB.pg = 0; return tbDock(); }
  if (a === 'pg') { TB.pg += +v; return tbDock(); }
  if (a === 'tool') { if (TB.k === v && !TB.full) { return tbAct('close'); } tbOpen(v); if (tbMob() && tbMode() === 'drawer') { TB.open = false; tbDock(); } const x = document.getElementById('tbx'); if (x && !TB.full) x.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
}
function tbSwipe(d) { let x0 = null; d.addEventListener('pointerdown', e => { if (e.target.closest('.tbgrid2')) x0 = e.clientX; }); d.addEventListener('pointerup', e => { if (x0 == null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 50) { const per = tbPer(), n = (TB.tab === 'rec' ? tbRec() : tbAllowed().filter(k => TB.cat === 'all' || TB_CAT[k] === TB.cat)).length, pages = Math.ceil(n / per), p = TB.pg + (dx < 0 ? 1 : -1); if (p >= 0 && p < pages) { TB.pg = p; tbDock(); } } }); }
function tbDrag(d) { const h = d.querySelector('[data-drag]'); if (!h) return; let s = null;
  h.onpointerdown = e => { if (e.target.closest('button')) return; e.preventDefault(); const r = d.getBoundingClientRect(); s = { x: e.clientX - r.left, y: e.clientY - r.top }; h.setPointerCapture(e.pointerId); };
  h.onpointermove = e => { if (!s) return; const x = Math.max(0, Math.min(window.innerWidth - d.offsetWidth, e.clientX - s.x)), y = Math.max(0, Math.min(window.innerHeight - 50, e.clientY - s.y)); d.style.left = x + 'px'; d.style.top = y + 'px'; TBSET.pos = [Math.round(x), Math.round(y)]; };
  h.onpointerup = () => { if (s) tbSaveSet(); s = null; }; }
window.addEventListener('resize', () => { if (document.getElementById('tbdock')) tbDock(); });
/* ---------- 工具箱設定（顯示模式＋教師後台） ---------- */
let tbTeach = false;
function tbSettings() {
  const g = (TB.A || {}).grade || 4, tog = (k, t) => `<label class="tbsw"><span>${t}</span><input type="checkbox" data-sk="${k}" ${TBSET[k] ? 'checked' : ''}><i></i></label>`, a = 3 + Math.floor(Math.random() * 6), b2 = 4 + Math.floor(Math.random() * 5);
  const cus = TBSET.custom[g] || [];
  modal(`<h2>🎒 工具箱顯示方式設定</h2><div class="tbmodes">${TB_MODES.map(([k, n, d]) => `<button class="tbmode ${TBSET.mode === k ? 'on' : ''}" data-sm="${k}"><b>${n}</b><small>${d}</small>${TBSET.mode === k ? '<i>✔</i>' : ''}</button>`).join('')}</div>
    <p class="tbnote">手機和直立平板會自動改用「底部抽屜」，點 🎒 背包打開、點 ▾ 收合。</p>
    <h3>其他顯示設定</h3><div class="tbsws">${tog('names', '顯示工具名稱')}${tog('tips', '顯示操作提示（怎麼用）')}${tog('anim', '顯示操作動畫引導')}${tog('zoom', '允許全螢幕放大教具')}</div>
    <h3>👩‍🏫 老師設定</h3>${tbTeach ? `<div class="tbsws">${tog('force', '必須先用教具操作才能作答')}${tog('allTools', '開放所有年級的工具（預設隱藏不適用的工具）')}</div>
      <p class="tbnote">自訂工具組（${g} 年級）：勾選後，選「自訂工具組」模式時只顯示這些工具。</p><div class="tbcus">${(TBSET.allTools ? Object.keys(TOOLS) : Object.keys(TOOLS)).map(k => `<label class="${cus.includes(k) ? 'on' : ''}"><input type="checkbox" data-cus="${k}" ${cus.includes(k) ? 'checked' : ''}>${tbIcon(k)}<span>${TOOLS[k].n}</span></label>`).join('')}</div>`
      : `<div class="tbgate">請老師或家長回答：<b>${a} × ${b2} ＝</b> <input id="tbgate" inputmode="numeric" class="num"><button class="btn sm" id="tbgo" data-ans="${a * b2}">解鎖</button></div>`}`, 'tbset');
  const box = document.getElementById('mbox');
  box.querySelectorAll('[data-sm]').forEach(x => x.onclick = () => { TBSET.mode = x.dataset.sm; tbSaveSet(); sfx('tap'); TB.open = true; tbSettings(); tbDock(true); });
  box.querySelectorAll('[data-sk]').forEach(x => x.onchange = () => { TBSET[x.dataset.sk] = x.checked ? 1 : 0; tbSaveSet(); if (TB.q) { TB.list = tbAllowed(); tbRender(); tbDock(); } if (x.dataset.sk === 'allTools') tbSettings(); });
  box.querySelectorAll('[data-cus]').forEach(x => x.onchange = () => { const L = TBSET.custom[g] = (TBSET.custom[g] || []).filter(k => k !== x.dataset.cus); if (x.checked) L.push(x.dataset.cus); x.parentElement.classList.toggle('on', x.checked); tbSaveSet(); if (TB.q) tbDock(); });
  const go = document.getElementById('tbgo'); if (go) go.onclick = () => { if (document.getElementById('tbgate').value.trim() === go.dataset.ans) { tbTeach = true; sfx('ok'); tbSettings(); } else { sfx('bad'); document.getElementById('tbgate').value = ''; } };
}

/* ================= 🍰 分數魔法工坊（分數除法專屬工具）＋ 🎯 簡化問題板 ================= */
const fdG = (a, b) => b ? fdG(b, a % b) : Math.abs(a) || 1;
const fdRed = f => { const g = fdG(f.n, f.d); return { n: f.n / g, d: f.d / g }; };
const fdEq = (a, b) => a.n * b.d === b.n * a.d;
const fdShow = f => { const r = fdRed(f); return r.d === 1 ? String(r.n) : frc(r.n, r.d); };
const fdRaw = f => f.d === 1 ? String(f.n) : frc(f.n, f.d);
/* 解析題目裡的分數除法：3/4 ÷ 1/8、2_1/2 ÷ 3/4、3/4 ÷ 3 */
function tbFdiv(q) {
  const h = (q.text || '').replace(/<span class="mixn">(\d+)<span class="frac"><b>(\d+)<\/b><i>(\d+)<\/i><\/span><\/span>/g, ' $1_$2/$3 ').replace(/<span class="frac"><b>(\d+)<\/b><i>(\d+)<\/i><\/span>/g, ' $1/$2 ').replace(/<[^>]+>/g, ' ');
  const P = s => { let m = s.match(/^(\d+)_(\d+)\/(\d+)$/); if (m) return { n: +m[1] * +m[3] + +m[2], d: +m[3], mix: true }; m = s.match(/^(\d+)\/(\d+)$/); if (m) return { n: +m[1], d: +m[2] }; return { n: +s, d: 1 }; };
  const m = h.match(/(\d+_\d+\/\d+|\d+\/\d+|\d+)\s*÷\s*(\d+_\d+\/\d+|\d+\/\d+|\d+)/);
  if (m && (/\//.test(m[1]) || /\//.test(m[2]))) { const a = P(m[1]), b = P(m[2]); return { a: { n: a.n, d: a.d }, b: { n: b.n, d: b.d }, type: a.mix || b.mix ? 'mixed' : b.d === 1 ? 'whole' : b.n === 1 ? 'unit' : 'frac' }; }
  const grp = ((typeof BANK_BY !== 'undefined' && CUR && BANK_BY[CUR.id]) || {}).group || '';
  const F = tbFracs(q); if (/分數.{0,2}除|分數除法/.test(grp) && F.length) { const ws = h.match(/(\d+_\d+\/\d+|\d+\/\d+)/g) || []; return { a: F[0], b: F[1] || { n: (tbInts(q).find(v => v > 1 && v < 13) || 2), d: 1 }, type: ws.some(w => w.includes('_')) ? 'mixed' : 'word' }; }
  return null;
}
const FDIV_REC = { whole: ['fshare', 'fbar', 'recip'], unit: ['fcut', 'fnline', 'recip'], frac: ['fbar', 'farea', 'recip', 'fnline'], mixed: ['mixconv', 'fbar', 'recip'], word: ['ribbon', 'fbar', 'recip', 'fcut'] };
const fdInit = q => { const f = tbFdiv(q); if (f) return { a: Object.assign({}, f.a), b: Object.assign({}, f.b) }; const F = tbFracs(q); return { a: F[0] || { n: 3, d: 4 }, b: F[1] || { n: 1, d: 8 } }; };
/* 分數調整器：分子、分母各一組＋－ */
const tbFS = (k, f, lab) => `<span class="tbfs"><b>${lab}</b><span><button data-ta="${k}n" data-tv="-1">－</button><em>${f.n}</em><button data-ta="${k}n" data-tv="1">＋</button></span><i></i><span><button data-ta="${k}d" data-tv="-1">－</button><em>${f.d}</em><button data-ta="${k}d" data-tv="1">＋</button></span></span>`;
function tbFA(S, a, v) { const m = /^([ab])([nd])$/.exec(a); if (!m || !S[m[1]]) return null; const f = S[m[1]], nv = tbClamp(f[m[2]] + v, m[2] === 'd' ? 1 : 1, m[2] === 'd' ? 24 : 72); if (nv === f[m[2]]) return false; f[m[2]] = nv; return true; }
const fdPad = (slots, S) => `<div class="tbent">${slots.map(([k, lab]) => `<button class="tbentb ${S.ent === k ? 'on' : ''}" data-ta="ent" data-tv="${k}"><small>${lab}</small><b>${S.en[k] || '？'}</b></button>`).join('')}</div><div class="ldpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(d => `<button class="ldk" data-ta="key" data-tv="${d}">${d}</button>`).join('')}<button class="ldk wide" data-ta="key" data-tv="del">⌫</button></div>`;
const fdKey = (S, a, v) => { if (a === 'ent') { S.ent = v; return 'nosave'; } if (a === 'key') { let t = S.en[S.ent] || ''; t = v === 'del' ? t.slice(0, -1) : (t + v).replace(/^0+(?=\d)/, '').slice(0, 5); S.en[S.ent] = t; return 'nosave'; } return null; };
/* 一條一條的分數條（可超過 1） */
function fdBars(L, k, W, opt = {}) { const units = Math.max(1, Math.ceil(L - 1e-9)), cw = W / k; let s = '';
  for (let u = 0; u < units; u++) { let g = `<svg viewBox="0 0 ${W + 4} 40" width="${W + 4}" height="40">`;
    const fill = Math.max(0, Math.min(1, L - u)); g += `<rect x="2" y="4" width="${W}" height="30" fill="#fff" stroke="#c9a88a" stroke-width="1.5"/><rect x="2" y="4" width="${(W * fill).toFixed(1)}" height="30" fill="#f9c6da"/>`;
    for (let i = 0; i < k; i++) { const gi = u * k + i, mk = opt.marks ? opt.marks.indexOf(gi) : -1, col = opt.col ? opt.col(gi) : null; g += `<rect ${opt.tap ? `data-ta="${opt.tap}" data-tv="${gi}"` : ''} x="${2 + i * cw}" y="4" width="${cw}" height="30" fill="${col || (mk >= 0 ? '#ffd36b' : 'transparent')}" stroke="#c0567a" stroke-width="1" stroke-dasharray="${i ? '4 3' : ''}" style="${opt.tap ? 'cursor:pointer' : ''}"/>${mk >= 0 ? `<text x="${2 + i * cw + cw / 2}" y="25" font-size="${Math.min(14, cw * .6)}" text-anchor="middle" font-weight="900" fill="#7a4a10">${mk + 1}</text>` : ''}`; }
    s += `<div class="fdbar"><small>${u + 1}</small>${g}</svg></div>`; }
  return `<div class="tbscroll fdbars">${s}</div>`; }
Object.assign(TOOLS, {
  /* 分數切割器：自己決定切幾份，數出「包含幾個」 */
  fcut: { n: '分數切割器', ic: '✂️', tip: '先決定每一條要切成幾等份（切線要剛好對齊塗色的邊界），再點塗色部分的小塊，一塊一塊數。除數是幾分之一，就切成幾等份。',
    init(q) { const f = fdInit(q); return { a: f.a, b: f.b, k: f.a.d, marks: [], msg: '' }; },
    html(S) { const L = S.a.n / S.a.d; return `<div class="tbrow">${tbFS('a', S.a, '被除數')}<span class="tbop">÷</span>${tbFS('b', S.b, '除數')}</div>${fdBars(L, S.k, 280, { tap: 'mk', marks: S.marks })}<div class="tbrow">${tbStep('k', S.k, '每條切成幾等份')}${tbBtn('clr', 0, '清除標記', 'sm')}</div>`; },
    read(S) { const L = S.a.n / S.a.d, al = Math.abs(L * S.k - Math.round(L * S.k)) < 1e-9; if (S.msg) return '⚠️ ' + S.msg; if (!al) return `每條切成 ${S.k} 份時，塗色的邊界沒有剛好在切線上，換一種切法試試`;
      return S.marks.length ? `已經數了 <b>${S.marks.length}</b> 塊，每一塊是 ${frc(1, S.k)}` : `每條切成 ${S.k} 等份，每一塊是 ${frc(1, S.k)}。點塗色部分的小塊來數數看`; },
    act(S, a, v) { S.msg = ''; const r = tbFA(S, a, v); if (r !== null) { if (r) S.marks = []; return r ? undefined : false; }
      if (a === 'k') { const nv = tbClamp(S.k + v, 1, 24); if (nv === S.k) return false; S.k = nv; S.marks = []; return; } if (a === 'clr') { if (!S.marks.length) return false; S.marks = []; return; }
      if (a === 'mk') { const L = S.a.n / S.a.d; if ((v + 1) / S.k > L + 1e-9) { S.msg = '這一塊沒有完全塗色，不在被除數裡面'; return 'nosave'; } const i = S.marks.indexOf(v); if (i >= 0) S.marks.splice(i, 1); else S.marks.push(v); return; } return false; },
    check(S) { const L = S.a.n / S.a.d, tot = Math.round(L * S.k); if (S.b.d === 1) return '除數是整數，用「平均分配盒」把它平均分成幾份會更好算喔'; if (S.k % S.b.d) return `現在每一塊是 ${frc(1, S.k)}。除數的分母是 ${S.b.d}，試試把每條切成 ${S.b.d} 等份（或 ${S.b.d} 的倍數）`;
      if (Math.abs(L * S.k - tot) > 1e-9) return '切線還沒有對齊塗色的邊界，換一種切法'; if (S.marks.length < tot) return `塗色部分還有 ${tot - S.marks.length} 塊沒數到喔`;
      const per = S.b.n * S.k / S.b.d; return per === 1 ? `✔ 很好！每一塊剛好是 ${fdRaw(S.b)}，塗色部分你數了 ${S.marks.length} 塊。想一想：這代表被除數裡有幾個除數？` : `✔ 塗色部分你數了 ${S.marks.length} 塊。每 ${per} 塊合起來才是一個 ${fdRaw(S.b)}，把它們 ${per} 塊一組圈起來數數看`; } },
  /* 分數數線：自己設定格子和跳的距離 */
  fnline: { n: '分數數線', ic: '🐸', tip: '先把 0 到 1 分成幾格（每格是幾分之一），再設定每次跳幾格。每一跳都是「除數」那麼長，數一數跳幾下會到星星（被除數）。',
    init(q) { const f = fdInit(q); return { a: f.a, b: f.b, D: f.a.d, j: 1, n: 0 }; },
    html(S) { const L = S.a.n / S.a.d, hi = Math.max(1, Math.ceil(Math.max(L, S.n * S.j / S.D) + .001)), U = Math.min(300 / hi / S.D, 40), W = hi * S.D * U + 40, X = v => 20 + v * S.D * U;
      let g = `<svg viewBox="0 0 ${W} 110" width="${W}" height="110"><line x1="20" y1="70" x2="${X(hi)}" y2="70" stroke="#8a6a4a" stroke-width="2"/>`;
      for (let t = 0; t <= hi * S.D; t++) { const big = t % S.D === 0, x = 20 + t * U; g += `<line x1="${x}" y1="${big ? 60 : 64}" x2="${x}" y2="${big ? 80 : 76}" stroke="#8a6a4a" stroke-width="${big ? 2 : 1}"/>${big ? `<text x="${x}" y="98" font-size="13" font-weight="900" text-anchor="middle" fill="#5a4636">${t / S.D}</text>` : ''}`; }
      g += `<text x="${X(L)}" y="56" font-size="18" text-anchor="middle">⭐</text>`;
      for (let i = 0; i < S.n; i++) { const x0 = X(i * S.j / S.D), x1 = X((i + 1) * S.j / S.D); g += `<path d="M${x0} 68 Q${(x0 + x1) / 2} ${30} ${x1} 68" fill="none" stroke="#5fb36a" stroke-width="2.5"/><text x="${(x0 + x1) / 2}" y="40" font-size="11" text-anchor="middle" font-weight="900" fill="#3f8a45">${i + 1}</text>`; }
      g += `<text x="${X(S.n * S.j / S.D)}" y="${S.n ? 66 : 66}" font-size="16" text-anchor="middle">🐸</text></svg>`;
      return `<div class="tbrow">${tbFS('a', S.a, '目標（被除數）')}${tbFS('b', S.b, '除數')}</div><div class="tbscroll">${g}</div><div class="tbrow">${tbStep('D', S.D, '0～1 分成幾格')}${tbStep('j', S.j, '每次跳幾格')}</div><div class="tbrow">${tbBtn('jump', 1, '🐸 跳一下')}${tbBtn('jump', 0, '回到 0', 'sm')}</div>`; },
    read(S) { const pos = { n: S.n * S.j, d: S.D }, L = S.a; if (!S.n) return `每一格是 ${frc(1, S.D)}，每跳一次是 ${frc(S.j, S.D)}。⭐ 在 ${fdRaw(L)}`; const c = pos.n * L.d - L.n * pos.d;
      return c === 0 ? `⭐ 剛好跳到星星！一共跳了 <b>${S.n}</b> 下` : c < 0 ? `跳了 ${S.n} 下，到了 ${fdRaw(pos)}，還沒到⭐` : `跳過頭了！最後一下只要跳一部分就到⭐ — 那一部分是一跳的幾分之幾？`; },
    act(S, a, v) { const r = tbFA(S, a, v); if (r !== null) { if (r) S.n = 0; return r ? undefined : false; }
      if (a === 'D' || a === 'j') { const nv = tbClamp(S[a] + v, 1, 24); if (nv === S[a]) return false; S[a] = nv; S.n = 0; return; }
      if (a === 'jump') { if (!v) { if (!S.n) return false; S.n = 0; return; } if (S.n * S.j / S.D > S.a.n / S.a.d + 1e-9 || S.n >= 40) return false; S.n++; return; } return false; },
    check(S) { if (S.j * S.b.d !== S.b.n * S.D) return `現在每一跳是 ${frc(S.j, S.D)}，但除數是 ${fdRaw(S.b)}。調整「分成幾格」和「跳幾格」，讓一跳剛好等於除數`; if ((S.a.n * S.D) % S.a.d) return '⭐ 沒有剛好在刻度上，換一種分格（分母的倍數）試試';
      const c = S.n * S.j * S.a.d - S.a.n * S.D; return c < 0 ? '還沒跳到⭐，繼續跳！' : c === 0 ? `✔ 每一跳都是除數，跳了 ${S.n} 下剛好到⭐。這個次數和答案有什麼關係？` : `✔ 跳了 ${S.n} 下超過⭐。前面跳滿了 ${S.n - 1} 下，最後一下只跳了一部分，算算是一跳的幾分之幾`; } },
  /* 倒數翻轉卡 */
  recip: { n: '倒數翻轉卡', ic: '🔄', tip: '點「除數」那張卡把它翻過來（分子分母交換），÷ 就會變成 ×。再自己算分子乘分子、分母乘分母，最後約分。只翻除數，被除數不用翻！',
    init(q) { const f = fdInit(q); return { a: f.a, b: f.b, fl: false, en: { n: '', d: '' }, ent: 'n', R: null, msg: '' }; },
    html(S) { const card = (f, k, flip) => `<button class="fdcard ${flip ? 'fl' : ''} ${flip && Date.now() - (S.jf || 0) < 400 ? 'anim' : ''}" data-ta="flip" data-tv="${k}"><span>${flip ? fdRaw({ n: f.d, d: f.n }) : fdRaw(f)}</span><small>${k === 'a' ? '被除數' : flip ? '倒數' : '除數（點我翻轉）'}</small></button>`;
      let h = `<div class="tbrow">${tbFS('a', S.a, '被除數')}${tbFS('b', S.b, '除數')}</div><div class="fdcards">${card(S.a, 'a', false)}<b class="fdop">${S.fl ? '×' : '÷'}</b>${card(S.b, 'b', S.fl)}</div>`;
      if (S.fl && !S.R) h += `<div class="fdmul">${frc(`${S.a.n} × ${S.b.d}`, `${S.a.d} × ${S.b.n}`)} <b>＝</b> ${frc(S.en.n || '？', S.en.d || '？')}</div>${fdPad([['n', '分子乘起來'], ['d', '分母乘起來']], S)}<div class="tbrow">${tbBtn('done', 0, '✅ 算好了')}</div>`;
      if (S.R) h += `<div class="fdmul">＝ <span class="fdres">${fdRaw(S.R)}</span></div><div class="tbrow">${[2, 3, 5, 7].map(p => tbBtn('red', p, `分子分母 ÷${p}`, 'sm')).join('')}</div>`;
      return h; },
    read(S) { if (S.msg) return '⚠️ ' + S.msg; if (!S.fl) return '把「除數」翻成倒數，除法就可以變成乘法'; if (!S.R) return `除以 ${fdRaw(S.b)} 等於乘以 ${fdRaw({ n: S.b.d, d: S.b.n })}。分子乘分子、分母乘分母，算好按「算好了」`;
      return fdG(S.R.n, S.R.d) === 1 ? `✔ 已經是最簡分數了${S.R.n > S.R.d && S.R.d > 1 ? '，還可以化成帶分數喔' : ''}` : '還可以約分，想想分子分母可以同時被誰整除？'; },
    act(S, a, v) { S.msg = ''; const r = tbFA(S, a, v); if (r !== null) { if (r) { S.fl = false; S.R = null; S.en = { n: '', d: '' }; } return r ? undefined : false; }
      const k = fdKey(S, a, v); if (k) return k;
      if (a === 'flip') { if (v === 'a') { S.msg = '被除數不用翻喔！只要翻「除數」'; return 'nosave'; } if (S.R) return false; S.fl = !S.fl; S.jf = Date.now(); return; }
      if (a === 'done') { const n = +S.en.n, d = +S.en.d; if (!n || !d) { S.msg = '分子和分母都要填'; return 'nosave'; } if (n !== S.a.n * S.b.d) { S.msg = `分子再算一次：${S.a.n} × ${S.b.d}`; return 'nosave'; } if (d !== S.a.d * S.b.n) { S.msg = `分母再算一次：${S.a.d} × ${S.b.n}`; return 'nosave'; } S.R = { n, d }; return; }
      if (a === 'red') { if (!S.R) return false; if (S.R.n % v || S.R.d % v) { S.msg = `分子和分母不能同時被 ${v} 整除`; return 'nosave'; } S.R = { n: S.R.n / v, d: S.R.d / v }; return; } return false; },
    check(S) { return !S.fl ? '先把除數翻成倒數' : !S.R ? '把分子乘分子、分母乘分母算出來' : fdG(S.R.n, S.R.d) > 1 ? '算對了！還要約成最簡分數' : '✔ 翻轉、相乘、約分都完成了！把結果填進答案格吧'; } },
  /* 平均分配盒：分數 ÷ 整數 */
  fshare: { n: '平均分配盒', ic: '📦', tip: '把被除數的小塊一輪一輪平均分到盒子裡，每輪每盒放 1 塊。不夠分的時候，把每一塊再切小一點（每塊再切幾份），就可以繼續分。',
    init(q) { const f = fdInit(q); return { a: f.a, n: f.b.d === 1 ? tbClamp(f.b.n, 2, 9) : 3, c: 1, g: 0 }; },
    html(S) { const P = S.a.n * S.c, k = S.a.d * S.c, cols = ['#f6a9c4', '#8fc8ee', '#ffd36b', '#9ed27c', '#b49ae0', '#ffb07a', '#7fd3c8', '#e3a0e0', '#c8b48a'];
      const bars = fdBars(S.a.n / S.a.d, k, 280, { col: i => i < S.g * S.n ? cols[i % S.n] : null });
      const boxes = Array.from({ length: S.n }, (_, i) => `<div class="fdbox" style="border-color:${cols[i]}"><small>第 ${i + 1} 盒</small><div>${'<i style="background:' + cols[i] + '"></i>'.repeat(S.g)}</div><b>${S.g} 塊</b></div>`).join('');
      return `<div class="tbrow">${tbFS('a', S.a, '被除數')}${tbStep('n', S.n, '平均分成幾盒')}</div>${bars}<div class="fdboxes">${boxes}</div><div class="tbrow">${tbBtn('give', 0, '📦 分一輪（每盒 1 塊）')}${tbStep('c', S.c, '✂️ 每塊再切幾份')}</div>`; },
    read(S) { const P = S.a.n * S.c, k = S.a.d * S.c, left = P - S.g * S.n; if (!S.g) return `塗色部分有 ${P} 塊，每塊是 ${frc(1, k)}，要平均分給 ${S.n} 盒`; if (left === 0) return `✔ 分完了！每盒 <b>${S.g}</b> 塊，每塊是 ${frc(1, k)}`; return left < S.n ? `剩下 ${left} 塊，不夠每盒再分 1 塊 → 試試「每塊再切幾份」` : `已經分了 ${S.g} 輪，還剩 ${left} 塊`; },
    act(S, a, v) { const r = tbFA(S, a, v); if (r !== null) { if (r) S.g = 0; return r ? undefined : false; } if (a === 'n' || a === 'c') { const nv = tbClamp(S[a] + v, a === 'n' ? 2 : 1, a === 'n' ? 9 : 12); if (nv === S[a]) return false; S[a] = nv; S.g = 0; return; }
      if (a === 'give') { if (S.a.n * S.c - S.g * S.n < S.n) return false; S.g++; return; } return false; },
    check(S) { const left = S.a.n * S.c - S.g * S.n; return left ? (left < S.n ? '剩下的不夠每盒分 1 塊，把每塊再切小一點，重新分' : '還沒分完，繼續分一輪') : `✔ 每盒分到一樣多！每盒有幾塊？每一塊是多少？合起來就是每盒的量`; } },
  /* 帶分數轉換板 */
  mixconv: { n: '帶分數轉換板', ic: '🧁', tip: '點每一個整數「1」把它切開成小塊（1 ＝ 分母個小塊）。全部切開後，數一數一共有幾個小塊，就是假分數的分子。',
    init(q) { const f = fdInit(q), F = tbFracs(q).find(x => x.n > x.d) || (f.a.n > f.a.d ? f.a : { n: 7, d: 3 }); return { w: Math.floor(F.n / F.d), n: F.n % F.d, d: F.d, cut: [] }; },
    html(S) { const W = 200; let s = '';
      for (let i = 0; i < S.w; i++) { const c = S.cut.includes(i); s += `<button class="fdwhole ${c ? 'cut' : ''}" data-ta="cut" data-tv="${i}"><svg viewBox="0 0 ${W + 4} 34" width="${W + 4}" height="34"><rect x="2" y="2" width="${W}" height="30" rx="4" fill="#f9c6da" stroke="#c0567a" stroke-width="1.5"/>${c ? Array.from({ length: S.d - 1 }, (_, k) => `<line x1="${2 + (k + 1) * W / S.d}" y1="2" x2="${2 + (k + 1) * W / S.d}" y2="32" stroke="#c0567a" stroke-dasharray="4 3"/>`).join('') : `<text x="${W / 2 + 2}" y="23" font-size="16" font-weight="900" text-anchor="middle" fill="#8a2a5a">1</text>`}</svg></button>`; }
      s += `<div class="fdwhole part"><svg viewBox="0 0 ${W + 4} 34" width="${W + 4}" height="34"><rect x="2" y="2" width="${W}" height="30" rx="4" fill="#fff" stroke="#c0567a" stroke-width="1.5"/><rect x="2" y="2" width="${W * S.n / S.d}" height="30" fill="#f9c6da"/>${Array.from({ length: S.d - 1 }, (_, k) => `<line x1="${2 + (k + 1) * W / S.d}" y1="2" x2="${2 + (k + 1) * W / S.d}" y2="32" stroke="#c0567a" stroke-dasharray="4 3"/>`).join('')}</svg></div>`;
      return `<div class="fdmix"><span class="fdres">${S.w}${frc(S.n, S.d)}</span></div><div class="fdwholes">${s}</div><div class="tbrow">${tbStep('w', S.w, '整數')}${tbStep('n', S.n, '分子')}${tbStep('d', S.d, '分母')}${tbBtn('merge', 0, '全部合起來', 'sm')}</div>`; },
    read(S) { const c = S.cut.length; return c < S.w ? `還有 ${S.w - c} 個「1」沒有切開。每個 1 可以切成 ${S.d} 個 ${frc(1, S.d)}，點它切開` : `全部切開了！一共 <b>${S.w * S.d + S.n}</b> 個 ${frc(1, S.d)}`; },
    act(S, a, v) { if (a === 'cut') { if (S.cut.includes(v)) return false; S.cut.push(v); return; } if (a === 'merge') { if (!S.cut.length) return false; S.cut = []; return; }
      if (a === 'w' || a === 'n' || a === 'd') { const lim = { w: [0, 6], n: [0, S.d - 1], d: [2, 12] }[a], nv = tbClamp(S[a] + v, lim[0], lim[1]); if (nv === S[a]) return false; S[a] = nv; S.n = Math.min(S.n, S.d - 1); S.cut = []; return; } return false; },
    check(S) { return S.cut.length < S.w ? '先把每一個整數「1」都切開' : `✔ 帶分數變成假分數了！接著可以用「倒數翻轉卡」或「分數條」繼續算`; } },
  /* 生活應用板：裁切緞帶 */
  ribbon: { n: '生活應用板', ic: '🎀', tip: '緞帶全長是被除數，每一段要剪除數那麼長。按「剪一段」一段一段剪下來，數一數剪了幾段；最後不夠一段時，想想剩下的是一段的幾分之幾。',
    init(q) { const f = fdInit(q), t = (q.text || '').replace(/<[^>]+>/g, ''); return { a: f.a, b: f.b.d === 1 && f.b.n > 1 ? { n: 1, d: f.b.n } : f.b, c: 0, u: (t.match(/公尺|公分|公升|公斤|杯|盒/) || ['公尺'])[0] }; },
    html(S) { const L = S.a.n / S.a.d, p = S.b.n / S.b.d, sc = Math.min(110, 300 / Math.max(L, p)), W = L * sc + 30; let g = `<svg viewBox="0 0 ${W + 10 * S.c} 84" width="${W + 10 * S.c}" height="84">`;
      for (let i = 0; i < S.c; i++) g += `<rect x="${10 + i * (p * sc + 10)}" y="18" width="${p * sc}" height="22" rx="3" fill="#f08ab0" stroke="#c0567a"/><text x="${10 + i * (p * sc + 10) + p * sc / 2}" y="34" font-size="11" text-anchor="middle" fill="#fff" font-weight="900">${i + 1}</text>`;
      const rest = L - S.c * p, x0 = 10 + S.c * (p * sc + 10); if (rest > 1e-9) g += `<rect x="${x0}" y="18" width="${rest * sc}" height="22" rx="3" fill="#ffd0e0" stroke="#c0567a" stroke-dasharray="4 3"/>`;
      for (let u = 0; u <= Math.ceil(L); u++) g += `<line x1="${10 + u * sc}" y1="50" x2="${10 + u * sc}" y2="58" stroke="#8a7a6a"/><text x="${10 + u * sc}" y="72" font-size="11" text-anchor="middle" fill="#6a5a4a">${u}</text>`;
      g += `<line x1="10" y1="54" x2="${10 + Math.ceil(L) * sc}" y2="54" stroke="#8a7a6a"/></svg>`;
      return `<div class="tbrow">${tbFS('a', S.a, `緞帶全長（${S.u}）`)}${tbFS('b', S.b, `每段長`)}</div><div class="tbscroll">${g}</div><div class="tbrow">${tbBtn('cut', 1, '✂️ 剪一段')}${tbBtn('cut', 0, '接回去', 'sm')}</div>`; },
    read(S) { const rest = { n: S.a.n * S.b.d - S.c * S.b.n * S.a.d, d: S.a.d * S.b.d }, p = S.b; if (!S.c) return `每段要 ${fdRaw(p)} ${S.u}，按「剪一段」開始剪`; if (rest.n === 0) return `✔ 剛好剪完！一共剪了 <b>${S.c}</b> 段`; const enough = rest.n * p.d >= p.n * rest.d;
      return enough ? `剪了 ${S.c} 段，還剩 ${fdShow(rest)} ${S.u}` : `剪了 ${S.c} 段，剩下 ${fdShow(rest)} ${S.u}，不夠一段了 — 剩下的是一段的幾分之幾？`; },
    act(S, a, v) { const r = tbFA(S, a, v); if (r !== null) { if (r) S.c = 0; return r ? undefined : false; } if (a === 'cut') { if (!v) { if (!S.c) return false; S.c = 0; return; } if ((S.c + 1) * S.b.n * S.a.d > S.a.n * S.b.d) return false; S.c++; return; } return false; },
    check(S) { const restN = S.a.n * S.b.d - S.c * S.b.n * S.a.d; if (restN >= S.b.n * S.a.d) return '還可以再剪，繼續剪'; return restN === 0 ? `✔ 剛好剪完 ${S.c} 段！` : `✔ 剪了 ${S.c} 段整段，剩下一小段。答案是 ${S.c} 又「剩下的是一段的幾分之幾」`; } },
  /* 分數計算板：自己排算式，一步一步算 */
  fcalc: { n: '分數計算板', ic: '🧮', tip: '點下面的數字卡和運算符號排出算式，再按「開始算」。系統會把要先算的那一步亮起來（先算括號，再算乘除，最後加減），你算好填進去就能繼續。',
    init(q) { const F = tbFracs(q), I = tbInts(q).filter(v => v <= 99), cards = F.map(f => ({ n: f.n, d: f.d })).concat(I.filter(v => !F.some(f => f.n === v || f.d === v)).slice(0, 3).map(v => ({ n: v, d: 1 }))); return { cards: cards.slice(0, 6), tok: [], calc: false, en: { n: '', d: '' }, ent: 'n', msg: '', ok: 0 }; },
    _next(T) { let lo = 0, hi = T.length; const op = T.findIndex(t => t === '('); if (op >= 0) { let dep = 0, i = op; for (; i < T.length; i++) { if (T[i] === '(') { dep++; lo = i + 1; } if (T[i] === ')') { hi = i; break; } } }
      for (const ops of [['×', '÷'], ['+', '-']]) for (let i = lo + 1; i < hi; i += 2) if (ops.includes(T[i])) return i; return -1; },
    html(S) { const show = t => typeof t === 'string' ? `<b class="fdtk op">${{ '+': '＋', '-': '－', '×': '×', '÷': '÷', '(': '（', ')': '）' }[t]}</b>` : `<b class="fdtk">${fdRaw(t)}</b>`;
      const nx = S.calc ? TOOLS.fcalc._next(S.tok) : -1; let h = `<div class="fdexpr">${S.tok.map((t, i) => nx >= 0 && (i === nx || i === nx - 1 || i === nx + 1) ? `<span class="fdhl">${show(t)}</span>` : show(t)).join('') || '<small>點下面的卡片排出算式</small>'}</div>`;
      if (!S.calc) h += `<div class="tbrow tbchips">${S.cards.map((c, i) => `<button class="tbchip" data-ta="card" data-tv="${i}">${fdRaw(c)}</button>`).join('')}</div><div class="tbrow">${['+', '-', '×', '÷', '(', ')'].map(o => tbBtn('op', o, { '+': '＋', '-': '－', '×': '×', '÷': '÷', '(': '（', ')': '）' }[o], 'sm')).join('')}${tbBtn('bk', 0, '⌫', 'sm')}</div><div class="tbrow">${tbStep('nn', S.nn || 1, '自訂分子')}${tbStep('dd', S.dd || 2, '分母')}${tbBtn('add', 0, `＋ 卡片 ${frc(S.nn || 1, S.dd || 2)}`, 'sm')}</div><div class="tbrow">${tbBtn('go', 0, '▶ 開始算')}</div>`;
      else if (nx >= 0) h += `<p class="fdtip">先算亮起來的這一步，結果寫成分數（整數的分母寫 1）</p>${fdPad([['n', '分子'], ['d', '分母']], S)}<div class="tbrow">${tbBtn('done', 0, '✅ 這一步算好了')}${tbBtn('edit', 0, '✏️ 改算式', 'sm')}</div>`;
      else h += `<div class="tbrow">${tbBtn('edit', 0, '✏️ 重新排算式', 'sm')}</div>`;
      return h; },
    read(S) { if (S.msg) return '⚠️ ' + S.msg; if (!S.calc) return '排好算式後按「開始算」：先算括號，再算乘除，最後加減'; return TOOLS.fcalc._next(S.tok) < 0 ? `✔ 算完了！結果是 <b>${fdRaw(S.tok[0])}</b>${fdG(S.tok[0].n, S.tok[0].d) > 1 ? '（記得約分）' : ''}` : `已經算對 ${S.ok} 步，繼續算亮起來的那一步`; },
    act(S, a, v) { S.msg = ''; const k = fdKey(S, a, v); if (k) return k;
      if (a === 'card') { const L = S.tok[S.tok.length - 1]; if (L && (typeof L === 'object' || L === ')')) { S.msg = '數字後面要先放運算符號'; return 'nosave'; } S.tok.push(Object.assign({}, S.cards[v])); return; }
      if (a === 'op') { const L = S.tok[S.tok.length - 1]; if (v === '(') { if (L && (typeof L === 'object' || L === ')')) return false; } else if (v === ')') { if (!L || typeof L === 'string' && L !== ')') return false; } else if (!L || (typeof L === 'string' && L !== ')')) { S.msg = '運算符號要放在數字後面'; return 'nosave'; } S.tok.push(v); return; }
      if (a === 'bk') { if (!S.tok.length) return false; S.tok.pop(); return; }
      if (a === 'nn' || a === 'dd') { S[a] = tbClamp((S[a] || (a === 'nn' ? 1 : 2)) + v, 1, 99); return 'nosave'; } if (a === 'add') { if (S.cards.length >= 8) return false; S.cards.push({ n: S.nn || 1, d: S.dd || 2 }); return; }
      if (a === 'go') { const T = S.tok.filter(t => t !== '(' && t !== ')'), ok = T.length >= 3 && T.every((t, i) => (i % 2 === 0) === (typeof t === 'object')) && S.tok.filter(t => t === '(').length === S.tok.filter(t => t === ')').length; if (!ok) { S.msg = '算式還沒排好（數字和運算符號要一個接一個）'; return 'nosave'; } S.calc = true; S.en = { n: '', d: '' }; return; }
      if (a === 'edit') { S.calc = false; return; }
      if (a === 'done') { const i = TOOLS.fcalc._next(S.tok); if (i < 0) return false; const x = S.tok[i - 1], y = S.tok[i + 1], o = S.tok[i], n = +S.en.n, d = +S.en.d; if (!S.en.n || !d) { S.msg = '分子和分母都要填'; return 'nosave'; }
        const R = o === '+' ? { n: x.n * y.d + y.n * x.d, d: x.d * y.d } : o === '-' ? { n: x.n * y.d - y.n * x.d, d: x.d * y.d } : o === '×' ? { n: x.n * y.n, d: x.d * y.d } : { n: x.n * y.d, d: x.d * y.n };
        if (R.n < 0) { S.msg = '不夠減喔，檢查算式'; return 'nosave'; } if (n * R.d !== R.n * d) { S.msg = '這一步再算一次'; return 'nosave'; }
        S.tok.splice(i - 1, 3, { n, d }); for (let j = 0; j < S.tok.length - 2; j++) if (S.tok[j] === '(' && S.tok[j + 2] === ')') S.tok.splice(j, 3, S.tok[j + 1]); S.en = { n: '', d: '' }; S.ok++; return; } return false; },
    check(S) { return !S.calc ? '先排好算式，按「開始算」' : TOOLS.fcalc._next(S.tok) >= 0 ? '還有步驟沒算完' : '✔ 每一步都算完了！把結果約成最簡分數，再填進答案格'; } },
  /* 🎯 簡化問題板：找關鍵 → 簡化 → 畫圖示 → 列式解題 */
  simplify: { n: '簡化問題板', ic: '🎯', tip: '①找關鍵：點題目裡的數字收集已知條件。②簡化：把問題拆成第 1 步、第 2 步，選數字和運算符號。③畫圖示：看圖想想數量怎麼變。④列式解題：自己算出每一步的答案。',
    init(q) { const t = (q.text || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), nums = []; let m; const re = /(\d+(?:\.\d+)?)\s*([^\d\s，。、？！,.：:（）()]{0,2})/g; while ((m = re.exec(t)) && nums.length < 8) { let u = m[2] || ''; if (!/^(公斤|公克|公尺|公分|公里|公升|毫升|分鐘|小時|年前|年後)/.test(u)) u = u.slice(0, 1); const w = (t.slice(Math.max(0, m.index - 5), m.index).match(/([\u4e00-\u9fa5]{1,4})\s*$/) || [])[1] || ''; nums.push({ v: +m[1], u, w, on: false }); }
      const ask = (t.split(/[，。]/).filter(s => /幾|多少|\?|？/.test(s)).pop() || '').trim(); return { st: 1, nums, ask, askOn: false, steps: Array.from({ length: Math.max(2, Math.min(4, nums.length - 1)) }, () => ({ a: null, o: '', b: null })), sel: [0, 'a'], en: {}, ent: 's0', ok: [], msg: '' }; },
    _ic(n) { if (!n.w || typeof frLook !== 'function') return ''; const L = frLook(n.w); return L.img && SC_DIM[L.img] ? frIc(L, 26) + ' ' : ''; },
    _v(S, x) { return x == null ? null : x.r != null ? (S.ok[x.r] ? +S.en['s' + x.r] : null) : S.nums[x.i].v; },
    _lab(S, x) { return x == null ? '□' : x.r != null ? `第${x.r + 1}步的答案` : `${S.nums[x.i].v}${S.nums[x.i].u}`; },
    _calc(a, o, b) { if (a == null || b == null) return null; const r = o === '+' ? a + b : o === '-' ? a - b : o === '×' ? a * b : o === '÷' ? a / b : null; return r == null ? null : Math.round(r * 1e6) / 1e6; },
    html(S) { const T = TOOLS.simplify, nav = `<div class="spnav">${['找關鍵', '簡化', '畫圖示', '列式解題'].map((n, i) => `<button class="${S.st === i + 1 ? 'on' : ''}" data-ta="st" data-tv="${i + 1}"><i>${i + 1}</i>${n}</button>`).join('')}</div>`; let h = nav;
      if (S.st === 1) h += `<p class="fdtip">點題目給的每一個數字，收集到「已知」；再點「要找的」。</p><div class="tbrow tbchips">${S.nums.map((n, i) => `<button class="spchip ${n.on ? 'on' : ''}" data-ta="num" data-tv="${i}">${TOOLS.simplify._ic(n)}${n.v} ${n.u}${n.on ? ' ✔' : ''}</button>`).join('')}<button class="spchip ask ${S.askOn ? 'on' : ''}" data-ta="ask" data-tv="0">❓ 要找的${S.askOn ? ' ✔' : ''}</button></div>
        <div class="sptable"><div><b>已知</b>${S.nums.filter(n => n.on).map(n => `<span>${n.v} ${n.u}</span>`).join('') || '<small>還沒收集</small>'}</div><div><b>要找的</b>${S.askOn ? `<span>${S.ask || '題目問的'}</span>` : '<small>？</small>'}</div></div>`;
      if (S.st === 2) h += `<p class="fdtip">先點□，再點下面的數字卡；中間選運算符號。第 2 步可以用「第 1 步的答案」。</p>${S.steps.map((s, i) => `<div class="sprow"><i>${i + 1}</i>${['a', 'b'].map((k, j) => `${j ? `<span class="spops">${['+', '-', '×', '÷'].map(o => `<button class="${s.o === o ? 'on' : ''}" data-ta="op" data-tv="${i}_${o}">${{ '+': '＋', '-': '－', '×': '×', '÷': '÷' }[o]}</button>`).join('')}</span>` : ''}<button class="spslot ${S.sel[0] === i && S.sel[1] === k ? 'on' : ''}" data-ta="slot" data-tv="${i}_${k}">${T._lab(S, s[k])}</button>`).join('')}</div>`).join('')}
        <div class="tbrow tbchips">${S.nums.map((n, i) => `<button class="spchip" data-ta="pick" data-tv="n${i}">${TOOLS.simplify._ic(n)}${n.v} ${n.u}</button>`).join('')}${S.steps.map((s, i) => i < S.sel[0] ? `<button class="spchip res" data-ta="pick" data-tv="r${i}">第${i + 1}步的答案</button>` : '').join('')}</div><div class="tbrow">${S.steps.length < 6 ? tbBtn('more', 0, '＋ 再加一步', 'sm') : ''}${S.steps.length > 1 ? tbBtn('less', 0, '－ 少一步', 'sm') : ''}</div>`;
      if (S.st === 3) h += `<div class="spdraw">${S.steps.map((s, i) => { const a = T._v(S, s.a), b = T._v(S, s.b), res = S.ok[i] ? S.en['s' + i] : '？'; if (!s.o || s.a == null || s.b == null) return `<div class="spd"><i>${i + 1}</i><small>這一步還沒排好</small></div>`;
          const A = a == null ? '？' : a, B = b == null ? '？' : b, cnt = typeof b === 'number' ? Math.min(12, Math.max(1, Math.round(b))) : 4;
          const pic = s.o === '÷' ? `<div class="spbar">${A}</div><div class="spgroups">${Array.from({ length: cnt }, () => `<span>${res}</span>`).join('')}${typeof b === 'number' && b > 12 ? '<em>…</em>' : ''}</div><small>平均分成 ${B} 份，每份 ${res}</small>` : s.o === '×' ? `<div class="spgroups">${Array.from({ length: cnt }, () => `<span>${A}</span>`).join('')}${typeof b === 'number' && b > 12 ? '<em>…</em>' : ''}</div><div class="spbar">${res}</div><small>${B} 個 ${A} 合起來是 ${res}</small>` : s.o === '+' ? `<div class="spgroups"><span class="w">${A}</span><span class="w b">${B}</span></div><div class="spbar">${res}</div><small>合起來是 ${res}</small>` : `<div class="spbar">${A}</div><div class="spgroups"><span class="w">${res}</span><span class="w x">${B}</span></div><small>拿走 ${B}，剩下 ${res}</small>`;
          return `<div class="spd"><i>${i + 1}</i>${pic}</div>`; }).join('')}</div>`;
      if (S.st === 4) { h += S.steps.map((s, i) => `<div class="sprow eq"><i>${i + 1}</i><span>${T._lab(S, s.a).replace(/的答案/, '')} ${{ '+': '＋', '-': '－', '×': '×', '÷': '÷' }[s.o] || '○'} ${T._lab(S, s.b).replace(/的答案/, '')} ＝</span><button class="spslot ${S.ent === 's' + i ? 'on' : ''}" data-ta="ent" data-tv="s${i}">${S.en['s' + i] || '？'}</button>${S.ok[i] ? '<b class="spok">✔</b>' : ''}</div>`).join('') + `<div class="ldpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(d => `<button class="ldk" data-ta="key" data-tv="${d}">${d}</button>`).join('')}<button class="ldk" data-ta="key" data-tv=".">.</button><button class="ldk wide" data-ta="key" data-tv="del">⌫</button></div><div class="tbrow">${tbBtn('calc', 0, '✅ 檢查我的計算')}${S.ok.length === S.steps.length && S.ok.every(Boolean) ? tbBtn('fill', 0, '📝 把最後答案填到答案格') : ''}</div>`; }
      return h; },
    read(S) { if (S.msg) return '⚠️ ' + S.msg; const on = S.nums.filter(n => n.on).length;
      return S.st === 1 ? `已知條件收集了 ${on} / ${S.nums.length} 個${S.askOn ? '，也找到要問的了' : ''}` : S.st === 2 ? '把問題拆成連續的步驟：第 1 步先算什麼？第 2 步再算什麼？' : S.st === 3 ? '看圖想一想：數量是怎麼變的？每一步的答案會在列式解題算出來後出現' : `算對 ${S.ok.filter(Boolean).length} / ${S.steps.length} 步`; },
    act(S, a, v) { S.msg = ''; const T = TOOLS.simplify;
      if (a === 'st') { S.st = v; return 'nosave'; } if (a === 'num') { S.nums[v].on = !S.nums[v].on; return; } if (a === 'ask') { S.askOn = !S.askOn; return; }
      if (a === 'slot') { const [i, k] = String(v).split('_'); S.sel = [+i, k]; return 'nosave'; }
      if (a === 'op') { const [i, o] = String(v).split('_'); S.steps[+i].o = o; S.ok = []; return; }
      if (a === 'pick') { const [i, k] = S.sel, x = v[0] === 'n' ? { i: +v.slice(1) } : { r: +v.slice(1) }; if (x.r != null && x.r >= i) return false; S.steps[i][k] = x; S.ok = []; if (k === 'a') S.sel = [i, 'b']; else if (i + 1 < S.steps.length) S.sel = [i + 1, 'a']; return; }
      if (a === 'more') { if (S.steps.length >= 6) return false; S.steps.push({ a: null, o: '', b: null }); return; } if (a === 'less') { if (S.steps.length <= 1) return false; S.steps.pop(); S.ok = []; return; }
      if (a === 'ent') { S.ent = v; return 'nosave'; } if (a === 'key') { let t = S.en[S.ent] || ''; t = v === 'del' ? t.slice(0, -1) : v === '.' ? (t.includes('.') ? t : (t || '0') + '.') : (t + v).replace(/^0+(?=\d)/, '').slice(0, 8); S.en[S.ent] = t; const i = +S.ent.slice(1); S.ok[i] = false; return 'nosave'; }
      if (a === 'calc') { let bad = -1; S.steps.forEach((s, i) => { const r = T._calc(T._v(S, s.a), s.o, T._v(S, s.b)), mine = S.en['s' + i]; S.ok[i] = r != null && mine !== undefined && mine !== '' && Math.abs(+mine - r) < 1e-6; if (!S.ok[i] && bad < 0) bad = i; });
        if (bad >= 0) { const s = S.steps[bad]; S.msg = !s.o || s.a == null || s.b == null ? `第 ${bad + 1} 步的算式還沒排好（回到「簡化」）` : T._v(S, s.a) == null || T._v(S, s.b) == null ? `先把前面的步驟算對` : `第 ${bad + 1} 步再算一次`; return 'nosave'; } return; }
      if (a === 'fill') { const el = document.getElementById('a0'), last = S.en['s' + (S.steps.length - 1)]; if (!el || !last) { S.msg = '這一題的答案格不是一個數字，請自己填寫'; return 'nosave'; } el.value = last; el.dispatchEvent(new Event('input')); return 'nosave'; } return false; },
    check(S) { const on = S.nums.filter(n => n.on).length; if (on < S.nums.length || !S.askOn) return '① 先把題目給的數字和要找的都收集好'; if (S.steps.some(s => !s.o || s.a == null || s.b == null)) return '② 把每一步的算式排好（數字＋運算符號）'; if (!(S.ok.length === S.steps.length && S.ok.every(Boolean))) return '④ 每一步自己算出來，按「檢查我的計算」'; return '✔ 四個步驟都完成了！想想答案合不合理，再送出'; } }
});
Object.assign(TB_IC, {
  fcut: '<rect x="4" y="18" width="40" height="13" rx="2" fill="#fff" stroke="#c0567a" stroke-width="1.5"/><rect x="4" y="18" width="30" height="13" fill="#f9c6da"/><path d="M9 18v13M14 18v13M19 18v13M24 18v13M29 18v13M34 18v13M39 18v13" stroke="#c0567a" stroke-dasharray="2 2"/><circle cx="34" cy="9" r="3.5" fill="none" stroke="#5a4636" stroke-width="2"/><circle cx="40" cy="12" r="3.5" fill="none" stroke="#5a4636" stroke-width="2"/><path d="M30 16l7-6M36 16l-3-7" stroke="#5a4636" stroke-width="2"/>',
  fnline: '<path d="M4 34h40" stroke="#8a6a4a" stroke-width="2.5"/><path d="M4 30v8M44 30v8M14 32v4M24 32v4M34 32v4" stroke="#8a6a4a" stroke-width="2"/><path d="M4 32q5-12 10 0M14 32q5-12 10 0M24 32q5-12 10 0" fill="none" stroke="#5fb36a" stroke-width="2.5"/><text x="39" y="26" font-size="12" text-anchor="middle">⭐</text>',
  recip: '<rect x="4" y="10" width="17" height="28" rx="4" fill="#fff" stroke="#c98b4e" stroke-width="2"/><text x="12.5" y="21" font-size="9" text-anchor="middle" font-weight="900" fill="#5a4636">1</text><path d="M8 24h9" stroke="#5a4636"/><text x="12.5" y="34" font-size="9" text-anchor="middle" font-weight="900" fill="#5a4636">8</text><rect x="27" y="10" width="17" height="28" rx="4" fill="#ffe08a" stroke="#c98b4e" stroke-width="2"/><text x="35.5" y="21" font-size="9" text-anchor="middle" font-weight="900" fill="#5a4636">8</text><path d="M31 24h9" stroke="#5a4636"/><text x="35.5" y="34" font-size="9" text-anchor="middle" font-weight="900" fill="#5a4636">1</text><path d="M14 7q10-6 20 0" fill="none" stroke="#e06a8a" stroke-width="2"/><path d="M34 7l-3-3M34 7l-4 1" stroke="#e06a8a" stroke-width="2"/>',
  fshare: '<rect x="4" y="8" width="40" height="10" rx="2" fill="#f9c6da" stroke="#c0567a"/><path d="M14 8v10M24 8v10M34 8v10" stroke="#c0567a"/><path d="M5 26h11l-1 14H6z" fill="#e0a860" stroke="#9a6a30"/><path d="M19 26h11l-1 14h-9z" fill="#e0a860" stroke="#9a6a30"/><path d="M33 26h11l-1 14h-9z" fill="#e0a860" stroke="#9a6a30"/><rect x="8" y="30" width="5" height="4" fill="#f6a9c4"/><rect x="22" y="30" width="5" height="4" fill="#f6a9c4"/><rect x="36" y="30" width="5" height="4" fill="#f6a9c4"/>',
  mixconv: '<rect x="4" y="9" width="18" height="12" rx="2" fill="#f9c6da" stroke="#c0567a"/><text x="13" y="19" font-size="9" text-anchor="middle" font-weight="900" fill="#8a2a5a">1</text><rect x="26" y="9" width="18" height="12" rx="2" fill="#fff" stroke="#c0567a"/><rect x="26" y="9" width="6" height="12" fill="#f9c6da"/><path d="M24 26v6l-3-2M24 32l3-2" stroke="#e06a8a" stroke-width="2" fill="none"/><rect x="4" y="35" width="40" height="9" rx="2" fill="#f9c6da" stroke="#c0567a"/><path d="M10 35v9M16 35v9M22 35v9M28 35v9" stroke="#c0567a" stroke-dasharray="2 2"/>',
  ribbon: '<path d="M4 30q10-10 20 0t20 0" fill="none" stroke="#f08ab0" stroke-width="6" stroke-linecap="round"/><path d="M18 14l6 6 6-6-6-3z" fill="#f08ab0" stroke="#c0567a"/><circle cx="24" cy="17" r="2" fill="#c0567a"/><path d="M14 40l4-6M34 40l-4-6" stroke="#5a4636" stroke-width="2"/>',
  fcalc: '<rect x="7" y="4" width="34" height="40" rx="6" fill="#eaf3ff" stroke="#6a8ec8" stroke-width="2"/><rect x="11" y="8" width="26" height="9" rx="2" fill="#fff" stroke="#6a8ec8"/><text x="24" y="15.5" font-size="7" text-anchor="middle" font-weight="900" fill="#3a5a90">¾÷⅛</text>' + [0, 1, 2].map(r => [0, 1, 2].map(c => `<rect x="${11 + c * 9}" y="${21 + r * 7.5}" width="7" height="5.5" rx="1.5" fill="${c === 2 ? '#f6a9c4' : '#fff'}" stroke="#6a8ec8" stroke-width=".8"/>`).join('')).join(''),
  simplify: '<circle cx="24" cy="24" r="19" fill="#fff" stroke="#e05a5a" stroke-width="3"/><circle cx="24" cy="24" r="12" fill="#fff" stroke="#e05a5a" stroke-width="3"/><circle cx="24" cy="24" r="5" fill="#e05a5a"/><path d="M24 24L40 8" stroke="#8a5a2b" stroke-width="2.5"/><path d="M40 8l-1 6M40 8l-6 1" stroke="#8a5a2b" stroke-width="2.5"/>'
});
Object.assign(TB_CAT, { fcut: 'frac', fnline: 'frac', recip: 'frac', fshare: 'frac', mixconv: 'frac', ribbon: 'frac', fcalc: 'frac', simplify: 'num' });
Object.assign(TB_REL, { fcut: ['fnline', 'fbar', 'recip'], fnline: ['fcut', 'fbar'], recip: ['fbar', 'fcut'], fshare: ['fbar', 'recip'], mixconv: ['fbar', 'recip'], ribbon: ['fbar', 'recip'], fcalc: ['fbar', 'recip'], simplify: ['share', 'vboard', 'nline', 'ratio'] });
TB_GRADE[6] = ['fcut', 'fnline', 'recip', 'fshare', 'mixconv', 'ribbon', 'fcalc', 'simplify'].concat(TB_GRADE[6]);
TB_GRADE[5] = TB_GRADE[5].concat(['fshare', 'mixconv', 'fcalc', 'simplify']); [3, 4].forEach(g => TB_GRADE[g].push('simplify'));
TB_UNIT.unshift([/分數.{0,2}除|分數除法/, [6], ['fcut', 'fnline', 'recip', 'fbar']], [/四則|兩步驟|簡化|併式|解題/, [3, 4, 5, 6], ['simplify', 'share', 'vboard']]);
/* 推薦：分數除法依題型、多步驟應用題用簡化問題板 */
const tbFcalcQ = q => { const h = (q.text || '').replace(/<span class="frac">.*?<\/span>/g, ' F '), ops = (h.replace(/<[^>]+>/g, ' ').match(/[＋+－×÷]|\s-\s/g) || []).length; const grp = ((BANK_BY[CUR.id] || {}).group || ''); return /class="frac"/.test(q.text || '') && (ops >= 2 || (/四則/.test(grp) && tbFracs(q).length >= 2 && /[？?]|幾|多少/.test(h) && ops === 0)); };
const tbSuggest0 = tbSuggest;
tbSuggest = function (q, A, list) {
  const t = (q.text || '').replace(/<[^>]+>/g, ' '), grp = ((BANK_BY[CUR.id] || {}).group || '') + ((BANK_BY[CUR.id] || {}).title || ''), ns = tbNums(q);
  if (tbFcalcQ(q) && list.includes('fcalc')) return 'fcalc';
  const f = tbFdiv(q); if (f) { const r = FDIV_REC[f.type].find(k => list.includes(k)); if (r) return r; }
  if (list.includes('simplify') && !/class="frac"/.test(q.text || '') && ns.length >= 3 && /[？?]|幾|多少/.test(t) && !/算算看|用直式|[＝=]\s*[？?□]/.test(t) && (/再|又|每.*每|共.*每|每.*共|剩下.*每|裝.*裝/.test(t) || (/每|平分|分給|1\s*[張個份盒件]/.test(t) && /共|買|剩|用掉|付|參觀|賣出|工資|平分/.test(t)) || /四則|兩步驟|簡化|併式/.test(grp))) return 'simplify';
  return tbSuggest0(q, A, list);
};
const tbRec0 = tbRec;
tbRec = function () { const f = TB.q && tbFdiv(TB.q), L = tbAllowed(); if (TB.sug === 'fcalc') { const out = []; ['fcalc', 'fbar', 'recip', 'mixconv'].forEach(k => { if (L.includes(k)) out.push(k); }); return out; } if (f && !(TBSET.mode === 'custom' && (TBSET.custom[(TB.A || {}).grade] || []).length)) { const out = []; [TB.sug].concat(FDIV_REC[f.type], ['recip', 'fbar', 'fcut', 'fnline']).forEach(k => { if (k && L.includes(k) && !out.includes(k) && out.length < 4) out.push(k); }); if (out.length >= 2) return out; }
  if (TB.sug === 'simplify') { const out = []; ['simplify', 'share', 'ratio', 'nline', 'vboard', 'chart'].forEach(k => { if (L.includes(k) && out.length < 4) out.push(k); }); return out; } return tbRec0(); };

/* ================= 🌳 情境操作台：讀題 → 辨識物件 → 配置操作（題目寫什麼就出現什麼） ================= */
const SC_OBJ = [['蘋果', '🍎'], ['香蕉', '🍌'], ['橘子', '🍊'], ['柳丁', '🍊'], ['草莓', '🍓'], ['葡萄', '🍇'], ['西瓜', '🍉'], ['梨', '🍐'], ['桃子', '🍑'], ['檸檬', '🍋'], ['鳳梨', '🍍'], ['櫻桃', '🍒'], ['芒果', '🥭'], ['水果', '🍎'],
  ['糖果', '🍬'], ['巧克力', '🍫'], ['餅乾', '🍪'], ['蛋糕', '🍰'], ['布丁', '🍮'], ['麵包', '🍞'], ['饅頭', '🥟'], ['包子', '🥟'], ['水餃', '🥟'], ['蛋塔', '🥧'], ['披薩', '🍕'], ['冰淇淋', '🍦'], ['雞蛋', '🥚'], ['蛋', '🥚'], ['飯糰', '🍙'], ['棒棒糖', '🍭'], ['甜甜圈', '🍩'], ['章魚燒', '🍡'], ['湯圓', '🍡'],
  ['牛奶', '🥛'], ['果汁', '🧃'], ['飲料', '🧃'], ['汽水', '🥤'], ['茶', '🍵'],
  ['鉛筆', '✏️'], ['原子筆', '🖊️'], ['筆', '✏️'], ['橡皮擦', '🧽'], ['直尺', '📏'], ['書', '📚'], ['簿子', '📒'], ['筆記本', '📒'], ['卡片', '🃏'], ['貼紙', '⭐'], ['信', '✉️'], ['禮物', '🎁'], ['禮盒', '🎁'], ['氣球', '🎈'], ['彈珠', '🔵'], ['珠子', '🔴'], ['串珠', '🔴'], ['積木', '🧱'], ['拼圖', '🧩'], ['玩具', '🧸'], ['球', '⚽'], ['風箏', '🪁'],
  ['椅子', '🪑'], ['桌子', '🪑'], ['樹', '🌳'], ['花', '🌸'], ['玫瑰', '🌹'], ['向日葵', '🌻'], ['路燈', '💡'], ['燈', '💡'], ['旗子', '🚩'], ['國旗', '🚩'], ['垃圾桶', '🗑️'], ['電線桿', '🗼'], ['柱子', '🗼'], ['盆栽', '🪴'], ['樹苗', '🌱'],
  ['小鳥', '🐦'], ['鳥', '🐦'], ['魚', '🐟'], ['兔子', '🐰'], ['小貓', '🐱'], ['貓', '🐱'], ['小狗', '🐶'], ['狗', '🐶'], ['雞', '🐔'], ['鴨', '🦆'], ['青蛙', '🐸'], ['蝴蝶', '🦋'], ['蜜蜂', '🐝'], ['螞蟻', '🐜'], ['牛', '🐮'], ['羊', '🐑'], ['豬', '🐷'], ['馬', '🐴'],
  ['汽車', '🚗'], ['車', '🚗'], ['公車', '🚌'], ['腳踏車', '🚲'], ['火車', '🚆'], ['船', '⛵'], ['鬧鐘', '⏰'], ['鐘', '⏰'], ['硬幣', '🪙'], ['錢', '🪙'], ['元', '🪙'], ['米', '🍚'], ['紅豆', '🫘'], ['豆', '🫘'], ['葉子', '🍃'], ['橡實', '🌰'], ['栗子', '🌰'], ['松果', '🌰'],
  ['學生', '🧒'], ['同學', '🧒'], ['小朋友', '🧒'], ['人', '🧒'], ['位', '🧒'], ['張', '🃏'], ['顆', '🔴'], ['個', '🔵'], ['本', '📚'], ['枝', '✏️'], ['朵', '🌸'], ['棵', '🌳'], ['隻', '🐥'], ['條', '🎀'], ['杯', '🥛'], ['瓶', '🍶']];
const SC_BOX = [['盒', '📦'], ['箱', '📦'], ['袋', '🛍️'], ['包', '🛍️'], ['籃', '🧺'], ['盤', '🍽️'], ['碗', '🥣'], ['桌', '🪑'], ['組', '⭕'], ['隊', '⭕'], ['班', '🏫'], ['車', '🚌'], ['瓶', '🍶'], ['杯', '🥛'], ['人', '🧒'], ['位', '🧒'], ['同學', '🧒'], ['小朋友', '🧒']];
const SC_MODES = [['count', '數數'], ['add', '加法・合起來'], ['sub', '減法・拿走'], ['mul', '乘法・排排看'], ['div', '除法・平均分'], ['pack', '包含除・幾個裝一份'], ['gap', '間隔・種樹'], ['meet', '同時發生（公倍數）']];
function scParse(q) {
  const t = (q.text || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), ns = [], re = /(\d+(?:\.\d+)?)\s*(公尺|公分|公里|分鐘|小時|秒|[個顆本枝隻張朵棵輛位人名盒包袋箱籃盤碗瓶杯條塊片元組排層])?/g; let m;
  while ((m = re.exec(t))) ns.push({ v: +m[1], u: m[2] || '', at: m.index, end: m.index + m[0].length });
  const objIn = s => { for (const [k, e] of SC_OBJ) if (k.length > 1 && s.includes(k)) return [k, e]; for (const [k, e] of SC_OBJ) if (k.length === 1 && s.includes(k)) return [k, e]; return null; };
  let obj = null; for (const n of ns) { if (/公尺|公分|公里|分鐘|小時|秒/.test(n.u)) continue; const near = t.slice(n.end, n.end + 10); const o = objIn(near); if (o && !/^[盒包袋箱籃盤組排]$/.test(n.u)) { obj = o; break; } }
  obj = obj || objIn(t) || ['個', '🔵'];
  const box = (SC_BOX.find(([k]) => new RegExp(`\\d+\\s*${k}|每\\s*${k}|${k}子|分給.{0,4}${k}`).test(t)) || ['盒', '📦']);
  let mode = 'count';
  const gap = t.match(/每隔\s*(\d+(?:\.\d+)?)\s*(公尺|公分|公里|分鐘)?|間隔\s*(\d+(?:\.\d+)?)/), meet = /同時|一起.{0,6}(響|開|發車|出發|亮)|再.{0,4}一起|又.{0,4}同時/.test(t) && /每/.test(t);
  if (meet) mode = 'meet'; else if (gap || /種樹|植樹|兩端|兩頭/.test(t)) mode = 'gap';
  else if (/每\s*\d+\s*[個顆本枝隻張朵]?.{0,3}(裝|放|綁|排|做|分)\s*(成)?\s*(1|一)/.test(t) || /(\d+)\s*[個顆本枝隻張朵]\s*(裝|放|綁)\s*(1|一)/.test(t)) mode = 'pack';
  else if (/平分|平均分|分給|分成|每.{0,4}分到|平均.{0,3}裝/.test(t)) mode = 'div';
  else if (/每.{0,6}(有|裝|放|排|種).{0,22}(共|一共|全部|總共)|幾倍|\d\s*倍|×|排.{0,4}每排/.test(t)) mode = 'mul';
  else if (/剩|用掉|吃掉|拿走|送給|飛走|賣掉|少了|相差|比.{0,8}多|比.{0,8}少|－/.test(t)) mode = 'sub';
  else if (/共|合起來|一共|總共|又|再|＋/.test(t)) mode = 'add';
  const vals = ns.filter(n => !/公尺|公分|公里|分鐘|小時|秒|元/.test(n.u) || mode === 'gap' || mode === 'meet').map(n => n.v);
  return { t, ns, obj, box, mode, gap: gap ? +(gap[1] || gap[3]) : 0, unit: gap && gap[2] || (ns.find(n => /公尺|公分|公里/.test(n.u)) || {}).u || '', vals };
}
const scIcons = (n, e, opt = {}) => { let h = ''; for (let i = 0; i < n; i++) { const mk = opt.marks ? opt.marks.indexOf(i) : -1, gone = opt.gone && opt.gone.includes(i); h += `${i && i % 10 === 0 ? '<b class="scsep"></b>' : ''}<span class="scob ${mk >= 0 ? 'mk' : ''} ${gone ? 'gone' : ''}" ${opt.tap ? `data-ta="${opt.tap}" data-tv="${i}"` : ''}>${e}${mk >= 0 ? `<i>${mk + 1}</i>` : ''}</span>`; } return h; };
Object.assign(TOOLS, {
  scene: { n: '情境操作台', ic: '🌳', tip: '題目裡的東西都在這裡！依照題目動手操作：合起來、拿走、排排看、平均分、間隔放置……點一點東西可以標上號碼幫忙數。上面的「這一題是」可以換操作方式。',
    init(q, force) { const P = scParse(q); if (force) P.mode = force; const v = P.vals.filter(x => x > 0).map(x => Math.max(1, Math.round(x))), S = { mode: P.mode, e: P.obj[1], on: P.obj[0], be: P.box[1], bn: P.box[0], marks: [], gone: [], msg: '' };
      if (S.mode === 'add') { S.a = Math.min(v[0] || 3, 120); S.b = Math.min(v[1] || 2, 120); S.moved = 0; }
      if (S.mode === 'sub') { S.a = Math.min(Math.max(...v.slice(0, 2), 5), 150); }
      if (S.mode === 'mul') { S.r = 1; S.c = 1; }
      if (S.mode === 'div') { const big = Math.max(...v, 6); S.a = Math.min(big, 150); S.m = tbClamp(v.find(x => x !== big && x >= 2) || 3, 2, 12); S.put = Array(S.m).fill(0); }
      if (S.mode === 'pack') { const big = Math.max(...v, 6); S.a = Math.min(big, 150); S.g = tbClamp(v.find(x => x !== big && x >= 2) || 4, 2, 30); S.boxes = 0; }
      if (S.mode === 'count') { S.n = 0; }
      if (S.mode === 'gap') { const L = Math.max(...P.ns.filter(n => /公尺|公分|公里/.test(n.u) && n.v !== P.gap).map(n => n.v), 0) || 30; S.L = Math.min(L, 400); S.g = P.gap || 5; S.k = 1; S.at = []; S.ring = /圓形|一圈|周圍|圍成/.test(P.t); S.unit = P.unit || '公尺'; }
      if (S.mode === 'meet') { const ev = P.ns.filter(n => /分鐘|小時|秒|天/.test(n.u) || /每/.test(P.t.slice(Math.max(0, n.at - 3), n.at))).map(n => n.v).filter(x => x >= 2 && x <= 60); S.a = ev[0] || 6; S.b = ev[1] || 8; S.ja = 0; S.jb = 0; S.unit = (P.ns.find(n => /分鐘|小時|秒|天/.test(n.u)) || {}).u || '分鐘'; }
      return S; },
    html(S) { const modeSel = `<div class="tbrow scmode"><small>這一題是：</small>${SC_MODES.map(([k, n]) => `<button class="${S.mode === k ? 'on' : ''}" data-ta="mode" data-tv="${k}">${n}</button>`).join('')}</div><div class="tbrow scobj"><small>物件：</small>${[S.e, '🍎', '🍬', '🧱', '🌳', '🪑', '🔵', '🧒'].filter((x, i, a) => a.indexOf(x) === i).map(x => `<button class="${S.e === x ? 'on' : ''}" data-ta="emo" data-tv="${x}">${x}</button>`).join('')}</div>`;
      let h = '';
      if (S.mode === 'count') h = `<div class="scfield">${scIcons(S.n, S.e, { tap: 'mk', marks: S.marks }) || '<small>按下面的按鈕把東西放進來</small>'}</div><div class="tbrow">${tbBtn('n', 1, `＋1 ${S.e}`, 'sm')}${tbBtn('n', 5, '＋5', 'sm')}${tbBtn('n', 10, '＋10', 'sm')}${tbBtn('n', -1, '－1', 'sm')}${tbBtn('clr', 0, '清除號碼', 'sm')}</div>`;
      if (S.mode === 'add') h = `<div class="scrow2"><div class="scfield"><small>原來的</small>${scIcons(S.a, S.e)}</div><div class="scfield new"><small>加進來的（還有 ${S.b - S.moved} 個在外面）</small>${scIcons(S.moved, S.e)}</div></div><div class="scpile">${scIcons(S.b - S.moved, S.e)}</div><div class="tbrow">${tbBtn('mv', 1, '➡️ 放進來 1 個', 'sm')}${tbBtn('mv', 10, '➡️ 放進來 10 個', 'sm')}${tbBtn('mv', -1, '⬅️ 拿回 1 個', 'sm')}</div><div class="tbrow">${tbStep('a', S.a, '原來')}${tbStep('b', S.b, '加進來')}</div>`;
      if (S.mode === 'sub') h = `<div class="scfield">${scIcons(S.a, S.e, { tap: 'rm', gone: S.gone })}</div><p class="fdtip">點一下東西就把它拿走（再點一次放回來）</p><div class="tbrow">${tbStep('a', S.a, '原來有')}${tbBtn('rm10', 0, '一次拿走 10 個', 'sm')}${tbBtn('back', 0, '全部放回', 'sm')}</div>`;
      if (S.mode === 'mul') { let g = ''; for (let r = 0; r < S.r; r++) g += `<div class="scarr">${scIcons(S.c, S.e)}</div>`; h = `<div class="scfield col">${g}</div><div class="tbrow">${tbStep('r', S.r, `排數（${S.bn}數）`)}${tbStep('c', S.c, `每排幾個`)}</div>`; }
      if (S.mode === 'div') { const left = S.a - S.put.reduce((x, y) => x + y, 0); h = `<div class="scpile"><small>還沒分的（${left > 30 ? '很多' : left} 個）</small>${scIcons(left, S.e)}</div><div class="scboxes">${S.put.map((n, i) => `<button class="scbox" data-ta="drop" data-tv="${i}"><span class="be">${S.be}</span><small>第 ${i + 1} ${S.bn}</small><div>${scIcons(n, S.e)}</div></button>`).join('')}</div><div class="tbrow">${tbBtn('round', 0, '🔁 每個都放 1 個（分一輪）')}${tbStep('m', S.m, `幾${S.bn}`)}${tbStep('a', S.a, '全部')}</div>`; }
      if (S.mode === 'pack') { const left = S.a - S.boxes * S.g; h = `<div class="scpile"><small>還沒裝的</small>${scIcons(left, S.e)}</div><div class="scboxes">${Array.from({ length: S.boxes }, (_, i) => `<div class="scbox"><span class="be">${S.be}</span><small>${i + 1}</small><div>${scIcons(S.g, S.e)}</div></div>`).join('')}</div><div class="tbrow">${tbBtn('pk', 1, `${S.be} 裝一${S.bn}（${S.g} 個）`)}${tbBtn('pk', -1, '拆一' + S.bn, 'sm')}${tbStep('g', S.g, `每${S.bn}裝幾個`)}${tbStep('a', S.a, '全部')}</div>`; }
      if (S.mode === 'gap') { const W = 320, X = v => 16 + v / S.L * W; let g = `<svg viewBox="0 0 ${W + 32} 96" width="${W + 32}" height="96"><rect x="10" y="50" width="${W + 12}" height="18" rx="9" fill="#d9cbb8"/><line x1="16" y1="59" x2="${W + 16}" y2="59" stroke="#fff" stroke-width="2" stroke-dasharray="7 6"/>`;
          const tk = S.L / S.g <= 40 ? S.g : S.L / 10; for (let v = 0; v <= S.L + 1e-9; v += tk) g += `<line x1="${X(v)}" y1="70" x2="${X(v)}" y2="76" stroke="#8a7a6a"/><text x="${X(v)}" y="88" font-size="9" text-anchor="middle" fill="#6a5a4a">${Math.round(v * 100) / 100}</text>`;
          for (let v = 0; v <= S.L + 1e-9; v += S.g) g += `<rect data-ta="plant" data-tv="${Math.round(v * 1000) / 1000}" x="${X(v) - 8}" y="20" width="16" height="50" fill="transparent" style="cursor:pointer"/>`;
          S.at.forEach(v => { g += `<text x="${X(v)}" y="46" font-size="20" text-anchor="middle" style="pointer-events:none">${S.e}</text>`; });
          g += `<text x="12" y="16" font-size="10" fill="#8a6a4a">起點</text><text x="${W + 20}" y="16" font-size="10" text-anchor="end" fill="#8a6a4a">${S.ring ? '回到起點（圍成一圈）' : '終點'}</text></svg>`;
          h = `<div class="tbscroll">${g}</div><p class="fdtip">點路上的位置種下（再點一次拔掉）。每隔 ${S.g} ${S.unit} 才能種一個。</p><div class="tbrow">${tbStep('L', S.L, `全長（${S.unit}）`)}${tbStep('g', S.g, '每隔')}${tbBtn('ring', 0, S.ring ? '⭕ 圍成一圈' : '➖ 一條直線', 'sm')}${tbBtn('clrp', 0, '全部拔掉', 'sm')}</div>`; }
      if (S.mode === 'meet') { const T = Math.max(S.a * S.ja, S.b * S.jb, S.a * S.b > 120 ? 60 : S.a * S.b, 24), U = Math.min(14, 320 / T), W = T * U + 40, X = v => 20 + v * U, A = Array.from({ length: S.ja }, (_, i) => (i + 1) * S.a), B = Array.from({ length: S.jb }, (_, i) => (i + 1) * S.b);
          let g = `<svg viewBox="0 0 ${W} 120" width="${W}" height="120"><line x1="20" y1="60" x2="${X(T)}" y2="60" stroke="#8a7a6a" stroke-width="2"/>`;
          for (let v = 0; v <= T; v += T > 60 ? 10 : 5) g += `<line x1="${X(v)}" y1="56" x2="${X(v)}" y2="64" stroke="#8a7a6a"/><text x="${X(v)}" y="78" font-size="9" text-anchor="middle" fill="#6a5a4a">${v}</text>`;
          A.forEach(v => g += `<text x="${X(v)}" y="46" font-size="15" text-anchor="middle">${S.e === '🔵' ? '⏰' : S.e}</text>`); B.forEach(v => g += `<text x="${X(v)}" y="102" font-size="15" text-anchor="middle">🔔</text>`);
          A.filter(v => B.includes(v)).forEach(v => g += `<text x="${X(v)}" y="24" font-size="18" text-anchor="middle">⭐</text>`);
          h = `<div class="tbscroll">${g}</div><div class="tbrow">${tbBtn('ja', 1, `${S.e === '🔵' ? '⏰' : S.e} 第一個再響一次（+${S.a}）`)}${tbBtn('jb', 1, `🔔 第二個再響一次（+${S.b}）`)}</div><div class="tbrow">${tbStep('a', S.a, `第一個每幾${S.unit}`)}${tbStep('b', S.b, `第二個每幾${S.unit}`)}${tbBtn('zero', 0, '回到開始', 'sm')}</div>`; }
      return modeSel + h; },
    read(S) { if (S.msg) return '⚠️ ' + S.msg; const name = S.on.length > 1 ? S.on : '東西';
      switch (S.mode) {
        case 'count': return S.n ? `放了 ${S.n} 個${S.e}。點一點可以標號碼${S.marks.length ? `（已標 ${S.marks.length} 個）` : ''}` : '照題目的數量，把東西放進來';
        case 'add': return S.moved < S.b ? `把外面的${name}放進來，和原來的合在一起` : '全部合在一起了！數一數一共有幾個（十個十個數比較快）';
        case 'sub': return S.gone.length ? `拿走了 <b>${S.gone.length}</b> 個，數數看還剩幾個` : `原來有 ${S.a} 個。照題目拿走該拿走的數量`;
        case 'mul': return `排了 ${S.r} 排，每排 ${S.c} 個。照題目排好，再想想一共有幾個`;
        case 'div': { const left = S.a - S.put.reduce((x, y) => x + y, 0), mn = Math.min(...S.put); return left === 0 ? `分完了！每${S.bn}一樣多嗎？每${S.bn}有 <b>${mn}</b> 個` : left < S.m && S.put.every(x => x === mn) ? `每${S.bn}已經有 ${mn} 個，剩下 <b>${left}</b> 個不夠再每${S.bn}分 1 個 → 這就是餘數` : `每次每${S.bn}放 1 個，一輪一輪平均分`; }
        case 'pack': { const left = S.a - S.boxes * S.g; return left < S.g ? `裝了 <b>${S.boxes}</b> ${S.bn}${left ? `，剩下 <b>${left}</b> 個不夠裝一${S.bn}` : '，剛好裝完'}` : `每 ${S.g} 個裝一${S.bn}，已經裝了 ${S.boxes} ${S.bn}`; }
        case 'gap': return S.at.length ? `種了 <b>${S.at.length}</b> 個${S.e}。${S.ring ? '圍成一圈時，起點和終點是同一個位置喔' : '兩端有沒有種，題目怎麼說？'}` : `路長 ${S.L} ${S.unit}，每隔 ${S.g} ${S.unit} 種一個${S.e}。點路上的位置種種看`;
        case 'meet': { const A = Array.from({ length: S.ja }, (_, i) => (i + 1) * S.a), c = A.filter(v => v % S.b === 0 && v <= S.b * S.jb); return c.length ? `⭐ 第 <b>${c[0]}</b> ${S.unit}兩個一起響了！` : '讓兩個輪流往後響，看什麼時候會同時響（比較慢的那個先跳）'; }
      } return ''; },
    act(S, a, v) { S.msg = '';
      if (a === 'mode') { if (S.mode === v) return false; const f = TOOLS.scene.init(TB.q, v), e = S.e; Object.keys(S).forEach(k => delete S[k]); Object.assign(S, f, { e }); return; }
      if (a === 'emo') { S.e = v; return 'nosave'; }
      if (a === 'mk') { const i = S.marks.indexOf(v); if (i >= 0) S.marks.splice(i, 1); else S.marks.push(v); return; } if (a === 'clr') { if (!S.marks.length) return false; S.marks = []; return; }
      const step = (k, lo, hi) => { const nv = tbClamp(S[k] + v, lo, hi); if (nv === S[k]) return false; S[k] = nv; return true; };
      switch (S.mode) {
        case 'count': if (a === 'n') { if (!step('n', 0, 120)) return false; S.marks = S.marks.filter(i => i < S.n); return; } break;
        case 'add': if (a === 'mv') { const nv = tbClamp(S.moved + v, 0, S.b); if (nv === S.moved) return false; S.moved = nv; return; } if (a === 'a' || a === 'b') { if (!step(a, 0, 120)) return false; S.moved = Math.min(S.moved, S.b); return; } break;
        case 'sub': if (a === 'rm') { const i = S.gone.indexOf(v); if (i >= 0) S.gone.splice(i, 1); else S.gone.push(v); return; } if (a === 'rm10') { let k = 0; for (let i = S.a - 1; i >= 0 && k < 10; i--) if (!S.gone.includes(i)) { S.gone.push(i); k++; } return k ? undefined : false; } if (a === 'back') { if (!S.gone.length) return false; S.gone = []; return; } if (a === 'a') { if (!step('a', 1, 150)) return false; S.gone = S.gone.filter(i => i < S.a); return; } break;
        case 'mul': if (a === 'r' || a === 'c') return step(a, 1, a === 'r' ? 12 : 15) ? undefined : false; break;
        case 'div': { const used = () => S.put.reduce((x, y) => x + y, 0); if (a === 'drop') { if (used() >= S.a) { S.msg = '全部都分完了'; return 'nosave'; } S.put[v]++; return; } if (a === 'round') { if (S.a - used() < S.m) { S.msg = '剩下的不夠每個都再放 1 個了'; return 'nosave'; } S.put = S.put.map(x => x + 1); return; } if (a === 'm') { if (!step('m', 2, 12)) return false; S.put = Array(S.m).fill(0); return; } if (a === 'a') { if (!step('a', 2, 150)) return false; S.put = Array(S.m).fill(0); return; } break; }
        case 'pack': if (a === 'pk') { const nb = S.boxes + v; if (nb < 0 || nb * S.g > S.a) return false; S.boxes = nb; return; } if (a === 'g' || a === 'a') { if (!step(a, a === 'g' ? 2 : 2, a === 'g' ? 30 : 150)) return false; S.boxes = 0; return; } break;
        case 'gap': if (a === 'plant') { if (S.ring && Math.abs(v - S.L) < 1e-9) { S.msg = '圍成一圈時，終點就是起點，不能再種一個'; return 'nosave'; } const i = S.at.indexOf(v); if (i >= 0) S.at.splice(i, 1); else S.at.push(v); return; } if (a === 'L' || a === 'g') { if (!step(a, 1, a === 'L' ? 400 : 100)) return false; S.at = []; return; } if (a === 'ring') { S.ring = !S.ring; S.at = []; return; } if (a === 'clrp') { if (!S.at.length) return false; S.at = []; return; } break;
        case 'meet': if (a === 'ja' || a === 'jb') { if (S[a] * S[a === 'ja' ? 'a' : 'b'] >= 360) return false; S[a]++; return; } if (a === 'a' || a === 'b') { if (!step(a, 2, 60)) return false; S.ja = S.jb = 0; return; } if (a === 'zero') { if (!S.ja && !S.jb) return false; S.ja = S.jb = 0; return; } break;
      } return false; },
    check(S) { switch (S.mode) {
      case 'add': return S.moved < S.b ? '外面還有沒放進來的' : '✔ 都合在一起了！十個十個圈起來數，數出一共有幾個';
      case 'sub': return S.gone.length ? '✔ 拿走了，現在數一數剩下的（沒有變淡的）' : '先照題目拿走東西';
      case 'mul': return S.r === 1 && S.c === 1 ? '先照題目排出「幾排」和「每排幾個」' : `✔ 排好了！${S.r} 排、每排 ${S.c} 個，可以一排一排加，或用乘法算`;
      case 'div': { const left = S.a - S.put.reduce((x, y) => x + y, 0); return left >= S.m ? '還可以再分一輪' : S.put.some(x => x !== S.put[0]) ? '每一份要一樣多喔，再檢查' : `✔ 平均分好了！每${S.bn}一樣多${left ? `，還剩 ${left} 個（餘數）` : ''}`; }
      case 'pack': { const left = S.a - S.boxes * S.g; return left >= S.g ? '還可以再裝' : `✔ 裝好了！數一數裝了幾${S.bn}${left ? '，剩下的是餘數' : ''}`; }
      case 'gap': { if (!S.at.length) return '點路上的位置把東西種下去'; const pos = S.at.slice().sort((x, y) => x - y), ok = pos.every((p, i) => !i || Math.abs(p - pos[i - 1] - S.g) < 1e-9); return ok ? `✔ 每個都間隔 ${S.g} ${S.unit}！再看看題目：起點和終點要不要種？` : `有些地方間隔不是 ${S.g} ${S.unit}，中間有空位或擠在一起`; }
      case 'meet': { const A = Array.from({ length: S.ja }, (_, i) => (i + 1) * S.a), c = A.filter(v => v % S.b === 0 && v <= S.b * S.jb); return c.length ? `✔ 找到同時響的時間了！它是 ${S.a} 和 ${S.b} 的公倍數` : '繼續讓兩個往後響'; }
      default: return S.n ? '✔ 數數看：點一點每個東西標上號碼' : '先放東西進來'; } } }
});
TB_IC.scene = '<path d="M4 40h40" stroke="#8a6a4a" stroke-width="2.5"/><circle cx="14" cy="18" r="9" fill="#9ed27c" stroke="#5f8a4a" stroke-width="1.5"/><rect x="12.5" y="26" width="3" height="14" fill="#a07040"/><circle cx="34" cy="31" r="5" fill="#ef5a5a"/><path d="M34 26q2-4 5-4" stroke="#5f8a4a" stroke-width="1.5" fill="none"/><rect x="24" y="33" width="5" height="7" fill="#c98b4e"/><path d="M22 33h9" stroke="#8a5a2b" stroke-width="2"/>';
TB_CAT.scene = 'num'; TB_REL.scene = ['nline', 'vboard', 'share', 'array'];
[1, 2, 3, 4, 5, 6].forEach(g => { if (!TB_GRADE[g].includes('scene')) TB_GRADE[g].unshift('scene'); });
/* 推薦：題目有具體物件或情境（間隔、同時發生）就先用情境操作台，同時保留數學教具 */
const tbSuggest1 = tbSuggest;
tbSuggest = function (q, A, list) {
  const r = tbSuggest1(q, A, list); if (!list.includes('scene') || ['fcalc', 'fcut', 'fnline', 'fshare', 'mixconv', 'ribbon', 'recip', 'fbar', 'farea', 'fpie', 'protractor', 'clock', 'speed', 'scalemap', 'unroll', 'circle', 'net', 'cube', 'area', 'chart', 'ftree', 'venn', 'grid100', 'dec', 'fconv'].includes(r)) return r;
  const t = (q.text || '').replace(/<[^>]+>/g, ' '); if (/算算看|用直式|[＝=]\s*[？?□（(]|求.{0,6}(公倍數|公因數)/.test(t)) return r;
  const P = scParse(q); if (P.mode === 'gap' || P.mode === 'meet') return 'scene';
  if (r === 'simplify') return r;
  const big = Math.max(0, ...P.vals); if (A.grade <= 4 && P.mode !== 'count' && P.vals.length >= 2 && P.obj[0].length > 1 && big <= 150 && /[？?]|幾|多少/.test(t)) return 'scene';
  return r;
};
const tbRec1 = tbRec;
tbRec = function () { if (TB.sug !== 'scene') return tbRec1(); const P = scParse(TB.q), L = tbAllowed(), add = { add: ['nline', 'base10', 'tenframe'], sub: ['nline', 'base10'], mul: ['array', 'vboard'], div: ['share', 'vboard'], pack: ['share', 'vboard'], gap: ['ruler', 'nline'], meet: ['rabbits', 'hboard', 'clock'], count: ['tenframe', 'base10'] }[P.mode] || [], out = ['scene'];
  add.concat(['simplify', 'vboard']).forEach(k => { if (L.includes(k) && !out.includes(k) && out.length < 4) out.push(k); }); return out; };

/* ================= 🧰 工具箱 V1.0：青蛙跳荷葉、狐狸魔法機（概數）、刺蝟天平（未知數）、同乘同除器、短除法板、四則運算板升級、12 大類、鍵盤操作、學生模式 ================= */
/* ---------- 精確分數運算與算式解析（分數用整數分子分母，不用小數近似） ---------- */
const Q = { g: (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; },
  mk(n, d = 1) { if (d < 0) { n = -n; d = -d; } const g = Q.g(n, d); return { n: n / g, d: d / g }; },
  of(s) { s = String(s).trim(); let m; if ((m = s.match(/^(-?\d+)_(\d+)\/(\d+)$/))) return Q.mk(+m[1] * +m[3] + (m[1][0] === '-' ? -1 : 1) * +m[2], +m[3]); if ((m = s.match(/^(-?\d+)\/(\d+)$/))) return Q.mk(+m[1], +m[2]); if ((m = s.match(/^(-?)(\d*)\.(\d+)$/))) { const d = 10 ** m[3].length; return Q.mk((m[1] ? -1 : 1) * (+(m[2] || 0) * d + +m[3]), d); } if (/^-?\d+$/.test(s)) return Q.mk(+s, 1); return null; },
  add: (a, b) => Q.mk(a.n * b.d + b.n * a.d, a.d * b.d), sub: (a, b) => Q.mk(a.n * b.d - b.n * a.d, a.d * b.d), mul: (a, b) => Q.mk(a.n * b.n, a.d * b.d), div: (a, b) => b.n ? Q.mk(a.n * b.d, a.d * b.n) : null,
  eq: (a, b) => a && b && a.n * b.d === b.n * a.d,
  str(a, dec) { if (!a) return '?'; if (a.d === 1) return String(a.n); if (dec && (() => { let d = a.d; while (d % 2 === 0) d /= 2; while (d % 5 === 0) d /= 5; return d === 1; })()) { let p = 1; while (p % a.d) p *= 10; a = { n: a.n * p / a.d, d: p }; const s = String(Math.abs(a.n)).padStart(String(a.d).length, '0'), k = String(a.d).length - 1; return (a.n < 0 ? '-' : '') + (s.slice(0, -k) || '0') + '.' + s.slice(-k); } return (a.n < 0 ? '－' : '') + frc(Math.abs(a.n), a.d); } };
/* 算式字串 → 記號 */
function qTok(s) { const h = String(s).replace(/<span class="mixn">(\d+)<span class="frac"><b>(\d+)<\/b><i>(\d+)<\/i><\/span><\/span>/g, ' $1_$2/$3 ').replace(/<span class="frac"><b>(\d+)<\/b><i>(\d+)<\/i><\/span>/g, ' $1/$2 ').replace(/<[^>]+>/g, ' ')
    .replace(/([^\d.\/_xX\s+＋－−\-×*÷（）()＝=])/g, ' $1 ').replace(/[（(]/g, ' ( ').replace(/[）)]/g, ' ) ').replace(/[＋+]/g, ' + ').replace(/[－−]/g, ' - ').replace(/[×*]/g, ' × ').replace(/÷/g, ' ÷ ').replace(/[＝=]/g, ' = ');
  return h.split(/\s+/).filter(Boolean); }
/* 從題目找出一段完整算式（給四則運算板自動帶入） */
function qExpr(q) { const T = qTok(q.text || ''), out = []; let best = [];
  for (let i = 0; i < T.length; i++) { const t = T[i], isN = Q.of(t) !== null, isO = ['+', '-', '×', '÷', '(', ')'].includes(t); if (isN || isO) out.push(t); else { if (out.length > best.length) best = out.slice(); out.length = 0; } }
  if (out.length > best.length) best = out; while (best.length && !Q.of(best[best.length - 1]) && best[best.length - 1] !== ')') best.pop(); while (best.length && ['+', '-', '×', '÷', ')'].includes(best[0])) best.shift();
  const nums = best.filter(t => Q.of(t)).length; return nums >= 2 ? best : null; }
/* 線性式解析：回傳 {a,b}（a·x＋b），非線性回傳 null */
function qLin(s) { const T = qTok(s).map(t => t === 'x' || t === '×x' ? 'x' : t); let i = 0;
  const L = (a, b) => ({ a, b }), Z = Q.mk(0), num = v => L(Z, v);
  function P() { const t = T[i]; if (t === '(') { i++; const v = E(); i++; return v; } if (t === 'x' || t === 'X') { i++; return L(Q.mk(1), Z); } if (t === '-') { i++; const v = P(); return v && L(Q.sub(Z, v.a), Q.sub(Z, v.b)); } const q = Q.of(t); i++; return q ? num(q) : null; }
  function M() { let v = P(); while (v && (T[i] === '×' || T[i] === '÷')) { const o = T[i++], w = P(); if (!w) return null; if (o === '×') { if (v.a.n && w.a.n) return null; v = v.a.n ? L(Q.mul(v.a, w.b), Q.mul(v.b, w.b)) : L(Q.mul(w.a, v.b), Q.mul(w.b, v.b)); } else { if (w.a.n || !w.b.n) return null; v = L(Q.div(v.a, w.b), Q.div(v.b, w.b)); } } return v; }
  function E() { let v = M(); while (v && (T[i] === '+' || T[i] === '-')) { const o = T[i++], w = M(); if (!w) return null; v = o === '+' ? L(Q.add(v.a, w.a), Q.add(v.b, w.b)) : L(Q.sub(v.a, w.a), Q.sub(v.b, w.b)); } return v; }
  try { const v = E(); return i >= T.length ? v : null; } catch (e) { return null; } }
/* 任意算式求值（可含 x 的代入） */
function qEval(s, x) { const T = qTok(String(s).replace(/x/gi, x ? `(${x.n}/${x.d})` : 'x')); let i = 0;
  function P() { const t = T[i]; if (t === '(') { i++; const v = E(); i++; return v; } if (t === '-') { i++; const v = P(); return v && Q.sub(Q.mk(0), v); } i++; return Q.of(t); }
  function M() { let v = P(); while (v && (T[i] === '×' || T[i] === '÷')) { const o = T[i++], w = P(); if (!w) return null; v = o === '×' ? Q.mul(v, w) : Q.div(v, w); } return v; }
  function E() { let v = M(); while (v && (T[i] === '+' || T[i] === '-')) { const o = T[i++], w = M(); if (!w) return null; v = o === '+' ? Q.add(v, w) : Q.sub(v, w); } return v; }
  try { const v = E(); return i >= T.length ? v : null; } catch (e) { return null; } }
/* 通用輸入框：可以輸入整數、小數、分數（3/4）、帶分數（2_1/3）、負數 */
const tbIn = (S, slots) => `<div class="tbent">${slots.map(([k, lab]) => `<button class="tbentb ${S.ent === k ? 'on' : ''}" data-ta="ent" data-tv="${k}"><small>${lab}</small><b>${(S.en[k] || '？').replace('_', ' ')}</b></button>`).join('')}</div><div class="ldpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(d => `<button class="ldk" data-ta="key" data-tv="${d}">${d}</button>`).join('')}<button class="ldk" data-ta="key" data-tv=".">.</button><button class="ldk" data-ta="key" data-tv="/">/</button><button class="ldk" data-ta="key" data-tv="neg">±</button><button class="ldk wide" data-ta="key" data-tv="del">⌫</button></div>`;
function tbKey(S, a, v) { if (a === 'ent') { S.ent = v; return 'nosave'; } if (a !== 'key') return null; let t = S.en[S.ent] || ''; if (v === 'del') t = t.slice(0, -1); else if (v === 'clr') t = ''; else if (v === 'neg') t = t[0] === '-' ? t.slice(1) : '-' + t; else if (v === '.') { if (/[./]/.test(t.split('/').pop()) || t.includes('/')) return false; t = (t || '0') + '.'; } else if (v === '/') { if (!t || t.includes('/') || t.includes('.')) return false; t += '/'; } else t = (t + v).replace(/^(-?)0+(?=\d)/, '$1').slice(0, 9); S.en[S.ent] = t; return 'nosave'; }
const qIn = (S, k) => Q.of((S.en[k] || '').replace(' ', '_'));
Object.assign(TOOLS, {
  /* 🐸 青蛙跳荷葉（數線） */
  nline: { n: '青蛙跳荷葉', ic: '🐸', tip: '設定起點、每跳幾格和方向，按「跳一次」讓青蛙跳到下一片荷葉。加法往右、減法往左；乘法是每次跳一樣遠，除法是數一數跳了幾次。',
    init(q) { const t = (q.text || '').replace(/<[^>]+>/g, ' '), ns = tbInts(q).filter(v => v <= 200), m = t.match(/從\s*(\d+)\s*出發.{0,8}?(\d+)\s*格/), dv = /÷|平分|每.{0,3}跳/.test(t), mu = /×|倍|每次.{0,3}\d/.test(t), sb = /－|-|剩|少|往左/.test(t);
      let start = 0, step = 1, dir = 1; if (m) { start = +m[1]; step = +m[2]; if (/往左/.test(t)) dir = -1; } else if (dv && ns.length >= 2) { step = Math.min(...ns.slice(0, 2)); } else if (mu && ns.length >= 2) { step = ns[0]; } else if (ns.length) { start = ns[0]; if (sb) dir = -1; }
      const mx = Math.max(20, start + step * 6, ...ns), hi = mx <= 20 ? 20 : Math.min(200, Math.ceil(mx / 10) * 10 + 10); return { lo: 0, hi, start, pos: start, step: tbClamp(step, 1, 50), dir, jumps: [] }; },
    html(S) { const n = S.hi - S.lo, U = n <= 20 ? 34 : n <= 60 ? 16 : 9, W = n * U + 60, X = v => 30 + (v - S.lo) * U, Y = 112;
      let s = `<svg viewBox="0 0 ${W} 150" width="${W}" height="150"><rect x="0" y="${Y - 14}" width="${W}" height="34" fill="#cfeefa"/><path d="M0 ${Y + 4} q20 -6 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" stroke="#a9dcef" fill="none"/>`;
      for (let v = S.lo; v <= S.hi; v++) { const big = v % 10 === 0, lab = n <= 20 || big || (n <= 60 && v % 5 === 0), pad = n <= 60 || big; if (pad) s += `<ellipse cx="${X(v)}" cy="${Y}" rx="${Math.min(14, U * .45)}" ry="${Math.min(6, U * .2)}" fill="${v === S.start ? '#ffd36b' : '#7cc46a'}" stroke="#4f8a3a"/>`; else s += `<path d="M${X(v)} ${Y - 4} V${Y + 4}" stroke="#4f8a3a"/>`; if (lab) s += `<text x="${X(v)}" y="${Y + 32}" text-anchor="middle" font-size="${big ? 15 : 13}" font-weight="800" fill="#2f5a7a">${v}</text>`; }
      S.jumps.slice(-14).forEach(([a, b]) => { const h = Math.min(56, 14 + Math.abs(b - a) * U * 0.3); s += `<path d="M${X(a)} ${Y - 6} Q${(X(a) + X(b)) / 2} ${Y - 6 - h * 2} ${X(b)} ${Y - 6}" fill="none" stroke="${b > a ? '#e88aa8' : '#7cb7e0'}" stroke-width="2.5" stroke-dasharray="5 3"/>`; });
      s += `<text id="tbfrog" x="${X(S.pos)}" y="${Y - 6}" text-anchor="middle" font-size="30">🐸</text></svg>`;
      return `<div class="tbrow">${tbStep('start', S.start, '起點')}${tbStep('step', S.step, '每跳幾格')}${tbBtn('dir', 0, S.dir > 0 ? '往右跳（＋）➡' : '⬅ 往左跳（－）', 'sm on')}</div><div class="tbscroll" id="tbnl">${s}</div><div class="tbrow">${tbBtn('hop', 0, '🐸 跳一次')}${tbBtn('j', -1, '⬅ 小跳 1', 'sm')}${tbBtn('j', 1, '小跳 1 ➡', 'sm')}${tbBtn('restart', 0, '重新開始', 'sm')}</div>`; },
    read: S => `從 ${S.start} 出發，已跳 <b>${S.jumps.length}</b> 次，青蛙現在在 <b>${S.pos}</b>`,
    act(S, a, v) { if (a === 'start') { const nv = tbClamp(S.start + v, S.lo, S.hi); if (nv === S.start) return false; S.start = S.pos = nv; S.jumps = []; return; } if (a === 'step') { const nv = tbClamp(S.step + v, 1, 50); if (nv === S.step) return false; S.step = nv; return; }
      if (a === 'dir') { S.dir = -S.dir; return 'nosave'; } if (a === 'restart') { if (!S.jumps.length) return false; S.pos = S.start; S.jumps = []; return; }
      const d = a === 'hop' ? S.dir * S.step : a === 'j' ? v : 0; if (!d) return false; const to = S.pos + d; if (to < S.lo || to > S.hi) return false; S.jumps.push([S.pos, to]); TOOLS.nline._fx = [S.pos, to]; S.pos = to; },
    after(S) { const w = document.getElementById('tbnl'); if (!w) return; const n = S.hi - S.lo, U = n <= 20 ? 34 : n <= 60 ? 16 : 9, X = v => 30 + (v - S.lo) * U; w.scrollLeft = X(S.pos) - w.clientWidth / 2;
      const fx = TOOLS.nline._fx, f = document.getElementById('tbfrog'); TOOLS.nline._fx = null; if (!fx || !f || matchMedia('(prefers-reduced-motion: reduce)').matches) return; const [a, b] = fx, t0 = performance.now(), D = 420, h = Math.min(56, 14 + Math.abs(b - a) * U * 0.3) * 2;
      const tick = now => { const k = Math.min(1, (now - t0) / D), x = X(a) + (X(b) - X(a)) * k, y = 106 - 4 * h * k * (1 - k); f.setAttribute('x', x); f.setAttribute('y', y); if (k < 1) requestAnimationFrame(tick); else { const sp = document.createElementNS('http://www.w3.org/2000/svg', 'text'); sp.setAttribute('x', X(b)); sp.setAttribute('y', 128); sp.setAttribute('text-anchor', 'middle'); sp.setAttribute('font-size', '16'); sp.setAttribute('class', 'tbsplash'); sp.textContent = '💦'; f.parentNode.appendChild(sp); setTimeout(() => sp.remove(), 500); } }; requestAnimationFrame(tick); } },
  /* 🦊 狐狸魔法機（概數：四捨五入、無條件捨去、無條件進入） */
  round: { n: '狐狸魔法機', ic: '🦊', tip: '輸入數字，點選要「保留到哪一位」，再選規則。四捨五入看下一位（橘色）；無條件捨去把後面都變 0；無條件進入只要後面不是全部 0，就往前進一。按齒輪讓機器轉動。',
    _P: ['億', '千萬', '百萬', '十萬', '萬', '千', '百', '十', '個'],
    init(q) { const t = (q.text || '').replace(/<[^>]+>/g, ' '), ns = (t.match(/\d+(?:\.\d+)?/g) || []).sort((x, y) => y.length - x.length), rule = /無條件進入|至少/.test(t) ? 'ceil' : /無條件捨去|最多|完整/.test(t) ? 'floor' : 'round', pm = t.match(/(十萬|百萬|千萬|億|萬|千|百|十|個|一)位/);
      return { en: { v: ns[0] || '3687' }, ent: 'v', keep: pm ? (pm[1] === '一' ? '個' : pm[1]) : null, rule, done: false }; },
    _dig(s) { const [i, f = ''] = String(s).split('.'); const P = ['億', '千萬', '百萬', '十萬', '萬', '千', '百', '十', '個'].slice(-i.length); return i.split('').map((d, k) => ({ d, p: P[k], w: i.length - 1 - k })).concat(f.split('').slice(0, 3).map((d, k) => ({ d, p: ['十分位', '百分位', '千分位'][k], w: -(k + 1) }))); },
    _res(S) { const v = Q.of(S.en.v); if (!v || !S.keep) return null; const D = TOOLS.round._dig(S.en.v), it = D.find(x => x.p === S.keep); if (!it) return null; const u = it.w >= 0 ? Q.mk(10 ** it.w) : Q.mk(1, 10 ** -it.w), k = Q.div(v, u), fl = Math.floor(k.n / k.d), rest = k.n - fl * k.d;
      const r = S.rule === 'floor' ? fl : S.rule === 'ceil' ? (rest ? fl + 1 : fl) : (2 * rest >= k.d ? fl + 1 : fl); return { r: Q.mul(Q.mk(r), u), lo: Q.mul(Q.mk(fl), u), hi: Q.mul(Q.mk(fl + 1), u), u, w: it.w }; },
    html(S) { const D = TOOLS.round._dig(S.en.v || '0'), ki = D.findIndex(x => x.p === S.keep), R = S.done ? TOOLS.round._res(S) : null;
      const cells = D.map((x, k) => `${x.w === -1 ? '<b class="rddot">.</b>' : ''}<button class="rdc ${k === ki ? 'keep' : ''} ${ki >= 0 && k === ki + 1 && S.rule === 'round' ? 'look' : ''} ${ki >= 0 && k > ki ? 'cut' : ''}" data-ta="keep" data-tv="${x.p}"><small>${x.p}</small><b>${x.d}</b></button>`).join('');
      let nl = ''; if (R) { const W = 280, f = Q.sub(Q.of(S.en.v), R.lo), pos = 20 + W * (f.n / f.d) / (R.u.n / R.u.d); nl = `<svg viewBox="0 0 320 70" width="320" height="70"><line x1="20" y1="40" x2="${20 + W}" y2="40" stroke="#8a6a4a" stroke-width="2"/><line x1="${20 + W / 2}" y1="34" x2="${20 + W / 2}" y2="46" stroke="#c9a88a" stroke-dasharray="3 2"/><text x="20" y="62" font-size="11" text-anchor="middle" fill="#5a4636">${Q.str(R.lo, 1).replace(/<[^>]+>/g, '')}</text><text x="${20 + W}" y="62" font-size="11" text-anchor="middle" fill="#5a4636">${Q.str(R.hi, 1).replace(/<[^>]+>/g, '')}</text><circle cx="${pos.toFixed(1)}" cy="40" r="6" fill="#f08ab0"/><text x="${pos.toFixed(1)}" y="26" font-size="11" text-anchor="middle" fill="#c0567a" font-weight="900">${S.en.v}</text><text x="${Q.eq(R.r, R.lo) ? 20 : 20 + W}" y="18" font-size="14" text-anchor="middle">⬇️</text></svg>`; }
      return `<div class="rdmach"><span class="rdfox">🦊</span><div class="rdcells">${cells}</div><span class="rdgear ${S.done ? 'spin' : ''}">⚙️</span></div><div class="tbrow">${[['round', '四捨五入'], ['floor', '無條件捨去'], ['ceil', '無條件進入']].map(([k, n]) => tbBtn('rule', k, n, S.rule === k ? 'on sm' : 'sm')).join('')}</div>
        ${R ? `<div class="rdout">機器變出：<span class="fdres">${Q.str(R.r, 1)}</span></div>${nl}` : ''}<div class="tbrow">${tbBtn('go', 0, '⚙️ 轉動齒輪')}</div><details class="rdin"><summary>✏️ 換一個數字</summary>${tbIn(S, [['v', '數字']])}</details>`; },
    read(S) { const D = TOOLS.round._dig(S.en.v || '0'), ki = D.findIndex(x => x.p === S.keep); if (!S.keep || ki < 0) return '先點數字的一位，決定要「保留到哪一位」'; if (!S.done) return S.rule === 'round' ? `保留到${S.keep}，看下一位（橘色）是 ${D[ki + 1] ? D[ki + 1].d : '沒有'}：4 以下捨去、5 以上進一` : S.rule === 'floor' ? `保留到${S.keep}，後面（灰色）全部捨去變成 0` : `保留到${S.keep}，後面（灰色）只要有不是 0 的數字，${S.keep}就要進一`;
      return '看看數線：機器把數字變到哪一邊？為什麼？'; },
    act(S, a, v) { const k = tbKey(S, a, v); if (k) { S.done = false; return k; } if (a === 'keep') { if (S.keep === v) return false; S.keep = v; S.done = false; return; } if (a === 'rule') { if (S.rule === v) return false; S.rule = v; S.done = false; return; } if (a === 'go') { if (!TOOLS.round._res(S)) { S.msg = '先選要保留到哪一位'; return false; } S.done = true; return; } return false; },
    check(S) { return !S.keep ? '先選要保留到哪一位' : !S.done ? '選好規則後，按「轉動齒輪」' : '✔ 對照題目：要「四捨五入」、「捨去」還是「進入」？保留到哪一位？都對了就把結果填進答案格'; } },
  /* 🦔 刺蝟天平（等式與未知數） */
  eqbal: { n: '刺蝟天平', ic: '⚖️', tip: '天平兩邊一樣重。左右兩邊同時加、減、乘、除同一個數，天平還是平衡。想辦法讓一邊只剩下 x。也可以用「代入試試」猜 x，看天平平不平衡。',
    init(q) { const t = q.eq || (((q.text || '').replace(/<[^>]+>/g, ' ').match(/[\dx（）()×÷＋－+\-.\s]+[＝=][\dx（）()×÷＋－+\-.\s]+/) || [])[0] || 'x＋3＝15'); const [l, r] = t.split(/[＝=]/), L = qLin(l), R = qLin(r); return { src: t.trim(), L, R, lin: !!(L && R), en: { k: '', g: '' }, ent: 'k', hist: [], guess: null, mode: L && R ? 'op' : 'try' }; },
    _txt(F) { if (!F) return '?'; const a = F.a, b = F.b, ax = a.n ? (Q.eq(a, Q.mk(1)) ? '<i>x</i>' : `${Q.str(a, 1)} × <i>x</i>`) : ''; return ax ? (b.n ? `${ax} ${b.n > 0 ? '＋' : '－'} ${Q.str(Q.mk(Math.abs(b.n), b.d), 1)}` : ax) : Q.str(b, 1); },
    html(S) { const T = TOOLS.eqbal, side = (F, raw) => S.hist.length || !raw ? T._txt(F) : xI(raw);
      let tilt = 0; if (S.mode === 'try' && S.guess) { const [l, r] = S.src.split(/[＝=]/), vl = qEval(l, S.guess), vr = qEval(r, S.guess); if (vl && vr) { const c = Q.sub(vl, vr); tilt = c.n > 0 ? -8 : c.n < 0 ? 8 : 0; } }
      const [lr, rr] = S.src.split(/[＝=]/);
      const g = `<svg viewBox="0 0 300 120" width="300" height="120"><polygon points="150,46 136,112 164,112" fill="#c9a87a"/><g transform="rotate(${tilt} 150 46)"><line x1="40" y1="46" x2="260" y2="46" stroke="#8a6a3a" stroke-width="5" stroke-linecap="round"/><path d="M15 78 H105 L95 88 H25 Z" fill="#ffd36b" stroke="#b08a2a"/><path d="M195 78 H285 L275 88 H205 Z" fill="#ffd36b" stroke="#b08a2a"/><line x1="60" y1="46" x2="60" y2="78" stroke="#8a6a3a"/><line x1="240" y1="46" x2="240" y2="78" stroke="#8a6a3a"/></g><text x="150" y="40" font-size="22" text-anchor="middle">🦔</text></svg>`;
      let h = `<div class="ebal"><div class="ebside">${side(S.L, lr)}</div><b>＝</b><div class="ebside">${side(S.R, rr)}</div></div>${g}<div class="tbrow">${S.lin ? tbBtn('mode', 'op', '⚖️ 兩邊同時運算', S.mode === 'op' ? 'on sm' : 'sm') : ''}${tbBtn('mode', 'try', '🔎 代入試試', S.mode === 'try' ? 'on sm' : 'sm')}</div>`;
      if (S.mode === 'op') h += `${tbIn(S, [['k', '要用的數']])}<div class="tbrow">${[['+', '兩邊都 ＋'], ['-', '兩邊都 －'], ['×', '兩邊都 ×'], ['÷', '兩邊都 ÷']].map(([o, n]) => tbBtn('op', o, n, 'sm')).join('')}</div>${S.hist.length ? `<div class="tbrow tbchips">${S.hist.map(x => `<span class="tbchip">${x}</span>`).join('')}</div>` : ''}`;
      else h += `${tbIn(S, [['g', 'x 等於幾？']])}<div class="tbrow">${tbBtn('try', 0, '放上天平試試')}</div>`;
      return h; },
    read(S) { if (S.msg) return '⚠️ ' + S.msg; if (S.mode === 'try') { if (!S.guess) return '猜一猜 x 是多少，放上天平看看平不平衡'; const [l, r] = S.src.split(/[＝=]/), vl = qEval(l, S.guess), vr = qEval(r, S.guess); if (!vl || !vr) return '這個數放進去算不出來，換一個'; const c = Q.sub(vl, vr); return c.n === 0 ? `⚖️ 平衡了！x ＝ ${Q.str(S.guess, 1)} 時，左邊 ＝ 右邊` : `左邊算出來 ${Q.str(vl, 1)}，右邊是 ${Q.str(vr, 1)}，${c.n > 0 ? '左邊太重' : '右邊太重'}，換一個數試試`; }
      const L = S.L; return L.a.n && Q.eq(L.a, Q.mk(1)) && !L.b.n ? `✔ 左邊只剩下 x 了！` : L.b.n ? `想想看：要把左邊的 ${Q.str(Q.mk(Math.abs(L.b.n), L.b.d), 1)} 拿掉，兩邊要同時做什麼？` : `x 前面還有 ${Q.str(L.a, 1)}，兩邊要同時做什麼才會只剩一個 x？`; },
    act(S, a, v) { S.msg = ''; const k = tbKey(S, a, v); if (k) return k; if (a === 'mode') { if (S.mode === v) return false; S.mode = v; return 'nosave'; }
      if (a === 'try') { const g = qIn(S, 'g'); if (!g) { S.msg = '先輸入一個數'; return 'nosave'; } S.guess = g; return; }
      if (a === 'op') { const n = qIn(S, 'k'); if (!n) { S.msg = '先輸入要用的數'; return 'nosave'; } if ((v === '×' || v === '÷') && !n.n) { S.msg = '不能乘或除以 0'; return 'nosave'; } const f = F => v === '+' ? { a: F.a, b: Q.add(F.b, n) } : v === '-' ? { a: F.a, b: Q.sub(F.b, n) } : v === '×' ? { a: Q.mul(F.a, n), b: Q.mul(F.b, n) } : { a: Q.div(F.a, n), b: Q.div(F.b, n) };
        if (!S.L.a.n && S.R.a.n) [S.L, S.R] = [S.R, S.L]; S.L = f(S.L); S.R = f(S.R); S.hist.push(`兩邊${{ '+': '＋', '-': '－', '×': '×', '÷': '÷' }[v]}${S.en.k}`); S.en.k = ''; return; } return false; },
    check(S) { if (S.mode === 'try') return S.guess ? '看天平：平衡了才是答案' : '先猜一個數放上天平'; const L = S.L; return Q.eq(L.a, Q.mk(1)) && !L.b.n && !S.R.a.n ? '✔ 天平一邊只剩 x，另一邊就是 x 的值，代回去檢查看看！' : '還沒讓一邊只剩 x，繼續兩邊同時運算'; } },
  /* 同乘同除器（約分、擴分、最簡單整數比） */
  scale2: { n: '同乘同除器', ic: '➗', tip: '兩個數（比的前項後項，或分數的分子分母）要「同時」乘或除以同一個數，比值才不會變。自己輸入要乘或除的數；不能兩個都整除時會提醒你換一個。點數字卡可以用鍵盤直接輸入新的前項後項（分子分母）。',
    init(q) { const t = (q.text || '').replace(/<[^>]+>/g, ' '), m = t.match(/(\d+(?:\.\d+)?)\s*[：:]\s*(\d+(?:\.\d+)?)/), F = tbFracs(q)[0]; if (m && !/class="frac"/.test(q.text || '')) return { mode: 'ratio', a: Q.of(m[1]), b: Q.of(m[2]), en: { k: '' }, ent: 'k', hist: [] };
      return { mode: 'frac', a: Q.mk(F ? F.n : 6, 1), b: Q.mk(F ? F.d : 8, 1), en: { k: '' }, ent: 'k', hist: [] }; },
    html(S) { const isI = x => x.d === 1, a = S.a, b = S.b; let bars = ''; if (S.mode === 'frac' && isI(a) && isI(b) && b.n <= 60) { const W = 260; bars = `<svg viewBox="0 0 ${W + 4} 34" width="${W + 4}" height="34"><rect x="2" y="2" width="${W}" height="30" fill="#fff" stroke="#c0567a"/><rect x="2" y="2" width="${W * Math.min(1, a.n / b.n)}" height="30" fill="#f9c6da"/>${Array.from({ length: b.n - 1 }, (_, i) => `<line x1="${2 + (i + 1) * W / b.n}" y1="2" x2="${2 + (i + 1) * W / b.n}" y2="32" stroke="#c0567a" stroke-width="${b.n > 30 ? .5 : 1}"/>`).join('')}</svg>`; }
      const ed = k => S.ent === k ? (S.en[k] || '？') : Q.str(S[k], 1), card = k => `<button class="tbcard s2ed ${S.ent === k ? 'on' : ''}" data-ta="ent" data-tv="${k}">${ed(k)}</button>`;
      const pair = S.mode === 'ratio' ? `${card('a')}<b>：</b>${card('b')}` : `<span class="tbcard fr"><span class="frac"><b><button class="s2ed ${S.ent === 'a' ? 'on' : ''}" data-ta="ent" data-tv="a">${ed('a')}</button></b><i><button class="s2ed ${S.ent === 'b' ? 'on' : ''}" data-ta="ent" data-tv="b">${ed('b')}</button></i></span></span>`;
      return `<div class="tbrow">${tbBtn('mode', 'ratio', '比 a：b', S.mode === 'ratio' ? 'on sm' : 'sm')}${tbBtn('mode', 'frac', '分數', S.mode === 'frac' ? 'on sm' : 'sm')}</div><div class="s2pair">${pair}</div>${bars}
        ${tbIn(S, [['k', '同時乘／除以']])}<div class="tbrow">${tbBtn('op', '÷', '兩個都 ÷')}${tbBtn('op', '×', '兩個都 ×')}</div>${S.hist.length ? `<div class="tbrow tbchips">${S.hist.map(x => `<span class="tbchip">${x}</span>`).join('')}</div>` : ''}<div class="tbrow">${tbStep('a', Q.str(a, 1).replace(/<[^>]+>/g, ''), S.mode === 'ratio' ? '前項' : '分子')}${tbStep('b', Q.str(b, 1).replace(/<[^>]+>/g, ''), S.mode === 'ratio' ? '後項' : '分母')}</div>`; },
    read(S) { if (S.msg) return '⚠️ ' + S.msg; const a = S.a, b = S.b; if (a.d !== 1 || b.d !== 1) return '有小數的時候，可以兩個都 ×10、×100 先變成整數'; return Q.g(a.n, b.n) === 1 ? `✔ ${a.n} 和 ${b.n} 只有公因數 1，已經是${S.mode === 'ratio' ? '最簡單整數比' : '最簡分數'}了` : `${a.n} 和 ${b.n} 還有共同的因數，可以再同除`; },
    act(S, a, v) { S.msg = ''; if (a === 'ent') { S.ent = v; if (v === 'a' || v === 'b') S.en[v] = ''; return 'nosave'; } const k = tbKey(S, a, v); if (k) { if (a === 'key' && (S.ent === 'a' || S.ent === 'b')) { S.en[S.ent] = (S.en[S.ent] || '').replace(/^(-?\d{4})\d/, '$1'); const t = S.en[S.ent], nv = t && Q.of(t), num = nv && nv.d ? nv.n / nv.d : NaN; if (Number.isFinite(num) && num > 0 && num <= 9999) { S[S.ent] = nv; S.hist = []; } } return k; } if (a === 'mode') { if (S.mode === v) return false; S.mode = v; return; }
      if (a === 'a' || a === 'b') { if (S[a].d !== 1) return false; const nv = tbClamp(S[a].n + v, 1, 999); if (nv === S[a].n) return false; S[a] = Q.mk(nv); S.hist = []; return; }
      if (a === 'op') { const n = qIn(S, 'k'); if (!n || n.n <= 0 || n.d !== 1) { S.msg = '請輸入一個大於 0 的整數'; return 'nosave'; } if (v === '÷') { if (n.n === 1) { S.msg = '除以 1 不會變喔'; return 'nosave'; } if (S.a.d !== 1 || S.b.d !== 1 || S.a.n % n.n || S.b.n % n.n) { S.msg = `${Q.str(S.a, 1).replace(/<[^>]+>/g, '')} 和 ${Q.str(S.b, 1).replace(/<[^>]+>/g, '')} 不能同時被 ${n.n} 整除，換一個數`; return 'nosave'; } S.a = Q.div(S.a, n); S.b = Q.div(S.b, n); } else { S.a = Q.mul(S.a, n); S.b = Q.mul(S.b, n); } S.hist.push(`${v}${n.n}`); S.en.k = ''; return; } return false; },
    check(S) { return S.a.d === 1 && S.b.d === 1 && Q.g(S.a.n, S.b.n) === 1 ? `✔ 已經互質了！你用了 ${S.hist.length} 步：${S.hist.join('、') || '（沒有操作）'}` : '兩個數還有公因數，再同除一次'; } },
  /* 短除法板 */
  sdiv: { n: '短除法板', ic: '🪜', tip: '在左邊自己輸入一個能整除的數（質數最好），再在下面寫出商。求公因數時要每個數都整除；求公倍數時，不能整除的數直接抄下來。一直除到下面的數兩兩互質（或只剩質數）。',
    init(q) { const t = (q.text || '').replace(/<[^>]+>/g, ' '), ns = tbInts(q).filter(v => v >= 2 && v <= 999).slice(0, 3), goal = /公倍|倍數/.test(t) ? 'lcm' : /質因數/.test(t) || ns.length === 1 ? 'pf' : 'gcd'; const nums = goal === 'pf' ? [ns[0] || 36] : (ns.length >= 2 ? ns.slice(0, goal === 'lcm' ? 3 : 2) : [12, 18]); return { goal, nums, rows: [], en: {}, ent: 'd', msg: '' }; },
    _cur(S) { return S.rows.length ? S.rows[S.rows.length - 1].q : S.nums; },
    _done(S) { const C = TOOLS.sdiv._cur(S); if (S.goal === 'pf') { const v = C[0]; if (v < 2) return true; for (let i = 2; i * i <= v; i++) if (v % i === 0) return false; return S.rows.length > 0; } for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) if (Q.g(C[i], C[j]) > 1) return false; return true; },
    html(S) { const C = TOOLS.sdiv._cur(S), done = TOOLS.sdiv._done(S);
      let g = `<div class="sdtab"><div class="sdrow"><span class="sdd"></span>${S.nums.map(n => `<span class="sdn">${n}</span>`).join('')}</div>`;
      S.rows.forEach(r => { g += `<div class="sdrow"><span class="sdd">${r.d}</span>${r.q.map(n => `<span class="sdn">${n}</span>`).join('')}</div>`; });
      if (!done) g += `<div class="sdrow now"><button class="sdd ${S.ent === 'd' ? 'on' : ''}" data-ta="ent" data-tv="d">${S.en.d || '？'}</button>${C.map((n, i) => `<button class="sdn ${S.ent === 'q' + i ? 'on' : ''}" data-ta="ent" data-tv="q${i}">${S.en['q' + i] || '？'}</button>`).join('')}</div>`;
      g += '</div>';
      return `<div class="tbrow">${[['gcd', '求最大公因數'], ['lcm', '求最小公倍數'], ['pf', '質因數分解']].map(([k, n]) => tbBtn('goal', k, n, S.goal === k ? 'on sm' : 'sm')).join('')}</div>${g}${done ? '' : `<div class="ldpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(d => `<button class="ldk" data-ta="key" data-tv="${d}">${d}</button>`).join('')}<button class="ldk wide" data-ta="key" data-tv="del">⌫</button></div><div class="tbrow">${tbBtn('row', 0, '✅ 這一層除好了')}${S.rows.length ? tbBtn('pop', 0, '擦掉一層', 'sm') : ''}</div>`}<div class="tbrow">${S.nums.map((n, i) => tbStep('n' + i, n, `第${i + 1}個數`)).join('')}</div>`; },
    read(S) { if (S.msg) return '⚠️ ' + S.msg; if (!TOOLS.sdiv._done(S)) return S.rows.length ? '繼續除：先在左邊輸入除數，再寫下面的商' : '在左邊輸入一個能整除的數，再在下面寫出每個數的商';
      return S.goal === 'gcd' ? '✔ 下面的數已經互質了！把左邊的除數全部乘起來，就是最大公因數' : S.goal === 'lcm' ? '✔ 下面的數兩兩互質了！把左邊的除數和最下面的數全部乘起來，就是最小公倍數' : '✔ 除到最後剩下質數了！左邊的除數和最下面的質數，就是所有的質因數'; },
    act(S, a, v) { S.msg = ''; if (a === 'ent') { S.ent = v; return 'nosave'; } if (a === 'key') { let t = S.en[S.ent] || ''; t = v === 'del' ? t.slice(0, -1) : (t + v).replace(/^0+(?=\d)/, '').slice(0, 4); S.en[S.ent] = t; return 'nosave'; }
      if (a === 'goal') { if (S.goal === v) return false; const nn = v === 'pf' ? [S.nums[0]] : (S.nums.length >= 2 ? S.nums : [S.nums[0], 18]); Object.assign(S, { goal: v, nums: nn, rows: [], en: {}, ent: 'd' }); return; }
      if (/^n\d$/.test(a)) { const i = +a[1], nv = tbClamp(S.nums[i] + v, 2, 999); if (nv === S.nums[i]) return false; S.nums[i] = nv; S.rows = []; S.en = {}; return; }
      if (a === 'pop') { if (!S.rows.length) return false; S.rows.pop(); return; }
      if (a === 'row') { const C = TOOLS.sdiv._cur(S), d = +S.en.d; if (!d || d < 2) { S.msg = '左邊要輸入大於 1 的除數'; return 'nosave'; } const div = C.filter(n => n % d === 0).length;
        if (S.goal === 'gcd' && div < C.length) { S.msg = `求公因數時，每個數都要能被 ${d} 整除`; return 'nosave'; } if (S.goal === 'lcm' && div < 2) { S.msg = `至少要有兩個數能被 ${d} 整除`; return 'nosave'; } if (S.goal === 'pf' && div < 1) { S.msg = `${C[0]} 不能被 ${d} 整除`; return 'nosave'; }
        for (let i = 0; i < C.length; i++) { const want = C[i] % d === 0 ? C[i] / d : C[i], got = +S.en['q' + i]; if (got !== want) { S.msg = C[i] % d === 0 ? `${C[i]} ÷ ${d} 的商再算一次` : `${C[i]} 不能被 ${d} 整除，直接抄下來`; S.ent = 'q' + i; return 'nosave'; } }
        S.rows.push({ d, q: C.map(n => n % d === 0 ? n / d : n) }); S.en = {}; S.ent = 'd'; return; } return false; },
    check(S) { return TOOLS.sdiv._done(S) ? '✔ 短除法完成！照讀數的說明把數乘起來（或寫出質因數）' : '還沒除完，繼續找能整除的數'; } }
});
/* ---------- 四則運算板升級：自動帶入題目算式、可自己選先算哪一步、可輸入整數小數分數 ---------- */
(() => { const F = TOOLS.fcalc; F.n = '四則運算板'; F.tip = '題目的算式會自動放上來。點一個運算符號選擇要先算的那一步（先算括號，再算乘除，最後加減），在框裡輸入結果（可以是整數、小數或分數 3/4）。系統只檢查每一步，不會直接給答案。';
  const init0 = F.init; F.init = function (q) { const S = init0(q), E = qExpr(q); S.en = { r: '', n: '', d: '' }; S.ent = 'r'; S.pick = -1; if (E) { const toks = E.map(t => ['+', '-', '×', '÷', '(', ')'].includes(t) ? t : Object.assign(Q.of(t), { dec: /\./.test(t) })); const ok = toks.filter(t => typeof t === 'object').length >= 2; if (ok) { S.tok = toks; S.calc = true; } } return S; };
  const html0 = F.html; F.html = function (S) { if (!S.calc) return html0(S); const nx = F._next(S.tok), show = (t, i) => typeof t === 'string' ? (['+', '-', '×', '÷'].includes(t) ? `<button class="fdtk op ${S.pick === i ? 'pk' : ''} ${TBSET.order !== 0 && i === nx && S.pick < 0 ? 'hint' : ''}" data-ta="pick" data-tv="${i}">${{ '+': '＋', '-': '－', '×': '×', '÷': '÷' }[t]}</button>` : `<b class="fdtk op">${t === '(' ? '（' : '）'}</b>`) : `<b class="fdtk">${Q.str(t, t.dec)}</b>`;
    let h = `<div class="fdexpr">${S.tok.map((t, i) => S.pick >= 0 && (i === S.pick - 1 || i === S.pick || i === S.pick + 1) ? `<span class="fdhl">${show(t, i)}</span>` : show(t, i)).join('')}</div>`;
    if (nx < 0) return h + `<div class="tbrow">${tbBtn('edit', 0, '✏️ 重新排算式', 'sm')}</div>`;
    return h + (S.pick < 0 ? `<p class="fdtip">👆 點一個運算符號，選擇要先算的那一步</p>` : `<p class="fdtip">算出亮起來的這一步（整數、小數或分數 3/4 都可以）</p>${tbIn(S, [['r', '這一步的結果']])}<div class="tbrow">${tbBtn('done', 0, '✅ 這一步算好了')}${tbBtn('pick', -1, '換一步', 'sm')}</div>`) + `<div class="tbrow">${tbBtn('edit', 0, '✏️ 改算式', 'sm')}</div>`; };
  const act0 = F.act; F.act = function (S, a, v) { S.msg = ''; if (S.calc && (a === 'key' || a === 'ent')) return tbKey(S, a, v);
    if (a === 'pick') { if (v < 0) { S.pick = -1; return 'nosave'; } const T = S.tok, i = v; if (typeof T[i - 1] !== 'object' || typeof T[i + 1] !== 'object') { S.msg = '這個符號旁邊還有括號或沒算完的部分，先算裡面'; return 'nosave'; } const nx = F._next(T), lv = o => (o === '×' || o === '÷') ? 2 : 1;
      let depth = 0, inner = -1, d = 0; for (let j = 0; j < T.length; j++) { if (T[j] === '(') d++; if (T[j] === ')') d--; if (j === i) depth = d; } for (let j = 0, dd = 0; j < T.length; j++) { if (T[j] === '(') dd++; if (T[j] === ')') dd--; if (['+', '-', '×', '÷'].includes(T[j])) inner = Math.max(inner, dd); }
      if (depth < inner) { S.msg = '要先算括號裡面的'; return 'nosave'; } let lo = i, hi = i; while (lo > 0 && T[lo - 1] !== '(') lo--; while (hi < T.length - 1 && T[hi + 1] !== ')') hi++; for (let j = lo; j <= hi; j++) if (['×', '÷'].includes(T[j]) && lv(T[i]) === 1) { S.msg = '同一層裡要先算乘、除，再算加、減'; return 'nosave'; }
      if (lv(T[i]) === 2 ? (i - 2 >= lo && ['×', '÷'].includes(T[i - 2])) : (() => { for (let j = lo; j < i; j++) if (['+', '-'].includes(T[j])) return true; return false; })()) { S.msg = '連在一起的乘除（或加減），要從左邊算到右邊'; return 'nosave'; } S.pick = i; S.en.r = ''; return 'nosave'; }
    if (a === 'done' && S.calc) { const i = S.pick; if (i < 0) { S.msg = '先點一個運算符號'; return 'nosave'; } const x = S.tok[i - 1], y = S.tok[i + 1], o = S.tok[i], R = o === '+' ? Q.add(x, y) : o === '-' ? Q.sub(x, y) : o === '×' ? Q.mul(x, y) : Q.div(x, y), mine = qIn(S, 'r'); if (!mine) { S.msg = '先輸入這一步的結果'; return 'nosave'; } if (!R || !Q.eq(R, mine)) { S.msg = '這一步再算一次'; return 'nosave'; }
      S.tok.splice(i - 1, 3, Object.assign(mine, { dec: /\./.test(S.en.r) || (x.dec && y.dec) })); for (let j = 0; j < S.tok.length - 2; j++) if (S.tok[j] === '(' && S.tok[j + 2] === ')') S.tok.splice(j, 3, S.tok[j + 1]); S.en.r = ''; S.pick = -1; S.ok++; return; }
    return act0(S, a, v); };
  const read0 = F.read; F.read = function (S) { if (!S.calc || S.msg) return read0(S); return F._next(S.tok) < 0 ? `✔ 每一步都算完了，最後結果就在上面` : `已經算對 ${S.ok} 步${TBSET.order !== 0 ? '（有提示的符號是建議先算的）' : ''}`; };
})();
/* 松鼠分橡實、小兔種菜園、烏龜賽跑：同樣的數學規則，換成森林角色 */
TOOLS.share.n = '松鼠分橡實'; TOOLS.share.ic = '🐿️'; (() => { const h0 = TOOLS.share.html; TOOLS.share.html = S => h0(S).replace(/🍬/g, '🌰'); })();
TOOLS.array.n = '小兔種菜園'; TOOLS.array.ic = '🥕'; TOOLS.array.html = function (S) { const d = S.r * S.c > 80 ? 16 : 22; return `<div class="tbrow">${tbStep('r', S.r, '幾排')}${tbStep('c', S.c, '每排幾棵')}</div><svg viewBox="0 0 ${S.c * d + 10} ${S.r * d + 10}" width="${S.c * d + 10}" height="${S.r * d + 10}"><rect x="0" y="0" width="${S.c * d + 10}" height="${S.r * d + 10}" rx="8" fill="#c9a06a"/>${Array.from({ length: S.r }, (_, r) => `<rect x="3" y="${5 + r * d + d * .55}" width="${S.c * d + 4}" height="${d * .3}" fill="#a9824f" opacity=".5"/>`).join('')}${Array.from({ length: S.r * S.c }, (_, i) => `<text x="${5 + d / 2 + (i % S.c) * d}" y="${5 + d * .8 + Math.floor(i / S.c) * d}" font-size="${d * .8}" text-anchor="middle">🥕</text>`).join('')}</svg>`; };
TOOLS.speed.n = '速率逐步解題'; TOOLS.speed.ic = '🐢'; (() => { const h0 = TOOLS.speed.html; TOOLS.speed.html = S => h0(S).replace(/🏎️/g, '🐢'); })();
TOOLS.balance.n = '重量天平'; TOOLS.round.n = '狐狸魔法機（概數）'; TOOLS.eqbal.n = '刺蝟天平（未知數）';
Object.assign(TB_IC, {
  round: '<rect x="6" y="14" width="36" height="24" rx="6" fill="#ffb07a" stroke="#c0602a" stroke-width="2"/><rect x="10" y="19" width="22" height="12" rx="2" fill="#fff"/><text x="21" y="28.5" font-size="8" text-anchor="middle" font-weight="900" fill="#c0602a">3700</text><circle cx="37" cy="25" r="4" fill="#ffd36b" stroke="#b08a2a"/><path d="M14 14l4-8 4 8M26 14l4-8 4 8" fill="#ffb07a" stroke="#c0602a" stroke-width="1.5"/>',
  eqbal: '<path d="M24 10v28M14 42h20" stroke="#8a6a3a" stroke-width="3" stroke-linecap="round"/><path d="M6 14h36" stroke="#8a6a3a" stroke-width="3" stroke-linecap="round"/><path d="M2 26a6 3 0 0 0 12 0zM34 26a6 3 0 0 0 12 0z" fill="#ffd36b" stroke="#b08a2a"/><path d="M8 14l-5 12M8 14l5 12M40 14l-5 12M40 14l5 12" stroke="#b08a2a"/><rect x="5" y="19" width="6" height="6" rx="1" fill="#f6a9c4"/><text x="8" y="24" font-size="5" text-anchor="middle" font-weight="900">x</text><circle cx="40" cy="22" r="3" fill="#8fc8ee"/>',
  scale2: '<rect x="4" y="12" width="16" height="22" rx="4" fill="#fff" stroke="#c98b4e" stroke-width="2"/><text x="12" y="27" font-size="9" text-anchor="middle" font-weight="900" fill="#5a4636">32</text><rect x="28" y="12" width="16" height="22" rx="4" fill="#fff" stroke="#c98b4e" stroke-width="2"/><text x="36" y="27" font-size="9" text-anchor="middle" font-weight="900" fill="#5a4636">48</text><text x="24" y="27" font-size="10" text-anchor="middle" font-weight="900">:</text><text x="24" y="44" font-size="9" text-anchor="middle" font-weight="900" fill="#e06a8a">÷16</text>',
  sdiv: '<path d="M14 8v34M14 18h28M14 30h28" stroke="#5a4636" stroke-width="2"/><text x="9" y="16" font-size="8" text-anchor="middle" font-weight="900" fill="#e06a8a">2</text><text x="9" y="28" font-size="8" text-anchor="middle" font-weight="900" fill="#e06a8a">3</text><text x="22" y="15" font-size="7" font-weight="900">12</text><text x="33" y="15" font-size="7" font-weight="900">18</text><text x="23" y="27" font-size="7" font-weight="900">6</text><text x="34" y="27" font-size="7" font-weight="900">9</text><text x="23" y="39" font-size="7" font-weight="900">2</text><text x="34" y="39" font-size="7" font-weight="900">3</text>',
  nline: '<rect x="2" y="26" width="44" height="14" rx="5" fill="#cfeefa"/><ellipse cx="10" cy="32" rx="6" ry="3" fill="#7cc46a"/><ellipse cx="24" cy="32" rx="6" ry="3" fill="#7cc46a"/><ellipse cx="38" cy="32" rx="6" ry="3" fill="#7cc46a"/><path d="M10 28q7-16 14 0" fill="none" stroke="#e88aa8" stroke-width="2" stroke-dasharray="3 2"/><circle cx="24" cy="22" r="6" fill="#7cc46a" stroke="#4f8a3a"/><circle cx="21.5" cy="18" r="2" fill="#fff"/><circle cx="26.5" cy="18" r="2" fill="#fff"/><circle cx="21.5" cy="18" r=".9"/><circle cx="26.5" cy="18" r=".9"/>',
  share: TB_IC.share.replace(/#ef5a5a/g, '#a0602a'), array: '<rect x="4" y="8" width="40" height="32" rx="5" fill="#c9a06a"/>' + [0, 1, 2].map(r => [0, 1, 2, 3].map(c => `<path d="M${11 + c * 9} ${14 + r * 9}l2 6 2-6z" fill="#f08a30"/><path d="M${13 + c * 9} ${14 + r * 9}v-3" stroke="#5f9a3a" stroke-width="1.5"/>`).join('')).join(''),
  speed: '<path d="M4 38h40" stroke="#8a7a6a" stroke-width="2" stroke-dasharray="4 3"/><ellipse cx="22" cy="28" rx="13" ry="8" fill="#7cc46a" stroke="#3f7a35" stroke-width="1.5"/><path d="M14 28h16M22 21v14" stroke="#3f7a35"/><circle cx="37" cy="26" r="4.5" fill="#9ed27c" stroke="#3f7a35"/><circle cx="38.5" cy="25" r="1"/><path d="M12 34l-2 4M30 34l2 4" stroke="#3f7a35" stroke-width="2.5"/>'
});
/* ---------- 12 大類 ---------- */
TB_CATS.length = 0; [['all', '全部'], ['num', '數字'], ['calc', '四則'], ['round', '概數'], ['frac', '分數'], ['dec', '小數'], ['fm', '因倍'], ['ratio', '比例'], ['geo', '幾何'], ['solid', '立體'], ['time', '時間'], ['stat', '統計'], ['solve', '解題']].forEach(c => TB_CATS.push(c));
Object.assign(TB_CAT, { nline: 'num', tenframe: 'num', base10: 'num', vboard: 'calc', array: 'calc', share: 'calc', fcalc: 'calc', eqbal: 'calc', round: 'round', fbar: 'frac', fpie: 'frac', farea: 'frac', fcut: 'frac', fnline: 'frac', recip: 'frac', fshare: 'frac', mixconv: 'frac', ribbon: 'frac', fconv: 'dec', dec: 'dec', grid100: 'dec',
  hboard: 'fm', facblock: 'fm', ftree: 'fm', venn: 'fm', rabbits: 'fm', sdiv: 'fm', ratio: 'ratio', scale2: 'ratio', scalemap: 'ratio', protractor: 'geo', area: 'geo', circle: 'geo', unroll: 'geo', ruler: 'geo', unit: 'geo', cube: 'solid', net: 'solid', cup: 'solid', balance: 'solid', clock: 'time', speed: 'time', chart: 'stat', simplify: 'solve', scene: 'solve' });
Object.assign(TB_REL, { round: ['nline', 'base10', 'scene'], eqbal: ['fcalc', 'vboard'], scale2: ['ratio', 'fbar', 'sdiv'], sdiv: ['venn', 'rabbits', 'ftree'] });
TB_REL.venn = ['sdiv', 'hboard', 'ftree']; TB_REL.rabbits = ['sdiv', 'hboard', 'nline']; TB_REL.ftree = ['sdiv', 'hboard', 'venn']; TB_REL.ratio = ['scale2', 'fbar', 'grid100'];
[2, 3, 4, 5, 6].forEach(g => { const L = TB_GRADE[g]; ['fcalc'].forEach(k => { if (!L.includes(k)) L.push(k); }); });
[3, 4, 5, 6].forEach(g => ['round', 'ribbon'].forEach(k => { if (!TB_GRADE[g].includes(k)) TB_GRADE[g].push(k); })); [5, 6].forEach(g => ['sdiv', 'scale2', 'eqbal'].forEach(k => { if (!TB_GRADE[g].includes(k)) TB_GRADE[g].push(k); }));
TB_UNIT.unshift([/概數|四捨五入|無條件/, [3, 4, 5, 6], ['round', 'nline', 'base10']], [/最簡單整數比|相等的比|比與比值|比值/, [6], ['scale2', 'ratio']], [/約分|擴分|最簡分數/, [4, 5, 6], ['scale2', 'fbar']], [/短除|公因數|公倍數/, [5, 6], ['sdiv', 'venn', 'rabbits']]);
/* ---------- 推薦規則（取整情境、最簡比、未知數、短除、純四則算式） ---------- */
const tbSuggest2 = tbSuggest;
tbSuggest = function (q, A, list) { const t = (q.text || '').replace(/<[^>]+>/g, ' '), has = k => list.includes(k) ? k : null;
  if (/青蛙|跳.{0,4}格|數線上/.test(t) && has('nline')) return 'nline';
  if (/概數|四捨五入|無條件捨去|無條件進入|取到.{0,3}位|約.{0,3}位/.test(t) && has('round')) return 'round';
  if (/(至少|最少).{0,10}(輛|艘|台|個|張|趟|次|箱|盒|桌|條|包)|每.{0,4}(車|船|桌|箱|盒|袋).{0,6}(坐|載|裝|放)/.test(t) && list.includes('scene')) return 'scene';
  if (/(繩子|緞帶|彩帶|鐵絲|布|木條|水管).{0,24}每.{0,4}(段|條)|剪成.{0,6}段|最多.{0,8}(段|條)/.test(t) && has('ribbon') && !/class="frac"/.test(q.text || '') ) return 'ribbon';
  if (/最簡單?整數比|化簡|比值/.test(t) && /\d\s*[：:]\s*\d/.test(t) && has('scale2')) return 'scale2';
  if (/約分|擴分|最簡分數/.test(t) && has('scale2') && tbFracs(q).length === 1) return 'scale2';
  if ((q.eq || /<i>x<\/i>|\bx\b/.test(q.text || '')) && /[＝=]/.test(t) && has('eqbal')) return 'eqbal';
  if (/短除/.test(t) && has('sdiv')) return 'sdiv';
  const r = tbSuggest2(q, A, list);
  if ((r === 'vboard' || r === 'base10' || !r) && has('fcalc')) { const E = qExpr(q); if (E && E.filter(x => ['+', '-', '×', '÷'].includes(x)).length >= 2) return 'fcalc'; }
  return r; };
/* 生活應用：取整情境（至少／最多／完整） */
(() => { const S0 = scParse; scParse = function (q) { const P = S0(q), t = P.t; const m = t.match(/每\s*(?:輛|艘|台|個|張)?\s*(車|船|桌|箱|盒|袋|籃|組)\S{0,6}?(?:坐|載|裝|放)\s*(\d+)/); if (m) { P.mode = 'pack'; P.box = (SC_BOX.find(([k]) => k === m[1]) || [m[1], m[1] === '車' ? '🚌' : m[1] === '船' ? '⛵' : '📦']); P.packG = +m[2]; } P.atLeast = /至少|最少|都要/.test(t); P.atMost = /最多|完整|最多可以/.test(t); return P; };
  const I0 = TOOLS.scene.init; TOOLS.scene.init = function (q, force) { const S = I0(q, force), P = scParse(q); if (S.mode === 'pack') { if (P.packG) { S.g = P.packG; S.a = Math.max(...P.vals.filter(v => v !== P.packG), S.g + 1); S.bn = P.box[0]; S.be = P.box[1]; } S.part = false; S.atLeast = P.atLeast; S.atMost = P.atMost; } return S; };
  const H0 = TOOLS.scene.html; TOOLS.scene.html = function (S) { let h = H0(S); if (S.mode === 'pack') { const left = S.a - S.boxes * S.g; const PK = /<div class="tbrow"><button class="tbb [^"]*" data-ta="pk"/; if (S.part) h = h.replace(PK, m => `<div class="scboxes"><div class="scbox part"><span class="be">${S.be}</span><small>沒坐滿</small><div>${scIcons(left, S.e)}</div></div></div>` + m); if (left > 0 && left < S.g) h = h.replace(PK, m => m.replace('<div class="tbrow">', `<div class="tbrow">${tbBtn('part', 0, S.part ? '拿掉沒坐滿的那一' + S.bn : `剩下的也放進一${S.bn}`, 'sm')}`)); } return h; };
  const A0 = TOOLS.scene.act; TOOLS.scene.act = function (S, a, v) { if (a === 'part' && S.mode === 'pack') { const left = S.a - S.boxes * S.g; if (!(left > 0 && left < S.g)) return false; S.part = !S.part; return; } if (S.mode === 'pack' && (a === 'pk' || a === 'g' || a === 'a')) S.part = false; return A0(S, a, v); };
  const R0 = TOOLS.scene.read; TOOLS.scene.read = function (S) { if (S.mode === 'pack' && !S.msg) { const left = S.a - S.boxes * S.g; if (left > 0 && left < S.g) return S.part ? `滿的 ${S.boxes} ${S.bn}，加上沒坐滿的 1 ${S.bn}` : `裝滿 <b>${S.boxes}</b> ${S.bn}，還剩 <b>${left}</b> 個${S.atLeast ? `——題目問「至少」，剩下的也需要一${S.bn}嗎？` : S.atMost ? '——題目問「最多／完整」，不滿的算不算？' : ''}`; } return R0(S); };
  const C0 = TOOLS.scene.check; TOOLS.scene.check = function (S) { if (S.mode === 'pack') { const left = S.a - S.boxes * S.g; if (left >= S.g) return '還可以再裝滿一' + S.bn; if (left > 0) { if (S.atLeast) return S.part ? `✔ 剩下的 ${left} 個也有${S.bn}了，數一數一共幾${S.bn}（無條件進入）` : `剩下的 ${left} 個還沒有${S.bn}喔！題目問「至少」，每一個都要有位置`; if (S.atMost) return S.part ? `「完整」的才算，沒裝滿的那一${S.bn}不能算（無條件捨去）` : `✔ 不滿一${S.bn}的不算，數一數裝滿幾${S.bn}（無條件捨去）`; } } return C0(S); };
})();
/* 繩子切割器：也接受整數與小數（5.8 公尺每段 2 公尺） */
(() => { const I0 = TOOLS.ribbon.init; TOOLS.ribbon.init = function (q) { const S = I0(q), t = (q.text || '').replace(/<[^>]+>/g, ' '); if (!tbFracs(q).length) { const L = [...t.matchAll(/(\d+(?:\.\d+)?)\s*(公尺|公分|公里|公升|公斤)/g)].map(m => [m[1], m[2]]); if (L.length >= 2) { const a = Q.of(L[0][1] === L[1][1] ? L[0][0] : L[0][0]), b = Q.of(L[1][0]); const big = Q.sub(a, b).n >= 0 ? [a, b] : [b, a]; S.a = { n: big[0].n, d: big[0].d }; S.b = { n: big[1].n, d: big[1].d }; S.u = L[0][1]; S.dec = true; } } S.atMost = /最多|完整/.test(t); return S; };
  const R0 = TOOLS.ribbon.read; TOOLS.ribbon.read = function (S) { let r = R0(S); if (S.dec) r = r.replace(/<span class="frac"><b>(\d+)<\/b><i>(\d+)<\/i><\/span>/g, (m, n, d) => Q.str(Q.mk(+n, +d), 1)); if (S.atMost) r = r.replace(/不夠一段了 — 剩下的是一段的幾分之幾？/, '不夠一段了——題目問「完整」的段數，這一小段算不算？'); return r; };
  const H0 = TOOLS.ribbon.html; TOOLS.ribbon.html = function (S) { let h = H0(S); if (S.dec) h = h.replace(/<div class="tbrow"><span class="tbfs">[\s\S]*?<\/span><\/span><\/div>/, ''); return h + (S.dec ? `<p class="fdtip">長度：全長 ${Q.str(S.a, 1)} ${S.u}，每段 ${Q.str(S.b, 1)} ${S.u}</p>` : ''); };
  const C0 = TOOLS.ribbon.check; TOOLS.ribbon.check = function (S) { const r = C0(S); return S.atMost && /剩下一小段/.test(r) ? `✔ 剪了 ${S.c} 段完整的，剩下的不夠一段，不能算完整的一段（無條件捨去）` : r; };
})();
/* ---------- 學生模式：探索／引導／挑戰／認證 ---------- */
TBSET.smode = TBSET.smode || 'explore'; if (TBSET.order === undefined) TBSET.order = 1;
const TB_SMODES = [['explore', '探索模式', '自由選擇工具，不限制操作次數'], ['guide', '引導模式', '題目出現就給第一層線索，並打開建議的教具'], ['challenge', '挑戰模式', '提示最多到第二層，不顯示一步一步解法'], ['certify', '認證模式', '不能看提示，完整記錄操作歷程']];
(() => { const S0 = tbSettings; tbSettings = function () { S0(); const box = document.getElementById('mbox'); if (!box) return; const h3 = [...box.querySelectorAll('h3')].find(x => /其他顯示設定/.test(x.textContent)); const div = document.createElement('div'); div.innerHTML = `<h3>學生模式</h3><div class="tbmodes">${TB_SMODES.map(([k, n, d]) => `<button class="tbmode ${TBSET.smode === k ? 'on' : ''}" data-smm="${k}"><b>${n}</b><small>${d}</small>${TBSET.smode === k ? '<i>✔</i>' : ''}</button>`).join('')}</div><div class="tbsws" style="margin-top:6px"><label class="tbsw"><span>四則運算板：顯示運算順序提示</span><input type="checkbox" data-sk2="order" ${TBSET.order ? 'checked' : ''}><i></i></label></div>`; if (h3) h3.before(div); else box.appendChild(div);
    div.querySelectorAll('[data-smm]').forEach(x => x.onclick = () => { TBSET.smode = x.dataset.smm; tbSaveSet(); sfx('tap'); tbSettings(); }); div.querySelectorAll('[data-sk2]').forEach(x => x.onchange = () => { TBSET[x.dataset.sk2] = x.checked ? 1 : 0; tbSaveSet(); if (TB.q) tbRender(); }); }; })();
const tbLate = () => (() => { const G0 = guideHint; guideHint = function (q, lv) { if (TBSET.smode === 'challenge') lv = Math.min(lv, 2); return G0(q, lv).replace(TBSET.smode === 'challenge' && lv >= 2 ? /<div class="hintL"><button data-hg="more">[^<]*<\/button><\/div>/ : /$^/, ''); };
  const H0 = showHint; showHint = function (v) { if (TBSET.smode === 'certify') { toast('認證模式不能看提示，加油！'); return; } return H0(v); };
  const D0 = tbDockSync; tbDockSync = function (on) { D0(on); if (on && TB.q && TBSET.smode === 'guide' && CUR && !CUR.tries && !CUR.hl) { if (TB.sug && TB.k !== TB.sug) tbOpen(TB.sug); setTimeout(() => { if (TB.q === CUR.qs[CUR.i] && !CUR.hl) showHint(true); }, 60); } const hb = document.getElementById('hintBtn'); if (hb) hb.style.display = TBSET.smode === 'certify' ? 'none' : ''; }; })(); if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tbLate); else tbLate();

/* ================= 🐘 森林倍數魔法工坊（quantity-comparison）：基準量 × 倍數 ＝ 比較量 ================= */
/* 一套共用規則，換主題物件（蘋果、胡蘿蔔、積木、彩帶）就是不同玩法；支援整數倍、小數倍、分數倍、比…多／少 */
function qcParse(q) {
  const raw = (q.text || ''), t = raw.replace(/<span class="mixn">(\d+)<span class="frac"><b>(\d+)<\/b><i>(\d+)<\/i><\/span><\/span>/g, ' $1_$2/$3 ').replace(/<span class="frac"><b>(\d+)<\/b><i>(\d+)<\/i><\/span>/g, ' $1/$2 ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  let k = null, km = t.match(/(\d+_\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)\s*倍/), pm = t.match(/(\d+(?:\.\d+)?)\s*[%％]/), fm = t.match(/的\s*(\d+\/\d+)(?!\s*倍)/);
  if (km) k = Q.of(km[1]); else if (pm) k = Q.mk(Math.round(+pm[1] * 100), 10000); else if (fm) k = Q.of(fm[1]);
  const dir = /比.{0,12}多/.test(t) ? 1 : /比.{0,12}少/.test(t) ? -1 : 0;
  const nums = [...t.matchAll(/(\d+_\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)/g)].map(m => ({ s: m[1], at: m.index })).filter(n => !(km && n.at === t.indexOf(km[1], Math.max(0, km.index - 1))) && !(pm && n.s === pm[1]) && !(fm && n.s === fm[1]));
  let mode = /幾倍|多少倍|百分之幾|幾分之幾|是多少[%％]/.test(t) ? 'times' : 'cmp';
  if (mode === 'cmp' && nums.length) { const m = t.match(/([一-龥]{1,4})是\s*([一-龥]{1,6}?)\s*的\s*(?:[\d/._]+\s*倍|\d+\/\d+)/);
    if (m) { const X = m[1].slice(-2), Y = m[2].slice(-2), before = t.slice(Math.max(0, nums[0].at - 8), nums[0].at); if (before.includes(X) && !before.includes(Y)) mode = 'base'; }
    else if (/([\d/._]+)\s*[^\d，。]{0,4}[，,]?\s*是\s*[一-龥]{1,6}的\s*(?:[\d/._]+\s*倍|\d+\/\d+)/.test(t)) mode = 'base'; }
  const v = nums.map(n => Q.of(n.s)).filter(Boolean);
  let base = Q.mk(12), cmp = Q.mk(36);
  if (mode === 'cmp') { base = v[0] || base; } else if (mode === 'base') { cmp = v[0] || cmp; } else { if (v.length >= 2) { const isp = t.indexOf('是'), A = nums.find(n => n.at < isp), B = nums.find(n => n.at > isp); if (A && B && isp > 0) { cmp = Q.of(A.s); base = Q.of(B.s); } else { const s = v.slice(0, 2).sort((a, b) => a.n * b.d - b.n * a.d); base = s[0]; cmp = s[1]; } } }
  const P = typeof scParse === 'function' ? scParse(q) : null;
  return { mode, k: k || Q.mk(3), kf: !!((km && km[1].includes('/')) || (!km && !pm && fm)), kp: !km && !!pm, dir, base, cmp, e: P && P.obj[0].length > 1 ? P.obj[1] : '🍎' };
}
const qcK = S => S.kp ? `${Math.round(S.k.n / S.k.d * 10000) / 100}%` : Q.str(S.k, !S.kf).replace(/<span class="frac"><b>(\d+)<\/b><i>(\d+)<\/i><\/span>/, '$1/$2');
Object.assign(TOOLS, {
  qcomp: { n: '森林倍數魔法工坊', ic: '🐘', tip: '基準量是「拿來比的那一個」（1 倍），比較量是「被比的那一個」。比較量 ＝ 基準量 × 倍數。求比較量：把基準量複製幾組；求基準量：把比較量平均分成幾份；求倍數：用基準量去量比較量。',
    init(q) { const P = qcParse(q); return { mode: P.mode, k: P.k, kf: P.kf, kp: P.kp, dir: P.dir, base: P.base, cmp: P.cmp, e: P.e, w: 0, p: 0, d: P.k.d > 1 ? P.k.d : 2, split: 1, back: 1, meas: 0, en: { a: '', b: '', k: '' }, ent: 'a', msg: '' }; },
    _known(S) { return S.mode === 'cmp' ? ['base', 'k'] : S.mode === 'base' ? ['cmp', 'k'] : ['base', 'cmp']; },
    _bar(len, max, col, label, parts, opt = {}) { const W = 280, w = Math.max(6, W * len / max); let s = `<div class="qcbar"><small>${label}</small><svg viewBox="0 0 ${W + 4} 30" preserveAspectRatio="xMinYMid meet" style="flex:1;width:100%;max-width:${W + 4}px;height:30px"><rect x="2" y="3" width="${w}" height="24" rx="5" fill="${col}" stroke="#8a6a4a" stroke-width="1.2"/>`;
      (parts || []).forEach(([x0, x1, c, txt]) => { s += `<rect x="${2 + W * x0 / max}" y="3" width="${W * (x1 - x0) / max}" height="24" fill="${c}" stroke="#8a6a4a" stroke-width="1" ${opt.dash ? 'stroke-dasharray="4 3"' : ''}/>${txt ? `<text x="${2 + W * (x0 + x1) / 2 / max}" y="20" font-size="11" text-anchor="middle" font-weight="900" fill="#4a3a2a">${txt}</text>` : ''}`; });
      return s + '</svg></div>'; },
    _icons(n, e, cls = '') { return n > 0 && n <= 40 && Number.isInteger(n) ? `<div class="qcic ${cls}">${scIcons(n, e)}</div>` : ''; },
    html(S) { const T = TOOLS.qcomp, B = S.base.n / S.base.d, C = S.cmp.n / S.cmp.d, K = S.k.n / S.k.d, lab = x => Q.str(x, 1);
      const modes = `<div class="tbrow">${[['cmp', '求比較量'], ['base', '求基準量'], ['times', '求倍數']].map(([m, n]) => tbBtn('mode', m, n, S.mode === m ? 'on sm' : 'sm')).join('')}${tbBtn('dir', 0, S.dir === 1 ? '比…多' : S.dir === -1 ? '比…少' : '是…的幾倍', 'sm')}</div>`;
      let h = modes + `<p class="fdtip">${S.dir ? `比較量 ＝ 基準量 ${S.dir > 0 ? '＋' : '－'} 基準量 × ${qcK(S)}（「比…${S.dir > 0 ? '多' : '少'}」要先算多出（少掉）的部分）` : '比較量 ＝ 基準量 × 倍數'}</p>`;
      if (S.mode === 'cmp') { const built = S.dir < 0 ? 1 - S.p / S.d : (S.dir > 0 ? 1 : 0) + S.w + S.p / S.d, max = Math.max(B * Math.max(built, K + (S.dir > 0 ? 1 : 0), 1), B) * 1.02, parts = [];
        let x = 0; if (S.dir > 0) { parts.push([0, B, '#f9c6da', '原來']); x = B; } for (let i = 0; i < S.w; i++) { parts.push([x, x + B, '#bfe0f7', `第${i + 1}組`]); x += B; } for (let i = 0; i < S.p && S.dir >= 0; i++) { parts.push([x, x + B / S.d, '#dff0fb', `1/${S.d}`]); x += B / S.d; }
        if (S.dir < 0) { for (let i = 0; i < S.d; i++) parts.push([i * B / S.d, (i + 1) * B / S.d, i >= S.d - S.p ? '#eee' : '#bfe0f7', i >= S.d - S.p ? '✂' : '']); }
        h += T._bar(B, max, '#f9c6da', `基準量 ${lab(S.base)}`, [[0, B, '#f9c6da', lab(S.base)]]) + T._icons(B, S.e) + T._bar(Math.max(built, 0) * B, max, '#fff', '比較量 ？', parts, { dash: false });
        if (Number.isInteger(B) && B <= 20 && S.dir === 0 && !S.p) h += `<div class="qcgroups">${Array.from({ length: S.w }, (_, i) => `<div class="qcg"><small>第 ${i + 1} 組</small>${scIcons(B, S.e)}</div>`).join('')}</div>`;
        h += `<div class="tbrow">${S.dir >= 0 ? tbBtn('copy', 1, '📋 複製一組基準量') + tbBtn('copy', -1, '拿走一組', 'sm') : ''}${tbStep('d', S.d, '切成幾等份')}${tbBtn('part', 1, S.dir < 0 ? '✂ 拿掉一份' : '➕ 加一份', 'sm')}${tbBtn('part', -1, S.dir < 0 ? '放回一份' : '拿走一份', 'sm')}</div>`; }
      if (S.mode === 'base') { const n = S.split, max = Math.max(C, C / Math.max(K, .01)) * 1.02, partsC = Array.from({ length: n }, (_, i) => [i * C / n, (i + 1) * C / n, i % 2 ? '#bfe0f7' : '#d6ecfb', '？']), each = C / n, partsB = Array.from({ length: S.back }, (_, i) => [i * each, (i + 1) * each, '#f9c6da', '？']);
        h += T._bar(C, max, '#bfe0f7', `比較量 ${lab(S.cmp)}`, partsC) + (Number.isInteger(C) && C <= 40 && Number.isInteger(C / n) ? `<div class="qcgroups">${Array.from({ length: n }, (_, i) => `<div class="qcg"><small>第 ${i + 1} 份</small>${scIcons(C / n, S.e)}</div>`).join('')}</div>` : '') + T._bar(each * S.back, max, '#fff', '基準量 ？', partsB);
        h += `<div class="tbrow">${tbStep('split', S.split, '比較量平均分成幾份')}${S.k.d > 1 ? tbStep('back', S.back, '基準量要幾份') : ''}</div>`; }
      if (S.mode === 'times') { const max = Math.max(B, C) * 1.02, parts = []; let x = 0; for (let i = 0; i < S.meas && x + B <= C + 1e-9; i++) { parts.push([x, x + B, i % 2 ? '#f9c6da' : '#fbd9e6', `${i + 1}`]); x += B; } const left = C - S.meas * B;
        if (S.meas && left > 1e-9 && left < B) for (let i = 0; i < S.d; i++) { const a = x + i * B / S.d; if (a + B / S.d <= C + 1e-9) parts.push([a, a + B / S.d, '#ffe9a8', '']); }
        h += T._bar(B, max, '#f9c6da', `基準量 ${lab(S.base)}`, [[0, B, '#f9c6da', lab(S.base)]]) + T._bar(C, max, '#bfe0f7', `比較量 ${lab(S.cmp)}`, parts) + `<div class="tbrow">${tbBtn('meas', 1, '📏 用基準量量一次')}${tbBtn('meas', 0, '重新量', 'sm')}${S.meas && left > 1e-9 && left < B ? tbStep('d', S.d, '剩下的部分：把基準量切成幾份來比') : ''}</div>`; }
      const kn = T._known(S); h += `<details class="rdin"><summary>✏️ 改題目的數</summary>${tbIn(S, [['a', kn[0] === 'base' ? '基準量' : '比較量'], ['b', kn[1] === 'k' ? '倍數' : '比較量']])}<div class="tbrow">${tbBtn('setv', 0, '用這兩個數', 'sm')}</div></details>`;
      return h; },
    read(S) { if (S.msg) return '⚠️ ' + S.msg; const lab = x => Q.str(x, 1).replace(/<[^>]+>/g, '');
      if (S.mode === 'cmp') { if (S.dir < 0) return `基準量切成 ${S.d} 份，拿掉了 ${S.p} 份，剩下的就是比較量`; return S.w || S.p ? `比較量現在是基準量的 ${S.dir > 0 ? '1 ＋ ' : ''}${S.w}${S.p ? ` 又 ${S.p}/${S.d}` : ''} 組。題目說幾倍？` : `題目說比較量是基準量的 ${qcK(S)} 倍${S.dir > 0 ? '「多」' : ''}，複製幾組基準量？`; }
      if (S.mode === 'base') return S.k.d > 1 ? `比較量是基準量的 ${qcK(S)} 倍：先把比較量平均分成 ${S.k.n} 份（每份是基準量的 1/${S.k.d}），再拿 ${S.k.d} 份還原成基準量` : `比較量是基準量的 ${qcK(S)} 倍，也就是 ${qcK(S)} 份。比較量平均分成幾份？其中 1 份就是基準量`;
      const B = S.base.n / S.base.d, C = S.cmp.n / S.cmp.d, left = C - S.meas * B; return !S.meas ? '用基準量一段一段去量比較量' : left > 1e-9 && left < B ? `量了 <b>${S.meas}</b> 次，剩下一小段不夠一個基準量——它是基準量的幾分之幾？` : left <= 1e-9 ? `剛好量了 <b>${S.meas}</b> 次！` : `量了 ${S.meas} 次，還可以再量`; },
    act(S, a, v) { S.msg = ''; const k = tbKey(S, a, v); if (k) return k; const B = S.base.n / S.base.d, C = S.cmp.n / S.cmp.d;
      if (a === 'mode') { if (S.mode === v) return false; Object.assign(S, { mode: v, w: 0, p: 0, split: 1, back: 1, meas: 0 }); return; }
      if (a === 'dir') { S.dir = S.dir === 0 ? 1 : S.dir === 1 ? -1 : 0; S.w = 0; S.p = 0; return; }
      if (a === 'copy') { const nw = S.w + v; if (nw < 0 || nw > 12) return false; S.w = nw; return; }
      if (a === 'd') { const nv = tbClamp(S.d + v, 2, 12); if (nv === S.d) return false; S.d = nv; S.p = 0; return; }
      if (a === 'part') { const np = S.p + v; if (np < 0 || np > (S.dir < 0 ? S.d : S.d - 1)) return false; S.p = np; return; }
      if (a === 'split' || a === 'back') { const nv = tbClamp(S[a] + v, 1, 20); if (nv === S[a]) return false; S[a] = nv; return; }
      if (a === 'meas') { if (!v) { if (!S.meas) return false; S.meas = 0; return; } if ((S.meas + 1) * B > C + 1e-9) { S.msg = '剩下的不夠一個基準量了'; return 'nosave'; } S.meas++; return; }
      if (a === 'setv') { const x = qIn(S, 'a'), y = qIn(S, 'b'); if (!x || !y || x.n <= 0 || y.n <= 0) { S.msg = '兩個數都要填（可以是整數、小數或分數）'; return 'nosave'; } const kn = TOOLS.qcomp._known(S); S[kn[0]] = x; S[kn[1]] = y; Object.assign(S, { w: 0, p: 0, split: 1, back: 1, meas: 0, d: S.k.d > 1 ? S.k.d : S.d }); return; } return false; },
    check(S) { const K = S.k, lab = x => x === K ? qcK(S) : Q.str(x, 1).replace(/<[^>]+>/g, '');
      if (S.mode === 'cmp') { if (S.dir < 0) { const want = K; return S.p * want.d === want.n * S.d ? `✔ 拿掉了基準量的 ${lab(K)}，剩下的就是比較量！算算看是多少` : `題目說「少 ${lab(K)}」，要拿掉基準量的幾分之幾？`; }
        const built = Q.mk(S.w * S.d + S.p, S.d); return Q.eq(built, K) ? `✔ 比較量做好了：${S.dir > 0 ? '原來 1 份再加上 ' : ''}${lab(K)} 組基準量！現在算算看一共是多少（基準量 × ${S.dir > 0 ? `(1 ＋ ${lab(K)})` : lab(K)}）` : `現在是 ${Q.str(built, !S.kf).replace(/<span class="frac"><b>(\d+)<\/b><i>(\d+)<\/i><\/span>/, '$1/$2')} 組，題目說 ${lab(K)} 倍，再調整看看${K.d > 1 && built.d !== K.d ? `（試試切成 ${K.d} 等份）` : ''}`; }
      if (S.mode === 'base') return K.d > 1 ? (S.split === K.n && S.back === K.d ? `✔ 先分成 ${K.n} 份，再還原 ${K.d} 份——算算看基準量是多少` : `先把比較量平均分成 ${K.n} 份，再讓基準量拿 ${K.d} 份`) : (Q.eq(Q.mk(S.split), K) ? `✔ 平均分成 ${S.split} 份，其中 1 份就是基準量！算算看是多少` : `比較量是基準量的 ${lab(K)} 倍，要平均分成幾份？`);
      const B = S.base.n / S.base.d, C = S.cmp.n / S.cmp.d, left = C - S.meas * B; return left >= B - 1e-9 ? '還可以再量' : left <= 1e-9 ? `✔ 剛好量了 ${S.meas} 次，比較量是基準量的 ${S.meas} 倍` : `✔ 量了 ${S.meas} 次還剩一小段，倍數是 ${S.meas} 又「剩下的是基準量的幾分之幾」`; } }
});
TB_IC.qcomp = '<rect x="4" y="10" width="18" height="10" rx="3" fill="#f9c6da" stroke="#c0567a"/><rect x="4" y="26" width="18" height="10" rx="3" fill="#bfe0f7" stroke="#3a7ab0"/><rect x="22" y="26" width="18" height="10" rx="3" fill="#bfe0f7" stroke="#3a7ab0"/><rect x="40" y="26" width="5" height="10" rx="2" fill="#dff0fb" stroke="#3a7ab0"/><text x="33" y="19" font-size="9" font-weight="900" fill="#7a4fb0">×2.?</text>';
TB_CAT.qcomp = 'ratio'; TB_REL.qcomp = ['ratio', 'fbar', 'grid100'];
[4, 5, 6].forEach(g => { if (!TB_GRADE[g].includes('qcomp')) TB_GRADE[g].push('qcomp'); });
TB_UNIT.unshift([/基準量|比較量|倍數的應用|幾倍/, [4, 5, 6], ['qcomp', 'ratio', 'fbar']]);

/* ================= 🐘 比較量與基準量森林工坊（取代原本的「森林倍數魔法工坊」，工具代號仍是 qcomp） =================
 * 教學順序：先找基準量 → 再看倍數關係 → 最後求未知量。
 * 「是……的幾倍」和「比……多（少）幾倍」分成兩種關係：多 1.2 倍 → 總倍數 2.2；少 0.2 倍 → 總倍數 0.8。
 * 流程：①讀題圈出數量 ②指定基準量 ③選擇關係 ④操作量條 ⑤列出算式 ⑥檢查（關係圖 → 算式 → 答案）。
 * 全部用分數精確計算（Q），工具不會自動算出答案。 */
function qcTags(q) {
  const t = (q.text || '').replace(/<span class="mixn">(\d+)<span class="frac"><b>(\d+)<\/b><i>(\d+)<\/i><\/span><\/span>/g, ' $1_$2/$3 ').replace(/<span class="frac"><b>(\d+)<\/b><i>(\d+)<\/i><\/span>/g, ' $1/$2 ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  const tags = [], segs = []; let last = 0;
  for (const m of t.matchAll(/(\d+_\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)(\s*[%％])?/g)) {
    const v0 = Q.of(m[1]); if (!v0) continue; const v = m[2] ? Q.mul(v0, Q.mk(1, 100)) : v0;
    segs.push(t.slice(last, m.index)); segs.push({ i: tags.length }); tags.push({ s: m[1].replace('_', ' ') + (m[2] ? '%' : ''), v }); last = m.index + m[0].length;
  }
  segs.push(t.slice(last)); return { t, tags, segs };
}
/* 角色判斷加強：用「X 是 Y 的 k 倍」的 X、Y 名稱比對每個數字前面的字，決定它是比較量還是基準量 */
function qcParse2(q) {
  const P = qcParse(q), G = qcTags(q), t = G.t, m = t.match(/([一-龥]{1,6})(?:的[一-龥]{1,3})?\s*(?:比|是)\s*([一-龥]{1,6}?)\s*(?:的\s*)?(?:多|少)?\s*(?:(?:[\d/._]+|幾|多少)\s*倍|\d+\/\d+)/);
  if (!m) return P;
  const X = m[1], Y = m[2], lcs = (a, b) => { let best = 0; for (let i = 0; i < a.length; i++) for (let j = i + 1; j <= a.length; j++) if (j - i > best && b.includes(a.slice(i, j))) best = j - i; return best; };
  let cmpV = null, baseV = null; const kAt = t.search(/[\d/._]+\s*倍/);
  [...t.matchAll(/(\d+_\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)(?!\s*倍)(?!\s*[%％])/g)].forEach(n => { if (Math.abs(n.index - kAt) < 2) return; const v = Q.of(n[1]); if (!v || Q.eq(v, P.k)) return;
    const st = Math.max(t.lastIndexOf('，', n.index), t.lastIndexOf(',', n.index), t.lastIndexOf('、', n.index), t.lastIndexOf('。', n.index)) + 1, cl = t.slice(st, n.index);
    const sx = lcs(X, cl), sy = lcs(Y, cl); if (sx > sy && !cmpV) cmpV = v; else if (sy > sx && !baseV) baseV = v; });
  if (P.mode === 'times') return cmpV && baseV ? Object.assign(P, { cmp: cmpV, base: baseV }) : P;
  if (cmpV && !baseV) return Object.assign(P, { mode: 'base', cmp: cmpV });
  if (baseV && !cmpV) return Object.assign(P, { mode: 'cmp', base: baseV });
  return P;
}
const QC_ROLE = { base: ['基準量', '#e2557f', '#ffe1ea'], cmp: ['比較量', '#2f7fc0', '#dcefff'], k: ['倍數', '#8a5ad0', '#efe5ff'] };
const QC_REL = { 0: '是……的幾倍', 1: '比……多幾倍', '-1': '比……少幾倍' };
const qcS = x => x ? Q.str(x, 1).replace(/<span class="frac"><b>(\d+)<\/b><i>(\d+)<\/i><\/span>/g, '$1/$2').replace(/<[^>]+>/g, '') : '？';
const qcV = x => x ? x.n / x.d : 0;
function qcT(S) { /* 題目的總倍數（比較量是基準量的幾倍） */ if (S.mode === 'times') return Q.div(S.cmp, S.base); return S.rel0 > 0 ? Q.add(Q.mk(1), S.k) : S.rel0 < 0 ? Q.sub(Q.mk(1), S.k) : S.k; }
function qcM(S) { /* 學生目前做出來的倍數 */ return S.rel < 0 ? Q.sub(Q.mk(1), Q.mk(S.rem, S.den)) : Q.add(Q.mk(S.whole), Q.mk(S.num, S.den)); }
function qcNeed(S) { return S.mode === 'cmp' ? ['base', 'k'] : S.mode === 'base' ? ['cmp', 'k'] : ['base', 'cmp']; }
function qcRoleOk(S, r) { const i = S.role[r]; if (i == null) return false; const want = r === 'base' ? S.base : r === 'cmp' ? S.cmp : S.k; return Q.eq(S.tags[i].v, want); }
function qcSteps(S) {
  const s1 = qcNeed(S).filter(r => r !== 'base').every(r => qcRoleOk(S, r)), s2 = S.mode === 'base' ? S.bunk : qcRoleOk(S, 'base'), s3 = S.rel === S.rel0;
  const s4 = s3 && Q.eq(qcM(S), qcT(S)) && (S.rel0 <= 0 || S.mark), s5 = !!S.eqok; return [s1, s2, s3, s4, s5, !!S.done];
}
function qcBarSVG(rows, max) {
  const W = 300, L = 66; let y = 4, s = '';
  rows.forEach(r => { s += `<text x="0" y="${y + 17}" font-size="11" font-weight="900" fill="${r.c || '#4a3a2a'}">${r.lab}</text>`;
    if (r.outline) s += `<rect x="${L}" y="${y}" width="${W * r.outline / max}" height="24" rx="4" fill="none" stroke="#b08a60" stroke-width="1.5" stroke-dasharray="5 3"/>`;
    r.segs.forEach(([a, b, fill, txt, dash]) => { const x = L + W * a / max, w = Math.max(1, W * (b - a) / max); s += `<rect x="${x}" y="${y}" width="${w}" height="24" rx="3" fill="${fill}" stroke="#7a5a3a" stroke-width="1" ${dash ? 'stroke-dasharray="4 3"' : ''}/>${txt && w > 18 ? `<text x="${x + w / 2}" y="${y + 16}" font-size="10.5" text-anchor="middle" font-weight="900" fill="#3a2a1a">${txt}</text>` : ''}`; });
    if (r.brace) { const [a, b, txt, col] = r.brace, x1 = L + W * a / max, x2 = L + W * b / max; s += `<path d="M${x1} ${y + 28} q0 6 6 6 H${x2 - 6} q6 0 6 -6" fill="none" stroke="${col}" stroke-width="1.6"/><text x="${(x1 + x2) / 2}" y="${y + 46}" font-size="10.5" text-anchor="middle" font-weight="900" fill="${col}">${txt}</text>`; y += 20; }
    y += 32; });
  return `<svg class="qcsvg" viewBox="0 0 ${L + W + 6} ${y}" style="width:100%;max-width:${L + W + 6}px">${s}</svg>`;
}
function qcBars(S) {
  const B = qcV(S.base), C = qcV(S.cmp), M = qcM(S), m = qcV(M), T = qcV(qcT(S)), u = S.mode === 'base' ? (m > 0 ? C / m : C) : B, rows = [];
  const unitSegs = (len, unit, start = 0, cA = '#bfe0f7', cB = '#d8ecfb', lab = '1倍') => { const g = []; let x = start, i = 0; while (x + unit <= start + len + 1e-9 && i < 40) { g.push([x, x + unit, i % 2 ? cB : cA, lab]); x += unit; i++; } if (start + len - x > 1e-9) g.push([x, start + len, '#fff2b3', qcS(Q.mk(S.num, S.den)) + '倍']); return g; };
  const known = S.mode !== 'base', bLab = known ? qcS(S.base) : '？';
  rows.push({ lab: '基準量', c: QC_ROLE.base[1], segs: [[0, u, '#ffd3e0', `${bLab}（1倍）`]] });
  let cs = [], outline = 0, brace = null;
  if (S.rel < 0) { outline = u; const keep = u * m; cs = [[0, keep, '#bfe0f7', S.mode === 'cmp' ? '比較量 ？' : qcS(S.cmp)]]; if (keep < u - 1e-9) cs.push([keep, u, '#eeeeee', `少掉 ${qcS(Q.mk(S.rem, S.den))}倍`, 1]); }
  else if (S.rel > 0 && S.mark && S.whole >= 1) { cs = [[0, u, '#ffd3e0', '原來的1倍']].concat(unitSegs(u * (m - 1), u, u, '#c9efc0', '#ddf6d6', '多1倍')); brace = [u, u * m, `多出 ${qcS(Q.sub(M, Q.mk(1)))} 倍`, '#3c8a2c']; }
  else cs = unitSegs(u * m, u);
  if (!brace && S.mode !== 'cmp' && S.rel >= 0) brace = [0, C, `比較量 ${qcS(S.cmp)}`, QC_ROLE.cmp[1]];
  if (S.mode === 'base' || S.mode === 'times') { const Cs = cs.length ? cs : []; rows.push({ lab: '比較量', c: QC_ROLE.cmp[1], outline: S.rel < 0 ? outline : C, segs: S.mode === 'times' && S.rel >= 0 ? [[0, C, '#f3f8ff', qcS(S.cmp), 1]].concat(Cs) : Cs, brace }); }
  else rows.push({ lab: '比較量', c: QC_ROLE.cmp[1], outline, segs: cs, brace });
  const max = Math.max(u * Math.max(m, 1, S.rel < 0 ? 1 : 0), S.mode !== 'cmp' ? C : 0, u * Math.min(T, 6)) * 1.04 || 1;
  return qcBarSVG(rows, max);
}
function qcEqHtml(S) {
  return `<div class="qceq"><b>⑤ 列出算式</b><div class="tbrow">${tbIn(S, [['a', '數'], ['b', '數'], ['r', '答案']]).replace('<div class="ldpad">', `</div><div class="qcop">${tbBtn('op', '×', '×', S.op === '×' ? 'on sm' : 'sm')}${tbBtn('op', '÷', '÷', S.op === '÷' ? 'on sm' : 'sm')}<span>算式：<b>${S.en.a || '□'} ${S.op} ${S.en.b || '□'} ＝ ${S.en.r || '□'}</b></span></div><div class="ldpad">`)}</div></div>`;
}
Object.assign(TOOLS, {
  qcomp: { n: '比較量與基準量森林工坊', ic: '🐘', tip: '先找基準量（拿來比較的原來數量，就是 1 倍），再看倍數關係，最後求未知量。「是……的 1.2 倍」：比較量＝基準量×1.2；「比……多 1.2 倍」：比較量＝基準量×（1＋1.2）。',
    init(q) { const P = qcParse2(q), G = qcTags(q), km = (G.t.match(/(\d+)\.(\d+)\s*倍/) || [])[2];
      const den = P.k.d > 1 ? (km ? 10 ** Math.min(2, km.length) : P.k.d) : 2;
      return { mode: P.mode, k: P.k, kp: P.kp, kf: P.kf, base: P.base, cmp: P.cmp, rel0: P.dir, rel: null, e: P.e, t: G.t, tags: G.tags, segs: G.segs, role: {}, pick: P.mode === 'base' ? 'cmp' : 'base', bunk: false,
        whole: 0, num: 0, den, rem: 0, mark: false, op: '×', en: { a: '', b: '', r: '' }, ent: 'a', eqok: false, done: false, hl: 0, msg: '', fb: '', adv: false }; },
    html(S) {
      const st = qcSteps(S), ok = i => st[i] ? 'ok' : '', formal = typeof TB === 'object' && TB.formal;
      const modeDesc = { cmp: '知道基準量和倍數，求比較量', base: '知道比較量和倍數，反推基準量', times: '知道兩個量，求比較量是基準量的幾倍' };
      let h = `<div class="qcdef"><span><b style="color:${QC_ROLE.base[1]}">基準量</b>：拿來比較的原來數量（1 倍）</span><span><b style="color:${QC_ROLE.cmp[1]}">比較量</b>：拿來和基準量比較的數量</span></div>
        <div class="qcmodes">${[['cmp', '求比較量'], ['base', '求基準量'], ['times', '求倍數']].map(([m, n]) => `<button class="qcmode ${S.mode === m ? 'on' : ''}" data-ta="mode" data-tv="${m}">${n}${S.mode === m ? `<small>${modeDesc[m]}</small>` : ''}</button>`).join('')}</div>`;
      /* ①② 讀題、指定基準量 */
      h += `<div class="qcstep ${ok(0) && ok(1) ? 'ok' : ''}"><b>① 讀題圈出數量　② 指定基準量</b><div class="qcpick">先選：${['base', 'cmp', 'k'].map(r => `<button class="qcpk ${S.pick === r ? 'on' : ''}" style="--c:${QC_ROLE[r][1]};--b:${QC_ROLE[r][2]}" data-ta="pick" data-tv="${r}">${QC_ROLE[r][0]}</button>`).join('')}，再點題目裡的數字</div>
        <p class="qctext">${S.segs.map(x => typeof x === 'string' ? x.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])) : (() => { const r = Object.keys(S.role).find(k => S.role[k] === x.i); return `<button class="qctag ${r ? 'r-' + r : ''}" style="${r ? `--c:${QC_ROLE[r][1]};--b:${QC_ROLE[r][2]}` : ''}" data-ta="tag" data-tv="${x.i}">${S.tags[x.i].s}${r ? `<small>${QC_ROLE[r][0]}</small>` : ''}</button>`; })()).join('')}</p>
        ${S.mode === 'base' ? `<div class="tbrow">${tbBtn('bunk', 1, S.bunk ? '✔ 基準量是要求的「？」' : '基準量是要求的「？」（題目沒給）', S.bunk ? 'on sm' : 'sm')}</div>` : ''}</div>`;
      /* ③ 選擇關係 */
      h += `<div class="qcstep ${ok(2)}"><b>③ 選擇關係</b><div class="tbrow">${[0, 1, -1].map(r => tbBtn('rel', r, QC_REL[r], S.rel === r ? 'on sm' : 'sm')).join('')}</div>
        ${S.rel != null ? (() => { const kl = S.mode === 'times' ? '？' : qcS(S.k); return `<p class="qcrule">${S.rel === 0 ? `比較量 ＝ 基準量 × ${kl}` : S.rel > 0 ? `多出的部分 ＝ 基準量 × ${kl}；比較量 ＝ 基準量 ＋ 多出的部分 ＝ 基準量 ×（1 ＋ ${kl}）` : `少掉的部分 ＝ 基準量 × ${kl}；比較量 ＝ 基準量 － 少掉的部分 ＝ 基準量 ×（1 － ${kl}）`}</p>`; })() : ''}</div>`;
      /* ④ 操作量條 */
      if (S.rel != null) {
        const rel = S.rel, mode = S.mode; let btn = '';
        if (rel < 0) btn = `${S.whole ? '' : tbBtn('copy', 1, '📋 複製基準量')}${tbStep('rem', S.rem, `✂ 移除少掉的部分（1/${S.den} 為一份）`)}`;
        else btn = `${tbBtn('copy', 1, mode === 'times' ? '📏 複製基準量（量一次）' : mode === 'base' ? '📋 再多 1 倍' : '📋 複製基準量')}${tbStep('num', S.num, `🔧 調整倍數（再加幾個 1/${S.den}）`)}${rel > 0 ? tbBtn('mark', 1, S.mark ? '✔ 已標出多出的部分' : '🖍️ 標出多出的部分', S.mark ? 'on sm' : 'sm') : ''}`;
        const adv = `<details class="qcadv" ${S.adv ? 'open' : ''}><summary data-ta="advt" data-tv="1">進階操作</summary><div class="tbrow">${rel >= 0 ? tbBtn('copy', -1, '拿走一組', 'sm') : ''}${tbStep('den', S.den, '切成幾等份')}${rel >= 0 ? tbBtn('num', 1, '加一份', 'sm') + tbBtn('num', -1, '拿走一份', 'sm') : tbBtn('rem', -1, '放回一份', 'sm')}</div></details>`;
        const M = qcM(S); h += `<div class="qcstep ${ok(3)}"><b>④ 操作量條</b>${qcBars(S)}<p class="qcnow">現在：比較量是基準量的 <b>${qcS(M)}</b> 倍${rel > 0 && S.mark && S.whole >= 1 ? `（原來的 1 倍 ＋ 多出的 ${qcS(Q.sub(M, Q.mk(1)))} 倍）` : ''}</p><div class="tbrow">${btn}</div>${adv}</div>`;
      }
      /* ⑤ 算式 ⑥ 檢查 */
      h += `<div class="qcstep ${ok(4)}">${qcEqHtml(S)}</div>
        <div class="tbrow">${tbBtn('chk2', 1, '✅ 檢查', 'main')}${formal ? '' : tbBtn('hint', 1, `💡 提示${S.hl ? `（${S.hl}/3）` : ''}`, 'sm')}</div>
        ${S.hl && !formal ? `<div class="qchint">${['', '💡 題目拿哪個量當作 1 倍？「是誰的幾倍」的「誰」就是基準量。', '💡 比較量是原來的幾倍？有沒有多出或少掉的部分？「多幾倍」要把原來的 1 倍加回去。', '💡 你要求的量，應該用乘法還是除法？求比較量用乘法；求基準量、求倍數用除法。'].slice(1, S.hl + 1).map(x => `<p>${x}</p>`).join('')}</div>` : ''}
        ${S.fb ? `<div class="qcfb">${S.fb}</div>` : ''}
        <details class="qccard"><summary>📇 三種求法公式卡</summary><table><tr><th>要求</th><th>已知</th><th>公式</th></tr><tr><td>求比較量</td><td>基準量、倍數</td><td>比較量 ＝ 基準量 × 倍數</td></tr><tr><td>求基準量</td><td>比較量、倍數</td><td>基準量 ＝ 比較量 ÷ 倍數</td></tr><tr><td>求倍數</td><td>比較量、基準量</td><td>倍數 ＝ 比較量 ÷ 基準量</td></tr></table><p>「多 1.2 倍」→ 總倍數是 2.2；「少 0.2 倍」→ 總倍數是 0.8。先換成總倍數，再套公式。</p></details>`;
      return h;
    },
    read(S) { if (S.msg) return '⚠️ ' + S.msg; const st = qcSteps(S), names = ['讀題：把題目裡的數字標成基準量、比較量或倍數', S.mode === 'base' ? '指定基準量：這題的基準量是要求的「？」' : '指定基準量：點「是誰的幾倍」中的「誰」', '選擇關係：是「是……的幾倍」還是「比……多（少）幾倍」？', '操作量條：把比較量做成基準量的正確倍數', '列出算式，再按「檢查」', '完成！']; const i = st.findIndex(x => !x); return i < 0 ? '🎉 全部完成' : `第 ${i + 1} 步：${names[i]}`; },
    act(S, a, v) { S.msg = ''; const k = tbKey(S, a, v); if (k) { S.eqok = false; S.done = false; S.fb = ''; return k; }
      if (a === 'mode') { if (S.mode === v) return false; S.mode = v; Object.assign(S, { role: {}, bunk: false, whole: 0, num: 0, rem: 0, mark: false, eqok: false, done: false, fb: '', pick: v === 'base' ? 'cmp' : 'base' }); return; }
      if (a === 'pick') { if (S.pick === v) return false; S.pick = v; return; }
      if (a === 'tag') { const i = +v, r = S.pick; Object.keys(S.role).forEach(x => { if (S.role[x] === i) delete S.role[x]; }); S.role[r] = i;
        if (!qcNeed(S).includes(r)) S.msg = r === 'cmp' ? '這一題的比較量是要求的「？」，題目裡沒有給它的數' : r === 'base' ? '這一題的基準量是要求的「？」' : '這一題的倍數是要求的「？」';
        else if (!qcRoleOk(S, r)) S.msg = r === 'base' ? '再想一想：「是誰的幾倍」的「誰」才是基準量（1 倍）' : r === 'k' ? '倍數是寫在「倍」前面的數' : '比較量是拿來和基準量比較的那一個';
        else { const nx = qcNeed(S).find(x => !qcRoleOk(S, x)); if (nx) S.pick = nx; } return; }
      if (a === 'bunk') { S.bunk = !S.bunk; return; }
      if (a === 'rel') { S.rel = +v; Object.assign(S, { whole: S.rel < 0 ? 1 : 0, num: 0, rem: 0, mark: false }); if (S.rel !== S.rel0) S.msg = '再讀一次題目：有沒有「比」？有沒有「多」或「少」？'; return; }
      if (a === 'copy') { if (S.rel < 0) { if (S.whole) return false; S.whole = 1; return; } const nw = S.whole + v; if (nw < 0 || nw > 12) return false;
        if (S.mode === 'times' && v > 0 && qcV(S.base) * nw > qcV(S.cmp) + 1e-9) { S.msg = '剩下的不夠一個基準量了，改用「調整倍數」補零頭'; return 'nosave'; } S.whole = nw; return; }
      if (a === 'num') { const nn = S.num + v; if (nn < 0 || nn >= S.den) { S.msg = nn >= S.den ? `滿 ${S.den} 份就是 1 倍，請按「複製基準量」` : ''; return S.msg ? 'nosave' : false; } S.num = nn; return; }
      if (a === 'rem') { if (S.rel >= 0) return false; if (!S.whole) { S.msg = '先按「複製基準量」做出原來的 1 倍'; return 'nosave'; } const nr = S.rem + v; if (nr < 0 || nr >= S.den) return false; S.rem = nr; return; }
      if (a === 'den') { const nd = tbClamp(S.den + v, 2, 100); if (nd === S.den) return false; S.num = Math.round(S.num * nd / S.den); S.rem = Math.round(S.rem * nd / S.den); S.den = nd; return; }
      if (a === 'mark') { if (S.whole < 1) { S.msg = '先複製出原來的 1 倍，才分得出哪裡是多出的部分'; return 'nosave'; } S.mark = !S.mark; return; }
      if (a === 'advt') { S.adv = !S.adv; return 'nosave'; }
      if (a === 'op') { if (S.op === v) return false; S.op = v; S.eqok = false; S.done = false; return; }
      if (a === 'hint') { if (S.hl >= 3) return false; S.hl++; return; }
      if (a === 'chk2') { S.fb = TOOLS.qcomp.check(S); return; }
      return false; },
    check(S) {
      const st = qcSteps(S), T = qcT(S), Tn = qcS(T);
      if (!st[0] || !st[1]) return '先完成 ①②：把題目裡的數字標好，找出基準量。';
      if (!st[2]) return '③ 關係還不對：題目是「是……的幾倍」還是「比……多（少）幾倍」？';
      if (S.rel0 > 0 && !S.mark && Q.eq(qcM(S), T)) return '現在的比較量包含原來的基準量嗎？按「標出多出的部分」把原來的 1 倍和多出的部分分開。';
      if (!st[3]) { const M = qcM(S); if (S.rel0 > 0 && Q.eq(M, S.k)) return '現在的比較量包含原來的基準量嗎？「多」的部分要加在原來的 1 倍後面。'; return `④ 量條還沒做好：現在是 ${qcS(M)} 倍，再調整看看${S.mode === 'times' ? '（剩下的零頭是基準量的幾分之幾？）' : ''}。`; }
      const a = qIn(S, 'a'), b = qIn(S, 'b'), r = qIn(S, 'r'); if (!a || !b) return '⑤ 把算式的兩個數填好（可以是整數、小數或分數）。';
      const has = (x, y) => (Q.eq(a, x) && Q.eq(b, y)) || (S.op === '×' && Q.eq(a, y) && Q.eq(b, x));
      let want = null, left = '', right = '';
      if (S.mode === 'cmp') { if (S.op !== '×') return '求比較量：已知基準量和倍數，用乘法還是除法？'; if (!has(S.base, T)) return S.rel0 && (Q.eq(a, S.k) || Q.eq(b, S.k)) ? `「${S.rel0 > 0 ? '多' : '少'} ${qcS(S.k)} 倍」要先換成總倍數：1 ${S.rel0 > 0 ? '＋' : '－'} ${qcS(S.k)} ＝ ？` : '算式要用「基準量 × 總倍數」。'; want = Q.mul(S.base, T); left = '比較量'; }
      else if (S.mode === 'base') { if (S.op !== '÷') return '求基準量：已知比較量和倍數，要反推回 1 倍，用乘法還是除法？'; if (!(Q.eq(a, S.cmp) && Q.eq(b, T))) return S.rel0 && Q.eq(b, S.k) ? `「${S.rel0 > 0 ? '多' : '少'} ${qcS(S.k)} 倍」要先換成總倍數：1 ${S.rel0 > 0 ? '＋' : '－'} ${qcS(S.k)} ＝ ？` : '算式要用「比較量 ÷ 總倍數」。'; want = Q.div(S.cmp, T); left = '基準量'; }
      else { if (S.op !== '÷') return '求倍數：用基準量去量比較量，用乘法還是除法？'; if (!(Q.eq(a, S.cmp) && Q.eq(b, S.base))) return '求倍數要用「比較量 ÷ 基準量」，被除數是比較量。'; want = T; left = '比較量是基準量的'; right = '倍'; }
      if (!r) return '算式列對了！再把答案算出來填進去。';
      if (!Q.eq(r, want)) return '算式對了，但答案再算一次（可以用量條檢查大小合不合理）。';
      S.eqok = true; S.done = true;
      const rel = S.rel0 === 0 ? `比較量是基準量的 ${Tn} 倍` : `比較量比基準量${S.rel0 > 0 ? '多' : '少'} ${S.mode === 'times' ? '？' : qcS(S.k)} 倍 → 總倍數 ${S.mode === 'times' ? Tn : `1 ${S.rel0 > 0 ? '＋' : '－'} ${qcS(S.k)} ＝ ${Tn}`}`;
      let ans = `${left} ${qcS(r)}${right ? ' ' + right : ''}`;
      if (S.mode === 'times' && S.rel0) { const kk = S.rel0 > 0 ? Q.sub(T, Q.mk(1)) : Q.sub(Q.mk(1), T); ans += `；${S.rel0 > 0 ? '多' : '少'}了 ${S.rel0 > 0 ? `${Tn} － 1` : `1 － ${Tn}`} ＝ ${qcS(kk)} 倍`; }
      return `✔ 推理完整！<div class="qcchain"><span>📊 關係圖：基準量 ${S.mode === 'base' ? '？' : qcS(S.base)}（1 倍）；${rel}</span><span>🧮 算式：${S.en.a} ${S.op} ${S.en.b} ＝ ${S.en.r}</span><span>🎯 答案：${ans}</span></div>`;
    } }
});

/* ================= 🛍️ 森林打折購物街：原價、折數、特價、折價、找零、比價 ================= */
/* 特別注意：「打 8 折」＝付原價的 80%（便宜 20%），不是便宜 80%；「折價 100 元」是直接減 100 元 */
const DS_ITEMS = [['書包', '🎒'], ['運動鞋', '👟'], ['鞋', '👟'], ['鉛筆盒', '✏️'], ['水壺', '🧴'], ['衣服', '👕'], ['外套', '🧥'], ['褲子', '👖'], ['裙子', '👗'], ['帽子', '🧢'], ['玩具', '🧸'], ['書', '📚'], ['腳踏車', '🚲'], ['手錶', '⌚'], ['電腦', '💻'], ['手機', '📱'], ['蛋糕', '🍰'], ['球', '⚽'], ['雨傘', '☂️'], ['杯子', '☕'], ['包包', '👜'], ['冰箱', '🧊'], ['電視', '📺'], ['耳機', '🎧'], ['筆', '🖊️']];
const DS_CN = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
function dsPct(s) { s = String(s).replace(/[一二三四五六七八九]/g, c => DS_CN[c]); return s.length === 1 ? +s * 10 : +s.slice(0, 2); }
function dsParse(q) {
  const t = (q.text || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), item = DS_ITEMS.find(([k]) => t.includes(k)) || ['商品', '🛍️'];
  let pct = 80; const zm = t.match(/打\s*([一二三四五六七八九\d]{1,2}(?:\.\d)?)\s*折/), lm = t.match(/(?:便宜|折扣|少|減少|降價)\s*(\d+(?:\.\d+)?)\s*[%％]/), pm = t.match(/原價的\s*(\d+(?:\.\d+)?)\s*[%％]/);
  if (zm) pct = /\./.test(zm[1]) ? +zm[1] * 10 : dsPct(zm[1]); else if (lm) pct = 100 - +lm[1]; else if (pm) pct = +pm[1];
  const money = [...t.matchAll(/(\d+(?:\.\d+)?)\s*元/g)].map(m => +m[1]), cm = t.match(/(?:折價|再折|再減|現折|折抵|優惠券.{0,4}?)\s*(\d+)\s*元/), paym = t.match(/(?:帶|付|給|拿)\s*(?:了)?\s*(\d+)\s*元/);
  let mode = 'sale'; if (/兩家|甲店|乙店|哪.{0,2}家|比較划算|哪一家/.test(t)) mode = 'compare'; else if (/折後.{0,8}\d+\s*元|特價.{0,6}\d+\s*元.{0,12}原價|原價(是|為)?多少|原價幾元/.test(t)) mode = 'orig'; else if (cm) mode = 'coupon'; else if (paym || /找回|找零|找多少/.test(t)) mode = 'cash';
  const coupon = cm ? +cm[1] : 100, pay = paym ? +paym[1] : 1000, others = money.filter(x => x !== coupon || !cm).filter(x => x !== pay || !paym);
  const price = others.length ? Math.max(...others) : 800; let shops = null;
  if (mode === 'compare') { const P = [...t.matchAll(/(\d+)\s*元[^，。]{0,10}?打\s*([一二三四五六七八九\d]{1,2})\s*折/g)]; shops = P.length >= 2 ? P.slice(0, 2).map(m => ({ p: +m[1], pct: dsPct(m[2]) })) : [{ p: price, pct }, { p: price, pct: Math.min(95, pct + 5) }]; }
  return { item, pct, price, coupon, pay, mode, shops };
}
const dsQ = v => Q.of(String(v));
Object.assign(TOOLS, {
  shop: { n: '森林打折購物街', ic: '🛍️', tip: '打幾折就是付原價的百分之幾十：8 折＝80%，75 折＝75%。特價 ＝ 原價 × 折數（百分率）；便宜的錢 ＝ 原價 － 特價。已知特價求原價時，先算 1%（或 10%）是多少，再算 100%。',
    init(q) { const P = dsParse(q); return { mode: P.mode, e: P.item[1], name: P.item[0], price: P.price, pct: P.pct, coupon: P.coupon, pay: P.pay, shops: P.shops, sale: P.mode === 'orig' ? P.price : Math.round(P.price * P.pct) / 100, paid: [], en: {}, ent: 'a', ok: {}, pick: null, msg: '' }; },
    html(S) { const bar = (pct) => { let g = '<div class="dsgrid">'; for (let i = 0; i < 100; i++) g += `<i class="${i < pct ? 'pay' : 'off'}"></i>`; return g + `</div><div class="dslegend"><span class="pay">■ 付 ${pct}%</span><span class="off">■ 折掉 ${100 - pct}%</span></div>`; },
      zhe = p => (p % 10 ? String(p) : String(p / 10)) + ' 折', ok = k => S.ok[k] ? '<b class="spok">✔</b>' : '';
      const modes = `<div class="tbrow">${[['sale', '求特價'], ['orig', '還原原價'], ['coupon', '打折＋折價'], ['cash', '收銀找零'], ['compare', '比價']].map(([m, n]) => tbBtn('mode', m, n, S.mode === m ? 'on sm' : 'sm')).join('')}</div>`;
      let h = modes;
      if (S.mode !== 'compare') h += `<div class="dsitem"><span class="dse">${S.e}</span><div><b>${S.name}</b><div class="dstag">${S.mode === 'orig' ? `特價 <b>${S.sale}</b> 元，原價 ？ 元` : `原價 <b>${S.price}</b> 元`}</div><div class="dszhe">打 <b>${zhe(S.pct)}</b>${S.mode === 'coupon' ? `，再折價 <b>${S.coupon}</b> 元` : ''}</div></div></div>${bar(S.pct)}<div class="tbrow">${[95, 90, 85, 80, 75, 70, 60, 50].map(p => tbBtn('pct', p, zhe(p), S.pct === p ? 'on sm' : 'sm')).join('')}${tbStep('price', S.mode === 'orig' ? S.sale : S.price, S.mode === 'orig' ? '特價' : '原價')}</div>`;
      if (S.mode === 'sale') h += `<div class="dssteps"><div>① 原價的 1% 是多少元？ ${ok('one')}</div><div>② 特價（付 ${S.pct}%）是多少元？ ${ok('sale')}</div><div>③ 便宜了多少元？ ${ok('save')}</div></div>${tbIn(S, [['one', '1% 的錢'], ['sale', '特價'], ['save', '便宜多少']])}`;
      if (S.mode === 'orig') h += `<div class="dssteps"><div>① 特價 ${S.sale} 元是原價的 ${S.pct}%，那 1% 是多少元？ ${ok('one')}</div><div>② 原價（100%）是多少元？ ${ok('orig')}</div></div>${tbIn(S, [['one', '1% 的錢'], ['orig', '原價']])}`;
      if (S.mode === 'coupon') h += `<div class="dssteps"><div>① 先打 ${zhe(S.pct)}，是多少元？ ${ok('sale')}</div><div>② 再折價 ${S.coupon} 元，最後付多少元？ ${ok('final')}</div><div>💡 想一想：如果先折價 ${S.coupon} 元再打折，結果一樣嗎？</div></div>${tbIn(S, [['sale', '打折後'], ['final', '最後要付']])}<div class="tbrow">${tbStep('coupon', S.coupon, '折價（元）')}</div>`;
      if (S.mode === 'cash') { const tot = S.paid.reduce((a, b) => a + b, 0); h += `<div class="dssteps"><div>① 打折後要付多少元？ ${ok('sale')}</div><div>② 把錢放到收銀台（現在 <b>${tot}</b> 元）</div><div>③ 要找回多少元？ ${ok('chg')}</div></div><div class="tbrow dsbills">${[1000, 500, 100, 50, 10, 5, 1].map(v => tbBtn('bill', v, `${v >= 100 ? '💵' : '🪙'} ${v}`, 'sm')).join('')}${tbBtn('bill', 0, '清空', 'sm')}</div><div class="dspaid">${S.paid.map(v => `<span>${v}</span>`).join('') || '<small>收銀台是空的</small>'}</div>${tbIn(S, [['sale', '打折後'], ['chg', '找回']])}`; }
      if (S.mode === 'compare') h += `<div class="dsshops">${S.shops.map((sh, i) => `<button class="dsshop ${S.pick === i ? 'on' : ''}" data-ta="pick" data-tv="${i}"><b>${['🦊 狐狸商店', '🐻 小熊商店'][i]}</b><span>原價 ${sh.p} 元</span><span>打 ${zhe(sh.pct)}</span>${ok('s' + i)}</button>`).join('')}</div><p class="fdtip">先算出兩家的特價，再點比較便宜的那一家</p>${tbIn(S, [['s0', '狐狸商店特價'], ['s1', '小熊商店特價']])}`;
      return h + `<div class="tbrow">${tbBtn('ck', 0, '✅ 檢查我算的')}</div>`; },
    read(S) { if (S.msg) return '⚠️ ' + S.msg; const z = S.pct; return S.mode === 'compare' ? '兩家的原價和折數都不一樣，要算出真正付的錢才知道哪家便宜' : `打 ${z % 10 ? z : z / 10} 折 → 付原價的 ${z}%，便宜 ${100 - z}%（不是便宜 ${z}% 喔！）`; },
    act(S, a, v) { S.msg = ''; const k = tbKey(S, a, v); if (k) return k;
      if (a === 'mode') { if (S.mode === v) return false; S.mode = v; S.ok = {}; S.en = {}; S.ent = { sale: 'one', orig: 'one', coupon: 'sale', cash: 'sale', compare: 's0' }[v]; if (v === 'compare' && !S.shops) S.shops = [{ p: S.price, pct: S.pct }, { p: S.price, pct: Math.min(95, S.pct + 5) }]; return; }
      if (a === 'pct') { if (S.pct === v) return false; S.pct = v; S.ok = {}; if (S.mode !== 'orig') S.sale = Math.round(S.price * v) / 100; return; }
      if (a === 'price') { if (S.mode === 'orig') { S.sale = Math.max(1, S.sale + v * 10); } else { S.price = Math.max(10, S.price + v * 10); S.sale = Math.round(S.price * S.pct) / 100; } S.ok = {}; return; }
      if (a === 'coupon') { S.coupon = Math.max(0, S.coupon + v * 10); S.ok = {}; return; }
      if (a === 'bill') { if (!v) { if (!S.paid.length) return false; S.paid = []; return; } if (S.paid.length >= 20) return false; S.paid.push(v); return; }
      if (a === 'pick') { S.pick = v; return; }
      if (a === 'ck') { const P = dsQ(S.price), pc = Q.mk(S.pct, 100), sale = Q.mul(P, pc), want = { one: S.mode === 'orig' ? Q.div(dsQ(S.sale), Q.mk(S.pct)) : Q.div(P, Q.mk(100)), sale, save: Q.sub(P, sale), orig: Q.div(dsQ(S.sale), pc), final: Q.sub(sale, Q.mk(S.coupon)) };
        const keys = { sale: ['one', 'sale', 'save'], orig: ['one', 'orig'], coupon: ['sale', 'final'], cash: ['sale', 'chg'], compare: ['s0', 's1'] }[S.mode]; let first = null;
        keys.forEach(kk => { const mine = qIn(S, kk); let w = want[kk]; if (kk === 'chg') { const tot = S.paid.reduce((x, y) => x + y, 0); if (!tot) { S.ok[kk] = false; if (!first) first = '先把錢放到收銀台'; return; } if (Q.sub(Q.mk(tot), sale).n < 0) { S.ok[kk] = false; if (!first) first = '放的錢不夠付喔'; return; } w = Q.sub(Q.mk(tot), sale); } if (kk === 's0' || kk === 's1') { const sh = S.shops[+kk[1]]; w = Q.mul(dsQ(sh.p), Q.mk(sh.pct, 100)); }
          S.ok[kk] = !!(mine && Q.eq(mine, w)); if (!S.ok[kk] && !first) first = mine ? '有一格再算一次' : '還有格子沒有填'; });
        if (S.mode === 'compare' && !first && S.pick == null) first = '算好了！再點比較便宜的那一家';
        if (S.mode === 'compare' && !first) { const a0 = Q.mul(dsQ(S.shops[0].p), Q.mk(S.shops[0].pct, 100)), a1 = Q.mul(dsQ(S.shops[1].p), Q.mk(S.shops[1].pct, 100)), cheap = Q.sub(a0, a1).n <= 0 ? 0 : 1; if (S.pick !== cheap) first = '再比一比兩家算出來的錢，哪一家比較少？'; }
        S.msg = first || ''; return first ? 'nosave' : undefined; } return false; },
    check(S) { const keys = { sale: ['one', 'sale', 'save'], orig: ['one', 'orig'], coupon: ['sale', 'final'], cash: ['sale', 'chg'], compare: ['s0', 's1'] }[S.mode]; return keys.every(k => S.ok[k]) ? '✔ 每一步都算對了！把題目要的那個數填進答案格' : '先把每一格算好，按「檢查我算的」'; } }
});
TB_IC.shop = '<path d="M6 16h36l-3 26H9z" fill="#ffd36b" stroke="#b07a20" stroke-width="2"/><path d="M16 16v-4a8 8 0 0 1 16 0v4" fill="none" stroke="#b07a20" stroke-width="2.5"/><circle cx="34" cy="30" r="8" fill="#f06a8a"/><text x="34" y="33.5" font-size="8" text-anchor="middle" font-weight="900" fill="#fff">8折</text>';
TB_CAT.shop = 'ratio'; TB_REL.shop = ['grid100', 'ratio', 'fcalc'];
[3, 4, 5, 6].forEach(g => { if (!TB_GRADE[g].includes('shop')) TB_GRADE[g].push('shop'); });
TB_UNIT.unshift([/折|百分率|特價|原價|折扣/, [5, 6], ['shop', 'grid100', 'ratio']]);
/* 自動推薦：打折／百分率購物 → 打折購物街；基準量、比較量、幾倍、比…多／少 → 倍數魔法工坊 */
const tbSuggest3 = tbSuggest;
tbSuggest = function (q, A, list) { const t = (q.text || '').replace(/<[^>]+>/g, ' ');
  if (!/打.{0,2}折|折扣|折價|特價/.test(t) && /今年|去年|漲價|漲|上漲|降價|減價|下跌|比.{0,12}(?:多|少)|賺|獲利|增加|減少|降低/.test(t) && (q.basePct || /(?:漲價|漲|上漲|貴|降價|減價|下跌|便宜|降低|增加|減少|賺|獲利|多|少).{0,14}\d+(?:\.\d+)?\s*(?:[%％]|成)/.test(t)) && list.includes('basepct')) return 'basepct';
  if (/打\s*[一二三四五六七八九\d]{1,2}(?:\.\d)?\s*折|折價\s*\d+\s*元|原價|特價|便宜\s*\d+\s*[%％]/.test(t) && list.includes('shop')) return 'shop';
  if (/基準量|比較量|是.{0,12}的\s*[\d/._]+\s*倍|的幾倍|是.{0,8}的幾分之幾|比.{0,12}(多|少)\s*[\d/._]+\s*(倍|[%％])|比.{0,12}(多|少)\s*\d+\/\d+/.test(t + (((typeof BANK_BY !== 'undefined' && CUR && BANK_BY[CUR.id]) || {}).group || '')) && list.includes('qcomp') && !/：|:/.test(t)) return 'qcomp';
  return tbSuggest3(q, A, list); };

Object.assign(TOOLS, {
  basepct: {
    n: '漲跌原價百分比', ic: '📊',
    tip: '漲價後：原來 100% 加上漲幅；降價後：原來 100% 減去降幅。知道變動後的數量，要除以變動後的百分率找回原數量。',
    parse(q) {
      if (q && q.basePct) {
        const P = q.basePct;
        if ([1, -1].includes(P.direction) && Number.isInteger(P.ratePct) && P.ratePct > 0 && 100 + P.direction * P.ratePct > 0 && P.currentAmount > 0) return { direction: P.direction, ratePct: P.ratePct, currentAmount: P.currentAmount, item: P.item || '', changeWord: P.direction > 0 ? '漲價' : '降價' };
      }
      const t = (q && q.text || '').replace(/<[^>]+>/g, ' ');
      if (/打.{0,2}折|折扣|折價|特價/.test(t)) return null;
      if (!/今年|去年|漲價|漲|上漲|降價|減價|下跌|比.{0,12}(?:多|少)|賺|獲利|增加|減少|降低/.test(t)) return null;
      const percent = t.match(/(\d+(?:\.\d+)?)\s*[%％]/), cheng = t.match(/(\d+(?:\.\d+)?)\s*成/);
      const ratePct = percent ? +percent[1] : cheng ? +cheng[1] * 10 : 0;
      const direction = /漲價|漲|上漲|貴|增加|提高|賺|獲利|比.{0,12}多/.test(t) ? 1 : /降價|減價|降|下跌|便宜|減少|降低|比.{0,12}少/.test(t) ? -1 : 0;
      const amountMatch = t.match(/(?:今年|現在|目前|現價|售價|變動後)[^，。；]{0,20}?(\d+(?:\.\d+)?)\s*元/);
      const amounts = (t.match(/\d+(?:\.\d+)?(?=\s*元)/g) || []).map(Number);
      const currentAmount = amountMatch ? +amountMatch[1] : amounts[0];
      if (!direction || !Number.isInteger(ratePct) || !currentAmount || 100 + direction * ratePct <= 0) return null;
      return { direction, ratePct, currentAmount, item: '', changeWord: direction > 0 && /賺|獲利/.test(t) ? '增加' : direction > 0 ? '漲價' : '降價' };
    },
    _after(S) { return 100 + S.direction * S.ratePct; },
    _max(S) { return S.direction > 0 ? this._after(S) : 100; },
    _target(S) { return S.direction > 0 ? 100 : this._after(S); },
    _answer(S) { return Q.div(Q.of(String(S.currentAmount)), Q.of(String(this._after(S) / 100))); },
    init(q) {
      const P = this.parse(q) || { direction: 1, ratePct: 20, currentAmount: 36, item: '泡麵', changeWord: '漲價', demo: true };
      const afterPct = 100 + P.direction * P.ratePct, maxPct = P.direction > 0 ? afterPct : 100;
      return { ...P, afterPct, choice: null, split: Math.round(maxPct / 2), en: { current: '' }, ent: 'current', done: false };
    },
    _choices(S) { return [...new Set([S.ratePct, 100, this._after(S), 200 - this._after(S)])]; },
    _parts(S) {
      return S.direction > 0
        ? { left: '原來', right: '增加' }
        : { left: '現在', right: '減少' };
    },
    html(S) {
      const T = this, dir = S.changeWord || (S.direction > 0 ? '漲價' : '降價'), max = T._max(S), splitPct = S.split / max * 100;
      let h = `<div class="bp-title">① 先判斷變動後是幾％</div><p class="bp-prompt">${dir} ${S.ratePct}% 後，是原來的幾％？</p><div class="tbrow">${T._choices(S).map(p => tbBtn('choose', p, `${p}%`, S.choice === p ? 'on sm' : 'sm')).join('')}</div>`;
      if (S.choice === T._after(S)) {
        const parts = T._parts(S), answer = T._answer(S), result = S.done ? Q.str(answer, 1) : '？', current = S.en.current || '？';
        h += `<div class="bp-title">② 拖曳分割線，標出原來的 100%</div><p class="bp-prompt">${S.direction > 0 ? `左段標成原來 100%，右段是增加的 ${S.ratePct}%` : `左段標成降價後的 ${S.afterPct}%，右段是減少的 ${S.ratePct}%`}</p>
          <div class="bp-track" style="--bp-split:${splitPct}%">
            <span class="bp-segment bp-left"><b>${S.split}%</b><small>${parts.left}</small></span>
            <span class="bp-segment bp-right"><b>${max - S.split}%</b><small>${parts.right}</small></span>
            <span class="bp-divider" aria-hidden="true"><i></i></span>
            <input class="bp-range" type="range" min="1" max="${max - 1}" step="1" value="${S.split}" aria-label="拖曳分割線標出原來的百分比" aria-valuetext="${S.split}%" title="拖曳分割線">
          </div><div class="bp-scale"><span>0%</span>${S.direction > 0 ? `<b class="bp-base-break" style="left:${100 / max * 100}%">原來 100%</b><span>${max}%</span>` : '<b class="bp-base-end">原來 100%</b>'}</div>
          <div class="bp-title">③ 輸入題目已知的變動後數量</div>${tbIn(S, [['current', '現在售價（元）']])}
          <div class="bp-equation"><span>${S.afterPct}% → <b>${current}</b> 元</span><span>100% → ${current} ÷ ${S.afterPct / 100} ＝ <b>${result}</b> 元</span></div>`;
      }
      if (S.demo) h = `<p class="bp-prompt">練習範例：泡麵漲價 20%，現在售價 36 元。</p>` + h;
      return h;
    },
    read(S) {
      if (S.choice == null) return `先判斷：${S.direction > 0 ? '100% ＋' : '100% －'} ${S.ratePct}% ＝ 變動後的百分率`;
      if (S.choice !== this._after(S)) return `${S.direction > 0 ? '漲價要加上漲幅' : '降價要從 100% 扣掉降幅'}，再選一次。`;
      if (S.split !== this._target(S)) return `把分割線拖到 ${this._target(S)}%，再輸入現在的售價。`;
      if (!S.en.current) return `已標出 ${this._target(S)}%，請輸入題目中的現在售價。`;
      if (S.done) return `算式：${S.afterPct}% → ${S.currentAmount} 元；100% → ${S.currentAmount} ÷ ${S.afterPct / 100} ＝ ${Q.str(this._answer(S), 1)} 元`;
      return `已知 ${S.afterPct}% 是 ${S.currentAmount} 元，想一想怎麼找回 100%。`;
    },
    act(S, a, v) {
      const k = tbKey(S, a, v); if (k) { if (a === 'key' || a === 'ent') S.done = false; return k; }
      if (a === 'choose') { if (!this._choices(S).includes(v) || S.choice === v) return false; S.choice = v; S.done = false; return; }
      if (a === 'split') { const n = tbClamp(v, 1, this._max(S) - 1); if (n === S.split) return false; S.split = n; S.done = false; return; }
      return false;
    },
    check(S) {
      if (S.choice == null) return '先選出漲價或降價後的百分率。';
      if (S.choice !== this._after(S)) return `${S.direction > 0 ? '增加' : '減少'} ${S.ratePct}% 後是 ${this._after(S)}%，請再判斷一次。`;
      if (S.split !== this._target(S)) return `分割線要標出 ${this._target(S)}%；${S.direction > 0 ? '原來 100% 再增加' : '原來 100% 減去'} ${S.ratePct}% 後，才是 ${S.afterPct}%。`;
      const mine = qIn(S, 'current');
      if (!mine) return '先輸入題目中變動後的售價。';
      if (!Q.eq(mine, Q.of(String(S.currentAmount)))) return `題目中的現在售價是 ${S.currentAmount} 元，請核對輸入。`;
      S.done = true;
      return `✔ ${S.afterPct}% → ${S.currentAmount} 元；100% → ${S.currentAmount} ÷ ${S.afterPct / 100} ＝ ${Q.str(this._answer(S), 1)} 元。把原來的售價填入答案格。`;
    },
    after() {
      const input = document.querySelector('#tbx .bp-range'), T = this;
      if (!input || input._bpBound) return;
      input._bpBound = true;
      let before = null;
      const start = () => { if (before === null) before = JSON.stringify(TB.S); };
      input.addEventListener('pointerdown', start);
      input.addEventListener('keydown', start);
      input.addEventListener('input', () => {
        start();
        const S = TB.S, max = T._max(S), track = input.closest('.bp-track');
        T.act(S, 'split', +input.value);
        track.style.setProperty('--bp-split', `${S.split / max * 100}%`);
        track.querySelector('.bp-left b').textContent = `${S.split}%`;
        track.querySelector('.bp-right b').textContent = `${max - S.split}%`;
        input.setAttribute('aria-valuetext', `${S.split}%`);
      });
      input.addEventListener('change', () => {
        if (before !== null && before !== JSON.stringify(TB.S)) {
          TB.undo.push(before); if (TB.undo.length > 60) TB.undo.shift();
          TB.redo = []; TB.rev = true; TB.used = true; tbLog(); tbRender(true);
        }
        before = null;
      });
    }
  }
});
TB_CAT.basepct = 'ratio'; TB_REL.basepct = ['grid100', 'shop', 'qcomp'];
TB_IC.basepct = '<rect x="4" y="8" width="40" height="32" rx="8" fill="#fff3c4" stroke="#b08a2a" stroke-width="2"/><path d="M10 31h8V23h8V17h8V11" fill="none" stroke="#e06a8a" stroke-width="3"/><path d="M32 11h6v6" fill="none" stroke="#e06a8a" stroke-width="3"/><text x="24" y="37" font-size="8" text-anchor="middle" font-weight="900" fill="#5a4636">100%</text>';
if (!TB_GRADE[6].includes('basepct')) TB_GRADE[6].push('basepct');

/* ================= 🦉 貓頭鷹解謎城堡（等量公理）＋ ✏️ 草稿紙 ================= */
/* ---------- 草稿紙：手指或滑鼠直接寫字、畫圖計算（每一題各自保留） ---------- */
const SCR = { k: null, strokes: [], pen: 'pen', text: '' };
function scrHtml(h = 220) { return `<div class="scrwrap"><div class="tbrow">${tbBtn('spen', 'pen', '✏️ 筆', SCR.pen === 'pen' ? 'on sm' : 'sm')}${tbBtn('spen', 'red', '🖍️ 紅筆', SCR.pen === 'red' ? 'on sm' : 'sm')}${tbBtn('spen', 'era', '🧽 橡皮擦', SCR.pen === 'era' ? 'on sm' : 'sm')}${tbBtn('sundo', 0, '↩ 擦掉上一筆', 'sm')}${tbBtn('sclr', 0, '🗑️ 全部擦掉', 'sm')}</div><canvas class="scrcv" height="${h}"></canvas><label class="math-draft-label">鍵盤草稿<textarea class="math-draft" rows="2" placeholder="輸入算式或筆記"></textarea></label></div>`; }
function scrKey() { return (CUR && CUR.id ? CUR.id + ':' + CUR.i : '') + (TB.q ? (TB.q.text || '').length : ''); }
function scrDraw(cv) { const c = cv.getContext('2d'), W = cv.width, H = cv.height; c.clearRect(0, 0, W, H); c.fillStyle = '#fffef6'; c.fillRect(0, 0, W, H); c.strokeStyle = '#e8eef6'; c.lineWidth = 1; for (let x = 0; x < W; x += 24) { c.beginPath(); c.moveTo(x + .5, 0); c.lineTo(x + .5, H); c.stroke(); } for (let y = 0; y < H; y += 24) { c.beginPath(); c.moveTo(0, y + .5); c.lineTo(W, y + .5); c.stroke(); }
  SCR.strokes.forEach(s => { c.globalCompositeOperation = 'source-over'; c.strokeStyle = s.p === 'era' ? '#fffef6' : s.p === 'red' ? '#e0455f' : '#3a3a4a'; c.lineWidth = s.p === 'era' ? 18 : 3; c.lineCap = c.lineJoin = 'round'; c.beginPath(); s.pts.forEach(([x, y], i) => i ? c.lineTo(x * W, y * H) : c.moveTo(x * W, y * H)); if (s.pts.length === 1) c.lineTo(s.pts[0][0] * W + .1, s.pts[0][1] * H); c.stroke(); }); }
function scrBind(root) { const cv = (root || document).querySelector('#tbx .scrcv'); if (!cv) return; const k = scrKey(); if (SCR.k !== k) { SCR.k = k; SCR.strokes = []; SCR.text = ''; }
  const draft = cv.parentElement.querySelector('.math-draft');
  if (draft) { draft.value = SCR.text; draft.oninput = () => { SCR.text = draft.value; }; }
  const fit = () => { const w = Math.max(200, Math.min(640, cv.parentElement.clientWidth - 4)); if (cv.width !== w) cv.width = w; scrDraw(cv); }; fit();
  let cur = null; const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  cv.onpointerdown = e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); cur = { p: SCR.pen, pts: [pt(e)] }; SCR.strokes.push(cur); scrDraw(cv); };
  cv.onpointermove = e => { if (!cur) return; e.preventDefault(); cur.pts.push(pt(e)); scrDraw(cv); };
  cv.onpointerup = cv.onpointercancel = () => { if (cur && TB.k) TB.used = true; cur = null; }; }
function scrAct(a, v) { const cv = document.querySelector('#tbx .scrcv'); if (a === 'spen') { SCR.pen = v; document.querySelectorAll('#tbx [data-ta="spen"]').forEach(b => b.classList.toggle('on', b.dataset.tv === v)); return true; } if (a === 'sundo') { SCR.strokes.pop(); if (cv) scrDraw(cv); return true; } if (a === 'sclr') { SCR.strokes = []; SCR.text = ''; if (cv) scrDraw(cv); const draft = cv?.parentElement.querySelector('.math-draft'); if (draft) draft.value = ''; return true; } return false; }
/* 讓所有工具的草稿紙按鈕都能用（不放進復原紀錄） */
(() => { const A0 = tbAct; tbAct = function (a, v) { if (/^s(pen|undo|clr)$/.test(a)) { scrAct(a, v); return; } return A0(a, v); };
  const R0 = tbRender; tbRender = function (fast) { R0(fast); scrBind(); }; })();
/* ---------- 城堡的六道魔法門 ---------- */
const CASTLE = [['石門', 'x＋5＝12', '等量減法'], ['藤蔓門', 'x－4＝9', '等量加法'], ['水晶門', '3×x＝18', '等量除法'], ['星光門', 'x÷5＝7', '等量乘法'], ['雙重魔法門', '2×x＋3＝17', '兩步解題'], ['城堡大門', '4×x－5＝19', '兩步解題']];
const ckTxt = F => { const a = F.a, b = F.b, ax = a.n ? (Q.eq(a, Q.mk(1)) ? '<i>x</i>' : `${Q.str(a, 1)}<i>x</i>`) : ''; if (!ax) return Q.str(b, 1); return b.n ? `${ax} ${b.n > 0 ? '＋' : '－'} ${Q.str(Q.mk(Math.abs(b.n), b.d), 1)}` : ax; };
const ckOp = o => ({ '+': '＋', '-': '－', '×': '×', '÷': '÷' }[o]);
const ckApply = (F, o, k) => o === '+' ? { a: F.a, b: Q.add(F.b, k) } : o === '-' ? { a: F.a, b: Q.sub(F.b, k) } : o === '×' ? { a: Q.mul(F.a, k), b: Q.mul(F.b, k) } : { a: Q.div(F.a, k), b: Q.div(F.b, k) };
Object.assign(TOOLS, {
  castle: { n: '貓頭鷹解謎城堡', ic: '🏰', tip: '等號兩邊要一直保持一樣重。選一種等量魔法（兩邊同時＋－×÷同一個數），系統會把左邊整理好，右邊要你自己算出來（下面有草稿紙可以寫）。一直做到一邊只剩 x，城堡的門就會打開！',
    _var(q) { const raw = q && (q.eq || (((q.text || '').replace(/<[^>]+>/g, ' ').match(/[\da-z（）()×÷＋－+\-.\s]*[a-z][\da-z（）()×÷＋－+\-.\s]*[＝=][\da-z（）()×÷＋－+\-.\s]+/i) || [])[0])); if (!raw || /^\s*[a-z]\s*[＝=]\s*[\d.\s]+$/i.test(raw) || (!q.eq && /當.{0,12}時/.test(q.text || ''))) return null; const v = (raw.match(/[a-z]/i) || ['x'])[0]; return { raw, v, eq: raw.replace(new RegExp(v, 'g'), 'x') }; },
    _eq(q) { const R = TOOLS.castle._var(q); if (!R) return null; const [l, r] = R.eq.split(/[＝=]/); return r != null && qLin(l) && qLin(r) ? R.eq.trim().replace(/\s+/g, '') : null; },
    init(q) { const e = TOOLS.castle._eq(q), vv = e ? TOOLS.castle._var(q).v : 'x', S = { vn: vv, mine: !!e, gates: e ? [['這一題的魔法門', e, '解開旁邊題目的等式']] : [...CASTLE], lv: 0, done: [], en: { k: '', r: '' }, ent: 'k', op: '-', pend: null, runes: 0, hl: 0, wrong: 0, msg: '' }; TOOLS.castle._load(S); return S; },
    _load(S) { const [l, r] = S.gates[S.lv][1].split(/[＝=]/); S.L = qLin(l); S.R = qLin(r); S.src = S.gates[S.lv][1]; S.runes = 0; S.steps = []; S.pend = null; S.en = { k: '', r: '' }; S.ent = 'k'; S.hl = 0; S.wrong = 0; S.open = false; },
    _solved(S) { const one = F => Q.eq(F.a, Q.mk(1)) && !F.b.n, num = F => !F.a.n; return (one(S.L) && num(S.R)) || (one(S.R) && num(S.L)); },
    html(S) { const T = TOOLS.castle, g = S.gates[S.lv], solved = T._solved(S), need = Math.max(3, S.runes + (solved ? 0 : 1));
      const door = `<svg viewBox="0 0 220 150" width="220" height="150" class="ckdoor ${S.open ? 'open' : ''}"><rect x="10" y="20" width="200" height="130" fill="#b9a7d6"/><path d="M10 20 l10 -16 h20 l10 16 M70 20 l10 -16 h20 l10 16 M130 20 l10 -16 h20 l10 16 M170 20 l10 -16 h20 l10 16" fill="#9a86c0"/><path d="M60 150 V78 a50 50 0 0 1 100 0 V150 z" fill="#5a3a2a"/><g class="ckleaf l"><path d="M60 150 V78 a50 50 0 0 1 50 -50 V150 z" fill="#8a5a3a" stroke="#5a3a2a" stroke-width="2"/></g><g class="ckleaf r"><path d="M110 150 V28 a50 50 0 0 1 50 50 V150 z" fill="#8a5a3a" stroke="#5a3a2a" stroke-width="2"/></g>${Array.from({ length: need }, (_, i) => `<circle cx="${110 + (i - (need - 1) / 2) * 22}" cy="62" r="7" fill="${i < S.runes ? '#ffe066' : '#6a4a3a'}" stroke="#3a2a1a" class="${i < S.runes ? 'lit' : ''}"/>`).join('')}<text x="110" y="140" font-size="22" text-anchor="middle">${S.open ? '✨' : '🔒'}</text><text x="196" y="16" font-size="24">🦉</text></svg>`;
      let h = (S.mine ? `<div class="ckhead"><b>🦉 ${g[0]}</b><small>${g[2]}</small></div>` : `${TOOLS.castle._eq(TB.q) ? '' : '<p class="ckno">這一題沒有 <i>x</i> 的等式，下面是城堡的六道練習門。</p>'}<div class="ckhead"><button class="tbb sm" data-ta="lv" data-tv="-1" ${S.lv ? '' : 'disabled'}>◀</button><b>練習第 ${S.lv + 1} / ${S.gates.length} 關・${g[0]}</b><small>${g[2]}</small><button class="tbb sm" data-ta="lv" data-tv="1" ${S.lv < S.gates.length - 1 ? '' : 'disabled'}>▶</button></div>`) + door + `<div class="ckeq">${ckTxt(S.L)} <b>＝</b> ${ckTxt(S.R)}</div>`;
      if (S.steps.length) h += `<div class="ckhist">${S.steps.map(s => `<span>兩邊${ckOp(s.o)}${Q.str(s.k, 1)}</span>`).join(' → ')}</div>`;
      if (solved) { const xv = !S.L.a.n ? S.L.b : S.R.b; h += S.mine ? `<div class="ckwin">🎉 門打開了！<i>x</i> ＝ ${Q.str(xv, 1)}<br><small>把 ${Q.str(xv, 1)} 代回 ${xI(S.src)}，看看兩邊是不是一樣</small></div><div class="tbrow">${tbBtn('fill', 0, '📝 把 x 的值填到旁邊的答案格')}</div>` : `<div class="ckwin">🎉 門打開了！<i>x</i> ＝ ${Q.str(xv, 1)}　把它代回 ${xI(S.src)} 檢查看看</div>${S.lv < S.gates.length - 1 ? `<div class="tbrow">${tbBtn('lv', 1, '下一道門 ▶')}</div>` : ''}`; }
      else if (!S.pend) h += `<p class="fdtip">① 選擇等量魔法　② 輸入魔法數字　③ 施展</p><div class="tbrow">${['+', '-', '×', '÷'].map(o => tbBtn('op', o, '兩邊' + ckOp(o), S.op === o ? 'on' : '')).join('')}</div>${tbIn(S, [['k', '魔法數字']])}<div class="tbrow">${tbBtn('cast', 0, '✨ 施展等量魔法')}${tbBtn('hint', 0, '💡 城堡提示', 'sm')}</div>`;
      else { const P = S.pend, side = (F, xs) => { const t = ckTxt(F), multi = F.a.n && F.b.n; return (P.o === '×' || P.o === '÷') && multi ? `( ${t} ) ${ckOp(P.o)} ${Q.str(P.k, 1)}` : `${t} ${ckOp(P.o)} ${Q.str(P.k, 1)}`; }, nL = ckApply(S.L, P.o, P.k), nR = ckApply(S.R, P.o, P.k), lx = !!S.L.a.n;
        h += `<div class="ckcalc"><div>${side(S.L)} <b>＝</b> ${side(S.R)}</div><div class="ckarrow">⬇ 整理一下</div><div>${lx ? ckTxt(nL) : '<b class="tbq">？</b>'} <b>＝</b> ${lx ? '<b class="tbq">？</b>' : ckTxt(nR)}</div></div><p class="fdtip">${lx ? '左邊幫你整理好了，右邊要你自己算：' : '右邊幫你整理好了，左邊要你自己算：'}<b>${lx ? side(S.R) : side(S.L)}</b> ＝ ？（可以寫在下面的草稿紙）</p>${tbIn(S, [['r', '算出來是']])}<div class="tbrow">${tbBtn('done', 0, '✅ 算好了')}${tbBtn('vb', 0, '📝 用直式算', 'sm')}${tbBtn('back', 0, '換一種魔法', 'sm')}</div>`; }
      if (S.hl) h += `<div class="tbtip">🦉 ${T._hint(S)}</div>`;
      if (S.vn && S.vn !== 'x') h = h.replace(/<i>x<\/i>/g, `<i>${S.vn}</i>`).replace(/讓一邊只剩下 x/g, `讓一邊只剩下 ${S.vn}`);
      return h + `<details class="ckscr" open><summary>✏️ 草稿紙（在這裡寫算式、畫圖）</summary>${scrHtml(200)}</details>`; },
    _hint(S) { const F = S.L.a.n ? S.L : S.R; if (TOOLS.castle._solved(S)) return '門已經開了！'; if (S.hl === 1) return F.b.n ? `先想想：要讓 x 那一邊只剩下 x，要先把「${F.b.n > 0 ? '＋' : '－'} ${Q.str(Q.mk(Math.abs(F.b.n), F.b.d), 1)}」消掉` : `x 前面還有 ${Q.str(F.a, 1)}，想想怎麼讓它變成 1 個 x`;
      if (S.hl === 2) return F.b.n ? `「${F.b.n > 0 ? '＋' : '－'}」的相反是「${F.b.n > 0 ? '－' : '＋'}」，試試「兩邊${F.b.n > 0 ? '－' : '＋'}」` : (F.a.d > 1 ? `試試「兩邊×」` : `「×」的相反是「÷」，試試「兩邊÷」`);
      return F.b.n ? `示範：選「兩邊${F.b.n > 0 ? '－' : '＋'}」，魔法數字填 ${Q.str(Q.mk(Math.abs(F.b.n), F.b.d), 1)}` : `示範：選「兩邊${F.a.d > 1 ? '×' : '÷'}」，魔法數字填 ${Q.str(F.a.d > 1 ? Q.mk(F.a.d, F.a.n) : F.a, 1)}`; },
    read(S) { if (S.msg) return '⚠️ ' + S.msg; if (TOOLS.castle._solved(S)) return `✨ 符文全部亮了！用了 ${S.steps.length} 次等量魔法`; return S.pend ? `等量魔法：兩邊同時${ckOp(S.pend.o)} ${Q.str(S.pend.k, 1)}，算出另一邊` : `門上亮了 ${S.runes} 個符文。讓一邊只剩下 x，門就會打開`; },
    act(S, a, v) { S.msg = ''; const T = TOOLS.castle, k = tbKey(S, a, v); if (k) return k;
      if (a === 'lv') { const n = S.lv + v; if (n < 0 || n >= S.gates.length) return false; S.lv = n; T._load(S); return; }
      if (a === 'op') { S.op = v; return 'nosave'; }
      if (a === 'fill') { const xv = !S.L.a.n ? S.L.b : S.R.b, el = document.getElementById('a0'); if (!T._solved(S)) return false; if (el && TB.q && (TB.q.kind === 'num')) { el.value = xv.d === 1 ? String(xv.n) : Q.str(xv, 1).replace(/<[^>]+>/g, ''); el.dispatchEvent(new Event('input')); el.classList.add('pop'); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); S.msg = ''; toast('已經填好了，按「好了」送出答案！'); } else if (TB.q && TB.q.kind === 'multi' && xv.d > 1) { const f = [...document.querySelectorAll('#card input.num')]; if (f.length === 2) { f[0].value = xv.n; f[1].value = xv.d; } toast('已經填好了，檢查一下再送出'); } else S.msg = '這一題的答案格請自己填寫'; return 'nosave'; }
      if (a === 'hint') { S.hl = Math.min(3, S.hl + 1); if (S.hl === 3) { const F = S.L.a.n ? S.L : S.R; if (F.b.n) { S.op = F.b.n > 0 ? '-' : '+'; S.en.k = Q.str(Q.mk(Math.abs(F.b.n), F.b.d)).replace(/<span class="frac"><b>(\d+)<\/b><i>(\d+)<\/i><\/span>/, '$1/$2'); } else { const kk = F.a.d > 1 ? Q.mk(F.a.d, F.a.n) : F.a; S.op = F.a.d > 1 ? '×' : '÷'; S.en.k = kk.d === 1 ? String(kk.n) : kk.n + '/' + kk.d; } } return 'nosave'; }
      if (a === 'cast') { const kk = qIn(S, 'k'); if (!kk) { S.msg = '先輸入魔法數字'; return 'nosave'; } if (!kk.n && (S.op === '×' || S.op === '÷')) { S.msg = S.op === '÷' ? '不能除以 0！除以 0 是沒有意義的' : '乘以 0 會讓 x 不見，等式就壞掉了'; return 'nosave'; } if (!kk.n) { S.msg = '加減 0 不會有任何變化喔'; return 'nosave'; } S.pend = { o: S.op, k: kk }; S.en.r = ''; S.ent = 'r'; return; }
      if (a === 'back') { S.pend = null; S.ent = 'k'; return; }
      if (a === 'vb') { const P = S.pend; if (!P) return false; const F = S.L.a.n ? S.R : S.L; if (F.b.d === 1 && P.k.d === 1 && F.b.n >= 0 && P.k.n > 0) { tbOpen('vboard'); Object.assign(TB.S, { a: String(F.b.n), b: String(P.k.n), op: P.o, edit: false, cells: {}, sel: null }); tbRender(); } else S.msg = '這一步有分數或負數，請寫在草稿紙上算'; return 'nosave'; }
      if (a === 'done') { const P = S.pend; if (!P) return false; const mine = qIn(S, 'r'); if (!mine) { S.msg = '先輸入你算出來的數'; return 'nosave'; } const lx = !!S.L.a.n, nL = ckApply(S.L, P.o, P.k), nR = ckApply(S.R, P.o, P.k), want = lx ? nR.b : nL.b;
        if (!Q.eq(mine, want)) { S.wrong++; S.msg = `再算一次：${lx ? ckTxt(S.R).replace(/<[^>]+>/g, '') : ckTxt(S.L).replace(/<[^>]+>/g, '')} ${ckOp(P.o)} ${Q.str(P.k, 1).replace(/<span class="frac"><b>(\d+)<\/b><i>(\d+)<\/i><\/span>/, '$1/$2')} 等於多少？`; return 'nosave'; }
        const before = Math.abs(S.L.a.n ? S.L.b.n : S.R.b.n) + (Q.eq(S.L.a.n ? S.L.a : S.R.a, Q.mk(1)) ? 0 : 1); S.L = nL; S.R = nR; S.steps.push(P); S.pend = null; S.ent = 'k'; S.en = { k: '', r: '' }; S.hl = 0; S.runes++;
        if (T._solved(S)) { S.open = true; S.done[S.lv] = true; } return; } return false; },
    check(S) { return TOOLS.castle._solved(S) ? '✔ 門打開了！把 x 的值代回原來的等式，兩邊一樣就對了' : S.pend ? '先把另一邊算出來' : '選一種等量魔法，讓 x 那一邊越來越簡單'; },
    after() { scrBind(); } },
  scratch: { n: '草稿紙', ic: '✏️', tip: '沒有紙筆也可以算！用手指或滑鼠在格子紙上寫算式、畫圖。可以換紅筆、用橡皮擦，或一次全部擦掉。每一題的草稿會分開保存。',
    init: () => ({ v: 1 }), html: () => scrHtml(280), read: () => '在格子紙上寫下你的算式和想法', act: () => false, after() { scrBind(); } }
});
TB_IC.castle = '<rect x="6" y="16" width="36" height="28" fill="#b9a7d6" stroke="#7a62a8"/><path d="M6 16l4-8h6l4 8M28 16l4-8h6l4 8" fill="#9a86c0" stroke="#7a62a8"/><path d="M18 44V30a6 6 0 0 1 12 0v14z" fill="#8a5a3a"/><circle cx="21" cy="24" r="2" fill="#ffe066"/><circle cx="27" cy="24" r="2" fill="#ffe066"/><text x="38" y="12" font-size="10">🦉</text>';
TB_IC.scratch = '<rect x="6" y="6" width="34" height="38" rx="3" fill="#fffef6" stroke="#c9b79c" stroke-width="2"/><path d="M6 16h34M6 26h34M6 36h34M16 6v38M26 6v38" stroke="#e3ebf5"/><path d="M12 30q4-10 8-2t8-4" fill="none" stroke="#3a3a4a" stroke-width="2"/><path d="M30 36l12-14 4 4-12 14-6 2z" fill="#ffd36b" stroke="#b08a2a"/>';
TB_CAT.castle = 'calc'; TB_CAT.scratch = 'solve'; TB_REL.castle = ['eqbal', 'scratch', 'vboard']; TB_REL.eqbal = ['castle', 'fcalc', 'scratch'];
[1, 2, 3, 4, 5, 6, 7, 8, 9].forEach(g => { if (TB_GRADE[g] && !TB_GRADE[g].includes('scratch')) TB_GRADE[g].push('scratch'); }); [5, 6].forEach(g => { if (!TB_GRADE[g].includes('castle')) TB_GRADE[g].push('castle'); });

/* 推薦：有 x 的等式先進城堡；每一題的推薦工具都附上草稿紙 */
const tbSuggest4 = tbSuggest; tbSuggest = function (q, A, list) { let r = tbSuggest4(q, A, list); if ((r === 'eqbal' || r === 'castle') && !TOOLS.castle._var(q)) r = list.includes('scratch') ? 'scratch' : null; if (r === 'eqbal' && list.includes('castle')) { const e = q.eq || ''; return e && qLin(e.split(/[＝=]/)[0]) && qLin(e.split(/[＝=]/)[1]) ? 'castle' : r; } return r; };
const tbRec4 = tbRec; tbRec = function () { let L = tbRec4(); const lin = TB.q && TOOLS.castle._eq(TB.q), anyEq = TB.q && TOOLS.castle._var(TB.q); L = L.filter(k => (k !== 'castle' || lin) && (k !== 'eqbal' || anyEq)); if (lin && !L.includes('castle')) L.unshift('castle'); if (lin && !L.includes('eqbal')) L.splice(1, 0, 'eqbal'); if (tbAllowed().includes('scratch') && !L.includes('scratch')) { if (L.length >= 6) L.pop(); L.push('scratch'); } return L; };

/* ================= 🎮 互動關卡自動轉換：題目分析 → 互動等級 A～E → 可切換玩法 → 操作紀錄 → 教師覆寫 ================= */
const LV_OF = { A: ['scene', 'nline', 'share', 'array', 'fcut', 'fnline', 'fshare', 'mixconv', 'ribbon', 'fbar', 'fpie', 'tenframe', 'base10', 'facblock', 'ftree', 'venn', 'rabbits', 'hboard', 'cube', 'net', 'circle', 'unroll', 'area', 'ruler', 'cup', 'balance', 'clock', 'grid100', 'protractor'],
  B: ['speed', 'shop', 'qcomp', 'ratio', 'basepct', 'scale2', 'scalemap', 'chart', 'round', 'dec', 'unit', 'farea', 'fconv'], C: ['castle', 'eqbal', 'fcalc', 'simplify', 'sdiv'], D: ['vboard', 'recip', 'scratch'] };
const LV_NAME = { A: '完全互動', B: '模擬互動', C: '解謎互動', D: '工具輔助', E: '一般作答' };
const lvOf = k => Object.keys(LV_OF).find(L => LV_OF[L].includes(k)) || 'E';
const CONCEPT = { qcomp: 'base_comparison', shop: 'discount', basepct: 'percent', castle: 'equation', eqbal: 'equation', fcut: 'fraction_division', fnline: 'fraction_division', recip: 'fraction_division', fshare: 'fraction_division', mixconv: 'mixed_number', ribbon: 'measurement_division', fcalc: 'mixed_operations', simplify: 'multi_step', round: 'rounding', scale2: 'simplest_ratio', sdiv: 'short_division', speed: 'speed', scalemap: 'scale', chart: 'statistics', ftree: 'prime_factorization', venn: 'gcd', rabbits: 'lcm', hboard: 'factors_multiples', facblock: 'factors', fbar: 'fraction', fpie: 'fraction', farea: 'fraction_multiplication', grid100: 'decimal_percent', dec: 'decimal_division', nline: 'number_line', vboard: 'column_calculation', array: 'multiplication', share: 'division', base10: 'place_value', tenframe: 'make_ten', clock: 'time', ruler: 'length', unit: 'unit_conversion', area: 'area_perimeter', cube: 'volume', net: 'surface_area', circle: 'circle_area', unroll: 'circumference', protractor: 'angle', cup: 'capacity', balance: 'weight', ratio: 'ratio' };
const CONCEPT_ZH = { base_comparison: '基準量與比較量', discount: '打折與百分率', equation: '等式與未知數', fraction_division: '分數除法', mixed_number: '帶分數', measurement_division: '包含除（切割）', mixed_operations: '四則運算', multi_step: '多步驟應用題', rounding: '概數', simplest_ratio: '最簡單整數比', short_division: '短除法', speed: '速率', scale: '比例尺', statistics: '統計', prime_factorization: '質因數分解', gcd: '最大公因數', lcm: '最小公倍數', factors_multiples: '因數與倍數', factors: '因數', fraction: '分數', fraction_multiplication: '分數乘法', decimal_percent: '小數與百分率', decimal_division: '小數除法', number_line: '數線', column_calculation: '直式計算', multiplication: '乘法', division: '除法', place_value: '位值', make_ten: '湊十', time: '時間', length: '長度', unit_conversion: '單位換算', area_perimeter: '面積與周長', volume: '體積', surface_area: '表面積', circle_area: '圓面積', circumference: '圓周長', angle: '角度', capacity: '容量', weight: '重量', ratio: '比與比值', general: '一般作答', scene_add: '加法情境', scene_sub: '減法情境', scene_mul: '乘法情境', scene_div: '平均分', scene_pack: '包含除', scene_gap: '間隔問題', scene_meet: '公倍數情境', scene_count: '數數' };
/* 同一個數學關係，可以換不同玩法 */
const ALT = { base_comparison: ['qcomp', 'nline', 'scene', 'array'], multiplication: ['array', 'scene', 'nline'], division: ['share', 'scene', 'nline'], fraction_division: ['fcut', 'fnline', 'ribbon', 'recip', 'fbar'], equation: ['castle', 'eqbal'], lcm: ['rabbits', 'hboard', 'sdiv'], gcd: ['venn', 'sdiv', 'hboard'], number_line: ['nline', 'scene'], discount: ['shop', 'grid100'], rounding: ['round', 'nline'] };
function qKey(q) { return (CUR && CUR.id || '') + '|' + (q && (q.src || (q.text || '').replace(/<[^>]+>/g, '').replace(/\d+/g, '#').slice(0, 40))); }
function qAnalyze(q, A) { A = A || TB.A || {}; const t = (q.text || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(), sug = TB.q === q ? TB.sug : null, concept = CONCEPT[sug] || (sug === 'scene' && TB.S && TB.S.mode ? 'scene_' + TB.S.mode : sug ? sug : 'general');
  const P = typeof scParse === 'function' ? scParse(q) : null, known = {}; let unknown = '答案';
  if (sug === 'qcomp') { const C = qcParse(q); unknown = { cmp: 'comparison', base: 'base', times: 'multiplier' }[C.mode]; if (C.mode !== 'cmp') known.comparison = Q.str(C.cmp).replace(/<[^>]+>/g, '/'); if (C.mode !== 'base') known.base = Q.str(C.base).replace(/<[^>]+>/g, '/'); if (C.mode !== 'times') known.multiplier = Q.str(C.k).replace(/<[^>]+>/g, '/'); }
  else if (P) P.ns.forEach((n, i) => { known['n' + (i + 1)] = n.v + (n.u || ''); });
  const L = tbAllowed(), base = (ALT[CONCEPT[sug]] || []).concat(typeof tbRec === 'function' && TB.q === q ? tbRec() : []), games = []; base.forEach(k => { if (k && L.includes(k) && !games.includes(k) && lvOf(k) !== 'E' && k !== 'scratch' && games.length < 4) games.push(k); });
  const ov = (TBSET.ov || {})[qKey(q)]; if (ov && L.includes(ov)) { const i = games.indexOf(ov); if (i >= 0) games.splice(i, 1); games.unshift(ov); }
  return { id: qKey(q), grade: A.grade || 0, unit: ((typeof BANK_BY !== 'undefined' && CUR && BANK_BY[CUR.id]) || {}).group || A.unit || '', concept, question: t, known, unknown, unitWord: P && P.ns[0] ? P.ns[0].u : '', object: P ? P.obj[0] : '', preferredGames: games, interactionLevel: games.length ? lvOf(games[0]) : 'E', teacherOverride: ov || null }; }
/* 教師覆寫與降級 */
const tbSuggest5 = tbSuggest; tbSuggest = function (q, A, list) { const ov = (TBSET.ov || {})[qKey(q)]; if (ov && list.includes(ov)) return ov; const r = tbSuggest5(q, A, list); if (!r && TBSET.fallback !== 0 && list.includes('scratch')) return null; return r; };
(() => { const B0 = tbBox; tbBox = function (q, A) { const h = B0(q, A); if (!h || !TB.q || !TB.plain) return h; TB.ana = null; if (TBSET.auto === 0 && TB.k) { TB.k = null; TB.S = null; return `<div class="tbx" id="tbx"><div class="tbbody" id="tbbody">${tbInner()}</div></div>`; } if (!TB.sug && TBSET.fallback !== 0 && TB.list.includes('scratch')) TB.sug = 'scratch'; if (TBSET.auto !== 0 && !TB.k && TB.sug && 'ABC'.includes(lvOf(TB.sug)) && !q.tool && !(A.grade <= 2 && q.pic)) { tbOpen(TB.sug, true); return `<div class="tbx" id="tbx"><div class="tbbody" id="tbbody">${tbInner()}</div></div>`; } return h; };
  /* 操作區上方：互動等級＋換玩法 */
  const I0 = tbInner; tbInner = function () { const h = I0(); if (!TB.q || !TB.k) return h; if (!TB.ana || TB.ana.q !== TB.q) TB.ana = { q: TB.q, d: qAnalyze(TB.q) }; const d = TB.ana.d, lv = lvOf(TB.k), games = d.preferredGames;
    const sw = TBSET.switch !== 0 && games.length > 1 ? `<span class="gmsw"><small>🎮 換玩法：</small>${games.map(k => `<button class="gmb ${TB.k === k ? 'on' : ''}" data-ta="game" data-tv="${k}">${tbIcon(k)}<span>${TOOLS[k].n.replace(/（.*）/, '')}</span></button>`).join('')}</span>` : '';
    return `<div class="gmbar"><span class="lvb lv${lv}" title="${LV_NAME[lv]}">${lv}・${LV_NAME[lv]}</span>${sw}</div>` + h; };
  /* 操作紀錄：步數、錯誤次數、錯誤類型 */
  const A0 = tbAct; tbAct = function (a, v) { if (a === 'game') { if (TB.k !== v && TOOLS[v]) { tbOpen(v); tbDock && tbDock(); } return; }
    const k = TB.k, before = TB.S && TB.S.msg; const r = A0(a, v); if (TBSET.record !== 0 && k && CUR && CUR.id && !/^(tip|full|close|undo|redo|reset|ent|key|spen|sundo|sclr)$/.test(a)) { const msg = TB.S && TB.S.msg; ST.oplog = ST.oplog || {}; const o = ST.oplog[CUR.id] = ST.oplog[CUR.id] || { n: 0, err: 0, ty: {} }; o.n++; if (msg && msg !== before) { o.err++; const key = msg.replace(/[\d.]+/g, '#').slice(0, 26); o.ty[key] = (o.ty[key] || 0) + 1; } } return r; };
})();
function tbOpSummary(id) { const o = ST.oplog && ST.oplog[id]; if (!o || !o.n) return ''; const top = Object.entries(o.ty).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k, n]) => `${k}（${n}）`).join('、'); return `<br><small class="tbused">🖐️ 操作 ${o.n} 步・錯誤 ${o.err} 次${top ? `・常見：${top}` : ''}</small>`; }
/* 教師後台：互動關卡控制＋目前題目分析與覆寫 */
if (TBSET.auto === undefined) TBSET.auto = 1; if (TBSET.switch === undefined) TBSET.switch = 1; if (TBSET.fallback === undefined) TBSET.fallback = 1; if (TBSET.record === undefined) TBSET.record = 1; TBSET.ov = TBSET.ov || {};
(() => { const S0 = tbSettings; tbSettings = function () { S0(); if (!tbTeach) return; const box = document.getElementById('mbox'); if (!box) return; const div = document.createElement('div'), tog = (k, t) => `<label class="tbsw"><span>${t}</span><input type="checkbox" data-sk3="${k}" ${TBSET[k] ? 'checked' : ''}><i></i></label>`;
    let ana = ''; if (TB.q) { const d = qAnalyze(TB.q), L = tbAllowed().filter(k => k !== 'scratch'); ana = `<h3>🔍 目前題目的分析（可修改）</h3><div class="anabox"><div><b>互動等級</b>${d.interactionLevel}・${LV_NAME[d.interactionLevel]}</div><div><b>數學概念</b>${CONCEPT_ZH[d.concept] || d.concept}（${d.concept}）</div><div><b>推薦玩法</b>${d.preferredGames.map(k => TOOLS[k].n).join('、') || '（一般作答）'}</div><div><b>教師指定玩法</b><select id="anaov"><option value="">（系統自動）</option>${L.map(k => `<option value="${k}" ${d.teacherOverride === k ? 'selected' : ''}>${TOOLS[k].n}</option>`).join('')}</select></div><details><summary>題目分析資料（JSON）</summary><pre>${JSON.stringify(d, null, 2).replace(/</g, '&lt;')}</pre></details></div>`; }
    div.innerHTML = `<h3>🎮 互動關卡控制</h3><div class="tbsws">${tog('auto', '自動將適合的題目轉成互動遊戲（進題目就打開教具）')}${tog('switch', '允許學生切換不同互動玩法')}${tog('fallback', '無法互動時自動改用通用作答（推薦草稿紙）')}${tog('record', '記錄學生的操作步驟與錯誤類型')}</div>${ana}`; box.appendChild(div);
    div.querySelectorAll('[data-sk3]').forEach(x => x.onchange = () => { TBSET[x.dataset.sk3] = x.checked ? 1 : 0; tbSaveSet(); if (TB.q) tbRender(); });
    const sel = div.querySelector('#anaov'); if (sel) sel.onchange = () => { const k = qKey(TB.q); if (sel.value) TBSET.ov[k] = sel.value; else delete TBSET.ov[k]; tbSaveSet(); TB.ana = null; TB.sug = sel.value || tbSuggest(TB.q, TB.A, TB.list); if (sel.value) tbOpen(sel.value); tbDock(); toast('已更新這一題的玩法'); }; }; })();

/* ================= 🐰 兔兔進位積木工廠（加法引擎）：逐欄合併 → 滿十親手打包 → 進位 → 選答案數字 ================= */
/* 同一套位值、滿十交換、進位與驗證規則，換主題就是：積木工廠、松鼠橡實倉庫、兔兔包裹郵局、貓頭鷹魔法水晶 */
const AF_THEMES = { block: ['兔兔進位積木工廠', '🐰', ['個', '十', '百', '千', '萬']], acorn: ['松鼠橡實倉庫', '🐿️', ['🌰', '👝', '🧺', '📦', '🏠']], parcel: ['兔兔包裹郵局', '📮', ['✉️', '📦', '🗃️', '🚚', '🏤']], crystal: ['貓頭鷹魔法水晶', '🦉', ['💠', '🔷', '💎', '🔮', '👑']] };
const AF_PLACE = ['個位', '十位', '百位', '千位', '萬位'];
const afDig = (n, c) => Math.floor(n / 10 ** c) % 10;
function afParse(q) { const t = (q.text || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  let m = t.match(/[□？?（(]\s*[)）]?\s*[＋+]\s*(\d{1,4})\s*[＝=]\s*(\d{1,5})/); if (m) return { mode: 'puzzle', b: +m[1], sum: +m[2] };
  m = t.match(/(\d{1,4})\s*[＋+]\s*[□？?（(]\s*[)）]?\s*[＝=]\s*(\d{1,5})/); if (m) return { mode: 'puzzle', b: +m[1], sum: +m[2] };
  m = t.match(/(\d{1,4})\s*[＋+]\s*(\d{1,4})(?!\s*[＋+－\-×÷])/); if (m && !/[－\-×÷]\s*\d/.test(t.slice(Math.max(0, m.index - 3), m.index))) return { mode: 'add', a: +m[1], b: +m[2] };
  return null; }
function afWord(q) { const t = (q.text || '').replace(/<[^>]+>/g, ' '); if (/class="frac"|\d\.\d/.test(q.text || '')) return null; const ns = (t.match(/\d+/g) || []).map(Number).filter(v => v > 0 && v <= 9999); if (ns.length === 2 && /合起來|一共|總共|共有|共幾|再.{0,6}(買|來|給|拿|收到|摘|撿)|又.{0,6}(買|來|給|拿|收到|摘|撿)|加起來/.test(t) && !/剩|少|相差|多多少|每|倍|平分/.test(t) && !/(一|1\s*)[副盒包袋箱組排隻輛台份雙打束]/.test(t)) return { mode: 'add', a: ns[0], b: ns[1] }; return null; }
Object.assign(TOOLS, {
  addfac: { n: '兔兔進位積木工廠', ic: '🐰', tip: '從個位開始：①把這一欄的積木合併（藍色＝第一個數、橘色＝第二個數、綠色＝上一欄進位）②如果滿 10 個，要親手按「打包 10 個」，變成 1 個進到左邊一欄 ③選出這一欄要寫的數字。一欄一欄做到最左邊。',
    init(q) { const P = (q && (afParse(q) || afWord(q))) || { mode: 'add', a: 47, b: 35 }; return TOOLS.addfac._mk(P, 'block'); },
    _mk(P, theme) { const a = P.mode === 'puzzle' ? null : P.a, b = P.b, sum = P.mode === 'puzzle' ? P.sum : P.a + P.b, n = P.mode === 'puzzle' ? String(sum).length : Math.max(String(a).length, String(b).length);
      return { mode: P.mode, a, b, sum, n, theme, col: 0, merged: false, carry: [0], pk: false, dig: [], ad: [], tower: 0, msg: '', done: false }; },
    _cnt(S) { const c = S.col, av = S.mode === 'puzzle' ? (S.ad[c] ?? null) : afDig(S.a, c); return { av, bv: afDig(S.b, c), cin: S.carry[c] || 0 }; },
    _cols(S) { return S.n + ((S.carry[S.n] || 0) ? 1 : 0); },
    html(S) { const T = TOOLS.addfac, th = AF_THEMES[S.theme], ic = th[2], cols = Math.max(T._cols(S), S.mode === 'puzzle' ? String(S.sum).length : 0), cur = S.col;
      const cell = (txt, cls = '') => `<td class="${cls}">${txt}</td>`, idx = [...Array(cols).keys()].reverse();
      let tab = `<table class="aftab"><tr class="afcar">${cell('')}${idx.map(c => cell(S.carry[c] ? `<i>${S.carry[c]}</i>` : '', c === cur ? 'now' : '')).join('')}</tr>`;
      tab += `<tr>${cell('')}${idx.map(c => cell(S.mode === 'puzzle' ? (c < S.n ? (S.ad[c] != null ? S.ad[c] : '□') : '') : (c < String(S.a).length ? afDig(S.a, c) : ''), c === cur ? 'now' : '')).join('')}</tr><tr>${cell('＋')}${idx.map(c => cell(c < String(S.b).length ? afDig(S.b, c) : '', c === cur ? 'now' : '')).join('')}</tr>`;
      tab += `<tr class="afans">${cell('')}${idx.map(c => cell(S.mode === 'puzzle' ? afDig(S.sum, c) : (S.dig[c] != null ? S.dig[c] : '?'), (c === cur ? 'now ' : '') + (S.dig[c] != null ? 'ok' : ''))).join('')}</tr></table><div class="afplace">${idx.map(c => `<span class="${c === cur ? 'now' : ''}">${AF_PLACE[c] || ''}</span>`).join('')}</div>`;
      let h = `<div class="tbrow">${Object.entries(AF_THEMES).map(([k, v]) => tbBtn('theme', k, `${v[1]} ${v[0].replace(/^兔兔|^松鼠|^貓頭鷹/, '')}`, S.theme === k ? 'on sm' : 'sm')).join('')}</div>`;
      h += `<div class="afwrap"><div class="afform">${tab}</div><div class="aftower">${Array.from({ length: S.tower }, (_, i) => `<b class="aflayer" style="background:${['#f6a9c4', '#8fc8ee', '#ffd36b', '#9ed27c', '#b49ae0'][i % 5]}"></b>`).join('')}<small>${S.theme === 'block' ? '🦫 高塔' : th[1]}</small></div></div>`;
      if (S.done) return h + `<div class="ckwin">🎉 完成了！每一欄都算好了${S.tower ? `，蓋了 ${S.tower} 層` : ''}</div><div class="tbrow">${tbBtn('fill', 0, '📝 把答案填到答案格')}${tbBtn('newq', 'mid', '再玩一題', 'sm')}</div>`;
      const { av, bv, cin } = T._cnt(S), place = AF_PLACE[cur] || '', unit = ic[Math.min(cur, 4)], up = ic[Math.min(cur + 1, 4)];
      const blk = (n, cls) => Array.from({ length: n }, () => `<b class="afb ${cls}">${S.theme === 'block' ? '' : unit}</b>`).join('');
      h += `<div class="afnow">正在計算：<b>${place}</b>（第 ${cur + 1} 步）</div>`;
      if (S.mode === 'puzzle' && av == null) return h + `<p class="fdtip">□ 的${place}要填幾，才會讓 ${bv}${cin ? ` ＋ 進位 ${cin}` : ''} 加起來，個位是 ${afDig(S.sum, cur)}？</p><div class="afpad">${[...Array(10).keys()].map(d => `<button class="ldk" data-ta="pz" data-tv="${d}">${d}</button>`).join('')}</div>`;
      if (!S.merged) h += `<div class="afcolbox"><div><small>第一個數 ${av}</small>${blk(av, 'a')}</div><div><small>第二個數 ${bv}</small>${blk(bv, 'b')}</div>${cin ? `<div><small>進位 ${cin}</small>${blk(cin, 'c')}</div>` : ''}</div><div class="tbrow">${tbBtn('merge', 0, '🤲 把這一欄的積木合併')}</div>`;
      else { const tot = av + bv + cin - (S.pk ? 10 : 0), arr = []; for (let i = 0; i < av; i++) arr.push('a'); for (let i = 0; i < bv; i++) arr.push('b'); for (let i = 0; i < cin; i++) arr.push('c'); const rest = S.pk ? arr.slice(10) : arr;
        h += `<div class="aftray ${!S.pk && arr.length >= 10 ? 'full' : ''}">${!S.pk && arr.length >= 10 ? `<span class="afgrp">${arr.slice(0, 10).map(c => blk(1, c)).join('')}</span>${arr.slice(10).map(c => blk(1, c)).join('')}` : rest.map(c => blk(1, c)).join('')}${S.pk ? `<span class="afmoved">📦 10 個已打包成 1 個${S.theme === 'block' ? AF_PLACE[cur + 1] || '' : up}，送到左邊一欄</span>` : ''}</div>`;
        if (!S.pk && arr.length >= 10) h += `<div class="afalert">滿 10 個了！可以把 10 個${S.theme === 'block' ? place.replace('位', '') : unit}打包成 1 個${S.theme === 'block' ? (AF_PLACE[cur + 1] || '').replace('位', '') : up}</div><div class="tbrow">${tbBtn('pack', 0, '📦 打包 10 個（進位）')}</div>`;
        h += `<p class="fdtip">數一數這一欄現在有幾個，選出要寫在${place}的數字</p><div class="afpad">${[...Array(10).keys()].map(d => `<button class="ldk" data-ta="dig" data-tv="${d}">${d}</button>`).join('')}</div>`; }
      return h + `<details class="rdin"><summary>🎲 出一題練習</summary><div class="tbrow">${[['easy', '基礎 23＋14'], ['mid', '初級 47＋35'], ['hard', '中級 三位數'], ['adv', '進階 四位數'], ['chal', '挑戰 1999＋1'], ['pz', '解謎 □＋258＝634']].map(([k, n]) => tbBtn('newq', k, n, 'sm')).join('')}</div></details>`; },
    read(S) { if (S.msg) return '⚠️ ' + S.msg; if (S.done) return '✔ 每一欄都完成了！'; const T = TOOLS.addfac, { av, bv, cin } = T._cnt(S); if (S.mode === 'puzzle' && av == null) return `解謎：找出 □ 的${AF_PLACE[S.col]}`; if (!S.merged) return `${AF_PLACE[S.col]}：${av} ＋ ${bv}${cin ? ` ＋ 進位 ${cin}` : ''}，先把積木合併`; const tot = av + bv + cin; return tot >= 10 && !S.pk ? `合併後有 <b>${tot}</b> 個，滿 10 個了，要先打包！` : `這一欄現在有 <b>${tot - (S.pk ? 10 : 0)}</b> 個${S.pk ? '（10 個已經打包進位）' : ''}`; },
    act(S, a, v) { S.msg = ''; const T = TOOLS.addfac;
      if (a === 'theme') { if (S.theme === v) return false; S.theme = v; return; }
      if (a === 'newq') { const R = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1)); let P; if (v === 'easy') P = { mode: 'add', a: R(11, 44), b: R(11, 44) }; else if (v === 'mid') { const x = R(15, 69), y = R(15, 29); P = { mode: 'add', a: x, b: y + (afDig(x, 0) + afDig(y, 0) < 10 ? 5 : 0) }; } else if (v === 'hard') P = { mode: 'add', a: R(150, 589), b: R(150, 399) }; else if (v === 'adv') P = { mode: 'add', a: R(1200, 4999), b: R(1500, 4888) }; else if (v === 'chal') P = { mode: 'add', a: [999, 1999, 9999, 4995][R(0, 3)], b: R(1, 9) }; else { const b = R(120, 489), s = b + R(120, 499); P = { mode: 'puzzle', b, sum: s }; }
        Object.assign(S, T._mk(P, S.theme)); return; }
      if (S.done) { if (a === 'fill') { const el = document.getElementById('a0'), ans = S.mode === 'puzzle' ? S.ad.slice().reverse().join('').replace(/^0+(?=\d)/, '') : S.dig.slice(0, T._cols(S)).reverse().join('').replace(/^0+(?=\d)/, ''); if (el && TB.q && TB.q.kind === 'num') { el.value = ans; el.dispatchEvent(new Event('input')); toast('已經填好了，按「好了」送出答案！'); } else S.msg = '這一題的答案格請自己填寫'; return 'nosave'; } return false; }
      const { av, bv, cin } = T._cnt(S);
      if (a === 'pz') { if (S.mode !== 'puzzle' || av != null) return false; S.ad[S.col] = v; return; }
      if (a === 'merge') { if (S.merged) return false; S.merged = true; return; }
      if (a === 'pack') { if (!S.merged || S.pk || av + bv + cin < 10) { S.msg = '還沒滿 10 個，不能打包'; return 'nosave'; } S.pk = true; S.carry[S.col + 1] = 1; return; }
      if (a === 'dig') { if (!S.merged) { S.msg = '先把積木合併'; return 'nosave'; } const tot = av + bv + cin; if (tot >= 10 && !S.pk) { S.msg = '滿 10 個要先打包，送到左邊一欄（進位）'; return 'nosave'; } const want = tot - (S.pk ? 10 : 0);
        if (S.mode === 'puzzle') { if (want !== afDig(S.sum, S.col)) { S.msg = `${S.col ? '' : ''}加起來這一欄是 ${want}，不是 ${afDig(S.sum, S.col)}，□ 的數字要換一個`; S.ad[S.col] = null; S.merged = false; S.pk = false; S.carry[S.col + 1] = 0; return 'nosave'; } if (v !== want) { S.msg = '數一數這一欄剩下幾個'; return 'nosave'; } }
        else if (v !== want) { S.msg = cin && v === want - 1 ? '別忘了上一欄打包進來的綠色積木！' : '再數一數這一欄有幾個'; return 'nosave'; }
        S.dig[S.col] = v; S.tower++; const last = S.col + 1 >= S.n; if (last && !S.carry[S.col + 1]) { S.done = true; return; }
        S.col++; S.merged = false; S.pk = false; return; }
      if (a === 'fill') return false; return false; },
    check(S) { if (S.done) return '✔ 每一欄都算對了，進位也打包好了！'; const { av, bv, cin } = TOOLS.addfac._cnt(S); if (S.mode === 'puzzle' && av == null) return '先找出 □ 這一欄的數字'; if (!S.merged) return '先把這一欄的積木合併'; if (av + bv + cin >= 10 && !S.pk) return '滿 10 個了，記得打包進位'; return '數一數這一欄剩幾個，選出數字'; }
  }
});
/* 最後一欄只剩進位時：只有綠色積木 */
(() => { const C0 = TOOLS.addfac._cnt; TOOLS.addfac._cnt = function (S) { if (S.mode === 'add' && S.col >= S.n) return { av: 0, bv: 0, cin: S.carry[S.col] || 0 }; return C0(S); }; })();
TB_IC.addfac = '<rect x="4" y="30" width="7" height="7" rx="1.5" fill="#8fc8ee" stroke="#3a7ab0"/><rect x="12" y="30" width="7" height="7" rx="1.5" fill="#ffb07a" stroke="#c0602a"/><rect x="4" y="22" width="7" height="7" rx="1.5" fill="#8fc8ee" stroke="#3a7ab0"/><rect x="12" y="22" width="7" height="7" rx="1.5" fill="#ffb07a" stroke="#c0602a"/><rect x="26" y="8" width="7" height="30" rx="1.5" fill="#9ed27c" stroke="#5f8a4a"/><path d="M28 14h3M28 20h3M28 26h3M28 32h3" stroke="#5f8a4a"/><path d="M20 20q4-8 6-6" fill="none" stroke="#e06a8a" stroke-width="2"/><text x="40" y="20" font-size="9">🐰</text>';
Object.assign(TB_CAT, { addfac: 'calc' }); TB_REL.addfac = ['base10', 'vboard', 'nline'];
[1, 2, 3, 4, 5, 6].forEach(g => { if (!TB_GRADE[g].includes('addfac')) TB_GRADE[g].unshift('addfac'); });
if (typeof LV_OF !== 'undefined') LV_OF.A.push('addfac'); if (typeof CONCEPT !== 'undefined') CONCEPT.addfac = 'addition'; if (typeof ALT !== 'undefined') ALT.addition = ['addfac', 'base10', 'nline', 'vboard']; if (typeof CONCEPT_ZH !== 'undefined') CONCEPT_ZH.addition = '整數加法';
/* 所有整數加法題都先進積木工廠（分數、小數加法維持原本工具） */
const tbSuggest6 = tbSuggest; tbSuggest = function (q, A, list) { if (list.includes('addfac') && !q.tool && (afParse(q) || afWord(q)) && !/class="frac"|\d\.\d/.test(q.text || '') && !/[×÷－]|-\s*\d/.test(((q.text || '').replace(/<[^>]+>/g, ' ').match(/\d[\d\s＋+－\-×÷]*\d/) || [''])[0])) return 'addfac'; return tbSuggest6(q, A, list); };
/* 加法題不再自動放錢幣工具，改用積木工廠（錢幣工具仍可從工具箱以外的題型使用） */
(() => { const M0 = isMoneyQ; isMoneyQ = function (q) { if (TB_GRADE[1].includes('addfac') && (afParse(q) || afWord(q)) && !/class="frac"|\d\.\d/.test(q.text || '')) return false; return M0(q); }; })();
(() => { const V0 = autoVis; autoVis = function (q, A) { if (TB_GRADE[1].includes('addfac') && (afParse(q) || afWord(q)) && !/class="frac"|\d\.\d/.test(q.text || '')) return; return V0(q, A); }; })();

/* ================= ➗ 除法引擎：河狸位值拆解工坊（直式＋位值交換）、貓頭鷹除法迷宮（二位數除數試商）、松鼠分橡實（點籃子分配） ================= */
const DV_PN = ['個', '十', '百', '千', '萬'], DV_DN = ['十分位', '百分位', '千分位'];
function dvParse(q) { const t = (q.text || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); if (/class="frac"/.test(q.text || '')) return null; const m = t.match(/(\d{1,5}(?:\.\d{1,3})?)\s*(?:÷|除以)\s*(\d{1,3})(?![\d.])/); if (m) return { N: m[1], d: +m[2] }; return null; }
/* 把被除數拆成位：[{name, v, w(位數權重)}] */
function dvPlaces(N) { const [i, f = ''] = String(N).split('.'); const P = i.split('').map((c, k) => ({ v: +c, w: i.length - 1 - k })); f.split('').forEach((c, k) => P.push({ v: +c, w: -(k + 1) })); return P; }
const dvName = w => w >= 0 ? DV_PN[w] || '' : DV_DN[-w - 1] || '';
const DV_TH = { beaver: ['河狸位值拆解工坊', '🦫', ['🟫', '🟧', '🟨', '🟩', '▫️']], penguin: ['企鵝冰淇淋店', '🐧', ['🧃', '🥤', '🍦', '🧊', '💧']] };
Object.assign(TOOLS, {
  divfac: { n: '河狸位值拆解工坊', ic: '🦫', tip: '從最高位開始：①把這一位的積木平均分給每隻動物（按「每隻分 1 個」或點籃子）②選出每隻分到幾個（就是商的這一位）③分不完的，要親手「換成 10 個下一位」再繼續分。最後用「商 × 除數 ＋ 餘數」驗算。',
    init(q) { const P = (q && dvParse(q)) || { N: '156', d: 3 }; return TOOLS.divfac._mk(P.N, P.d, P.d >= 10 ? 'maze' : 'blocks', 'beaver'); },
    _mk(N, d, mode, theme) { const pl = dvPlaces(N); return { N: String(N), d, mode, theme, pl, idx: 0, carry: 0, bk: Array(Math.min(d, 12)).fill(0), qd: [], phase: 'share', rem: null, log: [], ver: false, en: { p: '', r: '', v: '' }, ent: 'p', mz: { P: null, q: null, step: 'q' }, done: false, msg: '' }; },
    _pool(S) { const p = S.pl[S.idx]; return p ? p.v + S.carry * 10 : 0; },
    _qstr(S) { const ws = S.pl.map(p => p.w); let s = ''; S.qd.forEach((d, k) => { if (ws[k] === -1) s += '.'; s += d; }); return s.replace(/^0+(?=\d)/, ''); },
    html(S) { const T = TOOLS.divfac, th = DV_TH[S.theme], P = S.pl, cur = S.idx;
      const form = `<div class="dvform"><div class="dvq">${P.map((p, k) => `${p.w === -1 ? '<b class="dvdot">.</b>' : ''}<span class="${k === cur && !S.done ? 'now' : ''} ${S.qd[k] === 0 && !S.qd.slice(0, k).some(x => x) ? 'lead' : ''}">${S.qd[k] != null ? S.qd[k] : ''}</span>`).join('')}</div><div class="dvn"><span class="dvd">${S.d}</span><span class="dvbr">)</span>${P.map((p, k) => `${p.w === -1 ? '<b class="dvdot">.</b>' : ''}<span class="${k === cur && !S.done ? 'now' : ''}">${p.v}</span>`).join('')}</div><div class="dvlog">${S.log.slice(-4).map(l => `<div>${l}</div>`).join('')}</div></div>`;
      let h = `<div class="tbrow">${tbBtn('mode', 'blocks', '🦫 積木分配（一位數除數）', S.mode === 'blocks' ? 'on sm' : 'sm')}${tbBtn('mode', 'maze', '🦉 除法迷宮（試商）', S.mode === 'maze' ? 'on sm' : 'sm')}${S.mode === 'blocks' ? tbBtn('theme', 0, S.theme === 'beaver' ? '🐧 換成企鵝冰淇淋店' : '🦫 換成河狸工坊', 'sm') : ''}</div>` + form;
      if (S.done) { if (!S.ver) return h + `<div class="ckwin">🎉 商是 ${T._qstr(S)}${S.rem ? `，餘數 ${S.rem}` : ''}！</div><p class="fdtip">驗算：商 × 除數 ＋ 餘數 ＝ ？（算對了才代表除對了）</p>${tbIn(S, [['v', `${T._qstr(S)} × ${S.d}${S.rem ? ` ＋ ${S.rem}` : ''}`]])}<div class="tbrow">${tbBtn('verify', 0, '✅ 驗算')}</div>`;
        return h + `<div class="ckwin">✔ 驗算正確！${T._qstr(S)} × ${S.d}${S.rem ? ` ＋ ${S.rem}` : ''} ＝ ${S.N}</div><div class="tbrow">${tbBtn('fill', 0, '📝 把商填到答案格')}${tbBtn('newq', 0, '再玩一題', 'sm')}</div>`; }
      if (S.mode === 'maze') { const M = S.mz, Pv = M.P ?? (P[0].v), door = `<div class="dvdoors">${P.map((p, k) => `<span class="${S.qd[k] != null ? 'open' : k === cur ? 'now' : ''}">${S.qd[k] != null ? '🚪✨' : '🔒'}</span>`).join('')}</div>`;
        h += door + `<div class="afnow">要分的數：<b>${Pv}</b> ÷ ${S.d}</div>`;
        if (M.step === 'q') h += `<p class="fdtip">試商：${Pv} 裡面有幾個 ${S.d}？選一個數字試試</p><div class="afpad">${[...Array(10).keys()].map(d => `<button class="ldk" data-ta="tq" data-tv="${d}">${d}</button>`).join('')}</div>`;
        else h += `<p class="fdtip">商是 ${M.q}：算出 ${M.q} × ${S.d} ＝ ？再算 ${Pv} － 乘出來的數 ＝ 餘數</p>${tbIn(S, [['p', `${M.q} × ${S.d}`], ['r', '相減後剩下']])}<div class="tbrow">${tbBtn('mz', 0, '🔑 開門')}</div>`;
        return h + `<details class="ckscr"><summary>✏️ 草稿紙</summary>${scrHtml(180)}</details>`; }
      const pool = T._pool(S), left = pool - S.bk.reduce((a, b) => a + b, 0), nm = dvName(P[cur].w), ic = th[2][Math.min(Math.max(P[cur].w, -1) + 1, 4)];
      h += `<div class="afnow">正在分：<b>${nm}</b>${S.carry ? `（${P[cur].v} 個＋換來的 ${S.carry * 10} 個）` : ''}</div>`;
      if (S.phase === 'exch') return h + `<div class="afalert">還剩 ${S.rem} 個${nm}分不完！1 個${nm}可以換成 10 個${dvName(P[cur].w - 1) || '下一位'}</div><div class="tbrow">${cur < P.length - 1 ? tbBtn('exch', 0, `🔄 把 ${S.rem} 個${nm}換成 ${S.rem * 10} 個${dvName(P[cur].w - 1)}`) : tbBtn('ext', 0, `➕ 補一個 0，換成 ${S.rem * 10} 個${dvName(P[cur].w - 1)}繼續分`) + tbBtn('stop', 0, `停下來，餘數是 ${S.rem}`, 'sm')}</div>`;
      h += `<div class="dvpool"><small>還沒分的${nm}：${left} 個</small>${left <= 40 ? Array.from({ length: left }, () => `<b class="dvb">${ic}</b>`).join('') : `<b class="dvb">${ic}</b> × ${left}`}</div>`;
      h += `<div class="dvbk">${S.bk.map((n, i) => `<div class="dvbask"><button data-ta="put" data-tv="${i}">${th[1]}<small>第 ${i + 1} 隻</small><b>${n} 個</b></button><button class="tk" data-ta="take" data-tv="${i}">取回</button></div>`).join('')}${S.d > 12 ? `<small>（除數太大，只畫 12 隻）</small>` : ''}</div>`;
      h += `<div class="tbrow">${tbBtn('round', 0, '🔁 每隻分 1 個')}${tbBtn('allr', 0, '一直分到不夠', 'sm')}</div><p class="fdtip">分好了：每隻分到幾個${nm}？（就是商的${nm}位）</p><div class="afpad">${[...Array(10).keys()].map(d => `<button class="ldk" data-ta="qd" data-tv="${d}">${d}</button>`).join('')}</div>`;
      return h + `<details class="rdin"><summary>🎲 出一題練習</summary><div class="tbrow">${[['24÷6', '24÷6'], ['156÷3', '156÷3'], ['345÷5', '345÷5'], ['618÷3', '618÷3（商中間有 0）'], ['23÷5', '23÷5（有餘數）'], ['3.6÷6', '3.6÷6（小數）'], ['936÷24', '936÷24（迷宮）']].map(([k, n]) => tbBtn('newq', k, n, 'sm')).join('')}</div></details>`; },
    read(S) { if (S.msg) return '⚠️ ' + S.msg; const T = TOOLS.divfac; if (S.done) return S.ver ? '✔ 除法和驗算都完成了' : `商 ${T._qstr(S)}${S.rem ? `，餘數 ${S.rem}` : ''}，接著驗算`; if (S.mode === 'maze') return `第 ${S.idx + 1} 道門：${S.mz.step === 'q' ? '先試商' : '算出乘積和餘數'}`;
      const pool = T._pool(S), left = pool - S.bk.reduce((a, b) => a + b, 0), nm = dvName(S.pl[S.idx].w); return S.phase === 'exch' ? `剩下的 ${nm} 要換成下一位才能繼續分` : left >= S.d ? `${nm}還有 ${left} 個，夠每隻再分 1 個` : `每隻都分到一樣多了嗎？還剩 ${left} 個${nm}`; },
    act(S, a, v) { S.msg = ''; const T = TOOLS.divfac, k = tbKey(S, a, v); if (k) return k;
      if (a === 'mode') { if (S.mode === v) return false; if (v === 'blocks' && S.d > 12) { S.msg = '除數太大，積木分不完，請用除法迷宮'; return 'nosave'; } Object.assign(S, T._mk(S.N, S.d, v, S.theme)); return; }
      if (a === 'theme') { S.theme = S.theme === 'beaver' ? 'penguin' : 'beaver'; return 'nosave'; }
      if (a === 'newq') { const [N, d] = (v || ['156÷3', '345÷5', '618÷3', '936÷24'][Math.floor(Math.random() * 4)]).split('÷'); Object.assign(S, T._mk(N, +d, +d >= 10 ? 'maze' : 'blocks', S.theme)); return; }
      if (a === 'fill') { const el = document.getElementById('a0'); if (el && TB.q && TB.q.kind === 'num') { el.value = T._qstr(S); el.dispatchEvent(new Event('input')); toast('已經填好了，按「好了」送出答案！'); } else if (TB.q && TB.q.kind === 'multi') { const f = [...document.querySelectorAll('#card input.num')]; if (f[0]) f[0].value = T._qstr(S); if (f[1] && S.rem != null) f[1].value = S.rem; toast('商和餘數已經填好，檢查後送出'); } else S.msg = '這一題的答案格請自己填寫'; return 'nosave'; }
      if (a === 'verify') { const m = qIn(S, 'v'); if (!m) { S.msg = '先輸入驗算的結果'; return 'nosave'; } if (!Q.eq(m, Q.of(S.N))) { S.msg = '驗算結果和被除數不一樣，再算一次（或檢查前面的步驟）'; return 'nosave'; } S.ver = true; return; }
      const fin = r => { S.rem = r; S.done = true; S.ent = 'v'; S.en.v = ''; };
      if (S.mode === 'maze') { const M = S.mz, P = S.pl, Pv = M.P ?? P[0].v;
        if (a === 'tq') { if (v * S.d > Pv) { S.msg = `${v} × ${S.d} ＝ ${v * S.d}，比 ${Pv} 大，太大了！門打不開`; return 'nosave'; } if (Pv - v * S.d >= S.d) { S.msg = `${Pv} 減掉 ${v * S.d} 還剩 ${Pv - v * S.d}，比 ${S.d} 大，商還可以再大一點`; return 'nosave'; } M.q = v; M.step = 'pr'; S.ent = 'p'; S.en.p = ''; S.en.r = ''; return; }
        if (a === 'mz') { const p = qIn(S, 'p'), r = qIn(S, 'r'); if (!p || !r) { S.msg = '乘積和餘數都要填'; return 'nosave'; } if (p.n !== M.q * S.d || p.d !== 1) { S.msg = `${M.q} × ${S.d} 再算一次`; return 'nosave'; } if (r.n !== Pv - M.q * S.d || r.d !== 1) { S.msg = `${Pv} － ${M.q * S.d} 再算一次`; return 'nosave'; }
          S.qd[S.idx] = M.q; S.log.push(`${Pv} ÷ ${S.d} → 商 ${M.q}，剩 ${r.n}`); if (S.idx + 1 >= P.length) { fin(r.n); return; } S.idx++; M.P = r.n * 10 + P[S.idx].v; M.q = null; M.step = 'q'; S.log.push(`把下一位的 ${P[S.idx].v} 移下來 → ${M.P}`); return; } return false; }
      const pool = T._pool(S), used = S.bk.reduce((x, y) => x + y, 0), left = pool - used, nb = S.bk.length;
      if (a === 'put') { if (S.phase !== 'share' || left <= 0) { S.msg = '已經沒有可以分的了'; return 'nosave'; } S.bk[v]++; return; }
      if (a === 'take') { if (S.phase !== 'share' || !S.bk[v]) return false; S.bk[v]--; return; }
      if (a === 'round' || a === 'allr') { if (S.phase !== 'share' || left < nb) { S.msg = `只剩 ${left} 個，不夠每隻都分 1 個了`; return 'nosave'; } const times = a === 'allr' ? Math.floor(left / nb) : 1; S.bk = S.bk.map(x => x + times); return; }
      if (a === 'qd') { if (S.phase !== 'share') return false; if (S.bk.some(x => x !== S.bk[0])) { S.msg = '每隻分到的要一樣多喔！'; return 'nosave'; } if (left >= nb) { S.msg = `還剩 ${left} 個，還可以每隻再分 1 個`; return 'nosave'; } if (v !== S.bk[0]) { S.msg = '看看每隻分到幾個'; return 'nosave'; }
        S.qd[S.idx] = v; const nm = dvName(S.pl[S.idx].w); S.log.push(`${pool} 個${nm} ÷ ${S.d} → 每隻 ${v} 個，剩 ${left} 個`); S.bk = S.bk.map(() => 0);
        if (left === 0) { if (S.idx + 1 >= S.pl.length) { fin(0); return; } S.idx++; S.carry = 0; return; } S.rem = left; S.phase = 'exch'; return; }
      if (a === 'exch') { if (S.phase !== 'exch' || S.idx + 1 >= S.pl.length) return false; S.log.push(`${S.rem} 個${dvName(S.pl[S.idx].w)} 換成 ${S.rem * 10} 個${dvName(S.pl[S.idx].w - 1)}`); S.carry = S.rem; S.rem = null; S.idx++; S.phase = 'share'; return; }
      if (a === 'ext') { if (S.phase !== 'exch' || S.pl.filter(p => p.w < 0).length >= 3) { S.msg = '已經分到千分位了，停下來看看餘數吧'; return 'nosave'; } const w = S.pl[S.idx].w - 1; S.pl.push({ v: 0, w }); if (!S.N.includes('.')) S.N += '.'; S.N += '0'; S.log.push(`補 0：${S.rem} 個${dvName(w + 1)} 換成 ${S.rem * 10} 個${dvName(w)}`); S.carry = S.rem; S.rem = null; S.idx++; S.phase = 'share'; return; }
      if (a === 'stop') { if (S.phase !== 'exch') return false; fin(S.rem); return; } return false; },
    check(S) { if (S.done) return S.ver ? '✔ 除完了，驗算也對了！' : '除完了，記得驗算：商 × 除數 ＋ 餘數 ＝ 被除數'; if (S.mode === 'maze') return S.mz.step === 'q' ? '先試商：選一個數字，乘起來不能比要分的數大' : '算出乘積和相減的結果，開門'; const left = TOOLS.divfac._pool(S) - S.bk.reduce((a, b) => a + b, 0); return S.phase === 'exch' ? '剩下的要換成下一位才能繼續' : left >= S.bk.length ? '還可以每隻再分 1 個' : '分好了，選出每隻分到幾個'; },
    after() { scrBind(); } }
});
/* 🐿️ 松鼠分橡實：點籃子放一顆、點「取回」拿回一顆，最後檢查是不是每隻一樣多 */
Object.assign(TOOLS.share, {
  init(q) { const ns = tbInts(q); let n = ns.find(v => v >= 2 && v <= 100) || 12, k = ns.find(v => v !== n && v >= 2 && v <= 10) || 3; if (k > n) [n, k] = [12, 3]; return { n, k, bk: Array(k).fill(0), ck: '' }; },
  html(S) { const left = S.n - S.bk.reduce((a, b) => a + b, 0); return `<div class="tbrow">${tbStep('n', S.n, '橡實')}${tbBtn('n', 10, '＋10', 'sm')}${tbBtn('n', -10, '－10', 'sm')}${tbStep('k', S.k, '松鼠')}</div><div class="afnow"><b>${S.n} ÷ ${S.k} ＝ ？</b>　尚未分配 <b>${left}</b> 顆</div><div class="tbpile">${left <= 60 ? '🌰'.repeat(left) : `🌰 × ${left}`}${left ? '' : '（分完了）'}</div>
      <div class="dvbk">${S.bk.map((g, i) => `<div class="dvbask"><button data-ta="put" data-tv="${i}">🐿️<small>第 ${i + 1} 隻</small><div class="sqac">${g <= 20 ? '🌰'.repeat(g) : '🌰 × ' + g}</div><b>${g} 顆</b></button><button class="tk" data-ta="take" data-tv="${i}">取回一顆</button></div>`).join('')}</div>
      <div class="tbrow">${tbBtn('give', 1, '🔁 每隻放 1 顆')}${tbBtn('give', 99, '一直分到不夠', 'sm')}${tbBtn('ck', 0, '✅ 檢查分配結果')}</div>`; },
  read(S) { const left = S.n - S.bk.reduce((a, b) => a + b, 0); return S.ck || (left < S.k && S.bk.every(x => x === S.bk[0]) ? `每隻 <b>${S.bk[0]}</b> 顆，還剩 <b>${left}</b> 顆${left ? '（不夠每隻再分一顆了）' : ''}` : '點松鼠的籃子放橡實，讓每隻分到一樣多'); },
  act(S, a, v) { S.ck = ''; const left = S.n - S.bk.reduce((x, y) => x + y, 0);
    if (a === 'n' || a === 'k') { const nv = a === 'n' ? tbClamp(S.n + v, 1, 100) : tbClamp(S.k + v, 1, 10); if (nv === S[a]) return false; S[a] = nv; S.bk = Array(S.k).fill(0); return; }
    if (a === 'put') { if (left <= 0) return false; S.bk[v]++; return; } if (a === 'take') { if (!S.bk[v]) return false; S.bk[v]--; return; }
    if (a === 'give') { if (left < S.k) return false; const t = v === 99 ? Math.floor(left / S.k) : 1; S.bk = S.bk.map(x => x + t); return; }
    if (a === 'ck') { S.ck = S.bk.some(x => x !== S.bk[0]) ? '⚠️ 有的松鼠比較多、有的比較少，要一樣多才公平' : left >= S.k ? `⚠️ 還剩 ${left} 顆，夠每隻再分一顆` : `✔ 分好了！每隻 ${S.bk[0]} 顆${left ? `，剩下 ${left} 顆（餘數）` : '，剛好分完'}`; return 'nosave'; } return false; },
  check(S) { const left = S.n - S.bk.reduce((a, b) => a + b, 0); return S.bk.some(x => x !== S.bk[0]) ? '每隻要分到一樣多' : left >= S.k ? '還可以每隻再分一顆' : `✔ 每隻一樣多了！${left ? '剩下的就是餘數' : ''}`; } });
TB_IC.divfac = '<rect x="6" y="28" width="10" height="10" fill="#ffd36b" stroke="#b08a2a"/><rect x="18" y="20" width="4" height="18" fill="#8fc8ee" stroke="#3a7ab0"/><rect x="24" y="20" width="4" height="18" fill="#8fc8ee" stroke="#3a7ab0"/><rect x="32" y="32" width="5" height="5" fill="#9ed27c" stroke="#5f8a4a"/><path d="M6 14h36M10 14v-6" stroke="#5a4636" stroke-width="2"/><text x="24" y="11" font-size="9" font-weight="900" text-anchor="middle">÷</text><text x="40" y="12" font-size="9">🦫</text>';
TB_CAT.divfac = 'calc'; TB_REL.divfac = ['share', 'vboard', 'scene']; [2, 3, 4, 5, 6].forEach(g => { if (!TB_GRADE[g].includes('divfac')) TB_GRADE[g].unshift('divfac'); });
if (typeof LV_OF !== 'undefined') LV_OF.A.push('divfac'); if (typeof CONCEPT !== 'undefined') CONCEPT.divfac = 'long_division'; if (typeof CONCEPT_ZH !== 'undefined') CONCEPT_ZH.long_division = '直式除法'; if (typeof ALT !== 'undefined') { ALT.long_division = ['divfac', 'share', 'vboard']; ALT.division = ['share', 'scene', 'divfac', 'nline']; }
/* 依題意選除法玩法：小數目平均分→松鼠分橡實；二位數以上÷一位數→河狸工坊；÷二位數→除法迷宮；應用題交給情境操作台（平均分、包裝、巴士）與彩帶 */
const tbSuggest7 = tbSuggest; tbSuggest = function (q, A, list) { const r0 = tbSuggest7(q, A, list); if (['scene', 'ribbon', 'shop', 'qcomp', 'fcalc', 'castle', 'eqbal', 'simplify', 'round'].includes(r0)) return r0; const P = dvParse(q); if (!P) return r0; const N = parseFloat(P.N);
  if (!/\./.test(P.N) && N <= 60 && P.d <= 9 && A.grade <= 3 && list.includes('share')) return 'share'; if (list.includes('divfac') && (N >= 10 || /\./.test(P.N))) return 'divfac'; return r0; };
(() => { const M0 = isMoneyQ; isMoneyQ = function (q) { if (dvParse(q)) return false; return M0(q); }; const V0 = autoVis; autoVis = function (q, A) { if (dvParse(q)) return; return V0(q, A); }; })();
(() => { const L0 = ldivOf; ldivOf = function (q) { const P = dvParse(q); if (P && TB_GRADE[5].includes('divfac') && (parseFloat(P.N) >= 10 || /\./.test(P.N))) return null; return L0(q); }; })();

/* ================= 🐻 小熊蛋糕合成工坊（分數共用互動引擎） =================
   同一套「分數片」規則：每滿「分母」片就能合成 1 個完整的；完整的也能拆回分數片；每片可以再切細（通分／擴分）或重新分組（約分）。
   外觀可切換：圓形蛋糕、狐狸披薩、松鼠積木長條、青蛙數線。支援：假分數↔帶分數、同／異分母加減、分數×整數、比大小、約分。 */
const FC_VIEWS = { cake: ['🎂', '小熊蛋糕'], pizza: ['🍕', '狐狸披薩'], bar: ['🧱', '松鼠積木'], line: ['🐸', '青蛙數線'] };
const FC_COL = [['#f7b6c8', '#d9667f'], ['#a9d8f5', '#3b84b8'], ['#c9e7a6', '#5f9c35'], ['#ffd58a', '#c58a1a']];
const fcG = (a, b) => b ? fcG(b, a % b) : Math.abs(a);
const fcV = T => T.w * T.d + T.p;                                   // 這一盤共有幾片（以 1/d 為單位）
const fcTxt = (T, fr) => { const f = fr || ((n, d) => `${n}/${d}`); if (!T.w && !T.p) return '0'; if (!T.p) return String(T.w); return (T.w ? `${T.w} 又 ` : '') + f(T.p, T.d); };
const fcFr = (n, d) => typeof frc === 'function' ? frc(n, d) : `${n}/${d}`;
function fcPlain(q) {
  return String((q && q.text) || '').replace(/<span class="mixn">(\d+)<span class="frac"><b>(\d+)<\/b><i>(\d+)<\/i><\/span><\/span>/g, ' $1_$2/$3 ')
    .replace(/<span class="frac"><b>(\d+)<\/b><i>(\d+)<\/i><\/span>/g, ' $1/$2 ').replace(/<[^>]+>/g, ' ').replace(/[＋]/g, '+').replace(/[－−]/g, '-').replace(/[×xX]/g, '×').replace(/＝/g, '=').replace(/\s+/g, ' ');
}
function fcParse(q) {
  if (!q) return null; const P = fcParse0(q); if (!P) return null;
  /* 驗證：用題目的標準答案檢查這個讀法；不一致就只當「擺擺看」，絕不顯示錯的答案 */
  const ans = q.answer, val = Array.isArray(ans) && (q.frac || q.mixed) ? (ans.length === 3 ? (ans[0] * ans[2] + ans[1]) / ans[2] : ans[0] / ans[1]) : (q.kind === 'num' && typeof ans === 'number' ? ans : null);
  if (['add', 'sub', 'mul', 'conv'].includes(P.op)) { const e = fcEval(P); if (val == null || e == null || Math.abs(e - val) > 1e-9) { P.op = P.ops.length >= 2 ? 'free' : 'show'; P.k = 0; } }
  return P;
}
function fcEval(P) { const v = o => (o.w * o.d + o.p) / o.d, [a, b] = P.ops;
  if (P.op === 'conv') return a ? v(a) : null; if (P.op === 'add') return a && b ? v(a) + v(b) : null; if (P.op === 'sub') return a && b ? v(a) - v(b) : null; if (P.op === 'mul') return a ? v(a) * P.k : null; return null; }
function fcParse0(q) {
  let t = fcPlain(q); const ops = []; let m;
  t = t.replace(/(\d+)\s*個\s*(\d+)\/(\d+)/g, (s, n, a, d) => +a === 1 && +n <= 60 ? ` ${n}/${d} ` : s);       // 「3 個 1/10」＝ 3/10
  const re = /(\d+)_(\d+)\/(\d+)|(\d+)\/(\d+)/g;
  while ((m = re.exec(t))) { const v = m[1] ? { w: +m[1], p: +m[2], d: +m[3] } : { w: 0, p: +m[4], d: +m[5] }; if (!v.d || v.d > 60) continue; v.at = m.index; v.end = m.index + m[0].length; ops.push(v); }
  if (!ops.length) return null;
  /* 整數和分數直接相加減：「3 － 5/12」「15 － 3又5/7」 */
  const im = t.match(/(?:^|[^\d\/_])(\d+)\s*([+\-])\s*(\d+_\d+\/\d+|\d+\/\d+)/), im2 = t.match(/(\d+_\d+\/\d+|\d+\/\d+)\s*([+\-])\s*(\d+)(?![\d\/_])/);
  if (im && ops.length === 1) ops.unshift({ w: +im[1], p: 0, d: ops[0].d, at: t.indexOf(im[0]), end: t.indexOf(im[0]) + im[0].indexOf(im[2]) });
  else if (im2 && ops.length === 1) ops.push({ w: +im2[3], p: 0, d: ops[0].d, at: t.lastIndexOf(im2[3]), end: t.lastIndexOf(im2[3]) + im2[3].length });
  const between = (a, b) => t.slice(a.end, b.at);
  const form = q.mixed ? 'mixed' : q.frac ? 'imp' : (/帶分數/.test(t) && !/化成假分數|寫成假分數|改成假分數/.test(t)) ? 'mixed' : /假分數/.test(t) ? 'imp' : 'mixed';
  const P = { ops: ops.slice(0, 3).map(o => ({ w: o.w, p: o.p, d: o.d })), form, simp: !!q.simp || /最簡/.test(t), text: t };
  const cmp = q.kind === 'choice' && (q.opts || q.options || q.choices || []).some(o => /[＞＜>]/.test(String(o))) || /比一比|○|比較大|哪.*大|哪.*小/.test(t);
  if (cmp && ops.length >= 2) return Object.assign(P, { op: 'cmp' });
  if (/÷/.test(t) && !/[+\-]/.test(t)) return null;                // 分數除法交給分數除法工具
  if (ops.length === 2) { const s = between(ops[0], ops[1]);
    if (/÷/.test(s)) return null;
    if (/\+/.test(s)) return Object.assign(P, { op: 'add' });
    if (/-/.test(s)) return Object.assign(P, { op: 'sub' });
    if (!/[×]/.test(s) && /一共|合起來|總共|共.*多少|共.*幾|加起來/.test(t)) return Object.assign(P, { op: 'add' });
    if (!/[×]/.test(s) && /剩|多.*多少|少.*多少|多了幾|少了幾|相差|差/.test(t)) return Object.assign(P, { op: 'sub' });
    return Object.assign(P, { op: 'free' }); }
  if (ops.length > 2) return Object.assign(P, { op: 'free' });
  const o = ops[0], after = t.slice(o.end, o.end + 8), before = t.slice(Math.max(0, o.at - 8), o.at);
  let k = (after.match(/^\s*×\s*(\d+)/) || before.match(/(\d+)\s*×\s*$/) || [])[1];
  if (!k) { const rest = t.slice(o.end), mm = rest.match(/(\d+)\s*(枝|天|杯|顆|瓶|步|公升|個|次|份|人|包|盒|條|根|片|週|周|罐|袋|本|張|碗|塊|串|隻|台|輛|桶|箱)/); if (mm && /共|一共|總共|要幾|要多少|是幾|是多少|幾公|幾小時|幾包|幾串/.test(rest)) k = mm[1]; }
  if (!k) { const mm = t.match(/(\d+)\s*倍/); if (mm) k = mm[1]; }
  if (!k && /星期|週/.test(t.slice(o.end)) && /共/.test(t)) k = 7;
  if (k && +k > 1 && +k <= 40) return Object.assign(P, { op: 'mul', k: +k });
  if (/÷/.test(t)) return null;
  return Object.assign(P, { op: 'conv' });
}
function fcMk(P, view) {
  const trays = P.ops.map((o, i) => ({ w: o.w, p: o.p, d: o.d, c: i }));
  if (P.op === 'conv' && trays[0]) { const T = trays[0]; P.to = T.w ? 'imp' : 'mixed'; if (P.form === 'imp' && !T.w) P.to = 'imp'; }
  const S = { view: view || 'cake', op: P.op, form: P.form, simp: P.simp, k: P.k || 0, copies: P.op === 'mul' ? 1 : 0, base: trays[0] ? { w: trays[0].w, p: trays[0].p, d: trays[0].d } : null,
    trays: P.op === 'mul' ? [trays[0]] : P.op === 'add' || P.op === 'sub' || P.op === 'cmp' ? trays.slice(0, 2) : trays, to: P.to || '', log: [], msg: '', start: P.ops.map(o => fcTxt(o)), cn: 17, cd: 5 };
  S.log.push(S.op === 'conv' ? `開始：${fcTxt(S.trays[0])}` : S.op === 'add' ? `${S.start[0]} ＋ ${S.start[1]}` : S.op === 'sub' ? `${S.start[0]} － ${S.start[1]}` : S.op === 'mul' ? `${S.start[0]} × ${S.k}` : S.op === 'cmp' ? `比一比 ${S.start[0]} 和 ${S.start[1]}` : `擺擺看 ${S.start.join('、')}`);
  return S;
}
/* 目標：照題目要求的寫法完成 */
function fcGoal(S) {
  const A = S.trays[0]; if (!A) return { done: false, why: '' };
  if (S.op === 'cmp') { const B = S.trays[1]; if (!B) return { done: true }; if (A.d !== B.d) return { done: false, why: '兩盤的分母不一樣，切成一樣大的片（通分）才好比較' }; return { done: true }; }
  if (S.op === 'add' || S.op === 'sub') if (S.trays.length > 1) return { done: false, why: S.trays[1].d !== A.d ? '分母不一樣，先把蛋糕切成一樣大的片（通分）' : S.op === 'add' ? '把兩盤合在一起' : '從第一盤拿走第二盤那麼多' };
  if (S.op === 'mul' && S.copies < S.k) return { done: false, why: `還要再放 ${S.k - S.copies} 份` };
  if (S.op === 'show' || S.op === 'free') return { done: false, why: '' };
  const want = S.op === 'conv' ? S.to : S.form;
  if (want === 'imp') { if (A.w) return { done: false, why: '假分數：要把完整的全部拆回分數片' }; }
  else if (A.p >= A.d) return { done: false, why: `散的片還有 ${A.p} 片，滿 ${A.d} 片就能合成 1 個完整的` };
  if (S.simp && A.p && fcG(A.p, A.d) > 1) return { done: false, why: `${A.p}/${A.d} 還可以約分：把片重新分組（每 ${fcG(A.p, A.d)} 片併成 1 片）` };
  return { done: true };
}
/* ---------- 畫圖 ---------- */
function fcSector(cx, cy, r, i, d, off) {
  if (d === 1) return { d: `M${cx - r},${cy} a${r},${r} 0 1,0 ${2 * r},0 a${r},${r} 0 1,0 ${-2 * r},0`, tx: 0, ty: 0 };
  const a0 = 2 * Math.PI * i / d - Math.PI / 2, a1 = 2 * Math.PI * (i + 1) / d - Math.PI / 2, am = (a0 + a1) / 2, ox = off * Math.cos(am), oy = off * Math.sin(am);
  const x0 = cx + ox + r * Math.cos(a0), y0 = cy + oy + r * Math.sin(a0), x1 = cx + ox + r * Math.cos(a1), y1 = cy + oy + r * Math.sin(a1);
  return { d: `M${(cx + ox).toFixed(1)},${(cy + oy).toFixed(1)} L${x0.toFixed(1)},${y0.toFixed(1)} A${r},${r} 0 ${a1 - a0 > Math.PI ? 1 : 0},1 ${x1.toFixed(1)},${y1.toFixed(1)} Z`, tx: cx + ox + r * .6 * Math.cos(am), ty: cy + oy + r * .6 * Math.sin(am) };
}
function fcRound(view, cx, cy, r, d, fill, whole, ti) {
  const pz = view === 'pizza', base = pz ? '#f6c66a' : FC_COL[ti % 4][0], edge = pz ? '#c8761e' : FC_COL[ti % 4][1];
  let g = whole ? `<circle cx="${cx}" cy="${cy}" r="${r + 3}" fill="${pz ? '#e9a24a' : '#fff6e8'}" stroke="${edge}" stroke-width="2"/>` : `<circle cx="${cx}" cy="${cy}" r="${r + 2}" fill="none" stroke="#c9b79c" stroke-dasharray="4 3" stroke-width="1.5"/>`;
  for (let i = 0; i < d; i++) { const on = i < fill, s = fcSector(cx, cy, r, i, d, whole ? 0 : on ? 2.2 : 0);
    g += `<path d="${s.d}" fill="${on ? base : '#fffdf8'}" stroke="${on ? edge : '#e3d6c2'}" stroke-width="1.2" ${on ? '' : 'stroke-dasharray="2 2"'}/>`;
    if (on && d <= 16) g += pz ? `<circle cx="${s.tx.toFixed(1)}" cy="${s.ty.toFixed(1)}" r="${Math.max(1.6, r / 9)}" fill="#c43b2d"/>` : `<circle cx="${s.tx.toFixed(1)}" cy="${s.ty.toFixed(1)}" r="${Math.max(1.4, r / 11)}" fill="#e2403a"/>`; }
  return g;
}
function fcTraySvg(S, T, ti) {
  const v = S.view, full = Math.floor(T.p / T.d), groups = [];
  for (let i = 0; i < T.w; i++) groups.push({ whole: true, n: T.d });
  let left = T.p; while (left > 0) { const n = Math.min(T.d, left); groups.push({ whole: false, n }); left -= n; }
  if (!groups.length) groups.push({ whole: false, n: 0 });
  if (v === 'line') {
    const max = Math.max(2, Math.ceil((T.w * T.d + T.p) / T.d) + (T.p % T.d ? 0 : 1)), step = Math.max(6, Math.min(30, 520 / (max * T.d))), W = max * T.d * step + 40, y = 46, val = fcV(T);
    let g = `<line x1="20" y1="${y}" x2="${W - 14}" y2="${y}" stroke="#7a5c3e" stroke-width="2.5"/>`;
    for (let i = 0; i <= max * T.d; i++) { const x = 20 + i * step, big = i % T.d === 0; g += `<line x1="${x}" y1="${y - (big ? 9 : 5)}" x2="${x}" y2="${y + (big ? 9 : 5)}" stroke="#7a5c3e" stroke-width="${big ? 2.2 : 1.2}"/>`; if (big) g += `<text x="${x}" y="${y + 24}" text-anchor="middle" font-size="13" font-weight="700" fill="#5a3d22">${i / T.d}</text>`; }
    for (let i = 0; i < val; i++) { const x0 = 20 + i * step, x1 = x0 + step, whole = i < T.w * T.d; g += `<path d="M${x0},${y - 3} Q${(x0 + x1) / 2},${y - 3 - Math.min(22, step)} ${x1},${y - 3}" fill="none" stroke="${whole ? '#5f9c35' : '#e07a2a'}" stroke-width="${whole ? 2.4 : 1.8}"/>`; }
    for (let i = 0; i < T.w; i++) g += `<rect x="${20 + i * T.d * step}" y="${y - 2}" width="${T.d * step}" height="4" fill="#5f9c35" opacity=".55"/>`;
    const fx = 20 + val * step; g += `<text x="${fx}" y="${y - 8 - Math.min(22, step)}" text-anchor="middle" font-size="20">🐸</text>`;
    return `<svg class="fcsvg" viewBox="0 0 ${W} 80" style="width:min(100%,${W}px)">${g}</svg>`;
  }
  if (v === 'bar') {
    const bw = Math.min(200, Math.max(90, T.d * 18)), cw = bw / T.d, rows = groups.map((G, gi) => { let g = '';
      for (let i = 0; i < T.d; i++) { const on = i < G.n; g += `<rect x="${4 + i * cw}" y="4" width="${cw - (G.whole ? 0 : 2)}" height="26" rx="${G.whole ? 0 : 3}" fill="${on ? (G.whole ? '#c99a5e' : '#f2c27f') : '#fffdf8'}" stroke="${on ? '#8a5a2b' : '#d9c9b0'}" stroke-width="1.3" ${on ? '' : 'stroke-dasharray="3 2"'}/>`; }
      if (G.whole) g += `<rect x="4" y="4" width="${bw}" height="26" fill="none" stroke="#5f3a17" stroke-width="2.5" rx="3"/>`;
      return `<svg class="fcpc ${G.whole ? 'fcwhole' : 'fcloose'} ${!G.whole && G.n === T.d ? 'fcready' : ''}" ${!G.whole && G.n === T.d ? `data-ta="comp" data-tv="${ti}"` : G.whole ? `data-ta="split" data-tv="${ti}"` : ''} viewBox="0 0 ${bw + 8} 34" style="width:${Math.min(bw + 8, 260)}px">${g}</svg>`; });
    return rows.join('');
  }
  const r = T.d > 12 ? 34 : 30, sz = 2 * r + 12;
  return groups.map(G => `<svg class="fcpc ${G.whole ? 'fcwhole' : 'fcloose'} ${!G.whole && G.n === T.d ? 'fcready' : ''}" ${!G.whole && G.n === T.d ? `data-ta="comp" data-tv="${ti}"` : G.whole ? `data-ta="split" data-tv="${ti}"` : ''} viewBox="0 0 ${sz} ${sz}" style="width:${sz + 6}px">${fcRound(v, sz / 2, sz / 2, r, T.d, G.n, G.whole, ti)}</svg>`).join('');
}
Object.assign(TOOLS, {
  fcake: { n: '小熊蛋糕合成工坊', ic: '🎂', tip: '每滿「分母」片蛋糕，就能合成 1 個完整蛋糕（按「合成」或點那一圈完整的散片）。完整蛋糕也可以拆回散片。分母不一樣時，先把每片切細成一樣大（通分）；片太碎可以重新分組（約分）。',
    init(q) { const P = fcParse(q); if (!P) return fcMk({ ops: [{ w: 0, p: 17, d: 5 }], op: 'conv', form: 'mixed', simp: false }, 'cake'); return fcMk(P, 'cake'); },
    html(S) {
      const g = fcGoal(S), fr = (n, d) => `<span class="fcfr"><b>${n}</b><i>${d}</i></span>`;
      let h = `<div class="tbrow fcviews">${Object.entries(FC_VIEWS).map(([k, [e, n]]) => tbBtn('view', k, `${e} ${n}`, S.view === k ? 'on sm' : 'sm')).join('')}</div>`;
      const names = S.op === 'free' ? ['第一盤', '第二盤', '第三盤'] : S.op === 'sub' ? ['原來有', '要拿走'] : S.op === 'cmp' ? ['第一個', '第二個'] : S.op === 'add' ? ['第一盤', '第二盤'] : S.op === 'mul' ? [`每份 ${S.start[0]}，放了 ${S.copies} 份`] : ['蛋糕盤', '第二盤', '第三盤'];
      h += S.trays.map((T, i) => `<div class="fctray ${S.op === 'sub' && i === 1 ? 'take' : ''}"><div class="fcth"><b>${names[i] || ''}</b><span class="fcval">${fcTxt(T, fr)}${T.w ? `<small>＝ ${fr(fcV(T), T.d)}</small>` : ''}</span><span class="fcstat">完整 ${T.w} 個・散的 ${T.p} 片（每 ${T.d} 片＝1 個）</span></div>
        <div class="fcarea">${fcTraySvg(S, T, i)}</div>
        <div class="tbrow">${tbBtn('comp', i, `🎂 合成 1 個（用 ${T.d} 片）`, T.p >= T.d ? 'main sm' : 'off sm')}${tbBtn('split', i, '🔪 拆開 1 個', T.w ? 'sm' : 'off sm')}
          <span class="fccut">每片切成 ${[2, 3, 4, 5].map(k => tbBtn('cut', `${i}_${k}`, `${k} 份`, T.d * k <= 60 ? 'xs' : 'off xs')).join('')}</span>${[2, 3, 5].some(k => T.d % k === 0 && T.p % k === 0 && T.w * 0 === 0) ? `<span class="fccut">每 ${[2, 3, 5].filter(k => T.d % k === 0 && T.p % k === 0).map(k => tbBtn('glue', `${i}_${k}`, `${k} 片併 1 片`, 'xs')).join('')}</span>` : ''}</div></div>`).join('');
      if (S.op === 'free' && S.trays.length > 1) h += `<div class="tbrow">${tbBtn('merge', 0, '🤝 把前兩盤合在一起', S.trays[1].d === S.trays[0].d ? 'sm' : 'off sm')}${tbBtn('take', 0, '🍽️ 從第一盤拿走第二盤那麼多', S.trays[1].d === S.trays[0].d ? 'sm' : 'off sm')}</div><p class="fdtip">👉 用合成、拆開、切細、合在一起、拿走，照題目的意思擺擺看，再把答案寫進答案格</p>`;
      if (S.op === 'add' && S.trays.length > 1) h += `<div class="tbrow">${tbBtn('merge', 0, '🤝 把兩盤合在一起', S.trays[1].d === S.trays[0].d ? 'main' : 'off')}</div>`;
      if (S.op === 'sub' && S.trays.length > 1) h += `<div class="tbrow">${tbBtn('take', 0, '🍽️ 從第一盤拿走這麼多', S.trays[1].d === S.trays[0].d ? 'main' : 'off')}</div>`;
      if (S.op === 'mul' && S.copies < S.k) h += `<div class="tbrow">${tbBtn('copy', 0, `➕ 再放一份 ${S.start[0]}（第 ${S.copies + 1} 份）`, 'main')}</div>`;
      h += `<div class="fclog">${S.log.slice(-6).map(x => `<span>${x}</span>`).join('<b>→</b>')}</div>`;
      if (g.done && S.op !== 'show' && S.op !== 'free') h += `<div class="ckwin">🎉 完成了！${S.op === 'cmp' ? '分母一樣了，比一比分子就知道哪個大' : `答案是 ${fcTxt(S.trays[0], fr)}`}</div>${S.op !== 'cmp' ? `<div class="tbrow">${tbBtn('fill', 0, '📝 把答案填到答案格')}</div>` : ''}`;
      else if (g.why) h += `<p class="fdtip">👉 ${g.why}</p>`;
      h += `<details class="rdin"><summary>🎲 自己出題（分子、分母）</summary><div class="tbrow">${tbStep('cn', S.cn, '分子（蛋糕片數）')}${tbStep('cd', S.cd, '分母（幾片合成 1 個）')}${tbBtn('custom', 0, `開始：${S.cn}/${S.cd}`, 'sm main')}${tbBtn('custom2', 0, `帶分數拆開：${Math.floor(S.cn / S.cd)} 又 ${S.cn % S.cd}/${S.cd}`, S.cn % S.cd && S.cn > S.cd ? 'sm' : 'off sm')}</div></details>`;
      return h; },
    read(S) { if (S.msg) return '⚠️ ' + S.msg; const g = fcGoal(S), A = S.trays[0], fr = (n, d) => fcFr(n, d);
      if (g.done && S.op !== 'show' && S.op !== 'free') return `✔ ${S.op === 'cmp' ? '分母一樣了，可以比較' : `完成：<b>${fcTxt(A, fr)}</b>`}`;
      return S.trays.map(T => `${fcTxt(T, fr)}${T.w ? `（＝${fr(fcV(T), T.d)}）` : ''}`).join('　｜　'); },
    act(S, a, v) { S.msg = ''; const tray = i => S.trays[+i]; const [ti, kk] = String(v).split('_').map(Number);
      if (a === 'view') { if (S.view === v) return false; S.view = v; return; }
      if (a === 'cn') { S.cn = Math.max(1, Math.min(60, S.cn + v)); return 'nosave'; }
      if (a === 'cd') { S.cd = Math.max(2, Math.min(12, S.cd + v)); return 'nosave'; }
      if (a === 'custom') { Object.assign(S, fcMk({ ops: [{ w: 0, p: S.cn, d: S.cd }], op: 'conv', form: 'mixed', simp: false }, S.view), { cn: S.cn, cd: S.cd }); return; }
      if (a === 'custom2') { if (!(S.cn % S.cd) || S.cn < S.cd) return false; Object.assign(S, fcMk({ ops: [{ w: Math.floor(S.cn / S.cd), p: S.cn % S.cd, d: S.cd }], op: 'conv', form: 'imp', simp: false }, S.view), { cn: S.cn, cd: S.cd }); return; }
      if (a === 'comp') { const T = tray(ti); if (!T) return false; if (T.p < T.d) { S.msg = `散的只有 ${T.p} 片，要 ${T.d} 片才能合成 1 個完整的`; return 'nosave'; } T.p -= T.d; T.w++; S.log.push(`合成 1 個 → ${fcTxt(T)}`); return; }
      if (a === 'split') { const T = tray(ti); if (!T || !T.w) { S.msg = '沒有完整的可以拆'; return 'nosave'; } T.w--; T.p += T.d; S.log.push(`拆開 1 個 → ${fcTxt(T)}`); return; }
      if (a === 'cut') { const T = tray(ti); if (!T || T.d * kk > 60) return false; T.d *= kk; T.p *= kk; S.log.push(`每片切成 ${kk} 份 → ${fcTxt(T)}`); return; }
      if (a === 'glue') { const T = tray(ti); if (!T || T.d % kk || T.p % kk) { S.msg = '這樣分不剛好'; return 'nosave'; } T.d /= kk; T.p /= kk; S.log.push(`每 ${kk} 片併 1 片 → ${fcTxt(T)}`); return; }
      if (a === 'merge') { const [A, B] = S.trays; if (!B) return false; if (A.d !== B.d) { S.msg = '分母不一樣（片的大小不同），先把片切成一樣大（通分）'; return 'nosave'; } A.w += B.w; A.p += B.p; S.trays.splice(1, 1); S.log.push(`合在一起 → ${fcTxt(A)}`); return; }
      if (a === 'take') { const [A, B] = S.trays; if (!B) return false; if (A.d !== B.d) { S.msg = '分母不一樣，先把片切成一樣大（通分）'; return 'nosave'; }
        if (fcV(A) < fcV(B)) { S.msg = '不夠拿'; return 'nosave'; } if (A.w < B.w) { S.msg = A.p >= A.d ? `完整的只有 ${A.w} 個，要拿走 ${B.w} 個：先把散的片每 ${A.d} 片合成 1 個完整的` : '完整的不夠拿'; return 'nosave'; }
        if (A.p < B.p) { S.msg = `散的只有 ${A.p} 片，不夠拿走 ${B.p} 片：先把 1 個完整蛋糕拆開`; return 'nosave'; } A.w -= B.w; A.p -= B.p; S.trays.splice(1, 1); S.log.push(`拿走後 → ${fcTxt(A)}`); return; }
      if (a === 'copy') { if (S.op !== 'mul' || S.copies >= S.k) return false; const A = S.trays[0], b = S.base; if (A.d !== b.d) { S.msg = '先把片恢復成原來的大小再放'; return 'nosave'; } A.w += b.w; A.p += b.p; S.copies++; S.log.push(`${S.copies} 份 → ${fcTxt(A)}`); return; }
      if (a === 'fill') { const A = S.trays[0], q = TB.q; if (!q) return false; let vals = null;
        if (q.kind === 'multi' && q.fields) vals = q.fields.length >= 3 ? [A.w, A.p, A.d] : [fcV(A), A.d];
        else if (q.kind === 'num') vals = A.p ? null : [A.w];
        if (!vals) { S.msg = '這題的答案格要自己填，看著上面的結果寫寫看'; return 'nosave'; }
        vals.forEach((x, i) => { const el = document.getElementById('a' + i); if (el) { el.value = x; el.dispatchEvent(new Event('input', { bubbles: true })); } }); toast('📝 已填好，檢查一下再按確認'); return 'nosave'; }
      return false; },
    check(S) { const g = fcGoal(S); if (g.done && S.op !== 'show' && S.op !== 'free') return S.op === 'cmp' ? '✔ 分母一樣了：分子大的比較大' : `✔ 對了！${fcTxt(S.trays[0])}`; return g.why || '用合成、拆開、切細、併片，把蛋糕整理成題目要的樣子'; },
    after(S) { fcDrag(); }
  }
});
/* 拖曳：把湊滿的一圈散片拖到「完整」區（或點一下）就合成 */
function fcDrag() {
  document.querySelectorAll('#tbx .fcpc.fcready').forEach(el => { if (el._dg) return; el._dg = 1;
    el.addEventListener('pointerdown', ev => { const sx = ev.clientX, sy = ev.clientY; let moved = false, gh = null;
      const mv = e => { if (!moved && Math.hypot(e.clientX - sx, e.clientY - sy) > 8) { moved = true; gh = el.cloneNode(true); gh.classList.add('fcghost'); document.body.appendChild(gh); }
        if (gh) { gh.style.left = e.clientX - 30 + 'px'; gh.style.top = e.clientY - 30 + 'px'; } };
      const up = e => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); if (gh) gh.remove(); if (moved) { e.preventDefault(); tbAct('comp', +el.dataset.tv); } };
      document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); }); });
}
TB_IC.fcake = '<circle cx="24" cy="26" r="16" fill="#f7b6c8" stroke="#d9667f" stroke-width="2"/><path d="M24 26 L24 10 A16 16 0 0 1 39 21 Z" fill="#fffaf0" stroke="#d9667f" stroke-width="1.5"/><path d="M27 24 L42 19 A16 16 0 0 1 38 34 Z" fill="#f7b6c8" stroke="#d9667f" stroke-width="1.5" transform="translate(3 3)"/><circle cx="18" cy="22" r="2.2" fill="#e2403a"/><circle cx="20" cy="32" r="2.2" fill="#e2403a"/><circle cx="29" cy="33" r="2.2" fill="#e2403a"/>';
Object.assign(TB_CAT, { fcake: 'frac' }); TB_REL.fcake = ['fpie', 'fbar', 'mixconv', 'simplify'];
[2, 3, 4, 5, 6].forEach(g => { if (TB_GRADE[g] && !TB_GRADE[g].includes('fcake')) TB_GRADE[g].unshift('fcake'); });
if (typeof LV_OF !== 'undefined') LV_OF.A.push('fcake'); if (typeof CONCEPT !== 'undefined') CONCEPT.fcake = 'fraction'; if (typeof ALT !== 'undefined') { ALT.fraction = ['fcake', 'fpie', 'fbar'].concat((ALT.fraction || []).filter(k => !['fcake', 'fpie', 'fbar'].includes(k))); ALT.mixed_number = ['fcake', 'mixconv'].concat((ALT.mixed_number || []).filter(k => !['fcake', 'mixconv'].includes(k))); }
if (typeof CONCEPT_ZH !== 'undefined' && !CONCEPT_ZH.fraction) CONCEPT_ZH.fraction = '分數';
/* 所有分數題（除了分數除法）都先進蛋糕工坊；題目有自己的圖也照樣打開工具 */
const fcIsFrac = q => q && !q.tool && (q.frac || q.mixed || /class="frac"|class="mixn"/.test(q.text || '')) && !!fcParse(q);
const tbSuggest8 = tbSuggest; tbSuggest = function (q, A, list) { if (list.includes('fcake') && fcIsFrac(q)) return 'fcake'; return tbSuggest8(q, A, list); };
(() => { const V0 = autoVis; autoVis = function (q, A) { if (fcIsFrac(q)) { q.tbxWant = true; return; } return V0(q, A); }; })();
(() => { const B0 = tbBox; tbBox = function (q, A) { if (fcIsFrac(q)) q.tbxWant = true; return B0(q, A); }; })();
/* 鍵盤：Enter 合成、Backspace 拆開、1～4 換外觀 */

/* ================= 🧮 共用數學工作區：精確有理數核心＋答案暫存區＋跨工具匯入＋逐題／逐空格配對＋S/A/B 工具分級＋適配檢查報告 =================
 * 所有工具共用同一個數值格式 {n,d,form}：分子分母以字串保存（BigInt 運算，不會失去精度），form 保留學生實際的寫法（int / frac / mixed / dec / pct）。
 * 每個工具算出的結果都可以：暫存 → 匯入其他工具 → 填入最終答案 → 複製 → 查看紀錄 → 復原。 */
const MV = (() => {
  const B = x => BigInt(x), ab = x => x < 0n ? -x : x;
  const gcd = (a, b) => { a = ab(B(a)); b = ab(B(b)); while (b) [a, b] = [b, a % b]; return a || 1n; };
  const lcm = (a, b) => ab(B(a) / gcd(a, b) * B(b));
  const mk = (n, d = 1n, form, dp) => { n = B(n); d = B(d); if (d === 0n) return null; if (d < 0n) { n = -n; d = -d; } if (!form) form = d === 1n ? 'int' : 'frac'; const v = { n: String(n), d: String(d), form }; if (dp != null) v.dp = dp; return v; };
  const N = v => B(v.n), D = v => B(v.d);
  const red = v => { const g = gcd(N(v), D(v)), d = D(v) / g; return mk(N(v) / g, d, d === 1n ? 'int' : v.form === 'mixed' ? 'mixed' : v.form === 'dec' ? 'dec' : 'frac'); };
  const isRed = v => gcd(N(v), D(v)) === 1n, isInt = v => N(v) % D(v) === 0n;
  const eq = (a, b) => N(a) * D(b) === N(b) * D(a), cmp = (a, b) => { const x = N(a) * D(b), y = N(b) * D(a); return x < y ? -1 : x > y ? 1 : 0; };
  const add = (a, b) => mk(N(a) * D(b) + N(b) * D(a), D(a) * D(b)), sub = (a, b) => mk(N(a) * D(b) - N(b) * D(a), D(a) * D(b));
  const mul = (a, b) => mk(N(a) * N(b), D(a) * D(b)), div = (a, b) => N(b) === 0n ? null : mk(N(a) * D(b), D(a) * N(b));
  const finite = v => { let d = D(red(v)); for (const p of [2n, 5n]) while (d % p === 0n) d /= p; return d === 1n; };
  const toDec = (v, max = 10) => { let n = N(v), d = D(v); const neg = n < 0n; n = ab(n); const ip = n / d; let r = n % d, s = ''; for (let i = 0; i < max && r; i++) { r *= 10n; s += String(r / d); r %= d; } return { s: (neg ? '-' : '') + ip + (s ? '.' + s : ''), exact: !r }; };
  const parts = v => { const n = N(v), d = D(v); return [n / d, n % d, d]; };              // 帶分數三部分（不約分）
  const type = v => !v ? null : v.form === 'dec' ? 'dec' : v.form === 'pct' ? 'pct' : isInt(v) && v.form !== 'mixed' && v.form !== 'frac' ? 'int' : v.form === 'mixed' ? 'mixed' : D(v) === 1n ? 'int' : 'frac';
  const big = s => { s = String(s); if (s.replace('-', '').length <= 12) return s; return `<span class="mvbig" title="${s}">${s.slice(0, 6)}…${s.slice(-4)}<small>（${s.replace('-', '').length} 位）</small></span>`; };
  const str = v => { if (!v) return ''; const t = type(v); if (t === 'int') return String(N(v) / D(v));
    if (t === 'dec') return toDec(v, Math.max(v.dp || 0, 1) + 12).s; if (t === 'pct') return toDec(mul(v, mk(100)), 6).s + '%';
    if (t === 'mixed') { const [w, p, d] = parts(v); return p ? `${w}又${p}/${d}` : String(w); } return `${v.n}/${v.d}`; };
  const html = v => { if (!v) return ''; const t = type(v); if (t === 'int' || t === 'dec' || t === 'pct') return big(str(v));
    if (t === 'mixed') { const [w, p, d] = parts(v); return p ? `<span class="mixn">${big(w)}<span class="frac"><b>${big(p)}</b><i>${big(d)}</i></span></span>` : big(w); }
    return `<span class="frac"><b>${big(v.n)}</b><i>${big(v.d)}</i></span>`; };
  const parse = s => { if (s == null) return null; s = String(s).replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 65248)).replace(/[／]/g, '/').replace(/[．]/g, '.').replace(/[－−]/g, '-').replace(/,/g, '').trim(); let m;
    if ((m = s.match(/^(-?\d+)\s*(?:又|_|\s)\s*(\d+)\s*\/\s*(\d+)$/))) return +m[3] ? mk(B(m[1]) * B(m[3]) + B(m[2]), m[3], 'mixed') : null;
    if ((m = s.match(/^(-?\d+)\s*\/\s*(\d+)$/))) return +m[2] ? mk(m[1], m[2], 'frac') : null;
    if ((m = s.match(/^(-?\d+)\.(\d+)$/))) return mk(m[1] + m[2], 10n ** B(m[2].length), 'dec', m[2].length);
    if ((m = s.match(/^(-?\d+(?:\.\d+)?)\s*[%％]$/))) { const x = parse(m[1]); return x ? Object.assign(div(x, mk(100)), { form: 'pct' }) : null; }
    if ((m = s.match(/^-?\d+$/))) return mk(s, 1, 'int'); return null; };
  const asMixed = v => Object.assign({}, v, { form: 'mixed' }), asFrac = v => Object.assign({}, v, { form: 'frac' });
  return { B, gcd, lcm, mk, N, D, red, isRed, isInt, eq, cmp, add, sub, mul, div, finite, toDec, parts, type, str, html, parse, asMixed, asFrac, big };
})();
/* 題目裡的原始數值（分數、帶分數、小數、整數） */
function mdSeeds(q) { const h = q.text || '', out = []; let m; const re = /(?:<span class="mixn">\s*(\d+)\s*)?<span class="frac"><b>(\d+)<\/b><i>(\d+)<\/i><\/span>/g;
  while ((m = re.exec(h))) out.push(m[1] ? MV.mk(MV.B(m[1]) * MV.B(m[3]) + MV.B(m[2]), m[3], 'mixed') : MV.mk(m[2], m[3], 'frac'));
  const t = h.replace(/<span class="mixn">[\s\S]*?<\/span><\/span>/g, ' ').replace(/<span class="frac">[\s\S]*?<\/span>/g, ' ').replace(/<[^>]+>/g, ' ');
  (t.match(/\d+(?:\.\d+)?\s*[%％]?/g) || []).forEach(s => { const v = MV.parse(s.replace(/\s/g, '')); if (v) out.push(v); });
  const seen = new Set(); return out.filter(v => { const k = v.n + '/' + v.d + v.form; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 8); }
/* ---------- 逐空格定位：56 ＝ 2 × ① ＝ 4 × ② ＝ 7 × ③ ---------- */
const MD_CIRC = '①②③④⑤⑥⑦⑧⑨⑩';
const mdAnsOf = (q, j) => Array.isArray(q.answer) ? q.answer[j] : j === 0 ? q.answer : undefined;
/* 算式求值（+ − × ÷ 括號，精確分數）；X 代表空格 */
function mdEval(src, X) { const tk = src.match(/\d+(?:\.\d+)?|[①-⑩]|[+\-×÷()]/g) || []; let i = 0;
  const atom = () => { const t = tk[i++]; if (t == null) throw 0; if (t === '(') { const v = expr(); if (tk[i++] !== ')') throw 0; return v; } if (/[①-⑩]/.test(t)) { if (X == null) throw 0; return X; } const v = MV.parse(t); if (!v) throw 0; return v; };
  const term = () => { let v = atom(); while (tk[i] === '×' || tk[i] === '÷') { const o = tk[i++], w = atom(); v = o === '×' ? MV.mul(v, w) : MV.div(v, w); if (!v) throw 0; } return v; };
  const expr = () => { let v = term(); while (tk[i] === '+' || tk[i] === '-') { const o = tk[i++], w = term(); v = o === '+' ? MV.add(v, w) : MV.sub(v, w); } return v; };
  const v = expr(); if (i !== tk.length) throw 0; return v; }
const mdTry = (s, X) => { try { return mdEval(s, X); } catch (e) { return null; } };
function mdSlots(q) {
  if (!q || !['multi', 'num'].includes(q.kind) || q.frac || q.mixed) return null;
  const nf = q.kind === 'multi' ? (q.fields || []).length : 1; if (!nf) return null;
  let t = (q.text || '').replace(/<span class="mixn">\s*(\d+)\s*<span class="frac"><b>([^<]+)<\/b><i>([^<]+)<\/i><\/span><\/span>/g, '($1+$2/$3)').replace(/<span class="frac"><b>([^<]+)<\/b><i>([^<]+)<\/i><\/span>/g, '($1/$2)')
    .replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '').replace(/[＝]/g, '=').replace(/[×xX＊*]/g, '×').replace(/[÷]/g, '÷').replace(/[＋]/g, '+').replace(/[－−]/g, '-').replace(/[（]/g, '(').replace(/[）]/g, ')')
    .replace(/\(\s*([①-⑩])\s*\)/g, '$1').replace(/\(\s*\)|□|＿+|_{2,}/g, '□');
  const marks = []; for (const c of MD_CIRC) if (t.includes(c)) marks.push(c);
  const fieldMark = j => { const f = (q.fields || [])[j] || {}; return [...MD_CIRC].find(x => (f.pre || '').includes(x)) || null; };
  let order = []; if (marks.length) { for (let j = 0; j < nf; j++) order.push(fieldMark(j) || marks[j] || null); } else { if (/\d□|□\d/.test(t)) return null; let k = 0; t = t.replace(/□/g, () => k < nf ? MD_CIRC[k++] : '□'); for (let j = 0; j < k; j++) order.push(MD_CIRC[j]); }
  if (!order.some(Boolean)) return null;
  const out = [], frac = /\(\d+\/\d+\)|\([①-⑩]\/|\/[①-⑩]\)/.test(t);
  (t.match(/[\d\s.×÷+\-=()\/①-⑩]{3,}/g) || []).forEach(chunk => { if (!/=/.test(chunk)) return; const seg = chunk.split('=').map(x => x.trim().replace(/\//g, '÷')).filter(x => /\d|[①-⑩]/.test(x)); if (seg.length < 2) return;
    const nums = seg.map(x => /[①-⑩]/.test(x) ? null : mdTry(x)), W = nums.find(Boolean), wi = nums.findIndex(Boolean); if (!W) return;
    seg.forEach(sg => { const bl = sg.match(/[①-⑩]/g); if (!bl || bl.length !== 1) return; const c = bl[0], j = order.indexOf(c); if (j < 0 || out.some(o => o.j === j)) return;
      const f0 = mdTry(sg, MV.mk(0)), f1 = mdTry(sg, MV.mk(1)); let v = null;
      if (f0 && f1 && !MV.eq(f0, f1)) { const x = MV.div(MV.sub(W, f0), MV.sub(f1, f0)); const chk = x && mdTry(sg, x); if (chk && MV.eq(chk, W)) v = x; }
      if (!v && f1 && MV.N(W) !== 0n) { const x = MV.div(f1, W); const chk = x && mdTry(sg, x); if (chk && MV.eq(chk, W)) v = x; }
      const ans = mdAnsOf(q, j); if (!v || ans == null || Math.abs(Number(MV.toDec(v, 8).s) - ans) > 1e-9) return;   // 和標準答案不一致就不連動，絕不給錯的引導
      const show = x => x.replace(/÷/g, frac ? '/' : '÷').replace(/\((\d+)\/(\d+)\)/g, '$1/$2'); let m = sg.match(/^(\d+(?:\.\d+)?|[①-⑩])\s*([×÷+\-])\s*(\d+(?:\.\d+)?|[①-⑩])$/), op = null, a = null, how = '', inv = '', blankL = false;
      if (!m && /^[\d.\s×①-⑩]+$/.test(sg) && (sg.match(/×/g) || []).length >= 2) { const tk = sg.split('×').map(x => x.trim()), bi = tk.findIndex(x => /[①-⑩]/.test(x)); const P = tk.filter((x, i) => i !== bi).reduce((acc, x) => MV.mul(acc, MV.parse(x)), MV.mk(1)); m = [sg, MV.str(P), '×', tk[bi]]; }
      if (m && !frac) { blankL = /[①-⑩]/.test(m[1]); a = MV.parse(blankL ? m[3] : m[1]); op = m[2]; const Ws = MV.str(W), As = MV.str(a);
        if (op === '×') { how = `${Ws} ÷ ${As}`; inv = '÷'; } else if (op === '+') { how = `${Ws} － ${As}`; inv = '－'; } else if (op === '-') { how = blankL ? `${Ws} ＋ ${As}` : `${As} － ${Ws}`; inv = blankL ? '＋' : '－'; } else { how = blankL ? `${Ws} × ${As}` : `${As} ÷ ${Ws}`; inv = blankL ? '×' : '÷'; } }
      else if (sg === c) { const ws = seg[wi], mm = ws.match(/^(\d+(?:\.\d+)?)\s*([×÷+\-])\s*(\d+(?:\.\d+)?)$/); how = show(ws); inv = mm ? { '×': '×', '÷': '÷', '+': '＋', '-': '－' }[mm[2]] : 'eval'; if (mm) { op = 'eval'; a = MV.parse(mm[3]); } }
      else { how = `解出 ${show(sg)} ＝ ${frac ? MV.str(W) : MV.str(W)}`; inv = frac ? 'frac' : 'solve'; }
      out.push({ j, mark: c, expr: show(sg).replace(c, '□'), whole: frac ? MV.str(W) : MV.str(W), wexpr: show(seg[wi]), a: a ? MV.str(a) : '', op, how, inv, blankL, frac, fr: frac ? (seg[wi].match(/\d+÷\d+/g) || []).map(x => MV.parse(x.replace('÷', '/'))).filter(Boolean) : [] }); }); });
  return out.length ? out.sort((x, y) => x.j - y.j) : null;
}
const MD_SLOTC = new WeakMap(); const mdSlotsC = q => { if (!q || typeof q !== 'object' || (TOOLS.basepct && TOOLS.basepct.parse(q))) return null; if (!MD_SLOTC.has(q)) { let s = null; try { s = mdSlots(q); } catch (e) { s = null; } MD_SLOTC.set(q, s); } return MD_SLOTC.get(q); };
/* ---------- 逐題概念分析（不看單元名稱，只看題目本身） ---------- */
function qConcepts(q) {
  const t = (q.text || '').replace(/<[^>]+>/g, ' '), c = [], P = k => { if (!c.includes(k)) c.push(k); }, nf = tbFracs(q).length + ((q.frac || q.mixed || /class="frac"/.test(q.text || '')) ? 1 : 0), sl = mdSlotsC(q);
  const nums = (t.match(/\d+(?:\.\d+)?/g) || []).length, rate = /1\s*(公升|公斤|公尺|公克|個|枝|本|盒|包|瓶|張|人|天|小時)\s*(是|要|賣|花)?\s*多少/.test(t), opw = rate || /[＋+－\-×÷]|共|合起來|剩|還要|差|比.{0,8}(多|少)|多(了|幾|出)|少(了|幾)|平分|每|用掉|吃掉|賣掉|相距/.test(t), arith = opw && nums >= 2;
  if (/直式/.test(t) || ((/\d\.\d/.test(t)) && arith)) P('column'); if (rate) P('div');
  if (sl && sl.some(s => s.inv === '÷' && s.op === '×' && !s.frac)) P('factor_fill');
  if (sl && sl.some(s => s.frac)) P(/[×]/.test(t) ? 'fmul' : /[÷]/.test(t) ? 'fdiv' : /[＋+－\-]/.test(t) ? 'faddsub' : 'fsimp'); if (sl && sl.some(s => s.inv === '×')) P('mul');
  if (sl && sl.some(s => s.inv === '－' || s.inv === '＋')) P(sl.some(s => s.inv === '－') ? 'sub' : 'add'); if (sl && sl.some(s => s.inv === 'eval' || s.inv === 'solve')) P('mixed_ops');
  /* 公因數／公倍數的文字題：「都剛好分完」＋「最多」→ 公因數；「最少／最短／最小」→ 公倍數 */
  const both = /都(剛好|數完|分完|裝完|整除|裁完)|一樣多且分完|兩種都要|男女人數都一樣|每組男生一樣多/.test(t) || (/除以.{0,6}和.{0,6}都/.test(t));
  if (/公因數|最大公因/.test(t) || (both && /最多|最大|點出所有|所有可能|所有可以/.test(t))) P('gcd'); if (/公倍數|最小公倍/.test(t) || (both && /最少|最短|最小|或/.test(t)) || /同方向排成正方形/.test(t)) P('lcm');
  if (/質因數/.test(t) || (/短除/.test(t) && !/公因|公倍/.test(t))) P('prime');
  if (!both && /剛好|全部分完|整除|數完|裝完/.test(t) && /[一二三四五六七八九]十多|[一二三四五六七八九]十幾|百多/.test(t)) P('multiples');
  if (((/(的|所有|全部)因數|因數(有|是)|找出.{0,8}因數/.test(t) && !/公因數/.test(t)) || (!both && nums >= 1 && !/分數/.test(t) && /點出所有|所有可以|所有可能|可能的(組數|人數)/.test(t)))) P('factors');
  if (/倍數/.test(t) && !/公倍數/.test(t)) P('multiples'); if (/質數|合數|互質/.test(t)) P('primecomp');
  if (nf) { if (/[＋+－\-]|加|減|一共|共有|剩|合起來|多(了|幾|出)|少(了|幾)/.test(t)) P('faddsub'); if (/×|乘|倍/.test(t)) P('fmul'); if (/÷|除以|平分/.test(t)) P('fdiv');
    if (/假分數|帶分數|化成|改寫|寫成/.test(t) || (q.mixed && nf <= 2 && !/[＋+－\-×÷]/.test(t))) P('fconv');
    if (/約分|最簡/.test(t) || q.simp) P('fsimp'); if (/比較|大於|小於|哪.{0,6}(大|多|長|重)|＞|＜|○/.test(t)) P('fcmp'); P('frac'); }
  if (/通分|不同分母.{0,10}相同分母/.test(t)) P('fcmp'); if (/約分|擴分|等值分數|最簡分數/.test(t)) P('fsimp');
  if (/小數/.test(t) && /分數/.test(t) && /化成|寫成|表示|記作|改成/.test(t) || /用分數(表示|記作)/.test(t) && /\d\.\d/.test(t)) P('decconv');
  if (/打.{0,2}折|折扣|折價/.test(t)) P('discount'); if (/百分率|%|％/.test(t)) P('percent'); if (/比值|\d\s*[：:]\s*\d|基準量|比較量/.test(t)) P('ratio');
  if (/速率|時速|分速|秒速/.test(t)) P('speed'); if (/比例尺/.test(t)) P('scale');
  if (/[xXｘ□]\s*[＋+－\-×÷]|[＋+－\-×÷]\s*[xXｘ□]|等量公理/.test(t) && /[＝=]/.test(t) && !sl) P(/當\s*[xXｘ]\s*[＝=]|[xXｘ]\s*[＝=]\s*\d+[、，]/.test(t) ? 'mixed_ops' : 'equation');
  if (/角度|幾度|°|量角|銳角|鈍角|直角|圓心角/.test(t)) P('angle'); if (/體積|容積|立方公/.test(t)) P('volume'); if (/表面積|展開圖/.test(t)) P('surface');
  if (/圓周|直徑|半徑/.test(t)) P('circle'); if (/面積|周長|平方公/.test(t) && !c.includes('lcm')) P('area');
  if (/時刻|經過多久|幾點|(上午|下午|晚上)\s*\d+\s*[點時:：]|\d+\s*[點時]\s*\d+\s*分/.test(t) && !/速|每分鐘|每小時/.test(t)) P('time');
  const U = new Set(t.match(/公里|公尺|公分|毫米|公升|毫升|公斤|公克|公噸/g) || []);
  if (U.size >= 2 && /幾(公|毫)|是多少(公|毫)|[＝=]\s*[（(□]|換|各是|也就是/.test(t)) P('unitconv');
  else if (!opw && !c.length && (nums <= 1 || /量|測量|刻度|直尺|秤|讀出/.test(t))) { if (/公升|毫升/.test(t)) P('capacity'); if (/公斤|公克|公噸/.test(t)) P('weight'); if (/公里|公尺|公分|毫米/.test(t) && !/面積|周長|體積/.test(t)) P('length'); }
  if (/長條圖|折線圖|統計|圓形圖|平均數/.test(t)) P('stat'); if (/概數|四捨五入|無條件|大約/.test(t)) P('round');
  if (/\d\.\d/.test(t) || /小數|十分位|百分位|千分位/.test(t) || /1\s*(包|盒|條|捆|箱|袋|串)\s*(有\s*)?10\s*(顆|個|枝|張|片)/.test(t)) P('decimal');
  if (!c.length || c.every(k => ['decimal', 'round', 'column'].includes(k))) { const ops = (t.match(/[＋+]|[－\-]|[×]|[÷]/g) || []).length;
    if (ops >= 2 && /[（(]/.test(t)) P('mixed_ops'); if (/÷|平分|平均分|分給|每.{0,6}(裝|分)|分成/.test(t)) P('div'); if (/×|乘|倍|每(?!一位|個位)/.test(t)) P('mul'); if (/[＋+]|加|一共|共有|合起來|多(了|出)|還多/.test(t)) P('add'); if (/[－\-]|減|剩|少(了|幾)|還要|相差|差/.test(t)) P('sub'); }
  return c;
}
const MD_CT = { column: ['vboard', 'ldiv', 'mdcalc'], factor_fill: ['fpair', 'share', 'array', 'mdcalc', 'vboard'], factors: ['fpair', 'hboard', 'facblock'], prime: ['ftree', 'sdiv', 'mdgl'], gcd: ['mdgl', 'venn', 'sdiv'], lcm: ['mdgl', 'rabbits', 'sdiv', 'hboard'], multiples: ['hboard', 'rabbits', 'mdcalc'], primecomp: ['hboard', 'facblock'],
  fconv: ['fcake', 'mixconv', 'mdmix', 'fpie', 'fbar'], faddsub: ['fcake', 'mdlcd', 'mdadd', 'fbar', 'mdsimp'], fmul: ['fcake', 'farea', 'mdmul', 'mdsimp'], fdiv: ['fcut', 'fnline', 'recip', 'fshare', 'ribbon', 'mdmul'], fsimp: ['mdsimp', 'simplify', 'fbar'], fcmp: ['fcake', 'mdlcd', 'fbar'], frac: ['fcake', 'fbar', 'fpie'],
  decconv: ['mddec', 'fconv', 'grid100'], discount: ['shop', 'grid100', 'mdcalc'], percent: ['basepct', 'grid100', 'fconv', 'mddec'], ratio: ['qcomp', 'ratio', 'scale2', 'fbar'], speed: ['speed', 'ratio'], scale: ['scalemap', 'ratio'], equation: ['castle', 'eqbal', 'mdcalc'],
  angle: ['protractor', 'circle'], volume: ['cube', 'net'], surface: ['net', 'cube'], circle: ['unroll', 'circle'], area: ['area', 'array'], time: ['clock', 'nline'], capacity: ['cup', 'unit'], weight: ['balance', 'unit'], length: ['ruler', 'unit'], unitconv: ['unit', 'mdcalc'],
  stat: ['chart', 'grid100'], round: ['round', 'nline'], decimal: ['grid100', 'vboard', 'dec', 'mdcalc', 'mddec'], mixed_ops: ['fcalc', 'simplify', 'mdcalc'], div: ['divfac', 'share', 'fpair', 'ldiv', 'vboard', 'mdcalc'], mul: ['array', 'vboard', 'mdcalc'], add: ['addfac', 'scene', 'nline', 'tenframe', 'base10', 'vboard', 'mdcalc'], sub: ['addfac', 'scene', 'nline', 'tenframe', 'base10', 'vboard', 'mdcalc'] };
const MD_CZH = { column: '直式計算', factor_fill: '因數填空（乘除互逆）', factors: '找因數', prime: '質因數分解', gcd: '公因數', lcm: '公倍數', multiples: '倍數', primecomp: '質數與合數', fconv: '假分數⇄帶分數', faddsub: '分數加減', fmul: '分數乘法', fdiv: '分數除法', fsimp: '約分', fcmp: '分數比大小', frac: '分數', decconv: '小數與分數互換', discount: '打折', percent: '百分率', ratio: '比與基準量', speed: '速率', scale: '比例尺', equation: '等量公理／未知數', angle: '角度', volume: '體積', surface: '表面積', circle: '圓周', area: '面積周長', time: '時間', capacity: '容量', weight: '重量', length: '長度', unitconv: '單位換算', stat: '統計', round: '概數', decimal: '小數', mixed_ops: '四則混合', div: '除法', mul: '乘法', add: '加法', sub: '減法' };
/* 題目專用解析器（已用標準答案驗證過）：只要它們接手，就直接當主要工具 */
const MD_PARSED = ['scene', 'qcomp', 'shop', 'basepct', 'castle', 'eqbal', 'fcalc', 'simplify', 'round', 'ribbon', 'fcut', 'fnline', 'fshare', 'mixconv', 'recip', 'sdiv', 'scale2', 'fcake', 'addfac', 'divfac', 'speed', 'scalemap', 'protractor', 'clock', 'unit', 'chart', 'cube', 'net', 'circle', 'unroll', 'area'];
const MD_PARSERS = ['scene', 'qcomp', 'shop', 'basepct', 'castle', 'eqbal', 'fcalc', 'simplify', 'round', 'ribbon', 'fcut', 'fnline', 'fshare', 'mixconv', 'recip', 'sdiv', 'scale2', 'fcake', 'addfac', 'divfac'];
/* 題目專用的玩法，只有真的讀得懂這一題時才用（避免出現示範數字） */
function mdValid(k, q, raw) { if (!MD_PARSERS.includes(k) || k === raw) return true; try { if (k === 'fcake') return fcIsFrac(q); if (k === 'basepct') return !!TOOLS.basepct.parse(q); if (k === 'castle' || k === 'eqbal') return !!(TOOLS.castle._var && TOOLS.castle._var(q)); if (k === 'qcomp') return typeof qcParse === 'function' && !!qcParse(q); if (k === 'divfac') return typeof dvParse === 'function' && !!dvParse(q); if (k === 'addfac') return typeof afParse === 'function' && !!(afParse(q) || afWord(q)); if (k === 'round') return /概數|四捨五入|無條件|大約/.test(q.text || ''); if (k === 'shop') return /打.{0,2}折|折扣/.test(q.text || ''); } catch (e) { return false; } return false; }
function mdTiers(q, A, list, sug) {
  const L = list || tbAllowed(), has = k => k && TOOLS[k] && L.includes(k), cs = qConcepts(q), rel = []; cs.forEach(c => (MD_CT[c] || []).forEach(k => { if (has(k) && !rel.includes(k) && mdValid(k, q, sug)) rel.push(k); }));
  const sl = mdSlotsC(q); let S = null;
  if (sl && sl.length) S = mdSlotTool(sl[0]);
  else if (sug && MD_PARSED.includes(sug) && (!cs.length || rel.includes(sug) || ['scene', 'castle', 'eqbal', 'fcalc', 'simplify', 'qcomp', 'shop', 'divfac', 'addfac'].includes(sug))) S = sug;
  else if (sug && (rel.includes(sug) || !cs.length)) S = sug; else if (rel.length) S = rel[0]; else S = sug || null;
  if (S && !has(S)) S = rel.find(has) || null;
  const Aa = rel.filter(k => k !== S && k !== 'scratch').slice(0, 3);
  const types = new Set(mdSeeds(q).map(MV.type)), B = MD_TOOLS.filter(k => k !== S && !Aa.includes(k) && has(k) && MD_IO[k].acc.some(t => types.has(t)) && (cs.length ? (MD_IO[k].tags || []).some(t => cs.includes(t)) : true)).slice(0, 3);
  return { S, A: Aa, B, cs, rel };
}
/* ---------- 工具的輸入／輸出宣告（新增工具只要在這裡註冊） ---------- */
const MD_IO = {
  fpair: { acc: ['int'], slots: 2, tags: ['factor_fill', 'factors', 'div', 'mul'] }, mdcalc: { acc: ['int', 'dec', 'frac', 'mixed', 'pct'], slots: 2, tags: ['add', 'sub', 'mul', 'div', 'mixed_ops', 'decimal', 'discount', 'unitconv', 'equation', 'factor_fill'] },
  mdadd: { acc: ['frac', 'mixed', 'int'], slots: 2, tags: ['faddsub', 'frac'] }, mdmul: { acc: ['frac', 'mixed', 'int'], slots: 2, tags: ['fmul', 'fdiv'] }, mdmix: { acc: ['frac', 'mixed'], slots: 1, tags: ['fconv', 'faddsub', 'fmul', 'fdiv', 'frac'] },
  mdsimp: { acc: ['frac', 'mixed'], slots: 1, tags: ['fsimp', 'faddsub', 'fmul', 'fdiv', 'frac', 'fcmp'] }, mdlcd: { acc: ['frac', 'mixed'], slots: 2, tags: ['faddsub', 'fcmp'] }, mddec: { acc: ['frac', 'mixed', 'dec', 'pct'], slots: 1, tags: ['decconv', 'percent', 'decimal'] },
  mdgl: { acc: ['int'], slots: 2, tags: ['gcd', 'lcm', 'prime', 'faddsub'] },
  fcake: { acc: ['frac', 'mixed'], load: v => { const [w, p, d] = MV.parts(v).map(Number); return d && d <= 60 && w <= 12 ? fcMk({ ops: [{ w, p, d }], op: 'show', form: v.form === 'mixed' ? 'mixed' : 'frac', simp: false }, 'cake') : null; } },
  fbar: { acc: ['frac', 'mixed'] }, fpie: { acc: ['frac', 'mixed'] }, farea: { acc: ['frac'] }, fconv: { acc: ['frac', 'dec'] }, nline: { acc: ['int'] }, tenframe: { acc: ['int'] }, base10: { acc: ['int'] }, array: { acc: ['int'] }, share: { acc: ['int'] }, vboard: { acc: ['int', 'dec'] },
  hboard: { acc: ['int'] }, facblock: { acc: ['int'] }, ftree: { acc: ['int'] }, venn: { acc: ['int'] }, rabbits: { acc: ['int'] }, sdiv: { acc: ['int'] }, round: { acc: ['int', 'dec'] }, dec: { acc: ['dec'] }, grid100: { acc: ['dec', 'pct', 'frac'] }, ratio: { acc: ['int', 'frac'] }
};
const MD_NEXT = { mdadd: ['mdmix', 'mdsimp', 'mddec'], mdmul: ['mdsimp', 'mdmix'], mdmix: ['mdsimp', 'mdadd', 'fcake'], mdsimp: ['mdmix', 'mddec', 'mdadd'], mdlcd: ['mdadd', 'mdsimp'], mdgl: ['mdlcd', 'mdsimp'], mddec: ['round', 'mdcalc'], mdcalc: ['round', 'mdsimp', 'mdmix'], fpair: ['mdcalc', 'array'], fcake: ['mdsimp', 'mdmix'] };
/* 依資料類型找出可以接收的工具（相容的優先排前面） */
function mdCompat(v, from) { const t = MV.type(v), L = tbAllowed(), pref = (MD_NEXT[from] || []).concat(t === 'frac' ? (MV.N(v) >= MV.D(v) ? ['mdmix', 'mdsimp'] : ['mdsimp', 'mdlcd']) : t === 'mixed' ? ['mdmix', 'mdadd'] : t === 'dec' ? ['mddec', 'mdcalc', 'round'] : ['mdcalc', 'mdgl', 'fpair']);
  const ok = k => TOOLS[k] && MD_IO[k] && MD_IO[k].acc.includes(t) && (L.includes(k) || MD_TOOLS.includes(k)) && k !== from;
  const out = []; pref.concat(Object.keys(MD_IO)).forEach(k => { if (ok(k) && !out.includes(k)) out.push(k); }); return out.slice(0, 8); }
/* 把數值放進工具 */
function mdLoad(k, v, slot) {
  const io = MD_IO[k] || {}; if (TB.md && v && !TB.md.items.some(x => x.v && x.v.n === v.n && x.v.d === v.d && x.v.form === v.form)) { const r = mdResult(); if (r && r.vals.some(x => x.n === v.n && x.d === v.d)) mdSaveResult(); else { mdPush(TB.md, v, '計算結果', '', [], TB.k); mdSave(); } } if (!TOOLS[k] || !io.acc || !io.acc.includes(MV.type(v))) { toast('這個工具不能接收這種數'); return false; }
  if (TB.k !== k) tbOpen(k, true); const old = JSON.stringify(TB.S);
  if (MD_TOOLS.includes(k)) { const S = TB.S; let i = slot != null ? slot : S.vals.findIndex(x => !x); if (i < 0) i = S.cur || 0; S.vals[i] = v; S.cur = Math.min(i + 1, S.vals.length - 1); mdReset(S); }
  else if (io.add) { if (io.add(TB.S, v) === false) { toast('這個工具不能接收這種數'); return false; } }
  else if (io.load) { const S = io.load(v); if (!S) { toast('數字太大，這個工具放不下，換一個工具試試'); return false; } TB.S = S; }
  else { const txt = MV.type(v) === 'int' || MV.type(v) === 'dec' ? MV.str(v) : MV.html(v); try { TB.S = TOOLS[k].init({ kind: 'num', text: txt, answer: null, fields: [] }); } catch (e) { toast('這個工具沒辦法帶入這個數'); return false; } }
  TB.undo.push(old); TB.redo = []; TB.rev = true; TB.used = true; tbLog(); tbRender(); tbDock(); return true;
}
/* ---------- 答案暫存區＋計算紀錄 ---------- */
const MD_STORE = 'mf_mdesk';
function mdKey() { const q = TB.q; return q ? ((CUR && CUR.id) || '') + '|' + (q.src || '') + '|' + (q.text || '').replace(/<[^>]+>/g, '').replace(/\s+/g, '').slice(0, 120) : ''; }
function mdNew(q, key = mdKey()) { const md = { items: [], hist: [], sel: null, c: 0, key }; mdSeeds(q).forEach(v => mdPush(md, v, '原始題目', '題目中的數', [])); return md; }
function mdPush(md, v, src, expr, parents, tool) { md.c++; const id = 'A' + String(md.c).padStart(2, '0'); md.items.push({ id, v, src, expr: expr || '', par: parents || [], tool: tool || '', ts: Date.now(), stale: false }); if (md.items.length > 40) md.items.shift(); return id; }
function mdSave() { const md = TB.md; if (!md || !md.key) return; try { const all = JSON.parse(localStorage.getItem(MD_STORE) || '{}'); all[md.key] = { items: md.items, hist: md.hist, c: md.c, t: Date.now() }; const ks = Object.keys(all).sort((a, b) => all[b].t - all[a].t); ks.slice(30).forEach(k => delete all[k]); localStorage.setItem(MD_STORE, JSON.stringify(all)); } catch (e) { } }
function mdRestore(q, key) { const md = mdNew(q, key); try { const s = JSON.parse(localStorage.getItem(MD_STORE) || '{}')[md.key]; if (s && s.items && s.items.length) Object.assign(md, { items: s.items, hist: s.hist || [], c: s.c || s.items.length }); } catch (e) { } return md; }
function mdClear() { try { const all = JSON.parse(localStorage.getItem(MD_STORE) || '{}'); if (TB.md) delete all[TB.md.key]; localStorage.setItem(MD_STORE, JSON.stringify(all)); } catch (e) { } }
const mdItem = id => TB.md && TB.md.items.find(x => x.id === id);
const mdToolName = k => (TOOLS[k] && TOOLS[k].n || (k === 'manual' ? '自行計算' : k)).replace(/（.*）/, '');
function mdColumnValue(cells, row) {
  const prefix = row + '_';
  const columns = Object.keys(cells).filter(key => key.startsWith(prefix)).map(key => Number(key.slice(prefix.length))).sort((a, b) => a - b);
  if (!columns.length || columns.some((column, i) => column !== columns[0] + i)) return null;
  const text = columns.map(column => cells[prefix + column]).join('');
  return MV.parse(text.startsWith('.') ? '0' + text : text);
}
const mdFraction = value => value && value.d ? MV.mk(value.n, value.d) : null;
const mdQuotient = (q, r) => r == null || Number(typeof r === 'object' ? r.n : r) === 0 ? [q] : [q, r];
const mdToolOutputs = {
  vboard: S => [TOOLS.vboard.result(S)],
  ruler: S => [S.len / 10],
  nline: S => [S.pos],
  share: S => mdQuotient(S.g, S.n - S.g * S.k),
  fbar: S => S.bars.map(b => MV.mk(b.k, b.d, 'frac')),
  fpie: S => [MV.mk(S.k, S.d, 'frac')],
  farea: S => [MV.mk(S.a * S.c, S.b * S.d, 'frac')],
  fconv: () => [],
  grid100: S => [MV.mk(S.on.length, 100, 'frac'), MV.mk(S.on.length, 100, 'dec', 2), MV.mk(S.on.length, 100, 'pct')],
  recip: S => [S.R && MV.mk(S.R.n, S.R.d, 'frac')],
  fshare: S => S.g * S.n === S.a.n * S.c ? [MV.mk(S.g, S.a.d * S.c, 'frac')] : [],
  mixconv: S => S.cut.length === S.w ? [MV.mk(S.w * S.d + S.n, S.d, 'frac')] : [],
  fcalc: S => S.calc && S.tok.length === 1 ? [mdFraction(S.tok[0])] : [],
  ribbon: S => {
    const left = S.a.n * S.b.d - S.c * S.b.n * S.a.d;
    return left < S.b.n * S.a.d ? mdQuotient(S.c, MV.mk(left, S.a.d * S.b.d)) : [];
  },
  scale2: S => {
    if (!S.hist.length) return [];
    return S.mode === 'ratio' ? [mdFraction(S.a), mdFraction(S.b)] :
      [MV.mk(BigInt(S.a.n) * BigInt(S.b.d), BigInt(S.a.d) * BigInt(S.b.n), 'frac')];
  },
  eqbal: S => {
    if (S.mode === 'try') {
      if (!S.guess) return [];
      const [left, right] = S.src.split(/[＝=]/).map(expr => qEval(expr, S.guess));
      return left && right && Q.eq(left, right) ? [mdFraction(S.guess)] : [];
    }
    return Q.eq(S.L.a, Q.mk(1)) && !S.L.b.n && !S.R.a.n ? [mdFraction(S.R.b)] : [];
  },
  fpair: S => S.g * S.a === S.N ? [S.g] : [],
  mdsimp: S => [S.cur2],
  fcake: S => S.trays.slice(0, S.op === 'cmp' ? 2 : 1).map(A =>
    MV.mk(A.w * A.d + A.p, A.d, A.w && A.p ? 'mixed' : A.w && !A.p ? 'int' : 'frac')),
  round: S => {
    const result = S.done && TOOLS.round._res(S);
    return result ? [MV.mk(result.r.n, result.r.d, result.r.d === 1 ? 'int' : 'dec')] : [];
  },
  sdiv: S => {
    const T = TOOLS.sdiv;
    if (!T._done(S)) return [];
    const divisors = S.rows.map(row => row.d);
    const values = S.goal === 'gcd' ? divisors : divisors.concat(T._cur(S));
    return S.goal === 'pf' ? values.filter(n => n > 1) : [values.reduce((product, n) => product * BigInt(n), 1n)];
  },
  qcomp: S => S.done ? [S.en.r] : [],
  shop: S => Object.keys(S.ok).filter(key => S.ok[key]).map(key => S.en[key]),
  castle: S => TOOLS.castle._solved(S) ? [mdFraction(!S.L.a.n ? S.L.b : S.R.b)] : [],
  addfac: S => S.done ? [(S.mode === 'puzzle' ? S.ad : S.dig.slice(0, TOOLS.addfac._cols(S))).slice().reverse().join('')] : [],
  divfac: S => S.done ? mdQuotient(TOOLS.divfac._qstr(S), S.rem) : [],
  ddiv: S => {
    const L = S.ld;
    if (L && L.fin && L.ph === 'done') {
      return S.rd && S.rd.ok ? [DDX.round(S.a, S.b, L.need, L.mode)] : mdQuotient(L.qs, L.remO);
    }
    if (!L && S.sp && S.sp.pl.every(p => ddVal(p) === ddVal(S.sp.pl[0])) && ddVal(S.sp.col) === '0') {
      return [ddVal(S.sp.pl[0])];
    }
    if (!L && S.gp && S.gp.cnt && DDX.cmp(S.gp.T, S.gp.B) < 0) {
      return mdQuotient(S.gp.cnt, DDX.S(DDX.I(S.gp.T).n, S.gp.k));
    }
    return [];
  },
  obj: S => {
    if (S.mode === 'add') return S.g ? [S.a + S.b] : [];
    if (S.mode === 'sub') return [S.a - S.g];
    const k = Math.max(1, S.b), left = S.a - S.g * k;
    return left < k ? mdQuotient(S.g, left) : [];
  },
  scene: S => {
    if (S.mode === 'count') return [S.n];
    if (S.mode === 'add') return S.moved >= S.b ? [S.a + S.b] : [];
    if (S.mode === 'sub') return [S.a - S.gone.length];
    if (S.mode === 'mul') return [S.r * S.c];
    if (S.mode === 'pack') {
      const left = S.a - S.boxes * S.g;
      return left < S.g ? mdQuotient(S.boxes + Number(!!S.part), S.part ? 0 : left) : [];
    }
    if (S.mode === 'div') {
      const left = S.a - S.put.reduce((sum, count) => sum + count, 0);
      return left < S.m && S.put.every(count => count === S.put[0]) ? mdQuotient(S.put[0], left) : [];
    }
    return mdReadValues(TOOLS.scene.read(S)).vals;
  },
  divchk: S => S.sh >= 2 ? mdQuotient(Math.floor(S.N / S.d), S.N % S.d) : [],
  simplify: S => S.steps.length && S.ok.length === S.steps.length && S.ok.every(Boolean) ?
    S.steps.map((_, i) => S.en['s' + i]) : [],
  pack: S => S.phase !== 'done' ? [] : S.P.mode === 'pack' || S.P.mode === 'sub' ?
    mdQuotient(S.P.boxes, S.P.rem) : [S.P.mode === 'mul' ? S.P.v : S.P.each],
  chick: S => S.won ? [TOOLS.chick._P(S).N - S.b, S.b] : [],
  pexp: S => { const factors = TOOLS.pexp._f(S.N); return S.sh >= factors.length ? factors : []; },
  tcalc: S => S.sh < 3 ? [] : [((S.mode === 'diff' ? S.b - S.a :
    S.mode === 'add' ? S.a + S.d : S.mode === 'sub' ? S.a - S.d : S.a) % 1440 + 1440) % 1440],
  cup: S => [S.ml],
  balance: S => [S.L, S.R].map(pan => pan.reduce((sum, v) => sum + v, 0)),
  clock: S => {
    if (S.st == null) return [];
    const minutes = (S.h * 60 + S.m - S.st + 1440) % 1440;
    return [Math.floor(minutes / 60), minutes % 60, minutes];
  }
};

/* 通用讀數只接收工具標出的數值，特殊格式與完成條件由工具狀態提供。 */
function mdReadValues(readout) {
  const box = document.createElement('div'); box.innerHTML = readout;
  const values = [...box.querySelectorAll('b')].filter(el => !el.parentElement.closest('b, .frac')).map(el => {
    const frac = el.querySelector('.frac');
    if (frac) {
      const n = frac.querySelector('b')?.textContent.trim(), d = frac.querySelector('i')?.textContent.trim();
      const w = [...el.childNodes].filter(node => node.nodeType === 3).map(node => node.textContent).join('').trim();
      return MV.parse((w ? w + '又' : '') + n + '/' + d);
    }
    return MV.parse(el.textContent.trim().replace(/°$/, ''));
  });
  return { vals: values.filter(Boolean), expr: box.textContent.replace(/\s+/g, ' ').trim().slice(0, 60) };
}

function mdResult() {
  if (!TB.k || !TB.S || (!TB.rev && TB.k !== 'vboard')) return null; const k = TB.k, S = TB.S, T = TOOLS[k];
  try { if (k === 'ftree') { const L = S.nodes.filter(n => !n.k).map(n => n.v).sort((a, b) => a - b); return L.length < 2 || !L.every(TOOLS.ftree._isP) ? null : { vals: L.map(p => MV.parse(String(p))), expr: `${S.nodes[0].v} ＝ ${L.join(' × ')}`, sep: ' × ' }; }
    if (MD_TOOLS.includes(k) && S.out && (!S.steps || S.shown >= S.steps.length)) return { vals: [].concat(S.out), expr: S.expr || '' };
    if (Object.hasOwn(mdToolOutputs, k)) {
      const vals = mdToolOutputs[k](S).map(v => v && typeof v === 'object' ? v : MV.parse(v)).filter(Boolean);
      const expr = k === 'vboard' || k === 'ddiv' ? `${S.a} ${S.op || '÷'} ${S.b}` : mdToolName(k);
      return vals.length ? { vals, expr, sep: k === 'pexp' || k === 'sdiv' && S.goal === 'pf' ? ' × ' : '、' } : null;
    }
    if (MD_TOOLS.includes(k)) return null;
    if (!T.read) return null;
    const result = mdReadValues(T.read(S));
    return result.vals.length ? result : null;
  } catch (e) { return null; }
}
function mdMainSaveHtml() {
  return MX_ON && TB.md && TB.k !== 'vboard' && mdResult() ?
    `<div class="tbrow">${tbBtn('x:save', 0, '💾 存到答案暫存區', 'sm')}</div>` : '';
}
function mdBindStandalone(root, tool, read) {
  if (!root || !TB.md || !document.getElementById('mdtrayw')) return;
  const button = document.createElement('button');
  button.type = 'button'; button.className = 'btn sm'; button.textContent = '💾 存到答案暫存區';
  button.onclick = () => {
    const vals = read().map(v => v && typeof v === 'object' ? v : MV.parse(v)).filter(Boolean);
    if (!vals.length) return toast('請先完成工具上的計算');
    mdSaveResult({ vals, expr: mdToolName(tool) }, tool);
    mdRefresh();
  };
  root.appendChild(button);
}
function mdResultHtml() {
  const r = mdResult(); if (!r) return ''; const one = r.vals.length === 1;
  return `<div class="mdres"><span class="mdrl">${TB.k === 'ftree' ? '質因數分解' : '計算結果'}</span><span class="mdrv">${r.vals.map(MV.html).join(`<i class="mdsep">${r.sep || '、'}</i>`)}</span><span class="grow"></span>
    ${TB.k === 'vboard' ? '' : tbBtn('x:save', 0, '💾 存到答案暫存區', 'sm')}${TB.formal ? '' : tbBtn('x:imp', 0, '🔀 匯入其他工具', 'sm') + (one ? tbBtn('x:fillr', 0, '📝 填入最終答案', 'sm') : TB.k === 'ftree' ? tbBtn('x:fillall', 0, '📝 依序填入答案格', 'sm') : '')}${tbBtn('x:copy', 0, '📋 複製數值', 'sm')}${tbBtn('x:hist', 0, '📜 計算紀錄', 'sm')}${tbBtn('undo', 0, '↩ 復原計算', TB.undo.length ? 'sm' : 'off sm')}</div>`;
}
/* 主要互動面板（#mxroot）能不能接收這個數：只有「放數字進格子」的工具（分數乘除台等） */
const mxToolOk = v => !MX_ON && !!document.getElementById('mxroot') && !!MX.k && MD_TOOLS.includes(MX.k) && !!MD_IO[MX.k] && !!v && MD_IO[MX.k].acc.includes(MV.type(v));
function mxLoadTo(v, slot) { if (!mxToolOk(v)) return false; const ok = mxRun(() => mdLoad(TB.k, v, slot)); mdRefresh(); if (typeof tbDock === 'function') tbDock(); setTimeout(() => { if (typeof mxAfterAct === 'function') mxAfterAct(); }, 5); return ok; }
function mdTrayHtml() {
  const md = TB.md; if (!md) return ''; const sel = mdItem(md.sel), cur = TB.k && MD_IO[TB.k] && sel && MD_IO[TB.k].acc.includes(MV.type(sel.v)), curMx = sel && mxToolOk(sel.v);
  const chips = md.items.map(it => `<button class="mdchip ${md.sel === it.id ? 'on' : ''} ${it.stale ? 'stale' : ''} ${it.src === '原始題目' ? 'seed' : ''}" data-ta="x:sel" data-tv="${it.id}" data-mdid="${it.id}" title="${mdEscape(it.src + (it.expr ? '：' + it.expr : ''))}"><em>${it.id}</em><b>${MV.html(it.v)}</b><small>${it.stale ? '⚠ 已過期' : it.src}</small></button>`).join('');
  const acts = sel ? `<div class="mdacts"><span>已選 <b>${sel.id}</b>：</span>${TB.formal ? '' :
    (curMx ? tbBtn('x:putmx', sel.id, `➡ 放進主要互動「${mdToolName(MX.k)}」`, 'sm') : '') +
    (cur ? tbBtn('x:put', sel.id, `➡ 放進「${mdToolName(TB.k)}」`, 'sm') : '') +
    tbBtn('x:impsel', sel.id, '🔀 用其他工具算', 'sm') + tbBtn('x:fill', sel.id, '📝 填入答案格', 'sm')}${tbBtn('x:copysel', sel.id, '📋 複製', 'sm')}${sel.src !== '原始題目' ? tbBtn('x:del', sel.id, '🗑 移除', 'sm') : ''}</div>` : '';
  const last = md.hist.slice(-2).reverse().map(h => `<li><b>${mdToolName(h.tool)}</b> ${h.ins.length ? h.ins.join('、') + ' → ' : ''}<span>${h.out}</span></li>`).join('');
  return `<div class="mdtray"><div class="mdth"><b>🧺 答案暫存區</b><small>點一下選取，或把數字拖到工具格／答案格</small><span class="grow"></span>${md.hist.length ? tbBtn('x:hist', 0, `📜 計算歷程（${md.hist.length}）`, 'sm') : ''}</div><div class="mdchips">${chips || '<small>還沒有暫存的數</small>'}</div>${acts}<div class="tbrow"><input class="mdin" id="mdManual" aria-label="自行算出的答案" placeholder="自行算出的答案，例如 15.96 或 3/5" maxlength="80">${tbBtn('x:manual', 0, '加入暫存區', 'sm')}</div>${last ? `<ul class="mdlast">${last}</ul>` : ''}</div>`;
}
const mdEscape = text => String(text).replace(/[&<>"']/g, ch =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
function mdSlotsHtml() {
  const sl = TB.slots; if (!sl || !sl.length) return ''; const cur = sl.find(s => s.j === TB.slot) || sl[0], v = j => { const el = document.getElementById('a' + j); return el && el.value.trim(); };
  return `<div class="mdslots"><b>🎯 正在算</b>${sl.map(s => `<button class="mdsb ${s.j === cur.j ? 'on' : ''} ${v(s.j) ? 'done' : ''}" data-ta="x:slot" data-tv="${s.j}">${s.mark}${v(s.j) ? ` ＝ ${v(s.j)} ✔` : ''}</button>`).join('')}<span class="mdsx">${cur.wexpr} ＝ ${cur.expr} <i>→</i> ${cur.op === 'eval' || cur.frac || cur.inv === 'solve' ? '想想 □ ＝ ？' : cur.how + ' ＝ ？'}</span></div>`;
}
/* 把一個數填進答案格（會檢查題目要求的格式） */
function mdFill(v, j, stale) {
  const q = TB.q; if (!q || !v) return false; const set = (id, x) => { const el = document.getElementById(id); if (!el) return false; el.value = String(x); el.dispatchEvent(new Event('input', { bubbles: true })); el.classList.add('mdpop'); setTimeout(() => el.classList.remove('mdpop'), 700); return true; };
  if (stale) { toast('⚠ 這個數已經過期（前面的計算改過了），請用最新的結果'); return false; }
  const t = MV.type(v);
  if (q.kind === 'multi' && q.mixed) { if (t === 'frac' && MV.N(v) > MV.D(v)) { mdAsk(`題目要用<b>帶分數</b>表示。${MV.html(v)} 是假分數，先用「假分數⇄帶分數台」轉換再填。`, 'mdmix', v); return false; }
    const [w, p, d] = MV.parts(v); if (t === 'int' || !p) { toast('這個數是整數，題目要的是帶分數喔'); return false; } set('a0', w); set('a1', p); set('a2', d); toast('📝 已填入，檢查一下再按確認'); return true; }
  if (q.kind === 'multi' && q.frac) { if (t === 'mixed') { mdAsk(`題目的答案格是<b>分子／分母</b>。${MV.html(v)} 是帶分數，先轉成假分數再填。`, 'mdmix', v); return false; }
    if (q.simp && !MV.isRed(v)) { mdAsk(`${MV.html(v)} 還可以約分，題目要最簡分數，先用「約分擴分台」約分再填。`, 'mdsimp', v); return false; }
    set('a0', v.n); set('a1', v.d); toast('📝 已填入，檢查一下再按確認'); return true; }
  const num = t === 'int' ? MV.str(v) : MV.finite(v) ? MV.toDec(v, 12).s : null; if (num == null) { toast('答案格只能填整數或小數，這個分數要先換算'); return false; }
  if (q.kind === 'num') { set('a0', num); toast('📝 已填入'); return true; }
  if (q.kind === 'multi') { const n = (q.fields || []).length; let k = j != null ? j : TB.slot != null ? TB.slot : -1; if (k < 0 || k >= n) for (let i = 0; i < n; i++) { const el = document.getElementById('a' + i); if (el && !el.value.trim()) { k = i; break; } } if (k < 0) k = 0; set('a' + k, num); toast(`📝 已填入第 ${((q.fields[k] || {}).pre || '').replace(/[^①-⑩]/g, '') || k + 1} 格`); return true; }
  toast('這一題不是填數字的題目'); return false;
}
function mdAsk(msg, k, v) { modal(`<h2>🧭 再一步</h2><p>${msg}</p><div class="row"><button class="btn main" id="mdgo">🔀 打開「${mdToolName(k)}」並帶入</button><button class="btn ghost" id="mdno">知道了</button></div>`, 'mdask'); const g = document.getElementById('mdgo'), n = document.getElementById('mdno'); if (g) g.onclick = () => { closeModal(); mdLoad(k, v); }; if (n) n.onclick = closeModal; }
function mdImportDlg(v, from) { const L = mdCompat(v, from); modal(`<h2>🔀 匯入其他工具</h2><p>要把 ${MV.html(v)} 送到哪一個工具繼續算？（推薦的排在前面）</p><div class="mdimp">${L.map((k, i) => `<button data-mdk="${k}" class="${i < 2 ? 'rec' : ''}">${tbIcon(k)}<span>${mdToolName(k)}</span>${i < 2 ? '<em>推薦</em>' : ''}</button>`).join('') || '<small>沒有可以接收這個數的工具</small>'}</div>`, 'mdimpdlg');
  document.querySelectorAll('#mbox [data-mdk]').forEach(b => b.onclick = () => { closeModal(); sfx('tap'); mdLoad(b.dataset.mdk, v); }); }
function mdHistDlg() { const md = TB.md; if (!md) return; modal(`<h2>📜 計算歷程</h2>${md.hist.length ? `<ol class="mdhist">${md.hist.map((h, i) => `<li class="${h.stale ? 'stale' : ''}"><time>${new Date(h.ts).toTimeString().slice(0, 5)}</time><b>${mdToolName(h.tool)}</b><div>${h.ins.length ? '放入 ' + h.ins.join('、') + '<br>' : ''}${h.steps ? `<small>${h.steps}</small><br>` : ''}得到 <span>${h.out}</span>${h.ids ? `<small>（存成 ${h.ids.join('、')}）</small>` : ''}${h.stale ? '<em>⚠ 已過期</em>' : ''}</div>${h.ids && !h.stale ? `<button class="btn sm" data-mdcont="${h.ids[0]}">從這裡繼續</button>` : ''}</li>`).join('')}</ol>` : '<p>還沒有計算紀錄。</p>'}`, 'mdhistdlg');
  document.querySelectorAll('#mbox [data-mdcont]').forEach(b => b.onclick = () => { md.sel = b.dataset.mdcont; closeModal(); mdRefresh(); }); }
function mdCopy(v) { const s = MV.str(v); try { navigator.clipboard.writeText(s).then(() => toast('📋 已複製 ' + s), () => toast('📋 已記下 ' + s)); } catch (e) { toast('📋 已記下 ' + s); } window.MD_CLIP = v; }
/* 存一筆結果（一次可以存多筆，例如通分後的兩個分數） */
function mdSaveResult(r = mdResult(), tool = TB.k) {
  const md = TB.md;
  if (!r || !md) return;
  const S = tool === TB.k ? TB.S : null, par = S && Array.isArray(S.src) ? S.src.filter(Boolean) : [];
  const source = mdToolName(tool);
  const ids = r.vals.map(v => {
    const dup = md.items.find(x => !x.stale && x.src === source && x.v.form === v.form && x.v.n === v.n && x.v.d === v.d);
    return dup ? dup.id : mdPush(md, v, source, r.expr, par, tool);
  });
  const inputs = S && Array.isArray(S.vals) ? S.vals.filter(v => v && v.n != null && v.d != null).map(MV.str) : [];
  const steps = S && Array.isArray(S.steps) && S.steps.every(step => typeof step === 'string') ?
    S.steps.map(step => step.replace(/<[^>]+>/g, '')).join('；') : r.expr;
  md.hist.push({ tool, ins: inputs, out: r.vals.map(MV.str).join(r.sep || '、'), steps: steps.slice(0, 160), ts: Date.now(), ids });
  md.sel = ids[ids.length - 1]; mdSave(); sfx('ok'); toast(`💾 已存成 ${ids.join('、')}`); return ids;
}
/* 移除一筆：用到它的後續結果標成「已過期」 */
function mdDel(id) { const md = TB.md; if (!md) return; const kill = new Set([id]); let grow = true; while (grow) { grow = false; md.items.forEach(x => { if (!kill.has(x.id) && x.par.some(p => kill.has(p)) && !x.stale) { x.stale = true; grow = true; kill.add(x.id); } }); }
  md.items = md.items.filter(x => x.id !== id); md.hist.forEach(h => { if (h.ids && h.ids.some(i => kill.has(i))) h.stale = true; }); if (md.sel === id) md.sel = null; mdSave(); }
function mdRefresh() {
  const set = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };
  const draft = document.getElementById('mdManual')?.value;
  set('mdresw', mdResultHtml()); set('mdtrayw', mdTrayHtml()); set('mdslotw', mdSlotsHtml());
  if (draft) { const input = document.getElementById('mdManual'); if (input) input.value = draft; }
  mdDragBind();
}
function mdDragBind() { document.querySelectorAll('#tbx .mdchip').forEach(el => { if (el._dg) return; el._dg = 1;
  el.addEventListener('pointerdown', ev => { const sx = ev.clientX, sy = ev.clientY; let gh = null;
    const mv = e => { if (!gh && Math.hypot(e.clientX - sx, e.clientY - sy) > 8) { gh = el.cloneNode(true); gh.classList.add('mdghost'); document.body.appendChild(gh); el._moved = 1; } if (gh) { gh.style.left = e.clientX - 30 + 'px'; gh.style.top = e.clientY - 20 + 'px'; const t = document.elementFromPoint(e.clientX, e.clientY); document.querySelectorAll('.mddrop').forEach(x => x.classList.remove('mddrop')); const z = t && (t.closest('[data-mdslot]') || (t.matches('input.num') ? t.closest('.fld') || t : null)); if (z) z.classList.add('mddrop'); } };
    const up = e => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.querySelectorAll('.mddrop').forEach(x => x.classList.remove('mddrop')); if (!gh) return; gh.remove(); setTimeout(() => { el._moved = 0; }, 50);
      const it = mdItem(el.dataset.mdid); if (!it) return; const t = document.elementFromPoint(e.clientX, e.clientY); if (!t) return; const sl = t.closest('[data-mdslot]'), inp = t.matches('input.num') ? t : t.closest('.fld') && t.closest('.fld').querySelector('input.num');
      if (sl && sl.closest('#mxroot')) { if (!mxLoadTo(it.v, +sl.dataset.mdslot) && !mxToolOk(it.v)) toast('這個工具不能接收這種數'); } else if (sl && TB.k) { mdLoad(TB.k, it.v, +sl.dataset.mdslot); } else if (inp) { const j = +(inp.id || '').replace(/\D/g, ''); mdFill(it.v, isNaN(j) ? null : j, it.stale); } };
    document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); }); }); }
/* ---------- 逐空格切換 ---------- */
function mdSlotGo(j, quiet) {
  const sl = TB.slots && TB.slots.find(s => s.j === j); if (!sl) return; if (TB.slot != null && TB.k && (TB.k === 'fpair' || MD_TOOLS.includes(TB.k))) { TB.slotS = TB.slotS || {}; TB.slotS[TB.slot] = { k: TB.k, S: TB.S, undo: TB.undo, rev: TB.rev }; }
  TB.slot = j; const sv = (TB.slotS || {})[j], k = sv ? sv.k : mdSlotTool(sl);
  if (TB.k !== k) tbOpen(k, true); if (sv) { TB.S = sv.S; TB.undo = sv.undo; TB.rev = sv.rev; } else { TB.S = mdSlotState(sl); TB.undo = []; TB.redo = []; TB.rev = false; }
  document.querySelectorAll('.fld.mdcur').forEach(x => x.classList.remove('mdcur')); const el = document.getElementById('a' + j); if (el) el.closest('.fld') && el.closest('.fld').classList.add('mdcur');
  if (!quiet) { tbRender(); tbDock(); if (typeof say === 'function' && CUR && CUR.A) say(mdSlotTalk(sl), 4); }
}
function mdSlotState(sl) { const W = MV.parse(sl.whole), a = MV.parse(sl.a || '0');
  if (sl.frac) { const fr = sl.fr.length ? sl.fr : [W]; const k = fr.length >= 2 && /[+\-]/.test(sl.wexpr) ? 'mdlcd' : 'mdsimp', S = TOOLS[k].init({}); fr.slice(0, k === 'mdlcd' ? 2 : 1).forEach((v, i) => { S.vals[i] = MV.asFrac(v); }); S.slotJ = sl.j; S.k0 = k; return S; }
  if (sl.inv === '÷' && sl.op !== 'eval' && MV.type(W) === 'int' && MV.type(a) === 'int') { const blankDiv = sl.op === '÷' && !sl.blankL; return TOOLS.fpair.mk(blankDiv ? Number(sl.a) : Number(sl.whole), blankDiv ? Number(sl.whole) : Number(sl.a), sl.j); }
  const S = TOOLS.mdcalc.init({}), m = sl.how.match(/^(\d+(?:\.\d+)?) ([÷＋－×+\-]) (\d+(?:\.\d+)?)/); if (m) { S.vals = [MV.parse(m[1]), MV.parse(m[3])]; S.op = { '÷': '÷', '－': '−', '-': '−', '＋': '+', '+': '+', '×': '×' }[m[2]]; } S.slotJ = sl.j; return S; }
const mdSlotTool = sl => sl.frac ? (sl.fr.length >= 2 && /[+\-]/.test(sl.wexpr) ? 'mdlcd' : 'mdsimp') : sl.inv === '÷' && sl.op !== 'eval' && /^\d+$/.test(sl.whole) && /^\d+$/.test(sl.a) ? 'fpair' : 'mdcalc';
function mdSlotTalk(sl) { if (sl.frac) return `看看 ${sl.wexpr}：分子分母同時乘（或除以）同一個數，分數大小不變。`; if (sl.op === 'eval') return `先把 ${sl.how} 算出來，再填進 ${sl.mark}。`; if (sl.inv === 'solve') return `${sl.wexpr} 和 ${sl.expr} 一樣大，想想 □ 要是多少。`; if (sl.op === '×') return `找一找：哪個數和 ${sl.a} 相乘會等於 ${sl.whole}？把 ${sl.whole} 平均分成 ${sl.a} 組看看。`; if (sl.op === '÷') return sl.blankL ? `□ ÷ ${sl.a} ＝ ${sl.whole}，反過來想：${sl.whole} × ${sl.a} 是多少？` : `${sl.a} 要分成幾份，每份才會是 ${sl.whole}？`; if (sl.op === '+') return `□ 加上 ${sl.a} 等於 ${sl.whole}，用減法倒回去：${sl.whole} － ${sl.a}。`; return `加減是互逆的：用 ${sl.how} 倒回去算。`; }
document.addEventListener('focusin', e => { const t = e.target; if (!t || !t.matches || !t.matches('input.num') || !/^a\d+$/.test(t.id || '') || !TB.slots || !TB.slots.length) return; const j = +t.id.slice(1); if (j !== TB.slot && TB.slots.some(s => s.j === j)) mdSlotGo(j); });
document.addEventListener('input', e => { const t = e.target; if (t && t.matches && t.matches('input.num') && TB.slots && document.getElementById('mdslotw')) { const w = document.getElementById('mdslotw'); w.innerHTML = mdSlotsHtml(); } });
/* ================= 新工具 ================= */
const MD_TOOLS = ['fpair', 'mdcalc', 'mdadd', 'mdmul', 'mdmix', 'mdsimp', 'mdlcd', 'mddec', 'mdgl'];
function mdReset(S) { S.cur2 = null; S.log = null; S.steps = null; S.shown = 0; S.out = null; S.expr = ''; S.msg = ''; S.src = (S.vals || []).map(v => { const it = TB.md && TB.md.items.find(x => x.v === v || (x.v && v && x.v.n === v.n && x.v.d === v.d && x.v.form === v.form)); return it ? it.id : null; }); }
const mdSlotBox = (S, i, lab) => `<div class="mdslot ${S.cur === i ? 'on' : ''} ${S.vals[i] ? 'has' : ''}" data-ta="slot" data-tv="${i}" data-mdslot="${i}"><small>${lab}</small><b>${S.vals[i] ? MV.html(S.vals[i]) : '空格'}</b><input class="mdin" data-mdin="${i}" placeholder="點暫存區的數、拖進來，或輸入" value=""></div>`;
const mdStepsHtml = S => !S.steps ? '' : `<ol class="mdsteps">${S.steps.slice(0, S.shown).map(s => `<li>${s}</li>`).join('')}</ol>${S.shown < S.steps.length ? `<div class="tbrow">${tbBtn('next', 0, '下一步 ▶')}</div>` : S.out ? `<div class="ckwin">✔ 得到 ${[].concat(S.out).map(MV.html).join('、')}</div>` : ''}`;
function mdInBind() { document.querySelectorAll('#tbx .mdin, #mxroot .mdin').forEach(el => { if (el._b) return; el._b = 1; el.addEventListener('pointerdown', e => e.stopPropagation()); el.addEventListener('click', e => e.stopPropagation()); el.addEventListener('change', () => { const v = MV.parse(el.value); if (!v) { toast('看不懂這個數，可以寫 15/2、7又1/2、2.5、28'); return; } const go = () => tbAct('put', el.dataset.mdin + '|' + JSON.stringify(v)); if (el.closest('#mxroot') && typeof mxRun === 'function') { mxRun(go); setTimeout(() => { if (typeof mxAfterAct === 'function') mxAfterAct(); }, 5); } else go(); }); el.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); el.blur(); } }); }); }
/* 共用：有輸入格、按「開始算」後一步一步顯示的計算台 */
function mdTool(def) { return Object.assign({ ic: '🧮', tip: '', init(q) { const S = { vals: Array(def.slots).fill(null), cur: 0, op: def.ops ? def.ops[0] : null, steps: null, shown: 0, out: null, msg: '' }; return S; },
  html(S) { const labs = typeof def.labs === 'function' ? def.labs(S) : (def.labs || ['第 1 個數', '第 2 個數', '第 3 個數']), n = def.need ? def.need(S) : def.slots; let h = `${def.top ? def.top(S) : ''}<div class="mdrow">${mdSlotBox(S, 0, labs[0])}${n > 1 ? `${def.ops && !def.top ? `<div class="mdops">${def.ops.map(o => tbBtn('op', o, o, S.op === o ? 'on sm' : 'sm')).join('')}</div>` : '<span class="mdand">' + (def.and || '和') + '</span>'}${mdSlotBox(S, 1, labs[1])}` : ''}${n > 2 ? `<span class="mdand">${def.and || '和'}</span>${mdSlotBox(S, 2, labs[2])}` : ''}</div>`;
    h += def.extra ? def.extra(S) : ''; h += S.msg ? `<div class="ckmsg">${S.msg}</div>` : ''; if (!S.steps) h += `<div class="tbrow">${tbBtn('go', 0, def.go || '▶ 開始算')}</div>`; return h + mdStepsHtml(S); },
  read(S) { return S.out ? `${def.n2 || def.n}：<b>${[].concat(S.out).map(MV.html).join('、')}</b>` : S.vals.some(Boolean) ? `已放入 ${S.vals.filter(Boolean).map(MV.html).join('、')}` : '從下方「答案暫存區」選數字放進來，或自己輸入'; },
  act(S, a, v) { if (a === 'slot') { S.cur = +v; return 'nosave'; } if (a === 'op') { if (S.op === v) return false; S.op = v; mdReset(S); return; }
    if (a === 'put') { const [i, js] = String(v).split(/\|(.*)/s); S.vals[+i] = JSON.parse(js); S.cur = Math.min(+i + 1, (def.need ? def.need(S) : def.slots) - 1); mdReset(S); return; }
    if (a === 'next') { if (!S.steps || S.shown >= S.steps.length) return false; S.shown++; return; }
    if (a === 'go') { if (S.vals.slice(0, def.need ? def.need(S) : def.slots).some(x => !x)) { S.msg = '先把數字放進空格'; return 'nosave'; } let r; try { r = def.run(S); } catch (e) { r = { err: '這兩個數沒辦法這樣算' }; } if (!r || r.err) { S.msg = (r && r.err) || '沒辦法算'; return 'nosave'; } S.msg = ''; S.steps = r.steps; S.out = r.out; S.expr = r.expr || ''; S.shown = 1; if (S.steps.length === 1) S.shown = 1; return; }
    if (def.act) return def.act(S, a, v); return false; },
  check(S) { return S.out && S.shown >= S.steps.length ? `✔ 算好了，可以「💾 暫存答案」或「📝 填入最終答案」` : '把數字放進去，再按「開始算」一步一步看'; },
  after() { mdInBind(); } }, def); }
const mdH = MV.html, mdS = MV.str, mdK = MV.mk;
const asImp = v => MV.type(v) === 'mixed' ? MV.asFrac(v) : v;
Object.assign(TOOLS, {
  /* 因數配對積木板：把 N 個積木平均分成 a 組 */
  fpair: { n: '因數配對積木板', ic: '🧩', tip: '把積木平均分給每一組：按「每組放 1 個」一輪一輪分（數量大時可以每組放 10 個）。剛好分完，每組的個數就是答案；分不完就不是因數。',
    mk(N, a, j) { return { N: Math.max(1, Math.min(99999, N)), a: Math.max(1, Math.min(999, a)), g: 0, j: j == null ? -1 : j, pairs: [] }; },
    init(q) { const sl = TB.slots && TB.slots.find(s => s.j === TB.slot); if (sl && sl.inv === '÷') return mdSlotState(sl); const ns = tbInts(q || {}).filter(v => v >= 2 && v <= 9999), N = ns.length ? Math.max(...ns) : 24, a = ns.find(v => v < N && N % v === 0) || 2; return TOOLS.fpair.mk(N, a); },
    html(S) { const rest = S.N - S.a * S.g, big = S.N > 150 || S.a > 12, rows = Math.min(S.a, 12); let g = '';
      const pile = big ? `<div class="fppile">還沒分：<b>${rest}</b> 個${rest >= 10 ? `<span>${'▮'.repeat(Math.min(20, Math.floor(rest / 10)))}${rest >= 210 ? '…' : ''}</span>` : ''}${rest % 10 ? `<i>${'■'.repeat(rest % 10)}</i>` : ''}</div>` : `<div class="fppile">${Array.from({ length: rest }, () => '<i class="fpb"></i>').join('') || '<small>全部分完了</small>'}</div>`;
      for (let r = 0; r < rows; r++) { const n = S.g, cells = big || n > 30 ? `${'<i class="fpt"></i>'.repeat(Math.min(15, Math.floor(n / 10)))}${n >= 160 ? '…' : ''}${'<i class="fpb"></i>'.repeat(n % 10)}` : '<i class="fpb"></i>'.repeat(n); g += `<div class="fprow"><em>第 ${r + 1} 組</em><div>${cells}</div><b>${n}</b></div>`; }
      if (S.a > rows) g += `<div class="fprow more">…還有 ${S.a - rows} 組，每組也是 ${S.g} 個</div>`;
      const done = rest < S.a, ok = done && rest === 0;
      return `<div class="tbrow">${S.j < 0 ? `${tbStep('N', S.N, '積木總數')}${tbStep('a', S.a, '分成幾組')}` : `<span class="fpgoal">把 <b>${S.N}</b> 個積木平均分成 <b>${S.a}</b> 組</span>`}</div>${pile}<div class="fpgrid">${g}</div>
        <div class="tbrow">${tbBtn('give', 1, '每組放 1 個', done ? 'off' : '')}${rest >= 5 * S.a ? tbBtn('give', 5, '每組放 5 個') : ''}${rest >= 10 * S.a ? tbBtn('give', 10, '每組放 10 個') : ''}${!done ? tbBtn('give', 'all', '⏩ 一次分完', 'sm') : ''}${S.g ? tbBtn('back', 0, '↺ 收回重分', 'sm') : ''}</div>
        ${done ? (ok ? `<div class="ckwin">🎉 剛好分完！${S.N} ÷ ${S.a} ＝ ${S.g}　所以 ${S.a} × ${S.g} ＝ ${S.N}</div>${S.j >= 0 ? `<div class="tbrow">${tbBtn('fill', 0, `📝 確認並填入題目第 ${MD_CIRC[S.j] || S.j + 1} 格`)}</div>` : `<div class="tbrow">${tbBtn('pair', 0, '⭐ 記下這組因數')}</div>`}` : `<div class="ckmsg">分到每組 ${S.g} 個，還剩 ${rest} 個不夠每組再放 1 個 → ${S.N} 不能被 ${S.a} 整除，${S.a} 不是 ${S.N} 的因數</div>`) : ''}
        ${S.pairs.length ? `<div class="fppairs">找到的因數配對：${S.pairs.map(p => `<span>${p[0]} × ${p[1]}</span>`).join('')}</div>` : ''}`; },
    read(S) { const rest = S.N - S.a * S.g; return `${S.N} 個平均分成 ${S.a} 組，每組 ${rest < S.a && rest === 0 ? `<b>${S.g}</b>` : S.g} 個，還沒分 ${rest} 個`; },
    act(S, a, v) { const rest = S.N - S.a * S.g; if (a === 'give') { const k = v === 'all' ? Math.floor(rest / S.a) : +v; if (k < 1 || rest < k * S.a) return false; S.g += k; return; } if (a === 'back') { if (!S.g) return false; S.g = 0; return; }
      if (a === 'N' || a === 'a') { if (S.j >= 0) return false; const nv = a === 'N' ? tbClamp(S.N + v, 2, 9999) : tbClamp(S.a + v, 1, Math.min(999, S.N)); if (nv === S[a]) return false; S[a] = nv; S.g = 0; return; }
      if (a === 'pair') { if (rest !== 0) return false; const p = [Math.min(S.a, S.g), Math.max(S.a, S.g)]; if (!S.pairs.some(x => x[0] === p[0])) S.pairs.push(p); S.pairs.sort((x, y) => x[0] - y[0]); return; }
      if (a === 'fill') { if (rest !== 0) return false; mdFill(mdK(S.g), S.j); const md = TB.md; if (md) { mdPush(md, mdK(S.g), '因數配對積木板', `${S.N} ÷ ${S.a} = ${S.g}`, [], 'fpair'); md.hist.push({ tool: 'fpair', ins: [String(S.N), String(S.a)], out: String(S.g), steps: `${S.N} 平均分成 ${S.a} 組，每組 ${S.g}`, ts: Date.now(), ids: [md.items[md.items.length - 1].id] }); mdSave(); }
        const nx = TB.slots && TB.slots.find(s => s.j > S.j && !(document.getElementById('a' + s.j) || {}).value) || TB.slots && TB.slots.find(s => !(document.getElementById('a' + s.j) || {}).value); if (nx) setTimeout(() => mdSlotGo(nx.j), 350); return 'nosave'; } return false; },
    check(S) { const rest = S.N - S.a * S.g; return rest < S.a ? (rest === 0 ? `✔ ${S.a} × ${S.g} ＝ ${S.N}` : `${S.a} 不是 ${S.N} 的因數（剩 ${rest}）`) : '繼續把積木平均分給每一組'; } },
  mdcalc: mdTool({ n: '四則計算台', n2: '結果', ic: '🧮', slots: 2, ops: ['+', '−', '×', '÷'], tip: '放入兩個數（整數、小數、分數、帶分數都可以），選運算，再一步一步看怎麼算。算完可以存起來給下一個工具用。',
    run(S) { const [a, b] = S.vals, op = S.op, A = asImp(a), Bv = asImp(b), ds = [a, b].every(v => ['int', 'dec'].includes(MV.type(v))); let r, st = [];
      if (op === '÷' && MV.N(b) === 0n) return { err: '不能除以 0' };
      if (MV.type(a) === 'int' && MV.type(b) === 'int' && op === '÷') { const x = MV.N(a), y = MV.N(b), qq = x / y, rr = x % y; st.push(`${mdH(a)} ÷ ${mdH(b)}`); if (!rr) { st.push(`${y} × ${qq} ＝ ${x}，剛好除盡`); r = mdK(qq); } else { st.push(`${x} ÷ ${y} ＝ ${qq} … ${rr}`); r = MV.div(a, b); st.push(`也可以寫成分數：${mdH(r)}${MV.finite(r) ? `＝ ${MV.toDec(r).s}` : ''}`); if (MV.finite(r) && ds) r = Object.assign(r, { form: 'dec' }); } }
      else { r = op === '+' ? MV.add(A, Bv) : op === '−' ? MV.sub(A, Bv) : op === '×' ? MV.mul(A, Bv) : MV.div(A, Bv); st.push(`${mdH(a)} ${op} ${mdH(b)}`);
        if (ds) { const g = MV.red(r); r = MV.finite(g) ? Object.assign(MV.mk(g.n, g.d), { form: MV.isInt(g) ? 'int' : 'dec' }) : g; st.push(`對齊位數計算 ＝ ${mdH(r)}`); }
        else { if ([a, b].some(v => MV.type(v) === 'mixed')) st.splice(1, 0, `帶分數先化成假分數：${mdH(A)} ${op} ${mdH(Bv)}`); if (op === '÷') st.push(`除以一個數 ＝ 乘以它的倒數：${mdH(A)} × ${mdH(mdK(Bv.d, Bv.n))}`); r = MV.red(r); st.push(`＝ ${mdH(r)}`); } }
      if (MV.N(r) < 0n) st.push('結果是負數，檢查一下是不是大數減小數'); return { steps: st, out: r, expr: `${mdS(a)} ${op} ${mdS(b)}` }; } }),
  mdadd: mdTool({ n: '分數加減台', ic: '➕', slots: 2, ops: ['+', '−'], labs: ['第 1 個分數', '第 2 個分數'], tip: '放入兩個分數。分母一樣就直接把分子相加減；分母不一樣要先通分。結果先不約分，可以再送到「約分」或「假分數⇄帶分數」。',
    run(S) { const [a0, b0] = S.vals, a = asImp(a0), b = asImp(b0), op = S.op, st = []; if ([a0, b0].some(v => MV.type(v) === 'mixed')) st.push(`帶分數先化成假分數：${mdH(a)} ${op} ${mdH(b)}`);
      let A = a, B = b; if (A.d !== B.d) { const L = MV.lcm(A.d, B.d); A = mdK(MV.N(A) * (L / MV.D(A)), L); B = mdK(MV.N(B) * (L / MV.D(B)), L); st.push(`分母不一樣，通分成 ${L}：${mdH(A)} ${op} ${mdH(B)}`); }
      const n = op === '+' ? MV.N(A) + MV.N(B) : MV.N(A) - MV.N(B); if (n < 0n) return { err: '前面的分數比較小，不夠減' }; st.push(`分母不變，分子${op === '+' ? '相加' : '相減'}：<span class="frac"><b>${A.n} ${op === '+' ? '＋' : '－'} ${B.n}</b><i>${A.d}</i></span>`);
      const r = mdK(n, A.d, 'frac'); st.push(`＝ ${mdH(r)}${!MV.isRed(r) ? '（還可以約分）' : ''}${MV.N(r) > MV.D(r) ? '（是假分數，可以化成帶分數）' : ''}`); return { steps: st, out: r, expr: `${mdS(a0)} ${op} ${mdS(b0)}` }; } }),
  mdmul: mdTool({ n: '分數乘除台', ic: '✖️', slots: 2, ops: ['×', '÷'], labs: ['被乘數／被除數', '乘數／除數'], tip: '分數乘法：分子乘分子、分母乘分母。分數除法：除以一個數等於乘以它的倒數。',
    run(S) { const [a0, b0] = S.vals, a = asImp(a0), b = asImp(b0), st = []; if ([a0, b0].some(v => MV.type(v) === 'mixed')) st.push(`帶分數先化成假分數：${mdH(a)} ${S.op} ${mdH(b)}`); let B = b;
      if (S.op === '÷') { if (MV.N(b) === 0n) return { err: '不能除以 0' }; B = mdK(b.d, b.n); st.push(`除以 ${mdH(b)} ＝ 乘以倒數 ${mdH(B)}：${mdH(a)} × ${mdH(B)}`); }
      const r = mdK(MV.N(a) * MV.N(B), MV.D(a) * MV.D(B), 'frac'); st.push(`分子乘分子、分母乘分母：<span class="frac"><b>${a.n} × ${B.n}</b><i>${a.d} × ${B.d}</i></span> ＝ ${mdH(r)}`); if (!MV.isRed(r)) st.push(`可以約分（分子分母同除以 ${MV.gcd(r.n, r.d)}）：送到「約分擴分台」`); return { steps: st, out: r, expr: `${mdS(a0)} ${S.op} ${mdS(b0)}` }; } }),
  mdmix: mdTool({ n: '假分數⇄帶分數台', ic: '🔁', slots: 1, labs: ['要轉換的分數'], go: '▶ 開始轉換', tip: '假分數→帶分數：分子 ÷ 分母，商是整數部分，餘數是新的分子。帶分數→假分數：整數 × 分母 ＋ 分子。',
    extra(S) { const v = S.vals[0]; if (!v || MV.type(v) === 'mixed' || MV.D(v) > 24n || MV.N(v) > 72n) return ''; const n = Number(v.n), d = Number(v.d); let g = ''; for (let i = 0; i < n; i++) g += `<i class="mxp ${Math.floor(i / d) < Math.floor(n / d) ? 'w' : ''}"></i>${(i + 1) % d === 0 ? '<b class="mxsep"></b>' : ''}`; return `<div class="mxdots" title="每 ${d} 片合成 1 個">${g}</div>`; },
    run(S) { const v = S.vals[0], st = []; if (MV.type(v) === 'mixed') { const [w, p, d] = MV.parts(v); st.push(`${mdH(v)}：${w} 個整數，每個整數有 ${d} 個 ${mdH(mdK(1, d))}`); st.push(`${w} × ${d} ＋ ${p} ＝ ${MV.N(v)}`); const r = mdK(v.n, v.d, 'frac'); st.push(`＝ ${mdH(r)}`); return { steps: st, out: r, expr: `${mdS(v)} 化成假分數` }; }
      if (MV.N(v) < MV.D(v)) return { err: `${mdS(v)} 是真分數，不用化成帶分數` }; const [w, p, d] = MV.parts(v); st.push(`每 ${d} 個 ${mdH(mdK(1, d))} 合成 1 個整數：${v.n} ÷ ${d} ＝ ${w} … ${p}`); st.push(`商 ${w} 是整數部分，餘數 ${p} 是分子，分母 ${d} 不變`); const r = p ? MV.asMixed(mdK(v.n, v.d)) : mdK(w); st.push(`${mdH(v)} ＝ ${mdH(r)}`); return { steps: st, out: r, expr: `${mdS(v)} 化成帶分數` }; } }),
  mdsimp: mdTool({ n: '約分擴分台', ic: '✂️', slots: 1, labs: ['要約分／擴分的分數'], tip: '分子分母同時除以同一個數（約分）或同時乘以同一個數（擴分），分數的大小不變。一直約到分子分母只剩公因數 1，就是最簡分數。',
    extra(S) { const v = S.cur2 || S.vals[0]; if (!v) return ''; const isM = MV.type(v) === 'mixed', [w, p, d] = MV.parts(v), n = isM ? p : MV.N(v), dd = isM ? d : MV.D(v); return `<div class="mdnow">現在：${mdH(v)}${MV.isRed(isM ? mdK(p, d) : v) ? ' <em>✔ 已是最簡分數</em>' : ''}</div><div class="tbrow"><small>同除以</small>${[2, 3, 5, 7, 11].map(k => tbBtn('dv', k, '÷' + k, 'sm')).join('')}${tbBtn('dv', 'g', '÷最大公因數', 'sm')}<small>同乘以</small>${[2, 3, 5, 10].map(k => tbBtn('xm', k, '×' + k, 'sm')).join('')}</div>`; },
    go: '✔ 完成', run(S) { const v = S.cur2 || S.vals[0]; const st = (S.log || []).length ? S.log.slice() : [`${mdH(v)}`]; st.push(MV.isRed(MV.type(v) === 'mixed' ? mdK(MV.parts(v)[1], MV.parts(v)[2]) : v) ? `${mdH(v)} 是最簡分數` : `${mdH(v)}（還可以再約分）`); return { steps: st, out: v, expr: `${mdS(S.vals[0])} 約分／擴分` }; },
    act(S, a, v) { const cur = S.cur2 || S.vals[0]; if (!cur) { S.msg = '先放入一個分數'; return 'nosave'; } const isM = MV.type(cur) === 'mixed', [w, p, d] = MV.parts(cur), n = isM ? p : MV.N(cur), dd = isM ? d : MV.D(cur); S.log = S.log || [mdH(cur)];
      if (a === 'dv') { const k = v === 'g' ? MV.gcd(n, dd) : MV.B(v); if (k === 1n || n % k || dd % k) { S.msg = `${n} 和 ${dd} 不能同時被 ${k} 整除`; return 'nosave'; } const nn = n / k, nd = dd / k, r = isM ? MV.asMixed(mdK(w * nd + nn, nd)) : mdK(nn, nd, 'frac'); S.log.push(`分子分母同除以 ${k} → ${mdH(r)}`); S.cur2 = r; S.msg = ''; S.steps = null; S.out = null; return; }
      if (a === 'xm') { const k = MV.B(v), nn = n * k, nd = dd * k; if (nd > 100000n) return false; const r = isM ? MV.asMixed(mdK(w * nd + nn, nd)) : mdK(nn, nd, 'frac'); S.log.push(`分子分母同乘以 ${k} → ${mdH(r)}`); S.cur2 = r; S.msg = ''; S.steps = null; S.out = null; return; } return false; } }),
  mdlcd: mdTool({ n: '通分台', ic: '🟰', slots: 2, labs: ['第 1 個分數', '第 2 個分數'], go: '▶ 開始通分', tip: '找兩個分母的公倍數（最小公倍數最方便）當新分母，分子分母同乘以同一個數。通分後兩個分數都會存進暫存區。',
    run(S) { const [a0, b0] = S.vals, a = asImp(a0), b = asImp(b0), da = MV.D(a), db = MV.D(b), L = MV.lcm(da, db), st = [];
      if (da < 60n && db < 60n) { const ma = [], mb = []; for (let i = 1n; i <= 6n; i++) { ma.push(da * i); mb.push(db * i); } st.push(`${da} 的倍數：${ma.join('、')}…；${db} 的倍數：${mb.join('、')}…`); }
      st.push(`最小公倍數是 ${L}，用 ${L} 當共同分母`); const A = mdK(MV.N(a) * (L / da), L, 'frac'), B = mdK(MV.N(b) * (L / db), L, 'frac');
      st.push(`${mdH(a)} ＝ <span class="frac"><b>${a.n} × ${L / da}</b><i>${da} × ${L / da}</i></span> ＝ ${mdH(A)}`); st.push(`${mdH(b)} ＝ <span class="frac"><b>${b.n} × ${L / db}</b><i>${db} × ${L / db}</i></span> ＝ ${mdH(B)}`); st.push(`比大小：${mdH(A)} ${MV.cmp(A, B) > 0 ? '＞' : MV.cmp(A, B) < 0 ? '＜' : '＝'} ${mdH(B)}`);
      return { steps: st, out: [A, B], expr: `${mdS(a0)}、${mdS(b0)} 通分` }; } }),
  mddec: mdTool({ n: '小數⇄分數台', ic: '🔢', slots: 1, labs: ['要換算的數'], go: '▶ 開始換算', tip: '分數→小數：分子 ÷ 分母。小數→分數：看有幾位小數，就寫成分母是 10、100、1000 的分數，再約分。百分率 ＝ 分母是 100 的分數。',
    run(S) { const v = S.vals[0], t = MV.type(v), st = [];
      if (t === 'dec' || t === 'int' || t === 'pct') { const dp = t === 'dec' ? (v.dp || (MV.toDec(v).s.split('.')[1] || '').length) : 0, D10 = 10n ** BigInt(dp); const raw = t === 'pct' ? mdK(MV.N(MV.mul(v, mdK(100))), 100) : mdK(MV.N(v) * D10 / MV.D(v), D10); st.push(t === 'pct' ? `${mdS(v)} ＝ 分母是 100 的分數 ${mdH(raw)}` : `${mdS(v)} 有 ${dp} 位小數 → 寫成 ${mdH(raw)}`); const r = MV.red(raw); if (!MV.eq(r, raw) || r.n !== raw.n) st.push(`約分 → ${mdH(r)}`); return { steps: st, out: MV.type(r) === 'int' ? r : mdK(r.n, r.d, 'frac'), expr: `${mdS(v)} 化成分數` }; }
      const A = asImp(v), x = MV.toDec(A, 8); st.push(`分子 ÷ 分母：${A.n} ÷ ${A.d}`); if (x.exact) { st.push(`＝ ${x.s}`); const r = MV.red(A); return { steps: st, out: Object.assign(MV.mk(r.n, r.d), { form: MV.isInt(r) ? 'int' : 'dec' }), expr: `${mdS(v)} 化成小數` }; } st.push(`＝ ${x.s}…（除不盡，會一直循環）`); st.push('除不盡的分數，可以送到「狐狸魔法機」取概數'); return { steps: st, out: MV.parse(x.s.slice(0, x.s.indexOf('.') + 5)), expr: `${mdS(v)} ≈ 小數（取到第 4 位）` }; } }),
  mdgl: mdTool({ n: '公因數公倍數台', ic: '🪜', slots: 2, labs: ['第 1 個數', '第 2 個數'], go: '▶ 用短除法算', tip: '用短除法：兩個數同時除以共同的質因數，直到沒有共同的因數。左邊的數相乘是最大公因數；左邊和下面全部相乘是最小公倍數。',
    run(S) { let [x, y] = S.vals.map(MV.N); if (x <= 0n || y <= 0n) return { err: '請放兩個正整數' }; const st = [], L = []; for (let guard = 0; guard < 40; guard++) { let p = 0n; if ((x < y ? x : y) > 1000000n) return { err: '數字太大，請用短除法板自己試' }; for (let k = 2n; k <= (x < y ? x : y); k++) if (x % k === 0n && y % k === 0n) { p = k; break; } if (!p) break; L.push(p); st.push(`${p} ) ${x}　${y} → ${x / p}　${y / p}`); x /= p; y /= p; }
      const g = L.reduce((a, b) => a * b, 1n), l = g * x * y; st.push(L.length ? `沒有共同因數了。最大公因數 ＝ ${L.join(' × ')} ＝ ${g}` : '兩個數沒有 1 以外的公因數（互質），最大公因數是 1'); st.push(`最小公倍數 ＝ ${L.length ? L.join(' × ') + ' × ' : ''}${x} × ${y} ＝ ${l}`);
      return { steps: st, out: [mdK(g), mdK(l)], expr: `${S.vals.map(mdS).join('、')} 的最大公因數、最小公倍數` }; } })
});
Object.assign(TB_CAT, { fpair: 'num', mdcalc: 'num', mdadd: 'frac', mdmul: 'frac', mdmix: 'frac', mdsimp: 'frac', mdlcd: 'frac', mddec: 'frac', mdgl: 'num' });
Object.assign(TB_IC, {
  fpair: '<rect x="4" y="6" width="40" height="10" rx="3" fill="#ffe3a8" stroke="#b08a2a"/>' + [0, 1, 2, 3, 4, 5].map(i => `<rect x="${7 + i * 6}" y="8" width="4.5" height="6" fill="#f6a9c4"/>`).join('') + '<path d="M24 18v6M14 24h20M14 24v4M34 24v4" stroke="#8a6a4a" stroke-width="2"/><rect x="5" y="29" width="18" height="12" rx="3" fill="#fff" stroke="#c98b4e"/><rect x="25" y="29" width="18" height="12" rx="3" fill="#fff" stroke="#c98b4e"/>' + [0, 1, 2].map(i => `<rect x="${8 + i * 5}" y="32" width="3.5" height="6" fill="#8fc8ee"/><rect x="${28 + i * 5}" y="32" width="3.5" height="6" fill="#8fc8ee"/>`).join(''),
  mdcalc: '<rect x="8" y="4" width="32" height="40" rx="6" fill="#eaf3ff" stroke="#6a8ec8" stroke-width="2"/><rect x="12" y="8" width="24" height="9" rx="2" fill="#fff" stroke="#6a8ec8"/><text x="33" y="15.5" font-size="7" text-anchor="end" font-weight="900" fill="#3a5a90">15</text>' + [0, 1, 2].map(r => [0, 1, 2].map(c => `<rect x="${12 + c * 8.5}" y="${21 + r * 7.5}" width="6.5" height="5.5" rx="1.5" fill="${c === 2 ? '#f6a9c4' : '#fff'}" stroke="#9ab0d8" stroke-width=".8"/>`).join('')).join(''),
  mdadd: '<rect x="3" y="12" width="14" height="22" rx="4" fill="#fff" stroke="#c0567a" stroke-width="2"/><path d="M6 23h8" stroke="#5a4636" stroke-width="1.5"/><text x="10" y="21" font-size="8" text-anchor="middle" font-weight="900" fill="#5a4636">5</text><text x="10" y="31" font-size="8" text-anchor="middle" font-weight="900" fill="#5a4636">2</text><path d="M20 23h8M24 19v8" stroke="#e06a8a" stroke-width="2.5"/><rect x="31" y="12" width="14" height="22" rx="4" fill="#fff" stroke="#3a7ab0" stroke-width="2"/><path d="M34 23h8" stroke="#5a4636" stroke-width="1.5"/><text x="38" y="21" font-size="7" text-anchor="middle" font-weight="900" fill="#5a4636">10</text><text x="38" y="31" font-size="8" text-anchor="middle" font-weight="900" fill="#5a4636">2</text>',
  mdmul: '<rect x="3" y="12" width="14" height="22" rx="4" fill="#fff" stroke="#c0567a" stroke-width="2"/><path d="M6 23h8" stroke="#5a4636" stroke-width="1.5"/><path d="M20 19l8 8M28 19l-8 8" stroke="#e06a8a" stroke-width="2.5"/><rect x="31" y="12" width="14" height="22" rx="4" fill="#fff" stroke="#3a7ab0" stroke-width="2"/><path d="M34 23h8" stroke="#5a4636" stroke-width="1.5"/>',
  mdmix: '<circle cx="12" cy="24" r="9" fill="#f6a9c4" stroke="#c0567a"/><path d="M12 15v18M3 24h18" stroke="#fff"/><path d="M24 8a16 16 0 0 1 0 32" fill="none" stroke="#e0a830" stroke-width="2"/><path d="M21 12l3-4 3 4M27 36l-3 4-3-4" fill="none" stroke="#e0a830" stroke-width="2"/><circle cx="36" cy="24" r="8" fill="#ffd36b" stroke="#b08a2a"/><path d="M36 16v8h8" fill="#fff3c4" stroke="#b08a2a"/>',
  mdsimp: '<rect x="5" y="10" width="16" height="28" rx="4" fill="#fff" stroke="#c98b4e" stroke-width="2"/><path d="M8 24h10" stroke="#5a4636" stroke-width="1.5"/><text x="13" y="21" font-size="8" text-anchor="middle" font-weight="900" fill="#5a4636">6</text><text x="13" y="34" font-size="8" text-anchor="middle" font-weight="900" fill="#5a4636">8</text><path d="M24 24h6l-2-3M30 24l-2 3" stroke="#e06a8a" stroke-width="2" fill="none"/><rect x="31" y="10" width="14" height="28" rx="4" fill="#effae8" stroke="#5f8a4a" stroke-width="2"/><path d="M34 24h8" stroke="#3f6a35" stroke-width="1.5"/><text x="38" y="21" font-size="8" text-anchor="middle" font-weight="900" fill="#3f6a35">3</text><text x="38" y="34" font-size="8" text-anchor="middle" font-weight="900" fill="#3f6a35">4</text>',
  mdlcd: '<rect x="4" y="8" width="40" height="10" rx="2" fill="#fff" stroke="#c0567a"/><rect x="4" y="8" width="20" height="10" fill="#f6a9c4"/><path d="M14 8v10M24 8v10M34 8v10" stroke="#c0567a" stroke-width=".8"/><rect x="4" y="26" width="40" height="10" rx="2" fill="#fff" stroke="#3a7ab0"/><rect x="4" y="26" width="30" height="10" fill="#8fc8ee"/><path d="M14 26v10M24 26v10M34 26v10" stroke="#3a7ab0" stroke-width=".8"/><path d="M4 41h40" stroke="#e0a830" stroke-width="2" stroke-dasharray="3 2"/>',
  mddec: '<rect x="3" y="12" width="15" height="24" rx="4" fill="#fff" stroke="#c98b4e" stroke-width="2"/><path d="M6 24h9" stroke="#5a4636"/><text x="10.5" y="21" font-size="8" text-anchor="middle" font-weight="900" fill="#5a4636">1</text><text x="10.5" y="33" font-size="8" text-anchor="middle" font-weight="900" fill="#5a4636">4</text><path d="M20 20h7l-2-3M27 28h-7l2 3" stroke="#e06a8a" stroke-width="2" fill="none"/><rect x="29" y="16" width="17" height="16" rx="4" fill="#eaf3ff" stroke="#6a8ec8" stroke-width="2"/><text x="37.5" y="27.5" font-size="7" text-anchor="middle" font-weight="900" fill="#3a5a90">.25</text>',
  mdgl: '<path d="M14 6v36M14 17h28M14 29h28" stroke="#5a4636" stroke-width="2"/><text x="9" y="15" font-size="8" text-anchor="middle" font-weight="900" fill="#e06a8a">2</text><text x="9" y="27" font-size="8" text-anchor="middle" font-weight="900" fill="#e06a8a">3</text><text x="24" y="14" font-size="8" text-anchor="middle" font-weight="900" fill="#5a4636">12</text><text x="36" y="14" font-size="8" text-anchor="middle" font-weight="900" fill="#5a4636">18</text><text x="24" y="26" font-size="8" text-anchor="middle" font-weight="900" fill="#5a4636">6</text><text x="36" y="26" font-size="8" text-anchor="middle" font-weight="900" fill="#5a4636">9</text><text x="24" y="39" font-size="8" text-anchor="middle" font-weight="900" fill="#5a4636">2</text><text x="36" y="39" font-size="8" text-anchor="middle" font-weight="900" fill="#5a4636">3</text>'
});
{ const add = (gs, ks) => gs.forEach(g => { if (TB_GRADE[g]) ks.forEach(k => { if (!TB_GRADE[g].includes(k)) TB_GRADE[g].push(k); }); });
  add([2, 3, 4, 5, 6], ['fpair', 'mdcalc']); add([3, 4], ['unit']); add([3, 4, 5, 6], ['mdmix']); add([4, 5, 6], ['mdadd', 'mdsimp', 'mddec']); add([5, 6], ['mdlcd', 'mdmul', 'mdgl']); add([7, 8, 9], ['mdcalc']); }
TB_REL.fpair = ['share', 'array', 'mdcalc']; TB_REL.mdcalc = ['vboard', 'round']; TB_REL.mdadd = ['mdmix', 'mdsimp', 'mdlcd']; TB_REL.mdmix = ['mdsimp', 'fcake']; TB_REL.mdsimp = ['mdmix', 'mddec']; TB_REL.mdlcd = ['mdadd']; TB_REL.mdgl = ['mdlcd', 'sdiv'];
/* ================= 接到工具箱 ================= */
LV_OF.A.push('fpair'); LV_OF.C.push('mdmix', 'mdsimp', 'mdlcd', 'mdgl'); LV_OF.D.push('mdcalc', 'mdadd', 'mdmul', 'mddec'); Object.assign(CONCEPT, { fpair: 'factor_fill', mdcalc: 'mixed_ops', mdadd: 'faddsub', mdmul: 'fmul', mdmix: 'fconv', mdsimp: 'fsimp', mdlcd: 'faddsub', mddec: 'decconv', mdgl: 'gcd' });
/* 多空格算式題：不再套用和題目無關的配圖、角色台詞（例如「一份一份裝好」），改由逐空格工具帶領 */
{ const V0 = autoVis; autoVis = function (q, A) { if (mdSlotsC(q)) return; return V0(q, A); }; }
TB.slot = null; TB.slots = null; TB.md = null; TB.tier = {};
const tbSuggestPrev = tbSuggest;
tbSuggest = function (q, A, list) { const r = tbSuggestPrev(q, A, list); let T; try { T = mdTiers(q, A, list, r); } catch (e) { return r; } TB.tierQ = q; TB.tiers = T; return T.S; };
/* 推薦分頁：S 主要 → A 輔助 → B 延伸 → 📌 固定 → 🕘 最近（不相關的工具不顯示） */
tbRec = function () { const L = tbAllowed(), T = TB.tiers && TB.tierQ === TB.q ? TB.tiers : { S: TB.sug, A: [], B: [] }, out = [], tier = {}, add = (k, t) => { if (k && TOOLS[k] && (L.includes(k) || MD_TOOLS.includes(k)) && !out.includes(k)) { out.push(k); tier[k] = t; } };
  if (TBSET.mode === 'custom' && (TBSET.custom[(TB.A || {}).grade] || []).length) return L.slice(0, 8);
  add(T.S, 'S'); T.A.forEach(k => add(k, 'A')); T.B.forEach(k => add(k, 'B'));   /* 推薦只放和這一題相關的；固定、最近用過的放在「全部」分頁最前面 */ if (!out.length) add('scratch', 'A'); TB.tier = tier; return out; };
const mdRecent = () => { try { return JSON.parse(localStorage.getItem('mf_tbrecent') || '[]'); } catch (e) { return []; } };
const TIER_ZH = { S: '主要', A: '輔助', B: '延伸', P: '📌', R: '最近' };
/* 換玩法只放和這一題真的相關的玩法 */
{ const QA0 = qAnalyze; qAnalyze = function (q, A) { const d = QA0(q, A); try { const T = TB.tiers && TB.tierQ === q ? TB.tiers : mdTiers(q, A, tbAllowed(), TB.sug), ok = [T.S].concat(T.A).filter(Boolean); d.preferredGames = ok.filter(k => TOOLS[k] && k !== 'scratch').slice(0, 4); d.concepts = T.cs; d.concept = T.cs[0] || d.concept; d.tiers = { S: T.S, A: T.A, B: T.B }; const sl = mdSlotsC(q); if (sl) d.slots = sl.map(s => ({ blank: s.mark, relation: s.whole + ' = ' + s.expr, solve: s.how })); } catch (e) { } return d; }; }
{ const Z = CONCEPT_ZH; Object.keys(MD_CZH).forEach(k => { if (!Z[k]) Z[k] = MD_CZH[k]; }); }
/* tbBox：建立暫存區、找出每個空格的數學關係，第一格自動載入對應工具 */
{ const B1 = tbBox; tbBox = function (q, A) { TB.slots = null; TB.slot = null; TB.slotS = {}; TB.qry = ''; TB.md = null; let h = B1(q, A); if (!h || !TB.q) return h; TB.md = mdRestore(q);
    if (!TB.plain) return h; const sl = mdSlotsC(q); if (sl && sl.length && TBSET.auto !== 0) { TB.slots = sl; TB.slot = null; mdSlotGo(sl[0].j, true); TB.sug = TB.k; h = `<div class="tbx" id="tbx"><div class="tbbody" id="tbbody">${tbInner()}</div></div>`; setTimeout(() => { const el = document.getElementById('a' + sl[0].j); if (el && el.closest('.fld')) el.closest('.fld').classList.add('mdcur'); }, 0); }
    else h = `<div class="tbx ${TB.plain ? '' : 'tbquiet'} ${TB.k ? 'hasK' : ''}" id="tbx"><div class="tbbody" id="tbbody">${tbInner()}</div></div>`;
    return h; };
  const I1 = tbInner; tbInner = function () { const h = I1(); if (!TB.q || (typeof MX_ON !== 'undefined' && MX_ON)) return h;
    if (!TB.k) {
      const mine = TB.md && TB.md.items.some(it => it.src !== '原始題目' && !it.stale);
      return `<div class="tbempty tbmin">${tbIcon('vboard').replace('tbic', 'tbic sm')}<span>${tbMob() ? '點下面的 🎒 背包' : '點右邊工具箱的教具'}，就能在這裡動手操作</span></div>${mine ? `<div id="mdtrayw">${mdTrayHtml()}</div>` : ''}`;
    }
    const pin = TB.k ? `<button class="tbb sm mdpin ${(TBSET.pins || []).includes(TB.k) ? 'on' : ''}" data-ta="x:pin" data-tv="${TB.k}" title="固定成常用工具">📌</button>` : '';
    const h2 = pin ? h.replace('<span class="grow"></span>', '<span class="grow"></span>' + pin) : h; return `<div id="mdslotw">${mdSlotsHtml()}</div>${h2}<div id="mdresw">${mdResultHtml()}</div><div id="mdtrayw">${mdTrayHtml()}</div>`; };
  const R1 = tbRender; tbRender = function (fast) { R1(fast); if (TB.q && document.getElementById('mdtrayw')) mdRefresh(); if (TB.k && MD_TOOLS.includes(TB.k)) mdInBind(); };
  const O1 = tbOpen; tbOpen = function (k, silent) { O1(k, silent); try { const r = mdRecent().filter(x => x !== k); r.unshift(k); localStorage.setItem('mf_tbrecent', JSON.stringify(r.slice(0, 6))); } catch (e) { } };
  const BD1 = tbBind; tbBind = function () { BD1(); mdDragBind(); mdInBind(); };
  const A1 = tbAct; tbAct = function (a, v) { if (typeof a !== 'string' || !a.startsWith('x:')) { const r = A1(a, v); if (TB.md && a !== 'slot') mdSave(); return r; }
    const md = TB.md, it = mdItem(v), cmd = a.slice(2); sfx('tap');
    if (cmd === 'sel') { const el = document.querySelector(`#tbx [data-mdid="${v}"]`); if (el && el._moved) return; if (!md) return; md.sel = md.sel === v ? null : v; if (md.sel && TB.k && MD_TOOLS.includes(TB.k) && it && MD_IO[TB.k].acc.includes(MV.type(it.v)) && !it.stale) { mdLoad(TB.k, it.v, TB.S.cur); return; } if (md.sel && it && !it.stale && mxToolOk(it.v) && !(TB.k && MD_IO[TB.k] && MD_IO[TB.k].acc.includes(MV.type(it.v)))) { mxLoadTo(it.v, MX.S && MX.S.cur != null ? MX.S.cur : undefined); return mdRefresh(); } return mdRefresh(); }
    if (cmd === 'putmx') { if (it) mxLoadTo(it.v, MX.S && MX.S.cur != null ? MX.S.cur : undefined); return; }
    if (cmd === 'put') { if (it) mdLoad(TB.k, it.v); return; } if (cmd === 'impsel') { if (it) mdImportDlg(it.v, null); return; } if (cmd === 'fill') { if (it) mdFill(it.v, null, it.stale); return mdRefresh(); }
    if (cmd === 'copysel') { if (it) mdCopy(it.v); return; } if (cmd === 'del') { mdDel(v); return mdRefresh(); }
    if (cmd === 'manual') {
      const input = document.getElementById('mdManual');
      const values = input ? input.value.split(/[、;；]/).map(value => MV.parse(value)) : [];
      if (!values.length || values.some(value => !value)) return toast('請輸入整數、小數、分數或百分率，多個答案可用「、」隔開');
      mdSaveResult({ vals: values, expr: '自行輸入' }, 'manual');
      input.value = '';
      return mdRefresh();
    }
    if (cmd === 'save') {
      const ids = mdSaveResult();
      if (!ids) return toast(TB.k === 'vboard' ?
        (TB.S.op === '÷' ? '請先在直式最上面一列填好商' : '請先在直式最下面一列填好結果') : '請先完成工具上的計算');
      if (MX_ON) { setTimeout(mdRefresh, 0); return; }
      return mdRefresh();
    }
    if (cmd === 'imp') { const r = mdResult(); if (!r) return; mdSaveResult(); mdRefresh(); mdImportDlg(r.vals[r.vals.length - 1], TB.k); return; }
    if (cmd === 'fillr') { const r = mdResult(); if (r) mdFill(r.vals[0], TB.S && TB.S.slotJ != null ? TB.S.slotJ : null); return mdRefresh(); } if (cmd === 'copy') { const r = mdResult(); if (r) mdCopy(r.vals[0]); return; }
    if (cmd === 'fillall') { const r = mdResult(), q = TB.q; if (!r) return; mdSaveResult(); const n = q && q.kind === 'multi' ? (q.fields || []).length : 0;
      if (!n) { toast('💾 已記錄；這一題不是分格填寫的，可以用暫存區的質因數接著算'); return mdRefresh(); }
      r.vals.forEach((v, i) => { if (i < n) mdFill(v, i); }); toast(r.vals.length > n ? '📝 已填入前面的格子，質因數比答案格多，檢查一下' : r.vals.length < n ? '📝 已填入，後面還有空格，檢查是否漏了質因數' : '📝 已記錄並依序填入答案格，檢查一下再確認'); return mdRefresh(); }
    if (cmd === 'hist') return mdHistDlg(); if (cmd === 'slot') return mdSlotGo(+v);
    if (cmd === 'pin') { const was = (TBSET.pins || []).includes(v), P = TBSET.pins = (TBSET.pins || []).filter(k => k !== v); if (!was) P.unshift(v); tbSaveSet(); toast(P.includes(v) ? '📌 已固定成常用工具' : '已取消固定'); tbRender(); return tbDock(); } };
  /* 工具定位板：分級標籤、搜尋 */
  const AL0 = tbAllowed; tbAllowed = function () { const L = AL0().slice(); MD_TOOLS.forEach(k => { const g = (TB.A || {}).grade || 4; if (TB_GRADE[g] && TB_GRADE[g].includes(k) && !L.includes(k)) L.push(k); }); if (TB.tab === 'all' && TB.qry) return L.filter(k => (TOOLS[k].n + k + (MD_CZH[TB_CAT[k]] || '')).includes(TB.qry)); return L; };
  const D1 = tbDock; tbDock = function (first) { D1(first); const d = document.getElementById('tbdock'); if (!d) return; if (TB.tab === 'rec') d.querySelectorAll('.tbcard2[data-v]').forEach(c => { const t = TB.tier[c.dataset.v]; if (t) c.insertAdjacentHTML('beforeend', `<em class="tier t${t}">${TIER_ZH[t]}</em>`); });
    if (TB.tab === 'all') { const cats = d.querySelector('.tbcats') || d.querySelector('.tbgrid2'); if (cats && !d.querySelector('.tbsearch')) { cats.insertAdjacentHTML('beforebegin', `<input class="tbsearch" placeholder="🔍 搜尋工具（例如：約分、分數、因數）" value="${(TB.qry || '').replace(/"/g, '')}">`); const s = d.querySelector('.tbsearch'); s.addEventListener('click', e => e.stopPropagation()); const go = () => { TB.qry = s.value.trim(); TB.pg = 0; const pos = s.selectionStart; tbDock(); const s2 = document.querySelector('#tbdock .tbsearch'); if (s2) { s2.focus(); try { s2.setSelectionRange(pos, pos); } catch (e) { } } }; s.addEventListener('input', e => { if (e.isComposing || s._ime) return; go(); }); s.addEventListener('compositionstart', () => { s._ime = 1; }); s.addEventListener('compositionend', () => { s._ime = 0; go(); }); } } };
  const DC = tbDockClick; tbDockClick = function (e) { const b = e.target.closest('[data-dk]'); if (b && b.dataset.dk === 'tab') TB.qry = ''; return DC(e); };
}
/* 答對後清掉這一題的暫存（答錯保留，重新整理也能接著算） */
if (typeof finishQ === 'function') { const F0 = finishQ; finishQ = function (ok, ...r) { if (ok) mdClear(); return F0(ok, ...r); }; }
/* ================= 📋 題目與工具適配檢查報告（教師） ================= */
function mdAudit() {
  const rows = [], old = CUR; let tot = 0, fixed = 0, slotN = 0, slotBad = 0;
  try { Object.values(BANK_BY).filter(b => !b.game).forEach(b => { let A, qs; try { A = areaOf(b.id); qs = A.gen(); } catch (e) { return; } const list = (TB_GRADE[A.grade] || TB_GRADE[4]).concat(MD_TOOLS); CUR = { id: b.id, A };
    qs.forEach(q => { if (KINDS[q.kind] || !['num', 'multi', 'choice', 'tap'].includes(q.kind)) return; tot++; let raw = null; try { raw = tbSuggestPrev(q, A, list); } catch (e) { } let T; try { T = mdTiers(q, A, list, raw); } catch (e) { return; } const sl = mdSlotsC(q), issues = [];
      const nf = q.kind === 'multi' && !q.frac && !q.mixed ? (q.fields || []).length : 0; if (sl) slotN++;
      if (T.cs.length && raw && !T.rel.includes(raw) && !MD_PARSED.includes(raw)) issues.push(`原本套用「${mdToolName(raw)}」和題目概念（${T.cs.map(c => MD_CZH[c]).join('、')}）不符`);
      if (nf >= 2 && /[①-⑩]|（\s*）|□/.test(q.text || '') && !sl && /[＝=]/.test(q.text || '')) { issues.push(`${nf} 個空格沒有連動到算式`); slotBad++; }
      if (!issues.length) return; const ok = !!T.S && (T.rel.includes(T.S) || (sl && T.S === 'fpair')), status = issues.some(s => s.includes('沒有連動')) ? '需老師確認' : ok ? '已自動修正' : '需老師確認'; if (status === '已自動修正') fixed++;
      rows.push({ id: b.id, unit: b.group || '', title: b.title || '', src: q.src || '', q: (q.text || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 70), bad: raw ? mdToolName(raw) : '（無）', sug: T.S ? mdToolName(T.S) : '（一般作答）', alt: T.A.map(mdToolName).join('、'), issue: issues.join('；'), status }); }); }); } finally { CUR = old; }
  return { rows, tot, fixed, slotN, slotBad };
}
function mdAuditDlg() { toast('🔍 逐題檢查中…'); setTimeout(() => { const R = mdAudit(); let f = 'all';
  const draw = () => { const L = R.rows.filter(r => f === 'all' || r.status === f); document.getElementById('mdaud').innerHTML = `<table class="mdaud"><thead><tr><th>關卡／題號</th><th>題目</th><th>原本工具</th><th>問題</th><th>建議工具（主要／輔助）</th><th>狀態</th></tr></thead><tbody>${L.slice(0, 400).map(r => `<tr><td><b>${r.unit}</b><br><small>${r.title} ${r.src}</small></td><td>${r.q}</td><td>${r.bad}</td><td>${r.issue}</td><td><b>${r.sug}</b>${r.alt ? `<br><small>${r.alt}</small>` : ''}</td><td class="${r.status === '已自動修正' ? 'ok' : 'warn'}">${r.status}</td></tr>`).join('')}</tbody></table>${L.length > 400 ? `<p>（只顯示前 400 筆，共 ${L.length} 筆）</p>` : ''}`; };
  modal(`<h2>📋 題目與工具適配檢查報告</h2><p class="tbnote">逐題分析題目文字、算式、空格與答案格式（不看單元名稱）。共檢查 <b>${R.tot}</b> 題；有 <b>${R.slotN}</b> 題多空格已逐格連動；發現 <b>${R.rows.length}</b> 題原本的工具不相關，其中 <b>${R.fixed}</b> 題已自動改成正確工具。</p>
    <div class="tbrow"><button class="btn sm" data-af="all">全部（${R.rows.length}）</button><button class="btn sm" data-af="已自動修正">已自動修正（${R.fixed}）</button><button class="btn sm" data-af="需老師確認">需老師確認（${R.rows.length - R.fixed}）</button><button class="btn sm" id="mdaudcp">📋 複製報告</button></div><div id="mdaud" class="mdaudw"></div>`, 'mdauddlg');
  draw(); document.querySelectorAll('#mbox [data-af]').forEach(b => b.onclick = () => { f = b.dataset.af; draw(); });
  const cp = document.getElementById('mdaudcp'); if (cp) cp.onclick = () => { const s = ['關卡\t題號\t題目\t原本工具\t問題\t建議工具\t狀態'].concat(R.rows.map(r => [r.unit + ' ' + r.title, r.src, r.q, r.bad, r.issue, r.sug + (r.alt ? '（' + r.alt + '）' : ''), r.status].join('\t'))).join('\n'); try { navigator.clipboard.writeText(s).then(() => toast('📋 已複製，可貼到試算表'), () => toast('瀏覽器不允許複製')); } catch (e) { toast('瀏覽器不允許複製'); } }; }, 30); }
{ const S2 = tbSettings; tbSettings = function () { S2(); if (!tbTeach) return; const box = document.getElementById('mbox'); if (!box) return; const d = document.createElement('div'); d.innerHTML = `<h3>📋 題目與工具適配</h3><p class="tbnote">每一題都依題目本身決定工具：S 主要工具自動打開、A 輔助工具放在換玩法、B 延伸工具放在工具定位板，不相關的工具不顯示。</p><div class="tbrow"><button class="btn sm" id="mdaudgo">📋 題目與工具適配檢查報告</button></div>`; box.appendChild(d); d.querySelector('#mdaudgo').onclick = mdAuditDlg; }; }

/* ================= 🧰 國小數學工具完整清單（179 項）：共用引擎＋工具管理板 =================
 * 179 項工具不是 179 套程式：每一項都對應到一個共用引擎（舊工具或這裡的新引擎），有的引擎有多種模式。
 * 新引擎都接上共用暫存區（讀題目數字、匯入／匯出、計算結果、復原）。 */
const t9N = q => tbNums(q || {}), t9I = q => tbInts(q || {});
const t9Pl = ['千兆', '百兆', '十兆', '兆', '千億', '百億', '十億', '億', '千萬', '百萬', '十萬', '萬', '千', '百', '十', '個'];
const t9Dec = ['十分位', '百分位', '千分位'];
const t9Set = (S, a, k, lo, hi, v) => { const n = tbClamp(S[k] + v, lo, hi); if (n === S[k]) return false; S[k] = n; };
const t9Coin = v => typeof P1 !== 'undefined' && P1.coin ? P1.coin(v) : `<i class="t9coin">${v}</i>`;
const t9Dot = (n, em = '🌰', cap = 60) => n <= cap ? `<span class="t9dots">${Array.from({ length: n }, () => `<i>${em}</i>`).join('')}</span>` : `<span class="t9dots big"><i>${em}</i>× <b>${n}</b></span>`;
Object.assign(TOOLS, {
  /* 位值表（含大數、小數、數字拆解） */
  pvt: { n: '位值表', ic: '🔢', tip: '每一格是一個位值。按 ＋／－ 改變那一位的數字；「×10」「÷10」會讓每個數字往左或往右移一位。下方會寫出數字的拆解（幾個千、幾個百…）。',
    init(q) { const t = (q.text || '').replace(/<[^>]+>/g, ' ').replace(/,/g, ''), m = t.match(/\d+(?:\.\d+)?/g) || ['0'], s = m.sort((a, b) => b.length - a.length)[0]; return TOOLS.pvt._mk(s); },
    _mk(s) { s = String(s).replace(/^0+(?=\d)/, ''); const [ip, dp = ''] = s.split('.'), D = Array(16 + 3).fill(0); ip.split('').reverse().forEach((c, i) => { if (i < 16) D[15 - i] = +c; }); dp.split('').forEach((c, i) => { if (i < 3) D[16 + i] = +c; }); return { D, dec: dp.length > 0 }; },
    _str(S) { const ip = S.D.slice(0, 16).join('').replace(/^0+(?=\d)/, ''), dp = S.D.slice(16).join('').replace(/0+$/, ''); return ip + (dp ? '.' + dp : ''); },
    html(S) { const hi = Math.min(...[S.D.slice(0, 16).findIndex(x => x), 12].filter(x => x >= 0)), from = Math.min(hi, 12), cols = [];
      for (let i = from; i < 16; i++) cols.push([i, t9Pl[i]]); if (S.dec) t9Dec.forEach((n, j) => cols.push([16 + j, n]));
      return `<div class="tbscroll"><table class="t9pv"><tr>${cols.map(([i, n]) => `<th class="${i >= 16 ? 'd' : (15 - i) % 4 === 3 ? 'g' : ''}">${n}</th>${i === 15 && S.dec ? '<th class="pt"></th>' : ''}`).join('')}</tr>
        <tr>${cols.map(([i]) => `<td>${tbBtn('up', i, '＋', 'sm')}</td>${i === 15 && S.dec ? '<td></td>' : ''}`).join('')}</tr><tr class="dg">${cols.map(([i]) => `<td><b>${S.D[i]}</b></td>${i === 15 && S.dec ? '<td class="pt">．</td>' : ''}`).join('')}</tr>
        <tr>${cols.map(([i]) => `<td>${tbBtn('dn', i, '－', 'sm')}</td>${i === 15 && S.dec ? '<td></td>' : ''}`).join('')}</tr></table></div>
        <div class="tbrow">${tbBtn('x10', 0, '×10（往左一位）', 'sm')}${tbBtn('d10', 0, '÷10（往右一位）', 'sm')}${tbBtn('dec', 0, S.dec ? '收起小數位' : '顯示小數位', 'sm')}${tbBtn('clr', 0, '全部歸零', 'sm')}</div>`; },
    read(S) { const parts = []; S.D.forEach((d, i) => { if (d) parts.push(`${d} 個${i < 16 ? (t9Pl[i] === '個' ? '一' : t9Pl[i]) : t9Dec[i - 16].replace('位', '')}`); }); return `${parts.join(' ＋ ') || '0'} ＝ <b>${TOOLS.pvt._str(S)}</b>`; },
    act(S, a, v) { if (a === 'up' || a === 'dn') { const n = S.D[v] + (a === 'up' ? 1 : -1); if (n < 0 || n > 9) return false; S.D[v] = n; return; }
      if (a === 'x10') { if (S.D[0]) return false; S.D = S.D.slice(1).concat(0); return; } if (a === 'd10') { S.D = [0].concat(S.D.slice(0, -1)); if (S.D[16]) S.dec = true; return; }
      if (a === 'dec') { S.dec = !S.dec; if (!S.dec) S.D.fill(0, 16); return; } if (a === 'clr') { S.D.fill(0); return; } return false; } },
  /* 數字大小比較板＋數字排序板 */
  cmpb: { n: '比較排序板', ic: '⚖️', tip: '比較：先看整數部分的位數，再從最高位一位一位比（小數要對齊小數點，分數先通分）。排序：依序點數字排出大小，再按確認。',
    init(q) { const v = mdSeeds(q).filter(x => MV.type(x) !== 'pct').slice(0, 6); const it = (v.length >= 2 ? v : [MV.mk(305), MV.mk(298)]).map(x => JSON.stringify(x)); return { it, mode: it.length > 2 ? 'sort' : 'cmp', pick: '', ord: [], dir: 'desc', ok: null }; },
    html(S) { const V = S.it.map(x => JSON.parse(x)), md = tbBtn('mode', 'cmp', '比大小', S.mode === 'cmp' ? 'on sm' : 'sm') + tbBtn('mode', 'sort', '排順序', S.mode === 'sort' ? 'on sm' : 'sm');
      if (S.mode === 'cmp') { const [A, B] = V, al = [A, B].every(x => ['int', 'dec'].includes(MV.type(x))); let mid = '';
        if (al) { const sa = MV.str(A).split('.'), sb = MV.str(B).split('.'), L = Math.max(sa[0].length, sb[0].length), R = Math.max((sa[1] || '').length, (sb[1] || '').length), pad = p => p[0].padStart(L, ' ') + (R ? '.' + (p[1] || '').padEnd(R, '0') : ''); mid = `<pre class="t9al">${pad(sa)}\n${pad(sb)}</pre><small>對齊位數（小數點對齊），從最左邊一位開始比</small>`; }
        else { const L = MV.lcm(MV.D(MV.asFrac(A)), MV.D(MV.asFrac(B))), ca = MV.mk(MV.N(A) * (L / MV.D(A)), L), cb = MV.mk(MV.N(B) * (L / MV.D(B)), L); mid = `<div class="t9al2">通分成分母 ${L}：${MV.html(ca)} 和 ${MV.html(cb)}，比分子</div>`; }
        return `<div class="tbrow">${md}</div><div class="t9cmp"><b>${MV.html(A)}</b><span class="t9q">${S.pick || '○'}</span><b>${MV.html(B)}</b></div>${mid}<div class="tbrow">${['＞', '＜', '＝'].map(c => tbBtn('pick', c, c, S.pick === c ? 'on' : '')).join('')}</div>${S.ok != null ? `<div class="${S.ok ? 'ckwin' : 'ckmsg'}">${S.ok ? '✔ 對了！' : '再比一次：從最高位比起'}</div>` : ''}`; }
      return `<div class="tbrow">${md}${tbBtn('dir', 0, S.dir === 'desc' ? '由大到小' : '由小到大', 'sm')}${tbBtn('undo1', 0, '↩ 退一個', 'sm')}</div><div class="t9sort">${V.map((x, i) => `<button class="t9chip ${S.ord.includes(i) ? 'used' : ''}" data-ta="add" data-tv="${i}">${MV.html(x)}</button>`).join('')}</div>
        <div class="t9line">${S.ord.map(i => `<b>${MV.html(V[i])}</b>`).join(`<i>${S.dir === 'desc' ? '＞' : '＜'}</i>`) || '<small>依序點上面的數</small>'}</div>${S.ok != null ? `<div class="${S.ok ? 'ckwin' : 'ckmsg'}">${S.ok ? '✔ 排對了！' : '有幾個順序不對，退回去再想想'}</div>` : ''}`; },
    read(S) { const V = S.it.map(x => JSON.parse(x)); if (S.mode === 'cmp') return `${MV.html(V[0])} ${S.ok ? `<b>${S.pick}</b>` : '○'} ${MV.html(V[1])}`; return S.ok ? `排好了：<b>${S.ord.map(i => MV.str(V[i])).join(S.dir === 'desc' ? ' ＞ ' : ' ＜ ')}</b>` : `已排 ${S.ord.length} / ${V.length} 個`; },
    act(S, a, v) { const V = S.it.map(x => JSON.parse(x));
      if (a === 'mode') { if (S.mode === v) return false; S.mode = v; S.ok = null; S.pick = ''; S.ord = []; return; } if (a === 'dir') { S.dir = S.dir === 'desc' ? 'asc' : 'desc'; S.ord = []; S.ok = null; return; }
      if (a === 'pick') { S.pick = v; const c = MV.cmp(V[0], V[1]); S.ok = (c > 0 && v === '＞') || (c < 0 && v === '＜') || (c === 0 && v === '＝'); return; }
      if (a === 'add') { if (S.ord.includes(+v)) return false; S.ord.push(+v); if (S.ord.length === V.length) { const ok = S.ord.every((i, k) => k === 0 || (S.dir === 'desc' ? MV.cmp(V[S.ord[k - 1]], V[i]) >= 0 : MV.cmp(V[S.ord[k - 1]], V[i]) <= 0)); S.ok = ok; } return; }
      if (a === 'undo1') { if (!S.ord.length) return false; S.ord.pop(); S.ok = null; return; } return false; } },
  /* 跳躍數線（加減法數線、乘法數線、倍數跳躍、小數數線） */
  jline: { n: '跳躍數線', ic: '🐸', tip: '設定起點和每次跳幾格，按「往右跳」或「往左跳」。乘法就是從 0 開始一直跳一樣的距離；小數數線可以把每一格換成 0.1 或 0.01。',
    init(q) { const t = (q.text || '').replace(/<[^>]+>/g, ' '), ns = t9N(q), dec = ns.some(x => !Number.isInteger(x)); let st = 0, k = 1; if (/×|倍|乘/.test(t) && ns.length) { k = ns.find(x => x > 0) || 1; } else if (ns.length >= 2) { st = ns[0]; k = ns[1]; } else if (ns.length) k = ns[0];
      if (dec) { st = ns[0] || 0; k = 0.1; } return { st: String(st), k: String(k), pos: String(st), js: [] }; },
    _v: x => MV.parse(String(x)),
    html(S) { const st = +S.st, k = +S.k, p = +S.pos, all = [st, p].concat(S.js.map(Number)), lo0 = Math.min(...all), hi0 = Math.max(...all, st + k * 10), unit = k >= 1 ? Math.max(1, Math.round(k)) : k, n = Math.min(40, Math.ceil((hi0 - lo0) / unit) + 2), lo = Math.floor(lo0 / unit) * unit, U = Math.max(16, Math.min(46, 620 / n)), W = n * U + 60, X = v => 30 + (v - lo) / unit * U, Y = 100, dp = String(unit).split('.')[1] ? String(unit).split('.')[1].length : 0;
      let g = `<svg viewBox="0 0 ${W} 140" width="${W}" height="140"><path d="M14 ${Y}H${W - 10}" stroke="#8b6a4f" stroke-width="3"/>`; for (let i = 0; i <= n; i++) { const v = lo + i * unit, big = Math.abs(v / (unit * 5) - Math.round(v / (unit * 5))) < 1e-9; g += `<path d="M${X(v)} ${Y - (big ? 10 : 6)}V${Y + (big ? 10 : 6)}" stroke="#8b6a4f" stroke-width="${big ? 2.2 : 1.3}"/>${big || n <= 20 ? `<text x="${X(v)}" y="${Y + 26}" font-size="12" text-anchor="middle" fill="#6b4a33" font-weight="800">${(+v.toFixed(dp + 2))}</text>` : ''}`; }
      let prev = st; S.js.forEach(j => { const a = X(prev), b = X(+j), h = Math.min(56, 12 + Math.abs(b - a) * .35); g += `<path d="M${a} ${Y - 6}Q${(a + b) / 2} ${Y - 6 - h * 1.6} ${b} ${Y - 6}" fill="none" stroke="${+j >= prev ? '#e88aa8' : '#7cb7e0'}" stroke-width="3"/><circle cx="${b}" cy="${Y}" r="4" fill="#e06a8a"/>`; prev = +j; });
      g += `<text x="${X(p)}" y="${Y - 10}" font-size="26" text-anchor="middle">🐸</text></svg>`;
      return `<div class="tbrow">${tbStep('st', S.st, '起點')}${tbStep('k', S.k, '每次跳')}${tbBtn('kd', '1', '1', 'sm')}${tbBtn('kd', '0.1', '0.1', 'sm')}${tbBtn('kd', '0.01', '0.01', 'sm')}</div><div class="tbscroll" id="t9jl">${g}</div><div class="tbrow">${tbBtn('j', -1, '⬅ 往左跳')}${tbBtn('j', 1, '往右跳 ➡')}${tbBtn('back', 0, '回到起點', 'sm')}</div>`; },
    read(S) { const n = S.js.length; return `從 ${S.st} 開始，每次跳 ${S.k}，跳了 ${n} 次 → 停在 <b>${S.pos}</b>`; },
    act(S, a, v) { const k = MV.parse(S.k);
      if (a === 'st') { if (S.js.length) S.js = []; const n = MV.add(MV.parse(S.st), MV.mul(MV.mk(v), MV.parse(+S.k >= 1 ? '1' : S.k))); if (MV.N(n) < 0n) return false; S.st = MV.str(MV.red(Object.assign(n, { form: 'dec' }))).replace(/\.0+$/, ''); S.pos = S.st; return; }
      if (a === 'k') { const step = +S.k >= 1 ? MV.mk(1) : MV.parse(S.k), n = MV.add(k, MV.mul(MV.mk(v), step)); if (MV.N(n) <= 0n) return false; S.k = MV.toDec(n).s; S.js = []; S.pos = S.st; return; }
      if (a === 'kd') { S.k = String(v); S.js = []; S.pos = S.st; return; }
      if (a === 'j') { const n = v > 0 ? MV.add(MV.parse(S.pos), k) : MV.sub(MV.parse(S.pos), k); if (MV.N(n) < 0n || S.js.length > 40) return false; S.pos = MV.toDec(n).s; S.js.push(S.pos); return; }
      if (a === 'back') { if (!S.js.length) return false; S.js = []; S.pos = S.st; return; } return false; },
    after() { const w = document.getElementById('t9jl'); if (w) { const f = w.querySelector('text[font-size="26"]'); if (f) w.scrollLeft = +f.getAttribute('x') - w.clientWidth / 2; } } },
  /* 九九乘法板 */
  times99: { n: '九九乘法板', ic: '✖️', tip: '點一格，就會亮出那一列和那一行，看看兩個數相乘是多少。也可以觀察：同一列每次都多一樣多。',
    init(q) { const ns = t9I(q).filter(x => x >= 1 && x <= 9); return { r: 0, c: 0, seen: [], qr: ns[0] || 0, qc: ns[1] || 0 }; },
    html(S) { let g = '<table class="t9tt"><tr><th>×</th>' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(c => `<th class="${c === S.c ? 'on' : c === S.qc ? 'qq' : ''}">${c}</th>`).join('') + '</tr>';
      for (let r = 1; r <= 9; r++) g += `<tr><th class="${r === S.r ? 'on' : r === S.qr ? 'qq' : ''}">${r}</th>${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(c => `<td class="${r === S.r && c === S.c ? 'hit' : r === S.r || c === S.c ? 'ln' : ''}" data-ta="cell" data-tv="${r}_${c}">${S.seen.includes(r * 10 + c) || (r === S.r && c === S.c) ? r * c : ''}</td>`).join('')}</tr>`;
      return `<div class="tbscroll">${g}</table></div><div class="tbrow">${tbBtn('hide', 0, '全部蓋起來', 'sm')}</div>`; },
    read: S => S.r && S.c ? `${S.r} × ${S.c} ＝ <b>${S.r * S.c}</b>` : '點一格看看',
    act(S, a, v) { if (a === 'cell') { const [r, c] = String(v).split('_').map(Number); S.r = r; S.c = c; if (!S.seen.includes(r * 10 + c)) S.seen.push(r * 10 + c); return; } if (a === 'hide') { S.seen = []; return; } return false; } },
  /* 乘法面積模型 */
  areamul: { n: '乘法面積模型', ic: '🟩', tip: '把兩個數拆成整十、整百和個位，切成幾塊長方形。點每一塊算出部分積，最後全部加起來。',
    init(q) { const ns = t9I(q).filter(x => x >= 2 && x <= 9999); return { a: ns[0] || 23, b: ns[1] || 14, op: [] }; },
    _sp: n => String(n).split('').map((d, i, s) => +d * 10 ** (s.length - 1 - i)).filter(Boolean),
    html(S) { const A = TOOLS.areamul._sp(S.a), B = TOOLS.areamul._sp(S.b), W = 420, H = 240, sw = A.map(x => Math.max(40, W * x / S.a)), sh = B.map(x => Math.max(36, H * x / S.b)), tw = sw.reduce((a, b) => a + b), th = sh.reduce((a, b) => a + b); let g = `<svg viewBox="0 0 ${tw + 60} ${th + 40}" width="${tw + 60}" height="${th + 40}">`; let y = 30;
      B.forEach((b, j) => { let x = 50; A.forEach((a, i) => { const k = i * 10 + j, on = S.op.includes(k); g += `<g data-ta="cell" data-tv="${k}" style="cursor:pointer"><rect x="${x}" y="${y}" width="${sw[i]}" height="${sh[j]}" fill="${on ? ['#f9c6da', '#bfe0f7', '#ffe3a8', '#d9f3cc'][(i + j) % 4] : '#fffaf2'}" stroke="#8a6a4a" stroke-width="2"/><text x="${x + sw[i] / 2}" y="${y + sh[j] / 2 + 5}" text-anchor="middle" font-size="${on ? 15 : 13}" font-weight="900" fill="#5a3d22">${on ? a * b : a + '×' + b}</text></g>`; if (j === 0) g += `<text x="${x + sw[i] / 2}" y="22" text-anchor="middle" font-size="14" font-weight="900" fill="#c0567a">${a}</text>`; x += sw[i]; }); g += `<text x="40" y="${y + sh[j] / 2 + 5}" text-anchor="end" font-size="14" font-weight="900" fill="#3a7ab0">${b}</text>`; y += sh[j]; });
      const all = A.length * B.length, done = S.op.length >= all; return `<div class="tbrow">${tbStep('a', S.a, '第 1 個數')}${tbStep('b', S.b, '第 2 個數')}</div><div class="tbscroll">${g}</svg></div>${done ? `<div class="ckwin">${A.flatMap(a => B.map(b => a * b)).join(' ＋ ')} ＝ ${S.a * S.b}</div>` : `<small>點每一塊長方形算出部分積（${S.op.length}/${all}）</small>`}`; },
    read(S) { const all = TOOLS.areamul._sp(S.a).length * TOOLS.areamul._sp(S.b).length; return `${S.a} × ${S.b} ${S.op.length >= all ? `＝ <b>${S.a * S.b}</b>` : '＝ 各部分積的和'}`; },
    act(S, a, v) { if (a === 'cell') { if (S.op.includes(+v)) return false; S.op.push(+v); return; } if (a === 'a' || a === 'b') { const r = t9Set(S, a, a, 2, 9999, v); S.op = []; return r; } return false; } },
  /* 物件分組引擎：合併、移除、包含除、餘數 */
  obj: { n: '物件操作板', ic: '🧺', tip: '合併：把兩堆放在一起數。移除：一個一個拿走。包含除：每幾個裝一袋，看可以裝幾袋。餘數：裝不滿一袋的就是餘數。',
    init(q) { const t = (q.text || '').replace(/<[^>]+>/g, ' '), ns = t9I(q).filter(x => x >= 0 && x <= 9999), em = typeof avEm === 'function' ? avEm(t) : '🌰'; const mode = /餘|剩下幾個|還剩幾個/.test(t) && /每/.test(t) ? 'rem' : /每.{0,6}(裝|包|袋|盒|組|一堆)|可以(裝|分)成幾/.test(t) ? 'pack' : /剩|拿走|用掉|吃掉|飛走|送給|減|－/.test(t) ? 'sub' : 'add';
      return { mode, a: ns[0] != null ? ns[0] : 8, b: ns[1] != null ? ns[1] : 3, g: 0, em }; },
    html(S) { const md = [['add', '合併'], ['sub', '移除'], ['pack', '包含除'], ['rem', '餘數']].map(([k, n]) => tbBtn('mode', k, n, S.mode === k ? 'on sm' : 'sm')).join(''), em = S.em || '🌰';
      let body = ''; if (S.mode === 'add') body = `<div class="t9piles"><div>${t9Dot(S.a, em)}<small>${S.a}</small></div><b>＋</b><div>${t9Dot(S.b, em)}<small>${S.b}</small></div></div>${S.g ? `<div class="t9piles one">${t9Dot(S.a + S.b, em)}<small>合起來 ${S.a + S.b}</small></div>` : `<div class="tbrow">${tbBtn('go', 0, '🤝 合併在一起')}</div>`}`;
      else if (S.mode === 'sub') body = `<div class="t9piles one">${t9Dot(S.a - S.g, em)}${S.g ? `<span class="t9gone">${t9Dot(S.g, em)}</span>` : ''}<small>還有 ${S.a - S.g}，拿走了 ${S.g}</small></div><div class="tbrow">${tbBtn('take', 1, '拿走 1 個')}${S.b ? tbBtn('take', 'b', `拿走 ${S.b} 個`) : ''}${tbBtn('back', 0, '放回去', 'sm')}</div>`;
      else { const k = Math.max(1, S.b), left = S.a - S.g * k; body = `<div class="t9piles one">${t9Dot(left, em)}<small>還沒裝：${left}</small></div><div class="t9bags">${Array.from({ length: Math.min(S.g, 30) }, () => `<span class="t9bag">${t9Dot(k, em, 12)}</span>`).join('')}${S.g > 30 ? `<b>…共 ${S.g} 袋</b>` : ''}</div>
        <div class="tbrow">${tbBtn('pack', 1, `裝一袋（${k} 個）`, left >= k ? '' : 'off')}${left >= k * 10 ? tbBtn('pack', 10, '裝 10 袋') : ''}${left >= k ? tbBtn('pack', 'all', '⏩ 全部裝完', 'sm') : ''}${S.g ? tbBtn('back', 0, '全部倒出來', 'sm') : ''}</div>${left < k ? `<div class="ckwin">${S.a} ÷ ${k} ＝ ${S.g}${left ? ` … ${left}` : ''}　${S.mode === 'rem' ? `（商 ${S.g}，餘數 ${left}${left ? '，餘數一定比每袋的數量小' : ''}）` : `可以裝 ${S.g} 袋${left ? `，剩 ${left} 個` : ''}`}</div>` : ''}`; }
      return `<div class="tbrow">${md}</div><div class="tbrow">${tbStep('a', S.a, S.mode === 'add' ? '第一堆' : '總數')}${tbStep('b', S.b, S.mode === 'add' ? '第二堆' : S.mode === 'sub' ? '要拿走' : '每袋裝')}</div>${body}`; },
    read(S) { if (S.mode === 'add') return `${S.a} ＋ ${S.b} ＝ ${S.g ? `<b>${S.a + S.b}</b>` : '？'}`; if (S.mode === 'sub') return `${S.a} － ${S.g} ＝ <b>${S.a - S.g}</b>`; const k = Math.max(1, S.b), left = S.a - S.g * k; return left < k ? `${S.a} ÷ ${k} ＝ ${S.mode === 'rem' ? `${S.g} … 餘 <b>${left}</b>` : `<b>${S.g}</b>${left ? ` … ${left}` : ''}`}` : `已經裝了 ${S.g} 袋`; },
    act(S, a, v) { const k = Math.max(1, S.b), left = S.a - S.g * k;
      if (a === 'mode') { if (S.mode === v) return false; S.mode = v; S.g = 0; return; } if (a === 'a' || a === 'b') { S.g = 0; return t9Set(S, a, a, a === 'b' && S.mode !== 'add' && S.mode !== 'sub' ? 1 : 0, 9999, v); }
      if (a === 'go') { if (S.g) return false; S.g = 1; return; } if (a === 'back') { if (!S.g) return false; S.g = 0; return; }
      if (a === 'take') { const n = v === 'b' ? S.b : 1; if (S.g + n > S.a) return false; S.g += n; return; }
      if (a === 'pack') { const n = v === 'all' ? Math.floor(left / k) : +v; if (n < 1 || left < n * k) return false; S.g += n; return; } return false; } },
  /* 運算律拆解板 */
  laws: { n: '運算律拆解板', ic: '🔀', tip: '選一個運算律，兩邊的算式都會算給你看：交換律換位置、結合律換括號、分配律把乘法分到括號裡每一項。兩邊答案一樣，就可以挑比較好算的一邊。',
    init(q) { const v = mdSeeds(q).filter(x => ['int', 'dec'].includes(MV.type(x))); const t = (q.text || '').replace(/<[^>]+>/g, ''); return { law: /[×].*[（(].*[＋+－\-]|[＋+－\-].*[×]/.test(t) ? 'dist' : /×/.test(t) ? 'assocx' : 'assoc', v: [0, 1, 2].map(i => MV.str(v[i] || MV.mk([25, 4, 7][i]))), sh: 0 }; },
    _ex(S) { const [a, b, c] = S.v, P = x => MV.parse(x); return { comm: [`${a} ＋ ${b}`, `${b} ＋ ${a}`, MV.add(P(a), P(b)), MV.add(P(b), P(a))], commx: [`${a} × ${b}`, `${b} × ${a}`, MV.mul(P(a), P(b)), MV.mul(P(b), P(a))], assoc: [`(${a} ＋ ${b}) ＋ ${c}`, `${a} ＋ (${b} ＋ ${c})`, MV.add(MV.add(P(a), P(b)), P(c)), MV.add(P(a), MV.add(P(b), P(c)))],
      assocx: [`(${a} × ${b}) × ${c}`, `${a} × (${b} × ${c})`, MV.mul(MV.mul(P(a), P(b)), P(c)), MV.mul(P(a), MV.mul(P(b), P(c)))], dist: [`${a} × (${b} ＋ ${c})`, `${a} × ${b} ＋ ${a} × ${c}`, MV.mul(P(a), MV.add(P(b), P(c))), MV.add(MV.mul(P(a), P(b)), MV.mul(P(a), P(c)))] }[S.law]; },
    html(S) { const E = TOOLS.laws._ex(S), L = [['comm', '加法交換律'], ['commx', '乘法交換律'], ['assoc', '加法結合律'], ['assocx', '乘法結合律'], ['dist', '分配律']];
      return `<div class="tbrow">${L.map(([k, n]) => tbBtn('law', k, n, S.law === k ? 'on sm' : 'sm')).join('')}</div><div class="tbrow">${[0, 1, 2].map(i => tbStep('v' + i, S.v[i], '數' + '一二三'[i])).join('')}</div>
        <div class="t9law"><div><b>${E[0]}</b>${S.sh >= 1 ? `<span>＝ ${MV.html(MV.red(E[2]))}</span>` : ''}</div><i>${S.sh >= 3 ? '＝' : '？'}</i><div><b>${E[1]}</b>${S.sh >= 2 ? `<span>＝ ${MV.html(MV.red(E[3]))}</span>` : ''}</div></div>${S.sh < 3 ? `<div class="tbrow">${tbBtn('next', 0, S.sh ? '下一步 ▶' : '▶ 算算看兩邊')}</div>` : '<div class="ckwin">✔ 兩邊一樣大</div>'}`; },
    read: S => S.sh >= 3 ? `兩邊都是 <b>${MV.str(MV.red(TOOLS.laws._ex(S)[2]))}</b>` : '兩邊算出來會一樣嗎？',
    act(S, a, v) { if (a === 'law') { if (S.law === v) return false; S.law = v; S.sh = 0; return; } if (a === 'next') { if (S.sh >= 3) return false; S.sh++; return; } if (/^v\d$/.test(a)) { const i = +a[1], n = MV.add(MV.parse(S.v[i]), MV.mk(v)); if (MV.N(n) < 0n) return false; S.v[i] = MV.toDec(n).s; S.sh = 0; return; } return false; } },
  /* 整除判斷板 */
  divchk: { n: '整除判斷板', ic: '🔍', tip: '選一個除數，看看判斷規則：2 看個位是不是偶數、5 看個位是 0 或 5、3 和 9 看各位數字加起來、4 看末兩位、10 看個位是 0。最後用除法驗證。',
    init(q) { const ns = t9I(q).filter(x => x >= 2), N = ns.length ? Math.max(...ns) : 126, d = ns.find(x => x < N && x <= 100) || 3; return { N, d, sh: 0 }; },
    _rule(N, d) { const s = String(N), sum = s.split('').reduce((a, b) => a + +b, 0), last = +s.slice(-1), l2 = +s.slice(-2);
      return { 2: `個位是 ${last}，${last % 2 ? '不是' : '是'}偶數`, 3: `各位數字加起來 ${s.split('').join('＋')} ＝ ${sum}，${sum % 3 ? '不是' : '是'} 3 的倍數`, 4: `末兩位 ${l2}，${l2 % 4 ? '不是' : '是'} 4 的倍數`, 5: `個位是 ${last}，${last === 0 || last === 5 ? '是' : '不是'} 0 或 5`, 6: `要同時被 2 和 3 整除`, 9: `各位數字加起來 ＝ ${sum}，${sum % 9 ? '不是' : '是'} 9 的倍數`, 10: `個位是 ${last}，${last ? '不是' : '是'} 0`, 25: `末兩位 ${l2}，${[0, 25, 50, 75].includes(l2) ? '是' : '不是'} 00、25、50、75` }[d] || `用除法試試看`; },
    html(S) { const ok = S.N % S.d === 0; return `<div class="tbrow">${tbStep('N', S.N, '被除數')}${tbStep('d', S.d, '除數')}</div><div class="tbrow">${[2, 3, 4, 5, 6, 9, 10, 25].map(k => tbBtn('pick', k, '÷' + k, S.d === k ? 'on sm' : 'sm')).join('')}</div>
      ${S.sh ? `<div class="t9rule">📏 ${TOOLS.divchk._rule(S.N, S.d)}</div>` : ''}${S.sh >= 2 ? `<div class="${ok ? 'ckwin' : 'ckmsg'}">${S.N} ÷ ${S.d} ＝ ${Math.floor(S.N / S.d)}${ok ? '，剛好整除' : ` … ${S.N % S.d}，不能整除`}</div>` : `<div class="tbrow">${tbBtn('chk2', 0, S.sh ? '用除法驗證' : '📏 用規則判斷')}</div>`}`; },
    read: S => `${S.N} ${S.sh >= 2 ? `<b>${S.N % S.d ? '不能' : '能'}</b>` : '能不能'}被 ${S.d} 整除`,
    act(S, a, v) { if (a === 'N') { S.sh = 0; return t9Set(S, a, 'N', 1, 9999999, v); } if (a === 'd') { S.sh = 0; return t9Set(S, a, 'd', 1, 9999, v); } if (a === 'pick') { S.d = +v; S.sh = 0; return; } if (a === 'chk2') { if (S.sh >= 2) return false; S.sh++; return; } return false; } },
  /* 質數篩選板＋質數合數分類 */
  sieve: { n: '質數篩選板', ic: '🧹', tip: '先劃掉 1（1 不是質數也不是合數）。點一個還沒劃掉的最小數，把它圈起來，它的倍數會全部被劃掉。重複到最後，沒被劃掉的都是質數。',
    init(q) { const t = (q.text || '').replace(/<[^>]+>/g, ''), m = t.match(/1\s*[～~到至]\s*(\d+)/); return { max: m ? Math.min(200, Math.max(10, +m[1])) : 100, x: [], p: [], one: false }; },
    html(S) { const pr = n => S.p.includes(n), cr = n => S.x.includes(n); let g = '<div class="t9sv">'; for (let n = 1; n <= S.max; n++) g += `<button class="${n === 1 && S.one ? 'x' : pr(n) ? 'p' : cr(n) ? 'x' : ''}" data-ta="tap" data-tv="${n}">${n}</button>`;
      const done = S.one && S.p.length && S.p[S.p.length - 1] ** 2 > S.max; return g + `</div><div class="tbrow">${S.one ? '' : tbBtn('tap', 1, '先劃掉 1')}</div>${done ? `<div class="ckwin">${S.p[S.p.length - 1]}² 已經比 ${S.max} 大，剩下沒劃掉的都是質數！共 ${TOOLS.sieve._all(S).length} 個</div>` : ''}`; },
    _all(S) { const out = []; for (let n = 2; n <= S.max; n++) if (!S.x.includes(n)) out.push(n); return out; },
    read(S) { const done = S.one && S.p.length && S.p[S.p.length - 1] ** 2 > S.max; return done ? `1～${S.max} 的質數共 <b>${TOOLS.sieve._all(S).length}</b> 個` : `已圈起質數 ${S.p.join('、') || '（還沒有）'}`; },
    act(S, a, v) { if (a === 'tap') { v = +v; if (v === 1) { if (S.one) return false; S.one = true; return; } if (!S.one) { S.msg = '先劃掉 1'; toast('先把 1 劃掉：1 不是質數'); return 'nosave'; } if (S.x.includes(v)) { toast(`${v} 已經是別人的倍數，被劃掉了，是合數`); return 'nosave'; } if (S.p.includes(v)) return false;
        const nxt = TOOLS.sieve._all(S).find(n => !S.p.includes(n)); if (v !== nxt) { toast(`先點最小的、還沒劃掉的數：${nxt}`); return 'nosave'; } S.p.push(v); for (let m = v * 2; m <= S.max; m += v) if (!S.x.includes(m)) S.x.push(m); return; } return false; } },
  primesort: { n: '質數合數分類板', ic: '🗂️', tip: '先點一個數，再點下面的籃子：質數只有 1 和自己兩個因數；合數有 3 個以上的因數；1 兩種都不是。',
    init(q) { let it = t9I(q).filter(x => x >= 1 && x <= 999); if (it.length < 3) it = [1, 2, 9, 11, 15, 17, 21, 23]; return { it: [...new Set(it)].slice(0, 12), put: {}, sel: null, chk: false }; },
    _k: n => n === 1 ? 'n' : (() => { for (let d = 2; d * d <= n; d++) if (n % d === 0) return 'c'; return 'p'; })(),
    html(S) { const B = [['p', '質數'], ['c', '合數'], ['n', '都不是']]; return `<div class="t9sort">${S.it.filter(n => !S.put[n]).map(n => `<button class="t9chip ${S.sel === n ? 'on' : ''}" data-ta="sel" data-tv="${n}">${n}</button>`).join('') || '<small>都分好了</small>'}</div>
      <div class="t9bins">${B.map(([k, nm]) => `<div class="t9bin" data-ta="bin" data-tv="${k}"><b>${nm}</b><div>${S.it.filter(n => S.put[n] === k).map(n => `<span class="${S.chk ? (TOOLS.primesort._k(n) === k ? 'ok' : 'bad') : ''}">${n}</span>`).join('')}</div></div>`).join('')}</div><div class="tbrow">${tbBtn('chk2', 0, '✅ 檢查分類')}${tbBtn('reset2', 0, '重分', 'sm')}</div>`; },
    read(S) { const n = Object.keys(S.put).length, ok = S.it.filter(x => S.put[x] && TOOLS.primesort._k(x) === S.put[x]).length; return S.chk ? `分對 <b>${ok}</b> / ${S.it.length} 個` : `已分 ${n} / ${S.it.length} 個`; },
    act(S, a, v) { if (a === 'sel') { S.sel = +v; return 'nosave'; } if (a === 'bin') { if (S.sel == null) { toast('先點一個數'); return 'nosave'; } S.put[S.sel] = v; S.sel = null; S.chk = false; return; } if (a === 'chk2') { S.chk = true; return; } if (a === 'reset2') { S.put = {}; S.chk = false; return; } return false; } },
  /* 質因數指數整理板 */
  pexp: { n: '質因數指數整理板', ic: '🌳', tip: '一步一步用最小的質數去除，直到剩下質數；再把重複出現的質因數寫成次方（例如 2 × 2 × 2 寫成 2³）。',
    init(q) { const ns = t9I(q).filter(x => x >= 4 && x <= 9999999), N = ns.length ? Math.max(...ns) : 360; return { N, sh: 0 }; },
    _f(N) { const f = []; let n = N; for (let d = 2; d * d <= n; d++) while (n % d === 0) { f.push(d); n /= d; } if (n > 1) f.push(n); return f; },
    _sup: e => String(e).split('').map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]).join(''),
    html(S) { const f = TOOLS.pexp._f(S.N), rows = []; let n = S.N; f.forEach(p => { rows.push(`${p} ) ${n}`); n /= p; }); rows.push(`　 ${n}`); const g = {}; f.forEach(p => g[p] = (g[p] || 0) + 1); const ex = Object.entries(g).map(([p, e]) => e > 1 ? p + TOOLS.pexp._sup(e) : p).join(' × ');
      return `<div class="tbrow">${tbStep('N', S.N, '要分解的數')}</div><pre class="t9sd">${rows.slice(0, S.sh + 1).join('\n')}</pre>${S.sh >= rows.length - 1 ? `<div class="ckwin">${S.N} ＝ ${f.join(' × ')}<br>整理成次方：${S.N} ＝ ${ex}</div>` : `<div class="tbrow">${tbBtn('next', 0, '下一步 ▶')}</div>`}`; },
    read(S) { const f = TOOLS.pexp._f(S.N), g = {}; f.forEach(p => g[p] = (g[p] || 0) + 1); return S.sh >= f.length ? `${S.N} ＝ <b>${Object.entries(g).map(([p, e]) => e > 1 ? p + TOOLS.pexp._sup(e) : p).join(' × ')}</b>` : '一步一步用質數去除'; },
    act(S, a, v) { const L = TOOLS.pexp._f(S.N).length; if (a === 'next') { if (S.sh >= L) return false; S.sh++; return; } if (a === 'N') { S.sh = 0; return t9Set(S, a, 'N', 2, 9999999, v); } return false; } },
  /* 真分數／假分數／帶分數／最簡分數判斷 */
  fjudge: { n: '分數判斷板', ic: '🔎', tip: '分子比分母小 → 真分數（小於 1）；分子大於或等於分母 → 假分數（大於或等於 1）；整數和真分數合在一起 → 帶分數。分子分母只有公因數 1 → 最簡分數。',
    init(q) { const v = mdSeeds(q).find(x => ['frac', 'mixed'].includes(MV.type(x))) || MV.mk(7, 4, 'frac'); return { v: JSON.stringify(v), k: '', s: '' }; },
    html(S) { const v = JSON.parse(S.v), n = Number(v.n), d = Number(v.d), W = Math.ceil(n / d) || 1, isM = v.form === 'mixed', real = isM ? 'm' : n < d ? 't' : 'f', red = MV.isRed(isM ? MV.mk(MV.parts(v)[1], v.d) : v);
      let bars = ''; if (d <= 24 && W <= 6) for (let w = 0; w < Math.max(W, 1); w++) bars += `<div class="t9fb">${Array.from({ length: d }, (_, i) => `<i class="${w * d + i < n ? 'on' : ''}"></i>`).join('')}</div>`;
      return `<div class="t9big">${MV.html(v)}</div>${bars ? `<div class="t9fbs">${bars}<small>一條代表 1 個整數</small></div>` : ''}<div class="tbrow"><small>它是：</small>${[['t', '真分數'], ['f', '假分數'], ['m', '帶分數']].map(([k, nm]) => tbBtn('k', k, nm, S.k === k ? (k === real ? 'on sm' : 'sm bad') : 'sm')).join('')}</div>
        ${S.k ? `<div class="${S.k === real ? 'ckwin' : 'ckmsg'}">${S.k === real ? '✔ 對了！' : '再看看'}${real === 't' ? `分子 ${n} 比分母 ${d} 小，比 1 小` : real === 'f' ? `分子 ${n} ≥ 分母 ${d}，大於或等於 1` : '有整數部分，也有真分數部分'}</div>` : ''}
        <div class="tbrow"><small>是最簡分數嗎？</small>${tbBtn('s', 'y', '是', S.s === 'y' ? 'on sm' : 'sm')}${tbBtn('s', 'n', '不是', S.s === 'n' ? 'on sm' : 'sm')}</div>${S.s ? `<div class="${(S.s === 'y') === red ? 'ckwin' : 'ckmsg'}">${(S.s === 'y') === red ? '✔ ' : '再想想：'}${red ? '分子分母的公因數只有 1，已經是最簡分數' : `分子分母都能被 ${MV.gcd(isM ? MV.parts(v)[1] : v.n, v.d)} 整除，還可以約分`}</div>` : ''}`; },
    read(S) { const v = JSON.parse(S.v), real = v.form === 'mixed' ? 'm' : MV.N(v) < MV.D(v) ? 't' : 'f'; return `${MV.html(v)} 是 ${S.k === real ? `<b>${{ t: '真分數', f: '假分數', m: '帶分數' }[real]}</b>` : '？'}`; },
    act(S, a, v) { if (a === 'k' || a === 's') { S[a] = v; return; } return false; } },
  /* 購物付款＋找零 */
  pay: { n: '購物付款找零板', ic: '🪙', tip: '點錢幣或鈔票付錢，付的錢要大於或等於價錢。多付的就是找零：用總共付的錢減去價錢，再想想找回哪些錢幣最少。',
    init(q) { const t = (q.text || '').replace(/<[^>]+>/g, ' '), m = t.match(/(\d+)\s*元/g) || [], ns = m.map(x => parseInt(x)); const price = /共|一共|總共/.test(t) && ns.length >= 2 ? ns.reduce((a, b) => a + b, 0) : ns[0] || 87; return { price, pd: [], sh: 0 }; },
    _V: [1, 5, 10, 50, 100, 500, 1000],
    html(S) { const paid = S.pd.reduce((a, b) => a + b, 0), ch = paid - S.price;
      return `<div class="tbrow">${tbStep('price', S.price, '價錢（元）')}</div><div class="t9coins">${TOOLS.pay._V.map(v => `<button data-ta="add" data-tv="${v}" title="${v} 元">${v >= 100 ? `<span class="t9bill">${v}</span>` : t9Coin(v)}</button>`).join('')}</div>
        <div class="t9paid">${S.pd.map(v => v >= 100 ? `<span class="t9bill sm">${v}</span>` : t9Coin(v)).join('') || '<small>點上面的錢付錢</small>'}</div><div class="tbrow">${tbBtn('pop', 0, '⌫ 拿回 1 個', 'sm')}${tbBtn('clr', 0, '全部拿回', 'sm')}</div>
        <div class="${ch >= 0 ? 'ckwin' : 'ckmsg'}">付了 ${paid} 元，${ch < 0 ? `還差 ${-ch} 元` : ch === 0 ? '剛好付足' : '還要算找零'}</div>${ch > 0 ? (S.sh ? `<div class="ckmsg">找零算式：${paid} － ${S.price} ＝ ？</div>` : `<div class="tbrow">${tbBtn('show', 0, '🧮 列出找零算式')}</div>`) : ''}`; },
    read(S) { const paid = S.pd.reduce((a, b) => a + b, 0); return paid > S.price && S.sh ? `${paid} － ${S.price} ＝ ？（自己算找零）` : `價錢 ${S.price} 元，付了 ${paid} 元`; },
    act(S, a, v) { if (a === 'add') { if (S.pd.length > 40) return false; S.pd.push(+v); S.pd.sort((x, y) => y - x); S.sh = 0; return; } if (a === 'pop') { if (!S.pd.length) return false; S.pd.pop(); S.sh = 0; return; } if (a === 'clr') { if (!S.pd.length) return false; S.pd = []; S.sh = 0; return; }
      if (a === 'show') { if (S.pd.reduce((x, y) => x + y, 0) <= S.price) return false; S.sh = 1; return; } if (a === 'price') { S.sh = 0; return t9Set(S, a, 'price', 1, 99999, v); } return false; } },
  /* 植樹問題 */
  trees: { n: '植樹問題工具', ic: '🌳', tip: '總長 ÷ 間隔 ＝ 段數。兩端都種：棵數 ＝ 段數 ＋ 1；只種一端：棵數 ＝ 段數；兩端都不種：棵數 ＝ 段數 － 1；圍成一圈：棵數 ＝ 段數。',
    init(q) { const t = (q.text || '').replace(/<[^>]+>/g, ''), ns = t9I(q).filter(x => x > 0); const L = ns.length ? Math.max(...ns) : 30, g = ns.find(x => x < L && L % x === 0) || 5;
      return { L, g, m: /兩端都不|頭尾都不|都不種/.test(t) ? 'none' : /一端|一頭/.test(t) ? 'one' : /圈|圍|圓形|周圍/.test(t) ? 'loop' : 'both', planted: 0 }; },
    html(S) { const seg = Math.floor(S.L / S.g), total = { both: seg + 1, one: seg, none: Math.max(0, seg - 1), loop: seg }[S.m], W = Math.min(640, Math.max(260, seg * 26)); let g = '', planted = 0;
      if (S.m === 'loop') { const R = 70; g = `<svg viewBox="0 0 200 180" width="200" height="180"><circle cx="100" cy="90" r="${R}" fill="none" stroke="#c9a77a" stroke-width="4"/>${Array.from({ length: Math.min(seg, 60) }, (_, i) => { const a = i / seg * 2 * Math.PI, mark = i < S.planted; return mark ? `<text x="${100 + R * Math.sin(a)}" y="${96 - R * Math.cos(a)}" text-anchor="middle" font-size="16">🌳</text>` : `<circle cx="${100 + R * Math.sin(a)}" cy="${90 - R * Math.cos(a)}" r="3" fill="#c9a77a"/>`; }).join('')}</svg>`; }
      else { const step = W / Math.max(1, seg); g = `<svg viewBox="0 0 ${W + 40} 80" width="${W + 40}" height="80"><path d="M20 60H${W + 20}" stroke="#c9a77a" stroke-width="5"/>`; if (seg <= 60) for (let i = 0; i <= seg; i++) { const plant = S.m === 'both' || (S.m === 'one' && i < seg) || (S.m === 'none' && i > 0 && i < seg); const showTree = plant && planted < S.planted; if (plant) planted++; g += showTree ? `<text x="${20 + i * step}" y="54" text-anchor="middle" font-size="20">🌳</text>` : `<circle cx="${20 + i * step}" cy="60" r="4" fill="#c9a77a"/>`; } g += `<text x="${(W + 40) / 2}" y="76" text-anchor="middle" font-size="12" fill="#7a5a3a">${S.L} 公尺，每 ${S.g} 公尺一段</text></svg>`; }
      return `<div class="tbrow">${tbStep('L', S.L, '總長')}${tbStep('g', S.g, '間隔')}</div><div class="tbrow">${[['both', '兩端都種'], ['one', '只種一端'], ['none', '兩端不種'], ['loop', '圍成一圈']].map(([k, nm]) => tbBtn('m', k, nm, S.m === k ? 'on sm' : 'sm')).join('')}</div><div class="tbscroll">${g}</div><div class="tbrow">${S.planted < total ? tbBtn('plant', 1, '🌳 種下一棵') : '<small>位置都種好了，數一數有幾棵</small>'}${S.planted ? tbBtn('undo', 0, '↩ 收回一棵', 'sm') : ''}${S.planted ? tbBtn('clear', 0, '重來', 'sm') : ''}</div>`; },
    read(S) { return S.planted ? '沿著路線一棵一棵數，想想段數和樹的關係' : '先看清楚兩端的種植條件，再從第一個位置開始'; },
    act(S, a, v) { const seg = Math.floor(S.L / S.g), total = { both: seg + 1, one: seg, none: Math.max(0, seg - 1), loop: seg }[S.m]; if (a === 'plant') { if (S.planted >= total) return false; S.planted++; return; } if (a === 'undo') { if (!S.planted) return false; S.planted--; return; } if (a === 'clear') { if (!S.planted) return false; S.planted = 0; return; } if (a === 'm') { if (S.m === v) return false; S.m = v; S.planted = 0; return; } if (a === 'L') { const r = t9Set(S, a, 'L', 1, 99999, v); if (r !== false) S.planted = 0; return r; } if (a === 'g') { const r = t9Set(S, a, 'g', 1, S.L, v); if (r !== false) S.planted = 0; return r; } return false; } },
  /* 雞兔同籠 */
  chick: { n: '雞兔同籠工具', ic: '🐔', tip: '先假設全部都是雞（每隻 2 隻腳），算出少了幾隻腳；每把 1 隻雞換成 1 隻兔，就多 2 隻腳。也可以直接按 ＋兔／－兔，看腳數什麼時候剛好。',
    init(q) { const t = (q.text || '').replace(/<[^>]+>/g, ''), h = t.match(/(\d+)\s*(個|顆)?\s*頭/), l = t.match(/(\d+)\s*(隻|條)?\s*腳/), ns = t9I(q); return { H: h ? +h[1] : ns[0] || 10, Lg: l ? +l[1] : ns[1] || 28, r: 0 }; },
    html(S) { const c = S.H - S.r, legs = c * 2 + S.r * 4, ok = legs === S.Lg; return `<div class="tbrow">${tbStep('H', S.H, '頭')}${tbStep('Lg', S.Lg, '腳')}</div><div class="t9farm">${'🐔'.repeat(Math.min(c, 40))}${c > 40 ? `…${c}` : ''}<br>${'🐰'.repeat(Math.min(S.r, 40))}${S.r > 40 ? `…${S.r}` : ''}</div>
      <div class="tbrow">${tbBtn('r', -1, '－1 隻兔（換成雞）')}${tbBtn('r', 1, '＋1 隻兔（換掉雞）')}</div><table class="t9tab"><tr><th>雞</th><th>兔</th><th>腳數</th></tr><tr><td>${c}</td><td>${S.r}</td><td class="${ok ? 'ok' : ''}">${c}×2＋${S.r}×4 ＝ ${legs}${ok ? ' ✔' : legs < S.Lg ? `（少 ${S.Lg - legs}）` : `（多 ${legs - S.Lg}）`}</td></tr></table>
      <p class="fdtip">調整兔子的數量，觀察總腳數怎麼變；試著讓腳數剛好符合題目。</p>`; },
    read(S) { const c = S.H - S.r, ok = c * 2 + S.r * 4 === S.Lg; return ok ? `雞 ${c} 隻、兔 <b>${S.r}</b> 隻` : `雞 ${c} 隻、兔 ${S.r} 隻，腳數還不對`; },
    act(S, a, v) { if (a === 'r') return t9Set(S, a, 'r', 0, S.H, v); if (a === 'H') { S.r = Math.min(S.r, S.H + v); return t9Set(S, a, 'H', 1, 9999, v); } if (a === 'Lg') return t9Set(S, a, 'Lg', 2, 99999, v * 2); return false; } },
  /* 規律推理 */
  pattern: { n: '規律推理工具', ic: '🔁', tip: '看相鄰兩項差多少（或是幾倍）。差都一樣 → 每次加同一個數；倍數都一樣 → 每次乘同一個數；差的差一樣 → 差本身也在規律變化。',
    init(q) { const ns = t9N(q); return { s: (ns.length >= 3 ? ns : [2, 5, 8, 11]).slice(0, 10).map(String), k: 0 }; },
    _next(s) { const v = s.map(Number), d = v.slice(1).map((x, i) => x - v[i]), same = a => a.length && a.every(x => Math.abs(x - a[0]) < 1e-9);
      if (same(d)) return { how: `每次 ${d[0] >= 0 ? '加' : '減'} ${Math.abs(+d[0].toFixed(6))}`, f: x => +(x[x.length - 1] + d[0]).toFixed(6) };
      if (v.every(x => x) && same(v.slice(1).map((x, i) => x / v[i]))) { const r = v[1] / v[0]; return { how: `每次乘 ${+r.toFixed(6)}`, f: x => +(x[x.length - 1] * r).toFixed(6) }; }
      const d2 = d.slice(1).map((x, i) => x - d[i]); if (same(d2)) return { how: `相差的數每次多 ${+d2[0].toFixed(6)}`, f: x => { const dd = x.slice(1).map((y, i) => y - x[i]); return +(x[x.length - 1] + dd[dd.length - 1] + d2[0]).toFixed(6); } }; return null; },
    html(S) { const v = S.s.map(Number), d = v.slice(1).map((x, i) => +(x - v[i]).toFixed(6)), N = TOOLS.pattern._next(S.s), ext = v.slice(); for (let i = 0; i < S.k && N; i++) ext.push(N.f(ext));
      return `<div class="t9seq">${ext.map((x, i) => `<b class="${i >= v.length ? 'nw' : ''}">${x}</b>`).join('<i>,</i>')}<b class="q">？</b></div><div class="t9seq d">${d.map(x => `<span>${x >= 0 ? '+' : ''}${x}</span>`).join('')}</div>${N ? `<div class="t9rule">🔍 規律：${S.k ? N.how : '看看上面的差，找出規律'}</div>` : '<div class="ckmsg">這個數列看不出簡單的規律，試試看別的想法（例如圖形、奇偶數）</div>'}<div class="tbrow">${N ? tbBtn('more', 0, '下一項 ▶') : ''}${S.k ? tbBtn('less', 0, '↩ 收回', 'sm') : ''}</div>`; },
    read(S) { const N = TOOLS.pattern._next(S.s), ext = S.s.map(Number); for (let i = 0; i < S.k && N; i++) ext.push(N.f(ext)); return S.k && N ? `接下來是 <b>${ext[ext.length - 1]}</b>` : '找找看規律'; },
    act(S, a) { if (a === 'more') { if (!TOOLS.pattern._next(S.s) || S.k > 8) return false; S.k++; return; } if (a === 'less') { if (!S.k) return false; S.k--; return; } return false; } },
  /* 逆推解題 */
  backw: { n: '逆推解題板', ic: '⏪', tip: '從最後的結果倒回去算：原本加的就減回去、減的就加回去、乘的就除回去、除的就乘回去，順序也要倒過來。',
    init(q) { const t = (q.text || '').replace(/<[^>]+>/g, ''), ops = []; let m; const re = /(加上|加|再加|減去|減掉|減|用掉|吃掉|乘以|乘上|乘|變成原來的|除以|平分給|平分成)\s*(\d+(?:\.\d+)?)/g;
      while ((m = re.exec(t))) { const w = m[1], op = /加/.test(w) ? '+' : /減|用掉|吃掉/.test(w) ? '-' : /乘|變成/.test(w) ? '×' : '÷'; ops.push([op, m[2]]); } const e = t.match(/(得到|結果是|變成|等於|剩下|還剩|＝)\s*(\d+(?:\.\d+)?)(?!.*(得到|結果是|等於))/);
      return { ops: ops.length ? ops.slice(0, 6) : [['+', '5'], ['×', '2']], end: e ? e[2] : '30', sh: 0, nop: '+' }; },
    html(S) { const inv = { '+': '－', '-': '＋', '×': '÷', '÷': '×' }, fw = S.ops.map(([o, v]) => `<span class="t9op">${{ '+': '＋', '-': '－', '×': '×', '÷': '÷' }[o]} ${v}</span>`).join('<i>→</i>'); let cur = MV.parse(S.end); const back = [];
      S.ops.slice().reverse().forEach(([o, v]) => { const x = MV.parse(v), nx = o === '+' ? MV.sub(cur, x) : o === '-' ? MV.add(cur, x) : o === '×' ? MV.div(cur, x) : MV.mul(cur, x); back.push(`${MV.str(MV.red(cur))} ${inv[o]} ${v} ＝ ${MV.str(MV.red(nx))}`); cur = nx; });
      return `<div class="t9flow"><b class="q">？</b><i>→</i>${fw}<i>→</i><b>${S.end}</b></div><div class="tbrow">${tbStep('end', S.end, '最後結果')}${['+', '-', '×', '÷'].map(o => tbBtn('nop', o, { '+': '＋', '-': '－', '×': '×', '÷': '÷' }[o], S.nop === o ? 'on sm' : 'sm')).join('')}${tbBtn('addop', 0, '＋加一步', 'sm')}${S.ops.length ? tbBtn('delop', 0, '刪最後一步', 'sm') : ''}</div>
        <ol class="mdsteps">${back.slice(0, S.sh).map(s => `<li>${s}</li>`).join('')}</ol>${S.sh < back.length ? `<div class="tbrow">${tbBtn('next', 0, S.sh ? '再倒回一步 ⏪' : '⏪ 從結果倒回去')}</div>` : `<div class="ckwin">原來的數是 ${MV.str(MV.red(cur))}</div>`}`; },
    read(S) { let cur = MV.parse(S.end); S.ops.slice().reverse().forEach(([o, v]) => { const x = MV.parse(v); cur = o === '+' ? MV.sub(cur, x) : o === '-' ? MV.add(cur, x) : o === '×' ? MV.div(cur, x) : MV.mul(cur, x); }); return S.sh >= S.ops.length ? `原來是 <b>${MV.str(MV.red(cur))}</b>` : '從結果倒回去算'; },
    act(S, a, v) { if (a === 'next') { if (S.sh >= S.ops.length) return false; S.sh++; return; } if (a === 'nop') { S.nop = v; return 'nosave'; } if (a === 'addop') { if (S.ops.length >= 8) return false; S.ops.push([S.nop, '2']); S.sh = 0; return; } if (a === 'delop') { if (!S.ops.length) return false; S.ops.pop(); S.sh = 0; return; }
      if (a === 'end') { const n = MV.add(MV.parse(S.end), MV.mk(v)); if (MV.N(n) < 0n) return false; S.end = MV.toDec(n).s; S.sh = 0; return; } return false; } },
  /* 時間計算（12／24 小時制、時間加減、經過時間） */
  tcalc: { n: '時間計算板', ic: '⏰', tip: '時間加法：分加分、時加時，分滿 60 進 1 小時。時間減法：分不夠減，向小時借 1 小時＝60 分。下午幾時換成 24 小時制要加 12。',
    init(q) { const t = (q.text || '').replace(/<[^>]+>/g, ''), T = [...t.matchAll(/(上午|下午|晚上|中午)?\s*(\d{1,2})\s*[點時:：]\s*(\d{1,2})?\s*分?/g)].map(m => ((+m[2] % 12) + (/下午|晚上/.test(m[1] || '') ? 12 : 0) + (m[1] === '中午' && +m[2] === 12 ? 12 : 0)) * 60 + (+m[3] || 0)), dh = t.match(/(\d+)\s*小時/), dm = t.match(/(\d+)\s*分鐘/);
      const mode = T.length >= 2 ? 'diff' : /前|早/.test(t) && (dh || dm) ? 'sub' : (dh || dm) ? 'add' : '24'; return { mode, a: T[0] != null ? T[0] : 9 * 60 + 40, b: T[1] != null ? T[1] : 11 * 60 + 15, d: (dh ? +dh[1] * 60 : 0) + (dm ? +dm[1] : 0) || 95, sh: 0 }; },
    _f: m => { m = ((m % 1440) + 1440) % 1440; const h = Math.floor(m / 60), mm = m % 60; return `${h < 12 ? '上午' : '下午'} ${h % 12 === 0 ? 12 : h % 12} 時 ${mm} 分（${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}）`; },
    _d: m => `${Math.floor(m / 60) ? Math.floor(m / 60) + ' 小時 ' : ''}${m % 60} 分`,
    html(S) { const F = TOOLS.tcalc._f, Dd = TOOLS.tcalc._d, M = [['24', '12／24 小時制'], ['add', '時間加法'], ['sub', '時間減法'], ['diff', '經過多久']], st = (k, lab) => `<span class="tbstep"><b>${lab}</b><button data-ta="${k}" data-tv="-60">－時</button><button data-ta="${k}" data-tv="-5">－5分</button><em>${k === 'd' ? Dd(S.d) : F(S[k]).split('（')[0]}</em><button data-ta="${k}" data-tv="5">＋5分</button><button data-ta="${k}" data-tv="60">＋時</button></span>`; let body = '', steps = [];
      if (S.mode === '24') { const h = Math.floor(S.a / 60); steps = [`${F(S.a).split('（')[0]}`, h >= 12 ? `下午的時要加 12：${h - 12 || 12} ＋ 12 ＝ ${h}` : '上午的時不用變', `24 小時制：${F(S.a).split('（')[1].replace('）', '')}`]; body = st('a', '時刻'); }
      else if (S.mode === 'add' || S.mode === 'sub') { const sg = S.mode === 'add' ? 1 : -1, ah = Math.floor(S.a / 60), am = S.a % 60, dh = Math.floor(S.d / 60), dm = S.d % 60; body = st('a', '開始') + st('d', S.mode === 'add' ? '經過' : '往前');
        if (sg > 0) { const mm = am + dm; steps = [`分加分：${am} ＋ ${dm} ＝ ${mm} 分${mm >= 60 ? `，滿 60 進 1 小時 → ${mm - 60} 分` : ''}`, `時加時：${ah} ＋ ${dh}${mm >= 60 ? ' ＋ 1' : ''} ＝ ${ah + dh + (mm >= 60 ? 1 : 0)} 時`, `答案：${F(S.a + S.d)}`]; }
        else { const bor = am < dm; steps = [`分減分：${bor ? `${am} 不夠減 ${dm}，向小時借 1 小時：${am} ＋ 60 ＝ ${am + 60}，` : ''}${bor ? am + 60 : am} － ${dm} ＝ ${(bor ? am + 60 : am) - dm} 分`, `時減時：${ah}${bor ? ' － 1' : ''} － ${dh} ＝ ${ah - dh - (bor ? 1 : 0)} 時`, `答案：${F(S.a - S.d)}`]; } }
      else { const dd = ((S.b - S.a) % 1440 + 1440) % 1440; body = st('a', '開始') + st('b', '結束'); steps = [`從 ${F(S.a).split('（')[0]} 到 ${F(S.b).split('（')[0]}`, `換成 24 小時制相減：${F(S.b).split('（')[1].replace('）', '')} － ${F(S.a).split('（')[1].replace('）', '')}`, `經過 ${Dd(dd)}`]; }
      return `<div class="tbrow">${M.map(([k, n]) => tbBtn('mode', k, n, S.mode === k ? 'on sm' : 'sm')).join('')}</div><div class="t9tsteps">${body}</div><ol class="mdsteps">${steps.slice(0, S.sh).map(s => `<li>${s}</li>`).join('')}</ol>${S.sh < steps.length ? `<div class="tbrow">${tbBtn('next', 0, S.sh ? '下一步 ▶' : '▶ 一步一步算')}</div>` : ''}`; },
    read(S) { const F = TOOLS.tcalc._f; if (S.sh < 3) return '一步一步算時間'; if (S.mode === 'diff') return `經過 <b>${TOOLS.tcalc._d(((S.b - S.a) % 1440 + 1440) % 1440)}</b>`; return `答案：<b>${F(S.mode === 'add' ? S.a + S.d : S.mode === 'sub' ? S.a - S.d : S.a)}</b>`; },
    act(S, a, v) { if (a === 'mode') { if (S.mode === v) return false; S.mode = v; S.sh = 0; return; } if (a === 'next') { if (S.sh >= 3) return false; S.sh++; return; } if (a === 'a' || a === 'b') { S[a] = ((S[a] + v) % 1440 + 1440) % 1440; S.sh = 0; return; } if (a === 'd') { const n = S.d + v; if (n < 0 || n > 6000) return false; S.d = n; S.sh = 0; return; } return false; } },
  /* 日曆 */
  cal: { n: '日曆工具', ic: '📅', tip: '點兩個日期，會算出相隔幾天（包含頭尾的算法也會一起列出），也可以看某一天是星期幾。按 ◀ ▶ 換月份。',
    init(q) { const t = (q.text || '').replace(/<[^>]+>/g, ''), m = t.match(/(\d{4})\s*年\s*(\d{1,2})\s*月/) || t.match(/(\d{1,2})\s*月/), now = new Date(); return { y: m && m[2] ? +m[1] : now.getFullYear(), m: m ? +(m[2] || m[1]) : now.getMonth() + 1, sel: [] }; },
    html(S) { const f = new Date(S.y, S.m - 1, 1).getDay(), n = new Date(S.y, S.m, 0).getDate(), key = d => `${S.y}-${S.m}-${d}`; let g = '<table class="t9cal"><tr>' + '日一二三四五六'.split('').map(w => `<th>${w}</th>`).join('') + '</tr><tr>' + '<td></td>'.repeat(f);
      for (let d = 1; d <= n; d++) { const on = S.sel.includes(key(d)); g += `<td class="${on ? 'on' : ''} ${(f + d - 1) % 7 === 0 || (f + d - 1) % 7 === 6 ? 'we' : ''}" data-ta="day" data-tv="${key(d)}">${d}</td>`; if ((f + d) % 7 === 0) g += '</tr><tr>'; }
      const info = S.sel.length === 2 ? (() => { const [a, b] = S.sel.map(k => new Date(...k.split('-').map((x, i) => i === 1 ? x - 1 : +x))).sort((x, y) => x - y), d = Math.round((b - a) / 864e5); return `<div class="ckwin">相隔 ${d} 天；包含頭尾共 ${d + 1} 天</div>`; })() : S.sel.length === 1 ? `<div class="t9rule">${S.sel[0].replace(/-/g, '/')} 是星期${'日一二三四五六'[new Date(...S.sel[0].split('-').map((x, i) => i === 1 ? x - 1 : +x)).getDay()]}</div>` : '';
      return `<div class="tbrow">${tbBtn('mo', -1, '◀', 'sm')}<b class="t9mon">${S.y} 年 ${S.m} 月（${n} 天）</b>${tbBtn('mo', 1, '▶', 'sm')}${S.sel.length ? tbBtn('clr', 0, '清除', 'sm') : ''}</div>${g}</tr></table>${info}`; },
    read(S) { if (S.sel.length === 2) { const [a, b] = S.sel.map(k => new Date(...k.split('-').map((x, i) => i === 1 ? x - 1 : +x))).sort((x, y) => x - y); return `相隔 <b>${Math.round((b - a) / 864e5)}</b> 天`; } return '點兩個日期算天數'; },
    act(S, a, v) { if (a === 'mo') { S.m += v; if (S.m < 1) { S.m = 12; S.y--; } if (S.m > 12) { S.m = 1; S.y++; } return; } if (a === 'day') { if (S.sel.includes(v)) S.sel = S.sel.filter(x => x !== v); else { S.sel.push(v); if (S.sel.length > 2) S.sel.shift(); } return; } if (a === 'clr') { S.sel = []; return; } return false; } },
  /* 正字記號統計板 */
  tally: { n: '正字記號統計板', ic: '✍️', tip: '每數到一個，就在那一類畫一筆。五筆是一個「正」字，數的時候五個五個數比較快。',
    init(q) { return { c: [0, 0, 0, 0], nm: ['第 1 類', '第 2 類', '第 3 類', '第 4 類'] }; },
    _z(n) { const S5 = ['M4 4h16', 'M12 4v16', 'M12 12h7', 'M6 12v8', 'M3 20h18']; let g = ''; for (let k = 0; k < Math.ceil(n / 5); k++) { const m = Math.min(5, n - k * 5); g += `<svg viewBox="0 0 24 24" width="26" height="26">${S5.slice(0, m).map(d => `<path d="${d}" stroke="#c0402a" stroke-width="2.4" stroke-linecap="round"/>`).join('')}</svg>`; } return g; },
    html(S) { return `<table class="t9tab"><tr><th>類別</th><th>正字記號</th><th>次數</th><th></th></tr>${S.c.map((n, i) => `<tr><td>${S.nm[i]}</td><td class="t9z">${TOOLS.tally._z(n)}</td><td>${n}</td><td>${tbBtn('add', i, '＋1 筆', 'sm')}${tbBtn('sub', i, '－1', 'sm')}</td></tr>`).join('')}</table>`; },
    read: S => `總共 <b>${S.c.reduce((a, b) => a + b, 0)}</b> 筆`,
    act(S, a, v) { if (a === 'add') { S.c[v]++; return; } if (a === 'sub') { if (!S.c[v]) return false; S.c[v]--; return; } return false; } },
  /* 平均數（移多補少） */
  avg: { n: '平均數工具', ic: '📊', tip: '先點高的那一疊拿一塊，再點矮的那一疊放上去（移多補少），直到每疊一樣高。一樣高的高度就是平均數；也可以用「總和 ÷ 個數」驗算。',
    init(q) { let v = t9I(q).filter(x => x >= 0 && x <= 999); if (v.length < 2) v = [3, 7, 5, 9]; return { v: v.slice(0, 8), h: null }; },
    html(S) { const mx = Math.max(...S.v, 1), big = mx > 20, sum = S.v.reduce((a, b) => a + b, 0), n = S.v.length, eq = S.v.every(x => x === S.v[0]);
      return `<div class="t9bars">${S.v.map((x, i) => `<div class="t9col ${S.h === i ? 'on' : ''}" data-ta="col" data-tv="${i}">${big ? `<i style="height:${x / mx * 150}px" class="solid"></i>` : Array.from({ length: x }, () => '<i></i>').join('')}<b>${x}</b></div>`).join('')}</div>
        <small>${S.h == null ? '點一疊比較高的拿起一塊' : '再點一疊比較矮的放上去'}</small>${eq ? '<div class="ckwin">每一疊都一樣高，這個高度就是平均數</div>' : ''}`; },
    read(S) { return S.v.every(x => x === S.v[0]) ? '每一疊都一樣高，平均數就是每一疊的高度' : '移多補少，讓每一疊一樣高'; },
    act(S, a, v) { if (a === 'col') { v = +v; if (S.h == null) { if (!S.v[v]) return false; S.h = v; return 'nosave'; } if (S.h === v) { S.h = null; return 'nosave'; } S.v[S.h]--; S.v[v]++; S.h = null; return; } return false; } },
  /* 可能性實驗 */
  chance: { n: '可能性實驗', ic: '🎲', tip: '擲硬幣、擲骰子或轉轉盤，次數越多，每一種結果出現的比例會越接近它的可能性。',
    init(q) { const t = (q.text || '').replace(/<[^>]+>/g, ''); return { k: /骰/.test(t) ? 'dice' : /轉盤/.test(t) ? 'spin' : 'coin', c: {}, n: 0, last: '' }; },
    _O: { coin: ['正面', '反面'], dice: ['1', '2', '3', '4', '5', '6'], spin: ['紅', '黃', '藍'] },
    html(S) { const O = TOOLS.chance._O[S.k], mx = Math.max(1, ...O.map(o => S.c[o] || 0)); return `<div class="tbrow">${[['coin', '🪙 硬幣'], ['dice', '🎲 骰子'], ['spin', '🎡 轉盤']].map(([k, n]) => tbBtn('k', k, n, S.k === k ? 'on sm' : 'sm')).join('')}</div><div class="t9big">${S.last || '？'}</div>
      <div class="tbrow">${tbBtn('go', 1, '做 1 次')}${tbBtn('go', 10, '做 10 次')}${tbBtn('go', 100, '做 100 次')}${S.n ? tbBtn('clr', 0, '重來', 'sm') : ''}</div><div class="t9hist">${O.map(o => `<div><i style="height:${(S.c[o] || 0) / mx * 120}px"></i><b>${S.c[o] || 0}</b><small>${o}</small><em>${S.n ? Math.round((S.c[o] || 0) / S.n * 100) : 0}%</em></div>`).join('')}</div><small>共 ${S.n} 次；每一種的可能性是 1/${O.length}</small>`; },
    read: S => `做了 <b>${S.n}</b> 次`,
    act(S, a, v) { const O = TOOLS.chance._O[S.k]; if (a === 'k') { if (S.k === v) return false; S.k = v; S.c = {}; S.n = 0; S.last = ''; return; } if (a === 'go') { for (let i = 0; i < v; i++) { const o = O[Math.floor(Math.random() * O.length)]; S.c[o] = (S.c[o] || 0) + 1; S.last = o; } S.n += +v; return; } if (a === 'clr') { S.c = {}; S.n = 0; S.last = ''; return; } return false; } },
  /* 奇數偶數配對板 */
  oddeven: { n: '奇數偶數配對板', ic: '👫', tip: '把東西兩個兩個配成一對。剛好全部配完是偶數；剩下一個沒有伴就是奇數。',
    init(q) { const ns = t9I(q).filter(x => x >= 1 && x <= 200); return { N: ns[0] || 9, sh: 0 }; },
    html(S) { const p = Math.floor(S.N / 2), odd = S.N % 2; return `<div class="tbrow">${tbStep('N', S.N, '數量')}</div><div class="t9pairs">${S.N <= 60 ? Array.from({ length: S.sh ? p : 0 }, () => '<span><i>🐣</i><i>🐣</i></span>').join('') + (S.sh ? (odd ? '<span class="lone"><i>🐣</i></span>' : '') : t9Dot(S.N, '🐣')) : `<b>${S.N}</b> 隻：${p} 對${odd ? '，剩 1 隻' : ''}`}</div>
      ${S.sh ? `<div class="${odd ? 'ckmsg' : 'ckwin'}">${p} 對${odd ? '，剩下 1 個沒有伴 → 奇數' : '，剛好配完 → 偶數'}</div>` : `<div class="tbrow">${tbBtn('sh', 0, '👫 兩個兩個配對')}</div>`}`; },
    read: S => `${S.N} 是 ${S.sh ? `<b>${S.N % 2 ? '奇數' : '偶數'}</b>` : '？'}`,
    act(S, a, v) { if (a === 'N') { S.sh = 0; return t9Set(S, a, 'N', 1, 9999, v); } if (a === 'sh') { if (S.sh) return false; S.sh = 1; return; } return false; } },
  /* 數字壓縮箱 */
  zbox: { n: '數字壓縮箱', ic: '📦', tip: '一個箱子可以代表任何數量，數字再大也不會擠滿畫面。點一個箱子再選「拆成整千整百…」「平分成幾箱」；點兩個箱子可以合併。',
    init(q) { const ns = t9N(q).filter(x => x > 0), N = ns.length ? Math.max(...ns) : 3456; return { b: [MV.toDec(MV.parse(String(N))).s], sel: [] }; },
    html(S) { const sum = S.b.reduce((a, x) => MV.add(a, MV.parse(x)), MV.mk(0)); return `<div class="t9boxes">${S.b.map((x, i) => `<button class="t9box ${S.sel.includes(i) ? 'on' : ''}" data-ta="sel" data-tv="${i}"><span>📦</span><b>${MV.big(x)}</b></button>`).join('')}</div>
      <div class="tbrow">${tbBtn('place', 0, '拆成整千整百整十', S.sel.length === 1 ? 'sm' : 'off sm')}${[2, 3, 4, 5, 10].map(k => tbBtn('eq', k, `平分成 ${k} 箱`, S.sel.length === 1 ? 'sm' : 'off sm')).join('')}${tbBtn('merge', 0, '🤝 合併選取的箱子', S.sel.length >= 2 ? 'sm' : 'off sm')}</div><div class="t9rule">全部箱子合起來 ＝ ${MV.html(MV.red(sum))}</div>`; },
    read(S) { const sum = S.b.reduce((a, x) => MV.add(a, MV.parse(x)), MV.mk(0)); return `${S.b.length} 個箱子：${S.b.map(x => MV.big(x)).join(' ＋ ')} ＝ <b>${MV.str(Object.assign(MV.red(sum), { form: MV.finite(sum) && !MV.isInt(sum) ? 'dec' : MV.red(sum).form }))}</b>`; },
    act(S, a, v) { if (a === 'sel') { v = +v; S.sel = S.sel.includes(v) ? S.sel.filter(x => x !== v) : S.sel.concat(v); return 'nosave'; }
      if (a === 'place') { if (S.sel.length !== 1) return false; const i = S.sel[0], s = S.b[i].split('.')[0]; if (s.length < 2) return false; const parts = s.split('').map((d, k) => d + '0'.repeat(s.length - 1 - k)).filter(x => +x[0]); const dp = S.b[i].split('.')[1]; if (dp) parts.push('0.' + dp); S.b.splice(i, 1, ...parts); S.sel = []; return; }
      if (a === 'eq') { if (S.sel.length !== 1 || S.b.length > 30) return false; const i = S.sel[0], x = MV.div(MV.parse(S.b[i]), MV.mk(v)); const s = MV.finite(x) ? MV.toDec(x).s : null; if (!s) { toast('這個數不能平分成整齊的小數，換一個份數試試'); return 'nosave'; } S.b.splice(i, 1, ...Array(+v).fill(s)); S.sel = []; return; }
      if (a === 'merge') { if (S.sel.length < 2) return false; const sum = S.sel.reduce((acc, i) => MV.add(acc, MV.parse(S.b[i])), MV.mk(0)); const keep = S.b.filter((_, i) => !S.sel.includes(i)); keep.push(MV.toDec(sum).s); S.b = keep; S.sel = []; return; } return false; } },
  /* 比例關係台（比例式、正比、單價總價、按比例分配） */
  rtab: mdTool({ n: '比例關係台', ic: '⚖️', slots: 3, ops: ['比例式', '正比', '單價', '分配'], tip: '比例式 a：b ＝ c：□，先看 a 變成 c 乘了幾倍，b 也乘一樣的倍數。單價 × 數量 ＝ 總價。按比例分配：總數 × 各自的份數 ÷ 總份數。',
    top: S => `<div class="tbrow">${['比例式', '正比', '單價', '分配'].map(o => tbBtn('op', o, o, S.op === o ? 'on sm' : 'sm')).join('')}</div>`, and: '：',
    labs: S => ({ 比例式: ['前項 a', '後項 b', '新的前項 c'], 正比: ['x', 'y', '新的 x'], 單價: ['單價', '數量', ''], 分配: ['總數', '甲的份數', '乙的份數'] }[S.op]), need: S => S.op === '單價' ? 2 : 3,
    run(S) { const [a, b, c] = S.vals, st = [];
      if (S.op === '比例式' || S.op === '正比') { const k = MV.div(c, a); st.push(`${mdS(a)} ： ${mdS(b)} ＝ ${mdS(c)} ： □`); st.push(`${mdS(a)} 變成 ${mdS(c)}，乘了 ${mdS(c)} ÷ ${mdS(a)} ＝ ${mdH(MV.red(k))} 倍`); const r = MV.red(MV.mul(b, k)); st.push(`後項也乘 ${mdH(MV.red(k))}：${mdS(b)} × ${mdH(MV.red(k))} ＝ ${mdH(r)}`); if (S.op === '正比') st.push(`正比：y ÷ x 一直是 ${mdH(MV.red(MV.div(b, a)))}`); return { steps: st, out: MV.finite(r) && !MV.isInt(r) ? Object.assign(r, { form: 'dec' }) : r, expr: `${mdS(a)}:${mdS(b)}=${mdS(c)}:□` }; }
      if (S.op === '單價') { const r = MV.red(MV.mul(a, b)); st.push(`總價 ＝ 單價 × 數量 ＝ ${mdS(a)} × ${mdS(b)} ＝ ${mdH(r)}`); st.push(`反過來：總價 ÷ 數量 ＝ 單價；總價 ÷ 單價 ＝ 數量`); return { steps: st, out: r, expr: `${mdS(a)} × ${mdS(b)}` }; }
      const tot = MV.add(b, c), x = MV.red(MV.div(MV.mul(a, b), tot)), y = MV.red(MV.div(MV.mul(a, c), tot)); st.push(`總份數：${mdS(b)} ＋ ${mdS(c)} ＝ ${mdS(MV.red(tot))}`); st.push(`甲：${mdS(a)} × ${mdS(b)} ÷ ${mdS(MV.red(tot))} ＝ ${mdH(x)}`); st.push(`乙：${mdS(a)} × ${mdS(c)} ÷ ${mdS(MV.red(tot))} ＝ ${mdH(y)}`); return { steps: st, out: [x, y], expr: `${mdS(a)} 按 ${mdS(b)}:${mdS(c)} 分配` }; } }),
  /* 線段圖（和差、和倍、差倍、年齡） */
  tape: mdTool({ n: '線段圖工具', ic: '📏', slots: 2, ops: ['和差', '和倍', '差倍', '年齡'], tip: '把兩個數量畫成線段：和差問題先把多的部分去掉再平分；和倍、差倍問題先找「1 倍」是多少；年齡問題記得兩人的年齡差永遠不變。',
    top: S => `<div class="tbrow">${['和差', '和倍', '差倍', '年齡'].map(o => tbBtn('op', o, o, S.op === o ? 'on sm' : 'sm')).join('')}</div>`,
    labs: S => ({ 和差: ['兩數的和', '兩數的差'], 和倍: ['兩數的和', '大數是小數的幾倍'], 差倍: ['兩數的差', '大數是小數的幾倍'], 年齡: ['兩人年齡差', '幾年後大的是小的幾倍'] }[S.op]),
    extra(S) { if (!S.out || S.shown < (S.steps || []).length) return ''; const [B, s] = [].concat(S.out).map(x => Number(MV.toDec(x).s)), mx = Math.max(B, s, 1), W = 360; return `<svg class="t9tape" viewBox="0 0 ${W + 90} 70" width="${W + 90}" height="70"><text x="0" y="22" font-size="13" font-weight="800">大</text><rect x="30" y="8" width="${B / mx * W}" height="20" rx="4" fill="#f6a9c4" stroke="#c0567a"/><text x="${36 + B / mx * W}" y="23" font-size="13" font-weight="900">${B}</text><text x="0" y="56" font-size="13" font-weight="800">小</text><rect x="30" y="42" width="${s / mx * W}" height="20" rx="4" fill="#8fc8ee" stroke="#3a7ab0"/><text x="${36 + s / mx * W}" y="57" font-size="13" font-weight="900">${s}</text></svg>`; },
    run(S) { const [a, b] = S.vals, st = []; let big, sm;
      if (S.op === '和差') { sm = MV.div(MV.sub(a, b), MV.mk(2)); big = MV.add(sm, b); st.push(`和 － 差 ＝ ${mdS(a)} － ${mdS(b)} ＝ ${mdS(MV.red(MV.sub(a, b)))}，這是小數的 2 倍`); st.push(`小數 ＝ ${mdS(MV.red(MV.sub(a, b)))} ÷ 2 ＝ ${mdH(MV.red(sm))}`); st.push(`大數 ＝ 小數 ＋ 差 ＝ ${mdH(MV.red(big))}`); }
      else if (S.op === '和倍') { const n = MV.add(b, MV.mk(1)); sm = MV.div(a, n); big = MV.mul(sm, b); st.push(`大數 ${mdS(b)} 倍 ＋ 小數 1 倍 ＝ ${mdS(MV.red(n))} 倍，對應的和是 ${mdS(a)}`); st.push(`1 倍（小數）＝ ${mdS(a)} ÷ ${mdS(MV.red(n))} ＝ ${mdH(MV.red(sm))}`); st.push(`大數 ＝ ${mdH(MV.red(sm))} × ${mdS(b)} ＝ ${mdH(MV.red(big))}`); }
      else if (S.op === '差倍') { const n = MV.sub(b, MV.mk(1)); if (MV.N(n) <= 0n) return { err: '倍數要大於 1' }; sm = MV.div(a, n); big = MV.mul(sm, b); st.push(`大數比小數多 ${mdS(b)} － 1 ＝ ${mdS(MV.red(n))} 倍，對應的差是 ${mdS(a)}`); st.push(`1 倍（小數）＝ ${mdS(a)} ÷ ${mdS(MV.red(n))} ＝ ${mdH(MV.red(sm))}`); st.push(`大數 ＝ ${mdH(MV.red(sm))} × ${mdS(b)} ＝ ${mdH(MV.red(big))}`); }
      else { const n = MV.sub(b, MV.mk(1)); if (MV.N(n) <= 0n) return { err: '倍數要大於 1' }; sm = MV.div(a, n); big = MV.add(sm, a); st.push(`年齡差永遠是 ${mdS(a)} 歲`); st.push(`那時大的是小的 ${mdS(b)} 倍，差 ${mdS(b)} － 1 ＝ ${mdS(MV.red(n))} 倍 ＝ ${mdS(a)} 歲`); st.push(`那時小的 ${mdH(MV.red(sm))} 歲、大的 ${mdH(MV.red(big))} 歲（再和現在的年齡比，就知道是幾年後）`); }
      return { steps: st, out: [MV.red(big), MV.red(sm)], expr: `${S.op}：${mdS(a)}、${mdS(b)}` }; } })
});
{ const ic = (e, bg) => `<rect x="5" y="5" width="38" height="38" rx="10" fill="${bg}" stroke="#c9a77a" stroke-width="2"/><text x="24" y="33" font-size="22" text-anchor="middle">${e}</text>`;
  Object.assign(TB_IC, { pvt: ic('🔢', '#eaf3ff'), cmpb: ic('⚖️', '#fff3dc'), jline: ic('🐸', '#e9f8e0'), times99: ic('✖️', '#fdeaf2'), areamul: ic('🟩', '#effae8'), obj: ic('🧺', '#fff3dc'), laws: ic('🔀', '#f2ecff'), divchk: ic('🔍', '#eaf3ff'), sieve: ic('🧹', '#fff6e0'), primesort: ic('🗂️', '#f2ecff'), pexp: ic('🌳', '#e9f8e0'), fjudge: ic('🔎', '#fdeaf2'), pay: ic('🪙', '#fff6e0'), trees: ic('🌳', '#e9f8e0'), chick: ic('🐔', '#fff3dc'), pattern: ic('🔁', '#eaf3ff'), backw: ic('⏪', '#f2ecff'), tcalc: ic('⏰', '#fdeaf2'), cal: ic('📅', '#eaf3ff'), tally: ic('✍️', '#fff6e0'), avg: ic('📊', '#effae8'), chance: ic('🎲', '#fdeaf2'), oddeven: ic('👫', '#fff3dc'), zbox: ic('📦', '#fff6e0'), rtab: ic('⚖️', '#eaf3ff'), tape: ic('📏', '#fdeaf2') });
  Object.assign(TB_CAT, { pvt: 'num', cmpb: 'num', jline: 'num', times99: 'num', areamul: 'num', obj: 'num', laws: 'num', divchk: 'num', sieve: 'num', primesort: 'num', pexp: 'num', fjudge: 'frac', pay: 'meas', trees: 'num', chick: 'num', pattern: 'num', backw: 'num', tcalc: 'meas', cal: 'meas', tally: 'stat', avg: 'stat', chance: 'stat', oddeven: 'num', zbox: 'num', rtab: 'frac', tape: 'num' });
  Object.assign(MD_IO, { pvt: { acc: ['int', 'dec'], load: v => TOOLS.pvt._mk(MV.str(v)) }, cmpb: { acc: ['int', 'dec', 'frac', 'mixed'], add: (S, v) => { if (S.it.length >= 8) S.it.shift(); S.it.push(JSON.stringify(v)); S.ok = null; S.ord = []; if (S.it.length > 2) S.mode = 'sort'; } }, jline: { acc: ['int', 'dec'] }, times99: { acc: ['int'] }, areamul: { acc: ['int'] }, obj: { acc: ['int'] }, laws: { acc: ['int', 'dec'] }, divchk: { acc: ['int'], add: (S, v) => { S.N = Number(v.n); S.sh = 0; } },
    pexp: { acc: ['int'], add: (S, v) => { S.N = Number(v.n); S.sh = 0; } }, fjudge: { acc: ['frac', 'mixed'], add: (S, v) => { S.v = JSON.stringify(v); S.k = ''; S.s = ''; } }, pay: { acc: ['int'], add: (S, v) => { S.price = Number(v.n); S.sh = 0; } }, trees: { acc: ['int'] }, pattern: { acc: ['int', 'dec'], add: (S, v) => { S.s.push(MV.str(v)); S.k = 0; } }, oddeven: { acc: ['int'], add: (S, v) => { S.N = Number(v.n); S.sh = 0; } },
    zbox: { acc: ['int', 'dec'], add: (S, v) => { S.b.push(MV.toDec(v).s); } }, avg: { acc: ['int'], add: (S, v) => { if (S.v.length < 8) S.v.push(Number(v.n)); } }, rtab: { acc: ['int', 'dec', 'frac'], slots: 3, tags: ['ratio', 'scale', 'discount'] }, tape: { acc: ['int', 'dec'], slots: 2, tags: ['add', 'sub', 'mul', 'mixed_ops'] } });
  MD_TOOLS.push('rtab', 'tape');
  LV_OF.A.push('pvt', 'cmpb', 'jline', 'times99', 'areamul', 'obj', 'sieve', 'primesort', 'fjudge', 'pay', 'trees', 'chick', 'avg', 'chance', 'oddeven', 'zbox', 'tally', 'cal'); LV_OF.C.push('laws', 'divchk', 'pexp', 'pattern', 'backw', 'tcalc', 'rtab', 'tape');
  /* 題目概念 → 新工具 */
  Object.assign(MD_CT, { placev: ['pvt', 'base10', 'zbox'], compare: ['cmpb', 'jline'], oddeven: ['oddeven'], laws: ['laws', 'mdcalc'], divisible: ['divchk', 'fpair'], tree: ['trees'], chickrab: ['chick'], pattern: ['pattern'], backward: ['backw'], tape: ['tape'], money: ['pay'], calendar: ['cal'], prob: ['chance'], avgc: ['avg', 'chart'], times: ['times99', 'array'] });
  ['factors', 'multiples'].forEach(k => MD_CT[k].push('divchk')); MD_CT.primecomp.unshift('primesort', 'sieve'); MD_CT.prime.push('pexp'); MD_CT.fconv.push('fjudge'); MD_CT.ratio.push('rtab'); MD_CT.time.unshift('tcalc'); MD_CT.stat.push('tally'); MD_CT.mul.push('areamul', 'jline'); MD_CT.add.push('obj', 'jline'); MD_CT.sub.push('obj', 'jline'); MD_CT.div.push('obj'); MD_CT.decimal.push('pvt', 'jline');
  Object.assign(MD_CZH, { placev: '位值', compare: '比大小／排序', oddeven: '奇數偶數', laws: '運算律', divisible: '整除', tree: '植樹問題', chickrab: '雞兔同籠', pattern: '規律', backward: '逆推', tape: '線段圖（和差和倍）', money: '付錢找零', calendar: '日曆', prob: '可能性', avgc: '平均數', times: '九九乘法' });
  const QC0 = qConcepts; qConcepts = function (q) { const c = QC0(q), t = (q.text || '').replace(/<[^>]+>/g, ' '), U = k => { if (!c.includes(k)) c.unshift(k); }, A = k => { if (!c.includes(k)) c.push(k); };
    if (/雞.{0,12}兔|兔.{0,12}雞|頭.{0,20}腳/.test(t)) U('chickrab'); if (/種樹|植樹|每隔|間隔|路燈|兩端|一端/.test(t) && /公尺|公分|段/.test(t)) U('tree'); if (/規律|下一個數|第\s*\d+\s*個(數|圖)|依照.{0,4}規律/.test(t) || (/[，,、]\s*\d+\s*[，,、]\s*\d+\s*[，,、]/.test(t) && /[（(]\s*[）)]|□|下一/.test(t) && !/[×÷＋－]|組成/.test(t))) U('pattern');
    if (/原來|原本|一開始/.test(t) && /(加|減|乘|除|用掉|吃掉|給了).{0,20}(得到|剩下|還剩|結果|變成)/.test(t)) U('backward'); if ((/和是|和為|兩數的和|兩數的差/.test(t)) || (/(共|合起來|一共)/.test(t) && /比.{0,10}(多|少)\s*\d|是.{0,8}的\s*\d+\s*倍/.test(t)) || (/年齡|\d\s*歲/.test(t) && /倍/.test(t))) U('tape');
    if (/奇數|偶數/.test(t)) U('oddeven'); if (/交換律|結合律|分配律|簡便|簡單的方法算/.test(t)) U('laws'); if (/整除|能被|的倍數嗎/.test(t)) A('divisible'); if (/位值|萬位|億|兆|千位|百位|十位|個位|位數|每一位|記作|讀作|寫作/.test(t) && !/取概數|四捨五入|無條件/.test(t)) { A('placev'); ['mul', 'add', 'sub', 'div'].forEach(k => { const i = c.indexOf(k); if (i >= 0 && !/[×÷＋－+\-]/.test(t)) c.splice(i, 1); }); }
    if (/最大|最小|比較|＞|＜|大於|小於|排排看|由大到小|由小到大|哪一個(大|小|多|少)/.test(t) && !/公因|公倍|分數/.test(t) && !c.includes('fcmp')) A('compare'); if (/找回|找錢|找零|付了?\s*\d+\s*元|付錢/.test(t)) U('money'); if (/星期[一二三四五六日天]|月\s*\d+\s*日|日曆|幾月幾日/.test(t)) A('calendar'); if (/可能性|機率|擲|骰子|抽到|轉盤/.test(t)) A('prob'); if (/平均數|平均分數|平均成績/.test(t) || (/平均/.test(t) && (t.match(/\d+(?:\.\d+)?/g) || []).length >= 3 && !/平均(分|存|放|裝|發|\s*1|\s*一|每)|分給|發給|撲滿|還剩/.test(t))) U('avgc'); if (/九九|乘法表/.test(t)) A('times'); return c; };
}
/* 解題策略題（和差、雞兔、植樹、逆推、規律、付錢）：策略工具當主要工具 */
{ const MT0 = mdTiers; mdTiers = function (q, A, list, sug) { const T = MT0(q, A, list, sug); const k = T.rel[0]; if (['tape', 'chickrab', 'tree', 'backward', 'pattern', 'money'].includes(T.cs[0]) && k && T.S !== k && !mdSlotsC(q)) { T.A = [T.S].concat(T.A).filter(x => x && x !== k).slice(0, 3); T.S = k; } return T; }; }
/* 策略題不再自動放直式除法圖（和題目要的想法不同），改由策略工具帶領 */
{ const L1 = ldivOf; ldivOf = function (q) { try { const c = qConcepts(q); if (['tape', 'chickrab', 'tree', 'backward', 'pattern'].includes(c[0])) return null; } catch (e) { } return L1(q); }; }
{ const V1 = autoVis; autoVis = function (q, A) { try { const c = qConcepts(q); if (['tape', 'chickrab', 'tree', 'backward', 'pattern'].includes(c[0])) return; } catch (e) { } return V1(q, A); }; }
/* 各年級開放新引擎（依清單建議年級） */
{ const add = (gs, ks) => gs.forEach(g => { if (TB_GRADE[g]) ks.forEach(k => { if (!TB_GRADE[g].includes(k)) TB_GRADE[g].push(k); }); });
  add([1, 2, 3, 4, 5, 6], ['pvt', 'cmpb', 'jline', 'obj', 'zbox', 'pay', 'tcalc', 'cal', 'tally', 'chance', 'pattern']); add([2, 3], ['times99', 'oddeven']); add([3, 4, 5, 6], ['areamul', 'avg', 'backw', 'tape', 'trees', 'chick']); add([4, 5, 6], ['laws']); add([3, 4, 5, 6], ['fjudge']); add([5, 6], ['divchk', 'sieve', 'primesort', 'pexp', 'rtab']); }
/* ================= 179 項工具清單 → 共用引擎 =================
 * [編號, 名稱, 分類, 年級起, 年級迄, 引擎, 模式] ；引擎是 null 的代表「規劃中」 */
const T179_CAT = ['數字與位值', '四則運算', '因數與倍數', '分數工具', '小數與概數', '比例與應用', '等量公理與解題', '平面幾何', '周長與面積', '立體與體積', '測量與時間', '統計與資料'];
const T179 = [
  [1, '數字積木', 0, 1, 2, 'obj', 'add'], [2, '十格板', 0, 1, 2, 'tenframe'], [3, '位值表', 0, 1, 6, 'pvt'], [4, '數字拆解板', 0, 1, 4, 'pvt'], [5, '滿十交換板', 0, 1, 3, 'base10'], [6, '退位拆解板', 0, 1, 3, 'base10'], [7, '數字大小比較板', 0, 1, 6, 'cmpb', 'cmp'], [8, '數字排序板', 0, 1, 6, 'cmpb', 'sort'], [9, '整數數線', 0, 1, 6, 'nline'], [10, '數字壓縮箱', 0, 1, 6, 'zbox'], [11, '大數位值表', 0, 4, 6, 'pvt'], [12, '奇數偶數配對板', 0, 2, 3, 'oddeven'],
  [13, '加法合併板', 1, 1, 3, 'obj', 'add'], [14, '減法移除板', 1, 1, 3, 'obj', 'sub'], [15, '加法數線', 1, 1, 3, 'jline'], [16, '減法數線', 1, 1, 3, 'jline'], [17, '加法直式板', 1, 1, 6, 'vboard'], [18, '減法直式板', 1, 1, 6, 'vboard'], [19, '乘法陣列板', 1, 2, 4, 'array'], [20, '乘法數線', 1, 2, 4, 'jline'], [21, '九九乘法板', 1, 2, 3, 'times99'], [22, '乘法直式板', 1, 3, 6, 'vboard'], [23, '乘法面積模型', 1, 3, 6, 'areamul'], [24, '平均分配板', 1, 2, 6, 'share'], [25, '包含除分組板', 1, 2, 6, 'obj', 'pack'], [26, '除法直式板', 1, 3, 6, 'divfac'], [27, '餘數操作板', 1, 3, 6, 'obj', 'rem'], [28, '乘除互逆板', 1, 3, 6, 'fpair'], [29, '四則運算順序板', 1, 4, 6, 'fcalc'], [30, '運算律拆解板', 1, 4, 6, 'laws'],
  [31, '因數配對板', 2, 3, 6, 'fpair'], [32, '因數積木板', 2, 4, 6, 'facblock'], [33, '因數清單板', 2, 4, 6, 'fpair'], [34, '倍數跳躍數線', 2, 3, 6, 'jline'], [35, '倍數棋盤', 2, 4, 6, 'hboard'], [36, '整除判斷板', 2, 5, 6, 'divchk'], [37, '質數合數分類板', 2, 5, 6, 'primesort'], [38, '質數篩選板', 2, 5, 6, 'sieve'], [39, '質因數分解樹', 2, 5, 6, 'ftree'], [40, '質因數短除法', 2, 5, 6, 'sdiv'], [41, '公因數雙圈板', 2, 5, 6, 'venn'], [42, '公倍數雙數線', 2, 5, 6, 'rabbits'], [43, '最大公因數短除法', 2, 5, 6, 'mdgl'], [44, '最小公倍數短除法', 2, 5, 6, 'mdgl'], [45, '質因數指數整理板', 2, 6, 6, 'pexp'],
  [46, '分數圓', 3, 2, 6, 'fpie'], [47, '分數條', 3, 2, 6, 'fbar'], [48, '分數方格板', 3, 3, 6, 'farea'], [49, '單位分數工具', 3, 2, 4, 'fcake'], [50, '分數數線定位板', 3, 3, 6, 'fnline'], [51, '真分數判斷板', 3, 3, 5, 'fjudge'], [52, '假分數判斷板', 3, 3, 5, 'fjudge'], [53, '假分數轉帶分數', 3, 3, 6, 'mdmix'], [54, '帶分數轉假分數', 3, 3, 6, 'mdmix'], [55, '等值分數板', 3, 3, 6, 'fcake'], [56, '擴分工具', 3, 4, 6, 'mdsimp'], [57, '約分工具', 3, 4, 6, 'mdsimp'], [58, '最簡分數工具', 3, 4, 6, 'fjudge'], [59, '通分工具', 3, 5, 6, 'mdlcd'], [60, '同分母分數加法', 3, 3, 6, 'fcake'], [61, '同分母分數減法', 3, 3, 6, 'fcake'], [62, '異分母分數加法', 3, 5, 6, 'mdadd'], [63, '異分母分數減法', 3, 5, 6, 'mdadd'], [64, '分數乘法面積板', 3, 5, 6, 'farea'], [65, '分數除法板', 3, 6, 6, 'fcut'], [66, '倒數轉換板', 3, 6, 6, 'recip'], [67, '分數大小比較板', 3, 3, 6, 'cmpb', 'cmp'],
  [68, '小數位值表', 4, 3, 6, 'pvt'], [69, '小數方格板', 4, 3, 6, 'grid100'], [70, '小數數線', 4, 3, 6, 'jline'], [71, '小數大小比較板', 4, 3, 6, 'cmpb', 'cmp'], [72, '小數加法直式', 4, 3, 6, 'vboard'], [73, '小數減法直式', 4, 3, 6, 'vboard'], [74, '小數乘法板', 4, 5, 6, 'vboard'], [75, '小數除法板', 4, 5, 6, 'dec'], [76, '分數小數轉換板', 4, 4, 6, 'mddec'], [77, '四捨五入工具', 4, 4, 6, 'round'], [78, '無條件捨去工具', 4, 4, 6, 'round'], [79, '無條件進入工具', 4, 4, 6, 'round'],
  [80, '比與比值工具', 5, 6, 6, 'ratio'], [81, '等比工具', 5, 6, 6, 'scale2'], [82, '最簡整數比工具', 5, 6, 6, 'scale2'], [83, '比例式工具', 5, 6, 6, 'rtab', '比例式'], [84, '正比關係板', 5, 6, 6, 'rtab', '正比'], [85, '基準量工具', 5, 5, 6, 'qcomp'], [86, '比較量工具', 5, 5, 6, 'qcomp'], [87, '倍數關係工具', 5, 4, 6, 'qcomp'], [88, '百分率工具', 5, 5, 6, 'grid100'], [89, '百分率轉換工具', 5, 5, 6, 'mddec'], [90, '打折工具', 5, 5, 6, 'shop'], [91, '折扣金額工具', 5, 5, 6, 'shop'], [92, '原價反推工具', 5, 5, 6, 'shop'], [93, '購物付款工具', 5, 1, 6, 'pay'], [94, '找零工具', 5, 1, 6, 'pay'], [95, '單價數量總價板', 5, 3, 6, 'rtab', '單價'], [96, '比例尺工具', 5, 6, 6, 'scalemap'], [97, '按比例分配工具', 5, 6, 6, 'rtab', '分配'],
  [98, '等量公理天平', 6, 6, 6, 'eqbal'], [99, '等式變形板', 6, 6, 6, 'castle'], [100, '未知數填空板', 6, 1, 6, 'mdcalc'], [101, '逆推解題板', 6, 3, 6, 'backw'], [102, '線段圖工具', 6, 3, 6, 'tape'], [103, '和差問題工具', 6, 4, 6, 'tape', '和差'], [104, '和倍問題工具', 6, 4, 6, 'tape', '和倍'], [105, '差倍問題工具', 6, 4, 6, 'tape', '差倍'], [106, '年齡問題工具', 6, 4, 6, 'tape', '年齡'], [107, '雞兔同籠工具', 6, 4, 6, 'chick'], [108, '植樹問題工具', 6, 3, 6, 'trees'], [109, '規律推理工具', 6, 1, 6, 'pattern'],
  [110, '基本圖形分類板', 7, 1, 3, null], [111, '七巧板', 7, 1, 4, null], [112, '幾何釘板', 7, 2, 5, null], [113, '直線線段射線板', 7, 3, 4, null], [114, '平行線工具', 7, 4, 4, null], [115, '垂直線工具', 7, 4, 4, null], [116, '角度旋轉板', 7, 3, 5, 'protractor'], [117, '量角器', 7, 4, 6, 'protractor'], [118, '三角形分類板', 7, 4, 5, null], [119, '三角形內角和工具', 7, 4, 5, null], [120, '四邊形分類板', 7, 4, 5, null], [121, '線對稱工具', 7, 5, 6, null], [122, '圓規工具', 7, 3, 6, 'circle'], [123, '圓形構造板', 7, 3, 6, 'circle'], [124, '圖形旋轉工具', 7, 5, 6, null], [125, '圖形平移工具', 7, 5, 6, null], [126, '放大縮小工具', 7, 6, 6, null], [127, '相似圖形比較板', 7, 6, 6, null], [128, '扇形操作板', 7, 6, 6, 'protractor'], [129, '圖形切割合併工具', 7, 4, 6, 'area'],
  [130, '周長測量板', 8, 3, 5, 'area'], [131, '面積方格板', 8, 3, 6, 'area'], [132, '正方形面積板', 8, 4, 6, 'area'], [133, '長方形面積板', 8, 4, 6, 'area'], [134, '三角形面積板', 8, 5, 6, null], [135, '平行四邊形面積板', 8, 5, 6, null], [136, '梯形面積板', 8, 5, 6, null], [137, '複合圖形面積板', 8, 5, 6, 'area'], [138, '圓周長工具', 8, 6, 6, 'unroll'], [139, '圓面積工具', 8, 6, 6, 'circle'], [140, '扇形面積工具', 8, 6, 6, 'circle'], [141, '面積單位換算板', 8, 5, 6, 'unit'],
  [142, '立體積木建造板', 9, 1, 6, 'cube'], [143, '立體圖形分類板', 9, 1, 6, null], [144, '立體展開圖工具', 9, 5, 6, 'net'], [145, '立體三視圖工具', 9, 5, 6, null], [146, '正方體體積板', 9, 5, 6, 'cube'], [147, '長方體體積板', 9, 5, 6, 'cube'], [148, '複合體積工具', 9, 5, 6, 'cube'], [149, '表面積工具', 9, 5, 6, 'net'], [150, '柱體體積工具', 9, 6, 6, 'cube'], [151, '容量量杯工具', 9, 2, 6, 'cup'], [152, '排水體積工具', 9, 5, 6, null], [153, '體積容量換算板', 9, 5, 6, 'unit'],
  [154, '虛擬直尺', 10, 1, 4, 'ruler'], [155, '虛擬捲尺', 10, 2, 4, 'ruler'], [156, '長度換算板', 10, 2, 6, 'unit'], [157, '虛擬天平', 10, 2, 4, 'balance'], [158, '電子秤工具', 10, 3, 4, 'balance'], [159, '重量換算板', 10, 3, 6, 'unit'], [160, '容量換算板', 10, 3, 6, 'unit'], [161, '互動時鐘', 10, 1, 4, 'clock'], [162, '電子時鐘轉換板', 10, 3, 4, 'tcalc', '24'], [163, '時間加法工具', 10, 3, 6, 'tcalc', 'add'], [164, '時間減法工具', 10, 3, 6, 'tcalc', 'sub'], [165, '時間經過工具', 10, 2, 6, 'tcalc', 'diff'], [166, '日曆工具', 10, 1, 6, 'cal'], [167, '速率工具', 10, 6, 6, 'speed'], [168, '距離工具', 10, 6, 6, 'speed'], [169, '行程時間工具', 10, 6, 6, 'speed'],
  [170, '資料分類板', 11, 1, 3, 'primesort'], [171, '正字記號統計板', 11, 2, 4, 'tally'], [172, '統計表工具', 11, 2, 6, 'chart'], [173, '象形圖工具', 11, 2, 3, 'chart'], [174, '長條圖工具', 11, 3, 6, 'chart'], [175, '折線圖工具', 11, 4, 6, 'chart'], [176, '圓形圖工具', 11, 6, 6, 'chart'], [177, '平均數工具', 11, 5, 6, 'avg'], [178, '可能性工具', 11, 5, 6, 'chance'], [179, '資料比較工具', 11, 4, 6, 'chart']
];
T179[169][5] = null;   // 資料分類板：分類用的是圖片物件，和質數分類板不同，排到下一批
/* 清單裡的模式 → 打開引擎時切換 */
function t9Mode(k, m) { const S = TB.S; if (!S || !m) return; try { if (['obj', 'cmpb', 'tcalc'].includes(k)) TOOLS[k].act(S, 'mode', m); else if (['rtab', 'tape'].includes(k)) { S.op = m; mdReset(S); } else if (k === 'round' && TOOLS.round.act) TOOLS.round.act(S, 'rule', m); } catch (e) { } }
const t9Off = () => new Set(TBSET.t179off || []);
const t9Engines = () => { const off = t9Off(), on = new Set(); T179.forEach(r => { if (r[5] && !off.has(r[0])) on.add(r[5]); }); return on; };
/* 老師關掉的工具（某引擎的清單項目全部關掉）就不出現在工具箱 */
{ const AL1 = tbAllowed; tbAllowed = function () { const L = AL1(), off = t9Off(); if (!off.size) return L; const on = t9Engines(), mapped = new Set(T179.map(r => r[5]).filter(Boolean)); return L.filter(k => !mapped.has(k) || on.has(k)); };
  /* 搜尋：用清單裡的名稱找（例如「雞兔同籠」「無條件進入」） */
  const D2 = tbDock; tbDock = function (first) { D2(first); const d = document.getElementById('tbdock'); if (d && TB.tab === 'all' && !TB.qry && TB.cat === 'all' && !TB.pg) { const L = tbAllowed(), pr = [...new Set((TBSET.pins || []).concat(mdRecent().slice(0, 3)))].filter(k => L.includes(k) && TOOLS[k]).slice(0, 4), grid = d.querySelector('.tbgrid2'); if (grid && pr.length) grid.insertAdjacentHTML('beforebegin', `<div class="tbrecent"><small>📌 常用・最近</small>${pr.map(k => `<button class="tbmini" data-dk="tool" data-v="${k}">${tbIcon(k)}<span>${TOOLS[k].n.replace(/（.*）/, '')}</span></button>`).join('')}</div>`); } if (!d || TB.tab !== 'all' || !TB.qry) return; const g = (TB.A || {}).grade || 4, L = tbAllowed(), off = t9Off(), hits = T179.filter(r => r[5] && TOOLS[r[5]] && !off.has(r[0]) && r[1].includes(TB.qry) && L.includes(r[5])), grid = d.querySelector('.tbgrid2'); if (!grid || !hits.length) return;
    const seen = new Set([...grid.querySelectorAll('[data-v]')].map(x => x.dataset.v + '|')); grid.insertAdjacentHTML('afterbegin', hits.slice(0, 8).map(r => `<button class="tbcard2" data-dk="tool" data-v="${r[5]}" data-mode="${r[6] || ''}" title="${r[1]}（${TOOLS[r[5]].n}）">${tbIcon(r[5])}<span>${r[1]}</span><em class="tier tB">#${r[0]}</em></button>`).join('')); const pg = d.querySelector('.tbpg'); if (pg) pg.remove(); };
  const DC2 = tbDockClick; tbDockClick = function (e) { const b = e.target.closest('[data-dk="tool"]'); const m = b && b.dataset.mode; const r = DC2(e); if (m && TB.k === b.dataset.v) { t9Mode(TB.k, m); tbRender(); } return r; }; }
/* ---------- 🧰 數學工具管理板（教師） ---------- */
function t9Manager(cat = 0) {
  const off = t9Off(), on = T179.filter(r => !off.has(r[0])).length, ok = T179.filter(r => r[5]).length;
  const list = T179.filter(r => r[2] === cat).map(r => `<label class="t9it ${r[5] ? '' : 'plan'}"><input type="checkbox" data-t9="${r[0]}" ${off.has(r[0]) ? '' : 'checked'}><b>${r[0]}</b><span>${r[1]}</span><small>${r[3] === r[4] ? r[3] : r[3] + '～' + r[4]} 年級</small><em>${r[5] ? `✅ ${TOOLS[r[5]] ? TOOLS[r[5]].n.replace(/（.*）/, '') : r[5]}${r[6] ? '・' + r[6] : ''}` : '🛠 規劃中'}</em></label>`).join('');
  modal(`<h2>🧰 數學工具管理板</h2><p class="tbnote">清單共 179 項，對應到 ${new Set(T179.map(r => r[5]).filter(Boolean)).size} 套共用引擎；已可使用 <b>${ok}</b> 項，${179 - ok} 項規劃中（平面幾何、立體三視圖等）。取消勾選的項目，在工具箱裡就不會出現（同一個引擎的項目全部取消才會隱藏）。</p>
    <div class="t9cats">${T179_CAT.map((n, i) => `<button class="${i === cat ? 'on' : ''}" data-t9c="${i}">${n}<small>${T179.filter(r => r[2] === i).length} 項</small></button>`).join('')}</div>
    <div class="tbrow"><b>已選取 ${on} / 179</b><span class="grow"></span><button class="btn sm" id="t9all">全選本類</button><button class="btn sm" id="t9none">本類全部取消</button><button class="btn sm" id="t9copy">📋 複製已選取的工具清單</button></div><div class="t9list">${list}</div>`, 't9mgr');
  const box = document.getElementById('mbox'), save = () => { tbSaveSet(); if (TB.q) { TB.list = tbAllowed(); tbDock(); } };
  box.querySelectorAll('[data-t9c]').forEach(b => b.onclick = () => t9Manager(+b.dataset.t9c));
  box.querySelectorAll('[data-t9]').forEach(x => x.onchange = () => { const s = t9Off(), n = +x.dataset.t9; if (x.checked) s.delete(n); else s.add(n); TBSET.t179off = [...s]; save(); t9Manager(cat); });
  const setAll = v => { const s = t9Off(); T179.filter(r => r[2] === cat).forEach(r => v ? s.delete(r[0]) : s.add(r[0])); TBSET.t179off = [...s]; save(); t9Manager(cat); };
  document.getElementById('t9all').onclick = () => setAll(true); document.getElementById('t9none').onclick = () => setAll(false);
  document.getElementById('t9copy').onclick = () => { const s = t9Off(), txt = T179_CAT.map((c, i) => `【${c}】\n` + T179.filter(r => r[2] === i && !s.has(r[0])).map(r => `${r[0]}. ${r[1]}（${r[3]}～${r[4]} 年級）${r[5] ? '' : '［規劃中］'}`).join('\n')).join('\n\n'); try { navigator.clipboard.writeText(txt).then(() => toast('📋 已複製清單'), () => toast('瀏覽器不允許複製')); } catch (e) { toast('瀏覽器不允許複製'); } };
}
{ const S3 = tbSettings; tbSettings = function () { S3(); if (!tbTeach) return; const box = document.getElementById('mbox'); if (!box) return; const d = document.createElement('div'); d.innerHTML = `<h3>🧰 179 項數學工具</h3><div class="tbrow"><button class="btn sm" id="t9mgo">🧰 數學工具管理板（勾選要開放的工具）</button></div>`; box.appendChild(d); d.querySelector('#t9mgo').onclick = () => t9Manager(0); }; }

/* ================= 🐔🐰 兔兔與小雞的神祕農場（雞兔同籠共用引擎） =================
 * 同一套引擎處理：雞兔（腳數）、鴨狗、昆蟲（6／8 腳）、腳踏車汽車（輪子）、郵票、硬幣、票價、文具、麵包價錢…
 * 替換法與列表法都要求學生實際調整數量；大數字可先玩簡化題，再回到原題。 */
const FR_TH = [
  [/小雞|雞/, '小雞', 2, 'cr_chick', '🐔'], [/兔/, '兔子', 4, 'cr_rabbit', '🐰'], [/鴨/, '鴨子', 2, '', '🦆'], [/鵝/, '鵝', 2, '', '🪿'], [/鳥/, '小鳥', 2, '', '🐦'], [/狗/, '小狗', 4, '', '🐶'], [/貓/, '小貓', 4, '', '🐱'],
  [/羊/, '羊', 4, '', '🐑'], [/牛/, '牛', 4, '', '🐮'], [/豬/, '豬', 4, '', '🐷'], [/螞蟻/, '螞蟻', 6, '', '🐜'], [/蜻蜓/, '蜻蜓', 6, '', '🪰'], [/蜘蛛/, '蜘蛛', 8, '', '🕷️'], [/甲蟲|獨角仙/, '甲蟲', 6, '', '🪲'],
  [/三輪車/, '三輪車', 3, '', '🛺'], [/腳踏車|單車|自行車/, '腳踏車', 2, '', '🚲'], [/機車/, '機車', 2, '', '🛵'], [/汽車|轎車/, '汽車', 4, '', '🚗'], [/三角形/, '三角形', 3, '', '🔺'], [/正方形|四邊形/, '正方形', 4, '', '🟦']];
const FR_IMG = [[/菠蘿/, 'br_melon'], [/肉鬆/, 'br_floss'], [/甜甜圈/, 'br_donut'], [/馬芬|杯子蛋糕/, 'br_muffin'], [/可頌/, 'br_croissant'], [/三明治/, 'br_sandwich'], [/熱狗/, 'br_hotdog'], [/肉桂/, 'br_cinnamon'], [/熊/, 'br_bear'], [/蛋糕/, 'br_cake'], [/雞/, 'cr_chick'], [/兔/, 'cr_rabbit'], [/紅蘿蔔|蘿蔔/, 'cr_carrot']];
const FR_EM = [[/郵票/, '📮'], [/鉛筆/, '✏️'], [/藍筆|原子筆/, '🖊️'], [/紅筆/, '🖍️'], [/筆/, '🖊️'], [/學生票|兒童票/, '🎟️'], [/票/, '🎫'], [/麵包/, '🍞'], [/飲料|果汁/, '🧃'], [/糖/, '🍬'], [/房/, '🏠'], [/靶/, '🎯'], [/包/, '🎁'], [/本|書/, '📘'], [/球/, '⚽']];
function frIc(it, sz) { if (it.img && SC_DIM[it.img]) { const [w, h] = SC_DIM[it.img]; return `<svg class="frsvg" viewBox="0 0 ${w} ${h}" width="${sz}" height="${(sz * h / w).toFixed(0)}"><use href="#sc-${it.img}"/></svg>`; } if (it.coin) return `<span class="frcoin" style="width:${sz}px;height:${sz}px">${t9Coin(it.coin)}</span>`; return `<i class="frem" style="font-size:${Math.round(sz * .82)}px">${it.em || '📦'}</i>`; }
const frLook = nm => { const im = FR_IMG.find(([r]) => r.test(nm)), em = FR_EM.find(([r]) => r.test(nm)); return { img: im ? im[1] : '', em: em ? em[1] : '📦' }; };
/* 題目辨識：兩種物件、各自的單位數量、總個數、總數量（腳／輪／元…），並用整數解驗證 */
function frParse(q) {
  const t = (q && q.text || '').replace(/<[^>]+>/g, ' ').replace(/[，、。]/g, m => m).replace(/\s+/g, ' ');
  const ok = P => { const d = P.u[1] - P.u[0]; if (!d || P.N <= 0) return null; const b = (P.T - P.u[0] * P.N) / d; if (!Number.isInteger(b) || b < 0 || b > P.N) return null; P.sol = [P.N - b, b]; return P; };
  /* 腳／輪子／邊 */
  const legs = t.match(/(\d+)\s*(隻|條)?\s*腳/), wheels = t.match(/(\d+)\s*(個)?\s*輪/), edges = t.match(/(\d+)\s*(條)?\s*邊/);
  const head = t.match(/(\d+)\s*(個|顆)\s*頭/) || t.match(/共\s*(有)?\s*(\d+)\s*(隻|輛|台|個)(?!\s*腳)/);
  if ((legs || wheels || edges) && head) { const N = +(head[2] && /\d/.test(head[2]) ? head[2] : head[1]), T = +(legs || wheels || edges)[1];
    const found = []; FR_TH.forEach(th => { const m = t.match(th[0]); if (m && !found.some(f => f[1] === th[1])) found.push([m.index, ...th]); }); found.sort((a, b) => a[0] - b[0]);
    let K = found.slice(0, 2).map(f => ({ nm: f[2], u: f[3], img: f[4], em: f[5] })); if (K.length < 2) K = [{ nm: '小雞', u: 2, img: 'cr_chick', em: '🐔' }, { nm: '兔子', u: 4, img: 'cr_rabbit', em: '🐰' }];
    if (K[0].u > K[1].u) K.reverse(); const unit = legs ? '腳' : wheels ? '輪子' : '邊', cnt = legs ? '隻' : wheels ? '輛' : '個';
    return ok({ kind: legs ? 'legs' : wheels ? 'wheels' : 'edges', N, T, u: K.map(k => k.u), it: K, unit, cnt, head: legs ? '頭' : cnt }); }
  /* 價錢、郵票、硬幣、票價（兩種單價＋總個數＋總金額） */
  const yen = [...t.matchAll(/(\d+)\s*元/g)]; if (yen.length < 3) return null; const stop = /^(共|付|得|收|花|賣|買|總|了|和|及|與|跟|每|是)/;
  const nameOf = (m, other) => { const pre = (t.slice(Math.max(0, m.index - 6), m.index).match(/([一-龥]{1,5})\s*$/) || [])[1] || '', suf = (t.slice(m.index + m[0].length, m.index + m[0].length + 6).match(/^\s*([一-龥]{1,4})/) || [])[1] || '';
    let p = pre.replace(/^.*?(和|、|及|與|每|一個|一張|一枝|一包)/, ''); if (p && !stop.test(p) && !/^[共付得收花賣買]/.test(p)) return p; const noun = (suf.replace(/^(和|及|與|跟|、)/, '') || other || '').replace(/(共|各|一|，).*$/, ''); return `${m[1]} 元${noun}`; };
  const u = [+yen[0][1], +yen[1][1]], cntM = t.match(/(?:共|賣|買|有)\s*(?:賣|買|了)?\s*(\d+)\s*(個|張|枝|隻|件|包|本|人|輛|枚|杯|盒)/);
  const totM = [...t.matchAll(/(?:付|得|收|花|共|賣得|總共|一共)\s*(?:了)?\s*(\d+)\s*元/g)].filter(m => +m[1] !== u[0] && +m[1] !== u[1]).pop();
  if (!cntM || !totM) return null; const suf1 = (t.slice(yen[1].index + yen[1][0].length).match(/^\s*([一-龥]{1,3})/) || [])[1] || '';
  const coin = /硬幣|錢幣/.test(t), n0 = nameOf(yen[0], suf1.replace(/(共|各).*$/, '')), n1 = nameOf(yen[1]);
  const it = [n0, n1].map((nm, i) => coin && [1, 5, 10, 50].includes(u[i]) ? { nm: `${u[i]} 元硬幣`, coin: u[i] } : Object.assign({ nm }, frLook(nm)));
  return ok({ kind: 'money', N: +cntM[1], T: +totM[1], u, it, unit: '元', cnt: cntM[2], head: cntM[2] });
}
/* 簡化題：保留同樣的單位數量（數學結構不變），只把總個數縮小 */
function frSmall(P, n) { const [, b] = P.sol; let b2 = Math.round(b * n / P.N); if (b > 0) b2 = Math.max(1, b2); if (b < P.N) b2 = Math.min(n - 1, b2); b2 = Math.max(0, Math.min(n, b2)); const Q = Object.assign({}, P, { N: n, T: P.u[0] * (n - b2) + P.u[1] * b2, sol: [n - b2, b2] }); return Q; }
const FR_MODES = [['swap', '🔄 替換法'], ['table', '📋 列表法']];
TOOLS.chick = { n: '兔兔與小雞的神祕農場', ic: '🐔', tip: '點動物（或拖到另一邊）就會換成另一種，頭數不變、腳數會跟著變。試著用替換法或列表法，自己找出剛好符合目標的數量。數字太大時，先玩簡化題，再回到原題用同樣的方法。',
  init(q) { let P = frParse(q); const real = !!P; if (!P) { const t = (q && q.text || '').replace(/<[^>]+>/g, ''), h = t.match(/(\d+)\s*(個|顆)?\s*頭/), l = t.match(/(\d+)\s*(隻|條)?\s*腳/); P = { kind: 'legs', N: h ? +h[1] : 5, T: l ? +l[1] : 14, u: [2, 4], it: [{ nm: '小雞', img: 'cr_chick', em: '🐔' }, { nm: '兔子', img: 'cr_rabbit', em: '🐰' }], unit: '腳', cnt: '隻', head: '頭' }; const b = (P.T - 2 * P.N) / 2; P.sol = Number.isInteger(b) && b >= 0 && b <= P.N ? [P.N - b, b] : null; if (!P.sol) Object.assign(P, { N: 5, T: 14, sol: [3, 2] }); }
    const st = []; if (P.N > 12) { st.push(['s1', '簡化練習', frSmall(P, 5)]); if (P.N > 24) st.push(['s2', '基礎練習', frSmall(P, 10)]); } st.push(['o', '原始題目', P]);
    return { st: st.map(s => [s[0], s[1], JSON.stringify(s[2])]), cur: st.length - 1, b: 0, mode: 'swap', rows: [], won: false, done: {}, real, fx: 0 }; },
  _P: S => JSON.parse(S.st[S.cur][2]),
  html(S) { const P = TOOLS.chick._P(S), [A, B] = P.it, a = P.N - S.b, val = a * P.u[0] + S.b * P.u[1], d = P.u[1] - P.u[0], isO = S.st[S.cur][0] === 'o', U = P.unit;
    const stg = S.st.length > 1 ? `<div class="frstg">${S.st.map((s, i) => `<button class="${i === S.cur ? 'on' : ''} ${S.done[s[0]] ? 'ok' : ''}" data-ta="stage" data-tv="${i}">${S.done[s[0]] ? '✔ ' : ''}${s[1]}<small>${JSON.parse(s[2]).N} ${P.head}</small></button>`).join('<i>→</i>')}</div>` : '';
    const modes = `<div class="frmodes">${FR_MODES.map(([k, n]) => tbBtn('mode', k, n.replace('A', A.nm).replace('B', B.nm), S.mode === k ? 'on sm' : 'sm')).join('')}</div>`;
    const sz = P.N <= 8 ? 58 : P.N <= 16 ? 44 : P.N <= 36 ? 32 : 28, many = P.N > 40;
    const sp2 = (k2, w) => SC_DIM[k2] ? frIc({ img: k2 }, w) : '';
    const pen = (k, n) => { const it = P.it[k]; let g = ''; if (many) { const tens = Math.floor(n / 10), ones = n % 10; g = Array.from({ length: Math.min(tens, 12) }, () => `<button class="frbundle" data-ta="sw" data-tv="${k}_10" title="10 ${P.cnt}一組">${frIc(it, 30)}<b>×10</b></button>`).join('') + (tens > 12 ? `<b class="frmore">…共 ${tens} 組</b>` : '') + Array.from({ length: ones }, (_, i) => `<button class="franim k${k} ${S.fx && i === ones - 1 ? 'pop' : ''}" data-ta="sw" data-tv="${k}">${frIc(it, sz)}</button>`).join(''); }
      else g = Array.from({ length: n }, (_, i) => `<button class="franim k${k} ${it.img === 'cr_chick' ? 'chick' : it.img === 'cr_rabbit' ? 'rab' : ''} ${S.fx && i === n - 1 && S.fx === k + 1 ? 'pop' : ''}" data-ta="sw" data-tv="${k}" data-frk="${k}">${frIc(it, sz)}</button>`).join('');
      return `<div class="frpen p${k}" data-frpen="${k}">${P.kind === 'legs' ? `<span class="frdeco">${sp2(k ? 'cr_carrot' : 'cr_nest', k ? 34 : 54)}</span>` : ''}<div class="frph">${frIc(it, 30)}<b>${it.nm}</b><small>每${P.cnt} ${P.u[k]} ${U === '元' ? '元' : U}</small><span>${n} ${P.cnt}・${n * P.u[k]} ${U}</span></div><div class="frgrid ${S.won ? 'win' : ''}">${g || '<small>（空）</small>'}</div></div>`; };
    const stat = `<div class="frstat"><div><small>目前${P.head === '頭' ? '頭數' : '個數'}／目標</small><b>${a + S.b} / ${P.N}</b></div><div class="${val === P.T ? 'ok' : ''}"><small>目前${U === '元' ? '金額' : U + '數'}／目標</small><b>${val} / ${P.T}</b>${S.fx ? `<em class="frd ${S.fx === 2 ? 'up' : 'dn'}">${S.fx === 2 ? '+' : '−'}${Math.abs(d)}</em>` : ''}</div></div>`;
    let tool = '', N = P.N, T = P.T;
    if (S.mode === 'swap') tool = `<div class="tbrow">${tbBtn('sw', '0', `把 1 ${P.cnt}${A.nm}換成${B.nm}（${d > 0 ? '＋' : '－'}${Math.abs(d)}）`, a ? '' : 'off')}${tbBtn('sw', '1', `把 1 ${P.cnt}${B.nm}換成${A.nm}（${d > 0 ? '－' : '＋'}${Math.abs(d)}）`, S.b ? '' : 'off')}</div>${N > 12 ? `<div class="tbrow">${[5, 10].map(k => tbBtn('sw', '0_' + k, `換 ${k} ${P.cnt}→${B.nm}`, a >= k ? 'sm' : 'off sm') + tbBtn('sw', '1_' + k, `換 ${k} ${P.cnt}→${A.nm}`, S.b >= k ? 'sm' : 'off sm')).join('')}</div>` : ''}<small>小提示：每換 1 ${P.cnt}，${U === '元' ? '金額' : U + '數'}就${d > 0 ? '多' : '少'} ${Math.abs(d)}。用 ← → 鍵也可以換。</small>`;
    else { const rows = S.rows.slice(-8); tool = `<div class="tbrow">${tbBtn('sw', '0', `${B.nm} ＋1`)}${tbBtn('sw', '1', `${B.nm} －1`)}${tbBtn('rec', 0, '📝 記錄這一列', 'sm')}</div><table class="t9tab frtab"><tr><th>${A.nm}</th><th>${B.nm}</th><th>${U === '元' ? '金額' : U + '數'}</th><th>和目標差</th></tr>${rows.map(r => `<tr class="${r[2] === T ? 'ok' : ''}"><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[2] === T ? '✔ 剛好' : (r[2] < T ? '少 ' : '多 ') + Math.abs(T - r[2])}</td></tr>`).join('') || '<tr><td colspan="4"><small>每換一次就記一列，看看差距怎麼變</small></td></tr>'}${S.rows.length >= 2 ? `<tr><td colspan="4"><small>發現了嗎？${B.nm}每多 1 ${P.cnt}，${U === '元' ? '金額' : U + '數'}就多 ${d}。</small></td></tr>` : ''}</table>`; }
    const win = S.won ? `<div class="ckwin frwinbox">🎉 ${A.nm} ${a} ${P.cnt}、${B.nm} ${S.b} ${P.cnt}，剛好 ${P.N} ${P.head}、${P.T} ${U}！${isO ? '' : `<br>簡化題完成了，用同樣的方法回到原題！`}</div><div class="tbrow">${isO ? (S.real ? tbBtn('fill', 0, '📝 填入答案') : '') : tbBtn('stage', S.cur + 1, '➡ 下一關')}</div>` : `<div class="tbrow">${tbBtn('fchk', 0, '✅ 確認答案')}${tbBtn('reset', 0, '↺ 重新開始', 'sm')}</div>`;
    const sp = (k, w) => SC_DIM[k] ? frIc({ img: k }, w) : '', farmy = P.kind === 'legs' && (A.img === 'cr_chick' || B.img === 'cr_rabbit');
    const hdr = `<div class="frhdr">${sp('cr_chalk', 120)}<div class="frhdr2">${farmy ? sp('cr_legsign', 110) : `<div class="frrule">${A.nm} ${P.u[0]} ${U}・${B.nm} ${P.u[1]} ${U}</div>`}</div>${sp('cr_cage', 96)}</div>`;
    return `${hdr}${stg}${!isO ? `<div class="frq">簡化題：${A.nm}和${B.nm}共 ${N} ${P.head}，共 ${T} ${U}，各有幾${P.cnt}？</div>` : ''}${modes}${stat}<div class="frpens">${pen(0, a)}${pen(1, S.b)}</div>${tool}${win}`; },
  read(S) { const P = TOOLS.chick._P(S); return S.won ? `${P.it[0].nm} ${P.N - S.b} ${P.cnt}、${P.it[1].nm} <b>${S.b}</b> ${P.cnt}` : `${P.it[0].nm} ${P.N - S.b} ${P.cnt}、${P.it[1].nm} ${S.b} ${P.cnt}`; },
  act(S, a, v) { const P = TOOLS.chick._P(S), d = P.u[1] - P.u[0];
    if (a === 'sw') { const [k, n0] = String(v).split('_'), n = +(n0 || 1), from = +k; if (from === 0 && P.N - S.b < n) return false; if (from === 1 && S.b < n) return false; S.b += from === 0 ? n : -n; S.fx = from === 0 ? 2 : 1; S.won = false; if (S.mode === 'table') { const r = [P.N - S.b, S.b, (P.N - S.b) * P.u[0] + S.b * P.u[1]]; S.rows.push(r); } if (typeof sfx === 'function') sfx('tap'); return; }
    if (a === 'mode') { if (S.mode === v || !FR_MODES.some(m => m[0] === v)) return false; S.mode = v; S.won = false; S.fx = 0; if (v === 'table') { S.rows = [[P.N - S.b, S.b, (P.N - S.b) * P.u[0] + S.b * P.u[1]]]; } return; }
    if (a === 'rec') { S.rows.push([P.N - S.b, S.b, (P.N - S.b) * P.u[0] + S.b * P.u[1]]); return; }
    if (a === 'fchk') { const val = (P.N - S.b) * P.u[0] + S.b * P.u[1]; if (val === P.T) { S.won = true; S.done[S.st[S.cur][0]] = 1; S.fx = 0; if (typeof sfx === 'function') sfx('ok'); return; } toast(val < P.T ? `還少 ${P.T - val} ${P.unit}，再把${d > 0 ? P.it[0].nm : P.it[1].nm}換成${d > 0 ? P.it[1].nm : P.it[0].nm}` : `多了 ${val - P.T} ${P.unit}，換回去一些`); return 'nosave'; }
    if (a === 'reset') { S.b = 0; S.won = false; S.rows = []; S.fx = 0; return; }
    if (a === 'stage') { v = +v; if (v < 0 || v >= S.st.length || v === S.cur) return false; S.cur = v; S.b = 0; S.won = false; S.rows = []; S.fx = 0; S.mode = 'swap'; return; }
    if (a === 'fill') { if (!S.won || S.st[S.cur][0] !== 'o') return 'nosave'; const q = TB.q || {}, cnt = [P.N - S.b, S.b], set = (id, x) => { const el = document.getElementById(id); if (el) { el.value = String(x); el.dispatchEvent(new Event('input', { bubbles: true })); } };
      if (q.kind === 'multi' && (q.fields || []).length === 2 && !q.frac) { const f = q.fields.map(x => (x.pre || '').replace(/\s/g, '')), idx = f.map(p => P.it.findIndex(it => it.nm.includes(p) || p.includes(it.nm.replace(/\s*\d+\s*元/, '')) || (p && it.nm.replace(/\s/g, '').includes(p)))); set('a0', cnt[idx[0] >= 0 ? idx[0] : 0]); set('a1', cnt[idx[1] >= 0 ? idx[1] : 1]); }
      else { const t = (q.text || '').replace(/<[^>]+>/g, ''), tail = t.split(/[，。,]/).pop(); let k = P.it.findIndex(it => tail.includes(it.nm.replace(/\s*\d+\s*元/, '').slice(-2))); if (k < 0) k = 1; set('a0', cnt[k]); }
      toast('📝 已填入，檢查一下再按確認'); return 'nosave'; } return false; },
  check(S) { return S.won ? '✔ 頭數和腳數都剛好！' : '換一換，讓頭數和腳數都剛好等於目標'; },
  after() { const box = document.getElementById('tbx'); if (!box || box._fmdrag) return; box._fmdrag = 1;
    box.addEventListener('pointerdown', ev => { const an = ev.target.closest('.franim'); if (!an || TB.k !== 'chick') return; const sx = ev.clientX, sy = ev.clientY; let gh = null;
      const mv = e => { if (!gh && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) { gh = an.cloneNode(true); gh.classList.add('frghost'); document.body.appendChild(gh); an._mv = 1; } if (gh) { gh.style.left = e.clientX - 25 + 'px'; gh.style.top = e.clientY - 25 + 'px'; } };
      const up = e => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); if (!gh) return; gh.remove(); const t = document.elementFromPoint(e.clientX, e.clientY), pen = t && t.closest('[data-frpen]'); setTimeout(() => { an._mv = 0; }, 60); if (pen && pen.dataset.frpen !== an.dataset.frk) tbAct('sw', an.dataset.frk); };
      document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); });
    box.addEventListener('click', ev => { const an = ev.target.closest('.franim'); if (an && an._mv) { ev.stopPropagation(); ev.preventDefault(); } }, true); }
};
TB_IC.chick = `<svg viewBox="0 0 48 48"></svg>`.replace('<svg viewBox="0 0 48 48"></svg>', '') + '<rect x="3" y="6" width="42" height="36" rx="10" fill="#fff6dc" stroke="#c9a77a" stroke-width="2"/><text x="16" y="33" font-size="18" text-anchor="middle">🐔</text><text x="33" y="33" font-size="18" text-anchor="middle">🐰</text>';
MD_IO.chick = { acc: ['int'] };
/* 題目辨識：雞兔同籠結構（腳數、輪數、價錢、票價、郵票、硬幣…）→ 農場當主要工具 */
{ const QC1 = qConcepts; qConcepts = function (q) { const c = QC1(q); try { if (!c.includes('chickrab') && frParse(q)) c.unshift('chickrab'); } catch (e) { } return c; }; }

/* ================= 🎮 主要互動面板（和數學工具箱分開）＋情境引擎：長度切割、容量水位 =================
 * 主要互動面板：進題目就依「完整題目」選出對應的數學操作（木條→鋸子＋尺、彩帶→剪刀、容量→容器水位、雞兔同籠→農場…），
 *   純數字題才用位值積木、數線、直式板。題目數字自動帶入，切換題目會重新建立。
 * 數學工具箱：只當輔助，開工具不會蓋掉主要互動。
 * 技術：主要面板用第二個宿主 #mxroot；互動時把工具箱的狀態與 DOM id 暫時換成主要面板的，所以所有舊工具都能直接沿用。 */
const MX = { q: null, k: null, S: null, undo: [], redo: [], rev: false, fb: '', tip: false, full: false, saved: {}, sug: null, tiers: null, tierQ: null, slots: null, slot: null, ana: null, used: false, pick: null };
var MX_ON = false, MX_HELD = false;
const MXK = ['q', 'k', 'S', 'undo', 'redo', 'rev', 'fb', 'tip', 'full', 'saved', 'sug', 'tiers', 'tierQ', 'slots', 'slot', 'ana', 'used'];
function mxSwap() { MXK.forEach(k => { const t = TB[k]; TB[k] = MX[k]; MX[k] = t; });
  const sw = (a, b) => { const A = document.getElementById(a), B = document.getElementById(b); if (A) A.id = '__sw'; if (B) B.id = a; if (A) A.id = b; }; sw('tbx', 'mxroot'); sw('tbbody', 'mxbody'); }
function mxRun(fn) { if (MX_ON) return fn(); if (!document.getElementById('mxroot') && !MX.k && !MX.pick) return; mxSwap(); MX_ON = true; let r; try { r = fn(); } finally { MX_ON = false; mxSwap(); } return r; }
/* ---------- 長度：解析 ---------- */
const MX_MAT = [[/木條|木板|木頭|木棍|木材/, '木條', 'wood'], [/鐵絲|電線|銅線/, '鐵絲', 'wire'], [/水管|鐵管|管子|塑膠管/, '水管', 'pipe'], [/緞帶|彩帶|絲帶|禮物帶|蝴蝶結/, '彩帶', 'ribbon'], [/繩子|繩|毛線|麻繩|跳繩/, '繩子', 'rope'], [/布|布料|布條/, '布條', 'cloth'], [/紙條|紙帶|膠帶|色紙條/, '紙條', 'paper'], [/竹竿|竹子/, '竹竿', 'wood'], [/鉛筆/, '鉛筆', 'wood']];
const MX_LU = { 公里: 100000, 公尺: 100, 公分: 1, 毫米: .1 };
function mxLenList(t) { const out = []; const re = /(\d+(?:\.\d+)?)\s*(公里|公尺|公分|毫米)(?:\s*(\d+(?:\.\d+)?)\s*(公分|毫米))?/g; let m; while ((m = re.exec(t))) { let v = +m[1] * MX_LU[m[2]]; if (m[3]) v += +m[3] * MX_LU[m[4]]; out.push({ v: Math.round(v * 10) / 10, u: m[2], i: m.index, s: m[0] }); } return out; }
/* 題目的標準答案（數字題、兩格題、選擇題都可以） */
function mxAns(q) { if (!q) return null; if (q.kind === 'num' && typeof q.answer === 'number') return [q.answer]; if (q.kind === 'multi' && !q.frac && !q.mixed && Array.isArray(q.answer) && q.answer.length <= 2 && q.answer.every(x => typeof x === 'number')) return q.answer;
  if (q.kind === 'choice' && q.options && q.options[q.answer] != null) { const v = parseFloat(String(q.options[q.answer]).replace(/,/g, '')); if (!isNaN(v) && /^\s*\d/.test(String(q.options[q.answer]))) return [v]; } return null; }
const mxPlain = q => (q.text || '').replace(/<span class="frac">[\s\S]*?<\/span>/g, ' 分數 ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
function cutParse(q) {
  if (!q || !['num', 'multi', 'choice'].includes(q.kind) || /class="frac"/.test(q.text || '')) return null; const A = mxAns(q); if (!A) return null; const t = mxPlain(q);
  const mt = MX_MAT.find(([r]) => r.test(t)); if (!mt) return null; const L = mxLenList(t); if (!L.length || /面積|平方|公因|公倍|最長|最短|一樣長的段/.test(t)) return null;
  const ask = t.split(/[，。,]/).filter(s => /幾|多少|\?|？/.test(s)), askU = ((ask[0] || '').match(/公里|公尺|公分|毫米/) || [])[0] || L[L.length - 1].u, fac = MX_LU[askU];
  const base = { mat: mt[1], look: mt[2], tl: /wood|pipe/.test(mt[2]) ? 'saw' : 'scis', askU, fac, unit: L.some(x => x.u === '毫米') ? '毫米' : '公分' }, near = (v, i = 0) => Math.abs(v / fac - A[i]) < 1e-6, nearN = (v, i = 0) => Math.abs(v - A[i]) < 1e-9;
  const cands = []; let m;
  /* 平均分成幾段 */
  if ((m = t.match(/平(?:均)?(?:分)?(?:剪|鋸|切|裁|分)?(?:成|為)\s*(\d+)\s*(?:小)?(段|條|根|份)/) || t.match(/(?:剪|鋸|切|裁)成(?:等長|一樣長)的\s*(\d+)\s*(段|條)/) || t.match(/(?:剪|鋸|切|裁)成\s*(\d+)\s*(段|條)\s*(?:一樣長|等長)/))) { const n = +m[1]; cands.push(Object.assign({}, base, { mode: 'split', L: L[0].v, n, each: L[0].v / n, piece: m[2], ok: near(L[0].v / n) })); if (L.length >= 1 && /原|共|全長/.test(t)) cands.push(Object.assign({}, base, { mode: 'join', ps: Array(Math.min(n, 20)).fill(L[0].v), ov: 0, ok: n <= 20 && near(n * L[0].v) })); }
  /* 每多長剪一段 → 可以剪幾段、剩多少 */
  if ((m = t.match(/每\s*(\d+(?:\.\d+)?)\s*(公尺|公分|毫米)\s*(?:剪|鋸|切|裁|截)\s*(?:成)?\s*(?:一|1)?\s*(段|條|根)/) || t.match(/每(段|條|根|份)\s*(?:長)?\s*(\d+(?:\.\d+)?)\s*(公尺|公分|毫米)/))) { const each = m[1] && /\d/.test(m[1]) ? +m[1] * MX_LU[m[2]] : +m[2] * MX_LU[m[3]], tot = L.find(x => Math.abs(x.v - each) > 1e-9); if (tot) { const n = Math.floor(tot.v / each + 1e-9), rem = mxN(tot.v - n * each); cands.push(Object.assign({}, base, { mode: 'split', L: tot.v, n, each, piece: (t.match(/幾(段|條|根|份|個)/) || [0, '段'])[1], cnt: true, ok: nearN(n) && (A.length < 2 || near(rem, 1)) })); }
    if (/共剪\s*(\d+)\s*次|剪了\s*(\d+)\s*次/.test(t)) { const k = +(t.match(/(?:共剪|剪了)\s*(\d+)\s*次/) || [])[1], e = L[0].v; cands.push(Object.assign({}, base, { mode: 'join', ps: Array(Math.min(k, 20)).fill(e), ov: 0, ok: k <= 20 && near(k * e) })); } }
  if (/幾(個|段|條|根|份)/.test(t) && L.length === 2) { const [x, y] = [Math.min(L[0].v, L[1].v), Math.max(L[0].v, L[1].v)], n = Math.floor(y / x + 1e-9); cands.push(Object.assign({}, base, { mode: 'split', L: y, n, each: x, piece: (t.match(/幾(個|段|條|根|份)/) || [])[1], cnt: true, ok: nearN(n) && (A.length < 2 || near(mxN(y - n * x), 1)) })); }
  /* 幾條一樣長的接起來 */
  for (const mm of t.matchAll(/(\d+)\s*(條|段|捲|根)(?!\s*(公尺|公分|毫米))/g)) { m = mm; if (!L.length) break; const n = +m[1], e = L[0]; if (n >= 2 && n <= 20) { const extra = L.filter(x => x !== e).reduce((s2, x) => s2 + x.v, 0); cands.push(Object.assign({}, base, { mode: 'join', ps: Array(n).fill(e.v).concat(L.filter(x => x !== e).map(x => x.v)), ov: 0, ok: near(n * e.v + extra) })); } }
  /* 鋸掉／剪掉／用掉…後剩下 */
  if (L.length >= 2 && /(鋸|剪|切|截|用|做|綁|裁|佈置|包)/.test(t)) { const cuts = L.slice(1).map(x => x.v), rem = L[0].v - cuts.reduce((a2, b2) => a2 + b2, 0); if (rem >= 0) cands.push(Object.assign({}, base, { mode: 'cut', L: L[0].v, cuts, ok: near(rem) })); }
  /* 接起來／合起來（可能有重疊） */
  if (L.length >= 2) { const ov = t.match(/(重疊|打結用掉|接頭用掉|重複)\D{0,4}(\d+(?:\.\d+)?)\s*(公尺|公分|毫米)/), ovv = ov ? +ov[2] * MX_LU[ov[3]] : 0, ps = L.filter(x => !(ov && x.i > t.indexOf(ov[0]) && Math.abs(x.v - ovv) < 1e-9)).map(x => x.v); const tot = ps.reduce((a2, b2) => a2 + b2, 0) - ovv * Math.max(0, ps.length - 1); if (ps.length >= 2 && ps.length <= 8) cands.push(Object.assign({}, base, { mode: 'join', ps, ov: ovv, ok: near(tot) }));
    cands.push(Object.assign({}, base, { mode: 'cmp', ps: [L[0].v, L[1].v], ok: near(Math.abs(L[0].v - L[1].v)) && /(比|相差|差|多長|多少公|長幾|短幾|多幾|少幾)/.test(t) })); }
  const c = cands.find(x => x.ok); if (!c) return null; delete c.ok; c.ans = A[0]; return c;
}
/* ---------- 容量：解析 ---------- */
const MX_BOX = [[/魚缸/, '魚缸'], [/浴缸/, '浴缸'], [/水缸|水池/, '水缸'], [/水桶|桶/, '水桶'], [/水壺|壺/, '水壺'], [/寶特瓶|瓶/, '瓶子'], [/鍋/, '鍋子'], [/杯/, '杯子']];
const MX_LIQ = [[/果汁/, '果汁', '#ffb347'], [/牛奶|鮮奶/, '牛奶', '#f4f1e8'], [/茶/, '茶', '#c9a26b'], [/油/, '油', '#f3d36b'], [/豆漿/, '豆漿', '#f1e4c4'], [/汽水|飲料/, '飲料', '#ff8fb1']];
function mxCapList(t) { const out = []; const re = /(\d+(?:\.\d+)?)\s*(公升|毫升)(?:\s*(\d+)\s*毫升)?/g; let m; while ((m = re.exec(t))) { let v = +m[1] * (m[2] === '公升' ? 1000 : 1); if (m[3]) v += +m[3]; out.push({ v: Math.round(v), u: m[2], i: m.index }); } return out; }
function waterParse(q) {
  if (!q || !['num', 'multi', 'choice'].includes(q.kind) || /class="frac"/.test(q.text || '')) return null; const A = mxAns(q); if (!A) return null; const t = mxPlain(q);
  const C = mxCapList(t); if (!C.length || /元|比值|：|最簡|公里|倍/.test(t)) return null;
  const ask = t.split(/[，。,]/).filter(s2 => /幾|多少|\?|？/.test(s2)), askU = ((ask[0] || '').match(/公升|毫升/) || [])[0] || C[C.length - 1].u, fac = askU === '公升' ? 1000 : 1, near = (v, i = 0) => Math.abs(v / fac - A[i]) < 1e-6, nearN = (v, i = 0) => Math.abs(v - A[i]) < 1e-9;
  const bx = (MX_BOX.find(([r]) => r.test(t)) || [0, '水桶'])[1], lq = MX_LIQ.find(([r]) => r.test(t)) || [0, '水', '#7cc4f0'], base = { box: bx, liq: lq[1], col: lq[2], askU, fac }, cands = []; let m;
  if (/(才(會)?(裝)?滿|裝滿|容量)/.test(t) && C.length >= 2) { const cap = Math.max(...C.map(x => x.v)), cur = C.find(x => x.v !== cap) || C[0]; cands.push(Object.assign({}, base, { mode: 'fill', cap, a: cur.v, ok: near(cap - cur.v) })); }
  if ((m = t.match(/平(?:均)?(?:分)?(?:裝|倒)?(?:進|入|在|成|給|到)?\s*(\d+)\s*(?:個|小|大)?(杯|瓶|份|人|碗|杯子|個杯子)/))) { const n = +m[1]; cands.push(Object.assign({}, base, { mode: 'split', a: C[0].v, n, cup: m[2].replace('杯子', '杯'), ok: near(C[0].v / n) && n <= 100 })); }
  if ((m = t.match(/每\s*(\d+(?:\.\d+)?)\s*(公升|毫升)\s*(?:裝|倒)\s*(?:成)?\s*(?:一|1)\s*(杯|瓶|碗)/) || t.match(/每(杯|瓶|碗|個|人)\s*(?:裝)?\s*(\d+(?:\.\d+)?)\s*(公升|毫升)/))) { const each = /\d/.test(m[1]) ? +m[1] * (m[2] === '公升' ? 1000 : 1) : +m[2] * (m[3] === '公升' ? 1000 : 1), tot = C.find(x => Math.abs(x.v - each) > 1e-9); if (tot) { const n = Math.floor(tot.v / each + 1e-9), rem = mxN(tot.v - n * each); cands.push(Object.assign({}, base, { mode: 'split', a: tot.v, n, each, cup: (t.match(/幾(杯|瓶|碗|個|人)/) || [0, '杯'])[1], cnt: true, ok: nearN(n) && n <= 100 && (A.length < 2 || near(rem, 1)) })); } }
  if (C.length === 1) for (const mm of t.matchAll(/(\d+)\s*(杯|瓶|桶|罐|個水桶|個水瓶|個|天)(?!\s*(公升|毫升))/g)) { m = mm; const n = +m[1]; if (n >= 2 && n <= 20) cands.push(Object.assign({}, base, { mode: 'in', a: 0, ops: Array(n).fill(C[0].v), cup: m[2].replace(/個(水桶|水瓶)/, '$1'), ok: near(n * C[0].v) })); }
  if (C.length >= 2 && C.length <= 6) { let cur = C[0].v; const ops = []; for (let i = 1; i < C.length; i++) { const seg = t.slice(C[i - 1].i, C[i].i), out = /(喝|倒掉|倒出|用|賣|流|漏|澆|倒走|吃|剩下)/.test(seg) && !/(又加|再加|加入|倒進|倒入|再倒|又倒|再裝|另外)/.test(seg); ops.push(out ? -C[i].v : C[i].v); cur += ops[ops.length - 1]; } if (cur >= 0) cands.push(Object.assign({}, base, { mode: ops.every(o => o > 0) ? 'in' : 'out', a: C[0].v, ops, ok: near(cur) }));
    const sm = C.reduce((a2, b2) => a2 + b2.v, 0); cands.push(Object.assign({}, base, { mode: 'in', a: C[0].v, ops: C.slice(1).map(x => x.v), ok: near(sm) }));
    const d = Math.abs(C[0].v - C[1].v); cands.push(Object.assign({}, base, { mode: 'cmp', ps: [C[0].v, C[1].v], ok: near(d) && /(相差|差|多幾|少幾|多多少|少多少|比.{0,6}(多|少))/.test(t) })); }
  const c = cands.find(x => x.ok); if (!c) return null; delete c.ok; c.ans = A[0]; return c;
}
/* ---------- 長度切割引擎 ---------- */
const MX_LOOK = { wood: ['#d9a35f', '#a8692f', 'url(#mxwood)'], wire: ['#b9c2cc', '#6b7785', '#b9c2cc'], pipe: ['#8fc8ee', '#3a7ab0', '#8fc8ee'], ribbon: ['#f6a9c4', '#c0567a', '#f6a9c4'], rope: ['#e3c58f', '#9a7340', 'url(#mxrope)'], cloth: ['#b8e0a8', '#5f8a4a', '#b8e0a8'], paper: ['#fff3a8', '#c9a020', '#fff3a8'] };
const mxN = v => +(+v).toFixed(2);
function mxLen(v, P) { return P.unit === '毫米' ? `${mxN(v * 10)} 毫米` : v >= 100 && P.askU === '公尺' ? `${mxN(v / 100)} 公尺` : `${mxN(v)} 公分`; }
TOOLS.cut = { n: '長度切割台', ic: '🪚', tip: '拖動鋸子（或剪刀）到要切的位置，看下面的尺量好長度，再按「鋸下去／剪下去」。切下來的那一段會掉到旁邊，剩下的長度就是答案。',
  init(q) { const P = cutParse(q) || { mat: '木條', look: 'wood', tl: 'saw', unit: '公分', askU: '公分', fac: 1, mode: 'cut', L: 90, cuts: [20] }; return { P, rem: P.L || 0, pos: 0, done: [], marks: [], joined: false, shown: false, msg: '' }; },
  _scale(S) { const P = S.P, max = P.mode === 'join' ? P.ps.reduce((a, b) => a + b, 0) : P.mode === 'cmp' ? Math.max(...P.ps) : P.L; const W = 600; return { W, k: W / max, max }; },
  _ruler(S, y, x0, k, max) { const st = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000].find(s => max / s <= 12) || 1000, mi = st >= 5 ? st / 5 : st; let g = `<rect x="${x0 - 6}" y="${y}" width="${max * k + 12}" height="30" rx="4" fill="#fff3c4" stroke="#c9a020"/>`;
    for (let v = 0; v <= max + 1e-9; v += mi) { const big = Math.abs(v / st - Math.round(v / st)) < 1e-9; g += `<path d="M${x0 + v * k} ${y}v${big ? 12 : 6}" stroke="#7a5a20" stroke-width="${big ? 1.6 : .8}"/>${big ? `<text x="${x0 + v * k}" y="${y + 25}" font-size="11" text-anchor="middle" fill="#6b4a20" font-weight="800">${mxN(S.P.unit === '毫米' ? v * 10 : v)}</text>` : ''}`; }
    return g + `<text x="${x0 + max * k + 10}" y="${y + 25}" font-size="11" fill="#6b4a20">${S.P.unit === '毫米' ? '毫米' : '公分'}</text>`; },
  _bar(S, x, y, len, k, extra = '') { const [f, s] = MX_LOOK[S.P.look] || MX_LOOK.wood, h = S.P.look === 'rope' || S.P.look === 'wire' ? 10 : S.P.look === 'ribbon' ? 16 : 22, fill = (MX_LOOK[S.P.look] || [])[2] || f; return `<rect x="${x}" y="${y + (22 - h) / 2}" width="${Math.max(1, len * k)}" height="${h}" rx="${h / 3}" fill="${fill}" stroke="${s}" stroke-width="2" ${extra}/>`; },
  html(S) { const P = S.P, { W, k, max } = TOOLS.cut._scale(S), x0 = 24, tl = P.tl === 'saw' ? '🪚' : '✂️'; let svg = `<svg id="mxcutsvg" viewBox="0 0 ${W + 70} 190" style="width:100%;max-width:${(W + 70) * 1.25}px;height:auto;touch-action:none"><defs><pattern id="mxwood" width="18" height="22" patternUnits="userSpaceOnUse"><rect width="18" height="22" fill="#d9a35f"/><path d="M0 6q9 -3 18 0M0 15q9 3 18 0" stroke="#b97b3a" fill="none"/></pattern><pattern id="mxrope" width="8" height="10" patternUnits="userSpaceOnUse"><rect width="8" height="10" fill="#e3c58f"/><path d="M0 10L8 0" stroke="#b08a50" stroke-width="2"/></pattern></defs>`;
    let ctl = '', info = '';
    if (P.mode === 'cut') { const tgt = P.cuts[S.done.length], left = S.rem; svg += TOOLS.cut._bar(S, x0, 50, left, k);
      let fx = x0 + left * k + 8; S.done.forEach((d, i) => { svg += `<g class="mxfall" style="animation-delay:${i * .05}s">${TOOLS.cut._bar(S, fx, 112, d, k)}<text x="${fx + d * k / 2}" y="108" font-size="12" text-anchor="middle" font-weight="900" fill="#c0402a">鋸下 ${mxLen(d, P)}</text></g>`; fx += d * k + 10; });
      if (tgt != null) { const cx = x0 + (left - S.pos) * k; svg += `<path d="M${cx} 40V82" stroke="#e06a3a" stroke-width="2" stroke-dasharray="4 3"/>${S.pos ? `<path d="M${cx} 92H${x0 + left * k}" stroke="#e06a3a" stroke-width="2" marker-end=""/><text x="${(cx + x0 + left * k) / 2}" y="104" text-anchor="middle" font-size="12" font-weight="900" fill="#e06a3a">${mxLen(S.pos, P)}</text>` : ''}<text id="mxsaw" x="${cx}" y="40" font-size="30" text-anchor="middle" style="cursor:grab">${tl}</text>`; }
      svg += TOOLS.cut._ruler(S, 150, x0, k, max);
      ctl = tgt != null ? `<div class="tbrow"><span class="mxgoal">題目：${P.tl === 'saw' ? '鋸' : '剪'}掉 <b>${mxLen(tgt, P)}</b>・現在 <b id="mxposlab">${mxLen(S.pos, P)}</b></span>${tbStep('pos', S.pos, `${tl} 要切的長度`)}${[1, 10].map(s => '').join('')}</div><div class="tbrow">${tbBtn('cutgo', 0, P.tl === 'saw' ? '🪚 鋸下去' : '✂️ 剪下去', S.pos ? '' : 'off')}</div>` : `<div class="ckwin">${P.mat}原本 ${mxLen(P.L, P)}，${P.tl === 'saw' ? '鋸' : '剪'}掉 ${P.cuts.map(c => mxLen(c, P)).join('、')}，剩下 ${mxLen(S.rem, P)}</div>`;
      info = `${P.mat}全長 ${mxLen(P.L, P)}${P.askU === '公尺' && P.unit === '公分' ? `（1 公尺 ＝ 100 公分）` : ''}`; }
    else if (P.mode === 'join') { let x = x0; const gp = S.joined ? 0 : Math.min(18, 200 / P.ps.length), kk = S.joined ? k : (W - gp * (P.ps.length - 1)) / (P.ps.reduce((a2, b2) => a2 + b2, 0)); P.ps.forEach((p, i) => { x += i ? (S.joined ? -P.ov * k : gp) : 0; svg += `<g class="${S.joined ? 'mxslide' : ''}">${TOOLS.cut._bar(S, x, 60, p, kk)}${P.ps.length <= 8 || i === 0 ? `<text x="${x + p * kk / 2}" y="54" font-size="12" text-anchor="middle" font-weight="900">${mxLen(p, P)}</text>` : ''}</g>`; x += p * kk; });
      const tot = P.ps.reduce((a, b) => a + b, 0) - P.ov * (P.ps.length - 1); svg += TOOLS.cut._ruler(S, 150, x0, k, max);
      ctl = S.joined ? `<div class="ckwin">${P.ps.length > 4 && P.ps.every(p => p === P.ps[0]) ? `${mxLen(P.ps[0], P)} × ${P.ps.length}` : P.ps.map(p => mxLen(p, P)).join(' ＋ ')}${P.ov ? ` － 重疊 ${mxLen(P.ov, P)} × ${P.ps.length - 1}` : ''} ＝ ${mxLen(tot, P)}</div>` : `<div class="tbrow">${tbBtn('join', 0, '🔗 接起來')}</div>`; info = `把 ${P.ps.length} 條${P.mat}接起來${P.ov ? `，每個接頭重疊 ${mxLen(P.ov, P)}` : ''}`; }
    else if (P.mode === 'split') { svg += TOOLS.cut._bar(S, x0, 50, P.L, k); S.marks.forEach((mk, i) => { const cx = x0 + mk * k; svg += `<path d="M${cx} 40V86" stroke="#e06a3a" stroke-width="2.5"/><text x="${cx - P.each * k / 2}" y="104" font-size="12" text-anchor="middle" font-weight="900" fill="#3a7ab0">${i + 1}</text>`; }); svg += TOOLS.cut._ruler(S, 150, x0, k, max);
      const done = S.marks.length >= (P.cnt ? P.n : P.n - 1), rest = P.L - P.n * P.each; ctl = done ? `<div class="ckwin">${mxLen(P.L, P)} ${P.cnt ? `每 ${mxLen(P.each, P)} 一${P.piece}，可以${P.tl === 'saw' ? '鋸' : '剪'}成 ${P.n} ${P.piece}${rest > 1e-9 ? `，剩 ${mxLen(rest, P)}` : ''}` : `平均分成 ${P.n} ${P.piece}，每${P.piece} ${mxLen(P.each, P)}`}</div>` : `<div class="tbrow">${tbBtn('mark', 0, P.tl === 'saw' ? '🪚 鋸一刀' : '✂️ 剪一刀')}${tbBtn('markall', 0, '⏩ 全部切好', 'sm')}</div>`;
      info = P.cnt ? `每${P.piece} ${mxLen(P.each, P)}，一刀一刀切看看可以切成幾${P.piece}` : `把 ${mxLen(P.L, P)} 平均切成 ${P.n} ${P.piece}`; }
    else { P.ps.forEach((p, i) => { svg += TOOLS.cut._bar(S, x0, 30 + i * 40, p, k) + `<text x="${x0 + p * k + 6}" y="${46 + i * 40}" font-size="12" font-weight="900">${mxLen(p, P)}</text>`; }); const [a, b] = P.ps, lo = Math.min(a, b), hi = Math.max(a, b);
      if (S.shown) svg += `<rect x="${x0 + lo * k}" y="24" width="${(hi - lo) * k}" height="78" fill="#ffd36b55" stroke="#e0a830" stroke-dasharray="4 3"/><text x="${x0 + (lo + hi) / 2 * k}" y="118" font-size="13" text-anchor="middle" font-weight="900" fill="#c0402a">相差 ${mxLen(hi - lo, P)}</text>`; svg += TOOLS.cut._ruler(S, 150, x0, k, max);
      ctl = S.shown ? `<div class="ckwin">${mxLen(hi, P)} － ${mxLen(lo, P)} ＝ ${mxLen(hi - lo, P)}</div>` : `<div class="tbrow">${tbBtn('cmp', 0, '📏 把兩條對齊比一比')}</div>`; info = '把兩條的左端對齊，看看多出來的部分有多長'; }
    return `<div class="mxinfo">📏 ${info}</div><div class="mxcut">${svg}</svg></div>${S.msg ? `<div class="ckmsg">${S.msg}</div>` : ''}${ctl}`; },
  read(S) { const P = S.P; if (P.mode === 'cut') return S.done.length ? `剩下 <b>${mxN(S.rem / P.fac)}</b> ${P.askU}` : `${P.mat} ${mxLen(P.L, P)}`; if (P.mode === 'join') return S.joined ? `接起來共 <b>${mxN((P.ps.reduce((a, b) => a + b, 0) - P.ov * (P.ps.length - 1)) / P.fac)}</b> ${P.askU}` : '把它們接起來'; if (P.mode === 'split') { const done = S.marks.length >= (P.cnt ? P.n : P.n - 1); return done ? (P.cnt ? `可以切成 <b>${P.n}</b> ${P.piece}${P.L - P.n * P.each > 1e-9 ? `，剩 ${mxLen(mxN(P.L - P.n * P.each), P)}` : ''}` : `每${P.piece} <b>${mxN(P.each / P.fac)}</b> ${P.askU}`) : `已經切了 ${S.marks.length} 刀`; } return S.shown ? `相差 <b>${mxN(Math.abs(P.ps[0] - P.ps[1]) / P.fac)}</b> ${P.askU}` : '比一比'; },
  act(S, a, v) { const P = S.P; S.msg = '';
    if (a === 'pos') { const st = P.unit === '毫米' ? .1 : P.L >= 300 ? 10 : 1, n = mxN(S.pos + v * st); if (n < 0 || n > S.rem) return false; S.pos = n; return; }
    if (a === 'drag') { const n = mxN(+v); if (n < 0 || n > S.rem) return false; S.pos = n; return; }
    if (a === 'cutgo') { const tgt = P.cuts[S.done.length]; if (tgt == null || !S.pos) return false; if (Math.abs(S.pos - tgt) > 1e-6) { S.msg = `量一量：題目說要${P.tl === 'saw' ? '鋸' : '剪'}掉 ${mxLen(tgt, P)}，現在是 ${mxLen(S.pos, P)}`; return 'nosave'; } S.done.push(S.pos); S.rem = mxN(S.rem - S.pos); S.pos = 0; if (typeof sfx === 'function') sfx('ok'); return; }
    if (a === 'join') { if (S.joined) return false; S.joined = true; return; } if (a === 'cmp') { if (S.shown) return false; S.shown = true; return; }
    if (a === 'mark' || a === 'markall') { const need = P.cnt ? P.n : P.n - 1; if (S.marks.length >= need) return false; do { S.marks.push(mxN((S.marks.length + 1) * P.each)); } while (a === 'markall' && S.marks.length < need); return; } return false; },
  check(S) { const P = S.P; return P.mode === 'cut' ? (S.done.length === P.cuts.length ? '✔ 切好了，看看剩下多長' : '把鋸子移到正確的長度再切') : '動手操作看看'; },
  after(S) { const sv = document.getElementById('mxcutsvg'); if (!sv || sv._dg || S.P.mode !== 'cut') return; sv._dg = 1; let on = false;
    const at = e => { const r = sv.getBoundingClientRect(), vb = sv.viewBox.baseVal, x = (e.clientX - r.left) * vb.width / r.width, { k } = TOOLS.cut._scale(S), st = S.P.unit === '毫米' ? .1 : S.P.L >= 300 ? 5 : 1; const cur = mxCurS() || S; return Math.max(0, Math.min(cur.rem, Math.round((cur.rem - (x - 24) / k) / st) * st)); };
    sv.addEventListener('pointerdown', e => { if (!e.target.closest('#mxsaw')) return; on = true; sv.setPointerCapture(e.pointerId); e.preventDefault(); });
    sv.addEventListener('pointermove', e => { if (!on) return; e.preventDefault(); const cur = mxCurS(); if (!cur) return; const p = at(e); if (p === cur.pos) return; cur.pos = p; const { k } = TOOLS.cut._scale(cur), saw = sv.querySelector('#mxsaw'); if (saw) saw.setAttribute('x', 24 + (cur.rem - p) * k); const lab = document.getElementById('mxposlab'); if (lab) lab.textContent = mxLen(p, cur.P); });
    sv.addEventListener('pointerup', () => { if (!on) return; on = false; const cur = mxCurS(); if (cur) mxDo('drag', cur.pos); }); }
};
/* ---------- 容量水位引擎 ---------- */
const mxMl = (v, P) => P.askU === '公升' && v % 100 === 0 && v >= 1000 ? `${mxN(v / 1000)} 公升` : v >= 1000 && v % 1000 === 0 ? `${v / 1000} 公升` : `${mxN(v)} 毫升`;
TOOLS.water = { n: '容量水位台', ic: '🪣', tip: '看容器上的刻度：倒進去水位上升、倒出來水位下降。按照題目把水倒進、倒出或平均倒到杯子裡，最後讀出水量。',
  init(q) { const P = waterParse(q) || { box: '水桶', liq: '水', col: '#7cc4f0', askU: '毫升', fac: 1, mode: 'out', a: 800, ops: [-300] }; return { P, a: P.a || 0, step: 0, cups: [], prev: P.a || 0, msg: '', shown: false }; },
  html(S) { const P = S.P; if (P.mode === 'cmp') { } const cap0 = P.mode === 'fill' ? P.cap : P.mode === 'cmp' ? Math.max(...P.ps) : Math.max(P.a, P.a + (P.ops || []).filter(x => x > 0).reduce((s, x) => s + x, 0)), nice = [100, 200, 250, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000].find(c => c >= cap0 * (P.mode === 'fill' ? 1 : 1.1)) || cap0, mk = nice / ([100, 200, 250, 500].includes(nice) ? 5 : 10);
    const pct = v => Math.max(0, Math.min(100, v / nice * 100)); let marks = ''; for (let v = mk; v <= nice + 1e-9; v += mk) marks += `<i style="bottom:${pct(v)}%"><b>${v >= 1000 && v % 1000 === 0 ? v / 1000 + 'L' : v % 1000 === 0 ? v / 1000 + 'L' : v}</b></i>`;
    const box = `<div class="mxbox"><div class="mxglass ${P.box}">${P.mode === 'fill' ? `<span class="mxfull" style="bottom:${pct(P.cap)}%">滿 ${mxMl(P.cap, P)}</span>` : ''}<div class="mxwater" style="--from:${pct(S.prev)}%;height:${pct(S.a)}%;background:${P.col}"></div><div class="mxmarks">${marks}</div></div><b>${P.box}：${mxMl(S.a, P)}</b></div>`;
    let ctl = '', info = '';
    if (P.mode === 'out' || P.mode === 'in') { const op = P.ops[S.step]; info = P.a ? `${P.box}裡有 ${mxMl(P.a, P)} 的${P.liq}` : `把 ${P.ops.length} ${P.cup || '杯'}${P.liq}（每${P.cup || '杯'} ${mxMl(P.ops[0], P)}）倒進大${P.box}`; ctl = op != null ? `<div class="tbrow"><span class="mxgoal">第 ${S.step + 1} 步：${op < 0 ? '倒出' : '倒入'} <b>${mxMl(Math.abs(op), P)}</b></span>${tbBtn('pour', S.step, op < 0 ? `🫗 倒出 ${mxMl(-op, P)}` : `💧 倒入 ${mxMl(op, P)}`)}${P.ops.length - S.step > 2 ? tbBtn('pourall', 0, '⏩ 全部倒完', 'sm') : ''}</div>` : `<div class="ckwin">${mxMl(P.a, P)} ${P.ops.map(o => (o < 0 ? '－ ' : '＋ ') + mxMl(Math.abs(o), P)).join(' ')} ＝ ${mxMl(S.a, P)}</div>`; }
    else if (P.mode === 'fill') { info = `${P.box}容量 ${mxMl(P.cap, P)}，現在有 ${mxMl(P.a, P)}`; ctl = S.a < P.cap ? `<div class="tbrow">${[10, 50, 100, 500].filter(s => s <= P.cap).map(s => tbBtn('add', s, `＋${s} 毫升`, P.cap - S.a >= s ? 'sm' : 'off sm')).join('')}${tbBtn('tofull', 0, '💧 倒到滿', 'sm')}</div><small>已經倒進 ${mxMl(S.a - P.a, P)}</small>` : `<div class="ckwin">${mxMl(P.cap, P)} － ${mxMl(P.a, P)} ＝ ${mxMl(P.cap - P.a, P)}，再倒 ${mxMl(P.cap - P.a, P)} 就滿了</div>`; }
    else if (P.mode === 'cmp') { const [x, y] = P.ps; info = `兩個容器：${mxMl(x, P)} 和 ${mxMl(y, P)}`; return `<div class="mxinfo">🪣 ${info}</div><div class="mxwbox mx2">${[x, y].map((v, i) => `<div class="mxbox"><div class="mxglass"><div class="mxwater" style="--from:0%;height:${v / Math.max(x, y) * 90}%;background:${P.col}"></div>${S.shown && i === (x > y ? 0 : 1) ? `<span class="mxfull" style="bottom:${Math.min(x, y) / Math.max(x, y) * 90}%">多出 ${mxMl(Math.abs(x - y), P)}</span>` : ''}</div><b>${mxMl(v, P)}</b></div>`).join('')}</div>${S.shown ? `<div class="ckwin">${mxMl(Math.max(x, y), P)} － ${mxMl(Math.min(x, y), P)} ＝ ${mxMl(Math.abs(x - y), P)}</div>` : `<div class="tbrow">${tbBtn('cmpw', 0, '📏 把水位對齊比一比')}</div>`}`; }
    else { const each = P.each || P.a / P.n, n = P.n; info = P.cnt ? `每${P.cup}倒 ${mxMl(each, P)}，看看可以倒幾${P.cup}` : `把 ${mxMl(P.a, P)} 平均倒進 ${n} ${P.cup}`; const cups = `<div class="mxcups">${Array.from({ length: Math.min(n, 20) }, (_, i) => `<div class="mxcup ${i < S.cups.length ? 'on' : ''}"><div style="height:${i < S.cups.length ? 80 : 0}%;background:${P.col}"></div><small>${i < S.cups.length ? mxMl(each, P) : ''}</small></div>`).join('')}${n > 20 ? `<b>…共 ${n} ${P.cup}</b>` : ''}</div>`;
      ctl = cups + (S.cups.length < n ? `<div class="tbrow">${tbBtn('cup', 0, `🫗 倒一${P.cup}`)}${tbBtn('cupall', 0, '⏩ 全部倒完', 'sm')}</div>` : `<div class="ckwin">${P.cnt ? `${mxMl(P.a, P)} ÷ ${mxMl(each, P)} ＝ ${n} ${P.cup}${S.a ? `，剩 ${mxMl(S.a, P)}` : ''}` : `${mxMl(P.a, P)} ÷ ${n} ＝ 每${P.cup} ${mxMl(each, P)}`}</div>`); }
    return `<div class="mxinfo">🪣 ${info}${P.askU === '公升' ? '（1 公升 ＝ 1000 毫升）' : ''}</div><div class="mxwbox">${box}</div>${S.msg ? `<div class="ckmsg">${S.msg}</div>` : ''}${ctl}`; },
  read(S) { const P = S.P; if (P.mode === 'cmp') return S.shown ? `相差 <b>${mxN(Math.abs(P.ps[0] - P.ps[1]) / P.fac)}</b> ${P.askU}` : '比一比哪一個多'; if (P.mode === 'fill') return S.a >= P.cap ? `再倒 <b>${mxN((P.cap - P.a) / P.fac)}</b> ${P.askU} 就滿` : `已經倒進 ${mxMl(S.a - P.a, P)}`; if (P.mode === 'split') { const done = S.cups.length >= P.n; return done ? (P.cnt ? `可以倒 <b>${P.n}</b> ${P.cup}${S.a > 1e-9 ? `，剩 ${mxMl(S.a, P)}` : ''}` : `每${P.cup} <b>${mxN((P.each || P.a / P.n) / P.fac)}</b> ${P.askU}`) : `倒了 ${S.cups.length} ${P.cup}`; } return S.step >= P.ops.length ? `${P.box}裡有 <b>${mxN(S.a / P.fac)}</b> ${P.askU}` : `${P.box}裡有 ${mxMl(S.a, P)}`; },
  act(S, a, v) { const P = S.P; S.msg = ''; S.prev = S.a;
    if (a === 'pour') { const op = P.ops[S.step]; if (op == null) return false; S.a = mxN(S.a + op); S.step++; return; } if (a === 'pourall') { if (S.step >= P.ops.length) return false; while (S.step < P.ops.length) { S.a = mxN(S.a + P.ops[S.step]); S.step++; } return; } if (a === 'cmpw') { if (S.shown) return false; S.shown = true; return; }
    if (a === 'add') { if (S.a + v > P.cap) return false; S.a += v; return; } if (a === 'tofull') { if (S.a >= P.cap) return false; S.a = P.cap; return; }
    if (a === 'cup' || a === 'cupall') { const each = P.each || P.a / P.n; if (S.cups.length >= P.n) return false; do { S.cups.push(each); S.a = mxN(S.a - each); } while (a === 'cupall' && S.cups.length < P.n); return; } return false; },
  check(S) { return '照題目把水倒一倒，再讀出水量'; }
};
const mxCurS = () => MX_ON ? TB.S : (MX.k === 'cut' ? MX.S : TB.k === 'cut' ? TB.S : null);
function mxDo(a, v) { if (document.getElementById('mxroot') && MX.k === 'cut') return mxRun(() => tbAct(a, v)); return tbAct(a, v); }
Object.assign(TB_IC, { cut: '<rect x="3" y="20" width="42" height="10" rx="3" fill="#d9a35f" stroke="#a8692f" stroke-width="2"/><path d="M30 6l8 10-4 3-8-10z" fill="#c9ced6" stroke="#5a6470"/><path d="M26 9l-4 3 3 3" stroke="#a8692f" stroke-width="3"/><rect x="3" y="34" width="42" height="8" rx="2" fill="#fff3c4" stroke="#c9a020"/><path d="M8 34v4M14 34v3M20 34v4M26 34v3M32 34v4M38 34v3" stroke="#7a5a20"/>',
  water: '<path d="M10 8h28l-3 34H13z" fill="#fff" stroke="#6a8ec8" stroke-width="2"/><path d="M12.2 24h23.6l-1.6 18H13.8z" fill="#7cc4f0"/><path d="M34 14h4M34 20h4M34 26h4M34 32h4" stroke="#6a8ec8"/>' });
Object.assign(TB_CAT, { cut: 'meas', water: 'meas' }); Object.assign(MD_IO, { cut: { acc: ['int', 'dec'] }, water: { acc: ['int', 'dec'] } }); LV_OF.A.push('cut', 'water');
{ const add = (gs, ks) => gs.forEach(g => { if (TB_GRADE[g]) ks.forEach(k => { if (!TB_GRADE[g].includes(k)) TB_GRADE[g].push(k); }); }); add([1, 2, 3, 4, 5, 6], ['cut', 'water']); }
T179.forEach(r => { if (r[0] === 155) r[5] = 'cut'; if (r[0] === 152) r[5] = null; if (r[0] === 151) r[5] = 'water'; });
/* 包含除（每幾個一組、有幾組）→ 物件分組板，不是乘法 */
MD_CT.packdiv = ['obj', 'share', 'divfac']; MD_CZH.packdiv = '包含除（分組）'; CONCEPT_ZH.packdiv = '包含除（分組）';
{ const QC2 = qConcepts; qConcepts = function (q) { let c = QC2(q); const t = (q.text || '').replace(/<[^>]+>/g, ' ');
    if (/每\s*\d+\s*\S{0,2}\s*(一|1)\s*(組|袋|盒|包|堆|箱|籃|串|瓶|束|排)|有幾(組|袋|盒|包|堆|箱|籃|串|束)|可以(裝|分|排)成?幾(組|袋|盒|包|堆|箱|籃|串|束)|裝成幾/.test(t) && !/分數|公分|公尺|公升|毫升/.test(t)) { c = c.filter(k => k !== 'mul'); c.unshift('packdiv'); } return c; }; }
/* ---------- 逐題選主要互動面板 ---------- */
const MX_SCENE = ['cut', 'water', 'chick'];
function mxPick(q, A) { if (!q) return null; try { if (decFracInfo(q)) return 'fconv'; } catch (e) { }
  if (q.tool || KINDS[q.kind] || !['num', 'multi', 'choice', 'tap'].includes(q.kind)) return null; if (mdSlotsC(q)) return null;
  try { if (cutParse(q)) return 'cut'; if (waterParse(q)) return 'water'; if (frParse(q)) return 'chick'; } catch (e) { }
  if (q.pic) return null;   /* 看圖數數的題目：圖本身就是主要互動 */
  let raw = null; try { raw = tbSuggestPrev(q, A, tbAllowed()); } catch (e) { } let T = null; try { T = mdTiers(q, A, tbAllowed(), raw); } catch (e) { } const S = T && T.S; if (!S || S === 'scratch' || !TOOLS[S] || !'ABCD'.includes(lvOf(S))) return null; return S; }
/* 錢幣工具只給真的和錢有關的題目（以前三、四年級整數單元每一題都放錢幣，不管題目講什麼） */
{ const M0 = isMoneyQ; isMoneyQ = function (q) { const r = M0(q); if (!r) return false; const t = (q.text || '').replace(/<[^>]+>/g, ''); return /\d+\s*元|錢|硬幣|鈔票|付|找回|找零|價/.test(t); }; }
/* 情境題不再放無關的配圖、直式除法圖 */
{ const V2 = autoVis; autoVis = function (q, A) { try { if (cutParse(q) || waterParse(q)) return; } catch (e) { } return V2(q, A); }; const L2 = ldivOf; ldivOf = function (q) { try { if (cutParse(q) || waterParse(q)) return null; } catch (e) { } return L2(q); }; }
/* 大數（四位數以上）不用數線、十格框、物件，改用直式板 */
{ const MT2 = mdTiers; mdTiers = function (q, A, list, sug) { const T = MT2(q, A, list, sug); try { const mx = Math.max(0, ...tbNums(q)); const L = list || tbAllowed(); if (mx >= 1000 && ['nline', 'jline', 'tenframe', 'obj', 'scene', 'base10', 'addfac'].includes(T.S) && L.includes('vboard')) { T.A = [T.S].concat(T.A).filter(x => x && x !== 'vboard' && !['nline', 'jline', 'tenframe', 'obj', 'scene'].includes(x)).slice(0, 3); T.S = 'vboard'; } } catch (e) { } return T; }; }
/* 推薦工具：情境引擎排第一（主要），原本的主要工具降為輔助 */
{ const MT1 = mdTiers; mdTiers = function (q, A, list, sug) { const T = MT1(q, A, list, sug); try { const k = cutParse(q) ? 'cut' : waterParse(q) ? 'water' : null; if (k && T.S !== k) { T.A = [T.S].concat(T.A).filter(x => x && x !== k && !['base10', 'tenframe', 'nline', 'jline', 'obj', 'scene', 'addfac'].includes(x)).slice(0, 3); T.S = k; if (!T.cs.includes(k === 'cut' ? 'length' : 'capacity')) T.cs.unshift(k === 'cut' ? 'length' : 'capacity'); T.rel = [k].concat(T.rel); } } catch (e) { } return T; }; }
/* 面板數字一定要和題目一致：直式除法的被除數、除數不能放反 */
function mxFix(k, S, q) { try { if (k === 'vboard' && S && S.op === '÷') { const a = +S.a, b = +S.b, ans = (mxAns(q) || [])[0]; if (a < b || (ans != null && Math.abs(b / a - ans) < 1e-6 && Math.abs(a / b - ans) > 1e-6)) { const t = S.a; S.a = S.b; S.b = t; } } } catch (e) { } return S; }
/* 主要面板 HTML */
function mxHtml() { if (!MX.k && !MX.pick) return ''; const inner = mxRun(() => tbInner()) || ''; return `<div class="tbx mx hasK" id="mxroot"><div class="mxlab">🎮 主要互動<small>${MX.k ? MX_TIP[MX.k] || '照題目動手操作，再把答案填進答案格' : ''}</small></div><div class="tbbody" id="mxbody">${inner}</div></div>`; }
const MX_TIP = { cut: '拖動鋸子或剪刀，量好長度再切', water: '倒進、倒出，看水位刻度讀出水量', chick: '換一換動物，讓頭數和腳數都剛好', speed: '先配對題目中的速率、時間、距離，再選所求量並逐步操作軌道', fconv: '先定位或標記，再逐步完成等值分數、約分或除法，最後自行作答', trees: '想想分成幾段、兩端有沒有種', pay: '點錢幣付錢，再算找零', tape: '畫線段圖，找出 1 份是多少', scene: '依照題目移動、合起來或拿走物件', obj: '一個一個操作物件', fpair: '把積木平均分給每一組', vboard: '在直式板上一位一位算', base10: '用積木表示數，滿十換一條', nline: '在數線上跳一跳', tenframe: '把十格框排滿', array: '排成幾排幾個', share: '把東西平均分', addfac: '用積木合起來或拿走，記得進位退位', divfac: '一位一位拆開來除' };
function mxBind() { const root = document.getElementById('mxroot'); if (root && typeof mdInBind === 'function') mdInBind(); if (!root || root._mxb) return; root._mxb = 1;
  root.addEventListener('click', e => { const b = e.target.closest('[data-ta]'); if (!b || !root.contains(b)) return; e.stopPropagation(); const raw = b.dataset.tv, v = raw !== '' && raw != null && !isNaN(+raw) && !/_/.test(raw) ? +raw : raw; mxRun(() => tbAct(b.dataset.ta, v)); if (MX_HELD && MX_ON) { MX_HELD = false; MX_ON = false; mxSwap(); } setTimeout(mxAfterAct, 5); });
  root.addEventListener('pointerdown', e => { if (MX_ON) return; mxSwap(); MX_ON = true; MX_HELD = true; const done = () => { document.removeEventListener('pointerup', done, true); document.removeEventListener('pointercancel', done, true); setTimeout(() => { if (MX_HELD && MX_ON) { MX_HELD = false; MX_ON = false; mxSwap(); } }, 0); }; document.addEventListener('pointerup', done, true); document.addEventListener('pointercancel', done, true); }, true);
  mxRun(() => { if (TB.k && TOOLS[TB.k].after) TOOLS[TB.k].after(TB.S); }); }
function mxAfterAct() { if (typeof mdInBind === 'function') mdInBind(); const lab = document.querySelector('#mxroot .mxlab small'); if (lab) lab.textContent = MX.k ? MX_TIP[MX.k] || '照題目動手操作，再把答案填進答案格' : ''; if (typeof tbDock === 'function' && TB.q) tbDock(); }
function mxFocus() { const r = document.getElementById('mxroot'); if (!r) return; r.scrollIntoView({ behavior: 'smooth', block: 'center' }); r.classList.remove('mxflash'); void r.offsetWidth; r.classList.add('mxflash'); }
/* 讓舊工具在主要面板裡也能用：MX 互動中呼叫的 tbRender／tbAct 都導到主要面板 */
{ const MI = tbInner; tbInner = function () { if (MX_ON && !TB.k) return `<div class="tbempty"><button class="btn sm" data-ta="game" data-tv="${MX.pick || ''}">🎮 打開主要互動</button></div>`; return MI(); }; }
/* tbBox：先建工具箱（輔助），再依題目建主要互動面板；工具箱一開始不打開任何教具 */
{ const B3 = tbBox; tbBox = function (q, A) { Object.assign(MX, { q: null, k: null, S: null, undo: [], redo: [], rev: false, fb: '', tip: false, full: false, saved: {}, sug: null, tiers: null, tierQ: null, slots: null, slot: null, ana: null, used: false, pick: null });
    let h = B3(q, A); if (!h || !TB.q || !TB.plain || TB.slots || TBSET.auto === 0) return h; const k = mxPick(q, A); if (!k) return h;
    MX.q = q; MX.pick = k; MX.k = k; MX.sug = k; MX.tiers = TB.tiers; MX.tierQ = TB.tierQ; try { MX.S = TOOLS[k].init(q); } catch (e) { MX.S = TOOLS[k].init({ kind: 'num', text: '', answer: 0 }); } mxFix(k, MX.S, q);
    TB.k = null; TB.S = null; TB.saved = {}; TB.undo = []; TB.redo = []; TB.sug = k;
    const tbh = `<div class="tbx ${TB.plain ? '' : 'tbquiet'}" id="tbx"><div class="tbbody" id="tbbody">${tbInner()}</div></div>`;
    setTimeout(() => { mxBind(); if (MX_SCENE.includes(k) && typeof say === 'function') try { say(MX_TIP[k], 4); } catch (e) { } }, 0); return mxHtml() + tbh; };
  const BD2 = tbBind; tbBind = function () { BD2(); mxBind(); };
  /* 工具箱點到主要互動的工具 → 跳到主要面板，不重複開 */
  const DC3 = tbDockClick; tbDockClick = function (e) { const b = e.target.closest('[data-dk="tool"]'); if (b && MX.k && b.dataset.v === MX.k && document.getElementById('mxroot')) { mxFocus(); return; } return DC3(e); };
  const D3 = tbDock; tbDock = function (first) { D3(first); if (!MX.k) return; const c = document.querySelector(`#tbdock .tbcard2[data-v="${MX.k}"]`); if (c) { c.classList.add('mxon'); c.title = '主要互動（在題目下方）'; } };
  /* 主要面板開著時，工具箱的空白提示改成「輔助工具」 */
  const MI2 = tbInner; tbInner = function () { const h = MI2(); if (!MX_ON && !TB.k && MX.k && TB.q && (MX.q === TB.q || !MX.q)) return h.replace(/<div class="tbempty">[\s\S]*?<\/div>/, `<div class="tbempty sm">🧰 需要輔助時，再從右邊的數學工具箱拿教具（不會蓋掉上面的主要互動）</div>`); return h; };
}
/* mdesk 的暫存區、計算結果只屬於工具箱 */
{ const R0 = mdRefresh; mdRefresh = function () { if (MX_ON) return; return R0(); }; }
/* 森林解謎：每道線索也依題目給主要互動，工具箱推薦跟著目前的線索 */
if (KINDS.pz) { const PR = KINDS.pz.render; KINDS.pz.render = function (q) { PR.call(this, q); try { const P = CUR.pz, c = q.clues[P.cur]; if (!c || P.ok.length === 3) { const m = document.getElementById('pzmx'); if (m) m.innerHTML = ''; return; } const cq = { kind: 'num', text: c.t, answer: c.a }, A = CUR.A || {};
    let host = document.getElementById('pzmx'); if (!host) { const pc = document.getElementById('pzc'); if (!pc) return; pc.insertAdjacentHTML('afterend', '<div id="pzmx" class="pzmx"></div>'); host = document.getElementById('pzmx'); }
    if (host._q !== c.t) { host._q = c.t; const k = mxPick(cq, A); Object.assign(MX, { q: cq, k, pick: k, S: null, undo: [], redo: [], rev: false, fb: '', saved: {}, sug: k, ana: null }); if (k) { try { MX.S = TOOLS[k].init(cq); } catch (e) { MX.k = null; } } host.innerHTML = MX.k ? mxHtml() : ''; setTimeout(mxBind, 0);
      try { const raw = tbSuggestPrev(cq, A, tbAllowed()); TB.tiers = mdTiers(cq, A, tbAllowed(), raw); TB.tierQ = TB.q; if (TB.k === null) TB.sug = TB.tiers.S; tbDock(); } catch (e) { } } } catch (e) { } }; }
/* ================= 📋 主要互動面板檢查報告 ================= */
function mxAudit() { const rows = [], old = CUR, oldA = TB.A; let tot = 0, scen = 0, chg = 0, fail = 0;
  const one = (q, A, src) => { TB.A = A; if (!q || KINDS[q.kind] || !['num', 'multi', 'choice', 'tap'].includes(q.kind)) return; tot++; let raw = null, T = null; try { raw = tbSuggestPrev(q, A, (TB_GRADE[A.grade] || TB_GRADE[4])); T = mdTiers(q, A, (TB_GRADE[A.grade] || TB_GRADE[4]), raw); } catch (e) { }
    let k = null; try { k = mxPick(q, A); } catch (e) { } const t = (q.text || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); let ok = true, S = null; if (k) { try { S = mxFix(k, TOOLS[k].init(q), q); TOOLS[k].html(S); TOOLS[k].read(S); } catch (e) { ok = false; fail++; } }
    const sc = MX_SCENE.includes(k); if (sc) scen++; const before = raw || '（一般作答）'; if (k && raw !== k) chg++;
    if (k && (raw !== k || sc)) rows.push({ src, q: t.slice(0, 70), before: TOOLS[raw] ? TOOLS[raw].n : before, after: TOOLS[k] ? TOOLS[k].n : k, kind: sc ? '情境模擬' : '數學模型', ok }); };
  try { Object.values(BANK_BY).filter(b => !b.game).forEach(b => { let A, qs; try { A = areaOf(b.id); qs = A.gen(); } catch (e) { return; } qs.forEach(q => { CUR = { id: b.id, A, qs: [q], i: 0 }; one(q, A, `${b.group || ''} ${q.src || ''}`.trim()); }); });
    if (typeof CLUE !== 'undefined') Object.keys(CLUE).forEach(g => { const A = { grade: +g }; CUR = { id: 'pz' + g, A }; for (let i = 0; i < 4; i++) CLUE[g]().forEach(([t, a]) => one({ kind: 'num', text: t, answer: a }, A, `${g} 年級・森林解謎`)); }); } finally { CUR = old; TB.A = oldA; }
  const seen = new Set(), uniq = rows.filter(r => { const k = r.src + r.q; if (seen.has(k)) return false; seen.add(k); return true; }); return { rows: uniq, tot, scen, chg, fail }; }
function mxAuditDlg() { toast('🔍 逐題檢查中…'); setTimeout(() => { const R = mxAudit(); modal(`<h2>🎮 主要互動面板檢查報告</h2><p class="tbnote">共檢查 <b>${R.tot}</b> 題：<b>${R.scen}</b> 題改用情境模擬（木條鋸切、彩帶剪裁、容量水位、雞兔同籠…），<b>${R.chg}</b> 題的主要面板和原本不同；面板建立失敗 <b>${R.fail}</b> 題。</p><div class="mdaudw"><table class="mdaud"><thead><tr><th>關卡／題號</th><th>題目</th><th>原本的面板</th><th>現在的主要互動</th><th>類型</th></tr></thead><tbody>${R.rows.slice(0, 500).map(r => `<tr><td>${r.src}</td><td>${r.q}</td><td>${r.before}</td><td><b>${r.after}</b></td><td class="${r.ok ? 'ok' : 'warn'}">${r.kind}${r.ok ? '' : '（失敗）'}</td></tr>`).join('')}</tbody></table></div>`, 'mdauddlg'); }, 30); }
{ const S4 = tbSettings; tbSettings = function () { S4(); if (!tbTeach) return; const box = document.getElementById('mbox'); if (!box) return; const d = document.createElement('div'); d.innerHTML = `<h3>🎮 主要互動面板</h3><div class="tbrow"><button class="btn sm" id="mxaudgo">🎮 主要互動面板檢查報告</button></div>`; box.appendChild(d); d.querySelector('#mxaudgo').onclick = mxAuditDlg; }; }

/* ================= 情境遊戲面板第 2 批：間隔問題、環形間隔、封閉多邊形、篩選分裝工廠 =================
 * 共用：題目解析 → 用原題的數字算出答案 → 和題庫答案核對，對得上才用這個面板（不自行猜數字）。
 * 學生要先做對數學判斷（幾個間隔、剩下多少…）遊戲才會往下走，不能只靠一直點。
 * 模式：一般／引導（顯示這一步的提示）／挑戰（不能用「⏩ 一次完成」，並計時）。 */
const gxOk = (q, v) => { const A = mxAns(q); if (!A || !v || !v.length) return false; return A.every((a, i) => v[i] != null && Math.abs(a - v[i]) < 1e-6); };
const gxR = v => +(+v).toFixed(4);
const GX_OBJ = [[/筷子/, '筷子', '🥢', '根'], [/路燈|燈/, '路燈', '💡', '座'], [/花盆|盆花|盆/, '花盆', '🪴', '盆'], [/氣球/, '氣球', '🎈', '顆'], [/變電箱/, '變電箱', '🗃️', '個'], [/標示|標誌|牌/, '標示牌', '🪧', '個'], [/旗/, '旗子', '🚩', '枝'], [/椅/, '椅子', '🪑', '張'], [/木樁|樁/, '木樁', '🪵', '根'], [/人|小朋友|同學|位/, '人', '🧒', '人'], [/樹/, '樹', '🌳', '棵']];
const gxObj = t => { const m = GX_OBJ.find(([r]) => r.test(t)); return m ? { n: m[1], em: m[2], c: m[3] } : { n: '樹', em: '🌳', c: '棵' }; };
const gxU = t => (t.match(/(公尺|公分|公里)/) || [])[1] || '公尺';
const gxShuffle = (arr, seed) => { const a = arr.slice(); let s = seed || 7; for (let i = a.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor(s / 233280 * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/* 選擇題式的數學判斷：答對才往下 */
const gxChips = (S, key, right, wrongs, unit = '') => `<div class="tbrow gxchips">${gxShuffle([right].concat(wrongs.filter((w, i, A) => w !== right && w >= 0 && A.indexOf(w) === i)), String(right).length + right).map(v => tbBtn('gxpick', `${key}_${v}`, `${v}${unit}`, `sm ${S.mode === 'guide' && v === right ? 'gxhint' : ''}`)).join('')}</div>`;
const gxModeBar = S => `<div class="gxmode">${[['normal', '一般'], ['guide', '引導'], ['chal', '挑戰⏱']].map(([k, n]) => tbBtn('gxmode', k, n, `sm ${S.mode === k ? 'on' : ''}`)).join('')}${S.mode === 'chal' ? `<span class="gxtimer" data-t0="${S.t0}">⏱ 0 秒</span>` : ''}</div>`;
const gxTip = S => S.tip ? `<div class="gxtip ${S.mode === 'guide' ? 'big' : ''}">👩‍🏫 ${S.tip}</div>` : '';
const gxFast = S => S.mode !== 'chal';
function gxAv(x, y, s = 0.42, cls = '') { try { return `<g class="gxav ${cls}">${animal(ST && ST.avatar || 'bunny', x, y, s, { cls: '', me: 1 })}</g>`; } catch (e) { return `<text x="${x}" y="${y}" font-size="26" text-anchor="middle">🐰</text>`; } }
function gxPickAct(S, v) { const [key, val] = String(v).split('_'); const want = S.want && S.want[key]; if (want == null) return false; if (+val === want) { S.msg = '✅ 答對了！'; S.done = S.done || {}; S.done[key] = 1; return true; } S.msg = S.wrongMsg && S.wrongMsg[key] || '再想一想喔！'; S.miss = (S.miss || 0) + 1; return 'bad'; }
setInterval(() => { document.querySelectorAll('.gxtimer[data-t0]').forEach(e => { const s = Math.floor((Date.now() - +e.dataset.t0) / 1000); const L = 90 + (typeof nmTimeBonus === 'function' ? nmTimeBonus() : 0); e.textContent = `⏱ ${s} 秒${s > L ? `（超過 ${L} 秒，再挑戰一次會更快！）` : ''}`; }); }, 1000);
/* 完成任務的小獎勵：每題每天一次，葉子幣經過雲端帳本 */
function gxReward(S, name) { if (S.rew) return; S.rew = 1; try { const k = 'gx:' + syH((S.qt || '') + twDay()); ST.gxRew = ST.gxRew || {}; const day = twDay(); Object.keys(ST.gxRew).forEach(x => { if (ST.gxRew[x] !== day) delete ST.gxRew[x]; }); if (ST.gxRew[k]) return; ST.gxRew[k] = day; ST.leaves = (ST.leaves || 0) + 3; save(); hud(); setTimeout(() => toast(`🎁 ${name}任務完成：＋3 葉子幣`), 300); } catch (e) { } }

/* ---------- 直線間隔：兔兔跳躍大冒險／森林接力賽／魔法花園復甦計畫／河狸救援工程隊／松鼠點亮黑暗森林 ---------- */
function gapParse(q) {
  const t = mxPlain(q); if (!t || /圓|一圈|圍成|圍棋|三角形|正方形|方形|邊形|摺|剪.{0,3}刀|規律|班旗|依「|分鐘|小時|開車/.test(t)) return null;
  const ob = gxObj(t), U = gxU(t), dM = t.match(/(?:每隔|間隔|相隔|相距)\s*(\d+(?:\.\d+)?)\s*(公尺|公分|公里)/);
  const nth = t.match(/第\s*(\d+)\s*\S{0,2}\s*到\s*第\s*(\d+)/);
  if (nth && dM) { const a = +nth[1], b = +nth[2], d = +dM[1], v = gxR(Math.abs(b - a) * d); if (!gxOk(q, [v])) return null; return { mode: 'nth', a, b, d, U, ob, relay: ob.n === '人', v }; }
  const gm = t.match(/(\d+)\s*(根|個|棵|人|張|支|枝|盞)\S{0,10}(排|列)\S*幾個間隔/);
  if (gm) { const n = +gm[1]; if (!gxOk(q, [n - 1])) return null; return { mode: 'gaps', n, ob, U, v: n - 1 }; }
  if (!dM) return null; const d = +dM[1];
  const sides = /兩側|兩旁|兩邊|兩排/.test(t) ? 2 : 1;
  const ends = /(兩端|頭尾)(都)?不|都不(種|插|放|擺|設)/.test(t) ? 'none' : /一端\S{0,4}一端不|只(種|插|放|擺)一端/.test(t) ? 'one' : /(兩端|頭尾)都/.test(t) ? 'both' : null; if (!ends) return null;
  const add = ends === 'both' ? 1 : ends === 'one' ? 0 : -1, price = +((t.match(/一\s*(?:棵|枝|支|張|個|座|盞|盆)\s*(\d+)\s*元/) || [])[1] || 0);
  const N = t.match(/共\s*(\d+)\s*(棵|枝|支|張|個|座|盞|盆)/);
  if (N && /長幾|多長|長多少/.test(t)) { const n = +N[1] / sides, seg = n - add, L = gxR(seg * d); if (n % 1 || seg <= 0 || !gxOk(q, [L])) return null; return { mode: 'len', n, N: +N[1], seg, d, L, ends, sides, U, ob, add, v: L }; }
  const Lm = t.match(/(\d+(?:\.\d+)?)\s*(公尺|公分|公里)\s*(?:長)?(?:的)?\s*\S{0,3}(路|道|街|岸|走廊|隧道|橋)/); if (!Lm) return null;
  const L = +Lm[1], seg = gxR(L / d); if (seg % 1 || seg < 1 || seg > 500) return null;
  const n = (seg + add) * sides, v = price ? n * price : n; if (!gxOk(q, [v])) return null;
  return { mode: 'cnt', L, d, seg, ends, sides, U, ob, price, n, add, v };
}
const GX_ENDS = { both: '兩端都種', one: '一端種、一端不種', none: '兩端都不種' };
const gxTitle = P => P.mode === 'nth' ? (P.relay ? '🏃 森林接力賽' : '🐰 兔兔跳躍大冒險') : P.mode === 'cnt' ? '🌱 魔法花園復甦計畫' : P.mode === 'len' ? '🦫 河狸救援工程隊' : '💡 松鼠點亮黑暗森林';
TOOLS.gap = { n: '間隔冒險（直線）', ic: '🐰', tip: '直線排列、兩端都有東西時，間隔數 ＝ 物件數 － 1。從第 a 個到第 b 個，跨過的間隔是 b － a 個。',
  init(q) { const P = gapParse(q) || { mode: 'nth', a: 6, b: 10, d: 3, U: '公尺', ob: gxObj('樹'), v: 12 }, S = { P, qt: mxPlain(q), mode: 'normal', t0: Date.now(), msg: '', want: {}, done: {}, lvl: 1, passes: 0, lit: {} };
    if (P.mode === 'nth') { S.cur = P.a; S.phase = 'move'; S.want.g = Math.abs(P.b - P.a); S.wrongMsg = { g: `數一數${P.ob.n === '人' ? '人和人' : P.ob.n + '和' + P.ob.n}之間的空隙，不是數${P.ob.n === '人' ? '人' : P.ob.n}的數量喔！` }; }
    if (P.mode === 'cnt') { S.phase = 'seg'; S.want.s = P.seg; S.planted = 0; S.side = 1; S.wrongMsg = { s: `${P.L} ÷ ${P.d} ＝ 幾段？用總長除以間隔。` }; if (P.price) { S.want.c = P.n * P.price; S.wrongMsg.c = `${P.n} ${P.ob.c} × ${P.price} 元`; } }
    if (P.mode === 'len') { S.phase = P.sides > 1 ? 'side' : 'plant'; S.want.h = P.n; S.want.s = P.seg; S.planted = 0; S.side = 1; S.wrongMsg = { h: `${P.N} 平均分在兩側`, s: `${GX_ENDS[P.ends]}：${P.n} ${P.ob.c}之間有幾段？` }; }
    if (P.mode === 'gaps') { S.phase = 'light'; }
    return S; },
  html(S) { const P = S.P, W = 640, H = 170, step = 52;
    S.tip = P.mode === 'nth' ? (S.phase === 'move' ? `${P.relay ? '把球' : '讓小兔'}從第 ${P.a} ${P.ob.c}${P.relay ? '傳' : '跳'}到第 ${P.b} ${P.ob.c}，看看跨過幾個間隔。` : S.phase === 'ask' ? '數的是「空隙」，不是物件的數量。' : `${Math.abs(P.b - P.a)} 個間隔 × ${P.d} ${P.U}`)
      : P.mode === 'cnt' ? (S.phase === 'seg' ? `第一步：${P.L} ${P.U} 每隔 ${P.d} ${P.U} 一段，總共分成幾段？` : S.phase === 'plant' ? `第二步：${GX_ENDS[P.ends].replace('種', P.ob.n === '樹' ? '種' : '放')}，一個一個種下去。` : S.phase === 'price' ? `最後：一${P.ob.c} ${P.price} 元，共要幾元？` : '')
      : P.mode === 'len' ? (S.phase === 'side' ? `${P.N} ${P.ob.c}分在道路兩側，一側有幾${P.ob.c}？` : S.phase === 'plant' ? `一側有 ${P.n} ${P.ob.c}，先把它們排好。` : S.phase === 'seg' ? `${GX_ENDS[P.ends]}，${P.n} ${P.ob.c}之間有幾段？` : '') : '點一點兩根之間的空隙，把間隔一個一個點亮。';
    let svg = '', ctl = '', info = '';
    if (P.mode === 'nth') {
      const lo = Math.max(1, Math.min(S.cur, P.a, P.b) - 1), first = Math.max(1, Math.min(S.cur - 5, Math.max(P.a, P.b) - 10)), start = Math.max(lo > S.cur - 5 ? lo : first, 1), cnt = 12;
      const x0 = 30, xs = i => x0 + (i - start) * step, top = 80;
      for (let i = start; i < start + cnt; i++) { const x = xs(i), on = (i >= Math.min(P.a, S.cur) && i < Math.max(P.a, S.cur)); if (i < start + cnt - 1) svg += `<rect x="${x}" y="${top + 34}" width="${step}" height="8" rx="4" fill="${on ? '#ffd66b' : '#e6dcc8'}"/>`; svg += `<text x="${x}" y="${top + 26}" font-size="30" text-anchor="middle">${P.ob.em}</text><text x="${x}" y="${top + 62}" font-size="12" text-anchor="middle" fill="${i === P.a || i === P.b ? '#c0563a' : '#8a6a4a'}" font-weight="${i === P.a || i === P.b ? 700 : 400}">第${i}${P.ob.c}</text>`; if (i === P.b) svg += `<text x="${x}" y="${top - 30}" font-size="18" text-anchor="middle">🏁</text>`; }
      svg += P.relay ? `<text x="${xs(S.cur)}" y="${top - 6}" font-size="22" text-anchor="middle" class="gxball">⚽</text>` : gxAv(xs(S.cur), top - 4, 0.42, 'gxhop');
      info = `<span>目前位置 <b>第 ${S.cur} ${P.ob.c}</b></span><span>經過間隔 <b>${Math.abs(S.cur - P.a)}</b> 段</span><span>${S.phase === 'done' ? `移動距離 <b>${P.v} ${P.U}</b>` : P.relay ? `已傳 <b>${S.passes}</b> 次` : '距離：答對間隔數後顯示'}</span>`;
      if (S.phase === 'move') { const dir = P.b > P.a ? 1 : -1, lv = P.relay ? S.lvl : 0;
        ctl = (P.relay ? `<div class="gxmode">${[[1, '初級：一次傳一人'], [2, '中級：可以跨人傳'], [3, '高級：3 次內傳到']].map(([k, n]) => tbBtn('gxlvl', k, n, `sm ${S.lvl === k ? 'on' : ''}`)).join('')}</div>` : '')
          + `<div class="tbrow">${tbBtn('gxmv', -dir, P.relay ? '↩️ 傳回去' : '◀ 往回跳', 'sm')}${(lv >= 2 ? [1, 2, 5, 10] : [1]).map(k => tbBtn('gxmv', k * dir, P.relay ? (k === 1 ? '⚽ 傳給下一位' : `⚽ 跨 ${k - 1} 人，傳 ${k} 格`) : '▶ 往前跳一格')).join('')}${!P.relay && gxFast(S) && Math.abs(P.b - P.a) > 8 ? tbBtn('gxmv', 5 * dir, '⏩ 一次跳 5 格', 'sm') : ''}</div>`; }
      if (S.phase === 'ask') ctl = `<div class="gxq">從第 ${P.a} 到第 ${P.b} ${P.ob.c}，跨過幾個間隔？</div>` + gxChips(S, 'g', S.want.g, [S.want.g + 1, S.want.g - 1, S.want.g + 2], ' 個');
      if (S.phase === 'done') ctl = `<div class="ckwin">第 ${P.b} － 第 ${P.a} ＝ ${Math.abs(P.b - P.a)} 個間隔，${Math.abs(P.b - P.a)} × ${P.d} ＝ <b>${P.v}</b> ${P.U}</div>`;
    } else if (P.mode === 'cnt' || P.mode === 'len') {
      const seg = P.mode === 'cnt' ? P.seg : (S.phase === 'seg' || S.phase === 'done' || S.planted >= P.n ? P.seg : Math.max(1, S.planted - (P.add === 1 ? 1 : 0))), showAll = seg <= 14, nShow = showAll ? seg : 12, x0 = 40, x1 = 600, top = 90;
      const segX = k => { if (showAll) return x0 + (x1 - x0) * k / seg; if (k <= 7) return x0 + k * 40; const r = seg - k; return x1 - r * 40; };
      svg += `<rect x="${x0}" y="${top + 6}" width="${x1 - x0}" height="14" rx="7" fill="#e9d9b8"/>`;
      const pts = []; for (let k = 0; k <= seg; k++) if (showAll || k <= 7 || k >= seg - 4) pts.push(k);
      if (!showAll) svg += `<text x="${(segX(7) + segX(seg - 4)) / 2}" y="${top + 18}" font-size="16" text-anchor="middle" fill="#8a6a4a">… 共 ${seg} 段 …</text>`;
      const can = k => P.mode === 'len' || (P.ends === 'both' || (k > 0 && k < seg) || (P.ends === 'one' && k === 0));
      const plantedK = new Set(); if (P.mode === 'cnt') { let c = 0; for (let k = 0; k <= seg && c < S.planted; k++) if (can(k)) { plantedK.add(k); c++; } } else { let c = 0; for (let k = P.add === 1 ? 0 : 1; k <= seg && c < S.planted; k++) { plantedK.add(k); c++; } }
      pts.forEach(k => { const x = segX(k); svg += `<line x1="${x}" y1="${top}" x2="${x}" y2="${top + 26}" stroke="#a8885a" stroke-width="2"/>`; if (S.phase !== 'seg' || P.mode === 'len') { if (plantedK.has(k)) svg += `<text x="${x}" y="${top - 4}" font-size="26" text-anchor="middle" class="gxgrow">${P.ob.em}</text>`; else if (P.mode === 'cnt' && !can(k)) svg += `<text x="${x}" y="${top - 4}" font-size="22" text-anchor="middle">${k === 0 ? '🪨' : P.ends === 'one' ? '🏠' : '🪨'}</text>`; } });
      if (showAll && (S.phase !== 'seg' || P.mode === 'cnt')) for (let k = 0; k < seg; k++) svg += `<text x="${(segX(k) + segX(k + 1)) / 2}" y="${top + 44}" font-size="11" text-anchor="middle" fill="#7a5a3a">${P.d}</text>`;
      svg += `<text x="${x0}" y="${top + 64}" font-size="13" fill="#8a6a4a">${P.mode === 'cnt' ? `總長 ${P.L} ${P.U}` : S.phase === 'done' ? `總長 ${P.L} ${P.U}` : '總長 ？'}</text><text x="${x1}" y="${top + 64}" font-size="13" text-anchor="end" fill="#8a6a4a">每隔 ${P.d} ${P.U}${P.sides > 1 ? `・道路${S.side === 2 ? '另一' : '這一'}側` : ''}</text>`;
      const tot = P.mode === 'cnt' ? P.seg + P.add : P.n;
      info = `<span>規則 <b>${GX_ENDS[P.ends]}</b></span><span>已種 <b>${S.planted + (S.side === 2 ? tot : 0)}</b> ${P.ob.c}</span>${P.mode === 'cnt' ? `<span>${S.phase === 'seg' ? '段數 ？' : `段數 <b>${P.seg}</b>`}</span>` : ''}`;
      if (S.phase === 'seg' && P.mode === 'cnt') ctl = gxChips(S, 's', P.seg, [P.seg + 1, P.seg - 1, P.seg + 2], ' 段');
      if (S.phase === 'side') ctl = gxChips(S, 'h', P.n, [P.N, P.N - 2, P.n + 1], ` ${P.ob.c}`);
      if (S.phase === 'plant') ctl = S.planted < tot ? `<div class="tbrow">${tbBtn('gxplant', 1, `🌱 種下一${P.ob.c}`)}${gxFast(S) && tot - S.planted > 3 ? tbBtn('gxplant', 999, '⏩ 種完這一側', 'sm') : ''}</div>` : (P.sides > 1 && S.side === 1 ? `<div class="tbrow">${tbBtn('gxside', 2, '↔️ 道路另一側也種一樣多')}</div>` : '');
      if (S.phase === 'seg' && P.mode === 'len') ctl = `<div class="gxq">${P.n} ${P.ob.c}（${GX_ENDS[P.ends]}）之間有幾段？</div>` + gxChips(S, 's', P.seg, [P.n, P.n - 1, P.n + 1], ' 段');
      if (S.phase === 'price') ctl = `<div class="gxq">共 ${P.n} ${P.ob.c}，一${P.ob.c} ${P.price} 元</div>` + gxChips(S, 'c', P.n * P.price, [(P.n - 1) * P.price, (P.n + 1) * P.price, P.seg * P.price], ' 元');
      if (S.phase === 'done') ctl = `<div class="ckwin">${P.mode === 'cnt' ? `${P.L} ÷ ${P.d} ＝ ${P.seg} 段，${GX_ENDS[P.ends]} → ${P.seg + P.add} ${P.ob.c}${P.sides > 1 ? ` × 2 側 ＝ ${P.n}` : ''}${P.price ? `，${P.n} × ${P.price} ＝ <b>${P.v}</b> 元` : ` → <b>${P.n}</b> ${P.ob.c}`}` : `${P.sides > 1 ? `${P.N} ÷ 2 ＝ ${P.n}，` : ''}${P.n} ${P.ob.c}有 ${P.seg} 段，${P.seg} × ${P.d} ＝ <b>${P.L}</b> ${P.U}`}</div>`;
    } else {
      const n = Math.min(P.n, 14), x0 = 50, sp = (590 - x0) / (n - 1), top = 60;
      for (let i = 0; i < n; i++) { const x = x0 + i * sp; svg += `<rect x="${x - 3}" y="${top}" width="6" height="70" rx="3" fill="#c98b4a"/>`; if (i < n - 1) svg += `<g data-ta="gxlight" data-tv="${i}" style="cursor:pointer"><rect x="${x + 6}" y="${top + 20}" width="${sp - 12}" height="30" rx="8" fill="${S.lit[i] ? '#ffe27a' : '#f4ecdb'}" stroke="${S.lit[i] ? '#e0a800' : '#d8c7a4'}"/><text x="${x + sp / 2}" y="${top + 41}" font-size="14" text-anchor="middle">${S.lit[i] ? '✨' : ''}</text></g>`; }
      const k = Object.keys(S.lit).length; info = `<span>${P.n} ${P.ob.c}${P.ob.n}</span><span>已點亮 <b>${k}</b> 個間隔</span>`;
      ctl = k >= P.n - 1 ? `<div class="ckwin">${P.n} ${P.ob.c}排成一列，中間有 ${P.n} － 1 ＝ <b>${P.n - 1}</b> 個間隔</div>` : (gxFast(S) ? `<div class="tbrow">${tbBtn('gxlight', 'all', '⏩ 全部點亮', 'sm')}</div>` : '');
    }
    return `<div class="gxhead"><b>${gxTitle(P)}</b>${gxModeBar(S)}</div><div class="gxinfo">${info}</div>${gxTip(S)}<svg class="gxsvg" viewBox="0 0 ${W} ${H}" width="100%">${svg}</svg>${S.msg ? `<div class="ckmsg">${S.msg}</div>` : ''}${ctl}`; },
  read(S) { const P = S.P; if (P.mode === 'gaps') return Object.keys(S.lit).length >= P.n - 1 ? `中間有 <b>${P.n - 1}</b> 個間隔` : `點亮了 ${Object.keys(S.lit).length} 個間隔`; if (S.phase !== 'done') return P.mode === 'nth' ? `在第 ${S.cur} ${P.ob.c}` : `已種 ${S.planted} ${P.ob.c}`; return P.mode === 'nth' ? `相距 <b>${P.v}</b> ${P.U}` : P.mode === 'len' ? `路長 <b>${P.L}</b> ${P.U}` : P.price ? `共要 <b>${P.v}</b> 元` : `共 <b>${P.n}</b> ${P.ob.c}`; },
  act(S, a, v) { const P = S.P; S.msg = '';
    if (a === 'gxmode') { S.mode = v; S.t0 = Date.now(); return; }
    if (a === 'gxlvl') { S.lvl = +v; S.cur = P.a; S.passes = 0; return; }
    if (a === 'gxpick') { const r = gxPickAct(S, v); if (r !== true) return r === 'bad' ? undefined : false; const key = String(v).split('_')[0];
      if (P.mode === 'nth' && key === 'g') { S.phase = 'done'; gxReward(S, gxTitle(P)); }
      if (key === 's' && P.mode === 'cnt') S.phase = 'plant';
      if (key === 'h') S.phase = 'plant';
      if (key === 's' && P.mode === 'len') { S.phase = 'done'; gxReward(S, gxTitle(P)); }
      if (key === 'c') { S.phase = 'done'; gxReward(S, gxTitle(P)); } return; }
    if (a === 'gxmv') { if (S.phase !== 'move') return false; const k = +v, nx = S.cur + k; if (nx < 1 || nx > Math.max(P.a, P.b) + 3) return false;
      if (P.relay && S.lvl === 3 && S.passes >= 3 && nx !== P.b) { S.msg = '高級挑戰：3 次內要傳到，重新來一次！'; S.cur = P.a; S.passes = 0; return; }
      S.cur = nx; S.passes++; if (S.cur === P.b) { S.phase = 'ask'; S.msg = P.relay ? '🙌 接到球了！' : '🏁 到了！'; } return; }
    if (a === 'gxplant') { const tot = P.mode === 'cnt' ? P.seg + P.add : P.n; if (S.phase !== 'plant' || S.planted >= tot) return false; S.planted = v === 999 ? tot : S.planted + 1;
      if (S.planted >= tot && (P.sides === 1 || S.side === 2)) { if (P.mode === 'len') S.phase = 'seg'; else if (P.price) S.phase = 'price'; else { S.phase = 'done'; gxReward(S, gxTitle(P)); } } return; }
    if (a === 'gxside') { if (S.side === 2) return false; S.side = 2; if (P.mode === 'len') S.phase = 'seg'; else if (P.price) S.phase = 'price'; else { S.phase = 'done'; gxReward(S, gxTitle(P)); } return; }
    if (a === 'gxlight') { if (v === 'all') { for (let i = 0; i < P.n - 1; i++) S.lit[i] = 1; } else { if (S.lit[v]) delete S.lit[v]; else S.lit[v] = 1; } if (Object.keys(S.lit).length >= P.n - 1) gxReward(S, gxTitle(P)); return; }
    return false; },
  check(S) { return '照題目的規則操作，先判斷有幾個間隔' }
};

/* ---------- 環形間隔：兔兔花盆花園／小熊環湖步道／松鼠環形森林／貓咪圓桌派對 ---------- */
function ringParse(q) {
  const t = mxPlain(q); if (!t || !/圓周|圓形|圍成\S{0,2}圓|圍成一圈|繞一圈|環湖|圓圈|圓桌/.test(t) || /跑一圈|同時|分鐘|小時/.test(t)) return null;
  const ob = gxObj(t), U = gxU(t), C = (t.match(/圓周(?:長)?\s*(\d+(?:\.\d+)?)\s*(公尺|公分|公里)/) || [])[1], dM = t.match(/每隔\s*(\d+(?:\.\d+)?)\s*(公尺|公分|公里)/), nM = t.match(/(?:擺|放|共|種|插|有)\s*(\d+)\s*(個|盆|座|棵|枝|支|張|盞|根)/);
  const pk = t.match(/(\d+)\s*(?:位|個|名)\S{0,6}圍成\S{0,3}圓\S*每隔\s*(\d+)\s*(?:人|位)/);
  if (pk) { const n = +pk[1], k = +pk[2], v = n / k; if (v % 1 || n > 60 || !gxOk(q, [v])) return null; return { mode: 'every', n, k, v, ob: { n: '人', em: '🧒', c: '人' }, U }; }
  if (C && nM && /每個間隔|間隔幾|相距幾|每兩/.test(t)) { const c = +C, n = +nM[1], d = gxR(c / n); if (n > 60 || !gxOk(q, [d])) return null; return { mode: 'gap', C: c, n, d, U, ob, v: d }; }
  if (C && dM) { const c = +C, d = +dM[1], n = gxR(c / d); if (n % 1 || n > 60 || !gxOk(q, [n])) return null; return { mode: 'cnt', C: c, n, d, U, ob, v: n }; }
  if (dM && nM && /周長|長幾/.test(t)) { const d = +dM[1], n = +nM[1], c = gxR(n * d); if (n > 60 || !gxOk(q, [c])) return null; return { mode: 'len', C: c, n, d, U, ob, v: c }; }
  return null;
}
const gxRingTitle = P => P.mode === 'gap' ? '🪴 兔兔花盆花園' : P.mode === 'cnt' ? '🐻 小熊環湖步道' : P.mode === 'len' ? '🐿️ 松鼠環形森林' : '🐱 貓咪圓桌派對';
TOOLS.ring = { n: '環形間隔花園', ic: '🪴', tip: '圍成一圈時，最後一個和第一個之間也有一個間隔：物件數 ＝ 間隔數。',
  init(q) { const P = ringParse(q) || { mode: 'gap', C: 40, n: 5, d: 8, U: '公尺', ob: gxObj('花盆'), v: 8 }, S = { P, qt: mxPlain(q), mode: 'normal', t0: Date.now(), msg: '', want: {}, done: {}, lit: {}, pos: 0, placed: P.mode === 'cnt' ? 1 : P.n, flags: 0, flagged: {} };
    S.phase = P.mode === 'every' ? 'flag' : P.mode === 'cnt' ? 'place' : 'light';
    S.want.k = P.n; S.want.p = P.n; S.want.f = P.v; S.wrongMsg = { k: '圍成一圈：最後一個和第一個之間還有一個間隔喔！', p: '起點已經有一個，繞回來時不用再放。', f: `數一數圓上的旗子，或算一算 ${P.n} ÷ ${P.k}` }; return S; },
  html(S) { const P = S.P, cx = 170, cy = 150, r = 112, n = P.n, ang = i => -Math.PI / 2 + 2 * Math.PI * i / n, pt = i => [cx + r * Math.cos(ang(i)), cy + r * Math.sin(ang(i))];
    S.tip = S.phase === 'light' ? '沿著圓走一圈，把每個間隔點亮，別忘了最後一個回到第一個的間隔。' : S.phase === 'ask' ? '間隔數和物件數一樣嗎？' : S.phase === 'place' ? `每隔 ${P.d} ${P.U} 放一個，走一圈 ${P.C} ${P.U} 回到起點。` : S.phase === 'askp' ? '回到起點時，那裡已經有一個了。' : S.phase === 'flag' ? `點圓上的人發旗子：從第 1 位開始，每隔 ${P.k} 人給一支。${S.mode === 'guide' ? '圓外的小數字是第幾位，數一數就知道誰拿旗。' : ''}` : S.phase === 'askf' ? `旗子發完了！數一數${S.mode === 'guide' ? `，或算一算 ${P.n} ÷ ${P.k}` : ''}，總共幾支？` : '';
    let svg = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#eaf6dc" stroke="#cfe3b8" stroke-width="18"/>`;
    const show = S.phase === 'place' || S.phase === 'askp' ? S.placed : n;
    for (let i = 0; i < n; i++) { const a0 = ang(i), a1 = ang(i + 1), on = S.lit[i] || (S.phase === 'place' && i < S.placed - 1) || S.phase === 'done'; if (P.mode !== 'every') svg += `<path data-ta="gxring" data-tv="${i}" d="M${cx + r * Math.cos(a0)} ${cy + r * Math.sin(a0)} A${r} ${r} 0 0 1 ${cx + r * Math.cos(a1)} ${cy + r * Math.sin(a1)}" fill="none" stroke="${on ? '#ffc94d' : 'transparent'}" stroke-width="16" stroke-linecap="round" style="cursor:pointer;pointer-events:stroke"/><path data-ta="gxring" data-tv="${i}" d="M${cx + r * Math.cos(a0)} ${cy + r * Math.sin(a0)} A${r} ${r} 0 0 1 ${cx + r * Math.cos(a1)} ${cy + r * Math.sin(a1)}" fill="none" stroke="rgba(0,0,0,0.001)" stroke-width="26" style="cursor:pointer;pointer-events:stroke"/>`; }
    for (let i = 0; i < show; i++) { const [x, y] = pt(i), flag = P.mode === 'every' && S.flagged && S.flagged[i], tap = P.mode === 'every' && S.phase === 'flag'; svg += `${tap ? `<g data-ta="gxflag" data-tv="${i}" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="${n > 30 ? 10 : 14}" fill="transparent"/></g>` : ''}<text x="${x}" y="${y + 9}" font-size="${n > 30 ? 16 : 24}" text-anchor="middle" ${tap ? 'pointer-events="none"' : ''}>${P.ob.em}</text>${flag ? `<text x="${x + 10}" y="${y - 8}" font-size="15" text-anchor="middle" ${tap ? 'pointer-events="none"' : ''}>🚩</text>` : ''}${n <= 24 || (P.mode === 'every' && S.mode !== 'chal') ? `<text x="${cx + (r + 26) * Math.cos(ang(i))}" y="${cy + (r + 26) * Math.sin(ang(i)) + 4}" font-size="11" text-anchor="middle" fill="#8a6a4a">${i + 1}</text>` : ''}`; }
    const [ax, ay] = pt(S.pos % n); svg += gxAv(cx + (r - 34) * Math.cos(ang(S.pos % n)), cy + (r - 34) * Math.sin(ang(S.pos % n)) + 18, 0.32, 'gxhop');
    svg += `<text x="${cx}" y="${cy - 6}" font-size="13" text-anchor="middle" fill="#6b8a4a">圓周</text><text x="${cx}" y="${cy + 14}" font-size="18" font-weight="700" text-anchor="middle" fill="#4f7a3a">${P.mode === 'len' && S.phase !== 'done' ? '？' : P.mode === 'every' ? `${P.n} 人` : `${P.C} ${P.U}`}</text>`; void ax; void ay;
    const k = Object.keys(S.lit).length;
    const info = P.mode === 'every' ? `<span>${P.n} 人圍成一圈</span><span>每隔 ${P.k} 人一支旗</span><span>已發 <b>${S.flags}</b> 支</span>` : `<span>圓周長度 <b>${P.mode === 'len' && S.phase !== 'done' ? '？' : P.C + ' ' + P.U}</b></span><span>${P.ob.n}數量 <b>${P.mode === 'cnt' && S.phase !== 'done' ? `${S.placed}（放置中）` : n + ' ' + P.ob.c}</b></span><span>已標記間隔 <b>${S.phase === 'place' ? S.placed - 1 : k}</b> 段</span>`;
    let ctl = '';
    if (S.phase === 'light') ctl = `<div class="tbrow">${tbBtn('gxrstep', 1, `🚶 沿著${P.ob.n === '路燈' ? '步道' : '花圃'}前進一個間隔`)}${gxFast(S) ? tbBtn('gxrstep', 99, '⏩ 走完一圈', 'sm') : ''}</div><small>也可以直接點圓上的間隔</small>`;
    if (S.phase === 'ask') ctl = `<div class="gxq">${n} ${P.ob.c}${P.ob.n}圍成一圈，有幾個間隔？</div>` + gxChips(S, 'k', n, [n - 1, n + 1], ' 個');
    if (S.phase === 'place') ctl = `<div class="tbrow">${tbBtn('gxrplace', 1, `${P.ob.em} 每隔 ${P.d} ${P.U} 放一個`)}${gxFast(S) && n > 6 ? tbBtn('gxrplace', 99, '⏩ 放完一圈', 'sm') : ''}</div><small>已走 ${gxR((S.placed - 1) * P.d)} ／ ${P.C} ${P.U}</small>`;
    if (S.phase === 'askp') ctl = `<div class="gxq">走回起點了！一圈總共要放幾${P.ob.c}？</div>` + gxChips(S, 'p', n, [n + 1, n - 1], ` ${P.ob.c}`);
    if (S.phase === 'flag') ctl = `<div class="gxq">👆 點圓上要發旗的人：每隔 ${P.k} 人一支（已發 ${S.flags} 支）</div>`;
    if (S.phase === 'askf') ctl = `<div class="gxq">${P.n} 人圍成一圈，每隔 ${P.k} 人一支旗，一共發幾支？</div>` + gxChips(S, 'f', P.v, [P.v + 1, P.v - 1, P.v + 2], ' 支');
    if (S.phase === 'done') ctl = `<div class="ckwin">${P.mode === 'gap' ? `${n} ${P.ob.c}圍一圈 ＝ ${n} 個間隔，${P.C} ÷ ${n} ＝ <b>${P.d}</b> ${P.U}` : P.mode === 'cnt' ? `${P.C} ÷ ${P.d} ＝ ${n} 個間隔 ＝ <b>${n}</b> ${P.ob.c}（圍成一圈，物件數 ＝ 間隔數）` : P.mode === 'len' ? `${n} ${P.ob.c}圍一圈 ＝ ${n} 個間隔，${n} × ${P.d} ＝ <b>${P.C}</b> ${P.U}` : `${P.n} ÷ ${P.k} ＝ <b>${P.v}</b> 支`}</div><div class="gxcmp"><span>📏 直線（兩端都有）：5 個 → 4 個間隔</span><span>⭕ 圍成一圈：5 個 → 5 個間隔</span></div>`;
    return `<div class="gxhead"><b>${gxRingTitle(P)}</b>${gxModeBar(S)}</div><div class="gxinfo">${info}</div>${gxTip(S)}<svg class="gxsvg gxring" viewBox="0 0 340 300" width="100%">${svg}</svg>${S.msg ? `<div class="ckmsg">${S.msg}</div>` : ''}${ctl}`; },
  read(S) { const P = S.P; if (S.phase !== 'done') return P.mode === 'every' ? (S.phase === 'askf' ? '旗子發完了，總共幾支？' : `已發 ${S.flags} 支旗`) : `標記了 ${Object.keys(S.lit).length} 個間隔`; return P.mode === 'gap' ? `每個間隔 <b>${P.d}</b> ${P.U}` : P.mode === 'cnt' ? `共 <b>${P.n}</b> ${P.ob.c}` : P.mode === 'len' ? `圓周長 <b>${P.C}</b> ${P.U}` : `共 <b>${P.v}</b> 支`; },
  act(S, a, v) { const P = S.P; S.msg = '';
    if (a === 'gxmode') { S.mode = v; S.t0 = Date.now(); return; }
    if (a === 'gxpick') { const r = gxPickAct(S, v); if (r !== true) return r === 'bad' ? undefined : false; S.phase = 'done'; gxReward(S, gxRingTitle(P)); return; }
    if (a === 'gxring' || a === 'gxrstep') { if (S.phase !== 'light') return false; if (a === 'gxring') { if (S.lit[v]) delete S.lit[v]; else S.lit[v] = 1; S.pos = +v + 1; } else { const k = v === 99 ? P.n : 1; for (let j = 0; j < k; j++) { const i = Object.keys(S.lit).length; if (i >= P.n) break; S.lit[i] = 1; S.pos = i + 1; } }
      if (Object.keys(S.lit).length >= P.n) { S.phase = 'ask'; S.msg = '⭕ 繞完一圈了！'; } else if (Object.keys(S.lit).length === P.n - 1 && !S.lit[P.n - 1]) S.msg = '還差一個：最後一個回到第一個的間隔！'; return; }
    if (a === 'gxrplace') { if (S.phase !== 'place') return false; const k = v === 99 ? P.n : 1; for (let j = 0; j < k && S.placed < P.n; j++) { S.placed++; S.pos = S.placed - 1; } if (S.placed >= P.n) { S.phase = 'askp'; S.pos = 0; S.msg = '🏁 再走一段就回到起點，起點已經有一個了！'; } return; }
    if (a === 'gxflag') { if (S.phase !== 'flag' || S.flags >= P.v) return false; const i = +v; if (S.flagged[i]) { S.msg = '這位已經拿到旗子了'; return 'nosave'; } if (i % P.k !== 0) { S.msg = S.mode === 'guide' ? `第 ${i + 1} 位還不到：每數 ${P.k} 位才發一支` : `第 ${i + 1} 位還不到，每隔 ${P.k} 人發一支，再數數看`; return 'nosave'; } S.flagged[i] = 1; S.flags++; S.pos = i; if (S.flags >= P.v) { S.phase = 'askf'; S.pos = 0; } return; }
    return false; },
  check(S) { return '圍成一圈：物件數和間隔數一樣多' }
};

/* ---------- 封閉多邊形：森林氣球嘉年華／蜂巢保衛戰／魔法召喚陣 ---------- */
const GX_SHAPE = [[/正三角形|三角形/, 3, '正三角形'], [/正方形/, 4, '正方形'], [/正五邊形/, 5, '正五邊形'], [/正六邊形/, 6, '正六邊形'], [/正八邊形/, 8, '正八邊形']];
function polyParse(q) {
  const t = mxPlain(q); if (!t) return null; const sh = GX_SHAPE.find(([r]) => r.test(t)); if (!sh || /面積|周長是|周長多少|周長幾/.test(t)) return null; const s = sh[1], U = gxU(t), ob = gxObj(t.replace(/正\S{0,3}形/g, ''));
  const aM = t.match(/(?:每邊|邊長)\s*(\d+(?:\.\d+)?)\s*(公尺|公分)/), dM = t.match(/每隔\s*(\d+(?:\.\d+)?)\s*(公尺|公分)/), NM = t.match(/共\s*(?:種|擺|放)?\s*(\d+)\s*(?:棵|盆|顆|個|枝|支|盞)/);
  const st1 = t.match(/每邊\s*(\d+)\s*個\S{0,3}用\s*(\d+)\s*個\S{0,8}每邊\s*(\d+)\s*個\S{0,3}(?:要|用)幾/), st2 = t.match(/用了\s*(\d+)\s*個\S{0,6}每邊幾/);
  const base = { s, shape: sh[2], U, ob };
  if (st1) { const k = +st1[3], N = s * (k - 1); if (!gxOk(q, [N])) return null; return Object.assign(base, { mode: 'stones', k, N, v: N, ob: { n: '棋子', em: '⚫', c: '個' } }); }
  if (st2) { const N = +st2[1], k = N / s + 1; if (k % 1 || !gxOk(q, [k])) return null; return Object.assign(base, { mode: 'stonesInv', k, N, v: k, ob: { n: '棋子', em: '⚫', c: '個' } }); }
  if (!aM || !/轉角|頂點|角都/.test(t)) return null; const a = +aM[1];
  if (dM && /共幾|幾顆|幾個|幾棵|幾盆/.test(t)) { const d = +dM[1], g = gxR(a / d), N = s * g; if (g % 1 || g > 40 || !gxOk(q, [N])) return null; return Object.assign(base, { mode: 'cnt', a, d, g, N, v: N }); }
  if (NM && /相距幾|間隔幾|每兩/.test(t)) { const N = +NM[1], g = gxR(N / s), d = gxR(a / g); if (g % 1 || g > 40 || !gxOk(q, [d])) return null; return Object.assign(base, { mode: 'gap', a, d, g, N, v: d }); }
  return null;
}
const gxPolyTitle = P => P.mode === 'cnt' ? '🎈 森林氣球嘉年華' : P.mode === 'gap' ? '🐝 蜂巢保衛戰' : '🔮 魔法召喚陣';
TOOLS.poly = { n: '多邊形間隔嘉年華', ic: '🎈', tip: '封閉圖形每個轉角都放時，轉角是兩條邊共用的，不能重複算：總數 ＝ 邊數 × 每邊的間隔數。',
  init(q) { const P = polyParse(q) || { mode: 'cnt', s: 6, shape: '正六邊形', a: 30, d: 3, g: 10, N: 60, U: '公尺', ob: gxObj('氣球'), v: 60 }, S = { P, qt: mxPlain(q), mode: 'normal', t0: Date.now(), msg: '', want: {}, done: {}, sides: 0 };
    if (P.mode === 'cnt') { S.phase = 'g'; S.want.g = P.g; S.wrongMsg = { g: `每邊 ${P.a} ${P.U}，每隔 ${P.d} ${P.U}：${P.a} ÷ ${P.d}` }; }
    if (P.mode === 'gap') { S.phase = 'g'; S.want.g = P.g; S.wrongMsg = { g: `轉角共用不重複算：${P.N} ÷ ${P.s} 條邊` }; }
    if (P.mode === 'stones') { S.phase = 'build'; S.want.e = P.k - 1; S.wrongMsg = { e: '每邊扣掉一個轉角（轉角屬於下一條邊）' }; }
    if (P.mode === 'stonesInv') { S.phase = 'g'; S.want.g = P.k - 1; S.wrongMsg = { g: `${P.N} ÷ ${P.s} 條邊 ＝ 每邊（不含終點轉角）幾個？` }; }
    return S; },
  html(S) { const P = S.P, cx = 170, cy = 155, R = 115, s = P.s, ang = i => -Math.PI / 2 + 2 * Math.PI * i / s, V = i => [cx + R * Math.cos(ang(i)), cy + R * Math.sin(ang(i))];
    const per = P.mode === 'cnt' || P.mode === 'gap' ? P.g : P.k - 1;
    S.tip = S.phase === 'g' ? (P.mode === 'cnt' ? `第一步：每邊 ${P.a} ${P.U}，每隔 ${P.d} ${P.U}，一條邊分成幾段？` : P.mode === 'gap' ? `${P.N} ${P.ob.c}分在 ${s} 條邊上（轉角共用），每邊分到幾段？` : `${P.N} 個平均分到 ${s} 條邊，每邊（不算終點轉角）幾個？`) : S.phase === 'build' ? `一條邊一條邊佈置，轉角已經有${P.ob.n}就不要再放。` : '';
    let svg = `<polygon points="${Array.from({ length: s }, (_, i) => V(i).join(',')).join(' ')}" fill="#fff6e0" stroke="#e0c48a" stroke-width="6" stroke-linejoin="round"/>`;
    const show = Math.min(per, 20);
    for (let e = 0; e < s; e++) { if (e >= S.sides && S.phase !== 'done') continue; const [x0, y0] = V(e), [x1, y1] = V(e + 1); for (let j = 0; j < show; j++) { const f = j / show, x = x0 + (x1 - x0) * f, y = y0 + (y1 - y0) * f; svg += `<text x="${x}" y="${y + 7}" font-size="${j === 0 ? 22 : 15}" text-anchor="middle" class="${j === 0 ? 'gxcorner' : 'gxgrow'}">${P.ob.em}</text>`; } }
    for (let i = 0; i < s; i++) { const [x, y] = V(i), on = i < S.sides || S.phase === 'done'; if (on) svg += `<circle cx="${x}" cy="${y}" r="15" fill="none" stroke="#ffb400" stroke-width="3" class="gxshare"/>`; svg += `<text x="${cx + (R + 24) * Math.cos(ang(i))}" y="${cy + (R + 24) * Math.sin(ang(i)) + 4}" font-size="11" text-anchor="middle" fill="#a0784a">轉角${i + 1}</text>`; }
    if (P.mode === 'cnt' || P.mode === 'gap') { const [x0, y0] = V(0), [x1, y1] = V(1); svg += `<text x="${(x0 + x1) / 2 + 18}" y="${(y0 + y1) / 2 - 6}" font-size="13" fill="#8a5a3a">${P.a} ${P.U}</text>`; }
    svg += gxAv(cx, cy + 30, 0.4, S.phase === 'done' ? 'gxcheer' : 'gxhop');
    const info = `<span>${P.shape}・${s} 條邊</span>${P.a ? `<span>每邊 <b>${P.a} ${P.U}</b></span>` : ''}<span>已佈置 <b>${S.sides}</b> ／ ${s} 邊</span><span>${P.ob.n} <b>${S.phase === 'done' ? (P.N || s * per) : S.sides * per}</b> ${P.ob.c}</span>`;
    let ctl = '';
    if (S.phase === 'g') ctl = gxChips(S, 'g', per, [per + 1, per - 1, P.N || 0], P.mode === 'stonesInv' ? ' 個' : ' 段');
    if (S.phase === 'build') ctl = S.mode === 'normal' && P.mode === 'stones' && !S.done.e ? `<div class="gxq">每邊 ${P.k} 個，轉角是兩邊共用的。佈置一條邊時要放幾個（終點轉角留給下一邊）？</div>` + gxChips(S, 'e', P.k - 1, [P.k, P.k - 2, P.k + 1], ' 個')
      : `<div class="tbrow">${tbBtn('gxside2', 1, `${P.ob.em} 佈置第 ${S.sides + 1} 條邊`)}${gxFast(S) && s - S.sides > 2 ? tbBtn('gxside2', 99, '⏩ 全部佈置', 'sm') : ''}</div>`;
    if (S.phase === 'done') ctl = `<div class="ckwin">${P.mode === 'cnt' ? `${P.a} ÷ ${P.d} ＝ ${P.g} 段，${s} 條邊 × ${P.g} ＝ <b>${P.N}</b> ${P.ob.c}（轉角不重複算）` : P.mode === 'gap' ? `${P.N} ÷ ${s} ＝ 每邊 ${P.g} 段，${P.a} ÷ ${P.g} ＝ <b>${P.d}</b> ${P.U}` : P.mode === 'stones' ? `每邊 ${P.k} 個扣掉一個轉角 ＝ ${P.k - 1}，${s} × ${P.k - 1} ＝ <b>${P.N}</b> 個` : `${P.N} ÷ ${s} ＝ ${P.k - 1}，再加回一個轉角 ＝ 每邊 <b>${P.k}</b> 個`}</div>`;
    return `<div class="gxhead"><b>${gxPolyTitle(P)}</b>${gxModeBar(S)}</div><div class="gxinfo">${info}</div>${gxTip(S)}<svg class="gxsvg gxring" viewBox="0 0 340 310" width="100%">${svg}</svg>${S.msg ? `<div class="ckmsg">${S.msg}</div>` : ''}${ctl}`; },
  read(S) { const P = S.P; if (S.phase !== 'done') return `佈置了 ${S.sides} 條邊`; return P.mode === 'cnt' ? `共 <b>${P.N}</b> ${P.ob.c}` : P.mode === 'gap' ? `相距 <b>${P.d}</b> ${P.U}` : P.mode === 'stones' ? `要 <b>${P.N}</b> 個` : `每邊 <b>${P.k}</b> 個`; },
  act(S, a, v) { const P = S.P; S.msg = '';
    if (a === 'gxmode') { S.mode = v; S.t0 = Date.now(); return; }
    if (a === 'gxpick') { const r = gxPickAct(S, v); if (r !== true) return r === 'bad' ? undefined : false; const key = String(v).split('_')[0]; if (key === 'g' && P.mode === 'stonesInv') { S.phase = 'done'; S.sides = P.s; gxReward(S, gxPolyTitle(P)); } else S.phase = 'build'; return; }
    if (a === 'gxside2') { if (S.phase !== 'build') return false; S.sides = v === 99 ? P.s : S.sides + 1; if (S.sides > 1 && S.sides < P.s) S.msg = `✨ 轉角 ${S.sides} 已經有${P.ob.n}了，是兩條邊共用的，不重複算！`; if (S.sides >= P.s) { S.phase = 'done'; S.msg = '🎉 繞回起點：第一個轉角也已經有了！'; gxReward(S, gxPolyTitle(P)); } return; }
    return false; },
  check(S) { return '轉角是兩邊共用的，不能重複算' }
};

/* ---------- 篩選、扣除、分組、包裝：小雞雞蛋運輸工廠等 ---------- */
const GX_GOODS = [[/雞蛋|蛋/, '雞蛋', '🥚', '小雞雞蛋運輸工廠'], [/晶片/, '晶片', '💾', '魔法晶片加工廠'], [/巧克力/, '巧克力', '🍫', '小熊糖果工廠'], [/糖果|糖/, '糖果', '🍬', '小熊糖果工廠'], [/橡實/, '橡實', '🌰', '松鼠橡實加工廠'], [/章魚燒/, '章魚燒', '🐙', '章魚燒小舖'], [/水蜜桃|桃/, '水蜜桃', '🍑', '狐狸水果果園'], [/蘋果/, '蘋果', '🍎', '狐狸水果果園'], [/橘|柳丁/, '橘子', '🍊', '狐狸水果果園'], [/菜|蘿蔔/, '蔬菜', '🥬', '兔兔蔬菜配送中心'], [/木材|木頭/, '木材', '🪵', '河狸木材加工廠'], [/冰塊/, '冰塊', '🧊', '企鵝冰塊工廠'], [/水晶/, '水晶', '💎', '魔法水晶加工廠'], [/種子/, '種子', '🌱', '星光種子工廠'], [/玩具/, '玩具', '🧸', '貓咪玩具工廠'], [/禮物/, '禮物', '🎁', '禮物包裝工坊'], [/泡芙/, '泡芙', '🧁', '點心工廠']];
const GX_LOSS = '撞破|破掉|打破|破|壞掉|損壞|壞|爛掉|爛|腐壞|腐爛|融化|不良|瑕疵|偷吃|吃掉|送給|用掉';
function packParse(q) {
  const t = mxPlain(q); if (!t || /公分|公尺|公升|毫升|公克|公斤|分數|元/.test(t)) return null;
  const g = GX_GOODS.find(([r]) => r.test(t)); const goods = g ? { n: g[1], em: g[2], fac: g[3] } : { n: '貨物', em: '📦', fac: '森林包裝工廠' };
  const unit = (t.match(/\d+\s*(顆|個|塊|根|包|瓶|片)/) || [])[1] || '個';
  const grp = t.match(/每\s*(\d+)\s*(?:顆|個|塊|片)?\s*(?:裝|放|綁|包)\s*(?:成)?\s*(?:1|一)\s*(盒|箱|袋|包|束|籃|桶)/) || t.match(/(\d+)\s*(?:顆|個|塊|片)\s*(?:裝|放)\s*(?:1|一)\s*(盒|箱|袋|包|束|籃)/);
  const share = t.match(/平分(?:到|給|成)\s*(\d+)\s*(?:個|位|名)?\s*(袋子|袋|盒|籃|盤子|人|小朋友|同學|鄰居)/);
  const mul = t.match(/1\s*(盒|包|箱|袋)\s*\S{0,6}?\s*(\d+)\s*(個|顆|塊)\S{0,10}?買了\s*(\d+)\s*(盒|包|箱|袋)/);
  if (mul && share) { const a = +mul[2], b = +mul[4], n = +share[1], tot = a * b, v = tot / n; if (v % 1 || !gxOk(q, [v])) return null; return { mode: 'mul', a, b, box0: mul[1], n, tot, v, who: share[2], goods, unit }; }
  const lossM = t.match(new RegExp('(?:' + GX_LOSS + ')\\s*(?:了)?\\s*(\\d+)')) || t.match(new RegExp('(\\d+)\\s*(?:顆|個|塊)\\s*(?:' + GX_LOSS + ')'));
  const nums = (t.match(/\d+/g) || []).map(Number), T = nums[0];
  if (lossM && T) { const L = +lossM[1]; if (L >= T) return null; const good = T - L;
    if (grp) { const p = +grp[1], boxes = Math.floor(good / p), rem = good % p, v = mxAns(q) && mxAns(q).length === 2 ? [boxes, rem] : [boxes]; if (!gxOk(q, v)) return null; return { mode: 'sub', T, L, good, p, box: grp[2], boxes, rem, goods, unit, v }; }
    if (share) { const n = +share[1], each = good / n; if (each % 1 || !gxOk(q, [each])) return null; return { mode: 'subshare', T, L, good, n, each, who: share[2], goods, unit, v: [each] }; } return null; }
  if (grp && T >= 100 && nums.length <= 3) { const p = +grp[1]; if (p === T) return null; const boxes = Math.floor(T / p), rem = T % p, v = mxAns(q) && mxAns(q).length === 2 ? [boxes, rem] : [boxes]; if (!gxOk(q, v)) return null; return { mode: 'pack', T, L: 0, good: T, p, box: grp[2], boxes, rem, goods, unit, v }; }
  return null;
}
/* 大量物件：用「整箱 100、整盤 10、單個」表示，不畫出幾百張圖 */
function gxLoad(n, em) { const h = Math.floor(n / 100), t = Math.floor(n / 10) % 10, o = n % 10, rep = (k, s, c) => k ? `<span class="gxl ${c}">${s.repeat(Math.min(k, 9))}${k > 9 ? `<small>×${k}</small>` : ''}</span>` : ''; return `<div class="gxload">${rep(h, '📦', 'h')}${rep(t, '🧺', 't')}${rep(o, em, 'o')}<small class="gxlk">📦＝100　🧺＝10　${em}＝1</small></div>`; }
TOOLS.pack = { n: '篩選分裝工廠', ic: '🏭', tip: '多步驟：先扣掉損壞的（減法），再按每盒幾個分裝（除法）。（總數 － 損壞）÷ 每盒個數。',
  init(q) { const P = packParse(q) || { mode: 'sub', T: 895, L: 23, good: 872, p: 8, box: '盒', boxes: 109, rem: 0, goods: { n: '雞蛋', em: '🥚', fac: '小雞雞蛋運輸工廠' }, unit: '顆', v: [109] }, S = { P, qt: mxPlain(q), mode: 'normal', t0: Date.now(), msg: '', want: {}, done: {}, out: 0, set: 1, packed: 0, bags: 0 };
    S.phase = P.mode === 'mul' ? 'unpack' : 'truck'; S.want.c = P.good; S.want.t = P.tot; S.want.p = P.p; S.wrongMsg = { c: `${P.T} － ${P.L} ＝ ？（先把破損的扣掉）`, t: `${P.a} 個一${P.box0}，${P.b} ${P.box0}：${P.a} × ${P.b}` }; return S; },
  html(S) { const P = S.P, G = P.goods, B = P.box || '盒', good = P.mode === 'mul' ? P.tot : P.good, nGrp = P.mode === 'mul' || P.mode === 'subshare' ? P.n : P.boxes;
    S.tip = { truck: '先把貨車上的貨物運進工廠。', sort: `第一步：把 ${P.L} ${P.unit}${/蛋/.test(G.n) ? '破損的雞蛋' : '不能用的'}挑出來（減法）。`, count: `算一算：${P.T} － ${P.L} ＝ ？`, unpack: `第一步：${P.a} ${P.unit}一${P.box0}，有 ${P.b} ${P.box0}，總共幾${P.unit}？（乘法）`, box: P.mode === 'sub' || P.mode === 'pack' ? `${P.mode === 'pack' ? '' : '第二步：'}把包裝機設定成每${B} ${P.p} ${P.unit}，看看可以裝成幾${B}（除法）。` : `第二步：平分給 ${P.n} ${P.who}，一輪一輪分下去（除法）。`, ship: '', done: '' }[S.phase] || '';
    const panel = `<div class="gxinfo"><span>原有${G.n} <b>${P.mode === 'mul' ? (S.done.t ? P.tot : '？') : P.T}</b></span>${P.mode === 'mul' ? '' : `<span>挑出 <b>${S.out}</b></span><span>完好${G.n} <b>${S.done.c || P.mode === 'pack' ? good : '待清點'}</b></span>`}<span>${P.mode === 'sub' || P.mode === 'pack' ? `完成裝${B} <b>${S.packed}</b>` : `每${P.who === '盤子' ? '盤' : '份'} <b>${S.bags}</b>`}</span></div>`;
    let stage = '', ctl = '';
    if (S.phase === 'truck') { stage = `<div class="gxtruck ${S.go ? 'go' : ''}">🚚</div>${gxLoad(P.T, G.em)}`; ctl = `<div class="tbrow">${tbBtn('gxtruck', 1, '🚚 卸貨進工廠')}</div>`; }
    if (S.phase === 'sort') { stage = `<div class="gxbelt"><span>${G.em}${G.em}${G.em}</span><span class="bad">${/蛋/.test(G.n) ? '💥' : '⚠️'}</span><span>${G.em}${G.em}</span></div><div class="gxbin">挑出來的：<b>${S.out}</b> ／ ${P.L} ${P.unit}</div>${gxLoad(P.T - S.out, G.em)}`;
      ctl = `<div class="tbrow">${[1, 10, 100].filter(k => k <= Math.max(1, P.L)).map(k => tbBtn('gxout', k, `挑出 ${k}`, 'sm')).join('')}${[1, 10].map(k => tbBtn('gxout', -k, `放回 ${k}`, 'sm')).join('')}</div>`; }
    if (S.phase === 'count') { stage = gxLoad(P.T - P.L, G.em); ctl = `<div class="gxq">${P.T} ${P.unit}挑出 ${P.L} ${P.unit}，完好的還有幾${P.unit}？</div>` + gxChips(S, 'c', P.good, [P.T + P.L, P.good + 10, P.good - 10], ` ${P.unit}`); }
    if (S.phase === 'unpack') { stage = `<div class="gxload">${`<span class="gxl">${('📦').repeat(Math.min(P.b, 12))}${P.b > 12 ? `<small>×${P.b}</small>` : ''}</span>`}<small class="gxlk">每${P.box0} ${P.a} ${P.unit}</small></div>`; ctl = gxChips(S, 't', P.tot, [P.a + P.b, P.tot + P.a, P.tot - P.a], ` ${P.unit}`); }
    if (S.phase === 'box') {
      if (P.mode === 'sub' || P.mode === 'pack') { const left = good - S.packed * P.p; stage = `<div class="gxmach">🏭 包裝機：每${B} <b>${S.set}</b> ${P.unit}</div>${gxLoad(left, G.em)}<div class="gxboxes">${('🎁').repeat(Math.min(S.packed, 15))}${S.packed > 15 ? `<small>…共 ${S.packed} ${B}</small>` : ''}</div>`;
        ctl = S.set !== P.p ? `<div class="tbrow">${tbStep('gxset', S.set, `每${B}裝`)}<small>題目說每${B}幾${P.unit}？</small></div>` : (S.packed < P.boxes ? `<div class="tbrow">${tbBtn('gxrun', P.boxes > 40 ? 10 : 1, `▶ 啟動包裝機（${P.boxes > 40 ? 10 : 1} ${B}）`)}${gxFast(S) ? tbBtn('gxrun', 9999, '⏩ 全部裝完', 'sm') : ''}</div>` : ''); }
      else { stage = `<div class="gxbags">${Array.from({ length: Math.min(P.n, 12) }, () => `<span>🧺<b>${S.bags}</b></span>`).join('')}${P.n > 12 ? `<small>…共 ${P.n} ${P.who}</small>` : ''}</div>${gxLoad(good - S.bags * P.n, G.em)}`;
        const each = P.mode === 'mul' ? P.v : P.each; ctl = S.bags < each ? `<div class="tbrow">${tbBtn('gxdeal', each > 30 ? 10 : 1, `🤲 每${P.who === '盤子' ? '盤' : '人'}各分 ${each > 30 ? 10 : 1} ${P.unit}`)}${gxFast(S) ? tbBtn('gxdeal', 9999, '⏩ 分完', 'sm') : ''}</div>` : ''; } }
    if (S.phase === 'done') { stage = `<div class="gxtruck go">🚚💨</div>`; ctl = `<div class="ckwin">${P.mode === 'sub' ? `（${P.T} － ${P.L}）÷ ${P.p} ＝ ${P.good} ÷ ${P.p} ＝ <b>${P.boxes}</b> ${B}${P.rem ? `……剩 ${P.rem} ${P.unit}` : ''}` : P.mode === 'pack' ? `${P.T} ÷ ${P.p} ＝ <b>${P.boxes}</b> ${B}${P.rem ? `……剩 ${P.rem} ${P.unit}` : ''}` : P.mode === 'subshare' ? `（${P.T} － ${P.L}）÷ ${P.n} ＝ ${P.good} ÷ ${P.n} ＝ <b>${P.each}</b> ${P.unit}` : `${P.a} × ${P.b} ÷ ${P.n} ＝ ${P.tot} ÷ ${P.n} ＝ <b>${P.v}</b> ${P.unit}`}</div>`; }
    void nGrp;
    return `<div class="gxhead"><b>🏭 ${G.fac}</b>${gxModeBar(S)}</div>${panel}${gxTip(S)}<div class="gxstage">${stage}</div>${S.msg ? `<div class="ckmsg">${S.msg}</div>` : ''}${ctl}`; },
  read(S) { const P = S.P, B = P.box || '盒'; if (S.phase !== 'done') return S.phase === 'box' ? (P.mode === 'sub' || P.mode === 'pack' ? `裝好 ${S.packed} ${B}` : `每份 ${S.bags} ${P.unit}`) : '照步驟完成出貨任務'; return P.mode === 'sub' || P.mode === 'pack' ? `可以裝成 <b>${P.boxes}</b> ${B}${P.rem ? `，剩 <b>${P.rem}</b> ${P.unit}` : ''}` : `每份 <b>${P.mode === 'mul' ? P.v : P.each}</b> ${P.unit}`; },
  act(S, a, v) { const P = S.P; S.msg = '';
    if (a === 'gxmode') { S.mode = v; S.t0 = Date.now(); return; }
    if (a === 'gxtruck') { if (S.phase !== 'truck') return false; S.go = 1; S.phase = P.mode === 'pack' ? 'box' : 'sort'; return; }
    if (a === 'gxout') { if (S.phase !== 'sort') return false; const nx = S.out + (+v); if (nx < 0) return false; if (nx > P.L) { S.msg = `挑太多了！破損的只有題目說的 ${P.L} ${P.unit}。`; return; } S.out = nx; if (S.out === P.L) { S.phase = 'count'; S.msg = `✅ ${P.L} ${P.unit}都挑出來了！`; } return; }
    if (a === 'gxpick') { const r = gxPickAct(S, v); if (r !== true) return r === 'bad' ? undefined : false; S.phase = 'box'; return; }
    if (a === 'gxset') { const nx = S.set + (+v) * (S.set >= 10 && Math.abs(P.p - S.set) >= 5 ? 5 : 1); if (nx < 1 || nx > 999) return false; S.set = nx; if (S.set === P.p) S.msg = `✅ 包裝機設定好了：每${P.box || '盒'} ${P.p} ${P.unit}`; return; }
    if (a === 'gxrun') { if (S.phase !== 'box' || S.set !== P.p || S.packed >= P.boxes) return false; S.packed = Math.min(P.boxes, S.packed + (+v)); if (S.packed >= P.boxes) { S.phase = 'done'; S.msg = P.rem ? `📦 裝完了，剩下 ${P.rem} ${P.unit}不夠裝一${P.box || '盒'}。` : '📦 剛好裝完！'; gxReward(S, P.goods.fac); } return; }
    if (a === 'gxdeal') { const each = P.mode === 'mul' ? P.v : P.each; if (S.phase !== 'box' || S.bags >= each) return false; S.bags = Math.min(each, S.bags + (+v)); if (S.bags >= each) { S.phase = 'done'; S.msg = '🎉 剛好分完！'; gxReward(S, P.goods.fac); } return; }
    return false; },
  check(S) { return '先扣掉損壞的，再分裝' }
};

/* ---------- 註冊到主要互動面板與工具箱 ---------- */
{ const ic = (e, bg) => `<rect x="2" y="2" width="44" height="44" rx="10" fill="${bg}"/><text x="24" y="33" font-size="26" text-anchor="middle">${e}</text>`;
  Object.assign(TB_IC, { gap: ic('🐰', '#eaf7e0'), ring: ic('🪴', '#eef7e6'), poly: ic('🎈', '#fff1dc'), pack: ic('🏭', '#fff5dc') });
  Object.assign(TB_CAT, { gap: 'app', ring: 'app', poly: 'app', pack: 'app' });
  Object.assign(MD_IO, { gap: { acc: ['int', 'dec'] }, ring: { acc: ['int', 'dec'] }, poly: { acc: ['int', 'dec'] }, pack: { acc: ['int'] } });
  LV_OF.A.push('gap', 'ring', 'poly', 'pack');
  [1, 2, 3, 4, 5, 6].forEach(g => { if (TB_GRADE[g]) ['pack'].concat(g >= 4 ? ['gap', 'ring', 'poly'] : []).forEach(k => { if (!TB_GRADE[g].includes(k)) TB_GRADE[g].push(k); }); });
  Object.assign(MX_TIP, { gap: '先判斷有幾個間隔，再算距離或數量', ring: '圍成一圈：物件數 ＝ 間隔數', poly: '轉角共用，不重複算', pack: '先挑出損壞的，再分裝出貨' });
  MX_SCENE.push('gap', 'ring', 'poly', 'pack');
  try { if (typeof AM_ACT !== 'undefined') Object.assign(AM_ACT, { gap: { gxmv: 'jump', gxplant: 'work', gxpick: 'think' }, ring: { gxrstep: 'move', gxrplace: 'work', gxflag: 'interact' }, poly: { gxside2: 'work' }, pack: { gxout: 'pickUp', gxrun: 'work', gxdeal: 'interact' } }); } catch (e) { }
}
const gxSceneOf = q => { try { return packParse(q) ? 'pack' : polyParse(q) ? 'poly' : ringParse(q) ? 'ring' : gapParse(q) ? 'gap' : null; } catch (e) { return null; } };
/* 選面板：新的情境引擎優先（十進位積木、數線等留在工具箱） */
{ const P0 = mxPick; mxPick = function (q, A) { if (q && decFracInfo(q)) return P0(q, A); if (q && !q.tool && !KINDS[q.kind] && ['num', 'multi', 'choice', 'tap'].includes(q.kind)) { const k = gxSceneOf(q); if (k) return k; } return P0(q, A); }; }
{ const V3 = autoVis; autoVis = function (q, A) { if (gxSceneOf(q)) return; return V3(q, A); }; }
{ const MT3 = mdTiers; mdTiers = function (q, A, list, sug) { const T = MT3(q, A, list, sug); try { const k = gxSceneOf(q); if (k && T.S !== k) { T.A = [T.S].concat(T.A).filter(x => x && x !== k && !['base10', 'tenframe', 'nline', 'jline', 'obj', 'scene', 'addfac'].includes(x)).slice(0, 3); T.S = k; T.rel = [k].concat(T.rel || []); } } catch (e) { } return T; }; }

/* ================= 🧮 小數除法工坊（decimal-division.js：共用的運算與互動引擎） =================
 * 支援：整數÷小數、小數÷整數、小數÷小數、整數÷整數商為小數。
 * 五塊板子：情境（平均分配板／分組板，依題目自動變成果汁分裝、彩帶切割、冰淇淋分配、木材加工）、位值板、小數點移動板、直式除法板、驗算。
 * 運算一律用 BigInt 整數縮放（DDX），不用浮點數比答案；除數不能是 0；除不盡最多補到小數第 6 位就停。
 * 學生要自己操作每一步（試商、相乘、相減、落下、補零、點小數點、換回原來的餘數），工具只檢查、不代算。 */
const DDX = {
  ok: s => /^\d+(\.\d+)?$/.test(String(s)),
  norm(s) { s = String(s == null ? '' : s).trim().replace(/^\./, '0.'); if (!/^\d+(\.\d*)?$/.test(s)) return null; return DDX.S(DDX.I(s.replace(/\.$/, '')).n, DDX.I(s.replace(/\.$/, '')).k); },
  I(s) { s = String(s); const [i, f = ''] = s.split('.'); return { n: BigInt((i + f).replace(/^0+(?=\d)/, '') || '0'), k: f.length }; },
  S(n, k) { n = BigInt(n); const neg = n < 0n; let t = (neg ? -n : n).toString(); if (k > 0) { t = t.padStart(k + 1, '0'); t = (t.slice(0, -k) + '.' + t.slice(-k)).replace(/\.?0+$/, ''); } return (neg && t !== '0' ? '-' : '') + t; },
  P: k => 10n ** BigInt(Math.max(0, k)),
  fk: s => (String(s).split('.')[1] || '').length,
  isInt: s => DDX.fk(DDX.norm(s) || s) === 0,
  /* 乘以 10 的 n 次方（小數點往右移 n 位） */
  shift(s, n) { const x = DDX.I(s); return n >= x.k ? DDX.S(x.n * DDX.P(n - x.k), 0) : DDX.S(x.n, x.k - n); },
  padNeed: (s, n) => Math.max(0, n - DDX.fk(s)),
  mul(a, b) { const A = DDX.I(a), B = DDX.I(b); return DDX.S(A.n * B.n, A.k + B.k); },
  add(a, b) { const A = DDX.I(a), B = DDX.I(b), k = Math.max(A.k, B.k); return DDX.S(A.n * DDX.P(k - A.k) + B.n * DDX.P(k - B.k), k); },
  sub(a, b) { const A = DDX.I(a), B = DDX.I(b), k = Math.max(A.k, B.k); return DDX.S(A.n * DDX.P(k - A.k) - B.n * DDX.P(k - B.k), k); },
  cmp(a, b) { const d = DDX.sub(a, b); return d === '0' ? 0 : d[0] === '-' ? -1 : 1; },
  eq: (a, b) => { const x = DDX.norm(a), y = DDX.norm(b); return x != null && y != null && DDX.cmp(x, y) === 0; },
  /* a ÷ b 算到小數第 P 位（直接捨去）：商、是否除盡、餘數（原來的單位） */
  divT(a, b, P) { const A = DDX.I(a), B = DDX.I(b); if (B.n === 0n) throw new Error('除數不能是 0');
    const num = A.n * DDX.P(B.k + P), den = B.n * DDX.P(A.k), q = num / den, r = num - q * den, qs = DDX.S(q, P); return { q: qs, qn: q, exact: r === 0n, rem: DDX.sub(a, DDX.mul(b, qs)) }; },
  round(a, b, P, mode) { const t = DDX.divT(a, b, P); if (t.exact || mode === 'floor' || mode === 'rem') return t.q; if (mode === 'ceil') return DDX.S(t.qn + 1n, P);
    const t2 = DDX.divT(a, b, P + 1); return t2.qn % 10n >= 5n ? DDX.S(t.qn + 1n, P) : t.q; },
  /* 會不會除盡（分母只有 2、5 的因數） */
  terminates(a, b) { const A = DDX.I(a), B = DDX.I(b); let den = B.n * DDX.P(A.k), num = A.n * DDX.P(B.k); const g = (x, y) => y ? g(y, x % y) : x; den /= g(num, den) || 1n; while (den % 2n === 0n) den /= 2n; while (den % 5n === 0n) den /= 5n; return den === 1n; }
};
const DD_UNITS = '公升|毫升|公尺|公分|毫米|公里|公斤|公克|公噸|元|小時|分鐘|秒|平方公尺|平方公分|杯|瓶|段|包|塊|盒|份|人|天|個|條|根|片|倍|袋|罐|組|球|支';
const DD_MAXF = 6;   /* 除不盡時最多補到小數第 6 位，避免無限循環小數卡住 */
const DD_SCENE = {
  juice: { ic: '🧃', n: '果汁分裝', cont: '杯', look: '#ffb347' }, ribbon: { ic: '🎀', n: '彩帶切割', cont: '段', look: '#f37ea3' },
  ice: { ic: '🍦', n: '冰淇淋分配', cont: '份', look: '#f7d9a8' }, wood: { ic: '🪵', n: '木材加工', cont: '段', look: '#c98d52' }, any: { ic: '📦', n: '平均分裝', cont: '份', look: '#9cc9ef' } };
const DD_CN = { 一: 1, 二: 2, 三: 3, 四: 4, 1: 1, 2: 2, 3: 3, 4: 4 };
/* 讀題：算式或情境、數字與單位、取到第幾位、怎麼取概數 */
function ddParse(q) {
  q = q || {}; const T = s => String(s || '').replace(/<span class="frac">.*?<\/span>/g, ' 分數 ').replace(/<[^>]+>/g, ' ').replace(/[，,](?=\d{3}\b)/g, '').replace(/\s+/g, ' '), t = T(q.text), ex = T(q.explain);
  const re = /(\d+(?:\.\d+)?)\s*(?:÷|\/|除以)\s*(\d+(?:\.\d+)?)/, mt = t.match(re), me = ex.match(re);
  const nums = []; t.replace(new RegExp(`(\\d+(?:\\.\\d+)?)\\s*(${DD_UNITS})?`, 'g'), (m, v, u) => { if (!nums.some(x => x.v === v && x.u === (u || ''))) nums.push({ v, u: u || '' }); });
  const P = { a: null, b: null, need: false, exp: null, nums, unit: '', unitB: '', places: null, mode: null, scene: 'any', share: true, text: t };
  if (mt) { P.a = mt[1]; P.b = mt[2]; } else if (me) { P.exp = { a: me[1], b: me[2] }; P.need = nums.length >= 2; if (!P.need) { P.a = me[1]; P.b = me[2]; } }
  else if (nums.length >= 2) { P.need = true; }
  const A = P.a || (P.exp && P.exp.a), B = P.b || (P.exp && P.exp.b), uOf = v => (nums.find(x => x.v === v) || {}).u || '';
  if (A) { P.unit = uOf(A); P.unitB = uOf(B); }
  const pl = t.match(/(取到|算到|四捨五入到|無條件捨去到|無條件進位到|取概數到)\s*小數第\s*([一二三四1-4])\s*位/);
  if (pl) P.places = DD_CN[pl[2]]; else if (/(四捨五入|無條件捨去|無條件進位|取概數)(到|取)?(整數|個位)/.test(t)) P.places = 0;
  P.mode = /四捨五入/.test(t) ? 'round' : /無條件捨去/.test(t) ? 'floor' : /無條件進位/.test(t) ? 'ceil' : /餘數|剩下|剩多少|還剩|…|\.\.\./.test(t) ? 'rem' : P.places != null ? 'rem' : null;
  if (P.mode === 'rem' && P.places == null) P.places = 0;
  if (P.mode && P.places == null) P.places = 1;
  const all = t + ex;
  P.scene = /果汁|汁|飲料|牛奶|奶茶|茶|水|汽油|油|醬油|豆漿/.test(all) || /公升|毫升/.test(P.unit) ? 'juice' : /彩帶|緞帶|繩|布|鐵絲|毛線|絲帶|線/.test(all) ? 'ribbon' : /冰淇淋|蛋糕|麵粉|糖|餅乾|巧克力|飯|米/.test(all) ? 'ice' : /木材|木條|木板|竹|鋼管|水管|鐵管|鋸/.test(all) ? 'wood' : /公尺|公分|毫米/.test(P.unit) ? 'ribbon' : 'any';
  P.share = B ? (DDX.isInt(B) && !/(公升|毫升|公尺|公分|毫米|公斤|公克|元)$/.test(P.unitB) && !/每.{0,8}(裝|切|剪|鋸|一杯|一段|一份|一包)|幾倍|夠.{0,4}幾/.test(t)) : true;
  return P;
}
/* 題目是不是小數除法（工具箱推薦、主要互動用） */
function ddIsDec(q) { try { const P = ddParse(q), A = P.a || (P.exp && P.exp.a), B = P.b || (P.exp && P.exp.b); if (!A || !B || DDX.I(B).n === 0n) return false; return /\./.test(A + B) || !DDX.terminates(A, B) ? true : !DDX.divT(A, B, 0).exact; } catch (e) { return false; } }
const ddStr = s => String(s);
const ddU = (S, v, u) => `${v}${u != null ? (u ? ' ' + u : '') : S.P.unit ? ' ' + S.P.unit : ''}`;
/* ---------- 狀態 ---------- */
function ddNew(q) {
  const P = ddParse(q), S = { P, a: P.a, b: P.b, tab: 'ld', msg: '', ent: '', edit: null, slot: [null, null], sh: 0, shPrev: 0, sp: null, gp: null, ld: null, vf: null, rd: null, pad0: 0 };
  if (P.need) S.tab = 'setup'; else if (S.a && S.b) ddReady(S); else { S.tab = 'setup'; S.edit = 'a'; }
  return S;
}
/* 被除數、除數確定後：準備各塊板子 */
function ddReady(S) {
  const a = S.a, b = S.b; S.sh = 0; S.shPrev = 0; S.ld = null; S.vf = null; S.rd = null;
  const n = DDX.isInt(b) ? Number(b) : 0;
  S.sp = S.P.share && n >= 2 && n <= 12 && DDX.fk(a) <= 3 && DDX.cmp(a, '9999') <= 0 ? ddShareInit(a, n) : null;
  if (!S.P.share || !S.sp) { const k = Math.max(DDX.fk(a), DDX.fk(b)), T = DDX.shift(a, k), B = DDX.shift(b, k); S.gp = DDX.cmp(B, '0') > 0 && DDX.I(T).n / DDX.I(B).n <= 200n ? { k, T, B, cnt: 0, cuts: 0 } : null; } else S.gp = null;
  const ctx = S.P.scene !== 'any' || S.P.need;   /* 純計算題先用位值／小數點移動；情境題先看情境 */
  S.tab = ctx && (S.sp || S.gp) ? 'scene' : !DDX.isInt(b) ? 'move' : S.sp ? 'pv' : 'ld';
  if (S.tab === 'ld') ddLdInit(S);
}
function ddShareInit(a, n) {
  const [i, f = ''] = a.split('.'), col = {}; [...i].reverse().forEach((d, j) => { if (+d) col[j] = +d; }); [...f].forEach((d, j) => { if (+d) col[-(j + 1)] = +d; });
  return { n, col, pl: Array.from({ length: n }, () => ({})), lo: -(f.length), minE: -3, broke: false };
}
const ddVal = o => { let s = '0'; Object.entries(o).forEach(([e, c]) => { if (c) s = DDX.add(s, DDX.mul(String(c), +e >= 0 ? '1' + '0'.repeat(+e) : DDX.S(1n, -e))); }); return s; };
const ddEs = sp => { const ks = Object.keys(sp.col).concat(...sp.pl.map(p => Object.keys(p))).map(Number); const hi = Math.max(0, ...ks), lo = Math.min(sp.lo, ...ks); const L = []; for (let e = hi; e >= lo; e--) L.push(e); return L; };
const DD_PN = { 3: '千', 2: '百', 1: '十', 0: '個', '-1': '十分位', '-2': '百分位', '-3': '千分位' }, DD_PV = { 3: '1000', 2: '100', 1: '10', 0: '1', '-1': '0.1', '-2': '0.01', '-3': '0.001' };
/* 直式除法：用移過小數點的數字 */
function ddLdInit(S) {
  const A = DDX.shift(S.a, S.sh), B = DDX.shift(S.b, S.sh); if (!DDX.isInt(B) || DDX.I(B).n === 0n) return false;
  const [i, f = ''] = A.split('.'); S.ld = { D: i + f, il: i.length, fk: f.length, d: DDX.I(B).n.toString(), p: -1, cur: '0', q: [], rows: [], ph: 'down', pt: false, pad: 0, fin: false, rem: null, need: S.P.places, mode: S.P.mode, A, B, started: false };
  return true;
}
const ddFrac = L => Math.max(0, L.p - L.il + 1);          /* 已經算到商的小數第幾位 */
const ddNeedF = L => L.need == null ? null : L.need + (L.mode === 'round' ? 1 : 0);
function ddQ(L) { const ds = L.q.slice(0, L.p + 1).map(x => x || '0'); const ip = ds.slice(0, L.il).join('').replace(/^0+(?=\d)/, '') || '0', fp = ds.slice(L.il).join(''); return fp ? ip + '.' + fp : ip; }
/* 直式算完：商、餘數 */
function ddLdFinish(S, why) {
  const L = S.ld, f = ddFrac(L); L.fin = true; L.qs = ddQ(L); const remScaled = DDX.S(BigInt(L.cur), f); L.remS = remScaled; L.remO = DDX.S(BigInt(L.cur), f + S.sh); L.why = why || '';
  if (L.mode === 'round' || L.mode === 'floor' || L.mode === 'ceil') { L.ph = 'round'; S.rd = { ok: false }; }
  else if (L.cur !== '0') { L.ph = 'rem'; }
  else { L.ph = 'done'; ddRec('fin'); }
  S.ent = '';
}
/* ---------- 動作 ---------- */
function ddAct(S, a, v) {
  S.msg = '';
  if (a === 'tab') { if (v === 'ld' && !S.ld) { if (!ddLdInit(S)) { S.msg = '除數還不是整數：先到「小數點移動板」把除數變成整數，再來用直式算。'; S.tab = 'move'; return 'nosave'; } } if (v === 'chk' && !(S.ld && S.ld.fin)) { S.msg = '先在直式除法板把商算出來，再來驗算。'; return 'nosave'; } S.tab = v; S.ent = ''; return; }
  if (a === 'key' || a === 'bk' || a === 'ok') return ddKey(S, a, v);
  /* 設定被除數、除數 */
  if (a === 'chip') { const i = S.slot[0] == null ? 0 : S.slot[1] == null ? 1 : -1; if (i < 0) { S.msg = '兩格都放好了，點格子可以拿掉重放。'; return 'nosave'; } S.slot[i] = S.P.nums[v].v; return ddSlotCheck(S); }
  if (a === 'unslot') { if (S.slot[v] == null) return false; S.slot[v] = null; return; }
  if (a === 'drop' && /^chip:\d+:[01]$/.test(v)) { const [, c, i] = v.split(':'); S.slot[+i] = S.P.nums[+c].v; return ddSlotCheck(S); }
  if (a === 'free') { S.edit = 'a'; S.ent = ''; S.tab = 'setup'; return; }
  /* 平均分配板／位值板 */
  if (a === 'deal' || (a === 'drop' && /^pc:/.test(v))) { const sp = S.sp; if (!sp) return false;
    if (a === 'deal') { const e = +v; if ((sp.col[e] || 0) < sp.n) { S.msg = (sp.col[e] || 0) ? `${DD_PN[e]}只剩 ${sp.col[e]} 個，不夠每${DD_SCENE[S.P.scene].cont}發 1 個：先把它「換開」成 10 個 ${DD_PV[e - 1] || ''}。` : `${DD_PN[e]}已經沒有了。`; return 'nosave'; } sp.col[e] -= sp.n; sp.pl.forEach(p => p[e] = (p[e] || 0) + 1); }
    else { const [, e, i] = v.split(':'); if (!(sp.col[e] > 0)) return false; sp.col[e]--; sp.pl[+i][e] = (sp.pl[+i][e] || 0) + 1; }
    return ddShareDone(S); }
  if (a === 'brk') { const sp = S.sp, e = +v; if (!sp || !(sp.col[e] > 0)) return false; if (e - 1 < sp.minE) { S.msg = '已經換到千分位了，剩下的就是餘數（或改用直式除法板繼續算）。'; return 'nosave'; }
    sp.col[e]--; sp.col[e - 1] = (sp.col[e - 1] || 0) + 10; if (e - 1 < sp.lo) { sp.lo = e - 1; S.msg = `補 0：${S.a} 寫成 ${DDX.I(S.a).k < -sp.lo ? S.a + (S.a.includes('.') ? '' : '.') + '0'.repeat(-sp.lo - DDX.fk(S.a)) : S.a}，後面補 0 不會改變原來的數值，只是多了更小的單位可以分。`; } sp.broke = true; return ddShareDone(S); }
  /* 分組板 */
  if (a === 'take' || (a === 'drop' && v === 'cut:mat')) { const g = S.gp; if (!g) return false; const n = a === 'take' ? +v || 1 : 1, need = DDX.mul(g.B, String(n));
    if (DDX.cmp(g.T, need) < 0) { S.msg = n > 1 ? `剩下的不夠 ${n} ${DD_SCENE[S.P.scene].cont}了，一次切 1 ${DD_SCENE[S.P.scene].cont}試試。` : `剩下 ${ddU(S, DDX.S(DDX.I(g.T).n, g.k))}，比每${DD_SCENE[S.P.scene].cont} ${ddU(S, S.b, S.P.unitB || S.P.unit)}少，不能再分了。`; return 'nosave'; }
    g.T = DDX.sub(g.T, need); g.cnt += n; g.cuts++; if (DDX.cmp(g.T, g.B) < 0) S.msg = `分完了：可以分成 ${g.cnt} ${DD_SCENE[S.P.scene].cont}，剩下 ${ddU(S, DDX.S(DDX.I(g.T).n, g.k))}。${S.P.places ? '題目要算到小數，到「直式除法板」繼續補 0 往下除。' : ''}`; return; }
  /* 小數點移動板：被除數、除數一起 ×10ⁿ */
  if (a === 'mv') { const n = +v; if (!(n >= 1 && n <= 6)) { S.msg = '10 的次方請選 1～6。'; return 'nosave'; } if (S.sh + n > 8) { S.msg = '移太多位了，按 ↩ 上一步退回來。'; return 'nosave'; }
    S.shPrev = S.sh; S.sh += n; S.ld = null; S.vf = null; S.rd = null; const A = DDX.shift(S.a, S.sh), B = DDX.shift(S.b, S.sh), pa = DDX.padNeed(S.a, S.sh), pb = DDX.padNeed(S.b, S.sh);
    S.msg = `被除數和除數同時 × ${DDX.shift('1', n)}（小數點一起往右移 ${n} 位）：${S.a} ÷ ${S.b} 和 ${A} ÷ ${B} 的商一樣。${pa || pb ? `位數不夠的地方補 0（${pa ? `被除數補 ${pa} 個 0` : ''}${pa && pb ? '、' : ''}${pb ? `除數補 ${pb} 個 0` : ''}），補 0 不改變原數值。` : ''}${DDX.isInt(B) ? ' 除數變成整數了，可以到直式除法板算。' : ''}`; return; }
  if (a === 'mvc') { S.edit = 'mv'; S.ent = ''; S.msg = '用數字鍵輸入 10 的幾次方（1～6），再按「確定」。'; return 'nosave'; }
  /* 直式除法 */
  if (['down', 'zero', 'point'].includes(a) || (a === 'drop' && v === 'dig:ld')) return ddLd(S, a === 'drop' ? 'down' : a);
  if (a === 'hint') { S.msg = '💡 ' + ddHint(S); return 'nosave'; }
  return false;
}
function ddSlotCheck(S) {
  if (S.slot[0] == null || S.slot[1] == null) return;
  const [a, b] = S.slot; if (DDX.I(b).n === 0n) { S.msg = '除數不能是 0，換一個數。'; S.slot[1] = null; return 'nosave'; }
  const E = S.P.exp; if (E && !(DDX.eq(a, E.a) && DDX.eq(b, E.b))) { S.msg = DDX.eq(a, E.b) && DDX.eq(b, E.a) ? '放反了：想一想，是誰要被分（被除數），每份或份數是誰（除數）？' : '再讀一次題目：要把哪個量拿來分？分成幾份或每份多少？'; S.slot = [null, null]; return 'nosave'; }
  S.a = DDX.norm(a); S.b = DDX.norm(b); ddReady(S); S.msg = `好！算式是 ${S.a} ÷ ${S.b}。`;
}
function ddShareDone(S) { const sp = S.sp, left = Object.values(sp.col).reduce((x, y) => x + y, 0), vals = sp.pl.map(ddVal), same = vals.every(v => v === vals[0]);
  if (!left && same) { S.msg = `平均分好了：每${DD_SCENE[S.P.scene].cont} ${ddU(S, vals[0])}。`; ddRec('share'); }
  else if (!left && !same) S.msg = '分完了，可是每一份不一樣多，按 ↩ 上一步調整。';
  else if (sp.col[sp.minE] > 0 && sp.col[sp.minE] < sp.n && Object.entries(sp.col).every(([e, c]) => !c || +e === sp.minE) && same) S.msg = `已經分到千分位，剩下的不夠平均分，剩下 ${ddU(S, ddVal(sp.col))}。`; }
/* 直式除法每一步 */
function ddLd(S, a) {
  const L = S.ld; if (!L) { S.msg = '先選好被除數和除數。'; return 'nosave'; } if (L.fin) { S.msg = '這一題已經算完了。'; return 'nosave'; }
  if (L.ph !== 'down') { S.msg = L.ph === 'try' ? '先試商：上面這一位商寫多少？' : L.ph === 'mul' ? '先算「除數 × 這一位商」，寫在下面。' : '先相減，算出剩下多少。'; return 'nosave'; }
  const nx = L.p + 1, needF = ddNeedF(L);
  if (a === 'point') { if (L.pt) { S.msg = '商的小數點已經點好了。'; return 'nosave'; } if (nx !== L.il) { S.msg = nx < L.il ? '商的小數點要對齊被除數的小數點：整數部分還沒除完。' : '小數點位置不對。'; return 'nosave'; } L.pt = true; S.msg = '商的小數點對齊被除數的小數點。'; return; }
  if (a === 'zero') { if (nx < L.D.length) { S.msg = '被除數還有數字可以落下，還不用補 0。'; return 'nosave'; } if (L.cur === '0' && L.started) { S.msg = '已經除盡了，不用補 0。'; return 'nosave'; }
    if (needF != null && ddFrac(L) >= needF) { S.msg = `題目只要算到小數第 ${L.need} 位。`; return 'nosave'; } if (ddFrac(L) >= DD_MAXF) { ddLdFinish(S, 'max'); S.msg = `已經算到小數第 ${DD_MAXF} 位還除不盡（會一直除下去），請用四捨五入取概數。`; return; }
    L.D += '0'; L.pad++; S.msg = `補 0：在被除數後面補 0（${L.A}${L.fk || L.pad > 1 ? '' : '.'}… 後面補 0），補 0 不改變被除數的大小，只是換成更小的單位繼續分。`; return; }
  /* 落下 */
  if (nx >= L.D.length) { S.msg = L.cur !== '0' ? '被除數的數字用完了：要繼續除就先按「補 0」。' : '已經除盡了。'; return 'nosave'; }
  if (nx === L.il && !L.pt) { S.msg = '要落下小數點後面的數字了：先按「點小數點」，把商的小數點對齊被除數的小數點。'; return 'nosave'; }
  L.p = nx; L.cur = (BigInt(L.cur) * 10n + BigInt(L.D[nx])).toString(); L.started = true; L.ph = 'try'; const r = L.rows[L.rows.length - 1]; if (r) r.down = L.D[nx]; S.ent = ''; return;
}
function ddKey(S, a, v) {
  if (a === 'bk') { if (!S.ent) return false; S.ent = S.ent.slice(0, -1); return 'nosave'; }
  if (a === 'key') { const c = String(v); if (!/^[\d.]$/.test(c)) return false; if (c === '.' && (S.ent.includes('.') || !ddEntDec(S))) return false; if (S.ent.length >= 12) return false; S.ent += c; return 'nosave'; }
  /* 確定 */
  const e = S.ent; if (!e && a === 'ok') { S.msg = '先用數字鍵輸入。'; return 'nosave'; }
  if (S.tab === 'setup' && S.edit) { const x = DDX.norm(e); if (x == null) { S.msg = '數字格式不對。'; return 'nosave'; } if (S.edit === 'a') { S.slot[0] = x; S.edit = 'b'; S.ent = ''; S.msg = '再輸入除數。'; return; } if (DDX.I(x).n === 0n) { S.msg = '除數不能是 0。'; S.ent = ''; return 'nosave'; } S.slot[1] = x; S.edit = null; S.ent = ''; S.P.exp = null; return ddSlotCheck(S) || undefined; }
  if (S.edit === 'mv') { S.edit = null; S.ent = ''; return ddAct(S, 'mv', +e); }
  if (S.tab === 'chk') return ddVerify(S, e);
  const L = S.ld; if (!L) return false;
  if (L.ph === 'try') { const d = BigInt(L.d), cur = BigInt(L.cur), ok = cur / d, g = /^\d$/.test(e) ? BigInt(e) : -1n;
    if (g < 0n) { S.msg = '商的每一位只能寫一個數字（0～9）。'; S.ent = ''; return 'nosave'; }
    if (g > ok) { S.msg = `${L.d} × ${e} 比 ${L.cur} 大，商太大了，試小一點。`; S.ent = ''; return 'nosave'; }
    if (g < ok) { S.msg = `${L.cur} 裡面還可以多放幾個 ${L.d}，商可以再大一點。`; S.ent = ''; return 'nosave'; }
    L.q[L.p] = e; S.ent = ''; if (g === 0n) { L.rows.push({ p: L.p, cur: L.cur, prod: '0', diff: L.cur, z: 1 }); L.ph = 'down'; S.msg = `${L.cur} 比 ${L.d} 小，商寫 0，直接落下下一位。`; }
    else { L.ph = 'mul'; L.tq = e; S.msg = `試商 ${e}：接著算 ${L.d} × ${e}。`; }
    return ddAfterStep(S); }
  if (L.ph === 'mul') { const want = (BigInt(L.d) * BigInt(L.tq)).toString(); if (DDX.norm(e) !== want) { S.msg = `再算一次 ${L.d} × ${L.tq}。`; S.ent = ''; return 'nosave'; } L.rows.push({ p: L.p, cur: L.cur, prod: want }); L.ph = 'sub'; S.ent = ''; S.msg = `寫在下面，再算 ${L.cur} － ${want}。`; return; }
  if (L.ph === 'sub') { const r = L.rows[L.rows.length - 1], want = (BigInt(L.cur) - BigInt(r.prod)).toString(); if (DDX.norm(e) !== want) { S.msg = `再算一次 ${L.cur} － ${r.prod}。`; S.ent = ''; return 'nosave'; } r.diff = want; L.cur = want; L.ph = 'down'; S.ent = ''; S.msg = `剩下 ${want}${BigInt(want) < BigInt(L.d) ? `，比除數 ${L.d} 小，對了。` : ''}`; return ddAfterStep(S); }
  if (L.ph === 'rem') { const x = DDX.norm(e); if (x == null || !DDX.eq(x, L.remO)) { S.msg = S.sh ? `直式裡的 ${L.cur} 是放大 ${DDX.shift('1', S.sh)} 倍、而且在第 ${ddFrac(L) || '個'}${ddFrac(L) ? ' 位小數' : '位'}的數，換回原來的數值要把小數點移回去。` : `餘數 ${L.cur} 要看它在被除數的哪一位（小數點對齊被除數）。`; S.ent = ''; return 'nosave'; }
    L.ph = 'done'; S.ent = ''; S.msg = `對！原來的餘數是 ${ddU(S, L.remO)}。`; ddRec('fin'); return; }
  if (L.ph === 'round') { const want = DDX.round(S.a, S.b, L.need, L.mode), x = DDX.norm(e); if (x == null || !DDX.eq(x, want) || DDX.fk(e.replace(/^\./, '0.')) > L.need) { S.msg = L.mode === 'round' ? `看小數第 ${L.need + 1} 位：4 以下捨去、5 以上進 1。` : L.mode === 'floor' ? `無條件捨去：小數第 ${L.need} 位後面的數全部不要。` : `無條件進位：小數第 ${L.need} 位後面只要不是 0，第 ${L.need} 位就進 1。`; S.ent = ''; return 'nosave'; }
    L.ph = 'done'; S.rd.ok = true; S.ent = ''; S.msg = `對！商 ${L.mode === 'round' ? '四捨五入' : L.mode === 'floor' ? '無條件捨去' : '無條件進位'}到${L.need ? '小數第 ' + L.need + ' 位' : '整數'}是 ${ddU(S, x, '')}。`; ddRec('round'); return; }
  S.msg = '現在不用輸入數字。'; return 'nosave';
}
const ddEntDec = S => S.edit === 'a' || S.edit === 'b' || S.tab === 'chk' || (S.ld && ['rem', 'round'].includes(S.ld.ph));
/* 每算完一位：看要不要停 */
function ddAfterStep(S) { const L = S.ld; if (L.ph !== 'down') return; const needF = ddNeedF(L), f = ddFrac(L), used = L.p >= L.D.length - 1;
  if (L.mode === 'rem' && L.need != null && f >= L.need && L.p >= L.il - 1) return ddLdFinish(S, 'rem');
  if (needF != null && f >= needF && L.p >= L.il - 1) return ddLdFinish(S, 'need');
  if (used && L.cur === '0' && L.p >= L.il - 1) return ddLdFinish(S, 'exact'); }
/* 驗算：被除數 ＝ 除數 × 商 ＋ 餘數 */
function ddVerify(S, e) {
  const L = S.ld, Q = L.qs, R = DDX.sub(S.a, DDX.mul(S.b, Q)), V = S.vf = S.vf || { ph: 'prod' }, x = DDX.norm(e); S.ent = '';
  if (V.ph === 'prod') { const want = DDX.mul(S.b, Q); if (x == null || !DDX.eq(x, want)) { S.msg = `再算一次 ${S.b} × ${Q}（小數點：兩個數的小數位數加起來）。`; return 'nosave'; } V.prod = want; V.ph = R === '0' ? 'ok' : 'sum'; if (V.ph === 'ok') { S.msg = `${S.b} × ${Q} ＝ ${want}，剛好等於被除數 ${S.a}，驗算正確！`; ddRec('verify'); } else S.msg = `再加上餘數 ${R}。`; return; }
  if (V.ph === 'sum') { if (x == null || !DDX.eq(x, S.a)) { S.msg = `再算一次 ${V.prod} ＋ ${R}。`; return 'nosave'; } V.ph = 'ok'; S.msg = `${S.b} × ${Q} ＋ ${R} ＝ ${S.a}，等於被除數，驗算正確！`; ddRec('verify'); return; }
  return false;
}
function ddHint(S) {
  if (S.tab === 'setup') return S.P.exp ? '被除數是「要被分的總量」，除數是「分成幾份」或「每份多少」。' : '先輸入被除數，再輸入除數（除數不能是 0）。';
  if (S.tab === 'scene' && S.sp) return '從最大的位開始，每份各發一個；不夠發就把 1 個「換開」成 10 個小一位的，再繼續發。';
  if (S.tab === 'scene' && S.gp) return `每次切出（裝滿）一${DD_SCENE[S.P.scene].cont}，數數看可以分成幾${DD_SCENE[S.P.scene].cont}，最後剩下的就是餘數。`;
  if (S.tab === 'pv') return '個位不夠分時，換成 10 個十分位；十分位不夠分，再換成 10 個百分位。';
  if (S.tab === 'move') return DDX.isInt(DDX.shift(S.b, S.sh)) ? '除數已經是整數了，到直式除法板去算。' : `除數 ${DDX.shift(S.b, S.sh)} 還有小數，被除數和除數要一起再乘 10。`;
  const L = S.ld; if (!L) return '先把除數變成整數。';
  if (L.ph === 'down') return L.p + 1 >= L.D.length ? (L.cur === '0' ? '已經除盡。' : '數字用完還有剩：按「補 0」再落下。') : L.p + 1 === L.il && !L.pt ? '下一個是小數部分：先點商的小數點。' : '按「落下」把下一位數字拉下來。';
  if (L.ph === 'try') return `${L.cur} 裡面有幾個 ${L.d}？可以用乘法表想一想。`;
  if (L.ph === 'mul') return `算 ${L.d} × ${L.tq}。`; if (L.ph === 'sub') return '把上面的數減掉下面的乘積。';
  if (L.ph === 'rem') return S.sh ? `直式裡的數放大了 ${DDX.shift('1', S.sh)} 倍，餘數要把小數點移回原來的位置。` : '餘數的小數點對齊被除數的小數點。';
  if (L.ph === 'round') return '看要取的那一位的下一位來決定。'; return '可以到「驗算」檢查。';
}
/* 學習紀錄（存在玩家存檔 ST.ddiv，跟著雲端同步） */
function ddRec(k) { try { const r = ST.ddiv = ST.ddiv && typeof ST.ddiv === 'object' ? ST.ddiv : {}; r[k] = (r[k] || 0) + 1; r.last = Date.now(); if (CUR && CUR.id) { r.sets = r.sets || {}; r.sets[CUR.id] = (r.sets[CUR.id] || 0) + 1; } save(); } catch (e) {} }
/* ---------- 畫面 ---------- */
const DD_TABS = [['setup', '✏️ 列式'], ['scene', '🎬 情境'], ['pv', '🧮 位值板'], ['move', '↔️ 小數點移動'], ['ld', '📝 直式除法'], ['chk', '✅ 驗算']];
function ddHtml(S) {
  const sc = DD_SCENE[S.P.scene], has = { setup: true, scene: !!(S.sp || S.gp), pv: !!S.sp, move: !!(S.a && S.b), ld: !!(S.a && S.b), chk: !!(S.ld && S.ld.fin) };
  const ctx = S.P.scene !== 'any' || S.P.need, head = S.a && S.b ? `<div class="ddhd">${ctx ? sc.ic + ' <b>' + sc.n + '</b>　' : '🧮 '}${!ctx ? `<b>${S.a} ÷ ${S.b}</b>` : S.sp ? `${ddU(S, S.a)} 平均分成 ${S.b} ${sc.cont}` : S.gp ? `${ddU(S, S.a)}，每${sc.cont} ${ddU(S, S.b, S.P.unitB || S.P.unit)}` : `${S.a} ÷ ${S.b}`}${S.P.places != null ? `<span class="ddtag">${S.P.mode === 'round' ? '四捨五入' : S.P.mode === 'floor' ? '無條件捨去' : S.P.mode === 'ceil' ? '無條件進位' : '算'}到${S.P.places ? '小數第 ' + S.P.places + ' 位' : '整數'}${S.P.mode === 'rem' ? '，求餘數' : ''}</span>` : ''}</div>` : `<div class="ddhd">${sc.ic} <b>小數除法工坊</b></div>`;
  const tabs = `<div class="ddtabs">${DD_TABS.filter(([k]) => has[k]).map(([k, n]) => `<button class="tbb sm ${S.tab === k ? 'on' : ''}" data-ta="tab" data-tv="${k}">${n}</button>`).join('')}${(typeof TB !== 'undefined' && TB.formal) ? '' : `<button class="tbb sm" data-ta="hint" data-tv="0">💡 下一步提示</button>`}</div>`;
  const body = S.tab === 'setup' ? ddSetupHtml(S) : S.tab === 'scene' ? (S.sp ? ddShareHtml(S, true) : ddGroupHtml(S)) : S.tab === 'pv' ? ddShareHtml(S, false) : S.tab === 'move' ? ddMoveHtml(S) : S.tab === 'chk' ? ddChkHtml(S) : ddLdHtml(S);
  return `<div class="ddw">${head}${tabs}${S.msg ? `<div class="ddmsg">${S.msg}</div>` : ''}${body}${ddPadHtml(S)}</div>`;
}
const ddNeedsPad = S => (S.tab === 'setup' && S.edit) || S.edit === 'mv' || S.tab === 'chk' && S.vf && S.vf.ph !== 'ok' || S.tab === 'chk' && !S.vf || (S.tab === 'ld' && S.ld && ['try', 'mul', 'sub', 'rem', 'round'].includes(S.ld.ph));
function ddPadHtml(S) { if (!ddNeedsPad(S)) return '';
  return `<div class="ddpad"><div class="ddent">${S.ent || '<i>用數字鍵或鍵盤輸入</i>'}</div><div class="ddkeys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '.', 0].map(k => `<button class="tbb" data-ta="key" data-tv="${k}">${k}</button>`).join('')}<button class="tbb" data-ta="bk" data-tv="0">⌫</button><button class="tbb main" data-ta="ok" data-tv="0">確定</button></div></div>`; }
function ddSetupHtml(S) {
  if (S.edit === 'a' || S.edit === 'b' || (!S.P.nums.length || !S.P.need) && !S.a) return `<p class="ddnote">${S.edit === 'b' ? `被除數 <b>${S.slot[0]}</b>，再輸入<b>除數</b>：` : '輸入<b>被除數</b>（要被分的數）：'}</p>`;
  return `<p class="ddnote">讀題目，把數字拖（或點）到正確的格子：</p><div class="ddchips">${S.P.nums.map((x, i) => `<span class="ddchip" data-drag="chip:${i}" data-ta="chip" data-tv="${i}">${x.v}${x.u ? ' ' + x.u : ''}</span>`).join('')}</div>
    <div class="ddslots"><span class="ddslot ${S.slot[0] != null ? 'on' : ''}" data-drop="0" data-ta="unslot" data-tv="0"><small>被除數</small>${S.slot[0] != null ? S.slot[0] : '？'}</span><b>÷</b><span class="ddslot ${S.slot[1] != null ? 'on' : ''}" data-drop="1" data-ta="unslot" data-tv="1"><small>除數</small>${S.slot[1] != null ? S.slot[1] : '？'}</span></div>
    <div class="tbrow">${tbBtn('free', 0, '✏️ 自己輸入算式', 'sm')}</div>`;
}
function ddShareHtml(S, scene) {
  const sp = S.sp, sc = DD_SCENE[S.P.scene], es = ddEs(sp), vals = sp.pl.map(ddVal), left = ddVal(sp.col);
  const pc = e => `<span class="ddpc e${Math.max(-3, Math.min(2, e))}" data-drag="pc:${e}">${DD_PV[e]}</span>`;
  if (scene) {
    const tot = DDX.I(S.a), mx = Number(S.a) || 1, fill = v => Math.max(4, Math.min(100, Number(v) / mx * sp.n * 100));
    const cup = (v, i) => S.P.scene === 'juice' ? `<div class="ddcup" data-drop="p${i}"><div class="ddliq" style="height:${fill(v)}%;background:${sc.look}"></div><b>${v}</b></div>` : S.P.scene === 'ribbon' || S.P.scene === 'wood' ? `<div class="ddseg" data-drop="p${i}"><div class="ddbar" style="width:${fill(v)}%;background:${sc.look}"></div><b>${v}</b></div>` : `<div class="ddbowl" data-drop="p${i}"><span>${S.P.scene === 'ice' ? '🍨' : '📦'}</span><b>${v}</b></div>`;
    return `<p class="ddnote">${sc.ic} 還沒分的：<b>${ddU(S, left)}</b>（原來 ${ddU(S, S.a)}）　把下面的小方塊拖到${sc.cont}裡，或按「每${sc.cont}發 1 個」。</p>
      <div class="ddpool">${es.filter(e => sp.col[e]).map(e => `<div class="ddpcol"><small>${DD_PN[e]}×${sp.col[e]}</small><div>${Array.from({ length: Math.min(sp.col[e], 20) }, () => pc(e)).join('')}${sp.col[e] > 20 ? '…' : ''}</div>${tbBtn('deal', e, `每${sc.cont}發 1 個`, 'sm')}${e - 1 >= sp.minE ? tbBtn('brk', e, '🔄 換開', 'sm') : ''}</div>`).join('') || '<i>全部分完了</i>'}</div>
      <div class="ddplates ${S.P.scene}">${vals.map((v, i) => `<div class="ddplate"><small>第 ${i + 1} ${sc.cont}</small>${cup(v, i)}</div>`).join('')}</div>`;
  }
  return `<p class="ddnote">位值板：每一格是一個位，從最大的位開始平均分；不夠分就「換開」成 10 個小一位的。</p><div class="tbscroll"><table class="ddpv"><tr><th></th>${es.map(e => `<th>${DD_PN[e]}</th>`).join('')}<th>合計</th></tr>
    <tr class="left"><td>還沒分</td>${es.map(e => `<td>${sp.col[e] || 0}<div>${sp.col[e] ? tbBtn('deal', e, '⬇ 分', 'sm') : ''}${sp.col[e] && e - 1 >= sp.minE ? tbBtn('brk', e, '🔄', 'sm') : ''}</div></td>`).join('')}<td>${left}</td></tr>
    ${sp.pl.map((p, i) => `<tr><td>第 ${i + 1} 份</td>${es.map(e => `<td>${p[e] || ''}</td>`).join('')}<td>${vals[i]}</td></tr>`).join('')}</table></div>`;
}
function ddGroupHtml(S) {
  const g = S.gp, sc = DD_SCENE[S.P.scene], tot = Number(DDX.I(DDX.shift(S.a, g.k)).n), w = v => Math.max(0.5, Number(DDX.I(v).n) / tot * 100), left = DDX.S(DDX.I(g.T).n, g.k);
  const tool = S.P.scene === 'juice' ? '🥤' : S.P.scene === 'ice' ? '🥄' : S.P.scene === 'wood' ? '🪚' : '✂️';
  return `<p class="ddnote">${sc.ic} 全部 <b>${ddU(S, S.a)}</b>，每${sc.cont} <b>${ddU(S, S.b, S.P.unitB || S.P.unit)}</b>。把 ${tool} 拖到材料上（或按按鈕），一次分出一${sc.cont}。</p>
    <div class="ddmat" data-drop="mat"><div class="ddmatbar" style="width:${w(g.T)}%;background:${sc.look}"></div><b>剩 ${ddU(S, left)}</b></div>
    <div class="ddgot">${Array.from({ length: Math.min(g.cnt, 60) }, (_, i) => `<span style="background:${sc.look}">${i + 1}</span>`).join('')}${g.cnt > 60 ? '…' : ''}</div>
    <div class="tbrow"><span class="ddtool" data-drag="cut">${tool}</span>${tbBtn('take', 1, `分出 1 ${sc.cont}`)}${tbBtn('take', 10, `分出 10 ${sc.cont}`, 'sm')}<span class="ddcnt">已經分出 <b>${g.cnt}</b> ${sc.cont}</span></div>`;
}
function ddDigits(s, sh0, sh, cls) {
  const [i, f = ''] = s.split('.'), all = i + f + '0'.repeat(Math.max(0, sh - f.length)), padFrom = i.length + f.length;
  const pos = i.length + sh, pos0 = i.length + sh0;
  return `<div class="ddnum ${cls}" style="--p:${pos};--p0:${pos0}">${(() => { const nz = all.search(/[1-9]/); return [...all].map((d, j) => `<span class="${j >= padFrom ? 'pad' : j < nz && j < pos - 1 ? 'lz' : ''}">${d}</span>`).join(''); })()}<i class="ddpt" style="--p:${pos0}" data-p="${pos}"></i></div>`;
}
function ddMoveHtml(S) {
  const A = DDX.shift(S.a, S.sh), B = DDX.shift(S.b, S.sh), ok = DDX.isInt(B);
  return `<p class="ddnote">被除數和除數<b>一起</b>乘 10、100、1000……，小數點一起往右移，商不會變。目標：讓除數變成整數。</p>
    <div class="ddmove"><div class="ddrow"><small>被除數</small>${ddDigits(S.a, S.shPrev, S.sh, 'a')}<em>${S.sh ? `＝ ${A}` : ''}</em></div><div class="ddrow"><small>除數</small>${ddDigits(S.b, S.shPrev, S.sh, 'b')}<em>${S.sh ? `＝ ${B}` : ''}</em></div></div>
    <p class="ddeq">${S.a} ÷ ${S.b}${S.sh ? ` ＝ ${A} ÷ ${B}` : ''}${ok ? ' <span class="ddok">✔ 除數是整數</span>' : ''}</p>
    <div class="tbrow">${tbBtn('mv', 1, '× 10')}${tbBtn('mv', 2, '× 100')}${tbBtn('mv', 3, '× 1000')}${tbBtn('mvc', 0, '× 10ⁿ（自訂）')}${ok ? tbBtn('tab', 'ld', '➡ 到直式除法板', 'main') : ''}</div>`;
}
function ddLdHtml(S) {
  const L = S.ld; if (!L) return `<p class="ddnote">除數 ${DDX.shift(S.b, S.sh)} 還有小數，先到「小數點移動板」把除數變成整數。</p><div class="tbrow">${tbBtn('tab', 'move', '↔️ 到小數點移動板', 'main')}</div>`;
  const W = Math.max(L.D.length, L.p + 2), cell = (c, cls = '') => `<span class="${cls}">${c}</span>`, ent = S.ent || '＿';
  const grid = (str, endCol, cls = '', extra = {}) => { const out = []; const st = endCol - str.length + 1; for (let j = 0; j < W; j++) { const k = j - st; out.push(cell(k >= 0 && k < str.length ? str[k] : '', (j === L.il - 1 && extra.pt ? 'dp ' : '') + (extra.cls && extra.cls[j] || ''))); } return `<div class="ldr ${cls}">${out.join('')}</div>`; };
  const qs = Array.from({ length: W }, (_, j) => j <= L.p ? (L.q[j] != null ? L.q[j] : (j === L.p && L.ph === 'try' ? ent : '')) : '').map((d, j) => d === '' ? '' : d);
  const qrow = `<div class="ldr q">${qs.map((d, j) => cell(j === L.p && L.ph === 'try' ? `<b class="ddin">${ent}</b>` : d, (j === L.il - 1 && L.pt ? 'dp ' : '') + (j < L.il - 1 && L.q.slice(0, j + 1).every(x => x === '0') ? 'lz' : ''))).join('')}</div>`;
  const drow = `<div class="ldr dv">${[...L.D].map((d, j) => cell(d, (j === L.il - 1 && (L.fk || L.pad) ? 'dp ' : '') + (j >= L.D.length - L.pad ? 'pad ' : '') + (j === L.p + 1 && L.ph === 'down' ? 'nx' : ''))).join('')}${Array.from({ length: W - L.D.length }, () => cell('')).join('')}</div>`;
  let rows = ''; L.rows.forEach((r, i) => { if (r.z) return; rows += grid(r.prod, r.p, 'prod'); if (r.diff != null) rows += grid(r.diff + (r.down || ''), r.p + (r.down ? 1 : 0), 'diff'); });
  if (L.ph === 'mul') rows += `<div class="ldr prod">${Array.from({ length: W }, (_, j) => cell(j === L.p ? `<b class="ddin">${ent}</b>` : '')).join('')}</div>`;
  if (L.ph === 'sub') rows += `<div class="ldr diff">${Array.from({ length: W }, (_, j) => cell(j === L.p ? `<b class="ddin">${ent}</b>` : '')).join('')}</div>`;
  const nxt = L.D[L.p + 1];
  const ctl = L.fin ? (L.ph === 'rem' ? `<p class="ddask">直式的餘數是 <b>${L.cur}</b>${S.sh ? `（被除數和除數都乘了 ${DDX.shift('1', S.sh)}）` : ''}，換回<b>原來</b>的餘數是多少${S.P.unit ? ' ' + S.P.unit : ''}？</p>`
      : L.ph === 'round' ? `<p class="ddask">算到 ${L.qs}${L.cur !== '0' ? '…' : ''}，商${L.mode === 'round' ? '四捨五入' : L.mode === 'floor' ? '無條件捨去' : '無條件進位'}到${L.need ? '小數第 ' + L.need + ' 位' : '整數'}是多少？</p>`
      : `<p class="ddask ok">✔ 算完了：商 ${ddU(S, L.qs, '')}${L.remO && L.remO !== '0' && L.mode !== 'round' && L.mode !== 'floor' && L.mode !== 'ceil' ? `，餘數 ${ddU(S, L.remO)}` : ''}${L.why === 'max' ? '（除不盡）' : ''}　${tbBtn('tab', 'chk', '✅ 去驗算', 'sm')}</p>`)
    : L.ph === 'down' ? `<div class="tbrow">${nxt != null ? `<span class="dddig" data-drag="dig">${nxt}</span>` : ''}${tbBtn('down', 0, '⬇ 落下')}${tbBtn('zero', 0, '➕ 補 0')}${tbBtn('point', 0, '• 點小數點')}</div>`
    : `<p class="ddask">${L.ph === 'try' ? `試商：${L.cur} ÷ ${L.d}，這一位商是多少？` : L.ph === 'mul' ? `相乘：${L.d} × ${L.tq} ＝ ？` : `相減：${L.cur} － ${L.rows[L.rows.length - 1].prod} ＝ ？`}</p>`;
  return `<p class="ddnote">${S.sh ? `已經把 ${S.a} ÷ ${S.b} 變成 <b>${L.A} ÷ ${L.B}</b>。` : ''}一步一步算：試商 → 相乘 → 相減 → 落下（不夠就補 0），商的小數點對齊被除數。</p>
    <div class="tbscroll"><div class="ddld" style="--w:${W}"><div class="ldq">${qrow}</div><div class="ldbody"><span class="ldd">${L.d}</span><div class="ldmain" data-drop="ld">${drow}${rows}</div></div></div></div>${ctl}`;
}
function ddChkHtml(S) {
  const L = S.ld; if (!L || !L.fin) return '<p class="ddnote">先算完直式除法再來驗算。</p>';
  const Q = L.qs, R = DDX.sub(S.a, DDX.mul(S.b, Q)), V = S.vf || { ph: 'prod' };
  return `<p class="ddnote">驗算：<b>被除數 ＝ 除數 × 商 ＋ 餘數</b>（用原來的數）</p><div class="ddchk"><div>${S.b} × ${Q} ＝ ${V.prod ? `<b>${V.prod}</b>` : '<b class="ddin">' + (S.ent || '？') + '</b>'}</div>${R !== '0' ? `<div>${V.prod || '（積）'} ＋ ${R} ＝ ${V.ph === 'ok' ? `<b>${S.a}</b>` : V.ph === 'sum' ? '<b class="ddin">' + (S.ent || '？') + '</b>' : '？'}</div>` : ''}${V.ph === 'ok' ? `<div class="ddok">✔ 等於被除數 ${S.a}，驗算正確！</div>` : ''}</div>`;
}
/* ---------- 拖曳、鍵盤（滑鼠、觸控都可以） ---------- */
function ddDo(el, a, v) { window.DD_LAST = el && el.closest('#mxroot') ? 'mx' : 'tb'; if (window.DD_LAST === 'mx' && typeof mxRun === 'function') { mxRun(() => tbAct(a, v)); if (typeof mxAfterAct === 'function') setTimeout(mxAfterAct, 5); } else tbAct(a, v); }
function ddAfter(S) {
  document.querySelectorAll('.ddw').forEach(w => { if (w._dd) return; w._dd = 1;
    w.addEventListener('pointerdown', () => { window.DD_LAST = w.closest('#mxroot') ? 'mx' : 'tb'; }, true);
    let D = null;
    w.addEventListener('pointerdown', e => { const s = e.target.closest('[data-drag]'); if (!s) return; e.preventDefault(); const r = s.getBoundingClientRect(), g = s.cloneNode(true); g.classList.add('ddghost'); g.style.left = r.left + 'px'; g.style.top = r.top + 'px'; g.style.width = r.width + 'px'; document.body.appendChild(g); D = { s, g, dx: e.clientX - r.left, dy: e.clientY - r.top, x0: e.clientX, y0: e.clientY, moved: false }; try { w.setPointerCapture(e.pointerId); } catch (x) {} });
    w.addEventListener('pointermove', e => { if (!D) return; e.preventDefault(); if (Math.abs(e.clientX - D.x0) + Math.abs(e.clientY - D.y0) > 6) D.moved = true; D.g.style.left = e.clientX - D.dx + 'px'; D.g.style.top = e.clientY - D.dy + 'px'; });
    const end = e => { if (!D) return; const d = D; D = null; d.g.remove(); if (!d.moved) return; const el = document.elementFromPoint(e.clientX, e.clientY), z = el && el.closest('[data-drop]'), k = d.s.dataset.drag; if (!z) return; const t = z.dataset.drop;
      const v = /^chip:/.test(k) && /^[01]$/.test(t) ? `${k}:${t}` : /^pc:/.test(k) && /^p\d+$/.test(t) ? `${k}:${t.slice(1)}` : k === 'cut' && t === 'mat' ? 'cut:mat' : k === 'dig' && t === 'ld' ? 'dig:ld' : null; if (v) { e.stopPropagation(); ddDo(w, 'drop', v); } };
    w.addEventListener('pointerup', end); w.addEventListener('pointercancel', () => { if (D) { D.g.remove(); D = null; } });
    w.addEventListener('click', e => { if (e.target.closest('[data-drag]') && e.detail === 0) e.stopPropagation(); }, true); });
  /* 小數點移動動畫：先畫在原位，下一格移到新位置 */
  requestAnimationFrame(() => document.querySelectorAll('.ddpt[data-p]').forEach(p => { p.style.setProperty('--p', p.dataset.p); }));
}
/* ---------- 工具箱登記 ---------- */
TOOLS.ddiv = { n: '小數除法工坊', ic: '🧮', tip: '先列式，再選一塊板子操作：平均分配／分組看懂意思；位值板「換開」再分；小數點移動板讓除數變整數（被除數一起移）；直式除法一步一步算（試商、相乘、相減、落下、補 0、點小數點）；最後用「被除數 ＝ 除數 × 商 ＋ 餘數」驗算。',
  init: q => ddNew(q), html: S => ddHtml(S), act: (S, a, v) => ddAct(S, a, v), after: S => ddAfter(S),
  read(S) { if (!S.a || !S.b) return '列出算式：被除數 ÷ 除數'; const L = S.ld; return `${S.a} ÷ ${S.b}${S.sh ? `　→ ${DDX.shift(S.a, S.sh)} ÷ ${DDX.shift(S.b, S.sh)}` : ''}${L && L.p >= 0 ? `　商算到：${ddQ(L)}${L.fin ? '' : '…'}` : ''}`; },
  check(S) { const L = S.ld; if (!S.a) return '先列出算式。'; if (!L) return S.sp || S.gp ? '情境板操作完，到直式除法板把商算出來。' : '把除數變成整數，再到直式除法板算。'; if (!L.fin) return '直式除法還沒算完，繼續一步一步算。'; if (L.ph === 'rem') return '把直式裡的餘數換回原來的數值。'; if (L.ph === 'round') return '把商取到題目要的位數。'; return S.vf && S.vf.ph === 'ok' ? '✔ 算完也驗算過了，把答案填進答案格。' : '✔ 算完了！可以到「驗算」再檢查一次，再把答案填進答案格。'; } };
/* 和關卡連動：五、六年級工具箱都有；小數除法的題目優先推薦、主要互動用小數除法工坊 */
['5', '6'].forEach(g => { if (TB_GRADE[g] && !TB_GRADE[g].includes('ddiv')) TB_GRADE[g].unshift('ddiv'); });
if (typeof TB_UNIT !== 'undefined') TB_UNIT.unshift([/小數除|除以整數|小數的除法|整數、小數除以/, [5, 6], ['ddiv', 'dec', 'vboard']]);
{ const TS = tbSuggest; tbSuggest = function (q, A, list) { const preferred = TS(q, A, list); try { if (preferred === 'fconv' || preferred === 'shop') return preferred; if (list.includes('basepct') && TOOLS.basepct.parse(q)) return 'basepct'; if (list.includes('ddiv') && ddIsDec(q)) return 'ddiv'; } catch (e) {} return preferred; }; }
if (typeof mxPick === 'function') { const MP = mxPick; mxPick = function (q, A) { const preferred = MP(q, A); try { if (preferred === 'fconv' || preferred === 'shop') return preferred; if (q && !q.tool && !KINDS[q.kind] && ['num', 'multi', 'choice'].includes(q.kind) && tbAllowed().includes('basepct') && TOOLS.basepct.parse(q)) return 'basepct'; if (q && !q.tool && !KINDS[q.kind] && ['num', 'multi', 'choice'].includes(q.kind) && tbAllowed().includes('ddiv') && ddIsDec(q)) return 'ddiv'; } catch (e) {} return preferred; }; }
if (typeof MX_TIP !== 'undefined') MX_TIP.ddiv = '先列式，再用情境、小數點移動、直式除法一步一步算';
if (typeof ldivOf === 'function') { const LD = ldivOf; ldivOf = function (q) { try { if (ddIsDec(q)) return null; } catch (e) {} return LD(q); }; }   /* 小數除法改用工坊，不重複放舊的直式格子 */
/* 正式檢測：老師勾選「允許小數除法工坊」時，題目旁邊才有按鈕（題目、配分不變；不給提示） */
function ddFormalOpen(text, storageKey) {
  modal(`<h2>🧮 小數除法工坊</h2><p class="mnote small">老師允許在這份檢測卷使用。工具只幫你操作，不會自動算出答案；答案還是要寫在答案格。</p><div class="tbx hasK" id="tbx"><div class="tbbody" id="tbbody"></div></div>`, 'wide');
  TB.q = { kind: 'num', text: String(text || '') }; TB.A = { grade: 6 }; TB.plain = true; TB.list = ['ddiv']; TB.k = null; TB.S = null; TB.undo = []; TB.redo = []; TB.saved = {}; TB.formal = true; TB.tip = false;
  TB.slots = null; TB.slot = null; TB.md = mdRestore(TB.q, storageKey);
  const keep = TBSET.tips; TBSET.tips = 0; tbOpen('ddiv', true); tbRender(); tbBind(); TBSET.tips = keep;
}
if (typeof tbBox === 'function') { const TBX = tbBox; tbBox = function (q, A) { TB.formal = false; return TBX(q, A); }; }

/* 📋 比例對照表（6-3 正比例應用題）：把題目的兩個量放進表，兩邊同時乘或除，找出要到達的那一邊 */
const PT_UNIT = '格|公畝|公頃|公斤|公克|公尺|公分|公里|公升|毫公升|毫升|平方公尺|分鐘|小時|秒|天|元|斤|顆|個|枝|本|張|杯|瓶|條|包|盒|袋|步|人|次|架|頁|克|組|輛|隻';
const ptFmt = x => String(Math.round(x * 1e6) / 1e6);
const ptUnits = t => [...t.matchAll(new RegExp('(\\d+(?:\\.\\d+)?)\\s*(' + PT_UNIT + ')', 'g'))].map(m => ({ v: +m[1], u: m[2] }));
TOOLS.ptab = { n: '比例對照表', ic: '📋', tip: '把題目的兩個量放進表的第一列。兩邊要「同時」乘或除以同一個數，對應關係才不會變。自己輸入要乘或除的數，想辦法讓目標那一邊變成題目問的數。',
  init(q) { const t = (q.text || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), N = ptUnits(t), per = t.match(new RegExp('每\\s*(?:一|1)?\\s*(' + PT_UNIT + ')'));
    let a = 1, b = 1, ua = '甲量', ub = '乙量', tv = null, tu = '';
    if (per && N.length >= 2) { a = 1; ua = per[1]; b = N[0].v; ub = N[0].u; tv = N[1].v; tu = N[1].u; }
    else if (N.length >= 3) { a = N[0].v; ua = N[0].u; b = N[1].v; ub = N[1].u; tv = N[2].v; tu = N[2].u; }
    else if (N.length === 2) { a = N[0].v; ua = N[0].u; b = N[1].v; ub = N[1].u; }
    const side = tv == null ? null : tu === ua ? 'a' : tu === ub ? 'b' : null, same = ua === ub;
    return { rows: [{ a, b, op: '' }], ua: same ? ua + '（前）' : ua, ub: same ? ub + '（後）' : ub, tv, side, en: { k: '' }, ent: 'k', msg: '' }; },
  cur(S) { return S.rows[S.rows.length - 1]; },
  hit(S, r) { return S.tv != null && S.side && Math.abs(r[S.side] - S.tv) < 1e-9; },
  html(S) { const T = TOOLS.ptab, tgt = S.tv != null ? `<div class="ptgt">🎯 目標：${S.side === 'a' ? S.ua : S.side === 'b' ? S.ub : '題目最後問的那個量'} 要到 <b>${ptFmt(S.tv)}</b></div>` : '';
    const rows = S.rows.map((r, i) => `<tr class="${i === S.rows.length - 1 ? 'cur' : ''}"><td class="${S.side === 'a' && T.hit(S, r) ? 'hit' : ''}">${ptFmt(r.a)}</td><td class="${S.side === 'b' && T.hit(S, r) ? 'hit' : ''}">${ptFmt(r.b)}</td><td class="op">${r.op}</td></tr>`).join('');
    return `${tgt}<table class="pttab"><thead><tr><th>${S.ua}</th><th>${S.ub}</th><th>做了什麼</th></tr></thead><tbody>${rows}</tbody></table>${tbIn(S, [['k', '兩邊同時乘／除以']])}<div class="tbrow">${tbBtn('op', '÷', '兩邊都 ÷')}${tbBtn('op', '×', '兩邊都 ×')}${tbBtn('one', 0, '先求 1 份', 'sm')}</div>`; },
  read(S) { if (S.msg) return '⚠️ ' + S.msg; const T = TOOLS.ptab, c = T.cur(S);
    if (T.hit(S, c)) return `✔ ${S.side === 'a' ? S.ua : S.ub} 到 ${ptFmt(S.tv)} 了，另一邊是 <b>${ptFmt(c[S.side === 'a' ? 'b' : 'a'])}</b>`;
    return `${ptFmt(c.a)} ${S.ua} 對應 ${ptFmt(c.b)} ${S.ub}；兩邊同時乘或除，對應關係不變`; },
  act(S, a, v) { S.msg = ''; const k = tbKey(S, a, v); if (k) return k; const c = TOOLS.ptab.cur(S), rd = x => Math.round(x * 1e12) / 1e12;
    if (a === 'one') { if (!c.a || c.a === 1) { S.msg = '左邊已經是 1 了'; return 'nosave'; } S.rows.push({ a: 1, b: rd(c.b / c.a), op: '÷' + ptFmt(c.a) }); if (S.rows.length > 12) S.rows.shift(); return; }
    if (a === 'op') { const n = qIn(S, 'k'); if (!n || !(n.n > 0)) { S.msg = '請輸入一個大於 0 的數'; return 'nosave'; } const m = n.n / n.d; if (m === 1) { S.msg = '乘或除以 1 不會變喔'; return 'nosave'; }
      const f = v === '×' ? x => x * m : x => x / m; S.rows.push({ a: rd(f(c.a)), b: rd(f(c.b)), op: v + ptFmt(m) }); S.en.k = ''; if (S.rows.length > 12) S.rows.shift(); return; } return false; },
  check(S) { return TOOLS.ptab.hit(S, TOOLS.ptab.cur(S)) ? '✔ 目標那一邊到了！把另一邊的數寫進答案格' : '想想要同時乘或除以幾，才能讓目標那一邊變成題目問的數'; } };
TB_IC.ptab = '<rect x="5" y="8" width="38" height="32" rx="4" fill="#fff" stroke="#6a8ec8" stroke-width="2"/><path d="M5 18h38M24 8v32" stroke="#6a8ec8" stroke-width="1.8"/><text x="14" y="15.5" font-size="7" text-anchor="middle" font-weight="900" fill="#3a5a90">9</text><text x="34" y="15.5" font-size="7" text-anchor="middle" font-weight="900" fill="#3a5a90">25</text><text x="14" y="34" font-size="9" text-anchor="middle" font-weight="900" fill="#e06a8a">×5</text><text x="34" y="34" font-size="9" text-anchor="middle" font-weight="900" fill="#e06a8a">×5</text>';
TB_CAT.ptab = 'num'; TB_REL.ptab = ['scale2', 'ratio', 'speed']; TB_REL.scale2 = (TB_REL.scale2 || []).concat(['ptab']); LV_OF.B.push('ptab'); CONCEPT.ptab = 'proportion';
[6].forEach(g => { if (TB_GRADE[g] && !TB_GRADE[g].includes('ptab')) TB_GRADE[g].push('ptab'); });

/* 六年級補強：原本沒有工具、或配到不合適工具的題型（6-1、6-2、6-3） */
{ const TS = tbSuggest; tbSuggest = function (q, A, list) { const r = TS(q, A, list);
  try { if (!A || A.grade !== 6 || q.tool || KINDS[q.kind] || !['num', 'multi', 'choice', 'tap'].includes(q.kind)) return r;
    const t = (q.text || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), ns = (t.match(/\d+(?:\.\d+)?/g) || []).length, cjk = (t.match(/[\u4e00-\u9fa5]/g) || []).length, ask = /[？?]|幾|多少/.test(t), grp = ((BANK_BY[CUR && CUR.id] || {}).group || ''), has = k => list.includes(k) && TOOLS[k] ? k : null, frac = /class="frac"/.test(q.text || '');
    if (/^6-3/.test(grp)) {
      if (/成正比/.test(t)) return has('ratio') || r;
      if (/最簡單整數比|最簡整數比|比值|相等的比/.test(t) && !frac && !/比值是\s*\d/.test(t)) return has('scale2') || r;
      if (/求\s*□|□\s*[：:]|[：:]\s*□/.test(t) && !frac && /\d\s*[：:]\s*\d/.test(t)) return has('scale2') || r;
      if (r === 'area' && /[：:]/.test(t)) return (ptUnits(t).length >= 2 ? has('ptab') : has('ratio')) || r;
      if (r === 'ruler') return has('ratio') || r;
      if (/倍等於/.test(t)) return has('qcomp') || r;
      if (r === 'ddiv' && frac && /是.{0,6}的/.test(t)) return has('qcomp') || r;
      if (ask && !/[：:]|比/.test(t) && ns <= 4 && ptUnits(t).length >= 2 && ptUnits(t).length <= 3) return has('ptab') || r;
      if (!r && q.kind === 'choice') return has('ratio') || r;
    }
    if (/^6-2/.test(grp)) {
      if (r === 'vboard' && q.kind === 'choice') return (frac || /分數/.test(t) ? has('fbar') : has('dec')) || r;
      if (!r && /帶分數/.test(t)) return has('mixconv') || r;
      if (!r && /分子一樣|分母較大|分母較小/.test(t)) return has('fbar') || r;
      if (r === 'vboard' && /\d+\.\d+/.test(t) && ask && /每|剩|裝|平分/.test(t)) return has('ddiv') || r;
    }
    if (r && !['vboard', 'area', 'nline'].concat(/^6-1/.test(grp) ? ['chart', 'cmpb'] : []).includes(r)) return r;
    if (/^6-1/.test(grp) && (r === 'chart' || r === 'cmpb')) return (r === 'chart' ? has('venn') : has('rabbits')) || r;
    if (/……|\.\.\./.test(t) && /第|格|排|號|根/.test(t) && ask) return has('pattern') || r;
    if (/相等的比|最簡單整數比|最簡整數比/.test(t)) return has('scale2') || r;
    if (r === 'area' && /\d\s*[：:]\s*\d/.test(t)) return has('ratio') || r;
    if (!r && (/比/.test(grp) || /^6-3/.test(grp)) && ns >= 3 && ask) return has('ratio') || r;
    if (/剪.{0,4}刀/.test(t) && ask) return has('gap') || r;
    if (/邊長/.test(t) && /鋪|剛好/.test(t) && /最長|最大/.test(t) && ns >= 2) return has('venn') || r;
    if (/歲/.test(t) && /相差|差幾/.test(t)) return has('tape') || r;
    if (!r && /(^|[^a-z])[xy]([^a-z]|$)/i.test(t) && ask) return (/比.{1,6}(大|小|多|少)\s*\d+/.test(t) ? has('tape') : has('scene')) || r;
    if (r === 'vboard' && ns >= 3 && cjk >= 18 && ask && !frac && !/算算看|用直式/.test(t)) return has('simplify') || r;
  } catch (e) { }
  return r; }; }

/* 6-1～6-3 的應用題不自動掛直式除法內建工具（最大公因數、比例等題目的重點不是直式除法） */
{ const LD = ldivOf; ldivOf = function (q) { try { if (CUR && CUR.A && CUR.A.grade === 6 && /^6-[123]/.test((BANK_BY[CUR.id] || {}).group || '')) return null; } catch (e) { } return LD(q); }; }

/* 主要互動面板（mxPick）也採用 6-1～6-3 的工具修正，三處（工具箱推薦、主要互動、關卡橫幅）才會一致 */
{ const MP = mxPick; mxPick = function (q, A) { const r = MP(q, A); try { if (r === 'fconv' || !A || A.grade !== 6 || !r || MX_SCENE.includes(r) || !/^6-[123]/.test((BANK_BY[CUR && CUR.id] || {}).group || '')) return r; const k = tbSuggest(q, A, tbAllowed()); return k && TOOLS[k] && 'ABCD'.includes(lvOf(k)) ? k : r; } catch (e) { return r; } }; }

/* 六年級 6-1、6-2、6-3 關卡任務橫幅：第幾關＋遊戲任務＋使用工具（只引導操作，不顯示答案，完成後仍要在答案格作答） */
const LV_MIS = {
  ftree: (q, n) => { const m = (q.text || '').match(/把\s*(\d+)\s*做質因數分解/); return m ? `幫魔法樹長葉子：把 ${m[1]} 一層一層拆開，直到每片葉子都是質數 ✔` : '幫魔法樹長葉子：自己輸入質數去除，直到每片葉子都是質數 ✔'; },
  venn: (q, n) => { const m = (q.text || '').match(/求\s*(\d+)\s*[、,]\s*(\d+)\s*的最大公因數/); return m ? `把 ${m[1]} 和 ${m[2]} 的因數放進雙圈，兩圈中間共有的就是公因數` : '把兩個數的因數分進雙圈，中間共有的就是公因數，找出其中最大的'; },
  rabbits: (q, n) => { const m = (q.text || '').replace(/<[^>]+>/g, ' ').match(/求\s*(\d+(?:\s*×\s*\d+)*)\s*[、,]\s*(\d+(?:\s*×\s*\d+)*)\s*的最小公倍數/), ev = s => s.split('×').reduce((x, y) => x * (+y.trim() || 1), 1); return m ? `兩隻小兔以 ${ev(m[1])}、${ev(m[2])} 為步伐從 0 出發，看看牠們第一次一起踩到哪裡` : '兩隻小兔各跳各的步伐，找出牠們一起踩到的點（⭐）'; },
  hboard: () => '在倍數棋盤上用顏色找一找，哪些數符合題目的條件',
  sdiv: () => '用短除法，照題目的順序一層一層往下除',
  simplify: () => '先找關鍵條件，再拆成一步一步，第 1 步的答案可以留給第 2 步用',
  scene: () => '看圖把題目的情境演一遍，再回頭想問題問的是什麼',
  mdgl: () => '用公因數與公倍數工具，把題目的數放進去慢慢找',
  obj: () => '用物件把兩種人數分成組，每組裡兩種的人數都要一樣多，看看最多能分成幾組',
  fbar: () => '用分數條切一切、塗一塗，看看題目裡的分數可以怎麼平分',
  fcake: () => '在小熊蛋糕工坊把分數切成一樣大的份，再拿去分、拿去比',
  mdmul: () => '把題目的分數放進乘除台，一步一步看除法怎麼變成乘法',
  fshare: () => '把東西平均分給幾份，看每一份分到多少',
  fcut: () => '把一條緞帶一段一段剪下來，看看可以剪成幾段',
  recip: () => '翻一翻倒數卡：除以一個分數，就是乘它的倒數',
  ribbon: () => '用生活情境把總量一段一段分出去，數數看分了幾次',
  fnline: () => '在分數數線上一段一段跳，看看跳幾次會到終點',
  mixconv: () => '先把帶分數換成假分數，再往下算',
  dec: () => '在小數位值板上，被除數和除數的小數點一起往右搬，直到除數變成整數',
  ddiv: () => '在小數除法工坊，把小數變整數再除，一步一步看商和餘數',
  cmpb: () => '把幾個算式的結果排排看，比一比誰大誰小',
  scale2: (q) => { const m = (q.text || '').replace(/<[^>]+>/g, ' ').match(/(d+(?:.d+)?)s*[：:]s*(d+(?:.d+)?)/); return m ? `把 ${m[1]}：${m[2]} 的兩邊同時乘或除同一個數，直到不能再化簡，或變成題目要的樣子` : '兩邊同時乘或除同一個數，比的大小不會變，直到化成最簡單的整數'; },
  ratio: () => '用比例長條，把兩種量切成同樣大小的份，看 1 份是多少',
  ptab: () => '把題目的兩個量填進對照表，兩邊同時乘或除，直到目標那一邊變成題目問的數',
  qcomp: () => '先找基準量（1 倍），再用倍數關係找比較量',
  tape: () => '把兩個量畫成線段，看看倍數或差在哪裡',
  fpair: q => { const t = (q.text || '').replace(/<[^>]+>/g, ' ');
    return /①/.test(t) ? '把數一層一層拆成因數相乘，想想每個圈圈裡該放什麼' : /最少|最短|最小|再同時|下一次|同時/.test(t) ? '用積木把兩種間隔排出來，找出它們第一次一起對齊的地方' : '用積木把東西平均分組：每組一樣多、全部分完，看看最多能分成幾組'; }
};
function lvMission(q, A) {
  const grp = (BANK_BY[CUR && CUR.id] || {}).group || ''; if (!A || A.grade !== 6 || !/^6-[123]/.test(grp)) return;
  const k = (typeof MX !== 'undefined' && MX.k && (!MX.q || MX.q === q) ? MX.k : null) || TB.k || TB.sug; if (!k || !TOOLS[k]) return; const T = TOOLS[k], f = LV_MIS[k], tx = f ? f(q) : (T.tip || '').split(/[。！]/)[0];
  const no = CUR && CUR.qs ? `第 ${CUR.i + 1} 關` : '本關';
  setTimeout(() => { const c = document.getElementById('card'); if (!c || !CUR || CUR.qs[CUR.i] !== q) return; c.querySelectorAll('.lvmis').forEach(x => x.remove());
    const h = `<div class="lvmis"><b>🎮 ${no}任務</b>${tx}<em>🧰 用「${T.n}」操作，再把答案寫在答案格</em></div>`, p = c.querySelector('.q'); if (p) p.insertAdjacentHTML('afterend', h); }, 0);
}
{ const TBM = tbBox; tbBox = function (q, A) { const h = TBM(q, A); try { lvMission(q, A); } catch (e) { } return h; }; }

TOOLS.agesum = {
  n: '年齡和差線段圖',
  ic: '📏',
  tip: '把要找的人設為 □，用題目的年齡差表示其他人，再把所有人的年齡加起來。',
  init(q) {
    const data = q.ageSum;
    return data ? { ...data, ref: data.target, balance: false } : null;
  },
  html(S) {
    if (!S) return '<p>請在有年齡總和及年齡差的題目使用線段圖。</p>';
    const relative = S.offsets.map(offset => offset - S.offsets[S.ref]);
    const expression = delta => delta ? `□ ${delta > 0 ? '＋' : '－'} ${Math.abs(delta)}` : '□';
    const buttons = S.names.map((name, i) => tbBtn('ref', i, mdEscape(name), S.ref === i ? 'on sm' : 'sm')).join('');
    const unitWidth = Math.max(1, ...S.offsets);
    const rows = S.names.map((name, i) => `<tr><th scope="row">${mdEscape(name)}${i === S.target ? '（本題要找）' : ''}</th>
      <td><div class="agebar" aria-hidden="true"><span>最小年齡</span>${S.offsets[i] ?
        `<span class="agebar-extra" style="--age-width:${S.offsets[i] / unitWidth}">＋ ${S.offsets[i]}</span>` : ''}</div></td>
      <td>${expression(relative[i])} 歲</td></tr>`).join('');
    const terms = relative.map(delta => delta ? `（${expression(delta)}）` : '□').join(' ＋ ');
    const sum = relative.reduce((a, b) => a + b, 0), n = S.names.length;
    const combined = `${n} × □${sum ? ` ${sum > 0 ? '＋' : '－'} ${Math.abs(sum)}` : ''}`;
    const step = S.balance ? `<ol class="mdsteps"><li>合併同類項，得到 ${combined} ＝ ${S.total}。</li>
      ${sum ? `<li>等式兩邊同時${sum > 0 ? '減' : '加'} ${Math.abs(sum)}，得到 ${n} × □ ＝ ${S.total - sum}。</li>` : ''}
      <li>等式兩邊要同除以幾，才能只剩下一個 □？算完後，到答案格填寫本題要找的年齡。</li></ol>` : '';
    return `<p>選一個人當作 □，比較其他人跟他的年齡差。</p><div class="tbrow">${buttons}</div>
      <table class="pttab"><thead><tr><th scope="col">人物</th><th scope="col">年齡線段</th><th scope="col">以${mdEscape(S.names[S.ref])}為 □</th></tr></thead><tbody>${rows}</tbody></table>
      <p class="qcrule">${terms} ＝ ${S.total} 歲</p>
      <div class="tbrow">${tbBtn('balance', 0, S.balance ? '收起等量公理提示' : '用等量公理解題', 'sm')}</div>${step}`;
  },
  read(S) { return S ? '把多出的年齡減掉、少掉的年齡補回，再除以人數。' : ''; },
  act(S, action, value) {
    if (!S) return false;
    if (action === 'balance') { S.balance = !S.balance; return; }
    if (action !== 'ref' || !Number.isInteger(value) || !S.names[value] || value === S.ref) return false;
    S.ref = value;
    S.balance = false;
  },
  check(S) { return S ? `把${S.names[S.target]}的年齡寫進本題的答案格。` : '請先開啟年齡和差題。'; }
};
TB_CAT.agesum = 'num';
LV_OF.B.push('agesum');
{
  const allowed = tbAllowed;
  tbAllowed = function () {
    const tools = allowed();
    return TB.q?.ageSum && !tools.includes('agesum') ? ['agesum', ...tools] : tools;
  };
  const suggest = tbSuggest;
  tbSuggest = function (q, A, list) {
    if (q.seating) return null;
    return q.ageSum && list.includes('agesum') ? 'agesum' : suggest(q, A, list);
  };
  const pick = mxPick;
  mxPick = function (q, A) {
    if (q?.seating) return null;
    return q?.ageSum ? 'agesum' : pick(q, A);
  };
}
MX_TIP.agesum = '換一位當作 □，觀察同一組年齡差可以怎麼列式';

/* 鍵盤與滑鼠共用同一組工具動作，保留原本的復原與檢查流程。 */
const MATH_KEY_ROOT = '#tbx,#mxroot,#tbdock,.wtool';
const MATH_KEY_PAINT = '#tbarea [data-i],#tbg100 [data-i]';
const MATH_KEY_ACTION = '[data-ta],[data-dk],[data-drag]:not([data-drag="1"]),[data-drop],.ldc.in,' + MATH_KEY_PAINT;
const mathPaintIndex = new Map();
const mathDragSource = new WeakMap();
const mathNativeControl = el => el.matches('button,input,select,textarea,a[href],summary');
const mathActionKey = el => JSON.stringify([
  el.id, el.dataset.ta, el.dataset.tv, el.dataset.dk, el.dataset.v, el.dataset.drag, el.dataset.drop,
  el.dataset.i, el.closest('svg')?.id, el.dataset.r, el.dataset.c, el.dataset.k
]);
function mathEnableKeyboard(root) {
  root.querySelectorAll(MATH_KEY_ACTION).forEach(el => {
    if (mathNativeControl(el) || el.matches('[aria-hidden="true"]')) return;
    const isPaint = el.matches(MATH_KEY_PAINT);
    if (isPaint) {
      const grid = el.closest('svg');
      const key = root.id + ':' + grid.id;
      el.setAttribute('tabindex', el.dataset.i === (mathPaintIndex.get(key) || '0') ? '0' : '-1');
      el.setAttribute('aria-label', `第 ${Number(el.dataset.i) + 1} 格`);
    } else if (!el.hasAttribute('tabindex')) {
      el.setAttribute('tabindex', '0');
    }
    if (!el.hasAttribute('role')) el.setAttribute('role', 'button');
    if (!el.hasAttribute('aria-label') && !el.textContent.trim()) {
      el.setAttribute('aria-label', el.dataset.drag ? '可移動的物件' : el.dataset.drop ? '放置位置' : '工具操作格');
    }
    if (el.matches('[data-drag]')) el.setAttribute('aria-pressed', String(mathDragSource.get(root) === el.dataset.drag));
  });
}
function mathKeepFocus(root, el) {
  const id = root.id, signature = mathActionKey(el);
  requestAnimationFrame(() => {
    if (el.isConnected || (document.activeElement && document.activeElement !== document.body)) return;
    const panel = root.isConnected ? root : id ? document.getElementById(id) : null;
    if (!panel) return;
    mathEnableKeyboard(panel);
    const next = [...panel.querySelectorAll(MATH_KEY_ACTION)].find(x => mathActionKey(x) === signature && !x.disabled);
    if (!next) panel.setAttribute('tabindex', '-1');
    (next || panel).focus({ preventScroll:true });
  });
}
function mathClick(root, el, action = el) {
  mathKeepFocus(root, el);
  // 舊的拖曳元件會忽略 detail=0，用既有的點擊處理來完成動作。
  action.dispatchEvent(new MouseEvent('click', { bubbles:true, cancelable:true, detail:1 }));
}
function mathPanelAction(root, fn) {
  if (root.id !== 'mxroot') return fn();
  const result = mxRun(fn);
  if (result) mxAfterAct();
  return result;
}
function mathValueKey(e, root, target) {
  const key = e.key;
  const act = (action, value = 0) => { tbAct(action, value); return true; };
  if (!TB.k || !TB.S) return false;
  if (e.ctrlKey || e.metaKey) {
    if (key.toLowerCase() === 'z') return act(e.shiftKey ? 'redo' : 'undo');
    if (key.toLowerCase() === 'y') return act('redo');
    return false;
  }
  if (e.altKey || key === 'Tab') return false;
  const digit = /^[0-9]$/.test(key), S = TB.S;
  const stepper = target.closest('.tbstep');
  if (stepper && (key === 'ArrowUp' || key === 'ArrowDown')) {
    const step = stepper.querySelector(`[data-tv="${key === 'ArrowUp' ? '1' : '-1'}"]`);
    if (step) { mathClick(root, target, step); return true; }
  }
  if (TB.k === 'ddiv' && root.querySelector('.ddpad')) {
    if (digit || key === '.') return act('key', digit ? +key : key);
    if (key === 'Backspace' || key === 'Delete') return act('bk');
    if (key === 'Enter') return act('ok');
  }
  if (TB.k === 'addfac' && !S.done) {
    if (digit) {
      const { av } = TOOLS.addfac._cnt(S);
      return act(S.mode === 'puzzle' && av == null ? 'pz' : 'dig', +key);
    }
    if (key === 'Enter' && !S.merged) return act('merge');
    if (key === ' ' && S.merged && !S.pk) return act('pack');
  }
  if (TB.k === 'fcake') {
    if (/^[1-4]$/.test(key)) return act('view', Object.keys(FC_VIEWS)[+key - 1]);
    if (key === 'Enter') return act('comp');
    if (key === 'Backspace') return act('split');
  }
  if (TB.k === 'chick' && ['ArrowRight','ArrowLeft'].includes(key)) return act('sw', key === 'ArrowRight' ? '0' : '1');
  if (TB.k === 'vboard' && (S.edit || !S.a || !S.b)) {
    if (digit || key === '.') return act('num', digit ? +key : key);
    if (key === 'Backspace' || key === 'Delete') return act('num', 'del');
    if (key === 'Enter') return act('go');
  }
  if (S.en && typeof S.en === 'object') {
    if (digit || key === '.' || key === '/') return act('key', digit ? +key : key);
    if (key === '-' && TB.k !== 'fcalc') return act('key', 'neg');
    if (key === 'Backspace' || key === 'Delete') return act('key', 'del');
    const go = { recip:'done', fcalc:S.calc ? 'done' : 'go', eqbal:S.mode === 'try' ? 'try' : '', sdiv:'row', round:'go', simplify:'calc' }[TB.k];
    if (key === 'Enter' && go) return act(go);
  }
  // 其餘工具若提供數字鍵，實體鍵盤啟動同一顆按鈕。
  if (digit || key === '.') {
    const pad = [...root.querySelectorAll('[data-ta="key"],[data-ta="num"],[data-ta="dig"]')].find(x => x.dataset.tv === key);
    if (pad) { mathClick(root, target, pad); return true; }
  }
  return false;
}
function mathPickOrDrop(root, target) {
  const source = mathDragSource.get(root), from = target.dataset.drag, to = target.dataset.drop;
  if (source && to != null) {
    const [kind, value] = source.split(':');
    const pair = kind === 'chip' && /^[01]$/.test(to) ? `chip:${value}:${to}`
      : kind === 'pc' && /^p\d+$/.test(to) ? `pc:${value}:${to.slice(1)}`
      : source === 'cut' && to === 'mat' ? 'cut:mat' : source === 'dig' && to === 'ld' ? 'dig:ld' : null;
    if (!pair) return false;
    mathDragSource.delete(root);
    mathKeepFocus(root, target);
    ddDo(target, 'drop', pair);
    return true;
  }
  if (!from) return false;
  if (from === source) mathDragSource.delete(root);
  else mathDragSource.set(root, from);
  mathEnableKeyboard(root);
  return true;
}
document.addEventListener('keydown', e => {
  const target = e.target;
  const root = target?.closest?.(MATH_KEY_ROOT);
  if (!root || e.key === 'Tab' || e.altKey || e.defaultPrevented || e.isComposing || target.matches('input,textarea,select,[contenteditable]')) return;
  const action = target.closest(MATH_KEY_ACTION);
  const activate = e.key === 'Enter' || e.key === ' ';
  const paint = action?.matches(MATH_KEY_PAINT);
  const grid = paint ? action.closest('svg') : null;
  const columns = grid?.id === 'tbarea' ? 12 : 10;
  const arrow = { ArrowLeft:-1, ArrowRight:1, ArrowUp:-columns, ArrowDown:columns }[e.key];
  let handled = false;
  if (e.key === 'Escape' && mathDragSource.has(root)) {
    mathDragSource.delete(root);
    mathEnableKeyboard(root);
    handled = true;
  } else if (paint && arrow) {
    const from = Number(action.dataset.i), to = from + arrow;
    const canMove = Math.abs(arrow) > 1 || Math.floor(from / columns) === Math.floor(to / columns);
    const next = canMove && grid.querySelector(`[data-i="${to}"]`);
    if (next) {
      mathPaintIndex.set(root.id + ':' + grid.id, next.dataset.i);
      mathEnableKeyboard(root);
      next.focus();
    }
    handled = true;
  } else if (paint && activate) {
    mathKeepFocus(root, action);
    mathPanelAction(root, () => { tbAct('paint', Number(action.dataset.i)); return true; });
    handled = true;
  } else if (activate && action && !mathNativeControl(action)) {
    handled = mathPickOrDrop(root, action);
    if (!handled && action.matches('[data-ta],.ldc.in,[data-dk]')) { mathClick(root, action); handled = true; }
  } else if (!activate || !mathNativeControl(target)) {
    if (root.matches('.wtool') || target.closest('.ldiv:not(.vb)')) {
      const key = /^[0-9.]$/.test(e.key) ? e.key : e.key === 'Backspace' ? 'del' : e.key === 'Delete' ? 'clr' : '';
      const pad = key && root.querySelector(`.ldk[data-k="${key}"]:not([data-ta])`);
      if (pad) {
        mathClick(root, target, pad);
        if (target.matches('.ldc.in')) root.querySelector('.ldc.in.on')?.focus({ preventScroll:true });
        handled = true;
      }
    } else if (root.id !== 'tbdock') {
      handled = mathPanelAction(root, () => mathValueKey(e, root, target));
      if (handled) mathKeepFocus(root, target);
    }
  }
  if (handled) { e.preventDefault(); e.stopImmediatePropagation(); }
}, true);
document.addEventListener('focusin', e => {
  if (e.target?.matches?.('.ldiv:not(.vb) .ldc.in:not(.on)') && e.target.closest(MATH_KEY_ROOT)) e.target.click();
});
document.addEventListener('click', e => {
  if (e.detail !== 0) return;
  const control = e.target?.closest?.('button');
  const root = control?.closest(MATH_KEY_ROOT);
  if (!root || control !== document.activeElement) return;
  if (control.matches('[data-dk="tool"]')) {
    const tool = control.dataset.v;
    requestAnimationFrame(() => {
      const panel = document.getElementById(MX.k === tool ? 'mxroot' : 'tbx');
      if (panel && (MX.k === tool || TB.k === tool)) {
        panel.setAttribute('tabindex', '-1');
        panel.focus({ preventScroll:true });
      }
    });
  } else {
    mathKeepFocus(root, control);
  }
}, true);
let mathKeyboardFrame = 0;
const scheduleMathKeyboard = () => {
  if (mathKeyboardFrame) return;
  mathKeyboardFrame = requestAnimationFrame(() => {
    mathKeyboardFrame = 0;
    document.querySelectorAll(MATH_KEY_ROOT).forEach(mathEnableKeyboard);
  });
};
new MutationObserver(records => {
  if (records.some(({ target, addedNodes }) => target.closest?.(MATH_KEY_ROOT) || [...addedNodes].some(node =>
    node.matches?.(MATH_KEY_ROOT) || node.querySelector?.(MATH_KEY_ROOT)
  ))) scheduleMathKeyboard();
}).observe(document.body, { childList:true, subtree:true });
scheduleMathKeyboard();

/* ================= 依單元套用工具：每個單元只用該單元概念的工具（主要互動、工具箱推薦、換玩法三處一致） =================
   fam：該單元的工具（依優先順序）；pick：題目關鍵字 → 工具（挑到單元外的工具時用來改選）；strict：題目內建的積木、錢幣等也改用單元工具 */
const UNIT_TOOLS = {
  '1-1': { fam: ['tenframe', 'cmpb', 'jline', 'nline', 'obj', 'pattern'] },
  '1-2': { fam: ['addfac', 'tenframe', 'nline', 'base10', 'obj', 'jline', 'mdcalc', 'scene'] },
  '1-3': { fam: ['pvt', 'base10', 'zbox', 'nline', 'tenframe', 'cmpb', 'jline', 'obj'] },
  '1-4': { fam: ['addfac', 'nline', 'base10', 'tenframe', 'cmpb', 'pay', 'obj', 'jline', 'scene'] },
  '2-1': { fam: ['pvt', 'base10', 'zbox', 'nline', 'cmpb', 'jline', 'pay'] },
  '2-2': { fam: ['addfac', 'vboard', 'base10', 'nline', 'mdcalc', 'tape', 'scene'] },
  '2-3': { fam: ['pvt', 'base10', 'zbox', 'nline', 'cmpb', 'jline', 'pay'] },
  '2-4': { fam: ['addfac', 'vboard', 'base10', 'nline', 'mdcalc', 'tape', 'simplify'] },
  '2-5': { fam: ['array', 'times99', 'jline', 'areamul', 'vboard', 'mdcalc', 'fpair'] },
  '2-6': { fam: ['share', 'fpair', 'array', 'obj', 'scene'] },
  '3-1': { fam: ['pvt', 'base10', 'zbox', 'cmpb', 'nline', 'jline', 'pay'] },
  '3-2': { fam: ['vboard', 'addfac', 'base10', 'mdcalc', 'tape', 'nline', 'simplify', 'pay'] },
  '3-3': { fam: ['vboard', 'array', 'areamul', 'mdcalc', 'times99', 'simplify'] },
  '3-4': { fam: ['share', 'divfac', 'vboard', 'pack', 'fpair', 'array', 'mdcalc', 'simplify'] },
  '3-5': { fam: ['fcake', 'fbar', 'fpie', 'fjudge', 'mdadd', 'fnline'] },
  '3-6': { fam: ['grid100', 'pvt', 'dec', 'base10', 'vboard', 'mdcalc', 'nline', 'fconv'] },
  '4-1': { fam: ['pvt', 'round', 'base10', 'zbox', 'cmpb', 'nline', 'vboard', 'mdcalc'], pick: [[/概數|四捨五入|無條件|大約|約是/, 'round'], [/比大小|排排看|大到小|小到大|[＞＜>]/, 'cmpb']] },
  '4-2': { fam: ['vboard', 'areamul', 'array', 'jline', 'base10', 'mdcalc', 'simplify'] },
  '4-3': { fam: ['divfac', 'vboard', 'share', 'pack', 'fpair', 'mdcalc', 'simplify'] },
  '4-4': { fam: ['fcalc', 'simplify', 'laws', 'vboard', 'mdcalc', 'divfac', 'pack', 'tape'] },
  '4-5': { fam: ['fcake', 'fbar', 'fpie', 'mdmix', 'mdadd', 'mdsimp', 'fjudge', 'fnline'] },
  '4-6': { fam: ['grid100', 'dec', 'vboard', 'mddec', 'mdcalc', 'fconv', 'pvt', 'nline'] },
  '5-1': { fam: ['fcalc', 'vboard', 'simplify', 'laws', 'areamul', 'mdcalc', 'divfac', 'tape'] },
  '5-2': { fam: ['hboard', 'fpair', 'facblock', 'divchk', 'venn', 'rabbits', 'mdgl', 'sdiv', 'obj', 'sieve', 'primesort'], strict: 1, pick: 'fm' },
  '5-3': { fam: ['fcake', 'fbar', 'mdsimp', 'mdlcd', 'mdadd', 'fpie', 'scale2'] },
  '5-4': { fam: ['fcake', 'fshare', 'mdmul', 'farea', 'fbar', 'mdsimp', 'mdmix'] },
  '5-5': { fam: ['vboard', 'grid100', 'dec', 'mdcalc', 'round'] },
  '5-6': { fam: ['ddiv', 'grid100', 'dec', 'vboard', 'fconv', 'mddec', 'basepct', 'shop', 'ratio'], pick: [[/打.{0,2}折|折扣|特價|原價/, 'shop'], [/百分率|%|％|比率/, 'grid100']] },
  '6-1': { fam: ['ftree', 'venn', 'rabbits', 'hboard', 'sdiv', 'mdgl', 'pexp', 'fpair', 'facblock', 'obj', 'sieve', 'primesort'], strict: 1, pick: 'fm' },
  '6-2': { fam: ['ddiv', 'fcake', 'fcut', 'fnline', 'recip', 'mdmul', 'fshare', 'fbar', 'dec', 'cmpb'], pick: [[/倒數/, 'recip'], [/\d\.\d/, 'ddiv']] },
  '6-3': { fam: ['scale2', 'ratio', 'ptab', 'rtab', 'qcomp'], strict: 1, pick: [[/正比/, 'ratio'], [/最簡單整數比|最簡整數比|比值|相等的比|求\s*□|□\s*[：:]|[：:]\s*□/, 'scale2'], [/倍/, 'qcomp']] },
  '6-4': { fam: ['qcomp', 'tape', 'gap', 'trees', 'simplify', 'pattern', 'agesum', 'chick', 'ring', 'backw', 'basepct', 'ratio'] },
  '6-5': { fam: ['castle', 'eqbal', 'tape', 'simplify', 'mdcalc', 'vboard'] },
  '6-6': { fam: ['fcalc', 'fcake', 'ddiv', 'simplify', 'mdcalc', 'mdlcd', 'mdadd', 'mdmul', 'fbar', 'vboard', 'laws'] }
};
/* 因數倍數單元：依題意選工具 */
const UNIT_PICK_FM = [[/短除/, 'sdiv'], [/質因數/, 'ftree'], [/排成.{0,4}長方形|幾種排法/, 'fpair'], [/同時|同一天|再同|一起/, t => /因數/.test(t) ? 'venn' : 'rabbits'], [/因數|袋數|組數/, t => /公因|最多|最大|最長/.test(t) ? 'venn' : 'hboard'], [/整除/, t => /最大/.test(t) ? 'venn' : 'divchk'], [/公因|最多|最大|最長/, 'venn'], [/公倍/, 'rabbits'], [/的倍數/, 'hboard'], [/最少|至少|最短|最小|一數|都剛好|多少元|有幾|多/, t => (t.match(/\d+/g) || []).length >= 2 ? 'rabbits' : 'hboard'], [/質數|合數|互質|倍數/, 'hboard']];
function unitOf(A) { try { const g = (A && A.grade) || (CUR && CUR.A && CUR.A.grade), grp = ((typeof BANK_BY !== 'undefined' && CUR && BANK_BY[CUR.id]) || {}).group || ''; const m = grp.match(/^(\d+)-(\d+)/); if (!m || (g && +m[1] !== +g)) return null; return UNIT_TOOLS[m[1] + '-' + m[2]] || null; } catch (e) { return null; } }
function unitPick(U, q, list) { const ok = k => k && TOOLS[k] && (!list || list.includes(k) || MD_TOOLS.includes(k)) && U.fam.includes(k) ? k : null, t = (q.text || '').replace(/<[^>]+>/g, ' ');
  for (const [re, k] of (U.pick === 'fm' ? UNIT_PICK_FM : U.pick || [])) if (re.test(t)) { const r = ok(typeof k === 'function' ? k(t) : k); if (r) return U.pick === 'fm' ? ok(unitFmFit(r, q, list)) || r : r; }
  return U.fam.map(ok).find(Boolean) || null; }
/* 因數倍數：工具裝不下題目的數字時改用短除法板（雙圈板到 100、倍數棋盤到 100、雙兔數線到 999） */
function unitFmFit(k, q, list) { if (!['venn', 'rabbits', 'hboard'].includes(k)) return k; const t = (q.text || '').replace(/<[^>]+>/g, ' ').replace(/\d+(?:\s*×\s*\d+)+/g, m => m.split('×').reduce((x, y) => x * (+y.trim() || 1), 1)), ns = (t.match(/\d+/g) || []).map(Number).filter(v => v >= 2), mx = Math.max(0, ...ns), g = (x, y) => y ? g(y, x % y) : x, l = ns.length >= 2 ? ns[0] / g(ns[0], ns[1]) * ns[1] : 0, alt = list && !list.includes('sdiv') ? 'mdgl' : 'sdiv';
  if (k === 'venn' && mx > 100) return alt; if (k === 'hboard' && /公倍|最少|至少/.test(t) && l > 100) return l <= 999 ? 'rabbits' : alt; if (k === 'rabbits' && (l > 999 || mx > 99)) return alt; return k; }
function unitFix(U, r, q, list) { if (!U || !q) return r; if (r && U.fam.includes(r)) { if (U.pick !== 'fm' || mdSlotsC(q)) return r; const t = (q.text || '').replace(/<[^>]+>/g, ' '); return UNIT_PICK_FM.some(([re]) => re.test(t)) ? unitPick(U, q, list) || r : r; } if (!r && !U.strict) return r; return unitPick(U, q, list) || r; }
{ const TS = tbSuggest; tbSuggest = function (q, A, list) { const r = TS(q, A, list); try { const U = unitOf(A); if (!U || q.tool && !U.strict || q.pic && !r && !U.strict) return r; const k = unitFix(U, r, q, list); if (k !== r && TB.tiers && TB.tierQ === q) TB.tiers = Object.assign({}, TB.tiers, { S: k }); return k; } catch (e) { return r; } }; }
{ const MP = mxPick; mxPick = function (q, A) { const r = MP(q, A); try { const U = unitOf(A); if (!U || !q || q.pic && !r && !U.strict || r === 'fconv' && U.fam.includes('fconv')) return r; if (!r && (!U.strict || KINDS[q.kind] || !['num', 'multi', 'choice', 'tap'].includes(q.kind) || mdSlotsC(q))) return r; if (r && MX_SCENE.includes(r) && !U.strict && U.fam.includes('scene')) return r; const k = unitFix(U, r, q, tbAllowed()); return k && TOOLS[k] && 'ABCD'.includes(lvOf(k)) ? k : r; } catch (e) { return r; } }; }
/* 因數倍數、比與比值等單元：不自動加「分給好朋友」配圖和位值積木，改由單元工具當主要互動 */
{ const AV = autoVis; autoVis = function (q, A) { try { const U = unitOf(A); if (U && U.strict) { q.av = 1; q.avSkip = 1; return; } } catch (e) { } return AV(q, A); }; }
/* 換玩法與工具箱推薦：只留單元內的工具，不夠時用單元工具補齊 */
const unitList = (U, first, L, n) => { const out = []; const add = k => { if (k && TOOLS[k] && U.fam.includes(k) && !out.includes(k) && (!L || L.includes(k) || MD_TOOLS.includes(k))) out.push(k); }; (first || []).forEach(add); U.fam.forEach(k => out.length < n && add(k)); return out.slice(0, Math.max(n, out.length)); };
{ const QA = qAnalyze; qAnalyze = function (q, A) { const d = QA(q, A); try { const U = unitOf(A || TB.A); if (!U) return d; const cur = TB.q === q && TB.k ? [TB.k] : []; d.preferredGames = unitList(U, cur.concat(d.preferredGames || []), tbAllowed(), 3).filter(k => lvOf(k) !== 'E' && k !== 'scratch').slice(0, 4); } catch (e) { } return d; }; }
{ const RC = tbRec; tbRec = function () { const out = RC(); try { if (TBSET.mode === 'custom') return out; const U = unitOf(TB.A); if (!U) return out; const L = unitList(U, [TB.sug].concat(out), tbAllowed(), 4); TB.tier = TB.tier || {}; L.forEach(k => { if (!TB.tier[k]) TB.tier[k] = 'A'; }); return L.length ? L : out; } catch (e) { return out; } }; }


/* ================= 單位教具（量尺彩帶／量杯水壺／積木分層＋共用單位直式板）：孩子操作後自己填算式、答案、單位 ================= */
const UB_FAM = {
  time: { uB: '小時', uS: '分鐘', base: 60, rel: '1 小時＝60 分鐘', bor: '借 1 小時＝60 分鐘' },
  time2: { uB: '分鐘', uS: '秒', base: 60, rel: '1 分鐘＝60 秒', bor: '借 1 分鐘＝60 秒' },
  len: { uB: '公尺', uS: '公分', base: 100, rel: '1 公尺＝100 公分', bor: '借 1 公尺＝100 公分' },
  vol: { uB: '公升', uS: '毫升', base: 1000, rel: '1 公升＝1,000 毫升', bor: '借 1 公升＝1,000 毫升' },
  wt: { uB: '公斤', uS: '公克', base: 1000, rel: '1 公斤＝1,000 公克', bor: '借 1 公斤＝1,000 公克' }
};
/* 掃題目裡同一單位家族的兩個量：回傳 { fam, a:[大,小], b:[大,小], op } */
function ubScan(q) {
  const t = ((q && q.text) || '').replace(/<[^>]+>/g, ' ');
  const grab = (bR, sR) => {
    const re = new RegExp(`(\\d+(?:\\.\\d+)?)\\s*(${bR}|${sR})`, 'g'), big = new RegExp(`^(?:${bR})$`); let m, prevEnd = -9, wasBig = false; const out = [];
    while ((m = re.exec(t))) { const v = +m[1], isB = big.test(m[2]);
      if (isB) out.push([v, 0]);
      else if (wasBig && /^\s*$/.test(t.slice(prevEnd, m.index))) out[out.length - 1][1] = v;
      else out.push([0, v]);
      prevEnd = m.index + m[0].length; wasBig = isB; }
    return out.filter(x => x[0] || x[1]);
  };
  let fam = null, qs = null;
  for (const [f, bR, sR] of [['time2', '分鐘|分', '秒'], ['vol', '公升', '毫升'], ['wt', '公斤', '公克'], ['len', '公尺', '公分'], ['time', '小時|時', '分鐘|分']]) {
    if (f === 'time2' && !/秒/.test(t)) continue;
    const list = grab(bR, sR); if (list.length >= 2) { fam = f; qs = list; break; }
  }
  if (!fam) return null;
  let op = null;
  if (/[＋+]|相加|加起來|合起來|一共|總共|共有|接起來|又倒|又買|增加|合併/.test(t)) op = '+';
  if (/[－−]|減去|倒出|用掉|剩下|還剩|相差|差多少|多多少|少多少|多幾|少幾|長幾|短幾|拿走|經過|多久|花了|用了|比.{0,4}(多|少|長|短|重|輕|高|低)/.test(t)) op = '-';
  if (/[＋+]/.test(t)) op = '+'; if (/[－−]/.test(t)) op = '-';
  if (!op) op = /剩|多|少|差|倒出|拿走/.test(t) ? '-' : '+';
  return { fam, a: qs[0], b: qs[1] || [0, 0], op, more: qs.slice(2) };
}
const ubV = (p, fam) => p[0] * UB_FAM[fam].base + p[1];
const ubTxt = (p, fam) => { const F = UB_FAM[fam]; return `${p[0] ? `${p[0]} ${F.uB}` : ''}${p[0] && p[1] ? ' ' : ''}${p[1] || !p[0] ? `${p[1]} ${F.uS}` : ''}`; };
const ubHas2 = P => P && P.b && (P.b[0] || P.b[1]);
/* 共用作答區：算式＋答案＋單位 */
const ubForm = (S, units) => `<div class="ubform"><span class="ublab">算式</span><input class="ubin" data-uf="eq" value="${S.eq || ''}" placeholder="例如 45－28"><span class="ublab">答案</span><input class="ubin ubn" data-uf="an" value="${S.an || ''}" inputmode="decimal"><select class="ubin ubs" data-uf="un">${units.map(u => `<option ${S.un === u ? 'selected' : ''}>${u}</option>`).join('')}</select></div>`;
const ubBind = S => { document.querySelectorAll('#tbx .ubin').forEach(x => { if (x._b) return; x._b = 1; x.addEventListener('input', () => { S[x.dataset.uf] = x.value; }); x.addEventListener('change', () => { S[x.dataset.uf] = x.value; }); x.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); tbAct('chk', 1); } }); }); };
const ubEqOk = (eq, a, b, op, R) => { const e = String(eq || '').replace(/[＋]/g, '+').replace(/[－−—–]/g, '-').replace(/[\s,，]/g, ''); const m = e.match(/^(\d+(?:\.\d+)?)([+\-])(\d+(?:\.\d+)?)(=?(\d+(?:\.\d+)?)?)$/);
  if (!m) return '算式寫法再看一下，例如「45－28」';
  if (Math.abs(+m[1] - a) > 1e-9 || Math.abs(+m[3] - b) > 1e-9) return '算式裡的數字要跟題目一樣';
  if (m[2] !== op) return `這題是${op === '+' ? '加' : '減'}法，算式的符號再看一下`;
  if (Math.abs((op === '+' ? +m[1] + +m[3] : +m[1] - +m[3]) - R) > 1e-9) return '算式的結果再算算看'; return true; };
const ubChk = (S, R, units, F) => { const an = parseFloat(String(S.an || '').replace(/[,，\s]/g, ''));
  if (!S.eq || !String(S.eq).trim()) return '先寫算式，再填答案';
  const er = ubEqOk(S.eq, F.a, F.b, F.op, R); if (er !== true) return er;
  if (S.an === '' || S.an == null || isNaN(an)) return '還沒填答案：操作完把答案和單位寫在下面';
  const good = Object.entries(units).some(([u, v]) => Math.abs(v - an) < 1e-9 && S.un === u);
  const anyU = Object.values(units).some(v => Math.abs(v - an) < 1e-9);
  if (anyU && !good) return '數字對了，但單位不對：換算後看看要用哪一個單位';
  if (!anyU) return `再讀一次${F.hint || '教具的讀數'}，答案好像不太對`;
  return `✔ 答對了！${F.eqs}`; };

/* ---------- ① 彩帶量尺（長度加減：首尾接起來／左端對齊量差） ---------- */
TOOLS.rlen = { n: '彩帶量尺', ic: '🎀', tip: '加法：把兩條彩帶「首尾接起來」，讀尺上右端的刻度。減法：兩條彩帶「左端對齊」，量長彩帶多出來的那段。先把彩帶的一端對準尺上的 0，讀完刻度自己寫算式和答案。',
  init(q) { const P = ubScan(q); const ok = ubHas2(P) && P.fam === 'len'; return { P: ok ? { a: ubV(P.a, 'len'), b: ubV(P.b, 'len'), op: P.op } : { a: 45, b: 28, op: '-' }, done: false, eq: '', an: '', un: '公分' }; },
  html(S) { const P = S.P, max = P.op === '+' ? P.a + P.b : Math.max(P.a, P.b), W = 620, k = W / Math.max(max, 1), x0 = 20;
    const band = (x, y, len, col, img) => `<rect x="${x}" y="${y}" width="${Math.max(6, len * k)}" height="16" rx="8" fill="${col}" stroke="#8a4a5a" stroke-width="1.5"/><image href="assets/tool/${img}" x="${x + len * k - 16}" y="${y - 15}" width="42" height="42"/>`;
    let g = `<svg viewBox="0 0 ${W + 90} 210" style="width:100%;max-width:680px;height:auto">`;
    if (P.op === '+') { const gap = S.done ? 0 : 26;
      g += band(x0, 60, P.a, '#f08aa8', 'ribbon-r.webp') + band(x0 + P.a * k + gap, 60, P.b, '#7ab5e8', 'ribbon-b.webp');
      g += `<text x="${x0 + P.a * k / 2}" y="52" font-size="13" text-anchor="middle" font-weight="900" fill="#c0406a">${P.a} 公分</text><text x="${x0 + P.a * k + gap + P.b * k / 2}" y="52" font-size="13" text-anchor="middle" font-weight="900" fill="#3a6ab0">${P.b} 公分</text>`;
      if (S.done) { const ex = x0 + (P.a + P.b) * k; g += `<path d="M${ex} 96v62" stroke="#e05a3a" stroke-width="2.5" stroke-dasharray="5 3"/><text x="${ex}" y="110" font-size="13" text-anchor="middle" font-weight="900" fill="#e05a3a">右端對到這裡</text>`; }
    } else { const hi = Math.max(P.a, P.b), lo = Math.min(P.a, P.b), aLong = P.a >= P.b;
      g += band(x0, 44, P.a, '#f08aa8', 'ribbon-r.webp') + `<text x="${x0 + P.a * k / 2}" y="38" font-size="13" text-anchor="middle" font-weight="900" fill="#c0406a">紅彩帶 ${P.a} 公分</text>`;
      g += band(x0, 92, P.b, '#7ab5e8', 'ribbon-b.webp') + `<text x="${x0 + P.b * k / 2}" y="88" font-size="13" text-anchor="middle" font-weight="900" fill="#3a6ab0">藍彩帶 ${P.b} 公分</text>`;
      if (S.done) { const dx = x0 + lo * k, ex = x0 + hi * k, y = aLong ? 44 : 92; g += `<rect x="${dx}" y="${y}" width="${(hi - lo) * k}" height="16" fill="#ffe9a8" fill-opacity=".55"/><path d="M${dx} 36v110M${ex} 36v110" stroke="#e05a3a" stroke-width="2" stroke-dasharray="5 3"/><text x="${(dx + ex) / 2}" y="146" font-size="13" text-anchor="middle" font-weight="900" fill="#e05a3a">多出的這段</text>`; }
    }
    g += TOOLS.cut._ruler({ P: { unit: '公分', askU: '公分' } }, 158, x0, k, max + Math.ceil(10 / k));
    g += `<text x="18" y="200" font-size="11" fill="#8a7a6a">先把彩帶一端對準尺上的 0，再讀另一端的刻度（公分）</text></svg>`;
    return `<div class="mxinfo">🎀 ${P.op === '+' ? `紅彩帶 ${P.a} 公分＋藍彩帶 ${P.b} 公分：首尾接起來，看右端對到哪一格` : `紅彩帶 ${P.a} 公分、藍彩帶 ${P.b} 公分：左端對齊，量量長彩帶多出來的一段`}（100 公分＝1 公尺）</div>${g}${S.done ? ubForm(S, ['公分', '公尺']) : `<div class="tbrow">${tbBtn('go', 0, P.op === '+' ? '🔗 首尾接起來' : '📏 左端對齊量一量')}</div>`}`; },
  read(S) { return S.done ? '看看尺上的刻度，把算式、答案和單位填在下面' : `先把彩帶${S.P.op === '+' ? '接起來' : '對齊'}`; },
  act(S, a) { if (a === 'go') { if (S.done) return false; S.done = true; return; } return false; },
  check(S) { if (!S.done) return `先按「${S.P.op === '+' ? '首尾接起來' : '左端對齊'}」操作教具，再寫算式和答案`; const R = S.P.op === '+' ? S.P.a + S.P.b : Math.abs(S.P.a - S.P.b); return ubChk(S, R, { '公分': R, '公尺': +(R / 100).toFixed(2) }, { a: S.P.a, b: S.P.b, op: S.P.op, hint: '尺上的刻度', eqs: `${S.P.a}${S.P.op === '+' ? '＋' : '－'}${S.P.b}＝${R} 公分` }); },
  after(S) { ubBind(S); } };

/* ---------- ② 量杯果汁壺（容積加減：倒進壺裡／從壺裡倒出） ---------- */
TOOLS.jugmix = { n: '量杯果汁壺', ic: '🧃', tip: '加法：把兩杯果汁都倒進壺裡，看水位到哪一格。減法：從壺裡倒出要的量，看剩下的水位。先確認量杯的單位（毫升），再看水面對到哪一格。1 公升＝1,000 毫升。',
  init(q) { const P = ubScan(q); const ok = ubHas2(P) && P.fam === 'vol'; const p = ok ? { a: ubV(P.a, 'vol'), b: ubV(P.b, 'vol'), op: P.op } : { a: 1000, b: 350, op: '-' }; return { P: p, cur: p.op === '+' ? 0 : p.a, prev: p.op === '+' ? 0 : p.a, step: 0, eq: '', an: '', un: '毫升' }; },
  _gauge(S, v, cap, col, lab) { const pct = x => Math.min(100, x / cap * 100), mk = cap / 5; let ms = ''; for (let x = mk; x <= cap + 1e-9; x += mk) ms += `<i style="bottom:${pct(x)}%"><b>${x >= 1000 && x % 1000 === 0 ? x / 1000 + 'L' : Math.round(x)}</b></i>`;
    return `<div class="mxglass ubgl">${mk > 0 ? `<div class="mxmarks">${ms}</div>` : ''}<div class="mxwater" style="--from:${pct(S.prev)}%;height:${pct(v)}%;background:${col}"></div></div><b class="ubl">${lab}</b>`; },
  html(S) { const P = S.P, tot = P.op === '+' ? P.a + P.b : P.a, cap = [250, 500, 750, 1000, 1250, 1500, 2000, 2500, 3000, 4000, 5000].find(c => c >= tot * 1.08) || tot * 1.2;
    const cupCap = Math.max(P.op === '+' ? Math.max(P.a, P.b) : P.b, 1);
    const cup = (v, col) => `<div class="mxbox sm"><div class="ubcupw"><img src="assets/tool/cup.webp" class="ubcup" alt="量杯"><div class="ubfill" style="height:${Math.min(92, v / cupCap * 92)}%;background:${col}"></div></div><b>${v} 毫升</b></div>`;
    const jug = `<div class="mxbox"><div class="ubjugw"><img src="assets/tool/jug.webp" class="ubjug" alt="果汁壺">${TOOLS.jugmix._gauge(S, S.cur, cap, 'rgba(247,170,200,.75)', '果汁壺水位')}</div></div>`;
    const mid = P.op === '+' ? `<div class="mxwbox">${cup(S.step >= 1 ? 0 : P.a, 'rgba(246,169,196,.85)')}${cup(S.step >= 2 ? 0 : P.b, 'rgba(124,196,240,.85)')}<div class="ubarr">➜</div>${jug}</div>` : `<div class="mxwbox">${jug}<div class="ubarr">➜</div>${cup(S.step ? P.b : 0, 'rgba(246,169,196,.85)')}</div>`;
    const btn = P.op === '+' ? (S.step === 0 ? `🫗 倒入第一杯 ${P.a} 毫升` : `🫗 倒入第二杯 ${P.b} 毫升`) : `🫗 倒出 ${P.b} 毫升`;
    return `<div class="mxinfo">🧃 ${P.op === '+' ? `兩杯果汁各 ${P.a} 毫升、${P.b} 毫升，都倒進壺裡，看水位` : `壺裡原有 ${P.a} 毫升，倒出 ${P.b} 毫升後還剩多少`}（1 公升＝1,000 毫升）</div>${mid}${S.step >= (P.op === '+' ? 2 : 1) ? ubForm(S, ['毫升', '公升']) : `<div class="tbrow">${tbBtn('pour', 0, btn)}</div>`}`; },
  read(S) { const need = S.P.op === '+' ? 2 : 1; return S.step >= need ? '看水位對到哪一格，把算式、答案和單位寫在下面' : '按按鈕把水倒一倒'; },
  act(S, a) { const P = S.P; if (a !== 'pour') return false; const need = P.op === '+' ? 2 : 1; if (S.step >= need) return false; S.prev = S.cur; S.cur = P.op === '+' ? S.cur + (S.step ? P.b : P.a) : Math.max(0, S.cur - P.b); S.step++; return; },
  check(S) { const P = S.P, need = P.op === '+' ? 2 : 1; if (S.step < need) return '先把水倒完，再看水位填算式和答案'; const R = P.op === '+' ? P.a + P.b : P.a - P.b; return ubChk(S, R, { '毫升': R, '公升': +(R / 1000).toFixed(3) }, { a: P.a, b: P.b, op: P.op, hint: '壺上的水位', eqs: `${P.a}${P.op === '+' ? '＋' : '－'}${P.b}＝${R} 毫升` }); },
  after(S) { ubBind(S); } };

/* ---------- ③ 立方積木分層板（體積加減：合併／移走，逐層數） ---------- */
TOOLS.vcube = { n: '積木分層板', ic: '🧊', tip: '加法：把兩堆積木合併，一層一層數出總共有幾顆。減法：從積木堆拿走要的數量，數剩下幾顆。每顆小積木是 1 立方公分；切換「分層看」，檢查底下有沒有被擋住的積木。',
  init(q) { const t = ((q && q.text) || '').replace(/<[^>]+>/g, ' '), ns = (t.match(/\d+(?:\.\d+)?/g) || []).map(Number).filter(v => v > 0 && v <= 80); let a = 12, b = 4, op = null;
    if (/合|併|疊|加上|再放|增加|共|＋|\+|總共/.test(t)) op = '+'; if (/拿走|移走|搬走|用掉|剩|－|-|還有/.test(t)) op = '-';
    if (/立方|積木|方塊|體積|顆|塊/.test(t) && ns.length >= 2) { a = ns[0]; b = ns[1]; }
    if (!op) op = '-'; return { P: { a, b, op }, pile: null, layer: false, taken: 0, eq: '', an: '', un: '立方公分' }; },
  _cubes(n, x0, col, st) { let g = ''; for (let i = 0; i < n; i++) { const r = Math.floor(i / 8), c = i % 8, x = x0 + c * 30, y = 168 - r * 30; g += `<rect x="${x}" y="${y}" width="26" height="26" rx="4" fill="${col}" stroke="${st}" stroke-width="1.5"/><path d="M${x} ${y}h26l-5-8h-26z" fill="#fff" fill-opacity=".4" stroke="${st}" stroke-width="1"/>`; } return g; },
  html(S) { const P = S.P, cur = S.pile == null ? P.a : S.pile;
    let g;
    if (S.layer) { const per = 10, L = Math.max(1, Math.ceil(cur / per)); g = `<svg viewBox="0 0 360 ${40 + L * 64}" style="width:100%;max-width:380px;height:auto">`;
      for (let l = 0; l < L; l++) { const c = Math.min(per, cur - l * per), y = 16 + l * 64; g += `<rect x="8" y="${y}" width="336" height="56" rx="8" fill="#fff8ec" stroke="#e0c89a"/><text x="18" y="${y + 20}" font-size="12" font-weight="900" fill="#8a6a4a">第 ${l + 1} 層・${c} 顆</text>`; for (let i = 0; i < c; i++) g += `<rect x="${18 + i * 32}" y="${y + 26}" width="24" height="24" rx="4" fill="#8fc8ee" stroke="#3a7ab0" stroke-width="1.5"/>`; }
      g += `<text x="16" y="${30 + L * 64}" font-size="12" font-weight="900" fill="#5a8a3a">共 ${L} 層・每顆 1 立方公分</text></svg>`; }
    else { g = `<svg viewBox="0 0 660 210" style="width:100%;max-width:660px;height:auto"><image href="assets/tool/cube.webp" x="500" y="10" width="150" height="150" opacity=".3"/>`;
      g += `<rect x="8" y="14" width="330" height="190" rx="10" fill="#fff8ec" stroke="#e0c89a"/><text x="18" y="38" font-size="13" font-weight="900" fill="#8a6a4a">積木堆${P.op === '+' && S.pile == null ? `（先放 ${P.a} 顆）` : ''}</text>${TOOLS.vcube._cubes(cur, 20, '#8fc8ee', '#3a7ab0')}`;
      if (P.op === '+' && S.pile == null) { g += `<rect x="360" y="14" width="130" height="190" rx="10" fill="#fdf2f8" stroke="#e8a8c8"/><text x="372" y="38" font-size="13" font-weight="900" fill="#c0406a">另一堆 ${P.b} 顆</text>`; for (let i = 0; i < P.b; i++) { const x = 372 + (i % 4) * 30, y = 166 - Math.floor(i / 4) * 30; g += `<rect x="${x}" y="${y}" width="26" height="26" rx="4" fill="#f6a9c4" stroke="#c0567a" stroke-width="1.5"/><path d="M${x} ${y}h26l-5-8h-26z" fill="#fff" fill-opacity=".4" stroke="#c0567a" stroke-width="1"/>`; } }
      else if (S.taken) g += `<rect x="360" y="14" width="130" height="64" rx="10" fill="#f4f4f4" stroke="#c9c9c9" stroke-dasharray="5 4"/><text x="372" y="40" font-size="12" font-weight="900" fill="#8a8a8a">拿走了 ${S.taken} 顆</text>`;
      g += `</svg>`; }
    const ctl = S.pile == null ? (P.op === '+' ? tbBtn('merge', 0, '🧱 把兩堆合起來') : tbBtn('take', 0, `🧱 拿走 ${P.b} 顆`)) : tbBtn('layer', 0, S.layer ? '📦 合起來看' : '🗂 分層看看', 'sm');
    return `<div class="mxinfo">🧊 ${P.op === '+' ? `一堆 ${P.a} 顆、另一堆 ${P.b} 顆，合起來一共多少立方公分` : `原有 ${P.a} 顆積木，拿走 ${P.b} 顆後體積是多少`}（每顆＝1 立方公分）</div>${g}<div class="tbrow">${ctl}</div>${S.pile != null ? ubForm(S, ['立方公分']) : ''}`; },
  read(S) { return S.pile == null ? '先操作積木' : S.layer ? '數一數每層幾顆' : '數數看有幾顆，擋住的可以切「分層看」'; },
  act(S, a) { const P = S.P; if (a === 'merge') { if (S.pile != null) return false; S.pile = P.a + P.b; return; } if (a === 'take') { if (S.pile != null) return false; S.pile = Math.max(0, P.a - P.b); S.taken = Math.min(P.b, P.a); return; } if (a === 'layer') { S.layer = !S.layer; return; } return false; },
  check(S) { const P = S.P; if (S.pile == null) return `先${P.op === '+' ? '把兩堆合起來' : '拿走積木'}再數`; const R = P.op === '+' ? P.a + P.b : P.a - P.b; return ubChk(S, R, { '立方公分': R }, { a: P.a, b: P.b, op: P.op, hint: '積木的顆數（可以分層數）', eqs: `${P.a}${P.op === '+' ? '＋' : '－'}${P.b}＝${R} 立方公分` }); },
  after(S) { ubBind(S); } };

/* ---------- ④ 單位直式計算板（時間 60／長度 100／容積・重量 1000；自己標進位借位） ---------- */
const UB_ROWS = ['c', 'o1', 'o2', 'an'];
TOOLS.uboard = { n: '單位直式板', ic: '🧮', tip: '把兩筆數量填進對應的單位欄，從小單位開始算。不夠減時按「借 1」，把借位後的數字寫進借位列；滿了要進位時把 1 標在進位列。方向鍵移動欄位、Enter 檢查。',
  init(q) { const P = ubScan(q); const ok = ubHas2(P); const d = ok ? P : { fam: 'time', a: [1, 45], b: [0, 35], op: '+' }; return { fam: d.fam, P: { a: d.a, b: d.b, op: d.op }, rows: { c: ['', ''], o1: ['', ''], o2: ['', ''], an: ['', ''] }, sel: [1, 0], bw: 0 }; },
  _cell(S, r, c) { const v = S.rows[r][c], on = UB_ROWS[S.sel[0]] === r && S.sel[1] === c; return `<button class="ubcell ${on ? 'on' : ''}" data-ta="cell" data-tv="${r}_${c}">${v === '' ? '・' : v}</button>`; },
  html(S) { const P = S.P, F = UB_FAM[S.fam], T = TOOLS.uboard;
    const row = (r, lab) => `<div class="ubrow"><i>${lab}</i>${T._cell(S, r, 0)}<em class="ubg"></em>${T._cell(S, r, 1)}</div>`;
    return `<div class="mxinfo">🧮 ${ubTxt(P.a, S.fam)} ${P.op === '+' ? '＋' : '－'} ${ubTxt(P.b, S.fam)}　<small>（${F.rel}）</small></div>
      <div class="ubgrid"><div class="ubrow ubhd"><i></i><em>${F.uB}</em><em class="ubg"></em><em>${F.uS}</em></div>
      ${row('c', P.op === '+' ? '進位' : '借位')}${row('o1', '')}<div class="ubrow"><i class="ubop">${P.op === '+' ? '＋' : '－'}</i>${T._cell(S, 'o2', 0)}<em class="ubg"></em>${T._cell(S, 'o2', 1)}</div><div class="ubline"></div>${row('an', '＝')}</div>
      <div class="tbrow">${tbBtn('bw', 0, `⇄ ${P.op === '+' ? '標進位' : '借 1'}`, S.bw ? 'on sm' : 'sm')}${S.bw ? `<span class="ubrel">${P.op === '+' ? `${F.uS}滿 ${F.base} 進 1 ${F.uB}` : F.bor}</span>` : ''}</div>
      <div class="ubpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(d => tbBtn('d', d, d, 'sm')).join('')}${tbBtn('bk', 0, '⌫', 'sm')}${tbBtn('cl', 0, '清', 'sm')}</div>
      <small class="ubtip">點格子或用方向鍵移動・填好後按 Enter 或 ✅ 確認</small>`; },
  read(S) { const F = UB_FAM[S.fam]; return `${F.uB}｜${F.uS} 直式板（${F.rel}）`; },
  act(S, a, v) {
    if (a === 'cell') { const p = String(v).split('_'); S.sel = [UB_ROWS.indexOf(p[0]), +p[1]]; return; }
    if (a === 'mv') { let [r, c] = [S.sel[0], S.sel[1]]; if (v === 'L') c = 0; else if (v === 'R') c = 1; else if (v === 'U') r = Math.max(0, r - 1); else if (v === 'D') r = Math.min(3, r + 1); S.sel = [r, c]; return; }
    const r = UB_ROWS[S.sel[0]];
    if (a === 'd') { const cur = S.rows[r][S.sel[1]]; if (String(cur).length >= 4) return false; S.rows[r][S.sel[1]] = String(cur) + String(v); return; }
    if (a === 'bk') { S.rows[r][S.sel[1]] = String(S.rows[r][S.sel[1]]).slice(0, -1); return; }
    if (a === 'cl') { S.rows[r][S.sel[1]] = ''; return; }
    if (a === 'bw') { S.bw = S.bw ? 0 : 1; return; } return false; },
  check(S) { const P = S.P, F = UB_FAM[S.fam], g = r => S.rows[r].map(x => x === '' ? 0 : +x);
    const R0 = ubV(P.a, S.fam) + (P.op === '+' ? ubV(P.b, S.fam) : -ubV(P.b, S.fam));
    if (R0 < 0) return '題目的數量好像放反了，大的要放上面';
    const n1 = g('o1'), n2 = g('o2'), c = g('c'), an = g('an'), exA = P.a, exB = P.b;
    if (n1[0] !== exA[0] || n1[1] !== exA[1]) return `第一行要和題目一樣：${ubTxt(exA, S.fam)}，再看看${n1[0] !== exA[0] ? F.uB : F.uS}欄`;
    if (n2[0] !== exB[0] || n2[1] !== exB[1]) return `第二行要和題目一樣：${ubTxt(exB, S.fam)}，再看看${n2[0] !== exB[0] ? F.uB : F.uS}欄`;
    const exR = [Math.floor(R0 / F.base), R0 % F.base];
    if (P.op === '-' && exA[1] < exB[1]) { if (!S.bw) return `${F.uS}欄 ${exA[1]} 不夠減 ${exB[1]}：先按「借 1」，再填借位列`;
      if (c[1] !== exA[1] + F.base) return `借 1 後 ${F.uS}欄變成 ${exA[1]}＋${F.base}，借位列的${F.uS}欄再寫寫看`;
      if (c[0] !== exA[0] - 1) return `借走 1 ${F.uB}後，${F.uB}欄還剩多少？看借位列`; }
    if (P.op === '+' && exA[1] + exB[1] >= F.base) { if (!S.bw) return `${F.uS}欄加起來滿 ${F.base} 了：先按「標進位」`;
      if (c[0] !== 1) return `滿 ${F.base} 要進 1 到${F.uB}欄，進位列的${F.uB}欄寫 1`; }
    if (an[0] !== exR[0] || an[1] !== exR[1]) return `答案再看${an[0] !== exR[0] ? F.uB : F.uS}欄${P.op === '+' ? '，有沒有記得進位' : '，有沒有記得借位'}？`;
    return `✔ 答對了！${ubTxt(P.a, S.fam)} ${P.op === '+' ? '＋' : '－'} ${ubTxt(P.b, S.fam)} ＝ ${ubTxt(exR, S.fam)}`; },
  after() { if (document._ubk) return; document._ubk = 1; document.addEventListener('keydown', e => {
    const inMx = typeof MX !== 'undefined' && MX.k === 'uboard' && document.getElementById('mxroot');
    if (!inMx && TB.k !== 'uboard') return;
    const tg = e.target; if (tg && /INPUT|TEXTAREA|SELECT/.test(tg.tagName)) return;
    const mv = { ArrowLeft: 'L', ArrowRight: 'R', ArrowUp: 'U', ArrowDown: 'D' }[e.key];
    if (!mv && !/^[0-9]$/.test(e.key) && !['Backspace', 'Delete', 'Enter'].includes(e.key)) return;
    e.preventDefault();
    const go = () => { if (mv) tbAct('mv', mv); else if (/^[0-9]$/.test(e.key)) tbAct('d', +e.key); else if (e.key === 'Backspace') tbAct('bk', 0); else if (e.key === 'Delete') tbAct('cl', 0); else tbAct('chk', 1); };
    if (inMx) mxRun(go); else go(); }); } };

/* ---------- 註冊：圖示／分類／年級／暫存匯入／推薦 ---------- */
Object.assign(TB_IC, {
  rlen: '<rect x="4" y="32" width="40" height="10" rx="2" fill="#fff3c4" stroke="#c9a020"/><path d="M8 32v4M16 32v3M24 32v4M32 32v3M40 32v4" stroke="#7a5a20"/><rect x="4" y="14" width="20" height="8" rx="4" fill="#f08aa8"/><rect x="22" y="14" width="16" height="8" rx="4" fill="#7ab5e8"/>',
  jugmix: '<path d="M10 10h24l-3 30H13z" fill="#fff" stroke="#6a8ec8" stroke-width="2"/><path d="M12.5 22h19l-1.5 16H14z" fill="#f7b8d0"/><path d="M30 16h4M30 22h4M30 28h4" stroke="#6a8ec8"/><path d="M36 8l5 8" stroke="#3a7ab0" stroke-width="2.5"/>',
  vcube: '<rect x="8" y="24" width="14" height="14" rx="2" fill="#8fc8ee" stroke="#3a7ab0" stroke-width="1.8"/><rect x="26" y="24" width="14" height="14" rx="2" fill="#8fc8ee" stroke="#3a7ab0" stroke-width="1.8"/><rect x="17" y="10" width="14" height="14" rx="2" fill="#f6a9c4" stroke="#c0567a" stroke-width="1.8"/>',
  uboard: '<rect x="6" y="6" width="36" height="36" rx="6" fill="#eaf3ff" stroke="#6a8ec8" stroke-width="2"/><path d="M24 10v32" stroke="#6a8ec8" stroke-width="1.5"/><text x="15" y="20" font-size="9" text-anchor="middle" font-weight="900" fill="#3a5a90">時</text><text x="33" y="20" font-size="9" text-anchor="middle" font-weight="900" fill="#3a5a90">分</text><path d="M12 28h24" stroke="#e06a8a" stroke-width="2.5"/><text x="15" y="38" font-size="10" text-anchor="middle" font-weight="900" fill="#c0406a">1</text><text x="33" y="38" font-size="10" text-anchor="middle" font-weight="900" fill="#c0406a">20</text>' });
Object.assign(TB_CAT, { rlen: 'meas', jugmix: 'meas', uboard: 'meas', vcube: 'solid' });
Object.assign(TB_REL, { rlen: ['uboard', 'ruler', 'cut'], jugmix: ['uboard', 'cup', 'water'], vcube: ['cube', 'uboard'], uboard: ['rlen', 'jugmix', 'tcalc', 'clock'] });
Object.assign(MD_IO, { rlen: { acc: ['int', 'dec'], add: (S, v) => { S.an = String(v.n); } }, jugmix: { acc: ['int', 'dec'], add: (S, v) => { S.an = String(v.n); } }, vcube: { acc: ['int', 'dec'], add: (S, v) => { S.an = String(v.n); } }, uboard: { acc: ['int', 'dec'], add: (S, v) => { S.rows.an[1] = String(v.n); } } });
LV_OF.A.push('rlen', 'jugmix', 'vcube'); LV_OF.B.push('uboard');
MX_SCENE.push('rlen', 'jugmix', 'vcube');
{ const add = (gs, ks) => gs.forEach(g => { if (TB_GRADE[g]) ks.forEach(k => { if (!TB_GRADE[g].includes(k)) TB_GRADE[g].push(k); }); }); add([2, 3, 4], ['rlen', 'jugmix']); add([3, 4, 5], ['vcube']); add([2, 3, 4, 5, 6], ['uboard']); }
TB_UNIT.unshift([/時間|時刻|時與分|秒|幾點/, [2, 3, 4], ['uboard', 'tcalc', 'clock']], [/長度|公分|公尺|毫米|公里/, [2, 3, 4], ['rlen', 'uboard', 'ruler', 'cut']], [/容量|容積|公升|毫升/, [2, 3, 4], ['jugmix', 'uboard', 'cup', 'water']], [/體積|立方/, [3, 4, 5], ['vcube', 'cube', 'uboard']]);
/* 題目含兩個同單位量的加減 → 主要玩法改用具象教具，直式板當輔助 */
{ const MT3 = mdTiers; mdTiers = function (q, A, list, sug) { const T = MT3(q, A, list, sug); try { if (!q || !T || q.pic || q.tool) return T; const P = ubScan(q); if (!ubHas2(P)) return T; const t = (q.text || '').replace(/<[^>]+>/g, ' '); const L = list || tbAllowed(), has = k => TOOLS[k] && (L.includes(k) || MD_TOOLS.includes(k)); T.A = T.A || [];
    if (/[×÷]|平均|剪成|鋸成|切成|分裝|裝成|可以(剪|切|分|裝)|幾(段|杯|瓶|份|組)|每.{0,3}一(段|杯|瓶|份)/.test(t)) return T;
    const main = { len: 'rlen', vol: 'jugmix', wt: 'balance' }[P.fam], gen = ['vboard', 'mdcalc', 'nline', 'jline', 'scene', 'tape', 'simplify', 'scratch', 'obj', 'addfac', 'base10'], adds = [], put = k => { if (k && has(k) && T.S !== k && !T.A.includes(k) && !adds.includes(k)) adds.push(k); };
    if (main) { if (has(main) && (!T.S || gen.includes(T.S))) { if (T.S && !adds.includes(T.S)) T.A.unshift(T.S); T.S = main; } put('uboard'); }
    else { put('uboard'); put('tcalc'); put('clock'); }
    T.A = adds.concat(T.A.filter(k => k && !adds.includes(k) && k !== T.S)).filter((x, i, a) => a.indexOf(x) === i).slice(0, 3); } catch (e) { } return T; }; }
/* 體積題（幾顆積木／立方公分）→ 積木分層板 */
{ const MT4 = mdTiers; mdTiers = function (q, A, list, sug) { const T = MT4(q, A, list, sug); try { if (!q || !T || q.pic || q.tool) return T; const t = (q.text || '').replace(/<[^>]+>/g, ' '); const L = list || tbAllowed(); T.A = T.A || [];
    if (/立方公分|體積|積木|方塊/.test(t) && /幾顆|幾塊|拿走|合|併|剩|多少/.test(t) && !/[×÷]|排成|切成|平均|長\s*\d|寬\s*\d|高\s*\d/.test(t) && (L.includes('vcube') || MD_TOOLS.includes('vcube')) && (!T.S || ['obj', 'vboard', 'mdcalc', 'scene', 'tape', 'scratch', 'cube'].includes(T.S))) { if (T.S && T.S !== 'vcube') T.A.unshift(T.S); T.S = 'vcube'; T.A = T.A.filter(Boolean).filter((x, i) => T.A.indexOf(x) === i).slice(0, 3); } } catch (e) { } return T; }; }
/* 挑戰任務（單元挑戰／單元認證／總挑戰＝BANK_BY.chal）：只留加減乘除相關的計算板，其餘操作型教具不出現 */
const TB_CHAL_TOOLS = ['vboard', 'uboard', 'tcalc', 'fcalc', 'mdcalc', 'sdiv', 'dec', 'simplify', 'scratch'];
const tbChalOnly = () => typeof CUR !== 'undefined' && CUR && !!(BANK_BY[CUR.id] || {}).chal;
{ const AL2 = tbAllowed; tbAllowed = function () { const L = AL2(); return tbChalOnly() ? L.filter(k => TB_CHAL_TOOLS.includes(k)) : L; };
  const MP2 = mxPick; mxPick = function (q, A) { const k = MP2(q, A); return tbChalOnly() && !TB_CHAL_TOOLS.includes(k) ? null : k; };
  const TS2 = tbSuggest; tbSuggest = function (q, A, list) { const k = TS2(q, A, list); return tbChalOnly() && !TB_CHAL_TOOLS.includes(k) ? null : k; }; }

window.TOOLS_READY = true;
