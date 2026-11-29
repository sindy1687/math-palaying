const { spawn } = require('child_process');
const path = require('path'); const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--window-size=1280,800', '--remote-debugging-port=9422', '--user-data-dir=' + path.join(__dirname, 'results', '_fq' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9422/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; const errs = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; }
    if (d.method === 'Runtime.exceptionThrown') errs.push((d.params.exceptionDetails.exception || {}).description || d.params.exceptionDetails.text); };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Page.navigate', { url: 'http://localhost:8765/' }); await sleep(6000);
  // 1) 上次沒釣到（已結算未提示）→ 開釣魚池 → #fq 應為空、水獺泡泡有提示、無遮罩
  console.log(await ev(`(async()=>{const f=fishToday();f.lastOp={hit:0,shown:0};fishOpen();await new Promise(r=>setTimeout(r,700));
    const fq=document.getElementById('fq');const cs=getComputedStyle(fq);
    return 'miss-hint: fqEmpty='+(fq.innerHTML==='')+' fqDisplay='+cs.display+' say='+JSON.stringify(document.getElementById('fp-say').textContent)})()`));
  // 2) elementFromPoint：fp-main 中心不應被蓋住
  console.log(await ev(`(()=>{const m=document.querySelector('.fp-main');const r=m.getBoundingClientRect();
    const el=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
    return 'cover:'+(el?el.tagName+'.'+String(el.className).slice(0,40):'null')})()`));
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  if (shot.data) fs.writeFileSync(path.join(__dirname, 'results', '_fpond_fixed.png'), Buffer.from(shot.data, 'base64'));
  console.log('shot saved');
  if (errs.length) console.log('JSERR:', errs.slice(0, 5).join(' | ')); else console.log('no js errors');
  ws.close(); p.kill(); process.exit(0);
})();
