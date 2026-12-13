/* 花卉 4 列×5 階段＋染料罐：tools/results/gro/flowers.jpg → assets/crop-<花>-<階段>.webp（360×300，同一縮放、土堆底部對齊）＋ assets/items/dye_*.webp。需先開 node _srv.js */
const { spawn } = require('child_process'); const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9624;
const ROWS = [['sunflower', 0, 161], ['rose', 161, 321], ['lavender', 321, 478], ['chamomile', 478, 643]];
const COLS = [['seed', 12, 167], ['water', 178, 326], ['sprout', 343, 482], ['half', 495, 643], ['ripe', 649, 823]];
const JARS = [['yellow', 0, 170], ['red', 170, 331], ['purple', 331, 493], ['white', 493, 653]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let p, ws, tabs;
  for (let a = 0; a < 3 && !ws; a++) {
    p = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT + a}`, 'http://localhost:8765/tools/results/gro/flowers.jpg'], { stdio: 'ignore' });
    for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT + a}/json`)).json(); if (tabs.length) break; } catch (e) { } await sleep(250); }
    const t = tabs && tabs.find(t => t.type === 'page'); if (!t) { p.kill(); continue; }
    ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  }
  let id = 0; const P = {}; ws.onmessage = e => { const d = JSON.parse(e.data); if (d.id && P[d.id]) { P[d.id](d); delete P[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; P[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  await send('Page.enable'); await sleep(800);
  const r = await send('Runtime.evaluate', { returnByValue: true, awaitPromise: true, expression: `(async function(){
    const ROWS=${JSON.stringify(ROWS)},COLS=${JSON.stringify(COLS)},JARS=${JSON.stringify(JARS)},out={};
    const im=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src='/tools/results/gro/flowers.jpg'});
    const cut=(x0,y0,x1,y1)=>{const w=x1-x0,h=y1-y0,cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d');x.drawImage(im,x0,y0,w,h,0,0,w,h);
      const g=x.getImageData(0,0,w,h),A=g.data,thr=234;const isW=q=>{const R=A[q*4],G=A[q*4+1],B=A[q*4+2],mn=Math.min(R,G,B);return mn>=thr&&Math.max(R,G,B)-mn<24};
      const seen=new Uint8Array(w*h),st=[];const push=(xx,yy)=>{if(xx<0||yy<0||xx>=w||yy>=h)return;const q=yy*w+xx;if(seen[q]||!isW(q))return;seen[q]=1;st.push(q)};
      for(let i=0;i<w;i++){push(i,0);push(i,h-1)}for(let j=0;j<h;j++){push(0,j);push(w-1,j)}
      while(st.length){const q=st.pop(),xx=q%w,yy=(q/w)|0;push(xx+1,yy);push(xx-1,yy);push(xx,yy+1);push(xx,yy-1)}
      for(let q=0;q<w*h;q++)if(seen[q])A[q*4+3]=0;
      for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){const q=yy*w+xx;if(seen[q])continue;let near=0;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=xx+dx,Y=yy+dy;if(X>=0&&Y>=0&&X<w&&Y<h&&seen[Y*w+X])near=1}
        if(near){const mn=Math.min(A[q*4],A[q*4+1],A[q*4+2]);if(mn>thr-40)A[q*4+3]=Math.max(0,Math.round((thr+8-mn)/48*255))}}
      x.putImageData(g,0,0);
      let mnx=w,mxx=0,mny=h,mxy=0;for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++)if(A[(yy*w+xx)*4+3]>50){mnx=Math.min(mnx,xx);mxx=Math.max(mxx,xx);mny=Math.min(mny,yy);mxy=Math.max(mxy,yy)}
      /* 土堆中心：取最底下 28% 的左右範圍中點 */
      const hh=mxy-mny+1;let lo=w,hi=0;for(let yy=Math.round(mxy-hh*.28);yy<=mxy;yy++)for(let xx=mnx;xx<=mxx;xx++)if(A[(yy*w+xx)*4+3]>50){lo=Math.min(lo,xx);hi=Math.max(hi,xx)}
      return {cv,mnx,mxx,mny,mxy,cx:(lo+hi)/2};};
    const enc=async cv=>{const wb=await new Promise(r=>cv.toBlob(r,'image/webp',.92));return new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(wb)})};
    for(const [crop,y0,y1] of ROWS){
      const fr=COLS.map(([st,x0,x1])=>({st,...cut(x0,y0,x1,y1)}));
      /* 讓土堆左右居中：以各框 cx 為基準，計算左右最大延伸 */
      const L=Math.max(...fr.map(f=>f.cx-f.mnx)),R=Math.max(...fr.map(f=>f.mxx-f.cx)),H=Math.max(...fr.map(f=>f.mxy-f.mny+1));
      const s=Math.min(332/(L+R),282/H);
      for(const f of fr){const o=document.createElement('canvas');o.width=360;o.height=300;const c=o.getContext('2d');c.imageSmoothingQuality='high';
        const sw=(f.mxx-f.mnx+1)*s,sh=(f.mxy-f.mny+1)*s,dx=180-(f.cx-f.mnx)*s,dy=292-sh;
        c.drawImage(f.cv,f.mnx,f.mny,f.mxx-f.mnx+1,f.mxy-f.mny+1,dx,dy,sw,sh);out['crop-'+crop+'-'+f.st]=await enc(o)}
    }
    for(const [name,y0,y1] of JARS){const f=cut(872,y0,1004,y1),o=document.createElement('canvas');o.width=o.height=256;const c=o.getContext('2d');c.imageSmoothingQuality='high';
      const bw=f.mxx-f.mnx+1,bh=f.mxy-f.mny+1,s=Math.min(220/bw,220/bh);c.drawImage(f.cv,f.mnx,f.mny,bw,bh,(256-bw*s)/2,(256-bh*s)/2,bw*s,bh*s);out['items/dye_'+name]=await enc(o)}
    return JSON.stringify(out);})()` });
  if (!r.result || r.result.exceptionDetails) { console.log('ERR', JSON.stringify(r.result && r.result.exceptionDetails || r)); p.kill(); process.exit(1); }
  const o = JSON.parse(r.result.result.value);
  for (const [k, v] of Object.entries(o)) { fs.writeFileSync(`assets/${k}.webp`, Buffer.from(v.split(',')[1], 'base64')); }
  console.log(Object.keys(o).length + ' files'); p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
