const { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9333, URL = pathToFileURL(path.resolve(__dirname, '..', 'index.html')).href;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--allow-file-access-from-files', `--remote-debugging-port=${PORT}`, '--window-size=1400,1000', 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) { } await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  const rows = [];
  try {
    await send('Page.enable'); await send('Page.navigate', { url: URL }); await sleep(3500);
    await ev(`(function(){var n=document.getElementById('nick');if(n){try{ST.name=ST.name||'t';save();}catch(e){}closeModal();}})()`); await sleep(500);
    const levels = ['g6L1', 'g6L2', 'g6L3', 'g6L4', 'g6L5', 'g6L6', 'g6L7', 'g6L8', 'g6L9', 'g6L10'];
    for (const lid of levels) for (let rep = 0; rep < 3; rep++) {
      await ev(`(function(){ST.grade=6;gOpen(6,'${lid}');return 1})()`); await sleep(400);
      const out = await ev(`(async function(){var o=[];for(var i=0;i<CUR.qs.length;i++){CUR.i=i;showQ();await new Promise(function(r){setTimeout(r,15)});var c=document.getElementById('card');var m=c&&c.querySelector('.lvmis');var q=CUR.qs[i];o.push({lid:'${lid}',set:CUR.id,i:i,mx:MX.k||'',tb:TB.k||'',sug:TB.sug||'',qtool:q.tool?q.tool.t:'',mis:m?m.textContent.replace(/\\s+/g,' '):'',t:(q.text||'').replace(/<[^>]+>/g,' ').replace(/\\s+/g,' ').slice(0,50)});}return JSON.stringify(o)})()`);
      try { rows.push(...JSON.parse(out)); } catch (e) { console.log('parse fail', lid, String(out).slice(0, 120)); }
    }
  } catch (e) { console.log('ERR', e.message); }
  const resultsDir = path.join(__dirname, 'results'); fs.mkdirSync(resultsDir, { recursive: true });
  fs.writeFileSync(path.join(resultsDir, '_cdp2.json'), JSON.stringify(rows)); console.log('rows', rows.length);
  ws.close(); p.kill(); process.exit(0);
})();
