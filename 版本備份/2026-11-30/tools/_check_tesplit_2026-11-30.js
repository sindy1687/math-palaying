/* 驗證：主題編輯器跟老師專區分開（遊戲 🎨 按鈕＋theme.html 獨立頁；老師專區沒有主題分頁）。需 node _srv.js */
const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--window-size=1280,860', '--remote-debugging-port=9376', '--user-data-dir=' + path.join(__dirname, 'results', '_t6' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9376/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}, errs = []; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } if (d.method === 'Runtime.exceptionThrown') errs.push(JSON.stringify(d.params.exceptionDetails).slice(0,600)); };
  const send = (m2, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m2, params: pr })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result.exceptionDetails ? 'EXC ' + ((r.result.exceptionDetails.exception || {}).description || '').slice(0, 200) : r.result.result.value; };
  const go = async (u, w = 4000) => { await send('Page.navigate', { url: 'http://localhost:8765/' + u }); await sleep(w); };
  const shot = async n => { const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(__dirname, 'results', n), Buffer.from(s.result.data, 'base64')); };
  await send('Page.enable'); await send('Runtime.enable');
  // 遊戲：非管理員看不到 🎨；登入管理員後出現；點了開主題編輯器
  await go('index.html');
  console.log('game  ', await ev(`(function(){const b=document.getElementById('themeBtn');const h0=b.classList.contains('hidden');
    TCH.set({tok:'x',acc:'a',name:'測',admin:1});const h1=b.classList.contains('hidden');closeModal();b.click();
    return 'btnHiddenNoLogin='+h0+' btnHiddenAdmin='+h1+' modalEditor='+!!document.querySelector('#mbox #teFrame')+' title='+document.querySelector('#mbox h2').textContent;})()`));
  await sleep(1500);
  console.log('tchTab', await ev(`(function(){TCH.call=async()=>({ok:true,total:0,rows:[]});tHome('list');return 'themeTabInTeacher='+!!document.getElementById('tTabT')+' tabs='+[...document.querySelectorAll('#mbox .tab')].map(x=>x.textContent).join('|')+' themeShortcut='+!!document.getElementById('tTheme')+' opens='+(document.getElementById('tTheme').click(),document.querySelector('#mbox h2').textContent)})()`));
  // 已登入管理員 → 重新整理遊戲，🎨 按鈕要直接出現（tadmin.js 比 main.js 晚載入）
  await go('index.html');
  console.log('reload', await ev(`'btnVisibleAfterReload='+!document.getElementById('themeBtn').classList.contains('hidden')`));
  // theme.html：沒登入 → 主題登入表單；管理員 → 頁面內直接是編輯器
  await go('theme.html'); await ev(`(TCH.set(null),1)`); await go('theme.html');
  console.log('page0 ', await ev(`'login='+!!document.getElementById('tAcc')+' title='+(document.querySelector('#mbox h2')||{}).textContent`));
  await ev(`(TCH.set({tok:'x',acc:'a',name:'測',admin:1}),1)`); await go('theme.html', 6000);
  console.log('page1 ', await ev(`'pageEditor='+!!document.querySelector('#tpmain #teFrame')+' modalOpen='+!document.getElementById('modal').classList.contains('hidden')+' slots='+document.querySelectorAll('[data-tsm]').length`));
  await shot('_theme_page.png');
  // 非管理員老師
  await ev(`(TCH.set({tok:'x',acc:'b',name:'王老師',admin:0}),1)`); await go('theme.html');
  console.log('page2 ', await ev(`'nonAdminMsg='+/只有/.test(document.getElementById('mbox').textContent)+' editor='+!!document.getElementById('teFrame')`));
  // teacher.html 照舊自動開老師專區
  await ev(`(TCH.set(null),1)`); await go('teacher.html');
  console.log('tpage ', await ev(`'teacherLogin='+!!document.getElementById('tAcc')+' title='+(document.querySelector('#mbox h2')||{}).textContent.trim()`));
  console.log('jserr=', errs.join(' ; ') || 'none');
  ws.close(); p.kill(); process.exit(0);
})();
