// 效能量測：開無頭 Chrome，量每個畫面的 longtask、DOM 節點數、CSS 動畫數、icNode/MutationObserver 耗時
const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function run() {
  const PORT = 9377;
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, '--user-data-dir=' + path.join(__dirname, 'results', '_perf' + Date.now()), '--window-size=1280,800', 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };

  await send('Page.enable');
  await send('Page.navigate', { url: 'http://localhost:8765/index.html' });
  await sleep(4000);

  // 裝探針 + 建立測試角色跳過登入
  await ev(`(function(){
    window.__LT=[]; new PerformanceObserver(l=>{for(const e of l.getEntries())__LT.push({d:e.duration,n:e.name,t:e.startTime})}).observe({entryTypes:['longtask']});
    // 包裝 icNode 計時
    if (typeof icNode==='function'){ const _ic=icNode; window.__icMs=0; window.__icN=0; window.icNode=function(r){const t=performance.now();const o=_ic(r);__icMs+=performance.now()-t;__icN++;return o;}; }
    // 包裝 AM.tick
    if (typeof AM!=='undefined'&&AM.tick){ const _t=AM.tick.bind(AM); window.__amMs=0; window.__amN=0; AM.tick=function(){const t=performance.now();const o=_t();__amMs+=performance.now()-t;__amN++;return o;}; }
    // 假存檔
    localStorage.setItem('math-forest-village-v1', JSON.stringify({name:'測試',avatar:'bunny',leaves:100,best:{},badges:{},rec:{},owned:{bed:1,table:1,pot:1},placed:[]}));
    return 'ok';
  })()`);

  // 重新載入讓存檔生效
  await send('Page.navigate', { url: 'http://localhost:8765/index.html' });
  await sleep(4500);
  await ev(`(function(){
    window.__LT=[]; new PerformanceObserver(l=>{for(const e of l.getEntries())__LT.push({d:e.duration,n:String(e.name),t:Math.round(e.startTime)})}).observe({entryTypes:['longtask']});
    if (typeof icNode==='function'){ const _ic=icNode; window.__icMs=0; window.__icN=0; window.icNode=function(r){const t=performance.now();const o=_ic(r);__icMs+=performance.now()-t;__icN++;return o;}; }
    if (typeof AM!=='undefined'&&AM.tick){ const _t=AM.tick.bind(AM); window.__amMs=0; window.__amN=0; AM.tick=function(){const t=performance.now();const o=_t();__amMs+=performance.now()-t;__amN++;return o;}; }
    // 關掉會擋畫面的 modal
    try{ closeModal(); }catch(e){}
    return 'ok';
  })()`);
  await sleep(500);

  const snap = async label => {
    const r = await ev(`(function(){
      var r={};
      r.screen = typeof SCREEN!=='undefined'?SCREEN:'?';
      r.nodes = document.getElementsByTagName('*').length;
      r.anims = document.getAnimations ? document.getAnimations().length : -1;
      r.svgNodes = document.querySelectorAll('svg *').length;
      r.imgN = document.images.length;
      r.icMs = Math.round(window.__icMs||0); r.icN = window.__icN||0;
      r.amMs = Math.round(window.__amMs||0); r.amN = window.__amN||0;
      r.lt = (window.__LT||[]).slice(); r.ltN = r.lt.length; r.ltMs = Math.round(r.lt.reduce((a,x)=>a+x.d,0));
      window.__LT=[]; window.__icMs=0; window.__icN=0; window.__amMs=0; window.__amN=0;
      return JSON.stringify(r);
    })()`);
    console.log(`\n=== ${label} ===\n`, r);
  };

  await sleep(8000); // 首頁觀察 8 秒
  await snap('home(村莊)');

  // 大地圖
  await ev(`(function(){ if(typeof goWorld==='function') goWorld(); return SCREEN; })()`);
  await sleep(8000);
  await snap('world(大地圖)');

  // 小屋
  await ev(`(function(){ if(typeof goHouse==='function'){goHouse();return SCREEN;} if(typeof openHouse==='function'){openHouse();return SCREEN;} return 'no fn:'+Object.keys(window).filter(k=>/house/i.test(k)).join(','); })()`);
  await sleep(8000);
  await snap('house(小屋)');

  // 釣魚池塘
  await ev(`(function(){ try{ if(typeof fishPond==='function') fishPond(); else if(typeof fpOpen==='function') fpOpen(); else { const fns=Object.keys(window).filter(k=>/pond|fish/i.test(k)); return 'candidates:'+fns.join(',');} return SCREEN;}catch(e){return 'ERR '+e.message} })()`);
  await sleep(8000);
  await snap('pond(釣魚)');

  ws.close(); p.kill(); process.exit(0);
}
run().catch(e => { console.error(e); process.exit(1); });
