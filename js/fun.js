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
/* 圖：assets/fp-f01..20.webp（20 種魚）與 fp-pond/otter/rod/basket/bob1-3/rip1-2/splash1-2（tools/_slice_sheet.js 裁自 incoming/fish/） */
const FISH = [
  { id: 'orange', n: '橘點小魚', img: 'f01', r: 0, w: 50, lo: 5, hi: 14, t: '身上的橘點，是太陽親手畫上去的小雀斑。' },
  { id: 'crucian', n: '荷葉鯽魚', img: 'f02', r: 0, w: 46, lo: 8, hi: 20, t: '最愛躲在荷葉底下睡午覺，打呼會冒泡泡。' },
  { id: 'stripe', n: '紅白條紋魚', img: 'f06', r: 0, w: 40, lo: 5, hi: 15, t: '穿著條紋泳衣，游起來像在跳舞。' },
  { id: 'leaf', n: '葉尾魚', img: 'f10', r: 0, w: 36, lo: 6, hi: 16, t: '尾巴是兩片小葉子，風一吹還會沙沙響。' },
  { id: 'koi', n: '彩尾鯉魚', img: 'f03', r: 1, w: 24, lo: 15, hi: 40, t: '尾巴會閃出七種顏色，跟在後面像追著彩虹。' },
  { id: 'star', n: '藍星小魚', img: 'f04', r: 1, w: 24, lo: 6, hi: 16, t: '身上的星星一到傍晚就會眨眼睛。' },
  { id: 'butterfly', n: '蝴蝶翅魚', img: 'f08', r: 1, w: 20, lo: 8, hi: 18, t: '尾巴像蝴蝶翅膀，有時候差點飛出水面。' },
  { id: 'puffer', n: '黃河豚', img: 'f09', r: 1, w: 20, lo: 8, hi: 22, t: '一緊張就鼓成圓滾滾的小氣球。' },
  { id: 'cherry', n: '櫻桃魚', img: 'f11', r: 1, w: 18, lo: 8, hi: 20, t: '肚子上掛著甜甜的櫻桃，聞起來好香。' },
  { id: 'sakura', n: '櫻花魚', img: 'f13', r: 1, w: 18, lo: 8, hi: 20, t: '春天一到，身上就開滿粉粉的小花。' },
  { id: 'veil', n: '金紗尾魚', img: 'f07', r: 2, w: 11, lo: 15, hi: 35, t: '金色長尾像華麗的絲巾，游過去閃閃發光。' },
  { id: 'panda', n: '熊貓魚', img: 'f12', r: 2, w: 10, lo: 12, hi: 28, t: '黑白相間，聽說最愛吃水草，不愛吃竹子。' },
  { id: 'lantern', n: '燈籠魚', img: 'f14', r: 2, w: 9, lo: 12, hi: 28, t: '肚子裡的小燈籠，夜裡會替迷路的小魚照路。' },
  { id: 'snow', n: '雪花魚', img: 'f15', r: 2, w: 9, lo: 10, hi: 26, t: '游過的地方，水面好像飄著小小的雪。' },
  { id: 'ribbon', n: '彩帶魚', img: 'f16', r: 2, w: 8, lo: 20, hi: 45, t: '長長的緞帶一飄，水裡就多了一道波浪。' },
  { id: 'gem', n: '寶石魚', img: 'f17', r: 3, w: 5, lo: 15, hi: 35, t: '肚子上的粉紅寶石，是池底的小星星送的。' },
  { id: 'cloud', n: '雲朵魚', img: 'f18', r: 3, w: 5, lo: 18, hi: 40, t: '大家都說牠是從天上游下來的。' },
  { id: 'maple', n: '楓葉魚', img: 'f19', r: 3, w: 5, lo: 15, hi: 35, t: '把整個秋天的楓葉都印在身上了。' },
  { id: 'moon', n: '月光鯉魚', img: 'f05', r: 3, w: 3, lo: 25, hi: 55, t: '只在月亮出來的夜晚才會現身，是池塘的特別訪客。', visitor: 1 },
  { id: 'goldkoi', n: '金冠魚', img: 'f20', r: 4, w: 2, lo: 30, hi: 70, t: '頭上的小金皇冠，是池塘之王的證明。' },
  /* 森林池塘（g）與奇幻祕池（h）新魚圖集 */
  { id: 'acorn', n: '橡果魚', img: 'g01', r: 0, w: 30, lo: 5, hi: 20, t: '揹著橡果帽子，下雨天最愛躲在樹下。' },
  { id: 'pinecone', n: '松果魚', img: 'g02', r: 0, w: 30, lo: 5, hi: 20, t: '身上的鱗片是一片片松果鱗，聞起來有森林的味道。' },
  { id: 'fern', n: '蕨葉魚', img: 'g03', r: 0, w: 30, lo: 5, hi: 20, t: '尾巴是蕨葉做的，游過去會輕輕搖。' },
  { id: 'dandelion', n: '蒲公英魚', img: 'g04', r: 1, w: 14, lo: 8, hi: 25, t: '一吹氣，身上的小白傘就飄走了。' },
  { id: 'violet', n: '紫羅蘭魚', img: 'g05', r: 1, w: 14, lo: 8, hi: 25, t: '頭上頂著一朵紫色小花，是春天送的帽子。' },
  { id: 'moss', n: '青苔石魚', img: 'g06', r: 0, w: 30, lo: 5, hi: 20, t: '看起來像一顆石頭，其實是慢吞吞的小魚。' },
  { id: 'strawberry', n: '草莓魚', img: 'g07', r: 1, w: 14, lo: 8, hi: 25, t: '草莓帽上的小白花，聞起來酸酸甜甜。' },
  { id: 'bee', n: '蜜蜂魚', img: 'g08', r: 1, w: 14, lo: 8, hi: 25, t: '嗡嗡嗡！牠分不清自己是魚還是蜜蜂。' },
  { id: 'clover', n: '幸運草魚', img: 'g09', r: 1, w: 14, lo: 8, hi: 25, t: '釣到牠的人，今天會有好運氣喔。' },
  { id: 'blueberry', n: '藍莓魚', img: 'g10', r: 1, w: 14, lo: 8, hi: 25, t: '圓滾滾的藍莓背包裡，裝滿了點心。' },
  { id: 'chestnut', n: '栗子魚', img: 'g11', r: 0, w: 30, lo: 5, hi: 20, t: '刺刺的栗子殼底下，是軟綿綿的好脾氣。' },
  { id: 'lotus', n: '蓮苞魚', img: 'g12', r: 1, w: 14, lo: 8, hi: 25, t: '把荷花當衣服穿，游過水面像一朵會走路的花。' },
  { id: 'bamboo', n: '竹節魚', img: 'g13', r: 1, w: 14, lo: 8, hi: 25, t: '一節一節的身體，彎起來像一座小橋。' },
  { id: 'persimmon', n: '柿子魚', img: 'g14', r: 1, w: 14, lo: 8, hi: 25, t: '圓圓橘橘的，像掛在水裡的小燈籠。' },
  { id: 'candy', n: '薄荷糖魚', img: 'g15', r: 2, w: 8, lo: 12, hi: 35, t: '身上的條紋是薄荷糖，吃起來會涼涼的嗎？' },
  { id: 'willow', n: '柳葉魚', img: 'g16', r: 0, w: 30, lo: 5, hi: 20, t: '長長的柳葉垂在身邊，跟著水波盪鞦韆。' },
  { id: 'sunflower', n: '向日葵魚', img: 'g17', r: 2, w: 8, lo: 12, hi: 35, t: '不管游到哪裡，花朵都朝著太陽。' },
  { id: 'mushroom', n: '蘑菇魚', img: 'g18', r: 1, w: 14, lo: 8, hi: 25, t: '下雨天，牠把蘑菇當成小雨傘。' },
  { id: 'peach', n: '蜜桃魚', img: 'g19', r: 2, w: 8, lo: 12, hi: 35, t: '臉紅紅的，是因為被你釣上來害羞了。' },
  { id: 'dew', n: '露珠魚', img: 'g20', r: 2, w: 8, lo: 12, hi: 35, t: '晶晶亮亮的身體，是早晨的露珠變成的。' },
  { id: 'aurora', n: '極光魚', img: 'h01', r: 2, w: 8, lo: 12, hi: 35, t: '身上流動著北方夜空的綠色光帶。' },
  { id: 'comet', n: '彗星魚', img: 'h02', r: 3, w: 4, lo: 15, hi: 45, t: '拖著長長的金色尾巴，劃過池塘就像流星。' },
  { id: 'opal', n: '蛋白石魚', img: 'h03', r: 2, w: 8, lo: 12, hi: 35, t: '每個角度看，鱗片都有不同的顏色。' },
  { id: 'violetflame', n: '紫焰魚', img: 'h04', r: 3, w: 4, lo: 15, hi: 45, t: '尾巴像紫色的火焰，卻一點都不燙。' },
  { id: 'pearl', n: '珍珠魚', img: 'h05', r: 2, w: 8, lo: 12, hi: 35, t: '圓潤的鰭像珍珠做的，輕輕一碰就發亮。' },
  { id: 'inkcloud', n: '墨雲魚', img: 'h06', r: 3, w: 4, lo: 15, hi: 45, t: '身體裡捲著一朵朵墨色的雲。' },
  { id: 'bell', n: '鈴鐺魚', img: 'h07', r: 2, w: 8, lo: 12, hi: 35, t: '游動的時候，會發出叮鈴叮鈴的聲音。' },
  { id: 'rainbow', n: '虹彩魚', img: 'h08', r: 2, w: 8, lo: 12, hi: 35, t: '鱗片像肥皂泡，閃著七彩的光。' },
  { id: 'gear', n: '齒輪魚', img: 'h09', r: 3, w: 4, lo: 15, hi: 45, t: '肚子裡的小齒輪，滴答滴答轉個不停。' },
  { id: 'moonnight', n: '月夜魚', img: 'h10', r: 3, w: 4, lo: 15, hi: 45, t: '身上有一彎月亮，夜晚特別明亮。' },
  { id: 'crystal', n: '水晶魚', img: 'h11', r: 3, w: 4, lo: 15, hi: 45, t: '鰭是一片片透明的水晶，會折射出彩光。' },
  { id: 'confetti', n: '繽紛魚', img: 'h12', r: 2, w: 8, lo: 12, hi: 35, t: '尾巴上飄落著彩色小紙片，像在開派對。' },
  { id: 'wave', n: '海浪魚', img: 'h13', r: 3, w: 4, lo: 15, hi: 45, t: '身體捲成一道浪，游過去水面也跟著翻騰。' },
  { id: 'coral', n: '珊瑚魚', img: 'h14', r: 2, w: 8, lo: 12, hi: 35, t: '背上長出一整片小珊瑚，是牠自己的花園。' },
  { id: 'silvermoon', n: '銀月魚', img: 'h15', r: 3, w: 4, lo: 15, hi: 45, t: '銀色的身體彎成月牙，像天上掉下來的月亮。' },
  { id: 'featherblue', n: '青羽魚', img: 'h16', r: 2, w: 8, lo: 12, hi: 35, t: '像藍色的羽毛，游起來輕飄飄。' },
  { id: 'rose', n: '玫瑰魚', img: 'h17', r: 3, w: 4, lo: 15, hi: 45, t: '身上纏著玫瑰花，香味會飄到岸上。' },
  { id: 'amethyst', n: '紫晶魚', img: 'h18', r: 4, w: 1.5, lo: 30, hi: 70, t: '背上長著一整塊紫水晶，非常稀有。' },
  { id: 'thunder', n: '雷光魚', img: 'h19', r: 4, w: 1.5, lo: 30, hi: 70, t: '鱗片間閃著金色的閃電，釣起來會有點麻麻的。' },
  { id: 'constellation', n: '星座魚', img: 'h20', r: 4, w: 1.5, lo: 30, hi: 70, t: '身上連成一個小星座，是池塘夜空的守護者。' },
];
const FRW = [3, 6, 12, 25, 60], FRN = ['常見', '少見', '稀有', '史詩', '傳說'];
const FISH_NEWGAIN = 10; // 新魚種見面禮（葉子幣主要靠每日任務）
const FISH_COST = 2; // 每次拋竿花費
const FISH_TASKS = [
  { id: 'reel3', t: '成功收竿 3 次', goal: 3, ev: 'catch', gain: 15 },
  { id: 'free2', t: '放生 2 條魚', goal: 2, ev: 'free', gain: 15 },
  { id: 'kind2', t: '釣起 2 種不同的魚', goal: 2, ev: 'kinds', gain: 15 },
];
const fishImg = (k, cls = '') => `<img class="${cls}" src="assets/fp-${k}.webp" alt="" draggable="false">`;
const fishSt = () => ST.fish || (ST.fish = { dex: {}, total: 0, day: '', used: 0, pool: 'pond', practice: 0 });
const fishToday = () => { const f = fishSt(); if (f.day !== today()) { f.day = today(); f.used = 0; } return f; };
const fishKinds = () => Object.keys(fishSt().dex).length;
const fishArea = sp => sp.img[0] === 'h' ? '奇幻祕池' : '森林池塘';
const fishHint = sp => sp.t.split(/[，。！]/)[0];
const fishUnlocked = () => fishKinds() >= 10;
const forestToday = () => { /* 每天輪替 6 隻森林系列加入普通池 */
  const g = FISH.filter(f => f.img[0] === 'g'), n = [...today()].reduce((a, c) => a + c.charCodeAt(0), 0);
  return Array.from({ length: 6 }, (_, i) => g[(n + i * 3) % g.length]);
};
const fishPool = () => fishSt().pool === 'fantasy' && fishUnlocked() ? FISH.filter(f => f.img[0] === 'h') : FISH.filter(f => f.img[0] === 'f').concat(forestToday());
function fishTask() {
  const f = fishSt(), d = today();
  if (!f.task || f.task.day !== d) { const n = [...d].reduce((a, c) => a + c.charCodeAt(0), 0); f.task = { day: d, id: FISH_TASKS[n % FISH_TASKS.length].id, prog: 0, done: 0, ids: [] }; }
  return Object.assign({ def: FISH_TASKS.find(t => t.id === f.task.id) || FISH_TASKS[0] }, f.task);
}
function fishTaskTick(ev, spid) {
  const t = fishTask(), tk = fishSt().task;
  if (tk.done) return;
  if (t.def.ev === 'kinds') {
    if (ev !== 'catch') return;
    tk.ids = tk.ids || []; if (!tk.ids.includes(spid)) tk.ids.push(spid);
    tk.prog = Math.min(t.def.goal, tk.ids.length);
  } else if (t.def.ev === ev) tk.prog = Math.min(t.def.goal, tk.prog + 1);
  else return;
  if (tk.prog >= t.def.goal) { tk.done = 1; ST.leaves += t.def.gain; save(); hud(); toast(`每日任務完成！+${t.def.gain} 🍃`); }
  else save();
}
function fishPick() {
  const f = fishSt();
  if (!f.total) return FISH.find(x => x.id === 'orange'); // 第一次成功固定橘點小魚
  const pool = fishPool(), tier = [65, 25, 9, 1];
  let x = Math.random() * 100, t = 3;
  for (let i = 0; i < 4; i++) { if (x < tier[i]) { t = i; break; } x -= tier[i]; }
  const inTier = r => t === 0 ? r === 0 : t === 1 ? r === 1 : t === 2 ? (r === 2 || r === 3) : r === 4;
  let cand = pool.filter(s => inTier(s.r)); if (!cand.length) cand = pool;
  const tot = cand.reduce((a, s) => a + s.w, 0); x = Math.random() * tot;
  for (const s of cand) { x -= s.w; if (x <= 0) return s; }
  return cand[0];
}
const FPOND_BGS = ['pond-dock', 'pond-lotus', 'pond-sakura', 'pond-moss', 'pond-maple', 'pond-rainbow', 'pond-bamboo', 'pond-night', 'pond-snow', 'pond-dock'];
const FP = { state: 'idle', t1: 0, t2: 0, t3: 0, amb: null, ambChk: 0, bgT: 0, bgIdx: 0 };
function fpBgList() { return fishSt().pool === 'fantasy' && fishUnlocked() ? ['pond-cave'] : FPOND_BGS; }
function fpBgStart() { /* 池塘場景輪播：每 7 秒淡入下一張 */
  clearInterval(FP.bgT); FP.bgIdx = 0;
  const a = $('#fbg0'), b = $('#fbg1'); if (!a || !b) return;
  const list = fpBgList();
  a.src = 'assets/' + list[0] + '.webp'; a.style.opacity = 1; b.style.opacity = 0;
  if (list.length < 2) return;
  FP.bgT = setInterval(() => {
    const a0 = $('#fbg0'), b0 = $('#fbg1'); if (!a0 || !b0) { clearInterval(FP.bgT); FP.bgT = 0; return; }
    FP.bgIdx = (FP.bgIdx + 1) % list.length;
    const show = +b0.style.opacity ? a0 : b0, hide = show === a0 ? b0 : a0;
    show.src = 'assets/' + list[FP.bgIdx] + '.webp'; show.style.opacity = 1; hide.style.opacity = 0;
  }, 7000);
}
const fpChip = r => `<i class="rar r${r}">${FRN[r]}</i>`;
const fpClear = () => { clearTimeout(FP.t1); clearTimeout(FP.t2); clearTimeout(FP.t3); };
const pondTabs = () => `<div class="fp-ponds" role="tablist">
    <button class="fp-pondtab ${fishSt().pool !== 'fantasy' ? 'on' : ''}" data-fpond="pond" type="button" role="tab">🏞 森林池塘</button>
    <button class="fp-pondtab ${fishSt().pool === 'fantasy' ? 'on' : ''} ${fishUnlocked() ? '' : 'lock'}" data-fpond="fantasy" type="button" role="tab">✨ 奇幻祕池${fishUnlocked() ? '' : ` 🔒 <small>${fishKinds()}/10</small>`}</button>
    <button class="fp-pondtab fp-snd" id="fsnd" type="button" aria-pressed="${fishSt().mute ? 'true' : 'false'}" title="釣魚聲音">${fishSt().mute ? '🔇' : '🔊'}</button>
  </div>`;
function fpSide() {
  const f = fishSt(), kinds = fishKinds(), tk = fishTask(), pct = Math.round(tk.prog / tk.def.goal * 100);
  return `<div class="fp-card fp-task"><h3>每日任務</h3><b>${tk.def.t}</b>
      <div class="fp-bar"><i style="width:${pct}%"></i></div>
      <small>${tk.done ? '已完成，明天換新任務！' : `進度 ${tk.prog}／${tk.def.goal}・完成領 ${tk.def.gain} 🍃`}</small></div>
    <button class="fp-card fp-dexbtn" id="fdex" type="button">${fishImg('basket', 'fp-basket')}<span><h3>池塘圖鑑</h3><b>${kinds}／${FISH.length} 種</b><small>累計釣到 ${f.total} 隻</small></span></button>
    <button class="fp-card fp-prac ${f.practice ? 'on' : ''}" id="fprac" type="button" aria-pressed="${f.practice ? 'true' : 'false'}"><span><h3>練習模式 ${f.practice ? '開' : '關'}</h3><small>上鉤後不限時，照自己的速度收竿</small></span></button>`;
}
function fpRefreshSide() {
  $('#fpside').innerHTML = fpSide();
  $('#fdex').onclick = () => { sfx('tap'); fpClear(); fishDex(); };
  $('#fprac').onclick = () => {
    sfx('tap'); const f = fishSt(); f.practice = f.practice ? 0 : 1; save();
    fpSay(f.practice ? '練習模式開啟：上鉤後照自己的速度收竿！' : '練習模式關閉，浮標沉下去要趕快收竿喔！'); fpRefreshSide();
  };
}
let fpVoice = 0; /* 0 = 尚未挑選 */
function fpPickVoice() {
  try {
    const vs = speechSynthesis.getVoices();
    const ms = vs.filter(v => /Microsoft/i.test(v.name) && /^zh/i.test(v.lang));
    fpVoice = ms.find(v => /Natural/i.test(v.name) && /TW/i.test(v.lang))          /* 微軟自然語音（臺灣） */
      || ms.find(v => /HsiaoChen|YunJia|HsiaoYu|YunJhe|Xiaoxiao|Xiaoyi/i.test(v.name))
      || ms.find(v => /Natural/i.test(v.name))                                   /* 其他微軟自然語音 */
      || ms[0]                                                                   /* 任何微軟中文聲音 */
      || vs.find(v => /Google.*(國語|Mandarin)/i.test(v.name))
      || vs.find(v => /^zh[-_]TW/i.test(v.lang))
      || vs.find(v => /^zh/i.test(v.lang)) || null;
  } catch (e) { fpVoice = null; }
}
function fpSpeak(t) { /* 水獺語音（瀏覽器內建 TTS，優先自然女聲）；🔊 關掉時靜音（與背景音樂獨立） */
  if (!soundOn || !window.speechSynthesis || !$('#fpond') || fishSt().mute) return;
  try {
    if (fpVoice === 0) { fpPickVoice(); speechSynthesis.addEventListener('voiceschanged', () => { fpVoice = 0; fpPickVoice(); }, { once: true }); }
    speechSynthesis.cancel(); if (speechSynthesis.resume) speechSynthesis.resume();
    const u = new SpeechSynthesisUtterance(t); if (fpVoice) u.voice = fpVoice;
    u.lang = 'zh-TW'; u.rate = .98; u.pitch = 1.12; u.volume = .95;
    speechSynthesis.speak(u);
  } catch (e) { }
}
function fpSay(t) { const e = $('#fp-say'); if (e) e.textContent = t; fpSpeak(t); }
function fpAmbOn() { return soundOn && !fishSt().mute; /* 釣魚聲音與 🎵 背景音樂獨立 */ }
function fpAmbStart() { /* 池塘水聲，小聲循環；跟隨 🎵／🔊 開關 */
  if (!FP.amb) { FP.amb = new Audio('assets/water-voice.mp3'); FP.amb.loop = true; FP.amb.volume = .18; }
  if (fpAmbOn()) { const p = FP.amb.play(); if (p && p.catch) p.catch(() => { }); }
  clearInterval(FP.ambChk); FP.ambChk = setInterval(() => { if (!$('#fpond')) fpAmbStop(); }, 400);
  if (!window.__fpVis) { window.__fpVis = 1; document.addEventListener('visibilitychange', () => { if (FP.amb && document.hidden) FP.amb.pause(); }); }
}
function fpAmbSync() { /* 開關切換時同步：靜音 → 水聲與語音停；有聲且池塘還在 → 恢復 */
  if (fpAmbOn() && FP.amb && $('#fpond')) { const p = FP.amb.play(); if (p && p.catch) p.catch(() => { }); }
  else { if (FP.amb) FP.amb.pause(); try { speechSynthesis.cancel(); } catch (e) { } }
}
function fpAmbStop() { clearInterval(FP.ambChk); FP.ambChk = 0; if (FP.amb) FP.amb.pause(); try { speechSynthesis.cancel(); } catch (e) { } }
function fpBtn() {
  const b = $('#fcast'); if (!b) return;
  const s = FP.state;
  b.textContent = s === 'idle' ? `拋竿 -${FISH_COST}🍃` : s === 'result' ? '放回池塘' : '收竿';
  b.disabled = s === 'swim';
  b.classList.toggle('fp-reel', s === 'wait' || s === 'bite');
  if (s === 'idle') { const sc = $('#fpond'); if (sc) sc.classList.remove('fishing'); }
}
function fpStatus(t, cls = '') { const e = $('#fbite'); if (e) { e.textContent = t; e.className = 'fp-bite' + (t ? ' show ' + cls : ''); } }
function fishOpen() {
  sfx('tap'); fpClear(); FP.state = 'idle';
  const f = fishToday(), fantasy = f.pool === 'fantasy' && fishUnlocked();
  modal(`<h2 class="fp-title">${fishImg('rod', 'fp-rodicon')}森林釣魚池</h2>
    <div class="fp-wrap">
      <div class="fp-main">
        <div class="fp-otter">${fishImg('otter')}<div class="fp-bubble" id="fp-say">歡迎來到森林釣魚池！等浮標沉下去，再把魚朋友請上來吧。</div></div>
        ${pondTabs()}
        <div class="fp-scene${fantasy ? ' fantasy' : ''}" id="fpond">
          <img class="fp-pondimg" id="fbg0" src="assets/${fpBgList()[0]}.webp" alt="" draggable="false">
          <img class="fp-pondimg" id="fbg1" src="assets/${fpBgList()[0]}.webp" alt="" draggable="false" style="opacity:0">
          <img class="fp-rip" src="assets/fp-rip1.webp" alt="" draggable="false">
          <img class="fp-rodcast" id="frod" src="assets/fp-rod.webp" alt="" draggable="false">
          <img class="fp-fx" id="ffx" src="assets/fp-rip1.webp" alt="" draggable="false" hidden>
          <img class="fp-bob" id="fbob" src="assets/fp-bob1.webp" alt="浮標" draggable="false" hidden>
          <img class="fp-splash" id="fsplash" src="assets/fp-splash2.webp" alt="" draggable="false" hidden>
          <div class="fp-bite" id="fbite" role="status" aria-live="assertive"></div>
        </div>
        <div class="row center fp-act"><button class="btn main" id="fcast" type="button">拋竿</button></div>
        <p class="fishstat">今天釣了 <b id="fused">${f.used}</b> 次・累計 ${f.total} 隻・每竿 -${FISH_COST}🍃　<small class="dim">按空白鍵也可以拋竿、收竿</small></p>
        <div class="fp-result" id="fq"></div>
      </div>
      <aside class="fp-side" id="fpside"></aside>
    </div>`, 'fp-modal');
  fpRefreshSide(); fpAmbStart(); fpBgStart(); $('#fcast').onclick = fpAct; fpBtn();
  document.querySelectorAll('[data-fpond]').forEach(b => b.onclick = () => {
    sfx('tap'); const f = fishSt();
    if (b.dataset.fpond === 'fantasy' && !fishUnlocked()) { toast(`圖鑑收集滿 10 種就能解鎖奇幻祕池！現在 ${fishKinds()}/10`); return; }
    if (f.pool === b.dataset.fpond) return;
    fpClear(); FP.state = 'idle'; f.pool = b.dataset.fpond; save();
    const bob = $('#fbob'); if (bob) bob.hidden = true; $('#fq').innerHTML = ''; fpStatus('');
    $('#fpond').classList.toggle('fantasy', f.pool === 'fantasy');
    document.querySelectorAll('[data-fpond]').forEach(x => x.classList.toggle('on', x.dataset.fpond === f.pool));
    fpBgStart();
    fpSay(f.pool === 'fantasy' ? '月光下的祕池，聽說住著會發光的魚！' : '回到森林池塘囉！'); fpBtn();
  });
  const snd = $('#fsnd'); if (snd) snd.onclick = () => {
    const f = fishSt(); f.mute = f.mute ? 0 : 1; save();
    snd.textContent = f.mute ? '🔇' : '🔊'; snd.setAttribute('aria-pressed', f.mute ? 'true' : 'false');
    fpAmbSync(); sfx('tap'); fpSay(f.mute ? '好，水獺小聲一點。' : '聲音回來囉！');
  };
  if (!window.__fpKey) {
    window.__fpKey = 1;
    document.addEventListener('keydown', e => {
      if (e.code !== 'Space' || !$('#fpond') || $('#modal').classList.contains('hidden') || e.target.closest('button,input,textarea')) return;
      e.preventDefault(); fpAct();
    });
  }
}
function fpAct() {
  if (!$('#fpond')) return;
  if (fpAmbOn() && FP.amb && FP.amb.paused) { const p = FP.amb.play(); if (p && p.catch) p.catch(() => { }); }
  const s = FP.state;
  if (s === 'idle') fishCast(); else if (s === 'wait' || s === 'bite') fishReel(); else if (s === 'result') fishFree();
}
function fishCast() {
  if (ST.leaves < FISH_COST) { fpSay(`葉子幣不夠囉！拋一次竿要 ${FISH_COST} 🍃，去解題或做任務賺一點再來吧。`); toast(`拋竿需要 ${FISH_COST} 🍃`); sfx('bad'); return; }
  ST.leaves -= FISH_COST; hud();
  const f = fishToday(), bob = $('#fbob'), fx = $('#ffx'), rod = $('#frod');
  f.used++; save(); sfx('tap');
  FP.state = 'wait';
  $('#fq').innerHTML = ''; fpStatus('');
  if (rod) { rod.classList.remove('cast'); void rod.offsetWidth; rod.classList.add('cast'); }
  setTimeout(() => { const sc = $('#fpond'); if (sc && FP.state !== 'idle') sc.classList.add('fishing'); }, 950); // 甩竿動畫播完再隱藏魚竿
  /* 拋竿水花四格：小漣漪→大漣漪→水花→散開 */
  if (fx) { fx.hidden = false; ['rip1', 'rip2', 'splash1', 'splash2'].forEach((k, i) => setTimeout(() => { if (fx.isConnected) fx.src = `assets/fp-${k}.webp`; }, i * 170)); setTimeout(() => { if (fx.isConnected) fx.hidden = true; }, 810); }
  bob.hidden = false; bob.src = 'assets/fp-bob1.webp'; bob.className = 'fp-bob float drop';
  $('#fused').textContent = f.used; fpSay('浮標落水囉，眼睛盯緊，等它沉下去！'); fpBtn();
  const wait = 2000 + Math.random() * 3000;
  /* 等待中偶爾傾斜（不是上鉤） */
  if (Math.random() < .6 && wait > 2400) {
    FP.t3 = setTimeout(() => {
      if (FP.state !== 'wait' || !bob.isConnected) return;
      bob.src = 'assets/fp-bob2.webp'; bob.className = 'fp-bob tilt'; fpSay('浮標在晃，再等一下！');
      setTimeout(() => { if (FP.state === 'wait' && bob.isConnected) { bob.src = 'assets/fp-bob1.webp'; bob.className = 'fp-bob float'; } }, 750);
    }, 700 + Math.random() * (wait - 1500));
  }
  FP.t1 = setTimeout(fishBite, wait);
}
function fishBite() {
  const bob = $('#fbob'); if (!bob || FP.state !== 'wait') return;
  FP.state = 'bite'; sfx('ok');
  bob.src = 'assets/fp-bob3.webp'; bob.className = 'fp-bob bite';
  fpStatus('上鉤了！快收竿', 'hit'); fpSay('現在！快收竿！');
  const box = $('#fpond');
  if (box) for (let i = 0; i < 5; i++) { const b = document.createElement('i'); b.className = 'fp-bub fbite-bub'; b.style.left = `${33 + i * 7}%`; b.style.bottom = '36%'; b.style.animationDelay = `${i * .14}s`; box.appendChild(b); setTimeout(() => b.remove(), 2600); }
  const win = fishSt().practice ? 0 : (fishSt().total < 3 ? 4000 : 2500); // 前三次放寬到 4 秒
  if (win) FP.t2 = setTimeout(() => {
    if (!bob.isConnected || FP.state !== 'bite') return;
    FP.state = 'idle'; bob.hidden = true; fpStatus('');
    fpSay('魚游走啦，再試一次！'); sfx('bad'); fpBtn();
  }, win);
}
function fishReel() {
  fpClear();
  if (FP.state === 'wait') {
    FP.state = 'idle'; $('#fbob').hidden = true; fpStatus('');
    fpSay('等浮標沉下去再拉喔'); sfx('bad'); fpBtn(); return;
  }
  fishCatch();
}
function fishCatch() {
  const f = fishSt(), sp = fishPick(), cm = Math.round(sp.lo + Math.random() * (sp.hi - sp.lo));
  const rec = f.dex[sp.id] || (f.dex[sp.id] = { n: 0, best: 0 });
  const isNew = !rec.n, isBest = cm > rec.best;
  rec.n++; rec.best = Math.max(rec.best, cm); f.total++;
  const gain = isNew ? FISH_NEWGAIN : 0;
  if (gain) { ST.leaves += gain; hud(); }
  save(); sfx('win');
  if (sp.r >= 3) { try { celebrate(true); } catch (e) { } }
  FP.state = 'result';
  const bob = $('#fbob'), spl = $('#fsplash'); bob.hidden = true; fpStatus('');
  spl.hidden = false; spl.className = 'fp-splash go'; setTimeout(() => { if (spl.isConnected) spl.hidden = true; }, 900);
  const bub = sp.visitor ? Array.from({ length: 7 }, (_, i) => `<i class="fp-bub" style="left:${14 + i * 12}%;animation-delay:${(i * .18).toFixed(2)}s"></i>`).join('') : '';
  $('#fq').innerHTML = `${bub}<div class="fp-catch r${sp.r}">${isNew ? '<i class="fb-anim fp-new"><img src="assets/fnew.webp" alt="NEW"></i>' : ''}${fishImg(sp.img, 'fp-fish leap')}
    <b>${sp.n}</b>
    <span class="fp-meta">${fpChip(sp.r)}${sp.visitor ? '<i class="rar fp-vis">特別訪客</i>' : ''}<i>📏 ${cm} cm</i><i>📍 ${fishArea(sp)}</i></span>
    ${isNew ? '<i class="fnew">新魚種！已記入圖鑑</i>' : isBest ? '<i class="fnew">🏆 最大紀錄！</i>' : ''}
    <p class="fp-blurb">${sp.t}</p>${gain ? `<span class="fgain">+${gain} 🍃</span>` : ''}<button class="btn main fp-rel" id="frel" type="button">放回池塘</button></div>`;
  $('#frel').onclick = fpAct;
  fpSay(sp.visitor ? '哇！水面冒出銀色泡泡，是月光鯉魚來訪！' : '釣到啦！要不要把牠放回池塘呢？');
  fishTaskTick('catch', sp.id); fpRefreshSide(); fpBtn(); fishMile();
}
function fishMile() {
  const f = fishSt(), k = fishKinds(); f.mile = f.mile || {};
  let delay = 700;
  for (const b of (typeof MILESTONE_BADGES !== 'undefined' ? MILESTONE_BADGES : [])) {
    if (!b.auto || !b.id.startsWith('fish_') || mHas(b.id)) continue;
    if (b.count(mStats()) >= b.goal) { (ST.md ||= {})[b.id] = Date.now(); save(); const nm = b.name;
      setTimeout(() => { toast(`🏅 獲得釣魚徽章「${nm}」！已放入徽章收藏冊`); sfx('equip'); }, delay); delay += 900; }
  }
  if (k >= 10 && !f.mile.pool) { f.mile.pool = 1; save(); setTimeout(() => toast('✨ 奇幻祕池開放了！切換池塘去看看新魚吧'), delay + 500);
    const tab = document.querySelector('[data-fpond="fantasy"]'); if (tab) { tab.classList.remove('lock'); tab.innerHTML = '✨ 奇幻祕池'; } }
}
function fishFree() {
  if (FP.state !== 'result') return;
  sfx('tap'); FP.state = 'swim';
  const img = $('#fq .fp-fish'); if (img) { img.classList.remove('leap'); img.classList.add('dive'); }
  $('#fq').classList.add('fade');
  fishTaskTick('free'); fpRefreshSide();
  setTimeout(() => { const q = $('#fq'); if (q) { q.innerHTML = ''; q.classList.remove('fade'); } if (FP.state === 'swim') FP.state = 'idle'; fpSay('小魚游回池塘了，謝謝你！再釣一條吧？'); fpBtn(); }, 820);
}
function fishDex() {
  const f = fishSt();
  modal(`<h2>${fishImg('basket', 'fp-rodicon')}池塘圖鑑 <small class="dim">${fishKinds()}/${FISH.length}</small></h2>
    <div class="fdexgrid fp-dexgrid">${[...FISH].sort((a, b) => (a.img[0] === 'h') - (b.img[0] === 'h') || a.r - b.r).map(sp => { const d = f.dex[sp.id];
      return `<div class="fdex ${d ? 'got r' + sp.r : ''}"><div class="fp-dimg">${fishImg(sp.img, d ? '' : 'fp-lock')}</div><b>${d ? sp.n : '？？？'}</b><small class="farea">${fishArea(sp)}</small>${d ? `<small>×${d.n}・最大 ${d.best}cm</small>${fpChip(sp.r)}${sp.visitor ? '<i class="rar fp-vis">特別訪客</i>' : ''}<small class="fblurb">${sp.t}</small>` : `<small class="fclue">${fishHint(sp)}</small>`}</div>`; }).join('')}</div>
    <div class="row center"><button class="btn main" id="fdback">回釣魚池</button></div>`, 'fp-modal');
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
