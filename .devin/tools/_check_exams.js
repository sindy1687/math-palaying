const { spawn } = require('child_process');
const { pathToFileURL } = require('url');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function run(url, extraFlags, PORT) {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, '--user-data-dir=' + path.join(__dirname, 'results', '_prof' + Date.now()), ...extraFlags, 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url }); await sleep(3500);
  const out = await ev(`(async function(){
    var r={proto:location.protocol};
    try{ r.indexFetch = await fetch('data/exam-index.json').then(x=>x.status).catch(e=>'FAIL '+e.message); }catch(e){ r.indexFetch='EXC '+e.message; }
    if (typeof loadMod==='function') { try{ await loadMod('exam-formal'); r.loaded=true; }catch(e){ r.loaded='FAIL '+e.message; } }
    if (typeof fmSiteLoad==='function') { await fmSiteLoad(); var E=await fmAll('exams'); r.exams=E.length; r.pub=E.filter(e=>e.status==='published'&&e.source!=='cloud').length; r.statuses={}; E.forEach(e=>r.statuses[e.status+'/'+(e.source||'')]=(r.statuses[e.status+'/'+(e.source||'')]||0)+1); }
    try { ST.name='測試'; ST.nameLocked=true; await fmOpen('list'); r.papersShown=document.querySelectorAll('#mbox .fmpaper').length; r.emptyMsg=!!document.querySelector('#mbox .exlist .dim'); } catch(e){ r.uiErr=e.message; }
    try { await loadMod('party-news'); var N=await partyLoadNews(); r.news=N.length; } catch(e){ r.news='FAIL '+e.message; }
    return JSON.stringify(r);
  })()`);
  console.log(url, '=>', out);
  ws.close(); p.kill();
}

(async () => {
  await run('http://localhost:8765/index.html', [], 9334);
  await run(pathToFileURL(path.resolve(__dirname, '..', 'index.html')).href, [], 9335);
  await run(pathToFileURL(path.resolve(__dirname, '..', 'index.html')).href, ['--allow-file-access-from-files'], 9336);
  process.exit(0);
})();
