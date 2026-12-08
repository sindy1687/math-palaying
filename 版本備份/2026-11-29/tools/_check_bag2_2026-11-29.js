const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9397', '--window-size=420,800', '--user-data-dir=' + path.join(__dirname, 'results', '_cb2' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9397/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true }); return r.result.exceptionDetails ? 'EXC' : r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4000);
  await ev(`(function(){const s=document.getElementById('splash');if(s)s.style.display='none';ST.avatar='bear';ST.name='小測';ST.grade=4;ST.lbCode='X';ST.nameLocked=1;const F=farmData();F.seeds.carrot=8;F.tut=4;ST.items={dew:3,rename:2,fert:4};save();openBag();return 1})()`);
  await sleep(400);
  console.log(await ev(`(function(){const g=document.getElementById('bagGrid');const cols=getComputedStyle(g).gridTemplateColumns.split(' ').length;
    const items=[...g.querySelectorAll('.bgc:not(.bge)')];const noImg=items.filter(x=>!x.querySelector('.bgic img,.bgic svg,.bgic .itic')||((x.querySelector('img')||{}).naturalWidth===0&&x.querySelector('img')));
    return 'cols='+cols+' items='+items.length+' bge='+g.querySelectorAll('.bge').length+' total='+g.children.length+' imgless='+noImg.length})()`));
  ws.close(); p.kill(); process.exit(0);
})();
