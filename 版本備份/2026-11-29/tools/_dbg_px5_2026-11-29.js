const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9386', '--user-data-dir=' + path.join(__dirname, 'results', '_px7' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 60; i++) { try { tabs = await (await fetch('http://127.0.0.1:9386/json')).json(); if (tabs && tabs.length) break; } catch (e) {} await sleep(400); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(3000);
  console.log(await ev(`(async()=>{
    const img=new Image();await new Promise(r=>{img.onload=r;img.src='tools/results/_src/mb_chars.jpg'});
    const cw=512,ch=467;const cv=document.createElement('canvas');cv.width=cw;cv.height=ch;
    const g=cv.getContext('2d');g.drawImage(img,0,0,cw,ch,0,0,cw,ch);
    const D=g.getImageData(0,0,cw,ch),P=D.data;
    let redN=0,redLight=0;
    for(let j=0;j<cw*ch;j++){const i=j*4,R=P[i],G=P[i+1],B=P[i+2];
      if(R>130&&R-G>65&&R-B>65){redN++;if(Math.max(R,G,B)>200)redLight++}}
    const samp=(x,y)=>{const i=(y*cw+x)*4;return P[i]+','+P[i+1]+','+P[i+2]+' d='+(P[i]-P[i+1])+','+(P[i]-P[i+2])};
    return 'redN='+redN+' redLight='+redLight+' | earInner:'+samp(150,90)+' | face:'+samp(330,140)+' | tailTip:'+samp(60,300)+' | lining:'+samp(430,200)+' | belly:'+samp(300,330)
  })()`));
  ws.close(); p.kill(); process.exit(0);
})();
