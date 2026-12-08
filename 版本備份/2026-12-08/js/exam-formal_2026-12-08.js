'use strict';
/* ================= 🦉 貓頭鷹檢測學院（正式檢測區） =================
   原卷優先：題目、數字、選項、題號、順序、配分、總分完全照原卷，系統不改寫、不隨機、不生成相似題。
   流程：教師上傳原卷 → 系統辨識（可貼上文字／Word／有文字層的 PDF）→ 教師逐題校對 → 發布鎖定（版本識別碼）→ 作答／列印／批改／成績
   正式檢測期間不開工具箱、不給提示。資料存在這台裝置（IndexedDB），可匯出備份；放在網站 data/exam-index.json 的檢測卷會自動載入。 */
const FM_CFG0 = { mode: 'both', lockOriginal: true, autoGrade: true, showResultImmediately: true, printType: 'graded', preserveOriginalQuestions: true, preserveOriginalScores: true, preserveOriginalOrder: true, studentPrint: true, showScore: true };
const FM_TYPES = { choice: '單選', multi: '複選', num: '數值', text: '文字', manual: '人工批改', money: '金錢操作（圈錢／放錢）' };
const fmEsc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function fmMath(value) {
  const text = String(value ?? '');
  const pattern = /(?:([−－-]?[0-9０-９]+)(?:[ \t　]*又[ \t　]*|[ \t　]+))?([−－-]?[0-9０-９]+)[ \t　]*[/／⁄][ \t　]*([0-9０-９]+)/g;
  let html = '', index = 0;
  for (const m of text.matchAll(pattern)) {
    const [, whole, numerator, denominator] = m;
    let n = numerator.normalize('NFKC'), w = whole?.normalize('NFKC');
    const d = denominator.normalize('NFKC'), sign = /^[-−]/.test(w || n) ? '−' : '';
    if (sign) { if (w) w = w.slice(1); else n = n.slice(1); }
    const label = `${sign ? '負 ' : ''}${w ? w + ' 又 ' : ''}${d} 分之 ${n}`;
    html += fmEsc(text.slice(index, m.index))
      + `<span class="fm-fraction" role="math" aria-label="${fmEsc(label)}">${sign || w ? `<span class="fm-fraction-whole" aria-hidden="true">${sign}${fmEsc(w)}</span>` : ''}<span class="fm-fraction-stack" aria-hidden="true"><span>${fmEsc(n)}</span><span>${fmEsc(d)}</span></span></span>`;
    index = m.index + m[0].length;
  }
  return html + fmEsc(text.slice(index));
}
const fmHash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0).toString(36).toUpperCase().padStart(7, '0'); };
const fmNow = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`; };
const fmId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const fmImg = it => it.img ? `<img class="fmimg" src="${fmEsc(it.img)}" alt="${fmEsc(it.imgAlt || '題目附圖')}">` : '';
const fmPrompt = it => it.responseLabel ? `<p class="fmresponse">${fmEsc(it.responseLabel)}</p>` : '';
function fmTitle(value) {
  const title = typeof value === 'string' ? value : value?.topic || value?.title || '';
  return title.trim()
    .replace(/^\(?0[12]\)?\s*博幼(?:四則運算)?基礎檢測卷\s*[1-9]\s*-\s*\d+\s*/, '')
    .replace(/^\(?0[12]\)?\s*[1-9]-\d+\s*/, '')
    .replace(/^[1-9]-\d+\s+/, '')
    .replace(/\s*[-－]?\s*([AB])\s*[(（][\d~～-]+[)）]$/, ' $1')
    .replace(/(1000\s*以內的直式加減)1$/, '$1') || '檢測卷';
}
const FM_MATH_KEYS = [['＋','加'],['−','減'],['×','乘'],['÷','除'],['＝','等於'],['（','左括號'],['）','右括號'],['＜','小於'],['＞','大於'],['：','比'],['%','百分比'],['^','次方'],['✓','打勾']];
function fmSymbols(it) {
  if (it.draw || !['num','text','manual'].includes(it.type)) return '';
  const fraction = it.math === 'fraction' || /\d+\s*[/／⁄]\s*\d+/.test((it.answer || '') + ' ' + (it.text || ''));
  if (!it.math && !fraction && !/列出.{0,4}(?:算式|等式)|[＞＜]\s*[、或]\s*[＞＜]|乘法|[×÷]|加法|[＋]|減法|[−－]|定位|位值|位數|讀作|寫作|[兆億萬]/.test(it.text || '')) return '';
  return `<div class="fm-symbols">
    ${fraction ? '<button type="button" id="fmFracView" aria-label="編輯作答" hidden></button>' : ''}
    <div class="fm-symbol-keys" role="group" aria-label="數學符號">
      ${FM_MATH_KEYS.map(([symbol, name]) => `<button type="button" data-fm-symbol="${symbol}" aria-label="${name}" class="btn sm">${symbol}</button>`).join('')}
      ${fraction ? '<button type="button" id="fmFracToggle" class="btn sm" aria-controls="fmFrac" aria-expanded="false">分數／帶分數</button>' : ''}
    </div>
    ${fraction ? `<fieldset id="fmFrac" hidden>
      <legend>輸入分數</legend>
      <div class="fm-fraction-entry">
        <label>整數 <input id="fmFracW" type="text" inputmode="numeric" autocomplete="off" placeholder="選填"></label>
        <div class="fm-fraction-entry-stack">
          <label>分子 <input id="fmFracN" type="text" inputmode="numeric" autocomplete="off"></label>
          <label>分母 <input id="fmFracD" type="text" inputmode="numeric" autocomplete="off"></label>
        </div>
      </div>
      <button type="button" id="fmFracInsert" class="btn sm">插入</button>
      <span id="fmFracError" role="status"></span>
    </fieldset>` : ''}
  </div>`;
}
function fmBindSymbols(input) {
  const panel = document.querySelector('.fm-symbols');
  if (!panel) return;
  const preview = $('#fmFracView'), field = input.closest('.fields') || input;
  const useVisual = show => {
    const visible = show && preview && !preview.hidden;
    field.toggleAttribute('data-fm-edit-hidden', !!visible);
    return visible;
  };
  const insert = (text, showFraction = false) => {
    input.setRangeText(text, input.selectionStart, input.selectionEnd, 'end');
    input.dispatchEvent(new Event('input', { bubbles:true }));
    const rendered = useVisual(showFraction || field.hasAttribute('data-fm-edit-hidden'));
    (rendered ? preview : input).focus({ preventScroll:true });
  };
  panel.querySelectorAll('[data-fm-symbol]').forEach(button => {
    button.onclick = () => insert(button.dataset.fmSymbol);
  });
  const toggle = $('#fmFracToggle');
  if (!toggle) return;
  const form = $('#fmFrac'), whole = $('#fmFracW'), numerator = $('#fmFracN'), denominator = $('#fmFracD'), error = $('#fmFracError');
  const updatePreview = () => {
    preview.innerHTML = fmMath(input.value);
    preview.hidden = !preview.querySelector('.fm-fraction');
  };
  input.addEventListener('input', updatePreview);
  updatePreview();
  if (useVisual(true)) input.setSelectionRange(input.value.length, input.value.length);
  preview.onclick = () => { useVisual(false); input.focus(); };
  const show = visible => { form.hidden = !visible; toggle.setAttribute('aria-expanded', visible); };
  toggle.onclick = () => { show(form.hidden); if (!form.hidden) whole.focus(); };
  const insertFraction = () => {
    const w = whole.value.normalize('NFKC').trim(), n = numerator.value.normalize('NFKC').trim(), d = denominator.value.normalize('NFKC').trim();
    const integers = /^\d+$/;
    if (w && !/^[−-]?\d+$/.test(w)) { error.textContent = '整數欄請填整數，普通分數可以留空。'; whole.focus(); return; }
    if (!integers.test(n) || !integers.test(d) || /^0+$/.test(d)) {
      error.textContent = '請輸入整數，分母要大於 0。';
      (!integers.test(n) ? numerator : denominator).focus();
      return;
    }
    show(false); whole.value = numerator.value = denominator.value = error.textContent = '';
    insert((w ? w + '又' : '') + n + '/' + d, true);
  };
  $('#fmFracInsert').onclick = insertFraction;
  form.oninput = () => { error.textContent = ''; };
  form.onkeydown = event => {
    if (event.key === 'Enter' && !event.isComposing && event.target.matches('input')) {
      event.preventDefault();
      if (event.target === whole) numerator.focus();
      else if (event.target === numerator) denominator.focus();
      else insertFraction();
    }
  };
}
const fmOptL = o => o.t && o.t !== o.k ? `(${fmMath(o.k)}) ${fmMath(o.t)}` : fmMath(o.k);
const fmTotal = E => (E.items || []).reduce((s, it) => s + (+it.points || 0), 0);
const fmR = n => Math.round(n * 100) / 100;

/* ---------- 儲存：IndexedDB（不能用時改用記憶體，並提醒匯出） ---------- */
const FM_MEM = { exams: {}, files: {}, results: {} };
let FM_DBOK = true;
function fmDB() {
  if (fmDB.p) return fmDB.p;
  return fmDB.p = new Promise(ok => { try { const r = indexedDB.open('mf_formal', 1);
    r.onupgradeneeded = () => { const d = r.result; ['exams', 'files', 'results'].forEach(n => { if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: 'id' }); }); };
    r.onsuccess = () => ok(r.result); r.onerror = () => { FM_DBOK = false; ok(null); }; } catch (e) { FM_DBOK = false; ok(null); } });
}
async function fmTx(store, mode, fn) { const d = await fmDB(); if (!d) { const r = fn(null); return r && typeof r === 'object' && 'result' in r ? r.result : r; } return new Promise((ok, bad) => { try { const t = d.transaction(store, mode), s = t.objectStore(store); const r = fn(s); t.oncomplete = () => ok(r && 'result' in r ? r.result : r); t.onerror = () => bad(t.error); } catch (e) { bad(e); } }); }
const fmPut = (st, o) => fmTx(st, 'readwrite', s => s ? s.put(o) : (FM_MEM[st][o.id] = o));
const fmGet = (st, id) => fmTx(st, 'readonly', s => s ? s.get(id) : { result: FM_MEM[st][id] });
const fmDel = (st, id) => fmTx(st, 'readwrite', s => s ? s.delete(id) : delete FM_MEM[st][id]);
const fmAll = (st) => fmTx(st, 'readonly', s => s ? s.getAll() : { result: Object.values(FM_MEM[st]) });

/* 網站上發布的檢測卷（data/exam-index.json：[ "exams/xxx.json", ... ] 或直接放檢測卷物件），以唯讀方式載入。
   file:// 直接開啟時 fetch 不能用，改用 <script> 讀 tools/_pack_data.js 打包好的 data/site-data.js */
const fmSiteData = () => fmSiteData.p ||= new Promise((ok, bad) => { const s = document.createElement('script'); s.src = 'data/site-data.js'; s.onload = ok; s.onerror = () => bad(new Error('site-data unavailable')); document.head.appendChild(s); });
async function fmSiteLoad() {
  if (fmSiteLoad.done) return; fmSiteLoad.done = true;
  let ok = false;
  try { const r = await fetch('data/exam-index.json', { cache: 'no-store' }); if (r.ok) { const L = await r.json();
    for (const x of [].concat(L)) { let b = x; if (typeof x === 'string') { const r2 = await fetch('data/' + x.replace(/^\.?\/?(data\/)?/, ''), { cache: 'no-store' }); if (!r2.ok) continue; b = await r2.json(); } await fmImportBundle(b, 'site'); }
    ok = true; } } catch (e) {}
  if (!ok) try { await fmSiteData(); if (window.MF_SITE_EXAMS) await fmImportBundle(window.MF_SITE_EXAMS, 'site'); } catch (e) {}
  try { for (const e of await fmAll('exams')) if (e.source === 'site' && e.status === 'draft' && /^EBY\d-\d$/.test(e.id)) { for (const id of e.files) await fmDel('files', id); await fmDel('exams', e.id); } } catch (e) {}
}

/* ---------- 狀態 ---------- */
let FMT = 'list', FM_TEACH = false, FM_EDIT = null, FM_MSG = '', FM_ACT = null, FM_PASTE = null;
/* 原卷用「承上題／同上」：保留原文，另外附上前一題讓學生看條件（不改題目、題號、配分） */
function fmPrevCtx(e, i) { const it = e.items[i], t = String(it && it.text || ''); if (!/承上|同上|上題|上表|上圖/.test(t) || i < 1) return ''; let j = i - 1; while (j > 0 && /承上|同上/.test(String(e.items[j].text || ''))) j--; const prev = e.items.slice(j, i); return `<details class="fmprev" open><summary>📄 查看前面的題目（題組條件）</summary>${prev.map(p => `<p><b>第 ${fmEsc(p.no)} 題</b>　${fmMath(p.text)}</p>${fmImg(p)}`).join('')}</details>`; }
const fmCurKey = () => 'mf_fm_cur:' + PL.cur;
const fmOldDraft = () => PL.cur === 'p1' && PL.list.length === 1 ? localStorage.getItem('mf_fm_cur') : null;
const fmCur = {
  get() { try { return JSON.parse(localStorage.getItem(fmCurKey()) || fmOldDraft() || 'null'); } catch { return null; } },
  set(value) { try {
    if (value) localStorage.setItem(fmCurKey(),JSON.stringify(value));
    else localStorage.removeItem(fmCurKey());
    if (fmOldDraft()) localStorage.removeItem('mf_fm_cur');
  } catch { if (value) toast('裝置儲存空間不足，請先交卷以保留作答。'); } }
};
const fmStu = () => ({ name: ST.name || '同學', uid: typeof lbUid === 'function' ? lbUid() : (ST.name || ''), cls: (() => { try { return localStorage.getItem('mf_fm_cls') || ''; } catch (e) { return ''; } })() });

/* ================= 入口與列表 ================= */
async function fmOpen(tab) {
  if ((tab || FMT) !== 'tch' && (!ST.name || !ST.nameLocked)) { toast('先建立遊戲帳號，才能進入正式檢測區喔！'); return openProfile(true); }
  if (tab) FMT = tab;
  /* 已登入老師專區 → 用老師 token 向雲端換檢測區密碼，直接解鎖教師功能（不限分頁；換不到就照舊顯示密碼閘） */
  if (!FM_TEACH && typeof tchKey === 'function' && typeof TCH !== 'undefined' && TCH.get().tok) {
    const k = await tchKey(); if (k) { FM_TEACH = true; FM_TPW = k; }
  }
  await fmSiteLoad(); fmUpFlush(); CLASSROOM.flush();
  const E = (await fmAll('exams')).sort((a, b) => (a.title || '').localeCompare(b.title || '', 'zh-Hant') || b.ver - a.ver);
  const R = await fmAll('results');
  const tabs = [['list', '📄 檢測卷'], ['cloud', '☁️ 雲端考試卷'], ['rec', '📒 我的成績'], ['tch', '🎓 教師管理']];
  let body = '';
  if (FMT === 'list') {
    const groups = new Map();
    for (const e of E.filter(e => e.status === 'published' && e.source !== 'cloud')) {
      const grade = fmGradeOf(e);
      if (!groups.has(grade)) groups.set(grade, []);
      groups.get(grade).push(e);
    }
    const cur = fmCur.get();
    const pubs = E.filter(e => e.status === 'published' && e.source !== 'cloud'), fresh = pubs.filter(e => !e.cloudId).length;
    body = (FM_TEACH ? `<div class="row wrap" style="margin-bottom:8px"><button class="btn sm main" id="fmNewL">➕ 新增檢測卷</button>${pubs.length ? `<button class="btn sm" id="fmCxAll2">☁️ 一鍵上傳雲端（${pubs.length} 份）${fresh ? `・${fresh} 份未上傳` : ''}</button>` : ''}<small class="dim">老師專用：匯入新卷，或把已發布檢測卷送上雲端，學生在自己的裝置就能作答</small></div>` : '')
      + (cur ? `<div class="excard cur"><div class="exct">✏️ 上次還沒交卷：${fmEsc(fmTitle(cur))}</div><button class="btn main" id="fmResume">繼續作答 ▶</button></div>` : '')
      + (groups.size ? [...groups].sort(([a], [b]) => (a || 10) - (b || 10)).map(([grade, papers]) => `
        <section class="fmgroup" aria-labelledby="fm-grade-${grade}">
          <h3 class="fmgh" id="fm-grade-${grade}">${'一二三四五六七八九'[grade - 1] ? '一二三四五六七八九'[grade - 1] + '年級' : '其他檢測卷'}</h3>
          <div class="fmgroup-cards">${papers.map(e => { const mine = R.filter(r => r.examId === e.id && r.stu.uid === fmStu().uid).sort((a,b) => b.date.localeCompare(a.date))[0];
            const series = fmSeriesOf(e);
            return `<article class="excard fmpaper">${e.topic ? `<div class="fmpaper-unit">單元 ${fmEsc(e.unit)}${series ? `(${series})` : ''}</div>` : ''}
              <h4 class="exct">${fmEsc(fmTitle(e))}</h4><div class="excm">${e.items.length} 個作答欄・滿分 ${fmTotal(e)} 分${mine ? `<br>上次 ${mine.status === 'graded' ? mine.score + ' 分' : '待老師批改'}（${mine.date.slice(0, 10)}）` : ''}</div>
              <div class="fmpaper-actions">${e.cfg.mode !== 'paper' ? `<button class="btn sm main" data-fmgo="${e.id}">線上作答</button>` : ''}${e.cfg.mode !== 'online' && e.cfg.studentPrint ? `<button class="btn sm" data-fmpr="${e.id}">列印原卷</button>` : ''}${FM_TEACH ? `<button class="btn sm" data-fmcxl="${e.id}">☁️ ${e.cloudId ? '更新雲端版' : '上傳雲端'}</button><button class="btn sm tdel" data-fmdell="${e.id}">🗑</button>` : ''}</div></article>`; }).join('')}</div>
        </section>`).join('')
      : '<p class="dim">目前沒有已發布的正式檢測卷。老師可以在「教師管理」匯入原卷、校對後發布。</p>');
  }
  if (FMT === 'rec') {
    const M = R.filter(r => r.stu.uid === fmStu().uid).sort((a, b) => b.date.localeCompare(a.date));
    body = M.length ? M.map(r => `<div class="excard ${r.status === 'graded' ? 'done' : ''}"><div class="exct">${r.status === 'graded' ? '📘' : '⏳'} ${fmEsc(fmTitle(r))}</div><div class="excm">${r.date}｜${r.status === 'graded' || r.showScore ? `得分 <b>${r.score}／${r.total}</b>` : '成績由老師公布'}${r.status !== 'graded' ? '｜還有題目待老師批改' : ''}</div>${r.status === 'graded' || r.showScore ? `<button class="btn sm" data-fmres="${r.id}">看結果</button>` : ''}</div>`).join('') : '<p class="dim">還沒有正式檢測紀錄。</p>';
  }
  if (FMT === 'cloud') body = '<section id="classroomStudent"></section><div id="fmCloud"></div>';
  if (FMT === 'tch') body = FM_TEACH ? fmTeachHtml(E.filter(e => e.source !== 'cloud'), R) : fmGateHtml();
  modal(`<header class="fmhub-title"><span aria-hidden="true">🦉</span><div><h2>貓頭鷹檢測學院</h2><p>正式檢測</p></div></header>
    <div class="tabs" aria-label="正式檢測功能">${tabs.map(([k, n]) => `<button class="tab ${FMT === k ? 'on' : ''}" aria-pressed="${FMT === k}" data-fmt="${k}">${n}</button>`).join('')}</div>
    <div class="exlist fmlist${FMT === 'list' ? ' fm-library' : ''}">${body}</div>
    <p class="mnote small">📜 正式檢測採「原卷優先」：題目、題號、順序、配分與總分都照原卷，作答時不提供提示與教具。${FM_DBOK ? '' : '<br>⚠️ 這個瀏覽器不能長期保存資料，請記得在教師管理「匯出備份」。'}</p>`, 'wide exm fmm');
  document.querySelectorAll('[data-fmt]').forEach(b => b.onclick = () => { sfx('tap'); fmOpen(b.dataset.fmt); });
  document.querySelectorAll('[data-fmgo]').forEach(b => b.onclick = () => fmIntro(b.dataset.fmgo));
  document.querySelectorAll('[data-fmcxl]').forEach(b => b.onclick = () => fmCxPublishLocal(E.find(e => e.id === b.dataset.fmcxl)));
  document.querySelectorAll('[data-fmdell]').forEach(b => b.onclick = () => fmDeleteExam(E.find(e => e.id === b.dataset.fmdell), 'list'));
  if ($('#fmNewL')) $('#fmNewL').onclick = () => fmEditor(null);
  if ($('#fmCxAll2')) $('#fmCxAll2').onclick = () => fmCxPublishAll(E.filter(e => e.source !== 'cloud'));
  document.querySelectorAll('[data-fmpr]').forEach(b => b.onclick = () => fmPrintDlg(b.dataset.fmpr, null, true));
  document.querySelectorAll('[data-fmres]').forEach(b => b.onclick = async () => fmResult(await fmGet('results', b.dataset.fmres)));
  if ($('#fmResume')) $('#fmResume').onclick = () => { closeModal(); fmRun(); };
  if (FMT === 'cloud') {
    classroomStudentSection($('#classroomStudent'));
    fmCxSection();
  }
  if (FMT === 'tch') FM_TEACH ? fmTeachBind(E.filter(e => e.source !== 'cloud'), R) : fmGateBind();
}

/* ---------- 檢測學院：滿版手繪選卷頁（fm_L 版面用 svg 子節點序號定位） ---------- */
const FM_SPOTS = [[140, 160], [740, 185], [450, 215], [255, 305], [650, 305], [860, 335], [120, 430], [400, 440], [700, 460], [925, 470], [255, 545], [545, 545], [815, 555], [60, 545], [945, 250], [510, 130], [300, 175], [885, 135]];
const FM_NIMG = ['node0', 'node4', 'node6', 'node1', 'node8', 'node7', 'node9', 'node2', 'node5', 'node3'];
function fmShort(t) { const m = String(t || '').match(/([1-6]-\d)/); let name = String(t || ''); if (m) name = name.replace(m[0], ' '); name = name.replace(/^\s*\d+\s*/, '').replace(/博幼\S*/g, '').trim() || String(t || '').trim(); return { badge: m ? m[1] : '', name: name.length > 13 ? name.slice(0, 12) + '…' : name }; }
/* 單元標籤：1-1(01)、1-1(02)；沒有編號就只顯示 1-1 */
/* 卷次：優先看標題開頭的「(03)」或「03 」，支援 01~99；沒有才用存的 series */
function fmSeriesOf(e) { const t = String(e && e.title || ''); const m = t.match(/^\s*[（(]\s*0*([1-9]\d?)\s*[)）]/) || t.match(/^\s*0*([1-9]\d?)[\s　]/); return m ? String(+m[1]).padStart(2, '0') : (e && e.series || ''); }
/* 年級：去掉開頭卷次標記後，找「N-M」單元碼的 N（1~6） */
function fmGradeOf(e) { if (e && e.grade) return e.grade; const t0 = String(e && e.title || '').replace(/^\s*(?:[（(]\s*\d{1,2}\s*[)）]|\d{1,2}[\s　])\s*/, ''); return +((t0.match(/([1-6])-\d/) || [])[1] || 0); }
function fmUnitTag(e) { const u = e.unit || fmShort(e.title || e.topic || '').badge; if (!u) return ''; const s = fmSeriesOf(e); return s ? `${u}(${s})` : u; }
async function fmWorld() {
  if (!ST.name || !ST.nameLocked) { toast('先建立遊戲帳號，才能進入正式檢測區喔！'); return openProfile(true); }
  await fmSiteLoad(); fmUpFlush();
  const E = (await fmAll('exams')).filter(e => e.status === 'published' && e.source !== 'cloud').sort((a, b) => (a.title || '').localeCompare(b.title || '', 'zh-Hant') || b.ver - a.ver);
  const W = 1000, H = 640, I = (k, x, y, w) => SC_DIM[k] ? scImg(k, x, y, w) : '';
  let s = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" class="scene-svg">${DEFS}`;
  s += `<image href="assets/village-watercolor.webp" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/>`;
  { const [x, y] = FM_SPOTS[0], cur = fmCur.get();
    s += `<g id="fm-hall" class="hot">${ell(x, y + 12, 102, 26, '#8fbf74', 0, 'opacity=".45"')}${I('node0', x, y + 18, 205)}${animal('owl', x + 132, y + 34, 0.5, { hat: 'wizard' })}${plaque(x, y + 58, '貓頭鷹檢測學院', 16, '#eaf4ff')}${cur ? `<g>${rr(x - 62, y + 76, 124, 24, 12, '#fff3c4', 1.8)}${txt(x, y + 88, '▶ 繼續作答', 13)}</g>` : ''}</g>`; }
  E.forEach((e, i) => {
    const [x, y] = FM_SPOTS[(i + 1) % FM_SPOTS.length], sh = fmShort((e.unit || fmShort(e.title).badge) + ' ' + fmTitle(e)), w = 148 + (i % 3) * 14, k = FM_NIMG[i % FM_NIMG.length];
    s += `<g class="fmnd hot" data-fmgo="${e.id}">${ell(x, y + 10, 86, 22, '#8fbf74', 0, 'opacity=".45"')}${I(k, x, y + 16, w)}${sh.badge ? `<g>${circ(x + w * 0.32, y - w * 0.6, 20, '#fff8ea', 2.2)}${txt(x + w * 0.32, y - w * 0.6 + 5, sh.badge, 14)}</g>` : ''}${plaque(x, y + 44, sh.name, 14, '#fff4dc')}${rr(x - 54, y + 60, 108, 20, 10, '#e9f5dc', 1.6)}${txt(x, y + 71, `${e.items.length} 題・${fmTotal(e)} 分`, 12)}</g>`;
  });
  if (!E.length) s += plaque(500, 320, '還沒有已發布的檢測卷', 20, '#fff4dc');
  s += I('pet_bunny', 58, 616, 66) + I('pet_sheep', 950, 618, 80);
  s += `<g id="fm-back" class="hot">${pth('M40 586 L152 586 L168 604 L152 622 L40 622 Z', '#d9a86e', 0)}${pth('M40 582 L152 582 L168 600 L152 618 L40 618 Z', '#fff3d6', 2.4)}${txt(98, 601, '← 回村子', 15)}</g>`;
  s += GRAIN(W, H) + `</svg>`;
  const tabs = `<div class="fmtabs"><button class="fmtb" id="fmtList">📄 檢測卷</button><button class="fmtb" id="fmtCloud">☁️ 雲端考試卷</button><button class="fmtb" id="fmtRec">📒 我的成績</button><button class="fmtb" id="fmtTch">🎓 教師管理</button></div>`;
  setScreen(`<div class="full-scene wfit"><div class="tsc">${s}</div></div><div class="floatTip">🦉 檢測學院：點一座小屋，開始作答</div>${tabs}`, 'fm');
  bindHot({ 'fm-hall': () => fmOpen('list'), 'fm-back': goHome, 'fmtList': () => fmOpen('list'), 'fmtCloud': () => fmOpen('cloud'), 'fmtRec': () => fmOpen('rec'), 'fmtTch': () => fmOpen('tch') });
  document.querySelectorAll('.fmnd[data-fmgo]').forEach(b => b.onclick = () => fmIntro(b.dataset.fmgo));
}

/* ---------- 教師密碼（程式裡只放雜湊值，看不到密碼本身） ---------- */
const FM_PIN_HASH = '39fde5ebf0c8582068643fc5f896b96e5c3850b6c8f237f7cd137b7365b9817f';
function fmSha256(str) {
  const K = [], H = [], isP = n => { for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; }, fr = x => (x - Math.floor(x)) * 4294967296 | 0;
  for (let n = 2, c = 0; c < 64; n++) if (isP(n)) { if (c < 8) H[c] = fr(Math.pow(n, 1 / 2)); K[c++] = fr(Math.pow(n, 1 / 3)); }
  const b = Array.from(new TextEncoder().encode(str)), l = b.length * 8; b.push(0x80); while (b.length % 64 !== 56) b.push(0);
  for (let i = 7; i >= 0; i--) b.push(i > 3 ? 0 : (l >>> (i * 8)) & 255);
  const r = (x, n) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < b.length; o += 64) {
    const w = []; for (let i = 0; i < 16; i++) w[i] = (b[o + 4 * i] << 24) | (b[o + 4 * i + 1] << 16) | (b[o + 4 * i + 2] << 8) | b[o + 4 * i + 3];
    for (let i = 16; i < 64; i++) { const s0 = r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ (w[i - 2] >>> 10); w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0; }
    let [a, bb, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) { const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0, t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & bb) ^ (a & c) ^ (bb & c))) | 0; h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = bb; bb = a; a = (t1 + t2) | 0; }
    [a, bb, c, d, e, f, g, h].forEach((v, i) => H[i] = (H[i] + v) | 0);
  }
  return H.map(v => (v >>> 0).toString(16).padStart(8, '0')).join('');
}
function fmGateHtml() {
  return `<div class="exintro"><b>🎓 教師登入</b><p>請輸入教師密碼，學生不能進入管理頁。</p>
    <input id="fmPw" type="password" autocomplete="current-password" style="font-size:16px;padding:8px;width:220px" placeholder="密碼">
    <button class="btn main" id="fmLogin">登入</button><div id="fmMsg" class="mnote"></div>
    <button class="btn sm" id="fmClassLogin">登入班級雲端</button></div>`;
}
function fmGateBind() {
  const go = () => { const v = $('#fmPw').value.trim();
    if (fmSha256('mf-forest-teacher|' + v) === FM_PIN_HASH) { FM_TEACH = true; FM_TPW = v; sfx('ok'); fmOpen('tch'); } else { sfx('bad'); $('#fmMsg').textContent = '密碼不對'; } };
  $('#fmLogin').onclick = go; $('#fmPw').onkeydown = ev => { if (ev.key === 'Enter') go(); }; setTimeout(() => { try { $('#fmPw').focus(); } catch (e) {} }, 50);
  $('#fmClassLogin').onclick = () => classroomTeacher();
}

/* ================= 教師管理 ================= */
const FM_ST = { draft: ['📝', '草稿'], published: ['🔒', '已發布'], archived: ['📦', '已封存'] };
function fmTeachHtml(E, R) {
  const card = e => { const n = R.filter(r => r.examId === e.id), pend = n.filter(r => r.status !== 'graded').length;
    return `<div class="excard ${e.status === 'archived' ? 'fmarch' : ''}"><div class="exct">${FM_ST[e.status][0]} ${fmUnitTag(e) ? `<b class="fmunit">${fmUnitTag(e)}</b> ` : ''}${fmEsc(fmTitle(e))} <small class="dim">第 ${e.ver} 版${e.vid ? '・' + e.vid : ''}${e.source === 'site' ? '・網站發布' : ''}</small></div>
      <div class="excm">${FM_ST[e.status][1]}｜${e.items.length} 題｜總分 ${fmTotal(e)}${e.declTotal ? `（原卷標示 ${e.declTotal}）` : ''}｜原卷檔 ${e.files.length} 個｜作答 ${n.length} 份${pend ? `・<b style="color:#c0392b">待批改 ${pend}</b>` : ''}</div>
      <div class="row wrap">${e.status === 'draft' ? `<button class="btn sm main" data-fmed="${e.id}">✏️ 校對／編輯</button><button class="btn sm" data-fmdel="${e.id}">🗑 刪除草稿</button>` : `<button class="btn sm" data-fmview="${e.id}">👀 預覽</button>`}
        ${e.status === 'published' ? `<button class="btn sm" data-fmarc="${e.id}">📦 封存</button>` : ''}${e.status === 'archived' ? `<button class="btn sm" data-fmpub2="${e.id}">♻️ 重新開放</button>` : ''}
        ${e.status !== 'draft' ? `<button class="btn sm" data-fmnv="${e.id}">🆕 建立新版本</button>` : ''}
        <button class="btn sm" data-fmrs="${e.id}">📊 成績${pend ? `（${pend}）` : ''}</button><button class="btn sm" data-fmpr="${e.id}">🖨️ 列印</button>${e.status !== 'draft' ? `<button class="btn sm" data-fmpaper="${e.id}">📝 紙本登分</button>` : ''}<button class="btn sm" data-fmexp="${e.id}">⬇️ 匯出</button>${e.status === 'published' ? `<button class="btn sm" data-fmcx="${e.id}">☁️ ${e.cloudId ? '更新雲端版' : '發布到雲端'}</button>` : ''}${e.status !== 'draft' ? `<button class="btn sm tdel" data-fmdel2="${e.id}">🗑 刪除</button>` : ''}</div></div>`; };
  const pubs = E.filter(e => e.status === 'published'), fresh = pubs.filter(e => !e.cloudId).length;
  /* 依單元分組：同一單元的卷排在一起，最新的放最上面 */
  const byUnit = new Map();
  E.forEach(e => { const k = e.unit || fmShort(e.title || e.topic || '').badge; if (!byUnit.has(k)) byUnit.set(k, []); byUnit.get(k).push(e); });
  const cards = [...byUnit.entries()].map(([k, list]) => [k, list.sort((a, b) => String(b.created || '').localeCompare(String(a.created || '')))])
    .sort((a, b) => (!a[0] ? 1 : !b[0] ? -1 : String(b[1][0].created || '').localeCompare(String(a[1][0].created || ''))) || a[0].localeCompare(b[0], undefined, { numeric: true }))
    .map(([k, list]) => {
      const name = (list.find(e => e.topic) || {}).topic || '';
      return `<div class="fmug-h">${k ? `📚 ${fmEsc(k)}${name ? '・' + fmEsc(name) : ''}（${list.length} 份）` : '📚 其他檢測卷'}</div>` + list.map(card).join(''); }).join('');
  return fmCxTeachBar() + `<div class="row wrap"><button class="btn main" id="fmNew">➕ 匯入新檢測卷</button><button class="btn sm" id="fmImp">📂 匯入檢測卷／備份檔</button><button class="btn sm" id="fmBak">💾 匯出全部備份</button>${pubs.length ? `<button class="btn sm" id="fmCxAll">☁️ 一鍵上傳雲端（${pubs.length} 份）${fresh ? `・${fresh} 份未上傳` : ''}</button>` : ''}<button class="btn sm" id="fmStu">📋 學生學習紀錄</button><span class="grow"></span><button class="btn sm" id="fmOut">登出</button><input type="file" id="fmImpF" accept=".json,application/json" hidden></div>
    ${FM_MSG ? `<p class="mnote">${FM_MSG}</p>` : ''}
    ${E.length ? cards : '<p class="dim">還沒有檢測卷。按「匯入新檢測卷」上傳原卷（PDF、圖片、Word）。</p>'}
    <p class="mnote small">流程：① 上傳原卷 → ② 系統辨識題目與配分 → ③ 老師逐題校對 → ④ 確認後發布鎖定 → ⑤ 作答、列印、批改。發布後題目與配分不能修改；若發現錯誤請「建立新版本」，舊版與作答紀錄會保留。</p>`;
}
function fmTeachBind(E, R) {
  FM_MSG = '';
  const ex = id => E.find(e => e.id === id);
  $('#fmOut').onclick = () => { FM_TEACH = false; fmOpen('list'); };
  $('#fmNew').onclick = () => fmEditor(null);
  $('#fmStu').onclick = () => { sfx('tap'); teacherZone(); };
  fmCxTeachBind(); document.querySelectorAll('[data-fmcx]').forEach(b => b.onclick = () => fmCxPublishLocal(ex(b.dataset.fmcx)));
  if ($('#fmCxAll')) $('#fmCxAll').onclick = () => fmCxPublishAll(E);
  $('#fmImp').onclick = () => $('#fmImpF').click();
  $('#fmImpF').onchange = async ev => { const f = ev.target.files[0]; if (!f) return; try { const b = JSON.parse(await f.text()); const n = await fmImportBundle(b, 'file'); FM_MSG = `✅ 匯入 ${n} 份檢測卷`; } catch (e) { FM_MSG = '⚠️ 檔案格式不對：' + e.message; } fmOpen('tch'); };
  $('#fmBak').onclick = async () => fmDownload(`數學小森村_正式檢測備份_${fmNow().slice(0, 10)}.json`, JSON.stringify(await fmBundle(E, true)));
  document.querySelectorAll('[data-fmed]').forEach(b => b.onclick = () => fmEditor(ex(b.dataset.fmed)));
  document.querySelectorAll('[data-fmview]').forEach(b => b.onclick = () => fmIntro(b.dataset.fmview, true));
  document.querySelectorAll('[data-fmdel]').forEach(b => b.onclick = async () => { if (!await fmAsk('確定刪除這份草稿？（原卷檔也會一起刪除，無法復原）')) return; const e = ex(b.dataset.fmdel); for (const f of e.files) await fmDel('files', f); await fmDel('exams', e.id); fmOpen('tch'); });
  document.querySelectorAll('[data-fmarc]').forEach(b => b.onclick = async () => { const e = ex(b.dataset.fmarc); e.status = 'archived'; await fmPut('exams', e); fmOpen('tch'); });
  document.querySelectorAll('[data-fmpub2]').forEach(b => b.onclick = async () => { const e = ex(b.dataset.fmpub2); e.status = 'published'; await fmPut('exams', e); fmOpen('tch'); });
  document.querySelectorAll('[data-fmnv]').forEach(b => b.onclick = async () => { const e = ex(b.dataset.fmnv), n = JSON.parse(JSON.stringify(e));
    Object.assign(n, { id: fmId('E'), ver: Math.max(...E.filter(x => x.sid === e.sid).map(x => x.ver)) + 1, status: 'draft', vid: '', publishedAt: '', created: fmNow(), from: e.vid, source: 'local' }); n.items.forEach(it => it.ok = false);
    await fmPut('exams', n); FM_MSG = `已建立「${e.title}」第 ${n.ver} 版草稿；第 ${e.ver} 版與既有作答紀錄都保留。`; fmEditor(n); });
  document.querySelectorAll('[data-fmrs]').forEach(b => b.onclick = () => fmResults(b.dataset.fmrs));
  document.querySelectorAll('[data-fmpr]').forEach(b => b.onclick = () => fmPrintDlg(b.dataset.fmpr, null, false));
  document.querySelectorAll('[data-fmpaper]').forEach(b => b.onclick = () => fmPaperEntry(b.dataset.fmpaper));
  document.querySelectorAll('[data-fmexp]').forEach(b => b.onclick = async () => { const e = ex(b.dataset.fmexp); fmDownload(`檢測卷_${e.title}_第${e.ver}版.json`, JSON.stringify(await fmBundle([e], false))); });
  document.querySelectorAll('[data-fmdel2]').forEach(b => b.onclick = () => fmDeleteExam(ex(b.dataset.fmdel2), 'tch'));
}

/* ---------- 匯出／匯入（原卷檔以 dataURL 一起打包） ---------- */
const fmB2U = b => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); });
const fmU2B = async u => (await fetch(u)).blob();
async function fmBundle(E, withResults) {
  const files = []; for (const e of E) for (const id of e.files) { const f = await fmGet('files', id); if (f) files.push({ id: f.id, name: f.name, type: f.type, data: await fmB2U(await fmBlob(f)) }); }
  const R = withResults ? (await fmAll('results')).filter(r => E.some(e => e.id === r.examId)) : [];
  return { kind: 'mf-formal-exam', v: 1, at: fmNow(), exams: E, files, results: R };
}
async function fmImportBundle(b, source) {
  if (!b || b.kind !== 'mf-formal-exam') { if (b && b.items && b.title) b = { kind: 'mf-formal-exam', exams: [b], files: [] }; else throw new Error('不是檢測卷檔'); }
  let n = 0;
  for (const f of b.files || []) if (!(await fmGet('files', f.id))) await fmPut('files', f.data ? { id: f.id, name: f.name, type: f.type, blob: await fmU2B(f.data) } : { id: f.id, name: f.name, type: f.type, url: f.url, previews: f.previews });
  for (const e0 of b.exams || []) { const e = Object.assign({ files: [], items: [], cfg: {} }, e0); e.cfg = Object.assign({}, FM_CFG0, e.cfg);
    const old = await fmGet('exams', e.id); if (old && source === 'site') continue; if (old && old.status !== 'draft' && old.vid !== e.vid) e.id = fmId('E');
    if (source === 'site') e.source = 'site'; if (e.status === 'published' && !e.vid) e.vid = 'V' + e.ver + '-' + fmHash(JSON.stringify(e.items));
    if (source === 'site') for (const oid of e.replaces || []) { const o = await fmGet('exams', oid); if (o && o.source === 'site' && o.status === 'published') { o.status = 'archived'; await fmPut('exams', o); } }
    await fmPut('exams', e); n++; }
  for (const r of b.results || []) if (!(await fmGet('results', r.id))) await fmPut('results', r);
  return n;
}
function fmDownload(name, text, type = 'application/json') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }

/* ================= 匯入與校對編輯器（只在草稿階段） ================= */
async function fmEditor(e) {
  if (!e) { e = { id: fmId('E'), sid: fmId('S'), title: '', ver: 1, status: 'draft', created: fmNow(), files: [], items: [], declTotal: '', note: '', cfg: Object.assign({}, FM_CFG0), source: 'local' }; }
  if (e.status !== 'draft') return toast('已發布的檢測卷不能修改，請建立新版本');
  if (FM_EDIT !== e) FM_ACT = null; FM_EDIT = e; await fmPut('exams', e); closeModal();
  const files = []; for (const id of e.files) { const f = await fmGet('files', id); if (f) files.push(f); }
  const tot = fmTotal(e), okN = e.items.filter(it => it.ok).length, decl = +e.declTotal || 0;
  const tasks = Object.values(typeof BANK_BY === 'object' ? BANK_BY : {}).filter(b => !b.game);
  const C = e.cfg;
  const chk = (k, t, dis) => `<label class="fmck"><input type="checkbox" data-fmc="${k}" ${C[k] ? 'checked' : ''} ${dis ? 'disabled' : ''}> ${t}</label>`;
  setScreen(`<div class="fmed noic"><div class="exhd"><button class="btn sm" id="fmBack">◀ 回教師管理</button><b>📝 檢測卷校對（草稿・第 ${e.ver} 版）</b><span class="grow"></span><button class="btn sm" id="fmPrev">👀 學生畫面預覽</button></div>
    <div class="fmgrid"><section class="fmorig"><h3>① 原卷檔案</h3>${fmOrigHtml(files)}
      <div class="row wrap">${files.some(x => /^image\/|pdf/.test(x.type)) ? '<button class="btn sm main" id="fmCropNew">✂️ 框選原卷新增題目</button>' : ''}<label class="btn sm">📎 上傳原卷（PDF／圖片／Word）<input type="file" id="fmFile" accept=".pdf,image/*,.docx,.doc" multiple hidden></label>${files.length ? '<button class="btn sm" id="fmDelF">移除全部原卷檔</button>' : ''}</div>
      <h3>② 系統辨識題目</h3><div class="row wrap"><button class="btn sm" id="fmOcr" ${files.some(f => /pdf|word|officedocument/.test(f.type)) ? '' : 'disabled'}>🔍 從原卷讀取文字（Word／有文字的 PDF）</button></div>
      <textarea id="fmPaste" rows="7" placeholder="也可以把原卷文字貼在這裡，例如：&#10;一、選擇題（每題 5 分）&#10;1. 下面哪一個數最大？ (A) 0.5 (B) 0.05 (C) 5 (D) 0.55&#10;答案：C&#10;2. 15 ÷ 3 ＝？（10分）答案：5"></textarea>
      <div class="row wrap"><button class="btn sm main" id="fmParse">🦉 辨識成題目（取代現有題目）</button><button class="btn sm" id="fmParseAdd">接在後面</button></div>
      <p class="mnote small">⚠️ 自動辨識可能有錯字、漏題、符號或配分錯誤，每一題都要對照原卷校對並勾選「已核對」才能發布。掃描圖片無法自動辨識，請手動輸入或貼上文字。</p></section>
    <section class="fmform"><h3>③ 逐題校對</h3>
      <div class="exform"><label>檢測卷名稱 <input id="fmTitle" value="${fmEsc(e.title)}" placeholder="例：數學基礎級檢測卷"></label><label>原卷標示總分 <input id="fmDecl" type="number" value="${fmEsc(e.declTotal)}" style="width:80px"></label>
        <label>單元 <input id="fmUnit" value="${fmEsc(e.unit || '')}" placeholder="例：3-3" style="width:72px"></label><label>卷次 <input id="fmSeries" value="${fmEsc(fmSeriesOf(e))}" placeholder="01" style="width:56px"></label><label>年級 <select id="fmGrade"><option value="">自動</option>${[1, 2, 3, 4, 5, 6].map(g => `<option value="${g}" ${e.grade === g ? 'selected' : ''}>${'一二三四五六'[g - 1]}年級</option>`).join('')}</select></label>
        <label style="flex-basis:100%">原卷特殊規則／備註 <input id="fmNote" value="${fmEsc(e.note)}" placeholder="例：第 5 題計算過程給分（請設為人工批改）"></label></div>
      <div class="fmsum ${decl && decl !== tot ? 'bad' : ''}">共 <b>${e.items.length}</b> 題｜配分合計 <b>${fmR(tot)}</b> 分${decl ? `｜原卷標示 <b>${decl}</b> 分 ${decl === fmR(tot) ? '✅ 一致' : '❌ 不一致，請對照原卷'}` : '｜請填原卷標示總分以便核對'}｜已核對 <b>${okN}/${e.items.length}</b></div>
      <div id="fmItems">${e.items.map((it, i) => fmItemHtml(it, i, e.items.length)).join('')}</div>
      <datalist id="fmTasks">${tasks.map(b => `<option value="${b.id}">${fmEsc((b.group || '') + ' ' + (b.title || ''))}</option>`).join('')}</datalist>
      <div class="row wrap"><button class="btn sm" id="fmAdd">➕ 新增一題</button><button class="btn sm main" id="fmShot">📸 用截圖新增題目</button><input type="file" id="fmShotF" accept="image/*" multiple hidden><button class="btn sm" id="fmOkAll">☑ 全部標為已核對</button></div>
      <p class="mnote small">💡 截圖做題庫：用電腦截圖（Windows：Win＋Shift＋S；Mac：Cmd＋Ctrl＋Shift＋4），回到這裡按 <b>Ctrl＋V</b>（Mac：Cmd＋V）就會新增一題，可以連續貼很多張。想把截圖放進某一題，先點一下那一題再貼。</p>
      <h3>④ 檢測設定</h3><div class="fmcfg">
        <label>作答方式 <select data-fmc="mode"><option value="online" ${C.mode === 'online' ? 'selected' : ''}>線上作答</option><option value="paper" ${C.mode === 'paper' ? 'selected' : ''}>列印紙本作答</option><option value="both" ${C.mode === 'both' ? 'selected' : ''}>線上與紙本皆可</option></select></label>
        <label>預設列印 <select data-fmc="printType"><option value="original" ${C.printType === 'original' ? 'selected' : ''}>原始空白卷</option><option value="answer" ${C.printType === 'answer' ? 'selected' : ''}>學生作答卷</option><option value="graded" ${C.printType === 'graded' ? 'selected' : ''}>批改成績卷</option></select></label>
        ${chk('autoGrade', '可明確判定的題目自動批改')}${chk('showResultImmediately', '交卷後立即顯示分數')}${chk('showScore', '學生可查看成績')}${chk('studentPrint', '學生可列印紙本卷')}
        ${chk('preserveOriginalQuestions', '鎖定原卷題目（不改寫）', 1)}${chk('preserveOriginalOrder', '鎖定題號與順序（不隨機）', 1)}${chk('preserveOriginalScores', '鎖定原卷配分與總分（不重新分配）', 1)}${chk('lockOriginal', '發布後鎖定正式版本', 1)}</div>
      <div class="row wrap fmpub"><span id="fmWhy" class="mnote"></span><span class="grow"></span><button class="btn main" id="fmPublish">🔒 確認並發布</button></div></section></div></div>`, 'formal');
  fmEditorBind(e); fmPdfFill();
}
function fmItemHtml(it, i, n) {
  const opt = (it.options || []).map(o => o.t ? `${o.k}. ${o.t}` : o.k).join('\n');
  return `<div class="fmit ${it.ok ? 'ok' : ''}" data-i="${i}"><div class="fmrow"><label>題號 <input data-f="no" value="${fmEsc(it.no)}" style="width:56px"></label>
    <label>題型 <select data-f="type">${Object.entries(FM_TYPES).map(([k, t]) => `<option value="${k}" ${it.type === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <label>配分 <input data-f="points" type="number" step="0.5" value="${fmEsc(it.points)}" style="width:64px"> 分</label>${['num', 'text'].includes(it.type) ? `<label>作答格數 <input data-f="parts" type="number" min="1" max="9" value="${+it.parts || 1}" style="width:48px"> 格</label>` : ''}<span class="grow"></span>
    <button class="btn xs" data-mv="-1" ${i ? '' : 'disabled'}>▲</button><button class="btn xs" data-mv="1" ${i < n - 1 ? '' : 'disabled'}>▼</button><button class="btn xs" data-rm="1">✕</button></div>
    <label class="fmfull">題目（照原卷原文）<textarea data-f="text" rows="${Math.min(8, Math.max(2, String(it.text || '').split('\n').length))}">${fmEsc(it.text)}</textarea></label>
    <div class="fmfull fmpic">題目附圖 ${it.img ? fmImg(it) : '<span class="dim small">（沒有圖。選取這題後按 Ctrl+V 可以直接貼上截圖）</span>'}
      <div class="row wrap"><button class="btn xs" data-pic="paste">📋 貼上截圖</button><button class="btn xs" data-pic="file">📁 選圖片</button><button class="btn xs" data-pic="crop">✂️ 從原卷框選</button>${it.img ? '<button class="btn xs" data-pic="del">🗑 移除圖片</button>' : ''}<input type="file" accept="image/*" hidden data-picf></div></div>
    <label class="fmfull">作答說明（不是原卷內容，只顯示在線上作答，例如「這一格：第 2 格」）<input data-f="tip" value="${fmEsc(it.tip || '')}" style="width:100%"></label>
    ${it.type === 'choice' || it.type === 'multi' ? `<label class="fmfull">選項（一行一個，格式「A. 內容」；只有代號就只寫代號）<textarea data-f="opts" rows="${Math.max(2, (it.options || []).length)}">${fmEsc(opt)}</textarea></label>` : ''}
    <div class="fmrow"><label>標準答案 <input data-f="answer" value="${fmEsc(it.answer)}" placeholder="${it.type === 'multi' ? 'A,C' : it.type === 'choice' ? 'B' : it.type === 'manual' ? '（參考答案，可不填）' : it.parts > 1 ? '每格答案用「；」隔開，同一格多個答案用 | 隔開' : '多個可接受答案用 | 隔開'}"></label>
      ${it.type !== 'manual' ? `<label class="fmck"><input type="checkbox" data-f="hand" ${it.hand ? 'checked' : ''}> 需老師看過程／部分給分（改為人工批改）</label>` : ''}</div>
    <div class="fmrow"><label>對應概念 <input data-f="concept" value="${fmEsc(it.concept)}" placeholder="例：分數除法" style="width:120px"></label><label>錯題練習關卡 <input data-f="practice" list="fmTasks" value="${fmEsc(it.practice)}" placeholder="選擇關卡" style="width:150px"></label>
      <span class="grow"></span><label class="fmck fmokc"><input type="checkbox" data-f="ok" ${it.ok ? 'checked' : ''}> ✅ 已對照原卷核對</label></div></div>`;
}
function fmEditorBind(e) {
  const saveE = async (rerender) => { await fmPut('exams', e); if (!rerender) return; const sc = [document.scrollingElement, $('#screen'), document.querySelector('.fmform'), document.querySelector('.fmed')].map(x => x ? x.scrollTop : 0);
    await fmEditor(e); [document.scrollingElement, $('#screen'), document.querySelector('.fmform'), document.querySelector('.fmed')].forEach((x, i) => { if (x) x.scrollTop = sc[i]; }); };
  $('#fmBack').onclick = () => { goHome(); fmOpen('tch'); };
  $('#fmPrev').onclick = () => fmIntro(e.id, true);
  $('#fmTitle').onchange = ev => { e.title = ev.target.value.trim(); saveE(); };
  $('#fmDecl').onchange = ev => { e.declTotal = ev.target.value.trim(); saveE(true); };
  $('#fmNote').onchange = ev => { e.note = ev.target.value; saveE(); };
  $('#fmUnit').onchange = ev => { e.unit = ev.target.value.trim(); saveE(); };
  $('#fmSeries').onchange = ev => { const v = ev.target.value.trim(); e.series = v ? String(+v || v).padStart(2, '0') : ''; saveE(); };
  $('#fmGrade').onchange = ev => { e.grade = +ev.target.value || ''; saveE(); };
  document.querySelectorAll('[data-fmc]').forEach(el => el.onchange = () => { e.cfg[el.dataset.fmc] = el.type === 'checkbox' ? el.checked : el.value; saveE(); });
  $('#fmFile').onchange = async ev => { for (const f of ev.target.files) { const id = fmId('F'); await fmPut('files', { id, name: f.name, type: f.type || (/\.docx$/i.test(f.name) ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : /\.pdf$/i.test(f.name) ? 'application/pdf' : ''), blob: f }); e.files.push(id); }
    if (!e.title && ev.target.files[0]) e.title = ev.target.files[0].name.replace(/\.[^.]+$/, ''); saveE(true); };
  if ($('#fmDelF')) $('#fmDelF').onclick = async () => { if (!await fmAsk('移除全部原卷檔？')) return; for (const id of e.files) await fmDel('files', id); e.files = []; saveE(true); };
  $('#fmOcr').onclick = async () => { const b = $('#fmOcr'); b.disabled = true; b.textContent = '⏳ 讀取中…'; let t = '';
    try { for (const id of e.files) { const f = await fmGet('files', id); if (!f) continue; if (/officedocument|word/.test(f.type) || /\.docx$/i.test(f.name)) t += await fmDocxText(await fmBlob(f)) + '\n'; else if (/pdf/.test(f.type)) t += await fmPdfText(await fmBlob(f)) + '\n'; } } catch (er) { toast('⚠️ ' + er.message); }
    $('#fmPaste').value = t.trim() || $('#fmPaste').value; b.disabled = false; b.textContent = '🔍 從原卷讀取文字（Word／有文字的 PDF）'; if (!t.trim()) toast('讀不到文字（可能是掃描檔），請手動輸入或貼上'); else toast('✅ 已讀取文字，請檢查後按「辨識成題目」'); };
  const parse = add => { const L = fmParse($('#fmPaste').value); if (!L.length) return toast('沒有辨識到題目，請確認每題前面有題號（例如 1. 或 (1)）'); e.items = add ? e.items.concat(L) : L; toast(`🦉 辨識出 ${L.length} 題，請逐題校對`); saveE(true); };
  $('#fmParse').onclick = async () => { if (e.items.length && !await fmAsk('取代目前的所有題目？')) return; parse(false); };
  $('#fmParseAdd').onclick = () => parse(true);
  const blankItem = () => ({ no: String(e.items.length + 1), type: 'num', text: '', options: [], answer: '', points: '', ok: false });
  $('#fmAdd').onclick = () => { e.items.push(blankItem()); FM_ACT = e.items.length - 1; saveE(true); };
  $('#fmOkAll').onclick = async () => { if (!await fmAsk(`把全部 ${e.items.length} 題標為已核對？`)) return; e.items.forEach(it => it.ok = true); saveE(true); };
  const addShots = async blobs => { let n = 0; for (const b of blobs) { const u = await fmPicUrl(b); if (!u) continue; const it = blankItem(); it.img = u; e.items.push(it); n++; } if (n) { FM_ACT = null; toast(`📸 新增了 ${n} 題（請補上題號、配分、答案）`); saveE(true); } };
  $('#fmShot').onclick = () => $('#fmShotF').click();
  if ($('#fmCropNew')) $('#fmCropNew').onclick = () => fmCropDlg(e, blob => addShots([blob]));
  $('#fmShotF').onchange = ev => addShots([...ev.target.files]);
  const setPic = async (i, blob) => { const u = await fmPicUrl(blob); if (!u) return toast('這不是圖片'); e.items[i].img = u; e.items[i].ok = false; FM_ACT = null; toast(`📸 已放進第 ${e.items[i].no || i + 1} 題`); saveE(true); };
  if (FM_PASTE) document.removeEventListener('paste', FM_PASTE);
  FM_PASTE = ev => { if (!document.querySelector('.fmed')) { document.removeEventListener('paste', FM_PASTE); FM_PASTE = null; return; }
    const files = [...((ev.clipboardData && ev.clipboardData.items) || [])].filter(x => x.kind === 'file' && /^image\//.test(x.type)).map(x => x.getAsFile()).filter(Boolean);
    if (!files.length) return; ev.preventDefault();
    if (FM_ACT != null && e.items[FM_ACT]) setPic(FM_ACT, files[0]); else addShots(files); };
  document.addEventListener('paste', FM_PASTE);
  if (FM_ACT != null && document.querySelector(`.fmit[data-i="${FM_ACT}"]`)) document.querySelector(`.fmit[data-i="${FM_ACT}"]`).classList.add('act');
  document.querySelectorAll('.fmit').forEach(box => { const it = e.items[+box.dataset.i];
    box.querySelectorAll('[data-f]').forEach(el => el.onchange = () => { const f = el.dataset.f;
      if (f === 'opts') it.options = el.value.split('\n').map(s => s.trim()).filter(Boolean).map((s, j) => { const m = s.match(/^[（(]?([^\s.．、:：)）]{1,6})[)）.．、:：]\s+(.*)$/) || s.match(/^[（(]?([A-Za-zＡ-Ｚ①-⑨])[)）.．、:：]\s*(.*)$/); return m ? { k: fmKey(m[1]), t: m[2] } : { k: fmKey(s), t: '' }; });
      else if (el.type === 'checkbox') it[f] = el.checked; else if (f === 'points') it.points = el.value === '' ? '' : +el.value; else if (f === 'parts') it.parts = +el.value > 1 ? +el.value : ''; else it[f] = el.value;
      if (f !== 'ok' && f !== 'concept' && f !== 'practice' && f !== 'tip') it.ok = false;
      saveE(['type', 'points', 'ok', 'opts', 'hand', 'parts'].includes(f) || f === 'no' || f === 'text' || f === 'answer' ? true : false); });
    box.addEventListener('pointerdown', () => { FM_ACT = +box.dataset.i; document.querySelectorAll('.fmit.act').forEach(x => x.classList.remove('act')); box.classList.add('act'); });
    box.addEventListener('focusin', () => { FM_ACT = +box.dataset.i; document.querySelectorAll('.fmit.act').forEach(x => x.classList.remove('act')); box.classList.add('act'); });
    const pf = box.querySelector('[data-picf]'); pf.onchange = ev => { if (ev.target.files[0]) setPic(+box.dataset.i, ev.target.files[0]); };
    box.querySelectorAll('[data-pic]').forEach(b => b.onclick = async () => { const t = b.dataset.pic, i = +box.dataset.i; FM_ACT = i;
      if (t === 'file') return pf.click();
      if (t === 'del') { if (!await fmAsk('移除這題的附圖？')) return; delete it.img; it.ok = false; return saveE(true); }
      if (t === 'crop') return fmCropDlg(e, blob => setPic(i, blob));
      try { const L = await navigator.clipboard.read(); for (const c of L) { const ty = c.types.find(x => /^image\//.test(x)); if (ty) return setPic(i, await c.getType(ty)); } toast('剪貼簿裡沒有圖片，請先截圖'); }
      catch (er) { toast('請直接按 Ctrl＋V（Mac：Cmd＋V）貼上截圖'); } });
    box.querySelector('[data-rm]').onclick = async () => { if (!await fmAsk(`刪除第 ${it.no} 題？`)) return; e.items.splice(+box.dataset.i, 1); saveE(true); };
    box.querySelectorAll('[data-mv]').forEach(b => b.onclick = () => { const i = +box.dataset.i, j = i + +b.dataset.mv; [e.items[i], e.items[j]] = [e.items[j], e.items[i]]; e.items[i].ok = e.items[j].ok = false; saveE(true); });
  });
  const why = fmPublishCheck(e); $('#fmWhy').textContent = why ? '⚠️ ' + why : '✅ 可以發布'; $('#fmPublish').disabled = !!why;
  $('#fmPublish').onclick = async () => { const w = fmPublishCheck(e); if (w) return toast(w);
    if (!await fmAsk(`發布「${e.title}」第 ${e.ver} 版？\n共 ${e.items.length} 題、總分 ${fmTotal(e)} 分。\n發布後題目、題號、順序與配分都會鎖定，不能再修改。`)) return;
    e.status = 'published'; e.publishedAt = fmNow(); e.vid = 'V' + e.ver + '-' + fmHash(JSON.stringify(e.items.map(({ ok, ...x }) => x)) + e.files.join());
    await fmPut('exams', e); FM_MSG = `🔒 已發布「${e.title}」，版本識別碼 ${e.vid}`; sfx('ok'); goHome(); fmOpen('tch'); };
}
function fmPublishCheck(e) {
  if (!e.title) return '請填檢測卷名稱';
  if (!e.files.length && !e.from && !e.items.some(it => it.img)) return '請上傳原始檢測卷檔，或用截圖建立題目';
  const empty = e.items.find(it => !String(it.text || '').trim() && !it.img); if (empty) return `第 ${empty.no} 題沒有題目文字也沒有附圖`;
  if (!e.items.length) return '還沒有題目';
  const bad = e.items.find(it => it.points === '' || !(+it.points >= 0)); if (bad) return `第 ${bad.no} 題沒有配分`;
  const noA = e.items.find(it => it.type !== 'manual' && !it.hand && !String(it.answer || '').trim()); if (noA) return `第 ${noA.no} 題沒有標準答案（或改為人工批改）`;
  const noO = e.items.find(it => (it.type === 'choice' || it.type === 'multi') && !(it.options || []).length); if (noO) return `第 ${noO.no} 題沒有選項`;
  const nos = e.items.map(it => String(it.no).trim()); const dup = nos.find((x, i) => !x || nos.indexOf(x) !== i); if (dup != null) return dup ? `題號「${dup}」重複` : '有題目沒有題號';
  if (!(+e.declTotal > 0)) return '請填原卷標示的總分，系統會核對配分合計';
  if (fmR(fmTotal(e)) !== +e.declTotal) return `配分合計 ${fmR(fmTotal(e))} 分 ≠ 原卷總分 ${e.declTotal} 分`;
  const nk = e.items.filter(it => !it.ok).length; if (nk) return `還有 ${nk} 題沒勾「已核對」`;
  return '';
}
const fmKey = k => { const c = String(k).trim().replace(/[Ａ-Ｚａ-ｚ０-９＞＜＝]/g, x => String.fromCharCode(x.charCodeAt(0) - 0xFEE0)); const ci = '①②③④⑤⑥⑦⑧⑨'.indexOf(c); return ci >= 0 ? String(ci + 1) : c.toUpperCase(); };

/* ---------- 辨識：把原卷文字切成題目（只切開，不改寫內容） ---------- */
function fmParse(text) {
  const lines = String(text || '').replace(/\r/g, '').split('\n'), out = []; let cur = null, each = null;
  const startRe = /^\s*(?:第\s*)?([0-9０-９]{1,3})\s*(?:題)?\s*[.．、)）]\s*|^\s*[（(]\s*([0-9０-９]{1,3})\s*[)）]\s*/;
  const ptRe = /[（(]\s*([0-9０-９]+(?:\.[0-9]+)?)\s*分\s*[)）]/;
  for (let raw of lines) { const line = raw.replace(/\s+$/, ''); if (!line.trim()) continue;
    const sec = line.match(/^\s*[一二三四五六七八九十]+\s*[、.．]\s*(.*)$/); if (sec) { const m = sec[1].match(/每題\s*([0-9０-９]+(?:\.\d+)?)\s*分/); each = m ? +fmKey(m[1]) : null; cur = null; continue; }
    const am = line.match(/^\s*(?:答案|Ans(?:wer)?)\s*[:：]\s*(.+)$/i); if (am && cur) { cur.answer = am[1].trim(); continue; }
    const m = line.match(startRe);
    if (m) { cur = { no: fmKey(m[1] || m[2]), type: 'num', text: line.slice(m[0].length), options: [], answer: '', points: each != null ? each : '', ok: false }; out.push(cur); }
    else if (cur) cur.text += '\n' + line.trim(); else continue;
    const ia = cur.text.match(/\s*(?:答案|Ans)\s*[:：]\s*(\S+)\s*$/); if (ia) { cur.answer = ia[1]; cur.text = cur.text.slice(0, ia.index); }
  }
  out.forEach(it => { const p = it.text.match(ptRe); if (p) it.points = +fmKey(p[1]);
    const om = it.text.split(/\s*[（(]\s*([A-DＡ-Ｄ])\s*[)）]\s*|\s+([A-D])[.．、]\s*|\s*([①②③④])\s*/);
    if (om.length >= 5) { const stem = om[0], opts = []; for (let k = 1; k < om.length; k += 4) { const key = om[k] || om[k + 1] || om[k + 2]; if (key) opts.push({ k: fmKey(key), t: (om[k + 3] || '').trim() }); }
      if (opts.length >= 2) { it.options = opts; it.text = stem.trim(); it.type = /[,，、]/.test(it.answer) ? 'multi' : 'choice'; it.answer = it.answer.split(/[,，、\s]+/).filter(Boolean).map(fmKey).join(','); } }
    if (it.type === 'num' && it.answer && !/^[-+]?[\d０-９.,/\s又]+$/.test(it.answer)) it.type = 'text';
    if (it.type === 'num' && !it.answer) it.type = 'manual';
    it.text = it.text.trim(); });
  return out;
}
/* Word（.docx）文字：瀏覽器內建解壓縮，不用外部套件 */
async function fmDocxText(blob) {
  const buf = new Uint8Array(await blob.arrayBuffer()), dv = new DataView(buf.buffer);
  let eocd = -1; for (let i = buf.length - 22; i >= Math.max(0, buf.length - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('這不是 .docx 檔（舊版 .doc 請另存成 .docx）');
  let p = dv.getUint32(eocd + 16, true); const n = dv.getUint16(eocd + 10, true);
  for (let k = 0; k < n; k++) { const meth = dv.getUint16(p + 10, true), csz = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
    const name = new TextDecoder().decode(buf.slice(p + 46, p + 46 + nl));
    if (name === 'word/document.xml') { const lnl = dv.getUint16(off + 26, true), lxl = dv.getUint16(off + 28, true), data = buf.slice(off + 30 + lnl + lxl, off + 30 + lnl + lxl + csz);
      let xml; if (meth === 0) xml = new TextDecoder().decode(data); else { if (typeof DecompressionStream !== 'function') throw new Error('這個瀏覽器不支援讀取 Word，請貼上文字'); xml = await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); }
      return xml.replace(/<w:tab\/>/g, '\t').replace(/<w:br\/>/g, '\n').replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&'); }
    p += 46 + nl + xl + cl; }
  throw new Error('Word 檔裡找不到內文');
}
/* PDF 文字層（需要網路載入 pdf.js；掃描檔沒有文字層） */
async function fmPdfText(blob) {
  let lib; try { lib = await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.min.mjs'); lib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs'; } catch (e) { throw new Error('需要網路才能讀取 PDF 文字，請改用貼上'); }
  const doc = await lib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise; let out = '';
  for (let i = 1; i <= doc.numPages; i++) { const tc = await (await doc.getPage(i)).getTextContent(), rows = [];
    tc.items.forEach(t => { const y = Math.round(t.transform[5]); let r = rows.find(r => Math.abs(r.y - y) < 4); if (!r) rows.push(r = { y, a: [] }); r.a.push([t.transform[4], t.str]); });
    rows.sort((a, b) => b.y - a.y).forEach(r => out += r.a.sort((a, b) => a[0] - b[0]).map(x => x[1]).join(' ').replace(/\s{2,}/g, ' ') + '\n'); }
  return out;
}

/* ---------- 原卷顯示 ---------- */
const FM_URL = {};
const fmUrl = f => FM_URL[f.id] || (FM_URL[f.id] = f.blob ? URL.createObjectURL(f.blob) : 'data/' + f.url);
const fmBlob = async f => f.blob || (await fetch('data/' + f.url)).blob();
const fmPdfPages = pages => pages.map((u, i) => `<div class="fmpdfpg"><span>第 ${i + 1} 頁</span><img src="${fmEsc(u)}" loading="lazy" alt="原卷第 ${i + 1} 頁"></div>`).join('');
function fmOrigHtml(files) {
  if (!files.length) return '<p class="dim">（還沒有上傳原卷）</p>';
  return `<div class="fmorigv">${files.map(f => /^image\//.test(f.type) ? `<img src="${fmUrl(f)}" alt="${fmEsc(f.name)}">`
    : f.previews?.length ? `<a class="btn sm" href="${fmEsc(fmUrl(f))}" target="_blank" rel="noopener">開啟原卷 PDF ↗</a>${fmPdfPages(f.previews.map(path => 'data/' + path))}`
    : /pdf/.test(f.type) ? `<div class="fmpdfv" data-fid="${fmEsc(f.id)}"><p class="dim">📄 正在打開「${fmEsc(f.name)}」…</p></div>`
    : `<div class="fmdoc">📘 ${fmEsc(f.name)}<br><small>Word 檔無法在瀏覽器直接顯示原版面</small> <a class="btn sm" href="${fmUrl(f)}" download="${fmEsc(f.name)}">下載原檔</a></div>`).join('')}</div>`;
}
const fmFiles = async e => { const L = []; for (const id of e.files) { const f = await fmGet('files', id); if (f) L.push(f); } return L; };

/* ================= 學生作答 ================= */
async function fmIntro(id, preview) {
  const e = await fmGet('exams', id); if (!e) return toast('找不到檢測卷');
  if (!preview && e.status !== 'published') return toast('這份檢測卷目前沒有開放');
  const cur = fmCur.get(); if (!preview && cur && cur.examId === id) { closeModal(); return fmRun(); }
  if (!preview && cur && !await fmAsk(`「${fmTitle(cur.title)}」還沒交卷，要放棄那份並開始新的檢測嗎？`)) return;
  const S = fmStu();
  modal(`<h2>🦉 ${preview ? '學生畫面預覽' : '準備開始正式檢測'}</h2><div class="exintro"><b>${fmEsc(fmTitle(e))}</b><p>共 ${e.items.length} 個作答欄・總分 ${fmTotal(e)} 分・版本 ${e.vid || '草稿'}</p>
    <ul><li>題目、題號、順序與配分都和原卷一樣</li><li>正式檢測不提供提示和教具，請自己作答</li><li>答案會自動儲存，可以按題號回去檢查</li><li>${e.cfg.showResultImmediately ? '交卷後立即顯示分數' : '交卷後由老師公布成績'}${e.items.some(it => it.type === 'manual' || it.hand) ? '；部分題目由老師批改' : ''}</li></ul>
    <label>姓名 <b>${fmEsc(S.name)}</b></label>　<label>班級 <input id="fmCls" value="${fmEsc(S.cls)}" style="width:110px" placeholder="（可不填）"></label></div>
    <div class="row center"><button class="btn main" id="fmStart">✏️ ${preview ? '開始預覽（不記錄成績）' : '開始作答'}</button></div>`, 'wide');
  $('#fmStart').onclick = () => { const cls = $('#fmCls').value.trim(); try { localStorage.setItem('mf_fm_cls', cls); } catch (er) {}
    const C = { examId: id, vid: e.vid, title: fmTitle(e), idx: 0, ans: e.items.map(() => null), t0: Date.now(), cls, preview: !!preview };
    if (preview) FM_PREVIEW = C; else fmCur.set(C); closeModal(); fmRun(preview); };
}
let FM_PREVIEW = null, FM_EXAM = null;
async function fmRun(preview) {
  const C = preview ? FM_PREVIEW : fmCur.get(); if (!C) return goHome();
  const e = FM_EXAM = await fmGet('exams', C.examId);
  if (!e) { fmCur.set(null); return goHome(); }
  const files = await fmFiles(e);
  C.work ||= [];
  const sv = () => { if (!C.preview) fmCur.set(C); };
  const draw = () => {
    const sourceItem = e.items[C.idx], a = C.ans[C.idx];
    const circleLegacy = e.id === 'EBY1-2-2-01' && ['一1','一2'].includes(sourceItem.no) && sourceItem.img;
    const blocksLegacy = e.id === 'EBY1-1-3-01' && ['二1','二2','二3'].includes(sourceItem.no) && sourceItem.draw;
    const it = circleLegacy ? { ...sourceItem, draw:sourceItem.img, img:null, drawMode:'circle' }
      : blocksLegacy ? { ...sourceItem, drawMode:'circle' } : sourceItem;
    const paintTable = it.type === 'multi' && it.text.includes('塗上顏色') && it.text.includes('〔表格〕');
    const stem = paintTable ? it.text.split('〔表格〕')[0] : it.text;
    const locked = !!C.classroomFix && C.review.pts[C.idx] >= it.points;
    const work = !locked && !e.special && ['num','text','manual'].includes(it.type) ? fmWorkHtml(it,C.work[C.idx]) : '';
    const ans = locked ? `<p>原作答已得滿分</p>${fmSnap(a) || (fmBlank(a) ? '' : fmMath(Array.isArray(a) ? a.join('、') : a))}${fmWorkSummary(C.work[C.idx])}`
      : it.type === 'choice' ? `<div class="exopts">${it.options.map(o => `<button class="opt ${a === o.k ? 'picked' : ''}" data-fmo="${fmEsc(o.k)}">${fmOptL(o)}</button>`).join('')}</div>`
      : paintTable ? `<div class="fm-paint-table" role="group" aria-label="點選格子塗色">${it.options.map(o => `<button type="button" aria-pressed="${(a || []).includes(o.k)}" data-fmm="${fmEsc(o.k)}">${fmOptL(o)}</button>`).join('')}</div>`
      : it.type === 'multi' ? `<div class="exopts">${it.options.map(o => `<button class="opt ${(a || []).includes(o.k) ? 'picked' : ''}" data-fmm="${fmEsc(o.k)}">${(a || []).includes(o.k) ? '☑' : '☐'} ${fmOptL(o)}</button>`).join('')}</div><p class="mnote small">複選題：可以選不只一個</p>`
      : it.type === 'money' ? fmMoneyHtml(it)
      : it.draw ? fmDrawingHtml(it, a)
      : it.parts > 1 && ['num', 'text'].includes(it.type) && !it.hand ? `<div class="fields fmparts">${Array.from({ length: it.parts }, (_, j) => `<label class="fld"><span>第 ${j + 1} 格</span><input class="num" data-fma="${j}" inputmode="${it.type === 'num' ? 'decimal' : 'text'}" autocomplete="off" value="${fmEsc([].concat(a || [])[j] || '')}"></label>`).join('')}</div>`
      : it.type === 'num' && !it.hand ? `<div class="fields"><label class="fld"><span>答</span><input class="num" id="fmA" inputmode="decimal" autocomplete="off" value="${fmEsc(a || '')}"></label></div>`
      : `<textarea id="fmA" class="fmta" aria-label="作答欄" rows="${it.type === 'manual' || it.hand ? 5 : 2}" placeholder="${it.type === 'manual' || it.hand ? '把算式和答案寫在這裡' : '寫下答案'}">${fmEsc(a || '')}</textarea>`;
    const spTool = !locked && e.special && it.sp ? fmSpHtml(it) : '';
    const displayTitle = fmTitle(e);
    setScreen(`<div class="exam fmexam fm-answer-screen noic${e.special ? ' fm-sp' : ''}"><div class="exhd"><button class="btn sm" id="fmQuit">⏸ ${C.preview ? '結束預覽' : '先離開（會自動儲存）'}</button><b class="fm-answer-title">🦉 ${fmEsc(displayTitle)}${C.preview ? '（預覽）' : ''}${C.review ? '｜訂正中' : ''}</b>${C.deadline ? '<b id="cxTimer" class="cxtimer"></b>' : ''}<span class="dim small">${fmEsc(e.vid || '')}</span></div>
      <div class="exdots">${e.items.map((x, i) => `<button class="${i === C.idx ? 'on' : ''} ${C.ans[i] != null && C.ans[i] !== '' && !(Array.isArray(C.ans[i]) && !C.ans[i].length) ? 'ok' : ''}" data-fmj="${i}" ${C.review && (C.review.pts || [])[i] != null && C.review.pts[i] < (+x.points || 0) ? 'style="border-color:#e0302a;color:#c0392b"' : ''}>${fmEsc(x.no)}</button>`).join('')}</div>
      <div class="fmrun"><section class="exq${it.paper ? ' fm-paper-question' : ''}"><span class="exno">第 ${fmEsc(it.no)} 題（${it.points} 分）｜${C.idx + 1}／${e.items.length}</span><p class="q fmq">${fmMath(stem)}</p>${e.special ? '<button type="button" class="btn sm fmsp-say" id="fmSay">🔊 唸給我聽</button>' : ''}${fmPrevCtx(e, C.idx)}${fmImg(it)}${it.tip ? `<p class="fmtip">📝 ${fmEsc(it.tip)}</p>` : ''}${C.review ? (() => { const p = (C.review.pts || [])[C.idx], cm = (C.review.comments || [])[C.idx]; return p != null && p < (+it.points || 0) || cm ? `<p class="fmtc">🦉 ${p != null ? `這題 ${p}／${it.points} 分` : ''}${p != null && p < (+it.points || 0) ? '，請訂正' : ''}${cm ? '：' + fmEsc(cm) : ''}</p>` : `<p class="fmtip">⭕ 這題老師說對了</p>`; })() : ''}${fmPrompt(it)}${spTool}${ans}${!locked ? fmSymbols(it) : ''}${work}
        <div class="row fmquestion-nav"><button class="btn" id="fmPrevQ" ${C.idx ? '' : 'disabled'}>◀ 上一題</button><span class="grow"></span>${C.idx < e.items.length - 1 ? '<button class="btn main" id="fmNext">下一題 ▶</button>' : `<button class="btn main" id="fmSubmit">${C.review ? '📮 交訂正' : '📮 交卷'}</button>`}</div></section>
        ${files.length ? `<details class="fmorigd" ${!it.paper && innerWidth > 900 ? 'open' : ''}><summary>📄 對照原卷（圖形、表格請看原卷）</summary>${fmOrigHtml(files)}</details>` : ''}</div></div>`, 'formal');
    fmPdfFill(); if (C.deadline) fmCxTimer(C.deadline, () => fmSubmit(e, fmCur.get() || C, true));
    if ($('#fmDdiv')) $('#fmDdiv').onclick = async () => { try { if (typeof ddFormalOpen !== 'function') await loadMod('math-tools'); ddFormalOpen(it.text, `formal|${e.id}|${C.t0}|${C.idx}`); } catch (x) { toast('工具載入失敗，請再按一次'); } };
    const saveAnswer = value => {
      C.ans[C.idx] = value; sv();
      document.querySelector(`[data-fmj="${C.idx}"]`)?.classList.toggle('ok', !fmBlank(value));
    };
    const inp = $('#fmA'); if (inp) { inp.oninput = () => saveAnswer(inp.value); fmBindSymbols(inp); }
    const partInps = [...document.querySelectorAll('[data-fma]')];
    if (partInps.length) { const arr = Array.from({ length: partInps.length }, (_, j) => [].concat(a || [])[j] || '');
      partInps.forEach((p, j) => { p.oninput = () => { arr[j] = p.value; saveAnswer(arr.slice()); }; p.addEventListener('focus', () => fmBindSymbols(p)); }); fmBindSymbols(partInps[0]); }
    if (!locked && it.type === 'money') fmMoneyMount(it, a, saveAnswer);
    if (e.special) { const say = $('#fmSay'); if (say) say.onclick = () => fmSpSay(e, it); if (!locked && it.sp) fmSpMount(e, it, C.idx); }
    if (!locked && it.draw) fmDrawingMount(it, a, saveAnswer);
    fmWorkBind(it,C.work[C.idx],value => {
      C.work[C.idx] = value; sv();
      document.querySelector(`[data-fmj="${C.idx}"]`)?.classList.toggle('ok', !fmBlank(C.ans[C.idx]) || fmWorkUsed(value));
    });
    document.querySelectorAll('[data-fmo]').forEach(b => b.onclick = () => { C.ans[C.idx] = b.dataset.fmo; sv(); sfx('tap'); draw(); });
    document.querySelectorAll('[data-fmm]').forEach(b => b.onclick = () => {
      const selected = new Set(C.ans[C.idx] || []), key = b.dataset.fmm;
      selected.has(key) ? selected.delete(key) : selected.add(key);
      saveAnswer([...selected].sort()); sfx('tap');
      if (paintTable) b.setAttribute('aria-pressed', selected.has(key));
      else draw();
    });
    document.querySelectorAll('[data-fmj]').forEach(b => b.onclick = () => { C.idx = +b.dataset.fmj; sv(); draw(); });
    $('#fmPrevQ').onclick = () => { C.idx--; sv(); draw(); };
    if ($('#fmNext')) $('#fmNext').onclick = () => { C.idx++; sv(); draw(); };
    if ($('#fmSubmit')) $('#fmSubmit').onclick = () => fmSubmit(e, C);
    $('#fmQuit').onclick = () => { if (C.preview) { FM_PREVIEW = null; goHome(); fmOpen('tch'); } else goHome(); };
  };
  draw();
}
const fmBlank = a => a == null || a === '' || (Array.isArray(a) && !a.some(x => String(x).trim())) || (typeof a === 'object' && !Array.isArray(a) && !(a.sel || []).length && !fmMoneySum0(a.cnt) && !(a.pen || []).length);
const fmMoneySum0 = c => Object.entries(c || {}).reduce((s, [d, n]) => s + (+d) * (+n || 0), 0);
const FM_SUBMITTING = new WeakSet();
async function fmSubmit(e, C, force) {
  if (FM_SUBMITTING.has(C)) return;
  FM_SUBMITTING.add(C);
  try { await fmSubmitNow(e,C,force); } finally { FM_SUBMITTING.delete(C); }
}
async function fmSubmitNow(e, C, force) {
  const blank = e.items.filter((_, i) => fmBlank(C.ans[i]) && !fmWorkUsed(C.work?.[i])).map(it => it.no);
  if (!force && !await fmAsk(blank.length ? `還有第 ${blank.join('、')} 題沒作答，確定要交卷嗎？` : '確定交卷嗎？交卷後就不能再修改。')) return;
  const r = fmGradeAll(e, C.ans, null, C.work);
  Object.assign(r, { id: fmId('R'), examId: e.id, vid: e.vid, title: fmTitle(e), stu: Object.assign(fmStu(), { cls: C.cls }), date: fmNow(), mins: Math.round((Date.now() - C.t0) / 60000), answers: C.ans, work:C.work || [], comments: e.items.map(() => ''), tcomment: '', showScore: e.cfg.showScore, src: 'online' });
  if (C.preview) { FM_PREVIEW = null; sfx('ok'); return fmResult(r, { preview: true }); }
  /* 成績也寫進學習紀錄（ST.exam.hist）：存檔後會自動同步上雲端，老師專區馬上看得到分數和錯題 */
  try { if (typeof exST === 'function' && typeof ST === 'object' && ST && ST.name) {
    const fa = (it, a) => fmBlank(a) ? '（沒作答）' : a && a.pen && it.type !== 'money' ? '圈畫作答' : it.type === 'money' ? fmMoneyTxt(it, a) : Array.isArray(a) ? a.join(',') : String(a == null ? '' : a);
    const items = e.items.map((it, i) => ({ t: String(it.text || '').replace(/<[^>]+>/g, '').slice(0, 80), g: fa(it, C.ans[i]), r: String(it.answer || ''), ok: r.pts[i] != null && r.pts[i] >= (+it.points || 0), c: it.concept || '' }));
    const hist = exST().hist, d2 = new Date();
    hist.push({ fixed: true, title: fmTitle(e), paper: r.vid || '', n: items.length, total: r.total, score: r.score, items, weak: [...new Set(items.filter(x => !x.ok && x.c).map(x => x.c))], good: [], date: `${d2.getMonth() + 1}/${d2.getDate()} ${String(d2.getHours()).padStart(2, '0')}:${String(d2.getMinutes()).padStart(2, '0')}`, t: Date.now(), src: 'fm' });
    if (hist.length > 60) hist.shift();
    if (typeof save === 'function') save();
  } } catch (er) {}
  const classroom = CLASSROOM.config();
  if (!C.cloud && (C.classroomFix || classroom.student)) {
    if (!classroom.student || (C.classroomFix && C.classroomBinding !== classroom.binding)) return toast('請使用原來的班級帳號送出訂正。');
    r.classroom = { binding:classroom.binding,url:classroom.url,fix:C.classroomFix || null };
    r.showScore = false;
    await fmPut('results',r);
    fmCur.set(null); clearInterval(FM_TICK); sfx('ok'); goHome();
    toast('考卷已儲存，正在送出到班級。');
    await CLASSROOM.flush();
    const saved = await fmGet('results',r.id);
    toast(saved?.classroom.synced ? '考卷已上傳給老師。' : saved?.classroom.error || '考卷已存，連上班級雲端後會重送。');
    return fmOpen('cloud');
  }
  if (C.cloud) { toast('☁️ 上傳到老師的雲端…'); const j = await fmCxSaveItems(e, r, C); if (!j.ok) return toast('⚠️ ' + fmCxErr(j) + '（答案還在，可以再按一次交卷）'); r.cloud = { sid: j.sid, status: j.status }; r.up = { t: Date.now() }; r.gt = 0;
    if (C.cloud.sid) r.showScore = false; }
  r.gt = r.gt === 0 ? 0 : Date.now(); await fmPut('results', r); fmCur.set(null); clearInterval(FM_TICK); if (C.cloud) try { localStorage.removeItem('mf_cx_t0:' + C.cloud.examId); } catch (er) {} sfx('ok'); if (!C.cloud) setTimeout(() => fmUpShow(r), 50);
  if (e.cfg.showResultImmediately && e.cfg.showScore) fmResult(r); else { goHome(); modal(`<h2>📮 已交卷</h2><p>${fmEsc(fmTitle(e))} 已經交給老師，成績會由老師公布。</p><div class="row center"><button class="btn main" onclick="closeModal()">好</button></div>`); }
}

/* ---------- 批改：只依原卷配分；不能明確判定的題目交給老師 ---------- */
const fmN = s => String(s == null ? '' : s).replace(/[０-９Ａ-Ｚａ-ｚ．／，－＋＝＞＜]/g, x => String.fromCharCode(x.charCodeAt(0) - 0xFEE0)).replace(/⁄/g, '/').replace(/(\d)\s+(\d+\/\d+)/g, '$1又$2')
  .replace(/[xX*＊]/g, '×').replace(/[−–—]/g, '-').replace(/[、，]/g, ',').replace(/\.{3,}|[…⋯]+|餘/g, '…').replace(/\s+/g, '').replace(/[,。.]$/, '');
function fmCn(s) { const small = t => { if (!t) return 0; if (/^\d+(\.\d+)?$/.test(t)) return +t; const m = t.match(/^(?:(\d)千)?(?:(\d)百)?(?:(\d)十)?(\d*)$/); return m && t ? (+m[1] || 0) * 1000 + (+m[2] || 0) * 100 + (+m[3] || 0) * 10 + (+m[4] || 0) : NaN; };
  let tot = 0; for (const [u, v] of [['兆', 1e12], ['億', 1e8], ['萬', 1e4]]) { const i = s.indexOf(u); if (i >= 0) { tot += small(s.slice(0, i)) * v; s = s.slice(i + 1); } } return tot + small(s); }
function fmNum(s) { s = fmN(s).replace(/,/g, '').replace(/[^\d.\/又兆億萬千百十]+$/, ''); let m;
  if (/[兆億萬千]/.test(s) && /^[\d.兆億萬千百十]+$/.test(s)) return fmCn(s);
  if ((m = s.match(/^([-+]?\d+)又(\d+)\/(\d+)$/))) return +m[1] + (m[1].startsWith('-') ? -1 : 1) * m[2] / m[3];
  if ((m = s.match(/^([-+]?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/))) return +m[1] / +m[2];
  return /^[-+]?\d*\.?\d+$/.test(s) ? +s : NaN; }
function fmAuto(it, a, work) {   // 回傳 得分 或 null（需人工）
  if ((it.type === 'manual' || it.hand) && fmWorkUsed(work)) return null;
  if ((it.draw || it.paper) && (fmBlank(a) || (typeof a === 'string' && !a.trim()))) return 0;
  if (it.type === 'manual' || it.hand) return null; const P = +it.points || 0;
  if (fmBlank(a)) return 0;
  if (it.type === 'money') { const m = it.money || {}, s = fmMoneySum(it, a); if (!s && (a.pen || []).length) return null; return s === +m.target ? P : 0; }
  if (it.type === 'choice') return fmKey(a) === fmKey(it.answer) ? P : 0;
  if (it.type === 'multi') { const A = String(it.answer).split(/[,，、\s]+/).filter(Boolean).map(fmKey).sort().join(','); return [].concat(a).map(fmKey).sort().join(',') === A ? P : 0; }
  const blanks = String(it.answer).split(/\s*[；;]\s*/);
  if (it.parts > 1 && blanks.length > 1) { const arr = [].concat(a || []); let got = 0; const each = P / blanks.length;
    for (let j = 0; j < blanks.length; j++) { const alts = blanks[j].split('|').map(s => s.trim()).filter(Boolean), v = String(arr[j] ?? '');
      if (it.type === 'num') { const n = fmNum(v); if ((!isNaN(n) && alts.some(x => { const w = fmNum(x); return !isNaN(w) && Math.abs(w - n) < 1e-9; })) || alts.some(x => fmN(x) === fmN(v))) got += each; }
      else if (alts.some(x => fmN(x) === fmN(v))) got += each; }
    return Math.round(got * 100) / 100;
  }
  const alts = String(it.answer).split('|').map(s => s.trim()).filter(Boolean);
  if (it.type === 'num') { const v = fmNum(a); if (!isNaN(v) && alts.some(x => { const w = fmNum(x); return !isNaN(w) && Math.abs(w - v) < 1e-9; })) return P; return alts.some(x => fmN(x) === fmN(a)) ? P : 0; }
  return alts.some(x => fmN(x) === fmN(a)) ? P : 0;
}
function fmGradeAll(e, ans, manual, work) {
  const auto = e.items.map((it, i) => e.cfg.autoGrade ? fmAuto(it, ans[i], work?.[i]) : null);
  const man = manual || e.items.map(() => null);
  const pts = e.items.map((it, i) => man[i] != null ? man[i] : auto[i]);
  const pend = pts.filter(p => p == null).length;
  return { auto, manual: man, pts, score: fmR(pts.reduce((s, p) => s + (p || 0), 0)), total: fmTotal(e), status: pend ? 'pending' : 'graded', pend };
}
async function fmResult(r, o = {}) {
  const e = await fmGet('exams', r.examId) || FM_EXAM; if (!e) return toast('找不到原卷');
  const fmtA = (it, a) => fmBlank(a) ? '（沒作答）' : a?.pen && it.type !== 'money' ? (FM_DRAW[it.drawMode]?.[0] || '圈畫') + '作答' : it.type === 'money' ? fmMoneyTxt(it, a) : Array.isArray(a) ? a.join(',') : String(a);
  const wrong = e.items.map((it, i) => ({ it, p: r.pts[i] })).filter(x => x.p != null && x.p < (+x.it.points || 0));
  const prac = [...new Map(wrong.filter(x => x.it.practice && (typeof BANK_BY !== 'object' || BANK_BY[x.it.practice])).map(x => [x.it.practice, x.it])).values()];
  const concepts = [...new Set(wrong.map(x => x.it.concept).filter(Boolean))]; closeModal();
  const U = wrong.length && e.unit && typeof exUnits === 'function' ? (exUnits()[e.unit] || null) : null;
  const unitBtns = U ? [...(U.sets || []).slice(0, 3).map(id => [id, '📘 ' + ((BANK_BY[id] || {}).title || id)]), ...(U.games || []).slice(0, 3).map(id => [id, '🎮 ' + ((BANK_BY[id] || {}).title || id)])].filter(([id]) => BANK_BY[id] && !prac.some(it => it.practice === id)) : [];
  setScreen(`<div class="exam fmexam noic"><div class="exhd"><button class="btn sm" id="fmHome">🏡 ${o.teacher ? '回成績列表' : '回村子'}</button><b>🦉 ${fmEsc(fmTitle(r))}｜${o.preview ? '預覽結果（不記錄）' : '檢測結果'}</b><span class="grow"></span>${o.preview ? '' : '<button class="btn sm" id="fmPr">🖨️ 列印</button>'}</div>
    <section class="exq fmscore"><div class="fmbig">${r.score} <small>／ ${r.total} 分</small></div><p>${fmEsc(r.stu.name)}${r.stu.cls ? '・' + fmEsc(r.stu.cls) : ''}｜${r.date}｜版本 ${r.vid || '草稿'}${r.status !== 'graded' ? `｜<b style="color:#c0392b">還有 ${r.pend} 題待老師批改，目前分數不是最後成績</b>` : ''}</p>${r.tcomment ? `<p class="fmtc">🦉 ${fmEsc(r.tcomment)}</p>` : ''}${o.preview ? '' : `<p class="fmup" id="fmUpS">${fmUpTxt(r)}</p>`}</section>
    <section class="exmid exlist fmres">${e.items.map((it, i) => { const p = r.pts[i], full = p != null && p >= (+it.points || 0);
      return `<div class="exitem ${p == null ? 'pend' : full ? 'ok' : 'bad'}"><b>${p == null ? '⏳' : full ? '⭕' : p > 0 ? '🔺' : '❌'} 第 ${fmEsc(it.no)} 題（${p == null ? '待批改' : p}／${it.points} 分）</b><div class="fmq">${fmMath(it.text)}</div>${fmImg(it)}${fmPrompt(it)}${it.tip ? `<div class="fmtip">📝 ${fmEsc(it.tip)}</div>` : ''}<div>你的答案：${fmMath(fmtA(it, r.answers[i]))}${fmSnap(r.answers[i])}${fmWorkSummary(r.work?.[i])}${p != null && !full && it.answer && it.type !== 'manual' ? `｜正確答案：${fmMath(it.answer)}` : ''}</div>${r.comments && r.comments[i] ? `<div class="fmtc">🦉 ${fmEsc(r.comments[i])}</div>` : ''}</div>`; }).join('')}</section>
    ${!o.teacher && (prac.length || concepts.length || unitBtns.length) ? `<section class="exq fmprac"><b>🌱 檢測後錯題練習</b><p class="small">去《數學小森村》的互動關卡把觀念練熟（不會改變這次檢測的分數）。${concepts.length ? '待加強：' + concepts.map(fmEsc).join('、') : ''}</p><div class="row wrap">${prac.map(it => `<button class="btn sm main" data-fmgo2="${fmEsc(it.practice)}">🎯 ${fmEsc(it.concept || (BANK_BY[it.practice] || {}).title || it.practice)}</button>`).join('')}${unitBtns.map(([id, t]) => `<button class="btn sm" data-fmgo2="${fmEsc(id)}">${fmEsc(t)}</button>`).join('')}</div></section>` : ''}</div>`, 'formal');
  $('#fmHome').onclick = () => o.teacher ? fmResults(r.examId) : goHome();
  if ($('#fmPr')) $('#fmPr').onclick = () => fmPrintDlg(r.examId, r, !o.teacher);
  document.querySelectorAll('[data-fmgo2]').forEach(b => b.onclick = () => startTask(b.dataset.fmgo2));
}

/* ================= 教師：成績、人工批改、紙本登分 ================= */
async function fmResults(id) {
  const e = await fmGet('exams', id), R = (await fmAll('results')).filter(r => r.examId === id).sort((a, b) => b.date.localeCompare(a.date));
  const avg = R.filter(r => r.status === 'graded'); const mean = avg.length ? fmR(avg.reduce((s, r) => s + r.score, 0) / avg.length) : '-';
  const itemRate = e.items.map((it, i) => { const L = avg.map(r => r.pts[i]).filter(p => p != null); return L.length ? Math.round(L.reduce((s, p) => s + p, 0) / (L.length * (+it.points || 1)) * 100) : null; });
  modal(`<h2>📊 ${fmEsc(fmTitle(e))}｜成績</h2><p class="small">第 ${e.ver} 版・${e.vid || '草稿'}｜作答 ${R.length} 份｜已批改平均 ${mean}／${fmTotal(e)} 分</p>
    ${avg.length ? `<div class="fmrate">${e.items.map((it, i) => `<span title="第 ${fmEsc(it.no)} 題得分率">${fmEsc(it.no)}：<b class="${itemRate[i] != null && itemRate[i] < 60 ? 'low' : ''}">${itemRate[i] == null ? '-' : itemRate[i] + '%'}</b></span>`).join('')}</div>` : ''}
    <div class="exlist">${R.map(r => `<div class="excard ${r.status === 'graded' ? 'done' : ''}"><div class="exct">${r.status === 'graded' ? '✅' : '⏳'} ${fmEsc(r.stu.name)}${r.stu.cls ? '・' + fmEsc(r.stu.cls) : ''} <small class="dim">${r.src === 'paper' ? '紙本' : '線上'}・${r.vid}${r.up && !fmNeedUp(r) ? '・☁️ 已上傳' : typeof gasUrl === 'function' && gasUrl() ? '・⏳ 未上傳' : ''}</small></div><div class="excm">${r.date}｜${r.score}／${r.total} 分${r.status !== 'graded' ? `｜<b>待批改 ${r.pend} 題</b>` : ''}</div><button class="btn sm main" data-fmgr="${r.id}">${r.status === 'graded' ? '查看／修改批改' : '✍️ 批改'}</button><button class="btn sm" data-fmrv="${r.id}">結果頁</button><button class="btn sm" data-fmrp="${r.id}">🖨️</button><button class="btn sm" data-fmrd="${r.id}">🗑</button>${r.up && r.up.folder ? `<a class="btn sm" href="${fmEsc(r.up.folder)}" target="_blank" rel="noopener">📁 雲端資料夾</a>` : ''}</div>`).join('') || '<p class="dim">還沒有作答紀錄。</p>'}</div>
    <div class="row"><button class="btn sm" id="fmCsv">⬇️ 匯出成績（CSV）</button><span class="grow"></span><button class="btn" id="fmBk">◀ 回教師管理</button></div>`, 'wide exm fmm');
  $('#fmBk').onclick = () => fmOpen('tch');
  $('#fmCsv').onclick = () => { const head = ['姓名', '班級', '日期', '版本', '方式', '狀態', ...e.items.map(it => `第${it.no}題(${it.points})`), `總分(${fmTotal(e)})`];
    const rows = R.map(r => [r.stu.name, r.stu.cls, r.date, r.vid, r.src === 'paper' ? '紙本' : '線上', r.status === 'graded' ? '已批改' : '待批改', ...r.pts.map(p => p == null ? '' : p), r.score]);
    fmDownload(`${e.title}_成績.csv`, '﻿' + [head, ...rows].map(x => x.map(v => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`).join(',')).join('\n'), 'text/csv'); };
  document.querySelectorAll('[data-fmgr]').forEach(b => b.onclick = () => fmGradeUI(b.dataset.fmgr));
  document.querySelectorAll('[data-fmrv]').forEach(b => b.onclick = async () => { closeModal(); fmResult(await fmGet('results', b.dataset.fmrv), { teacher: true }); });
  document.querySelectorAll('[data-fmrp]').forEach(b => b.onclick = async () => fmPrintDlg(id, await fmGet('results', b.dataset.fmrp), false));
  document.querySelectorAll('[data-fmrd]').forEach(b => b.onclick = async () => { if (!await fmAsk('刪除這份作答紀錄？無法復原。')) return; await fmDel('results', b.dataset.fmrd); fmResults(id); });
}
async function fmGradeUI(rid) {
  const r = await fmGet('results', rid), e = await fmGet('exams', r.examId);
  const fmtA = (a, it) => fmBlank(a) ? '（沒作答）' : a?.pen && it?.type !== 'money' ? (FM_DRAW[it?.drawMode]?.[0] || '圈畫') + '作答' : it?.type === 'money' ? fmMoneyTxt(it, a) : Array.isArray(a) ? a.join(',') : String(a);
  closeModal();
  setScreen(`<div class="exam fmexam noic"><div class="exhd"><button class="btn sm" id="fmGB">◀ 回成績列表</button><b>✍️ 批改：${fmEsc(r.stu.name)}｜${fmEsc(fmTitle(e))}</b><span class="grow"></span><span id="fmGS"></span></div>
    <section class="exmid exlist fmres">${e.items.map((it, i) => `<div class="exitem ${r.pts[i] == null ? 'pend' : ''}"><b>第 ${fmEsc(it.no)} 題（${it.points} 分）${it.type === 'manual' || it.hand ? '・人工批改' : '・自動批改 ' + (r.auto[i] == null ? '-' : r.auto[i])}</b><div class="fmq">${fmMath(it.text)}</div>${fmImg(it)}${fmPrompt(it)}${it.tip ? `<div class="fmtip">📝 ${fmEsc(it.tip)}</div>` : ''}
      <div>學生答案：<b>${fmMath(fmtA(r.answers[i], it))}</b>${fmSnap(r.answers[i])}${fmWorkSummary(r.work?.[i])}${it.answer ? `｜標準答案：${fmMath(it.answer)}` : ''}</div>
      <div class="fmrow"><label>得分 <input type="number" class="fmgp" data-i="${i}" min="0" max="${it.points}" step="0.5" value="${r.pts[i] == null ? '' : r.pts[i]}" style="width:70px"> ／ ${it.points}</label><button class="btn xs" data-full="${i}">滿分</button><button class="btn xs" data-zero="${i}">0 分</button><input class="fmgc" data-i="${i}" value="${fmEsc((r.comments || [])[i] || '')}" placeholder="評語（可不填）" style="flex:1"></div></div>`).join('')}
      <label class="fmfull">總評 <textarea id="fmTC" rows="2">${fmEsc(r.tcomment || '')}</textarea></label>${e.note ? `<p class="mnote small">📌 原卷規則：${fmEsc(e.note)}</p>` : ''}</section>
    <div class="row center"><button class="btn main" id="fmGSave">💾 儲存批改</button></div></div>`, 'formal');
  const pts = () => [...document.querySelectorAll('.fmgp')].map(x => x.value === '' ? null : Math.min(+x.max, Math.max(0, +x.value)));
  const upd = () => { const p = pts(); $('#fmGS').textContent = `目前 ${fmR(p.reduce((s, v) => s + (v || 0), 0))}／${fmTotal(e)} 分${p.some(v => v == null) ? `（還有 ${p.filter(v => v == null).length} 題沒給分）` : ''}`; };
  document.querySelectorAll('.fmgp').forEach(x => x.oninput = upd);
  document.querySelectorAll('[data-full]').forEach(b => b.onclick = () => { const x = document.querySelector(`.fmgp[data-i="${b.dataset.full}"]`); x.value = x.max; upd(); });
  document.querySelectorAll('[data-zero]').forEach(b => b.onclick = () => { document.querySelector(`.fmgp[data-i="${b.dataset.zero}"]`).value = 0; upd(); });
  upd();
  $('#fmGB').onclick = () => { goHome(); fmResults(e.id); };
  $('#fmGSave').onclick = async () => { const p = pts(); const bad = p.findIndex((v, i) => v != null && v > (+e.items[i].points || 0)); if (bad >= 0) return toast(`第 ${e.items[bad].no} 題超過配分`);
    const g = fmGradeAll(e, r.answers, p, r.work);
    Object.assign(r, g, { comments: [...document.querySelectorAll('.fmgc')].map(x => x.value), tcomment: $('#fmTC').value, gradedAt: fmNow(), gt: Date.now() });
    await fmPut('results', r); await fmUpload(r); sfx('ok'); toast(r.status === 'graded' ? `✅ 已儲存：${r.score}／${r.total} 分` : `已儲存，還有 ${r.pend} 題沒給分`); goHome(); fmResults(e.id); };
}
async function fmPaperEntry(id) {
  const e = await fmGet('exams', id);
  const r = { id: fmId('R'), examId: e.id, vid: e.vid, title: e.title, stu: { name: '', uid: 'paper', cls: '' }, date: fmNow(), answers: e.items.map(() => ''), auto: e.items.map(() => null), manual: e.items.map(() => null), pts: e.items.map(() => null), comments: e.items.map(() => ''), tcomment: '', total: fmTotal(e), score: 0, status: 'pending', pend: e.items.length, src: 'paper', showScore: e.cfg.showScore };
  modal(`<h2>📝 紙本登分｜${fmEsc(fmTitle(e))}</h2><p class="small">輸入學生資料後，進入逐題給分畫面（照原卷配分）。</p><div class="exform"><label>學生姓名 <input id="fmPN"></label><label>班級 <input id="fmPC" style="width:100px"></label><label>檢測日期 <input id="fmPD" type="date" value="${fmNow().slice(0, 10)}"></label></div>
    <div class="row center"><button class="btn main" id="fmPGo">下一步：逐題給分 ▶</button></div>`, 'wide');
  $('#fmPGo').onclick = async () => { const n = $('#fmPN').value.trim(); if (!n) return toast('請填學生姓名');
    r.stu = { name: n, uid: 'paper:' + n, cls: $('#fmPC').value.trim() }; r.date = $('#fmPD').value + ' 00:00'; await fmPut('results', r); fmGradeUI(r.id); };
}

/* ================= 列印：原始空白卷／學生作答卷／批改成績卷 ================= */
async function fmPrintDlg(id, r, student) {
  const e = await fmGet('exams', id); const files = await fmFiles(e); const pdf = files.find(f => /pdf/.test(f.type));
  const R = r ? [r] : []; const def = r ? (e.cfg.printType === 'original' ? 'graded' : e.cfg.printType) : 'original';
  modal(`<h2>🖨️ 列印｜${fmEsc(fmTitle(e))}</h2><div class="fmcfg">
    <label><input type="radio" name="fmPT" value="original" ${def === 'original' ? 'checked' : ''}> 原始空白檢測卷</label>
    <label><input type="radio" name="fmPT" value="answer" ${def === 'answer' ? 'checked' : ''} ${R.length ? '' : 'disabled'}> 學生作答卷</label>
    <label><input type="radio" name="fmPT" value="graded" ${def === 'graded' ? 'checked' : ''} ${R.length ? '' : 'disabled'}> 批改成績卷（每題得分、總分、評語）</label></div>
    <div class="fmcfg"><label>紙張 <select id="fmPS"><option value="A4">A4（自動縮放、自動分頁）</option><option value="orig">保持原卷尺寸</option></select></label></div>
    ${pdf ? `<p class="mnote small">📄 原卷是 PDF：列印「原始空白卷」時會直接開啟原始 PDF，最能保留題目、圖形、分頁與版面。</p>` : ''}
    ${R.length ? '' : '<p class="mnote small">要列印學生作答卷或批改卷，請從成績列表或結果頁按 🖨️。</p>'}
    <div class="row center"><button class="btn main" id="fmPGo">🖨️ 列印預覽</button></div>`, 'wide');
  $('#fmPGo').onclick = () => { const t = document.querySelector('[name=fmPT]:checked').value, size = $('#fmPS').value;
    if (t === 'original' && pdf) { window.open(fmUrl(pdf), '_blank'); return; }
    fmPrint(e, files, t, R[0], size); };
}
function fmDoc(e, files, type, r, size) {
  const imgs = files.filter(f => /^image\//.test(f.type));
  const head = `<div class="ph"><h1>${fmEsc(fmTitle(e))}</h1><div class="pm">版本 ${fmEsc(e.vid || '草稿')}｜共 ${e.items.length} 題｜總分 ${fmTotal(e)} 分</div>
    <div class="pm">姓名：${r ? fmEsc(r.stu.name) : '＿＿＿＿＿＿'}　班級：${r ? fmEsc(r.stu.cls || '') : '＿＿＿＿'}　日期：${r ? fmEsc(r.date.slice(0, 10)) : '＿＿＿＿＿＿'}${type === 'graded' && r ? `　<b class="sc">得分：${r.score}／${r.total}${r.status !== 'graded' ? '（未批改完）' : ''}</b>` : ''}</div></div>`;
  let body = '';
  if (type === 'original' && imgs.length) body = imgs.map(f => `<div class="pg"><img src="${fmUrl(f)}"></div>`).join('');
  else body = head + `<ol class="its">${e.items.map((it, i) => { const p = r ? r.pts[i] : null, a = r ? r.answers[i] : null;
    return `<li><div class="qh"><b>${fmEsc(it.no)}.</b> <span class="pt">（${it.points} 分）</span>${type === 'graded' ? `<span class="mk ${p == null ? '' : p >= it.points ? 'ok' : 'ng'}">${p == null ? '待批改' : (p >= it.points ? '○ ' : p > 0 ? '△ ' : '✕ ') + p + ' 分'}</span>` : ''}</div><div class="qt">${fmMath(it.text)}</div>${it.img ? `<img class="qi" src="${it.img}">` : ''}${it.tip && type !== 'original' ? `<div class="tp">（${fmEsc(it.tip)}）</div>` : ''}
      ${(it.options || []).length ? `<div class="op">${it.options.map(o => `<span>${fmOptL(o)}</span>`).join('')}</div>` : ''}
      ${fmPrompt(it)}<div class="an">${type === 'original' ? `答：${it.type === 'manual' || it.hand ? '<div class="box"></div>' : it.parts > 1 ? Array.from({ length: it.parts }, (_, j) => `第${j + 1}格＿＿＿＿＿`).join('　') : '＿＿＿＿＿＿＿＿'}` : `答：<b>${fmEsc(fmBlank(a) ? '（未作答）' : a?.pen && it.type !== 'money' ? (FM_DRAW[it.drawMode]?.[0] || '圈畫') + '作答' : it.type === 'money' ? fmMoneyTxt(it, a) : [].concat(a).join(','))}</b>${a && a.snap ? `<br><img class="qi" src="${a.snap}">` : ''}`}${r ? fmWorkSummary(r.work?.[i]) : ''}</div>
      ${type === 'graded' && r && r.comments && r.comments[i] ? `<div class="cm">評語：${fmEsc(r.comments[i])}</div>` : ''}</li>`; }).join('')}</ol>${type === 'graded' && r && r.tcomment ? `<div class="cm"><b>教師評語：</b>${fmEsc(r.tcomment)}</div>` : ''}${type !== 'original' && imgs.length ? '<p class="nt">（圖形與表格請對照原卷）</p>' : ''}`;
  const css = `@page{size:${size === 'A4' ? 'A4' : 'auto'};margin:${size === 'A4' ? '14mm' : '0'}}body{font-family:"Noto Sans TC","Microsoft JhengHei",sans-serif;color:#000;margin:0}h1{font-size:20px;margin:0 0 4px}.ph{border-bottom:2px solid #000;margin-bottom:10px;padding-bottom:6px}.pm{font-size:13px;margin:2px 0}.sc{font-size:16px}
    .fm-fraction{display:inline-flex;align-items:center;vertical-align:middle;gap:.1em;padding-inline:.12em}.fm-fraction-stack{display:inline-grid;text-align:center;line-height:1.05}.fm-fraction-stack span:first-child{border-bottom:.08em solid;padding:0 .18em .1em}.fm-fraction-stack span:last-child{padding:.1em .18em 0}
    .its{list-style:none;padding:0}.its li{break-inside:avoid;border-bottom:1px dashed #999;padding:8px 0}.qt{white-space:pre-wrap;margin:4px 0;font-size:15px}.op span{display:inline-block;margin-right:18px}.an{margin-top:6px}.box{height:90px;border:1px solid #999;margin-top:4px}.pt{color:#444;font-size:13px}.mk{float:right;font-weight:700}.mk.ok{color:#1a7f37}.mk.ng{color:#c0392b}.cm{color:#8a4b00;font-size:13px;margin-top:4px}.nt{font-size:12px;color:#555}.tp{font-size:12px;color:#555}.qi{display:block;max-width:90mm;max-height:70mm;margin:4px 0}
    .fm-work-grid{border-collapse:collapse}.fm-work-grid td{border:1px solid #b9c5b6;min-width:1em;height:1.25em;text-align:center}.fm-work-grid th{font-size:12px;padding-right:.5em}.fm-work-feedback summary{font-size:12px;margin-top:6px}.pg{break-after:page;text-align:center}.pg img{${size === 'A4' ? 'max-width:100%;max-height:265mm' : 'width:auto;max-width:none'}}`;
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${fmEsc(fmTitle(e))}</title><style>${css}</style></head><body>${body}</body></html>`;
}
function fmPrint(e, files, type, r, size) {
  const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(fr);
  const d = fr.contentDocument; d.open(); d.write(fmDoc(e, files, type, r, size)); d.close();
  const go = () => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (er) { toast('這個瀏覽器不能列印，請改用電腦版'); } setTimeout(() => fr.remove(), 60000); };
  const im = [...d.images]; if (!im.length) setTimeout(go, 200); else Promise.all(im.map(x => x.complete ? 1 : new Promise(ok => { x.onload = x.onerror = ok; }))).then(() => setTimeout(go, 100));
}

/* ================= ☁️ 交卷後自動上傳到老師的 Google 雲端硬碟（每位玩家一個專屬資料夾） =================
   走遊戲原本的 Google Apps Script（排行榜同一個網址）；連不上時先記著，下次打開檢測區或交卷時自動補傳。 */
const fmNeedUp = r => r && !r.classroom && r.src !== 'preview' && (!r.up || (r.up.t || 0) < (r.gt || 0));
async function fmUpload(r) {
  if (typeof gasUrl !== 'function' || !gasUrl() || !fmNeedUp(r)) return null;
  const e = await fmGet('exams', r.examId); if (!e) return null;
  const html = fmDoc(e, [], 'graded', r, 'A4');
  const paper = String(r.stu.uid || '').startsWith('paper');
  const p = { u: paper ? 'paper' : r.stu.uid, name: r.stu.name, cls: r.stu.cls || '', rid: r.id, title: e.title, unit: e.unit || '', vid: r.vid || '', date: r.date, score: r.score, total: r.total,
    status: r.status, pend: r.pend || 0, src: r.src || 'online', pts: r.pts, html };
  let j = null;
  try { const res = await fetch(gasUrl(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'fmup', p }) }); j = await res.json(); } catch (er) { j = null; }
  if (j && j.ok) { r.up = { t: Date.now(), url: j.url || '', folder: j.folder || '' }; await fmPut('results', r); return 'ok'; }
  r.upErr = j ? (j.err || 'fail') : 'net'; await fmPut('results', r); return r.upErr;
}
let FM_UPRUN = null;
function fmUpFlush() {
  if (FM_UPRUN) return FM_UPRUN;
  return FM_UPRUN = (async () => { let ok = 0, bad = 0; for (const r of await fmAll('results')) if (fmNeedUp(r)) { const s = await fmUpload(r); if (s === 'ok') ok++; else if (s) { bad++; if (s === 'net') break; } } return { ok, bad }; })().finally(() => { FM_UPRUN = null; });
}
const FM_BOXED = (() => { try { return window.self !== window.top && !/github\.io$/i.test(location.hostname); } catch (e) { return true; } })();   // claude.ai 網頁版：不能連到外部網站
const fmUpTxt = r => r.cloud ? '☁️ 已交給老師（雲端），老師批改或退回訂正後，會在檢測區看到' : typeof gasUrl !== 'function' || !gasUrl() ? '' : r.up && !fmNeedUp(r) ? '☁️ 已上傳到老師的雲端資料夾' : r.upErr === 'net' ? (FM_BOXED ? '📵 這個版本不能連到 Google，成績只存在這台裝置；請到老師的 GitHub 遊戲網站作答，交卷才會自動上傳' : '⏳ 網路不通，下次打開檢測區會自動補傳') : r.upErr && r.upErr !== 'net' ? '⚠️ 雲端還沒設定好上傳功能（請老師更新 Apps Script）' : '⏳ 正在上傳到老師的雲端資料夾…';
async function fmUpShow(r) { const el = document.getElementById('fmUpS'); if (el) el.textContent = fmUpTxt(r); await fmUpload(r); const el2 = document.getElementById('fmUpS'); if (el2) el2.textContent = fmUpTxt(r); }

/* 遊戲內確認視窗（claude.ai 網頁版會擋住瀏覽器的 confirm，按了會沒反應） */
function fmAsk(msg, yes = '確定', no = '取消') {
  return new Promise(ok => {
    const w = document.createElement('div'); w.className = 'fmask noic';
    w.innerHTML = `<div class="fmaskb"><p>${fmEsc(msg).replace(/\n/g, '<br>')}</p><div class="row center"><button class="btn" data-a="0">${fmEsc(no)}</button><button class="btn main" data-a="1">${fmEsc(yes)}</button></div></div>`;
    const done = v => { w.remove(); document.removeEventListener('keydown', kd, true); ok(v); };
    const kd = ev => { if (ev.key === 'Escape') { ev.stopPropagation(); done(false); } else if (ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); done(true); } };
    w.onclick = ev => { const b = ev.target.closest('[data-a]'); if (b) done(b.dataset.a === '1'); else if (ev.target === w) done(false); };
    document.addEventListener('keydown', kd, true); document.body.appendChild(w); setTimeout(() => { const b = w.querySelector('[data-a="1"]'); if (b) b.focus(); }, 30);
  });
}

/* ================= 💰 金錢操作題：真的把錢圈起來、放進錢包，還有筆可以畫 ================= */
const fmSnap = a => a && a.snap ? `<img class="fmimg fmsnap" src="${a.snap}" alt="作答畫面">` : '';
const FM_DRAW = {
  color: ['塗色', '點一下要塗色的區域'],
  circle: ['圈選', '從要圈的位置一角拖到對角'],
  link: ['連線', '從左端拖到右端連起來'],
  pen: ['用筆', '在圖上畫出答案']
};
function fmDrawingHtml(it, answer) {
  const mode = it.drawMode || 'pen';
  const label = fmEsc(it.drawLabel || FM_DRAW[mode]?.[1] || FM_DRAW.pen[1]);
  return `<div class="fm-drawing">
    <div class="row wrap">${it.circlePen ? '<button type="button" class="btn sm" data-fm-draw="circle" aria-pressed="true">圈選</button><button type="button" class="btn sm" data-fm-draw="pen" aria-pressed="false">用筆補畫</button>' : `<b class="fm-drawing-mode">${FM_DRAW[mode]?.[0] || FM_DRAW.pen[0]}</b>`}<button type="button" class="btn sm" id="fmInkUndo">復原上一筆</button><button type="button" class="btn sm" id="fmInkClear">清空</button></div>
    <canvas id="fmInk" width="720" height="320" aria-label="${label}" aria-describedby="fmInkHelp"></canvas>
    <p class="small" id="fmInkHelp">${label}。完成後由老師批改。</p><span id="fmInkStatus" class="small" role="status"></span>
    ${typeof answer === 'string' && answer ? `<p class="small" id="fmInkPrior">先前的文字作答：${fmMath(answer)}</p>` : ''}
  </div>`;
}
function fmFillRegion(base, point, zones) {
  const {width:w, height:h, data} = base;
  const x = Math.round(point[0] * (w - 1)), y = Math.round(point[1] * (h - 1));
  const start = y * w + x;
  const zone = zones?.find(([x0,y0,x1,y1]) => point[0] > x0 && point[0] < x1 && point[1] > y0 && point[1] < y1);
  if (zones && !zone) return null;
  const [left,top,right,bottom] = (zone || [0,0,1,1]).map((p,i) => p * ((i % 2 ? h : w) - 1));
  const isOpen = i => Math.min(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) > 205;
  if (!isOpen(start)) return null;
  const seen = new Uint8Array(w * h), pixels = new Int32Array(w * h);
  pixels[0] = start; seen[start] = 1;
  let count = 1;
  const add = i => { if (!seen[i] && isOpen(i)) { pixels[count++] = i; seen[i] = 1; } };
  for (let j = 0; j < count; j++) {
    const i = pixels[j], col = i % w;
    const row = Math.floor(i / w);
    if (col <= left || col >= right || row <= top || row >= bottom) return null;
    add(i - 1); add(i + 1); add(i - w); add(i + w);
  }
  return count >= 20 ? pixels.slice(0, count) : null;
}
function fmDrawingMount(it, answer, save) {
  const canvas = $('#fmInk'), ctx = canvas.getContext('2d');
  const undo = $('#fmInkUndo'), clear = $('#fmInkClear');
  const status = $('#fmInkStatus'), fills = new Map();
  let mode = it.drawMode || 'pen';
  const strokes = Array.isArray(answer?.pen) ? answer.pen.slice() : [];
  let active = null, base = null, ready = typeof it.draw !== 'string';
  const region = point => {
    const key = point.join(',');
    if (!fills.has(key)) fills.set(key, fmFillRegion(base, point, it.fillZones));
    return fills.get(key);
  };
  const draw = () => {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (base && mode === 'color') {
      const image = new ImageData(new Uint8ClampedArray(base.data), base.width, base.height);
      for (const stroke of strokes) if (stroke.kind === 'color') {
        for (const i of region(stroke.points[0]) || []) {
          image.data[i * 4] = 93; image.data[i * 4 + 1] = 189; image.data[i * 4 + 2] = 112;
        }
      }
      ctx.putImageData(image, 0, 0);
    } else if (base) ctx.putImageData(base, 0, 0);
    ctx.strokeStyle = '#28538c'; ctx.lineWidth = 3; ctx.lineCap = ctx.lineJoin = 'round';
    for (const stroke of active ? [...strokes, active] : strokes) {
      if (stroke.kind === 'color') continue;
      const points = stroke.points || stroke;
      const [x, y] = points[0], [endX, endY] = points.at(-1);
      if (stroke.kind === 'circle') {
        const rx = Math.abs(endX - x) * canvas.width / 2, ry = Math.abs(endY - y) * canvas.height / 2;
        if (rx > 1 && ry > 1) {
          ctx.beginPath();
          ctx.ellipse((x + endX) * canvas.width / 2, (y + endY) * canvas.height / 2, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        continue;
      }
      ctx.beginPath(); ctx.moveTo(x * canvas.width, y * canvas.height);
      if (points.length === 1) ctx.lineTo(x * canvas.width + .1, y * canvas.height);
      for (const [px, py] of points.slice(1)) ctx.lineTo(px * canvas.width, py * canvas.height);
      ctx.stroke();
    }
    undo.disabled = clear.disabled = !strokes.length || !!active || !ready;
  };
  const commit = () => {
    draw();
    $('#fmInkPrior')?.remove();
    save(strokes.length ? { pen:strokes.slice(), snap:canvas.toDataURL('image/webp', .85) } : null);
  };
  const modes = document.querySelectorAll('[data-fm-draw]');
  modes.forEach(button => button.onclick = () => {
    mode = button.dataset.fmDraw;
    modes.forEach(b => b.setAttribute('aria-pressed', b === button));
    status.textContent = FM_DRAW[mode][1] + '。';
  });
  const point = ev => {
    const rect = canvas.getBoundingClientRect(), unit = n => Math.max(0, Math.min(1, n));
    return [unit((ev.clientX - rect.left) / rect.width), unit((ev.clientY - rect.top) / rect.height)];
  };
  if (!ready) {
    const source = new Image();
    source.onload = () => {
      canvas.height = Math.round(canvas.width * source.naturalHeight / source.naturalWidth);
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
      base = ctx.getImageData(0, 0, canvas.width, canvas.height);
      ready = true;
      draw();
    };
    source.onerror = () => { const help = canvas.nextElementSibling; help.textContent = '題圖載入失敗。請重新開啟這題再作答。'; };
    source.src = it.draw;
  }
  canvas.onpointerdown = ev => {
    if (!ready || active || ev.button !== 0) return;
    status.textContent = '';
    const p = point(ev);
    if (mode === 'color') {
      const selected = region(p);
      if (!selected) { fills.delete(p.join(',')); status.textContent = '請點在有邊線圍住的區塊內。'; return; }
      const x = Math.round(p[0] * (base.width - 1)), y = Math.round(p[1] * (base.height - 1));
      const index = strokes.findIndex(s => s.kind === 'color' && region(s.points[0])?.includes(y * base.width + x));
      if (index < 0) strokes.push({kind:'color', points:[p]});
      else { fills.delete(p.join(',')); strokes.splice(index, 1); }
      commit();
      return;
    }
    canvas.setPointerCapture(ev.pointerId);
    active = { id:ev.pointerId, kind:mode, points:[p] };
    draw();
  };
  const extend = ev => {
    if (active.kind !== 'pen') active.points.length = 1;
    active.points.push(point(ev));
  };
  canvas.onpointermove = ev => { if (active?.id === ev.pointerId) { extend(ev); draw(); } };
  canvas.onpointerup = ev => {
    if (active?.id !== ev.pointerId) return;
    extend(ev);
    const {kind, points} = active;
    if (kind === 'pen' || points[0].some((p, i) => Math.abs(p - points[1][i]) > .008)) strokes.push({kind, points});
    active = null; commit();
  };
  canvas.onpointercancel = ev => { if (active?.id === ev.pointerId) { active = null; draw(); } };
  undo.onclick = () => { strokes.pop(); commit(); };
  clear.onclick = () => { strokes.length = 0; commit(); };
  draw();
}
const FM_MW = { 1000: 27, 500: 27, 100: 24, 50: 11, 10: 11, 5: 9, 1: 9 };   // 每種錢在板子上的寬度（%）
function fmMoneySum(it, a) { const m = it.money || {}; if (!a || typeof a !== 'object') return 0;
  return m.mode === 'place' ? fmMoneySum0(a.cnt) : (a.sel || []).reduce((s, i) => s + (+((m.pieces || [])[i]) || 0), 0); }
function fmMoneyTxt(it, a) { const m = it.money || {}; const c = {};
  if (m.mode === 'place') Object.assign(c, a.cnt || {}); else (a.sel || []).forEach(i => { const d = m.pieces[i]; c[d] = (c[d] || 0) + 1; });
  const parts = Object.keys(c).map(Number).sort((x, y) => y - x).filter(d => c[d]).map(d => `${d}元×${c[d]}`);
  return (m.mode === 'place' ? '放了 ' : '圈了 ') + (parts.join('、') || '（沒有）') + `，合計 ${fmMoneySum(it, a)} 元` + ((a.pen || []).length ? '（有用筆作答）' : ''); }
function fmMoneyHtml(it) {
  const m = it.money || {}, img = d => (m.img || {})[d] || '';
  const tools = `<div class="mtools"><button class="btn sm on" data-mt="tap">👆 ${m.mode === 'place' ? '點錢放進錢包' : '點錢圈起來'}</button><button class="btn sm" data-mt="pen">🖊️ 用筆${m.mode === 'place' ? '畫' : '圈'}</button><button class="btn sm" data-mt="undo">↩️ 擦掉上一筆</button><button class="btn sm" data-mt="clr">🧽 清除筆跡</button>${m.mode === 'place' ? '<button class="btn sm" data-mt="empty">🗑 清空錢包</button>' : '<button class="btn sm" data-mt="none">⭕ 全部取消圈選</button>'}</div>`;
  if (m.mode === 'place') {
    const D = m.denoms || [1000, 100, 10, 1];
    return `<div class="fmmoney place">${tools}<div class="mtray">${D.map(d => `<button class="mtk" data-md="${d}"><img src="${img(d)}" alt="${d}元"><span>${d}元</span></button>`).join('')}</div>
      <div class="mwallet-t">👛 錢包（點錢包裡的錢可以拿出來）</div><div class="mboard mwallet" id="mBoard">${D.map(d => { const big = d >= 100, W = big ? (d >= 1000 ? 27 : 25) : 9, step = big ? 7.4 : 9.6;
        return `<div class="mrow mwrow" data-row="${d}" style="padding-bottom:${big ? 12.5 : 10}%">${Array.from({ length: 10 }, (_, k) => `<span class="mslot" style="left:${(k * step).toFixed(1)}%;width:${W}%" data-d="${d}" data-k="${k}"><img src="${img(d)}" alt=""></span>`).join('')}</div>`; }).join('')}<canvas class="mpen"></canvas></div></div>`;
  }
  let i = 0;
  return `<div class="fmmoney circle">${tools}<div class="mboard" id="mBoard">${(m.rows || [m.pieces]).map(row => `<div class="mrow">${row.map(d => `<span class="mp" data-i="${i++}" style="width:${FM_MW[d] || 12}%"><img src="${img(d)}" alt="${d}元"></span>`).join('')}</div>`).join('')}<canvas class="mpen"></canvas></div></div>`;
}
function fmMoneyMount(it, a0, save) {
  const m = it.money || {}, box = document.querySelector('.fmmoney'), bd = $('#mBoard'), cv = bd.querySelector('canvas'); if (!bd) return;
  const a = Object.assign({ sel: [], cnt: {}, pen: [] }, a0 && typeof a0 === 'object' ? JSON.parse(JSON.stringify(a0)) : {}); delete a.snap;
  let mode = 'tap', st = null, snapT = 0;
  const paint = () => {
    if (m.mode === 'place') bd.querySelectorAll('.mslot').forEach(s => s.classList.toggle('on', +s.dataset.k < (+a.cnt[s.dataset.d] || 0)));
    else bd.querySelectorAll('.mp').forEach(s => s.classList.toggle('on', a.sel.includes(+s.dataset.i)));
    const w = bd.clientWidth, h = bd.clientHeight, dpr = window.devicePixelRatio || 1; cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px';
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); g.lineWidth = 3.5; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#e0302a';
    a.pen.concat(st ? [st] : []).forEach(s => { g.beginPath(); for (let k = 0; k < s.length; k += 2) { const x = s[k] / 1000 * w, y = s[k + 1] / 1000 * h; k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); });
  };
  const snap = () => { clearTimeout(snapT); snapT = setTimeout(() => { try {
      const w = bd.clientWidth, h = bd.clientHeight, k = Math.min(1.5, 640 / w), c = document.createElement('canvas'); c.width = w * k; c.height = h * k; const g = c.getContext('2d'); g.scale(k, k); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
      const R0 = bd.getBoundingClientRect();
      bd.querySelectorAll(m.mode === 'place' ? '.mslot.on' : '.mp').forEach(s => { const im = s.querySelector('img'), r = im.getBoundingClientRect(); if (!im.complete) return; g.drawImage(im, r.left - R0.left, r.top - R0.top, r.width, r.height);
        if (s.classList.contains('on') && m.mode !== 'place') { g.strokeStyle = '#e0302a'; g.lineWidth = 3; g.beginPath(); g.ellipse(r.left - R0.left + r.width / 2, r.top - R0.top + r.height / 2, r.width / 2 + 4, r.height / 2 + 4, 0, 0, Math.PI * 2); g.stroke(); } });
      g.lineWidth = 3.5; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#e0302a';
      a.pen.forEach(s => { g.beginPath(); for (let j = 0; j < s.length; j += 2) { const x = s[j] / 1000 * w, y = s[j + 1] / 1000 * h; j ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); });
      const v = JSON.parse(JSON.stringify(a)); v.snap = c.toDataURL('image/jpeg', 0.72); save(fmBlank(v) ? null : v);
    } catch (e) { save(fmBlank(a) ? null : JSON.parse(JSON.stringify(a))); } }, 250); };
  const changed = () => { paint(); save(fmBlank(a) ? null : JSON.parse(JSON.stringify(a))); snap(); };
  /* 用筆圈一圈：圈住的錢自動算「圈起來」 */
  const lasso = s => { if (m.mode === 'place' || s.length < 16) return; const xs = s.filter((_, k) => !(k % 2)), ys = s.filter((_, k) => k % 2);
    const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)); if (Math.hypot(xs[0] - xs[xs.length - 1], ys[0] - ys[ys.length - 1]) > span * 0.45) return;
    const R0 = bd.getBoundingClientRect(), inside = (px, py) => { let c = false; for (let k = 0, j = xs.length - 1; k < xs.length; j = k++) if ((ys[k] > py) !== (ys[j] > py) && px < (xs[j] - xs[k]) * (py - ys[k]) / (ys[j] - ys[k]) + xs[k]) c = !c; return c; };
    bd.querySelectorAll('.mp').forEach(el => { const r = el.getBoundingClientRect(), cx = (r.left + r.width / 2 - R0.left) / R0.width * 1000, cy = (r.top + r.height / 2 - R0.top) / R0.height * 1000, i = +el.dataset.i; if (inside(cx, cy) && !a.sel.includes(i)) a.sel.push(i); }); };
  box.querySelectorAll('[data-mt]').forEach(b => b.onclick = () => { const t = b.dataset.mt; sfx('tap');
    if (t === 'tap' || t === 'pen') { mode = t; box.querySelectorAll('[data-mt=tap],[data-mt=pen]').forEach(x => x.classList.toggle('on', x.dataset.mt === t)); bd.classList.toggle('penon', t === 'pen'); return; }
    if (t === 'undo') a.pen.pop(); if (t === 'clr') a.pen = []; if (t === 'empty') a.cnt = {}; if (t === 'none') a.sel = []; changed(); });
  bd.addEventListener('click', ev => { if (mode !== 'tap') return;
    const p = ev.target.closest('.mp'); if (p) { const i = +p.dataset.i; a.sel = a.sel.includes(i) ? a.sel.filter(x => x !== i) : a.sel.concat(i); sfx('tap'); return changed(); }
    const s = ev.target.closest('.mslot.on'); if (s) { const d = s.dataset.d; a.cnt[d] = Math.max(0, (+a.cnt[d] || 0) - 1); sfx('tap'); return changed(); } });
  box.querySelectorAll('[data-md]').forEach(b => b.onclick = () => { const d = b.dataset.md; if ((+a.cnt[d] || 0) >= 10) return toast('這一排放滿了'); a.cnt[d] = (+a.cnt[d] || 0) + 1; sfx('tap'); changed(); });
  const pt = ev => { const r = bd.getBoundingClientRect(); return [Math.round((ev.clientX - r.left) / r.width * 1000), Math.round((ev.clientY - r.top) / r.height * 1000)]; };
  bd.onpointerdown = ev => { if (mode !== 'pen') return; ev.preventDefault(); try { bd.setPointerCapture(ev.pointerId); } catch (e) {} st = pt(ev); };
  bd.onpointermove = ev => { if (!st) return; ev.preventDefault(); st.push(...pt(ev)); paint(); };
  bd.onpointerup = bd.onpointercancel = () => { if (!st) return; if (st.length >= 4) { a.pen.push(st); lasso(st); } st = null; changed(); };
  bd.querySelectorAll('img').forEach(im => { if (!im.complete) im.onload = () => paint(); });
  paint(); if (window.ResizeObserver) { const ro = new ResizeObserver(() => paint()); ro.observe(bd); }
}

/* ---------- 截圖／圖片 → 題目附圖（縮到 1000px 寬，存成 webp） ---------- */
async function fmPicUrl(blob) {
  if (!blob || !/^image\//.test(blob.type || 'image/')) return '';
  const u = URL.createObjectURL(blob);
  try { const im = await new Promise((ok, bad) => { const x = new Image(); x.onload = () => ok(x); x.onerror = bad; x.src = u; });
    const sc = Math.min(1, 1000 / im.naturalWidth), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * sc)); c.height = Math.max(1, Math.round(im.naturalHeight * sc));
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    let d = c.toDataURL('image/webp', 0.85); if (!/^data:image\/webp/.test(d)) d = c.toDataURL('image/jpeg', 0.88); return d;
  } catch (e) { return ''; } finally { URL.revokeObjectURL(u); }
}
/* 從原卷（圖片或 PDF）框選一塊當附圖 */
async function fmCropDlg(e, done) {
  const files = await fmFiles(e), pages = [];
  modal('<h2>✂️ 從原卷框選</h2><p class="dim">讀取原卷中…</p>', 'wide fmcropm');
  for (const f of files) {
    if (/^image\//.test(f.type)) pages.push(fmUrl(f));
    else if (/pdf/.test(f.type)) { try { if (!FM_PDFPG[f.id]) FM_PDFPG[f.id] = fmCxRender([new File([await fmBlob(f)], f.name, { type: 'application/pdf' })]); pages.push(...await FM_PDFPG[f.id]); } catch (er) { delete FM_PDFPG[f.id]; toast('⚠️ ' + er.message); } }
  }
  if (!pages.length) return modal('<h2>✂️ 從原卷框選</h2><p>這份卷子沒有可以框選的原卷（圖片或 PDF）。可以改用「📋 貼上截圖」或「📁 選圖片」。</p><div class="row center"><button class="btn main" onclick="closeModal()">好</button></div>', 'wide');
  let n = 0, sel = null;
  const draw = () => {
    modal(`<h2>✂️ 從原卷框選</h2><p class="small">用滑鼠或手指在原卷上拉一個框，框住題目要用的圖，再按「用這塊當附圖」。</p>
      <div class="row center">${pages.length > 1 ? `<button class="btn sm" id="cpP" ${n ? '' : 'disabled'}>◀</button><span>第 ${n + 1}／${pages.length} 頁</span><button class="btn sm" id="cpN" ${n < pages.length - 1 ? '' : 'disabled'}>▶</button>` : ''}</div>
      <div class="cpbox"><img id="cpImg" src="${pages[n]}" draggable="false"><div id="cpSel"></div></div>
      <div class="row center"><button class="btn" onclick="closeModal()">取消</button><button class="btn main" id="cpOk" disabled>✂️ 用這塊當附圖</button></div>`, 'wide fmcropm');
    const box = document.querySelector('.cpbox'), sd = $('#cpSel'); sel = null; let st = null;
    const pt = ev => { const r = box.getBoundingClientRect(); return [Math.max(0, Math.min(r.width, ev.clientX - r.left)), Math.max(0, Math.min(r.height, ev.clientY - r.top))]; };
    box.onpointerdown = ev => { ev.preventDefault(); try { box.setPointerCapture(ev.pointerId); } catch (er) {} st = pt(ev); };
    box.onpointermove = ev => { if (!st) return; const p = pt(ev); sel = [Math.min(st[0], p[0]), Math.min(st[1], p[1]), Math.abs(p[0] - st[0]), Math.abs(p[1] - st[1])]; Object.assign(sd.style, { display: 'block', left: sel[0] + 'px', top: sel[1] + 'px', width: sel[2] + 'px', height: sel[3] + 'px' }); $('#cpOk').disabled = !(sel[2] > 8 && sel[3] > 8); };
    box.onpointerup = () => { st = null; };
    if ($('#cpP')) $('#cpP').onclick = () => { n--; draw(); }; if ($('#cpN')) $('#cpN').onclick = () => { n++; draw(); };
    $('#cpOk').onclick = () => { const im = $('#cpImg'), k = im.naturalWidth / im.clientWidth, c = document.createElement('canvas'); c.width = Math.round(sel[2] * k); c.height = Math.round(sel[3] * k);
      c.getContext('2d').drawImage(im, sel[0] * k, sel[1] * k, sel[2] * k, sel[3] * k, 0, 0, c.width, c.height); c.toBlob(b => { closeModal(); done(b); }, 'image/png'); };
  };
  draw();
}

/* PDF 原卷：轉成一頁一頁的圖片顯示（瀏覽器內嵌 PDF 在很多地方看不到） */
const FM_PDFPG = {};
async function fmPdfFill() {
  for (const box of document.querySelectorAll('.fmpdfv:not([data-done])')) {
    box.dataset.done = '1'; const id = box.dataset.fid;
    try {
      if (!FM_PDFPG[id]) { const f = await fmGet('files', id); if (!f) throw new Error('找不到原卷檔');
        FM_PDFPG[id] = fmCxRender([new File([await fmBlob(f)], f.name || 'a.pdf', { type: 'application/pdf' })], n => { const p = box.querySelector('p'); if (p) p.textContent = `📄 打開原卷中…第 ${n} 頁`; }); }
      const pages = await FM_PDFPG[id];
      if (box.isConnected) box.innerHTML = pages.map((u, i) => `<div class="fmpdfpg"><span>第 ${i + 1} 頁</span><img src="${u}" alt="原卷第 ${i + 1} 頁"></div>`).join('');
    } catch (er) { delete FM_PDFPG[id]; box.innerHTML = `<p class="mnote">⚠️ PDF 無法顯示：${fmEsc(er.message)}。可以把 PDF 另存成圖片再上傳，或用「✂️ 從原卷框選」以外的方式加附圖。</p>`; }
  }
}

/* ================= ☁️ 雲端檢測卷：老師出卷 → 學生書寫作答 → 老師批改／退回訂正 → 學生訂正回傳 =================
   全部走老師的 Google Apps Script（排行榜同一個網址），卷子和作答存在老師的 Google 雲端硬碟。 */
let FM_TPW = '';            // 老師登入後的密碼（只放在記憶體，用來向雲端證明是老師）
const FM_CXE = {};          // 已下載的雲端檢測卷
const CX_ZH = { '': '還沒作答', submitted: '📮 已交卷，等老師批改', returned: '🔁 老師退回，請訂正', resubmitted: '📮 已訂正，等老師檢查', done: '✅ 批改完成' };
const CX_INK = { mine: '#1f3a8a', teacher: '#e0302a', fix: '#14833b' };

async function fmCx(action, p) {
  if (typeof gasUrl !== 'function' || !gasUrl()) return { ok: false, err: 'nourl' };
  if (FM_BOXED) return { ok: false, err: 'boxed' };
  try { const r = await fetch(gasUrl(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, p: p || {}, k: FM_TPW }) }); const j = await r.json(); return j && typeof j === 'object' ? j : { ok: false, err: 'bad' }; }
  catch (e) { return { ok: false, err: 'net' }; }
}
const fmCxErr = j => ({ nourl: '還沒設定雲端服務網址', boxed: '這個版本不能連到 Google，請到老師的 GitHub 遊戲網站使用雲端功能', net: '連不上雲端，請檢查網路', key: '教師密碼和雲端設定不一致（請確認 Apps Script 的 TEACHER_PASSWORD）', nokey: 'Apps Script 還沒設定教師密碼', auth: '帳號驗證失敗', closed: '這份卷子已經關閉', state: '這份作答目前不能修改', 'bad action': '雲端程式還是舊版，請老師更新 Apps Script', drive: '雲端硬碟存取失敗', late: '已經超過截止時間，不能再交卷', noexam: '找不到這份卷子' }[j && j.err] || ('雲端錯誤：' + ((j && (j.msg || j.err)) || '未知')));
const fmCxMe = () => ({ u: typeof lbUid === 'function' ? lbUid() : '', k: ST.lbKey || '' });
/* 雲端回報「密碼不一致」：讓老師直接輸入 Apps Script 設定的 TEACHER_PASSWORD 重試（只放記憶體，不用回頭改部署） */
function fmCxGate(j, title, retry) {
  if (j.err !== 'key') { modal(`<h2>${title}</h2><p class="mnote">⚠️ ${fmEsc(fmCxErr(j))}</p><div class="row"><button class="btn" id="cxBk">◀ 回教師管理</button></div>`, 'wide'); $('#cxBk').onclick = () => fmOpen('tch'); return; }
  modal(`<h2>${title}</h2><p class="mnote">⚠️ 教師密碼和雲端設定不一致。請輸入 Apps Script 裡設定的 TEACHER_PASSWORD 再試：</p>
    <div class="row center"><input id="cxPw" type="password" autocomplete="current-password" placeholder="雲端教師密碼" style="font-size:16px;padding:8px;width:220px"><button class="btn main" id="cxPwGo">重試</button></div>
    <div class="row"><button class="btn" id="cxBk">◀ 回教師管理</button></div>`, 'wide');
  $('#cxBk').onclick = () => fmOpen('tch');
  const go = () => { const v = $('#cxPw').value.trim(); if (!v) return; FM_TPW = v; retry(); };
  $('#cxPwGo').onclick = go; $('#cxPw').onkeydown = e => e.key === 'Enter' && go(); setTimeout(() => { try { $('#cxPw').focus(); } catch (e) {} }, 50);
}
async function fmCxExam(id, teacher) {
  if (FM_CXE[id]) return FM_CXE[id];
  const j = await fmCx(teacher ? 'tcxExam' : 'cxExam', teacher ? { id } : Object.assign({ id }, fmCxMe())); if (!j.ok) throw new Error(fmCxErr(j));
  return FM_CXE[id] = j.exam;
}
async function fmCxPage(ex, n, teacher) {
  const key = 'cxp:' + ex.id + ':' + n + ':' + (ex.pageIds || [])[n];
  try { const c = await fmGet('files', key); if (c && c.data) return c.data; } catch (e) {}
  const j = await fmCx(teacher ? 'tcxPage' : 'cxPage', { id: ex.id, n }); if (!j.ok) throw new Error(fmCxErr(j));
  try { await fmPut('files', { id: key, name: 'page', type: 'cache', data: j.data }); } catch (e) {}
  return j.data;
}

/* ---------- 學生：檢測卷列表上方的「老師派的雲端檢測」 ---------- */
async function fmCxSection() {
  const box = document.getElementById('fmCloud'); if (!box) return;
  if (typeof gasUrl !== 'function' || !gasUrl()) { box.innerHTML = '<p class="dim">還沒有設定雲端服務，請老師設定後再來。</p>'; return; }
  if (FM_BOXED) { box.innerHTML = '<p class="mnote small">☁️ 雲端考試卷要在老師的 GitHub 遊戲網站才看得到。</p>'; return; }
  box.innerHTML = '<p class="dim small">☁️ 正在讀取老師派的雲端考試卷…</p>';
  const j = await fmCx('cxList', fmCxMe());
  if (!document.getElementById('fmCloud')) return;
  if (!j.ok) { box.innerHTML = `<p class="mnote small">☁️ ${fmEsc(fmCxErr(j))}</p>`; return; }
  const S = j.subs || [], rows = (j.exams || []).map(e => ({ e, s: S.filter(x => x.examId === e.id).sort((a, b) => b.upd - a.upd)[0] }));
  S.filter(s => !rows.some(r => r.s === s) && s.status !== 'done').forEach(s => rows.push({ e: { id: s.examId, title: s.title, kind: '', total: s.total }, s }));
  if (!rows.length) { box.innerHTML = '<p class="dim">目前沒有老師派給你的雲端考試卷。</p>'; return; }
  const now = Date.now();
  box.innerHTML = rows.map(({ e, s }) => { const st = s ? s.status : '', notyet = !s && e.start && now < e.start, ended = !s && e.end && now > e.end;
    return `<div class="excard cx ${st}"><div class="exct">☁️ ${fmEsc(fmTitle(e))}</div><div class="excm">${e.kind === 'pages' ? `卷面書寫・${e.pages} 頁` : e.items ? `${e.items} 題` : ''}${e.total ? `・總分 ${e.total}` : ''}${fmCxWhen(e)}｜<b>${notyet ? '⏰ 還沒開始' : ended ? '⛔ 已截止' : CX_ZH[st] || st}</b>${s && s.score != null && (st === 'done' || st === 'returned') ? `｜${s.score}／${s.total || e.total} 分` : ''}${s && s.tcomment ? `<br>🦉 ${fmEsc(s.tcomment)}` : ''}</div>
      ${notyet ? `<button class="btn sm" disabled>⏰ ${fmCxT(e.start)} 開始</button>` : ended ? '' : !s ? `<button class="btn sm main" data-cxgo="${fmEsc(e.id)}">✏️ 開始作答${e.limit ? `（限時 ${e.limit} 分鐘）` : ''}</button>` : st === 'returned' ? `<button class="btn sm main" data-cxfix="${fmEsc(s.sid)}" data-ex="${fmEsc(e.id)}">✏️ 去訂正</button>` : `<button class="btn sm" data-cxsee="${fmEsc(s.sid)}" data-ex="${fmEsc(e.id)}">👀 看我的卷子</button>`}</div>`; }).join('');
  box.querySelectorAll('[data-cxgo]').forEach(b => b.onclick = () => fmCxStart(b.dataset.cxgo, null, 'new'));
  box.querySelectorAll('[data-cxfix]').forEach(b => b.onclick = () => fmCxStart(b.dataset.ex, b.dataset.cxfix, 'fix'));
  box.querySelectorAll('[data-cxsee]').forEach(b => b.onclick = () => fmCxStart(b.dataset.ex, b.dataset.cxsee, 'see'));
}
async function fmCxStart(examId, sid, mode) {
  toast('☁️ 讀取卷子中…');
  let ex, sub = null;
  try { ex = await fmCxExam(examId); } catch (e) { return toast('⚠️ ' + e.message); }
  if (sid) { const j = await fmCx('cxSub', Object.assign({ sid }, fmCxMe())); if (!j.ok) return toast('⚠️ ' + fmCxErr(j)); sub = j.sub; }
  closeModal();
  if (ex.kind === 'pages') return fmPaper({ ex, sub, who: mode === 'see' ? 'view' : 'student' });
  /* 題目型：複製成本機卷，用正式檢測的作答畫面 */
  const loc = Object.assign(JSON.parse(JSON.stringify(ex)), { cfgShow: ex.showScore !== false, id: 'CX-' + ex.id, cloudId: ex.id, source: 'cloud', status: 'published', files: [], ver: ex.ver || 1, vid: ex.vid || ('雲端-' + ex.id.slice(-6)), cfg: Object.assign({}, FM_CFG0, ex.cfg || {}, { showResultImmediately: true, showScore: ex.showScore !== false }) });
  await fmPut('exams', loc);
  const last = sub ? sub.rounds[sub.rounds.length - 1] : null, rv = sub ? sub.reviews[sub.reviews.length - 1] : null;
  if (mode === 'see') return fmCxViewItems(loc, sub);
  const C = { deadline: mode === 'new' ? fmCxDL(ex, 'mf_cx_t0:' + ex.id) : 0, examId: loc.id, vid: loc.vid, title: loc.title, idx: 0, ans: last ? JSON.parse(JSON.stringify(last.answers || [])) : loc.items.map(() => null), t0: Date.now(), cls: fmStu().cls, cloud: { examId: ex.id, sid: sid || '' }, review: rv && mode === 'fix' ? rv : null };
  if (C.review) { const k = (rv.pts || []).findIndex((p, i) => p != null && p < (+loc.items[i].points || 0)); C.idx = Math.max(0, k); }
  fmCur.set(C); fmRun();
}
/* 題目型交卷到雲端（fmSubmit 會呼叫） */
async function fmCxSaveItems(e, r, C) {
  const html = fmDoc(e, [], 'answer', r, 'A4');
  const j = await fmCx('cxSave', Object.assign(fmCxMe(), { examId: C.cloud.examId, sid: C.cloud.sid || '', name: ST.name, cls: C.cls || '', answers: r.answers, auto: r.pts, score: C.cloud.sid ? null : r.score, html }));
  return j;
}
function fmCxViewItems(e, sub) {
  const rv = sub.reviews[sub.reviews.length - 1] || {}, last = sub.rounds[sub.rounds.length - 1] || {};
  const fmtA = (it, a) => fmBlank(a) ? '（沒作答）' : it.type === 'money' ? fmMoneyTxt(it, a) : Array.isArray(a) ? a.join(',') : String(a);
  setScreen(`<div class="exam fmexam noic"><div class="exhd"><button class="btn sm" id="cxBk">🏡 回村子</button><b>☁️ ${fmEsc(fmTitle(sub))}｜${CX_ZH[sub.status] || ''}</b></div>
    <section class="exq fmscore">${sub.score != null ? `<div class="fmbig">${sub.score} <small>／ ${sub.total} 分</small></div>` : '<p>等老師批改</p>'}${rv.tcomment ? `<p class="fmtc">🦉 ${fmEsc(rv.tcomment)}</p>` : ''}<p class="small">交了 ${sub.rounds.length} 次（訂正 ${sub.rounds.length - 1} 次）</p></section>
    <section class="exmid exlist fmres">${e.items.map((it, i) => { const p = rv.pts ? rv.pts[i] : (last.auto || [])[i];
      return `<div class="exitem ${p == null ? 'pend' : p >= it.points ? 'ok' : 'bad'}"><b>第 ${fmEsc(it.no)} 題（${p == null ? '—' : p}／${it.points} 分）</b><div class="fmq">${fmMath(it.text)}</div>${fmImg(it)}<div>我的答案：${fmMath(fmtA(it, (last.answers || [])[i]))}${fmSnap((last.answers || [])[i])}${fmWorkSummary(last.work?.[i])}</div>${rv.comments && rv.comments[i] ? `<div class="fmtc">🦉 ${fmEsc(rv.comments[i])}</div>` : ''}</div>`; }).join('')}</section></div>`, 'formal');
  $('#cxBk').onclick = () => goHome();
}

/* ================= 卷面書寫（學生書寫／訂正、老師紅筆批改） ================= */
function fmInk(g, strokes, w, h, color) {
  g.lineCap = g.lineJoin = 'round';
  (strokes || []).forEach(s => { const pts = s.p || s; if (!pts || pts.length < 2) return; g.strokeStyle = color || s.c || '#1f3a8a'; g.lineWidth = (s.w || 3) * w / 800; g.beginPath();
    for (let k = 0; k < pts.length; k += 2) { const x = pts[k] / 1000 * w, y = pts[k + 1] / 1000 * h; k ? g.lineTo(x, y) : g.moveTo(x, y); } if (pts.length === 2) g.lineTo(pts[0] / 1000 * w + .1, pts[1] / 1000 * h); g.stroke(); });
}
/* layers：每一頁要顯示的筆跡層 [{label, color, strokes:[[...]...每頁]}]；mine：這次可以寫的筆跡（每頁一個陣列） */
async function fmPaper({ ex, sub, who }) {
  const teacher = who === 'teacher', view = who === 'view';
  const rounds = sub ? sub.rounds : [], reviews = sub ? sub.reviews : [];
  const fixing = !teacher && !view && sub && sub.status === 'returned';
  const N = ex.pageIds ? ex.pageIds.length : (ex.pages || 0);
  const draftKey = 'mf_cx_draft:' + ex.id + ':' + (sub ? sub.id + ':' + rounds.length : 'new');
  let mine = Array.from({ length: N }, () => []);
  if (!teacher && !view) { try { const d = JSON.parse(localStorage.getItem(draftKey) || 'null'); if (d && d.length === N) mine = d; } catch (e) {} }
  const layers = [];
  rounds.forEach((r, i) => layers.push({ label: i ? `第 ${i} 次訂正` : '學生作答', color: i ? CX_INK.fix : CX_INK.mine, strokes: r.strokes || [] }));
  reviews.forEach((r, i) => layers.push({ label: `老師批改 ${i + 1}`, color: CX_INK.teacher, strokes: r.marks || [] }));
  const rv = reviews[reviews.length - 1] || null;
  const inkColor = teacher ? CX_INK.teacher : fixing ? CX_INK.fix : CX_INK.mine;
  let pen = !view, width = teacher ? 3 : 2.6;
  const deadline = !teacher && !view && !fixing ? fmCxDL(ex, 'mf_cx_t0:' + ex.id) : 0;
  const head = teacher ? `✍️ 批改：${fmEsc(sub.name)}｜${fmEsc(fmTitle(ex))}` : `☁️ ${fmEsc(fmTitle(ex))}${fixing ? '｜訂正（用綠筆寫）' : view ? '｜' + (CX_ZH[sub.status] || '') : ''}`;
  setScreen(`<div class="exam fmexam cxpaper noic"><div class="exhd"><button class="btn sm" id="cxQuit">${teacher ? '◀ 回作答列表' : view ? '🏡 回村子' : '⏸ 先離開（自動儲存）'}</button><b>${head}</b><span class="grow"></span>${deadline ? '<b id="cxTimer" class="cxtimer"></b>' : ''}${view ? '' : `<button class="btn main" id="cxSend">${teacher ? '💾 批改完成…' : fixing ? '📮 交訂正' : '📮 交卷'}</button>`}</div>
    ${rv && !teacher ? `<div class="fmtc cxrv">🦉 老師說：${fmEsc(rv.tcomment || '（請看卷面紅筆）')}${rv.score != null ? `｜目前 ${rv.score}／${sub.total} 分` : ''}</div>` : ''}
    ${view ? '' : `<div class="cxbar"><button class="btn sm on" data-cx="pen">🖊️ ${teacher ? '紅筆批改' : '用筆寫'}</button><button class="btn sm" data-cx="hand">✋ 捲動畫面</button><span class="cxsw" style="background:${inkColor}"></span>
      <button class="btn sm" data-cx="thin">細</button><button class="btn sm on" data-cx="mid">中</button><button class="btn sm" data-cx="thick">粗</button><button class="btn sm" data-cx="undo">↩️ 復原</button><button class="btn sm" data-cx="clear">🧽 清除這頁我寫的</button></div>`}
    <div class="cxlegend">${layers.map(l => `<span><i style="background:${l.color}"></i>${l.label}</span>`).join('')}${view ? '' : `<span><i style="background:${inkColor}"></i>${teacher ? '這次批改' : fixing ? '這次訂正' : '我寫的'}</span>`}</div>
    <div class="cxpages">${Array.from({ length: N }, (_, n) => `<div class="cxpage" data-n="${n}"><div class="cxpn">第 ${n + 1} 頁</div><div class="cxwrap"><img alt="第 ${n + 1} 頁"><canvas></canvas><div class="cxload">讀取中…</div></div></div>`).join('')}</div>
    ${teacher ? fmCxReviewPanel(ex, sub) : ''}${view ? '' : `<div class="row center" style="margin:12px 0 30px"><button class="btn main" id="cxSendB">${teacher ? '💾 批改完成（退回訂正／完成）' : fixing ? '📮 交訂正' : '📮 交卷'}</button></div>`}</div>`, 'formal');
  const pages = [...document.querySelectorAll('.cxpage')];
  const save = () => { if (!teacher && !view) try { localStorage.setItem(draftKey, JSON.stringify(mine)); } catch (e) {} };
  const draw = n => { const pg = pages[n], im = pg.querySelector('img'), cv = pg.querySelector('canvas'); if (!im.naturalWidth) return;
    const w = im.clientWidth, h = im.clientHeight, dpr = window.devicePixelRatio || 1; cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px';
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    layers.forEach(l => fmInk(g, l.strokes[n], w, h, l.color)); fmInk(g, mine[n], w, h, inkColor); };
  pages.forEach((pg, n) => { const im = pg.querySelector('img'), cv = pg.querySelector('canvas'); let st = null;
    fmCxPage(ex, n, teacher).then(src => { im.onload = () => { pg.querySelector('.cxload').remove(); draw(n); }; im.src = src; }).catch(er => { pg.querySelector('.cxload').textContent = '⚠️ ' + er.message; });
    if (view) return;
    const pt = ev => { const r = cv.getBoundingClientRect(); return [Math.round((ev.clientX - r.left) / r.width * 1000), Math.round((ev.clientY - r.top) / r.height * 1000)]; };
    cv.onpointerdown = ev => { if (!pen) return; ev.preventDefault(); try { cv.setPointerCapture(ev.pointerId); } catch (e) {} st = { w: width, p: pt(ev) }; mine[n].push(st); draw(n); };
    cv.onpointermove = ev => { if (!st) return; ev.preventDefault(); st.p.push(...pt(ev)); draw(n); };
    cv.onpointerup = cv.onpointercancel = () => { if (st) { st = null; save(); } };
  });
  if (window.ResizeObserver) { const ro = new ResizeObserver(() => pages.forEach((_, n) => draw(n))); ro.observe(document.querySelector('.cxpages')); }
  let last = 0; document.querySelectorAll('.cxpage').forEach((pg, n) => pg.addEventListener('pointerdown', () => last = n));
  document.querySelectorAll('[data-cx]').forEach(b => b.onclick = () => { const t = b.dataset.cx; sfx('tap');
    if (t === 'pen' || t === 'hand') { pen = t === 'pen'; document.querySelectorAll('[data-cx=pen],[data-cx=hand]').forEach(x => x.classList.toggle('on', x.dataset.cx === t)); document.querySelector('.cxpages').classList.toggle('penon', pen); return; }
    if (t === 'thin' || t === 'mid' || t === 'thick') { width = { thin: 1.6, mid: teacher ? 3 : 2.6, thick: 5 }[t]; document.querySelectorAll('[data-cx=thin],[data-cx=mid],[data-cx=thick]').forEach(x => x.classList.toggle('on', x.dataset.cx === t)); return; }
    if (t === 'undo') { let n = last; if (!mine[n].length) n = mine.map((m, i) => m.length ? i : -1).filter(i => i >= 0).pop(); if (n == null || n < 0) return; mine[n].pop(); save(); draw(n); }
    if (t === 'clear') { fmAsk(`清除第 ${last + 1} 頁${teacher ? '這次的紅筆' : '我寫的字'}？`).then(ok => { if (ok) { mine[last] = []; save(); draw(last); } }); } });
  if (!view) document.querySelector('.cxpages').classList.add('penon');
  if (deadline) setTimeout(() => fmCxTimer(deadline, () => { const b = $('#cxSend'); if (b && !b.disabled && typeof b.onclick === 'function') b.onclick({ auto: true }); }), 0);
  $('#cxQuit').onclick = () => { if (teacher) { goHome(); fmCxSubs(); } else goHome(); };
  if ($('#cxSendB')) $('#cxSendB').onclick = () => $('#cxSend').click();
  if ($('#cxSend')) $('#cxSend').onclick = async ev => { const auto = ev && ev.auto;
    if (teacher) return fmCxReviewSave(ex, sub, mine, pages);
    if (!auto && !mine.some(m => m.length) && !await fmAsk('卷面上還沒有寫字，確定要交出去嗎？')) return;
    if (!auto && !await fmAsk(fixing ? '確定把訂正交給老師嗎？' : '確定交卷嗎？交出去後要等老師批改。')) return;
    const b = $('#cxSend'); b.disabled = true; b.textContent = '☁️ 上傳中…';
    const snaps = await fmCxSnaps(pages, layers, mine, inkColor);
    const html = fmCxPaperHtml(ex, sub ? sub.name : ST.name, snaps, fixing ? '訂正' : '作答');
    const j = await fmCx('cxSave', Object.assign(fmCxMe(), { examId: ex.id, sid: sub ? sub.id : '', name: ST.name, cls: fmStu().cls, strokes: mine, html }));
    if (!j.ok) { b.disabled = false; b.textContent = fixing ? '📮 交訂正' : '📮 交卷'; return toast('⚠️ ' + fmCxErr(j) + '（卷面已存在這台裝置，可以再按一次）'); }
    try { localStorage.removeItem(draftKey); localStorage.removeItem('mf_cx_t0:' + ex.id); } catch (e) {} clearInterval(FM_TICK);
    sfx('ok'); goHome(); modal(`<h2>📮 ${fixing ? '訂正已交給老師' : '已交卷'}</h2><p>「${fmEsc(fmTitle(ex))}」已經上傳到老師的雲端，老師批改後會在「正式檢測區」看到結果。</p><div class="row center"><button class="btn main" onclick="closeModal()">好</button></div>`);
  };
}
async function fmCxSnaps(pages, layers, mine, inkColor, extra) {
  const out = [];
  for (let n = 0; n < pages.length; n++) { const im = pages[n].querySelector('img'); if (!im.naturalWidth) { out.push(''); continue; }
    const w = Math.min(1100, im.naturalWidth), h = Math.round(w * im.naturalHeight / im.naturalWidth), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(im, 0, 0, w, h); layers.forEach(l => fmInk(g, l.strokes[n], w, h, l.color)); fmInk(g, mine[n], w, h, inkColor); if (extra) fmInk(g, extra[n], w, h);
    out.push(c.toDataURL('image/jpeg', 0.7)); }
  return out;
}
const fmCxPaperHtml = (ex, name, snaps, label, foot) => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{font-family:"Noto Sans TC",sans-serif;margin:0}h1{font-size:18px;margin:0 0 4px}.pm{font-size:12px;margin-bottom:6px}img{width:100%;display:block;margin:0 0 8px;border:1px solid #ccc}.ft{font-size:13px;color:#8a4b00;white-space:pre-wrap}</style></head><body>
  <h1>${fmEsc(fmTitle(ex))}（${fmEsc(label)}）</h1><div class="pm">學生：${fmEsc(name)}｜${fmNow()}</div>${snaps.filter(Boolean).map(s => `<img src="${s}">`).join('')}${foot ? `<div class="ft">${fmEsc(foot)}</div>` : ''}</body></html>`;

/* ================= 老師：雲端管理 ================= */
function fmCxTeachBar() {
  return `<div class="cxtbar"><b>☁️ 雲端檢測</b><button class="btn sm main" id="clTeachers">班級雲端・作答與訂正</button><button class="btn sm" id="cxUp">⬆️ 上傳檔案出題（讓孩子在卷面書寫）</button><button class="btn sm" id="cxSubsB">📥 指派考卷的作答</button><button class="btn sm" id="cxExB">📚 雲端檢測卷</button></div>`;
}
function fmCxTeachBind() {
  if ($('#clTeachers')) $('#clTeachers').onclick = () => classroomTeacher();
  if ($('#cxUp')) $('#cxUp').onclick = () => fmCxUploadDlg();
  if ($('#cxSubsB')) $('#cxSubsB').onclick = () => fmCxSubs();
  if ($('#cxExB')) $('#cxExB').onclick = () => fmCxExams();
}
/* 把正式檢測區的題庫卷發布到雲端（全班每台裝置都看得到） */
async function fmCxPublishLocal(e) {
  if (!await fmAsk(`把「${fmTitle(e)}」發布到雲端，讓所有學生在自己的裝置作答？`)) return;
  toast('☁️ 上傳中…');
  const ex = { kind: 'items', title: fmTitle(e), items: e.items, total: fmTotal(e), note: e.note || '', unit: e.unit || '', ver: e.ver, vid: e.vid, cfg: e.cfg, srcId: e.id, id: e.cloudId || '' };
  const j = await fmCx('tcxPut', e.cloudId ? { exam: ex } : { exam: ex, open: true, assign: 'all' });
  if (!j.ok) return toast('⚠️ ' + fmCxErr(j));
  e.cloudId = j.id; await fmPut('exams', e); sfx('ok'); toast(`☁️ 已發布到雲端，接著設定考試時間和對象`); fmCxEdit(j.id);
}
/* 一鍵上傳：把所有已發布的檢測卷送上雲端（新卷直接開放全班；已上傳的更新雲端版） */
async function fmCxPublishAll(E) {
  const list = E.filter(e => e.status === 'published');
  if (!list.length) return toast('沒有已發布的檢測卷可以上傳');
  const fresh = list.filter(e => !e.cloudId).length;
  if (!await fmAsk(`一鍵上傳全部檢測卷到雲端？\n・新發布 ${fresh} 份（直接開放全班作答）\n・更新雲端版 ${list.length - fresh} 份\n\n上傳後可到「☁️ 雲端考試卷」分頁調整每份的考試時間與對象。`)) return;
  let ok = 0;
  for (const e of list) {
    toast(`☁️ 上傳中… ${ok + 1}/${list.length}　${fmTitle(e)}`);
    const ex = { kind: 'items', title: fmTitle(e), items: e.items, total: fmTotal(e), note: e.note || '', unit: e.unit || '', ver: e.ver, vid: e.vid, cfg: e.cfg, srcId: e.id, id: e.cloudId || '' };
    const j = await fmCx('tcxPut', e.cloudId ? { exam: ex } : { exam: ex, open: true, assign: 'all' });
    if (!j.ok) { sfx('bad'); FM_MSG = `⚠️ 上傳到「${fmTitle(e)}」時中斷：${fmCxErr(j)}（已上傳 ${ok} 份，可以再按一次繼續）`; fmOpen('tch'); return; }
    e.cloudId = j.id; await fmPut('exams', e); ok++;
  }
  sfx('ok'); FM_MSG = `☁️ 全部 ${ok} 份檢測卷已上傳雲端！到「☁️ 雲端考試卷」分頁可調整每份的考試時間與對象。`; fmOpen('tch');
}
/* 刪除整份檢測卷：原卷檔＋作答紀錄一起清掉（雲端版要另外在「雲端考試卷」關閉） */
async function fmDeleteExam(e, back = 'tch') {
  if (!e) return;
  const mine = (await fmAll('results')).filter(r => r.examId === e.id);
  if (!await fmAsk(`刪除「${fmTitle(e)}」第 ${e.ver} 版？\n・原卷檔 ${e.files.length} 個、作答紀錄 ${mine.length} 份會一併刪除\n・無法復原（可先「⬇️ 匯出」備份）${e.cloudId ? '\n・雲端上還有一份雲端版，要到「☁️ 雲端考試卷」分頁另外關閉' : ''}`)) return;
  for (const f of e.files) await fmDel('files', f);
  for (const r of mine) await fmDel('results', r.id);
  await fmDel('exams', e.id);
  sfx('ok'); FM_MSG = `🗑 已刪除「${fmTitle(e)}」第 ${e.ver} 版（含 ${mine.length} 份作答紀錄）。`; fmOpen(back);
}
/* 上傳 PDF／圖片：每頁轉成圖片放上雲端，學生在卷面上書寫 */
async function fmCxRender(files, onp) {
  const pages = [];
  for (const f of files) {
    if (/pdf/.test(f.type) || /\.pdf$/i.test(f.name)) {
      let lib; try { lib = await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.min.mjs'); lib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs'; } catch (e) { throw new Error('讀取 PDF 需要網路（或把 PDF 另存成圖片再上傳）'); }
      const doc = await lib.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise;
      for (let i = 1; i <= doc.numPages; i++) { const pg = await doc.getPage(i), v0 = pg.getViewport({ scale: 1 }), sc = Math.min(2.2, 1400 / v0.width), v = pg.getViewport({ scale: sc });
        const c = document.createElement('canvas'); c.width = v.width; c.height = v.height; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
        await pg.render({ canvasContext: g, viewport: v }).promise; pages.push(c.toDataURL('image/jpeg', 0.8)); onp && onp(pages.length); }
    } else if (/^image\//.test(f.type)) {
      const u = URL.createObjectURL(f), im = await new Promise((ok, bad) => { const x = new Image(); x.onload = () => ok(x); x.onerror = bad; x.src = u; });
      const sc = Math.min(1, 1400 / im.naturalWidth), c = document.createElement('canvas'); c.width = im.naturalWidth * sc; c.height = im.naturalHeight * sc; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
      pages.push(c.toDataURL('image/jpeg', 0.82)); URL.revokeObjectURL(u); onp && onp(pages.length);
    } else throw new Error(`「${f.name}」不能直接用：Word 檔請先另存成 PDF 再上傳`);
  }
  return pages;
}
function fmCxUploadDlg() {
  let pages = [];
  modal(`<h2>⬆️ 上傳檔案出題</h2><p class="small">上傳 PDF 或照片（可以多張），每一頁會變成卷面，學生在自己的裝置用筆直接寫，交卷後老師用紅筆批改、退回訂正。</p>
    <div class="exform"><label style="flex-basis:100%">卷名 <input id="cxT" placeholder="例：第三單元小考" style="width:100%"></label><label>總分 <input id="cxTot" type="number" value="100" style="width:80px"></label>
      <label class="fmck"><input type="checkbox" id="cxOpen" checked> 上傳後馬上開放作答</label></div>
    <label class="btn">📎 選擇檔案（PDF／圖片）<input type="file" id="cxF" accept=".pdf,image/*" multiple hidden></label> <span id="cxMsg" class="mnote"></span>
    <div class="cxthumbs" id="cxTh"></div>
    <div class="row center"><button class="btn main" id="cxGo" disabled>☁️ 上傳到雲端</button></div>`, 'wide');
  $('#cxF').onchange = async ev => { const fs = [...ev.target.files]; if (!fs.length) return; $('#cxMsg').textContent = '⏳ 轉換中…';
    try { pages = pages.concat(await fmCxRender(fs, n => $('#cxMsg').textContent = `⏳ 已轉換 ${n} 頁`)); } catch (er) { $('#cxMsg').textContent = '⚠️ ' + er.message; }
    if (!$('#cxT').value && fs[0]) $('#cxT').value = fs[0].name.replace(/\.[^.]+$/, '');
    $('#cxTh').innerHTML = pages.map((p, i) => `<figure><img src="${p}"><figcaption>第 ${i + 1} 頁 <button class="btn xs" data-rm="${i}">✕</button></figcaption></figure>`).join('');
    $('#cxTh').querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { pages.splice(+b.dataset.rm, 1); b.closest('figure').remove(); $('#cxGo').disabled = !pages.length; });
    $('#cxMsg').textContent = pages.length ? `共 ${pages.length} 頁` : ''; $('#cxGo').disabled = !pages.length; };
  $('#cxGo').onclick = async () => { const title = $('#cxT').value.trim(); if (!title) return toast('請填卷名'); if (!pages.length) return;
    const b = $('#cxGo'); b.disabled = true; b.textContent = '☁️ 建立卷子…';
    const j = await fmCx('tcxPut', { exam: { kind: 'pages', title, total: +$('#cxTot').value || 0, pages: pages.length }, open: $('#cxOpen').checked });
    if (!j.ok) { b.disabled = false; b.textContent = '☁️ 上傳到雲端'; return toast('⚠️ ' + fmCxErr(j)); }
    for (let i = 0; i < pages.length; i++) { b.textContent = `☁️ 上傳第 ${i + 1}／${pages.length} 頁…`; const r = await fmCx('tcxPagePut', { id: j.id, n: i, data: pages[i] }); if (!r.ok) { b.disabled = false; b.textContent = '☁️ 再試一次'; return toast('⚠️ 第 ' + (i + 1) + ' 頁：' + fmCxErr(r)); } }
    delete FM_CXE[j.id]; sfx('ok'); toast(`☁️ 已上傳「${title}」，接著設定考試時間和對象`); fmCxEdit(j.id); };
}
async function fmCxExams() {
  modal('<h2>📚 雲端檢測卷</h2><p class="dim">讀取中…</p>', 'wide exm fmm');
  const j = await fmCx('tcxExams', {}); if (!gModalOn()) return;
  if (!j.ok) return fmCxGate(j, '📚 雲端檢測卷', fmCxExams);
  modal(`<h2>📚 雲端檢測卷</h2><div class="exlist">${(j.exams || []).map(e => `<div class="excard ${e.status === 'open' ? '' : 'fmarch'}"><div class="exct">${e.status === 'open' ? '🟢' : '⏸'} ${fmEsc(fmTitle(e))}</div><div class="excm">${e.kind === 'pages' ? `卷面書寫・${e.pages} 頁` : `${e.items} 題`}・總分 ${e.total}${fmCxWhen(e.meta || {})}｜👥 ${e.assign === 'all' || !e.assign ? '全部同學' : `指定 ${e.assign.length} 位`}｜作答 ${e.subs} 份｜${e.status === 'open' ? '開放中' : '已關閉'}</div>
      <button class="btn sm main" data-ed="${fmEsc(e.id)}">⚙️ 編輯設定</button>
      <button class="btn sm" data-st="${fmEsc(e.id)}" data-v="${e.status === 'open' ? 'closed' : 'open'}">${e.status === 'open' ? '⏸ 關閉作答' : '▶️ 開放作答'}</button><button class="btn sm" data-sb="${fmEsc(e.id)}">📥 看作答</button>${e.folder ? `<a class="btn sm" href="${fmEsc(e.folder)}" target="_blank" rel="noopener">📁 雲端資料夾</a>` : ''}<button class="btn sm tdel" data-del="${fmEsc(e.id)}" data-t="${fmEsc(fmTitle(e))}" data-n="${e.subs}">🗑 刪除</button></div>`).join('') || '<p class="dim">還沒有雲端檢測卷。</p>'}</div>
    <div class="row"><button class="btn" id="cxBk">◀ 回教師管理</button></div>`, 'wide exm fmm');
  $('#cxBk').onclick = () => fmOpen('tch');
  document.querySelectorAll('[data-st]').forEach(b => b.onclick = async () => { const r = await fmCx('tcxStatus', { id: b.dataset.st, status: b.dataset.v }); if (!r.ok) return toast('⚠️ ' + fmCxErr(r)); fmCxExams(); });
  document.querySelectorAll('[data-sb]').forEach(b => b.onclick = () => fmCxSubs(b.dataset.sb));
  document.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => fmCxEdit(b.dataset.ed));
  document.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
    if (!await fmAsk(`刪除雲端檢測卷「${b.dataset.t}」？\n・雲端資料夾（卷面圖、exam.json）會丟進資源回收桶\n・${b.dataset.n} 份學生作答紀錄會一併刪除\n・無法復原`)) return;
    toast('☁️ 刪除中…'); const r = await fmCx('tcxDel', { id: b.dataset.del });
    if (!r.ok) return toast('⚠️ ' + fmCxErr(r));
    sfx('ok'); toast(`🗑 已刪除「${b.dataset.t}」（含 ${r.subs || 0} 份作答紀錄）`); fmCxExams();
  });
}
let CX_FILTER = 'todo';
async function fmCxSubs(examId) {
  modal('<h2>📥 學生作答與訂正</h2><p class="dim">讀取中…</p>', 'wide exm fmm');
  const j = await fmCx('tcxSubs', { examId: examId || '' }); if (!gModalOn()) return;
  if (!j.ok) return fmCxGate(j, '📥 學生作答', () => fmCxSubs(examId));
  const S = (j.subs || []).sort((a, b) => b.upd - a.upd), todo = s => s.status === 'submitted' || s.status === 'resubmitted';
  const L = S.filter(s => CX_FILTER === 'all' || (CX_FILTER === 'todo' ? todo(s) : s.status === CX_FILTER));
  const tab = (k, t) => `<button class="tab ${CX_FILTER === k ? 'on' : ''}" data-cf="${k}">${t}（${k === 'all' ? S.length : k === 'todo' ? S.filter(todo).length : S.filter(s => s.status === k).length}）</button>`;
  modal(`<h2>📥 學生作答與訂正${examId ? '｜' + fmEsc((S[0] || {}).title || '') : ''}</h2><div class="tabs">${tab('todo', '待批改')}${tab('returned', '已退回訂正')}${tab('done', '已完成')}${tab('all', '全部')}</div>
    <div class="exlist">${L.map(s => `<div class="excard ${s.status === 'done' ? 'done' : ''}"><div class="exct">${todo(s) ? '🔴' : s.status === 'returned' ? '🔁' : '✅'} ${fmEsc(s.name)}${s.cls ? '・' + fmEsc(s.cls) : ''}｜${fmEsc(fmTitle(s))}</div>
      <div class="excm">${CX_ZH[s.status] || s.status}${s.rounds ? `・訂正 ${s.rounds} 次` : ''}${s.score != null ? `｜${s.score}／${s.total} 分` : ''}｜${s.upd ? new Date(s.upd).toLocaleString('zh-TW', { hour12: false }) : ''}</div>
      <button class="btn sm main" data-rv="${fmEsc(s.sid)}" data-ex="${fmEsc(s.examId)}">${todo(s) ? '✍️ 批改' : '👀 查看'}</button>${s.pdf ? `<a class="btn sm" href="${fmEsc(s.pdf)}" target="_blank" rel="noopener">📄 PDF</a>` : ''}${s.folder ? `<a class="btn sm" href="${fmEsc(s.folder)}" target="_blank" rel="noopener">📁</a>` : ''}<button class="btn sm tdel" data-ds="${fmEsc(s.sid)}" data-n="${fmEsc(s.name)}">🗑</button></div>`).join('') || '<p class="dim">這裡沒有作答。</p>'}</div>
    <div class="row"><button class="btn sm" id="cxRe">🔄 重新整理</button>${L.length ? `<button class="btn sm tdel" id="cxDelAll">🗑 清除這頁 ${L.length} 份作答</button>` : ''}<span class="grow"></span><button class="btn" id="cxBk">◀ 回教師管理</button></div>`, 'wide exm fmm');
  document.querySelectorAll('[data-cf]').forEach(b => b.onclick = () => { CX_FILTER = b.dataset.cf; fmCxSubs(examId); });
  $('#cxBk').onclick = () => fmOpen('tch'); $('#cxRe').onclick = () => fmCxSubs(examId);
  document.querySelectorAll('[data-rv]').forEach(b => b.onclick = () => fmCxReview(b.dataset.ex, b.dataset.rv));
  document.querySelectorAll('[data-ds]').forEach(b => b.onclick = async () => {
    if (!await fmAsk(`刪除 ${b.dataset.n} 的這份作答紀錄？\n作答內容與 PDF 會丟進雲端資源回收桶，無法復原。`)) return;
    const r = await fmCx('tcxSubDel', { sid: b.dataset.ds }); if (!r.ok) return toast('⚠️ ' + fmCxErr(r));
    sfx('ok'); toast('🗑 已刪除這份作答紀錄'); fmCxSubs(examId);
  });
  if ($('#cxDelAll')) $('#cxDelAll').onclick = async () => {
    if (!await fmAsk(`刪除這一頁的全部 ${L.length} 份作答紀錄？\n（先用上方分頁篩選，例如「已完成」）\n作答內容與 PDF 會丟進雲端資源回收桶，無法復原。`)) return;
    toast('☁️ 刪除中…'); const r = await fmCx('tcxSubDel', { sids: L.map(s => s.sid) }); if (!r.ok) return toast('⚠️ ' + fmCxErr(r));
    sfx('ok'); toast(`🗑 已刪除 ${r.n || 0} 份作答紀錄`); fmCxSubs(examId);
  };
}
async function fmCxReview(examId, sid) {
  toast('☁️ 讀取作答中…');
  let ex; try { ex = await fmCxExam(examId, true); } catch (e) { return toast('⚠️ ' + e.message); }
  const j = await fmCx('tcxSub', { sid }); if (!j.ok) return toast('⚠️ ' + fmCxErr(j));
  closeModal();
  if (ex.kind === 'pages') return fmPaper({ ex, sub: j.sub, who: 'teacher' });
  fmCxReviewItems(ex, j.sub);
}
function fmCxReviewPanel(ex, sub) {
  const rv = sub.reviews[sub.reviews.length - 1] || {};
  return `<section class="exq cxpanel"><b>✍️ 批改</b><div class="exform"><label>分數 <input id="cxScore" type="number" step="0.5" value="${sub.score != null ? sub.score : ''}" style="width:90px"> ／ ${sub.total || ex.total || ''}</label></div>
    <label class="fmfull">給孩子的話（訂正提示）<textarea id="cxTC" rows="3" placeholder="例：第 2 題的進位再算一次，第 5 題單位要寫">${fmEsc(rv.tcomment || '')}</textarea></label>
    <p class="mnote small">在卷面上用紅筆圈出錯誤、寫提示。按「批改完成…」後選擇「退回訂正」或「完成」。</p></section>`;
}
async function fmCxReviewSave(ex, sub, marks, pages) {
  const score = $('#cxScore') && $('#cxScore').value !== '' ? +$('#cxScore').value : null, tcomment = $('#cxTC') ? $('#cxTC').value.trim() : '';
  const ch = await fmCxChoose(sub.name); if (!ch) return;
  const b = $('#cxSend'); b.disabled = true; b.textContent = '☁️ 上傳批改…';
  const layers = sub.rounds.map((r, i) => ({ color: i ? CX_INK.fix : CX_INK.mine, strokes: r.strokes || [] })).concat(sub.reviews.map(r => ({ color: CX_INK.teacher, strokes: r.marks || [] })));
  const snaps = await fmCxSnaps(pages, layers, marks, CX_INK.teacher);
  const html = fmCxPaperHtml(ex, sub.name, snaps, ch === 'done' ? '老師批改完成' : '老師批改・請訂正', `${score != null ? `分數：${score}／${sub.total || ex.total}\n` : ''}${tcomment ? '老師的話：' + tcomment : ''}`);
  const j = await fmCx('tcxReview', { sid: sub.id, status: ch, review: { score, tcomment, marks }, html });
  if (!j.ok) { b.disabled = false; b.textContent = '💾 批改完成…'; return toast('⚠️ ' + fmCxErr(j)); }
  sfx('ok'); toast(ch === 'done' ? '✅ 已完成批改' : '🔁 已退回給孩子訂正'); goHome(); fmCxSubs();
}
function fmCxChoose(name) {
  return new Promise(ok => { const w = document.createElement('div'); w.className = 'fmask noic';
    w.innerHTML = `<div class="fmaskb"><p>${fmEsc(name)} 的卷子要怎麼處理？</p><div class="row center wrap"><button class="btn" data-a="">取消</button><button class="btn" data-a="returned">🔁 退回訂正</button><button class="btn main" data-a="done">✅ 批改完成</button></div></div>`;
    w.onclick = ev => { const b = ev.target.closest('[data-a]'); if (!b && ev.target !== w) return; w.remove(); ok(b ? b.dataset.a : ''); }; document.body.appendChild(w); });
}
/* 題目型的批改：逐題給分、寫評語，退回訂正或完成 */
function fmCxReviewItems(ex, sub, saveReview, back) {
  const last = sub.rounds[sub.rounds.length - 1] || {}, prev = sub.rounds.length > 1 ? sub.rounds[sub.rounds.length - 2] : null, rv = sub.reviews[sub.reviews.length - 1] || {};
  const A = last.answers || [], auto = ex.items.map((it, i) => fmAuto(it, A[i], last.work?.[i]));
  const fmtA = (it, a) => fmBlank(a) ? '（沒作答）' : it.type === 'money' ? fmMoneyTxt(it, a) : a?.pen ? '見圈畫紀錄' : Array.isArray(a) ? a.join(',') : String(a);
  setScreen(`<div class="exam fmexam noic"><div class="exhd"><button class="btn sm" id="cxGB">◀ 回作答列表</button><b>✍️ 批改：${fmEsc(sub.name)}｜${fmEsc(fmTitle(ex))}${sub.rounds.length > 1 ? `（第 ${sub.rounds.length - 1} 次訂正）` : ''}</b><span class="grow"></span><span id="cxGS"></span></div>
    <div class="row wrap"><label><input id="cxWrongOnly" type="checkbox"> 只看錯題和待批改</label><button class="btn sm" id="cxPrintWork">列印作答</button>
      ${(ex.original || []).map((url,i) => `<a class="btn sm" href="${fmEsc(url)}" target="_blank" rel="noopener">原卷 PDF${ex.original.length > 1 ? ' ' + (i + 1) : ''}</a>`).join('')}</div>
    <section class="exmid exlist fmres">${ex.items.map((it, i) => {
      const changed = prev && (JSON.stringify(A[i]) !== JSON.stringify(prev.answers?.[i]) || JSON.stringify(last.work?.[i]) !== JSON.stringify(prev.work?.[i]));
      const reviewed = ['done','returned'].includes(sub.status) || (prev && !changed);
      const p0 = reviewed && rv.pts?.[i] != null ? rv.pts[i] : auto[i];
      return `<div class="exitem ${changed ? 'cxchg' : ''}" data-cx-mark="${i}"><b>第 ${fmEsc(it.no)} 題（${it.points} 分）${changed ? '・<span style="color:#14833b">有訂正</span>' : ''}${it.type === 'manual' || it.hand ? '・人工批改' : '・自動 ' + (auto[i] == null ? '-' : auto[i])}</b><div class="fmq">${fmMath(it.text)}</div>${fmImg({...it,img:it.img || (typeof it.draw === 'string' ? it.draw : '')})}
        <div>學生答案：<b>${fmMath(fmtA(it, A[i]))}</b>${fmSnap(A[i])}${fmWorkSummary(last.work?.[i])}${changed ? `<div class="small dim">訂正前：${fmMath(fmtA(it, (prev.answers || [])[i]))}</div>` : ''}${it.answer ? `｜標準答案：${fmMath(it.answer)}` : ''}</div>
        <div class="fmrow"><label>得分 <input type="number" class="fmgp" data-i="${i}" min="0" max="${it.points}" step="0.5" value="${p0 == null ? '' : p0}" style="width:70px"> ／ ${it.points}</label><button class="btn xs" data-full="${i}">滿分</button><button class="btn xs" data-zero="${i}">0 分</button><input class="fmgc" data-i="${i}" value="${fmEsc((rv.comments || [])[i] || '')}" placeholder="訂正提示（可不填）" style="flex:1"></div></div>`; }).join('')}
      <label class="fmfull">給孩子的話 <textarea id="cxTC" rows="2">${fmEsc(rv.tcomment || '')}</textarea></label></section>
    <div class="row center"><button class="btn main" id="cxGSave">💾 批改完成…</button></div></div>`, 'formal');
  const pts = () => [...document.querySelectorAll('.fmgp')].map(x => x.value === '' ? null : Math.min(+x.max, Math.max(0, +x.value)));
  const upd = () => {
    const p = pts();
    const wrong = p.filter((value,i) => value != null && value < ex.items[i].points).length;
    $('#cxGS').textContent = `${fmR(p.reduce((s, v) => s + (v || 0), 0))}／${fmTotal(ex)} 分・未滿分 ${wrong} 題・待批 ${p.filter(v => v == null).length} 題`;
    document.querySelectorAll('[data-cx-mark]').forEach((el,i) => {
      el.classList.toggle('pend',p[i] == null);
      el.classList.toggle('bad',p[i] != null && p[i] < ex.items[i].points);
      el.hidden = $('#cxWrongOnly').checked && p[i] === ex.items[i].points;
    });
  };
  $('#cxWrongOnly').onchange = upd;
  $('#cxPrintWork').onclick = () => fmPrint(ex,[],'answer',{stu:{name:sub.name,cls:sub.cls},date:fmNow(),pts:pts(),answers:A,work:last.work || []},'A4');
  document.querySelectorAll('.fmgp').forEach(x => x.oninput = upd);
  document.querySelectorAll('[data-full]').forEach(b => b.onclick = () => { const x = document.querySelector(`.fmgp[data-i="${b.dataset.full}"]`); x.value = x.max; upd(); });
  document.querySelectorAll('[data-zero]').forEach(b => b.onclick = () => { document.querySelector(`.fmgp[data-i="${b.dataset.zero}"]`).value = 0; upd(); });
  upd(); $('#cxGB').onclick = back || (() => { goHome(); fmCxSubs(); });
  $('#cxGSave').onclick = async () => { const p = pts();
    if (p.some(v => v == null)) return toast('還有題目待批改，請先確認每題得分。');
    const ch = await fmCxChoose(sub.name); if (!ch) return;
    const comments = [...document.querySelectorAll('.fmgc')].map(x => x.value), tcomment = $('#cxTC').value.trim(), score = fmR(p.reduce((s, v) => s + (v || 0), 0));
    const review = { pts:p,comments,tcomment,score };
    if (saveReview) {
      const b = $('#cxGSave'); b.disabled = true; b.textContent = '正在儲存…';
      const saved = await saveReview(review,ch);
      if (!saved.ok) { b.disabled = false; b.textContent = '批改完成…'; }
      return toast(saved.ok ? (ch === 'returned' ? '已退回給孩子訂正。' : '已完成批改。') : saved.error);
    }
    const r = { stu: { name: sub.name, cls: sub.cls }, date: fmNow(), answers: A, work:last.work || [], pts: p, score, total: fmTotal(ex), status: 'graded', comments, tcomment, pend: 0 };
    const html = fmDoc(Object.assign({ vid: '雲端' }, ex), [], 'graded', r, 'A4');
    const b = $('#cxGSave'); b.disabled = true; b.textContent = '☁️ 上傳批改…';
    const j = await fmCx('tcxReview', { sid: sub.id, status: ch, review: { pts: p, comments, tcomment, score }, html });
    if (!j.ok) { b.disabled = false; b.textContent = '💾 批改完成…'; return toast('⚠️ ' + fmCxErr(j)); }
    sfx('ok'); toast(ch === 'done' ? '✅ 已完成批改' : '🔁 已退回給孩子訂正'); goHome(); fmCxSubs(); };
}

/* ---------- 時間 ---------- */
const fmCxT = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`; };
const fmCxWhen = m => (m.limit ? `・限時 ${m.limit} 分鐘` : '') + (m.start ? `・${fmCxT(m.start)} 開始` : '') + (m.end ? `・${fmCxT(m.end)} 截止` : '');
const fmCxDL = (ex, key) => { if (!ex.limit && !ex.end) return 0; let t0 = 0; try { t0 = +localStorage.getItem(key) || 0; if (!t0) { t0 = Date.now(); localStorage.setItem(key, t0); } } catch (e) { t0 = Date.now(); }
  const L = [ex.limit ? t0 + ex.limit * 60000 : 0, ex.end || 0].filter(Boolean); return Math.min(...L); };
let FM_TICK = null;
function fmCxTimer(deadline, onEnd) {
  clearInterval(FM_TICK); if (!deadline) return;
  const tick = () => { const el = document.getElementById('cxTimer'); if (!el) { clearInterval(FM_TICK); return; }
    const left = Math.max(0, Math.round((deadline - Date.now()) / 1000)); el.textContent = `⏱ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; el.classList.toggle('warn', left <= 60);
    if (left <= 0) { clearInterval(FM_TICK); toast('⏰ 時間到，自動交卷'); onEnd(); } };
  tick(); FM_TICK = setInterval(tick, 1000);
}
/* ================= 老師：編輯雲端考試卷（適合線上考試的設定、指定學生、頁面） ================= */
const fmCxDT = t => { if (!t) return ''; const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
async function fmCxEdit(id) {
  modal('<h2>⚙️ 編輯雲端考試卷</h2><p class="dim">讀取中…</p>', 'wide fmm');
  delete FM_CXE[id];
  const [je, js] = await Promise.all([fmCx('tcxExam', { id }), fmCx('tcxStudents', {})]);
  if (!je.ok) return toast('⚠️ ' + fmCxErr(je));
  const ex = je.exam, stu = (js.ok ? js.students : []).sort((a, b) => String(a.n).localeCompare(String(b.n), 'zh-Hant'));
  let pick = ex.assign === 'all' || !ex.assign ? [] : ex.assign.slice(), mode = ex.assign === 'all' || !ex.assign ? 'all' : 'some';
  const pages = (ex.pageIds || []).map(pid => ({ pid })), isP = ex.kind === 'pages';
  const draw = () => {
    modal(`<h2>⚙️ 編輯雲端考試卷</h2><div class="cxedit">
      <div class="exform"><label style="flex-basis:100%">卷名 <input id="ceT" value="${fmEsc(ex.title)}" style="width:100%"></label>
        <label>總分 <input id="ceTot" type="number" value="${ex.total || 0}" style="width:80px"></label>
        <label>狀態 <select id="ceSt"><option value="open" ${ex.status === 'open' ? 'selected' : ''}>🟢 開放作答</option><option value="closed" ${ex.status !== 'open' ? 'selected' : ''}>⏸ 關閉（學生看不到）</option></select></label></div>
      <h3>⏱ 線上考試設定</h3><div class="exform">
        <label>限時 <input id="ceLim" type="number" min="0" max="600" value="${ex.limit || 0}" style="width:70px"> 分鐘<small class="dim">（0＝不限時；時間到自動交卷）</small></label>
        <label>開放時間 <input id="ceS" type="datetime-local" value="${fmCxDT(ex.start)}"></label><label>截止時間 <input id="ceE" type="datetime-local" value="${fmCxDT(ex.end)}"></label>
        ${isP ? '' : `<label class="fmck"><input type="checkbox" id="ceSc" ${ex.showScore !== false ? 'checked' : ''}> 交卷後馬上顯示自動批改的分數</label>`}</div>
      <p class="mnote small">開放時間前學生看得到但不能開始；截止後不能再交卷（老師退回的訂正不受影響）。沒填就是不限制。</p>
      <h3>👥 指定對象</h3><div class="row wrap"><label class="fmck"><input type="radio" name="ceM" value="all" ${mode === 'all' ? 'checked' : ''}> 全部同學</label><label class="fmck"><input type="radio" name="ceM" value="some" ${mode === 'some' ? 'checked' : ''}> 指定同學</label>${mode === 'some' ? `<b id="ceCnt">已選 ${pick.length} 位</b>` : ''}</div>
      ${mode === 'some' ? `<div class="row wrap"><input id="ceQ" placeholder="🔍 搜尋暱稱" style="width:160px"><button class="btn xs" id="ceAll">全選</button><button class="btn xs" id="ceNone">全不選</button></div>
        <div class="cestu">${stu.map(s => `<label class="fmck" data-n="${fmEsc(s.n)}"><input type="checkbox" data-u="${fmEsc(s.u)}" ${pick.includes(s.u) ? 'checked' : ''}> ${fmEsc(s.n)}${s.g ? `<small class="dim">（${s.g}年級）</small>` : ''}</label>`).join('') || '<p class="dim">還沒有學生資料：學生要先在 GitHub 網站登入遊戲、上過排行榜才會出現。</p>'}</div>` : ''}
      ${isP ? `<h3>📄 卷面頁面</h3><div class="cxthumbs" id="cePg">${pages.map((p, i) => `<figure data-i="${i}"><img ${p.data ? `src="${p.data}"` : ''} data-pid="${fmEsc(p.pid || '')}"><figcaption>第 ${i + 1} 頁 <button class="btn xs" data-mv="-1" ${i ? '' : 'disabled'}>◀</button><button class="btn xs" data-mv="1" ${i < pages.length - 1 ? '' : 'disabled'}>▶</button><button class="btn xs" data-del="1">🗑</button></figcaption></figure>`).join('')}</div>
        <label class="btn sm">➕ 加頁（PDF／圖片）<input type="file" id="ceAdd" accept=".pdf,image/*" multiple hidden></label> <span id="ceMsg" class="mnote"></span>` : `<h3>📝 題目（${(ex.items || []).length} 題）</h3><div class="row wrap"><button class="btn sm" id="ceItems">✏️ 線上編輯題目</button><small class="dim">改完回來按「💾 儲存設定」才會寫上雲端；也能回「教師管理」改題庫卷再「☁️ 更新雲端版」</small></div>`}
      </div><div class="row"><button class="btn" id="ceBk">◀ 返回</button><span class="grow"></span><button class="btn main" id="ceSave">💾 儲存設定</button></div>`, 'wide fmm');
    const keep = () => { ex.title = $('#ceT').value.trim() || ex.title; ex.total = +$('#ceTot').value || 0; ex.status = $('#ceSt').value; ex.limit = +$('#ceLim').value || 0;
      ex.start = $('#ceS').value ? new Date($('#ceS').value).getTime() : 0; ex.end = $('#ceE').value ? new Date($('#ceE').value).getTime() : 0; if ($('#ceSc')) ex.showScore = $('#ceSc').checked; };
    document.querySelectorAll('[name=ceM]').forEach(r => r.onchange = () => { keep(); mode = r.value; draw(); });
    document.querySelectorAll('.cestu input').forEach(c => c.onchange = () => { const u = c.dataset.u; pick = c.checked ? [...new Set(pick.concat(u))] : pick.filter(x => x !== u); $('#ceCnt').textContent = `已選 ${pick.length} 位`; });
    if ($('#ceQ')) $('#ceQ').oninput = () => { const q = $('#ceQ').value.trim(); document.querySelectorAll('.cestu label').forEach(l => l.style.display = !q || l.dataset.n.includes(q) ? '' : 'none'); };
    if ($('#ceAll')) $('#ceAll').onclick = () => { document.querySelectorAll('.cestu label').forEach(l => { if (l.style.display !== 'none') { const c = l.querySelector('input'); c.checked = true; pick = [...new Set(pick.concat(c.dataset.u))]; } }); $('#ceCnt').textContent = `已選 ${pick.length} 位`; };
    if ($('#ceNone')) $('#ceNone').onclick = () => { document.querySelectorAll('.cestu input').forEach(c => c.checked = false); pick = []; $('#ceCnt').textContent = '已選 0 位'; };
    document.querySelectorAll('#cePg figure').forEach(fg => { const i = +fg.dataset.i, im = fg.querySelector('img');
      if (!im.getAttribute('src') && pages[i].pid) fmCxPage(ex, (ex.pageIds || []).indexOf(pages[i].pid), true).then(u => { pages[i].data = u; im.src = u; }).catch(() => {});
      fg.querySelectorAll('[data-mv]').forEach(b => b.onclick = () => { keep(); const j = i + +b.dataset.mv; [pages[i], pages[j]] = [pages[j], pages[i]]; draw(); });
      fg.querySelector('[data-del]').onclick = async () => { if (!await fmAsk(`刪除第 ${i + 1} 頁？`)) return; keep(); pages.splice(i, 1); draw(); }; });
    if ($('#ceAdd')) $('#ceAdd').onchange = async ev => { keep(); $('#ceMsg').textContent = '⏳ 轉換中…'; try { (await fmCxRender([...ev.target.files])).forEach(d => pages.push({ data: d, add: 1 })); draw(); } catch (er) { $('#ceMsg').textContent = '⚠️ ' + er.message; } };
    if ($('#ceItems')) $('#ceItems').onclick = () => { keep(); fmCxItemsEdit(ex, draw); };
    $('#ceBk').onclick = () => fmCxExams();
    $('#ceSave').onclick = async () => { keep(); if (mode === 'some' && !pick.length) return toast('請至少選一位同學，或改成「全部同學」');
      if (isP && !pages.length) return toast('卷面至少要有一頁');
      if (ex.start && ex.end && ex.end <= ex.start) return toast('截止時間要比開放時間晚');
      const b = $('#ceSave'); b.disabled = true;
      try {
        if (isP) for (let i = 0; i < pages.length; i++) if (pages[i].add) { b.textContent = `☁️ 上傳新頁 ${i + 1}…`; const r = await fmCx('tcxPagePut', { id: ex.id, n: (ex.pageIds || []).length, data: pages[i].data }); if (!r.ok) throw new Error(fmCxErr(r)); ex.pageIds = (ex.pageIds || []).concat(r.pid); pages[i] = { pid: r.pid, data: pages[i].data }; }
        b.textContent = '☁️ 儲存中…';
        const out = Object.assign({}, ex); delete out.assign; delete out.status; if (isP) { out.pageIds = pages.map(p => p.pid); out.pages = pages.length; }
        const r = await fmCx('tcxPut', { exam: out, open: ex.status === 'open', assign: mode === 'all' ? 'all' : pick }); if (!r.ok) throw new Error(fmCxErr(r));
        delete FM_CXE[ex.id]; sfx('ok'); toast('✅ 已儲存'); fmCxExams();
      } catch (er) { b.disabled = false; b.textContent = '💾 儲存設定'; toast('⚠️ ' + er.message); } };
  };
  draw();
}
/* 雲端題目型考卷：線上編輯題目（直接改 ex.items；回編輯設定按「💾 儲存設定」才寫上雲端） */
function fmCxItemsEdit(ex, back) {
  const items = ex.items || (ex.items = []);
  const tasks = Object.values(typeof BANK_BY === 'object' ? BANK_BY : {}).filter(b => !b.game);
  let act = null;
  const blank = () => ({ no: String(items.length + 1), type: 'num', text: '', options: [], answer: '', points: '', hand: false, ok: false });
  const optTxt = it => (it.options || []).map(o => o.t ? `${o.k}. ${o.t}` : o.k).join('\n');
  const row = (it, i, n) => `<div class="fmit ${it.ok ? 'ok' : ''} ${act === i ? 'act' : ''}" data-i="${i}"><div class="fmrow"><label class="fmck"><input type="checkbox" data-sel="${i}"> 選</label><label>題號 <input data-f="no" value="${fmEsc(it.no)}" style="width:56px"></label>
    <label>題型 <select data-f="type">${Object.entries(FM_TYPES).map(([k, t]) => `<option value="${k}" ${it.type === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <label>配分 <input data-f="points" type="number" step="0.5" value="${fmEsc(it.points)}" style="width:64px"> 分</label>${['num', 'text'].includes(it.type) ? `<label>作答格數 <input data-f="parts" type="number" min="1" max="9" value="${+it.parts || 1}" style="width:48px"> 格</label>` : ''}<span class="grow"></span>
    <button class="btn xs" data-mv="-1" ${i ? '' : 'disabled'}>▲</button><button class="btn xs" data-mv="1" ${i < n - 1 ? '' : 'disabled'}>▼</button><button class="btn xs" data-rm="1">✕</button></div>
    <label class="fmfull">題目 <textarea data-f="text" rows="${Math.min(8, Math.max(2, String(it.text || '').split('\n').length))}">${fmEsc(it.text)}</textarea></label>
    <div class="fmfull fmpic">題目附圖 ${it.img ? fmImg(it) : '<span class="dim small">（沒有圖。選取這題後按 Ctrl+V 可以直接貼上截圖）</span>'}
      <div class="row wrap"><button class="btn xs" data-pic="paste">📋 貼上截圖</button><button class="btn xs" data-pic="file">📁 選圖片</button>${it.img ? '<button class="btn xs" data-pic="del">🗑 移除圖片</button>' : ''}<input type="file" accept="image/*" hidden data-picf></div></div>
    <label class="fmfull">作答說明（不是題目內容，只顯示在線上作答，例如「這一格：第 2 格」）<input data-f="tip" value="${fmEsc(it.tip || '')}" style="width:100%"></label>
    ${it.type === 'choice' || it.type === 'multi' ? `<label class="fmfull">選項（一行一個，格式「A. 內容」；只有代號就只寫代號）<textarea data-f="opts" rows="${Math.max(2, (it.options || []).length)}">${fmEsc(optTxt(it))}</textarea></label>` : ''}
    <div class="fmrow"><label>標準答案 <input data-f="answer" value="${fmEsc(it.answer || '')}" placeholder="${it.type === 'multi' ? 'A,C' : it.type === 'choice' ? 'B' : it.type === 'manual' ? '（參考答案，可不填）' : it.parts > 1 ? '每格答案用「；」隔開，同一格多個答案用 | 隔開' : '多個可接受答案用 | 隔開'}"></label>
      ${it.type !== 'manual' ? `<label class="fmck"><input type="checkbox" data-f="hand" ${it.hand ? 'checked' : ''}> 需老師看過程／部分給分（改為人工批改）</label>` : ''}</div>
    <div class="fmrow"><label>對應概念 <input data-f="concept" value="${fmEsc(it.concept || '')}" placeholder="例：分數除法" style="width:120px"></label><label>錯題練習關卡 <input data-f="practice" list="fmTasks" value="${fmEsc(it.practice || '')}" placeholder="選擇關卡" style="width:150px"></label>
      <span class="grow"></span><label class="fmck fmokc"><input type="checkbox" data-f="ok" ${it.ok ? 'checked' : ''}> ✅ 已核對</label></div></div>`;
  const setPic = async (i, blob) => { const u = await fmPicUrl(blob); if (!u) return toast('這不是圖片'); items[i].img = u; items[i].ok = false; act = null; toast(`📸 已放進第 ${items[i].no || i + 1} 題`); draw(); };
  const addShots = async blobs => { let n = 0; for (const b of blobs) { const u = await fmPicUrl(b); if (!u) continue; const it = blank(); it.img = u; items.push(it); n++; } if (n) { act = null; toast(`📸 新增了 ${n} 題（請補上題號、配分、答案）`); draw(); } };
  const draw = () => {
    modal(`<h2>📝 線上編輯題目｜${fmEsc(fmTitle(ex))}</h2><p class="mnote small">共 ${items.length} 題・配分合計 ${items.reduce((s, it) => s + (+it.points || 0), 0)} 分。改完按「✅ 完成」回編輯設定，再按「💾 儲存設定」才會寫上雲端。</p>
      <div class="fmitems">${items.map(row).join('') || '<p class="dim">還沒有題目。</p>'}</div>
      <datalist id="fmTasks">${tasks.map(b => `<option value="${b.id}">${fmEsc((b.group || '') + ' ' + (b.title || ''))}</option>`).join('')}</datalist>
      <div class="row wrap"><button class="btn sm" id="ciAdd">➕ 新增一題</button><button class="btn sm" id="ciShot">📸 用截圖新增題目</button><input type="file" id="ciShotF" accept="image/*" multiple hidden><label class="fmck"><input type="checkbox" id="ciAll"> 全選</label><button class="btn sm" id="ciDelSel">🗑 刪除勾選</button><button class="btn sm" id="ciOkAll">☑ 全部標為已核對</button><span class="grow"></span><button class="btn main" id="ciDone">✅ 完成</button></div>`, 'wide fmm');
    if (FM_PASTE) document.removeEventListener('paste', FM_PASTE);
    FM_PASTE = ev => { if (!document.querySelector('.fmit')) { document.removeEventListener('paste', FM_PASTE); FM_PASTE = null; return; }
      const files = [...((ev.clipboardData && ev.clipboardData.items) || [])].filter(x => x.kind === 'file' && /^image\//.test(x.type)).map(x => x.getAsFile()).filter(Boolean);
      if (!files.length) return; ev.preventDefault();
      if (act != null && items[act]) setPic(act, files[0]); else addShots(files); };
    document.addEventListener('paste', FM_PASTE);
    document.querySelectorAll('.fmit').forEach(box => { const it = items[+box.dataset.i];
      box.querySelectorAll('[data-f]').forEach(el => el.onchange = () => { const f = el.dataset.f;
        if (f === 'opts') it.options = el.value.split('\n').map(s => s.trim()).filter(Boolean).map(s => { const m = s.match(/^[（(]?([^\s.．、:：)）]{1,6})[)）.．、:：]\s+(.*)$/) || s.match(/^[（(]?([A-Za-zＡ-Ｚ①-⑨])[)）.．、:：]\s*(.*)$/); return m ? { k: fmKey(m[1]), t: m[2] } : { k: fmKey(s), t: '' }; });
        else if (el.type === 'checkbox') it[f] = el.checked;
        else if (f === 'points') it.points = el.value === '' ? '' : +el.value;
        else if (f === 'parts') it.parts = +el.value > 1 ? +el.value : '';
        else it[f] = el.value;
        if (f !== 'ok' && f !== 'concept' && f !== 'practice' && f !== 'tip') it.ok = false;
        if (['type', 'opts', 'parts'].includes(f)) draw(); });
      box.addEventListener('pointerdown', () => { act = +box.dataset.i; document.querySelectorAll('.fmit.act').forEach(x => x.classList.remove('act')); box.classList.add('act'); });
      box.addEventListener('focusin', () => { act = +box.dataset.i; document.querySelectorAll('.fmit.act').forEach(x => x.classList.remove('act')); box.classList.add('act'); });
      const pf = box.querySelector('[data-picf]'); pf.onchange = ev => { if (ev.target.files[0]) setPic(+box.dataset.i, ev.target.files[0]); };
      box.querySelectorAll('[data-pic]').forEach(b => b.onclick = async () => { const t = b.dataset.pic, i = +box.dataset.i; act = i;
        if (t === 'file') return pf.click();
        if (t === 'del') { if (!await fmAsk('移除這題的附圖？')) return; delete it.img; it.ok = false; return draw(); }
        try { const L = await navigator.clipboard.read(); for (const c of L) { const ty = c.types.find(x => /^image\//.test(x)); if (ty) return setPic(i, await c.getType(ty)); } toast('剪貼簿裡沒有圖片，請先截圖'); }
        catch (er) { toast('請直接按 Ctrl＋V（Mac：Cmd＋V）貼上截圖'); } });
      box.querySelector('[data-rm]').onclick = async () => { if (!await fmAsk(`刪除第 ${it.no} 題？`)) return; items.splice(+box.dataset.i, 1); draw(); };
      box.querySelectorAll('[data-mv]').forEach(b => b.onclick = () => { const i = +box.dataset.i, j = i + +b.dataset.mv; [items[i], items[j]] = [items[j], items[i]]; draw(); });
    });
    $('#ciAll').onchange = ev => document.querySelectorAll('[data-sel]').forEach(c => c.checked = ev.target.checked);
    $('#ciDelSel').onclick = async () => { const pick = [...document.querySelectorAll('[data-sel]:checked')].map(c => +c.dataset.sel).sort((a, b) => b - a); if (!pick.length) return toast('先勾選要刪除的題目');
      if (!await fmAsk(`刪除勾選的 ${pick.length} 題？`)) return; pick.forEach(i => items.splice(i, 1)); act = null; draw(); };
    $('#ciOkAll').onclick = async () => { if (!await fmAsk(`把全部 ${items.length} 題標為已核對？`)) return; items.forEach(it => it.ok = true); draw(); };
    $('#ciAdd').onclick = () => { items.push(blank()); act = items.length - 1; draw(); };
    $('#ciShot').onclick = () => $('#ciShotF').click();
    $('#ciShotF').onchange = ev => addShots([...ev.target.files]);
    $('#ciDone').onclick = () => { const sum = items.reduce((s, it) => s + (+it.points || 0), 0); if (sum > 0) ex.total = sum; toast('題目已更新，記得按「💾 儲存設定」'); back(); };
  };
  draw();
}

/* ================= 特教生友善檢測卷（e.special）=================
   互動操作區放上面、答案欄放下面；題目語音朗讀；大字大按鈕；沒有倒數計時；工具只是操作用的教具，不會自動填答案。
   題目的 it.sp = { tool: 'cn' | 'place' | 'bills' | 'compare' | 'apples' | 'money', ... } */
const FM_SPS = {};   // 工具暫存狀態：換題再回來還在
const fmSpSt = (e, i, init) => FM_SPS[e.id + '|' + i] ||= init();
function fmSpSay(e, it) {
  let t = String(it.text || '').replace(/（　）/g, '空格');
  if (it.sp && it.sp.tool === 'cn') t = t.replace(/\d+/g, m => m.split('').join(' '));   // 數字逐字唸，不直接唸出答案
  if (it.type === 'choice') t += '。' + it.options.map(o => `選項${o.k}，${o.t}`).join('。');
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(`第${it.no}題。${t}`); u.lang = 'zh-TW'; u.rate = 0.85; speechSynthesis.speak(u); }
  catch (x) { toast('這台裝置不能朗讀'); }
}
/* 拖曳／點選放置：[data-drag] 可拖，也可「先點、再點目標」；[data-drop] 是目標 */
function fmSpDnd(root, st, onDrop, redraw) {
  root.querySelectorAll('[data-drag]').forEach(el => {
    el.classList.toggle('sel', st.sel === el.dataset.drag);
    el.addEventListener('pointerdown', ev => {
      ev.preventDefault(); const x0 = ev.clientX, y0 = ev.clientY; let g = null;
      const mv = e2 => { if (!g && Math.hypot(e2.clientX - x0, e2.clientY - y0) > 6) { g = el.cloneNode(true); g.classList.add('sp-ghost'); document.body.appendChild(g); }
        if (g) { g.style.left = e2.clientX + 'px'; g.style.top = e2.clientY + 'px'; } };
      const up = e2 => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
        if (g) { g.remove(); const t = document.elementFromPoint(e2.clientX, e2.clientY)?.closest('[data-drop]'); if (t && root.contains(t)) { st.sel = null; sfx('tap'); onDrop(el.dataset.drag, t.dataset.drop); } }
        else { st.sel = st.sel === el.dataset.drag ? null : el.dataset.drag; sfx('tap'); redraw(); } };
      document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    });
  });
  root.querySelectorAll('[data-drop]').forEach(t => t.addEventListener('click', () => { if (st.sel == null) return; const d = st.sel; st.sel = null; sfx('tap'); onDrop(d, t.dataset.drop); }));
}
const FM_SP_IMG = { 1000: 'assets/special/block-1000.svg', 100: 'assets/special/block-100.svg', 10: 'assets/special/block-10.svg', 1: 'assets/special/block-1.svg' };
const FM_SP_PL = { 1000: '千位', 100: '百位', 10: '十位', 1: '個位' };
const FM_SP_CN = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '千', '百', '十'];

function fmSpHtml(it) { const t = it.sp && it.sp.tool; return t && t !== 'money' ? `<div class="fmsp-tool fmsp-${t}" aria-label="操作區"></div>` : (t === 'money' ? '<p class="fmsp-hint">👆 點選錢幣來作答；點錯了可以再點一下取消。</p>' : ''); }

function fmSpMount(e, it, idx) {
  const root = document.querySelector('.fmsp-tool'); if (!root) return; const sp = it.sp;
  const draw = {
    cn: () => {
      const st = fmSpSt(e, idx, () => ({ a: '', c: '' }));
      const R = () => {
        const cells = [1000, 100, 10, 1].map((d, k) => `<span class="spcell"><i>${FM_SP_PL[d]}</i><b>${st.a.padStart(4, ' ')[k] === ' ' ? '' : st.a.padStart(4, ' ')[k]}</b></span>`).join('');
        root.innerHTML = `<div class="sp-sub">① 數字卡（最多 4 位）</div><div class="spcards">${Array.from({ length: 10 }, (_, n) => `<button class="spcard" data-a="${n}">${n}</button>`).join('')}</div><div class="spcells">${cells}</div>
          <div class="sp-sub">② 中文位值卡</div><div class="spcards cn">${FM_SP_CN.map(c => `<button class="spcard" data-c="${c}">${c}</button>`).join('')}</div><div class="sptray">${fmEsc(st.c) || '<span class="dim">點上面的卡片，排在這裡</span>'}</div>
          <div class="sprow"><button class="btn sm" data-x="ba">⌫ 數字倒退</button><button class="btn sm" data-x="bc">⌫ 中文倒退</button><button class="btn sm" data-x="clr">🔄 全部重來</button></div>`;
        root.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { if (st.a.length < 4) st.a += b.dataset.a; sfx('tap'); R(); });
        root.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { if (st.c.length < 8) st.c += b.dataset.c; sfx('tap'); R(); });
        root.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { const x = b.dataset.x; if (x === 'ba') st.a = st.a.slice(0, -1); else if (x === 'bc') st.c = st.c.slice(0, -1); else { st.a = ''; st.c = ''; } sfx('tap'); R(); });
      }; R();
    },
    place: () => {
      const st = fmSpSt(e, idx, () => ({ cnt: { 1000: 0, 100: 0, 10: 0, 1: 0 }, dig: { 1000: null, 100: null, 10: null, 1: null }, sel: null }));
      const R = () => {
        const D = [1000, 100, 10, 1];
        root.innerHTML = `<div class="sp-sub">把積木、數字卡拖到下面的位值板（也可以先點卡片，再點格子）</div>
          <div class="sppal">${D.map(d => `<div class="spblk" data-drag="b${d}"><img src="${FM_SP_IMG[d]}" alt="${d}">${d === 1000 ? '千塊' : d === 100 ? '百片' : d === 10 ? '十條' : '一粒'}</div>`).join('')}</div>
          <div class="sppal num">${Array.from({ length: 10 }, (_, n) => `<div class="spcard" data-drag="n${n}">${n}</div>`).join('')}</div>
          <div class="spboard">${D.map(d => `<div class="spcol" data-drop="b${d}"><h4>${FM_SP_PL[d]}</h4><div class="spbk">${Array.from({ length: st.cnt[d] }, (_, k) => `<img data-rm="${d}" src="${FM_SP_IMG[d]}" alt="" class="s${d}">`).join('')}</div>
            <div class="spdig" data-drop="d${d}">${st.dig[d] == null ? '<span class="dim">數字卡</span>' : `<b data-rmd="${d}">${st.dig[d]}</b>`}</div></div>`).join('')}</div>
          <div class="sprow"><button class="btn sm" data-x="clr">🔄 全部清空</button></div>`;
        fmSpDnd(root, st, (src, dst) => { const k = dst.slice(1), d = +k;
          if (src[0] === 'b' && dst[0] === 'b') { if (+src.slice(1) !== d) return toast('這個積木要放在對應的位值喔'); if (st.cnt[d] >= 15) return toast('放太多了'); st.cnt[d]++; }
          else if (src[0] === 'n' && dst[0] === 'd') st.dig[d] = +src.slice(1);
          else return toast(src[0] === 'b' ? '積木請放到上面的積木格' : '數字卡請放到下面的數字格');
          R(); }, R);
        root.querySelectorAll('[data-rm]').forEach(i => i.onclick = ev => { ev.stopPropagation(); st.cnt[i.dataset.rm]--; sfx('tap'); R(); });
        root.querySelectorAll('[data-rmd]').forEach(i => i.onclick = ev => { ev.stopPropagation(); st.dig[i.dataset.rmd] = null; sfx('tap'); R(); });
        root.querySelector('[data-x=clr]').onclick = () => { st.cnt = { 1000: 0, 100: 0, 10: 0, 1: 0 }; st.dig = { 1000: null, 100: null, 10: null, 1: null }; st.sel = null; R(); };
      }; R();
    },
    bills: () => {
      const D = [1000, 100, 10, 1].filter(d => sp.items[d]);
      const all = []; D.forEach(d => { for (let k = 0; k < sp.items[d]; k++) all.push(d); });
      const mixOrder = all.map((d, k) => [(k * 7 + 3) % all.length, k]).sort((x, y) => x[0] - y[0] || x[1] - y[1]).map(x => x[1]);   // 固定的打散順序
      const st = fmSpSt(e, idx, () => ({ sel: [], sorted: !sp.mixed }));
      const R = () => {
        const piece = k => `<button class="sppc d${all[k]} ${st.sel.includes(k) ? 'on' : ''}" data-k="${k}"><img src="${sp.img[all[k]]}" alt="${all[k]}元"></button>`;
        const cnt = D.map(d => { const n = st.sel.filter(k => all[k] === d).length; return n ? `${d}元×${n}` : ''; }).filter(Boolean).join('、') || '還沒選';
        root.innerHTML = `<div class="sp-sub">點一點錢，選起來的會有紅框；可以分類、數一數</div>
          ${st.sorted ? D.map(d => `<div class="sprowm"><span class="sprl">${d}元</span>${all.map((x, k) => x === d ? piece(k) : '').join('')}</div>`).join('') : `<div class="sprowm mix">${mixOrder.map(piece).join('')}</div>`}
          <div class="spsum">已選：${cnt}</div>
          <div class="sprow">${!st.sorted ? '<button class="btn sm main" data-x="sort">🗂 依面額分類</button>' : ''}<button class="btn sm" data-x="none">⭕ 取消全部選取</button>${sp.mixed ? '<button class="btn sm" data-x="reset">🔄 重新打散</button>' : ''}</div>`;
        root.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = +b.dataset.k; st.sel = st.sel.includes(k) ? st.sel.filter(x => x !== k) : st.sel.concat(k); sfx('tap'); R(); });
        root.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { const x = b.dataset.x; if (x === 'sort') st.sorted = true; else if (x === 'none') st.sel = []; else { st.sorted = false; st.sel = []; } sfx('tap'); R(); });
      }; R();
    },
    compare: () => {
      const st = fmSpSt(e, idx, () => ({ rows: sp.nums.map(() => ['', '', '', '']), hi: -1 }));
      const R = () => {
        root.innerHTML = `<div class="sp-sub">把每個數字填進位值板，再從「千位」開始一位一位比</div>
          <table class="spcmp"><thead><tr><th></th>${[1000, 100, 10, 1].map((d, k) => `<th class="${st.hi === k ? 'hi' : ''}">${FM_SP_PL[d]}</th>`).join('')}</tr></thead><tbody>${sp.nums.map((n, r) => `<tr><td class="lb">(${'ABC'[r]}) ${fmEsc(n)}</td>${st.rows[r].map((v, k) => `<td class="${st.hi === k ? 'hi' : ''}"><input inputmode="numeric" maxlength="1" data-r="${r}" data-c="${k}" value="${fmEsc(v)}" autocomplete="off"></td>`).join('')}</tr>`).join('')}</tbody></table>
          <div class="sprow"><span class="dim">看哪一位：</span>${[1000, 100, 10, 1].map((d, k) => `<button class="btn sm ${st.hi === k ? 'main' : ''}" data-hi="${k}">${FM_SP_PL[d]}</button>`).join('')}<button class="btn sm" data-hi="-1">取消</button></div>`;
        root.querySelectorAll('input').forEach(i => i.oninput = () => { st.rows[+i.dataset.r][+i.dataset.c] = i.value.replace(/\D/g, '').slice(0, 1); i.value = st.rows[+i.dataset.r][+i.dataset.c]; });
        root.querySelectorAll('[data-hi]').forEach(b => b.onclick = () => { st.hi = +b.dataset.hi; sfx('tap'); R(); });
      }; R();
    },
    apples: () => {
      const A = 'assets/special/';
      const st = fmSpSt(e, idx, () => ({ crate: 0, bag: 0, apple: 0, pile: sp.pile || 0 }));
      const R = () => {
        const pack = sp.mode === 'pack';
        root.innerHTML = `<div class="sp-sub">${pack ? '把蘋果裝進箱子、袋子裡' : '放上箱子、袋子和蘋果；點物件可以拿掉，也可以拆開、合起來'}</div>
          ${pack ? `<div class="sppile">🍎 還沒裝的蘋果：<b>${st.pile}</b> 顆</div>` : ''}
          <div class="sprow">${pack ? `<button class="btn sm main" data-x="pc">📦 裝 1 箱（1000 顆）</button><button class="btn sm main" data-x="pb">👜 裝 1 袋（100 顆）</button>` : `<button class="btn sm main" data-x="ac">＋ 1 箱</button><button class="btn sm main" data-x="ab">＋ 1 袋</button><button class="btn sm main" data-x="aa">＋ 1 顆</button>`}</div>
          <div class="spapl"><div class="spgrp"><h4>箱子 ${st.crate}</h4>${Array.from({ length: st.crate }, () => `<img data-o="crate" src="${A}apple-crate.svg" alt="箱">`).join('')}</div><div class="spgrp"><h4>袋子 ${st.bag}</h4>${Array.from({ length: st.bag }, () => `<img data-o="bag" src="${A}apple-bag.svg" alt="袋">`).join('')}</div>${pack ? '' : `<div class="spgrp"><h4>蘋果 ${st.apple}</h4>${Array.from({ length: st.apple }, () => `<img data-o="apple" src="${A}apple.svg" alt="蘋果">`).join('')}</div>`}</div>
          <div class="sprow">${pack ? '' : '<button class="btn sm" data-x="mb">🔁 10 袋合成 1 箱</button><button class="btn sm" data-x="ma">🔁 10 顆合成 1 袋</button>'}<button class="btn sm" data-x="sc">✂️ 1 箱拆成 10 袋</button>${pack ? '' : '<button class="btn sm" data-x="sb">✂️ 1 袋拆成 10 顆</button>'}<button class="btn sm" data-x="clr">🔄 重來</button></div>`;
        const go = x => { sfx('tap');
          if (x === 'pc') { if (st.pile < 1000) return toast('蘋果不夠裝一箱'); st.pile -= 1000; st.crate++; }
          else if (x === 'pb') { if (st.pile < 100) return toast('蘋果不夠裝一袋'); st.pile -= 100; st.bag++; }
          else if (x === 'ac') { if (st.crate >= 9) return toast('箱子夠多了'); st.crate++; }
          else if (x === 'ab') { if (st.bag >= 20) return toast('袋子夠多了'); st.bag++; }
          else if (x === 'aa') { if (st.apple >= 30) return toast('蘋果夠多了'); st.apple++; }
          else if (x === 'mb') { if (st.bag < 10) return toast('要有 10 袋才能合成'); st.bag -= 10; st.crate++; }
          else if (x === 'ma') { if (st.apple < 10) return toast('要有 10 顆才能合成'); st.apple -= 10; st.bag++; }
          else if (x === 'sc') { if (st.crate < 1) return toast('沒有箱子可以拆'); st.crate--; if (pack) st.pile += 1000; else st.bag += 10; }
          else if (x === 'sb') { if (st.bag < 1) return toast('沒有袋子可以拆'); st.bag--; st.apple += 10; }
          else { st.crate = 0; st.bag = 0; st.apple = 0; st.pile = sp.pile || 0; }
          R(); };
        root.querySelectorAll('[data-x]').forEach(b => b.onclick = () => go(b.dataset.x));
        root.querySelectorAll('[data-o]').forEach(i => i.onclick = () => { const o = i.dataset.o; sfx('tap'); if (pack) { if (o === 'crate') { st.crate--; st.pile += 1000; } else if (o === 'bag') { st.bag--; st.pile += 100; } } else st[o]--; R(); });
      }; R();
    }
  };
  (draw[sp.tool] || (() => { }))();
}
