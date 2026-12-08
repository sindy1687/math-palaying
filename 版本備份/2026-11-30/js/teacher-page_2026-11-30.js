'use strict';
/* teacher.html 的環境 shim：提供 js/teacher.js 需要的全域，讓同一份老師專區程式不用整個遊戲也能跑 */
const $ = s => document.querySelector(s);
let toastT;
function modal(html, cls = '') { $('#mbox').className = 'mbox ' + cls; $('#mbox').innerHTML = `<button class="x" id="mx">×</button>${html}`; $('#modal').classList.remove('hidden'); $('#mx').onclick = closeModal; }
function closeModal() { $('#modal').classList.add('hidden'); }
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2200); }
function sfx() {}
const ST = { avatar: 'teacher' };   /* 讓 tBack 走 closeModal → 關掉回到本頁 */
function lbLogin() { closeModal(); }
/* 等級公式（和 main.js 一致） */
const LV_MAX = 20, lvStep = n => n < 5 ? 60 : n < 10 ? 90 : n < 15 ? 120 : 150;
const LV_T = (() => { const t = [0, 0]; for (let n = 1; n < LV_MAX; n++) t[n + 1] = t[n] + lvStep(n); return t; })();
const advLv = xp => { let n = 1; while (n < LV_MAX && LV_T[n + 1] <= (xp || 0)) n++; return n; };
/* 名稱表（data/level-names.js，由 tools/_dump_names.js 產生） */
const LVN = window.MF_LVNAMES || { areas: {}, banks: {}, md: {}, z: [] };
const AREAS = Object.fromEntries(Object.entries(LVN.areas).map(([k, n]) => [k, { name: n }]));
const BANK_BY = Object.fromEntries(Object.entries(LVN.banks).map(([k, n]) => [k, { title: n }]));
const MCAT = Object.fromEntries(Object.entries(LVN.md).map(([k, n]) => [k, { name: n }]));
const ZCAT = (LVN.z || []).map(n => ({ name: n }));
/* 啟動（等 teacher.js 載入後）：有登入 token 直接進總表，沒有就開登入表單 */
window.addEventListener('load', () => { if (!$('#tpOpen')) return; $('#tpOpen').onclick = () => teacherZone(); teacherZone(); });
