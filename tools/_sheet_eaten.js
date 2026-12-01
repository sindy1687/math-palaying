const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const files = ['assets/engine.webp','assets/chair.webp','assets/food_bread.webp','assets/food_carrot.webp','assets/food_dogtreat.webp','assets/ic_scarf.webp','assets/item_seedling.webp','assets/mat_key.webp','assets/mat_spice.webp','assets/mb/fw_4.webp'];
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9441', '--window-size=1400,1600',
    '--user-data-dir=' + path.join(__dirname, 'results', '_sh' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9441/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result && r.result.result ? r.result.result.value : undefined; };
  await send('Page.enable');
  await send('Page.navigate', { url: 'http://localhost:8765/tools/linecut/sticker.html' }); await sleep(1500);
  // 每張：棋盤上畫 原圖|新圖(放大)+alpha 統計
  const stats = await ev(`(async()=>{
    document.body.innerHTML='<div id="grid" style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px;padding:6px;background:#eee;font:13px monospace"></div>';
    const g=document.getElementById('grid');const out=[];
    const load=u=>new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>rej(0);im.src=u});
    for(const f of ${JSON.stringify(files)}){
      const flat=f.replace(/\//g,'__');
      const a=await load('/tools/results/_orig/'+flat);
      const b=await load('/'+f);
      // alpha 統計
      const al=im=>{const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;
        const x=c.getContext('2d');x.drawImage(im,0,0);const d=x.getImageData(0,0,c.width,c.height).data;
        let s=0,t=0,z=0;for(let i=3;i<d.length;i+=4){if(d[i]>=200)s++;else if(d[i]>=16)t++;else z++}
        return{s,t,z,n:c.width*c.height}};
      const A=al(a),B=al(b);
      out.push({f,orig:(A.s/A.n).toFixed(2)+'/'+(A.t/A.n).toFixed(2),cur:(B.s/B.n).toFixed(2)+'/'+(B.t/B.n).toFixed(2)});
      const cell=document.createElement('div');cell.style.cssText='border:1px solid #999;background:#fff;padding:4px;overflow:hidden';
      const row=document.createElement('div');row.style.cssText='display:flex;gap:4px;height:230px';
      const i1=document.createElement('img');i1.src=a.src;i1.style.cssText='flex:1;min-width:0;object-fit:contain;background:repeating-conic-gradient(#ccc 0 25%,#fff 0 50%) 0 0/16px 16px';
      const i2=document.createElement('img');i2.src=b.src;i2.style.cssText=i1.style.cssText;
      row.append(i1,i2);cell.append(row);
      const t=document.createElement('div');t.textContent=f+'  原s/t='+A.s+'/'+A.t+' 新='+B.s+'/'+B.t;
      cell.append(t);g.append(cell);
    }
    window.scrollTo(0,0);return out;
  })()`);
  console.log(JSON.stringify(stats,null,0));
  await sleep(2000);
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(__dirname, 'results', '_eaten_zoom.png'), Buffer.from(shot.result.data, 'base64'));
  ws.close(); p.kill(); console.log('done');
})();
