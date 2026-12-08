const { spawn } = require('child_process');
const path = require('path'); const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9395', '--window-size=960,1300', '--user-data-dir=' + path.join(__dirname, 'results', '_sb3' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9395/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true }); return r.result.exceptionDetails ? 'EXC' : r.result.result.value; };
  const shot = async n => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(__dirname, 'results', n), Buffer.from(r.result.data, 'base64')); console.log('saved', n); };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(6500);
  await ev(`(function(){const s=document.getElementById('splash');if(s)s.style.display='none';ST.avatar='bear';ST.name='小測';ST.grade=4;ST.lbCode='X';ST.nameLocked=1;const F=farmData();F.seeds.carrot=8;F.seeds.tomato=3;F.barn.pumpkin=4;F.tut=4;ST.items={dew:3,rename:2,fert:4,sun:1};ST.owned.ch_wood=1;ST.owned.mirror=1;save();openBag();return 1})()`);
  await sleep(2500); await shot('_bag3_all.png');
  console.log(await ev(`(function(){const c=document.querySelector('#bagGrid .bgc');const w=c.getBoundingClientRect().width;const cols=getComputedStyle(document.getElementById('bagGrid')).gridTemplateColumns.split(' ').length;const detHidden=document.getElementById('bagDet').hidden;c.click();const detShown=!document.getElementById('bagDet').hidden;return 'cellW='+Math.round(w)+' cols='+cols+' detHiddenBefore='+detHidden+' detShownAfter='+detShown})()`));
  await sleep(400); await shot('_bag3_sel.png');
  ws.close(); p.kill(); process.exit(0);
})();
