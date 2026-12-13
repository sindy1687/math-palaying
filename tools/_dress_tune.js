/* 換裝定位調校截圖：只截少數角色 × 穿搭，方便微調 WEARS 的 w/ty/px/py 與 fit 覆寫。
   用法：node tools/_dress_tune.js  → tools/results/_dress_tune.png（需先開 node _srv.js） */
const { spawn } = require('child_process'); const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9471;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, '--window-size=900,1250', '--user-data-dir=' + path.resolve(__dirname, 'results', '_dt' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 50; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs && tabs.length) break; } catch (e) { } await sleep(300); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const P = {};
  ws.onmessage = e => { const d = JSON.parse(e.data); if (d.id && P[d.id]) { P[d.id](d); delete P[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; P[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = x => send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }).then(r => r.result.result.value);
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' });
  for (let i = 0; i < 40; i++) { await sleep(500); const ok = await ev(`typeof animal==='function'&&typeof WEARS==='object'&&!document.getElementById('bootLoader')`); if (ok) break; }
  await sleep(800);
  await ev(`(async()=>{
    const d=document.createElement('div');d.id='dshot';d.style.cssText='position:fixed;inset:0;background:#fdf6e3;z-index:99999;padding:10px';
    const kinds=['kid','kidboy','bear','bunny'];
    const sets=['base','sunflower','lavender'];
    const fits=[{hat:'hat_sun'},{top:'over_sun'},{hat:'hat_sun',top:'over_sun',acc:'pin_sun'},{hat:'hat_lav',top:'shirt_lav',acc:'pin_lav'}];
    d.innerHTML='<h3>版型調校</h3><div style="display:flex;gap:8px;align-items:center;border-bottom:2px solid #d9bc86;padding:6px 0"><b style="font-size:11px">圓形頭像比較</b>'+kinds.map(k=>'<div style="text-align:center"><div style="width:96px;height:96px;border-radius:50%;border:2px solid #b99a68;overflow:hidden;background:#fdf6e3"><svg viewBox="'+(typeof avVB==='function'?avVB(k):'-48 -140 96 104')+'" width="96" height="96">'+animal(k,0,0,1,{cls:'',set:'sunflower'})+'</svg></div><div style="font-size:10px">'+k+' 頭像</div></div>').join('')+'</div>'
      +'<div style="font-size:12px;font-weight:800;padding:4px 0">小森：equippedSet 切換（動物不受影響）</div>'+sets.map(s=>'<div style="display:flex;gap:6px;align-items:flex-end;border-bottom:1px solid #d9bc86">'+kinds.map(k=>'<div style="text-align:center"><svg viewBox="-80 -148 160 160" width="150" height="150">'+animal(k,0,0,1.25,{cls:'',set:s})+'</svg><div style="font-size:11px">'+k+' '+s+'</div></div>').join('')+'</div>').join('')
      +'<div style="font-size:12px;font-weight:800;padding:4px 0">動物疊裝（o.wear 調校用）</div>'+fits.map(f=>'<div style="display:flex;gap:6px;align-items:flex-end;border-bottom:1px solid #d9bc86">'+['bear','bunny','cat','frog'].map(k=>'<div style="text-align:center"><svg viewBox="-95 -195 190 208" width="180" height="198">'+animal(k,0,0,1.25,{cls:'',wear:f})+'</svg><div style="font-size:11px">'+k+' '+(Object.values(f).join('+')||'素身')+'</div></div>').join('')+'</div>').join('');
    document.body.appendChild(d);return 1})()`);
  await sleep(700);
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(__dirname, 'results', '_dress_tune.png'), Buffer.from(shot.result.data, 'base64'));
  console.log('shot → tools/results/_dress_tune.png');
  ws.close(); p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
