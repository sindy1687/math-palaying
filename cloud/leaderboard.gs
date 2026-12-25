/**
 * 數學小森村・雲端存檔與排行榜（Google Apps Script）第 7 版：Google 雲端硬碟 JSON 存檔
 *
 * 玩家資料、排行榜、帳號、同步紀錄全部存在 Google 雲端硬碟的 JSON 檔，不再使用 Google 試算表。
 *
 * 雲端硬碟資料夾（ROOT_FOLDER_ID）裡會自動建立：
 *   Players/
 *     暱稱_玩家ID/                 ← 每位玩家一個資料夾（改名時資料夾名稱跟著改，玩家ID和資料夾ID不變）
 *       save/
 *         save.json               ← 完整遊戲存檔（每次更新同一個檔案）
 *         backups/                ← 2026-11-25_083000.json（版本備份保留 10 份）、2026-11-25_daily.json（每日備份保留 30 天）、
 *                                    2026-11-25_083000_before-import.json 等（匯入／還原／搬家前的備份）
 *   System/
 *     players.json                ← 玩家索引（玩家ID → 資料夾ID、save 資料夾ID、save.json 檔案ID、暱稱、登入碼）
 *     leaderboard.json            ← 排行榜（只有公開的遊戲數字）
 *     accounts.json               ← 登入帳號（密碼只存加鹽雜湊）
 *     announcements.json          ← 公告
 *     sync_logs.json              ← 同步紀錄（最近 2000 筆）
 *     teachers.json               ← 老師專區帳號（密碼只存加鹽雜湊）與登入 token；管理員＝帳號 admin＋TEACHER_PASSWORD
 *     settings.json               ← 系統設定
 *
 * ★ 部署（第一次或從舊版更新）：
 * 1. 把這整份程式碼貼上取代原本內容，按「儲存」。
 * 2. 上方選函式「初始化雲端資料夾」→「執行」，照畫面允許 Google 雲端硬碟權限。
 * 3. 從舊版（試算表）更新的話：再選「遷移試算表到雲端硬碟」→「執行」。舊試算表會先備份，資料不會刪除；
 *    玩家多的時候如果執行時間到了還沒做完，再按一次「執行」會從中斷的地方繼續。
 *    就算沒有手動遷移，舊玩家第一次連線時也會自動搬到雲端硬碟。
 * 4. 部署 → 管理部署作業 → 編輯（鉛筆）→ 版本選「新版本」→ 部署。網址不會改變，遊戲不用改設定。
 *    （全新安裝：部署 → 新增部署作業 → 網頁應用程式，執行身分「我」，存取權「所有人」。）
 *
 * 安全：雲端硬碟資料夾與檔案都不需要分享給學生，所有讀寫都由這支程式以老師的身分進行，
 *       並用每台裝置自己的金鑰（只存雜湊）確認學生只能讀寫自己的存檔。
 *
 * 學習檢測區、正式檢測成績、雲端檢測卷屬於老師的批改紀錄，仍然記在這份程式所在的試算表（PDF 與作答檔放在雲端硬碟），
 * 不影響玩家存檔。
 */

/* ★ 老師密碼：部署時換回你自己的密碼（repo 裡刻意留佔位字，避免密碼外流）★ */
const TEACHER_PASSWORD = '請改成你的密碼';
/* 《月光森林舞會》活動預覽口令：只存在伺服器端，前端程式碼不含口令。
 * 管理員（老師專區 token + admin）輸入口令 → action 'mbpreview' 比對後回傳預覽模式。 */
const MBPREV_PW_1218 = 'sindy16872000'; // 12/18 開幕版預覽
const MBPREV_PW_1225 = 'sweetlove1024'; // 12/25 聖誕節版預覽

/* ★ 雲端硬碟資料夾：玩家存檔、排行榜、正式檢測成績都放在這裡 ★ */
const ROOT_FOLDER_ID = '19infYF3BZmZylnm-qgnRkPrSp-aJ20ol';
const EXAM_FOLDER_ID = ROOT_FOLDER_ID;

/* 試算表只給老師的檢測紀錄使用（以及從舊版搬資料）。從試算表「擴充功能 → Apps Script」開的會自動使用那份試算表。 */
const SHEET_ID = '';
function ss_() {
  let ss = null;
  try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
  if (ss) return ss;
  if (SHEET_ID) return SpreadsheetApp.openById(SHEET_ID);
  const pr = PropertiesService.getScriptProperties(), id = pr.getProperty('SS_ID');
  if (id) { try { return SpreadsheetApp.openById(id); } catch (e) {} }
  ss = SpreadsheetApp.create('數學小森村・檢測紀錄'); pr.setProperty('SS_ID', ss.getId());
  try { DriveApp.getFileById(ss.getId()).moveTo(DriveApp.getFolderById(EXAM_FOLDER_ID)); } catch (e) {}
  return ss;
}
function oldSS_() { try { const ss = SpreadsheetApp.getActiveSpreadsheet(); if (ss) return ss; } catch (e) {} if (SHEET_ID) { try { return SpreadsheetApp.openById(SHEET_ID); } catch (e) {} } const id = PropertiesService.getScriptProperties().getProperty('SS_ID'); if (id) { try { return SpreadsheetApp.openById(id); } catch (e) {} } return null; }

const MAX_XP = 100000, MAX_ROWS = 5000, LV_TYPES = ['std', 'jump', 'uno', 'pz', 'coins'];
function json_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
function out_(obj, cb) { if (cb && /^[A-Za-z_$][\w$.]{0,60}$/.test(cb)) return ContentService.createTextOutput(cb + '(' + JSON.stringify(obj) + ');').setMimeType(ContentService.MimeType.JAVASCRIPT); return json_(obj); }
function lvOf_(xp) { let n = 1; while (10 * n * (n + 3) <= xp) n++; return n; }
function clean_(s, max) { return String(s == null ? '' : s).replace(/[<>"'&=+\-@\t\r\n]/g, '').trim().slice(0, max); }
function esc_(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function hash_(k, u) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(k) + '|' + String(u), Utilities.Charset.UTF_8)); }
const WK_RE = /^\d{4}-\d{2}-\d{2}$/;
function cleanSlot_(s) {
  if (!s || !WK_RE.test(String(s.wk || ''))) return null;
  const lv = {}; let n = 0;
  Object.keys(s.lv || {}).forEach(k => {
    const c = s.lv[k]; if (n >= 400 || !/^[\w:.]{1,40}$/.test(k) || !c) return;
    const m = Math.round(Number(c.m)), t = Math.round(Number(c.t));
    if (!(m >= 0 && m <= 100 && t >= 0 && t <= 100000)) return;
    lv[k] = { m: m, t: t, y: LV_TYPES.indexOf(c.y) >= 0 ? c.y : 'std', x: String(c.x || '').replace(/[<>"&]/g, '').slice(0, 30) }; n++;
  });
  const prog = Math.round(Number(s.prog)) || 0, sum = Math.round(Number(s.sum)) || 0;
  return { wk: String(s.wk), prog: Math.max(0, Math.min(5000, prog)), sum: Math.max(0, Math.min(5000, sum)), lv: lv };
}
function mergeSlot_(a, b) {
  if (!a) return b; if (!b) return a;
  const lv = JSON.parse(JSON.stringify(a.lv || {}));
  Object.keys(b.lv || {}).forEach(k => { const x = b.lv[k], y = lv[k]; if (!y || x.m > y.m || (x.m === y.m && x.t < y.t)) lv[k] = x; });
  return { prog: Math.max(a.prog || 0, b.prog || 0), sum: Math.max(a.sum || 0, b.sum || 0), lv: lv };
}
function exSheet_(name, headers) {
  const ss = ss_();
  let sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(headers); sh.setFrozenRows(1); sh.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#e4f3ff'); }
  return sh;
}

/** GET：.../exec?action=list（全村排行）、?callback=fn（JSONP）、?action=xxx&p={...}、?action=part（大資料分段上傳）、?view=board（排行榜網頁） */
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.action === 'part') return out_(part_(p), p.callback);
  let d = {}; try { d = JSON.parse(p.p || '{}'); } catch (err) {}
  if (['asg', 'save', 'tdata', 'tset', 'tdel'].indexOf(p.action) >= 0) return out_(exam_(p.action, d), p.callback);
  const r = route_(p.action, p.p ? d : p); if (r) return out_(r, p.callback);
  const list = list_();
  if (p.view === 'board') return board_(list, String(p.me || ''));
  return out_({ ok: true, v: 2, list: list, total: list.length, now: Date.now() }, p.callback);
}
/** POST：內容 JSON {action, ...} */
function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, err: 'bad json' }); }
  if (/^t?cx/.test(String(d.action || ''))) { try { return json_(cx_(d.action, d.p || {}, String(d.k || ''))); } catch (err) { return json_({ ok: false, err: 'drive', msg: String(err).slice(0, 300) }); } }
  if (d.action === 'fmup') { try { return json_(fmup_(d.p || {})); } catch (err) { return json_({ ok: false, err: 'drive', msg: String(err).slice(0, 200) }); } }
  if (d.action && ['asg', 'save', 'tdata', 'tset', 'tdel'].indexOf(d.action) >= 0) return json_(exam_(d.action, d));
  return json_(route_(d.action, d) || put_(d));
}
function board_(list, me) {
  let rank = 0, html = '';
  list.forEach((r, i) => {
    if (!i || r.x !== list[i - 1].x) rank = i + 1;
    const mine = r.u === me, medal = rank <= 3 ? ['🥇', '🥈', '🥉'][rank - 1] : rank;
    html += '<div class="r' + (mine ? ' me' : '') + '"><b>' + medal + '</b><span>' + (mine ? '🍃 ' : '') + esc_(r.n) + '</span><i>Lv.' + lvOf_(r.x) + '｜' + r.x + ' 經驗</i></div>';
  });
  const page = '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font-family:sans-serif;background:#fffaf0;margin:0;padding:8px;color:#4a3a2a}.r{display:flex;gap:10px;align-items:center;background:#fff;border:2px solid #ead7b6;border-radius:12px;padding:8px 12px;margin:6px 0;font-size:16px}.r b{width:34px;text-align:center}.r span{flex:1;font-weight:700}.r i{font-style:normal;color:#d9822b;font-weight:700}.me{background:#e6f6d6;border-color:#7dbb55}</style>'
    + '<h2 style="color:#c0563a">🏆 數學小森村・全村排行榜</h2><p style="color:#6b8a4a">共 ' + list.length + ' 位玩家</p><div>' + (html || '<p>還沒有人上榜，快去闖關吧！</p>') + '</div>';
  return HtmlService.createHtmlOutput(page).setTitle('數學小森村排行榜').setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/* ===== SYNC CORE BEGIN（由 src/synccore.js 產生，請勿單獨修改） ===== */
/* ===== 玩家資料同步核心 v3（網站與 Google Apps Script 共用：兩邊這一段內容完全相同） =====
 * 合併規則：
 *   ・不會用空白或初始資料覆蓋真正的進度
 *   ・各關星數、通關、徽章、已購家具：依唯一編號合併，每個取最好（最大）的
 *   ・遊戲高分、作答紀錄次數：取最佳／最大
 *   ・本週闖關：同一週合併（星數取大、每關取較好的紀錄），不同週取較新的一週
 *   ・簽到：日期聯集，總天數取大
 *   ・名字：以改名時間較新的為準；頭像、裝扮、寵物、小屋、農場等設定：以最後一次有效修改為準
 *   ・葉子幣、經驗值、道具數量：不直接合併，改由「操作編號帳本」計算（重送同一筆不會重複加） */
const SY_V = 3;
const SY_SKIP = ['sv', 'uid', 'lbKey', 'lbCode', 'acc', 'resume', 'cloudX', 'lbT', 'xpLog'];   /* 裝置專屬或帳號金鑰：不上傳 */
const SY_LEDGER = ['leaves', 'xp', 'items'];                                     /* 由帳本計算 */
const SY_MAXN = ['best', 'xpDone', 'xpTest', 'badges', 'guard', 'md', 'owned', 'xpv'];   /* 依編號合併取最大 */
const SY_FIELD_RE = /^[A-Za-z_$][\w$]{0,31}$/;
function syBlank(v) { return v == null || v === '' || v === 0 || v === false || (Array.isArray(v) ? !v.length : typeof v === 'object' && !Object.keys(v).length); }
function syNum(v) { return typeof v === 'number' && isFinite(v); }
function syMaxMap(a, b) {
  const o = Object.assign({}, a && typeof a === 'object' ? a : {});
  if (!b || typeof b !== 'object') return o;
  Object.keys(b).forEach(k => { const x = b[k], y = o[k];
    if (syNum(x) && syNum(y)) o[k] = Math.max(x, y);
    else if (syBlank(y)) { if (!syBlank(x) || y === undefined) o[k] = x; } });
  return o;
}
function syRec(a, b) {   /* 作答紀錄：每關每項次數取大（不會因重送而加倍） */
  const o = Object.assign({}, a || {});
  Object.keys(b || {}).forEach(k => { const x = b[k], y = o[k];
    if (!y || typeof y !== 'object') { o[k] = x; return; }
    if (!x || typeof x !== 'object') return;
    const r = Object.assign({}, y); Object.keys(x).forEach(f => { r[f] = syNum(x[f]) && syNum(y[f]) ? Math.max(x[f], y[f]) : (y[f] == null ? x[f] : y[f]); }); o[k] = r; });
  return o;
}
function syLvBetter(a, b) { return !b || (a && (a.main > b.main || (a.main === b.main && (a.tie || 0) < (b.tie || 0)))); }
function syLvMap(a, b) { const o = Object.assign({}, a || {}); Object.keys(b || {}).forEach(k => { if (b[k] && syLvBetter(b[k], o[k])) o[k] = b[k]; }); return o; }
function syWeek(a, b) {   /* weekly：{wk, start, best, lv} */
  if (!a || !a.wk) return b || a || null; if (!b || !b.wk) return a;
  if (a.wk !== b.wk) return a.wk > b.wk ? a : b;
  const start = Object.assign({}, b.start || {}, a.start || {});
  Object.keys(b.start || {}).forEach(k => { if (syNum(a.start && a.start[k])) start[k] = Math.min(a.start[k], b.start[k]); });
  return Object.assign({}, b, a, { start: start, best: syMaxMap(a.best, b.best), lv: syLvMap(a.lv, b.lv) });
}
function syLastWeek(a, b) {
  if (!a || !a.wk) return b || a || null; if (!b || !b.wk) return a;
  if (a.wk !== b.wk) return a.wk > b.wk ? a : b;
  return { wk: a.wk, prog: Math.max(a.prog || 0, b.prog || 0), sum: Math.max(a.sum || 0, b.sum || 0), lv: syLvMap(a.lv, b.lv) };
}
function sySign(a, b) {
  if (!a) return b; if (!b) return a;
  const days = []; (a.days || []).concat(b.days || []).forEach(d => { if (days.indexOf(d) < 0) days.push(d); }); days.sort();
  return Object.assign({}, b, a, { days: days.slice(-400), total: Math.max(a.total || 0, b.total || 0, days.length), streak: (a.last || '') >= (b.last || '') ? a.streak || 0 : b.streak || 0, last: (a.last || '') >= (b.last || '') ? a.last : b.last });
}
function syExam(a, b, aNew) {
  if (!a) return b; if (!b) return a;
  const seen = {}, hist = [];
  (a.hist || []).concat(b.hist || []).forEach(h => { const k = JSON.stringify(h); if (!seen[k]) { seen[k] = 1; hist.push(h); } });
  hist.sort((x, y) => ((x && x.t) || 0) - ((y && y.t) || 0));
  return Object.assign({}, aNew ? b : a, aNew ? a : b, { hist: hist.slice(-300) });
}
/* 非數探索島：徽章只升不降、首次作答以先記錄的為準、領獎紀錄聯集、挑戰成績取最高 */
function syNM(a, b, aNew) {
  if (!a || typeof a !== 'object') return b; if (!b || typeof b !== 'object') return a;
  const o = Object.assign({}, aNew ? b : a, aNew ? a : b), mx = (x, y) => syMaxMap(y, x);
  o.first = Object.assign({}, a.first || {}, b.first || {});   /* 雲端已記錄的首次作答不會被覆蓋 */
  o.att = mx(a.att, b.att); o.done = Object.assign({}, a.done || {}, b.done || {}); o.rew = Object.assign({}, a.rew || {}, b.rew || {});
  o.adv = mx(a.adv, b.adv); o.gradeCh = mx(a.gradeCh, b.gradeCh); o.masterCh = Math.max(+a.masterCh || 0, +b.masterCh || 0);
  const bd = Object.assign({}, b.badges || {}); Object.keys(a.badges || {}).forEach(k => { const x = a.badges[k], y = bd[k]; if (!y || (+x.tier || 0) > (+y.tier || 0)) bd[k] = x; }); o.badges = bd;
  const rc = Object.assign({}, b.recert || {}); Object.keys(a.recert || {}).forEach(k => { const x = a.recert[k], y = rc[k]; if (!y || (+x.pct || 0) > (+y.pct || 0)) rc[k] = x; }); o.recert = rc;
  const seen = {}, log = []; (b.log || []).concat(a.log || []).forEach(e => { const k = JSON.stringify(e); if (!seen[k]) { seen[k] = 1; log.push(e); } }); log.sort((x, y) => (x.t || 0) - (y.t || 0)); o.log = log.slice(-300);
  if (o.wear && o.wear.b && !bd[o.wear.b]) o.wear = (aNew ? b : a).wear || null;
  o.acc = mx(a.acc, b.acc); o.plays = mx(a.plays, b.plays);   /* 非數關卡的最佳成績、次數：取大的 */
  if (Array.isArray(o.equip)) o.equip = o.equip.filter((k, i, L) => bd[k] && L.indexOf(k) === i).slice(0, 5);
  return o;
}
/* srv＝雲端目前的存檔、inc＝這次上傳的欄位；ft＝各欄位最後修改時間。回傳 {save, ft, took}
 * took：雲端有沒有保留了比上傳內容更新／更好的資料（有的話要把合併結果送回裝置） */
function syMerge(srv, srvFt, inc, incFt) {
  srv = srv || {}; srvFt = srvFt || {}; inc = inc || {}; incFt = incFt || {};
  const out = Object.assign({}, srv), ft = Object.assign({}, srvFt); let took = false;
  Object.keys(inc).forEach(f => {
    if (!SY_FIELD_RE.test(f) || SY_SKIP.indexOf(f) >= 0 || SY_LEDGER.indexOf(f) >= 0) return;
    const x = inc[f], y = srv[f], tx = +incFt[f] || 0, ty = +srvFt[f] || 0; let v;
    if (SY_MAXN.indexOf(f) >= 0) v = typeof x === 'number' || typeof y === 'number' ? Math.max(+x || 0, +y || 0) : syMaxMap(y, x);
    else if (f === 'rec' || f === 'oplog' || f === 'qUse' || f === 'toolUse') v = syRec(y, x);
    else if (f === 'weekly') v = syWeek(x, y);
    else if (f === 'lastWeek') v = syLastWeek(x, y);
    else if (f === 'sign') v = sySign(x, y);
    else if (f === 'exam') v = syExam(x, y, tx >= ty);
    else if (f === 'nonMath') v = syNM(x, y, tx >= ty);
    else if (f === 'name' || f === 'nameLocked') {
      const nx = +inc.nameLocked || 0, ny = +srv.nameLocked || 0;
      v = (nx > ny || (y == null && x != null)) && !syBlank(inc.name) ? x : y;
    } else {   /* 其他設定：最後一次有效修改為準；空白資料不會蓋掉雲端已有的資料 */
      v = (tx > ty || y === undefined) && !(syBlank(x) && !syBlank(y)) ? x : y;
    }
    if (v === undefined) return;
    out[f] = v; ft[f] = Math.max(tx, ty);
    if (JSON.stringify(v) !== JSON.stringify(x)) took = true;
  });
  Object.keys(srv).forEach(f => { if (!(f in inc) && SY_LEDGER.indexOf(f) < 0 && SY_SKIP.indexOf(f) < 0) took = true; });
  return { save: out, ft: ft, took: took };
}
/* 星數：每關最好的星數（最多 3 顆）加總；通關數：星數 > 0 的關卡數 */
function syStars(save) { let s = 0, n = 0; Object.keys((save && save.best) || {}).forEach(k => { if (/^bank:nm/.test(k)) return; const v = Math.max(0, Math.min(3, Math.round(+save.best[k] || 0))); s += v; if (v > 0) n++; }); return { stars: s, clears: n }; }
function syBadges(save) { const md = save && save.md; if (md && typeof md === 'object' && !Array.isArray(md)) return Object.keys(md).filter(k => md[k]).length; return Object.keys((save && save.badges) || {}).filter(k => save.badges[k]).length; }
/* ===== 同步核心結束 ===== */
/* ===== 非數教材答案核對（網站與 Apps Script 共用）：學生端只拿到答案的雜湊，不拿到答案本身 ===== */
function nmNorm(s) { return String(s == null ? '' : s).replace(/[Ａ-Ｚａ-ｚ０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/[\s　,，、。.]/g, '').replace(/[（(]/g, '(').replace(/[）)]/g, ')').toLowerCase(); }
function nmHash(salt, s) { let h = 2166136261; const t = String(salt) + '|' + nmNorm(s); for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
/* ===== SYNC CORE END ===== */

/* ================= 雲端硬碟存放區 ================= */
const ID_RE = /^u[a-z0-9]{6,39}$/, OP_RE = /^[a-z0-9]{8,40}$/, DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const COIN_OP_MAX = 100000, COIN_MAX = 10000000, ITEM_MAX = 9999, OPS_PER_REQ = 300, IDS_KEEP = 1200, SAVE_MAX = 3000000;
const ACC_RE = /^[a-z0-9_]{3,20}$/, BK_VER_KEEP = 10, BK_DAY_KEEP = 30, BK_SPECIAL_KEEP = 10, BK_EVERY = 1800000, LOG_KEEP = 2000;
const CODE_CH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const PR_ = () => PropertiesService.getScriptProperties();
function dSub_(parent, name) { const it = parent.getFoldersByName(name); return it.hasNext() ? it.next() : parent.createFolder(name); }
function dFolder_(key, make) {
  const pr = PR_(), id = pr.getProperty(key);
  if (id) { try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) {} }
  const f = make(); pr.setProperty(key, f.getId()); return f;
}
const root_ = () => DriveApp.getFolderById(ROOT_FOLDER_ID);
const sysDir_ = () => dFolder_('D_SYS', () => dSub_(root_(), 'System'));
const playersDir_ = () => dFolder_('D_PLAYERS', () => dSub_(root_(), 'Players'));
function dRead_(id) { return JSON.parse(DriveApp.getFileById(id).getBlob().getDataAsString('UTF-8')); }
/* System 裡的 JSON 檔（用檔案ID追蹤，同一個檔案一直更新） */
function sysRead_(name, def) {
  const pr = PR_(), key = 'F_' + name, id = pr.getProperty(key);
  if (id) { try { const f = DriveApp.getFileById(id); if (!f.isTrashed()) return JSON.parse(f.getBlob().getDataAsString('UTF-8')); } catch (e) {} }
  const it = sysDir_().searchFiles('title = "' + name + '"');
  if (it.hasNext()) { const f = it.next(); pr.setProperty(key, f.getId()); try { return JSON.parse(f.getBlob().getDataAsString('UTF-8')); } catch (e) { return def; } }
  return def;
}
function sysWrite_(name, obj) {
  const pr = PR_(), key = 'F_' + name, id = pr.getProperty(key), txt = JSON.stringify(obj);
  if (id) { try { const f = DriveApp.getFileById(id); if (!f.isTrashed()) { f.setContent(txt); return; } } catch (e) {} }
  const it = sysDir_().searchFiles('title = "' + name + '"');
  if (it.hasNext()) { const f = it.next(); f.setContent(txt); pr.setProperty(key, f.getId()); return; }
  pr.setProperty(key, sysDir_().createFile(name, txt, 'application/json').getId());
}
const PL0 = () => ({ v: 7, players: {} }), LB0 = () => ({ v: 7, rows: {} }), AC0 = () => ({ v: 7, accounts: {} });
function folderName_(n, u) { return String(n || '玩家').replace(/[\\/:*?"<>|\r\n\t]/g, '').slice(0, 12) + '_' + u; }
/* 建立玩家資料夾：暱稱_玩家ID / save / save.json、backups（已經有就沿用，不重複建立） */
function ensurePlayer_(P, u, name) {
  let e = P.players[u];
  if (e) { try { DriveApp.getFolderById(e.f); DriveApp.getFileById(e.s); return e; } catch (err) {} }
  e = e || { n: name || '玩家', ct: Date.now() };
  const it = playersDir_().getFoldersByName(folderName_(e.n, u)); const f = it.hasNext() ? it.next() : playersDir_().createFolder(folderName_(e.n, u));
  const sf = dSub_(f, 'save'), bk = dSub_(sf, 'backups'), si = sf.searchFiles('title = "save.json"');
  const s = si.hasNext() ? si.next() : sf.createFile('save.json', JSON.stringify(blankSave_(u)), 'application/json');
  Object.assign(e, { f: f.getId(), sf: sf.getId(), bk: bk.getId(), s: s.getId() }); P.players[u] = e; return e;
}
function blankSave_(u) { return { game: '數學小森村', schemaVersion: SY_V, playerId: u, saveVersion: 0, updatedAt: '', data: {}, ledger: { xp: 0, coin: 0, items: {} }, _server: { ver: 0, ft: {}, L: null, keys: [] } }; }
function L0_(oldX) { return { xp: 0, coin: 0, items: {}, ids: [], xpk: {}, xpt: {}, rev: {}, oldX: Number(oldX) || 0 }; }
function saveLoad_(e, u) { let o; try { o = dRead_(e.s); } catch (err) { o = null; } if (!o || typeof o !== 'object') o = blankSave_(u); o._server = o._server || { ver: 0, ft: {}, L: null, keys: [] }; o._server.keys = o._server.keys || []; return o; }
function saveStore_(e, o, dev) {
  o.saveVersion = o._server.ver; o.updatedAt = new Date().toISOString(); o.deviceId = dev || o.deviceId || ''; o.ledger = ledgerOut_(o._server.L || L0_(0));
  const txt = JSON.stringify(o); if (txt.length > SAVE_MAX) throw new Error('toolarge');
  DriveApp.getFileById(e.s).setContent(txt);
}
const keyOkS_ = (o, k, u) => { const hs = o._server.keys || []; return !hs.length || (k && hs.indexOf(hash_(k, u)) >= 0); };
function ledgerOut_(L) { return { xp: L.xp, coin: L.coin, items: L.items }; }
/* 公開的排行資料 */
function pubRow_(r) { return { u: r.u, n: r.n, a: r.a || '', x: Number(r.x) || 0, g: Number(r.g) || 0, v: Number(r.v) || 2, nt: Number(r.nt) || 0, t: Number(r.t) || 0, s: r.s == null ? null : r.s, b: r.b == null ? null : r.b, wb: r.wb || null, nm: r.nm || null, wk: r.wk || {} }; }
function list_() { const B = sysRead_('leaderboard.json', LB0()); return Object.keys(B.rows).map(u => pubRow_(B.rows[u])).filter(r => r.n).sort((a, b) => b.x - a.x || String(a.n).localeCompare(String(b.n))); }
function slotsMerge_(row, d) {
  const slots = Object.assign({}, row.wk || {});
  [cleanSlot_(d.w), cleanSlot_(d.lw)].forEach(s => { if (s) { const wk = s.wk; delete s.wk; slots[wk] = mergeSlot_(slots[wk], s); } });
  const keep = Object.keys(slots).filter(w => WK_RE.test(w) && slots[w]).sort().reverse().slice(0, 2), out = {}; keep.forEach(w => out[w] = slots[w]); row.wk = out;
}
/* ---------- 同步紀錄 ---------- */
function logs_(rows) {
  if (!rows || !rows.length) return;
  const Lg = sysRead_('sync_logs.json', { v: 7, rows: [] });
  rows.forEach(r => Lg.rows.push({ t: r[0] instanceof Date ? r[0].getTime() : Number(r[0]) || Date.now(), u: String(r[1] || ''), n: String(r[2] || ''), dev: String(r[3] || ''), a: String(r[4] || ''), res: String(r[5] || ''), why: String(r[6] || ''), ver: r[7] === '' ? '' : r[7], ops: Number(r[8]) || 0 }));
  if (Lg.rows.length > LOG_KEEP) Lg.rows = Lg.rows.slice(-LOG_KEEP);
  sysWrite_('sync_logs.json', Lg);
}
function twDay_(t) { return Utilities.formatDate(new Date(t || Date.now()), 'Asia/Taipei', 'yyyy-MM-dd'); }
function wkKey_(t) { t = t || Date.now(); const wd = Number(Utilities.formatDate(new Date(t), 'Asia/Taipei', 'u')); return twDay_(t - (wd - 1) * 86400000); }
function dev_(d) { return String(d.dev || '').replace(/[^a-z0-9]/gi, '').slice(0, 16); }
function cleanSave_(s) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return {};
  const o = {};
  Object.keys(s).slice(0, 200).forEach(f => { if (SY_FIELD_RE.test(f) && SY_SKIP.indexOf(f) < 0 && SY_LEDGER.indexOf(f) < 0) o[f] = s[f]; });
  if (o.best) { const b = {}; Object.keys(o.best).slice(0, 4000).forEach(k => { if (/^[\w:.\-]{1,60}$/.test(k)) b[k] = Math.max(0, Math.min(3, Math.round(Number(o.best[k]) || 0))); }); o.best = b; }
  if ('name' in o) o.name = String(o.name || '').replace(/[<>"'&]/g, '').slice(0, 12);
  if ('avatar' in o) o.avatar = String(o.avatar || '').replace(/[^\w]/g, '').slice(0, 20);
  if ('grade' in o) o.grade = Math.max(1, Math.min(9, Math.round(Number(o.grade)) || 4));
  return o;
}
/* 帳本：一筆操作只算一次；經驗值依遊戲規則在雲端重算 */
function applyOp_(L, op, now) {
  if (!op || !OP_RE.test(String(op.id || ''))) return { ok: false, why: 'badid' };
  if (L.ids.indexOf(op.id) >= 0) return { ok: true, dup: 1 };
  let res = { ok: false, why: 'badop' };
  if (op.k === 'xp') {
    const key = String(op.key || '').slice(0, 60);
    if (op.c === 'mig') {
      const done = (op.done || []).slice(0, 4000).map(String), test = (op.test || []).slice(0, 400).map(String);
      const bound = done.length * 60 + test.length * 20 + 3000, n = Math.max(0, Math.round(Number(op.n) || 0));
      L.xp = Math.max(L.xp, Math.min(n, bound), L.oldX || 0); done.forEach(k => L.xpk[k] = 1); test.forEach(k => L.xpt[k] = 1); L.xmig = 1; res = { ok: true };
    } else if (op.c === 'first' || op.c === 'fin') {
      if (!/^[\w:.\-]{1,60}$/.test(key)) res = { ok: false, why: 'badkey' };
      else if (L.xpk[key]) res = { ok: false, why: 'dupclear' };
      else if (op.c === 'fin' && !/^bank:/.test(key)) res = { ok: false, why: 'badfin' };
      else { L.xpk[key] = 1; L.xp += op.c === 'fin' ? 60 : 30; res = { ok: true }; }
    } else if (op.c === 'rev') {
      const d = String(op.d || ''), old = twDay_(now - 30 * 86400000), tom = twDay_(now + 86400000);
      if (!DAY_RE.test(d) || d < old || d > tom) res = { ok: false, why: 'badday' };
      else if ((L.rev[d] || 0) >= 3) res = { ok: false, why: 'revcap' };
      else { L.rev[d] = (L.rev[d] || 0) + 1; L.xp += 10; res = { ok: true }; }
      Object.keys(L.rev).forEach(k => { if (k < old) delete L.rev[k]; });
    } else if (op.c === 'test') {
      if (!key) res = { ok: false, why: 'badkey' }; else if (L.xpt[key]) res = { ok: false, why: 'duptest' }; else { L.xpt[key] = 1; L.xp += 20; res = { ok: true }; }
    }
  } else if (op.k === 'coin') {
    if (op.c === 'mig') { L.coin = Math.max(L.coin, Math.min(COIN_MAX, Math.max(0, Math.round(Number(op.n) || 0)))); L.cmig = 1; res = { ok: true }; }
    else { const d = Math.round(Number(op.d));
      if (!isFinite(d) || !d || Math.abs(d) > COIN_OP_MAX) res = { ok: false, why: 'badamt' };
      else if (L.coin + d < 0) res = { ok: false, why: 'neg' };
      else { L.coin = Math.min(COIN_MAX, L.coin + d); res = { ok: true }; } }
  } else if (op.k === 'item') {
    if (op.c === 'mig') { const it = op.items || {}; Object.keys(it).slice(0, 300).forEach(k => { if (/^[\w\-]{1,40}$/.test(k)) L.items[k] = Math.max(L.items[k] || 0, Math.min(ITEM_MAX, Math.max(0, Math.round(Number(it[k]) || 0)))); }); L.imig = 1; res = { ok: true }; }
    else { const k = String(op.key || ''), d = Math.round(Number(op.d));
      if (!/^[\w\-]{1,40}$/.test(k) || !isFinite(d) || !d || Math.abs(d) > ITEM_MAX) res = { ok: false, why: 'badamt' };
      else if ((L.items[k] || 0) + d < 0) res = { ok: false, why: 'neg' };
      else { L.items[k] = Math.min(ITEM_MAX, (L.items[k] || 0) + d); if (!L.items[k]) delete L.items[k]; res = { ok: true }; } }
  }
  L.ids.push(op.id); if (L.ids.length > IDS_KEEP) L.ids = L.ids.slice(-IDS_KEEP);
  return res;
}
/* ---------- 備份（save/backups） ---------- */
function bkStamp_(t) { return Utilities.formatDate(new Date(t || Date.now()), 'Asia/Taipei', 'yyyy-MM-dd_HHmmss'); }
function exportObj_(u, o, extra) { return Object.assign({ game: '數學小森村', schemaVersion: SY_V, saveVersion: o._server.ver, playerId: u, updatedAt: new Date().toISOString(), data: o.data || {}, ledger: ledgerOut_(o._server.L || L0_(0)) }, extra || {}); }
function bkList_(folder) {
  const out = [], it = folder.getFiles(); while (it.hasNext()) { const f = it.next(); if (f.isTrashed && f.isTrashed()) continue; const n = f.getName(); if (!/\.json$/.test(n)) continue;
    out.push({ id: f.getId(), name: n, kind: /_daily\.json$/.test(n) ? 'daily' : /^\d{4}-\d{2}-\d{2}_\d{6}\.json$/.test(n) ? 'version' : 'special', t: f.getDateCreated ? f.getDateCreated().getTime() : 0, size: f.getSize ? f.getSize() : 0, file: f }); }
  return out.sort((a, b) => b.t - a.t || (a.name < b.name ? 1 : -1));
}
function bkClean_(folder) {
  const L = bkList_(folder), cut = Date.now() - BK_DAY_KEEP * 86400000;
  L.filter(x => x.kind === 'version').slice(BK_VER_KEEP).forEach(x => x.file.setTrashed(true));
  L.filter(x => x.kind === 'special').slice(BK_SPECIAL_KEEP).forEach(x => x.file.setTrashed(true));
  L.filter(x => x.kind === 'daily' && x.t && x.t < cut).forEach(x => x.file.setTrashed(true));
}
function bkMake_(e, u, o, kind) {   /* kind：version／daily／before-import／before-restore／migrate／manual */
  const F = DriveApp.getFolderById(e.bk), st = bkStamp_(), name = kind === 'version' ? st + '.json' : kind === 'daily' ? st.slice(0, 10) + '_daily.json' : st + '_' + kind + '.json';
  if (kind === 'daily') { const it = F.searchFiles('title = "' + name + '"'); if (it.hasNext()) return null; }
  const f = F.createFile(name, JSON.stringify(exportObj_(u, o, { backupKind: kind })), 'application/json'); bkClean_(F); return f.getId();
}
function bkAuto_(e, u, o) { const dv = o._server.bk || (o._server.bk = {}), now = Date.now(); if (!dv.b || now - dv.b > BK_EVERY) { bkMake_(e, u, o, 'version'); dv.b = now; } if (dv.d !== twDay_(now)) { bkMake_(e, u, o, 'daily'); dv.d = twDay_(now); } }

/* ================= 舊版（試算表）資料搬家 ================= */
const OLD_LB = '排行榜', OLD_SAVE = '玩家存檔', OLD_ACC = '帳號';
function oldRows_(name, nc) { const ss = oldSS_(); if (!ss) return []; const sh = ss.getSheetByName(name); if (!sh) return []; const n = sh.getLastRow() - 1; return n > 0 ? sh.getRange(1 + 1, 1, n, Math.max(1, Math.min(nc, sh.getLastColumn()))).getValues() : []; }
/* 把一位舊玩家（排行榜那一列＋玩家存檔＋帳號）搬到雲端硬碟 */
function migrateOne_(P, B, A, u, oldRow, saveRows, accRows) {
  const r = oldRow; while (r.length < 22) r.push('');
  const e = ensurePlayer_(P, u, String(r[1] || '玩家')); const o = saveLoad_(e, u);
  if (o._server.L && o._server.ver) return e;   // 已經搬過
  o._server.keys = String(r[13] || '').split(',').filter(String);
  o._server.L = L0_(r[3]);
  const sr = (saveRows || []).find(x => String(x[0]) === u);
  if (sr) { try { const nc = Math.min(40, Number(sr[7]) || 0), js = sr.slice(8, 8 + nc).join(''); if (js) o.data = JSON.parse(js); } catch (err) {} try { const L = JSON.parse(sr[5] || 'null'); if (L) o._server.L = Object.assign(L0_(r[3]), L); } catch (err) {} try { o._server.ft = JSON.parse(sr[6] || '{}') || {}; } catch (err) {} o._server.ver = Number(sr[1]) || 1; delete o._server.L.drive; }
  o._server.L.xp = Math.max(o._server.L.xp || 0, Number(r[3]) || 0);
  if (!o.data.name) o.data.name = String(r[1] || ''); if (!o.data.avatar && r[2]) o.data.avatar = String(r[2]); if (!o.data.grade && r[6]) o.data.grade = Number(r[6]) || 4; if (!o.data.nameLocked) o.data.nameLocked = Number(r[15]) || 1;
  o._server.ver = Math.max(1, o._server.ver || 0); saveStore_(e, o, 'migrate'); try { bkMake_(e, u, o, 'migrate'); } catch (err) {}
  e.n = String(r[1] || e.n); e.code = String(r[14] || '') || e.code || ''; e.nt = Number(r[15]) || 0;
  const wk = {}; const s1 = (x => { try { return x ? JSON.parse(x) : null; } catch (err) { return null; } });
  if (r[9] && s1(r[10])) wk[String(r[9])] = s1(r[10]); if (r[11] && s1(r[12])) wk[String(r[11])] = s1(r[12]);
  const st = syStars(o.data);
  B.rows[u] = { u: u, n: e.n, a: String(r[2] || o.data.avatar || ''), g: Number(r[6]) || Number(o.data.grade) || 0, x: o._server.L.xp, s: sr ? st.stars : null, b: sr ? syBadges(o.data) : null, c: sr ? st.clears : null, ver: o._server.ver, t: r[5] instanceof Date ? r[5].getTime() : Date.now(), nt: e.nt, v: Number(r[7]) >= 3 ? 3 : 2, wk: wk };
  (accRows || []).filter(x => String(x[1]) === u && x[0]).forEach(x => { A.accounts[String(x[0])] = { u: u, h: String(x[2]), salt: String(x[3]), ct: x[4] instanceof Date ? x[4].getTime() : Date.now(), last: 0, fail: 0, lock: 0 }; e.acc = String(x[0]); });
  return e;
}
/* 舊玩家第一次連線時自動搬家（全部搬完後就不再讀試算表） */
function lazyMigrate_(P, B, A, u, code) {
  if (PR_().getProperty('MIGRATED_ALL')) return null;
  const rows = oldRows_(OLD_LB, 22); if (!rows.length) return null;
  const r = rows.find(x => (u && String(x[0]) === u) || (code && String(x[14]) === code)); if (!r || !ID_RE.test(String(r[0]))) return null;
  return { u: String(r[0]), e: migrateOne_(P, B, A, String(r[0]), r.slice(), oldRows_(OLD_SAVE, 48), oldRows_(OLD_ACC, 8)) };
}
/** 老師手動執行：把試算表裡的全部玩家搬到雲端硬碟（舊資料保留不刪；做不完再按一次會接著做） */
function 遷移試算表到雲端硬碟() {
  const ss = oldSS_(); if (!ss) { Logger.log('找不到舊的試算表，不需要搬家。'); return; }
  const pr = PR_();
  if (!pr.getProperty('MIG_BACKUP')) { const sh = ss.getSheetByName(OLD_LB); if (sh && sh.getLastRow() > 1) sh.copyTo(ss).setName('排行榜_搬家前備份_' + Utilities.formatDate(new Date(), 'Asia/Taipei', 'yyyyMMdd_HHmm')); pr.setProperty('MIG_BACKUP', '1'); }
  const rows = oldRows_(OLD_LB, 22).filter(r => ID_RE.test(String(r[0]))), saves = oldRows_(OLD_SAVE, 48), accs = oldRows_(OLD_ACC, 8), t0 = Date.now();
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  let done = 0, skip = 0;
  try {
    const P = sysRead_('players.json', PL0()), B = sysRead_('leaderboard.json', LB0()), A = sysRead_('accounts.json', AC0());
    for (const r of rows) { const u = String(r[0]); if (P.players[u] && B.rows[u]) { skip++; continue; } migrateOne_(P, B, A, u, r.slice(), saves, accs); done++; if (Date.now() - t0 > 240000) break; }
    sysWrite_('players.json', P); sysWrite_('leaderboard.json', B); sysWrite_('accounts.json', A);
    const left = rows.filter(r => !P.players[String(r[0])]).length;
    if (!left) pr.setProperty('MIGRATED_ALL', String(Date.now()));
    logs_([[new Date(), '', '', 'teacher', '試算表搬家', left ? '進行中' : '成功', '本次 ' + done + ' 位，已在雲端 ' + skip + ' 位，剩 ' + left + ' 位', '', 0]]);
    Logger.log(left ? '這次搬了 ' + done + ' 位，還剩 ' + left + ' 位，請再按一次執行。' : '完成：全部 ' + rows.length + ' 位玩家都已搬到雲端硬碟。舊試算表保留不刪，之後不再讀寫。');
  } finally { lock.releaseLock(); }
}
/** 老師手動執行：建立 Players／System 資料夾與系統檔（重複執行也安全） */
function 初始化雲端資料夾() {
  const pr = PR_(); ['D_SYS', 'D_PLAYERS'].forEach(k => pr.deleteProperty(k)); playersDir_(); sysDir_();
  if (!sysRead_('players.json', null)) sysWrite_('players.json', PL0());
  if (!sysRead_('leaderboard.json', null)) sysWrite_('leaderboard.json', LB0());
  if (!sysRead_('accounts.json', null)) sysWrite_('accounts.json', AC0());
  if (!sysRead_('announcements.json', null)) sysWrite_('announcements.json', { v: 7, list: [] });
  if (!sysRead_('sync_logs.json', null)) sysWrite_('sync_logs.json', { v: 7, rows: [] });
  sysWrite_('settings.json', { game: '數學小森村', schemaVersion: SY_V, storage: 'google-drive-json', backup: { versions: BK_VER_KEEP, dailyDays: BK_DAY_KEEP }, updated: new Date().toISOString() });
  Logger.log('完成：已建立 Players、System 資料夾與系統檔。');
}

/* ================= API ================= */
function lockOr_(fn) { const lock = LockService.getScriptLock(); if (!lock.tryLock(20000)) return { ok: false, err: 'busy' }; try { return fn(); } finally { lock.releaseLock(); } }
/* 找到玩家（沒有就看要不要從舊試算表搬過來） */
function findPlayer_(P, B, A, u, allowNew) {
  if (P.players[u]) return P.players[u];
  const m = lazyMigrate_(P, B, A, u, ''); if (m) return m.e;
  return allowNew ? null : undefined;
}
/* 主要同步：註冊（第一次）＋存檔更新＋角色更新＋成績更新 */
/* 主要同步外層：同步完成、放開鎖之後，再把葉子幣的變動轉給星語魔法學院（綁定的玩家才會） */
function sync_(d, mode) {
  const r = syncCore_(d, mode), x = r && r._xy; if (r) delete r._xy;
  if (x && r.ok) { try { const a = xyAfter_(x.e, x.u); if (a) { r.led = a.led; r.xy = a.xy; } } catch (err) {} }
  return r;
}
function syncCore_(d, mode) {
  const u = clean_(d.u, 40), k = String(d.k || '').slice(0, 64), dev = dev_(d), now = Date.now();
  if (!ID_RE.test(u)) return { ok: false, err: 'bad id' };
  if (!k || k.length < 12) return { ok: false, err: 'auth' };
  const ops = Array.isArray(d.ops) ? d.ops.slice(0, OPS_PER_REQ) : [], inc = cleanSave_(d.save), incFt = d.ft && typeof d.ft === 'object' ? d.ft : {};
  return lockOr_(() => {
    const logRows = [];
    try {
      const P = sysRead_('players.json', PL0()), B = sysRead_('leaderboard.json', LB0()), A = sysRead_('accounts.json', AC0());
      let e = findPlayer_(P, B, A, u, true), isNew = !e, dirtyIdx = !P.players[u] || false;
      if (!e && mode === 'load') return { ok: false, err: 'norow' };
      if (!e && Object.keys(P.players).length >= MAX_ROWS) return { ok: false, err: 'full' };
      if (!e) { e = ensurePlayer_(P, u, inc.name || clean_(d.n, 6) || '玩家'); dirtyIdx = true; }
      const o = saveLoad_(e, u);
      if (!isNew && !keyOkS_(o, k, u)) { logRows.push([new Date(), u, e.n, dev, mode, '失敗', '金鑰不符', '', ops.length]); return { ok: false, err: 'auth' }; }
      if (!o._server.keys.length) o._server.keys = [hash_(k, u)];
      const first = !o._server.L, verIn = Number(d.ver) || 0, verSrv = o._server.ver || 0;
      if (!o._server.L) o._server.L = L0_(B.rows[u] ? B.rows[u].x : 0);
      if (mode === 'load') { if (dirtyIdx) { sysWrite_('players.json', P); sysWrite_('leaderboard.json', B); sysWrite_('accounts.json', A); } return { ok: true, v: SY_V, ver: verSrv, save: o.data || {}, ft: o._server.ft, led: ledgerOut_(o._server.L), rec: B.rows[u] ? pubRow_(B.rows[u]) : null }; }
      /* 1) 帳本 */
      const acc = [], rej = [], opl = o._server.opslog || (o._server.opslog = []), coin0 = o._server.L.coin;
      ops.forEach(op => { const r = applyOp_(o._server.L, op, now); if (r.ok) acc.push(op.id); else rej.push({ id: String(op && op.id || ''), why: r.why });
        if (!r.dup) opl.push({ t: now, id: String(op && op.id || '').slice(0, 40), k: String(op && op.k || '') + (op && op.c ? ':' + op.c : ''), key: String(op && op.key || '').slice(0, 60), v: Number(op && (op.d != null ? op.d : op.n)) || 0, res: r.ok ? 'ok' : r.why, dev: dev }); });
      if (opl.length > 300) o._server.opslog = opl.slice(-300);
      const xyq = xyQueue_(o, coin0, now);   /* 綁定星語：這次葉子幣的變動排進待轉清單 */
      /* 2) 存檔合併 */
      const M = syMerge(o.data || {}, o._server.ft, inc, incFt), changed = JSON.stringify(M.save) !== JSON.stringify(o.data || {});
      o.data = M.save; o._server.ft = M.ft;
      if (changed || acc.length || rej.length || first || xyq) { o._server.ver = verSrv + 1; try { bkAuto_(e, u, o); } catch (err) { logRows.push([new Date(), u, e.n, dev, '備份', '失敗', String(err).slice(0, 80), o._server.ver, 0]); } saveStore_(e, o, dev); }
      /* 3) 玩家索引與排行榜 */
      const sv = o.data, nm = clean_(sv.name || d.n, 6) || e.n || '玩家';
      if (nm !== e.n) { e.n = nm; dirtyIdx = true; try { DriveApp.getFolderById(e.f).setName(folderName_(nm, u)); } catch (err) {} }
      const row = B.rows[u] || { u: u, wk: {} };
      row.n = nm; row.a = String(sv.avatar || row.a || '').replace(/[^\w]/g, '').slice(0, 20); row.g = Math.max(0, Math.min(9, Number(sv.grade) || row.g || 0));
      row.x = o._server.L.xp; const st = syStars(sv); row.s = st.stars; row.b = syBadges(sv); row.c = st.clears; row.ver = o._server.ver; row.t = now; row.nt = Number(sv.nameLocked) > 1 ? Number(sv.nameLocked) : (row.nt || 0); row.v = 3;
      const NS = nmStat_(sv); if (NS) { row.nm = NS.nm; row.nmd = NS.nmd; row.wb = NS.wb; }
      slotsMerge_(row, d); B.rows[u] = row;
      sysWrite_('leaderboard.json', B); if (dirtyIdx) { sysWrite_('players.json', P); sysWrite_('accounts.json', A); }
      /* 4) 同步紀錄 */
      (Array.isArray(d.fl) ? d.fl.slice(0, 20) : []).forEach(f => logRows.push([new Date(Number(f.t) || now), u, nm, dev, String(f.a || 'sync').slice(0, 20), '失敗', String(f.why || '').slice(0, 80), Number(f.ver) || '', Number(f.n) || 0]));
      if (rej.length) logRows.push([new Date(), u, nm, dev, mode, '部分拒絕', rej.slice(0, 5).map(x => x.why).join(','), o._server.ver, ops.length]);
      if (first) logRows.push([new Date(), u, nm, dev, isNew ? '註冊' : '搬到雲端硬碟', '成功', '', o._server.ver, ops.length]);
      const back = M.took || verIn !== verSrv || first;
      return { ok: true, v: SY_V, ver: o._server.ver, acc: acc, rej: rej, led: ledgerOut_(o._server.L), save: back ? o.data : null, ft: back ? o._server.ft : null, rec: pubRow_(row), now: now, xy: xyPub_(o), _xy: xyDue_(o, u, now) ? { e: e, u: u } : null };
    } catch (err) {
      logRows.push([new Date(), u, '', dev, mode, '錯誤', String(err).slice(0, 80), '', ops.length]);
      return { ok: false, err: String(err).indexOf('toolarge') >= 0 ? 'toolarge' : 'server', msg: String(err).slice(0, 120) };
    } finally { try { logs_(logRows); } catch (e2) {} }
  });
}
/* 舊版網站的成績上傳（相容）：只更新排行榜的週資料與暱稱，經驗值不能被舊版改高 */
function put_(d) {
  if (typeof d.w === 'string') { try { d.w = JSON.parse(d.w); } catch (e) { d.w = null; } }
  if (typeof d.lw === 'string') { try { d.lw = JSON.parse(d.lw); } catch (e) { d.lw = null; } }
  const u = clean_(d.u, 40), n = clean_(d.n, 6), a = clean_(d.a, 20).replace(/[^a-zA-Z0-9_]/g, ''), x = Math.round(Number(d.x)), k = String(d.k || '').slice(0, 64);
  if (!ID_RE.test(u)) return { ok: false, err: 'bad id' }; if (!n) return { ok: false, err: 'no name' }; if (!(x >= 0 && x <= MAX_XP)) return { ok: false, err: 'bad xp' };
  return lockOr_(() => {
    const P = sysRead_('players.json', PL0()), B = sysRead_('leaderboard.json', LB0()), A = sysRead_('accounts.json', AC0());
    let e = findPlayer_(P, B, A, u, true); const isNew = !e;
    if (!e) { if (Object.keys(P.players).length >= MAX_ROWS) return { ok: false, err: 'full' }; e = ensurePlayer_(P, u, n); }
    const o = saveLoad_(e, u);
    if (!isNew && !keyOkS_(o, k, u)) return { ok: false, err: 'auth' };
    if (!o._server.keys.length && k) { o._server.keys = [hash_(k, u)]; if (!o._server.L) o._server.L = L0_(x); o._server.L.oldX = Math.max(o._server.L.oldX || 0, x); saveStore_(e, o, dev_(d)); }
    const row = B.rows[u] || { u: u, n: n, a: a, g: 0, x: 0, wk: {}, v: 2, s: null, b: null, c: null };
    if (!(row.v >= 3)) row.x = Math.max(Number(row.x) || 0, x);
    const nt = Math.max(0, Number(d.nt) || 0); if (isNew || nt >= (row.nt || 0)) { row.n = n; row.a = a || row.a; row.nt = Math.max(nt, row.nt || 0); e.n = n; }
    if (Number(d.g)) row.g = Math.max(0, Math.min(9, Math.round(Number(d.g)))); row.t = Date.now();
    if (Number(d.v) >= 2) slotsMerge_(row, d);
    B.rows[u] = row; sysWrite_('leaderboard.json', B); sysWrite_('players.json', P); return { ok: true, v: 2, rec: pubRow_(row) };
  });
}
/* 登入碼：bind 取得（要金鑰）；claim 用登入碼在新裝置登入 */
function acct_(action, d) {
  return lockOr_(() => {
    const P = sysRead_('players.json', PL0()), B = sysRead_('leaderboard.json', LB0()), A = sysRead_('accounts.json', AC0());
    if (action === 'bind') {
      const u = clean_(d.u, 40), k = String(d.k || '').slice(0, 64), e = findPlayer_(P, B, A, u, true); if (!e) return { ok: false, err: 'norow' };
      const o = saveLoad_(e, u); if (!k || !keyOkS_(o, k, u)) return { ok: false, err: 'auth' };
      if (!o._server.keys.length) { o._server.keys = [hash_(k, u)]; saveStore_(e, o, dev_(d)); }
      if (!e.code) { const used = {}; Object.keys(P.players).forEach(x => { if (P.players[x].code) used[P.players[x].code] = 1; }); let c; do { c = ''; for (let j = 0; j < 8; j++) { c += CODE_CH.charAt(Math.floor(Math.random() * CODE_CH.length)); if (j === 3) c += '-'; } } while (used[c]); e.code = c; }
      sysWrite_('players.json', P); sysWrite_('leaderboard.json', B); sysWrite_('accounts.json', A); return { ok: true, code: e.code };
    }
    if (action === 'claim') {
      const code = String(d.code || '').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 9);
      let u = code.length === 9 ? Object.keys(P.players).find(x => P.players[x].code === code) : null;
      if (!u && code.length === 9) { const m = lazyMigrate_(P, B, A, '', code); if (m) u = m.u; }
      if (!u) { Utilities.sleep(800); return { ok: false, err: 'code' }; }
      return loginAs_(P, B, A, u, d, '換裝置登入');
    }
    return { ok: false, err: 'bad action' };
  });
}
function newKey_() { let nk = ''; for (let j = 0; j < 20; j++) nk += 'abcdefghijkmnpqrstuvwxyz23456789'.charAt(Math.floor(Math.random() * 32)); return nk; }
function loginAs_(P, B, A, u, d, why, acc) {
  const e = ensurePlayer_(P, u, B.rows[u] ? B.rows[u].n : '玩家'), o = saveLoad_(e, u), nk = newKey_();
  o._server.keys = (o._server.keys || []).concat([hash_(nk, u)]).slice(-8); saveStore_(e, o, dev_(d));
  sysWrite_('players.json', P); sysWrite_('leaderboard.json', B); sysWrite_('accounts.json', A);
  const sv = o._server.L ? { ver: o._server.ver, save: o.data || {}, ft: o._server.ft, led: ledgerOut_(o._server.L) } : null;
  logs_([[new Date(), u, e.n, dev_(d), why, '成功', acc || '', sv ? sv.ver : '', 0]]);
  const rec = B.rows[u] ? pubRow_(B.rows[u]) : { u: u, n: e.n, a: '', x: 0, g: 0, v: 3, nt: 0, t: 0, s: null, b: null, wk: {} };
  return { ok: true, v: SY_V, u: u, k: nk, acc: acc || undefined, rec: rec, sv: sv };
}
/* 帳號密碼 */
function pwHash_(pw, salt) { let h = salt + '|' + pw; for (let i = 0; i < 300; i++) h = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + '|' + h + '|' + pw, Utilities.Charset.UTF_8)); return h; }
function salt_() { let s = ''; for (let i = 0; i < 16; i++) s += 'abcdefghijkmnpqrstuvwxyz23456789'.charAt(Math.floor(Math.random() * 32)); return s; }
function acct6_(action, d) {
  const teacher = action === 'tacreset' || action === 'tplayers';
  if (teacher) { if (!TEACHER_PASSWORD || TEACHER_PASSWORD === '請改成你的密碼') return { ok: false, err: 'nokey' }; if (String(d.k || '') !== TEACHER_PASSWORD) { Utilities.sleep(600); return { ok: false, err: 'key' }; } }
  return lockOr_(() => {
    const P = sysRead_('players.json', PL0()), B = sysRead_('leaderboard.json', LB0()), A = sysRead_('accounts.json', AC0()), acc = String(d.acc || '').toLowerCase().trim(), now = Date.now();
    const accOf = u => Object.keys(A.accounts).find(a => A.accounts[a].u === u);
    if (action === 'acreg' || action === 'acpw') {
      const u = clean_(d.u, 40), k = String(d.k || ''), e = ID_RE.test(u) && findPlayer_(P, B, A, u, true); if (!e) return { ok: false, err: 'auth' };
      const o = saveLoad_(e, u); if (!keyOkS_(o, k, u)) return { ok: false, err: 'auth' };
      const pw = String(d.pw || ''); if (pw.length < 6 || pw.length > 40) return { ok: false, err: 'pwlen' };
      const mine = accOf(u);
      if (action === 'acreg') {
        if (!ACC_RE.test(acc)) return { ok: false, err: 'accfmt' }; if (mine) return { ok: false, err: 'hasacc', acc: mine }; if (A.accounts[acc]) return { ok: false, err: 'taken' };
        const s = salt_(); A.accounts[acc] = { u: u, h: pwHash_(pw, s), salt: s, ct: now, last: 0, fail: 0, lock: 0 }; e.acc = acc;
        sysWrite_('accounts.json', A); sysWrite_('players.json', P); logs_([[new Date(), u, e.n, dev_(d), '設定帳號', '成功', acc, '', 0]]); return { ok: true, acc: acc };
      }
      if (!mine) return { ok: false, err: 'noacc' };
      const r = A.accounts[mine]; if (pwHash_(String(d.old || ''), r.salt) !== r.h) { Utilities.sleep(800); return { ok: false, err: 'pw' }; }
      r.salt = salt_(); r.h = pwHash_(pw, r.salt); sysWrite_('accounts.json', A); return { ok: true };
    }
    if (action === 'aclogin') {
      let r = A.accounts[acc];
      if (!r && !PR_().getProperty('MIGRATED_ALL')) { const ar = oldRows_(OLD_ACC, 8).find(x => String(x[0]) === acc); if (ar) { const m = lazyMigrate_(P, B, A, String(ar[1]), ''); if (m) r = A.accounts[acc]; } }
      if (!r) { Utilities.sleep(800); return { ok: false, err: 'pw' }; }
      if (r.lock > now) return { ok: false, err: 'locked', until: r.lock };
      if (pwHash_(String(d.pw || ''), r.salt) !== r.h) { r.fail = (r.fail || 0) + 1; if (r.fail >= 5) { r.fail = 0; r.lock = now + 600000; } sysWrite_('accounts.json', A); logs_([[new Date(), r.u, '', dev_(d), '帳號登入', '失敗', '密碼錯誤' + (r.lock > now ? '（鎖定 10 分鐘）' : ''), '', 0]]); Utilities.sleep(800); return { ok: false, err: r.lock > now ? 'locked' : 'pw' }; }
      r.fail = 0; r.lock = 0; r.last = now;
      return loginAs_(P, B, A, r.u, d, '帳號登入', acc);
    }
    if (action === 'tacreset') {
      const r = A.accounts[acc], pw = String(d.pw || ''); if (!r) return { ok: false, err: 'noacc' }; if (pw.length < 6) return { ok: false, err: 'pwlen' };
      r.salt = salt_(); r.h = pwHash_(pw, r.salt); r.fail = 0; r.lock = 0; sysWrite_('accounts.json', A); logs_([[new Date(), r.u, '', 'teacher', '老師重設密碼', '成功', acc, '', 0]]); return { ok: true };
    }
    if (action === 'tplayers') {
      const ac = {}; Object.keys(A.accounts).forEach(a => ac[A.accounts[a].u] = a);
      return { ok: true, rows: Object.keys(B.rows).map(u => { const r = B.rows[u]; return { id: u.slice(-6), n: r.n, acc: ac[u] || '', g: r.g || 0, x: r.x || 0, s: r.s || 0, ver: r.ver || 0, t: r.t || 0, v: r.v || 2 }; }) };
    }
    return null;
  });
}
/* 備份（玩家本人：要裝置金鑰） */
function backup6_(action, d) {
  const u = clean_(d.u, 40), k = String(d.k || ''); if (!ID_RE.test(u)) return { ok: false, err: 'bad id' };
  return lockOr_(() => {
    try {
      const P = sysRead_('players.json', PL0()), e = P.players[u]; if (!e) return { ok: false, err: 'nosave' };
      const o = saveLoad_(e, u); if (!keyOkS_(o, k, u)) return { ok: false, err: 'auth' }; if (!o._server.L) return { ok: false, err: 'nosave' };
      const F = DriveApp.getFolderById(e.bk);
      if (action === 'bklist') return { ok: true, list: bkList_(F).map(x => ({ id: x.id, name: x.name, kind: x.kind, t: x.t, size: x.size })) };
      if (action === 'bkmake') return { ok: true, id: bkMake_(e, u, o, ['manual', 'before-import'].indexOf(d.kind) >= 0 ? d.kind : 'manual') };
      if (action === 'bkrestore') {
        const hit = bkList_(F).find(x => x.id === String(d.id || '')); if (!hit) return { ok: false, err: 'nobk' };
        let Bk; try { Bk = JSON.parse(hit.file.getBlob().getDataAsString('UTF-8')); } catch (err) { return { ok: false, err: 'badbk' }; }
        if (!Bk || Bk.playerId !== u || !Bk.data) return { ok: false, err: 'badbk' };
        bkMake_(e, u, o, 'before-restore');
        const now = Date.now(), inc = cleanSave_(Bk.data), ft = {}; Object.keys(inc).forEach(f => ft[f] = now);
        const M = syMerge(o.data || {}, o._server.ft, inc, ft); o.data = M.save; o._server.ft = M.ft; o._server.ver += 1; saveStore_(e, o, dev_(d));
        logs_([[new Date(), u, e.n, dev_(d), '還原備份', '成功', hit.name, o._server.ver, 0]]);
        return { ok: true, v: SY_V, ver: o._server.ver, save: o.data, ft: o._server.ft, led: ledgerOut_(o._server.L) };
      }
      return { ok: false, err: 'bad action' };
    } catch (err) { return { ok: false, err: 'server', msg: String(err).slice(0, 120) }; }
  });
}
/* 排行榜（分頁、搜尋、我的名次、分類）：只回傳公開的遊戲資料 */
function lb_v3_(d) {
  const cat = ['adv', 'stars', 'badges', 'prog', 'sum', 'lv', 'nmunits', 'nmclear', 'nmstars'].indexOf(d.cat) >= 0 ? d.cat : 'adv';
  const per = Math.max(5, Math.min(50, Number(d.per) || 20)), me = clean_(d.me, 40), g = Math.round(Number(d.g)) || 0;
  const wk = WK_RE.test(String(d.wk || '')) ? String(d.wk) : d.wk === 'prev' ? wkKey_(Date.now() - 7 * 86400000) : wkKey_();
  const q = String(d.q || '').replace(/[<>"'&]/g, '').trim().slice(0, 12);
  const Bd = sysRead_('leaderboard.json', LB0()); let all = Object.keys(Bd.rows).map(u => Bd.rows[u]).filter(r => r.u && r.n);
  if (g) all = all.filter(r => (Number(r.g) || 0) === g);
  const lvKeys = {}; let lvKey = String(d.lv || '').slice(0, 40); const ranked = [], tail = [];
  all.forEach(r => {
    const base = { n: r.n, a: r.a || '', g: r.g || 0, x: r.x || 0, me: r.u === me ? 1 : 0, wb: r.wb || null };
    if (/^nm/.test(cat)) { const v = r.nm ? Number(r.nm[{ nmunits: 'u', nmclear: 'c', nmstars: 's' }[cat]]) || 0 : null; if (v == null) tail.push(Object.assign(base, { why: 'nosync' })); else ranked.push(Object.assign(base, { v: v, t: 0 })); return; }
    if (cat === 'adv') { ranked.push(Object.assign(base, { v: r.x || 0, t: 0 })); return; }
    if (cat === 'stars' || cat === 'badges') { const v = cat === 'stars' ? r.s : r.b; if (v == null) tail.push(Object.assign(base, { why: 'nosync' })); else ranked.push(Object.assign(base, { v: Number(v) || 0, t: 0 })); return; }
    const s = r.wk && r.wk[wk]; if (s && s.lv) Object.keys(s.lv).forEach(k2 => lvKeys[k2] = 1);
    if (!s) { tail.push(Object.assign(base, { why: 'nosync' })); return; }
    if (cat === 'prog') ranked.push(Object.assign(base, { v: s.prog || 0, t: 0 })); else if (cat === 'sum') ranked.push(Object.assign(base, { v: s.sum || 0, t: 0 })); else { base._s = s; tail.push(base); }
  });
  if (cat === 'lv') {
    const ks = Object.keys(lvKeys).sort(); if (!lvKey || !lvKeys[lvKey]) lvKey = lvKey || ks[0] || '';
    const t2 = tail.splice(0); t2.forEach(b => { const c = b._s && b._s.lv && b._s.lv[lvKey]; delete b._s; if (c) ranked.push(Object.assign(b, { v: Number(c.m) || 0, t: Number(c.t) || 0, y: c.y || 'std', tx: String(c.x || '') })); else tail.push(Object.assign(b, { why: b.why || 'notry' })); });
  }
  ranked.sort((a, b) => b.v - a.v || a.t - b.t || String(a.n).localeCompare(String(b.n)));
  let rk = 0; ranked.forEach((x, i) => { if (!i || x.v !== ranked[i - 1].v || x.t !== ranked[i - 1].t) rk = i + 1; x.r = rk; });
  tail.sort((a, b) => (a.why === b.why ? 0 : a.why === 'notry' ? -1 : 1) || String(a.n).localeCompare(String(b.n)));
  const rows = ranked.concat(tail), mi = rows.findIndex(x => x.me);
  const my = mi >= 0 ? Object.assign({}, rows[mi], { i: mi, page: Math.floor(mi / per), above: rows[mi].r > 1 ? (ranked.filter(x => x.r < rows[mi].r).slice(-1)[0] || {}).v : null }) : null;
  let view = rows; if (q) view = rows.filter(x => String(x.n).indexOf(q) >= 0);
  const pages = Math.max(1, Math.ceil(view.length / per)), page = d.page === 'me' && my && !q ? my.page : Math.max(0, Math.min(pages - 1, Math.round(Number(d.page)) || 0));
  return { ok: true, v: SY_V, cat: cat, wk: wk, lv: lvKey, lvs: Object.keys(lvKeys), total: view.length, all: rows.length, ranked: ranked.length, page: page, pages: pages, per: per, rows: view.slice(page * per, page * per + per), my: my, now: Date.now() };
}
/* 老師：讀取同步紀錄 */
function tlog_(d) {
  if (!TEACHER_PASSWORD || TEACHER_PASSWORD === '請改成你的密碼') return { ok: false, err: 'nokey' };
  if (String(d.k || '') !== TEACHER_PASSWORD) { Utilities.sleep(600); return { ok: false, err: 'key' }; }
  const all = sysRead_('sync_logs.json', { rows: [] }).rows || [], take = Math.max(10, Math.min(1000, Number(d.limit) || 300)), rows = all.slice(-take).reverse(), bad = rows.filter(r => r.res !== '成功');
  return { ok: true, rows: (d.all ? rows : bad).map(r => Object.assign({}, r, { u: String(r.u || '').slice(-6) })), total: all.length, bad: bad.length };
}
/* 大資料分段上傳（瀏覽器只能用網址傳送時）：每段先放快取，最後一段到了再組起來處理 */
function part_(p) {
  const id = String(p.id || '').replace(/[^a-z0-9]/gi, '').slice(0, 20), i = Math.round(Number(p.i)), n = Math.round(Number(p.n));
  if (!id || !(n >= 1 && n <= 400) || !(i >= 0 && i < n)) return { ok: false, err: 'bad part' };
  const C = CacheService.getScriptCache(); C.put('pt_' + id + '_' + i, String(p.p || ''), 900);
  if (i < n - 1) return { ok: true, part: i };
  const keys = []; for (let j = 0; j < n; j++) keys.push('pt_' + id + '_' + j);
  const got = C.getAll(keys), miss = keys.filter(k => got[k] == null); if (miss.length) return { ok: false, err: 'net', miss: miss.length };
  let d; try { d = JSON.parse(keys.map(k => got[k]).join('')); } catch (e) { return { ok: false, err: 'bad json' }; }
  C.removeAll(keys); return route_(d.action, d) || put_(d);
}
/* API 路由 */
function route_(action, d) {
  try {
    if (action === 'sync' || action === 'register' || action === 'profile' || action === 'save' || action === 'slog') return sync_(d, action);
    if (action === 'load') return sync_(d, 'load');
    if (action === 'put') return put_(d);
    if (action === 'bind' || action === 'claim') return acct_(action, d);
    if (action === 'login') return acct_('claim', d);
    if (action === 'lb') return lb_v3_(d);
    if (action === 'list') return { ok: true, v: 2, list: list_(), now: Date.now() };
    if (action === 'tsynclog') return tlog_(d);
    if (action === 'tlogin') return tLogin_(d);
    if (['tstudents', 'tstu', 'tlist', 'tmake', 'treset', 'tdrop', 'tadm', 'trename', 'tlogout', 'tdelstu', 'trenstu', 'tkey', 'tsubs', 'tsub', 'mbpreview'].indexOf(action) >= 0) return tDash_(action, d);
    if (['acreg', 'acpw', 'aclogin', 'tacreset', 'tplayers'].indexOf(action) >= 0) return acct6_(action, d);
    if (['bklist', 'bkmake', 'bkrestore'].indexOf(action) >= 0) return backup6_(action, d);
    if (action === 'ping') return { ok: true, v: SY_V, storage: 'drive', now: Date.now() };
    if (/^t?nm/.test(String(action || ''))) return nm_(action, d);
    if (action === 'ann') return { ok: true, list: (sysRead_('announcements.json', { list: [] }).list || []) };
    if (action === 'hsend' || action === 'hinbox') return soc_(action, d);
    if (action === 'xylink' || action === 'xypull' || action === 'xyfind') return xy_(action, d);
  } catch (err) { return { ok: false, err: 'server', msg: String(err).slice(0, 120) }; }
  return null;
}
/* 給檢測區用：用金鑰確認學生身分；學生名單 */
function authKey_(u, k) { if (!ID_RE.test(u)) return false; const P = sysRead_('players.json', PL0()), e = P.players[u]; if (!e) return true; try { return keyOkS_(saveLoad_(e, u), k, u); } catch (err) { return false; } }
/* 小屋按讚・留言：social_<uid>.json 存 { list:[{t,n,u6,type,v}], likes, likers } */
function soc_(action, d) {
  return lockOr_(() => {
    const u = clean_(d.u, 40), k = String(d.k || '').slice(0, 64);
    if (!ID_RE.test(u)) return { ok: false, err: 'bad id' };
    const P = sysRead_('players.json', PL0()), B = sysRead_('leaderboard.json', LB0()), A = sysRead_('accounts.json', AC0());
    const e = findPlayer_(P, B, A, u, false); if (!e) return { ok: false, err: 'norow' };
    if (!k || !keyOkS_(saveLoad_(e, u), k, u)) return { ok: false, err: 'auth' };
    const file = x => 'social_' + x + '.json';
    if (action === 'hinbox') {
      const S = sysRead_(file(u), { list: [], likes: 0, likers: {} });
      return { ok: true, likes: S.likes || 0, list: (S.list || []).slice(-30).reverse() };
    }
    const to = clean_(d.to, 40);
    if (!ID_RE.test(to)) return { ok: false, err: 'bad id' };
    if (to === u) return { ok: false, err: 'self' };
    if (!P.players[to]) return { ok: false, err: 'norow' };
    const type = d.type === 'like' ? 'like' : 'stamp', v = clean_(d.v, 4) || (type === 'like' ? '❤️' : '💌'), n = clean_(d.n, 6) || '同學';
    const S = sysRead_(file(to), { list: [], likes: 0, likers: {} });
    S.list = S.list || []; S.likers = S.likers || {};
    if (type === 'like') { if (S.likers[u]) return { ok: false, err: 'liked' }; S.likers[u] = 1; S.likes = (S.likes || 0) + 1; }
    S.list.push({ t: Date.now(), n: n, u6: u.slice(-6), type: type, v: v });
    S.list = S.list.slice(-60);
    sysWrite_(file(to), S);
    return { ok: true, likes: S.likes };
  });
}

/* ================= 老師專區：多老師帳號＋學生學習紀錄 =================
 * System/teachers.json：{ accounts: {帳號: {name,h,salt,ct,last,fail,lock,off}}, tokens: {tok:{acc,exp}} }
 * 管理員：帳號輸入 admin 或「管理員」＋ TEACHER_PASSWORD，可新增／停用其他老師帳號。
 * token 效期 14 天；老師帳號密碼只存加鹽雜湊。 */
const TCH0 = () => ({ v: 8, accounts: {}, tokens: {} });
const TCH_TOK_DAYS = 14, TCH_LOCK_MS = 600000;
function tch_() { return sysRead_('teachers.json', TCH0()); }
function tchSave_(T) { sysWrite_('teachers.json', T); }
function tTok_() { let s = 't'; for (let i = 0; i < 24; i++) s += 'abcdefghijkmnpqrstuvwxyz23456789'.charAt(Math.floor(Math.random() * 32)); return s; }
/* token → 登入中的老師（管理員是虛擬帳號）；順便清掉過期 token */
function tchMe_(T, tok) {
  const t = T.tokens[String(tok || '')]; if (!t) return null;
  if (t.exp < Date.now()) { delete T.tokens[tok]; tchSave_(T); return null; }
  if (t.acc === 'admin') return { acc: 'admin', name: '管理員', admin: true };
  const a = T.accounts[t.acc];
  return a && !a.off ? { acc: t.acc, name: a.name || t.acc, admin: !!a.admin } : null;
}
/* 老師登入：admin＋TEACHER_PASSWORD 是老師總管理員，其他帳號走 teachers.json（錯 5 次鎖 10 分鐘） */
function tLogin_(d) {
  const acc = String(d.acc || '').toLowerCase().trim(), pw = String(d.pw || ''), now = Date.now();
  const T = tch_(); let me = null;
  if (acc === 'admin' || acc === '管理員') {
    if (!TEACHER_PASSWORD || TEACHER_PASSWORD === '請改成你的密碼') return { ok: false, err: 'nokey' };
    if (pw !== TEACHER_PASSWORD) { Utilities.sleep(800); return { ok: false, err: 'pw' }; }
    me = { acc: 'admin', name: '管理員', admin: true };
  } else {
    const a = T.accounts[acc];
    if (!a || a.off) { Utilities.sleep(800); return { ok: false, err: 'pw' }; }
    if (a.lock > now) return { ok: false, err: 'locked', until: a.lock };
    if (pwHash_(pw, a.salt) !== a.h) { a.fail = (a.fail || 0) + 1; if (a.fail >= 5) { a.fail = 0; a.lock = now + TCH_LOCK_MS; } tchSave_(T); Utilities.sleep(800); return { ok: false, err: a.lock > now ? 'locked' : 'pw' }; }
    a.fail = 0; a.lock = 0; a.last = now;
    me = { acc: acc, name: a.name || acc, admin: !!a.admin };
  }
  const tok = tTok_();
  T.tokens[tok] = { acc: me.acc, exp: now + TCH_TOK_DAYS * 86400000 };
  Object.keys(T.tokens).forEach(k => { if (T.tokens[k].exp < now) delete T.tokens[k]; });
  tchSave_(T);
  return { ok: true, tok: tok, acc: me.acc, name: me.name, admin: me.admin, exp: T.tokens[tok].exp };
}
/* 老師專區 API（全部要 token；帳號管理再要 admin） */
function tDash_(action, d) {
  return lockOr_(() => {
    const T = tch_(), me = tchMe_(T, d.tok), now = Date.now();
    if (!me) { Utilities.sleep(400); return { ok: false, err: 'login' }; }
    if (action === 'tlogout') { delete T.tokens[String(d.tok || '')]; tchSave_(T); return { ok: true }; }
    /* 全班總表：每位學生一列（暱稱、年級、經驗、星數、最後同步、金鑰狀態） */
    if (action === 'tstudents') {
      const B = sysRead_('leaderboard.json', LB0()), P = sysRead_('players.json', PL0());
      const rows = Object.keys(B.rows).map(u => { const r = B.rows[u], e = P.players[u] || {};
        return { u: u, n: r.n, a: r.a || '', g: r.g || 0, x: r.x || 0, s: r.s == null ? null : r.s, b: r.b == null ? null : r.b, c: r.c == null ? null : r.c, t: r.t || 0, ver: r.ver || 0, code: !!e.code }; })
        .filter(r => r.n).sort((a, b) => b.t - a.t || String(a.n).localeCompare(String(b.n)));
      return { ok: true, me: me.name, admin: me.admin, total: rows.length, rows: rows, now: now };
    }
    /* 個人明細：只回傳學習相關欄位（家具擺設、操作佇列等不回傳） */
    if (action === 'tstu') {
      const u = String(d.u || ''); if (!ID_RE.test(u)) return { ok: false, err: 'bad id' };
      const P = sysRead_('players.json', PL0()), e = P.players[u]; if (!e) return { ok: false, err: 'norow' };
      const o = saveLoad_(e, u), B = sysRead_('leaderboard.json', LB0());
      const KEEP = ['name', 'avatar', 'grade', 'xp', 'leaves', 'best', 'rec', 'weekly', 'lastWeek', 'sign', 'exam', 'nonMath', 'xpDone', 'xpTest', 'daily', 'md', 'badges', 'badgePin', 'items', 'owned', 'nameLocked', 'resume', 'quest', 'farm', 'bag', 'placed'];
      const data = {}; KEEP.forEach(f => { if (o.data && o.data[f] !== undefined) data[f] = o.data[f]; });
      return { ok: true, u: u, n: e.n, code: e.code || '', acc: e.acc || '', nt: e.nt || 0,
        data: data, led: o._server.L ? ledgerOut_(o._server.L) : null, ver: o._server.ver || 0, updatedAt: o.updatedAt || '',
        rec: B.rows[u] ? pubRow_(B.rows[u]) : null, ops: (o._server.opslog || []).slice(-40) };
    }
    /* 活動預覽：管理員輸入口令，伺服器端比對後回傳預覽模式（口令不進公開的前端程式碼） */
    if (action === 'mbpreview') {
      if (!me.admin) return { ok: false, err: 'admin' };
      const pvw = String(d.pw || '');
      const mode = pvw === MBPREV_PW_1218 ? '1218' : pvw === MBPREV_PW_1225 ? '1225' : '';
      if (!mode) { Utilities.sleep(600); return { ok: false, err: 'pw' }; }
      return { ok: true, mode: mode };
    }
    /* 老師 token 換檢測區密碼：登入老師專區後，出卷／派卷／指派都不需要再打密碼 */
    if (action === 'tkey') {
      if (!TEACHER_PASSWORD || TEACHER_PASSWORD === '請改成你的密碼') return { ok: false, err: 'nokey' };
      return { ok: true, k: TEACHER_PASSWORD };
    }
    /* 這位學生的雲端考卷列表＋完整作答（逐題答案＋批改），老師專區直接看，不用翻雲端 */
    if (action === 'tsubs') {
      const u = String(d.u || ''); if (!ID_RE.test(u)) return { ok: false, err: 'bad id' };
      const zh = {}; Object.keys(SUB_ZH).forEach(x => zh[SUB_ZH[x]] = x);
      const rows = cxRows_('雲端作答', SUB_H).rows.filter(r => r[0] && String(r[3]) === u)
        .map(r => ({ sid: String(r[0]), examId: String(r[1]), title: String(r[2]), status: zh[String(r[6])] || String(r[6]), score: r[7] === '' ? null : Number(r[7]), total: Number(r[8]) || 0, upd: r[10] instanceof Date ? r[10].getTime() : 0, rounds: Number(r[11]) || 0, folder: String(r[15] || '') }));
      rows.sort((a, b) => b.upd - a.upd);
      return { ok: true, subs: rows.slice(0, 30) };
    }
    if (action === 'tsub') {
      const t = cxRows_('雲端作答', SUB_H), i = cxFind_(t.rows, 0, String(d.sid || '')); if (i < 0) return { ok: false, err: 'nosub' };
      const sub = cxJson_(String(t.rows[i][13]));
      (sub.rounds || []).forEach(r2 => { r2.ink = !!(r2.strokes && (Array.isArray(r2.strokes) ? r2.strokes.length : Object.keys(r2.strokes).length)); r2.strokes = null; });
      const te = cxRows_('雲端檢測卷', CX_H), ei = cxFind_(te.rows, 0, sub.examId);
      const ex = ei >= 0 ? cxJson_(String(te.rows[ei][9])) : null;
      return { ok: true, sub: sub, folder: String(t.rows[i][15] || ''),
        exam: ex ? { title: ex.title, kind: ex.kind, pages: ex.pages || 0, items: (ex.items || []).map(it => ({ no: it.no, text: it.text, answer: it.answer, points: it.points, concept: it.concept })) } : null };
    }
    /* ---------- 管理員：老師帳號管理 ---------- */
    if (!me.admin) return { ok: false, err: 'admin' };
    if (action === 'tlist') {
      return { ok: true, rows: Object.keys(T.accounts).map(a => { const x = T.accounts[a]; return { acc: a, name: x.name || '', ct: x.ct || 0, last: x.last || 0, off: !!x.off, admin: !!x.admin }; }).sort((a, b) => a.acc.localeCompare(b.acc)) };
    }
    if (action === 'tmake') {
      const acc = String(d.acc || '').toLowerCase().trim(), pw = String(d.pw || ''), name = clean_(d.name, 12) || acc;
      if (!ACC_RE.test(acc) || acc === 'admin') return { ok: false, err: 'accfmt' };
      if (T.accounts[acc]) return { ok: false, err: 'taken' };
      if (pw.length < 6 || pw.length > 40) return { ok: false, err: 'pwlen' };
      const s = salt_(); T.accounts[acc] = { name: name, h: pwHash_(pw, s), salt: s, ct: now, last: 0, fail: 0, lock: 0, admin: !!d.adm };
      tchSave_(T); logs_([[new Date(), '', '', 'teacher', '新增老師帳號', '成功', acc, '', 0]]);
      return { ok: true, acc: acc };
    }
    if (action === 'treset') {
      const a = T.accounts[String(d.acc || '')], pw = String(d.pw || ''); if (!a) return { ok: false, err: 'noacc' };
      if (pw.length < 6 || pw.length > 40) return { ok: false, err: 'pwlen' };
      a.salt = salt_(); a.h = pwHash_(pw, a.salt); a.fail = 0; a.lock = 0; tchSave_(T);
      logs_([[new Date(), '', '', 'teacher', '重設老師密碼', '成功', String(d.acc || ''), '', 0]]);
      return { ok: true };
    }
    if (action === 'tdrop') {
      const acc = String(d.acc || ''), a = T.accounts[acc]; if (!a) return { ok: false, err: 'noacc' };
      a.off = !d.on; Object.keys(T.tokens).forEach(k => { if (T.tokens[k].acc === acc) delete T.tokens[k]; });
      tchSave_(T); logs_([[new Date(), '', '', 'teacher', a.off ? '停用老師帳號' : '啟用老師帳號', '成功', acc, '', 0]]);
      return { ok: true, off: !!a.off };
    }
    if (action === 'tadm') {
      const acc = String(d.acc || ''), a = T.accounts[acc]; if (!a) return { ok: false, err: 'noacc' };
      a.admin = !!d.on; tchSave_(T);
      logs_([[new Date(), '', '', 'teacher', a.admin ? '設為管理員' : '取消管理員', '成功', acc, '', 0]]);
      return { ok: true, admin: a.admin };
    }
    if (action === 'trename') {
      const acc = String(d.acc || ''), a = T.accounts[acc]; if (!a) return { ok: false, err: 'noacc' };
      a.name = clean_(d.name, 12) || acc; tchSave_(T);
      logs_([[new Date(), '', '', 'teacher', '修改老師名稱', '成功', acc + '→' + a.name, '', 0]]);
      return { ok: true };
    }
    /* 刪除學生：排行榜列＋players.json＋帳號綁定＋Drive 存檔資料夾整個丟垃圾桶；可傳 d.u 單筆或 d.us 陣列批量 */
    if (action === 'tdelstu') {
      const us = (Array.isArray(d.us) ? d.us : [d.u]).map(x => String(x || '')).filter(x => ID_RE.test(x)).slice(0, 100);
      if (!us.length) return { ok: false, err: 'bad id' };
      const P = sysRead_('players.json', PL0()), B = sysRead_('leaderboard.json', LB0()), A = sysRead_('accounts.json', AC0());
      const gone = [];
      us.forEach(u => {
        const e = P.players[u]; if (!e) return;
        const nm = e.n || u;
        if (e.acc && A.accounts[e.acc]) delete A.accounts[e.acc];
        Object.keys(A.accounts).forEach(k => { if (A.accounts[k].u === u) delete A.accounts[k]; });
        delete B.rows[u]; delete P.players[u];
        try { if (e.f) DriveApp.getFolderById(e.f).setTrashed(true); } catch (err) {}
        logs_([[new Date(), u, '', 'teacher', '刪除學生', '成功', me.acc + '→' + nm, '', 0]]);
        gone.push(nm);
      });
      if (!gone.length) return { ok: false, err: 'norow' };
      sysWrite_('leaderboard.json', B); sysWrite_('players.json', P); sysWrite_('accounts.json', A);
      return { ok: true, u: us[0], n: gone[0], removed: gone };
    }
    /* 老師改學生名稱：players.json＋排行榜列＋學生雲端存檔。存檔的 nameLocked 提到 2，避免學生裝置的舊名稱下次同步又蓋回來 */
    if (action === 'trenstu') {
      const u = String(d.u || ''); if (!ID_RE.test(u)) return { ok: false, err: 'bad id' };
      const name = clean_(d.name, 12); if (!name) return { ok: false, err: 'bad name' };
      const P = sysRead_('players.json', PL0()), e = P.players[u]; if (!e) return { ok: false, err: 'norow' };
      const B = sysRead_('leaderboard.json', LB0()), old = e.n || u;
      e.n = name; if (B.rows[u]) B.rows[u].n = name;
      try { const o = saveLoad_(e, u); if (o && o.data) { o.data.name = name; o.data.nameLocked = Math.max(+o.data.nameLocked || 1, 2); o._server.ver += 1; saveStore_(e, o, (o.deviceId || '')); } } catch (err) {}
      sysWrite_('leaderboard.json', B); sysWrite_('players.json', P);
      logs_([[new Date(), u, '', 'teacher', '修改學生名稱', '成功', old + '→' + name, '', 0]]);
      return { ok: true, u: u, n: name };
    }
    return { ok: false, err: 'bad action' };
  });
}

/* ================= 非數探索島：教材（雲端硬碟 教材/非數/…）與學習紀錄 ================= */
const nmDir_ = sub => dFolder_('D_NM_' + sub, () => { const nm = dSub_(dSub_(root_(), '教材'), '非數'); return sub === 'root' ? nm : dSub_(nm, sub); });
function nmIdxRead_() { const F = nmDir_('root'), it = F.searchFiles('title = "教材索引.json"'); if (!it.hasNext()) return { f: null, idx: { v: 1, list: [] } }; const f = it.next(); try { return { f: f, idx: JSON.parse(f.getBlob().getDataAsString('UTF-8')) }; } catch (e) { return { f: f, idx: { v: 1, list: [] } }; } }
function nmIdxWrite_(R) { const txt = JSON.stringify(R.idx); if (R.f) R.f.setContent(txt); else nmDir_('root').createFile('教材索引.json', txt, 'application/json'); }
function nmFile_(folder, name, obj, id) { const txt = JSON.stringify(obj); if (id) { try { const f = DriveApp.getFileById(id); if (!f.isTrashed()) { f.setContent(txt); return id; } } catch (e) {} } return folder.createFile(name, txt, 'application/json').getId(); }
const nmTeacherOk_ = d => TEACHER_PASSWORD && TEACHER_PASSWORD !== '請改成你的密碼' && String(d.k || '') === TEACHER_PASSWORD;
function nmAlts_(it) {
  const a = String(it.answer == null ? '' : it.answer).trim(); if (!a) return [];
  if (it.type === 'multi') return [a.split(/[,，、\s]+/).filter(String).map(x => x.toUpperCase()).sort().join(',')];
  if (it.type === 'tf') return [/^(o|對|是|true|○|⭕)$/i.test(a) ? 'O' : 'X'];
  return a.split('|').map(x => x.trim()).filter(String);
}
function nmIssues_(it, mat) {
  const L = []; if (!String(it.text || '').trim() && !it.img) L.push('缺題目');
  if (['choice', 'multi', 'order'].indexOf(it.type) >= 0 && !(it.options || []).length) L.push('缺選項');
  if (it.type === 'match' && !(it.pairs && it.pairs.left && it.pairs.left.length)) L.push('缺配對內容');
  if (it.type !== 'manual' && !nmAlts_(it).length) L.push('缺答案');
  if (it.group && !(mat.groups && mat.groups[it.group])) L.push('題組條件遺失');
  return L;
}
function nmClean_(m) {
  const T = ['choice', 'multi', 'tf', 'order', 'match', 'text', 'manual'], s = (x, n) => String(x == null ? '' : x).slice(0, n);
  const mat = { id: s(m.id, 40).replace(/[^\w-]/g, '') || 'nm' + Date.now().toString(36), title: s(m.title, 60), grade: Math.max(1, Math.min(6, Math.round(Number(m.grade)) || 1)), vol: s(m.vol, 20), order: Number(m.order) || 0, status: m.status === 'published' ? 'published' : 'draft', src: m.src || null, groups: {}, units: [] };
  Object.keys(m.groups || {}).slice(0, 500).forEach(g => { const x = m.groups[g] || {}; mat.groups[s(g, 30)] = { text: s(x.text, 4000), img: s(x.img, 80), table: Array.isArray(x.table) ? x.table.slice(0, 40) : null }; });
  (m.units || []).slice(0, 300).forEach((u, ui) => mat.units.push({ id: s(u.id, 30) || 'u' + (ui + 1), no: s(u.no, 10), title: s(u.title, 60) || '單元' + (ui + 1), chapters: (u.chapters || [{ id: 'c1', title: '', items: u.items || [] }]).slice(0, 50).map((c, ci) => ({ id: s(c.id, 30) || 'c' + (ci + 1), title: s(c.title, 60),
    items: (c.items || []).slice(0, 500).map((it, ii) => ({ id: s(it.id, 30) || 'q' + (ii + 1), no: s(it.no, 10), type: T.indexOf(it.type) >= 0 ? it.type : 'text', text: s(it.text, 6000), img: s(it.img, 80), table: Array.isArray(it.table) ? it.table.slice(0, 40) : null, options: Array.isArray(it.options) ? it.options.slice(0, 12).map(o => ({ k: s(o.k, 10), t: s(o.t, 400), img: s(o.img, 80) })) : [], pairs: it.pairs && Array.isArray(it.pairs.left) ? { left: it.pairs.left.slice(0, 12).map(x => s(x, 200)), right: (it.pairs.right || []).slice(0, 12).map(x => s(x, 200)) } : null, answer: s(it.answer, 400), level: it.level === 'adv' ? 'adv' : 'base', group: s(it.group, 30), tnote: s(it.tnote || it.explain, 4000) })) })) }));
  return mat;
}
function nmPub_(mat) {   /* 學生版：拿掉答案和老師說明，只留答案雜湊 */
  let ok = 0, todo = 0;
  const pub = JSON.parse(JSON.stringify(mat)); delete pub.src;
  pub.units.forEach(u => u.chapters.forEach(c => c.items.forEach(it => { const salt = mat.id + ':' + it.id, alts = nmAlts_(it); it.salt = salt; it.ah = alts.map(a => nmHash(salt, a)); if (nmIssues_(it, mat).length) todo++; else ok++; delete it.answer; delete it.tnote; })));
  return { pub: pub, ok: ok, todo: todo };
}
function nm_(action, d) {
  try {
    if (action === 'nmidx') { const R = nmIdxRead_(), ann = (sysRead_('announcements.json', { list: [] }).list || []).filter(a => a.cat === 'nm').slice(-5); return { ok: true, list: R.idx.list.filter(x => x.status === 'published').map(x => ({ id: x.id, title: x.title, grade: x.grade, vol: x.vol, order: x.order || 0, ver: x.ver, units: x.units })), ann: ann }; }
    if (action === 'nmget') { const x = nmIdxRead_().idx.list.find(m => m.id === String(d.id || '') && m.status === 'published'); if (!x || !x.pub) return { ok: false, err: 'nomat' }; const mat = dRead_(x.pub); mat.ver = x.ver; return { ok: true, mat: mat }; }
    if (action === 'nmimg') { const f = DriveApp.getFileById(String(d.id || '')), P = f.getParents(); if (!P.hasNext() || P.next().getId() !== nmDir_('圖片素材').getId()) return { ok: false, err: 'noimg' }; const b = f.getBlob(); return { ok: true, data: 'data:' + b.getContentType() + ';base64,' + Utilities.base64Encode(b.getBytes()) }; }
    if (action === 'nmrev') { const x = nmIdxRead_().idx.list.find(m => m.id === String(d.mat || '') && m.status === 'published'); if (!x) return { ok: false, err: 'nomat' }; const mat = dRead_(x.file); let hit = null; mat.units.forEach(u => u.chapters.forEach(c => c.items.forEach(it => { if (it.id === String(d.item || '')) hit = it; })));
      if (!hit) return { ok: false, err: 'noitem' }; const alts = nmAlts_(hit); let show = alts.join(' 或 ');
      if (hit.type === 'choice' || hit.type === 'multi') show = alts[0].split(',').map(k => { const o = (hit.options || []).find(o => String(o.k).toUpperCase() === k.toUpperCase()); return o ? '(' + o.k + ') ' + (o.t || '') : k; }).join('、');
      if (hit.type === 'order') show = alts[0].split(',').map(k => { const o = (hit.options || []).find(o => o.k === k); return o ? o.t || o.k : k; }).join(' → ');
      if (hit.type === 'match' && hit.pairs) show = alts[0].split(',').map((r, i) => hit.pairs.left[i] + ' ↔ ' + (hit.pairs.right[+r] || '')).join('；');
      if (hit.type === 'tf') show = alts[0] === 'O' ? '對' : '不對';
      return { ok: true, answer: show }; }
    if (!TEACHER_PASSWORD || TEACHER_PASSWORD === '請改成你的密碼') return { ok: false, err: 'nokey' };
    if (!nmTeacherOk_(d)) { Utilities.sleep(500); return { ok: false, err: 'key' }; }
    return lockOr_(() => {
      if (action === 'tnmlist') return { ok: true, list: nmIdxRead_().idx.list };
      if (action === 'tnmget') { const x = nmIdxRead_().idx.list.find(m => m.id === String(d.id || '')); if (!x) return { ok: false, err: 'nomat' }; const mat = dRead_(x.file); try { const t = dRead_(x.tea); mat.units.forEach(u => u.chapters.forEach(c => c.items.forEach(it => { const k = u.id + '/' + it.id; if (t.notes && t.notes[k]) it.tnote = t.notes[k]; }))); } catch (e) {} return { ok: true, mat: mat }; }
      if (action === 'tnmput') {
        const mat = nmClean_(d.mat || {}), R = nmIdxRead_(); let x = R.idx.list.find(m => m.id === mat.id);
        const notes = {}; mat.units.forEach(u => u.chapters.forEach(c => c.items.forEach(it => { if (it.tnote) notes[u.id + '/' + it.id] = it.tnote; delete it.tnote; })));
        const P = nmPub_(mat), issues = P.todo;
        if (!x) { x = { id: mat.id }; R.idx.list.push(x); }
        x.title = mat.title; x.grade = mat.grade; x.vol = mat.vol; x.order = mat.order; x.units = mat.units.length; x.issues = issues; x.status = mat.status; x.ver = (Number(x.ver) || 0) + 1; x.upd = Date.now(); x.src = mat.src;
        x.file = nmFile_(nmDir_('題庫'), mat.id + '.json', mat, x.file); x.tea = nmFile_(nmDir_('教師版'), mat.id + '_教師版.json', { id: mat.id, notes: notes }, x.tea);
        if (mat.status === 'published') { x.pub = nmFile_(nmDir_('題庫'), mat.id + '_學生版.json', P.pub, x.pub); const A = sysRead_('announcements.json', { v: 7, list: [] }); A.list = (A.list || []).concat([{ cat: 'nm', t: Date.now(), title: '非數教材更新：' + mat.title }]).slice(-100); sysWrite_('announcements.json', A); }
        nmIdxWrite_(R); return { ok: true, id: mat.id, ok_items: P.ok, todo: P.todo };
      }
      if (action === 'tnmdel') { const R = nmIdxRead_(), x = R.idx.list.find(m => m.id === String(d.id || '')); if (x) { ['file', 'pub', 'tea'].forEach(k => { try { if (x[k]) DriveApp.getFileById(x[k]).setTrashed(true); } catch (e) {} }); R.idx.list = R.idx.list.filter(m => m !== x); nmIdxWrite_(R); } return { ok: true }; }
      if (action === 'tnmimg' || action === 'tnmfile') { const m = String(d.data || '').match(/^data:([\w\/.+-]+);base64,(.+)$/); if (!m) return { ok: false, err: 'bad data' }; if (action === 'tnmimg' && !/^image\//.test(m[1])) return { ok: false, err: 'img' };
        const name = String(d.name || 'file').replace(/[\\/:*?"<>|]/g, '').slice(0, 80) || 'file', f = nmDir_(action === 'tnmimg' ? '圖片素材' : '原始教材').createFile(Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], name)); return { ok: true, id: f.getId() }; }
      if (action === 'tnmrep') { const B = sysRead_('leaderboard.json', LB0()); return { ok: true, rows: Object.keys(B.rows).map(u => B.rows[u]).filter(r => r.nmd && Object.keys(r.nmd).length).map(r => ({ n: r.n, g: r.g, nmd: r.nmd })) }; }
      return { ok: false, err: 'bad action' };
    });
  } catch (err) { return { ok: false, err: 'server', msg: String(err).slice(0, 120) }; }
}
/* 從存檔整理非數排行資料（完成單元、通關數、探索星星）、學習摘要（老師看）、佩戴中的徽章（公開） */
function nmStat_(sv) {
  const s = sv && sv.nonMath; if (!s || typeof s !== 'object') return null;
  const B = s.badges || {}, unit = Object.keys(B).filter(k => /^nmu_/.test(k)), stars = unit.reduce((a, k) => a + Math.max(0, Math.min(3, Number(B[k].tier) || 0)), 0);
  const nmd = {}; Object.keys(s.sum || {}).slice(0, 800).forEach(k => { if (!/^nmu_[\w]{1,80}$/.test(k)) return; const x = s.sum[k] || {}; nmd[k] = { acc: x.acc == null ? null : Math.max(0, Math.min(100, Number(x.acc) || 0)), rc: x.rc == null ? null : Math.max(0, Math.min(100, Number(x.rc) || 0)), adv: Math.max(0, Math.min(100, Number(x.adv) || 0)), tier: Math.max(0, Math.min(3, Number((B[k] || {}).tier) || 0)), g: Number(x.g) || 0 }; });
  const w = s.wear && /^nb\d_\d{1,2}$/.test(String(s.wear.img || '')) && B[s.wear.b] ? { img: String(s.wear.img), n: String(s.wear.n || '').replace(/[<>"&]/g, '').slice(0, 20), tier: Math.max(1, Math.min(4, Number(s.wear.tier) || 1)), hue: Math.round(Number(s.wear.hue) || 0) % 360 } : null;
  return { nm: { u: unit.filter(k => (B[k].tier || 0) >= 1).length, c: Object.keys(s.done || {}).length, s: stars + Object.keys(B).filter(k => !/^nmu_/.test(k)).length * 4 }, nmd: nmd, wb: w };
}

/* ================= 學習檢測區 ================= */
/* 「指派」工作表：每列一份指派（JSON）；「檢測作答」工作表：每位學生每份卷一列 */
const ASG_H = ['指派編號', '類型', '名稱／練習', '對象', '內容(JSON)', '建立時間'];
const ATT_H = ['學生編號', '學生', '指派編號', '卷別', '狀態', '答對', '題數', '做到第幾題', '作答內容(JSON)', '更新時間'];
function asgAll_() {
  const sh = exSheet_('指派', ASG_H), n = sh.getLastRow() - 1;
  return n > 0 ? sh.getRange(2, 1, n, 5).getValues().map(r => { try { return JSON.parse(r[4]); } catch (e) { return null; } }).filter(Boolean) : [];
}
function attAll_() {
  const sh = exSheet_('檢測作答', ATT_H), n = sh.getLastRow() - 1;
  return n > 0 ? sh.getRange(2, 1, n, 10).getValues().filter(r => r[0]).map(r => { let data = null; try { data = r[8] ? JSON.parse(r[8]) : null; } catch (e) {} return { u: String(r[0]), name: String(r[1]), aid: String(r[2]), paper: String(r[3]), status: String(r[4]), score: Number(r[5]) || 0, n: Number(r[6]) || 0, idx: Number(r[7]) || 0, data: data }; }) : [];
}
function exam_(action, d) {
  if (action === 'asg') {           // 學生：讀取指派給自己的檢測與自己的進度
    const u = clean_(d.u, 40); if (!/^u[a-z0-9]{6,39}$/.test(u)) return { ok: false, err: 'bad id' };
    const asg = asgAll_().filter(a => a.to === 'all' || (a.to || []).indexOf(u) >= 0).map(a => { const c = JSON.parse(JSON.stringify(a)); const mine = (c.per || {})[u]; c.per = {}; if (mine) c.per[u] = mine; delete c.to; c.to = 'me'; return c; });
    const att = attAll_().filter(x => x.u === u).map(x => ({ aid: x.aid, paper: x.paper, status: x.status, score: x.score, n: x.n, idx: x.idx }));
    return { ok: true, asg: asg, att: att };
  }
  if (action === 'save') {          // 學生：自動儲存進度／交卷
    const u = clean_(d.u, 40); if (!/^u[a-z0-9]{6,39}$/.test(u)) return { ok: false, err: 'bad id' };
    const aid = clean_(d.aid, 30), paper = /^[ABP]$/.test(d.paper) ? d.paper : 'A';
    const row = [u, clean_(d.name, 6), aid, paper, d.status === 'done' ? 'done' : 'doing', Math.max(0, Math.min(50, Number(d.score) || 0)), Math.max(0, Math.min(50, Number(d.n) || 0)), Math.max(0, Math.min(50, Number(d.idx) || 0)), d.data ? JSON.stringify(d.data).slice(0, 40000) : '', new Date()];
    const lock = LockService.getScriptLock(); lock.waitLock(10000);
    try {
      const sh = exSheet_('檢測作答', ATT_H), n = sh.getLastRow() - 1;
      const keys = n > 0 ? sh.getRange(2, 1, n, 4).getValues().map(r => r[0] + '|' + r[2] + '|' + r[3]) : [];
      const i = keys.indexOf(u + '|' + aid + '|' + paper);
      if (i >= 0) { const old = sh.getRange(i + 2, 5).getValue(); if (old === 'done' && row[4] !== 'done') return { ok: true, kept: 1 }; sh.getRange(i + 2, 1, 1, 10).setValues([row]); }
      else sh.appendRow(row);
    } finally { lock.releaseLock(); }
    return { ok: true };
  }
  // 以下是老師功能：需要密碼
  if (TEACHER_PASSWORD === '請改成你的密碼' || !TEACHER_PASSWORD) return { ok: false, err: 'nokey' };
  if (String(d.k || '') !== TEACHER_PASSWORD) return { ok: false, err: 'key' };
  if (action === 'tdata') {
    const students = list_().map(r => ({ u: r.u, n: r.n }));
    return { ok: true, asg: asgAll_(), att: attAll_(), students: students };
  }
  if (action === 'tset' || action === 'tdel') {
    const a = d.asg || {}, id = clean_(a.id || d.id, 30); if (!id) return { ok: false, err: 'no id' };
    const lock = LockService.getScriptLock(); lock.waitLock(10000);
    try {
      const sh = exSheet_('指派', ASG_H), n = sh.getLastRow() - 1;
      const ids = n > 0 ? sh.getRange(2, 1, n, 1).getValues().map(r => String(r[0])) : [];
      const i = ids.indexOf(id);
      if (action === 'tdel') { if (i >= 0) sh.deleteRow(i + 2); return { ok: true }; }
      const row = [id, a.type === 'practice' ? '補強練習' : '檢測', clean_(a.title || a.set || a.unit, 30), a.to === 'all' ? '全班' : (a.to || []).length + ' 位', JSON.stringify(a).slice(0, 40000), new Date()];
      if (i >= 0) sh.getRange(i + 2, 1, 1, 6).setValues([row]); else sh.appendRow(row);
    } finally { lock.releaseLock(); }
    return { ok: true };
  }
  return { ok: false, err: 'bad action' };
}

/* ================= 正式檢測區：交卷自動存到 Google 雲端硬碟 ================= */
const FM_H = ['上傳時間', '帳號編號', '學生', '班級', '檢測卷', '版本', '方式', '檢測時間', '得分', '總分', '狀態', 'PDF 連結', '玩家資料夾', '作答編號', '各題得分'];
function fmRoot_() {
  if (EXAM_FOLDER_ID) return DriveApp.getFolderById(EXAM_FOLDER_ID);
  const pr = PropertiesService.getScriptProperties(), id = pr.getProperty('FM_ROOT');
  if (id) { try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) {} }
  const f = DriveApp.createFolder('數學小森村・正式檢測成績'); pr.setProperty('FM_ROOT', f.getId()); return f;
}
function fmPlayer_(root, key, label) {
  const pr = PropertiesService.getScriptProperties(), pk = 'FM_P_' + root.getId().slice(-8) + '_' + key, id = pr.getProperty(pk);
  if (id) { try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) { if (f.getName() !== label) f.setName(label); return f; } } catch (e) {} }
  const f = root.createFolder(label); f.setDescription('數學小森村 ' + key); pr.setProperty(pk, f.getId()); return f;
}
function fmName_(s, max) { return String(s == null ? '' : s).replace(/[\\/:*?"<>|\r\n\t]/g, '').trim().slice(0, max); }
function fmup_(p) {
  const paper = p.u === 'paper', u = clean_(p.u, 40), name = fmName_(p.name, 12) || '同學';
  if (!paper && !/^u[a-z0-9]{6,39}$/.test(u)) return { ok: false, err: 'bad id' };
  const rid = String(p.rid || '').replace(/[^\w]/g, '').slice(0, 40); if (!rid) return { ok: false, err: 'no rid' };
  const html = String(p.html || ''); if (!html || html.length > 3000000) return { ok: false, err: 'size' };
  const title = fmName_(p.title, 60), score = Number(p.score) || 0, total = Number(p.total) || 0, pend = Math.max(0, Number(p.pend) || 0);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const root = fmRoot_();
    const key = paper ? 'paper_' + name : u, label = paper ? name + '（紙本）' : name + '（' + u.slice(-6) + '）';
    const folder = fmPlayer_(root, key, label);
    const tag = '[' + rid + ']', old = folder.searchFiles('title contains "' + rid + '"');
    while (old.hasNext()) { const x = old.next(); if (x.getName().indexOf(tag) >= 0) x.setTrashed(true); }
    const base = String(p.date || '').slice(0, 10) + ' ' + title + ' ' + score + '／' + total + '分' + (pend ? '（待批改' + pend + '題）' : '') + ' ' + tag;
    let file;
    try { file = folder.createFile(Utilities.newBlob(html, 'text/html', base + '.html').getAs('application/pdf').setName(base + '.pdf')); }
    catch (e) { file = folder.createFile(Utilities.newBlob(html, 'text/html', base + '.html')); }
    const sh = exSheet_('正式檢測成績', FM_H), n = sh.getLastRow() - 1;
    const row = [new Date(), paper ? '紙本' : u, name, fmName_(p.cls, 20), title, fmName_(p.vid, 30), p.src === 'paper' ? '紙本' : '線上', String(p.date || '').slice(0, 16), score, total,
      pend ? '待批改 ' + pend + ' 題' : '已批改', file.getUrl(), folder.getUrl(), rid, JSON.stringify(p.pts || []).slice(0, 2000)];
    const ids = n > 0 ? sh.getRange(2, 14, n, 1).getValues().map(r => String(r[0])) : [], i = ids.indexOf(rid);
    if (i >= 0) sh.getRange(i + 2, 1, 1, FM_H.length).setValues([row]); else sh.appendRow(row);
    return { ok: true, url: file.getUrl(), folder: folder.getUrl() };
  } finally { lock.releaseLock(); }
}
/* 想先測試雲端硬碟權限：在 Apps Script 上方選「fmTest」→ 執行，會在雲端建立資料夾和一個測試 PDF。 */
function fmTest() {
  const r = fmup_({ u: 'utest000000', name: '測試同學', rid: 'TEST', title: '測試檢測卷', date: '2026-01-01 00:00', score: 100, total: 100, html: '<h1>測試檢測卷</h1><p>如果看得到這份 PDF，雲端上傳設定就完成了。</p>' });
  Logger.log(JSON.stringify(r));
}

/* ================= 雲端檢測卷：出卷 → 作答 → 批改 → 退回訂正 → 回傳 ================= */
const CX_H = ['檢測卷編號', '標題', '狀態', '類型', '頁數', '題數', '總分', '更新時間', '資料夾', '內容檔', '對象', '設定'];
const SUB_H = ['作答編號', '檢測卷編號', '檢測卷', '帳號編號', '學生', '班級', '狀態', '得分', '總分', '第一次交卷', '最後更新', '訂正次數', '老師評語', '內容檔', 'PDF', '玩家資料夾'];
const SUB_ZH = { submitted: '已交卷，待批改', returned: '退回訂正', resubmitted: '已訂正，待檢查', done: '批改完成' };
function cxRoot_() { const r = fmRoot_(), it = r.getFoldersByName('雲端檢測卷'); return it.hasNext() ? it.next() : r.createFolder('雲端檢測卷'); }
function cxRows_(name, H) { const sh = exSheet_(name, H), n = sh.getLastRow() - 1; if (String(sh.getRange(1, H.length).getValue()) !== H[H.length - 1]) sh.getRange(1, 1, 1, H.length).setValues([H]).setFontWeight('bold').setBackground('#e4f3ff'); return { sh: sh, rows: n > 0 ? sh.getRange(2, 1, n, H.length).getValues() : [] }; }
function cxFind_(rows, col, v) { for (let i = 0; i < rows.length; i++) if (String(rows[i][col]) === String(v)) return i; return -1; }
function cxJson_(id) { return JSON.parse(DriveApp.getFileById(id).getBlob().getDataAsString('UTF-8')); }
function cxSaveJson_(folder, name, obj, id) {
  const txt = JSON.stringify(obj);
  if (id) { try { const f = DriveApp.getFileById(id); f.setContent(txt); if (f.getName() !== name) f.setName(name); return f; } catch (e) {} }
  return folder.createFile(name, txt, 'application/json');
}
function cxAuth_(u, k) {
  if (!/^u[a-z0-9]{6,39}$/.test(u)) return false;
  return authKey_(u, k);
}
function cxId_(p) { return p + Utilities.getUuid().replace(/-/g, '').slice(0, 10); }
function cxPdf_(folder, base, html, oldUrl) {
  if (!html) return '';
  if (oldUrl) { const m = String(oldUrl).match(/[-\w]{25,}/); if (m) { try { DriveApp.getFileById(m[0]).setTrashed(true); } catch (e) {} } }
  let f; try { f = folder.createFile(Utilities.newBlob(String(html).slice(0, 8000000), 'text/html', base + '.html').getAs('application/pdf').setName(base + '.pdf')); }
  catch (e) { f = folder.createFile(Utilities.newBlob(String(html), 'text/html', base + '.html')); }
  return f.getUrl();
}
function cx_(action, p, k) {
  const teacher = action.charAt(0) === 't';
  if (teacher) { if (TEACHER_PASSWORD === '請改成你的密碼' || !TEACHER_PASSWORD) return { ok: false, err: 'nokey' }; if (k !== TEACHER_PASSWORD) { Utilities.sleep(600); return { ok: false, err: 'key' }; } }
  const lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    /* ---------- 學生 ---------- */
    if (action === 'cxList') {
      const u = clean_(p.u, 40); if (!cxAuth_(u, String(p.k || ''))) return { ok: false, err: 'auth' };
      const E = cxRows_('雲端檢測卷', CX_H).rows.filter(r => r[0] && r[2] === 'open' && cxFor_(r[10], u)).map(r => Object.assign({ id: String(r[0]), title: String(r[1]), kind: String(r[3]), pages: Number(r[4]) || 0, items: Number(r[5]) || 0, total: Number(r[6]) || 0, upd: r[7] instanceof Date ? r[7].getTime() : Number(r[7]) || 0 }, cxMeta_(r[11])));
      const S = cxRows_('雲端作答', SUB_H).rows.filter(r => String(r[3]) === u).map(r => ({ sid: String(r[0]), examId: String(r[1]), title: String(r[2]), status: String(r[6]) === '' ? '' : Object.keys(SUB_ZH).filter(x => SUB_ZH[x] === String(r[6]))[0] || String(r[6]), score: r[7] === '' ? null : Number(r[7]), total: Number(r[8]) || 0, rounds: Number(r[11]) || 0, tcomment: String(r[12] || ''), upd: r[10] instanceof Date ? r[10].getTime() : 0 }));
      return { ok: true, exams: E, subs: S };
    }
    if (action === 'cxExam' || action === 'tcxExam') {
      const t = cxRows_('雲端檢測卷', CX_H), i = cxFind_(t.rows, 0, p.id); if (i < 0) return { ok: false, err: 'noexam' };
      if (!teacher && (t.rows[i][2] !== 'open' || !cxFor_(t.rows[i][10], clean_(p.u, 40)))) return { ok: false, err: 'closed' };
      return { ok: true, exam: Object.assign(cxJson_(String(t.rows[i][9])), cxMeta_(t.rows[i][11]), teacher ? { assign: cxAssign_(t.rows[i][10]), status: String(t.rows[i][2]) } : {}) };
    }
    if (action === 'cxPage' || action === 'tcxPage') {
      const t = cxRows_('雲端檢測卷', CX_H), i = cxFind_(t.rows, 0, p.id); if (i < 0) return { ok: false, err: 'noexam' };
      const ex = cxJson_(String(t.rows[i][9])), fid = (ex.pageIds || [])[Number(p.n) || 0]; if (!fid) return { ok: false, err: 'nopage' };
      const b = DriveApp.getFileById(fid).getBlob();
      return { ok: true, data: 'data:' + b.getContentType() + ';base64,' + Utilities.base64Encode(b.getBytes()) };
    }
    if (action === 'cxSub' || action === 'tcxSub') {
      const t = cxRows_('雲端作答', SUB_H), i = cxFind_(t.rows, 0, p.sid); if (i < 0) return { ok: false, err: 'nosub' };
      if (!teacher) { const u = clean_(p.u, 40); if (String(t.rows[i][3]) !== u || !cxAuth_(u, String(p.k || ''))) return { ok: false, err: 'auth' }; }
      return { ok: true, sub: cxJson_(String(t.rows[i][13])) };
    }
    if (action === 'cxSave') {        // 學生交卷（第一次）或交訂正
      const u = clean_(p.u, 40); if (!cxAuth_(u, String(p.k || ''))) return { ok: false, err: 'auth' };
      const te = cxRows_('雲端檢測卷', CX_H), ei = cxFind_(te.rows, 0, p.examId); if (ei < 0) return { ok: false, err: 'noexam' };
      const meta = cxMeta_(te.rows[ei][11]);
      if (!p.sid && meta.end && Date.now() > meta.end + 10 * 60000) return { ok: false, err: 'late' };
      if (!p.sid && (te.rows[ei][2] !== 'open' || !cxFor_(te.rows[ei][10], u))) return { ok: false, err: 'closed' };
      const t = cxRows_('雲端作答', SUB_H), name = fmName_(p.name, 12) || '同學', round = { t: Date.now(), kind: p.sid ? 'fix' : 'first', answers: p.answers || null, strokes: p.strokes || null, auto: p.auto || null };
      let i = p.sid ? cxFind_(t.rows, 0, p.sid) : -1, sub;
      if (p.sid && (i < 0 || String(t.rows[i][3]) !== u)) return { ok: false, err: 'nosub' };
      if (i >= 0) { sub = cxJson_(String(t.rows[i][13])); if (sub.status !== 'returned') return { ok: false, err: 'state', status: sub.status }; sub.rounds.push(round); sub.status = 'resubmitted'; }
      else sub = { id: cxId_('S'), examId: String(p.examId), title: String(te.rows[ei][1]), u: u, name: name, cls: fmName_(p.cls, 20), kind: String(te.rows[ei][3]), rounds: [round], reviews: [], status: 'submitted', score: p.score == null ? null : Number(p.score), total: Number(te.rows[ei][6]) || 0, created: Date.now() };
      sub.upd = Date.now(); if (p.score != null && !sub.reviews.length) sub.score = Number(p.score);
      const folder = fmPlayer_(fmRoot_(), u, name + '（' + u.slice(-6) + '）');
      const f = cxSaveJson_(folder, sub.title + ' 雲端作答 [' + sub.id + '].json', sub, i >= 0 ? String(t.rows[i][13]) : '');
      const pdf = cxPdf_(folder, Utilities.formatDate(new Date(), 'Asia/Taipei', 'yyyy-MM-dd') + ' ' + sub.title + '（' + (sub.rounds.length > 1 ? '訂正第' + (sub.rounds.length - 1) + '次' : '作答') + '） [' + sub.id + ']', p.html, i >= 0 ? t.rows[i][14] : '');
      const row = [sub.id, sub.examId, sub.title, u, name, sub.cls, SUB_ZH[sub.status], sub.score == null ? '' : sub.score, sub.total, i >= 0 ? t.rows[i][9] : new Date(), new Date(), sub.rounds.length - 1, i >= 0 ? t.rows[i][12] : '', f.getId(), pdf, folder.getUrl()];
      if (i >= 0) t.sh.getRange(i + 2, 1, 1, SUB_H.length).setValues([row]); else t.sh.appendRow(row);
      return { ok: true, sid: sub.id, status: sub.status };
    }
    /* ---------- 老師 ---------- */
    if (action === 'tcxPut') {        // 新增／更新雲端檢測卷（頁面圖另外用 tcxPagePut 上傳）
      const t = cxRows_('雲端檢測卷', CX_H), ex = p.exam || {}; let i = ex.id ? cxFind_(t.rows, 0, ex.id) : -1;
      if (!ex.id) ex.id = cxId_('C');
      const root = cxRoot_(), fit = root.getFoldersByName(ex.id), folder = fit.hasNext() ? fit.next() : root.createFolder(ex.id);
      if (i >= 0) { const old = cxJson_(String(t.rows[i][9])); if (!ex.pageIds) ex.pageIds = old.pageIds || [];
        else (old.pageIds || []).filter(x => x && ex.pageIds.indexOf(x) < 0).forEach(x => { try { DriveApp.getFileById(x).setTrashed(true); } catch (e) {} }); }
      ex.pageIds = (ex.pageIds || []).filter(String); ex.upd = Date.now(); delete ex.assign; delete ex.status;
      const assign = p.assign === undefined ? (i >= 0 ? String(t.rows[i][10] || 'all') : 'all') : (p.assign === 'all' || !Array.isArray(p.assign) ? 'all' : JSON.stringify(p.assign.map(x => clean_(x, 40)).filter(x => /^u[a-z0-9]{6,39}$/.test(x)).slice(0, 500)));
      const meta = JSON.stringify({ limit: Math.max(0, Math.min(600, Number(ex.limit) || 0)), start: Number(ex.start) || 0, end: Number(ex.end) || 0, showScore: ex.showScore !== false, tag: String(ex.tag || '').slice(0, 20) });
      const f = cxSaveJson_(folder, 'exam.json', ex, i >= 0 ? String(t.rows[i][9]) : '');
      const row = [ex.id, fmName_(ex.title, 80), p.open === undefined ? (i >= 0 ? t.rows[i][2] : 'closed') : (p.open ? 'open' : 'closed'), ex.kind === 'pages' ? 'pages' : 'items', ex.kind === 'pages' ? (ex.pages || ex.pageIds.length) : 0, (ex.items || []).length, Number(ex.total) || 0, new Date(), folder.getUrl(), f.getId(), assign, meta];
      if (i >= 0) t.sh.getRange(i + 2, 1, 1, CX_H.length).setValues([row]); else t.sh.appendRow(row);
      return { ok: true, id: ex.id };
    }
    if (action === 'tcxPagePut') {
      const t = cxRows_('雲端檢測卷', CX_H), i = cxFind_(t.rows, 0, p.id); if (i < 0) return { ok: false, err: 'noexam' };
      const m = String(p.data || '').match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/); if (!m) return { ok: false, err: 'img' };
      const ex = cxJson_(String(t.rows[i][9])), n = Number(p.n) || 0, root = cxRoot_(), fit = root.getFoldersByName(p.id), folder = fit.hasNext() ? fit.next() : root.createFolder(p.id);
      if (ex.pageIds[n]) { try { DriveApp.getFileById(ex.pageIds[n]).setTrashed(true); } catch (e) {} }
      ex.pageIds[n] = folder.createFile(Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], 'page-' + (n + 1) + '.' + m[1].split('/')[1])).getId();
      ex.upd = Date.now(); DriveApp.getFileById(String(t.rows[i][9])).setContent(JSON.stringify(ex));
      t.sh.getRange(i + 2, 5).setValue(ex.pageIds.filter(String).length); t.sh.getRange(i + 2, 8).setValue(new Date());
      return { ok: true, pid: ex.pageIds[n] };
    }
    if (action === 'tcxStatus') {
      const t = cxRows_('雲端檢測卷', CX_H), i = cxFind_(t.rows, 0, p.id); if (i < 0) return { ok: false, err: 'noexam' };
      t.sh.getRange(i + 2, 3).setValue(p.status === 'open' ? 'open' : 'closed'); return { ok: true };
    }
    if (action === 'tcxDel') {        // 刪除整份雲端檢測卷：卷面資料夾＋所有作答紀錄一起清
      const t = cxRows_('雲端檢測卷', CX_H), i = cxFind_(t.rows, 0, p.id); if (i < 0) return { ok: false, err: 'noexam' };
      const exId = String(t.rows[i][0]);
      try { const m = String(t.rows[i][8] || '').match(/[-\w]{25,}/); if (m) DriveApp.getFolderById(m[0]).setTrashed(true); } catch (e) {}
      try { DriveApp.getFileById(String(t.rows[i][9])).setTrashed(true); } catch (e) {}
      t.sh.deleteRow(i + 2);
      const s = cxRows_('雲端作答', SUB_H); let gone = 0;
      for (let j = s.rows.length - 1; j >= 0; j--) if (String(s.rows[j][1]) === exId) { try { DriveApp.getFileById(String(s.rows[j][13])).setTrashed(true); } catch (e) {} s.sh.deleteRow(j + 2); gone++; }
      return { ok: true, subs: gone };
    }
    if (action === 'tcxSubDel') {     // 刪除學生作答紀錄（單筆 sid 或批次 sids），連同內容檔與 PDF 丟資源回收桶
      const sids = (Array.isArray(p.sids) ? p.sids : [p.sid]).map(x => String(x || '')).filter(Boolean).slice(0, 200);
      const t = cxRows_('雲端作答', SUB_H); let gone = 0;
      for (let j = t.rows.length - 1; j >= 0 && sids.length; j--) if (sids.indexOf(String(t.rows[j][0])) >= 0) {
        try { DriveApp.getFileById(String(t.rows[j][13])).setTrashed(true); } catch (e) {}
        try { const m = String(t.rows[j][14] || '').match(/[-\w]{25,}/); if (m) DriveApp.getFileById(m[0]).setTrashed(true); } catch (e) {}
        t.sh.deleteRow(j + 2); gone++;
      }
      return { ok: true, n: gone };
    }
    if (action === 'tcxExams') {
      const S = cxRows_('雲端作答', SUB_H).rows;
      return { ok: true, exams: cxRows_('雲端檢測卷', CX_H).rows.filter(r => r[0]).map(r => ({ id: String(r[0]), title: String(r[1]), status: String(r[2]), kind: String(r[3]), pages: Number(r[4]) || 0, items: Number(r[5]) || 0, total: Number(r[6]) || 0, folder: String(r[8]), subs: S.filter(x => String(x[1]) === String(r[0])).length, assign: cxAssign_(r[10]), meta: cxMeta_(r[11]) })) };
    }
    if (action === 'tcxStudents') {
      const L = list_().map(r => ({ u: r.u, n: r.n, g: r.g, t: r.t })), seen = {}; L.forEach(x => seen[x.u] = 1);
      cxRows_('雲端作答', SUB_H).rows.forEach(r => { const u = String(r[3]); if (u && !seen[u] && /^u/.test(u)) { seen[u] = 1; L.push({ u: u, n: String(r[4]), g: 0, t: 0 }); } });
      return { ok: true, students: L };
    }
    if (action === 'tcxSubs') {
      const zh = {}; Object.keys(SUB_ZH).forEach(x => zh[SUB_ZH[x]] = x);
      return { ok: true, subs: cxRows_('雲端作答', SUB_H).rows.filter(r => r[0] && (!p.examId || String(r[1]) === String(p.examId))).map(r => ({ sid: String(r[0]), examId: String(r[1]), title: String(r[2]), u: String(r[3]), name: String(r[4]), cls: String(r[5]), status: zh[String(r[6])] || String(r[6]), score: r[7] === '' ? null : Number(r[7]), total: Number(r[8]) || 0, first: r[9] instanceof Date ? r[9].getTime() : 0, upd: r[10] instanceof Date ? r[10].getTime() : 0, rounds: Number(r[11]) || 0, pdf: String(r[14] || ''), folder: String(r[15] || '') })) };
    }
    if (action === 'tcxRes') {      // 老師看「正式檢測成績」表：學生從各裝置上傳的本機卷作答成績（依卷名篩選）
      const title = String(p.title || ''), vid = String(p.vid || '');
      const rows = cxRows_('正式檢測成績', FM_H).rows.filter(r => r[13] && (!title || String(r[4]) === title) && (!vid || String(r[5]) === vid))
        .map(r => ({ t: r[0] instanceof Date ? r[0].getTime() : 0, u: String(r[1]), name: String(r[2]), cls: String(r[3]), title: String(r[4]), vid: String(r[5]), src: String(r[6]), date: String(r[7]), score: Number(r[8]) || 0, total: Number(r[9]) || 0, status: String(r[10]), pdf: String(r[11]), folder: String(r[12]), rid: String(r[13]) }))
        .sort((a, b) => String(b.date).localeCompare(String(a.date)));
      return { ok: true, rows: rows };
    }
    if (action === 'tcxReview') {     // 批改：退回訂正 returned／完成 done
      const t = cxRows_('雲端作答', SUB_H), i = cxFind_(t.rows, 0, p.sid); if (i < 0) return { ok: false, err: 'nosub' };
      const sub = cxJson_(String(t.rows[i][13])), rv = p.review || {};
      sub.reviews.push({ t: Date.now(), round: sub.rounds.length - 1, pts: rv.pts || null, comments: rv.comments || null, tcomment: String(rv.tcomment || '').slice(0, 2000), marks: rv.marks || null, score: rv.score == null ? null : Number(rv.score), status: p.status === 'done' ? 'done' : 'returned' });
      sub.status = p.status === 'done' ? 'done' : 'returned'; if (rv.score != null) sub.score = Number(rv.score); sub.upd = Date.now();
      const folder = DriveApp.getFileById(String(t.rows[i][13])).getParents().next();
      DriveApp.getFileById(String(t.rows[i][13])).setContent(JSON.stringify(sub));
      const pdf = cxPdf_(folder, Utilities.formatDate(new Date(), 'Asia/Taipei', 'yyyy-MM-dd') + ' ' + sub.title + '（老師批改' + (sub.status === 'done' ? '完成' : '・退回訂正') + '） [' + sub.id + ']', p.html, t.rows[i][14]);
      t.sh.getRange(i + 2, 7, 1, 2).setValues([[SUB_ZH[sub.status], sub.score == null ? '' : sub.score]]); t.sh.getRange(i + 2, 11).setValue(new Date()); t.sh.getRange(i + 2, 13).setValue(String(rv.tcomment || '').slice(0, 500)); if (pdf) t.sh.getRange(i + 2, 15).setValue(pdf);
      return { ok: true, status: sub.status };
    }
    return { ok: false, err: 'bad action' };
  } finally { lock.releaseLock(); }
}

function cxAssign_(v) { const s = String(v || 'all'); if (s === 'all' || !s) return 'all'; try { const a = JSON.parse(s); return Array.isArray(a) ? a : 'all'; } catch (e) { return 'all'; } }
function cxFor_(v, u) { const a = cxAssign_(v); return a === 'all' || a.indexOf(u) >= 0; }
function cxMeta_(v) { try { const m = JSON.parse(String(v || '{}')); return { limit: Number(m.limit) || 0, start: Number(m.start) || 0, end: Number(m.end) || 0, showScore: m.showScore !== false, tag: String(m.tag || '') }; } catch (e) { return { limit: 0, start: 0, end: 0, showScore: true, tag: '' }; } }

/* ================= 星語跨站世界（2026/12/25 追加：和星語魔法學院共用帳號；葉子幣＝星語金幣） =================
 * ・學生在遊戲裡點「⭐ 星語」→ 輸入星語帳號、密碼 → 這裡轉給星語雲端比對（密碼不存），星語發的綁定憑證只存在這位玩家的
 *   save.json 的 _server 裡（不會傳給學生的裝置，也不會出現在備份或匯出的檔案）。
 * ・第一次綁定：這個角色原本的葉子幣加進星語金幣（只會一次），之後兩邊是同一個餘額，以星語雲端為準。
 * ・之後每次同步：伺服器把葉子幣的變動（每筆有編號，重送不會重複算）轉給星語，再把星語的金幣數量寫回帳本；
 *   在星語花掉或賺到的金幣，最慢約 1 分鐘會出現在這裡。星語雲端連不上時先記在待轉清單，下次再送，不會遺失。
 * ・換新裝置：在登入畫面按「⭐ 用星語帳號登入」，星語雲端確認密碼後，用這個角色原本的登入碼登入。
 * ★ 第一次加上這段後：在 Apps Script 上方選函式「星語連線測試」→「執行」，照畫面允許「連接外部服務」，再部署新版本。 */
const XY_URL = 'https://script.google.com/macros/s/AKfycbwHLQ4Fehg_ZfncftW52UHGmAPKC4tpR5IXRUmwAtgJvEJ04OGW8y3gND90jQQApfr1pg/exec';
const XY_PULL = 60000, XY_SEND = 50;
function xyPost_(body) {
  const r = UrlFetchApp.fetch(XY_URL, { method: 'post', contentType: 'application/json', payload: JSON.stringify(body), muteHttpExceptions: true, followRedirects: true });
  let j = null; try { j = JSON.parse(r.getContentText()); } catch (e) {}
  if (!j || typeof j !== 'object') throw new Error('星語雲端沒有回應（' + r.getResponseCode() + '）');
  return j;
}
const xySum_ = q => (q || []).reduce((a, x) => a + (Number(x.d) || 0), 0);
const xyId_ = now => 'm' + now.toString(36) + Utilities.getUuid().replace(/-/g, '').slice(0, 10);
/* 給星語老師看的學習摘要（只用來顯示，星語不會換成任何獎勵） */
function xySumm_(o) { const L = o._server.L || {}, st = syStars(o.data); return { xp: Number(L.xp) || 0, st: st.stars, cl: st.clears, bd: syBadges(o.data), g: Number(o.data && o.data.grade) || 0 }; }
function xyPub_(o) { const X = o._server.xy; if (X) return { u: X.u, err: X.err || '', n: (X.q || []).length }; const F = o._server.xyOff; return F ? { off: F.u } : null; }
/* 同步時：帳本裡葉子幣變了多少，就排一筆待轉 */
function xyQueue_(o, coin0, now) { const X = o._server.xy; if (!X || !o._server.L) return false; const dm = o._server.L.coin - coin0; if (!dm) return false; (X.q = X.q || []).push({ id: xyId_(now), d: dm }); return true; }
/* 有待轉的、或超過 1 分鐘沒問星語，就要連線 */
function xyDue_(o, u, now) { const X = o._server.xy; if (!X) return false; if ((X.q || []).length) return true; let t = 0; try { t = Number(CacheService.getScriptCache().get('xypt_' + u)) || 0; } catch (e) {} return now - t > XY_PULL; }
/* 放開鎖之後才連星語（不讓全班卡在等待）；回來後再拿鎖寫回。星語錢包的時間比上次舊的回覆不採用（避免先後顛倒） */
function xyAfter_(e, u) {
  const o0 = saveLoad_(e, u), X0 = o0._server.xy; if (!X0) return null;
  try { CacheService.getScriptCache().put('xypt_' + u, String(Date.now()), 21600); } catch (er) {}
  let r; try { r = xyPost_({ action: 'xwSync', world: 'math', wid: u, username: X0.u, token: X0.tok, ops: (X0.q || []).slice(0, XY_SEND).map(x => ({ id: x.id, d: x.d })), wcode: e.code || '', wname: e.n || '', sum: xySumm_(o0) }); }
  catch (er) { r = { success: false, message: String(er.message || er).slice(0, 100) }; }
  const out = lockOr_(() => {
    const o = saveLoad_(e, u), X = o._server.xy, L = o._server.L; if (!X || X.tok !== X0.tok || !L) return { led: L ? ledgerOut_(L) : null, xy: xyPub_(o) };
    if (r.unlinked) {   /* 星語那邊解除綁定了：還沒轉過去的葉子幣留在這裡，之後重新綁同一個帳號時會補送 */
      o._server.xyOff = { u: X.u, coin: L.coin - xySum_(X.q), t: Date.now() }; delete o._server.xy; saveStore_(e, o, 'xingyu');
      logs_([[new Date(), u, e.n, 'xingyu', '星語綁定', '已解除', String(r.message || '').slice(0, 80), o._server.ver, 0]]);
      return { led: ledgerOut_(L), xy: xyPub_(o) };
    }
    if (!r.success) { const m = String(r.message || '星語雲端錯誤').slice(0, 100); if (X.err !== m) { X.err = m; saveStore_(e, o, 'xingyu'); } return { led: ledgerOut_(L), xy: xyPub_(o) }; }
    if ((Number(r.at) || 0) < (X.sat || 0)) return { led: ledgerOut_(L), xy: xyPub_(o) };
    const done = {}; (r.done || []).forEach(id => done[id] = 1);
    const n0 = (X.q || []).length, c0 = L.coin, e0 = X.err;
    X.q = (X.q || []).filter(x => !done[x.id]); X.sat = Number(r.at) || 0; X.err = ''; X.coin = Math.max(0, Number(r.coin) || 0);
    L.coin = Math.max(0, Math.min(COIN_MAX, X.coin + xySum_(X.q)));
    if (X.q.length !== n0 || L.coin !== c0 || e0) saveStore_(e, o, 'xingyu');
    return { led: ledgerOut_(L), xy: xyPub_(o) };
  });
  return out && out.ok === false ? null : out;
}
function xy_(action, d) {
  if (action === 'xyfind') {   /* 新裝置：用星語帳號找回這個角色的登入碼 */
    let j; try { j = xyPost_({ action: 'xwFind', world: 'math', username: String(d.xu || '').trim().slice(0, 30), password: String(d.xp || '').slice(0, 100) }); } catch (er) { return { ok: false, err: 'net' }; }
    return j.success ? { ok: true, code: String(j.wcode || ''), n: String(j.wname || '') } : { ok: false, err: 'xy', msg: String(j.message || '').slice(0, 150) };
  }
  const u = clean_(d.u, 40), k = String(d.k || '').slice(0, 64);
  if (!ID_RE.test(u)) return { ok: false, err: 'bad id' };
  const e = sysRead_('players.json', PL0()).players[u]; if (!e) return { ok: false, err: 'norow' };
  const o0 = saveLoad_(e, u); if (!k || !o0._server.keys.length || !keyOkS_(o0, k, u)) return { ok: false, err: 'auth' };
  if (!o0._server.L) return { ok: false, err: 'norow' };
  if (action === 'xypull') {
    if (!o0._server.xy) return { ok: true, xy: xyPub_(o0), led: ledgerOut_(o0._server.L) };
    const a = xyAfter_(e, u); return a ? Object.assign({ ok: true }, a) : { ok: false, err: 'busy' };
  }
  /* xylink：綁定 */
  if (o0._server.xy) return { ok: false, err: 'linked', xy: xyPub_(o0) };
  const sent = o0._server.L.coin;
  let j; try { j = xyPost_({ action: 'xwLink', world: 'math', wid: u, username: String(d.xu || '').trim().slice(0, 30), password: String(d.xp || '').slice(0, 100), leaves: sent, wname: e.n || '', wcode: e.code || '', sum: xySumm_(o0) }); }
  catch (er) { return { ok: false, err: 'net' }; }
  if (!j.success) return { ok: false, err: 'xy', msg: String(j.message || '').slice(0, 150) };
  return lockOr_(() => {
    const o = saveLoad_(e, u), L = o._server.L, now = Date.now();
    if (o._server.xy) return { ok: false, err: 'linked', xy: xyPub_(o) };
    /* 帶入後到現在之間又變動的葉子幣、或上次解除綁定後在這裡賺的葉子幣，排進待轉清單補送 */
    const F = o._server.xyOff, base = j.first ? sent : (F && F.u === j.name ? F.coin : null), delta = base == null ? 0 : L.coin - base;
    const X = { u: String(j.name), tok: String(j.token), q: [], sat: Number(j.at) || 0, coin: Math.max(0, Number(j.coin) || 0), t: now, err: '' };
    if (delta) X.q.push({ id: xyId_(now), d: delta });
    L.coin = Math.max(0, Math.min(COIN_MAX, X.coin + delta));
    o._server.xy = X; delete o._server.xyOff; o._server.ver = (o._server.ver || 0) + 1; saveStore_(e, o, 'xingyu');
    logs_([[new Date(), u, e.n, 'xingyu', '綁定星語', '成功', '星語帳號 ' + X.u + (j.first ? '，帶入葉子幣 ' + sent : ''), o._server.ver, 0]]);
    return { ok: true, xy: xyPub_(o), led: ledgerOut_(L), first: !!j.first, imported: Number(j.imported) || 0 };
  });
}
/** 老師手動執行一次：允許「連接外部服務」並確認連得到星語雲端 */
function 星語連線測試() { const j = xyPost_({ action: 'ping' }); Logger.log('星語雲端有回應：' + JSON.stringify(j).slice(0, 200)); }
