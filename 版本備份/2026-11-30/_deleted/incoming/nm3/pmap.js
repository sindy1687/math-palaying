const { spawn } = require('child_process'); const path = require('path'), os = require('os');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9600 + Math.floor(Math.random()*200), sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const [src, x, y, w, h, step] = process.argv.slice(2).map((v,i)=>i?+v:v);
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--user-data-dir=${path.join(os.tmpdir(), 'pdfr-' + Date.now())}`, `--remote-debugging-port=${PORT}`, 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m2, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m2, params: pr })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0,300)); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/incoming/nm3/crop.html' });
  await sleep(800);
  const arr = await ev(`new Promise(res=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=${w};c.height=${h};const g=c.getContext('2d');g.drawImage(im,${x},${y},${w},${h},0,0,${w},${h});const D=g.getImageData(0,0,${w},${h}).data;const out=[];for(let j=0;j<${h};j+=${step}){let row=[];for(let i=0;i<${w};i+=${step}){const p=(j*${w}+i)*4;const v=(D[p]+D[p+1]+D[p+2])/3;row.push(v);}out.push(row);}res(JSON.stringify(out));};im.src='pages/${src}';})`);
  const a2=typeof arr==='string'?JSON.parse(arr):arr;for (const row of a2) console.log(row.map(v => v<150?'#':v<215?'+':v<245?'-':'.').join(''));
  ws.close(); p.kill(); process.exit(0);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
