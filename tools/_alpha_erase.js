/* 小工具：把 webp 指定矩形區域的 alpha 清 0（去掉裁切時滲進來的鄰近物件殘片）
   用法：node tools/_alpha_erase.js <webp> <x,y,w,h> [<x,y,w,h>...]  就地覆寫 */
const { spawn } = require('child_process'); const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9489;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const IN = path.resolve(process.argv[2]);
  const RECTS = process.argv.slice(3).map(s => s.split(',').map(Number));
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, '--user-data-dir=' + path.resolve(__dirname, 'results', '_ae' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) { } await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const P = {};
  ws.onmessage = e => { const d = JSON.parse(e.data); if (d.id && P[d.id]) { P[d.id](d); delete P[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; P[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  await send('Page.enable'); await send('Page.navigate', { url: 'about:blank' }); await sleep(600);
  const b64 = fs.readFileSync(IN).toString('base64');
  const r = await send('Runtime.evaluate', { returnByValue: true, awaitPromise: true, expression: `(async()=>{
    const im=new Image();await new Promise((res,rej)=>{im.onload=res;im.onerror=rej;im.src='data:image/webp;base64,${b64}'});
    const cv=document.createElement('canvas');cv.width=im.naturalWidth;cv.height=im.naturalHeight;
    const x=cv.getContext('2d');x.drawImage(im,0,0);
    const rects=${JSON.stringify(RECTS)};
    for(const [rx,ry,rw,rh] of rects)x.clearRect(rx,ry,rw,rh);
    return cv.toDataURL('image/webp',0.95)})()` });
  if (!r.result || !r.result.result || !String(r.result.result.value).startsWith('data:image/webp')) { console.log('ERR', JSON.stringify(r.result && r.result.exceptionDetails || r.result)); p.kill(); process.exit(1); }
  fs.writeFileSync(IN, Buffer.from(r.result.result.value.split(',')[1], 'base64'));
  console.log('ok', IN, fs.statSync(IN).size + 'B');
  ws.close(); p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
