/* 除錯 sticker.html 裁切流程：手動跑一遍 fox_walk */
const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const PORT = 9711;
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=' + PORT, '--user-data-dir=' + path.join(__dirname, 'results', '_dbgcut' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable');
  await send('Page.navigate', { url: 'http://localhost:8765/tools/linecut/sticker.html' });
  await sleep(2500);
  const b64 = fs.readFileSync(path.join(__dirname, '_xqan', 'fox_walk.png')).toString('base64');
  const r = await ev(`(async()=>{
    const $=s=>document.getElementById(s);
    loadImageFromURL('data:image/png;base64,${b64}');
    await new Promise(r=>{const t=setInterval(()=>{if(state.img){clearInterval(t);r()}},80)});
    $('outW').value=256;$('outH').value=341;$('margin').value=0;
    $('tolerance').value=15;$('optRemoveBg').checked=true;$('optTrim').checked=false;
    $('cols').value=4;$('rows').value=1;$('cellW').value=256;$('cellH').value=341;
    $('offX').value=0;$('offY').value=0;$('gapX').value=0;$('gapY').value=0;
    state.detected=null;state.results.length=0;
    const g=getGrid(); const rects=cellRects(g);
    const opt=getOptions();
    const probe=rects.map(r=>{const out=processRegion(r.x,r.y,r.w,r.h,opt,true);return out?1:0});
    $('gridCropBtn').click();
    return JSON.stringify({rects,opt:{outW:opt.outW,outH:opt.outH,margin:opt.margin,tol:opt.tol,removeBg:opt.removeBg,trim:opt.trim},probe,results:state.results.length,detected:state.detected&&state.detected.length});
  })()`);
  console.log(r);
  ws.close(); p.kill(); process.exit(0);
})();
