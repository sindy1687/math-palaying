const { spawn } = require('child_process'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9622;
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, 'http://localhost:8765/tools/results/gro/flowers.jpg'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) { } await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const P = {}; ws.onmessage = e => { const d = JSON.parse(e.data); if (d.id && P[d.id]) { P[d.id](d); delete P[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; P[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  await send('Page.enable'); await sleep(800);
  const r = await send('Runtime.evaluate', { returnByValue: true, awaitPromise: true, expression: `(async()=>{const im=await new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src='/tools/results/gro/flowers.jpg'});const w=im.naturalWidth,h=im.naturalHeight,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(im,0,0);const A=x.getImageData(0,0,w,h).data;
    const ink=(xx,yy)=>{const q=(yy*w+xx)*4,mn=Math.min(A[q],A[q+1],A[q+2]),mx=Math.max(A[q],A[q+1],A[q+2]);return mn<232||mx-mn>30};
    const gaps=(len,cnt,from,to)=>{const out=[];let s=-1;for(let i=0;i<len;i++){const e=cnt(i)===0;if(e&&s<0)s=i;if(!e&&s>=0){if(i-s>=4)out.push([s,i-1]);s=-1}}if(s>=0&&len-s>=4)out.push([s,len-1]);return out};
    const rowc=y=>{let n=0;for(let xx=0;xx<860;xx++)if(ink(xx,y))n++;return n};
    const colc=(x0,x1)=>xx=>{let n=0;for(let y=x0;y<x1;y++)if(ink(xx,y))n++;return n};
    const rg=gaps(h,rowc);const res={w,h,rowGaps:rg};
    res.colGaps=gaps(w,xx=>{let n=0;for(let y=0;y<h;y++)if(ink(xx,y))n++;return n});res.perCol=[[12,167],[178,326],[343,482],[495,643],[649,823],[872,1004]].map(([a,b])=>gaps(h,y=>{let n=0;for(let xx=a;xx<=b;xx++)if(ink(xx,y))n++;return n}));
    return JSON.stringify(res)})()` });
  console.log(r.result.result.value); p.kill(); process.exit(0);
})();
