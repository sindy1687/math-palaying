/* 從雜貨鋪素材圖裁出各物件（邊緣填色去白底）→ assets/grocery/*.webp。需先開 node _srv.js */
const { spawn } = require('child_process'); const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9546;
const S = { shop: [20, 0, 352, 220], inner: [380, 16, 746, 210], owl: [772, 2, 994, 218],
  f1: [38, 224, 156, 322], f2: [180, 224, 304, 322], f3: [318, 218, 432, 322], f4: [460, 218, 580, 322], f5: [604, 222, 734, 322],
  tseed: [30, 338, 164, 398], tfeed: [174, 340, 306, 396], titem: [316, 328, 450, 396], tdeco: [460, 340, 604, 396],
  bubble: [618, 330, 790, 398], buy: [14, 606, 164, 666], bag: [342, 608, 452, 662] };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, 'http://localhost:8765/tools/results/gro/sheet.jpg'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) { } await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const P = {}; ws.onmessage = e => { const d = JSON.parse(e.data); if (d.id && P[d.id]) { P[d.id](d); delete P[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; P[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  await send('Page.enable'); await sleep(800);
  const r = await send('Runtime.evaluate', { returnByValue: true, awaitPromise: true, expression: `(async function(){
    const S=${JSON.stringify(S)};const im=new Image();await new Promise(r=>{im.onload=r;im.src='/tools/results/gro/sheet.jpg'});const out={};
    for(const [k,[a,b,c,d]] of Object.entries(S)){
      const w=c-a,h=d-b,cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d');x.drawImage(im,a,b,w,h,0,0,w,h);
      const g=x.getImageData(0,0,w,h),A=g.data;const mm=i=>[Math.min(A[i],A[i+1],A[i+2]),Math.max(A[i],A[i+1],A[i+2])];
      const isW=q=>{const [mn,mx]=mm(q*4);return mn>=222&&mx-mn<24};
      const seen=new Uint8Array(w*h),st=[];const push=(xx,yy)=>{if(xx<0||yy<0||xx>=w||yy>=h)return;const q=yy*w+xx;if(seen[q]||!isW(q))return;seen[q]=1;st.push(q)};
      for(let i=0;i<w;i++){push(i,0);push(i,h-1)}for(let j=0;j<h;j++){push(0,j);push(w-1,j)}
      while(st.length){const q=st.pop(),xx=q%w,yy=(q/w)|0;push(xx+1,yy);push(xx-1,yy);push(xx,yy+1);push(xx,yy-1)}
      for(let q=0;q<w*h;q++)if(seen[q])A[q*4+3]=0;
      for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){const q=yy*w+xx;if(seen[q])continue;let near=0;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=xx+dx,Y=yy+dy;if(X>=0&&Y>=0&&X<w&&Y<h&&seen[Y*w+X])near=1}
        if(near){const [mn]=mm(q*4);if(mn>190)A[q*4+3]=Math.max(0,Math.round((232-mn)/42*255))}}
      x.putImageData(g,0,0);
      let mnx=w,mxx=0,mny=h,mxy=0;for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++)if(A[(yy*w+xx)*4+3]>40){mnx=Math.min(mnx,xx);mxx=Math.max(mxx,xx);mny=Math.min(mny,yy);mxy=Math.max(mxy,yy)}
      const t=document.createElement('canvas');t.width=mxx-mnx+1;t.height=mxy-mny+1;t.getContext('2d').drawImage(cv,mnx,mny,t.width,t.height,0,0,t.width,t.height);
      const wb=await new Promise(r=>t.toBlob(r,'image/webp',.92));
      out[k]={w:t.width,h:t.height,b64:await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(wb)})};
    }
    return JSON.stringify(out);})()` });
  if (r.result.exceptionDetails) { console.log('ERR', JSON.stringify(r.result.exceptionDetails)); p.kill(); process.exit(1); }
  const o = JSON.parse(r.result.result.value);
  for (const [k, v] of Object.entries(o)) { fs.writeFileSync(`assets/grocery/${k}.webp`, Buffer.from(v.b64.split(',')[1], 'base64')); console.log(k, v.w + 'x' + v.h); }
  p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
