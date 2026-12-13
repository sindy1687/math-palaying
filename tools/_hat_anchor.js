/* 為每個角色姿勢圖偵測「頭頂位置、頭寬」→ data/hat-anchors.js（帽子定位用）。需先開 node _srv.js
   frame px 座標：IMGCH／capy＝該張圖像素；CH_MAP＝大圖中 192×192 的格子內像素。輸出 [cx, headTop, headW, bboxBottom] */
const { spawn } = require('child_process'); const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9642; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, '--window-size=420,800', '--user-data-dir=' + path.resolve(__dirname, 'results', '_bd' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 50; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs && tabs.length) break; } catch (e) { } await sleep(300); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const P = {}; ws.onmessage = e => { const d = JSON.parse(e.data); if (d.id && P[d.id]) { P[d.id](d); delete P[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; P[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4500);
  const r = await send('Runtime.evaluate', { returnByValue: true, awaitPromise: true, expression: `(async()=>{
    const load=src=>new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(src);i.src=src});
    const analyse=(im,sx,sy,sw,sh)=>{const cv=document.createElement('canvas');cv.width=sw;cv.height=sh;const x=cv.getContext('2d',{willReadFrequently:true});x.drawImage(im,sx,sy,sw,sh,0,0,sw,sh);const A=x.getImageData(0,0,sw,sh).data;
      const row=new Array(sh).fill(0),minx=new Array(sh).fill(1e9),maxx=new Array(sh).fill(-1);
      for(let y=0;y<sh;y++)for(let xx=0;xx<sw;xx++)if(A[(y*sw+xx)*4+3]>80){row[y]++;if(xx<minx[y])minx[y]=xx;if(xx>maxx[y])maxx[y]=xx}
      let top=-1,bot=-1;for(let y=0;y<sh;y++)if(row[y]>=2){if(top<0)top=y;bot=y}
      if(top<0)return null;const H=bot-top+1;
      /* 身體上半部最寬的列寬（排除耳朵、帽尖） */
      let wmax=0;for(let y=top;y<top+H*.6;y++)wmax=Math.max(wmax,maxx[y]-minx[y]+1);
      let ht=top;for(let y=top;y<=bot;y++){if(maxx[y]-minx[y]+1>=wmax*.62){ht=y;break}}
      /* 頭寬：頭頂往下 12% 高度的列的平均寬；中心：同範圍不透明像素的 x 平均 */
      let sx2=0,sn=0,wsum=0,wn=0;for(let y=ht;y<ht+Math.max(4,H*.12)&&y<=bot;y++){wsum+=maxx[y]-minx[y]+1;wn++;for(let xx=minx[y];xx<=maxx[y];xx++){if(A[(y*sw+xx)*4+3]>80){sx2+=xx;sn++}}}
      return [Math.round(sx2/sn*10)/10,ht,Math.round(wsum/wn*10)/10,bot]};
    const out={};
    for(const [kind,M] of Object.entries(IMGCH)){const set=new Set(Object.values(M).flat());for(const i of set){const k='ch_'+kind+i,el=document.getElementById('sc-'+k);if(!el)continue;const im=await load(el.getAttribute('href'));out[k]=analyse(im,0,0,im.naturalWidth,im.naturalHeight)}}
    for(let i=0;i<40;i++){const k='capy'+i,el=document.getElementById('sc-'+k);if(!el)continue;const im=await load(el.getAttribute('href'));out[k]=analyse(im,0,0,im.naturalWidth,im.naturalHeight)}
    const sheet=await load(CH_SHEET);for(const [key,[rw,cl]] of Object.entries(CH_MAP)){out[key]=analyse(sheet,cl*192,rw*192,192,192)}
    return JSON.stringify(out)})()` });
  if (!r.result || r.result.exceptionDetails) { console.log('ERR', JSON.stringify(r.result && r.result.exceptionDetails || r)); p.kill(); process.exit(1); }
  const o = JSON.parse(r.result.result.value), keys = Object.keys(o);
  fs.writeFileSync('data/hat-anchors.js', '/* 由 tools/_hat_anchor.js 產生（勿手編）：每個姿勢圖的 [頭中心x, 頭頂y, 頭寬, 底部y]（圖內像素） */\nconst HAT_A = ' + JSON.stringify(o) + ';\n');
  console.log(keys.length + ' frames,', keys.filter(k => !o[k]).length + ' failed'); console.log(keys.slice(0, 6).map(k => k + ' ' + JSON.stringify(o[k])).join('\n'));
  p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
