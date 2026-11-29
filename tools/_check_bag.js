const { spawn } = require('child_process');
const path = require('path'); const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9398', '--window-size=960,1300', '--user-data-dir=' + path.join(__dirname, 'results', '_cb' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9398/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result.exceptionDetails ? 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text) : r.result.result.value; };
  const shot = async n => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(__dirname, 'results', n), Buffer.from(r.result.data, 'base64')); console.log('saved', n); };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4000);
  await ev(`(function(){const s=document.getElementById('splash');if(s)s.style.display='none';ST.avatar='bear';ST.name='小測';ST.grade=4;ST.lbCode='X';ST.nameLocked=1;ST.leaves=9999;
    const F=farmData();F.seeds.carrot=8;F.seeds.tomato=3;F.barn.carrot=5;F.tut=4;
    ST.items=ST.items||{};ST.items.dew=3;ST.items.sun=1;ST.items.rename=2;ST.items.fert=4;
    ST.owned=ST.owned||{};const fk=Object.keys(FURN);ST.owned[fk[0]]=1;ST.owned[fk[1]]=1;
    ST.house=ST.house||{};ST.house.pets={dog1:{home:1,love:12}};save();hud();return 1})()`);
  await sleep(500);
  // 桌機：6 格＋右側詳情
  console.log(await ev(`(function(){openBag();const g=getComputedStyle(document.getElementById('bagGrid')).gridTemplateColumns.split(' ').length;
    return 'cols='+g+' cells='+document.querySelectorAll('#bagGrid .bgc').length+' empty='+document.querySelectorAll('#bagGrid .bge').length+' cats='+document.querySelectorAll('.bagcat').length})()`));
  await sleep(300); await shot('_bag_all.png');
  // 點一格 → 綠框＋詳情
  console.log(await ev(`(function(){const c=[...document.querySelectorAll('#bagGrid .bgc:not(.bge)')].find(x=>x.querySelector('.bgq')&&x.querySelector('.bgq').textContent==='×8');if(!c)return 'no ×8 cell';c.click();
    const d=document.getElementById('bagDet');return 'on='+c.classList.contains('on')+' det='+d.querySelector('b').textContent+' act='+(d.querySelector('[data-bag]')||{}).textContent})()`));
  await sleep(300); await shot('_bag_sel.png');
  // 分類篩選：種子
  console.log(await ev(`(function(){document.querySelector('[data-bc="seed"]').click();
    return 'seedCells='+document.querySelectorAll('#bagGrid .bgc:not(.bge)').length})()`));
  console.log(await ev(`(function(){document.querySelector('[data-bc="misc"]').click();
    return 'miscCells='+document.querySelectorAll('#bagGrid .bgc:not(.bge)').length+' first='+((document.querySelector('#bagGrid .bgc')||{}).textContent||'')})()`));
  // 手機尺寸：4 格
  await send('Emulation.setDeviceMetricsOverride', { width: 420, height: 800, deviceScaleFactor: 2, mobile: true });
  console.log(await ev(`(function(){document.querySelector('[data-bc="all"]').click();const g=getComputedStyle(document.getElementById('bagGrid')).gridTemplateColumns.split(' ').length;
    const c=document.querySelector('#bagGrid .bgc');c.click();const bd=document.querySelector('.bagdet').getBoundingClientRect();const gg=document.querySelector('.baggrid').getBoundingClientRect();
    return 'mcols='+g+' detBelow='+(bd.top>=gg.bottom-2)})()`));
  await sleep(300); await shot('_bag_mobile.png');
  ws.close(); p.kill(); process.exit(0);
})();
