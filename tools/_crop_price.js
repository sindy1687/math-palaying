const fs = require('fs');
const sells = { carrot: 50, cabbage: 65, tomato: 30, mint: 60, potato: 50, sweetpotato: 80, corn: 190, onion: 210, rosemary: 210, garlic: 100, radish: 220, pea: 110, broccoli: 240, kohlrabi: 230, beet: 260, chamomile: 110, berry: 120, sunflower: 360, raspberry: 230, eggplant: 220, lavender: 440, cucumber: 200, nasturtium: 470, asparagus: 210, pumpkin: 695, grape: 380, pepper: 420, watermelon: 750, pineapple: 815, papaya: 860, star: 505, dragonfruit: 805, blueberry: 450, moonlily: 625, flameflower: 665, icelotus: 725, amethyst: 1145, tulip: 1240 };
let s = fs.readFileSync('js/main.js', 'utf8'); let n = 0;
for (const [k, v] of Object.entries(sells)) {
  const re = new RegExp('(\\b' + k + ':\\s*\\{[^}]*?sell:\\s*)\\d+');
  const m = s.match(re);
  if (!m) { console.log('NOT FOUND', k); continue; }
  const old = +m[0].match(/sell:\s*(\d+)/)[1];
  if (old !== v) { s = s.replace(re, '$1' + v); n++; console.log(k, old, '→', v); }
}
fs.writeFileSync('js/main.js', s); console.log('updated', n);
