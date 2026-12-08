const { spawn } = require('child_process'); const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9399', '--window-size=430,930', '--user-data-dir=' + path.join(__dirname, 'results', '_hd' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9399/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + ((r.result.exceptionDetails.exception || {}).description || '').slice(0, 150); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4500);
  console.log('GIMG keys:', await ev(`Object.keys(GIMG).join(',')`));
  console.log('guide entry:', await ev(`JSON.stringify(GD_BY.hedgehog)`));
  console.log('poseHtml idle:', await ev(`gdPoseHtml(GD_BY.hedgehog,'idle').slice(0,60)`));
  console.log('poses ok:', await ev(`['idle','wave','talk','happy','think','rest','sad','party'].map(p=>p+'='+(GIMG.hedgehog[p]?'y':'NO')).join(',')`));
  console.log('gdCur board:', await ev(`(()=>{const g=gdCur({friend:'hedgehog',fname:'刺蝟老師'},'board');return g.img+'/'+g.svg+' img-src:'+(guideHtml(g).includes('data:image/webp')?'webp':'?')})()`));
  console.log('guide card:', await ev(`(()=>{openGuides();const b=[...document.querySelectorAll('.gdcard')].find(c=>c.innerHTML.includes('刺蝟'));return b?(/img/.test(b.innerHTML)?'img':'svg')+' '+b.innerHTML.slice(0,0):'none'})()`));
  ws.close(); p.kill(); process.exit(0);
})();
