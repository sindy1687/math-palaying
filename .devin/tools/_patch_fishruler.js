const fs = require('fs');
let s = fs.readFileSync('js/fun.js', 'utf8');

// 1) FURN_DRAW 加魚形尺 SVG（在 shelldeco 前）
const draw = `fishruler: () => \`<ellipse cx="60" cy="102" rx="36" ry="6" fill="#000" opacity=".1"/><g transform="rotate(-8 60 70)"><rect x="18" y="58" width="84" height="22" rx="10" fill="#f6d284" stroke="#b98a3a" stroke-width="2.5"/><circle cx="30" cy="69" r="3.5" fill="#5b4126"/><path d="M92 62 L106 52 L106 86 L92 76 Z" fill="#f6d284" stroke="#b98a3a" stroke-width="2.5"/>\${[10,22,34,46,58,70,80].map(x=>\`<line x1="\${x}" y1="58" x2="\${x}" y2="\${x%20===10?72:64}" stroke="#8a6224" stroke-width="1.5"/>\`).join('')}</g>\`,
  shelldeco: () => \`<ellipse cx="60" cy="104"`;
const dm = `shelldeco: () => \`<ellipse cx="60" cy="104"`;
if (!s.includes(dm)) { console.log('DRAW MISS'); process.exit(1); }
s = s.replace(dm, draw);

// 2) FURN 表加 fishruler 項目（在 shelldeco 項目後）
const fm = `  shelldeco: { name: '小貝殼擺件', cat: 'S', r: 0, w: 0.6, price: 90, use: '擺在桌面或地板，紀念今天的池塘', draw: FURN_DRAW.shelldeco },`;
if (!s.includes(fm)) { console.log('FURN MISS'); process.exit(1); }
s = s.replace(fm, fm + `
  fishruler: { name: '魚形尺', cat: 'S', r: 1, w: 1.0, price: 0, use: '幫水獺做觀察紀錄換來的魚形木尺，集滿 5 枚觀察章的獎勵', draw: FURN_DRAW.fishruler },`);

// 3) 圖鑑標題：觀察章 3 枚後變裝飾版封面
const hm = `<h2>📖 魚圖鑑`;
if (s.includes(hm)) s = s.replace(hm, `<h2>\${fishSt().obscover ? '✨🐟' : '📖'} 魚圖鑑`);
else console.log('DEX TITLE MISS');

// 4) 釣魚說明補觀察簿一行
const hm2 = `每日釣魚任務送轉蛋券，平時釣魚賺葉子幣！`;
if (s.includes(hm2)) s = s.replace(hm2, `每日釣魚任務送轉蛋券，平時釣魚賺葉子幣！<br>📓 釣到魚或魚溜走時，可以打開「水獺觀察簿」做觀察任務，一天 3 題、答錯有提示；做完領觀察章集點換獎勵。`);

fs.writeFileSync('js/fun.js', s);
console.log('ok');
