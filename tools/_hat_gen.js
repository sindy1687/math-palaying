/* 產生帽子暫代圖 assets/hat-<id>.webp（512×340 透明底；正式圖用同檔名換掉即可）。需先開 node _srv.js */
const { spawn } = require('child_process'); const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9650; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let p, ws, tabs;
  for (let a = 0; a < 3 && !ws; a++) {
    p = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT + a}`, 'http://localhost:8765/index.html'], { stdio: 'ignore' });
    for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT + a}/json`)).json(); if (tabs.length) break; } catch (e) { } await sleep(250); }
    const t = tabs && tabs.find(t => t.type === 'page'); if (!t) { p.kill(); continue; }
    ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  }
  let id = 0; const P = {}; ws.onmessage = e => { const d = JSON.parse(e.data); if (d.id && P[d.id]) { P[d.id](d); delete P[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; P[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  await send('Page.enable'); await sleep(1500);
  const r = await send('Runtime.evaluate', { returnByValue: true, awaitPromise: true, expression: `(async()=>{
    const OUT='#7a4a14',mk=()=>{const c=document.createElement('canvas');c.width=512;c.height=340;return c};
    const strawhat=(x)=>{ /* 稻草帽 */
      x.lineJoin='round';x.lineCap='round';
      let g=x.createLinearGradient(0,190,0,312);g.addColorStop(0,'#f8d986');g.addColorStop(1,'#e2b04c');
      x.beginPath();x.ellipse(256,252,238,60,0,0,7);x.fillStyle=g;x.fill();x.lineWidth=10;x.strokeStyle=OUT;x.stroke();
      x.save();x.beginPath();x.ellipse(256,252,232,55,0,0,7);x.clip();x.strokeStyle='#cf9a37';x.lineWidth=4;for(const [rx,ry] of [[205,46],[168,37],[130,29]]){x.beginPath();x.ellipse(256,254,rx,ry,0,0,7);x.stroke()}x.restore();
      let g2=x.createLinearGradient(150,0,362,0);g2.addColorStop(0,'#f2cf75');g2.addColorStop(.5,'#fde59a');g2.addColorStop(1,'#eec063');
      x.beginPath();x.moveTo(148,252);x.bezierCurveTo(140,130,186,52,256,52);x.bezierCurveTo(326,52,372,130,364,252);x.closePath();x.fillStyle=g2;x.fill();x.lineWidth=10;x.strokeStyle=OUT;x.stroke();
      x.strokeStyle='#d8a944';x.lineWidth=4;for(const dx of [-52,-26,0,26,52]){x.beginPath();x.moveTo(256+dx*.9,78+Math.abs(dx)*.5);x.quadraticCurveTo(256+dx*1.35,150,256+dx*1.6,214);x.stroke()}
      x.beginPath();x.moveTo(146,214);x.quadraticCurveTo(256,262,366,214);x.lineTo(364,252);x.quadraticCurveTo(256,300,148,252);x.closePath();x.fillStyle='#e0463a';x.fill();x.lineWidth=8;x.strokeStyle='#7a2418';x.stroke();
      x.beginPath();x.moveTo(168,234);x.quadraticCurveTo(256,280,344,234);x.strokeStyle='#ff8a7c';x.lineWidth=4;x.stroke()};
    const flower=(x,cx,cy,R,n,pc,cc)=>{x.lineWidth=5;x.strokeStyle='#a8650d';for(let i=0;i<n;i++){const a=i/n*Math.PI*2;x.save();x.translate(cx+Math.cos(a)*R,cy+Math.sin(a)*R);x.rotate(a);x.beginPath();x.ellipse(0,0,R*.62,R*.34,0,0,7);x.fillStyle=pc;x.fill();x.stroke();x.restore()}
      x.beginPath();x.arc(cx,cy,R*.62,0,7);x.fillStyle=cc;x.fill();x.lineWidth=5;x.strokeStyle='#4a2a0c';x.stroke();x.fillStyle='#8a5a28';for(let i=0;i<9;i++){const a=i*2.4,rr=R*.1+i*R*.045;x.beginPath();x.arc(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr,3,0,7);x.fill()}};
    const sunhat=x=>{strawhat(x);x.lineWidth=5;x.strokeStyle='#2f6a22';for(const [lx,ly,rot] of [[318,262,.5],[420,214,-.4],[320,176,-.9]]){x.save();x.translate(lx,ly);x.rotate(rot);x.beginPath();x.ellipse(0,0,36,14,0,0,7);x.fillStyle='#5fb04a';x.fill();x.stroke();x.restore()}flower(x,368,208,44,12,'#ffd531','#7a4a1e')};
    const rose=(x,cx,cy,R)=>{x.lineWidth=6;x.strokeStyle='#7a1626';for(const [dx,dy,rr] of [[-R*.5,R*.1,R*.62],[R*.5,R*.1,R*.62],[0,-R*.2,R*.7]]){x.beginPath();x.arc(cx+dx,cy+dy,rr,0,7);x.fillStyle='#e8465a';x.fill();x.stroke()}
      x.beginPath();x.arc(cx,cy-R*.18,R*.5,0,7);x.fillStyle='#f06a7a';x.fill();x.lineWidth=5;x.stroke();x.beginPath();x.arc(cx,cy-R*.18,R*.28,.4,5.2);x.stroke();x.beginPath();x.arc(cx,cy-R*.18,R*.12,0,7);x.stroke()};
    const rosecrown=x=>{x.lineCap='round';x.lineJoin='round';x.strokeStyle='#2f6a22';x.lineWidth=46;x.beginPath();x.ellipse(256,258,214,50,0,0,Math.PI,false);x.stroke();x.strokeStyle='#4f9b4a';x.lineWidth=34;x.beginPath();x.ellipse(256,258,214,50,0,0,Math.PI,false);x.stroke();
      x.lineWidth=5;x.strokeStyle='#2f6a22';for(let i=0;i<9;i++){const a=Math.PI*(i+.5)/9,px=256+Math.cos(a)*214,py=258+Math.sin(a)*50;x.save();x.translate(px,py);x.rotate(a+Math.PI/2+(i%2?.5:-.5));x.beginPath();x.ellipse(0,-22,12,26,0,0,7);x.fillStyle=i%2?'#6fbf5a':'#5aa648';x.fill();x.stroke();x.restore()}
      rose(x,100,262,40);rose(x,256,300,48);rose(x,412,262,40)};
    const mkImg=async fn=>{const c=mk(),x=c.getContext('2d');fn(x);const wb=await new Promise(r=>c.toBlob(r,'image/webp',.95));return await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(wb)})};
    return JSON.stringify({strawhat:await mkImg(strawhat),sunhat:await mkImg(sunhat),rosecrown:await mkImg(rosecrown)})})()` });
  if (!r.result || r.result.exceptionDetails) { console.log('ERR', JSON.stringify(r.result && r.result.exceptionDetails || r)); p.kill(); process.exit(1); }
  const o = JSON.parse(r.result.result.value); for (const [k, v] of Object.entries(o)) { fs.writeFileSync(`assets/hat-${k}.webp`, Buffer.from(v.split(',')[1], 'base64')); console.log('assets/hat-' + k + '.webp'); }
  p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
