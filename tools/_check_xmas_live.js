/* 驗證：xmas2026 設為 live 後，直接開遊戲就是聖誕版＋圈圈裡的市集入口可點。需 node _srv.js */
const { spawn } = require('child_process'); const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe'; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--window-size=1100,760', '--remote-debugging-port=9378', '--user-data-dir=' + path.join(__dirname, 'results', '_t8' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9378/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m2, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m2, params: pr })); });
  const ev = async e => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result.result.value;
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' });
  await sleep(6000);
  await ev(`(function(){ST.avatar='fox';ST.name='t';ST.grade=4;ST.lbCode='X';ST.nameLocked=1;save();const ls=themeLS();ls.drafts={xmas2026:{id:'xmas2026',name:'舊草稿',ver:1,on:{look:1,quest:1},scope:{home:1},items:{'home.bg':{m:'hide'}},adds:[]}};themeLSset(ls);hud();closeModal();goHome();return 1})()`);
  await sleep(9000); // 等主題圖預載+套用
  const r = await ev(`(function(){
    const m=document.querySelector('[data-tadd="market1"]');const im=m&&(m.querySelector('img')||m);
    const lb=m&&m.querySelector('.taddlb');
    let toastText=''; if(m){m.click();}
    return 'mbx='+!!document.querySelector('.mbx')+' name='+(themeNow()&&themeNow().name)+' live='+(themeNow()&&themeNow().id)
      +' house='+((document.querySelector('[data-ts="vil-house"] image')||document.querySelector('[data-ts="vil-house"] img')||{}).getAttribute?.('href')||'')
      +' market='+(!!m)+' marketPe='+(m&&m.style.pointerEvents)+' label='+(lb&&lb.textContent);
  })()`);
  await sleep(800);
  const toast = await ev(`(document.getElementById('toast')||{}).textContent||'-'`);
  const marketPos = await ev(`(function(){const m=document.querySelector('[data-tadd="market1"]');return m?m.style.left+','+m.style.top:'-'})()`);
  const s = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(__dirname, 'results', '_xmas_live.png'), Buffer.from(s.result.data, 'base64'));
  console.log(r, '| toast=' + toast, '| pos=' + marketPos);
  ws.close(); p.kill(); process.exit(0);
})();
