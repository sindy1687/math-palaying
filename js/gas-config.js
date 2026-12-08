'use strict';
/* GAS 後端設定＋傳送函式：遊戲（index.html→main.js）與老師專區頁（teacher.html）共用 */
const GAS_DEFAULT = 'https://script.google.com/macros/s/AKfycbx5YGw52RWlCxy9D_ulkjNUWeClQbbEQnLGK8_7M0hDh9mC6nUn9QjcUu4emHDeBhsI3g/exec';   /* 老師的網頁應用程式網址可以直接寫在這裡 */
const GAS_OLD = ['https://script.google.com/macros/s/AKfycbyI9eeCHdsoMDsPAuJb4eirTkU-e-DnKj1SfEIgXq0N5crZl73m4gslG7XHWnT-gsS3/exec'];
try { if (GAS_OLD.includes(localStorage.getItem('mfv-gas'))) localStorage.removeItem('mfv-gas'); } catch (e) {}
const gasUrl = () => { try { return localStorage.getItem('mfv-gas') || GAS_DEFAULT; } catch (e) { return GAS_DEFAULT; } };
const lbRnd = n => { const a = new Uint32Array(n); (window.crypto || window.msCrypto).getRandomValues(a); return Array.from(a, x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join(''); };
/* JSONP 備用傳送（POST 被擋時用 GET+script 標籤） */
function gasJsonp(url, ms = 9000) {
  return new Promise((res, rej) => { const cb = '__gas' + Date.now().toString(36) + Math.floor(Math.random() * 1e4), s = document.createElement('script'); let done = false;
    const end = (ok, v) => { if (done) return; done = true; try { delete window[cb]; } catch (e) { window[cb] = undefined; } s.remove(); ok ? res(v) : rej(v); };
    window[cb] = d => end(true, d); s.onerror = () => end(false, 'script'); setTimeout(() => end(false, 'timeout'), ms);
    s.src = url + (url.includes('?') ? '&' : '?') + 'callback=' + cb + '&_=' + Date.now(); document.head.appendChild(s); });
}
async function gasSend(d) {
  const url = gasUrl(); if (!url) return null;
  try { const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(d) }); const j = await r.json(); if (j && typeof j === 'object') return j; } catch (e) {}
  const raw = JSON.stringify(d), qs = encodeURIComponent(raw);
  if (qs.length > 7000) return gasSendParts(url, raw);   /* 一般上傳被擋住、資料又太大：切成小段，用網址分批送 */
  try { const j = await gasJsonp(url + '?action=' + d.action + '&p=' + qs); if (j && typeof j === 'object') return j; } catch (e) {}
  return null;
}
async function gasSendParts(url, raw) {
  const parts = []; let cur = '', len = 0;
  for (const ch of raw) { const L = encodeURIComponent(ch).length; if (len + L > 5500) { parts.push(cur); cur = ''; len = 0; } cur += ch; len += L; }
  if (cur) parts.push(cur); if (parts.length > 400) return null;
  const id = lbRnd(12), n = parts.length;
  for (let i = 0; i < n; i++) {
    let j = null;
    for (let t = 0; t < 3 && !j; t++) { try { j = await gasJsonp(`${url}?action=part&id=${id}&i=${i}&n=${n}&p=${encodeURIComponent(parts[i])}`, i === n - 1 ? 90000 : 15000); } catch (e) { j = null; } }
    if (!j) return null; if (i === n - 1) return j; if (!j.ok) return j;
  }
  return null;
}
