/* 作物五階段圖智慧裁切：掃欄位密度分群，黏住的從密度最低點切開，
   再借用 tools/linecut/sticker.html 的去背/置中/輸出流程。
   用法：node tools/_cropcut.js <圖> --n=5 --prefix=x --outdir=dir --out=240x240
   需先開 `node _srv.js`（8765）。 */
const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const A = {};
process.argv.slice(2).forEach(x => { const m = x.match(/^--([a-zA-Z]+)(?:=(.*))?$/); if (m) A[m[1]] = m[2] === undefined ? true : m[2]; else A._in = x; });
if (!A._in) { console.log('usage: node tools/_cropcut.js <img> --n=5 --prefix=x --outdir=dir --out=240x240'); process.exit(1); }
const PORT = +A.port || 9437;
const IN = path.resolve(A._in);
const OUTDIR = path.resolve(A.outdir || path.dirname(IN));
const PREFIX = A.prefix || path.basename(IN).replace(/\.[^.]+$/, '') + '_';
const WANT = +A.n || 5;
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=' + PORT, '--user-data-dir=' + path.join(__dirname, 'results', '_cc' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable');
  await send('Page.navigate', { url: 'http://localhost:8765/tools/linecut/sticker.html' });
  await sleep(2500);
  const b64 = fs.readFileSync(IN).toString('base64');
  const [ow, oh] = String(A.out || '240x240').split('x').map(Number);
  const r = await ev(`(async()=>{
    const $=s=>document.getElementById(s);
    loadImageFromURL('data:${/\.jpe?g$/i.test(IN) ? 'image/jpeg' : 'image/png'};base64,${b64}');
    await new Promise(r=>{const t=setInterval(()=>{if(state.img){clearInterval(t);r()}},80)});
    $('outW').value=${ow};$('outH').value=${oh};$('margin').value=8;
    $('tolerance').value=30;$('optRemoveBg').checked=true;$('optTrim').checked=true;
    const W=state.img.width,H=state.img.height;
    const cv=document.createElement('canvas');cv.width=W;cv.height=H;
    const cx=cv.getContext('2d');cx.drawImage(state.img,0,0);
    const d=cx.getImageData(0,0,W,H).data;
    const MANUAL=${JSON.stringify(A.rects ? A.rects.split(',').map(Number) : null)};
    if(MANUAL){const edges=[-1].concat(MANUAL,[state.img.width-1]);state.detected=edges.slice(1).map((x,i)=>({x:edges[i]+1,y:0,w:x-edges[i],h:state.img.height}));}
    else{
    // 錨點：只掃底部 60%~95% 的土壤帶（土堆實心、深色，分群最穩）
    const y0=Math.floor(H*0.6),y1=Math.floor(H*0.95);
    const occ=new Array(W).fill(0);
    for(let x=0;x<W;x++)for(let y=y0;y<y1;y++){const i=(y*W+x)*4;if(!(d[i]>235&&d[i+1]>235&&d[i+2]>235))occ[x]++;}
    let cls=[],s=-1;
    for(let x=0;x<W;x++){if(occ[x]>0){if(s<0)s=x}else if(s>=0){cls.push([s,x-1]);s=-1}}
    if(s>=0)cls.push([s,W-1]);
    let mg=cls.length?[cls[0]]:[];
    for(let i=1;i<cls.length;i++){const p=mg[mg.length-1];if(cls[i][0]-p[1]<15)p[1]=cls[i][1];else mg.push(cls[i]);}
    // 土堆太多→把間隔最小的相鄰群合併；太少→從最寬群的最低密度點切開
    while(mg.length>${WANT}){let gi=0,g=1e9;for(let i=0;i<mg.length-1;i++){const gp=mg[i+1][0]-mg[i][1];if(gp<g){g=gp;gi=i}}mg.splice(gi,2,[mg[gi][0],mg[gi+1][1]]);}
    while(mg.length<${WANT}){
      let wi=0;for(let i=0;i<mg.length;i++)if(mg[i][1]-mg[i][0]>mg[wi][1]-mg[wi][0])wi=i;
      const[a,b]=mg[wi],pad=Math.floor((b-a)*0.18);let cut=a+pad+1,best=1e9;
      for(let x=a+pad;x<b-pad;x++){const o=occ[x]+(occ[x-1]||0)+(occ[x+1]||0);if(o<best){best=o;cut=x}}
      mg.splice(wi,1,[a,cut-1],[cut,b]);
    }
    // 分界＝相鄰土堆間白縫的中點（滴水壺等超出土堆的上緣物件仍歸原格）
    const bounds=[0];
    for(let i=0;i<mg.length-1;i++)bounds.push(Math.round((mg[i][1]+mg[i+1][0])/2));
    bounds.push(W-1);
    state.detected=mg.map((m,i)=>({x:bounds[i],y:0,w:bounds[i+1]-bounds[i]+1,h:H}));
    }
    state.results.length=0;renderResults&&renderResults();
    document.getElementById('gridCropBtn').click();
    return JSON.stringify({rects:state.detected,results:state.results.length});
  })()`);
  if (String(r).startsWith('EXC')) { console.log('crop failed:', r); ws.close(); p.kill(); process.exit(1); }
  const meta = JSON.parse(r);
  console.log('rects:', JSON.stringify(meta.rects), 'cropped:', meta.results);
  const datas = await ev(`state.results.map(r=>r.canvas.toDataURL('image/webp',0.95))`);
  fs.mkdirSync(OUTDIR, { recursive: true });
  datas.forEach((d, i) => {
    const f = path.join(OUTDIR, PREFIX + String(i + 1).padStart(2, '0') + '.webp');
    fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64'));
    console.log('ok', f, fs.statSync(f).size + 'B');
  });
  ws.close(); p.kill(); process.exit(0);
})();
