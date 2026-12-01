/* 對比 git HEAD vs 現在檔案的 webp 尺寸/大小 */
const { execSync } = require('child_process');
const fs = require('fs');
function dm(b) {
  const i = b.indexOf('VP8X'); if (i >= 0) return (b.readUIntLE(i + 12, 3) + 1) + 'x' + (b.readUIntLE(i + 15, 3) + 1);
  const j = b.indexOf('VP8 '); if (j >= 0) return (b.readUInt16LE(j + 14) & 0x3fff) + 'x' + (b.readUInt16LE(j + 16) & 0x3fff);
  const k = b.indexOf('VP8L'); if (k >= 0) { const v = b.readUInt32LE(k + 9); return ((v & 0x3fff) + 1) + 'x' + (((v >> 14) & 0x3fff) + 1); }
  return 'png';
}
const LIST = ['assets/crop-carrot-seed.webp', 'assets/crop-carrot-ripe.webp', 'assets/crop-pumpkin-seed.webp', 'assets/crop-pumpkin-ripe.webp', 'assets/flower_blue_1.webp', 'assets/flower_blue_4.webp', 'assets/leaf_1.webp', 'assets/mb/xq_bunny.webp', 'assets/mb/xq_santa.webp', 'assets/mb/xq_tree.webp', 'assets/mb/mb_tree.webp', 'assets/mb/mb_fox.webp', 'assets/mb/mb_bun.webp', 'assets/mb/mb_board.webp', 'assets/vil-house.webp', 'assets/vil-portal.webp', 'assets/gate.webp', 'assets/portal.webp', 'assets/fui-moonbed.webp', 'assets/items/it_letter.webp', 'assets/items/mat_key.webp', 'assets/items/pet_cat.webp', 'assets/items/hedgehog_sit.png', 'assets/mb/03.png', 'assets/ani-fox.webp', 'assets/nb_sprite.webp', 'assets/tool/clock.webp'];
LIST.forEach(a => {
  try {
    const ob = execSync('git show HEAD:' + a.replace(/\\/g, '/'), { encoding: 'buffer', maxBuffer: 1e8 });
    const nb = fs.readFileSync(a);
    console.log(a.split('/').pop().padEnd(28), '原', String(dm(ob)).padEnd(9), '→ 新', String(dm(nb)).padEnd(9), '(' + Math.round(ob.length / 1024) + 'KB→' + Math.round(nb.length / 1024) + 'KB)');
  } catch (e) { console.log(a, 'ERR', e.message.slice(0, 80)); }
});
