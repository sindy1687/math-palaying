const { spawn } = require('child_process'); const path = require('path'), os = require('os');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9700 + Math.floor(Math.random()*200), sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const [src, gx, gy, cw, ch, nc, nr, thr] = process.argv.slice(2);
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--user-data-dir=${path.join(os.tmpdir(), 'pdfr-' + Date.now())}`, `--remote-debugging-port=${PORT}`, 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m2, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m2, params: pr })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0,300)); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/incoming/nm3/crop.html' });
  await sleep(800);
  const W = Math.ceil(+cw*+nc), H = Math.ceil(+ch*+nr);
  const res = await ev(`new Promise(res=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=${W};c.height=${H};const g=c.getContext('2d');g.drawImage(im,${gx},${gy},${W},${H},0,0,${W},${H});const D=g.getImageData(0,0,${W},${H}).data;const out=[];for(let r=0;r<${nr};r++){const row=[];for(let c=0;c<${nc};c++){let s=0,t=0;for(let y=r*${ch}+3;y<(r+1)*${ch}-3;y+=2)for(let x=c*${cw}+3;x<(c+1)*${cw}-3;x+=2){const p=(Math.round(y)*${W}+Math.round(x))*4;const v=(D[p]+D[p+1]+D[p+2])/3;s+=v;t++;}row.push(+(s/t).toFixed(1));}out.push(row);}res(JSON.stringify(out));};im.src='pages/${src}';})`);
  const a2 = typeof res === 'string' ? JSON.parse(res) : res;
  a2.forEach(r => console.log(r.map(v => String(Math.round(v)).padStart(3)).join(' ')));
  ws.close(); p.kill(); process.exit(0);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
