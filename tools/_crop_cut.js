/* 稻米／小米：從使用者圖裁出 4 階段成長圖＋種子包（邊緣填白去背）→ assets/crop-*.webp、assets/seed_packets/LV2/*.webp。需先開 node _srv.js */
const { spawn } = require('child_process'); const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9590;
const G = '/tools/results/gro/';
const JOBS = [
  ['rice', 'seed', G + 'rice_strip.png', [4, 262, 268, 480]], ['rice', 'water', G + 'rice_strip.png', [268, 262, 516, 480]],
  ['rice', 'sprout', G + 'rice_strip.png', [516, 150, 752, 480]], ['rice', 'ripe', G + 'rice_strip.png', [752, 130, 1018, 486]],
  ['millet', 'seed', G + 'crop_grid.png', [6, 392, 250, 676]], ['millet', 'sprout', G + 'crop_grid.png', [262, 392, 506, 676]],
  ['millet', 'grow', G + 'crop_grid.png', [518, 392, 762, 676]], ['millet', 'ripe', G + 'crop_grid.png', [774, 386, 1018, 676]]
];
const PACKS = [['rice', G + 'pack_b.png', [270, 6, 750, 676]], ['millet', G + 'pack_a.png', [270, 40, 756, 646]]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let p, ws, tabs;
  for (let a = 0; a < 3 && !ws; a++) {
    p = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT + a}`, 'http://localhost:8765/tools/results/gro/rice_strip.png'], { stdio: 'ignore' });
    for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT + a}/json`)).json(); if (tabs.length) break; } catch (e) { } await sleep(250); }
    const t = tabs && tabs.find(t => t.type === 'page'); if (!t) { p.kill(); continue; }
    ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  }
  let id = 0; const P = {}; ws.onmessage = e => { const d = JSON.parse(e.data); if (d.id && P[d.id]) { P[d.id](d); delete P[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; P[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  await send('Page.enable'); await sleep(800);
  const r = await send('Runtime.evaluate', { returnByValue: true, awaitPromise: true, expression: `(async function(){
    const JOBS=${JSON.stringify(JOBS)},PACKS=${JSON.stringify(PACKS)};const out={};
    const load=s=>new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>rej(s);im.src=s});
    const cut=(im,[a,b,c,d],thr)=>{const w=c-a,h=d-b,cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d');x.drawImage(im,a,b,w,h,0,0,w,h);
      const g=x.getImageData(0,0,w,h),A=g.data;const isW=q=>{const R=A[q*4],G=A[q*4+1],B=A[q*4+2],mn=Math.min(R,G,B);return mn>=thr&&Math.max(R,G,B)-mn<26};
      const seen=new Uint8Array(w*h),st=[];const push=(xx,yy)=>{if(xx<0||yy<0||xx>=w||yy>=h)return;const q=yy*w+xx;if(seen[q]||!isW(q))return;seen[q]=1;st.push(q)};
      for(let i=0;i<w;i++){push(i,0);push(i,h-1)}for(let j=0;j<h;j++){push(0,j);push(w-1,j)}
      while(st.length){const q=st.pop(),xx=q%w,yy=(q/w)|0;push(xx+1,yy);push(xx-1,yy);push(xx,yy+1);push(xx,yy-1)}
      for(let q=0;q<w*h;q++)if(seen[q])A[q*4+3]=0;
      for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){const q=yy*w+xx;if(seen[q])continue;let near=0;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=xx+dx,Y=yy+dy;if(X>=0&&Y>=0&&X<w&&Y<h&&seen[Y*w+X])near=1}
        if(near){const mn=Math.min(A[q*4],A[q*4+1],A[q*4+2]);if(mn>thr-40)A[q*4+3]=Math.max(0,Math.round((thr+8-mn)/48*255))}}
      x.putImageData(g,0,0);
      let mnx=w,mxx=0,mny=h,mxy=0;for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++)if(A[(yy*w+xx)*4+3]>40){mnx=Math.min(mnx,xx);mxx=Math.max(mxx,xx);mny=Math.min(mny,yy);mxy=Math.max(mxy,yy)}
      const t=document.createElement('canvas');t.width=mxx-mnx+1;t.height=mxy-mny+1;t.getContext('2d').drawImage(cv,mnx,mny,t.width,t.height,0,0,t.width,t.height);return t};
    const enc=async cv=>{const wb=await new Promise(r=>cv.toBlob(r,'image/webp',.92));return {w:cv.width,h:cv.height,b64:await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(wb)})}};
    const fit=(cv,mw,mh)=>{const s=Math.min(1,mw/cv.width,mh/cv.height);if(s===1)return cv;const t=document.createElement('canvas');t.width=Math.round(cv.width*s);t.height=Math.round(cv.height*s);const c=t.getContext('2d');c.imageSmoothingQuality='high';c.drawImage(cv,0,0,t.width,t.height);return t};
    const imgs={},frames={};
    for(const [crop,stage,src,box] of JOBS){imgs[src]=imgs[src]||await load(src);frames[crop+'-'+stage]=fit(cut(imgs[src],box,234),340,330)}
    /* 小米缺「澆水」階段：種子圖加深濕土＋畫水滴 */
    {const s=frames['millet-seed'],cv=document.createElement('canvas');cv.width=s.width;cv.height=s.height+44;const x=cv.getContext('2d');
      x.filter='brightness(.66) saturate(1.15)';x.drawImage(s,0,44);x.filter='none';
      const drop=(cx,cy,sz)=>{x.beginPath();x.moveTo(cx,cy-sz);x.bezierCurveTo(cx+sz*.9,cy-sz*.1,cx+sz*.7,cy+sz*.8,cx,cy+sz*.8);x.bezierCurveTo(cx-sz*.7,cy+sz*.8,cx-sz*.9,cy-sz*.1,cx,cy-sz);x.fillStyle='#5fb8f2';x.strokeStyle='#2a76b8';x.lineWidth=2;x.fill();x.stroke();x.beginPath();x.arc(cx-sz*.25,cy+sz*.1,sz*.17,0,7);x.fillStyle='#e6f6ff';x.fill()};
      drop(s.width*.34,16,13);drop(s.width*.54,22,16);drop(s.width*.72,12,11);frames['millet-water']=cv}
    for(const [k,cv] of Object.entries(frames)){if(k==='millet-grow')continue;const [c,st]=k.split('-');out['crop-'+c+'-'+st]=await enc(cv)}
    for(const [crop,src,box] of PACKS){const im=await load(src),t=cut(im,box,236),S=512,cv=document.createElement('canvas');cv.width=cv.height=S;const x=cv.getContext('2d');x.imageSmoothingQuality='high';
      const sc=Math.min((S*.9)/t.width,(S*.9)/t.height);const w=t.width*sc,h=t.height*sc;x.drawImage(t,(S-w)/2,(S-h)/2,w,h);out['pack-'+crop]=await enc(cv)}
    return JSON.stringify(out);})()` });
  if (!r.result || r.result.exceptionDetails) { console.log('ERR', JSON.stringify(r.result && r.result.exceptionDetails || r)); p.kill(); process.exit(1); }
  const o = JSON.parse(r.result.result.value);
  for (const [k, v] of Object.entries(o)) {
    const f = k.startsWith('pack-') ? `assets/seed_packets/LV2/seed-${k.slice(5)}.webp` : `assets/${k}.webp`;
    fs.writeFileSync(f, Buffer.from(v.b64.split(',')[1], 'base64')); console.log(f, v.w + 'x' + v.h);
  }
  p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
