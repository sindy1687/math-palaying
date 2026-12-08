const { spawn } = require('child_process');
const path = require('path'); const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9386', '--window-size=900,1400', '--user-data-dir=' + path.join(__dirname, 'results', '_cv' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9386/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result.exceptionDetails ? 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text) : r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(5000);
  await ev(`(function(){const s=document.getElementById('splash');if(s)s.style.display='none';const l=document.getElementById('loading');if(l)l.style.display='none';ST.avatar='bear';ST.name='小測';ST.grade=4;ST.lbCode='X';ST.nameLocked=1;hud();closeModal();return 1})()`);
  // 1 非活動期間：居民在地圖上為一般造型
  console.log('平常:', await ev(`(function(){goHome();return 'res='+document.querySelectorAll('.mbx-layer .mbres').length+' xmas='+document.querySelectorAll('.mbx-layer .mbres img').length+' svg='+document.querySelectorAll('.mbx-layer .mbres svg').length})()`));
  // 2 預覽 1218：迎賓禮解鎖狐狸（沙箱）
  console.log('預覽領禮:', await ev(`(function(){mbPreviewEnter('1218');mballPage();document.getElementById('mbGift').click();return 'vill='+JSON.stringify(mbData().vill)+' lsHas='+(localStorage.getItem('mfSave')||'').includes('vill')})()`));
  // 3 三任務解鎖
  console.log('三任務:', await ev(`(function(){closeModal();mbTaskDone('lights');closeModal();mbTaskDone('candy');closeModal();mbTaskDone('time');closeModal();return 'vill='+JSON.stringify(mbData().vill)})()`));
  // 4 圖鑑聖誕系列（預覽中應顯示已解鎖）
  console.log('圖鑑:', await ev(`(function(){openBook('f');const c=[...document.querySelectorAll('.mbvc')];return 'cards='+c.length+' btns='+document.querySelectorAll('[data-vlook]').length+' locked='+c.filter(x=>x.classList.contains('lock')).length})()`));
  // 5 設為大地圖造型
  console.log('設造型:', await ev(`(function(){document.querySelector('[data-vlook="fox"]').click();return 'vlook='+JSON.stringify(mbData().vlook)})()`));
  // 6 退出預覽 → 沙箱還原（正式存檔無解鎖）
  console.log('退出:', await ev(`(function(){mbPreviewExit();goHome();const v=(ST.mball||{}).vill;return 'vill='+JSON.stringify(v)+' resImgs='+document.querySelectorAll('.mbx-layer .mbres img').length})()`));
  const r = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(__dirname, 'results', '_vill_normal.png'), Buffer.from(r.result.data, 'base64'));
  ws.close(); p.kill(); process.exit(0);
})();
