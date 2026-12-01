/* 破圖審計 v2：框內被清掉的原不透明像素（含白色主體）+ 覆蓋率 */
const { spawn, execSync } = require('child_process');
const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ROOT = path.resolve(__dirname, '..');
const ORIG = path.join(__dirname, 'results', '_orig');
const jobs = fs.readdirSync(ORIG).map(flat => ({ f: flat.replace(/__/g, '/'), flat }));
console.log('files:', jobs.length);
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9441',
    '--user-data-dir=' + path.join(__dirname, 'results', '_ea' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9441/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + (r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable');
  await send('Page.navigate', { url: 'http://localhost:8765/tools/linecut/sticker.html' }); await sleep(1500);
  const flag = [];
  const BATCH = 30;
  for (let i = 0; i < jobs.length; i += BATCH) {
    const batch = jobs.slice(i, i + BATCH);
    const res = await ev(`(async()=>{
      const load=u=>new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>rej('load');im.src=u});
      const out=[];
      for(const j of ${JSON.stringify(batch)}){
        try{
          const im=await load('/tools/results/_orig/'+j.flat);
          const w=im.naturalWidth,h=im.naturalHeight;if(!w){out.push({f:j.f,err:'decode'});continue}
          const c=document.createElement('canvas');c.width=w;c.height=h;
          const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);
          const d=x.getImageData(0,0,w,h),px=d.data;
          const bg=sampleBackground(d);
          // 原不透明 mask
          const om=new Uint8Array(w*h);let ocnt=0;
          for(let i=0;i<w*h;i++)if(px[i*4+3]>=128){om[i]=1;ocnt++}
          floodClear(d,bg,15);
          const box=contentBox(d,bg,15,true)||{x:0,y:0,w,h};
          let lostIn=0,kept=0;
          for(let i=0;i<w*h;i++){
            if(px[i*4+3]>=16)kept++;
            if(!om[i]||px[i*4+3]>=16)continue;
            const cx=i%w,cy=(i-cx)/w;
            if(cx>=box.x&&cx<box.x+box.w&&cy>=box.y&&cy<box.y+box.h)lostIn++;
          }
          const cov=kept/(box.w*box.h);
          out.push({f:j.f,ocnt,lostIn,kept,boxA:box.w*box.h,cov:+cov.toFixed(3),wh:w+'x'+h,bw:box.w,bh:box.h});
        }catch(e){out.push({f:j.f,err:String(e)})}
      }
      return out;
    })()`);
    if (typeof res === 'string') { console.log('EVERR', res); break; }
    for (const r of res) {
      if (r.err) { flag.push({ f: r.f, note: r.err }); continue; }
      const inLoss = r.ocnt ? r.lostIn / Math.min(r.ocnt, r.boxA) : 0;
      // 嫌疑：框內丟失率 >15%（主體有洞）或覆蓋率 <40%（大片空洞）
      if ((inLoss > 0.15 && r.lostIn > 400) || (r.cov < 0.4 && r.boxA > 3000))
        flag.push({ f: r.f, inLoss: (inLoss * 100).toFixed(1) + '%', cov: (r.cov * 100).toFixed(0) + '%', lostIn: r.lostIn, wh: r.wh, box: r.bw + 'x' + r.bh });
    }
    if (i % 150 === 0) console.log('  ...', i, '/', jobs.length);
  }
  ws.close(); p.kill();
  flag.sort((a, b) => parseFloat(b.inLoss || 0) - parseFloat(a.inLoss || 0));
  fs.writeFileSync(path.join(__dirname, 'results', '_eaten2.json'), JSON.stringify(flag, null, 1));
  console.log('嫌疑:', flag.length);
  flag.forEach(r => console.log(' ', r.f, 'loss=' + (r.inLoss || '-'), 'cov=' + (r.cov || '-'), r.note || ''));
})();
