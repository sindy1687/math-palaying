'use strict';
/* ================= 森林小樂園：釣魚・扭蛋機・小屋按讚 ================= */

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
  { id: 'lantern', n: '珊瑚燈籠魚', img: 'f14', r: 2, w: 9, lo: 12, hi: 28, t: '頭上提著珊瑚燈籠，夜裡會替迷路的小魚照路。' },
  { id: 'snow', n: '雪花魚', img: 'f15', r: 2, w: 9, lo: 10, hi: 26, t: '游過的地方，水面好像飄著小小的雪。' },
  { id: 'ribbon', n: '彩帶魚', img: 'f16', r: 2, w: 8, lo: 20, hi: 45, t: '長長的緞帶一飄，水裡就多了一道波浪。' },
  { id: 'gem', n: '寶石魚', img: 'f17', r: 3, w: 5, lo: 15, hi: 35, t: '肚子上的粉紅寶石，是池底的小星星送的。' },
  { id: 'cloud', n: '雲尾魚', img: 'f18', r: 3, w: 5, lo: 18, hi: 40, t: '尾巴是一朵蓬蓬的白雲，大家都說牠是從天上游下來的。' },
  { id: 'maple', n: '楓葉魚', img: 'f19', r: 3, w: 5, lo: 15, hi: 35, t: '把整個秋天的楓葉都印在身上了。' },
  { id: 'moon', n: '月光鯉魚', img: 'f05', r: 3, w: 3, lo: 25, hi: 55, t: '只在月亮出來的夜晚才會現身，是池塘的特別訪客。', visitor: 1 },
  { id: 'goldkoi', n: '金冠魚', img: 'f20', r: 4, w: 2, lo: 30, hi: 70, t: '頭上的小金皇冠，是池塘之王的證明。' },
  /* 真實世界魚種 */
  { id: 'goldfish', n: '金魚', img: 'f21', r: 0, w: 20, lo: 8, hi: 20, t: '橙紅色的大尾巴一搖一擺，是水裡的小明星。' },
  { id: 'nishiki', n: '錦鯉', img: 'f22', r: 2, w: 9, lo: 30, hi: 80, t: '紅白黑的花紋像穿著和服，游起來好優雅。' },
  { id: 'trout', n: '虹鱒', img: 'f23', r: 1, w: 16, lo: 20, hi: 45, t: '側身有一道粉紅彩虹帶，是山溪來的訪客。' },
  { id: 'clown', n: '小丑魚', img: 'f24', r: 2, w: 8, lo: 6, hi: 12, t: '橘白條紋超顯眼，平常最愛躲在珊瑚裡。' },
  { id: 'bluetang', n: '藍倒吊', img: 'f25', r: 2, w: 8, lo: 15, hi: 30, t: '藍藍的身體黃黃的尾巴，是海裡來遠足的小朋友。' },
  { id: 'starlight', n: '星光魚', img: 'f26', r: 4, w: 1.5, lo: 25, hi: 60, t: '深藍身上灑滿金色星星，只有最幸運的釣客見過牠。' },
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
  /* 奇幻祕池・幻彩魚群 */
  { id: 'moonpearl', n: '月牙珍珠魚', img: 'h21', r: 3, w: 4, lo: 15, hi: 45, t: '尾巴彎成一枚月牙，鱗片像珍珠一樣亮。' },
  { id: 'starveil', n: '星座絲尾魚', img: 'h22', r: 4, w: 1.5, lo: 30, hi: 70, t: '深藍的絲尾上繡著金色星座，游過像夜空在流動。' },
  { id: 'rainfan', n: '虹彩扇尾魚', img: 'h23', r: 3, w: 4, lo: 15, hi: 45, t: '展開大尾巴像一把彩虹扇，是祕池的舞蹈家。' },
  { id: 'rosepetal', n: '玫瑰花瓣魚', img: 'h24', r: 2, w: 8, lo: 12, hi: 35, t: '鰭是一片片玫瑰花瓣，游過的地方香香的。' },
  { id: 'aurorafin', n: '極光帆鰭魚', img: 'h25', r: 3, w: 4, lo: 15, hi: 45, t: '高高的帆鰭裡，流動著藍紫色的極光。' },
  { id: 'amethystfin', n: '紫晶鱗魚', img: 'h26', r: 4, w: 1.5, lo: 30, hi: 70, t: '每一片鱗都是紫水晶切面，光一照就閃成星河。' },
  { id: 'snowlace', n: '雪花蕾絲魚', img: 'h27', r: 3, w: 4, lo: 15, hi: 45, t: '尾巴是一朵雪花蕾絲，冬天也不融化。' },
  { id: 'sunsettail', n: '落日鳳尾魚', img: 'h28', r: 3, w: 4, lo: 15, hi: 45, t: '橘金的長尾像燃燒的晚霞，游起來像鳳凰。' },
  { id: 'jadelotus', n: '翡翠蓮尾魚', img: 'h29', r: 3, w: 4, lo: 15, hi: 45, t: '尾巴開成一朵翡翠蓮花，是祕池最安靜的居民。' },
  { id: 'porcelain', n: '青花瓷魚', img: 'h30', r: 3, w: 4, lo: 18, hi: 50, t: '青藍花紋像古董瓷器，尾巴上還有一座小涼亭。' },
];
const FRW = [3, 6, 12, 25, 60], FRN = ['常見', '少見', '稀有', '史詩', '傳說'];
const FISH_NEWGAIN = 10; // 新魚種見面禮（葉子幣主要靠每日任務）
const FISH_COST = 2; // 每次拋竿花費（收竿、看結果、放生免費；落空不退）
const FISH_LIMIT = 10; // 每日拋竿上限（兩座池塘共用，台灣時間凌晨重置）
const FISH_PRICE = [3, 7, 16, 16, 40]; // 放生觀察獎勵（依稀有度）：常見3・少見7・稀有16・特別40
const fishPrice = r => FISH_PRICE[r] || 3;
const FISH_TASKS = [
  { id: 'reel3', t: '成功收竿 3 次', goal: 3, ev: 'catch', gain: 15 },
  { id: 'time3', t: '準時收竿 3 次', goal: 3, ev: 'timely', gain: 15 },
  { id: 'free2', t: '放生 2 條魚', goal: 2, ev: 'free', gain: 15 },
  { id: 'kind2', t: '釣起 2 種不同的魚', goal: 2, ev: 'kinds', gain: 15 },
];
const fishImg = (k, cls = '') => `<img class="${cls}" src="assets/fp-${k}.webp" alt="" draggable="false">`;
const fishSt = () => ST.fish || (ST.fish = { dex: {}, total: 0, day: '', used: 0, pool: 'pond', practice: 0 });
const fishDay = () => (typeof twDate === 'function' ? twDate() : today()); // 台灣時間日期
const fishToday = () => { const f = fishSt(); if (f.day !== fishDay()) { f.day = fishDay(); f.used = 0; } return f; };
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
  if (tk.prog >= t.def.goal) { tk.done = 1; ST.leaves += t.def.gain; save(); hud(); toast(`每日任務完成！+${t.def.gain} 🍃`);
    const o = otterSt(); if (o.taskDay !== today()) { o.taskDay = today(); o.tix++; save(); setTimeout(() => toast('🎟️ 每日釣魚任務完成，獲得轉蛋券 1 張！'), 800); } }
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
function fishPull() { /* 多分頁：結算前先讀回共用存檔的釣魚紀錄與道具，避免兩邊重複計次／重複扣券 */
  try { const j = JSON.parse(localStorage.getItem(pkey(PL.cur)) || 'null'); if (j) { if (j.fish) ST.fish = j.fish; if (j.items) ST.items = j.items; } } catch (e) { }
}
const fishTix = () => (ST.items && ST.items.fishtix) || 0; // 釣魚券：優先扣券代替 2 🍃，券在時不受每日上限擋
function fishSettle(opId) { /* 原子結算：扣費（或扣券）＋扣次數＋抽魚＋入圖鑑一次完成；寫入失敗全部回滾，同 opId 重試回傳原結果 */
  fishPull();
  const f = fishToday();
  if (f.lastOp && f.lastOp.id === opId) return { ok: true, op: f.lastOp, again: 1 };
  const tix = fishTix();
  if (f.used >= FISH_LIMIT && !tix) return { ok: false, why: 'out' };
  if (!tix && ST.leaves < FISH_COST) return { ok: false, why: 'poor' };
  const bak = { leaves: ST.leaves, tix, used: f.used, total: f.total, esc: f.esc || 0, casts: f.casts || 0, dex: JSON.stringify(f.dex), lastOp: f.lastOp };
  try {
    const op = { id: opId, day: f.day };
    const hit = !f.total || bak.esc >= 2 || Math.random() >= .15; // 首次必中・連續兩次落空後必中・其餘 85%
    if (tix) { ST.items.fishtix = tix - 1; op.tix = 1; } else ST.leaves -= FISH_COST;
    f.used++; f.casts = bak.casts + 1;
    if (hit) {
      const sp = fishPick(), cm = Math.round(sp.lo + Math.random() * (sp.hi - sp.lo));
      const rec = f.dex[sp.id] || (f.dex[sp.id] = { n: 0, best: 0 });
      op.isNew = rec.n ? 0 : 1; op.isBest = cm > rec.best ? 1 : 0;
      rec.n++; rec.best = Math.max(rec.best, cm); f.total++; f.esc = 0;
      op.hit = 1; op.sp = sp.id; op.cm = cm;
      if (op.isNew) { ST.leaves += FISH_NEWGAIN; op.gain = FISH_NEWGAIN; }
    } else f.esc = bak.esc + 1;
    f.lastOp = op;
    if (!save()) throw 0;
    if (op.hit) { fishTaskTick('catch', op.sp); otterTick(op.isNew); fishMile(); }
    hud(); return { ok: true, op };
  } catch (e) { /* 寫入失敗：全部回滾，次數與券保留 */
    ST.leaves = bak.leaves; if (ST.items) ST.items.fishtix = bak.tix; f.used = bak.used; f.total = bak.total; f.esc = bak.esc; f.casts = bak.casts;
    try { f.dex = JSON.parse(bak.dex); } catch (_) { }
    f.lastOp = bak.lastOp; save(); hud();
    return { ok: false, why: 'save' };
  }
}
const FPOND_BGS = ['pond-dock', 'pond-lotus', 'pond-sakura', 'pond-moss', 'pond-maple', 'pond-rainbow', 'pond-bamboo', 'pond-night', 'pond-snow', 'pond-dock'];
const FP = { state: 'idle', t1: 0, t2: 0, t3: 0, amb: null, ambChk: 0, bgT: 0, bgIdx: 0, busy: 0, op: null };
const fpBgSrc = n => 'assets/' + (n.includes('/') ? n : n + '.webp');
function fpBgList() { const L = fishSt().pool === 'fantasy' && fishUnlocked() ? ['pond-cave'] : FPOND_BGS.slice(); if (typeof mbOpen === 'function' && mbOpen() && L.length > 1) L.unshift('mb/mb_pond.webp'); return L; }
function fpBgStart() { /* 池塘場景輪播：每 7 秒淡入下一張 */
  clearInterval(FP.bgT); FP.bgIdx = 0;
  const a = $('#fbg0'), b = $('#fbg1'); if (!a || !b) return;
  const list = fpBgList();
  a.src = fpBgSrc(list[0]); a.style.opacity = 1; b.style.opacity = 0;
  if (list.length < 2) return;
  FP.bgT = setInterval(() => {
    const a0 = $('#fbg0'), b0 = $('#fbg1'); if (!a0 || !b0) { clearInterval(FP.bgT); FP.bgT = 0; return; }
    FP.bgIdx = (FP.bgIdx + 1) % list.length;
    const show = +b0.style.opacity ? a0 : b0, hide = show === a0 ? b0 : a0;
    show.src = fpBgSrc(list[FP.bgIdx]); show.style.opacity = 1; hide.style.opacity = 0;
  }, 7000);
}
const fpChip = r => `<i class="rar r${r}">${FRN[r]}</i>`;
const fpClear = () => { clearTimeout(FP.t1); clearTimeout(FP.t2); clearTimeout(FP.t3); };
const pondTabs = () => `<div class="fp-ponds" role="tablist">
    <button class="fp-pondtab ${fishSt().pool !== 'fantasy' ? 'on' : ''}" data-fpond="pond" type="button" role="tab">🏞 森林池塘</button>
    <button class="fp-pondtab ${fishSt().pool === 'fantasy' ? 'on' : ''} ${fishUnlocked() ? '' : 'lock'}" data-fpond="fantasy" type="button" role="tab">✨ 奇幻祕池${fishUnlocked() ? '' : ` 🔒 <small>${fishKinds()}/10</small>`}</button>
    <button class="fp-pondtab fp-snd" id="fsnd" type="button" aria-pressed="${fishSt().mute ? 'true' : 'false'}" title="釣魚聲音">${fishSt().mute ? '🔇' : '🔊'}</button>
  </div>`;
function fpStats() {
  const f = fishToday(), tk = fishTask(), pct = Math.round(tk.prog / tk.def.goal * 100);
  return `<div class="fp-card fp-task fp-taskm"><h3>每日任務</h3><b>${tk.def.t}</b><div class="fp-bar"><i style="width:${pct}%"></i></div><small>${tk.done ? '已完成！' : `${tk.prog}／${tk.def.goal}・領 ${tk.def.gain} 🍃`}</small></div><div class="fpstat"><b id="fused">${f.used}</b><span>今日拋竿</span></div><div class="fpstat"><b>${f.total}</b><span>累計釣到</span></div><button class="fpstat fp-howm" id="fhow" type="button"><b>📖</b><span>釣魚說明</span></button>`;
}
function fpSide() {
  const f = fishSt(), kinds = fishKinds();
  return `<button class="fp-card fp-dexbtn" id="fdex" type="button">${fishImg('basket', 'fp-basket')}<span><h3>池塘圖鑑</h3><b>${kinds}／${FISH.length} 種</b><small>累計釣到 ${f.total} 隻</small></span></button>
    <button class="fp-card fp-otcard" id="fotter" type="button"><img class="fp-otimg" src="assets/${fp2On() ? 'fish2/gacha' : 'gacham-a'}.webp" alt=""><span><h3>水獺扭蛋攤</h3><b>轉蛋券 ×${otterSt().tix}</b><small>本期主題：把池塘帶回家</small></span></button>
    <button class="fp-card fp-obscard" id="fobs" type="button"><i>📓</i><span><h3>水獺觀察簿</h3><b>今日觀察 ${obsSt().prog}／${OBS_GOAL}</b><small>幫水獺做紀錄，集觀察章</small></span></button>`;
}
/* 設計稿版（2026-12-23）：寬螢幕用 assets/fish2/frame.webp 外框＋場景框疊層；手機寬度維持原版排版 */
const fp2On = () => !!document.querySelector('#mbox.fp2');
function fpRefreshSide() {
  $('#fpside').innerHTML = fpSide(); const st = $('#fpstats'); if (st) st.innerHTML = fpStats();
  $('#fdex').onclick = () => { sfx('tap'); fpClear(); fishDex(); };
  const fo = $('#fotter'); if (fo) fo.onclick = () => otterGacha();
  const fh = $('#fhow'); if (fh) fh.onclick = () => { sfx('tap'); fishHow(); };
  const fb = $('#fobs'); if (fb) fb.onclick = () => { sfx('tap'); obsBook(); };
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
  const s = FP.state, rod = fishImg('rod', 'fpb-rod'), tix = fishTix();
  const poor = !tix && ST.leaves < FISH_COST, out = s === 'idle' && fishToday().used >= FISH_LIMIT && !tix;
  b.innerHTML = FP.busy ? `${rod}釣魚中……` : out ? `🌙 今天的 ${FISH_LIMIT} 次已用完，明天再來！` : s === 'idle' ? (tix ? `${rod}拋竿 <i class="fpcost">🎟️ 券×${tix}</i>` : poor ? `需要 ${FISH_COST} 枚葉子幣` : `${rod}拋竿 <i class="fpcost">2 🍃</i>`) : s === 'result' ? `${fishImg('basket', 'fpb-rod')}放回池塘` : s === 'wait' ? `${rod}等待咬餌…` : `${rod}收竿！`;
  b.disabled = FP.busy || s === 'swim' || out;
  b.classList.toggle('fp-reel', s === 'bite');
  b.classList.toggle('fp-wait', s === 'wait');
  b.classList.toggle('fp-poor', out || (s === 'idle' && poor));
  b.classList.toggle('fp-out', out);
  fpBal();
  if (s === 'idle') { const sc = $('#fpond'); if (sc) sc.classList.remove('fishing'); }
}
function fpStatus(t, cls = '') { const e = $('#fbite'); if (e) { e.textContent = t; e.className = 'fp-bite' + (t ? ' show ' + cls : ''); } }
const fpBal = () => { const lf = $('#fleaf'); if (lf) lf.textContent = ST.leaves; const rm = $('#frem'); if (rm) rm.textContent = Math.max(0, FISH_LIMIT - fishToday().used); const tx = $('#ftix'); if (tx) tx.textContent = fishTix(); };
function fpLoc() {
  const fan = fishSt().pool === 'fantasy' && fishUnlocked(), sc = $('#fpond');
  if (sc) sc.classList.toggle('fantasy', fan);
  const e = $('#floc'); if (e) e.textContent = fan ? '水晶洞池' : '森林池塘';
  const sp = $('#fsparks'); if (sp) sp.innerHTML = fan ? '<i></i><i></i><i></i>' : '';
}
function fishOpen() {
  sfx('tap'); fpClear(); FP.state = 'idle';
  const f = fishToday(), fantasy = f.pool === 'fantasy' && fishUnlocked(), fp2 = !matchMedia('(max-width:760px)').matches;
  modal(`<h2 class="fp-title">${fishImg('rod', 'fp-rodicon')}森林釣魚池</h2>
    <div class="fp-wrap">
      <div class="fp-main">
        ${pondTabs()}
        <div class="fp-scene${fantasy ? ' fantasy' : ''}" id="fpond">
          <img class="fp-pondimg" id="fbg0" src="${fpBgSrc(fpBgList()[0])}" alt="" draggable="false">
          <img class="fp-pondimg" id="fbg1" src="${fpBgSrc(fpBgList()[0])}" alt="" draggable="false" style="opacity:0">
          <span class="fp-loc" id="floc">${fantasy ? '水晶洞池' : '森林池塘'}</span>
          <span id="fsparks">${fantasy ? '<i></i><i></i><i></i>' : ''}</span>
          <img class="fp-rip" src="assets/fp-rip1.webp" alt="" draggable="false">
          <img class="fp-rodcast" id="frod" src="assets/fp-rod.webp" alt="" draggable="false">
          <img class="fp-fx" id="ffx" src="assets/fp-rip1.webp" alt="" draggable="false" hidden>
          <img class="fp-bob" id="fbob" src="assets/fp-bob1.webp" alt="浮標" draggable="false" hidden>
          <img class="fp-splash" id="fsplash" src="assets/fp-splash2.webp" alt="" draggable="false" hidden>
          <div class="fp-otter2">${fishImg('otter')}<div class="fp-bubble2" id="fp-say">準備好了就拋竿吧！</div></div>
          <div class="fp-bite" id="fbite" role="status" aria-live="assertive"></div>
        </div>
        <div class="fp-actrow"><button class="btn main" id="fcast" type="button">拋竿</button><span class="fphint2">🍃 餘額 <b id="fleaf">${ST.leaves}</b> 枚</span><span class="fphint2">🎣 今日剩餘 <b id="frem">${Math.max(0, FISH_LIMIT - f.used)}</b>／${FISH_LIMIT}</span><span class="fphint2">🎟️ 釣魚券 <b id="ftix">${fishTix()}</b> 張</span></div>
        <p class="fphint">也可按空白鍵</p>
        <div class="fp-stats" id="fpstats"></div>
        <div class="fp-result" id="fq"></div>
      </div>
      <aside class="fp-side" id="fpside"></aside>
    </div>${fp2 ? '<img class="fp2-sf" src="assets/fish2/scene_frame.webp" alt="" draggable="false">' : ''}`, fp2 ? 'fp-modal fp2' : 'fp-modal');
  fpRefreshSide(); fpAmbStart(); fpBgStart(); $('#fcast').onclick = fpAct; fpBtn();
  const lop = f.lastOp; // 上次已結算但還沒處理的結果：釣到未放生→補播領取卡；落空→提示一次
  if (lop && lop.hit && !lop.rel) fishReveal(lop);
  else if (lop && !lop.hit && !lop.shown) { lop.shown = 1; save(); fpSay('上次拋竿沒有釣到魚，次數已經結算囉！再試一次吧？'); }
  document.querySelectorAll('[data-fpond]').forEach(b => b.onclick = () => {
    sfx('tap'); const f = fishSt();
    if (b.dataset.fpond === 'fantasy' && !fishUnlocked()) { toast(`圖鑑收集滿 10 種就能解鎖奇幻祕池！現在 ${fishKinds()}/10`); return; }
    if (f.pool === b.dataset.fpond) return;
    fpClear(); FP.state = 'idle'; f.pool = b.dataset.fpond; save();
    const bob = $('#fbob'); if (bob) bob.hidden = true; $('#fq').innerHTML = ''; fpStatus('');
    fpLoc();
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
  if (FP.busy) return; // 連點只結算一次
  FP.busy = 1; fpBtn();
  const opId = 'fp' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const r = fishSettle(opId); // 扣費＋扣次數＋抽魚＋入圖鑑一次完成
  FP.busy = 0;
  const f = fishToday();
  if (!r.ok) {
    if (r.why === 'out') fpSay(`今天的 ${FISH_LIMIT} 次用完囉！🛍️ 商城（雜貨舖）有賣釣魚券，用券還能再釣～`);
    else if (r.why === 'poor') { fpSay('完成今日任務或挑戰關卡，就能再賺葉子幣喔！'); toast(`拋竿需要 ${FISH_COST} 🍃`); }
    else { fpSay('這次釣魚未完成，次數已保留'); toast('🎣 這次釣魚未完成，次數已保留'); }
    sfx('bad'); fpBtn(); return;
  }
  FP.op = r.op; sfx('tap'); hud(); fpBal();
  const bob = $('#fbob'), fx = $('#ffx'), rod = $('#frod');
  FP.state = 'wait';
  $('#fq').innerHTML = ''; fpStatus('');
  if (rod) { rod.classList.remove('cast'); void rod.offsetWidth; rod.classList.add('cast'); }
  setTimeout(() => { const sc = $('#fpond'); if (sc && FP.state !== 'idle') sc.classList.add('fishing'); }, 950); // 甩竿動畫播完再隱藏魚竿
  /* 拋竿水花四格：小漣漪→大漣漪→水花→散開 */
  if (fx) { fx.hidden = false; ['rip1', 'rip2', 'splash1', 'splash2'].forEach((k, i) => setTimeout(() => { if (fx.isConnected) fx.src = `assets/fp-${k}.webp`; }, i * 170)); setTimeout(() => { if (fx.isConnected) fx.hidden = true; }, 810); }
  bob.hidden = false; bob.src = 'assets/fp-bob1.webp'; bob.className = 'fp-bob float drop';
  $('#fused').textContent = f.used; fpSay('看著浮標，再等一下！'); fpBtn();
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
  fpStatus('浮標沉了！快收竿', 'hit'); fpSay('浮標沉了！快收竿！');
  const box = $('#fpond');
  if (box) for (let i = 0; i < 5; i++) { const b = document.createElement('i'); b.className = 'fp-bub fbite-bub'; b.style.left = `${33 + i * 7}%`; b.style.bottom = '36%'; b.style.animationDelay = `${i * .14}s`; box.appendChild(b); setTimeout(() => b.remove(), 2600); }
  const win = (fishSt().total < 3 ? 4000 : 2500); // 前三次放寬到 4 秒
  if (win) FP.t2 = setTimeout(() => {
    if (!bob.isConnected || FP.state !== 'bite') return;
    fpSay('錯過收竿時機了！不過結果早就抽好，幫你揭曉：'); fishReveal(fishSt().lastOp);
  }, win);
}
function fishReel() {
  fpClear();
  if (FP.state === 'wait') { // 太早收竿：結果已抽好，照樣揭曉
    fpSay('等浮標沉下去再拉會更好喔！'); fishReveal(fishSt().lastOp); return;
  }
  if (FP.state !== 'bite') return;
  const f = fishSt();
  f.tcasts = (f.tcasts || 0) + 1; save(); fishTaskTick('timely'); fpRefreshSide();
  fishReveal(f.lastOp);
}
function fishReveal(op) { /* 動畫只是重播：結果在拋竿時已抽好並寫入圖鑑 */
  FP.op = op || null;
  const f = fishSt();
  const bob = $('#fbob'), spl = $('#fsplash'), sc = $('#fpond');
  if (bob) bob.hidden = true;
  fpStatus(''); if (sc) sc.classList.remove('fishing');
  if (!op || !op.hit) { /* 落空：魚溜走了 */
    FP.state = 'idle'; FP.sp = null; sfx('bad');
    if (spl) { spl.hidden = false; spl.className = 'fp-splash go'; setTimeout(() => { if (spl.isConnected) spl.hidden = true; }, 900); }
    fpSay(`這次沒釣到，魚先游走了。🎣 今日剩餘 ${Math.max(0, FISH_LIMIT - f.used)}／${FISH_LIMIT}，再拋一竿吧！`); fpBtn();
    setTimeout(() => toast('📓 魚溜走了？到「水獺觀察簿」做題吧！'), 1300);
    return;
  }
  const sp = FISH.find(s => s.id === op.sp) || FISH[0], cm = op.cm, isNew = !!op.isNew, isBest = !!op.isBest, gain = op.gain || 0;
  FP.sp = sp; FP.lastSp = sp;
  sfx('win');
  if (sp.r >= 3) { try { celebrate(true); } catch (e) { } }
  FP.state = 'result';
  if (spl) { spl.hidden = false; spl.className = 'fp-splash go'; setTimeout(() => { if (spl.isConnected) spl.hidden = true; }, 900); }
  const bub = sp.visitor ? Array.from({ length: 7 }, (_, i) => `<i class="fp-bub" style="left:${14 + i * 12}%;animation-delay:${(i * .18).toFixed(2)}s"></i>`).join('') : '';
  $('#fq').innerHTML = `${bub}<div class="fp-catch r${sp.r}">${isNew ? '<i class="fb-anim fp-new"><img src="assets/fnew.webp" alt="NEW"></i>' : ''}${fishImg(sp.img, 'fp-fish leap')}
    <b>${sp.n}</b>
    <span class="fp-meta">${fpChip(sp.r)}${sp.visitor ? '<i class="rar fp-vis">特別訪客</i>' : ''}<i>📏 ${cm} cm</i><i>📍 ${fishArea(sp)}</i><i>🎣 剩餘 ${Math.max(0, FISH_LIMIT - f.used)}／${FISH_LIMIT}</i></span>
    ${isNew ? '<i class="fnew">新魚種！已記入圖鑑</i>' : isBest ? '<i class="fnew">🏆 最大紀錄！</i>' : ''}
    <p class="fp-blurb">${sp.t}</p>${gain ? `<span class="fgain">+${gain} 🍃</span>` : ''}<button class="btn main fp-rel" id="frel" type="button">放回池塘・領取 <i class="fpgain">${fishPrice(sp.r)} 🍃</i></button><button class="btn fp-rec" id="frec" type="button">📓 幫水獺做紀錄</button></div>`;
  $('#frel').onclick = fpAct; const rc = $('#frec'); if (rc) rc.onclick = () => { sfx('tap'); fishFree(); setTimeout(() => { const idx = obsSt().qs.findIndex(x => !x.done); idx >= 0 ? obsQ(idx) : obsBook(); }, 900); };
  fpSay(sp.visitor ? '哇！水面冒出銀色泡泡，是月光鯉魚來訪！' : '釣到啦！要不要把牠放回池塘呢？');
  fpRefreshSide(); fpBtn();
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
  const sp = FP.sp, gain = sp ? fishPrice(sp.r) : 0; FP.sp = null;
  const lop = fishSt().lastOp; if (lop && sp && lop.sp === sp.id) lop.rel = 1;
  if (gain) ST.leaves += gain;
  save(); if (gain) { hud(); fpBal(); }
  const img = $('#fq .fp-fish'); if (img) { img.classList.remove('leap'); img.classList.add('dive'); }
  $('#fq').classList.add('fade');
  fishTaskTick('free'); fpRefreshSide();
  setTimeout(() => { const q = $('#fq'); if (q) { q.innerHTML = ''; q.classList.remove('fade'); } if (FP.state === 'swim') FP.state = 'idle'; fpSay(gain ? `小魚游回池塘了，謝謝你！觀察獎勵 +${gain} 🍃，再釣一條吧？` : '小魚游回池塘了，謝謝你！再釣一條吧？'); fpBtn(); }, 820);
}
function fishHow() {
  const f = fishSt(), tc = f.tcasts || 0, rate = tc ? Math.round(f.total / tc * 100) : 0;
  const tierN = ['常見', '少見', '稀有', '特別'], tierW = [65, 25, 9, 1];
  const inTier = (r, t) => t === 0 ? r === 0 : t === 1 ? r === 1 : t === 2 ? (r === 2 || r === 3) : r === 4;
  modal(`<h2>${fishImg('rod', 'fp-rodicon')}玩法說明</h2>
    <h3 class="fph3">釣到魚的機率</h3>
    <p class="otnote">浮標沉下去代表有魚咬餌。準時收竿大多能釣到魚，偶爾也會看到魚掙脫、游回水裡。</p>
    <table class="otodds"><tr><th>拋竿結果</th><th>釣到魚</th><th>沒釣到魚</th></tr>
      <tr><td>第一次拋竿</td><td class="otw">100%</td><td>0%</td></tr>
      <tr><td>一般拋竿</td><td class="otw">85%</td><td>15%</td></tr>
      <tr><td>連續落空兩次後</td><td class="otw">100%</td><td>0%</td></tr></table>
    <p class="otnote"><b>避免連續落空</b>：連續兩次沒釣到，下一次拋竿就一定釣到。</p>
    <p class="otnote">按下拋竿的瞬間，扣費、扣次數、抽魚一次完成，魚馬上記進圖鑑；之後的浮標與收竿動畫只是重播結果，提早收竿、錯過時機或中途關掉視窗都不影響已到手的魚。想拿「準時收竿」任務進度，還是要在浮標沉下去時收竿喔（有 <b>2.5 秒</b>，前三次放寬到 <b>4 秒</b>）。</p>
    <p class="otnote">咬餌時會顯示「浮標沉了！快收竿」。釣到的魚可以「放回池塘」領觀察獎勵，或繼續收在圖鑑裡。</p>
    ${tc ? `<p class="othello">📊 你目前準時收竿 ${tc} 次・釣到 ${f.total} 隻・準時率 ${rate}%</p>` : ''}
    <h3 class="fph3">成功後抽魚種</h3>
    <table class="otodds"><tr><th>稀有度</th><th>機率</th><th>魚種範例</th></tr>
      ${tierN.map((n, t) => `<tr><td><b>${n}</b></td><td class="otw">${tierW[t]}%</td><td class="otit">${FISH.filter(s => inTier(s.r, t)).slice(0, 3).map(s => `<div>${s.n}</div>`).join('')}</td></tr>`).join('')}</table>
    <p class="otnote">教學第一次成功固定釣到<b>橘點小魚</b>。之後每次釣到魚，再依所在池塘抽選魚種，表中的機率是每個稀有度的總機率，<b>以成功釣到魚為前提</b>。同一座池塘中，同級的魚平分該級機率。釣到重複的魚也算成功，照樣可以放生並累計任務進度。</p>
    <p class="othello">💰 每拋一次竿要 <b>2 枚葉子幣</b>，收竿、看結果、放生都免費；落空的拋竿不退回。<b>每天最多拋竿 ${FISH_LIMIT} 次</b>，兩座池塘共用，台灣時間凌晨 0 點重置。把魚放回池塘，小水獺會發「觀察獎勵」：常見 +3・少見 +7・稀有 +16・特別 +40 枚。每日釣魚任務送轉蛋券，平時釣魚賺葉子幣！<br>🎟️ 上方「🛍️ 商城（雜貨舖）」有賣<b>釣魚券</b>：有券時拋竿優先扣券、不扣葉子幣，每天 ${FISH_LIMIT} 次用完後也能繼續釣。<br>📓 釣到魚或魚溜走時，可以打開「水獺觀察簿」做觀察任務，一天 3 題、答錯有提示；做完領觀察章集點換獎勵。</p>
    <div class="row center"><button class="btn main" id="fhback">回釣魚池</button></div>`, 'fp-modal');
  $('#fhback').onclick = fishOpen;
}
/* ---------- 水獺觀察簿：釣到魚變成數學題 ---------- */
const OBS_BAND = () => (ST.grade || 4) <= 2 ? 'count' : (ST.grade || 4) <= 4 ? 'measure' : (ST.grade || 6) <= 6 ? 'frac' : 'data';
const OBS_NAME = { count: '🔢 數一數', measure: '📏 量一量', frac: '🍰 算一算', data: '📊 讀一讀資料' };
const OBS_GOAL = 3;
const obsR = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const obsSt = () => { const f = fishSt(), d = today(); if (!f.obs || f.obs.day !== d) f.obs = { day: d, prog: 0, qs: obsGen() }; return f.obs; };
function obsGen() {
  const band = OBS_BAND(), mk = [];
  for (let i = 0; i < OBS_GOAL; i++) {
    if (band === 'count') { const a = obsR(3, 6), b = obsR(2, 4); mk.push({ t: 'count', a, b, ans: a + b, done: 0 }); }
    else if (band === 'measure') { mk.push({ t: 'measure', len: obsR(5, 15), done: 0 }); }
    else if (band === 'frac') { const T = [8, 10, 12][obsR(0, 2)], P = obsR(2, Math.min(4, T - 3)); mk.push({ t: 'frac', T, P, done: 0 }); }
    else { let ca, ha, cb, hb; do { ca = obsR(8, 12); ha = obsR(4, 8); cb = obsR(8, 12); hb = obsR(4, 8); } while (Math.abs(ha / ca - hb / cb) < .08); mk.push({ t: 'data', ca, ha, cb, hb, done: 0 }); }
  }
  return mk;
}
const obsFish = () => FP.lastSp || (FISH.find(s => fishSt().dex[s.id] && s.img[0] === 'f') || FISH[0]);
function obsBook() {
  const o = obsSt(), f = fishSt(), sn = f.stampN || 0;
  modal(`<h2>📓 水獺觀察簿</h2><p class="othello">幫小水獺把釣魚紀錄整理好！一天 ${OBS_GOAL} 題觀察任務，答錯可以看提示再試。做完領觀察章，集章換特別獎勵。</p>
    <div class="obrows">${o.qs.map((q, i) => `<div class="obrow ${q.done ? 'ok' : ''}"><b>第 ${i + 1} 題</b><span>${OBS_NAME[q.t]}</span>${q.done ? '<i class="obok">✓ 完成</i>' : `<button class="btn sm main" data-ob="${i}">開始</button>`}</div>`).join('')}</div>
    <p class="othello">今日觀察 ${o.prog}／${OBS_GOAL} ・ 觀察章 ${sn} 枚${f.stampDay === today() ? '（今天已領）' : ''}</p>
    <div class="obgoal"><span>🎁 集章獎勵</span>
      <div class="obg ${sn >= 3 ? 'ok' : ''}">3 章 → 魚圖鑑封面${sn >= 3 ? ' ✓' : `（還差 ${3 - sn}）`}</div>
      <div class="obg ${sn >= 5 ? 'ok' : ''}">5 章 → 小屋魚形尺${sn >= 5 ? ' ✓' : `（還差 ${5 - sn}）`}</div></div>
    <div class="row center"><button class="btn" id="obback">回釣魚池</button></div>`, 'fp-modal');
  $('#obback').onclick = fishOpen;
  document.querySelectorAll('[data-ob]').forEach(b => b.onclick = () => { sfx('tap'); obsQ(+b.dataset.ob); });
}
function obsQ(i) {
  const o = obsSt(), q = o.qs[i]; if (!q || q.done) return obsBook();
  const sp = obsFish(), just = FP.sp === sp ? '<p class="othello">用剛釣到的魚做紀錄！</p>' : '';
  let body = '', init = () => { };
  if (q.t === 'count') {
    body = `<p class="obask">荷葉旁有 <b>${q.a}</b> 條魚，又游來 <b>${q.b}</b> 條，現在有幾條？</p>
      <div class="obcount">${[...Array(q.a + q.b)].map((_, n) => `<button class="obf ${n >= q.a ? 'new' : ''}" data-f="${n}" type="button">${fishImg(sp.img)}<i>${n + 1}</i></button>`).join('')}</div>
      <div class="obopts">${[q.ans - 1, q.ans, q.ans + 1, q.ans + 2].sort(() => Math.random() - .5).map(v => `<button class="btn obopt" data-v="${v}">${v}</button>`).join('')}</div>`;
    init = () => { document.querySelectorAll('.obf').forEach(b => b.onclick = () => b.classList.toggle('cnt')); document.querySelectorAll('.obopt').forEach(b => b.onclick = () => { window._OB.pick = +b.dataset.v; obsChk(); }); };
  } else if (q.t === 'measure') {
    const SC = 14, w = q.len * SC;
    body = `<p class="obask">拖動尺，把 <b>0 刻度</b>對準魚嘴，再讀出魚尾的刻度。這條魚有多長？</p>
      <div class="obtank" id="obtank"><div class="obfish" id="obfish" style="width:${w}px">${fishImg(sp.img)}</div>
        <div class="obrule" id="obrule" style="left:${obsR(40, 180)}px">${[...Array(16)].map((_, n) => `<i style="left:${n * SC}px">${n % 5 === 0 ? `<b>${n}</b>` : ''}</i>`).join('')}<em>cm</em></div></div>
      <div class="row center obans"><input class="num obnum" id="obn" type="number" inputmode="numeric" placeholder="幾公分"> cm <button class="btn main" id="obgo">寫下紀錄</button></div>`;
    init = () => {
      const rule = $('#obrule'), fish = $('#obfish'), tank = $('#obtank'); let drag = null;
      rule.addEventListener('pointerdown', e => { drag = e.clientX - rule.offsetLeft; rule.setPointerCapture(e.pointerId); });
      rule.addEventListener('pointermove', e => { if (drag === null) return; const fl = fish.offsetLeft + 4; rule.style.left = Math.max(0, Math.min(tank.clientWidth - rule.offsetWidth, e.clientX - drag)) + 'px'; rule.classList.toggle('ob-ok', Math.abs(rule.offsetLeft - fl) <= 6); });
      rule.addEventListener('pointerup', () => { const fl = fish.offsetLeft + 4; if (Math.abs(rule.offsetLeft - fl) <= 6) { rule.style.left = fl + 'px'; rule.classList.add('ob-ok'); } drag = null; });
      $('#obgo').onclick = obsChk;
    };
  } else if (q.t === 'frac') {
    const other = FISH.find(s => s.img !== sp.img && s.img[0] === 'f') || FISH[1];
    const cells = [...Array(q.P)].fill(sp.img).concat([...Array(q.T - q.P)].fill(other.img)).sort(() => Math.random() - .5);
    body = `<p class="obask">觀察卡上有 <b>${q.T}</b> 條魚，其中 ${q.P} 條是<b>${sp.n}</b>。${sp.n}占全部的幾分之幾？</p>
      <p class="obhint2">先點一點，把 ${sp.n} 圈起來，再填分數。</p>
      <div class="obgrid">${cells.map((im, n) => `<button class="obf ${im === sp.img ? 'tgt' : ''}" type="button">${fishImg(im)}</button>`).join('')}</div>
      <div class="row center obans"><input class="num obnum" id="obn" type="number" inputmode="numeric" placeholder="分子"><b class="obfrac">／</b><input class="num obnum" id="obd" type="number" inputmode="numeric" placeholder="分母"><button class="btn main" id="obgo">寫下紀錄</button></div>`;
    init = () => { document.querySelectorAll('.obf').forEach(b => b.onclick = () => b.classList.toggle('cnt')); $('#obgo').onclick = obsChk; };
  } else {
    const rA = Math.round(q.ha / q.ca * 100), rB = Math.round(q.hb / q.cb * 100), win = q.ha / q.ca > q.hb / q.cb ? 'a' : 'b';
    q.win = win; q.rate = win === 'a' ? rA : rB;
    body = `<p class="obask">哪座池塘在這份紀錄中的<b>成功率</b>較高？（成功率＝釣到÷拋竿×100%）</p>
      <div class="obdata"><div class="obcard" data-p="a"><h4>🏞 森林池塘</h4><b>${q.ca}</b><span>次拋竿</span><b class="obgood">${q.ha}</b><span>條釣到</span><i>成功率：? %</i></div>
        <div class="obcard" data-p="b"><h4>✨ 奇幻祕池</h4><b>${q.cb}</b><span>次拋竿</span><b class="obgood">${q.hb}</b><span>條釣到</span><i>成功率：? %</i></div></div>
      <div class="row center obans"><button class="btn obpick" data-pick="a">🏞 森林池塘</button><button class="btn obpick" data-pick="b">✨ 奇幻祕池</button><input class="num obnum" id="obn" type="number" inputmode="numeric" placeholder="成功率"> % <button class="btn main" id="obgo">寫下紀錄</button></div>`;
    init = () => { document.querySelectorAll('.obpick,.obcard').forEach(b => b.onclick = () => { document.querySelectorAll('.obpick,.obcard').forEach(x => x.classList.toggle('on', (x.dataset.pick || x.dataset.p) === (b.dataset.pick || b.dataset.p))); }); $('#obgo').onclick = obsChk; };
  }
  const hints = { count: '可以一條一條點著數：把每條魚都點一次，最後一個號碼就是答案。', measure: '先把尺的 0 刻度對準魚嘴（尺會變綠色），再看看魚尾停在幾公分。', frac: `先圈出 ${sp.n}，圈到的數量是分母的全部中的「分子」，全部魚的數量是「分母」。`, data: '成功率＝釣到÷拋竿×100%。分別算算兩座池塘，再比比看。' };
  window._OB = { i, q };
  modal(`<h2>${OBS_NAME[q.t]}<small class="dim">今日觀察 ${o.prog}／${OBS_GOAL}</small></h2>${just}
    <div class="obcardbox">${body}</div>
    <p class="obhint" id="obhint"></p>
    <div class="row center"><button class="btn" id="obquit">回觀察簿</button></div>`, 'fp-modal');
  init();
  window._OB.hint = hints[q.t];
  $('#obquit').onclick = obsBook;
}
function obsChk() {
  const { i, q, hint } = window._OB, he = $('#obhint');
  let ok = false;
  if (q.t === 'count') ok = window._OB.pick === q.ans;
  else if (q.t === 'measure') ok = Math.round(+$('#obn').value) === q.len && $('#obrule').classList.contains('ob-ok');
  else if (q.t === 'frac') { const n = +$('#obn').value, d = +$('#obd').value, selT = document.querySelectorAll('.obf.tgt.cnt').length, selO = document.querySelectorAll('.obf:not(.tgt).cnt').length; ok = selT === q.P && selO === 0 && d > 0 && n * q.T === d * q.P; }
  else { const p = (document.querySelector('.obpick.on') || {}).dataset ? document.querySelector('.obpick.on').dataset.pick : ''; ok = p === q.win && +$('#obn').value === q.rate; }
  if (!ok) { sfx('bad'); if (he) { he.textContent = '💡 ' + hint; he.classList.add('show'); } return; }
  const o = obsSt(), f = fishSt(); q.done = 1; o.prog++; save(); sfx('win');
  let extra = '';
  if (o.prog >= OBS_GOAL && f.stampDay !== today()) { f.stampDay = today(); f.stampN = (f.stampN || 0) + 1; save(); extra = `<p class="othello">🏅 今天的觀察任務都完成了！獲得<b>觀察章 ×1</b>（現在共 ${f.stampN} 枚）</p>`; setTimeout(() => toast('🏅 獲得觀察章！'), 500);
    if (f.stampN >= 3 && !f.obscover) { f.obscover = 1; save(); setTimeout(() => toast('✨ 解鎖「魚圖鑑封面」！'), 1400); }
    if (f.stampN >= 5 && !ST.owned.fishruler) { ST.owned.fishruler = 1; save(); setTimeout(() => toast('📏 解鎖「魚形尺」！已放進小屋背包'), 2200); } }
  modal(`<h2>✅ 紀錄完成！</h2><p class="othello">小水獺把這筆資料收進觀察簿了。今日觀察 ${o.prog}／${OBS_GOAL}</p>${extra}
    <div class="row center">${o.qs.some(x => !x.done) ? '<button class="btn main" id="obnext">下一題</button>' : ''}<button class="btn" id="obquit">回觀察簿</button></div>`, 'fp-modal');
  if ($('#obnext')) $('#obnext').onclick = () => obsQ(o.qs.findIndex(x => !x.done));
  $('#obquit').onclick = obsBook;
}
function fishDex() {
  const f = fishSt();
  modal(`<h2>${fishImg('basket', 'fp-rodicon')}${f.obscover ? '✨' : ''}池塘圖鑑 <small class="dim">${fishKinds()}/${FISH.length}${f.obscover ? '・觀察家的圖鑑' : ''}</small></h2>
    <div class="fdexgrid fp-dexgrid">${[...FISH].sort((a, b) => (a.img[0] === 'h') - (b.img[0] === 'h') || a.r - b.r).map(sp => { const d = f.dex[sp.id];
      return `<div class="fdex ${d ? 'got r' + sp.r : ''}"><div class="fp-dimg">${fishImg(sp.img, d ? '' : 'fp-lock')}</div><b>${d ? sp.n : '？？？'}</b><small class="farea">${fishArea(sp)}</small>${d ? `<small>×${d.n}・最大 ${d.best}cm</small>${fpChip(sp.r)}${sp.visitor ? '<i class="rar fp-vis">特別訪客</i>' : ''}<small class="fblurb">${sp.t}</small>` : `<small class="fclue">${fishHint(sp)}</small>`}</div>`; }).join('')}</div>
    <div class="row center"><button class="btn main" id="fdback">回釣魚池</button></div>`, 'fp-modal');
  $('#fdback').onclick = fishOpen;
}

/* ================= 🥚 森林扭蛋機 ================= */
const GACHA_COST = 60;
const gachaSt = () => ST.gacha || (ST.gacha = { day: '', free: 0, pulls: 0, best: -1 });
function gachaPool() {
  const pool = [], unowned = Object.keys(FURN).filter(k => furnSold(k) && !ST.owned[k]);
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
    <p class="mnote small center">獎品：還沒擁有的家具、葉子幣、改名卡。稀有家具中獎率較低但抽得到！<br>家具會標示 <i class="ftag t-deco">裝飾</i> <i class="ftag t-act">可互動</i> <i class="ftag t-show">收藏展示</i> 和它的用途。</p>`);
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
    if (p.type === 'furn') { const f = FURN[p.k]; r = f.r || 0; ST.owned[p.k] = 1; html = `<div class="gprize r${r}"><svg viewBox="0 0 120 125">${f.draw()}</svg><b>${f.name}</b>${rchip(r)}${furnTagChip(f)}${f.use ? `<small class="fuse">${f.use}</small>` : ''}<span>已放進小屋背包 🎒</span></div>`; }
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

/* ================= 🥚 水獺扭蛋攤（釣魚轉蛋券） ================= */
const otterSt = () => ST.otter || (ST.otter = { tix: 0, shells: 0, taskDay: '', expTix: 0, miles: [], last: null, seen: 0 });
/* 五級蛋殼：等級機率為總機率，同級兩件各占一半；重複換貝殼 1/2/4/8/15、兌換價 5/10/20/35/60 */
const OT_TIERS = [ /* 2026-12-24：新獎品分進綠葉蛋，並調高藍星／紫月／金冠蛋機率（彩虹蛋維持 1%） */
  { n: '綠葉蛋', w: 50, shell: 1, cost: 5, items: ['lilyrug', 'shelldeco', 'cloudpot', 'bottlemsg', 'snailjar', 'snowglobe', 'teaset', 'moonchime', 'frogchime', 'aquajar'] },
  { n: '藍星蛋', w: 28, shell: 2, cost: 10, items: ['starlamp', 'framepond', 'pearllamp', 'crystalbottle', 'fishbowl', 'jellybottle', 'tropicbowl', 'mushlamp', 'starjar'] },
  { n: '紫月蛋', w: 15, shell: 4, cost: 20, items: ['moonbox', 'maplewin', 'lilyfount', 'moonfirefly', 'otterboat', 'mushdome', 'waterwheel', 'lilyduck', 'bonsaipond', 'shellfount', 'bamboospout', 'ottercup', 'lotusbox', 'wishwell', 'birdbath'] },
  { n: '金冠蛋', w: 6, shell: 8, cost: 35, items: ['koifount', 'fireflylamp', 'otterfloat', 'otterbath', 'otterhammock', 'windmill', 'crystalfall', 'otterfish', 'otterlily', 'lightboat'] },
  { n: '彩虹蛋', w: 1, shell: 15, cost: 60, items: ['startank'] },
];
const OT_EGG = ['leaf', 'star', 'moon', 'crown', 'rainbow'];
const otterTixWhy = n => toast(`🎟️ 獲得轉蛋券 ${n} 張！到釣魚池旁的水獺扭蛋攤轉一顆蛋吧`);
/* 發券：首次登錄新魚（體驗券）＋圖鑑 5/10/20/40/60 種里程碑；每日任務券在 fishTaskTick 發 */
function otterTick(isNew) {
  const o = otterSt(); let got = 0;
  if (isNew && !o.expTix) { o.expTix = 1; o.tix++; got++; }
  for (const t of [5, 10, 20, 40, 60]) if (fishKinds() >= t && !o.miles.includes(t)) { o.miles.push(t); o.tix++; got++; }
  if (got) { save(); setTimeout(() => otterTixWhy(got), 600); }
}
function otterPull() {
  const tot = OT_TIERS.reduce((a, t) => a + t.w, 0); let x = Math.random() * tot, ti = 0;
  for (let i = 0; i < OT_TIERS.length; i++) { x -= OT_TIERS[i].w; if (x <= 0) { ti = i; break; } }
  const pool = OT_TIERS[ti].items;
  return { k: pool[Math.floor(Math.random() * pool.length)], ti };
}
let OTRUN = 0, OT_BUSY = 0; /* OTRUN 只增不減當場次 token；OT_BUSY 才是「動畫播放中」旗標，結束要歸零才能再抽 */
/* 玻璃球裡隨機排滿扭蛋（五級蛋混合，兩層堆疊） */
function otDome() {
  const eggs = [], m2 = !!document.querySelector('.otm2');
  if (m2) { /* 設計稿版大扭蛋機（assets/gacha2/machine.webp）：玻璃球約 x 21–79%、底部 y 約 53% */
    for (let i = 0; i < 18; i++) {
      const t = OT_EGG[Math.floor(Math.random() * OT_EGG.length)], row = i / 6 | 0;
      const x = 31 + (i % 6) * 7.6 + (row % 2) * 3 + Math.random() * 2 - 1, y = 37 + row * 5 + Math.random() * 1.5 - (x - 50) * (x - 50) / 140;
      const sz = 12 + row * 1 + Math.random() * 1.5, r = (Math.random() * 30 - 15).toFixed(0);
      eggs.push(`<img class="oteggi" src="assets/eggc-${t}.webp" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;width:${sz.toFixed(1)}%;z-index:${row};transform:translate(-50%,-50%) rotate(${r}deg)" alt="">`);
    }
    return eggs.join('');
  }
  for (let i = 0; i < 18; i++) {
    const t = OT_EGG[Math.floor(Math.random() * OT_EGG.length)];
    const row = i / 6 | 0;                                            // 三層：後排小顆在上、前排大顆在下
    const x = 24 + Math.random() * 50, y = 35 + row * 6.5 + Math.random() * 4.5 + (x - 48) * (x - 48) / 90;
    const s = 15 + row * 2 + Math.random() * 4, r = (Math.random() * 24 - 12).toFixed(0);
    eggs.push(`<img class="oteggi" src="assets/eggc-${t}.webp" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;width:${s.toFixed(1)}%;z-index:${row};transform:translate(-50%,-50%) rotate(${r}deg)" alt="">`);
  }
  return eggs.join('');
}
function otRefill() {  /* 抽完自動補充：重新隨機排滿，淡入 */
  const d = document.querySelector('.oteggs'); if (!d) return;
  d.innerHTML = otDome(); d.classList.remove('fill'); void d.offsetWidth; d.classList.add('fill');
}
const OT_M2 = () => !!document.querySelector('.otm2');
function otterGacha() {
  sfx('tap'); const o = otterSt();
  if (!matchMedia('(max-width:760px)').matches) return otterGacha2(o);
  modal(`<h2>🥚 水獺扭蛋攤</h2>
    <p class="mnote center">小水獺：「用釣魚任務拿到的券轉一顆蛋，把池塘的紀念品帶回小屋吧！」</p>
    <div class="otstage" id="otst">
      <div class="oteggs fill">${otDome()}</div>
      <img class="otmach" id="otmach" src="assets/gacham-a.webp" alt="">
      <img class="ottray" src="assets/ot-tray.webp" alt="">
      <div class="otegg" id="otegg" hidden></div>
      <img class="otspark" id="otspark" src="assets/ot-spark.webp" alt="" hidden>
    </div>
    <div id="otres"></div>
    <div class="otbar"><button class="btn main otgo" id="otgo" ${o.tix ? '' : 'disabled'}><img class="otico" src="assets/eggc-leaf.webp" alt=""> 轉一次・1 張券</button><button class="btn sm" id="otskip" hidden>跳過動畫</button></div>
    ${o.tix ? '' : '<p class="mnote small center">沒有轉蛋券囉！完成每日釣魚任務可以領券，🛍️ 商城（雜貨舖）也有賣。</p>'}
    <div class="otstat"><span class="otchip"><img src="assets/ot-tix.webp" alt=""> 轉蛋券 <b id="ottix">${o.tix}</b> 張</span><span class="otchip"><img src="assets/ot-shell.webp" alt=""> 貝殼 <b id="otshell">${o.shells}</b> 枚</span>${o.last ? `<span class="otchip otdim">上次抽到「${FURN[o.last.k] ? FURN[o.last.k].name : ''}」</span>` : ''}</div>
    <div class="ottabs"><button class="htab on" data-ot="prize">🎁 本期獎品</button><button class="htab" data-ot="odds">📊 機率</button><button class="htab" data-ot="shell">🐚 貝殼兌換</button><button class="htab" data-ot="how">📖 玩法</button></div>
    <div id="otinfo"></div>`);
  otterInfo(o.seen ? 'prize' : 'how');
  if (!o.seen) { o.seen = 1; save(); document.querySelector('[data-ot=how]').classList.add('on'); document.querySelector('[data-ot=prize]').classList.remove('on'); }
  document.querySelectorAll('[data-ot]').forEach(b => b.onclick = () => { document.querySelectorAll('[data-ot]').forEach(x => x.classList.toggle('on', x === b)); otterInfo(b.dataset.ot); sfx('tap'); });
  $('#otgo').onclick = otterGo;
  if (typeof fpSay === 'function' && document.getElementById('fpsay')) fpSay('轉一顆蛋，把池塘的紀念品帶回小屋吧！');
}
/* 水獺扭蛋攤（設計稿版，2026-12-23）：外框 assets/gacha2/frame.webp（1133×872）；左邊大扭蛋機，右邊券數、轉蛋按鈕與資訊。
   轉蛋規則、機率、貝殼兌換都沿用上面的函式；手機寬度維持原版。 */
function otterGacha2(o) {
  document.querySelector('#mbox').className = 'mbox otm2'; /* 讓 otDome() 先知道要用新版排法 */
  modal(`<h2 class="ot2-h">水獺扭蛋攤</h2>
    <div class="otstage ot2st" id="otst">
      <div class="oteggs fill">${otDome()}</div>
      <img class="otmach" id="otmach" src="assets/gacha2/mach0.webp" alt="">
      <div class="otegg" id="otegg" hidden></div>
      <img class="otspark" id="otspark" src="assets/ot-spark.webp" alt="" hidden>
    </div>
    <div class="ot2-tix" aria-live="polite">轉蛋券 ×<b id="ottix">${o.tix}</b></div>
    <button class="ot2-go otgo" id="otgo" type="button" ${o.tix ? '' : 'disabled'}><img class="otico" src="assets/eggc-leaf.webp" alt="">轉一次・1 張券</button>
    <div class="ot2-row">
      <button type="button" data-ot="prize">🎁 本期獎品</button><button type="button" data-ot="odds">📊 機率</button>
      <button type="button" data-ot="shell">🐚 貝殼 <b id="otshell">${o.shells}</b></button><button type="button" data-ot="how">📖 玩法</button>
      <button type="button" class="ot2-skip" id="otskip" hidden>⏩ 跳過動畫</button>
    </div>
    <div id="otres" class="ot2-res"></div>
    <div class="ot2-info" id="ot2info" hidden><button type="button" class="ot2-ix" id="ot2ix" aria-label="關閉">×</button><div id="otinfo"></div></div>`, 'otm2');
  for (let i = 1; i < 8; i++) { const im = new Image(); im.src = `assets/gacha2/mach${i}.webp`; } /* 預先載入動畫畫格 */
  const info = $('#ot2info');
  const show = tab => { document.querySelectorAll('.ot2-row [data-ot]').forEach(x => x.classList.toggle('on', x.dataset.ot === tab)); info.hidden = false; otterInfo(tab); };
  document.querySelectorAll('.ot2-row [data-ot]').forEach(b => b.onclick = () => { sfx('tap'); if (!info.hidden && b.classList.contains('on')) { info.hidden = true; b.classList.remove('on'); } else show(b.dataset.ot); });
  $('#ot2ix').onclick = () => { sfx('tap'); info.hidden = true; document.querySelectorAll('.ot2-row [data-ot]').forEach(x => x.classList.remove('on')); };
  $('#otgo').onclick = () => { info.hidden = true; document.querySelectorAll('.ot2-row [data-ot]').forEach(x => x.classList.remove('on')); otterGo(); };
  if (!o.seen) { o.seen = 1; save(); show('how'); }
  if (typeof fpSay === 'function' && document.getElementById('fpsay')) fpSay('轉一顆蛋，把池塘的紀念品帶回小屋吧！');
}
function otterHowHTML() {
  return `<div class="othow"><p class="othello">想把池塘裡的紀念品帶回小屋嗎？拿一張轉蛋券，到木碼頭旁找小水獺吧！</p>
    ${[['1', '拿轉蛋券', '完成每日釣魚任務，或達成魚圖鑑的收藏里程碑，就能領到轉蛋券；🛍️ 商城（雜貨舖）也有賣。'],
      ['2', '轉一顆蛋', '按下「轉一次」，會用掉 1 張券。看著玻璃球裡的蛋滾一滾，最後一顆蛋會掉進木托盤。'],
      ['3', '看看拿到什麼', '每顆蛋都有一件小屋裝飾。蛋殼有綠葉、藍星、紫月、金冠和彩虹五種，對應普通到神話五個等級。第一次拿到的裝飾會亮起金色 NEW。'],
      ['4', '帶回小屋', '新裝飾會收進背包。你可以按「去小屋擺放」，也可以留到下次再布置。'],
      ['5', '用貝殼換獎品', '如果轉到已經有的裝飾，系統會自動換成貝殼。存夠貝殼後，到「貝殼兌換」挑一件想要的裝飾。']]
      .map(([n, t, d]) => `<div class="otstep"><i>${n}</i><div><b>${t}</b><p>${d}</p></div></div>`).join('')}
    <p class="othello">想先看看裡面有什麼？按「本期獎品」就能預覽每件裝飾的樣子、用途和抽中機率。</p></div>`;
}
function otterInfo(tab) {
  const o = otterSt(), box = $('#otinfo'); if (!box) return;
  if (tab === 'how') box.innerHTML = otterHowHTML();
  else if (tab === 'prize') box.innerHTML = OT_TIERS.map((t, i) => `<div class="otrow"><img class="otmini" src="assets/eggc-${OT_EGG[i]}.webp" alt=""><b>${t.n}</b>${rchip(i)}<span class="otitems">${t.items.map(k => FURN[k].name).join('、')}</span></div>`).join('');
  else if (tab === 'odds') box.innerHTML = `<div class="othello">每用 1 張轉蛋券，就會抽出 1 件獎品。</div>
    <table class="otodds"><tr><th>等級</th><th>總機率</th><th>獎品與單件機率</th></tr>
    ${OT_TIERS.map((t, i) => `<tr><td><img class="otmini" src="assets/eggc-${OT_EGG[i]}.webp" alt="">${t.n}${rchip(i)}</td><td class="otw">${t.w}%</td>
      <td class="otit">${t.items.map(k => `<div>${FURN[k].name}<b>${(t.w / t.items.length).toFixed(1).replace(/\.0$/, '')}%</b></div>`).join('')}</td></tr>`).join('')}
    <tr class="ottot"><td>合計</td><td class="otw">100%</td><td></td></tr></table>
    <p class="otnote">每次都依照同一張機率表抽獎，之前的結果不會改變下一次的機率。神話獎品的 1% 是每次轉蛋的機會，轉滿 100 次也不保證抽到。已收藏的物品仍有機會抽到，抽中時會自動換成貝殼。</p>`;
  else box.innerHTML = `<div class="otrow dim">抽到已擁有的獎品會自動換成貝殼（普通1・稀有2・史詩4・傳說8・神話15 枚）。貝殼可以直接兌換本期獎品：</div>` +
    OT_TIERS.map((t, i) => t.items.map(k => `<div class="otrow"><b>${FURN[k].name}</b>${rchip(i)}<span class="otitems">🐚 ${t.cost} 枚</span><button class="btn sm ${o.shells >= t.cost && !ST.owned[k] ? 'main' : ''}" data-buy="${k}" ${o.shells >= t.cost && !ST.owned[k] ? '' : 'disabled'}>${ST.owned[k] ? '已擁有' : '兌換'}</button></div>`).join('')).join('');
  box.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => {
    const k = b.dataset.buy, ti = OT_TIERS.findIndex(t => t.items.includes(k)), o2 = otterSt();
    if (ST.owned[k] || o2.shells < OT_TIERS[ti].cost) return;
    o2.shells -= OT_TIERS[ti].cost; ST.owned[k] = 1; save(); sfx('win'); hud();
    toast(`🐚 用貝殼換到「${FURN[k].name}」！已放進小屋背包`); $('#otshell').textContent = o2.shells; otterInfo('shell');
  });
}
/* 轉蛋：先決定獎品並立即存檔，再播動畫 */
function otterGo() {
  const o = otterSt(); if (!o.tix || OT_BUSY) return;
  OT_BUSY = 1;
  o.tix--; const { k, ti } = otterPull();
  const dup = !!ST.owned[k], tier = OT_TIERS[ti];
  if (dup) o.shells += tier.shell; else ST.owned[k] = 1;
  o.last = { k, ti, dup, at: Date.now() }; save(); hud();
  const run = ++OTRUN;
  $('#otgo').disabled = true; const skip = $('#otskip'); skip.hidden = false;
  const st = $('#otst'), mach = $('#otmach'), egg = $('#otegg'), res = $('#otres');
  res.innerHTML = '';
  const eggK = OT_EGG[ti];
  egg.innerHTML = `<img class="ewhole" src="assets/eggc-${eggK}.webp" alt="">`;
  egg.hidden = false; egg.className = 'otegg';
  const sp0 = $('#otspark'); sp0.classList.remove('on'); sp0.hidden = true;
  const eggOpen = () => { egg.innerHTML = `<img class="et" src="assets/egg-${eggK}-t.webp" alt=""><div class="otp"><svg viewBox="0 0 120 125">${FURN[k].draw()}</svg></div><img class="eb" src="assets/egg-${eggK}-b.webp" alt="">`; egg.classList.add('open'); };
  const rm = document.documentElement.classList.contains('rm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const done = () => { if (run !== OTRUN) return; otterShow(k, ti, dup); };
  skip.onclick = () => { if (run !== OTRUN) return; OTRUN++; clearInterval(OT.iv); OT.ts.forEach(clearTimeout); st.classList.remove('crank'); mach.src = OT_M2() ? 'assets/gacha2/mach0.webp' : 'assets/gacham-a.webp'; egg.style.visibility = ''; egg.className = 'otegg go'; eggOpen(); otterShow(k, ti, dup); };
  window.OT = window.OT || {}; OT.ts = [];
  if (rm) { egg.classList.add('go'); eggOpen(); done(); return; }
  if (OT_M2()) { /* 設計稿版：8 格扭蛋機動畫（轉握把→蛋滾動→掉落→托盤發光），之後換成抽中等級的蛋在托盤裡打開 */
    egg.classList.add('go'); egg.style.visibility = 'hidden';
    [0, 160, 320, 480, 640, 800, 960, 1080].forEach((t, i) => OT.ts.push(setTimeout(() => { if (run === OTRUN) mach.src = `assets/gacha2/mach${i}.webp`; }, t)));
    OT.ts.push(setTimeout(() => { if (run === OTRUN) sfx('tap'); }, 640));
    OT.ts.push(setTimeout(() => { if (run !== OTRUN) return; mach.src = 'assets/gacha2/mach0.webp'; egg.style.visibility = ''; egg.classList.add('shake'); }, 1250));
    OT.ts.push(setTimeout(() => { if (run !== OTRUN) return; egg.classList.remove('shake'); eggOpen();
      const sp = $('#otspark'); sp.hidden = false; sp.classList.add('on');
      sfx(ti >= 3 ? 'win' : 'ok'); if (ti >= 3) { try { celebrate(true); } catch (e) { } }
    }, 1800));
    OT.ts.push(setTimeout(done, 2150));
    return;
  }
  /* 1. 轉握把：機身兩幀切換＋蛋在玻璃球裡滾動 */
  st.classList.add('crank');
  let flip = 0; OT.iv = setInterval(() => { flip ^= 1; if (!OT_M2()) mach.src = `assets/gacham-${flip ? 'b' : 'a'}.webp`; }, 160);
  OT.ts.push(setTimeout(() => { if (run !== OTRUN) return; clearInterval(OT.iv); st.classList.remove('crank'); if (!OT_M2()) mach.src = 'assets/gacham-a.webp';
    /* 2. 抽中的蛋從玻璃球往下掉進木托盤，輕彈停住 */
    egg.classList.add('go'); sfx('tap');
  }, 640));
  /* 3. 打開蛋殼：輕晃→上蓋抬起、獎品升出 */
  OT.ts.push(setTimeout(() => { if (run !== OTRUN) return; egg.classList.add('shake'); }, 1150));
  OT.ts.push(setTimeout(() => { if (run !== OTRUN) return; egg.classList.remove('shake'); eggOpen();
    /* 4. 星光＋結果卡 */
    const sp = $('#otspark'); sp.hidden = false; sp.classList.add('on');
    sfx(ti >= 3 ? 'win' : 'ok'); if (ti >= 3) { try { celebrate(true); } catch (e) { } }
  }, 1750));
  OT.ts.push(setTimeout(done, 2100));
}
/* 設計稿版結果卡：金框展示＋狀態區別（首次＝全新收藏；重複＝已自動換成貝殼，不再顯示收進背包／擺放） */
function otCard2(f, ti, dup, tier, o) {
  return `<div class="ot2card r${ti}${dup ? ' dup' : ''}"><b class="ot2c-t">扭蛋結果</b>
    <div class="ot2c-art"><svg viewBox="0 0 120 125">${f.draw()}</svg><i class="sp a">✦</i><i class="sp b">✦</i><i class="sp c">✦</i><i class="sp d">✦</i></div>
    <div class="ot2c-info"><b class="ot2c-nm">${f.name}</b><div class="ot2c-chips">${rchip(ti)}${typeof furnTagChip === 'function' ? furnTagChip(f) : ''}</div>
      ${dup ? `<p class="ot2c-st">已收藏，換成 ${tier.shell} 枚貝殼</p><p class="ot2c-shell"><img src="assets/ot-shell.webp" alt="">貝殼餘額 <b>${o.shells}</b> 枚</p>`
        : `<p class="ot2c-st new">✨ 全新收藏</p><p class="ot2c-use">${f.use || '已放進小屋背包'}</p>`}</div>
    <div class="ot2c-btns">${dup ? '<button type="button" class="ot2c-b ok" id="otok">✔ 知道了</button>'
      : '<button type="button" class="ot2c-b bag" id="otbag">🎒 收進背包</button><button type="button" class="ot2c-b home" id="othouse">🏠 去小屋擺放</button>'}</div></div>`;
}
function otterShow(k, ti, dup) {
  OT_BUSY = 0; /* 不管正常播完、跳過還是視窗中途被關，都先解除「播放中」 */
  const res = $('#otres'), skip = $('#otskip'); if (!res) return;
  const o = otterSt(), f = FURN[k], tier = OT_TIERS[ti];
  if (skip) skip.hidden = true;
  if (OT_M2()) res.innerHTML = otCard2(f, ti, dup, tier, o); else res.innerHTML = `<div class="gprize r${ti} otcard">${!dup ? '<i class="fb-anim fp-new"><img src="assets/fnew.webp" alt="NEW"></i>' : ''}
    <svg viewBox="0 0 120 125">${f.draw()}</svg><b>${f.name}</b>${rchip(ti)}${typeof furnTagChip === 'function' ? furnTagChip(f) : ''}
    ${dup ? `<i class="otdup">已收藏，換成 ${tier.shell} 枚貝殼</i><span class="otshells">🐚 貝殼餘額 ${o.shells} 枚</span>` : `<small class="fuse">${f.use || ''}</small>`}
    <div class="row center" style="margin-top:6px"><button class="btn sm" id="otbag">🎒 收進背包</button><button class="btn sm main" id="othouse">🏠 去小屋擺放</button></div></div>`;
  $('#ottix').textContent = o.tix; $('#otshell').textContent = o.shells;
  $('#otgo').disabled = !o.tix;
  if ($('#otok')) $('#otok').onclick = () => { res.innerHTML = ''; sfx('ok'); };
  if ($('#otbag')) $('#otbag').onclick = () => { res.innerHTML = ''; sfx('ok'); toast(`「${f.name}」收進小屋背包了`); };
  if ($('#othouse')) $('#othouse').onclick = () => { closeModal(); HMODE = 'deco'; goHouse(); toast(`背包裡找到「${f.name}」，拖進房間吧！`); };
  const eg = $('#otegg'); eg.className = 'otegg go open';
  otRefill();   /* 扭完自動補充：玻璃球重新排滿蛋 */
  setTimeout(() => res.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 80);
}

/* ================= 🛋️ 家具互動與收藏展示 ================= */
/* f.act：點家具觸發的互動（欣賞模式、參觀同學時有效）
   f.tag：deco 裝飾 / act 可互動 / show 收藏展示（扭蛋與家具店獎品預覽）
   f.use：一句話用途說明 */

/* --- 新家具手繪圖（120×125，腳底基準線 ~118）--- */
const FURN_DRAW = {
  lilyrug: () => `<ellipse cx="60" cy="98" rx="50" ry="19" fill="#5fae57"/><ellipse cx="60" cy="95" rx="50" ry="19" fill="#8fd77f"/><path d="M60 95 L106 84 L104 96 Z" fill="#fdf6e3"/><g stroke="#5fae57" stroke-width="2" fill="none" opacity=".8"><path d="M60 95 L30 82"/><path d="M60 95 L24 95"/><path d="M60 95 L34 106"/></g><circle cx="42" cy="88" r="4.5" fill="#ffb7c9"/><circle cx="46" cy="84" r="4.5" fill="#ffc9d8"/><circle cx="38" cy="84" r="4.5" fill="#ffc9d8"/><circle cx="42" cy="80" r="4.5" fill="#ffdce8"/><circle cx="42" cy="84" r="2.4" fill="#ffe98c"/>`,
  starlamp: () => `<circle cx="60" cy="38" r="34" fill="#9fd8ff" opacity=".25"/><rect x="57" y="42" width="6" height="62" rx="3" fill="#8a6a4f"/><path d="M60 12 L67 31 L87 32 L72 44 L78 63 L60 52 L42 63 L48 44 L33 32 L53 31 Z" fill="#7ec8ff" stroke="#4a90d9" stroke-width="3"/><path d="M60 20 L64 33 L78 34 L67 42 L71 55 L60 47 L49 55 L53 42 L42 34 L56 33 Z" fill="#eaf7ff"/><circle cx="60" cy="96" r="5" fill="#5aa8e0"/>`,
  moonbox: () => `<mask id="fxmoonmask"><rect x="0" y="0" width="120" height="125" fill="#fff"/><circle cx="71" cy="33" r="22" fill="#000"/></mask><circle cx="60" cy="42" r="27" fill="#ffd97a" stroke="#e8b04a" stroke-width="2" mask="url(#fxmoonmask)"/><g transform="translate(50 44)"><path d="M0 0 Q9 -6 18 0 Q9 6 0 0 M18 0 L25 -5 L24 6 Z" fill="#ff9f5a"/><circle cx="4" cy="-1" r="1.2" fill="#5a3a1e"/></g><rect x="22" y="80" width="76" height="32" rx="8" fill="#8a5a3b" stroke="#6b4226" stroke-width="2.5"/><rect x="30" y="72" width="60" height="12" rx="6" fill="#a9714a" stroke="#6b4226" stroke-width="2"/><circle cx="60" cy="96" r="3.5" fill="#ffd97a"/>`,
  koifount: () => `<ellipse cx="60" cy="106" rx="46" ry="15" fill="#8a96a8"/><path d="M14 106 A46 15 0 0 0 106 106 L106 95 A46 15 0 0 1 14 95 Z" fill="#6f7d92"/><ellipse cx="60" cy="95" rx="46" ry="15" fill="#9fb3cc"/><ellipse cx="60" cy="93" rx="38" ry="11" fill="#bfe0f5"/><path d="M60 86 q-3 -18 2 -30" stroke="#8fd0f0" stroke-width="4" fill="none" opacity=".85" stroke-linecap="round"/><path d="M60 86 q5 -13 12 -19" stroke="#8fd0f0" stroke-width="3" fill="none" opacity=".7" stroke-linecap="round"/><path d="M60 86 q-9 -11 -15 -15" stroke="#8fd0f0" stroke-width="3" fill="none" opacity=".7" stroke-linecap="round"/><g transform="translate(45 28)"><path d="M0 8 Q10 -2 24 4 Q31 6 31 6 Q31 6 24 10 Q10 16 0 8 M31 6 L39 0 L37 12 Z" fill="#ffb347" stroke="#e8932f" stroke-width="1.5"/><circle cx="7" cy="7" r="1.6" fill="#5a3a1e"/></g><circle cx="42" cy="84" r="2.5" fill="#fff" opacity=".85"/><circle cx="80" cy="82" r="2" fill="#fff" opacity=".85"/>`,
  startank: () => `<defs><clipPath id="fxclip-tank"><rect x="22" y="38" width="76" height="60" rx="9"/></clipPath></defs><rect x="18" y="32" width="84" height="72" rx="10" fill="#0d1b3a" stroke="#5a7db8" stroke-width="3"/><rect x="22" y="38" width="76" height="60" rx="9" fill="#2a4a8a" opacity=".6" clip-path="url(#fxclip-tank)"/><g fill="#cfe6ff" clip-path="url(#fxclip-tank)"><circle cx="34" cy="48" r="1.6"/><circle cx="52" cy="43" r="1.3"/><circle cx="74" cy="50" r="1.6"/><circle cx="90" cy="44" r="1.2"/><circle cx="44" cy="64" r="1.2"/><circle cx="66" cy="70" r="1.4"/><circle cx="86" cy="76" r="1.2"/></g><path d="M34 78 Q44 70 56 76 Q62 79 62 79 Q62 79 56 83 Q44 89 34 78 M62 79 L70 73 L68 85 Z" fill="#7ec8ff" opacity=".9" clip-path="url(#fxclip-tank)"/><rect x="30" y="104" width="60" height="12" rx="4" fill="#8a5a3b" stroke="#6b4226" stroke-width="2"/>`,
  mailbox: () => `<rect x="55" y="62" width="8" height="50" fill="#8a6a4f"/><rect x="34" y="36" width="56" height="34" rx="16" fill="#e86a5a" stroke="#b84a3f" stroke-width="2.5"/><rect x="34" y="50" width="56" height="8" fill="#b84a3f" opacity=".5"/><rect x="70" y="24" width="6" height="16" fill="#8a6a4f"/><path d="M76 24 L94 29 L76 35 Z" fill="#ffd97a" stroke="#d9a04a" stroke-width="1.5"/><rect x="48" y="44" width="16" height="12" rx="2" fill="#fff" opacity=".9"/><ellipse cx="60" cy="114" rx="18" ry="4" fill="#000" opacity=".12"/>`,
  memoboard: () => `<rect x="24" y="30" width="72" height="58" rx="8" fill="#c8a26b" stroke="#8a6a4f" stroke-width="3"/><rect x="30" y="36" width="60" height="46" rx="4" fill="#fdf6e3"/><g stroke="#d8c3a0" stroke-width="1.6"><path d="M36 50 h20 M36 58 h26 M36 66 h16"/></g><rect x="64" y="44" width="20" height="16" rx="2" fill="#fff3c4" stroke="#e0c98a"/><path d="M66 50 h16 M66 56 h10" stroke="#c8a26b" stroke-width="1.6"/><circle cx="40" cy="43" r="2.6" fill="#e86a5a"/><circle cx="74" cy="76" r="2.6" fill="#7ec8ff"/>`,
  camera: () => `<rect x="28" y="52" width="64" height="42" rx="10" fill="#4a5a6e" stroke="#2e3a4a" stroke-width="3"/><rect x="46" y="44" width="28" height="12" rx="4" fill="#2e3a4a"/><circle cx="60" cy="72" r="16" fill="#8fd0f0" stroke="#dfe9f2" stroke-width="5"/><circle cx="60" cy="72" r="8" fill="#2a4a6e"/><circle cx="64" cy="68" r="3.5" fill="#fff" opacity=".9"/><rect x="82" y="46" width="8" height="8" rx="2" fill="#ffd97a"/><circle cx="38" cy="60" r="3" fill="#e86a5a"/><path d="M48 94 L42 116 M72 94 L78 116" stroke="#8a6a4f" stroke-width="4" stroke-linecap="round"/>`,
  fishrack: () => `<rect x="22" y="34" width="76" height="78" rx="6" fill="#a9714a" stroke="#6b4226" stroke-width="3"/><rect x="22" y="58" width="76" height="5" fill="#6b4226"/><rect x="22" y="82" width="76" height="5" fill="#6b4226"/><rect x="28" y="40" width="22" height="14" rx="7" fill="#bfe0f5"/><path d="M32 47 q6 -4 10 0 q-4 4 -10 0 M42 47 l5 -3 v6 Z" fill="#5aa8e0"/><rect x="60" y="40" width="30" height="14" rx="3" fill="#fff3c4"/><path d="M63 47 h20" stroke="#c8a26b" stroke-width="1.6"/><rect x="28" y="66" width="26" height="12" rx="6" fill="#ffd9d0"/><path d="M32 72 q6 -4 10 0 q-4 4 -10 0 M42 72 l5 -3 v6 Z" fill="#e88a6a"/><rect x="60" y="66" width="30" height="12" rx="3" fill="#d8ecff"/><path d="M63 72 h20" stroke="#8ab0d8" stroke-width="1.6"/><rect x="34" y="90" width="52" height="18" rx="4" fill="#fff" opacity=".3"/>`,
  keepsake: () => `<rect x="26" y="38" width="68" height="74" rx="6" fill="#8a6a4f" stroke="#5f4a33" stroke-width="3"/><rect x="32" y="44" width="56" height="32" rx="3" fill="#fdf0d0"/><circle cx="47" cy="59" r="9" fill="#ffd97a" stroke="#d9a04a" stroke-width="2"/><path d="M47 53 l2 4 4.5 .5 -3.2 3 .8 4.5 -4.1 -2.2 -4.1 2.2 .8 -4.5 -3.2 -3 4.5 -.5 Z" fill="#e8932f"/><rect x="66" y="50" width="16" height="20" rx="2" fill="#bfe0f5"/><path d="M32 82 h56" stroke="#5f4a33" stroke-width="2"/><path d="M32 96 h56" stroke="#5f4a33" stroke-width="2"/><circle cx="60" cy="89" r="4" fill="#ffd97a"/><circle cx="60" cy="103" r="4" fill="#e86a5a"/>`,
  acornbed: () => `<ellipse cx="60" cy="98" rx="40" ry="15" fill="#6b4a33"/><ellipse cx="60" cy="93" rx="40" ry="15" fill="#9a6b45"/><ellipse cx="60" cy="91" rx="29" ry="10" fill="#c8a26b"/><path d="M22 66 Q60 34 98 66 L98 78 Q60 56 22 78 Z" fill="#7a5433" stroke="#5f3f26" stroke-width="2"/><path d="M58 38 q4 -9 11 -7" stroke="#5f3f26" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="60" cy="95" rx="17" ry="5" fill="#e8c9a0"/>`,
  berrybowl: () => `<ellipse cx="60" cy="102" rx="26" ry="7" fill="#000" opacity=".1"/><path d="M30 78 Q60 74 90 78 L86 98 Q60 106 34 98 Z" fill="#e0a45c" stroke="#b8803f" stroke-width="2.5"/><ellipse cx="60" cy="78" rx="30" ry="9" fill="#f7d9a8"/><g fill="#5a6fd8"><circle cx="48" cy="74" r="6"/><circle cx="62" cy="70" r="6"/><circle cx="74" cy="74" r="6"/></g><g fill="#8ea2ee"><circle cx="50" cy="72" r="2"/><circle cx="64" cy="68" r="2"/><circle cx="76" cy="72" r="2"/></g>`,
  bubblerug: () => `<ellipse cx="60" cy="98" rx="52" ry="19" fill="#5aa8d8"/><ellipse cx="60" cy="95" rx="52" ry="19" fill="#a8dcf5"/><ellipse cx="60" cy="95" rx="38" ry="13" fill="#c9ecfb"/><g fill="#fff" opacity=".8"><circle cx="36" cy="90" r="4"/><circle cx="52" cy="98" r="3"/><circle cx="70" cy="89" r="3.5"/><circle cx="84" cy="97" r="2.6"/><circle cx="60" cy="92" r="2.2"/></g><g fill="#dff4ff" stroke="#9ed4f0" stroke-width="1"><circle cx="42" cy="94" r="1.6"/><circle cx="76" cy="93" r="1.8"/><circle cx="64" cy="99" r="1.4"/></g>`,
  framepond: () => `<rect x="26" y="30" width="68" height="52" rx="6" fill="#8a5a3b" stroke="#6b4226" stroke-width="3"/><rect x="32" y="36" width="56" height="40" rx="3" fill="#bfe0f5"/><ellipse cx="60" cy="66" rx="24" ry="8" fill="#6fc4a8"/><path d="M48 62 q8 -8 16 -2 q-8 6 -16 2" fill="#8fd77f"/><circle cx="74" cy="60" r="3" fill="#ffb7c9"/><path d="M32 44 q10 -6 20 -2 M70 42 q8 -4 16 0" stroke="#fff" stroke-width="2" fill="none" opacity=".7"/><circle cx="42" cy="42" r="2.5" fill="#ffdce8"/><circle cx="80" cy="48" r="2.5" fill="#ffc9d8"/><rect x="26" y="30" width="68" height="8" rx="4" fill="#a9714a" opacity=".9"/>`,
  maplewin: () => `<path d="M30 78 L30 44 Q60 22 90 44 L90 78 Z" fill="#8a5a3b" stroke="#6b4226" stroke-width="3"/><path d="M36 72 L36 46 Q60 30 84 46 L84 72 Z" fill="#ffd9a0"/><g fill="#e8853f"><path d="M48 44 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1 Z"/><path d="M68 54 l2 5 5 1 -4 4 1 5 -4 -2 -5 2 1 -5 -4 -4 5 -1 Z"/></g><circle cx="52" cy="66" r="8" fill="#f7b05c" opacity=".7"/><path d="M36 60 h48 M60 32 v40" stroke="#6b4226" stroke-width="2.5"/>`,
  snowwin: () => `<rect x="28" y="34" width="64" height="46" rx="8" fill="#8a5a3b" stroke="#6b4226" stroke-width="3"/><rect x="34" y="40" width="52" height="34" rx="4" fill="#cfe4f5"/><path d="M34 68 q12 -10 22 -4 q14 -8 30 -2 v12 H34 Z" fill="#f5fbff"/><path d="M52 60 l-4 -10 h8 Z M52 54 l-6 -8 h12 Z" fill="#3f7a55"/><rect x="50" y="58" width="4" height="8" fill="#6b4a33"/><path d="M34 58 h52 M60 40 v34" stroke="#6b4226" stroke-width="2.5"/><g fill="#fff"><circle cx="46" cy="46" r="1.8"/><circle cx="72" cy="50" r="1.5"/><circle cx="66" cy="44" r="1.4"/></g>`,
  fireflylamp: () => `<rect x="56" y="88" width="8" height="24" rx="3" fill="#8a6a4f"/><ellipse cx="60" cy="114" rx="16" ry="4" fill="#6b4a33"/><rect x="38" y="34" width="44" height="56" rx="14" fill="#2a4a3a" opacity=".9"/><rect x="38" y="34" width="44" height="56" rx="14" fill="#9fd8a8" opacity=".28"/><rect x="42" y="28" width="36" height="10" rx="5" fill="#8a6a4f"/><g fill="#f5ffb0" class="fxlampfly"><circle cx="50" cy="50" r="3"/><circle cx="66" cy="60" r="2.4"/><circle cx="56" cy="72" r="2.8"/><circle cx="70" cy="44" r="2"/></g><ellipse cx="60" cy="62" rx="16" ry="26" fill="#d8ffb0" opacity=".18"/>`,
  shellchime: () => `<path d="M60 12 L60 26" stroke="#8a6a4f" stroke-width="3"/><circle cx="60" cy="30" r="6" fill="#ffd97a" stroke="#d9a04a" stroke-width="2"/><path d="M40 36 Q60 30 80 36" stroke="#8a6a4f" stroke-width="3" fill="none"/><g stroke="#c8b090" stroke-width="1.5"><path d="M42 38 L42 62"/><path d="M54 36 L54 66"/><path d="M66 36 L66 66"/><path d="M78 38 L78 62"/></g><path d="M36 62 Q42 54 48 62 Q46 70 42 70 Q38 70 36 62" fill="#ffd9d0" stroke="#e8a08a" stroke-width="1.5"/><path d="M48 66 Q54 58 60 66 Q58 74 54 74 Q50 74 48 66" fill="#d8ecff" stroke="#8ab0d8" stroke-width="1.5"/><path d="M60 66 Q66 58 72 66 Q70 74 66 74 Q62 74 60 66" fill="#fff3c4" stroke="#e0c98a" stroke-width="1.5"/><path d="M72 62 Q78 54 84 62 Q82 70 78 70 Q74 70 72 62" fill="#ffd9d0" stroke="#e8a08a" stroke-width="1.5"/>`,
  bubbletank: () => `<ellipse cx="60" cy="108" rx="30" ry="7" fill="#8a5a3b" stroke="#6b4226" stroke-width="2.5"/><circle cx="60" cy="70" r="34" fill="#bfe0f5" stroke="#6fa8c8" stroke-width="3"/><circle cx="60" cy="70" r="28" fill="#dff2fb" opacity=".7"/><path d="M40 78 Q60 92 80 78 L80 84 Q60 98 40 84 Z" fill="#7ec8e8" opacity=".8"/><path d="M46 66 Q54 60 62 64 Q68 67 68 67 Q68 67 62 70 Q54 74 46 66 M68 67 L74 62 L72 72 Z" fill="#ff9f5a"/><circle cx="52" cy="64" r="1.4" fill="#5a3a1e"/><g fill="#fff" opacity=".85"><circle cx="72" cy="52" r="3"/><circle cx="78" cy="44" r="2.2"/><circle cx="68" cy="58" r="1.8"/><circle cx="44" cy="50" r="1.6"/></g><ellipse cx="50" cy="52" rx="10" ry="6" fill="#fff" opacity=".3"/>`,
  badgerack: () => `<rect x="24" y="32" width="72" height="58" rx="8" fill="#a9714a" stroke="#6b4226" stroke-width="3"/><rect x="30" y="38" width="60" height="46" rx="4" fill="#fdf0d0"/><g><circle cx="45" cy="52" r="8" fill="#ffd97a" stroke="#d9a04a" stroke-width="2"/><path d="M45 46 l1.8 3.8 4 .5 -3 2.8 .8 4 -3.6 -2 -3.6 2 .8 -4 -3 -2.8 4 -.5 Z" fill="#e8932f"/><path d="M41 60 l-2 8 M49 60 l2 8" stroke="#e86a5a" stroke-width="2.5"/></g><g><circle cx="75" cy="52" r="8" fill="#bfe0f5" stroke="#6fa8c8" stroke-width="2"/><path d="M75 47 l2 4 4 .6 -3 3 .8 4.2 -3.8 -2 -3.8 2 .8 -4.2 -3 -3 4 -.6 Z" fill="#4a90d9"/><path d="M71 60 l-2 8 M79 60 l2 8" stroke="#5a6fd8" stroke-width="2.5"/></g><rect x="38" y="74" width="44" height="6" rx="3" fill="#e0c98a"/><rect x="30" y="88" width="60" height="10" rx="4" fill="#8a5a3b" opacity=".8"/>`,
  flowerpot: (p) => { const c = ['#ff9fb8', '#ffd24a', '#7ec8ff', '#ff9a5a'][(p && p.v2) || 0]; return `<ellipse cx="60" cy="106" rx="24" ry="6" fill="#000" opacity=".1"/><path d="M38 76 L82 76 L76 106 L44 106 Z" fill="#c8704a" stroke="#a0522d" stroke-width="2.5"/><rect x="34" y="68" width="52" height="12" rx="6" fill="#e08a5f" stroke="#a0522d" stroke-width="2.5"/><path d="M60 68 Q58 48 52 38 M60 68 Q64 50 70 42" stroke="#3f7a55" stroke-width="3" fill="none"/><path d="M52 44 q-8 -2 -10 4 q8 4 10 -4" fill="#5fae57"/><path d="M68 48 q8 -4 10 2 q-8 5 -10 -2" fill="#5fae57"/><g transform="translate(52 34)"><circle cx="0" cy="-5" r="5" fill="${c}"/><circle cx="5" cy="0" r="5" fill="${c}"/><circle cx="0" cy="5" r="5" fill="${c}"/><circle cx="-5" cy="0" r="5" fill="${c}"/><circle r="3" fill="#fff3c4"/></g><g transform="translate(70 38)"><circle cx="0" cy="-4" r="4" fill="${c}"/><circle cx="4" cy="0" r="4" fill="${c}"/><circle cx="0" cy="4" r="4" fill="${c}"/><circle cx="-4" cy="0" r="4" fill="${c}"/><circle r="2.4" fill="#fff3c4"/></g>`; },
  shroomchair: () => `<ellipse cx="60" cy="110" rx="26" ry="6" fill="#000" opacity=".1"/><rect x="48" y="72" width="24" height="38" rx="10" fill="#f5e8d0" stroke="#d8c3a0" stroke-width="2"/><path d="M28 74 Q60 30 92 74 Q60 62 28 74" fill="#e86a5a" stroke="#b84a3f" stroke-width="3"/><g fill="#fff"><circle cx="46" cy="60" r="5"/><circle cx="66" cy="50" r="6"/><circle cx="76" cy="64" r="4"/><circle cx="56" cy="68" r="3"/></g>`,
  lilysofa: () => `<ellipse cx="60" cy="104" rx="50" ry="16" fill="#5fae57"/><ellipse cx="60" cy="100" rx="50" ry="16" fill="#8fd77f"/><path d="M60 100 L104 90 L102 101 Z" fill="#7ec86f"/><path d="M24 82 Q30 62 50 62 Q46 78 36 86 Z" fill="#5fae57"/><path d="M74 62 Q94 60 98 78 Q88 88 74 84 Z" fill="#5fae57"/><g fill="#ffb7c9"><circle cx="88" cy="66" r="4"/><circle cx="84" cy="62" r="3.4"/><circle cx="92" cy="61" r="3.4"/></g><circle cx="88" cy="64" r="2.2" fill="#ffe98c"/>`,
  moonbed: () => `<ellipse cx="60" cy="104" rx="48" ry="12" fill="#000" opacity=".1"/><path d="M30 96 Q60 112 92 94 Q84 66 60 60 Q38 68 30 96" fill="#ffd97a" stroke="#e8b04a" stroke-width="3"/><path d="M40 92 Q60 104 82 90 Q76 74 60 70 Q46 76 40 92" fill="#fff3c4"/><g fill="#fff8e0"><circle cx="46" cy="82" r="6"/><circle cx="72" cy="84" r="5"/></g><path d="M24 66 Q18 56 26 48 Q22 60 32 62 Q28 66 24 66" fill="#ffe9a0"/><g fill="#fff"><circle cx="34" cy="52" r="1.8"/><circle cx="42" cy="46" r="1.4"/><circle cx="28" cy="58" r="1.3"/></g>`,
  stage: () => `<rect x="18" y="92" width="84" height="18" rx="4" fill="#8a5a3b" stroke="#6b4226" stroke-width="3"/><rect x="18" y="92" width="84" height="6" fill="#a9714a"/><path d="M14 20 Q60 12 106 20 L106 34 Q60 26 14 34 Z" fill="#b84a5f" stroke="#8a3040" stroke-width="2.5"/><path d="M14 34 Q22 60 16 92 L30 92 Q24 58 30 32 Z" fill="#c85a6e" stroke="#8a3040" stroke-width="2.5"/><path d="M106 34 Q98 60 104 92 L90 92 Q96 58 90 32 Z" fill="#c85a6e" stroke="#8a3040" stroke-width="2.5"/><rect x="34" y="40" width="52" height="52" rx="4" fill="#fdf0d0"/><g fill="#ffd97a"><circle cx="40" cy="30" r="2.6"/><circle cx="52" cy="27" r="2.6"/><circle cx="64" cy="27" r="2.6"/><circle cx="76" cy="27" r="2.6"/><circle cx="86" cy="30" r="2.6"/></g><ellipse cx="60" cy="92" rx="24" ry="5" fill="#fff3c4" opacity=".6"/>`,
  partywall: () => `<path d="M14 22 Q60 42 106 22" stroke="#8a6a4f" stroke-width="2.5" fill="none"/><g><path d="M22 26 L30 44 L36 29 Z" fill="#e86a5a"/><path d="M40 32 L47 50 L54 34 Z" fill="#ffd97a"/><path d="M58 35 L64 52 L72 34 Z" fill="#7ec8e8"/><path d="M76 32 L82 49 L90 28 Z" fill="#8fd77f"/><path d="M94 26 L100 41 L106 24 Z" fill="#ffb7c9"/></g><g fill="#fff" opacity=".9"><circle cx="30" cy="60" r="1.8"/><circle cx="55" cy="68" r="1.5"/><circle cx="80" cy="58" r="1.8"/><circle cx="44" cy="74" r="1.4"/><circle cx="70" cy="76" r="1.6"/></g>`,
  woodfloor: () => `<ellipse cx="60" cy="98" rx="54" ry="18" fill="#a9714a"/><ellipse cx="60" cy="95" rx="54" ry="18" fill="#c89568"/><g stroke="#a9714a" stroke-width="2"><path d="M14 88 Q60 80 106 88"/><path d="M10 95 Q60 87 110 95"/><path d="M14 102 Q60 94 106 102"/></g><g fill="#8a5a3b" opacity=".5"><ellipse cx="38" cy="92" rx="3" ry="1.6"/><ellipse cx="72" cy="98" rx="3" ry="1.6"/><ellipse cx="54" cy="88" rx="2.4" ry="1.3"/></g>`,
  fishruler: () => `<ellipse cx="60" cy="102" rx="36" ry="6" fill="#000" opacity=".1"/><g transform="rotate(-8 60 70)"><rect x="18" y="58" width="84" height="22" rx="10" fill="#f6d284" stroke="#b98a3a" stroke-width="2.5"/><circle cx="30" cy="69" r="3.5" fill="#5b4126"/><path d="M92 62 L106 52 L106 86 L92 76 Z" fill="#f6d284" stroke="#b98a3a" stroke-width="2.5"/>${[10,22,34,46,58,70,80].map(x=>`<line x1="${x}" y1="58" x2="${x}" y2="${x%20===10?72:64}" stroke="#8a6224" stroke-width="1.5"/>`).join('')}</g>`,
  shelldeco: () => `<ellipse cx="60" cy="104" rx="30" ry="7" fill="#000" opacity=".1"/><path d="M60 44 Q86 52 92 82 Q88 100 60 102 Q32 100 28 82 Q34 52 60 44" fill="#ffd9d0" stroke="#e8a08a" stroke-width="2.5"/><path d="M60 44 L60 100 M47 49 L44 97 M73 49 L76 97 M38 60 L34 88 M82 60 L86 88" stroke="#e8a08a" stroke-width="2" fill="none"/><path d="M28 82 Q60 96 92 82 L90 92 Q60 106 30 92 Z" fill="#f7d9a8"/><circle cx="60" cy="88" r="5" fill="#fff"/><circle cx="60" cy="88" r="5" fill="none" stroke="#e0c98a" stroke-width="1.5"/>`,
};
/* 使用者提供的家具圖（切片 webp）：底部對齊 y=118 基準線 */
const FURN_IMG = (k, style = '') => `<image href="assets/fui-${k}.webp" x="0" y="-7" width="120" height="125" preserveAspectRatio="xMidYMax meet"${style ? ` style="${style}"` : ''}/>`;
const FURN_SET = (set, v) => `<image href="assets/${set}/furn-${set}-${v}.webp" x="0" y="-7" width="120" height="125" preserveAspectRatio="xMidYMax meet"/>`;
/* 扭蛋五級代表獎品＋生活用品＋收藏展示＋寵物用品 */
Object.assign(FURN, {
  lilyrug: { name: '荷葉地毯', cat: 'R', r: 0, w: 1.6, price: 120, act: 'rug', use: '鋪在地板上改變配色；寵物踩過會冒幾顆泡泡', draw: FURN_DRAW.lilyrug },
  starlamp: { name: '藍星魚壁燈', cat: 'L', r: 1, w: 0.8, wall: true, price: 200, act: 'lamp', use: '點一下亮起星光，可以當夜燈', draw: FURN_DRAW.starlamp },
  moonbox: { name: '月光鯉魚音樂盒', cat: 'S', r: 2, w: 0.9, price: 300, act: 'music', use: '點一下播放短旋律，月牙跟著亮起來', draw: () => FURN_IMG('moonbox') },
  koifount: { name: '金鯉噴泉', cat: 'S', r: 3, w: 1.4, price: 600, act: 'fountain', use: '點一下，金鯉躍出水面再落回噴泉', draw: () => FURN_IMG('koifount') },
  startank: { name: '星河水族箱', cat: 'S', r: 4, w: 1.5, price: 900, act: 'aqua', use: '展示已登錄的魚，還能換池塘景色和白天夜晚', draw: () => FURN_IMG('startank') },
  mailbox: { name: '小屋信箱', cat: 'S', r: 0, w: 0.7, price: 150, act: 'mail', use: '打開「派對消息」，看看有沒有新公告', draw: () => FURN_IMG('mailbox') },
  memoboard: { name: '森林記事板', cat: 'B', r: 0, w: 1.0, wall: true, price: 180, act: 'board', use: '查看今日任務與完成進度', draw: () => FURN_IMG('memoboard') },
  camera: { name: '森林相機', cat: 'S', r: 1, w: 0.8, price: 220, act: 'photo', use: '選站位和背景，拍一張小屋合照', draw: () => FURN_IMG('camera') },
  fishrack: { name: '魚圖鑑架', cat: 'C', r: 1, w: 1.0, price: 280, act: 'show', show: 'fish', use: '點一下翻看釣魚圖鑑', draw: () => FURN_IMG('fishrack') },
  keepsake: { name: '紀念品櫃', cat: 'C', r: 1, w: 1.0, price: 280, act: 'show', show: 'badge', use: '點一下翻看徽章收藏冊', draw: () => FURN_IMG('keepsake') },
  acornbed: { name: '橡果窩', cat: 'T', r: 0, w: 0.9, price: 130, act: 'seat', use: '寵物可以窩在裡面休息', draw: () => FURN_IMG('acornbed') },
  berrybowl: { name: '藍莓小碗', cat: 'T', r: 0, w: 0.6, price: 120, act: 'petfood', use: '點一下，寵物跑來吃點心', draw: () => FURN_IMG('berrybowl') },
  bubblerug: { name: '泡泡地毯', cat: 'R', r: 0, w: 1.7, price: 140, act: 'rug', use: '踩上去點一下，會冒出幾顆泡泡', draw: FURN_DRAW.bubblerug },
  woodfloor: { name: '森林木地板', cat: 'R', r: 0, w: 1.9, price: 150, use: '鋪在地板上，改變房間風格', draw: FURN_DRAW.woodfloor },
  framepond: { name: '櫻花池相框', cat: 'B', r: 1, w: 1.0, wall: true, price: 200, act: 'frame', use: '點一下放大看池塘，還能換一幅畫', draw: FURN_DRAW.framepond },
  maplewin: { name: '秋楓窗', cat: 'B', r: 1, w: 1.0, wall: true, price: 220, act: 'win', win: 'leaf', use: '點一下，窗外飄起楓葉', draw: FURN_DRAW.maplewin },
  snowwin: { name: '雪松窗', cat: 'B', r: 1, w: 1.0, wall: true, price: 220, act: 'win', win: 'snow', use: '點一下，窗外飄起雪花', draw: FURN_DRAW.snowwin },
  fireflylamp: { name: '螢火蟲水景燈', cat: 'L', r: 1, w: 0.8, price: 240, act: 'lamp', use: '點一下開關燈，房間跟著變亮變暗', draw: FURN_DRAW.fireflylamp },
  shellchime: { name: '貝殼風鈴', cat: 'B', r: 1, w: 0.9, wall: true, price: 200, act: 'music', use: '點一下播放短旋律，風鈴輕輕搖', draw: () => FURN_IMG('shellchime') },
  bubbletank: { name: '泡泡水族箱', cat: 'S', r: 2, w: 1.0, price: 320, act: 'aqua', use: '放進已登錄的魚，在小屋裡游泳', draw: () => FURN_IMG('bubbletank') },
  badgerack: { name: '徽章架', cat: 'C', r: 1, w: 1.0, price: 260, act: 'show', show: 'badge', use: '點一下翻看徽章收藏冊', draw: () => FURN_IMG('badgerack') },
  flowerpot: { name: '花盆', cat: 'T', r: 0, w: 0.7, price: 110, act: 'plant', use: '點一下幫花換顏色', draw: p => FURN_IMG('flowerpot', p && p.v2 ? `filter:hue-rotate(${[0, 85, 190, 25][p.v2]}deg)` : '') },
  shroomchair: { name: '蘑菇椅', cat: 'F', r: 0, w: 0.8, price: 160, act: 'seat', use: '點一下，寵物會跑來坐坐休息', draw: FURN_DRAW.shroomchair },
  lilysofa: { name: '荷葉沙發', cat: 'F', r: 1, w: 1.5, price: 260, act: 'seat', use: '點一下，寵物會跑來坐坐休息', draw: () => FURN_IMG('lilysofa') },
  moonbed: { name: '月牙床', cat: 'F', r: 2, w: 1.6, price: 380, act: 'seat', use: '點一下，寵物會跑來打盹', draw: () => FURN_IMG('moonbed') },
  stage: { name: '小舞台', cat: 'S', r: 2, w: 1.6, price: 340, act: 'photo', use: '選站位和背景，拍一張小屋合照', draw: () => FURN_IMG('stage') },
  partywall: { name: '派對布幕', cat: 'B', r: 0, w: 1.2, wall: true, price: 160, act: 'photo', use: '選站位和背景，拍一張小屋合照', draw: () => FURN_IMG('partywall') },
  shelldeco: { name: '小貝殼擺件', cat: 'S', r: 0, w: 0.6, price: 90, use: '擺在桌面或地板，紀念今天的池塘', draw: FURN_DRAW.shelldeco },
  fishruler: { name: '魚形尺', cat: 'S', r: 1, w: 1.0, price: 0, use: '幫水獺做觀察紀錄換來的魚形木尺，集滿 5 枚觀察章的獎勵', draw: FURN_DRAW.fishruler },
  woodcrate: { name: '小森木箱', cat: 'S', r: 0, w: 0.9, price: 140, act: 'crate', new: 1, prevs: ['act-01', 'act-02', 'act-03', 'act-04'], use: '點一下打開／蓋上木箱', draw: (p, v) => FURN_SET('wood-crate', v || (p && p.open ? 'act-03' : 'turn-front')) },
  treasurechest: { name: '愛心寶箱', cat: 'S', r: 1, w: 0.9, price: 220, act: 'crate', new: 1, prevs: ['act-01', 'act-02', 'act-03', 'act-04'], use: '點一下打開／關上寶箱', draw: (p, v) => FURN_SET('treasure-chest', v || (p && p.open ? 'act-03' : 'turn-front')) },
  stove: { name: '小花暖爐', cat: 'F', r: 1, w: 1.0, price: 260, act: 'crate', new: 1, prevs: ['act-01', 'act-02', 'act-03', 'act-04'], fx: ['🔥', '💨', '✨'], onMsg: '添了柴火，煙囪冒出一圈圈煙 🔥', offMsg: '爐火小下來了，還留著暖暖的餘溫 ♨️', use: '點一下添柴，煙囪冒煙', draw: (p, v) => FURN_SET('stove', v || (p && p.open ? 'act-03' : 'turn-front')) },
  nightstand: { name: '花園床頭櫃', cat: 'F', r: 0, w: 0.9, price: 180, act: 'crate', new: 1, prevs: ['act-01', 'act-02', 'act-03', 'act-04'], fx: ['📖', '🧸', '✨'], onMsg: '拉開抽屜，看看裡面收著什麼 📖', offMsg: '把抽屜關好了', use: '點一下拉開／關上抽屜', draw: (p, v) => FURN_SET('nightstand', v || (p && p.open ? 'act-03' : 'turn-front')) },
  mushseat: { name: '花花蘑菇凳', cat: 'F', r: 0, w: 0.8, price: 170, act: 'seat', new: 1, prevs: ['act-01', 'act-02', 'act-03', 'act-04'], use: '點一下，寵物會跑來坐坐休息', draw: (p, v) => FURN_SET('mushroom-seat', v || (p && p.sit ? 'act-02' : 'turn-front')) },
  lighthouse: { name: '小燈塔', cat: 'L', r: 1, w: 0.9, price: 280, act: 'lamp', new: 1, prevs: ['act-01', 'act-02', 'act-03', 'act-04'], use: '點一下開燈，塔頂亮起暖黃的光', draw: (p, v) => FURN_SET('lighthouse-model', v || ['turn-front', 'act-02', 'act-03'][typeof HFX !== 'undefined' ? HFX.lamp : 0]) },
  giftbox: { name: '森之禮物盒', cat: 'S', r: 0, w: 0.8, price: 130, act: 'crate', new: 1, prevs: ['act-01', 'act-02', 'act-03', 'act-04'], fx: ['🎁', '✨', '⭐'], onMsg: '禮物閃閃發亮，裡面一定有驚喜 🎁', offMsg: '禮物乖乖等著被打開 🎀', use: '點一下，禮物閃閃發亮', draw: (p, v) => FURN_SET('gift-box', v || (p && p.open ? 'act-03' : 'turn-front')) },
});
/* 玩家提供家具套圖（assets/furn/）：居家系列 {id}-v1.webp 正面＋{id}-1~4.webp 動畫幀（幀3＝開啟/動作態）；
   甜點店系列 {id}-v1-1.webp 原姿＋{id}-v1-2.webp 動作姿勢 */
const FURN_ART = (id, s) => `<image href="assets/furn/${id}-${s}.webp" x="0" y="-7" width="120" height="125" preserveAspectRatio="xMidYMax meet"/>`;
/* 🆕新品上架 30 天：到期後自動移回一般分類（下一批新品上架時更新到期日） */
const FURN_NEW_END = Date.parse('2027-01-08T23:59:59+08:00');
const furnIsNew = f => !!f.new && Date.now() < FURN_NEW_END;
const FR4 = ['1', '2', '3', '4'], PS2 = ['v1-1', 'v1-2'];
Object.assign(FURN, {
  /* ── 居家系列 ── */
  mushlamp: { name: '蘑菇燈', cat: 'L', r: 1, w: 0.8, price: 240, act: 'lamp', new: 1, prevs: FR4, use: '點一下開關燈，蘑菇亮起柔柔的光', draw: (p, v) => FURN_ART('mushlamp', v || ['v1', '2', '3'][typeof HFX !== 'undefined' ? HFX.lamp : 0]) },
  rocker: { name: '木搖椅', cat: 'F', r: 1, w: 1.0, price: 280, act: 'seat', new: 1, prevs: FR4, draw: (p, v) => FURN_ART('rocker', v || 'v1') },
  fireplace: { name: '柴火壁爐', cat: 'F', r: 2, w: 1.4, price: 450, act: 'crate', new: 1, prevs: FR4, fx: ['🔥', '✨', '💨'], onMsg: '壁爐點起來了，火焰跳動好溫暖 🔥', offMsg: '火小下來了，還留著暖暖的餘溫 ♨️', use: '點一下生火／熄火', draw: (p, v) => FURN_ART('fireplace', v || (p && p.open ? '3' : 'v1')) },
  quiltbed: { name: '拼布床', cat: 'F', r: 2, w: 1.6, price: 420, act: 'seat', new: 1, prevs: FR4, use: '點一下，寵物會跑來窩進棉被裡', draw: (p, v) => FURN_ART('quiltbed', v || 'v1') },
  wardrobe: { name: '木衣櫃', cat: 'F', r: 1, w: 1.2, price: 320, act: 'crate', new: 1, prevs: FR4, fx: ['👗', '🎀', '✨'], onMsg: '打開衣櫃，裡面掛著可愛的衣服 👗', offMsg: '把衣櫃門關好了', use: '點一下打開／關上衣櫃', draw: (p, v) => FURN_ART('wardrobe', v || (p && p.open ? '3' : 'v1')) },
  moonclock: { name: '月亮鐘', cat: 'F', r: 1, w: 0.9, price: 300, act: 'clock', new: 1, prevs: FR4, use: '點一下，月亮鐘幫你報時', draw: (p, v) => FURN_ART('moonclock', v || 'v1') },
  kettle: { name: '銅水壺', cat: 'F', r: 0, w: 0.7, price: 180, act: 'appliance', new: 1, prevs: FR4, use: '點一下燒水，壺口冒出蒸氣', draw: (p, v) => FURN_ART('kettle', v || 'v1') },
  oven: { name: '石烤爐', cat: 'F', r: 1, w: 1.3, price: 360, act: 'crate', new: 1, prevs: FR4, fx: ['🍞', '🔥', '✨'], onMsg: '打開烤爐，麵包香噴噴的 🍞', offMsg: '把爐門關好了', use: '點一下打開／關上烤爐', draw: (p, v) => FURN_ART('oven', v || (p && p.open ? '3' : 'v1')) },
  drawer: { name: '抽屜木櫃', cat: 'F', r: 0, w: 1.1, price: 220, act: 'crate', new: 1, prevs: FR4, fx: ['🧦', '📖', '✨'], onMsg: '拉開抽屜，看看裡面收著什麼 🧦', offMsg: '把抽屜推回去了', use: '點一下拉開／關上抽屜', draw: (p, v) => FURN_ART('drawer', v || (p && p.open ? '3' : 'v1')) },
  flowerbox: { name: '木花盆', cat: 'P', r: 1, w: 1.2, price: 240, act: 'crate', new: 1, prevs: FR4, fx: ['🌸', '🌼', '🦋'], onMsg: '花開了！木花盆開滿小花 🌸', offMsg: '小花休息合起來了 🌱', use: '點一下看花朵開花', draw: (p, v) => FURN_ART('flowerbox', v || (p && p.open ? '3' : 'v1')) },
  fountain: { name: '石噴泉', cat: 'S', r: 2, w: 1.5, price: 480, act: 'fountain', new: 1, prevs: FR4, use: '點一下，泉水嘩啦啦流出來', draw: (p, v) => FURN_ART('fountain', v || 'v1') },
  birdhouse: { name: '吊掛鳥屋', cat: 'P', r: 1, w: 0.9, price: 220, act: 'green', new: 1, prevs: FR4, use: '點一下，鳥屋輕輕搖晃', draw: (p, v) => FURN_ART('birdhouse', v || 'v1') },
  bookcase: { name: '木書櫃', cat: 'F', r: 1, w: 1.2, price: 320, act: 'crate', new: 1, prevs: FR4, fx: ['📖', '🔖', '✨'], onMsg: '抽出一本書，靜靜看了一會兒 📖', offMsg: '把書放回書櫃了', use: '點一下抽本書看', draw: (p, v) => FURN_ART('bookcase', v || (p && p.open ? '3' : 'v1')) },
  globe: { name: '地球儀', cat: 'S', r: 1, w: 0.8, price: 260, act: 'crystal', new: 1, prevs: FR4, use: '點一下，地球儀轉一圈看世界', draw: (p, v) => FURN_ART('globe', v || 'v1') },
  herbcabinet: { name: '藥草櫃', cat: 'F', r: 1, w: 1.1, price: 300, act: 'crate', new: 1, prevs: FR4, fx: ['🌿', '🫙', '✨'], onMsg: '打開藥草櫃，裡面收著一瓶瓶香草 🌿', offMsg: '把櫃門關好了', use: '點一下打開／關上藥草櫃', draw: (p, v) => FURN_ART('herbcabinet', v || (p && p.open ? '3' : 'v1')) },
  /* ── 甜點店系列（v1-1 原姿／v1-2 動作姿勢）── */
  cupcakecab: { name: '杯子蛋糕櫃', cat: 'F', r: 1, w: 1.2, price: 320, act: 'crate', new: 1, prevs: PS2, fx: ['🧁', '✨', '🍰'], onMsg: '打開蛋糕櫃，杯子蛋糕排排站 🧁', offMsg: '把櫃門關好了', use: '點一下打開／關上蛋糕櫃', draw: (p, v) => FURN_ART('cupcakecab', v || (p && p.open ? 'v1-2' : 'v1-1')) },
  displaycase: { name: '玻璃展示櫃', cat: 'F', r: 1, w: 1.1, price: 320, act: 'crate', new: 1, prevs: PS2, fx: ['🍮', '✨'], onMsg: '滑開玻璃門，甜點看得清清楚楚 🍮', offMsg: '把玻璃門關好了', use: '點一下滑開／關上玻璃門', draw: (p, v) => FURN_ART('displaycase', v || (p && p.open ? 'v1-2' : 'v1-1')) },
  cookieshelf: { name: '餅乾架', cat: 'F', r: 1, w: 1.0, price: 280, act: 'crate', new: 1, prevs: PS2, fx: ['🍪', '✨'], onMsg: '打開下櫃，裡面藏著好多餅乾 🍪', offMsg: '把櫃門關好了', use: '點一下打開／關上餅乾櫃', draw: (p, v) => FURN_ART('cookieshelf', v || (p && p.open ? 'v1-2' : 'v1-1')) },
  cashier: { name: '甜點收銀台', cat: 'F', r: 2, w: 1.3, price: 420, act: 'crate', new: 1, prevs: PS2, fx: ['🧾', '🪙', '✨'], onMsg: '收銀機喀噠一聲，吐出一張收據 🧾', offMsg: '把收據收起來了', use: '點一下，收銀機吐收據', draw: (p, v) => FURN_ART('cashier', v || (p && p.open ? 'v1-2' : 'v1-1')) },
  islandcounter: { name: '甜點中島', cat: 'F', r: 1, w: 1.4, price: 380, act: 'crate', new: 1, prevs: PS2, fx: ['🍩', '✨'], onMsg: '拉開中島抽屜，烘焙工具收得整整齊齊 🍩', offMsg: '把抽屜推回去了', use: '點一下拉開／關上抽屜', draw: (p, v) => FURN_ART('islandcounter', v || (p && p.open ? 'v1-2' : 'v1-1')) },
  candycart: { name: '糖果推車', cat: 'F', r: 2, w: 1.4, price: 420, act: 'crate', new: 1, prevs: PS2, fx: ['🍬', '🍭', '✨'], onMsg: '掀起糖果車遮棚，糖果都亮出來了 🍬', offMsg: '把遮棚放下了', use: '點一下掀起／放下遮棚', draw: (p, v) => FURN_ART('candycart', v || (p && p.open ? 'v1-2' : 'v1-1')) },
  roundtable: { name: '圓桌', cat: 'F', r: 1, w: 1.2, price: 300, act: 'table', new: 1, prevs: PS2, use: '點一下擺上下午茶點心', draw: (p, v) => FURN_ART('roundtable', v || 'v1-1') },
  heartchair: { name: '愛心椅', cat: 'F', r: 1, w: 0.9, price: 280, act: 'seat', new: 1, prevs: PS2, use: '點一下，寵物會跑來坐坐休息', draw: (p, v) => FURN_ART('heartchair', v || 'v1-1') },
  menusign: { name: '菜單立牌', cat: 'S', r: 0, w: 0.7, price: 150, act: 'pretty', new: 1, prevs: PS2, use: '點一下看看今天有什麼甜點', draw: (p, v) => FURN_ART('menusign', v || 'v1-1') },
  gumball: { name: '糖果機', cat: 'S', r: 2, w: 0.9, price: 400, act: 'crate', new: 1, prevs: PS2, fx: ['🍬', '⭐', '✨'], onMsg: '轉動糖果機，掉出一顆亮晶晶的糖球 🍬', offMsg: '把轉柄轉回去了', use: '點一下轉轉糖果機', draw: (p, v) => FURN_ART('gumball', v || (p && p.open ? 'v1-2' : 'v1-1')) },
  cookiejar: { name: '餅乾罐櫃', cat: 'F', r: 1, w: 1.0, price: 280, act: 'crate', new: 1, prevs: PS2, fx: ['🍪', '🥛', '✨'], onMsg: '打開餅乾罐，香香的餅乾味飄出來 🍪', offMsg: '把罐蓋蓋好了', use: '點一下打開／關上餅乾罐', draw: (p, v) => FURN_ART('cookiejar', v || (p && p.open ? 'v1-2' : 'v1-1')) },
  teacart: { name: '茶點推車', cat: 'F', r: 1, w: 1.2, price: 320, act: 'crate', new: 1, prevs: PS2, fx: ['🫖', '🍰', '✨'], onMsg: '拉出托盤，茶點上桌囉 🫖', offMsg: '把托盤推回去了', use: '點一下拉出／收好托盤', draw: (p, v) => FURN_ART('teacart', v || (p && p.open ? 'v1-2' : 'v1-1')) },
  floorlamp: { name: '落地燈', cat: 'L', r: 1, w: 0.7, price: 240, act: 'lamp', new: 1, prevs: PS2, use: '點一下開關燈，房間跟著變亮', draw: (p, v) => FURN_ART('floorlamp', v || (typeof HFX !== 'undefined' && HFX.lamp ? 'v1-2' : 'v1-1')) },
  plantpot: { name: '小盆栽', cat: 'P', r: 0, w: 0.8, price: 160, act: 'green', new: 1, prevs: PS2, use: '點一下，葉子輕輕搖晃', draw: (p, v) => FURN_ART('plantpot', v || 'v1-1') },
  shopsign: { name: '甜點店招牌', cat: 'S', r: 1, w: 0.9, price: 260, act: 'pretty', new: 1, prevs: PS2, use: '甜點店今天也開張囉', draw: (p, v) => FURN_ART('shopsign', v || 'v1-1') },
});
/* 水獺扭蛋攤動態收藏獎品（2026-12-23）：assets/otp/<key>-0..3.webp 四格循環動畫，畫格時間依設計建議。
   四張圖疊在一起，CSS 依序切換不透明度（.otpf）；減少動態時只顯示第一格。 */
const FURN_ANI = (k, ms) => [0, 1, 2, 3].map(i => `<image class="otpf" href="assets/otp/${k}-${i}.webp" x="0" y="-7" width="120" height="125" preserveAspectRatio="xMidYMax meet" style="${i ? 'opacity:0;' : ''}animation-duration:${ms * 4}ms;animation-delay:${i * ms - ms * 4}ms"/>`).join('');
Object.assign(FURN, {
  pearllamp: { name: '珍珠貝殼夜燈', cat: 'L', r: 1, w: 0.8, price: 220, act: 'lamp', new: 1, use: '珍珠會慢慢發光，點一下開關夜燈', draw: () => FURN_ANI('pearllamp', 250) },
  crystalbottle: { name: '水晶泡泡瓶', cat: 'C', r: 1, w: 0.6, price: 220, new: 1, use: '瓶子裡的小氣泡一顆顆往上冒', draw: () => FURN_ANI('crystalbottle', 180) },
  fishbowl: { name: '悠游小魚缸', cat: 'S', r: 1, w: 0.8, price: 240, new: 1, use: '小金魚在魚缸裡左右游來游去', draw: () => FURN_ANI('fishbowl', 300) },
  lilyfount: { name: '迷你睡蓮噴泉', cat: 'S', r: 2, w: 1.1, price: 320, new: 1, use: '睡蓮噴泉流水不停，水波一圈圈擴散', draw: () => FURN_ANI('lilyfount', 200) },
  moonfirefly: { name: '月光螢火蟲燈', cat: 'L', r: 2, w: 0.8, price: 320, new: 1, use: '螢火蟲的暖光一明一暗，點一下開關燈', draw: () => FURN_ANI('moonfirefly', 400) },
  otterfloat: { name: '漂浮小水獺', cat: 'S', r: 3, w: 1.2, price: 600, act: 'pretty', new: 1, use: '小水獺抱著石頭，在泳圈上悠哉漂浮', draw: () => FURN_ANI('otterfloat', 350) },
  /* 第三、四批（名稱／稀有度／畫格時間為暫定，可再調整） */
  frogchime: { name: '青蛙荷葉風鈴', cat: 'S', r: 0, w: 0.6, wall: true, price: 220, new: 1, use: '風一吹，小青蛙風鈴叮叮噹噹響', draw: () => FURN_ANI('frogchime', 300) },
  jellybottle: { name: '水母星光瓶', cat: 'C', r: 1, w: 0.5, price: 220, new: 1, use: '瓶子裡的小水母慢慢漂上漂下', draw: () => FURN_ANI('jellybottle', 300) },
  aquajar: { name: '水草生態瓶', cat: 'C', r: 0, w: 0.6, price: 220, new: 1, use: '水草輕輕搖，小氣泡一顆顆冒上來', draw: () => FURN_ANI('aquajar', 300) },
  tropicbowl: { name: '熱帶魚小魚缸', cat: 'S', r: 1, w: 0.8, price: 240, new: 1, use: '三條小熱帶魚在魚缸裡游來游去', draw: () => FURN_ANI('tropicbowl', 300) },
  otterboat: { name: '水獺划船音樂盒', cat: 'S', r: 2, w: 1.0, price: 320, act: 'music', new: 1, use: '小水獺划著葉子船，音樂盒叮咚播放', draw: () => FURN_ANI('otterboat', 250) },
  mushdome: { name: '發光蘑菇玻璃罩', cat: 'C', r: 2, w: 0.8, price: 320, new: 1, use: '玻璃罩裡的小蘑菇輪流發出藍紫色的光', draw: () => FURN_ANI('mushdome', 400) },
  waterwheel: { name: '森林小水車', cat: 'S', r: 2, w: 1.1, price: 320, new: 1, use: '水流不停，木水車慢慢轉動', draw: () => FURN_ANI('waterwheel', 200) },
  lilyduck: { name: '睡蓮小鴨音樂盆', cat: 'S', r: 2, w: 1.0, price: 320, act: 'music', new: 1, use: '小鴨在睡蓮旁游一圈，音符跟著飄起來', draw: () => FURN_ANI('lilyduck', 300) },
  bonsaipond: { name: '彩虹露珠盆景', cat: 'P', r: 2, w: 1.0, price: 320, new: 1, use: '荷葉上的露珠閃著彩虹光，滴進小水池', draw: () => FURN_ANI('bonsaipond', 350) },
  otterbath: { name: '水獺泡澡木桶', cat: 'S', r: 3, w: 1.0, price: 600, act: 'pretty', new: 1, use: '小水獺泡在熱水裡，冒著暖暖的蒸氣', draw: () => FURN_ANI('otterbath', 350) },
  otterhammock: { name: '葉子吊床小水獺', cat: 'S', r: 3, w: 1.0, price: 600, act: 'pretty', new: 1, use: '小水獺在葉子吊床上睡午覺，輕輕晃呀晃', draw: () => FURN_ANI('otterhammock', 400) },
  windmill: { name: '水獺葉子風車', cat: 'S', r: 3, w: 1.1, price: 600, act: 'pretty', new: 1, use: '葉子風車轉呀轉，小水獺在旁邊幫忙打水', draw: () => FURN_ANI('windmill', 250) },
  /* 第五、六批（名稱／稀有度／畫格時間為暫定） */
  cloudpot: { name: '雲朵澆花盆栽', cat: 'P', r: 0, w: 0.7, price: 220, new: 1, use: '小雲朵飄在盆栽上，下起細細的小雨', draw: () => FURN_ANI('cloudpot', 300) },
  bottlemsg: { name: '漂流瓶紙船罐', cat: 'C', r: 0, w: 0.7, price: 220, new: 1, use: '罐子裡的紙船和漂流瓶隨著水波搖晃', draw: () => FURN_ANI('bottlemsg', 300) },
  mushlamp: { name: '夢幻蘑菇燈罩', cat: 'L', r: 1, w: 0.6, price: 220, act: 'lamp', new: 1, use: '玻璃罩裡的小蘑菇換著顏色發光', draw: () => FURN_ANI('mushlamp', 400) },
  snailjar: { name: '蝸牛小森林罐', cat: 'C', r: 0, w: 0.6, price: 220, new: 1, use: '小蝸牛在玻璃罐裡的樹枝上慢慢爬', draw: () => FURN_ANI('snailjar', 400) },
  starjar: { name: '星光瓶提燈', cat: 'L', r: 1, w: 0.6, price: 220, act: 'lamp', new: 1, use: '瓶子裡的星光一閃一閃，點一下開關燈', draw: () => FURN_ANI('starjar', 400) },
  snowglobe: { name: '雪景水晶球', cat: 'C', r: 0, w: 0.6, price: 220, new: 1, use: '水晶球裡的小木屋下著雪', draw: () => FURN_ANI('snowglobe', 400) },
  teaset: { name: '倒茶小茶壺組', cat: 'F', r: 0, w: 0.7, price: 220, act: 'pretty', new: 1, use: '小茶壺自己倒茶，茶杯冒著熱氣', draw: () => FURN_ANI('teaset', 300) },
  moonchime: { name: '月亮水晶風鈴', cat: 'S', r: 0, w: 0.6, wall: true, price: 220, new: 1, use: '月亮和水晶吊飾輕輕搖，鈴鐺叮噹響', draw: () => FURN_ANI('moonchime', 350) },
  shellfount: { name: '海螺水獺噴泉', cat: 'S', r: 2, w: 1.0, price: 320, act: 'fountain', new: 1, use: '石雕小水獺捧著海螺，噴出一道水柱', draw: () => FURN_ANI('shellfount', 250) },
  bamboospout: { name: '竹筒流水', cat: 'S', r: 2, w: 1.0, price: 320, act: 'fountain', new: 1, use: '竹筒裝滿水就咚一聲倒進石盆', draw: () => FURN_ANI('bamboospout', 250) },
  ottercup: { name: '茶杯小水獺', cat: 'S', r: 2, w: 0.7, price: 320, act: 'pretty', new: 1, use: '小水獺泡在茶杯裡，頭上冒著熱氣', draw: () => FURN_ANI('ottercup', 350) },
  lotusbox: { name: '蓮花音樂盒', cat: 'S', r: 2, w: 0.8, price: 320, act: 'music', new: 1, use: '轉一轉發條，蓮花音樂盒飄出音符', draw: () => FURN_ANI('lotusbox', 300) },
  wishwell: { name: '森林許願井', cat: 'S', r: 2, w: 0.9, price: 320, act: 'pretty', new: 1, use: '轉動轆轤，水桶慢慢放進井裡', draw: () => FURN_ANI('wishwell', 300) },
  birdbath: { name: '小鳥戲水盆', cat: 'S', r: 2, w: 0.9, price: 320, act: 'pretty', new: 1, use: '小鳥飛來石盆裡玩水，濺起小水花', draw: () => FURN_ANI('birdbath', 300) },
  crystalfall: { name: '水晶瀑布石景', cat: 'S', r: 3, w: 1.2, price: 600, act: 'fountain', new: 1, use: '瀑布從水晶岩間流下，閃著彩色的光', draw: () => FURN_ANI('crystalfall', 200) },
  otterfish: { name: '浮木釣魚小水獺', cat: 'S', r: 3, w: 1.2, price: 600, act: 'pretty', new: 1, use: '小水獺坐在浮木上，耐心等魚上鉤', draw: () => FURN_ANI('otterfish', 350) },
  otterlily: { name: '荷葉提燈小水獺', cat: 'S', r: 3, w: 1.2, price: 600, act: 'pretty', new: 1, use: '小水獺躺在荷葉上，提燈暖暖地亮著', draw: () => FURN_ANI('otterlily', 400) },
  lightboat: { name: '星光小木船', cat: 'S', r: 3, w: 1.3, price: 600, act: 'pretty', new: 1, use: '掛滿燈串的小木船在水面輕輕搖晃', draw: () => FURN_ANI('lightboat', 350) },
});
/* 舊家具依分類＋名稱自動配上互動與用途，讓每件家具點了都有反應 */
Object.entries(FURN).forEach(([k, f]) => {
  const n = f.name || '';
  if (!f.act) {
    if (f.cat === 'L') f.act = 'lamp';
    else if (f.cat === 'B' && /窗/.test(n)) f.act = 'win';
    else if (f.cat === 'F' && /椅|沙發|床|凳|搖/.test(n)) f.act = 'seat';
    else if (/水族|魚缸/.test(n)) f.act = 'aqua';
    else if (/傳送門/.test(n)) f.act = 'portal';
    else if (/樓梯|旋梯/.test(n)) f.act = 'stairs';
    else if (f.cat === 'B' && /門/.test(n)) f.act = 'door';
    else if (/時鐘|掛鐘|擺鐘/.test(n)) f.act = 'clock';
    else if (/鏡/.test(n)) f.act = 'mirror';
    else if (/梳妝/.test(n)) f.act = 'vanity';
    else if (/寶箱|木箱|木頭箱/.test(n)) f.act = 'chest';
    else if (/衣櫃|衣帽架|衣架/.test(n)) f.act = 'clothes';
    else if (/書桌|寫字桌|讀書桌/.test(n)) f.act = 'desk';
    else if (/書櫃|書架|書堆|卷軸/.test(n)) f.act = 'book';
    else if (/壁爐/.test(n)) f.act = 'fire';
    else if (/電視/.test(n)) f.act = 'tv';
    else if (/冰箱/.test(n)) f.act = 'petfood';
    else if (/微波爐|洗衣機/.test(n)) f.act = 'appliance';
    else if (/垃圾桶/.test(n)) f.act = 'bin';
    else if (/噴水池|噴泉/.test(n)) f.act = 'fountain';
    else if (/貝殼/.test(n)) f.act = 'shell';
    else if (/尺/.test(n)) f.act = 'ruler';
    else if (/櫃|架|梯架/.test(n)) f.act = 'cabinet';
    else if (/桌|檯/.test(n)) f.act = 'table';
    else if (/燈|燭/.test(n)) f.act = 'lamp';
    else if (/睡墊|坐墊|抱枕|靠墊|玩偶|泰迪/.test(n)) f.act = 'petitem';
    else if (/椅|沙發|床|凳|搖/.test(n)) f.act = 'seat';
    else if (/水晶|魔法|捕夢網|彩虹|地球儀/.test(n)) f.act = 'crystal';
    else if (/畫|相框/.test(n)) f.act = 'frame';
    else if (f.cat === 'C') f.act = 'show';
    else if (f.cat === 'T') f.act = 'petitem';
    else if (f.cat === 'P' || /盆|花|樹|藤|葉|草|籬|拱門|欄杆|花架|花環/.test(n)) f.act = 'green';
    else if (f.cat === 'R' || /地毯|毯|地墊|地板/.test(n)) f.act = 'rug';
    else f.act = 'pretty';
  }
  if (f.act === 'win' && !f.win) f.win = /雪/.test(f.name) ? 'snow' : /楓|山景|秋/.test(f.name) ? 'leaf' : /星/.test(f.name) ? 'star' : 'petal';
  if (!f.use) f.use = { lamp: '點一下開關燈，房間跟著變亮變暗', win: '點一下，窗外會飄起花瓣', seat: '點一下，寵物會跑來坐坐休息', aqua: '打開水族箱，看看已登錄的魚', show: '點一下翻看收藏', petitem: '點一下，寵物會跑來玩',
    door: '點一下走出小屋，回森林', stairs: '點一下，上下樓層', portal: '點一下，傳送到別的房間', clock: '點一下，時鐘報時', mirror: '點一下照照鏡子', chest: '點一下打開寶箱看看', clothes: '點一下挑件衣服', book: '點一下抽本書看看', desk: '點一下，看看今天的任務', vanity: '點一下梳妝打扮', fire: '點一下，壁爐暖暖的', tv: '點一下看電視', appliance: '點一下讓它運轉起來', bin: '點一下丟個垃圾', table: '點一下擺上點心', cabinet: '點一下打開櫃子', green: '點一下，植物輕輕搖晃', shell: '點一下，聽大海的聲音', ruler: '點一下量一量', crystal: '點一下，閃出魔法光', pretty: '點一下欣賞它' }[f.act] || '擺在小屋裡做裝飾';
  if (!f.tag) f.tag = f.act === 'show' || f.act === 'aqua' ? 'show' : f.act ? 'act' : 'deco';
});
const FTAGS = { deco: '裝飾', act: '可互動', show: '收藏展示' };
const furnTagChip = f => `<i class="ftag t-${f.tag || 'deco'}">${FTAGS[f.tag || 'deco']}</i>`;
const POND_BGS = [['lotus', '荷花'], ['dock', '木棧'], ['sakura', '櫻花'], ['moss', '苔蘚'], ['maple', '楓葉'], ['rainbow', '彩虹'], ['bamboo', '竹林'], ['night', '月夜'], ['snow', '雪景'], ['cave', '奇幻祕池']];

/* --- 房間特效層 --- */
const HFX = { room: '', lamp: 0, win: '', pond: 0 };
const hfxEl = () => { const box = document.querySelector('.hroombox'); if (!box) return null; let e = box.querySelector('#hfx'); if (!e) { e = document.createElement('div'); e.id = 'hfx'; box.appendChild(e); } return e; };
const itemAnchor = (p, g) => { const f = FURN[p.id], k = kindOf(f); if (k === 'wall') { const w = f.w * 0.75 * g.cw(0) * (p.s || 1); return [p.x, p.y + w * 0.5]; } const [fw, fd] = foot(f, g, p.rot), u = (p.c + fw / 2) / g.c, v = (p.r + (k === 'rug' ? fd * 0.9 : fd * 0.82)) / g.r; return g.P(u, v); };
const fxSpot = (x, y) => { const svg = document.getElementById('room'); if (!svg) return [0, 0]; const r = svg.getBoundingClientRect(), g = RG(roomKey()), s = Math.min(r.width / 800, r.height / g.H); return [(r.width - 800 * s) / 2 + x * s, (r.height - g.H * s) / 2 + y * s]; };
function fxBurst(x, y, chars, cls, n = 5) {
  const h = hfxEl(); if (!h) return; const [px, py] = fxSpot(x, y);
  for (let i = 0; i < n; i++) { const d = document.createElement('span'); d.className = 'fxpop ' + cls; d.textContent = chars[i % chars.length]; d.style.left = (px - 12 + (Math.random() * 56 - 28)) + 'px'; d.style.top = (py - 10) + 'px'; d.style.setProperty('--dx', (Math.random() * 60 - 30).toFixed(0) + 'px'); d.style.setProperty('--dd', (Math.random() * 0.5).toFixed(2) + 's'); h.appendChild(d); setTimeout(() => d.remove(), 2000); }
}
function furnTap(i) {
  const list = curList(), p = list[i], f = p && FURN[p.id];
  if (!f || !f.act) return;
  sfx('tap');
  const g = RG(roomKey()), [ax, ay] = itemAnchor(p, g);
  const fn = { lamp: furnLamp, win: furnWin, seat: furnSeat, petitem: furnPetItem, petfood: furnPetItem, music: furnMusic, rug: furnRug, aqua: furnAqua, show: furnShow, mail: furnMail, board: furnBoard, photo: furnPhoto, fountain: furnFountain, frame: furnFrame, plant: furnPlant,
    door: furnDoor, stairs: furnStairs, portal: furnPortal, clock: furnClock, mirror: furnMirror, chest: furnChest, crate: furnCrate, clothes: furnClothes, book: furnBook, desk: furnBoard, vanity: furnVanity, fire: furnFire, tv: furnTv, appliance: furnAppliance, bin: furnBin, table: furnTable, cabinet: furnCabinet, green: furnGreen, shell: furnShell, ruler: furnRuler, crystal: furnCrystal, pretty: furnPretty }[f.act];
  if (fn) fn(p, i, f, g, ax, ay);
}
/* 燈具：關→暖光→夜燈→關 */
function furnLamp() { HFX.lamp = (HFX.lamp + 1) % 3; if (typeof drawRoom === 'function') drawRoom(); else lampApply(); toast(['燈關掉了', '亮起暖暖的燈光 ✨', '換成柔和的夜燈 🌙'][HFX.lamp]); }
function lampApply() {
  const svg = document.getElementById('room'); if (!svg) return;
  const old = svg.querySelector('#fxglow'); if (old) old.remove();
  if (!HFX.lamp) return;
  const g = RG(roomKey()), warm = HFX.lamp === 1;
  const grad = warm ? '<radialGradient id="fxgg" cx="50%" cy="45%" r="75%"><stop offset="0%" stop-color="#ffe9a8" stop-opacity=".4"/><stop offset="60%" stop-color="#ffca6a" stop-opacity=".15"/><stop offset="100%" stop-color="#5a3a1e" stop-opacity=".3"/></radialGradient>'
    : '<radialGradient id="fxgg" cx="50%" cy="42%" r="80%"><stop offset="0%" stop-color="#26346e" stop-opacity=".32"/><stop offset="55%" stop-color="#1b2350" stop-opacity=".45"/><stop offset="100%" stop-color="#0d1230" stop-opacity=".62"/></radialGradient>';
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'g'); el.id = 'fxglow';
  el.innerHTML = `<defs>${grad}</defs><rect width="800" height="${g.H.toFixed(1)}" fill="url(#fxgg)" style="pointer-events:none"/>` + (warm ? '' : [...Array(8)].map(() => `<circle class="fxfirefly" cx="${(60 + Math.random() * 680).toFixed(0)}" cy="${(30 + Math.random() * g.H * 0.8).toFixed(0)}" r="2.5" fill="#d8f6a0" opacity=".85"/>`).join(''));
  svg.appendChild(el);
}
/* 窗外飄花/楓葉/雪 */
function furnWin(p, i, f) { HFX.win = HFX.win === f.win ? '' : (f.win || 'petal'); winApply(); toast(HFX.win ? '窗外飄起了' + { petal: '櫻花花瓣 🌸', leaf: '楓葉 🍁', snow: '雪花 ❄️', star: '小星星 ⭐' }[HFX.win] : '窗外恢復平靜了'); }
function winApply() {
  const h = hfxEl(); if (!h) return;
  h.querySelectorAll('.fxwin').forEach(e => e.remove());
  if (!HFX.win) return;
  const d = document.createElement('div'); d.className = 'fxwin ' + HFX.win;
  d.innerHTML = [...Array(14)].map(() => `<span style="--x:${(4 + Math.random() * 92).toFixed(0)}%;--dd:${(Math.random() * 4).toFixed(1)}s;--tt:${(4 + Math.random() * 3).toFixed(1)}s">${{ petal: '🌸', leaf: '🍁', snow: '❄️', star: '⭐' }[HFX.win]}</span>`).join('');
  h.appendChild(d);
}
/* 寵物坐上去 / 來吃點心 / 來玩 */
function furnSeat(p, i, f, g, ax, ay) {
  if (p.sit) { const k = p.sit, el = document.querySelector(`.pet[data-p="${k}"] .petb`); if (el) el.classList.remove('rest', 'play'); p.sit = null; save(); toast(`${PETS[k] || '寵物'}站起來了`); return; }
  const ks = petsHere(); if (!ks.length) return toast('還沒有寵物入住，先去領養一隻吧！');
  const k = ks.find(x => !curList().some(q => q.sit === x)) || ks[0];
  const [u, v] = g.inv(ax, ay + 4);
  PETPOS[k] = { u: Math.max(.08, Math.min(.92, u)), v: Math.max(.25, Math.min(.95, v)) };
  const el = document.querySelector(`.pet[data-p="${k}"]`);
  if (el) { const [x, y] = g.P(PETPOS[k].u, PETPOS[k].v); el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
  p.sit = k; save();
  setTimeout(() => { const b = document.querySelector(`.pet[data-p="${k}"] .petb`); if (b && p.sit === k) b.classList.add('rest'); }, 1650);
  toast(`${PETS[k] || '寵物'}跑去${f.name}上休息 💤`);
}
function furnPetItem(p, i, f, g, ax, ay) {
  const ks = petsHere(); if (!ks.length) return toast('還沒有寵物入住，先去領養一隻吧！');
  const k = ks[Math.floor(Math.random() * ks.length)], [u, v] = g.inv(ax, ay + 4);
  PETPOS[k] = { u: Math.max(.08, Math.min(.92, u)), v: Math.max(.25, Math.min(.95, v)) };
  const el = document.querySelector(`.pet[data-p="${k}"]`);
  if (el) { const [x, y] = g.P(PETPOS[k].u, PETPOS[k].v); el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
  setTimeout(() => { const b = document.querySelector(`.pet[data-p="${k}"] .petb`); if (b) b.classList.add('play'); }, 1500);
  fxBurst(ax, ay - 14, f.act === 'petfood' ? ['🫐', '💕', '😋'] : ['💕', '⭐', '🐾'], 'fxheart');
}
/* 音樂盒：短旋律＋音符＋月牙亮一下 */
function furnMusic(p, i, f, g, ax, ay) {
  if (soundOn) { const a = ac(); if (a) [523, 659, 784, 988, 784, 659, 523, 392].forEach((fr, n) => { const o = a.createOscillator(), gn = a.createGain(), t = a.currentTime + n * 0.22; o.type = 'sine'; o.frequency.value = fr; gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(0.16, t + 0.03); gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.4); o.connect(gn); gn.connect(a.destination); o.start(t); o.stop(t + 0.45); }); }
  fxBurst(ax, ay - 20, ['🎵', '🎶', '♪'], 'fxnote', 7);
  if (p.id === 'moonbox') { const h = hfxEl(); if (h) { const [px, py] = fxSpot(ax, ay - 30), d = document.createElement('span'); d.className = 'fxmoon'; d.textContent = '🌙'; d.style.left = (px - 22) + 'px'; d.style.top = (py - 22) + 'px'; h.appendChild(d); setTimeout(() => d.remove(), 2100); } }
}
/* 泡泡地毯 */
function furnRug(p, i, f, g, ax, ay) { fxBurst(ax, ay - 8, ['🫧', '🫧', '🫧'], 'fxbub', 6); }
/* 水族箱：放已登錄的魚；星河水族箱還能換池塘景色與日夜 */
function furnAqua(p, i, f) {
  const dex = fishSt().dex, got = FISH.filter(sp => dex[sp.id]), star = p.id === 'startank';
  const bgs = POND_BGS.filter(([k]) => k !== 'cave' || fishUnlocked());
  modal(`<h2>${f.name}</h2><p class="mnote center">選一隻已登錄的魚放進水族箱${star ? '，還能換池塘景色和日夜' : ''}。</p>
    ${star ? `<div class="fxaopt"><b>池塘景色</b><div class="fxabgs">${bgs.map(([k, n]) => `<button class="btn sm ${p.bg === k ? 'main' : ''}" data-abg="${k}">${n}</button>`).join('')}</div><div class="row center" style="gap:8px"><button class="btn sm ${p.night ? '' : 'main'}" data-anight="0">☀️ 白天</button><button class="btn sm ${p.night ? 'main' : ''}" data-anight="1">🌙 夜晚</button></div></div>` : ''}
    <div class="fxagrid">${got.length ? got.map(sp => `<button class="fxafish ${p.fish === sp.img ? 'on' : ''}" data-afish="${sp.img}">${fishImg(sp.img)}<b>${sp.n}</b></button>`).join('') : '<p class="mnote center">圖鑑還是空的，先去釣魚池釣幾條魚吧！</p>'}</div>`);
  $('#mbox').querySelectorAll('[data-afish]').forEach(b => b.onclick = () => { p.fish = b.dataset.afish; save(); drawRoom(); sfx('ok'); closeModal(); toast(`${FISH.find(s => s.img === p.fish).n}游進水族箱了！`); });
  $('#mbox').querySelectorAll('[data-abg]').forEach(b => b.onclick = () => { p.bg = b.dataset.abg; save(); drawRoom(); furnAqua(p, i, f); });
  $('#mbox').querySelectorAll('[data-anight]').forEach(b => b.onclick = () => { p.night = +b.dataset.anight; save(); drawRoom(); furnAqua(p, i, f); });
}
/* 收藏展示 */
function furnShow(p, i, f) { (f.show || (/魚|圖鑑/.test(f.name) ? 'fish' : 'badge')) === 'fish' ? fishDex() : openBook('m'); }
function furnMail() { (typeof loadMod === 'function' ? loadMod('party-news') : Promise.resolve()).then(() => openPartyNews()).catch(() => toast('消息暫時載不進來，稍後再看')); }
function furnBoard() { openToday(); }
/* 金鯉噴泉：金魚躍出再落回 */
function furnFountain(p, i, f, g, ax, ay) {
  const h = hfxEl(); if (!h) return;
  const [px, py] = fxSpot(ax, ay - 20), d = document.createElement('div');
  d.className = 'fxkoi'; d.innerHTML = '<img src="assets/fp-f20.webp" alt="">';
  d.style.left = (px - 34) + 'px'; d.style.top = py + 'px';
  h.appendChild(d); setTimeout(() => fxBurst(ax, ay + 4, ['💧', '💦'], 'fxbub', 5), 900); setTimeout(() => d.remove(), 1700);
}
/* 森林相機：拍照小合照 */
function furnPhoto() {
  const pets = petsHere();
  const roomIm = document.getElementById('sc-rm_' + roomKey());
  const bgs = [['room', '現在的房間', roomIm ? roomIm.getAttribute('href') : ''], ...POND_BGS.filter(([k]) => k !== 'cave' || fishUnlocked()).map(([k, n]) => [k, n + '池塘', `assets/pond-${k}.webp`])];
  modal(`<h2>📷 森林相機</h2>
    <div class="fxphoto">
      <div class="fxprow"><b>背景</b><select id="pbg">${bgs.map(([k, n], j) => `<option value="${j}">${n}</option>`).join('')}</select>
        <b>動物</b><select id="ppet"><option value="">不要動物</option>${pets.map(k => `<option value="${k}">${PETS[k] || k}</option>`).join('')}</select></div>
      <canvas id="pcv" width="640" height="430"></canvas>
      <div class="row center"><button class="btn main" id="psnap">📸 拍照</button><a class="btn sm" id="pdl" download="小屋合照.png" style="display:none">💾 存下來</a></div>
    </div>`);
  const load = src => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  $('#psnap').onclick = async () => {
    const cv = $('#pcv'), x = cv.getContext('2d'), [k, , src] = bgs[+$('#pbg').value];
    x.fillStyle = '#f7eeda'; x.fillRect(0, 0, 640, 430);
    const bg = await load(src);
    if (bg) { const s = Math.max(640 / bg.naturalWidth, 430 / bg.naturalHeight); x.drawImage(bg, (640 - bg.naturalWidth * s) / 2, (430 - bg.naturalHeight * s) / 2, bg.naturalWidth * s, bg.naturalHeight * s); }
    const pk = $('#ppet').value;
    if (pk) { const def = document.getElementById('sc-' + petKey(pk)); const im = def ? await load(def.getAttribute('href')) : null;
      if (im) { const w = 200, h = w * im.naturalHeight / im.naturalWidth; x.fillStyle = 'rgba(0,0,0,.12)'; x.beginPath(); x.ellipse(320, 392, w * 0.42, 14, 0, 0, 7); x.fill(); x.drawImage(im, 320 - w / 2, 392 - h, w, h); } }
    x.strokeStyle = '#8b6a4f'; x.lineWidth = 14; x.strokeRect(7, 7, 626, 416);
    x.strokeStyle = '#d9b98a'; x.lineWidth = 3; x.strokeRect(14, 14, 612, 402);
    $('#pdl').href = cv.toDataURL('image/png'); $('#pdl').style.display = '';
    const fl = document.createElement('div'); fl.className = 'fxflash'; document.querySelector('.fxphoto').appendChild(fl); setTimeout(() => fl.remove(), 500);
    sfx('coin');
  };
}
/* 櫻花池相框：放大看池塘，可換一幅畫 */
function furnFrame(p, i, f) {
  const bgs = POND_BGS.filter(([k]) => k !== 'cave' || fishUnlocked()), cur = p.bg || 'sakura';
  modal(`<h2>${f.name}</h2><p class="mnote center">牆上的小池塘，可以換一幅喜歡的風景。</p>
    <div class="fxphoto"><img src="assets/pond-${cur}.webp" alt="" style="width:100%;border-radius:12px;display:block"></div>
    <div class="fxaopt"><b>換一幅畫</b><div class="fxabgs">${bgs.map(([k, n]) => `<button class="btn sm ${cur === k ? 'main' : ''}" data-fbg="${k}">${n}</button>`).join('')}</div></div>`);
  $('#mbox').querySelectorAll('[data-fbg]').forEach(b => b.onclick = () => { p.bg = b.dataset.fbg; save(); drawRoom(); sfx('tap'); furnFrame(p, i, f); });
}
/* 花盆：點一下換花色 */
function furnPlant(p) {
  p.v2 = ((p.v2 || 0) + 1) % 4; save(); drawRoom(); sfx('tap');
  toast('花變成' + ['粉紅色', '金黃色', '水藍色', '橘紅色'][p.v2] + '了！🌼');
}
/* 門：走出小屋回森林 */
function furnDoor() { toast('走出小屋，回森林囉 🌲'); setTimeout(() => { try { goHome(); } catch (e) {} }, 550); }
/* 樓梯／傳送門：換到隔壁的房間 */
function furnStairs() {
  const D = HD(), rs = HLV[D.lv].rooms; if (rs.length < 2) return toast('這裡只有一層樓');
  D.cur = ((D.cur || 0) + 1) % rs.length; HSEL = -1; PETPOS = {}; sfx('ok');
  floorTabs(); drawRoom(); toast('來到「' + ROOMS[rs[D.cur]].name + '」🪜');
}
function furnPortal(p, i, f, g, ax, ay) { fxBurst(ax, ay - 20, ['🌀', '✨', '💫'], 'fxnote', 8); setTimeout(furnStairs, 700); }
/* 時鐘報時 */
function furnClock() {
  const d = new Date(); toast(`🕰️ 現在是 ${d.getHours()} 點 ${String(d.getMinutes()).padStart(2, '0')} 分`);
  if (soundOn) { const a = ac(); if (a) [880, 660].forEach((fr, n) => { const o = a.createOscillator(), gn = a.createGain(), t = a.currentTime + n * 0.32; o.type = 'sine'; o.frequency.value = fr; gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(0.15, t + 0.03); gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); o.connect(gn); gn.connect(a.destination); o.start(t); o.stop(t + 0.55); }); }
}
/* 立鏡：照出今天的自己 */
function furnMirror() {
  let av = ''; try { av = animal(ST.avatar || 'bear', 60, 118, 1, { me: 1 }); } catch (e) { av = animal('bear', 60, 118, 1); }
  modal(`<h2>🪞 照鏡子</h2><div class="center mepack">${packImg('front', 'pk-mir')}<svg viewBox="0 0 120 125" style="width:170px">${av}</svg></div><p class="mnote center">鏡子裡的${(VIEW ? VIEW.n : ST.name) || '你'}，今天也很可愛！✨</p>`);
}
/* 寶箱：開出亮晶晶的回憶 */
function furnChest(p, i, f, g, ax, ay) { sfx('coin'); fxBurst(ax, ay - 14, ['✨', '💎', '🪙', '⭐'], 'fxheart', 6); toast('打開寶箱，裡面裝著閃亮亮的回憶 ✨'); }
/* 開闔型家具（木箱、寶箱、抽屜、暖爐…）：點一下切換狀態 */
function furnCrate(p, i, f, g, ax, ay) {
  p.open = !p.open; save(); drawRoom();
  if (p.open) { sfx('coin'); fxBurst(ax, ay - 14, f.fx || ['✨', '🍄', '🌰', '⭐'], 'fxheart', 5); toast(f.onMsg || `打開${f.name}，裡面藏著森林的小寶物 ✨`); }
  else toast(f.offMsg || `把${f.name}蓋好了 📦`);
}
/* 衣櫃衣架：挑衣服 */
function furnClothes(p, i, f, g, ax, ay) { fxBurst(ax, ay - 14, ['👗', '🎀', '👒', '🧦'], 'fxheart', 6); toast('翻一翻，挑一套好看的衣服 👗'); }
/* 書櫃書架：抽本書看 */
function furnBook(p, i, f, g, ax, ay) { fxBurst(ax, ay - 14, ['📖', '🔖', '✨'], 'fxnote', 5); toast('抽出一本書，靜靜看了一會兒 📖'); }
/* 梳妝台：打扮一下 */
function furnVanity(p, i, f, g, ax, ay) { fxBurst(ax, ay - 14, ['🪞', '💄', '🎀', '✨'], 'fxheart', 6); toast('梳妝打扮，今天也漂漂亮亮 💄'); }
/* 壁爐：燒得暖暖的 */
function furnFire(p, i, f, g, ax, ay) { fxBurst(ax, ay - 10, ['🔥', '✨'], 'fxheart', 6); toast('壁爐燒得暖暖的 🔥'); }
/* 電視：播森林頻道 */
function furnTv(p, i, f, g, ax, ay) { fxBurst(ax, ay - 14, ['📺', '🎬', '🍿'], 'fxnote', 6); toast('電視正在播「森林生活頻道」📺'); }
/* 微波爐／洗衣機：運轉一下 */
function furnAppliance(p, i, f, g, ax, ay) {
  const wash = /洗衣/.test(f.name);
  fxBurst(ax, ay - 12, wash ? ['🫧', '👕', '💦'] : ['🍽️', '✨', '🔔'], 'fxbub', 5);
  toast(wash ? '洗衣機轉呀轉，衣服洗香香 🫧' : '叮——東西熱好了 🍽️');
}
/* 垃圾桶：保持整潔 */
function furnBin(p, i, f, g, ax, ay) { fxBurst(ax, ay - 10, ['🧻', '🍃', '✨'], 'fxbub', 5); toast('把垃圾丟進去，房間好乾淨 🧹'); }
/* 桌子：擺上下午茶 */
function furnTable(p, i, f, g, ax, ay) { fxBurst(ax, ay - 12, ['🫖', '🍰', '🍪', '☕'], 'fxheart', 6); toast('桌上擺好了下午茶點心 🫖'); }
/* 櫃子收納 */
function furnCabinet(p, i, f, g, ax, ay) { fxBurst(ax, ay - 12, ['📦', '👕', '📚'], 'fxnote', 5); toast(`打開${f.name}，裡面收著好多東西`); }
/* 植栽綠意 */
function furnGreen(p, i, f, g, ax, ay) { fxBurst(ax, ay - 16, ['🌸', '🍃', '🌼', '🦋'], 'fxheart', 6); toast(f.name + '輕輕搖了搖 🌿'); }
/* 貝殼：聽海 */
function furnShell(p, i, f, g, ax, ay) { fxBurst(ax, ay - 12, ['🐚', '🌊', '💙'], 'fxnote', 5); toast('聽——貝殼裡有大海的聲音 🌊'); }
/* 尺子：量一量 */
function furnRuler(p, i, f, g, ax, ay) { fxBurst(ax, ay - 12, ['📏', '✨'], 'fxnote', 4); toast('量一量，今天好像又長高了一點 📏'); }
/* 水晶魔法小物：閃出魔法光 */
function furnCrystal(p, i, f, g, ax, ay) { fxBurst(ax, ay - 16, ['✨', '🔮', '💫', '⭐'], 'fxnote', 7); toast(f.name + '閃著夢幻的光 ✨'); }
/* 通用小擺設：欣賞一下 */
function furnPretty(p, i, f, g, ax, ay) { fxBurst(ax, ay - 12, ['✨', '⭐', '🌟'], 'fxnote', 5); toast('欣賞了一下' + f.name + ' ✨'); }
/* 佈置存檔：同一間房各存一套白天／夜晚佈置 */
function hLayouts() {
  if (VIEW || HMODE !== 'deco') return;
  const key = roomKey(), all = ST.house.lay = ST.house.lay || {}, lay = all[key] = all[key] || {};
  modal(`<h2>🖼️ 佈置存檔</h2><p class="mnote center">「${ROOMS[key].name}」可以各存一套白天與夜晚佈置，隨時切換氣氛。</p>
    ${[['day', '☀️ 白天'], ['night', '🌙 夜晚']].map(([k, n]) => `<div class="fxaopt"><b>${n}佈置</b><p class="mnote">${lay[k] ? `已存 ${lay[k].length} 件家具的擺法` : '還沒存過佈置'}</p><div class="row center"><button class="btn sm" data-ls="${k}">📥 存現在的樣子</button>${lay[k] ? `<button class="btn sm main" data-ll="${k}">✨ 套用這套佈置</button>` : ''}</div></div>`).join('')}`);
  $('#mbox').querySelectorAll('[data-ls]').forEach(b => b.onclick = () => { lay[b.dataset.ls] = JSON.parse(JSON.stringify(curList())); save(); sfx('ok'); toast('佈置存好了！'); hLayouts(); });
  $('#mbox').querySelectorAll('[data-ll]').forEach(b => b.onclick = () => { const a = lay[b.dataset.ll]; if (!a) return; hPushUndo(); const cl = curList(); cl.splice(0, cl.length, ...JSON.parse(JSON.stringify(a))); HSEL = -1; save(); closeModal(); drawRoom(); invUpdate(); sfx('ok'); toast('換好佈置了！'); });
}
/* 套裝效果：荷葉地毯＋藍星魚壁燈＋金鯉噴泉同在一房 → 池塘之夜 */
const pondSetOn = () => { const ids = new Set(curList().map(p => p.id)); return ['lilyrug', 'starlamp', 'koifount'].every(k => ids.has(k)); };
function pondSetApply() {
  const h = hfxEl(); if (!h) return;
  let b = h.querySelector('#pondset');
  if (!pondSetOn() || VIEW) { if (b) b.remove(); if (HFX.pond) { HFX.pond = 0; pondApply(); } return; }
  if (!b) { b = document.createElement('button'); b.id = 'pondset'; b.className = 'pondset'; b.innerHTML = '🌙 池塘之夜'; h.appendChild(b); b.onclick = () => { HFX.pond = !HFX.pond; b.classList.toggle('on', HFX.pond); pondApply(); sfx('tap'); toast(HFX.pond ? '小屋變成寧靜的池塘之夜 🌙' : '恢復原本的氣氛了'); }; }
  b.classList.toggle('on', !!HFX.pond);
}
function pondApply() {
  const svg = document.getElementById('room'); if (!svg) return;
  const old = svg.querySelector('#fxpond'); if (old) old.remove();
  if (!HFX.pond) return;
  const g = RG(roomKey()), el = document.createElementNS('http://www.w3.org/2000/svg', 'g'); el.id = 'fxpond';
  el.innerHTML = `<rect width="800" height="${g.H.toFixed(1)}" fill="#16224e" opacity=".4" style="pointer-events:none"/>` + [...Array(12)].map(() => `<circle class="fxfirefly" cx="${(50 + Math.random() * 700).toFixed(0)}" cy="${(30 + Math.random() * g.H * 0.75).toFixed(0)}" r="${(1.5 + Math.random() * 2).toFixed(1)}" fill="#c9e89a" opacity=".8"/>`).join('');
  svg.appendChild(el);
}
function roomFxApply() {
  const key = roomKey();
  if (HFX.room !== key) { HFX.room = key; HFX.lamp = 0; HFX.win = ''; HFX.pond = 0; const h = hfxEl(); if (h) h.innerHTML = ''; }
  lampApply(); pondSetApply();
}
/* 寵物踩過泡泡地毯 → 冒泡泡（順便清掉已離開座位的寵物狀態） */
setInterval(() => {
  if (typeof SCREEN === 'undefined' || SCREEN !== 'house' || VIEW) return;
  const g = RG(roomKey()), list = curList();
  list.forEach(p => { if (p.sit && PETPOS[p.sit]) { const [u, v] = g.inv(...itemAnchor(p, g)); if (Math.hypot(PETPOS[p.sit].u - u, PETPOS[p.sit].v - v) > 0.12) { const b = document.querySelector(`.pet[data-p="${p.sit}"] .petb`); if (b) b.classList.remove('rest'); p.sit = null; } } });
  const rugs = list.filter(p => FURN[p.id] && FURN[p.id].act === 'rug' && p.c !== undefined); if (!rugs.length) return;
  petsHere().forEach(k => { const P = PETPOS[k]; if (!P) return;
    rugs.forEach(p => { const [fw, fd] = foot(FURN[p.id], g, p.rot); if (P.u * g.c >= p.c - 0.3 && P.u * g.c <= p.c + fw + 0.3 && P.v * g.r >= p.r - 0.2 && P.v * g.r <= p.r + fd + 0.6) { const now = Date.now(); if (!p.__bub || now - p.__bub > 3500) { p.__bub = now; const [ax, ay] = itemAnchor(p, g); fxBurst(ax, ay - 8, ['🫧'], 'fxbub', 4); } } }); });
}, 1600);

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
  if (!j || !j.ok) {
    $('#gbstat').textContent = j && (j.err === 'no name' || j.err === 'bad xp')
      ? '雲端還是舊版，留言本要用就要重新部署最新的 leaderboard.gs 唷'
      : '讀不到留言（' + ((j && j.err) || 'net') + '）';
    return;
  }
  $('#gbstat').innerHTML = `累積 <b>❤️ ${j.likes || 0}</b> 個愛心・<b>${(j.list || []).length}</b> 則留言`;
  $('#gblist').innerHTML = (j.list || []).length ? j.list.map(x => `<div class="gbrow"><span class="gbem">${lbEsc(x.v || '💌')}</span><div><b>${lbEsc(x.n || '同學')}</b><small>${syTime(x.t)}</small></div><span class="gbtype">${x.type === 'like' ? '按了愛心' : '留了貼紙'}</span></div>`).join('')
    : '<p class="dim center">還沒有留言。把「📤 分享代碼」傳給同學，請他們來參觀按讚吧！</p>';
}
