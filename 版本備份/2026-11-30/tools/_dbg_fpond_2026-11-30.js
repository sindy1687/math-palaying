const { spawn } = require('child_process');
const path = require('path'); const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--window-size=1280,800', '--remote-debugging-port=9421', '--user-data-dir=' + path.join(__dirname, 'results', '_fpd' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9421/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; const errs = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; }
    if (d.method === 'Runtime.exceptionThrown') errs.push((d.params.exceptionDetails.exception || {}).description || d.params.exceptionDetails.text); };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Page.navigate', { url: 'http://localhost:8765/' }); await sleep(4500);
  console.log(await ev(`(async()=>{fishOpen();await new Promise(r=>setTimeout(r,800));
    const m=document.querySelector('.fp-main');const r=m.getBoundingClientRect();
    const cx=r.left+r.width/2, cy=r.top+r.height/2;
    const el=document.elementFromPoint(cx,cy);
    const chain=[];let e=el;while(e&&chain.length<6){chain.push(e.tagName+'.'+(e.className&&e.className.baseVal!==undefined?e.className.baseVal:e.className));e=e.parentElement}
    const cs=getComputedStyle(m);
    return 'cover:'+chain.join(' < ')+' | fp-main filter='+cs.filter+' opacity='+cs.opacity+' | rects='+JSON.stringify({x:cx,y:cy})})()`));
  // 找所有帶 filter/backdrop-filter 或半透明大蓋層的元素
  console.log(await ev(`(()=>{const out=[];document.querySelectorAll('.fp-modal *').forEach(e=>{const s=getComputedStyle(e);
    if(s.filter!=='none'||s.backdropFilter!=='none')out.push(e.tagName+'.'+e.className+' f='+s.filter+' bf='+s.backdropFilter);});
    return out.join(' | ')||'none'})()`));
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(__dirname, 'results', '_fpond.png'), Buffer.from(shot.data, 'base64'));
  console.log('shot saved');
  if (errs.length) console.log('JSERR:', errs.slice(0, 6).join(' | '));
  ws.close(); p.kill(); process.exit(0);
})();
