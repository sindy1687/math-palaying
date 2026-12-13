// 量每張圖的 alpha 內容 bounding box 佔畫布比例
const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9465;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=' + PORT, '--user-data-dir=' + path.join(__dirname, 'results', '_ms' + Date.now()), 'http://localhost:8765/anim-test.html'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:' + PORT + '/json')).json(); if (tabs.length) break } catch (e) {} await sleep(250); }
  const pg = tabs.find(t => t.type === 'page'); if (!pg) { p.kill(); process.exit(1); }
  const ws = new WebSocket(pg.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, p2 = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: p2 })) });
  const files = process.argv.slice(2);
  const r = await send('Runtime.evaluate', { expression: `(async()=>{const out=[];
    for(const f of ${JSON.stringify(files)}){const im=new Image();await new Promise((rs,rj)=>{im.onload=rs;im.onerror=()=>rj('fail');im.src='http://localhost:8765/'+f});
      const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);
      const d=x.getImageData(0,0,im.width,im.height).data;
      let x0=1e9,y0=1e9,x1=-1,y1=-1;
      for(let y=0;y<im.height;y+=2)for(let xx=0;xx<im.width;xx+=2){const a=d[(y*im.width+xx)*4+3];if(a>20){if(xx<x0)x0=xx;if(xx>x1)x1=xx;if(y<y0)y0=y;if(y>y1)y1=y}}
      out.push(f.split('/').pop()+': '+im.width+'x'+im.height+' content '+Math.round((x1-x0)/im.width*100)+'%x'+Math.round((y1-y0)/im.height*100)+'%')}
    return out.join('\n')})()`, returnByValue: true, awaitPromise: true });
  console.log(r.result.result.value || JSON.stringify(r.result.exceptionDetails));
  p.kill(); process.exit(0);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
