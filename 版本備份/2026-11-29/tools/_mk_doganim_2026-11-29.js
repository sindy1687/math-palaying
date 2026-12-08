/* 把裁好的 10 格 PNG 拼成 1×10 橫條動畫影格 */
const { spawn } = require('child_process');
const path = require('path'); const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SETS = [
  { out: 'pet_dogx_anim', files: ['santa','wave','bow','holly','deer','sleep','scarf','sad','run','bell'].map(n => 'pet_dogx_' + n + '.png') },
  { out: 'pet_dogy_anim', files: ['gift','santa','wave','deer','bow','sleep','holly','bow2','run','belly'].map(n => 'pet_dogy_' + n + '.png') },
];
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9377', '--user-data-dir=' + path.join(__dirname, 'results', '_mk' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 60; i++) { try { tabs = await (await fetch('http://127.0.0.1:9377/json')).json(); if (tabs && tabs.length) break; } catch (e) {} await sleep(300); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify(r.result.exceptionDetails.text); return r.result.result && r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(2500);
  for (const s of SETS) {
    const b64 = await ev(`(async()=>{const ims=await Promise.all(${JSON.stringify(s.files)}.map(f=>{const i=new Image();i.src='assets/items/'+f;return i.decode().then(()=>i)}));
      const W=Math.max(...ims.map(i=>i.naturalWidth)),H=Math.max(...ims.map(i=>i.naturalHeight));
      const cv=document.createElement('canvas');cv.width=W*10;cv.height=H;const g=cv.getContext('2d');
      ims.forEach((im,i)=>g.drawImage(im,i*W+((W-im.naturalWidth)/2|0),H-im.naturalHeight));
      return W+'x'+H+'|'+cv.toDataURL('image/png').split(',')[1]})()`);
    const [dim, data] = b64.split('|');
    fs.writeFileSync(path.join(__dirname, '..', 'assets', 'items', s.out + '.png'), Buffer.from(data, 'base64'));
    console.log(s.out + '.png', dim);
  }
  ws.close(); p.kill(); process.exit(0);
})();
