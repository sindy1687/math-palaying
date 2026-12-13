/* 種子包（黑底圖）去背 → 512×512 透明底：node tools/_pack_cut.js <圖檔> <輸出webp>（圖需在 repo 內，需先開 node _srv.js） */
const { spawn } = require('child_process'); const fs = require('fs');
const [SRC, OUT] = [process.argv[2], process.argv[3]]; const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9632; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let p, ws, tabs;
  for (let a = 0; a < 3 && !ws; a++) {
    p = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT + a}`, 'http://localhost:8765/' + SRC], { stdio: 'ignore' });
    for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT + a}/json`)).json(); if (tabs.length) break; } catch (e) { } await sleep(250); }
    const t = tabs && tabs.find(t => t.type === 'page'); if (!t) { p.kill(); continue; }
    ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  }
  let id = 0; const P = {}; ws.onmessage = e => { const d = JSON.parse(e.data); if (d.id && P[d.id]) { P[d.id](d); delete P[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; P[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  await send('Page.enable'); await sleep(800);
  const r = await send('Runtime.evaluate', { returnByValue: true, awaitPromise: true, expression: `(async()=>{const im=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src='/${SRC}'});
    const w=im.naturalWidth,h=im.naturalHeight,cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d');x.drawImage(im,0,0);const g=x.getImageData(0,0,w,h),A=g.data,T=40;
    const isB=q=>Math.max(A[q*4],A[q*4+1],A[q*4+2])<T;const seen=new Uint8Array(w*h),st=[];const push=(xx,yy)=>{if(xx<0||yy<0||xx>=w||yy>=h)return;const q=yy*w+xx;if(seen[q]||!isB(q))return;seen[q]=1;st.push(q)};
    for(let i=0;i<w;i++){push(i,0);push(i,h-1)}for(let j=0;j<h;j++){push(0,j);push(w-1,j)}
    while(st.length){const q=st.pop(),xx=q%w,yy=(q/w)|0;push(xx+1,yy);push(xx-1,yy);push(xx,yy+1);push(xx,yy-1)}
    for(let q=0;q<w*h;q++)if(seen[q])A[q*4+3]=0;
    for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){const q=yy*w+xx;if(seen[q])continue;let near=0;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=xx+dx,Y=yy+dy;if(X>=0&&Y>=0&&X<w&&Y<h&&seen[Y*w+X])near=1}
      if(near){const m=Math.max(A[q*4],A[q*4+1],A[q*4+2]);if(m<T+60)A[q*4+3]=Math.max(0,Math.round((m-T)/60*255))}}
    x.putImageData(g,0,0);let mnx=w,mxx=0,mny=h,mxy=0;for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++)if(A[(yy*w+xx)*4+3]>50){mnx=Math.min(mnx,xx);mxx=Math.max(mxx,xx);mny=Math.min(mny,yy);mxy=Math.max(mxy,yy)}
    const bw=mxx-mnx+1,bh=mxy-mny+1,S=512,o=document.createElement('canvas');o.width=o.height=S;const c=o.getContext('2d');c.imageSmoothingQuality='high';const sc=Math.min(S*.92/bw,S*.92/bh);c.drawImage(cv,mnx,mny,bw,bh,(S-bw*sc)/2,(S-bh*sc)/2,bw*sc,bh*sc);
    const wb=await new Promise(r=>o.toBlob(r,'image/webp',.92));return await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(wb)})})()` });
  if (!r.result || r.result.exceptionDetails) { console.log('ERR', JSON.stringify(r.result && r.result.exceptionDetails || r)); p.kill(); process.exit(1); }
  fs.writeFileSync(OUT, Buffer.from(r.result.result.value.split(',')[1], 'base64')); console.log('wrote', OUT); p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
