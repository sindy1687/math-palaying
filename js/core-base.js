'use strict';
/* 模組載入器：loadMod('名稱') 會載入 js/名稱.js，同一個模組只載一次 */
const MOD_VER = '202611252307', MODS = {};
function loadMod(name) { if (MODS[name]) return MODS[name]; return MODS[name] = new Promise((ok, bad) => { const s = document.createElement('script'); s.src = 'js/' + name + '.js?v=' + MOD_VER; s.onload = ok; s.onerror = () => { delete MODS[name]; bad(new Error('載入失敗：' + name)); }; document.head.appendChild(s); }); }
/* ================= 物件圖示（使用者提供的圖片，切成 10×10 圖集） ================= */
const ICON_SHEET = 'assets/img/c75aca8d0fdc.webp';
const ICON_ROWS = 20;
const ICON_MAP = {"🍎": [0, 0], "🍌": [0, 1], "🍊": [0, 2], "🍇": [0, 3], "🍓": [0, 4], "🍉": [0, 5], "🥝": [0, 6], "🍍": [0, 7], "🍒": [0, 8], "🍑": [0, 9], "🥕": [1, 0], "🥦": [1, 1], "🌽": [1, 2], "🍅": [1, 3], "🎃": [1, 4], "🍄": [1, 5], "🥔": [1, 6], "🧅": [1, 7], "🧄": [1, 8], "🌶️": [1, 9], "🌶": [1, 9], "🥬": [2, 0], "🥒": [2, 1], "🍆": [2, 2], "🫑": [2, 5], "🥩": [3, 0], "🍗": [3, 1], "🐟": [3, 2], "🦐": [3, 3], "🦑": [17, 6], "🦀": [17, 7], "🥚": [3, 6], "🍳": [3, 7], "🧀": [3, 8], "🍚": [4, 0], "🍜": [4, 1], "🥣": [4, 2], "🥪": [4, 3], "🍔": [4, 4], "🍕": [4, 5], "🍰": [11, 0], "🍩": [11, 3], "🍮": [11, 4], "🧋": [4, 9], "🥛": [5, 1], "🧃": [5, 2], "🥫": [5, 3], "🥤": [5, 3], "☕": [5, 4], "🍵": [5, 5], "🏮": [5, 6], "⛺": [5, 8], "🎒": [5, 9], "📕": [6, 0], "📚": [6, 0], "📖": [6, 0], "📒": [10, 3], "✏️": [10, 0], "✏": [10, 0], "🖍️": [10, 7], "🖍": [10, 7], "📏": [10, 1], "✂️": [10, 2], "✂": [10, 2], "📎": [10, 5], "🔍": [7, 0], "🔑": [7, 1], "🔒": [7, 2], "🪙": [7, 4], "💎": [7, 5], "🧭": [7, 8], "🔭": [7, 9], "🗡️": [8, 0], "🛡️": [8, 1], "🏹": [8, 2], "🪄": [8, 3], "👑": [8, 5], "🥾": [8, 7], "❤️": [9, 0], "⭐": [9, 1], "⚡": [9, 2], "🌱": [9, 4], "🍀": [9, 5], "❄️": [9, 6], "💧": [9, 7], "🔥": [9, 8], "📌": [10, 4], "🧮": [10, 6], "🎨": [10, 8], "📝": [10, 9], "🧁": [11, 1], "🍪": [11, 2], "🥐": [11, 5], "🥧": [11, 6], "🍦": [11, 7], "🍨": [11, 8], "🧒": [11, 9], "👧": [12, 0], "👦": [12, 1], "🪑": [12, 2], "🛏️": [12, 3], "🛏": [12, 3], "🪴": [12, 4], "🧺": [12, 5], "🐿️": [13, 0], "🐿": [13, 0], "🦁": [13, 1], "🦔": [13, 2], "🐯": [13, 3], "🐘": [13, 4], "🦒": [13, 5], "🦓": [13, 6], "🐄": [13, 7], "🐮": [13, 7], "🐷": [13, 8], "🐖": [13, 8], "🐑": [13, 9], "🐰": [14, 0], "🐇": [14, 0], "🦊": [14, 1], "🐺": [14, 2], "🦝": [14, 3], "🐻": [14, 4], "🐼": [14, 5], "🐨": [14, 6], "🦥": [14, 7], "🐵": [14, 8], "🐒": [14, 8], "🦍": [14, 9], "🦌": [15, 0], "🦦": [15, 1], "🦫": [15, 2], "🦘": [15, 3], "🦉": [15, 4], "🦅": [15, 5], "🦜": [15, 6], "🐦": [15, 7], "🦩": [15, 8], "🐧": [15, 9], "🦚": [16, 0], "🦃": [16, 1], "🐔": [16, 2], "🐓": [16, 3], "🐥": [16, 4], "🐤": [16, 4], "🦆": [16, 5], "🦢": [16, 6], "🐢": [16, 7], "🐊": [16, 8], "🐍": [16, 9], "🦎": [17, 0], "🐸": [17, 1], "🦈": [17, 2], "🐬": [17, 3], "🐋": [17, 4], "🐙": [17, 5], "🐠": [17, 8], "🦋": [17, 9], "🐞": [18, 0], "🐝": [18, 1], "🐜": [18, 2], "🐌": [18, 3], "🐫": [18, 4], "🐪": [18, 4], "🐐": [18, 5], "🐴": [18, 6], "🐎": [18, 6], "🫏": [18, 7], "🐃": [18, 8], "🐳": [18, 9], "🐚": [19, 0], "🐆": [19, 1], "🐶": [19, 2], "🐕": [19, 3], "🐱": [19, 4], "🐈": [19, 5], "🐹": [19, 6], "🪼": [19, 7]};
const ICON_RE = new RegExp('(' + Object.keys(ICON_MAP).sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\uFE0F?', 'gu');
try { document.documentElement.style.setProperty('--sheet', `url(${new URL(ICON_SHEET, document.baseURI).href})`); document.documentElement.style.setProperty('--icrows', ICON_ROWS); const d = document.createElement('div'); d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; d.innerHTML = `<svg width="0" height="0"><defs><image id="icsheet" href="${ICON_SHEET}" width="960" height="${ICON_ROWS * 96}"/></defs></svg>`; (document.body || document.documentElement).appendChild(d); } catch (e) {}
const icTag = e => { const p = ICON_MAP[e] || ICON_MAP[e.replace('\uFE0F', '')]; return p ? `<i class="ic" style="--r:${p[0]};--c:${p[1]}"></i>` : e; };
/* 把 HTML 字串裡的表情符號換成圖示（SVG 裡面的不換） */
function icz(html) {
  if (!html) return html; let inSvg = 0;
  return String(html).split(/(<[^>]+>)/).map(seg => {
    if (seg[0] === '<') { if (/^<svg\b/i.test(seg)) inSvg++; else if (/^<\/svg/i.test(seg)) inSvg = Math.max(0, inSvg - 1); return seg; }
    return inSvg ? seg : seg.replace(ICON_RE, m => icTag(m));
  }).join('');
}
/* SVG 裡放圖示 */
function icSVG(e, x, y, size, ex = '') { const p = ICON_MAP[e] || ICON_MAP[(e || '').replace('\uFE0F', '')]; if (!p) return `<text x="${x}" y="${y + size * 0.4}" font-size="${size * 0.8}" text-anchor="middle">${e}</text>`;
  return `<svg x="${x - size / 2}" y="${y - size / 2}" width="${size}" height="${size}" viewBox="${p[1] * 96} ${p[0] * 96} 96 96" overflow="hidden" pointer-events="none" ${ex}><use href="#icsheet"/></svg>`; }
/* 畫面上新出現的文字自動把表情符號換成圖示（SVG、輸入框不換） */
function icNode(root) {
  if (!root || !window.NodeFilter) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => (n.parentElement && !n.parentElement.closest('svg,input,textarea,script,style,.noic') && ICON_RE.test(n.nodeValue)) ? (ICON_RE.lastIndex = 0, NodeFilter.FILTER_ACCEPT) : (ICON_RE.lastIndex = 0, NodeFilter.FILTER_REJECT) });
  const list = []; while (w.nextNode()) list.push(w.currentNode);
  list.forEach(t => { const span = document.createElement('template'); span.innerHTML = t.nodeValue.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])).replace(ICON_RE, m => icTag(m)); t.replaceWith(span.content); });
}
try {
  new MutationObserver(ms => ms.forEach(m => { if (m.type === 'characterData') icNode(m.target.parentNode); else m.addedNodes.forEach(n => n.nodeType === 3 ? icNode(n.parentNode) : n.nodeType === 1 && icNode(n)); })).observe(document.body, { childList: true, subtree: true, characterData: true });
  window.addEventListener('DOMContentLoaded', () => icNode(document.body)); setTimeout(() => icNode(document.body), 0);
} catch (e) {}

/* ================= 角色圖（使用者提供：小兔、小貓、刺蝟和各種表情、動物、徽章） ================= */
const CH_SHEET = 'assets/img/863887b487eb.webp';
const CH_ROWS = 4;
const CH_MAP = {"bunny": [0, 0], "cat": [0, 1], "hedgehog": [0, 2], "bunny:wave": [0, 3], "bunny:yay1": [0, 4], "bunny:yay2": [0, 5], "bunny:yay3": [0, 6], "bunny:yay4": [0, 7], "bunny:think": [0, 8], "bunny:sad": [0, 9], "bunny:study": [1, 0], "bunny:party": [1, 1], "cat:wave": [1, 2], "cat:yay1": [1, 3], "cat:yay2": [1, 4], "cat:yay3": [1, 5], "cat:yay4": [1, 6], "cat:think": [1, 7], "cat:sad": [1, 8], "cat:study": [1, 9], "cat:party": [2, 0], "hedgehog:wave": [2, 1], "hedgehog:yay1": [2, 2], "hedgehog:yay2": [2, 3], "hedgehog:yay3": [2, 4], "hedgehog:yay4": [2, 5], "hedgehog:think": [2, 6], "hedgehog:sad": [2, 7], "hedgehog:study": [2, 8], "hedgehog:party": [2, 9], "bear": [3, 0], "fox": [3, 1], "squirrel": [3, 2], "owl": [3, 3], "duck": [3, 4], "honey": [3, 5], "pinkbun": [3, 6], "medal:bunny": [3, 7], "medal:hedgehog": [3, 8], "medal:cat": [3, 9]};
try { const d = document.createElement('div'); d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; d.innerHTML = `<svg width="0" height="0"><defs><image id="chsheet" href="${CH_SHEET}" width="1920" height="${CH_ROWS * 192}"/></defs></svg>`; (document.body || document.documentElement).appendChild(d); } catch (e) {}
const MOODS = { yay: ['yay1', 'yay2', 'yay3', 'yay4'] };
function chKey(kind, mood) {
  if (!CH_MAP[kind]) return null; if (!mood) return kind;
  const list = MOODS[mood] || [mood], ok = list.filter(m => CH_MAP[kind + ':' + m]);
  return ok.length ? kind + ':' + ok[Math.floor(Math.random() * ok.length)] : kind;
}
const chVB = key => { const p = CH_MAP[key]; return `${p[1] * 192} ${p[0] * 192} 192 192`; };
/* 換表情：場景裡所有這個角色的圖一起換，過一下再換回來 */
let moodT = null;
function setMood(kind, mood, ms = 1800) {
  if (typeof IMGCH !== 'undefined' && IMGCH[kind]) { clearTimeout(moodT); const M = IMGCH[kind], sw = m => { const L = M[m] || M.d, k = 'ch_' + kind + L[Math.floor(Math.random() * L.length)]; document.querySelectorAll(`#screen svg.imgch[data-k="${kind}"]`).forEach(el => { el.setAttribute('viewBox', `0 0 ${SC_DIM[k].join(' ')}`); el.firstElementChild.setAttribute('href', '#sc-' + k); }); };
    sw(mood); if (ms) moodT = setTimeout(() => sw('d'), ms); return; }
  if (!CH_MAP[kind]) return; clearTimeout(moodT);
  document.querySelectorAll(`#screen svg.chimg[data-k="${kind}"]`).forEach(el => el.setAttribute('viewBox', chVB(chKey(kind, mood))));
  if (ms) moodT = setTimeout(() => document.querySelectorAll(`#screen svg.chimg[data-k="${kind}"]`).forEach(el => el.setAttribute('viewBox', chVB(kind))), ms);
}
function medalSVG(kind, size = 120) { const k = CH_MAP['medal:' + kind] ? 'medal:' + kind : 'medal:' + ['bunny', 'hedgehog', 'cat'][(kind || '').length % 3];
  return `<svg class="medal" viewBox="${chVB(k)}" width="${size}" height="${size}"><use href="#chsheet"/></svg>`; }

/* 獎章圖（使用者提供：動物、花朵、職業獎章） */
const MEDAL_SHEET = 'assets/img/5e447937543c.webp', MEDAL_N = 36;
try { const d = document.createElement('div'); d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; d.innerHTML = `<svg width="0" height="0"><defs><image id="mdsheet" href="${MEDAL_SHEET}" width="1920" height="${Math.ceil(MEDAL_N / 10) * 192}"/></defs></svg>`; (document.body || document.documentElement).appendChild(d); } catch (e) {}
function medalFor(id, size = 110) { let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const i = h % MEDAL_N;
  return `<svg class="medal" viewBox="${(i % 10) * 192} ${Math.floor(i / 10) * 192} 192 192" width="${size}" height="${size}"><use href="#mdsheet"/></svg>`; }

/* ================= 4-1-1 / 4-1-2 題目邏輯（純邏輯，可單獨測試） ================= */
const PLACE_ALL = ['個', '十', '百', '千', '萬', '十萬', '百萬', '千萬', '億', '十億', '百億', '千億', '兆', '十兆', '百兆', '千兆'];
const DIGZH = '零一二三四五六七八九';
const urnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const upick = a => a[Math.floor(Math.random() * a.length)];
function ushuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* 依課本讀法：四位一讀、中間連續的 0 只讀一次、後面的 0 不讀、開頭的「一十」讀「十」 */
function readNum(n) {
  if (n === 0) return '零';
  const s = String(n), groups = [];
  for (let i = s.length; i > 0; i -= 4) groups.unshift(s.slice(Math.max(0, i - 4), i));
  const U = ['', '萬', '億', '兆'], PU = ['千', '百', '十', ''];
  let out = '', needZero = false;
  groups.forEach((gs, gi) => {
    const unit = U[groups.length - 1 - gi], first = gi === 0;
    if (parseInt(gs, 10) === 0) { needZero = true; return; }
    const g = gs.padStart(4, '0');
    if (!first && (needZero || g[0] === '0')) out += '零';
    needZero = false;
    let txt = '', zero = false, started = false;
    for (let j = 0; j < 4; j++) {
      const d = +g[j];
      if (d === 0) { if (started) zero = true; continue; }
      if (zero) { txt += '零'; zero = false; }
      let ch = DIGZH[d];
      if (d === 2 && (j === 0 || j === 1)) ch = '兩';
      if (d === 2 && j === 3 && first && !started && unit) ch = '兩';
      if (d === 1 && j === 2 && first && !started) ch = '';
      txt += ch + PU[j]; started = true;
    }
    out += txt + unit;
  });
  return out;
}

/* 讀法選擇題的干擾選項：移動 0 的位置、多一個或少一個 0 */
function readDistractors(n, k = 3) {
  const s = String(n), cand = new Set();
  for (let i = 0; i < s.length - 1; i++) {
    if ((s[i] === '0') !== (s[i + 1] === '0')) { const t = s.slice(0, i) + s[i + 1] + s[i] + s.slice(i + 2); if (t[0] !== '0') cand.add(t); }
  }
  for (let i = 1; i < s.length; i++) if (s[i] === '0') { cand.add(s.slice(0, i) + s.slice(i + 1) + '0'); cand.add(s.slice(0, i) + s.slice(i + 1)); }
  for (let i = 1; i < s.length; i++) { const t = s.slice(0, i) + '0' + s.slice(i); cand.add(t.slice(0, s.length)); cand.add(t); }
  const target = readNum(n);
  const outs = [];
  ushuffle([...cand]).forEach(t => {
    const v = parseInt(t, 10);
    if (!v || v === n) return;
    const r = readNum(v);
    if (r !== target && !outs.some(o => o.r === r) && outs.length < k) outs.push({ v, r });
  });
  while (outs.length < k) {
    const v = urnd(Math.pow(10, s.length - 1), Math.pow(10, s.length) - 1), r = readNum(v);
    if (r !== target && !outs.some(o => o.r === r)) outs.push({ v, r });
  }
  return outs;
}
function choiceQ(text, correct, wrongs, extra) {
  const opts = ushuffle([correct, ...wrongs]);
  return Object.assign({ kind: 'choice', text, options: opts, answer: opts.indexOf(correct) }, extra || {});
}
/* 產生一個「中間有 0」的數，讀法練習用 */
function zeroyNum(len) {
  let s;
  do {
    s = String(urnd(1, 9));
    for (let i = 1; i < len; i++) s += Math.random() < 0.45 ? '0' : String(urnd(1, 9));
  } while (!/0/.test(s.slice(1)) || /^.0+$/.test(s));
  return parseInt(s, 10);
}
function digitAt(n, p) { return Math.floor(n / Math.pow(10, p)) % 10; }

/* ---------- 第一關：一億以內的數 ---------- */
function genPlace() {
  const qs = [];
  // 1. 合成
  {
    const top = urnd(4, 5); // 萬位或十萬位開頭
    const places = [top];
    const others = ushuffle([0, 1, 2, 3, top === 5 ? 4 : 0].filter((v, i, a) => v < top && a.indexOf(v) === i)).slice(0, urnd(2, 3));
    places.push(...others);
    places.sort((a, b) => b - a);
    let n = 0; const parts = [];
    places.forEach(p => { const d = urnd(1, 9); n += d * Math.pow(10, p); parts.push(`${d} 個${p === 0 ? '一' : PLACE_ALL[p]}`); });
    qs.push({ kind: 'num', text: `${parts.join('、')}合起來是多少？`, answer: n, after: { n, hi: places },
      explain: `把每個數字放到定位板對應的位置，沒有的位置補 0 → <b>${n}</b>` });
  }
  // 2. 某一位的數字
  {
    const n = urnd(10000000, 99999999), p = urnd(4, 7);
    qs.push({ kind: 'num', text: `臺灣某年的人口數是 <b>${n}</b> 人。<br>${PLACE_ALL[p]}位的數字是多少？`, answer: digitAt(n, p), before: { n, hi: [] }, after: { n, hi: [p] },
      explain: `從個位往左數：個、十、百、千、萬、十萬、百萬、千萬。${PLACE_ALL[p]}位是 <b>${digitAt(n, p)}</b>` });
  }
  // 3. 數字代表多少
  {
    let n, p, d;
    do { n = urnd(10000000, 99999999); p = urnd(2, 7); d = digitAt(n, p); } while (d === 0 || String(n).split('').filter(c => +c === d).length !== 1);
    const v = d * Math.pow(10, p);
    qs.push({ kind: 'num', text: `<b>${n}</b> 中的數字「${d}」代表多少？`, answer: v, before: { n, hi: [] }, after: { n, hi: [p] },
      explain: `「${d}」在${PLACE_ALL[p]}位，代表 ${d} 個${PLACE_ALL[p]}，也就是 <b>${v}</b>` });
  }
  // 4. 讀作（選擇）
  {
    const n = zeroyNum(urnd(6, 8));
    const ws = readDistractors(n).map(o => o.r);
    qs.push(choiceQ(`<b>${n}</b> 要怎麼讀？`, readNum(n), ws, { before: { n, hi: [] }, after: { n, hi: [] },
      explain: `四位一讀：中間連續的 0 只讀一次「零」，後面的 0 不用讀 → <b>${readNum(n)}</b>` }));
  }
  // 5. 記作
  {
    const n = zeroyNum(urnd(7, 8));
    qs.push({ kind: 'num', text: `「<b>${readNum(n)}</b>」要怎麼寫成數字？`, answer: n, after: { n, hi: [] },
      explain: `先寫萬以上的部分，再寫後面四位，沒有的位置要補 0 → <b>${n}</b>` });
  }
  // 6. 幾位數
  {
    const yi = Math.random() < 0.25;
    const n = yi ? 100000000 : urnd(Math.pow(10, urnd(4, 7)), 99999999);
    const L = String(n).length;
    qs.push({ kind: 'num', text: yi ? '「一億」是幾位數？' : `<b>${n}</b> 是幾位數？`, answer: L, unit: '位數', after: yi ? null : { n, hi: [L - 1] },
      explain: yi ? '一億 = 100000000，有 9 個數字，是 <b>9</b> 位數' : `數一數有幾個數字：共 ${L} 個，最高位是${PLACE_ALL[L - 1]}位，所以是 <b>${L}</b> 位數` });
  }
  // 7. 幾個
  {
    const b = urnd(1, 4), a = urnd(b + 1, Math.min(b + 3, 7));
    const A = Math.pow(10, a), B = Math.pow(10, b), ans = A / B;
    const fmt = Math.random() < 0.5;
    qs.push({ kind: 'num', text: fmt ? `<b>${A}</b> 是由幾個 <b>${B}</b> 組成的？` : `「${readNum(A)}」是幾個「${readNum(B)}」？`, answer: ans, unit: '個',
      explain: `${readNum(A)}比${readNum(B)}多了 ${a - b} 個 0，所以是 <b>${ans}</b> 個` });
  }
  // 8. 照順序
  {
    const step = upick([1000, 10000, 100000, 1000000]);
    const start = urnd(1, 89) * step + (step >= 100000 ? 0 : urnd(0, 9) * step * 10);
    const seq = [0, 1, 2, 3, 4].map(i => start + i * step), miss = urnd(2, 3);
    const shown = seq.map((v, i) => i === miss ? '（ ? ）' : v).join(' → ');
    qs.push({ kind: 'num', text: `依照順序，（ ? ）要填多少？<br><b style="font-size:18px">${shown}</b>`, answer: seq[miss], after: { n: seq[miss], hi: [Math.round(Math.log10(step))] },
      explain: `每次多 ${step}（1 個${PLACE_ALL[Math.round(Math.log10(step))]}），所以是 <b>${seq[miss]}</b>` });
  }
  return qs;
}

/* ---------- 第二關：大數（億、兆） ---------- */
function genBig() {
  const qs = [];
  // 1. 讀作（億）
  {
    const n = zeroyNum(urnd(9, 10));
    qs.push(choiceQ(`<b>${n}</b> 要怎麼讀？`, readNum(n), readDistractors(n).map(o => o.r), { before: { n, hi: [] }, after: { n, hi: [] },
      explain: `從個位往左每四位一區：個、萬、億。→ <b>${readNum(n)}</b>` }));
  }
  // 2. 記作
  {
    const n = zeroyNum(urnd(9, 11));
    qs.push({ kind: 'num', text: `「<b>${readNum(n)}</b>」要怎麼寫成數字？`, answer: n, after: { n, hi: [] },
      explain: `億的部分、萬的部分、後面四位，各寫四位，沒有的補 0 → <b>${n}</b>` });
  }
  // 3. 倍數
  {
    const opts = [];
    const bases = [7, 8, 9, 10];
    const b = upick(bases);
    let text, res;
    if (Math.random() < 0.65) {
      const f = upick([1, 2, 3, 4].filter(k => b + k <= 12));
      res = b + f; text = `「${readNum(Math.pow(10, b))}」的 <b>${Math.pow(10, f)}</b> 倍是多少？`;
    } else {
      const big = urnd(9, 12), f = upick([1, 2].filter(k => big - k >= 7));
      res = big - f; text = `「${readNum(Math.pow(10, big))}」的 <b>1/${Math.pow(10, f)}</b> 是多少？`;
    }
    const pool = [7, 8, 9, 10, 11, 12].filter(e => e !== res);
    const wrongs = ushuffle(pool.sort((x, y) => Math.abs(x - res) - Math.abs(y - res)).slice(0, 4)).slice(0, 3).map(e => readNum(Math.pow(10, e)));
    qs.push(choiceQ(text, readNum(Math.pow(10, res)), wrongs, { after: { n: Math.pow(10, res), hi: [res] },
      explain: `乘 10 倍，1 就往左移一位；1/10 就往右移一位 → <b>${readNum(Math.pow(10, res))}</b>（${Math.pow(10, res)}）` }));
  }
  // 4. 比大小
  {
    const L = 10;
    let a = urnd(1, 9) * 1e9 + urnd(0, 99999) * 1e4, b;
    do { b = urnd(1, 9) * 1e9 + urnd(0, 99999) * 1e4; } while (b === a);
    if (Math.random() < 0.5) b = Math.floor(a / 1e9) * 1e9 + urnd(0, 99999) * 1e4;
    if (b === a) b += 1e4;
    const names = upick([['水星', '地球'], ['火星', '金星'], ['木星號', '土星號']]);
    const big = a > b ? 0 : 1;
    const hiP = (() => { const sa = String(a), sb = String(b); for (let i = 0; i < sa.length; i++) if (sa[i] !== sb[i]) return sa.length - 1 - i; return 0; })();
    qs.push({ kind: 'choice', text: `${names[0]}距離約 <b>${a}</b> 公里，<br>${names[1]}距離約 <b>${b}</b> 公里。哪一個比較遠？`, options: names, answer: big, after: { n: big === 0 ? a : b, hi: [hiP] },
      explain: `位數一樣，從最高位開始比，第一個不一樣的是${PLACE_ALL[hiP]}位：${digitAt(a, hiP)} 和 ${digitAt(b, hiP)}，所以 <b>${names[big]}</b> 比較遠` });
  }
  // 5. 大數減法
  {
    const L = urnd(8, 10), unit = Math.pow(10, L - 5);
    let a = urnd(20000, 99999), b = urnd(10000, a - 1000);
    a *= unit; b *= unit;
    qs.push({ kind: 'num', text: `用直式算算看：<br><b>${a} － ${b}</b> ＝ ？`, answer: a - b, after: { n: a - b, hi: [] },
      explain: `後面的 0 先不管，算 ${a / unit} － ${b / unit} ＝ ${(a - b) / unit}，再補回 ${L - 5} 個 0 → <b>${a - b}</b>` });
  }
  // 6. 幾億幾萬相加（要進位）
  {
    const y1 = urnd(1, 9), w1 = urnd(10, 89) * 100, w2 = urnd(Math.ceil((10000 - w1) / 100), 99) * 100, y2 = Math.random() < 0.5 ? 0 : urnd(1, 5);
    const tot = (y1 + y2) * 10000 + w1 + w2, Y = Math.floor(tot / 10000), W = tot % 10000;
    const t2 = y2 ? `${y2} 億 ${w2} 萬` : `${w2} 萬`;
    qs.push({ kind: 'multi', inline: true, fields: [{ post: '億' }, { post: '萬元' }], text: `蓋工廠約 <b>${y1} 億 ${w1} 萬</b> 元，買機器約 <b>${t2}</b> 元，<br>總共大約多少元？`, answer: [Y, W],
      explain: `萬的部分：${w1} ＋ ${w2} ＝ ${w1 + w2} 萬，滿 10000 萬就是 1 億，進位！<br>${y1}${y2 ? ' ＋ ' + y2 : ''} ＋ 1 ＝ ${Y} 億，剩下 ${W} 萬 → <b>${Y} 億 ${W} 萬</b>` });
  }
  // 7. 幾億幾萬相減（要借位）
  {
    const y1 = urnd(5, 15), w1 = urnd(1, 50) * 100, y2 = urnd(1, y1 - 2), w2 = urnd(w1 / 100 + 1, 99) * 100;
    const tot = (y1 - y2) * 10000 + w1 - w2, Y = Math.floor(tot / 10000), W = tot % 10000;
    qs.push({ kind: 'multi', inline: true, fields: [{ post: '億' }, { post: '萬元' }], text: `道路預算約 <b>${y1} 億 ${w1} 萬</b> 元，用去約 <b>${y2} 億 ${w2} 萬</b> 元，<br>大約剩下多少元？`, answer: [Y, W],
      explain: `${w1} 萬 － ${w2} 萬不夠減，借 1 億換成 10000 萬：${w1 + 10000} － ${w2} ＝ ${w1 + 10000 - w2} 萬<br>${y1 - 1} － ${y2} ＝ ${Y} 億 → <b>${Y} 億 ${W} 萬</b>` });
  }
  // 8. 合成（兆、億、萬）
  {
    const ps = ushuffle([12, 11, 10, 9, 8, 7, 6]).slice(0, 3).sort((a, b) => b - a);
    if (ps[0] < 10) ps[0] = 12;
    ps.sort((a, b) => b - a);
    let n = 0; const parts = [];
    ps.forEach(p => { const d = urnd(1, 9); n += d * Math.pow(10, p); parts.push(`${d} 個${readNum(Math.pow(10, p))}`); });
    qs.push({ kind: 'num', text: `${parts.join('、')}，<br>合起來是多少？`, answer: n, after: { n, hi: ps },
      explain: `放進定位板，其他位置補 0 → <b>${n}</b>（讀作${readNum(n)}）` });
  }
  return qs;
}


/* ================= 4-1-3 概數題目 ================= */
const PLACE = PLACE_ALL;
const pn = k => PLACE[k] + '位';
const MNAME = { floor: '無條件捨去法', ceil: '無條件進位法', round: '四捨五入法' };
const mword = m => `<span class="mword ${m}">${MNAME[m]}</span>`;
function roundBy(m, n, k) {
  const u = Math.pow(10, k);
  if (m === 'floor') return Math.floor(n / u) * u;
  if (m === 'ceil') return Math.ceil(n / u) * u;
  return Math.floor(n / u + 0.5) * u;
}
function rndNotMultiple(a, b, u) { let n; do { n = urnd(a, b); } while (n % u === 0); return n; }
function priceGen(a, b, u) { let n; do { n = urnd(Math.ceil(a / 10), Math.floor(b / 10)) * 10; } while (n % u === 0); return n; }
function explainRound(m, n, k) {
  const u = Math.pow(10, k), ans = roundBy(m, n, k), rest = n % u, P = pn(k);
  const restStr = String(rest).padStart(k, '0');
  if (m === 'floor') return `取到${P}：${P}後面的「${restStr}」全部捨去，變成 0 → <b>${ans}</b>`;
  if (m === 'ceil') return rest === 0 ? `${P}後面全部是 0，不用進位 → <b>${ans}</b>`
    : `取到${P}：${P}後面是「${restStr}」，不是全部 0，${P}要 +1 → <b>${ans}</b>`;
  const d = Math.floor(n / (u / 10)) % 10;
  return `取到${P}，看下一位（${PLACE[k - 1]}位）是 <b>${d}</b>：${d >= 5 ? '5、6、7、8、9 要進 1' : '0、1、2、3、4 就捨去'} → <b>${ans}</b>`;
}
function boardHtml(n, k, m) {
  const s = String(n), L = s.length;
  let head = '', row = '';
  for (let i = 0; i < L; i++) {
    const p = L - 1 - i;
    let cls = '';
    if (k != null) { if (p === k) cls = 'tgt'; else if (p < k) cls = (m === 'round' && p === k - 1) ? 'peek' : 'rest'; }
    head += `<th class="${cls}">${PLACE[p]}<br>位</th>`;
    row += `<td class="${cls}">${s[i]}</td>`;
  }
  let note = '';
  if (k != null) note = m === 'round' ? `取到<span class="tgtc">${pn(k)}</span>：看<span class="peekc">${PLACE[k - 1]}位</span>決定要不要進 1`
    : m === 'floor' ? `<span class="tgtc">${pn(k)}</span>後面的數字全部捨去，變成 0`
    : `<span class="tgtc">${pn(k)}</span>後面只要不是全部 0，${pn(k)}就 +1`;
  return `<table class="pboard"><tr>${head}</tr><tr>${row}</tr></table>${note ? `<div class="pnote">${note}</div>` : ''}`;
}

/* 兔兔糖果屋：無條件捨去 */
function genCandy() {
  return [
    { u: 10, k: 1, box: '包' }, { u: 10, k: 1, box: '包' },
    { u: 100, k: 2, box: '盒' }, { u: 100, k: 2, box: '籃', grape: true },
    { u: 1000, k: 3, box: '大箱' }
  ].map(c => {
    const n = rndNotMultiple(c.u * 5 + 3, c.u * 40 - 1, c.u), thing = c.grape ? '莓果' : '糖果', unit = c.grape ? '顆' : '顆';
    const cnt = Math.floor(n / c.u), packed = cnt * c.u, r = n % c.u;
    return {
      kind: 'multi', fields: [{ pre: '最多可以裝成', post: c.box }, { pre: `裝好的${thing}共有`, post: unit }],
      text: c.grape ? `棉花兔摘了 <b>${n}</b> 顆莓果，每 <b>${c.u}</b> 顆裝成 1 籃。` : `棉花兔做了 <b>${n}</b> 顆糖果，每 <b>${c.u}</b> 顆裝成 1 ${c.box}。`,
      answer: [cnt, packed],
      hint: boardHtml(n, c.k, 'floor') + `<div class="pnote">想一想：${c.u} 顆裝 1 ${c.box}，裝不滿的可以算嗎？</div>`,
      explain: `每 ${c.u} 顆裝 1 ${c.box}，可以裝 <b>${cnt}</b> ${c.box}，剩下 <b>${r}</b> 顆裝不滿，只好留下來。<br>裝好的有 <b>${packed}</b> 顆，就是用 ${mword('floor')} 把 ${n} 取到${pn(c.k)}。`,
      vis: { n, u: c.u, cnt, r, box: c.box, grape: !!c.grape }
    };
  });
}

/* 熊熊雜貨店：無條件進位 */
function genShop() {
  return [
    { u: 100, item: 'robot', name: '木頭機器人', price: priceGen(1210, 4890, 100) },
    { u: 100, item: 'bag', name: '小書包', price: priceGen(1010, 3990, 100) },
    { u: 1000, item: 'tv', name: '小電視', price: priceGen(10100, 29900, 1000) },
    { u: 1000, item: 'bike', name: '腳踏車', price: urnd(4, 9) * 1000 },
    { u: 1000, item: 'fridge', name: '冰箱', price: priceGen(15100, 39900, 1000) }
  ].map(c => {
    const k = c.u === 100 ? 2 : 3, need = Math.ceil(c.price / c.u), bill = c.u === 1000 ? '千元' : '百元';
    const less = need - 1;
    return {
      kind: 'bills', u: c.u, need, text: `${c.name}要 <b>${c.price}</b> 元。<br>你只有<b>${bill}鈔票</b>，至少要拿出幾張才夠付？`,
      answer: need,
      hint: boardHtml(c.price, k, 'ceil') + `<div class="pnote">${less} 張是 ${less * c.u} 元，夠不夠呢？</div>`,
      explain: c.price % c.u === 0
        ? `${c.price} 元剛好是 <b>${need}</b> 張${bill}，${pn(k)}後面都是 0，不用多拿。`
        : `${less} 張 = ${less * c.u} 元，還差 ${c.price - less * c.u} 元，所以要 <b>${need}</b> 張 = <b>${need * c.u}</b> 元。<br>這就是用 ${mword('ceil')} 把 ${c.price} 取到${pn(k)}。`,
      vis: { item: c.item, name: c.name, price: c.price, u: c.u }
    };
  });
}

/* 小溪木橋：四捨五入 */
function genBridge() {
  let n3 = urnd(1001, 9998); while (n3 % 100 === 50 || n3 % 100 === 0) n3 = urnd(1001, 9998);
  const n4 = urnd(12, 98) * 1000 + 500;
  const base = [
    { n: upick([78204, 45871, 63128, 52916]), k: 3, ctx: '森林圖書館有', unit: '本書', mode: 'choice', show: true },
    { n: upick([45871, 36592, 81347, 27683]), k: 3, ctx: '鴨鴨數了數，小溪裡有', unit: '顆石頭', mode: 'choice', show: true },
    { n: n3, k: 2, ctx: '果園今年收成', unit: '顆蘋果', mode: 'choice', show: false },
    { n: n4, k: 3, ctx: '森林音樂會來了', unit: '位觀眾', mode: 'num', show: false },
    { n: upick([75751, 64289, 35512, 84930]), k: 4, ctx: '螢火蟲有', unit: '隻', mode: 'num', show: false }
  ];
  return base.map(c => {
    const u = Math.pow(10, c.k), low = Math.floor(c.n / u) * u, high = low + u, ans = roundBy('round', c.n, c.k);
    const d = Math.floor(c.n / (u / 10)) % 10, frac = (c.n - low) / u;
    const q = {
      text: `${c.ctx} <b>${c.n}</b> ${c.unit.replace(/^[本顆位隻]/, m => m)}。<br>用四捨五入法取到<b>${pn(c.k)}</b>，${c.mode === 'choice' ? '比較接近哪一個？' : '大約是多少？'}`,
      hint: boardHtml(c.n, c.k, 'round') + `<div class="pnote">中間是 ${low + u / 2}，${c.n} 在中間的哪一邊？</div>`,
      explain: `${c.n} 在 ${low} 和 ${high} 之間，中間是 ${low + u / 2}。看${PLACE[c.k - 1]}位是 <b>${d}</b>：${d >= 5 ? '5 以上要進 1' : '4 以下就捨去'}，所以大約是 <b>${ans}</b>。${frac === 0.5 ? '<br>🚩 剛好在正中間！規定往大的那邊，這就是「5 要進 1」。' : ''}`,
      vis: { n: c.n, low, high, mid: low + u / 2, frac, show: c.show }
    };
    if (c.mode === 'choice') { q.kind = 'choice'; q.options = [`⬅ ${low}`, `${high} ➡`]; q.answer = ans === low ? 0 : 1; q.keepOrder = true; }
    else { q.kind = 'num'; q.answer = ans; q.fields = [{ pre: '大約是', post: '' }]; }
    return q;
  });
}

/* 狐狸果菜攤：估算 */
function genStall() {
  const list = [
    { a: { name: '冰箱', m: 'fridge', v: 35809 }, b: { name: '洗衣機', m: 'washer', v: 9087 }, k: 3, op: '+', unit: '元', who: '熊媽媽', verb: '買' },
    { a: { name: '小電視', m: 'tv', v: urnd(12000, 48999) }, b: { name: '腳踏車', m: 'bike', v: urnd(3000, 9999) }, k: 3, op: '+', unit: '元', who: '狐狸爸爸', verb: '買' },
    { a: { name: '今年', m: 'banana', v: 3812 }, b: { name: '去年', m: 'banana', v: 2609 }, k: 2, op: '-', unit: '公斤', who: '', verb: '' },
    { a: { name: '木頭機器人', m: 'robot', v: urnd(1050, 3949) }, b: { name: '小書包', m: 'bag', v: urnd(1050, 2949) }, k: 2, op: '+', unit: '元', who: '小松鼠', verb: '買' }
  ];
  return list.map(q => {
    const ra = roundBy('round', q.a.v, q.k), rb = roundBy('round', q.b.v, q.k), est = q.op === '+' ? ra + rb : ra - rb;
    const dg = n => Math.floor(n / Math.pow(10, q.k - 1)) % 10;
    const text = q.op === '+'
      ? `${q.who}${q.verb}${q.a.name}花了 <b>${q.a.v}</b> 元，${q.verb}${q.b.name}花了 <b>${q.b.v}</b> 元。<br>先用四捨五入法取到<b>${pn(q.k)}</b>，再估算：大約共花多少元？`
      : `狐狸果園去年生產香蕉 <b>${q.b.v}</b> 公斤，今年生產 <b>${q.a.v}</b> 公斤。<br>先用四捨五入法取到<b>${pn(q.k)}</b>，再估算：今年比去年大約多多少公斤？`;
    return {
      kind: 'multi', text,
      fields: [{ pre: `${q.a.name} ${q.a.v} ≈`, post: '' }, { pre: `${q.b.name} ${q.b.v} ≈`, post: '' }, { pre: q.op === '+' ? '大約共' : '大約多', post: q.unit }],
      answer: [ra, rb, est],
      hint: boardHtml(q.a.v, q.k, 'round') + boardHtml(q.b.v, q.k, 'round') + `<div class="pnote">兩個數都先取概數，再${q.op === '+' ? '相加' : '相減'}。</div>`,
      explain: `${q.a.v} 看${PLACE[q.k - 1]}位是 ${dg(q.a.v)} → <b>${ra}</b>；${q.b.v} 看${PLACE[q.k - 1]}位是 ${dg(q.b.v)} → <b>${rb}</b><br>${ra} ${q.op === '+' ? '＋' : '－'} ${rb} = <b>${est}</b>`,
      vis: { a: q.a, b: q.b, ra, rb, est, op: q.op, unit: q.unit }
    };
  });
}

/* 迷霧森林大挑戰：三種方法混合 */
function genFog() {
  const qs = [];
  for (let i = 0; i < 8; i++) {
    if (i % 2 === 0) {
      let n, k, m;
      if (i === 0) { n = 23133074; k = 4; m = 'floor'; }
      else { const L = urnd(5, 8); k = urnd(2, Math.min(6, L - 1)); n = rndNotMultiple(Math.pow(10, L - 1) + 1, Math.pow(10, L) - 1, Math.pow(10, k)); m = upick(['floor', 'ceil', 'round']); }
      qs.push({ kind: 'num', fields: [{ pre: '答案', post: '' }], text: `用 ${mword(m)}，把 <b>${n}</b> 取概數到<b>${pn(k)}</b>。`,
        answer: roundBy(m, n, k), hint: boardHtml(n, k, m), explain: explainRound(m, n, k) });
    } else {
      const m = upick(['floor', 'ceil', 'round']);
      let k, u, n, text;
      if (m === 'floor') {
        k = urnd(1, 3); u = Math.pow(10, k); n = rndNotMultiple(u * 5 + 1, u * 99, u);
        text = upick([`雞蛋農場有 <b>${n}</b> 顆雞蛋，每 <b>${u}</b> 顆裝成一箱。裝滿箱子的雞蛋共有幾顆？`, `松鼠撿了 <b>${n}</b> 顆橡果，每 <b>${u}</b> 顆裝一袋。裝滿袋子的橡果共有幾顆？`]);
      } else if (m === 'ceil') {
        k = urnd(2, 3); u = Math.pow(10, k); n = priceGen(u * 5 + 10, u * 99, u);
        const bill = u === 100 ? '百' : '千';
        text = upick([`買一臺${upick(['烤箱', '鋼琴', '冷氣', '縫紉機'])}要 <b>${n}</b> 元，只用${bill}元鈔票付，至少要付多少元？`, `森林校外教學車費是 <b>${n}</b> 元，只能用${bill}元鈔票付，至少要付多少元？`]);
      } else {
        k = urnd(2, 4); u = Math.pow(10, k); n = rndNotMultiple(u * 10 + 1, u * 999, u);
        text = upick([`森林城有 <b>${n}</b> 位居民，報紙要寫出<b>最接近</b>的人數，取到${pn(k)}大約是多少？`, `森林圖書館有 <b>${n}</b> 本書，取到${pn(k)}，<b>大約</b>是多少本？（要最接近）`]);
      }
      const WHY = { floor: '裝箱、裝袋：裝不滿的不能算', ceil: '付錢：錢一定要「夠」，差一點也要多一張', round: '問「大約、最接近」' };
      qs.push({ kind: 'mnum', text, method: m, answer: roundBy(m, n, k),
        hint: `<div class="pnote">先想：這是「裝不滿不算」、「一定要夠」還是「最接近」？</div>` + boardHtml(n, k, m),
        explain: `這題用 ${mword(m)}（${WHY[m]}）。<br>${explainRound(m, n, k)}` });
    }
  }
  return qs;
}
