/* 米食料理成品圖：tools/results/dish/<key>.(png|jpg) → assets/dish-<key>.webp（512×512 透明底，邊緣填色去背）。需先開 node _srv.js */
const { spawn } = require('child_process'); const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9596;
const FILES = { riceball_plain: 'png', milletporridge: 'jpg', riceball: 'png', milletpudding: 'png', goldenrisotto: 'jpg', forestcurry: 'jpg' };
const THR = { milletporridge: 218 };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let p, ws, tabs;
  for (let a = 0; a < 3 && !ws; a++) {
    p = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT + a}`, 'http://localhost:8765/tools/results/dish/riceball.png'], { stdio: 'ignore' });
    for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT + a}/json`)).json(); if (tabs.length) break; } catch (e) { } await sleep(250); }
    const t = tabs && tabs.find(t => t.type === 'page'); if (!t) { p.kill(); continue; }
    ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  }
  let id = 0; const P = {}; ws.onmessage = e => { const d = JSON.parse(e.data); if (d.id && P[d.id]) { P[d.id](d); delete P[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; P[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  await send('Page.enable'); await sleep(800);
  const r = await send('Runtime.evaluate', { returnByValue: true, awaitPromise: true, expression: `(async function(){
    const FILES=${JSON.stringify(FILES)},THR=${JSON.stringify(THR)},out={};
    const load=s=>new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>rej(s);im.src=s});
    for(const [k,ext] of Object.entries(FILES)){
      const im=await load('/tools/results/dish/'+k+'.'+ext),w=im.naturalWidth,h=im.naturalHeight,thr=THR[k]||230;
      const cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d');x.drawImage(im,0,0);
      const g=x.getImageData(0,0,w,h),A=g.data;const isW=q=>{const R=A[q*4],G=A[q*4+1],B=A[q*4+2],mn=Math.min(R,G,B);return mn>=thr&&Math.max(R,G,B)-mn<30};
      const seen=new Uint8Array(w*h),st=[];const push=(xx,yy)=>{if(xx<0||yy<0||xx>=w||yy>=h)return;const q=yy*w+xx;if(seen[q]||!isW(q))return;seen[q]=1;st.push(q)};
      for(let i=0;i<w;i++){push(i,0);push(i,h-1)}for(let j=0;j<h;j++){push(0,j);push(w-1,j)}
      while(st.length){const q=st.pop(),xx=q%w,yy=(q/w)|0;push(xx+1,yy);push(xx-1,yy);push(xx,yy+1);push(xx,yy-1)}
      for(let q=0;q<w*h;q++)if(seen[q])A[q*4+3]=0;
      for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){const q=yy*w+xx;if(seen[q])continue;let near=0;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=xx+dx,Y=yy+dy;if(X>=0&&Y>=0&&X<w&&Y<h&&seen[Y*w+X])near=1}
        if(near){const mn=Math.min(A[q*4],A[q*4+1],A[q*4+2]);if(mn>thr-40)A[q*4+3]=Math.max(0,Math.round((thr+6-mn)/46*255))}}
      x.putImageData(g,0,0);
      let mnx=w,mxx=0,mny=h,mxy=0;for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++)if(A[(yy*w+xx)*4+3]>60){mnx=Math.min(mnx,xx);mxx=Math.max(mxx,xx);mny=Math.min(mny,yy);mxy=Math.max(mxy,yy)}
      const bw=mxx-mnx+1,bh=mxy-mny+1,S=512,o=document.createElement('canvas');o.width=o.height=S;const c=o.getContext('2d');c.imageSmoothingQuality='high';
      const sc=Math.min(S*.92/bw,S*.92/bh);c.drawImage(cv,mnx,mny,bw,bh,(S-bw*sc)/2,(S-bh*sc)/2,bw*sc,bh*sc);
      const wb=await new Promise(r=>o.toBlob(r,'image/webp',.9));
      out[k]=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(wb)});
    }
    return JSON.stringify(out);})()` });
  if (!r.result || r.result.exceptionDetails) { console.log('ERR', JSON.stringify(r.result && r.result.exceptionDetails || r)); p.kill(); process.exit(1); }
  const o = JSON.parse(r.result.result.value);
  for (const [k, v] of Object.entries(o)) { const b = Buffer.from(v.split(',')[1], 'base64'); fs.writeFileSync(`assets/dish-${k}.webp`, b); console.log(`assets/dish-${k}.webp`, b.length + 'B'); }
  p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
