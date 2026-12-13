const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9461;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=' + PORT, '--user-data-dir=' + path.join(__dirname, 'results', '_al' + Date.now()), 'http://localhost:8765/anim-test.html'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:' + PORT + '/json')).json(); if (tabs.length) break } catch (e) {} await sleep(250); }
  const pg = tabs.find(t => t.type === 'page'); if (!pg) { console.log('NO-TAB'); p.kill(); process.exit(1); }
  const ws = new WebSocket(pg.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, p2 = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: p2 })) });
  for (const f of process.argv.slice(2)) {
    const expr = `(async()=>{try{const im=new Image();await new Promise((rs,rj)=>{im.onload=rs;im.onerror=()=>rj('load-fail');im.src='http://localhost:8765/` + f + `'});
      const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);
      const corners=[[2,2],[im.width-3,2],[2,im.height-3],[im.width-3,im.height-3]].map(([a,b])=>x.getImageData(a,b,1,1).data[3]);
      const mid=x.getImageData(im.width>>1,im.height>>1,1,1).data;
      return 'w='+im.width+' cornerA='+corners.join(',')+' mid='+[mid[0],mid[1],mid[2],mid[3]].join(',')}catch(e){return 'ERR:'+e}})()`;
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    console.log(f, '=>', JSON.stringify(r.result.result && r.result.result.value) , r.result.exceptionDetails ? 'EXC' : '');
  }
  p.kill(); process.exit(0);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
