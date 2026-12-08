const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9383', '--user-data-dir=' + path.join(__dirname, 'results', '_px4' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 60; i++) { try { tabs = await (await fetch('http://127.0.0.1:9383/json')).json(); if (tabs && tabs.length) break; } catch (e) {} await sleep(400); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC:' + JSON.stringify(r.result.exceptionDetails); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(2500);
  console.log(await ev(`(async()=>{
    const out=[];
    for (const f of ['mb_fox','mb_lights','mb_owl','mb_house']) {
      const img=new Image();await new Promise(r=>{img.onload=r;img.src='http://localhost:8765/assets/mb/'+f+'.png'});
      const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;
      const g=c.getContext('2d');g.drawImage(img,0,0);const D=g.getImageData(0,0,c.width,c.height).data;
      let opaque=0,total=c.width*c.height;for(let i=3;i<D.length;i+=4)if(D[i]>12)opaque++;
      const cx=(c.width/2)|0,cy=(c.height*0.6)|0,i=(cy*c.width+cx)*4;
      out.push(f+' '+c.width+'x'+c.height+' opaque%='+Math.round(100*opaque/total)+' ctr='+D[i]+','+D[i+1]+','+D[i+2]+',a'+D[i+3]);
    }
    return out.join(' | ')})()`));
  ws.close(); p.kill(); process.exit(0);
})();
