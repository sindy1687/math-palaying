/* 批次轉檔：_convert_list.txt 裡的非 webp → 同目錄同名 .webp（q0.95，保留透明）
   跳過 .gif（動圖）。需先開 node _srv.js */
const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9441;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const list = fs.readFileSync(path.join(__dirname, 'results', '_convert_list.txt'), 'utf8').split('\n').map(s => s.trim()).filter(Boolean);
const FILES = list.filter(f => !/\.gif$/i.test(f));
console.log('converting', FILES.length, '(skipped gif:', list.length - FILES.length, ')');
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=' + PORT, '--user-data-dir=' + path.join(__dirname, 'results', '_wa' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + ((r.result.exceptionDetails.exception || {}).description || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4000);
  const CHUNK = 12;
  const done = [], fail = [];
  for (let i = 0; i < FILES.length; i += CHUNK) {
    const part = FILES.slice(i, i + CHUNK);
    const r = await ev(`(async()=>{const out={};for(const f of ${JSON.stringify(part)}){try{
      const img=new Image();img.src=f;await img.decode();
      const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;
      c.getContext('2d').drawImage(img,0,0);out[f]=c.toDataURL('image/webp',0.95);
    }catch(e){out[f]='ERR:'+e.message}}return JSON.stringify(out)})()`);
    if (String(r).startsWith('EXC')) { console.log('batch fail', r.slice(0, 200)); fail.push(...part); continue; }
    const m = JSON.parse(r);
    for (const [f, d] of Object.entries(m)) {
      if (String(d).startsWith('ERR')) { fail.push(f); console.log('FAIL', f, d.slice(0, 80)); continue; }
      const outp = path.join(__dirname, '..', f.replace(/\.[^.]+$/, '.webp'));
      fs.writeFileSync(outp, Buffer.from(d.split(',')[1], 'base64'));
      done.push(f);
    }
    console.log(`[${Math.min(i + CHUNK, FILES.length)}/${FILES.length}]`);
  }
  console.log('done:', done.length, 'fail:', fail.length);
  if (fail.length) console.log(fail.join('\n'));
  ws.close(); p.kill(); process.exit(0);
})();
