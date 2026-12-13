'use strict';
/* ===== 森林衣櫥（紙娃娃換裝）=====
   ST.equippedSet = 'base'|'sunflower'|...：正式穿著的系列（只有按「裝備並返回」才寫入）
   ST.ownedSets = ['base',...]：已解鎖系列＝集齊該系列全部單件（wearSetItems 全 clothOwn）
   ST.clothes = { id: 1 }：已擁有的服裝單件（工坊製作一次永久解鎖，小圖也用來當工坊 icon）
   顯示：小森（kid/kidboy）穿整套系列時整張換成「完整穿搭圖」full_{id}_{girl|boy}.webp
   （560×880 同畫布，天生對齊）；未解鎖或圖未就位時回落基礎底圖。
   動物角色仍可用 o.wear 疊單件圖層（wearSvg＋HAT_A 錨點，扮裝用）。 */
const WEAR_SLOTS = { hat: { n: '帽子', ic: 'ic_hat' }, top: { n: '上衣', ic: 'ic_shirt' }, acc: { n: '配件', ic: 'ic_glasses' } };
const WEARS = {
  hat_straw: { slot: 'hat', n: '森林草帽', img: 'hat-strawhat', wh: [512, 340], w: 1.5, by: .8, dy: .06, set: 'meadow', lv: 2, need: { rice: 5, pasture: 2 }, steps: ['稻米曬乾，取出稻稈', '把稻稈編成帽頂和帽緣', '繫上紅色緞帶就完成了'], get: '森林工坊製作', fit: { kid: { dy: .26 } } },
  hat_sun: { slot: 'hat', n: '向日葵草帽', img: 'wear-hat-sun', wh: [560, 560], w: 1.5, by: .86, dy: .1, set: 'sunflower', lv: 3, need: { sunflower: 2, dye_yellow: 1, rice: 4 }, steps: ['編好一頂草帽', '黃色染料染過緞帶', '別上一朵新鮮向日葵'], get: '森林工坊製作', fit: { kid: { dy: .34 } } },
  hat_rose: { slot: 'hat', n: '玫瑰花冠', img: 'hat-rosecrown', craftImg: 'wear-hat-rose', wh: [512, 340], w: 1.02, by: .96, dy: .08, set: 'rose', lv: 3, need: { rose: 3, dye_red: 1 }, steps: ['摘下三朵紅玫瑰', '用藤蔓把花串成一圈', '紅色染料補強花色'], get: '森林工坊製作', fit: { kid: { dy: .26 } } },
  dress_sun: { slot: 'top', n: '向日葵洋裝', img: 'wear-dress-sun', wh: [560, 560], w: 1.7, ty: .42, set: 'sunflower', lv: 3, need: { sunflower: 3, dye_yellow: 2, wool: 2 }, steps: ['羊毛織成布料', '黃色染料染成暖黃色', '裙擺繡上向日葵花瓣'], get: '森林工坊製作', fit: { kid: { w: 1.3, ty: .35 } } },
  over_sun: { slot: 'top', n: '向日葵吊帶褲', img: 'wear-over-sun', wh: [560, 560], w: 1.7, ty: .42, set: 'sunflower', lv: 3, need: { sunflower: 3, dye_yellow: 2, wool: 2 }, steps: ['羊毛織成布料', '黃色染料染成暖黃色', '縫上口袋和吊帶釦'], get: '森林工坊製作', fit: { kid: { w: 1.3, ty: .3 } } },
  pin_sun: { slot: 'acc', n: '向日葵胸花', img: 'wear-pin-sun', wh: [560, 560], w: .5, px: .3, py: .42, set: 'sunflower', lv: 3, need: { sunflower: 2, dye_yellow: 1 }, steps: ['挑一朵小向日葵', '背面黏上別針', '用染料固定花色'], get: '森林工坊製作' },
  hat_lav: { slot: 'hat', n: '薰衣草帽', img: 'wear-hat-lav', wh: [560, 560], w: 1.5, by: .86, dy: .1, set: 'lavender', lv: 3, need: { lavender: 2, dye_purple: 1, rice: 4 }, steps: ['編好一頂草帽', '紫色染料染過緞帶', '插上一束薰衣草'], get: '森林工坊製作', fit: { kid: { dy: .34 } } },
  dress_lav: { slot: 'top', n: '薰衣草洋裝', img: 'wear-dress-lav', wh: [560, 560], w: 1.7, ty: .42, set: 'lavender', lv: 3, need: { lavender: 3, dye_purple: 2, wool: 2 }, steps: ['羊毛織成布料', '紫色染料染成淡紫色', '裙擺繡上薰衣草花穗'], get: '森林工坊製作', fit: { kid: { w: 1.3, ty: .35 } } },
  shirt_lav: { slot: 'top', n: '薰衣草襯衫', boyN: '薰衣草吊帶褲', img: 'wear-shirt-lav', boy: 1, wh: [560, 560], w: 1.7, ty: .42, set: 'lavender', lv: 3, need: { lavender: 3, dye_purple: 2, wool: 2 }, steps: ['羊毛織成布料', '紫色染料染出背心', '縫上木釦和口袋'], get: '森林工坊製作', fit: { kid: { w: 1.3, ty: .35 } } },
  pin_lav: { slot: 'acc', n: '薰衣草胸針', img: 'wear-pin-lav', wh: [560, 560], w: .5, px: .3, py: .42, set: 'lavender', lv: 3, need: { lavender: 2, dye_purple: 1 }, steps: ['剪下一束薰衣草', '綁成小花束', '裝上別針就完成了'], get: '森林工坊製作' },
  dress_rose: { slot: 'top', n: '玫瑰洋裝', boyN: '玫瑰吊帶褲', img: 'wear-dress-rose', boy: 1, wh: [560, 560], w: 1.7, ty: .42, set: 'rose', lv: 3, need: { rose: 3, dye_red: 2, wool: 2 }, steps: ['羊毛織成柔軟布料', '紅色染料染成玫瑰紅', '繡上玫瑰花瓣和深綠腰帶'], get: '森林工坊製作' },
  pin_rose: { slot: 'acc', n: '玫瑰胸針', img: 'wear-pin-rose', wh: [560, 560], w: .5, px: .3, py: .42, set: 'rose', lv: 3, need: { rose: 2, dye_red: 1 }, steps: ['挑選一朵小玫瑰', '配上綠葉和紅色緞帶', '裝上別針就完成了'], get: '森林工坊製作' },
  hat_daisy: { slot: 'hat', n: '雛菊髮飾', img: 'wear-hat-daisy', wh: [560, 560], w: 1.5, by: .86, dy: .1, set: 'daisy', lv: 3, need: { chamomile: 2, dye_white: 1, rice: 2 }, steps: ['挑選幾朵白色小花', '用稻草編好髮帶', '別上雛菊和黃色緞帶'], get: '森林工坊製作' },
  dress_daisy: { slot: 'top', n: '雛菊洋裝', boyN: '雛菊吊帶褲', img: 'wear-dress-daisy', boy: 1, wh: [560, 560], w: 1.7, ty: .42, set: 'daisy', lv: 3, need: { chamomile: 3, dye_white: 2, wool: 2 }, steps: ['羊毛織成柔軟布料', '用白色染料整理布色', '繡上雛菊花朵和黃色蝴蝶結'], get: '森林工坊製作' },
  pin_daisy: { slot: 'acc', n: '雛菊花夾', img: 'wear-pin-daisy', wh: [560, 560], w: .5, px: .3, py: .42, set: 'daisy', lv: 3, need: { chamomile: 2, dye_white: 1 }, steps: ['挑選一朵小雛菊', '配上綠葉和黃色緞帶', '裝上髮夾就完成了'], get: '森林工坊製作' },
  pink_sweater: { slot: 'top', n: '粉紅編織毛衣', img: 'wear-pink-sweater', wh: [560, 560], set: 'pink', gender: 'girl', lv: 3, need: { wool: 2, rose: 2, dye_red: 1 }, steps: ['用羊毛織成柔軟毛衣', '以玫瑰染料染出粉紅色', '縫上蝴蝶結裝飾'], get: '森林工坊製作' },
  pink_skirt: { slot: 'top', n: '粉紅格紋裙', img: 'wear-pink-skirt', wh: [560, 560], set: 'pink', gender: 'girl', lv: 3, need: { wool: 2, berry: 2, dye_red: 1 }, steps: ['把羊毛織成格紋布', '以莓果和玫瑰染料染色', '縫上腰帶與蝴蝶結'], get: '森林工坊製作' },
  pink_bag: { slot: 'acc', n: '粉紅蝴蝶結側背包', img: 'wear-pink-bag', wh: [560, 560], set: 'pink', gender: 'girl', lv: 3, need: { rose: 2, berry: 1, dye_red: 1 }, steps: ['挑選柔軟布料縫成小包', '用玫瑰染料染成粉紅色', '縫上蝴蝶結和心形吊飾'], get: '森林工坊製作' },
  cowboy_cap: { slot: 'hat', n: '牛仔丹寧帽', img: 'wear-cowboy-cap', wh: [560, 560], set: 'cowboy', gender: 'boy', lv: 3, need: { wool: 1, rice: 2, pasture: 1 }, steps: ['用羊毛縫製帽身', '以稻草加固帽沿', '縫上牛仔風布章'], get: '森林工坊製作' },
  cowboy_outfit: { slot: 'top', n: '牛仔丹寧外套與工作短褲', img: 'wear-cowboy-outfit', wh: [560, 560], set: 'cowboy', gender: 'boy', lv: 3, need: { wool: 3, rice: 2, pasture: 2 }, steps: ['用羊毛織成耐穿布料', '縫成丹寧外套和工作短褲', '加上口袋與金色鈕扣'], get: '森林工坊製作' },
  cowboy_pack: { slot: 'acc', n: '牛仔旅行背包', img: 'wear-cowboy-pack', wh: [560, 560], set: 'cowboy', gender: 'boy', lv: 3, need: { wool: 1, carrot: 2, corn: 1 }, steps: ['用羊毛縫製背包', '以胡蘿蔔色布料拼接口袋', '縫上星星布章'], get: '森林工坊製作' }
};
const WEAR_SETS = {
  meadow: { n: '田野系列', bonus: '樸素的田野風，做農活的好幫手' },
  sunflower: { n: '向日葵系列', bonus: '整套穿齊，走到哪裡都像小太陽' },
  rose: { n: '玫瑰系列', bonus: '玫瑰花香讓森林夥伴都想靠近' },
  lavender: { n: '薰衣草系列', bonus: '淡淡的薰衣草香，讓心情平靜' },
  daisy: { n: '雛菊系列', bonus: '白色小花點綴，帶來晴朗好心情' },
  pink: { n: '粉紅系列', bonus: '粉紅蝴蝶結與格紋，甜美又俏皮', gender: 'girl' },
  cowboy: { n: '牛仔系列', bonus: '丹寧外套與旅行背包，準備出發探險', gender: 'boy' }
};
/* 完整穿搭圖：一套系列＝一張整人圖（檔名 assets/avatar/full_{id}_{girl|boy}.webp，
   560×880 同畫布），集齊該系列全部單件才解鎖。have=真圖已切好才設 1，
   未就位時預覽/穿戴都回落基礎底圖。同系列第二種穿搭（如吊帶褲版）只要再加一筆。 */
const OUTFIT_FULL = [
  { id: 'sunflower', set: 'sunflower', have: { girl: 1, boy: 1 } },
  { id: 'lavender', set: 'lavender', have: { girl: 1, boy: 1 } },
  { id: 'rose', set: 'rose', have: { girl: 1, boy: 1 } },
  { id: 'daisy', set: 'daisy', have: { girl: 1, boy: 1 } },
  { id: 'pink', set: 'pink', gender: 'girl', have: { girl: 1, boy: 0 } },
  { id: 'cowboy', set: 'cowboy', gender: 'boy', have: { girl: 0, boy: 1 } }
];
const wearSlotItems = slot => Object.keys(WEARS).filter(k => WEARS[k].slot === slot);
const wearSetItems = set => Object.keys(WEARS).filter(k => WEARS[k].set === set);
const wearFit = o => { const f = o || (typeof ST !== 'undefined' && ST && ST.outfit) || {}; return { hat: f.hat || null, top: f.top || null, acc: f.acc || null }; };
const clothOwn = k => !!(typeof ST !== 'undefined' && ST && ST.clothes && ST.clothes[k]);
const wearSetProg = set => { const L = wearSetItems(set); return [L.filter(clothOwn).length, L.length]; };
const wearSetFull = fit => { fit = fit || wearFit(); for (const s in WEAR_SETS) { const L = wearSetItems(s); if (L.length > 1 && ['hat', 'top', 'acc'].every(sl => { const k = fit[sl]; return k && WEARS[k] && WEARS[k].set === s && clothOwn(k); })) return s; } return null; };
const wearOf = o => o.wear !== undefined ? o.wear : (o.me && typeof wearFit === 'function' ? wearFit() : null);
/* ---------- 系列完整圖：集齊單件→解鎖；equippedSet 決定 kid 底圖 ---------- */
const setUnlocked = (s, st) => { const L = wearSetItems(s), c = (st || ST || {}).clothes || {}; return L.length > 1 && L.every(k => c[k]); };
const lookEntry = id => OUTFIT_FULL.find(e => e.id === id);
const lookUnlocked = id => { const e = lookEntry(id); return !e || (!e.gender || e.gender === kidGender()) && setUnlocked(e.set); };   // 'base' 無對應 entry → 永遠可用
const fullImgKey = (id, gender) => { const e = lookEntry(id); return e && (!e.gender || e.gender === gender) && e.have && e.have[gender] ? 'full_' + id + '_' + gender : null; };
const refreshOwnedSets = st => { st = st || ST; st.ownedSets = ['base']; OUTFIT_FULL.forEach(e => { if (setUnlocked(e.set, st)) st.ownedSets.push(e.id); }); return st.ownedSets; };
/* 遷移用：舊版三格 outfit 如果正好是同一系列三件 → 對應的 equippedSet */
const setFullOf = st => { const f = (st && st.outfit) || {}; for (const s in WEAR_SETS) { const L = wearSetItems(s); if (L.length > 1 && ['hat', 'top', 'acc'].every(sl => f[sl] && WEARS[f[sl]] && WEARS[f[sl]].set === s && st.clothes && st.clothes[f[sl]])) return s; } return null; };

/* ---------- 疊圖：A=[頭中心x,頭頂y,頭寬,底部y]（角色內部座標），sx,sy,sc=內層svg在外層的位置與縮放。
   服裝的 w/by/dy/ty/px/py 是「頭寬／頭身比例」的相對值；可用 it.fit[kind] 依角色覆寫（例如洋裝只對小森合身）。 ---------- */
function wearSvg(A, fit, sx = 0, sy = 0, sc = 1, kind) {
  if (!A || !fit) return '';
  const X = u => sx + u * sc, Y = v => sy + v * sc, S = u => u * sc;
  const P = it => it.fit && kind && (it.fit[kind] || (kind === 'kidboy' ? it.fit.kid : null)) ? { ...it, ...(it.fit[kind] || it.fit.kid) } : it;
  let s = '';
  const top = P(WEARS[fit.top] || {});
  if (top.img && !top.soon) { const w = S(A[2] * (top.w || 1.6)), h = w * top.wh[1] / top.wh[0]; s += `<image href="${wearImgSrc(top, kind)}" x="${(X(A[0]) - w / 2).toFixed(1)}" y="${(Y(A[1] + (A[3] - A[1]) * (top.ty ?? .4))).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}"/>`; }
  const acc = P(WEARS[fit.acc] || {});
  if (acc.img && !acc.soon) { const w = S(A[2] * (acc.w || .34)), h = w * acc.wh[1] / acc.wh[0]; s += `<image href="${wearImgSrc(acc, kind)}" x="${(X(A[0] + A[2] * (acc.px ?? .26)) - w / 2).toFixed(1)}" y="${(Y(A[1] + (A[3] - A[1]) * (acc.py ?? .42)) - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}"/>`; }
  const hat = P(WEARS[fit.hat] || {});
  if (hat.img && !hat.soon) { const w = S(A[2] * (hat.w || 1.4)), h = w * hat.wh[1] / hat.wh[0]; s += `<image href="${wearImgSrc(hat, kind)}" x="${(X(A[0]) - w / 2).toFixed(1)}" y="${(Y(A[1] + A[2] * (hat.dy || 0)) - (hat.by || .8) * h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}"/>`; }
  return s;
}

/* ---------- 服裝材料（染料在 ST.items、作物牧產在倉庫/牧場） ---------- */
const wmatHave = k => /^dye_/.test(k) ? ((ST.items || {})[k] || 0) : matHave(k);
const wmatTake = (k, n) => { if (/^dye_/.test(k)) { if ((ST.items[k] || 0) < n) return false; ST.items[k] -= n; return true; } return matTake(k, n); };
const wmatName = k => /^dye_/.test(k) ? (typeof DYES !== 'undefined' && DYES[k] ? DYES[k].n : k) : matName(k);
const wmatIcon = (k, px = 18) => /^dye_/.test(k) ? `<img src="assets/items/${k}.webp" style="width:${px}px;height:${px}px;object-fit:contain;vertical-align:-4px" alt="">` : matIcon(k, px);
const wearNeedOk = it => Object.entries(it.need || {}).every(([m, n]) => wmatHave(m) >= n);
const wearNeedHtml = it => `<ul class="rcneed">${Object.entries(it.need || {}).map(([m, n]) => `<li>${wmatIcon(m, 18)} <span class="rcnm">${wmatName(m)}</span><span class="rcq">×${n}${wmatHave(m) < n ? `<em>（有${wmatHave(m)}）</em>` : ''}</span></li>`).join('')}</ul>`;
const wearThumb = (it, px = 56) => (it.craftImg || it.img) && !it.soon ? `<img src="assets/${it.craftImg || it.img}${kidGender() === 'boy' && it.boy ? '-boy' : ''}.webp" style="width:${px}px;height:${px}px;object-fit:contain" alt="">` : `<img src="assets/items/${WEAR_SLOTS[it.slot].ic}.webp" style="width:${px * .8}px;height:${px * .8}px;object-fit:contain;opacity:.7" alt="">`;
const wearItemName = it => kidGender() === 'boy' && it.boy ? (it.boyN || it.n) : it.n;

/* ---------- 工坊：做服裝 ---------- */
function wearMake(k) {
  const it = WEARS[k]; if (!it || it.soon || clothOwn(k)) return;
  if (it.gender && it.gender !== kidGender()) return;
  const F = farmData('farm');
  if (F.lv < it.lv) { sfx('bad'); return toast(`開心農場要 LV${it.lv} 才能做喔`); }
  if (!wearNeedOk(it)) { sfx('bad'); return toast('材料還不夠，再收集一下吧！'); }
  Object.entries(it.need).forEach(([m, n]) => wmatTake(m, n));
  ST.clothes = ST.clothes || {}; ST.clothes[k] = 1; refreshOwnedSets(); save(); hud(); sfx('win');
  toast(`👗 做好了「${wearItemName(it)}」！到換裝間試穿吧`);
  goWorkshop();
}
function wearCraftCard(k) {
  const it = WEARS[k], F = farmData('farm'), own = clothOwn(k), locked = F.lv < it.lv, ok = wearNeedOk(it);
  return `<div class="rcbook${locked ? ' rclocked' : ''}">
      <div class="rcpg l">
        <div class="rcframe wsframe">${wearThumb(it, 84)}</div>
        <div class="rcname">${wearItemName(it)}</div>
        <div class="rclv">${locked ? `🔒 開心農場 Lv${it.lv} 開放` : `開心農場 Lv${it.lv}`}</div>
        <div class="rcmeta"><span>${WEAR_SLOTS[it.slot].n}・${it.set ? WEAR_SETS[it.set].n : '單品'}</span><span>${own ? '✅ 已擁有' : '⚡ 即時完成'}</span></div>
      </div>
      <div class="rcpg r">
        <div class="rch"><img src="assets/ui/rc/basket.webp" alt="">材料</div>
        ${wearNeedHtml(it)}
        <div class="rch"><img src="assets/ui/rc/hat.webp" alt="">作法</div>
        <ol class="rcsteps">${it.steps.map(s => `<li>${s}</li>`).join('')}</ol>
        ${own ? '<div class="rclock">✅ 已經在衣櫥裡囉</div>' : locked ? `<div class="rclock">🔒 農場 Lv${it.lv} 開放</div>` : `<button class="rcstart" data-wear="${k}" ${ok ? '' : 'disabled'}>${ok ? '立刻製作' : '材料不足'}</button>`}
      </div>
    </div>`;
}
function wearCraftCards() {
  return Object.keys(WEARS).filter(k => !WEARS[k].soon && WEARS[k].need && (!WEARS[k].gender || WEARS[k].gender === kidGender())).map(wearCraftCard).join('');
}

/* ---------- 換裝介面：系列完整圖切換（先預覽，「裝備並返回」才寫入 ST.equippedSet） ---------- */
let DTRIAL = null;
const LOOK_LIST = () => ['base', ...OUTFIT_FULL.filter(e => !e.gender || e.gender === kidGender()).map(e => e.id)];
const lookName = id => { const e = lookEntry(id); return e ? WEAR_SETS[e.set].n + '・完整穿搭' : '基礎造型'; };
function openDress() {
  ST.clothes = ST.clothes || {};
  if (!clothOwn('hat_straw')) { ST.clothes.hat_straw = 1; save(); toast('🎁 森林送你一頂「森林草帽」，先收集起來吧！'); }
  refreshOwnedSets(); ST.equippedSet = ST.equippedSet || 'base';
  DTRIAL = LOOK_LIST().includes(ST.equippedSet) ? ST.equippedSet : 'base';
  drawDress();
}
function drawDress() {
  const list = LOOK_LIST(); if (!list.includes(DTRIAL)) DTRIAL = 'base';
  const idx = Math.max(0, list.indexOf(DTRIAL)), entry = lookEntry(DTRIAL);
  const own = lookUnlocked(DTRIAL);
  const name = lookName(DTRIAL);
  const [a, b] = entry ? wearSetProg(entry.set) : [0, 0];
  const preview = `<svg class="ddoll" viewBox="-95 -174 190 188">${typeof ell === 'function' ? ell(0, 2, 42, 10, 'rgba(120,90,60,.2)', 0) : ''}${animal(ST.avatar || 'kid', 0, 0, 1.25, { cls: '', set: DTRIAL })}</svg>`;
  const stage = own ? preview : `<div class="dsilh">${preview}<i>🔒</i></div>`;
  const thumb = entry ? wearThumb(WEARS[wearSetItems(entry.set)[0]], 60)
    : `<svg viewBox="-70 -142 140 152" style="width:56px;height:64px">${animal(ST.avatar || 'kid', 0, 0, 1, { cls: '', set: 'base' })}</svg>`;
  const info = `<div class="dname">${own ? '' : '🔒 '}${name}</div>
    <div class="dmeta">${entry ? `<span>系列進度 ${a}／${b}</span><span>取得：森林工坊</span>` : '<span>最初的吊帶褲造型</span>'}</div>
    ${entry && WEAR_SETS[entry.set].bonus ? `<div class="dmeta"><span>${WEAR_SETS[entry.set].bonus}</span></div>` : ''}
    ${own ? `<div class="down">${DTRIAL === ST.equippedSet ? '✅ 穿著中' : '✅ 已解鎖・可試穿'}</div>`
      : `<div class="dlock">🔒 集齊「${WEAR_SETS[entry.set].n}」全部 ${b} 件單品就能解鎖（目前 ${a} 件）</div>`}`;
  const prog = OUTFIT_FULL.filter(e => !e.gender || e.gender === kidGender()).map(e => { const [x, y] = wearSetProg(e.set); return `<span class="dpchip ${x >= y ? 'full' : ''}">${WEAR_SETS[e.set].n} ${x}／${y}</span>`; }).join('');
  modal(`<h2>👗 森林衣櫥</h2>
    <div class="dstage">${stage}${own && DTRIAL !== 'base' ? `<span class="dsettag">✨ ${name}</span>` : ''}</div>
    <div class="drow"><button class="darr" id="dPrev" aria-label="上一個">‹</button>
      <div class="dthumb ${own ? '' : 'lock'}">${thumb}<small>${idx + 1}／${list.length}</small></div>
      <button class="darr" id="dNext" aria-label="下一個">›</button></div>
    <div class="dinfo">${info}</div>
    <div class="dprog">${prog}</div>
    <div class="row center dbts">${own ? '' : '<button class="btn sm main" id="dGoWs">🛠️ 前往工坊</button>'}
      <button class="btn main" id="dOk" ${own ? '' : 'disabled'}>✔ 裝備並返回</button><button class="btn" id="dNo">取消</button></div>`, 'dress-m');
  const cyc = d => { const L = LOOK_LIST(); DTRIAL = L[(L.indexOf(DTRIAL) + d + L.length) % L.length]; sfx('tap'); drawDress(); };
  $('#dPrev').onclick = () => cyc(-1);
  $('#dNext').onclick = () => cyc(1);
  if ($('#dGoWs')) $('#dGoWs').onclick = () => { sfx('tap'); goWorkshop(); };
  $('#dNo').onclick = () => { sfx('tap'); closeModal(); };
  $('#dOk').onclick = () => {
    if (!lookUnlocked(DTRIAL)) return sfx('bad');
    ST.equippedSet = DTRIAL; refreshOwnedSets(); save(); hud(); closeModal(); sfx('ok');
    toast(DTRIAL === 'base' ? '👗 換回基礎造型' : `✨ 穿好了！「${name}」`);
    if (SCREEN === 'farm' && typeof goFarm === 'function') goFarm();
  };
}

/* ---------- 小森：真人體型紙娃娃（單一姿勢圖，所有心情共用）。
   基礎角色只有兩種：女生 kid＝base_body_girl.webp、男生 kidboy＝base_body_boy.webp。
   穿整套系列時整張換成 OUTFIT_FULL 的完整穿搭圖（animal() 經 kidLook 解析底圖）；
   服裝男版單件圖：WEARS[k].boy=1 時 kidboy 改用「圖檔名-boy.webp」（動物疊裝用）。 ---------- */
const GENDER_OF = kind => kind === 'kidboy' ? 'boy' : 'girl';
const wearImgSrc = (it, kind) => 'assets/' + it.img + (GENDER_OF(kind) === 'boy' && it.boy ? '-boy' : '') + '.webp';
const KID_BODIES = { kid: ['base_body_girl', '小森'], kidboy: ['base_body_boy', '小森（男）'] };
Object.keys(KID_BODIES).forEach(kind => {
  SC_DIM['ch_' + kind + '0'] = [560, 880];
  ANIMALS[kind] = { name: KID_BODIES[kind][1], col: '#ffe3c4', in: '#fff4e0' };
  IMGCH[kind] = { d: [0], wave: [0], yay: [0], think: [0], study: [0], sad: [0], party: [0], jump: [0], sleep: [0], happy: [0] };
});
/* 完整穿搭圖的 svg defs：have=1 才才註冊（圖檔就位）；SC_DIM 同 560×880 畫布 */
const FULL_DEFS = [];
OUTFIT_FULL.forEach(e => ['girl', 'boy'].forEach(g => { if (e.have[g]) { const k = 'full_' + e.id + '_' + g; SC_DIM[k] = [560, 880]; FULL_DEFS.push([k, 'assets/avatar/' + k + '.webp']); } }));
(function () { const go = () => { const ref = document.getElementById('sc-sakura'); if (!ref) return setTimeout(go, 30); const add = (id, href) => { if (document.getElementById('sc-' + id)) return; const im = document.createElementNS('http://www.w3.org/2000/svg', 'image'); im.id = 'sc-' + id; im.setAttribute('href', href); im.setAttribute('width', 560); im.setAttribute('height', 880); ref.parentNode.appendChild(im); }; Object.keys(KID_BODIES).forEach(kind => add('ch_' + kind + '0', 'assets/avatar/' + KID_BODIES[kind][0] + '.webp')); FULL_DEFS.forEach(([k, href]) => add(k, href)); }; go(); })();
const kidGender = () => ST && ST.avatar === 'kidboy' ? 'boy' : 'girl';
/* animal() 的小森底圖解析：o.set 是試穿預覽用覆寫，否則讀 ST.equippedSet；
   完整圖沒就位（have=0）→ 回落基礎底圖，不會破圖 */
function kidLook(kind, i, o) {
  const set = o && o.set !== undefined ? o.set : (typeof ST !== 'undefined' && ST && ST.equippedSet) || 'base';
  if (set !== 'base') { const k = fullImgKey(set, GENDER_OF(kind)); if (k) return k; }
  return 'ch_' + kind + i;
}
/* 圓形頭像 viewBox：小森是真人比例，用全身範圍（-136..-4＋地面餘量），
   完整顯示不裁切；動物維持頭部框 */
const avVB = k => /^kid/.test(k || '') ? '-70 -142 140 152' : '-48 -140 96 104';
