/* 破圖審計：比對 git 原圖 vs 裁後圖，找出主體被去背吃掉的圖片 */
const { spawn, execSync } = require('child_process');
const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ROOT = path.resolve(__dirname, '..');
const ORIG = path.join(__dirname, 'results', '_orig');

// 1) 收集被修改的圖檔 + 倒出原版
const list = execSync('git status --porcelain assets/', { cwd: ROOT }).toString().split('\n')
  .filter(l => l.startsWith(' M')).map(l => l.slice(3).trim())
  .filter(f => /\.(webp|png|jpg|gif)$/i.test(f) && fs.existsSync(path.join(ROOT, f)));
fs.mkdirSync(ORIG, { recursive: true });
const jobs = [];
for (const f of list) {
  const flat = f.replace(/\//g, '__');
  const dst = path.join(ORIG, flat);
  try { fs.writeFileSync(dst, execSync('git show HEAD:' + f, { cwd: ROOT, maxBuffer: 1e8 })); }
  catch (e) { continue; }
  jobs.push({ f, flat });
}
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
          // 嚴格內容：tol=3 不屬於背景且不透明 = 主體
          const t2s=3*3*3;let strict=0;
          const smask=new Uint8Array(w*h);
          for(let i=0;i<w*h;i++){const p=i*4;
            if(px[p+3]>=128){const dr=px[p]-bg[0],dg=px[p+1]-bg[1],db=px[p+2]-bg[2];
              if(dr*dr+dg*dg+db*db>t2s){strict++;smask[i]=1}}}
          // 重跑去背
          floodClear(d,bg,15);
          let lost=0,lostIn=0;
          const box=contentBox(d,bg,15,true);
          for(let i=0;i<w*h;i++){
            if(smask[i]&&px[i*4+3]<16){
              lost++;
              if(box){const cx=i%w,cy=(i-cx)/w;
                if(cx>=box.x&&cx<box.x+box.w&&cy>=box.y&&cy<box.y+box.h)lostIn++}
            }
          }
          out.push({f:j.f,strict,lost,lostIn,boxArea:box?box.w*box.h:0,wh:w+'x'+h});
        }catch(e){out.push({f:j.f,err:String(e)})}
      }
      return out;
    })()`);
    if (typeof res === 'string') { console.log('EVERR', res); break; }
    for (const r of res) {
      if (r.err) { flag.push({ f: r.f, note: r.err }); continue; }
      const loss = r.strict ? r.lost / r.strict : 0;
      if ((loss > 0.08 && r.lost > 300) || loss > 0.25)
        flag.push({ f: r.f, loss: (loss * 100).toFixed(1) + '%', lost: r.lost, lostInBox: r.lostIn, strict: r.strict, wh: r.wh });
    }
    if (i % 150 === 0) console.log('  ...', i, '/', jobs.length);
  }
  ws.close(); p.kill();
  flag.sort((a, b) => parseFloat(b.loss || 0) - parseFloat(a.loss || 0));
  fs.writeFileSync(path.join(__dirname, 'results', '_eaten.json'), JSON.stringify(flag, null, 1));
  console.log('嫌疑破圖:', flag.length);
  flag.forEach(r => console.log(' ', r.f, r.loss || r.note, 'lost=' + (r.lost || '-')));
})();
