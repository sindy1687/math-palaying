const { spawn } = require('child_process');
const path = require('path'); const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9391', '--window-size=900,1400', '--user-data-dir=' + path.join(__dirname, 'results', '_cm' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9391/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result.exceptionDetails ? 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text) : r.result.result.value; };
  const shot = async n => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(__dirname, 'results', n), Buffer.from(r.result.data, 'base64')); console.log('saved', n); };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(5000);
  await ev(`(function(){const s=document.getElementById('splash');if(s)s.style.display='none';const l=document.getElementById('loading');if(l)l.style.display='none';ST.avatar='bear';ST.name='小測';ST.grade=4;ST.lbCode='X';ST.nameLocked=1;hud();closeModal();mbPreviewEnter('1218');return 1})()`);
  await sleep(600);
  // 村莊：只有狐狸＋市集入口
  console.log('村莊:', await ev(`'res='+[...document.querySelectorAll('.mbx-layer .mbres')].map(b=>b.dataset.mbres)+' arch='+(!!document.getElementById('mbToMarket'))`));
  // 點拱門 → 市集
  console.log('進市集:', await ev(`(function(){document.getElementById('mbToMarket').click();return 'scr='+SCREEN+' res='+[...document.querySelectorAll('.mbscene .mbres')].map(b=>b.dataset.mbres)+' bridge='+(!!document.querySelector('[data-go="plaza"]'))})()`));
  await sleep(400); await shot('_maps_market.png');
  // 未解鎖點小橋 → 預覽模式應直接進廣場
  console.log('去廣場:', await ev(`(function(){document.querySelector('[data-go="plaza"]').click();return 'scr='+SCREEN+' res='+[...document.querySelectorAll('.mbscene .mbres')].map(b=>b.dataset.mbres)})()`));
  await sleep(400); await shot('_maps_plaza.png');
  // 完成 time 任務 → 廣場亮燈＋跳舞
  console.log('亮燈:', await ev(`(function(){mbData().tasks={time:1};mbSceneGo('plaza');return 'dancers='+document.querySelectorAll('.mbsc-dancer').length+' tw='+document.querySelectorAll('.mbsc-tw i').length})()`));
  await sleep(400); await shot('_maps_lit.png');
  // 返回村莊
  console.log('回村:', await ev(`(function(){document.getElementById('mbBack').click();return 'scr='+SCREEN})()`));
  // 非預覽關門測試（活動結束）
  console.log('關閉:', await ev(`(function(){mbPreviewExit();return 'market='+(()=>{try{mbSceneGo('market');return SCREEN}catch(e){return 'err'}})()+' scr='+SCREEN})()`));
  ws.close(); p.kill(); process.exit(0);
})();
