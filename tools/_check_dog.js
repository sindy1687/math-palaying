const { spawn } = require('child_process'); const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9401', '--window-size=430,930', '--user-data-dir=' + path.join(__dirname, 'results', '_dc' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9401/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + ((r.result.exceptionDetails.exception || {}).description || '').slice(0, 150); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4500);
  console.log('poses:', await ev(`['idle','wave','talk','happy','think','rest','sad','lie'].map(p=>p+'='+(GIMG.dog[p]?'y':'NO')).join(',')`));
  console.log('guide:', await ev(`JSON.stringify(GD_BY.dog)+' owned='+gdOwned('dog')`));
  console.log('card:', await ev(`(()=>{openGuides();const c=[...document.querySelectorAll('.gdcard')].find(c=>c.innerHTML.includes('狗狗'));return c?(/data:image\/webp/.test(c.innerHTML)?'webp img':'no-img'):'none'})()`));
  console.log('pick+anim:', await ev(`(()=>{gdState().all='dog';CUR=CUR||{};CUR.gd=guideFor('x');return CUR.gd.name+'/'+(guideHtml(CUR.gd).includes('webp')?'webp':'?')+'/'+gdPoseHtml(CUR.gd,'wave').slice(0,26)})()`));
  ws.close(); p.kill(); process.exit(0);
})();
