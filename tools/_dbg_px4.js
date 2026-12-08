const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9385', '--user-data-dir=' + path.join(__dirname, 'results', '_px6' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 60; i++) { try { tabs = await (await fetch('http://127.0.0.1:9385/json')).json(); if (tabs && tabs.length) break; } catch (e) {} await sleep(400); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC:' + JSON.stringify(r.result.exceptionDetails); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(3000);
  console.log(await ev(`(async()=>{
    const img=new Image();await new Promise(r=>{img.onload=r;img.src='tools/results/_src/mb_chars.jpg'});
    const cw=512,ch=467;const cv=document.createElement('canvas');cv.width=cw;cv.height=ch;
    const g=cv.getContext('2d');g.drawImage(img,0,0,cw,ch,0,0,cw,ch);
    const D=g.getImageData(0,0,cw,ch),P=D.data;
    const px=i=>{const R=P[i],G=P[i+1],B=P[i+2],mx=Math.max(R,G,B),mn=Math.min(R,G,B);return{mx,sat:mx-mn}};
    const seedOk=i=>{const{mx,sat}=px(i);return mx<42};
    const growOk=i=>{const{mx}=px(i);return mx<78};
    const seen=new Uint8Array(cw*ch),q=[];
    const push=(x,y,seed)=>{const j=y*cw+x;if(!seen[j]&&(seed?seedOk(j*4):growOk(j*4))){seen[j]=1;q.push(j)}};
    for(let x=0;x<cw;x++){push(x,0,1);push(x,ch-1,1)}
    for(let y=0;y<ch;y++){push(0,y,1);push(cw-1,y,1)}
    while(q.length){const j=q.pop(),x=j%cw,y=(j/cw)|0;
      if(x>0)push(x-1,y);if(x<cw-1)push(x+1,y);if(y>0)push(x,y-1);if(y<ch-1)push(x,y+1)}
    let seenN=0,seenLight=0;
    for(let j=0;j<cw*ch;j++){if(seen[j]){seenN++;const{mx}=px(j*4);if(mx>150)seenLight++}}
    // 肚子的 fur pixel seen?
    const bi=(330*cw+300);
    return 'seenN='+seenN+'/'+cw*ch+' seenLight='+seenLight+' bellySeen='+seen[bi]+' bellyPx='+px(bi*4).mx
  })()`));
  ws.close(); p.kill(); process.exit(0);
})();
