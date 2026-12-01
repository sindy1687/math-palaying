/* 截主題預覽首頁：?tpv=xmas2026。需先開 node _srv.js */
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9371', '--user-data-dir=' + path.join(__dirname, 'results', '_tpvprof' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9371/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 900, height: 620, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:8765/index.html?tpv=xmas2026' }); await sleep(3500);
  console.log(await ev(`(async function(){
    ST.avatar='fox';ST.name='t';ST.grade=4;ST.lbCode='K7QM-3XPA';ST.nameLocked=1;hud();goHome();
    await new Promise(r=>setTimeout(r,2500));
    const q=s=>document.querySelector(s);
    const svg=q('.village-glade-map'), r=svg&&svg.getBoundingClientRect();
    return 'svg='+(!!svg)+' rect='+(r?r.width+'x'+r.height+'@'+r.top:'none')+' | vis='+(svg?getComputedStyle(svg).display:'-')
      +' | scr='+SCREEN+' | mbx='+!!q('.village-glade.mbx')
      +' | bgEl='+!!q('[data-ts="home.bg"]')+' | bgHref='+(q('image[data-ts="home.bg"]')?q('image[data-ts="home.bg"]').getAttribute('href'):'-')
      +' | imgs='+[...document.querySelectorAll('.village-glade image')].filter(i=>{const b=i.getBBox?1:0;return 1}).length
      +' | errs='+(window.__err||'none');
  })()`));
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(__dirname, 'results', '_tpv_home.png'), Buffer.from(shot.result.data, 'base64'));
  console.log('saved tools/results/_tpv_home.png');
  ws.close(); p.kill(); process.exit(0);
})();
