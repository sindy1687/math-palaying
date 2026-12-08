'use strict';
/* ================= 非數探索島 =================
 * ・沿用一～九年級的玩法：關卡地圖 → 練習卷關卡 → 作答畫面（工具箱、提示、星星、訂正題）。
 * ・內建教材：博幼基金會「一年級 非數的單元」（nmbank1.js）；老師匯入的教材也會變成同樣的關卡，接在該年級地圖後面。
 * ・學習紀錄存在 ST.nonMath（雲端 save.json 的 nonMath 欄位），星星存在 ST.best['bank:nm…']，和數學進度分開。
 * ・單元徽章：普通 → 稀有 → 史詩（同一個徽章升級，不重複占位置）；年級傳奇；非數終極探索大師。
 * ・徽章能力、裝備欄、系列收集的規則在 nmcore.js（常駐，數學關卡也會用到加成）。 */
const NM = { idx: null, mats: {}, imgs: {}, err: '', tab: 'map', g: 1, bookG: 0, bookR: 'all', bookS: 'all', bookV: 'grade' };
const NM_CACHE = 'mfv-nm-cache';
const NM_TIER = ['', '普通', '稀有', '史詩', '傳奇'], NM_TC = ['', 'c', 'r', 'e', 'l'];
const NM_POOL = { 1: ['nb6_1', 'nb6_2', 'nb6_3', 'nb6_4', 'nb6_5', 'nb6_6', 'nb6_7', 'nb6_8', 'nb6_9', 'nb6_10', 'nb1_1', 'nb2_1', 'nb3_1'],
  2: ['nb7_1', 'nb7_2', 'nb7_3', 'nb7_4', 'nb7_5', 'nb7_6', 'nb7_7', 'nb7_8', 'nb7_9', 'nb7_10', 'nb1_2', 'nb1_3', 'nb2_2', 'nb2_3', 'nb3_2', 'nb3_3', 'nb8_1', 'nb8_2', 'nb8_3', 'nb8_4', 'nb8_5', 'nb8_6'],
  3: ['nb4_1', 'nb4_2', 'nb4_3', 'nb4_4', 'nb4_5', 'nb4_6', 'nb1_4', 'nb1_5', 'nb2_4', 'nb2_5', 'nb3_4', 'nb5_7', 'nb5_8', 'nb5_9', 'nb5_10', 'nb1_6', 'nb2_6', 'nb3_5', 'nb8_7', 'nb8_8', 'nb8_9', 'nb8_10', 'nb8_11', 'nb8_12'],
  G: { 1: 'nb5_1', 2: 'nb5_2', 3: 'nb5_3', 4: 'nb5_4', 5: 'nb5_5', 6: 'nb5_6' }, M: 'nb3_6' };
const NM_REW = { 1: { leaf: 10, cry: 1 }, 2: { leaf: 30, cry: 3 }, 3: { leaf: 60, cry: 5 }, 4: { leaf: 150, cry: 10 } };
const NM_GZH = ['', '一年級', '二年級', '三年級', '四年級', '五年級', '六年級'];
/* 六個年級探索區（場景名稱、入口建築、引導角色）。河狸、小鹿目前用水豚、小鹿角色代替 */
const NM_REG = { 1: { name: '彩芽奇趣森林', bld: '彩色蘑菇小屋', art: 'stump', guide: 'bunny', gname: '小兔老師', theme: 'meadow' }, 2: { name: '迷霧尋寶谷', bld: '森林尋寶營地', art: 'tent', guide: 'squirrel', gname: '松鼠老師', theme: 'berry' },
  3: { name: '幻想積木城', bld: '魔法積木城堡', art: 'castleball', guide: 'capy', gname: '河狸老師', theme: 'mushroom' }, 4: { name: '智慧機關鎮', bld: '神祕機關鐘樓', art: 'lighthouse', guide: 'fox', gname: '狐狸老師', theme: 'treehouse' },
  5: { name: '浮空祕境群島', bld: '空中飛船港口', art: 'pier', guide: 'fawn', gname: '小鹿老師', theme: 'lake' }, 6: { name: '星辰智慧神殿', bld: '星空魔法神殿', art: 'portal2', guide: 'owl', gname: '貓頭鷹老師', theme: 'moon' } };
const NM_ART = n => `assets/${n}.webp`;
/* 每個單元的七種任務（依教材內容決定能不能用；老師可以關掉） */
const NM_TASKS = [['know', '📖', '知識探索', '閱讀教材、學習概念'], ['basic', '🌱', '基礎冒險', '原始教材的練習卷'], ['work', '🛠️', '互動工坊', '點選、撥時鐘等操作題'], ['game', '🎮', '趣味遊戲', '依單元內容設計的遊戲'], ['puzzle', '🧩', '智慧解謎', '推理及策略挑戰'], ['adv', '⚔️', '進階冒險', '單元挑戰（史詩徽章要 80%）'], ['cert', '🎓', '單元認證', '重新認證，不會覆蓋首次作答']];
/* 共用遊戲引擎清單：目前都還沒做好，等教材確定每一題適合哪一種再做 */
const NM_GAMES = [['fox', '狐狸偵探事務所', '搜集線索、排除條件'], ['train', '星光規律列車', '排列物件、補齊規律'], ['beaver', '河狸積木建築城', '堆疊、旋轉、組合'], ['maze', '兔兔森林迷宮', '操控角色、規劃路線'], ['sort', '松鼠分類倉庫', '拖曳、分類、配對'],
  ['gallery', '貓咪神奇畫廊', '觀察差異、圈選物件'], ['memo', '刺蝟記憶花園', '翻牌、記憶位置'], ['mirror', '蝴蝶鏡像花園', '對稱、翻轉圖形'], ['hive', '蜜蜂蜂巢工坊', '圖形拼接、空間填補'], ['gear', '小熊機關工廠', '操作齒輪、控制機關'],
  ['traffic', '小鹿森林交通站', '方向判斷、路徑安排'], ['ice', '企鵝冰晶拼圖', '圖形拆解及重組'], ['river', '水獺渡河大冒險', '條件限制、策略規劃'], ['escape', '貓頭鷹密室逃脫', '多重線索、綜合推理'], ['portal', '星空魔法傳送陣', '順序操作、破解機關'],
  ['scale', '魔法天平工坊', '比較、平衡及條件判斷'], ['queue', '森林動物排隊賽', '排列順序、位置推理'], ['box', '神祕寶箱收藏室', '組合、選擇及策略'], ['cube', '七彩方塊世界', '立體圖形及視角觀察'], ['clock', '時光記憶鐘樓', '事件順序、記憶及推理']];
const NM_GAME_READY = {};   /* 做好的引擎放這裡（目前沒有） */
const nmEsc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function nmS() { const s = ST.nonMath && typeof ST.nonMath === 'object' ? ST.nonMath : (ST.nonMath = {}); s.v = 2; ['first', 'att', 'wrong', 'done', 'badges', 'rew', 'recert', 'adv', 'gradeCh', 'sum', 'seen', 'acc', 'plays', 'unlock'].forEach(k => { if (!s[k] || typeof s[k] !== 'object') s[k] = {}; }); if (!Array.isArray(s.log)) s.log = []; if (!Array.isArray(s.equip)) s.equip = s.wear && s.wear.b ? [s.wear.b] : []; return s; }
/* ---------- 老師匯入的教材（雲端） ---------- */
function nmCacheLoad() { try { const c = JSON.parse(localStorage.getItem(NM_CACHE) || 'null'); if (c && c.idx) { NM.idx = NM.idx || c.idx; Object.assign(NM.mats, c.mats || {}); } } catch (e) {} }
function nmCacheSave() { try { localStorage.setItem(NM_CACHE, JSON.stringify({ idx: NM.idx, mats: NM.mats, t: Date.now() })); } catch (e) {} }
async function nmLoadIdx(force) {
  nmCacheLoad(); if (NM.idx && !force && NM.idxT && Date.now() - NM.idxT < 300000) return NM.idx;
  const j = gasUrl() ? await gasSend({ action: 'nmidx' }) : null;
  if (j && j.ok) { NM.idx = j.list || []; NM.idxT = Date.now(); NM.err = ''; NM.ann = j.ann || []; Object.keys(NM.mats).forEach(id => { const x = NM.idx.find(m => m.id === id); if (!x || x.ver !== NM.mats[id].ver) delete NM.mats[id]; }); nmCacheSave(); }
  else NM.err = !gasUrl() ? 'nourl' : !j ? 'net' : (j.err || 'old');
  return NM.idx || [];
}
async function nmMat(id) {
  if (NM.mats[id]) return NM.mats[id];
  const j = await gasSend({ action: 'nmget', id }); if (j && j.ok && j.mat) { NM.mats[id] = j.mat; nmCacheSave(); return j.mat; }
  return null;
}
async function nmAllMats() { const L = await nmLoadIdx(); for (const m of L) await nmMat(m.id); return L.map(m => NM.mats[m.id]).filter(Boolean); }
async function nmImgUrl(ref) {
  if (!ref) return ''; if (/^data:image\//.test(ref)) return ref; const m = /^drive:([-\w]{10,})$/.exec(ref); if (!m) return '';
  if (NM.imgs[m[1]]) return NM.imgs[m[1]]; const j = await gasSend({ action: 'nmimg', id: m[1] }); if (j && j.ok) NM.imgs[m[1]] = j.data; return NM.imgs[m[1]] || '';
}
/* 題目能不能作答（缺題目文字或圖片、缺答案、選擇題缺選項：標記待補，不讓學生作答） */
function nmIssues(it, mat) {
  const L = [];
  if (!String(it.text || '').trim() && !it.img) L.push('缺題目');
  if (['choice', 'multi', 'order'].includes(it.type) && !(it.options || []).length) L.push('缺選項');
  if (it.type === 'match' && !(it.pairs && it.pairs.left && it.pairs.left.length)) L.push('缺配對內容');
  if (it.type !== 'manual' && !((it.ah && it.ah.length) || String(it.answer || '').trim())) L.push('缺答案');
  if (it.group && !(mat.groups && mat.groups[it.group])) L.push('題組條件遺失');
  if (it.type === 'manual') L.push('需要老師批改（保留原始作答方式）');
  return L;
}
const nmOk = (it, mat) => !nmIssues(it, mat).some(x => !/^需要老師批改/.test(x));
const nmUnitItems = (mat, u) => (u.chapters || [{ items: u.items || [] }]).flatMap(c => (c.items || []).map(it => Object.assign({ _mat: mat.id, _unit: u.id, _ch: c.title || '' }, it)));
const nmKey = it => it._mat + ':' + it._unit + ':' + it.id;
const nmUKey = (mat, u) => mat.id + ':' + u.id;
const nmBid = (mat, u) => 'nmu_' + String(mat.id).replace(/[^\w]/g, '') + '_' + String(u.id).replace(/[^\w]/g, '');
/* 老師的題目 → 和數學關卡一樣的題目格式（學生端只有答案雜湊：選擇、排序、配對用雜湊找出正確選項；填答用專用題型比對雜湊） */
function nmPerms(a) { if (a.length <= 1) return [a.slice()]; const out = []; a.forEach((x, i) => nmPerms(a.slice(0, i).concat(a.slice(i + 1))).forEach(p => out.push([x].concat(p)))); return out; }
function nmItemQs(it, mat, U) {
  const salt = it.salt || it.id, ah = it.ah || [], H = a => ah.includes(nmHash(salt, String(a))) || (it.answer != null && String(it.answer).split('|').map(nmNorm).includes(nmNorm(a)));
  const grp = it.group && mat.groups ? mat.groups[it.group] : null, tbl = T => Array.isArray(T) && T.length ? `<table class="nmtbl">${T.map((r, i) => `<tr>${(r || []).map(c => i ? `<td>${nmEsc(c)}</td>` : `<th>${nmEsc(c)}</th>`).join('')}</tr>`).join('')}</table>` : '';
  const img = it.img && NM.imgs[(/^drive:(.+)$/.exec(it.img) || [])[1]] || (/^data:image\//.test(it.img || '') ? it.img : ''), gimg = grp && grp.img ? (NM.imgs[(/^drive:(.+)$/.exec(grp.img) || [])[1]] || '') : '';
  const pic = img || gimg || (it.table && it.table.length) || (grp && grp.table) ? NMP.wrap(`${gimg ? `<img class="nmimgq" src="${gimg}">` : ''}${grp ? tbl(grp.table) : ''}${img ? `<img class="nmimgq" src="${img}">` : ''}${tbl(it.table)}`) : undefined;
  const text = (grp && grp.text ? `<div class="nmgrp">📄 ${nmEsc(grp.text)}</div>` : '') + nmEsc(it.text || '').replace(/\n/g, '<br>');
  const src = `${U.title} 第 ${it.no || it.id} 題`, ex = it.explain ? nmEsc(it.explain) : '', base = { pic, hint: '把題目再讀一次，圈出重要的條件，再一個一個檢查選項。', nmItem: nmKey(it), av: 1 };
  if (it.type === 'choice' || it.type === 'tf') { const opts = it.type === 'tf' ? [{ k: 'O', t: '⭕ 對' }, { k: 'X', t: '❌ 不對' }] : it.options, i = opts.findIndex(o => H(o.k)); if (i < 0) return [];
    return [Object.assign(G1.ch(src, text, opts.map(o => o.t && o.t !== o.k ? `${o.k}. ${o.t}` : o.k), i, ex || `正確答案是 <b>${nmEsc(opts[i].t || opts[i].k)}</b>`), base)]; }
  if (it.type === 'multi') { const K = it.options.map(o => o.k); let ans = null; for (let m = 1; m < (1 << K.length) && !ans; m++) { const sub = K.filter((_, i) => m & (1 << i)); if (H(sub.slice().sort().join(','))) ans = K.map((k, i) => sub.includes(k) ? i : -1).filter(i => i >= 0); } if (!ans) return [];
    return [Object.assign(G1.tap(src, text + '<br><small>（可以選很多個）</small>', it.options.map(o => nmEsc(o.t || o.k)), ans, ex || '正確的選項都要選到。'), base)]; }
  if (it.type === 'order') { const K = it.options.map(o => o.k); if (K.length > 7) return []; const p = nmPerms(K).find(P => H(P.join(','))); if (!p) return [];
    return [Object.assign(G1.mu(src, text + '<br><small>在每個選項旁邊填上順序 1、2、3……</small>', it.options.map(o => ({ pre: nmEsc(o.t || o.k) })), K.map(k => p.indexOf(k) + 1), ex || `順序：${p.join(' → ')}`, { inline: false }), base)]; }
  if (it.type === 'match') { const L = it.pairs.left, R = it.pairs.right; if (L.length > 7) return []; const p = nmPerms(R.map((_, i) => String(i))).find(P => H(P.slice(0, L.length).join(','))); if (!p) return [];
    return L.map((l, i) => Object.assign(G1.ch(src + `（${i + 1}）`, `${text}<br>「<b>${nmEsc(l)}</b>」要配哪一個？`, R.map(nmEsc), +p[i], ex || `「${nmEsc(l)}」配「${nmEsc(R[+p[i]])}」`), base)); }
  if (it.type === 'manual') return [];
  return [Object.assign({ kind: 'nmtext', src, text, ah, salt, mat: it._mat, item: it.id, answer: '', explain: ex }, base)];
}
/* 老師的教材：每個單元每 10 題一組（一關），進階題另外成為單元挑戰 */
function nmRegTeacher() {
  const out = [], mats = (NM.idx || []).map(m => NM.mats[m.id]).filter(Boolean).sort((a, b) => (a.grade - b.grade) || String(a.vol || '').localeCompare(String(b.vol || '')) || (a.order || 0) - (b.order || 0));
  mats.forEach(mat => (mat.units || []).forEach(u => {
    const items = nmUnitItems(mat, u).filter(it => nmOk(it, mat) && it.type !== 'manual'); if (!items.length) return;
    const g = Math.max(1, Math.min(6, +mat.grade || 1)), bid = nmBid(mat, u), base = items.filter(x => x.level !== 'adv'), adv = items.filter(x => x.level === 'adv'), pre = 'nmt_' + bid.slice(4) + '_';
    const U = { key: nmUKey(mat, u), bid, g, no: u.no || '', title: u.title, icon: '📘', src: mat.title + (mat.vol ? '・' + mat.vol + '冊' : ''), teacher: 1, sets: [], chal: pre + 'adv', lv: 'nmT' + bid.slice(4), items, intro: u.intro || u.notes || '' };
    const mk = (id, title, L, chal) => { BANK_BY[id] = { id, grade: g, nmt: 1, ws: true, chal: chal || 0, group: `非數 ${U.no ? U.no + ' ' : ''}${U.title}`, title, gen: () => L.flatMap(it => nmItemQs(it, mat, U)) }; return id; };
    for (let i = 0; i < Math.max(1, Math.ceil(base.length / 10)); i++) U.sets.push(mk(pre + i, `第 ${i + 1} 組`, (base.length ? base : items).slice(i * 10, i * 10 + 10)));
    mk(U.chal, '進階挑戰', adv.length ? adv : base, 1); out.push(U); }));
  return out;
}
/* ---------- 單元（徽章單位）：內建教材＋老師匯入的教材；老師可以隱藏、排序、開關任務 ---------- */
let NM_UNITS = [];
function nmUnits() {
  const T = nmRegTeacher(), all = NM_BUILTIN.map(U => Object.assign({}, U)).concat(T);
  all.forEach((U, i) => { U.u = { title: U.title, no: U.no }; U.mat = { title: U.src || '' }; U.img = [null, NM_POOL[1][i % NM_POOL[1].length], NM_POOL[2][i % NM_POOL[2].length], NM_POOL[3][i % NM_POOL[3].length]]; U.hue = [0, Math.floor(i / NM_POOL[1].length) * 47 % 360, Math.floor(i / NM_POOL[2].length) * 47 % 360, Math.floor(i / NM_POOL[3].length) * 47 % 360];
    const c = nmUCfg(U), F = U.teacher ? { nmt: 1 } : { nm: 1 }, grp = '非數 ' + (U.no ? U.no + ' ' : '') + U.title; U.idx = i;
    U.hide = !!c.hide; U.order = c.order == null ? i : +c.order; U.tasks = c.tasks || {}; U.game = c.game || ''; U.puzzle = c.puzzle || '';
    U.cert = 'nmc_' + U.bid.slice(4); U.work = 'nmw_' + U.bid.slice(4); U.know = U.teacher ? (U.intro ? [{ t: U.title, b: nmEsc(U.intro).replace(/\n/g, '<br>') }] : null) : (NM_KNOW[U.no] || null);
    const tag = s => q => Object.assign(q, { nmSet: s });
    BANK_BY[U.cert] = Object.assign({ id: U.cert, grade: U.g, ws: true, chal: 1, cert: 1, group: grp, title: '單元認證', gen: () => ushuffle(U.sets.flatMap(s => BANK_BY[s].gen().map(tag(s)))).slice(0, 12) }, F);
    const work = () => U.sets.flatMap(s => BANK_BY[s].gen().filter(q => ['tap', 'nmclk', 'nmlen', 'nmpeg', 'nmdial'].includes(q.kind)).map(tag(s)));
    U.hasWork = (NM.workN = NM.workN || {})[U.key] != null ? NM.workN[U.key] > 0 : (NM.workN[U.key] = work().length) > 0;
    BANK_BY[U.work] = Object.assign({ id: U.work, grade: U.g, ws: true, group: grp, title: '互動工坊', gen: () => ushuffle(work()).slice(0, 12) }, F); });
  NM_UNITS = all; return all;
}
const nmLive = (g, units = NM_UNITS) => units.filter(U => U.g === g && !U.hide).sort((a, b) => a.order - b.order || a.idx - b.idx);
/* 年級的總挑戰（內建有就用內建；只有老師教材的年級，自動從各單元抽題） */
function nmFinOf(g) {
  if (NM_GRADE_FIN[g]) return NM_GRADE_FIN[g];
  const id = 'nmt_fin' + g, L = nmLive(g); if (!L.length) return null;
  BANK_BY[id] = { id, grade: g, nmt: 1, ws: true, chal: 2, group: `非數 ${NM_GZH[g]}`, title: `${NM_GZH[g]}非數總挑戰`, gen: () => ushuffle(L.flatMap(U => U.sets.flatMap(s => BANK_BY[s].gen()))).slice(0, 15) }; return id;
}
/* ---------- 老師設定（雲端 curriculum-index.json；學生端只拿到和自己有關的部分） ---------- */
const NM_CFG0 = () => ({ v: 1, units: {}, hw: [], badge: { rare: 80, epic: 95, adv: 80, leg: 85 }, mine: null, games: {} });
function nmCfg() { if (!NM.cfg) { try { NM.cfg = JSON.parse(localStorage.getItem('mfv-nm-cfg') || 'null'); } catch (e) {} } const C = Object.assign(NM_CFG0(), NM.cfg || {}); C.badge = Object.assign(NM_CFG0().badge, C.badge || {}); return C; }
async function nmLoadCfg() { if (!gasUrl()) return; const j = await gasSend({ action: 'nmcfg', u: ST.uid || '' }); if (j && j.ok && j.cfg) { NM.cfg = j.cfg; try { localStorage.setItem('mfv-nm-cfg', JSON.stringify(j.cfg)); } catch (e) {} } }
const nmUCfg = U => (nmCfg().units || {})[U.key] || {};
const nmMine = () => { const a = nmCfg().mine; return Array.isArray(a) && a.length ? a.map(Number) : null; };   /* 老師指定的學習年級（沒指定＝全部可以進） */
const nmOpenG = g => { const m = nmMine(); return !m || m.includes(g); };
/* ---------- 進度與徽章規則 ----------
 * 首次作答＝每一回練習卷第一次做完的成績（不會被之後的重玩覆蓋）；單元認證是重新認證，成績另外記，取兩者較好的。 */
function nmUnitStat(U) {
  const s = nmS(), n = U.sets.length, done = U.sets.filter(id => (ST.best['bank:' + id] || 0) > 0).length;
  const firstAcc = done === n && n ? Math.round(U.sets.reduce((a, id) => a + (s.first[id] || 0), 0) / n) : null, cert = s.acc[U.cert] == null ? null : s.acc[U.cert];
  return { n, tried: done, done: n > 0 && done === n, firstAcc, recert: cert, cert, adv: s.acc[U.chal] || 0, time: U.sets.reduce((a, id) => a + ((s.time || {})[id] || 0), 0) };
}
function nmTierFor(U) {
  const st = nmUnitStat(U), B = nmCfg().badge; if (!st.n) return { tier: 0, st };
  const best = Math.max(st.firstAcc == null ? -1 : st.firstAcc, st.cert == null ? -1 : st.cert);
  let tier = st.done ? 1 : 0;
  if (st.done && best >= B.rare) tier = 2;
  if (st.done && best >= B.epic && st.adv >= B.adv) tier = 3;
  return { tier, st, src: st.firstAcc != null && st.firstAcc >= best ? 'first' : 'recert' };
}
function nmGradeState(g, units) { const L = units.filter(U => U.g === g && !U.hide), s = nmS(), fin = nmFinOf(g); return { units: L, total: L.length, epic: L.filter(U => ((s.badges[U.bid] || {}).tier || 0) >= 3).length, common: L.filter(U => s.badges[U.bid]).length, ch: fin ? (s.acc[fin] || 0) : 0, fin }; }
const nmLegName = g => NM_LEG_NAME[g] || NM_GZH[g] + '非數傳奇';
/* 依目前進度更新徽章（只升不降）；每種稀有度的獎勵只領一次 */
function nmEval(units) {
  const s = nmS(), got = [];
  units.forEach(U => { const { tier, st, src } = nmTierFor(U), cur = (s.badges[U.bid] || {}).tier || 0;
    s.sum[U.bid] = { acc: st.firstAcc, rc: st.recert, adv: st.adv, done: st.done ? 1 : 0, g: U.g };
    if (st.done && !s.done[U.key]) s.done[U.key] = Date.now();
    if (s.badges[U.bid] && !s.badges[U.bid].ic) Object.assign(s.badges[U.bid], { ic: nbIcon(U.img[1]), ser: nbSeries(U.img[1]) });
    if (tier > cur) { const old = s.badges[U.bid] || {}; s.badges[U.bid] = { tier, at: Date.now(), first: old.first || Date.now(), src, img: U.img[tier], hue: U.hue[tier], n: U.title, g: U.g, ic: nbIcon(U.img[1]), ser: nbSeries(U.img[1]), unit: (U.no ? U.no + ' ' : '') + U.title, cond: ['', '完成單元全部練習卷', `首次作答（或單元認證）正確率 ${nmCfg().badge.rare}% 以上`, `首次作答（或單元認證）${nmCfg().badge.epic}% 以上，並通過進階冒險`][tier] }; got.push({ bid: U.bid, tier, img: U.img[tier], hue: U.hue[tier], n: U.title, ic: nbIcon(U.img[1]) }); } });
  for (let g = 1; g <= 6; g++) { const G = nmGradeState(g, units), bid = 'nmg_' + g;
    if (G.total && G.epic === G.total && G.ch >= nmCfg().badge.leg && !s.badges[bid]) { s.badges[bid] = { tier: 4, at: Date.now(), first: Date.now(), img: NM_POOL.G[g], n: nmLegName(g), g, unit: NM_GZH[g] + '全部單元', cond: '全部單元史詩徽章＋總挑戰 85% 以上' }; got.push({ bid, tier: 4, img: NM_POOL.G[g], n: nmLegName(g) }); } }
  if ((s.masterCh || 0) >= 85 && [1, 2, 3, 4, 5, 6].every(g => s.badges['nmg_' + g]) && !s.badges.nmmaster) { s.badges.nmmaster = { tier: 4, at: Date.now(), first: Date.now(), img: NM_POOL.M, n: NM_LEG_NAME.M, unit: '一到六年級', cond: '六個年級傳奇徽章＋終極挑戰 85% 以上' }; got.push({ bid: 'nmmaster', tier: 4, img: NM_POOL.M, n: NM_LEG_NAME.M }); }
  got.forEach(b => { if (b.tier === 4) nmReward(b); else for (let t = 1; t <= b.tier; t++) nmReward(Object.assign({}, b, { tier: t })); });   /* 跳級時，較低稀有度的獎勵也各領一次 */
  /* 第一次升到稀有、史詩、傳奇時的解鎖 */
  got.forEach(b => { const T = b.tier; if (T >= 2) nmUnlock('furn'); if (T >= 3) nmUnlock('aura'); if (T >= 4) nmUnlock('secret'); });
  nmSeriesEval(got);
  /* 新拿到的徽章：裝備欄還有空位就自動裝上 */
  got.forEach(b => { const E = s.equip; if (!E.includes(b.bid) && E.length < nmSlots()) E.push(b.bid); });
  nmWearSync();
  return got;
}
function nmReward(b) {
  const s = nmS(), k = b.bid + ':' + b.tier; if (s.rew[k]) return; s.rew[k] = Date.now();
  const R = NM_REW[b.tier], cry = R.cry + (nmHasAb('crystal') ? NB_AB.crystal.cry : 0); ST.leaves = (ST.leaves || 0) + R.leaf; ST.items = ST.items || {}; ST.items.crystal = (ST.items.crystal || 0) + cry;
  try { if (typeof xpGain === 'function') { const r = xpGain(30, `非數徽章：${b.n}`); if (typeof syXpOp === 'function') syXpOp(r, 'first', 'nm:' + k.slice(0, 50)); } } catch (e) {}
  s.log.push({ t: Date.now(), a: 'reward', b: b.bid, tier: b.tier, leaf: R.leaf, cry }); if (s.log.length > 300) s.log = s.log.slice(-300);
}
/* 解鎖：稀有 → 特別家具；史詩 → 角色光環；傳奇 → 隱藏地圖「星空秘境」與專屬稱號 */
const NM_UNLOCK = { furn: ['🛋️ 特別家具', '非數探索書桌已經放進小屋背包'], aura: ['✨ 角色特效', '你的角色在村子裡會有閃亮光環'], secret: ['🌌 隱藏地圖', '探索島出現了「星空秘境」關卡'] };
function nmUnlock(k) { const s = nmS(); if (s.unlock[k]) return; s.unlock[k] = Date.now(); s.log.push({ t: Date.now(), a: 'unlock', k });
  if (k === 'furn' && typeof FURN !== 'undefined') { const id = Object.keys(FURN).find(f => /desk|study/.test(f)) || Object.keys(FURN)[0]; ST.bag = ST.bag || {}; if (Array.isArray(ST.bag)) ST.bag.push(id); else ST.bag[id] = (ST.bag[id] || 0) + 1; }
  NM.newUnlock = (NM.newUnlock || []).concat(k); }
/* 系列：同一系列收集 3、6、10 個徽章（不用裝備）各領一次獎勵 */
function nmSeriesCount() { const s = nmS(), C = {}; Object.keys(NB_SERIES).forEach(k => C[k] = 0); Object.values(s.badges).forEach(b => { if (b && b.img) C[b.ser || nbSeries(b.img)]++; }); return C; }
function nmSeriesEval(got) { const s = nmS(), C = nmSeriesCount();
  Object.entries(C).forEach(([k, n]) => [3, 6, 10].forEach(t => { const rk = 'ser:' + k + ':' + t; if (n >= t && !s.rew[rk]) { s.rew[rk] = Date.now(); const R = NB_SER_REW[t]; ST.leaves = (ST.leaves || 0) + R.leaf; ST.items = ST.items || {}; ST.items.crystal = (ST.items.crystal || 0) + R.cry; s.log.push({ t: Date.now(), a: 'series', k, n: t }); NM.newSeries = (NM.newSeries || []).concat([[k, t]]); } })); }
function nmWearSync() { const s = nmS(), E = nmEquipList(); s.equip = E.map(e => e.b); s.wear = E[0] ? { b: E[0].b, img: E[0].img, n: E[0].n, tier: E[0].tier, hue: E[0].hue || 0 } : null; }
function nmSyncNow() { save(); try { hud(); } catch (e) {} if (typeof syTick === 'function') setTimeout(() => syTick('manual'), 50); }
/* 每一組題目做完（nmcore 的 finishTask 會呼叫）：判斷徽章，有新徽章就顯示 */
function nmAfterSet(id, pct) {
  if (!NM_UNITS.length) nmUnits();
  const got = nmEval(NM_UNITS); nmSyncNow();
  if (got.length) nmBadgeShow(got);
  const B = BANK_BY[id], C = nmCfg().badge; if (B && B.chal) { const card = $('#card'); if (card) card.insertAdjacentHTML('beforeend', `<p class="sum">${B.cert ? `🎓 單元認證 ${pct}%（稀有 ${C.rare}%、史詩 ${C.epic}%；第一次的成績保留不變）` : B.chal === 2 ? `👑 年級終極挑戰 ${pct}%（年級傳奇需要 ${C.leg}%）` : `🏆 挑戰成績 ${pct}%（史詩徽章需要 ${C.adv}%）`}</p>`); }
}
/* ---------- 地圖：六個年級探索區，每區一張關卡地圖 ---------- */
const NM_REGIONS = [];
function nmBuildMaps() {
  const units = nmUnits(); NM_REGIONS.length = 0;
  for (let g = 1; g <= 6; g++) {
    const R = NM_REG[g], L = nmLive(g, units), lv = [];
    L.forEach((U, i) => { lv.push({ id: U.lv, icon: U.icon || '📘', name: U.title, sub: U.no || '老師教材', sets: U.sets, nmU: U.key });
      const nx = L[i + 1]; if (U.teacher || !nx || nx.chal !== U.chal) lv.push({ id: 'nmLc_' + U.chal, icon: '🏆', name: U.teacher ? U.title + '挑戰' : ((typeof NM_CHAL_NAME !== 'undefined' && NM_CHAL_NAME[U.chal]) || '單元挑戰'), sub: '單元挑戰', sets: [U.chal], nmChal: 1 }); });
    const f = L.length ? nmFinOf(g) : null; if (f) lv.push({ id: 'nmLfin' + g, icon: '👑', name: '年級終極挑戰', sub: NM_GZH[g], sets: [f], nmFin: 1 });
    if (g === 1 && nmS().unlock.secret && L.length) lv.push({ id: 'nmLsecret', icon: '🌌', name: '星空秘境', sub: '隱藏地圖', sets: ['nm_secret'] });
    if (lv.length) GMAP[100 + g] = { map: lv.map(x => x.id), lv: Object.fromEntries(lv.map(x => [x.id, x])) }; else delete GMAP[100 + g];
    NM_REGIONS.push({ g: 100 + g, zh: NM_GZH[g], name: R.name, icon: '🏝️', theme: ((typeof WORLD9 !== 'undefined' && WORLD9.find(x => x.g === g)) || R).theme, nm: 1, art: R.art, empty: !lv.length });
  }
  BANK_BY.nm_secret = { id: 'nm_secret', grade: 1, nm: 1, ws: true, chal: 1, group: '非數 星空秘境', title: '星空秘境', gen: () => ushuffle(NM_UNITS.flatMap(U => U.sets.flatMap(s => BANK_BY[s].gen()))).slice(0, 12) };
  for (let g = 1; g <= 6; g++) BANK_BY['nmr_' + g] = { id: 'nmr_' + g, grade: g, nm: 1, ws: true, group: `非數 ${NM_GZH[g]}`, title: '錯題回訪', gen: () => nmWrongQs(g) };
}
const nmGrades = () => [1, 2, 3, 4, 5, 6];
const nmHasG = g => !!GMAP[100 + g];
/* 錯題回訪：把記下來的題目從原來的練習卷重新出題 */
function nmWrongKeys(g) { const W = (ST.nonMath && ST.nonMath.wq) || {}; return Object.keys(W).filter(k => { const B = BANK_BY[k.split('|')[0]]; return B && (B.grade || 1) === g; }); }
function nmWrongQs(g) { const K = nmWrongKeys(g), by = {}; K.forEach(k => { const [set, src] = k.split('|'); (by[set] = by[set] || new Set()).add(src); });
  return Object.entries(by).flatMap(([set, S]) => { const seen = new Set(); return BANK_BY[set].gen().filter(q => S.has(q.src) && !seen.has(q.src) && seen.add(q.src)).map(q => Object.assign(q, { nmSet: set })); }).slice(0, 15); }
/* 地圖上方的島嶼工具列 */
function nmMapBar(gg) {
  const g = gg - 100, s = nmS(), units = nmLive(g), got = units.filter(U => s.badges[U.bid]).length, R = NM_REG[g];
  const el = document.createElement('div'); el.className = 'nmmapbar' + (NM.barOpen ? ' open' : '');
  el.innerHTML = `<div class="nmfull"><b>🏝️ ${NM_GZH[g]}・${R.name}</b><span>🏅 ${got}／${units.length}</span><span>💎 ${(ST.items && ST.items.crystal) || 0}</span><button class="btn sm" data-nmv="g${g}">🧭 年級大廳</button><button class="btn sm" data-nmv="museum">🏛️ 徽章</button><button class="btn sm" data-nmv="hub">🏝️ 探索島大廳</button></div><button class="chip nmtgl" title="探索島工具">🏝️</button>`;
  const btn = el.querySelector('.nmtgl'), pan = el.querySelector('.nmfull');
  const place = () => { if (!el.classList.contains('open')) return; const b = btn.getBoundingClientRect(), p = pan.getBoundingClientRect();
    let x = b.right - p.width; if (x < 8) x = Math.min(b.left, innerWidth - p.width - 8); let y = b.bottom + 6; if (y + p.height > innerHeight - 8) y = b.top - 6 - p.height;
    pan.style.left = Math.max(8, x) + 'px'; pan.style.top = Math.max(8, y) + 'px'; };
  btn.onclick = () => { sfx('tap'); NM.barOpen = !el.classList.contains('open'); el.classList.toggle('open'); place(); };
  if (NM.barOpen) setTimeout(place, 80);
  $('#screen').appendChild(el);
  el.querySelectorAll('[data-nmv]').forEach(b => b.onclick = () => { sfx('tap'); if (b.dataset.nmv === 'museum') NM.bookG = g; nmHome(b.dataset.nmv); });
}
/* 地圖上的關卡建築（非數島專用的場景圖，和數學世界不同） */
const NM_NODE_ART = ['sign', 'books', 'map', 'tele', 'lantern', 'pack', 'cart', 'fountain', 'globe', 'well', 'bellarch', 'board', 'teatable', 'planter', 'crycart', 'notice', 'scroll', 'globe2', 'tele2', 'bench'];
function nmNodeArt(L0, i, G) { const L = L0.g1 || L0; if (L.nmFin) return NM_REG[G.g - 100].art; if (L.nmChal) return i % 2 ? 'portal' : 'cave'; if (L.id === 'nmLsecret') return 'portal2'; return NM_NODE_ART[(i * 7 + G.g) % NM_NODE_ART.length]; }
const NM_DECO_ART = ['sakura', 'apple', 'pine', 'hydrangea', 'flowerarch', 'lamp', 'log', 'paws', 'banner', 'chest', 'crystal', 'treechest', 'boat', 'windmill'];
const nmDecoArt = (i, G) => NM_DECO_ART[(i * 5 + G.g * 3) % NM_DECO_ART.length];
if (typeof bankArea === 'function') { const BA0 = bankArea; bankArea = function (id) { const B = BANK_BY[id]; if (!B || !(B.nm || B.nmt)) return BA0(id); const A = BA0(id); nmToolGuard();
  const lvl = Object.values((GMAP[100 + (B.grade || 1)] || { lv: {} }).lv).find(L => L.sets.includes(id)), i = lvl ? lvl.sets.indexOf(id) : -1;
  return Object.assign(A, { grade: B.grade || 1, nmg: 100 + (B.grade || 1), next: lvl && lvl.sets[i + 1] ? lvl.sets[i + 1] : null, unit: B.group.replace(/^非數 /, ''), friend: NM_REG[B.grade || 1].guide, fname: NM_REG[B.grade || 1].gname, hello: B.cert ? '單元認證開始！成績會另外記錄，不會覆蓋第一次的成績。' : B.chal ? '挑戰開始！仔細看每一題～' : `歡迎來到${NM_REG[B.grade || 1].name}！`,
    gen: () => B.gen().map(q => Object.assign(q, { av: 1 })), secret: `完成「${B.group.replace(/^非數 /, '')}・${B.title}」！每一回第一次作答的平均（或單元認證）達 ${nmCfg().badge.rare}% 是稀有徽章，達 ${nmCfg().badge.epic}% 再通過進階冒險就是史詩徽章。` }); }; }
/* 數學的自動教具（比一比、數線……）不出現在非數題目；只留時鐘、尺、統計、日曆 */
const NM_TOOLS_OK = ['clock', 'ruler', 'chart', 'cal', 'rlen', 'jugmix', 'vcube', 'uboard'];
const nmIsNmQ = () => typeof CUR !== 'undefined' && CUR && CUR.A && CUR.A.nmg;
function nmToolGuard() { if (typeof mxPick === 'function' && !mxPick.nm) { const M0 = mxPick; mxPick = function (q, A) { const k = M0(q, A); return (A && A.nmg) || nmIsNmQ() ? (NM_TOOLS_OK.includes(k) ? k : null) : k; }; mxPick.nm = 1; } }
if (typeof tbSuggest === 'function') { const TS0 = tbSuggest; tbSuggest = function (q, A, list) { const r = TS0(q, A, list); if (A && A.nmg) return NM_TOOLS_OK.includes(r) ? r : null; return r; }; }
/* ---------- 專用題型：撥時鐘、填答（老師教材，比對答案雜湊） ---------- */
if (typeof KINDS !== 'undefined') {
  /* 撥時鐘：按鈕撥針，也可以直接在鐘面上拖曳指針（觸控可用）。整點／半點的題目長針一次走 30 分，其他題目可以一分一分撥 */
  const ckFine = q => q.fine || (q.m % 30 !== 0);
  const ckTxt = c => `${c.h}:${String(c.m).padStart(2, '0')}`;
  KINDS.nmclk = {
    html: q => { const f = ckFine(q); return `<div class="nmck"><div id="nmckF" class="nmckF" title="可以直接拖曳指針">${NMP.clock(12, 0, 220)}</div><div class="nmckb"><span>拖曳時移動：</span><button class="btn sm on" data-ckd="m">藍色長針（分）</button><button class="btn sm" data-ckd="h">紅色短針（時）</button></div>
      <div class="nmckb"><span>短針（時）</span><button class="btn sm" data-ck="h-1">↺ 1 小時</button><button class="btn sm main" data-ck="h1">↻ 1 小時</button></div>
      <div class="nmckb"><span>長針（分）</span>${f ? '<button class="btn sm" data-ck="m-5">↺ 5 分</button><button class="btn sm" data-ck="m-1">↺ 1 分</button><button class="btn sm main" data-ck="m1">↻ 1 分</button><button class="btn sm main" data-ck="m5">↻ 5 分</button>' : '<button class="btn sm" data-ck="m-30">↺ 30 分</button><button class="btn sm main" data-ck="m30">↻ 30 分</button>'}</div>
      <div class="nmckb"><button class="btn sm ghost" data-ck="undo">↩ 復原</button><button class="btn sm ghost" data-ck="clr">🧽 撥回 12:00</button></div><div class="tapn" id="nmckT">現在：12:00</div></div>`; },
    bind(q) { CUR.ck = { h: 12, m: 0 }; CUR.ckHist = []; CUR.ckDrag = 'm'; const fine = ckFine(q);
      const draw = () => { $('#nmckF').innerHTML = NMP.clock(CUR.ck.h, CUR.ck.m, 220); $('#nmckT').textContent = `現在：${ckTxt(CUR.ck)}`; };
      const push = () => { CUR.ckHist.push({ ...CUR.ck }); if (CUR.ckHist.length > 50) CUR.ckHist.shift(); };
      const addMin = v => { let t = (CUR.ck.h % 12) * 60 + CUR.ck.m + v; t = ((t % 720) + 720) % 720; CUR.ck.h = Math.floor(t / 60) || 12; CUR.ck.m = t % 60; };
      WSQ('[data-ck]').forEach(b => b.onclick = () => { if (CUR.busy) return; const k = b.dataset.ck;
        if (k === 'undo') { if (!CUR.ckHist.length) { sfx('bad'); return; } CUR.ck = CUR.ckHist.pop(); }
        else if (k === 'clr') { push(); CUR.ck = { h: 12, m: 0 }; }
        else { push(); const v = +k.slice(1); if (k[0] === 'h') CUR.ck.h = ((CUR.ck.h - 1 + v + 12) % 12) + 1; else addMin(v); }
        sfx('tap'); draw(); });
      WSQ('[data-ckd]').forEach(b => b.onclick = () => { CUR.ckDrag = b.dataset.ckd; WSQ('[data-ckd]').forEach(x => x.classList.toggle('on', x === b)); sfx('tap'); });
      const F = $('#nmckF'); let drag = false;
      const ang = e => { const r = F.querySelector('svg').getBoundingClientRect(), x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2); return (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360; };
      const mv = e => { const a = ang(e);
        if (CUR.ckDrag === 'm') { const st = fine ? 1 : 30, m = (Math.round(a / 6 / st) * st) % 60; if (m !== CUR.ck.m) { const d = ((m - CUR.ck.m + 90) % 60) - 30; if (CUR.ck.m >= 45 && m <= 15 && d > 0) CUR.ck.h = CUR.ck.h % 12 + 1; else if (CUR.ck.m <= 15 && m >= 45 && d < 0) CUR.ck.h = (CUR.ck.h + 10) % 12 + 1; CUR.ck.m = m; draw(); } }
        else { const h = Math.floor(((a - CUR.ck.m * 0.5) / 30 + 12.5) % 12) || 12; if (h !== CUR.ck.h) { CUR.ck.h = h; draw(); } } };
      F.style.touchAction = 'none';
      F.onpointerdown = e => { if (CUR.busy) return; e.preventDefault(); drag = true; push(); try { F.setPointerCapture(e.pointerId); } catch (er) {} mv(e); sfx('tap'); };
      F.onpointermove = e => { if (drag) mv(e); }; F.onpointerup = F.onpointercancel = () => { drag = false; };
      draw(); },
    check(q) { const c = CUR.ck; if (!c) return { empty: true }; if (c.m !== q.m) return { ok: false, why: q.m === 0 ? '整點的時候，長針要指著 12。' : q.m === 30 ? '長針要指著 6（30 分）。' : `長針要指在 ${q.m} 分：數一數，每一個數字是 5 分，每一小格是 1 分。` }; if (c.h % 12 !== q.h % 12) return { ok: false, why: `短針要在 ${q.h}${q.m ? ` 和 ${q.h % 12 + 1} 的中間（過了 ${q.h} 點）` : ''}。` }; return { ok: true }; },
    show(q) { CUR.ck = { h: q.h, m: q.m }; $('#nmckF').innerHTML = NMP.clock(q.h, q.m, 220); $('#nmckT').textContent = `現在：${ckTxt(q)}`; },
    ans: q => ckTxt(q)
  };
  /* 畫直線：在尺上拖動（或按 ＋／－）畫出指定長度；觸控可用 */
  KINDS.nmlen = {
    html: q => { const mx = Math.max(15, q.len + 3); return `<div class="nmlen"><svg id="nmlenS" viewBox="0 0 ${mx * 30 + 40} 92" style="width:100%;max-width:${mx * 30 + 40}px;touch-action:none"></svg><div class="nmckb"><button class="btn sm" data-ln="-1">－ 1 公分</button><button class="btn sm" data-ln="-0.5">－ 0.5</button><button class="btn sm main" data-ln="0.5">＋ 0.5</button><button class="btn sm main" data-ln="1">＋ 1 公分</button><button class="btn sm ghost" data-ln="undo">↩ 復原</button><button class="btn sm ghost" data-ln="clr">🧽 清除</button></div><div class="tapn" id="nmlenT">畫了 0 公分</div></div>`; },
    bind(q) { const mx = Math.max(15, q.len + 3), px = 30, S = $('#nmlenS'); CUR.ln = 0; const hist = [];
      const draw = () => { let g = `<rect x="10" y="50" width="${mx * px + 20}" height="34" rx="6" fill="#fff6d8" stroke="#8a6a4a" stroke-width="1.5"/>`;
        for (let k = 0; k <= mx * 10; k++) { const x = 20 + k * px / 10, t = k % 10 ? (k % 5 ? 6 : 10) : 14; g += `<line x1="${x}" y1="50" x2="${x}" y2="${50 + t}" stroke="#5a4636" stroke-width="${k % 10 ? .6 : 1.3}"/>`; if (!(k % 10)) g += `<text x="${x}" y="80" font-size="11" text-anchor="middle" fill="#5a4636">${k / 10}</text>`; }
        const x1 = 20 + CUR.ln * px; g += `<line x1="20" y1="34" x2="${x1}" y2="34" stroke="#d0506a" stroke-width="5" stroke-linecap="round"/><circle cx="20" cy="34" r="5" fill="#d0506a"/><g data-lnh="1" style="cursor:grab"><circle cx="${x1}" cy="34" r="13" fill="#ffd34d" stroke="#c98a00" stroke-width="2"/><text x="${x1}" y="38" font-size="11" text-anchor="middle" font-weight="900">✏️</text></g>`;
        S.innerHTML = g; $('#nmlenT').textContent = `畫了 ${CUR.ln} 公分`; };
      const set = v => { v = Math.max(0, Math.min(mx, Math.round(v * 2) / 2)); if (v !== CUR.ln) { CUR.ln = v; draw(); } };
      WSQ('[data-ln]').forEach(b => b.onclick = () => { if (CUR.busy) return; const k = b.dataset.ln; if (k === 'undo') { if (!hist.length) { sfx('bad'); return; } CUR.ln = hist.pop(); draw(); } else if (k === 'clr') { hist.push(CUR.ln); CUR.ln = 0; draw(); } else { hist.push(CUR.ln); set(CUR.ln + +k); } sfx('tap'); });
      let drag = false; const at = e => { const r = S.getBoundingClientRect(), vb = S.viewBox.baseVal; return ((e.clientX - r.left) / r.width * vb.width - 20) / px; };
      S.onpointerdown = e => { if (CUR.busy) return; drag = true; hist.push(CUR.ln); try { S.setPointerCapture(e.pointerId); } catch (er) {} set(at(e)); sfx('tap'); };
      S.onpointermove = e => { if (drag) set(at(e)); }; S.onpointerup = S.onpointercancel = () => { drag = false; };
      draw(); },
    check(q) { if (!CUR.ln) return { empty: true, msg: '先在尺上畫一條線喔！' }; return CUR.ln === q.len ? { ok: true } : { ok: false, why: `現在畫了 ${CUR.ln} 公分，題目要 ${q.len} 公分。線的一端在 0，另一端要對到 ${q.len}。` }; },
    show(q) { CUR.ln = q.len; const t = $('#nmlenT'); if (t) t.textContent = `正確答案：${q.len} 公分`; },
    ans: q => `${q.len} 公分`
  };
  /* 釘板：照著左邊的圖形，在右邊的釘板上依序點釘子圍出一樣的圖形（可以放在任何位置）；觸控可用 */
  const pegNorm = P => { const mx = Math.min(...P.map(p => p[0])), my = Math.min(...P.map(p => p[1])); return P.map(([x, y]) => [x - mx, y - my]); };
  const pegSame = (A, B) => { if (A.length !== B.length) return false; const a = pegNorm(A).map(p => p.join(',')), b = pegNorm(B).map(p => p.join(',')), n = a.length;
    for (let k = 0; k < n; k++) for (const dir of [1, -1]) { let ok = true; for (let i = 0; i < n && ok; i++) ok = a[i] === b[((k + dir * i) % n + n) % n]; if (ok) return true; } return false; };
  KINDS.nmpeg = {
    html: q => `<div class="nmpeg"><div class="nmpegw"><div><small>照這個圖形</small><svg id="nmpegA"></svg></div><div><small>在這裡依序點釘子</small><svg id="nmpegB" style="touch-action:none"></svg></div></div><div class="nmckb"><button class="btn sm ghost" data-pg="undo">↩ 復原上一點</button><button class="btn sm ghost" data-pg="clr">🧽 清除</button></div><div class="tapn" id="nmpegT">點釘子圍出圖形，最後再點第一個釘子就會封起來</div></div>`,
    bind(q) { const C = q.cols || 7, R = q.rows || 5, g = 26, W = (C - 1) * g + 24, H = (R - 1) * g + 24, A = $('#nmpegA'), B = $('#nmpegB'); CUR.pg = { pts: [], closed: false };
      [A, B].forEach(S => { S.setAttribute('viewBox', `0 0 ${W} ${H}`); S.setAttribute('width', W); S.setAttribute('height', H); });
      const pegs = (hot) => { let s = ''; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) s += `<circle cx="${12 + c * g}" cy="${12 + r * g}" r="${hot ? 4 : 3}" fill="#555"/>${hot ? `<circle cx="${12 + c * g}" cy="${12 + r * g}" r="11" fill="transparent" data-pc="${c},${r}" style="cursor:pointer"/>` : ''}`; return s; };
      const pl = P => P.map(([c, r]) => `${12 + c * g},${12 + r * g}`).join(' ');
      A.innerHTML = pegs(false) + `<polygon points="${pl(q.shape)}" fill="rgba(120,180,230,.25)" stroke="#2a6fb0" stroke-width="2.5"/>`;
      const draw = () => { const P = CUR.pg.pts; B.innerHTML = (P.length ? (CUR.pg.closed ? `<polygon points="${pl(P)}" fill="rgba(255,200,80,.3)" stroke="#d07a00" stroke-width="2.5"/>` : `<polyline points="${pl(P)}" fill="none" stroke="#d07a00" stroke-width="2.5"/>`) + P.map(([c, r], i) => `<circle cx="${12 + c * g}" cy="${12 + r * g}" r="6" fill="${i ? '#ffb340' : '#e0503a'}"/>`).join('') : '') + pegs(true);
        $('#nmpegT').textContent = CUR.pg.closed ? `圍好了：${P.length} 個角` : P.length ? `已經點了 ${P.length} 個釘子（再點第一個紅色的釘子就封起來）` : '點釘子圍出圖形，最後再點第一個釘子就會封起來'; };
      B.onclick = e => { if (CUR.busy) return; const t = e.target.closest('[data-pc]'); if (!t) return; const [c, r] = t.dataset.pc.split(',').map(Number), P = CUR.pg.pts;
        if (CUR.pg.closed) { sfx('bad'); return; } if (P.length >= 3 && P[0][0] === c && P[0][1] === r) CUR.pg.closed = true; else if (P.some(p => p[0] === c && p[1] === r)) { sfx('bad'); return; } else P.push([c, r]); sfx('tap'); draw(); };
      WSQ('[data-pg]').forEach(b => b.onclick = () => { if (CUR.busy) return; const k = b.dataset.pg; if (k === 'undo') { if (CUR.pg.closed) CUR.pg.closed = false; else CUR.pg.pts.pop(); } else CUR.pg = { pts: [], closed: false }; sfx('tap'); draw(); });
      draw(); },
    check(q) { const P = CUR.pg; if (!P || !P.pts.length) return { empty: true, msg: '先在右邊的釘板上點釘子喔！' }; if (!P.closed) return { ok: false, why: '還沒有封起來：最後要再點一次第一個紅色的釘子。' };
      return pegSame(P.pts, q.shape) ? { ok: true } : { ok: false, why: '和左邊的圖形不一樣，數一數每條邊跨過幾個釘子間隔，再試一次。' }; },
    show(q) { CUR.pg = { pts: q.shape.map(p => p.slice()), closed: true }; const t = $('#nmpegT'); if (t) t.textContent = '正確答案：和左邊一樣的圖形'; },
    ans: q => '照著左邊的圖形圍出來'
  };
  /* 磅秤（指針式刻度盤）：拖曳指針或按按鈕，把指針轉到題目的重量；觸控可用 */
  KINDS.nmdial = {
    html: q => `<div class="nmck"><div id="nmdF" class="nmckF" title="可以直接拖曳指針">${NMP.dial(0, q.max || 1000, 220)}</div><div class="nmckb"><button class="btn sm" data-dl="-100">－100</button><button class="btn sm" data-dl="-10">－10</button><button class="btn sm main" data-dl="10">＋10</button><button class="btn sm main" data-dl="100">＋100</button></div><div class="nmckb"><button class="btn sm ghost" data-dl="undo">↩ 復原</button><button class="btn sm ghost" data-dl="clr">🧽 歸零</button></div><div class="tapn" id="nmdT">指針：0 ${q.unit || '公克'}</div></div>`,
    bind(q) { const mx = q.max || 1000, st = q.step || 10, F = $('#nmdF'), hist = []; CUR.dl = 0;
      const draw = () => { F.innerHTML = NMP.dial(CUR.dl, mx, 220); $('#nmdT').textContent = `指針：${CUR.dl} ${q.unit || '公克'}`; };
      const set = v => { v = ((Math.round(v / st) * st) % mx + mx) % mx; if (v !== CUR.dl) { CUR.dl = v; draw(); } };
      WSQ('[data-dl]').forEach(b => b.onclick = () => { if (CUR.busy) return; const k = b.dataset.dl; if (k === 'undo') { if (!hist.length) { sfx('bad'); return; } CUR.dl = hist.pop(); draw(); } else if (k === 'clr') { hist.push(CUR.dl); CUR.dl = 0; draw(); } else { hist.push(CUR.dl); set(CUR.dl + +k); } sfx('tap'); });
      let drag = false; const ang = e => { const r = F.querySelector('svg').getBoundingClientRect(), x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2); return (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360; };
      F.style.touchAction = 'none';
      F.onpointerdown = e => { if (CUR.busy) return; e.preventDefault(); drag = true; hist.push(CUR.dl); try { F.setPointerCapture(e.pointerId); } catch (er) {} set(ang(e) / 360 * mx); sfx('tap'); };
      F.onpointermove = e => { if (drag) set(ang(e) / 360 * mx); }; F.onpointerup = F.onpointercancel = () => { drag = false; };
      draw(); },
    check(q) { if (!CUR.dl) return { empty: true, msg: '先把指針轉到要的位置喔！' }; return CUR.dl === q.v ? { ok: true } : { ok: false, why: `指針現在在 ${CUR.dl}，題目要 ${q.v}。每一小格是 ${q.step || 10} ${q.unit || '公克'}。` }; },
    show(q) { CUR.dl = q.v; const F = $('#nmdF'); if (F) F.innerHTML = NMP.dial(q.v, q.max || 1000, 220); const t = $('#nmdT'); if (t) t.textContent = `正確答案：${q.v} ${q.unit || '公克'}`; },
    ans: q => `${q.v} ${q.unit || '公克'}`
  };
  KINDS.nmtext = {
    html: q => `<div class="row center"><input id="nmIn" class="nmin" autocomplete="off" placeholder="輸入答案"></div>`,
    bind(q) { const i = $('#nmIn'); if (i) i.onkeydown = e => { if (e.key === 'Enter') check(); }; },
    check(q) { const v = ($('#nmIn') && $('#nmIn').value || '').trim(); if (!v) return { empty: true, msg: '先寫答案喔！' }; const ok = (q.ah || []).includes(nmHash(q.salt, v));
      if (!ok && CUR.tries >= 2 && !q._rev && gasUrl()) gasSend({ action: 'nmrev', mat: q.mat, item: q.item }).then(j => { if (j && j.ok) q._rev = j.answer; });
      return ok ? { ok: true } : { ok: false, why: '再檢查一次寫法（數字、單位、字有沒有寫對）。' }; },
    show(q) { const i = $('#nmIn'); if (i && q._rev) i.value = q._rev; },
    ans: q => q._rev ? nmEsc(q._rev) : '（連上網路後可以看到老師設定的答案）'
  };
}
/* ---------- 探索島入口 ---------- */
async function nmHome(view) {
  nmS();
  if (!NM.loaded) { setScreen(`<div class="nmhome"><p class="center">🧭 正在前往奇想探險島…</p></div>`, 'nm'); try { await Promise.race([Promise.all([nmAllMats(), nmLoadCfg()]), new Promise(r => setTimeout(r, 6000))]); } catch (e) {} NM.loaded = 1; }
  nmBuildMaps(); nmEval(NM_UNITS); nmWearSync(); save();
  if (!view) view = 'hub';
  if (view === 'map') { NM.g = NM.g || 1; if (GMAP[100 + NM.g] && GMAP[100 + NM.g].map.length) return goGradeMap(100 + NM.g); view = 'g' + NM.g; }
  const gm = /^g(\d)$/.exec(view); if (gm) { NM.g = +gm[1]; return nmGradeHub(NM.g); }
  NM.tab = view; nmHubRender();
}
const NM_TABS = [['hub', '🏝️ 六大探索區'], ['museum', '🏛️ 徽章博物館'], ['equip', '🎖️ 裝備徽章'], ['series', '📚 系列收集'], ['rec', '📊 學習紀錄']];
function nmTop(title) { return `<div class="nmtop"><button class="btn sm" id="nmBack">⬅ ${title}</button><h1>🏝️ 奇想探險島</h1><span class="nmcry">💎 探索水晶 ${(ST.items && ST.items.crystal) || 0}</span></div>`; }
function nmHwHtml(g) { const now = Date.now(), L = (nmCfg().hw || []).filter(h => (!g || +h.g === g) && (!h.due || new Date(h.due + 'T23:59:59').getTime() >= now - 86400000 * 7));
  if (!L.length) return ''; return `<div class="nmhw"><b>📌 老師指定作業</b>${L.map(h => { const U = NM_UNITS.find(x => x.key === h.unit), done = U && nmUnitStat(U).done; return `<button class="nmhwi ${done ? 'ok' : ''}" data-hwu="${nmEsc(h.unit)}">${done ? '✅' : '📝'} ${NM_GZH[h.g] || ''} ${nmEsc(U ? (U.no ? U.no + ' ' : '') + U.title : h.title || '單元')}${h.due ? `<small>期限 ${nmEsc(h.due)}</small>` : ''}${h.note ? `<small>${nmEsc(h.note)}</small>` : ''}</button>`; }).join('')}</div>`; }
function nmHubRender() {
  const s = nmS(), units = NM_UNITS, worn = nmWorn();
  setScreen(`<div class="nmhome nm-island">${nmTop('森林大地圖')}
    <div class="tabs nmtabs" role="group" aria-label="探索島功能">${NM_TABS.map(([k, n]) => `<button class="tab ${NM.tab === k ? 'on' : ''}" data-nt="${k}" aria-pressed="${NM.tab === k}">${n}</button>`).join('')}<button class="tab" id="nmTeach">👩‍🏫 老師</button></div>
    <div class="nmhead">${worn ? `<span class="nmworn">${nmWornHtml(worn, 40)}<small>代表徽章：${nmEsc(worn.n)}</small></span>` : ''}${(NM.ann || []).slice(-3).map(a => `<span class="nmann">${{ nmhw: '📌', nmev: '🎉' }[a.cat] || '📢'} ${nmEsc(a.title)}</span>`).join('')}</div><div id="nmBody"></div></div>`, 'nm');
  $('#nmBack').onclick = () => { sfx('tap'); goWorld(); };
  document.querySelectorAll('[data-nt]').forEach(b => b.onclick = () => { sfx('tap'); NM.tab = b.dataset.nt; nmHubRender(); });
  $('#nmTeach').onclick = () => { sfx('tap'); nmTeacher(); };
  const B = $('#nmBody');
  if (NM.tab === 'museum') B.innerHTML = nmBookHtml(units);
  else if (NM.tab === 'equip') B.innerHTML = nmEquipHtml();
  else if (NM.tab === 'series') B.innerHTML = nmSeriesHtml();
  else if (NM.tab === 'rec') B.innerHTML = nmRecHtml(units);
  else B.innerHTML = nmHwHtml(0) + `<div class="nmhub">${nmGrades().map(g => {
    const region = NM_REG[g], lessons = nmLive(g), count = lessons.length, earned = lessons.filter(unit => s.badges[unit.bid]).length;
    const open = nmOpenG(g), badge = s.badges['nmg_' + g];
    const status = !open ? '老師目前指定其他年級' : count ? `徽章 ${earned}／${count}` : '尚未匯入教材';
    return `<button class="nmisle ${open ? '' : 'lock'} ${count ? '' : 'empty'}" data-go="${g}"><span class="nm-region-art"><img class="ic" src="${NM_ART(region.art)}" alt=""></span>
      <span class="nmit"><small class="nm-region-grade">${NM_GZH[g]}</small><b>${region.name}</b><small>${region.gname}帶領探索</small><span class="nm-region-status">${status}</span></span>
      ${badge ? `<span class="nmleg" title="${nmEsc(nmLegName(g))}">${nbImg(NM_POOL.G[g], 38, { cls: 't4' })}</span>` : ''}</button>`;
  }).join('')}</div><p class="nm-island-note">各年級的單元徽章與學習紀錄獨立計算。老師可指定學習範圍。</p>`;
  nmHubBind(units); nbWatch(B);
}
function nmHubBind(units) {
  document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { const g = +b.dataset.go; if (!nmOpenG(g)) { sfx('bad'); toast(`🔒 老師目前指定你學習 ${nmMine().map(x => NM_GZH[x]).join('、')}`); return; } sfx('ok'); NM.g = g; if (GMAP[100 + g] && GMAP[100 + g].map.length) goGradeMap(100 + g); else nmGradeHub(g); });
  document.querySelectorAll('[data-hwu]').forEach(b => b.onclick = () => { const U = NM_UNITS.find(x => x.key === b.dataset.hwu); if (U) { sfx('tap'); nmUnitMenu(U); } });
  document.querySelectorAll('[data-rg]').forEach(b => b.onclick = () => { NM.recG = +b.dataset.rg; nmHubRender(); });
  nmBookBind(units); nmEquipBind();
}
/* ---------- 年級大廳：教材學習、互動遊戲、進階挑戰、錯題回訪、綜合檢測、徽章收藏、學習紀錄、年級終極挑戰 ---------- */
function nmGradeHub(g) {
  if (!nmOpenG(g)) { toast(`🔒 老師目前指定你學習 ${nmMine().map(x => NM_GZH[x]).join('、')}`); return nmHome('hub'); }
  const R = NM_REG[g], s = nmS(), L = nmLive(g), G = nmGradeState(g, NM_UNITS), W = nmWrongKeys(g).length, st = L.map(nmUnitStat), fa = st.filter(x => x.firstAcc != null);
  const card = (k, ic, n, sub, on, why) => `<button class="nmfn ${on ? '' : 'off'}" data-fn="${k}" ${on ? '' : `title="${why}"`}><span>${ic}</span><b>${n}</b><small>${on ? sub : why}</small></button>`;
  const empty = !L.length, finOpen = !empty && G.common === G.total;
  setScreen(`<div class="nmhome nmg${g}">${nmTop('探索島大廳')}
    <div class="nmghead"><img src="${NM_ART(R.art)}" alt=""><div><h2>${NM_GZH[g]}・${R.name}</h2><p>入口建築：${R.bld}　引導角色：${R.gname}</p><p class="nmsay">「${empty ? '這裡的教材還沒有匯入，老師匯入並發布後就可以開始探索囉！' : `歡迎來到${R.name}！從地圖上的第一關開始吧～`}」</p></div>
      <div class="nmgstat"><span><b>${G.common}</b>已完成單元</span><span><b>${fa.length ? Math.round(fa.reduce((a, x) => a + x.firstAcc, 0) / fa.length) + '%' : '—'}</b>首次作答正確率</span><span><b>${L.filter(U => s.badges[U.bid]).length + (s.badges['nmg_' + g] ? 1 : 0)}</b>已獲得徽章</span><span><b>${W}</b>待複習錯題</span></div></div>
    ${nmHwHtml(g)}
    <div class="nmfns">${card('map', '🗺️', '教材學習', `${L.length} 個單元的關卡地圖`, !empty, '⏳ 等待匯入非數教材')}${card('play', '🎮', '互動遊戲', '互動工坊與趣味遊戲', !empty, '⏳ 等待匯入非數教材')}${card('adv', '⚔️', '進階挑戰', '各單元的進階冒險', !empty, '⏳ 等待匯入非數教材')}${card('wrong', '🔁', '錯題回訪', `${W} 題待複習`, W > 0, empty ? '⏳ 等待匯入非數教材' : '目前沒有錯題 👍')}
      ${card('test', '📝', '綜合檢測', '單元認證・列印練習卷', !empty, '⏳ 等待匯入非數教材')}${card('badge', '🏅', '徽章收藏', `${NM_GZH[g]}的單元徽章`, true, '')}${card('rec', '📊', '學習紀錄', '正確率、完成率、作答時間', true, '')}${card('fin', '👑', '年級終極挑戰', `最佳 ${G.ch || '—'}${G.ch ? '%' : ''}（傳奇要 ${nmCfg().badge.leg}%）`, finOpen, empty ? '⏳ 等待匯入非數教材' : `🔒 完成全部單元後解鎖（${G.common}／${G.total}）`)}</div>
    ${empty ? '' : `<h3>📚 單元</h3><div class="nmulist">${L.map(U => { const b = s.badges[U.bid], t = (b && b.tier) || 0, x = nmUnitStat(U); return `<button class="nmunit" data-um="${nmEsc(U.key)}">${nbImg(U.img[Math.max(1, t)], 50, { cls: t ? 't' + t : 'gray', hue: U.hue[Math.max(1, t)] })}<span class="nmut"><b>${nmEsc((U.no ? U.no + ' ' : '') + U.title)}</b><small>${nmEsc(U.src || '')}</small><small>練習卷 ${x.tried}／${x.n}${x.firstAcc != null ? `・首次 ${x.firstAcc}%` : ''}${x.cert != null ? `・認證 ${x.cert}%` : ''}</small></span><span class="nmtier ${NM_TC[t]}">${t ? NM_TIER[t] : '未獲得'}</span></button>`; }).join('')}</div>`}</div>`, 'nm');
  $('#nmBack').onclick = () => { sfx('tap'); nmHome('hub'); };
  document.querySelectorAll('.nmfn:not(.off)').forEach(b => b.onclick = () => { sfx('tap'); nmGradeFn(g, b.dataset.fn); });
  document.querySelectorAll('.nmfn.off').forEach(b => b.onclick = () => { sfx('bad'); toast(b.title || '還不能使用'); });
  document.querySelectorAll('[data-um]').forEach(b => b.onclick = () => { const U = NM_UNITS.find(x => x.key === b.dataset.um); if (U) { sfx('tap'); nmUnitMenu(U); } });
  document.querySelectorAll('[data-hwu]').forEach(b => b.onclick = () => { const U = NM_UNITS.find(x => x.key === b.dataset.hwu); if (U) { sfx('tap'); nmUnitMenu(U); } });
  nbWatch();
}
function nmGradeFn(g, k) {
  const L = nmLive(g), C = nmCfg().badge;
  if (k === 'map') return goGradeMap(100 + g);
  if (k === 'wrong') return startTask('nmr_' + g, false);
  if (k === 'fin') { const f = nmFinOf(g); if (f) startTask(f, false); return; }
  if (k === 'badge') { NM.bookG = g; return nmHome('museum'); }
  if (k === 'rec') { NM.recG = g; return nmHome('rec'); }
  if (k === 'play') return modal(`<h2>🎮 互動遊戲・${NM_GZH[g]}</h2><p class="mnote">「互動工坊」收集單元裡適合動手操作的題目（點選、撥時鐘）。「趣味遊戲」要等老師依教材指定遊戲引擎。</p>
    <div class="nmtl">${L.map(U => `<div class="nmtr"><b>${nmEsc((U.no ? U.no + ' ' : '') + U.title)}</b>${U.hasWork && U.tasks.work !== false ? `<button class="btn sm main" data-st="${U.work}">🛠️ 互動工坊</button>` : '<small class="dim">沒有適合的操作題</small>'}<small>🎮 ${U.game ? `${nmEsc((NM_GAMES.find(x => x[0] === U.game) || [, U.game])[1])}${NM_GAME_READY[U.game] ? '' : '（引擎製作中）'}` : '尚未指定遊戲'}</small></div>`).join('')}</div>
    <h3>🧰 共用遊戲引擎</h3><div class="nmgames">${NM_GAMES.map(([id, n, d]) => `<span class="${NM_GAME_READY[id] ? 'ok' : ''}"><b>${n}</b><small>${d}</small><i>${NM_GAME_READY[id] ? '可以使用' : '製作中'}</i></span>`).join('')}</div>`, 'wide'), nmStBind();
  if (k === 'adv') return modal(`<h2>⚔️ 進階挑戰・${NM_GZH[g]}</h2><p class="mnote">每個單元的進階冒險（單元挑戰）。首次作答 ${C.epic}% 以上再通過這裡（${C.adv}%），單元徽章就會升級成史詩。</p><div class="nmtl">${[...new Set(L.map(U => U.chal))].map(ch => { const us = L.filter(U => U.chal === ch), b = nmS().acc[ch]; return `<div class="nmtr"><b>${nmEsc(us.map(U => U.title).join('、'))}</b><small>最佳 ${b == null ? '—' : b + '%'}</small><button class="btn sm main" data-st="${ch}">⚔️ 開始</button></div>`; }).join('')}</div>`, 'wide'), nmStBind();
  if (k === 'test') return modal(`<h2>📝 綜合檢測・${NM_GZH[g]}</h2><p class="mnote">單元認證是重新認證：成績另外記錄，不會覆蓋第一次作答的紀錄。也可以把練習卷列印成紙本（保留原卷的題號與順序）。</p>
    <div class="nmtl">${L.map(U => { const x = nmUnitStat(U); return `<div class="nmtr"><b>${nmEsc((U.no ? U.no + ' ' : '') + U.title)}</b><small>首次 ${x.firstAcc == null ? '—' : x.firstAcc + '%'}・認證 ${x.cert == null ? '—' : x.cert + '%'}</small>${U.tasks.cert !== false ? `<button class="btn sm main" data-st="${U.cert}">🎓 單元認證</button>` : ''}<select data-pr="${nmEsc(U.key)}"><option value="">🖨️ 列印…</option>${U.sets.map(sid => `<option value="${sid}">${nmEsc(BANK_BY[sid].title)}</option>`).join('')}</select></div>`; }).join('')}</div><label class="mnote"><input type="checkbox" id="prAns"> 列印時附上答案（老師用）</label>`, 'wide'), nmStBind();
}
function nmStBind() {
  document.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { sfx('ok'); closeModal(); startTask(b.dataset.st, false); });
  document.querySelectorAll('[data-pr]').forEach(sel => sel.onchange = () => { if (sel.value) nmPrint(sel.value, !!($('#prAns') && $('#prAns').checked)); sel.value = ''; });
}
/* ---------- 單元任務選單（七種任務） ---------- */
function nmUnitMenu(U) {
  const st = nmUnitStat(U), C = nmCfg().badge, s = nmS(), T = U.tasks || {};
  const has = { know: !!U.know, basic: U.sets.length > 0, work: U.hasWork, game: !!(U.game && NM_GAME_READY[U.game]), puzzle: !!(U.puzzle && NM_GAME_READY[U.puzzle]), adv: !!U.chal, cert: U.sets.length > 0 };
  const why = { know: '這個單元沒有講義內容', work: '沒有適合動手操作的題目', game: U.game ? '遊戲引擎製作中' : '老師還沒指定遊戲', puzzle: U.puzzle ? '解謎引擎製作中' : '老師還沒指定解謎玩法' };
  const info = { basic: `${st.tried}／${st.n} 回`, adv: s.acc[U.chal] == null ? '' : `最佳 ${s.acc[U.chal]}%`, cert: st.cert == null ? '' : `最佳 ${st.cert}%` };
  modal(`<h2>${U.icon || '📘'} ${nmEsc((U.no ? U.no + ' ' : '') + U.title)}</h2><p class="mnote">${nmEsc(U.src || '')}　首次作答 ${st.firstAcc == null ? '—' : st.firstAcc + '%'}　稀有 ${C.rare}%・史詩 ${C.epic}%＋進階冒險 ${C.adv}%</p>
    <div class="nmtasks">${NM_TASKS.map(([k, ic, n, d], i) => { const off = T[k] === false, ok = has[k] && !off; return `<button class="nmtask ${ok ? '' : 'off'}" data-tk="${k}"><i>${String(i + 1).padStart(2, '0')}</i><span>${ic}</span><b>${n}</b><small>${off ? '老師已關閉' : ok ? (info[k] || d) : why[k] || d}</small></button>`; }).join('')}</div>`, 'wide');
  document.querySelectorAll('.nmtask').forEach(b => b.onclick = () => { const k = b.dataset.tk; if (b.classList.contains('off')) { sfx('bad'); toast(b.querySelector('small').textContent); return; } sfx('ok');
    if (k === 'know') return nmKnow(U);
    if (k === 'basic') { closeModal(); return openLevel({ icon: U.icon, name: U.title, sub: U.no, sets: U.sets }); }
    closeModal(); startTask(k === 'work' ? U.work : k === 'adv' ? U.chal : U.cert, false); });
}
function nmKnow(U) {
  modal(`<h2>📖 知識探索・${nmEsc(U.title)}</h2><div class="nmknow">${U.know.map(c => `<div class="nmkc"><b>${c.t}</b><div>${c.b}</div></div>`).join('')}</div><p class="mnote">內容整理自教材的指導講義。</p><div class="row center"><button class="btn main" id="kGo">🌱 去做基礎冒險</button></div>`, 'wide');
  $('#kGo').onclick = () => { closeModal(); openLevel({ icon: U.icon, name: U.title, sub: U.no, sets: U.sets }); };
}
/* 點地圖上的關卡：和森林地圖一樣先選練習卷；單元的其他任務（知識探索、互動工坊、單元認證…）放在下面的按鈕 */
if (typeof openLevel === 'function') { const OL0 = openLevel; openLevel = function (L) { const U = L && L.nmU && NM_UNITS.find(x => x.key === L.nmU); const r = OL0(U ? Object.assign({}, L, { sets: L.sets && L.sets.length ? L.sets : U.sets }) : L);
  if (U && document.querySelector('#mbox .bank')) { document.querySelector('#mbox .bank').insertAdjacentHTML('afterend', `<div class="row center"><button class="btn" id="nmMore">🧭 這個單元的其他任務（知識探索、互動工坊、單元認證…）</button></div>`); $('#nmMore').onclick = () => { sfx('tap'); nmUnitMenu(U); }; }
  return r; }; }
/* ---------- 列印練習卷（題號、順序照原卷；可附答案） ---------- */
function nmPrint(sid, withAns) {
  const B = BANK_BY[sid]; if (!B) return; const qs = B.gen();
  const ans = q => q.kind === 'choice' ? q.options[q.answer] : q.kind === 'tap' ? q.answer.map(i => q.items[i]).join('、') : q.kind === 'multi' ? q.fields.map((f, j) => `${f.pre || ''} ${q.answer[j]} ${f.post || ''}`).join('；') : q.kind === 'nmclk' ? `${q.h}:${q.m ? '30' : '00'}` : q.kind === 'num' ? `${q.answer} ${(q.fields && q.fields[0].post) || ''}` : '（見老師版）';
  const body = (q, i) => { const o = q.kind === 'choice' ? `<div class="pro">${q.options.map((x, j) => `<span>□ ${x}</span>`).join('')}</div>` : q.kind === 'tap' ? `<div class="pro">${q.items.map(x => `<span>□ ${x}</span>`).join('')}</div>` : q.kind === 'multi' ? `<div class="pro">${q.fields.map(f => `<span>${f.pre || ''}（　　）${f.post || ''}</span>`).join('')}</div>` : q.kind === 'nmclk' ? NMP.clock(12, 0, 110, { noHands: true }) : `<div class="pro"><span>答：（　　）${(q.fields && q.fields[0].post) || ''}</span></div>`;
    return `<div class="prq"><b>${i + 1}.</b> <small>${nmEsc(String(q.src || '').replace(/^\S+ \S+ /, ''))}</small><div>${q.text}</div>${q.pic || ''}${o}${withAns ? `<div class="pra">答案：${ans(q)}</div>` : ''}</div>`; };
  let el = document.getElementById('nmPrintArea'); if (el) el.remove(); el = document.createElement('div'); el.id = 'nmPrintArea';
  el.innerHTML = `<h1>${nmEsc(B.group.replace(/^非數 /, ''))}・${nmEsc(B.title)}</h1><p>姓名：＿＿＿＿＿＿　日期：＿＿＿＿＿＿　得分：＿＿＿＿</p>${qs.map((q, i) => body(q, i)).join('')}`;
  document.body.appendChild(el); document.body.classList.add('nmprinting');
  setTimeout(() => { try { window.print(); } catch (e) {} setTimeout(() => { document.body.classList.remove('nmprinting'); el.remove(); }, 600); }, 200);
}
/* 獲得／升級徽章的動畫 */
function nmBadgeShow(got) {
  const b = got[got.length - 1], leg = b.tier === 4, un = (NM.newUnlock || []).map(k => `<li>${NM_UNLOCK[k][0]}：${NM_UNLOCK[k][1]}</li>`).join(''), se = (NM.newSeries || []).map(([k, t]) => `<li>${NB_SERIES[k][1]} ${NB_SERIES[k][0]}系列收集 ${t} 個：🍃 ${NB_SER_REW[t].leaf}・💎 ${NB_SER_REW[t].cry}</li>`).join('');
  NM.newUnlock = []; NM.newSeries = [];
  const A = NB_AB[b.ic || nbIcon(b.img)] || {}, R = NB_RAR[b.tier];
  modal(`<div class="nmgot ${leg ? 'leg' : ''}"><div class="nmburst">${nbImg(b.img, 168, { cls: 't' + b.tier, hue: b.hue || 0 })}</div><h2>${leg ? '👑 獲得傳奇徽章！' : b.tier === 3 ? '✨ 升級成史詩徽章！' : b.tier === 2 ? '🌟 升級成稀有徽章！' : '🏅 獲得普通徽章！'}</h2><p><b>${nmEsc(b.n)}</b></p>
    <p class="mnote">裝備能力：經驗 +${R.xp}%、葉子 +${R.coin}%；${A.n || ''}：${A.d || ''}</p>
    <p class="mnote">獎勵：🍃 ${NM_REW[b.tier].leaf} 葉子・💎 ${NM_REW[b.tier].cry} 探索水晶・⭐ 30 經驗（每個徽章每種稀有度只領一次）</p>${un || se ? `<ul class="nmnew">${un}${se}</ul>` : ''}${got.length > 1 ? `<p class="mnote">這次共有 ${got.length} 個徽章更新！</p>` : ''}
    <div class="row center"><button class="btn main" id="nmWear">🎖️ 設成代表徽章</button><button class="btn" id="nmOk">太棒了</button></div></div>`);
  sfx('win'); nbWatch(); $('#nmOk').onclick = () => closeModal(); $('#nmWear').onclick = () => { nmEquip(b.bid, 0); closeModal(); };
}
/* ---------- 裝備 ---------- */
function nmEquip(bid, at, el) { const s = nmS(); if (!s.badges[bid]) return; let E = s.equip.filter(x => x !== bid); const n = nmSlots();
  if (at == null) { if (E.length >= n) { toast(`裝備欄已滿（${n} 格），先卸下一個徽章`); return; } E.push(bid); } else E.splice(at, 0, bid);
  s.equip = E.slice(0, n); nmWearSync(); s.log.push({ t: Date.now(), a: 'equip', b: bid }); nmSyncNow(); if (typeof badgeFx === 'function') badgeFx(el); toast(`🎖️ 已裝備「${s.badges[bid].n}」`); if (SCREEN === 'nm') nmHubRender(); }
function nmUnequip(bid) { const s = nmS(); s.equip = s.equip.filter(x => x !== bid); nmWearSync(); nmSyncNow(); if (SCREEN === 'nm') nmHubRender(); }
const nmWear = bid => nmEquip(bid, 0);
function nmEquipHtml() {
  const s = nmS(), E = nmEquipList(), n = nmSlots(), B = nmBonus(), lv = typeof xpLv === 'function' ? xpLv(ST.xp || 0) : 1, all = Object.entries(s.badges).map(([b, x]) => Object.assign({ b }, x)).sort((a, c) => (c.tier || 0) - (a.tier || 0));
  const slot = i => { const e = E[i]; if (i >= n) return `<div class="nmslot lock">🔒<small>Lv${NB_SLOT_LV[i]} 解鎖</small></div>`; if (!e) return `<div class="nmslot">＋<small>空位</small></div>`; const A = NB_AB[e.ic || nbIcon(e.img)] || {};
    return `<div class="nmslot on">${nbImg(e.img, 64, { cls: 't' + e.tier, hue: e.hue || 0 })}<b>${nmEsc(e.n)}</b><small>${NM_TIER[e.tier]}・${A.n || ''}</small>${i === 0 ? '<span class="rep">代表</span>' : `<button class="btn sm" data-eqf="${e.b}">設成代表</button>`}<button class="btn sm" data-uneq="${e.b}">卸下</button></div>`; };
  return `<div class="nmeq"><p class="mnote">目前 Lv${lv}，可以裝 <b>${n}</b> 個徽章（Lv1：1 格、Lv10：2 格、Lv25：3 格、Lv50：4 格、Lv100：5 格）。第一格是代表徽章，會顯示在名片和排行榜。</p>
    <div class="nmslots">${NB_SLOT_LV.map((_, i) => slot(i)).join('')}</div>
    <div class="nmbon">目前加成：⭐ 經驗 +${B.xp}%${B.xpRaw > B.xp ? `（已達上限 ${NB_CAP.xp}%）` : ''}・🍃 葉子 +${B.coin}%${B.coinRaw > B.coin ? `（已達上限 ${NB_CAP.coin}%）` : ''}${Object.keys(B.ab).length ? '<br>' + Object.keys(B.ab).map(k => `${NB_AB[k].n}：${NB_AB[k].d}`).join('；') : ''}<br><small>提示、時間、抵銷答錯這類能力在正式檢測區不會生效；加成也不會影響正式檢測的成績。</small></div>
    <h3>我的徽章</h3><div class="nmgrid">${all.map(x => { const on = E.some(e => e.b === x.b), A = NB_AB[x.ic || nbIcon(x.img)] || {}; return `<div class="nmb got t${x.tier}">${nbImg(x.img, 70, { cls: 't' + x.tier, hue: x.hue || 0 })}<b>${nmEsc(x.n)}</b><small>${NM_TIER[x.tier]}・${A.n || ''}：${A.d || ''}</small>${on ? '<span class="nmtier on">裝備中</span>' : `<button class="btn sm" data-eq="${x.b}">裝備</button>`}</div>`; }).join('') || '<p class="dim">還沒有徽章，先去探索島地圖完成練習卷吧！</p>'}</div></div>`;
}
function nmEquipBind() {
  document.querySelectorAll('[data-eq]').forEach(b => b.onclick = () => nmEquip(b.dataset.eq, null, b.closest('.nmb') || b));
  document.querySelectorAll('[data-eqf]').forEach(b => b.onclick = () => nmEquip(b.dataset.eqf, 0, b.closest('.nmslot') || b));
  document.querySelectorAll('[data-uneq]').forEach(b => b.onclick = () => { sfx('tap'); nmUnequip(b.dataset.uneq); });
}
/* ---------- 系列收集 ---------- */
function nmSeriesHtml() {
  const s = nmS(), C = nmSeriesCount();
  return `<p class="mnote">每個徽章屬於一個系列。同一系列收集 3、6、10 個徽章（不用裝備）就能各領一次獎勵。</p><div class="nmser">${Object.entries(NB_SERIES).map(([k, [n, ic]]) => { const mine = Object.values(s.badges).filter(b => b && b.img && (b.ser || nbSeries(b.img)) === k);
    return `<div class="nmserc"><b>${ic} ${n}系列</b><div class="nmserb">${mine.map(b => nbImg(b.img, 40, { cls: 't' + b.tier, hue: b.hue || 0, title: b.n })).join('') || '<small class="dim">還沒有</small>'}</div><div class="nmsert">${[3, 6, 10].map(t => `<span class="${C[k] >= t ? 'ok' : ''}">${t} 個 ${s.rew['ser:' + k + ':' + t] ? '✅' : `🍃${NB_SER_REW[t].leaf} 💎${NB_SER_REW[t].cry}`}</span>`).join('')}</div><small>${C[k]} 個</small></div>`; }).join('')}</div>`;
}
/* ---------- 徽章博物館（收藏冊） ---------- */
function nmBookHtml(units) {
  const s = nmS(), grades = [0].concat(nmGrades());
  const all = units.map(U => ({ bid: U.bid, g: U.g, n: U.title, sub: (U.no ? U.no + '・' : '') + (U.src || ''), U, tier: (s.badges[U.bid] || {}).tier || 0 }))
    .concat(nmGrades().map(g => ({ bid: 'nmg_' + g, g, n: nmLegName(g), sub: NM_GZH[g] + '傳奇徽章', leg: 1, img: NM_POOL.G[g], tier: s.badges['nmg_' + g] ? 4 : 0 })))
    .concat([{ bid: 'nmmaster', g: 0, n: NM_LEG_NAME.M, sub: '最高榮譽', leg: 1, img: NM_POOL.M, tier: s.badges.nmmaster ? 4 : 0 }]);
  let L = all.filter(x => !NM.bookG || x.g === NM.bookG);
  if (NM.bookR !== 'all') L = L.filter(x => NM.bookR === 'l' ? x.leg : !x.leg && x.tier === +NM.bookR);
  if (NM.bookS !== 'all') L = L.filter(x => NM.bookS === 'got' ? x.tier : !x.tier);
  const got = all.filter(x => x.tier).length;
  return `<div class="nmbook"><p class="mnote">已收集 <b>${got}</b>／${all.length} 個徽章。同一個單元的徽章會從普通升級到稀有、史詩，不會重複占位置；還沒拿到的傳奇徽章只看得到剪影。</p>
    <div class="nmfilt"><span class="seg">${grades.map(g => `<button class="${NM.bookG === g ? 'on' : ''}" data-bg="${g}">${g ? NM_GZH[g] : '全部'}</button>`).join('')}</span>
    <span class="seg">${[['all', '全部稀有度'], ['1', '普通'], ['2', '稀有'], ['3', '史詩'], ['l', '傳奇']].map(([k, n]) => `<button class="${NM.bookR === k ? 'on' : ''}" data-br="${k}">${n}</button>`).join('')}</span>
    <span class="seg">${[['all', '全部'], ['got', '已獲得'], ['no', '未獲得']].map(([k, n]) => `<button class="${NM.bookS === k ? 'on' : ''}" data-bs="${k}">${n}</button>`).join('')}</span></div>
    <div class="nmgrid">${L.map(x => { const img = x.leg ? x.img : x.U.img[Math.max(1, x.tier)], hue = x.leg ? 0 : x.U.hue[Math.max(1, x.tier)], hid = x.leg && !x.tier;
      return `<button class="nmb ${x.tier ? 'got t' + x.tier : 'gray'}" data-nb="${x.bid}">${nbImg(img, 84, { cls: x.tier ? 't' + x.tier : hid ? 'sil' : 'gray', hue })}<b>${hid ? '？？？' : nmEsc(x.n)}</b><small>${x.g ? NM_GZH[x.g] + '・' : ''}${nmEsc(x.sub)}</small><span class="nmtier ${NM_TC[x.tier]}">${x.tier ? NM_TIER[x.tier] : '未獲得'}</span></button>`; }).join('') || '<p class="dim">沒有符合條件的徽章</p>'}</div></div>`;
}
function nmBookBind(units) {
  document.querySelectorAll('[data-bg]').forEach(b => b.onclick = () => { NM.bookG = +b.dataset.bg; nmHubRender(); });
  document.querySelectorAll('[data-br]').forEach(b => b.onclick = () => { NM.bookR = b.dataset.br; nmHubRender(); });
  document.querySelectorAll('[data-bs]').forEach(b => b.onclick = () => { NM.bookS = b.dataset.bs; nmHubRender(); });
  document.querySelectorAll('[data-nb]').forEach(b => b.onclick = () => { sfx('tap'); nmBadgeInfo(b.dataset.nb, units); });
}
function nmBadgeInfo(bid, units) {
  const s = nmS(), b = s.badges[bid], U = units.find(x => x.bid === bid);
  let cond = '';
  if (U) { const st = nmUnitStat(U), t = (b && b.tier) || 0;
    cond = `<ul class="nmcond"><li class="${t >= 1 ? 'ok' : ''}">🟢 普通：完成這個單元的全部練習卷　<small>目前 ${st.tried}／${st.n} 回</small></li>
      <li class="${t >= 2 ? 'ok' : ''}">🔵 稀有：首次作答正確率 ${nmCfg().badge.rare}% 以上（或單元認證達到）　<small>首次 ${st.firstAcc == null ? '－' : st.firstAcc + '%'}・認證 ${st.cert == null ? '－' : st.cert + '%'}</small></li>
      <li class="${t >= 3 ? 'ok' : ''}">🟣 史詩：首次作答（或單元認證）${nmCfg().badge.epic}% 以上，並通過進階冒險（${nmCfg().badge.adv}%）　<small>進階冒險 ${st.adv ? st.adv + '%' : '－'}</small></li></ul>
      <div class="nmtiers">${[1, 2, 3].map(k => `<span>${nbImg(U.img[k], 70, { cls: t >= k ? 't' + k : 'gray', hue: U.hue[k] })}<small>${NM_TIER[k]}</small></span>`).join('')}</div>`; }
  else if (/^nmg_/.test(bid)) { const g = +bid.slice(4), G = nmGradeState(g, units); cond = `<ul class="nmcond"><li class="${G.total && G.epic === G.total ? 'ok' : ''}">${NM_GZH[g]}全部單元都是史詩徽章　<small>${G.epic}／${G.total}</small></li><li class="${G.ch >= nmCfg().badge.leg ? 'ok' : ''}">通過${NM_GZH[g]}年級終極挑戰（${nmCfg().badge.leg}%）　<small>最佳 ${G.ch || '－'}${G.ch ? '%' : ''}</small></li></ul>`; }
  else cond = `<ul class="nmcond"><li class="${[1, 2, 3, 4, 5, 6].every(g => s.badges['nmg_' + g]) ? 'ok' : ''}">收集一到六年級全部傳奇徽章　<small>${[1, 2, 3, 4, 5, 6].filter(g => s.badges['nmg_' + g]).length}／6</small></li><li class="${(s.masterCh || 0) >= 85 ? 'ok' : ''}">通過終極挑戰（85%）</li></ul>`;
  const img = b ? b.img : U ? U.img[1] : bid === 'nmmaster' ? NM_POOL.M : NM_POOL.G[+bid.slice(4)], A = NB_AB[(b && b.ic) || (U && nbIcon(U.img[1])) || nbIcon(img)] || {};
  const rec = b ? `<div class="nmrec">📅 第一次獲得：${new Date(b.first || b.at).toLocaleDateString('zh-TW')}${b.at && b.first && b.at !== b.first ? `　⬆️ 升級：${new Date(b.at).toLocaleDateString('zh-TW')}` : ''}<br>📘 對應單元：${nmEsc(b.unit || (U ? U.title : ''))}<br>✅ 達成條件：${nmEsc(b.cond || '')}${b.src === 'recert' ? '（重玩後達成）' : ''}<br>🎖️ 能力：經驗 +${NB_RAR[b.tier].xp}%、葉子 +${NB_RAR[b.tier].coin}%；${A.n}：${A.d}<br>${NB_SERIES[b.ser || nbSeries(img)][1]} ${NB_SERIES[b.ser || nbSeries(img)][0]}系列</div>` : '';
  const name = b?.n || U?.title || (bid === 'nmmaster' ? NM_LEG_NAME.M : NM_LEG_NAME[+bid.slice(4)]) || '探險島徽章';
  const startRates = NB_RAR[U ? 1 : 4];
  modal(`<div class="nmbinfo"><header class="badge-detail-head"><h2>${nmEsc(name)}</h2><span>${b ? NM_TIER[b.tier] + '徽章' : '尚未獲得'}</span></header>
    <div class="badge-detail-body"><div class="badge-detail-art">${nbImg(img, 170, { cls: b ? 't' + b.tier : 'vis', hue: b ? b.hue || 0 : U ? U.hue[1] : 0 })}</div>
    <div class="badge-detail-text"><h3>徽章故事</h3><p>${nmEsc(islandBadgeStory(name, img))}</p><h3>徽章能力</h3>${rec || `<p>取得後裝備可得經驗＋${startRates.xp}%、葉子＋${startRates.coin}%。${A.d ? `<br>${A.n}：${A.d}。` : ''}</p>`}<h3>取得方式</h3>${cond}</div></div>
    <div class="row center">${b ? `<button class="btn main" id="nmWearB">${nmEquipList().some(e => e.b === bid) ? '設為代表徽章' : '裝備這個徽章'}</button>` : U ? `<button class="btn main" id="nmGoU">前往單元</button>` : ''}<button class="btn" id="nmBX">關閉</button></div></div>`, 'wide badge-detail');
  nbWatch(); $('#nmBX').onclick = () => closeModal();
  if ($('#nmWearB')) $('#nmWearB').onclick = () => { const art = $('.badge-detail-art'), r = art && art.getBoundingClientRect(); closeModal(); nmEquip(bid, nmEquipList().some(e => e.b === bid) ? 0 : null, r && r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null); };
  if ($('#nmGoU')) $('#nmGoU').onclick = () => { closeModal(); NM.g = U.g; nmUnitMenu(U); };
}
/* ---------- 學習紀錄 ---------- */
function nmRecHtml(units) {
  const s = nmS(), g = NM.recG || 0, L = units.filter(U => !g || U.g === g), mm = t => t ? `${Math.floor(t / 60)} 分 ${t % 60} 秒` : '—';
  return `<p class="mnote">非數學習紀錄和數學進度分開計算。首次作答的成績不會被重玩或單元認證覆蓋。</p><div class="seg">${[0, 1, 2, 3, 4, 5, 6].map(x => `<button class="${x === g ? 'on' : ''}" data-rg="${x}">${x ? NM_GZH[x] : '全部年級'}</button>`).join('')}</div>
    <div class="tbl"><table><tr><th>年級</th><th>單元</th><th>完成率</th><th>首次作答</th><th>單元認證</th><th>進階冒險</th><th>作答時間</th><th>錯題</th><th>徽章</th></tr>${L.map(U => { const st = nmUnitStat(U), b = s.badges[U.bid], w = Object.keys(s.wq || {}).filter(k => U.sets.includes(k.split('|')[0])).length;
    return `<tr><td>${NM_GZH[U.g] || ''}</td><td>${nmEsc((U.no ? U.no + ' ' : '') + U.title)}<br><small>${nmEsc(U.src || '')}</small></td><td>${st.n ? Math.round(st.tried / st.n * 100) : 0}%</td><td>${st.firstAcc == null ? '—' : st.firstAcc + '%'}</td><td>${st.cert == null ? '—' : st.cert + '%'}</td><td>${st.adv ? st.adv + '%' : '—'}</td><td>${mm(st.time)}</td><td>${w}</td><td>${b ? NM_TIER[b.tier] : '—'}</td></tr>`; }).join('') || '<tr><td colspan="9">這個年級還沒有教材</td></tr>'}</table></div>`;
}
/* ---------- 老師：匯入、預覽、完整度檢查、發布、學習狀況 ---------- */
const nmTK = () => { try { return sessionStorage.getItem('mfv-tkey') || ''; } catch (e) { return ''; } };
const NM_TTABS = [['mat', '📚 教材管理'], ['unit', '🧩 單元與任務'], ['stu', '👥 學生指派'], ['hw', '📌 作業指派'], ['badge', '🏅 徽章設定'], ['ann', '📢 公告'], ['stat', '📊 學習統計'], ['fmt', '📄 匯入格式']];
async function nmTeacher(msg, tab) {
  const k = nmTK();
  if (!k) { modal(`<h2>👩‍🏫 非數教材管理</h2><div class="row center"><input id="ntPw" type="password" placeholder="老師密碼"><button class="btn main" id="ntGo">進入</button></div>`); $('#ntGo').onclick = () => { try { sessionStorage.setItem('mfv-tkey', $('#ntPw').value.trim()); } catch (e) {} nmTeacher(); }; return; }
  NM.ttab = tab || NM.ttab || 'mat';
  modal('<p class="center">讀取中…</p>');
  const j = await gasSend({ action: 'tnmlist', k });
  if (!j || !j.ok) { modal(`<h2>👩‍🏫 非數教材管理</h2><p>${!j ? '連不上雲端。' : j.err === 'key' ? '老師密碼不正確。' : j.err === 'nokey' ? '雲端還沒設定老師密碼：請到 Apps Script 把 TEACHER_PASSWORD 改成你的密碼，再重新部署。' : '雲端程式需要更新到最新版。'}</p><div class="row center"><button class="btn" id="ntRe">重新輸入密碼</button></div>`); $('#ntRe').onclick = () => { try { sessionStorage.removeItem('mfv-tkey'); } catch (e) {} nmTeacher(); }; return; }
  NM.tlist = j.list || []; NM.tcfg = j.cfg || { units: {}, assign: {}, hw: [], badge: { rare: 80, epic: 95, adv: 80, leg: 85 } }; ['units', 'assign'].forEach(x => { if (!NM.tcfg[x] || Array.isArray(NM.tcfg[x])) NM.tcfg[x] = {}; }); if (!Array.isArray(NM.tcfg.hw)) NM.tcfg.hw = [];
  if (!NM_UNITS.length) { nmBuildMaps(); }
  nmTRender(msg);
}
async function nmTSave(msg, tab) { const j = await gasSend({ action: 'tnmcfg', k: nmTK(), cfg: NM.tcfg }); if (j && j.ok) { NM.tcfg = j.cfg; NM.cfg = Object.assign({}, nmCfg(), { units: j.cfg.units, hw: j.cfg.hw, badge: j.cfg.badge }); try { localStorage.setItem('mfv-nm-cfg', JSON.stringify(NM.cfg)); } catch (e) {} NM.workN = null; nmBuildMaps(); nmTRender(msg || '✅ 已儲存（雲端硬碟 教材/非數/curriculum-index.json 和各年級 curriculum.json）'); } else toast('⚠️ 儲存失敗：' + (j ? j.err : '連不上雲端')); }
function nmTRender(msg) {
  const T = NM.ttab, C = NM.tcfg, head = `<div class="nmteach"><h2>👩‍🏫 非數教材管理</h2><div class="tabs nmtabs">${NM_TTABS.map(([k, n]) => `<button class="tab ${T === k ? 'on' : ''}" data-tt="${k}">${n}</button>`).join('')}</div>${msg ? `<div class="ckmsg">${msg}</div>` : ''}`;
  const foot = `<div class="row center"><button class="btn sm" id="ntOut">登出老師</button></div></div>`;
  let body = '';
  if (T === 'mat') body = `<div class="row center"><label class="btn main">📂 匯入教材（JSON／Word／PDF／圖片／文字）<input type="file" id="ntFile" accept=".json,.docx,.pdf,.txt,image/*" multiple hidden></label><button class="btn" id="ntPaste">📋 貼上文字</button></div>
    <p class="mnote small">教材要先預覽、通過完整度檢查，按「確認並發布」學生才看得到。原始檔案存到雲端硬碟「教材/非數/○年級/原始教材」，圖片存到「圖片素材」。掃描的 PDF、照片沒有文字，匯入後會變成「待補」題目，請在預覽時補上題目和答案。</p>
    <div class="tbl"><table><tr><th>教材</th><th>年級／冊</th><th>單元</th><th>待補</th><th>狀態</th><th></th></tr>${NM.tlist.map(m => `<tr><td>${nmEsc(m.title)}</td><td>${NM_GZH[m.grade] || ''}${m.vol ? '・' + nmEsc(m.vol) : ''}</td><td>${m.units}</td><td>${m.issues || 0}</td><td>${m.status === 'published' ? '✅ 已發布' : '📝 草稿'}</td><td><button class="btn sm" data-te="${nmEsc(m.id)}">預覽／編輯</button></td></tr>`).join('') || '<tr><td colspan="6">還沒有匯入的教材（內建：博幼一年級非數單元）</td></tr>'}</table></div>`;
  else if (T === 'unit') body = `<p class="mnote">每個單元可以隱藏、調整順序（數字小的在前）、開關七種任務、指定趣味遊戲和智慧解謎的引擎（引擎還在製作中，指定後會顯示「製作中」）。隱藏的單元不算在年級傳奇的條件裡。</p>
    <div class="tbl"><table class="nmut2"><tr><th>年級</th><th>單元</th><th>隱藏</th><th>順序</th>${NM_TASKS.map(t => `<th title="${t[3]}">${t[1]}<br><small>${t[2]}</small></th>`).join('')}<th>趣味遊戲</th><th>智慧解謎</th></tr>${NM_UNITS.slice().sort((a, b) => a.g - b.g || a.order - b.order).map(U => { const c = C.units[U.key] || {}, tk = c.tasks || {}, sel = (k, v) => `<select data-uk="${nmEsc(U.key)}" data-uf="${k}"><option value="">（未指定）</option>${NM_GAMES.map(([id, n]) => `<option value="${id}" ${v === id ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
      return `<tr><td>${NM_GZH[U.g]}</td><td>${nmEsc((U.no ? U.no + ' ' : '') + U.title)}<br><small>${nmEsc(U.src || '')}</small></td><td><input type="checkbox" data-uk="${nmEsc(U.key)}" data-uf="hide" ${c.hide ? 'checked' : ''}></td><td><input type="number" style="width:52px" data-uk="${nmEsc(U.key)}" data-uf="order" value="${c.order == null ? '' : c.order}" placeholder="${U.idx}"></td>${NM_TASKS.map(t => `<td><input type="checkbox" data-uk="${nmEsc(U.key)}" data-ut="${t[0]}" ${tk[t[0]] === false ? '' : 'checked'}></td>`).join('')}<td>${sel('game', c.game)}</td><td>${sel('puzzle', c.puzzle)}</td></tr>`; }).join('')}</table></div><div class="row center"><button class="btn main" id="ntUSave">💾 儲存單元設定</button></div>`;
  else if (T === 'stu') body = `<p class="mnote">勾選學生可以進入的年級探索區；都不勾就是全部年級都可以進。學生清單來自雲端排行榜（全部有同步過的玩家）。</p><div id="ntStu"><p class="center">讀取學生清單…</p></div><div class="row center"><button class="btn main" id="ntSSave">💾 儲存學生指派</button></div>`;
  else if (T === 'hw') body = `<p class="mnote">指定單元和完成期限，學生會在探索島大廳和年級大廳看到「老師指定作業」，公告欄也會出現「指定作業」。數學單元也可以指定，學生會在公告牌（森林冒險任務公會）的任務卡上看到「📌 老師指定」。</p>
    <div class="tbl"><table><tr><th>年級</th><th>單元</th><th>期限</th><th>說明</th><th></th></tr>${C.hw.map((h, i) => { const U = NM_UNITS.find(x => x.key === h.unit); return `<tr><td>${NM_GZH[h.g]}</td><td>${nmEsc(U ? U.title : h.title || h.unit)}</td><td>${nmEsc(h.due || '—')}</td><td>${nmEsc(h.note || '')}</td><td><button class="btn sm" data-hwdel="${i}">刪除</button></td></tr>`; }).join('') || '<tr><td colspan="5">還沒有作業</td></tr>'}</table></div>
    <div class="nmform"><label>年級 <select id="hwG">${[1, 2, 3, 4, 5, 6].map(g => `<option value="${g}">${NM_GZH[g]}</option>`).join('')}</select></label><label>單元 <select id="hwU"></select></label><label>期限 <input type="date" id="hwD"></label><label>說明 <input id="hwN" maxlength="60" placeholder="例如：完成基礎冒險和單元認證"></label></div><div class="row center"><button class="btn main" id="hwAdd">➕ 新增作業</button></div>`;
  else if (T === 'badge') body = `<p class="mnote">單元徽章的門檻（百分比）。改了之後，學生下次打開探索島就會用新的門檻（已經拿到的徽章不會降級）。</p><div class="nmform">${[['rare', '稀有：首次作答（或單元認證）正確率'], ['epic', '史詩：首次作答（或單元認證）正確率'], ['adv', '史詩：進階冒險（單元挑戰）'], ['leg', '傳奇：年級終極挑戰']].map(([k, n]) => `<label>${n} <input type="number" min="1" max="100" id="bd_${k}" value="${C.badge[k]}">%</label>`).join('')}</div>
    <p class="mnote">每種稀有度的獎勵（葉子、探索水晶、經驗）和徽章能力、系列收集的規則見「徽章博物館」說明。</p><div class="row center"><button class="btn main" id="ntBSave">💾 儲存徽章設定</button></div>`;
  else if (T === 'ann') body = `<p class="mnote">公告會顯示在奇想探險島大廳。</p><div class="nmform"><label>分類 <select id="anC"><option value="nm">📢 非數教材更新</option><option value="nmhw">📌 指定作業</option><option value="nmev">🎉 探索活動</option></select></label><label>內容 <input id="anT" maxlength="60" placeholder="公告內容"></label></div><div class="row center"><button class="btn main" id="anGo">📢 發布公告</button></div>`;
  else if (T === 'stat') body = `<div class="row center"><button class="btn main" id="ntRep">📊 打開學生學習狀況表</button></div><p class="mnote">依學生和單元查看首次作答正確率、單元認證、進階冒險和徽章；作答時間、錯題在學生自己的「學習紀錄」裡。</p>`;
  else if (T === 'fmt') body = nmFmtHtml();
  modal(head + body + foot, 'wide');
  document.querySelectorAll('[data-tt]').forEach(b => b.onclick = () => { NM.ttab = b.dataset.tt; nmTRender(); });
  $('#ntOut').onclick = () => { try { sessionStorage.removeItem('mfv-tkey'); } catch (e) {} closeModal(); };
  const on = (id, fn) => { const e = $('#' + id); if (e) e.onclick = fn; };
  if ($('#ntFile')) $('#ntFile').onchange = e => { const F = [...e.target.files]; if (!F.length) return; if (F.every(f => /^image\//.test(f.type))) nmImportImages(F); else nmImportFile(F[0]); };
  on('ntPaste', () => nmImportText()); on('ntRep', () => nmReport());
  document.querySelectorAll('[data-te]').forEach(b => b.onclick = async () => { const r = await gasSend({ action: 'tnmget', k: nmTK(), id: b.dataset.te }); if (r && r.ok) nmEditor(r.mat); else toast('讀取失敗'); });
  on('ntUSave', () => { const U = {}; NM_UNITS.forEach(x => { U[x.key] = Object.assign({ g: x.g, tasks: {} }, C.units[x.key] || {}, { g: x.g }); U[x.key].tasks = {}; });
    document.querySelectorAll('[data-uf]').forEach(el => { const u = U[el.dataset.uk]; if (!u) return; const f = el.dataset.uf; u[f] = f === 'hide' ? el.checked : f === 'order' ? (el.value === '' ? null : +el.value) : el.value; });
    document.querySelectorAll('[data-ut]').forEach(el => { const u = U[el.dataset.uk]; if (u && !el.checked) u.tasks[el.dataset.ut] = false; });
    NM.tcfg.units = U; nmTSave('✅ 單元設定已儲存'); });
  if (T === 'stu') gasSend({ action: 'tnmplayers', k: nmTK() }).then(r => { const el = $('#ntStu'); if (!el) return; if (!r || !r.ok) { el.innerHTML = '<p>讀不到學生清單（雲端程式需要更新到最新版）。</p>'; return; }
    el.innerHTML = `<div class="tbl"><table><tr><th>學生</th><th>數學年級</th>${[1, 2, 3, 4, 5, 6].map(g => `<th>${NM_GZH[g]}</th>`).join('')}</tr>${r.rows.map(p => `<tr><td>${nmEsc(p.n)}</td><td>${p.g || '—'}</td>${[1, 2, 3, 4, 5, 6].map(g => `<td><input type="checkbox" data-su="${nmEsc(p.u)}" data-sg="${g}" ${(C.assign[p.u] || []).includes(g) ? 'checked' : ''}></td>`).join('')}</tr>`).join('') || '<tr><td colspan="8">還沒有同步過的玩家</td></tr>'}</table></div>`; });
  on('ntSSave', () => { const A = {}; document.querySelectorAll('[data-su]').forEach(el => { if (el.checked) (A[el.dataset.su] = A[el.dataset.su] || []).push(+el.dataset.sg); }); NM.tcfg.assign = A; nmTSave('✅ 學生指派已儲存'); });
  if (T === 'hw') { const fill = () => { const g = +$('#hwG').value; const mu = typeof qbUnits === 'function' ? qbUnits('math', g).filter(U => U.k !== '★') : []; $('#hwU').innerHTML = (NM_UNITS.filter(U => U.g === g).length ? `<optgroup label="🧭 非數探索">${NM_UNITS.filter(U => U.g === g).map(U => `<option value="${nmEsc(U.key)}">${nmEsc((U.no ? U.no + ' ' : '') + U.title)}</option>`).join('')}</optgroup>` : '') + (mu.length ? `<optgroup label="⚔️ 數學冒險（公告牌）">${mu.map(U => `<option value="M:${U.k}">數學 ${U.k} ${nmEsc(qbUnitName(U))}</option>`).join('')}</optgroup>` : '') || '<option value="">（這個年級還沒有教材）</option>'; }; $('#hwG').onchange = fill; fill(); }
  on('hwAdd', async () => { const g = +$('#hwG').value, u = $('#hwU').value; if (!u) { toast('這個年級還沒有單元'); return; } const U = NM_UNITS.find(x => x.key === u);
    NM.tcfg.hw.push({ id: Date.now().toString(36), g, unit: u, title: U ? U.title : (($('#hwU').selectedOptions || [])[0] || {}).textContent || u, due: $('#hwD').value, note: $('#hwN').value.trim() });
    await gasSend({ action: 'tnmann', k: nmTK(), cat: 'nmhw', title: `${NM_GZH[g]}作業：${U ? U.title : ''}${$('#hwD').value ? '（期限 ' + $('#hwD').value + '）' : ''}` }); nmTSave('✅ 作業已新增，也發了公告'); });
  document.querySelectorAll('[data-hwdel]').forEach(b => b.onclick = () => { NM.tcfg.hw.splice(+b.dataset.hwdel, 1); nmTSave('已刪除作業'); });
  on('ntBSave', () => { ['rare', 'epic', 'adv', 'leg'].forEach(k => NM.tcfg.badge[k] = Math.max(1, Math.min(100, +$('#bd_' + k).value || NM.tcfg.badge[k]))); nmTSave('✅ 徽章門檻已儲存'); });
  on('anGo', async () => { const t = $('#anT').value.trim(); if (!t) { toast('先寫公告內容'); return; } const r = await gasSend({ action: 'tnmann', k: nmTK(), cat: $('#anC').value, title: t }); if (r && r.ok) { NM.idxT = 0; nmTRender('✅ 公告已發布'); } else toast('發布失敗'); });
  on('fmtDl', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(NM_FMT_SAMPLE, null, 2)], { type: 'application/json' })); a.download = '非數教材_標準格式範例.json'; a.click(); });
}
/* 圖片教材（掃描頁、照片）：存到雲端，每張圖變成一題「待補」，老師在預覽時補上題目和答案 */
async function nmImportImages(F) {
  const meta = await nmMetaAsk(F[0].name.replace(/\.\w+$/, '')); if (!meta) return; modal('<p class="center">上傳圖片中…</p>');
  const items = []; for (const [i, f] of F.entries()) { const d = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsDataURL(f); }); const j = await gasSend({ action: 'tnmimg', k: nmTK(), g: meta.grade, data: d, name: f.name }); items.push({ id: 'q' + (i + 1), no: String(i + 1), type: 'text', text: '', img: j && j.ok ? 'drive:' + j.id : '', answer: '', level: 'base' }); }
  nmEditor({ id: 'nm' + Date.now().toString(36), title: meta.title, grade: meta.grade, vol: meta.vol, status: 'draft', groups: {}, units: [{ id: 'u1', no: '1', title: meta.title, chapters: [{ id: 'c1', title: '', items }] }] });
}
/* 標準匯入格式 */
const NM_FMT_SAMPLE = { title: '觀察與推理', grade: 2, vol: '上', order: 1, units: [{ id: 'u1', no: '2-1', title: '找不同', intro: '觀察兩張圖，一樣一樣比較顏色、形狀、數量。', chapters: [{ id: 'c1', title: '基礎題', items: [
  { id: 'q1', no: '1', type: 'choice', text: '哪一個和其他的不一樣？', options: [{ k: 'A', t: '蘋果' }, { k: 'B', t: '香蕉' }, { k: 'C', t: '汽車' }], answer: 'C', explain: '汽車不是水果。', level: 'base' },
  { id: 'q2', no: '2', type: 'tf', text: '太陽從東邊升起。', answer: 'O' }, { id: 'q3', no: '3', type: 'text', text: '一週有幾天？', answer: '7|七', tnote: '老師版說明，學生看不到' },
  { id: 'q4', no: '4', type: 'multi', text: '選出所有的動物。', options: [{ k: 'A', t: '貓' }, { k: 'B', t: '車' }, { k: 'C', t: '狗' }], answer: 'A,C' },
  { id: 'q5', no: '5', type: 'order', text: '由小到大排。', options: [{ k: 'a', t: '5' }, { k: 'b', t: '1' }, { k: 'c', t: '3' }], answer: 'b,c,a' },
  { id: 'q6', no: '6', type: 'match', text: '配對。', pairs: { left: ['🐱', '🐶'], right: ['狗', '貓'] }, answer: '1,0' },
  { id: 'q7', no: '7', type: 'choice', text: '進階題放在進階冒險', options: [{ k: 'A', t: '…' }, { k: 'B', t: '…' }], answer: 'B', level: 'adv' }] }] }] };
function nmFmtHtml() {
  return `<div class="nmfmt"><p>非數教材可以用 <b>JSON</b>（最完整）、<b>Word／PDF 文字檔</b>、<b>圖片</b> 或 <b>貼上文字</b> 匯入。匯入後一律是草稿，預覽、補齊「待補」題目，按「確認並發布」學生才看得到。</p>
    <h3>JSON 欄位</h3><ul><li>教材：<code>title</code> 名稱、<code>grade</code> 年級（1～6）、<code>vol</code> 冊別、<code>order</code> 排序、<code>units</code> 單元。</li>
    <li>單元：<code>id</code>（永久編號，之後不要改）、<code>no</code> 單元編號、<code>title</code>、<code>intro</code>（知識探索的講義文字）、<code>chapters</code> 章節。</li>
    <li>題目：<code>id</code>（永久編號）、<code>no</code> 原卷題號、<code>type</code>（choice 選擇、tf 是非、multi 多選、order 排序、match 配對、text 填答、manual 老師批改）、<code>text</code> 題目、<code>options</code> 選項、<code>pairs</code> 配對、<code>answer</code> 答案（多個可接受的答案用 | 分隔）、<code>explain</code> 解說、<code>tnote</code> 老師版說明、<code>level</code>（base 基礎、adv 進階）、<code>img</code> 圖片、<code>group</code> 題組。</li></ul>
    <h3>Word／PDF／文字</h3><pre>第一單元 找不同
1. 哪一個和其他的不一樣？
(A) 蘋果 (B) 香蕉 (C) 汽車
答案：C
2. 一週有幾天？
答案：7</pre>
    <h3>存放位置</h3><p>雲端硬碟「數學小森村／教材／非數／○年級」：原始教材、教師版、圖片素材、檢測卷、單元題庫、curriculum.json；全部年級的總表是「非數／curriculum-index.json」。學生拿到的是學生版（只有答案雜湊，沒有答案和老師說明）。</p>
    <div class="row center"><button class="btn main" id="fmtDl">⬇ 下載 JSON 範例</button></div></div>`;
}
/* 文字教材 → 單元／題目（沿用正式檢測區的題目解析） */
function nmFromText(text, meta) {
  const lines = String(text || '').replace(/\r/g, '').split('\n'), units = []; let cur = null;
  const uRe = /^\s*(?:第\s*([一二三四五六七八九十百\d]+)\s*單元|單元\s*([一二三四五六七八九十百\d]+))\s*[:：、.．]?\s*(.*)$/;
  lines.forEach(l => { const m = l.match(uRe); if (m) { cur = { id: 'u' + (units.length + 1), no: m[1] || m[2], title: (m[3] || '').trim() || `第${m[1] || m[2]}單元`, lines: [] }; units.push(cur); } else { if (!cur) { cur = { id: 'u1', no: '1', title: meta.title || '單元一', lines: [] }; units.push(cur); } cur.lines.push(l); } });
  return Object.assign({ id: 'nm' + Date.now().toString(36), title: meta.title || '非數教材', grade: meta.grade || 1, vol: meta.vol || '', status: 'draft', groups: {} }, {
    units: units.map(u => ({ id: u.id, no: u.no, title: u.title, chapters: [{ id: 'c1', title: '', items: fmParse(u.lines.join('\n')).map((it, i) => ({ id: 'q' + (i + 1), no: it.no, type: it.type === 'num' ? 'text' : it.type, text: it.text, options: it.options || [], answer: it.type === 'choice' || it.type === 'multi' ? it.answer : String(it.answer || ''), level: /進階|挑戰/.test(it.text) ? 'adv' : 'base' })) }] })) });
}
async function nmImportFile(f) {
  const name = f.name || '', meta = await nmMetaAsk(name.replace(/\.\w+$/, '')); if (!meta) return;
  try {
    let mat;
    if (/\.json$/i.test(name)) { mat = JSON.parse(await f.text()); if (!mat || !Array.isArray(mat.units)) throw new Error('JSON 裡找不到 units（單元）'); mat = Object.assign({ id: 'nm' + Date.now().toString(36), groups: {} }, mat, { title: mat.title || meta.title, grade: +mat.grade || meta.grade, vol: mat.vol || meta.vol, status: 'draft' }); }
    else { await loadMod('exam-formal'); const text = /\.docx$/i.test(name) ? await fmDocxText(f) : /\.pdf$/i.test(name) ? await fmPdfText(f) : await f.text(); if (!text.trim()) throw new Error('讀不到文字（掃描的 PDF 沒有文字層，請改用 Word 或貼上文字）'); mat = nmFromText(text, meta); }
    const b64 = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsDataURL(f); });
    if (b64.length < 20e6) { const up = await gasSend({ action: 'tnmfile', k: nmTK(), g: meta.grade, name, data: b64 }); if (up && up.ok) mat.src = { name, id: up.id }; }
    nmEditor(mat);
  } catch (e) { toast('⚠️ ' + (e.message || e)); }
}
function nmImportText() {
  modal(`<h2>📋 貼上教材文字</h2><textarea id="ntText" rows="14" style="width:100%" placeholder="第一單元 觀察力&#10;1. 題目……&#10;(A) …… (B) …… (C) ……&#10;答案：B"></textarea><div class="row center"><button class="btn main" id="ntTGo">下一步</button></div>`, 'wide');
  $('#ntTGo').onclick = async () => { const t = $('#ntText').value; const meta = await nmMetaAsk(''); if (!meta) return; await loadMod('exam-formal'); nmEditor(nmFromText(t, meta)); };
}
function nmMetaAsk(title) {
  return new Promise(ok => { modal(`<h2>📘 教材資料</h2><div class="nmform"><label>教材名稱 <input id="nmT" value="${nmEsc(title)}"></label><label>年級 <select id="nmG">${[1, 2, 3, 4, 5, 6].map(g => `<option value="${g}">${NM_GZH[g]}</option>`).join('')}</select></label><label>冊別 <input id="nmV" placeholder="例如：上、下、第一冊"></label></div><div class="row center"><button class="btn main" id="nmMOk">確定</button><button class="btn" id="nmMX">取消</button></div>`);
    $('#nmMOk').onclick = () => ok({ title: $('#nmT').value.trim() || '非數教材', grade: +$('#nmG').value, vol: $('#nmV').value.trim() }); $('#nmMX').onclick = () => { closeModal(); ok(null); }; });
}
/* 預覽與編輯：完整度檢查、加圖片、設定進階題、發布 */
function nmEditor(mat) {
  NM.ed = mat; const issues = []; let total = 0;
  (mat.units || []).forEach(u => (u.chapters || [{ items: u.items || [] }]).forEach(c => (c.items || []).forEach(it => { total++; const L = nmIssues(it, mat); if (L.length) issues.push({ u: u.title, no: it.no || it.id, L }); })));
  const blocking = issues.filter(x => x.L.some(y => !/^需要老師批改/.test(y)));
  modal(`<div class="nmteach"><h2>📘 ${nmEsc(mat.title)} <small>${NM_GZH[mat.grade] || ''}${mat.vol ? '・' + nmEsc(mat.vol) + '冊' : ''}・${mat.status === 'published' ? '已發布' : '草稿'}</small></h2>
    <div class="nmchk ${blocking.length ? 'bad' : 'ok'}">完整度檢查：共 ${(mat.units || []).length} 個單元、${total} 題，${blocking.length ? `<b>${blocking.length}</b> 題待補（發布後這些題目不會出現在學生端）` : '全部題目都有題目、答案與作答條件'}${issues.length - blocking.length ? `，${issues.length - blocking.length} 題需要老師批改` : ''}</div>
    ${blocking.length ? `<details><summary>查看待補題目</summary><ul>${blocking.slice(0, 200).map(x => `<li>${nmEsc(x.u)} 第 ${nmEsc(x.no)} 題：${x.L.join('、')}</li>`).join('')}</ul></details>` : ''}
    <div class="nmedl">${(mat.units || []).map((u, ui) => `<details ${ui === 0 ? 'open' : ''}><summary><b>${nmEsc(u.no ? u.no + ' ' : '')}${nmEsc(u.title)}</b>（${(u.chapters || []).reduce((n, c) => n + (c.items || []).length, 0)} 題）</summary>${(u.chapters || []).map((c, ci) => (c.items || []).map((it, ii) => { const L = nmIssues(it, mat);
      return `<div class="nmedi ${L.some(y => !/^需要老師批改/.test(y)) ? 'bad' : ''}"><b>${nmEsc(it.no || ii + 1)}.</b> ${nmEsc(String(it.text || '').slice(0, 120))}${it.options && it.options.length ? `<small>　選項：${it.options.map(o => nmEsc(o.k)).join('、')}</small>` : ''}<small>　答案：${nmEsc(it.answer || (it.ah ? '（已設定）' : '－'))}　${it.level === 'adv' ? '⚔️進階' : '基礎'}　${it.img ? '🖼️' : ''}</small>${L.length ? `<small class="bad">　⚠️ ${L.join('、')}</small>` : ''}
        <span class="nmeda"><button class="btn sm" data-et="${ui}_${ci}_${ii}">✏️ 題目</button><button class="btn sm" data-ea="${ui}_${ci}_${ii}">✏️ 答案</button><button class="btn sm" data-el="${ui}_${ci}_${ii}">${it.level === 'adv' ? '改成基礎' : '設為進階'}</button><label class="btn sm">🖼️<input type="file" accept="image/*" data-ei="${ui}_${ci}_${ii}" hidden></label></span></div>`; }).join('')).join('')}</details>`).join('')}</div>
    <div class="row center"><button class="btn" id="neSave">💾 存成草稿</button><button class="btn main" id="nePub">🚀 確認並發布</button>${mat.status === 'published' ? '<button class="btn" id="neUnpub">停止發布</button>' : ''}<button class="btn" id="neMap">📑 教材與互動對應表</button><button class="btn sm" id="neDel">刪除</button><button class="btn sm" id="neBack">⬅ 返回</button></div></div>`, 'wide');
  const at = s => { const [u, c, i] = s.split('_').map(Number); return mat.units[u].chapters[c].items[i]; };
  document.querySelectorAll('[data-et]').forEach(b => b.onclick = () => { const it = at(b.dataset.et), v = prompt('輸入題目文字', it.text || ''); if (v != null) { it.text = v.trim(); nmEditor(mat); } });
  document.querySelectorAll('[data-ea]').forEach(b => b.onclick = () => { const it = at(b.dataset.ea), v = prompt('輸入正確答案（多個可接受的答案用 | 分隔；選擇題填選項代號）', it.answer || ''); if (v != null) { it.answer = v.trim(); delete it.ah; nmEditor(mat); } });
  document.querySelectorAll('[data-el]').forEach(b => b.onclick = () => { const it = at(b.dataset.el); it.level = it.level === 'adv' ? 'base' : 'adv'; nmEditor(mat); });
  document.querySelectorAll('[data-ei]').forEach(inp => inp.onchange = async () => { const f = inp.files[0]; if (!f) return; const d = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsDataURL(f); }); const j = await gasSend({ action: 'tnmimg', k: nmTK(), g: mat.grade, data: d, name: f.name }); if (j && j.ok) { at(inp.dataset.ei).img = 'drive:' + j.id; nmEditor(mat); } else toast('圖片上傳失敗'); });
  const put = async status => { const j = await gasSend({ action: 'tnmput', k: nmTK(), mat: Object.assign({}, mat, { status }) }); if (j && j.ok) { NM.idxT = 0; mat.status = status; nmTeacher(status === 'published' ? `✅ 已發布「${nmEsc(mat.title)}」（${j.ok_items} 題可作答，${j.todo} 題待補）` : '💾 已存成草稿'); } else toast('⚠️ 儲存失敗：' + (j ? j.err : '連不上雲端')); };
  $('#neSave').onclick = () => put('draft'); $('#nePub').onclick = () => put('published'); if ($('#neUnpub')) $('#neUnpub').onclick = () => put('draft');
  $('#neDel').onclick = async () => { if (!confirm('確定刪除這份教材？（學生的學習紀錄會保留）')) return; const j = await gasSend({ action: 'tnmdel', k: nmTK(), id: mat.id }); nmTeacher(j && j.ok ? '已刪除' : '刪除失敗'); };
  $('#neBack').onclick = () => nmTeacher(null, 'mat');
  $('#neMap').onclick = () => { const play = t => ({ choice: '選擇（點選）', multi: '多選', tf: '是非', order: '排序（依序點選）', match: '配對連線', text: '填答', manual: '保留原始作答方式（老師批改）' }[t] || '填答');
    const rows = [['單元', '題號', '題型', '互動玩法', '完整度']]; (mat.units || []).forEach(u => (u.chapters || []).forEach(c => (c.items || []).forEach(it => rows.push([u.title, it.no || it.id, it.type, play(it.type), nmIssues(it, mat).join('、') || '完整']))));
    const csv = '﻿' + rows.map(r => r.map(x => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\n'), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = `${mat.title}_教材與互動對應表.csv`; a.click(); };
}
async function nmReport() {
  const j = await gasSend({ action: 'tnmrep', k: nmTK() });
  if (!j || !j.ok) { toast('讀取失敗'); return; }
  await nmAllMats(); const units = nmUnits();
  modal(`<div class="nmteach"><h2>📊 非數學習狀況</h2><p class="mnote">依學生和單元查看：首次正確率／重新認證／進階挑戰／徽章。</p><div class="tbl"><table><tr><th>學生</th>${units.map(U => `<th>${nmEsc(U.u.title)}<br><small>${NM_GZH[U.g] || ''}</small></th>`).join('')}</tr>${j.rows.map(r => `<tr><td>${nmEsc(r.n)}</td>${units.map(U => { const x = (r.nmd || {})[U.bid]; return `<td>${x ? `${x.acc == null ? '－' : x.acc + '%'}${x.rc != null ? `／認證 ${x.rc}%` : ''}${x.adv ? `／挑戰 ${x.adv}%` : ''}<br><b>${NM_TIER[x.tier || 0] || ''}</b>` : '－'}</td>`; }).join('')}</tr>`).join('')}</table></div><div class="row center"><button class="btn" id="nrBack">⬅ 返回</button></div></div>`, 'wide');
  $('#nrBack').onclick = () => nmTeacher();
}
