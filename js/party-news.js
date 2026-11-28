'use strict';

const PARTY_CATEGORIES = {
  site:['網站更新','🔧'],
  bank:['題庫更新','📗'],
  event:['活動','🎉']
};
let partyNewsCache = null;

function partyLoadNews() {
  return partyNewsCache ||= fetch('data/party-news.json', {cache:'no-cache'})
    .then(response => {
      if (!response.ok) throw new Error('news unavailable');
      return response.json();
    })
    .catch(() => new Promise((ok, bad) => { const s = document.createElement('script'); s.src = 'data/site-data.js'; s.onload = ok; s.onerror = () => bad(new Error('news unavailable')); document.head.appendChild(s); })
      .then(() => window.MF_PARTY_NEWS || []))
    .then(rows => rows.filter(note => note && typeof note.id === 'string' &&
      Object.hasOwn(PARTY_CATEGORIES,note.kind) && typeof note.title === 'string' && typeof note.body === 'string'))
    .catch(error => { partyNewsCache = null; throw error; });
}

async function openPartyNews(filter = 'all', selected = '') {
  modal('<header class="party-news-title"><h2>派對消息</h2><p>讀取消息中…</p></header>', 'wide party-news');
  const root = $('#mbox .party-news-title'), player = ST;
  let news;
  try { news = await partyLoadNews(); }
  catch { if (root?.isConnected) root.querySelector('p').textContent = '消息暫時無法載入，請稍後再開啟。'; return; }
  if (!root?.isConnected || !gModalOn() || player !== ST) return;
  const read = new Set(ST.partyRead || []);
  const note = news.find(item => item.id === selected);
  if (note && !read.has(selected)) {
    read.add(selected); ST.partyRead = [...read].slice(-120); save();
  }
  const names = [['all','全部'], ...Object.entries(PARTY_CATEGORIES).map(([key,[name]]) => [key,name])];
  const visible = note ? [note] : news.filter(item => filter === 'all' || item.kind === filter);
  const body = visible.map(item => {
    const [category,icon] = PARTY_CATEGORIES[item.kind];
    const time = item.date && /^\d{4}-\d{2}-\d{2}$/.test(item.date) ? `<time>${item.date}</time>` : '';
    return note ? `<article class="party-message open"><div class="party-meta">${icon} ${category}${time}</div><h3>${lbEsc(item.title)}</h3><p>${lbEsc(item.body)}</p>
      ${['login','exams','today'].includes(item.action) ? '<button type="button" class="btn sm main" id="partyGo">' + ({login:'前往遊戲入口',exams:'查看正式檢測',today:'查看今日任務'})[item.action] + '</button>' : ''}</article>`
      : `<button type="button" class="party-message" data-party-note="${lbEsc(item.id)}"><span class="party-meta">${icon} ${category}${time}${read.has(item.id) ? '' : '<b>未讀</b>'}</span><strong>${lbEsc(item.title)}</strong><span class="party-excerpt">${lbEsc(item.body)}</span></button>`;
  }).join('');
  modal(`<header class="party-news-title"><h2>派對消息</h2><p>未讀 ${news.filter(item => !read.has(item.id)).length} 則</p></header>
    ${note ? '<button type="button" class="btn sm" id="partyBack">← 回消息列表</button>'
      : `<nav class="tabs" aria-label="消息分類">${names.map(([key,name]) => `<button type="button" class="tab ${key === filter ? 'on' : ''}" data-party-filter="${key}" aria-pressed="${key === filter}">${name}</button>`).join('')}</nav>`}
    <div class="party-messages">${body || '<p>這個分類目前沒有消息。</p>'}</div>`, 'wide party-news');
  $('#mbox').querySelectorAll('[data-party-note]').forEach(button => button.onclick = () => openPartyNews(filter,button.dataset.partyNote));
  $('#mbox').querySelectorAll('[data-party-filter]').forEach(button => button.onclick = () => openPartyNews(button.dataset.partyFilter));
  if ($('#partyBack')) $('#partyBack').onclick = () => openPartyNews(filter);
  if ($('#partyGo')) $('#partyGo').onclick = () => {
    closeModal();
    ({login:openGameLogin,exams:() => loadMod('exam-formal').then(() => fmOpen('list')).catch(() => toast('目前無法載入檢測區。')),today:openToday})[note.action]();
  };
}
