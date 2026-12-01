'use strict';

/* 本班的班級雲端部署網址：加入／登入表單預設帶入（學生貼加入資訊時仍會覆蓋成正確網址） */
const CLASSROOM_URL = 'https://script.google.com/macros/s/AKfycbyJUhJG_hUe9efEOuk-jp3gcYIvy-Sn-BuZ344xhNr4AkWVQxrmC3qLF5t96ul0Iao50w/exec';
const CLASSROOM = {
  teacher: '',
  teacherUrl: '',
  teacherPlayer: '',
  queueOwner: '',
  queue: [],
  timeout: null,
  pulse: null,
  pending: null,
  config() {
    try { return JSON.parse(localStorage.getItem('mf-classroom-' + PL.cur) || '{}'); }
    catch { return {}; }
  },
  store(config) { localStorage.setItem('mf-classroom-' + PL.cur, JSON.stringify(config)); },
  teacherFor(url = this.config().url) {
    return this.teacherUrl === url && this.teacherPlayer === PL.cur ? this.teacher : '';
  },
  logout() { this.teacher = this.teacherUrl = this.teacherPlayer = ''; },
  owner(config) { return config.url + ':' + config.student; },
  valid(url) { return /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url); },
  async call(action, data = {}, config = this.config()) {
    if (!this.valid(config.url)) return { ok:false, error:'請設定班級雲端網址。' };
    const token = action.startsWith('teacher.') ? this.teacherFor(config.url) : config.student || '';
    if (action.startsWith('teacher.') && !token) return {ok:false,error:'請重新登入班級雲端。'};
    try {
      const response = await fetch(config.url, {
        method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'},
        body:JSON.stringify({ action, data, token }),
        signal:AbortSignal.timeout(18000)
      });
      if (!response.ok) return {ok:false,error:'班級雲端目前無法連線。'};
      const result = await response.json();
      return typeof result?.ok === 'boolean' ? result : {ok:false,error:'網址尚未部署班級服務。'};
    } catch { return {ok:false,error:'班級雲端未回應。資料會保留在本機。'}; }
  },
  activity(question, status, response = '') {
    const config = this.config();
    if (!config.student || !question) return;
    const owner = this.owner(config);
    if (owner !== this.queueOwner) { this.queue = []; this.queueOwner = owner; }
    const plain = value => String(value ?? '').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,400);
    this.queue.push({ id:crypto.randomUUID(), unit:plain(CUR?.A?.name || CUR?.id), position:(CUR?.i || 0) + 1,
      total:CUR?.qs?.length || 0, question:plain(question.text), status, response:plain(response), time:Date.now() });
    this.queue = this.queue.slice(-20);
    clearTimeout(this.timeout);
    this.timeout = setTimeout(() => this.sendActivity(config), status === 'working' ? 900 : 100);
  },
  async sendActivity(config = this.config()) {
    const owner = this.owner(config);
    if (!config.student || this.owner(this.config()) !== owner || this.queueOwner !== owner || !this.queue.length || this.pulse) return;
    const batch = this.queue.splice(0);
    this.pulse = this.call('activity',{ events:batch },config);
    const result = await this.pulse;
    this.pulse = null;
    if (this.owner(this.config()) !== owner || this.queueOwner !== owner) {
      if (this.queue.length) this.timeout = setTimeout(() => this.sendActivity(),300);
      return;
    }
    if (!result.ok) this.queue = [...batch,...this.queue].slice(-20);
    if (this.queue.length) this.timeout = setTimeout(() => this.sendActivity(config), result.ok ? 300 : 9000);
  },
  async sendable(e, r) {
    const originals = (await fmFiles(e)).filter(f => f.url && f.type === 'application/pdf').map(f => 'data/' + f.url);
    return {
      id:r.id, fix:r.classroom.fix || null, name:r.stu.name, cls:r.stu.cls,
      exam:{ id:e.id, title:fmTitle(e), unit:e.unit || '', vid:e.vid || '', items:e.items, original:originals },
      answers:r.answers, work:r.work || [], points:r.classroom.fix ? [] : r.pts
    };
  },
  async sendResult(e, r) {
    const config = this.config();
    if (!r.classroom || r.classroom.synced || !config.student || r.classroom.binding !== config.binding || r.classroom.url !== config.url) return;
    const result = await this.call('submission',await this.sendable(e,r),config);
    if (result.ok) {
      r.classroom.synced = true;
      await fmPut('results',r);
    } else if (result.conflict) {
      r.classroom.error = result.error;
      await fmPut('results',r);
    }
    return result;
  },
  async flush() {
    if (this.pending) return this.pending;
    if (!this.config().student) return;
    this.pending = (async () => {
      for (const r of await fmAll('results')) {
        if (!r.classroom || r.classroom.synced || r.classroom.error) continue;
        const exam = await fmGet('exams',r.examId);
        if (!exam) continue;
        const result = await this.sendResult(exam,r);
        if (result && !result.ok && !result.conflict) break;
      }
    })().finally(() => { this.pending = null; });
    return this.pending;
  }
};

function classroomSetup(teacher = false) {
  const config = CLASSROOM.config();
  let enrollment;
  modal(`<h2>${teacher ? '班級雲端登入' : '加入班級雲端'}</h2><div class="classroom-form">
    ${!teacher && config.student ? '<p class="clok">✅ 已加入班級，學習紀錄同步中。要換班級或重新連結才需要改下面的資料。</p>' : ''}
    ${teacher ? '' : '<label>貼上老師給的加入資訊<textarea id="clPaste" class="clpaste" rows="3" placeholder="把老師傳的整段訊息貼在這裡，會自動填好下面的網址和邀請碼"></textarea></label>'}
    <label>班級雲端網址 <input id="clUrl" type="url" value="${fmEsc(config.url || CLASSROOM_URL)}" placeholder="https://script.google.com/macros/s/…/exec"></label>
    <label>${teacher ? '班級教師密碼' : '老師給的邀請碼'} <input id="clCode" type="${teacher ? 'password' : 'text'}" autocomplete="off"></label>
    ${teacher ? '' : '<p class="small">加入後，老師可以看到你送出的檢測卷、平時練習進度和每次送出的答案；你也可以看到老師的評語和訂正通知。</p>'}
    <p id="clStatus" role="status"></p><div class="row wrap"><button class="btn main" id="clJoin">${teacher ? '登入' : '加入班級'}</button>
    ${!teacher && config.student ? '<button class="btn" id="clLeave">停止同步</button>' : ''}<button class="btn" id="clBack">返回</button></div></div>`, 'wide');
  { const paste = $('#clPaste'); if (paste) paste.oninput = () => {
    const t = paste.value, u = t.match(/https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec/i);
    if (u) $('#clUrl').value = u[0];
    const rest = u ? t.replace(u[0], ' ') : t, c = rest.match(/[0-9A-Fa-f]{12}/);
    if (c) $('#clCode').value = c[0].toUpperCase();
    if (u || c) $('#clStatus').textContent = '已幫你填好' + (u ? '網址' : '') + (u && c ? '和' : '') + (c ? '邀請碼' : '') + '，檢查一下再按「加入班級」。';
  }; }
  $('#clBack').onclick = () => fmOpen(teacher ? 'tch' : 'cloud');
  if ($('#clLeave')) $('#clLeave').onclick = () => {
    CLASSROOM.queue = [];
    CLASSROOM.store({ url:config.url }); fmOpen('cloud');
  };
  $('#clJoin').onclick = async () => {
    const url = $('#clUrl').value.trim(), code = $('#clCode').value.trim(), status = $('#clStatus'), button = $('#clJoin');
    if (!CLASSROOM.valid(url) || !code) { status.textContent = '請填寫完整的部署網址和' + (teacher ? '教師密碼。' : '邀請碼。'); return; }
    button.disabled = true; status.textContent = '正在連線…';
    const next = url === config.url ? { ...config } : { url };
    if (teacher) {
      CLASSROOM.teacher = code; CLASSROOM.teacherUrl = url; CLASSROOM.teacherPlayer = PL.cur;
    } else if (enrollment?.url !== url || enrollment?.code !== code) {
      enrollment = {url,code,student:crypto.randomUUID() + crypto.randomUUID()};
    }
    const result = await CLASSROOM.call(teacher ? 'teacher.verify' : 'join',
      teacher ? {} : { code,student:enrollment.student,name:ST.name,cls:fmStu().cls },next);
    if (!button.isConnected) return;
    if (!result.ok) { if (teacher) CLASSROOM.logout(); button.disabled = false; status.textContent = result.error; return; }
    if (!teacher) { CLASSROOM.queue = []; next.student = enrollment.student; next.binding = crypto.randomUUID(); }
    CLASSROOM.store(next);
    if (teacher) classroomTeacher();
    else { toast('已加入班級雲端'); fmOpen('cloud'); }
  };
}

function classroomStudentSection(box) {
  const config = CLASSROOM.config();
  box.innerHTML = `<div class="row wrap"><button class="btn sm" id="clSetup">${config.student ? '班級連線設定' : '加入班級雲端'}</button>
    ${config.student ? '<button class="btn sm" id="clUploadOld">上傳這台裝置的既有正式檢測</button>' : ''}</div><div id="clInbox"></div>`;
  box.querySelector('#clSetup').onclick = () => classroomSetup();
  if (!config.student) return;
  box.querySelector('#clUploadOld').onclick = async () => {
    const uid = fmStu().uid;
    const existing = (await fmAll('results')).filter(r => r.stu.uid === uid && r.src === 'online' && !r.cloud && !r.classroom);
    if (!existing.length) return toast('這台裝置沒有尚未加入班級的正式檢測。');
    if (!await fmAsk(`將這台裝置的 ${existing.length} 份正式檢測送給班級老師？`)) return;
    if (CLASSROOM.config().student !== config.student) return;
    for (const r of existing) {
      r.classroom = { binding:config.binding,url:config.url };
      await fmPut('results',r);
    }
    await CLASSROOM.flush();
    if (box.isConnected) classroomStudentSection(box);
  };
  CLASSROOM.flush().then(async () => {
    const result = await CLASSROOM.call('student.list');
    const queued = (await fmAll('results')).filter(r => r.classroom && r.classroom.binding === config.binding && !r.classroom.synced);
    const list = box.querySelector('#clInbox');
    if (!list?.isConnected) return;
    list.innerHTML = `${result.ok ? '' : `<p>${fmEsc(result.error)}</p>`}${queued.map(r => `<article class="excard"><b>${fmEsc(fmTitle(r.title))}</b><span>${fmEsc(r.classroom.error || '已存在這台裝置，等待上傳')}</span></article>`).join('')}`
      + (result.submissions || []).map(s => `<article class="excard"><b>${fmEsc(fmTitle(s.title))}</b><span>${s.status === 'returned' ? '請訂正' : s.status === 'done' ? '已批改' : '待老師查看'}${s.score != null ? '・' + s.score + ' 分' : ''}</span>
      <button class="btn sm" data-cl-work="${fmEsc(s.id)}">${s.status === 'returned' ? '去訂正' : '看考卷'}</button></article>`).join('');
    list.querySelectorAll('[data-cl-work]').forEach(b => b.onclick = () => classroomStudentOpen(b.dataset.clWork));
  });
}

function classroomTeacher(tab = 'submissions') {
  if (!CLASSROOM.teacherFor()) return classroomSetup(true);
  modal(`<h2>班級雲端</h2><div class="tabs">
    <button class="tab ${tab === 'submissions' ? 'on' : ''}" id="clSubs">檢測卷與訂正</button>
    <button class="tab ${tab === 'activity' ? 'on' : ''}" id="clLive">平時練習</button>
    <button class="tab ${tab === 'pupils' ? 'on' : ''}" id="clPupils">學生名單</button>
    <button class="tab" id="clInvite">建立學生邀請碼</button></div>
    <p id="clTeacherStatus" role="status">正在讀取…</p><div class="exlist" id="clTeacherPanel"></div>
    <div class="row wrap"><button class="btn sm" id="clRefresh">重新整理</button><button class="btn sm" id="clBack">回教師管理</button><button class="btn sm" id="clLogout">登出班級</button></div>`, 'wide fmm');
  const panel = $('#clTeacherPanel'), status = $('#clTeacherStatus');
  $('#clSubs').onclick = () => classroomTeacher('submissions');
  $('#clLive').onclick = () => classroomTeacher('activity');
  $('#clPupils').onclick = () => classroomTeacher('pupils');
  $('#clBack').onclick = () => fmOpen('tch');
  $('#clLogout').onclick = () => { CLASSROOM.logout(); fmOpen('tch'); };
  $('#clInvite').onclick = async () => {
    const result = await CLASSROOM.call('teacher.invite');
    if (!status.isConnected) return;
    status.dataset.invite = 'true';
    if (!result.ok) { status.textContent = result.error; return; }
    const share = `🏫 動物派對・班級雲端 加入資訊\n班級雲端網址：${CLASSROOM.config().url}\n邀請碼：${result.code}\n（每個邀請碼限一位學生使用，7 天內有效。在遊戲的「班級雲端」貼上這整段就能加入）`;
    status.innerHTML = `<div class="clinvite"><b>新邀請碼：<span class="clcode">${fmEsc(result.code)}</span></b>
      <textarea class="hcode" id="clInvTxt" readonly rows="5">${fmEsc(share)}</textarea>
      <div class="row wrap"><button class="btn sm main" id="clInvCopy">📋 複製加入資訊</button></div>
      <p class="small dim">把這段訊息傳給學生（LINE、訊息、公布欄都可以）；學生整段貼上就會自動填好網址和邀請碼。</p></div>`;
    $('#clInvCopy').onclick = () => { const t = $('#clInvTxt'); t.select(); try { navigator.clipboard.writeText(t.value); } catch (e) { document.execCommand('copy'); } toast('加入資訊複製好了！'); };
  };
  let requesting = false;
  const refresh = async () => {
    if (requesting) return;
    requesting = true;
    const result = await CLASSROOM.call(tab === 'activity' ? 'teacher.activity' : tab === 'pupils' ? 'teacher.pupils' : 'teacher.list');
    requesting = false;
    if (!panel.isConnected) return;
    if (!result.ok) { status.textContent = result.error; return; }
    if (!status.dataset.invite) status.textContent = tab === 'activity' ? '最近更新 ' + new Date().toLocaleTimeString('zh-TW') : '';
    if (tab === 'pupils') {
      const rows = (result.pupils || []).map(p => `<article class="excard cl-pupil"><div><label><input type="checkbox" class="clpk" value="${fmEsc(p.key)}"> <b>${fmEsc(p.name)}</b> ${fmEsc(p.cls)}</label></div>
        <span>練習紀錄 ${p.events} 筆・考卷 ${p.submissions} 份</span><button class="btn sm" data-clrn="${fmEsc(p.key)}" data-nm="${fmEsc(p.name)}">✏️ 改名</button></article>`).join('');
      panel.innerHTML = `<div class="row wrap"><label><input type="checkbox" id="clpAll"> 全選</label><button class="btn sm" id="clpDel" disabled>🗑 刪除勾選的學生</button><span class="dim small">刪除會同時清掉該生的考卷與練習紀錄，不能復原。</span></div>` + (rows || '<p>還沒有學生加入。</p>');
      const picked = () => Array.from(panel.querySelectorAll('.clpk:checked')).map(c => c.value);
      const sync = () => { const all = panel.querySelectorAll('.clpk'), on = panel.querySelectorAll('.clpk:checked');
        const box = panel.querySelector('#clpAll'); if (box) box.checked = all.length > 0 && on.length === all.length;
        const del = panel.querySelector('#clpDel'); if (del) del.disabled = !on.length; };
      panel.querySelector('#clpAll').onclick = e => { panel.querySelectorAll('.clpk').forEach(c => c.checked = e.target.checked); sync(); };
      panel.querySelectorAll('.clpk').forEach(c => c.onchange = sync);
      panel.querySelectorAll('[data-clrn]').forEach(b => b.onclick = () => {
        const key = b.dataset.clrn;
        modal(`<h2>✏️ 修改學生名稱</h2><div class="lgform"><div class="lgfld"><span>學生姓名</span><input id="clrnName" value="${fmEsc(b.dataset.nm)}" maxlength="12"></div></div>
          <div class="mnote center" id="clrnMsg"></div><div class="row center"><button class="btn main" id="clrnGo">儲存</button><button class="btn" id="clrnX">取消</button></div>`);
        $('#clrnX').onclick = () => classroomTeacher('pupils');
        $('#clrnGo').onclick = async () => {
          const name = $('#clrnName').value.trim(); if (!name) { $('#clrnMsg').textContent = '請填名稱。'; return; }
          const r = await CLASSROOM.call('teacher.pupil.rename', { key, name });
          if (r.ok) { toast('已修改名稱'); classroomTeacher('pupils'); } else $('#clrnMsg').textContent = r.error;
        };
      });
      panel.querySelector('#clpDel').onclick = async () => {
        const keys = picked(); if (!keys.length) return;
        const names = Array.from(panel.querySelectorAll('.clpk:checked')).map(c => c.closest('article').querySelector('b').textContent);
        if (!await fmAsk(`確定刪除 ${keys.length} 位學生？\n${names.join('、')}\n他們的考卷與練習紀錄會一起刪除，不能復原。`, '刪除')) return;
        status.textContent = '刪除中…';
        const r = await CLASSROOM.call('teacher.pupil.delete', { keys });
        if (!r.ok) { status.textContent = r.error; return; }
        toast(`已刪除 ${r.removed.length} 位學生`); classroomTeacher('pupils');
      };
      return;
    }
    if (tab === 'activity') {
      const states = {working:'作答中', correct:'答對', incorrect:'答錯'};
      panel.innerHTML = (result.pupils || []).map(p => {
        const agg = {}; let ok = 0, ng = 0;
        (p.events || []).forEach(event => { const u = event.unit || '其他', a = agg[u] = agg[u] || { ok:0, ng:0 };
          if (event.status === 'correct') { a.ok++; ok++; } else if (event.status === 'incorrect') { a.ng++; ng++; } });
        const weak = Object.entries(agg).filter(([, a]) => a.ng >= 2 || (a.ng > 0 && a.ng >= a.ok)).sort((x, y) => y[1].ng - x[1].ng);
        const last = p.events[p.events.length - 1];
        return `<article class="excard cl-pupil"><div><b>${fmEsc(p.name)}</b> ${fmEsc(p.cls)}${last ? ` <small class="dim">${new Date(last.time).toLocaleString('zh-TW', { month:'numeric', day:'numeric', hour:'2-digit', minute:'2-digit' })}</small>` : ''}</div>
        ${p.events.length ? `<p class="clsum">最近 ${p.events.length} 筆・✅ ${ok}・❌ ${ng}</p>${weak.length ? `<p class="clweak">⚠️ 需要加強：${weak.slice(0, 4).map(([u, a]) => `${fmEsc(u)}（錯 ${a.ng} 次）`).join('、')}</p>` : ''}` + p.events.slice().reverse().slice(0,6).map(event => `<p><time>${new Date(event.time).toLocaleTimeString('zh-TW')}</time>・${states[event.status] || ''}・${fmEsc(event.unit)} ${event.position}/${event.total}<br>${fmMath(event.question)}${event.response ? '｜作答 ' + fmMath(event.response) : ''}</p>`).join('') : '<p>尚未送出練習活動。</p>'}</article>`;
      }).join('') || '<p>還沒有學生加入。</p>';
    } else {
      panel.innerHTML = (result.submissions || []).map(s => `<article class="excard"><b>${fmEsc(s.name)} ${fmEsc(s.cls)}・${fmEsc(fmTitle(s.title))}</b>
        <span>${({submitted:'待批改',returned:'已退回',done:'已完成',resubmitted:'已交訂正'})[s.status]}${s.score != null ? '・老師評分 ' + s.score + '／' + s.total : s.previewScore != null ? '・裝置暫計 ' + s.previewScore + '／' + s.total : ''}</span>
        <button class="btn sm" data-cl-review="${fmEsc(s.id)}">看考卷</button></article>`).join('') || '<p>還沒有收到檢測卷。</p>';
      panel.querySelectorAll('[data-cl-review]').forEach(b => b.onclick = () => classroomTeacherOpen(b.dataset.clReview));
    }
  };
  $('#clRefresh').onclick = refresh;
  refresh();
  const poll = setInterval(() => {
    if (!panel.isConnected || !gModalOn()) { clearInterval(poll); return; }
    if (!document.hidden && tab === 'activity') refresh();
  }, 5000);
}

async function classroomTeacherOpen(id) {
  const result = await CLASSROOM.call('teacher.record',{ id });
  if (!result.ok) return toast(result.error);
  const { exam, rounds, reviews, name, cls, status } = result.record;
  closeModal();
  fmCxReviewItems(exam, { id,name,cls,status,rounds,reviews }, async (review, disposition) => {
    const saved = await CLASSROOM.call('teacher.review',{ id, revision:rounds.length, review, disposition });
    if (saved.ok) { goHome(); classroomTeacher(); }
    return saved;
  }, () => { goHome(); classroomTeacher(); });
}

async function classroomStudentOpen(id) {
  const result = await CLASSROOM.call('student.record',{ id });
  if (!result.ok) return toast(result.error);
  const { exam, rounds, reviews, status, score } = result.record;
  const last = rounds.at(-1), review = reviews.at(-1);
  if (status !== 'returned') {
    closeModal();
    return fmCxViewItems(exam,{ title:exam.title, status, score, total:fmTotal(exam), rounds,reviews });
  }
  if (fmCur.get() && !await fmAsk('有一份試卷還沒交卷，要切換到訂正嗎？')) return;
  const copy = { ...exam, id:'CL-' + id, cfg:{ ...FM_CFG0, showScore:false }, files:[], source:'cloud', status:'published' };
  await fmPut('exams',copy);
  const todo = review.pts.findIndex((p,i) => p < exam.items[i].points);
  fmCur.set({ examId:copy.id,title:fmTitle(copy),vid:copy.vid,idx:Math.max(0,todo),
    ans:last.answers,work:last.work,t0:Date.now(),cls:fmStu().cls,
    classroomFix:{ id, revision:rounds.length },classroomBinding:CLASSROOM.config().binding,review });
  closeModal(); fmRun();
}

window.addEventListener('online', () => {
  if (!CLASSROOM.config().student) return;
  CLASSROOM.sendActivity();
  loadMod('exam-formal').then(() => CLASSROOM.flush()).catch(() => {});
});
