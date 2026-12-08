// 全站圖片健檢：CDP Network 收集所有 assets/ 4xx + 跑過主要畫面
const { spawn } = require('child_process'); const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9397', '--window-size=430,930', '--user-data-dir=' + path.join(__dirname, 'results', '_ci' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9397/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; const bad = {};
  ws.onmessage = m => { const d = JSON.parse(m.data);
    if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; }
    else if (d.method === 'Network.responseReceived' && d.params.response.status >= 400 && d.params.response.url.includes('assets/')) bad[d.params.response.url.split('assets/')[1]] = d.params.response.status;
    else if (d.method === 'Network.loadingFailed' && d.params.errorText !== 'net::ERR_ABORTED') bad['?'] = (bad['?'] || '') + ' fail';
  };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + ((r.result.exceptionDetails.exception || {}).description || '').slice(0, 200); return r.result.result.value; };
  await send('Network.enable'); await send('Page.enable');
  await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(5000);
  // 掃 sprite 裡所有 <image href>（sc-* 圖庫）＋逐一測試
  console.log('sprite check:', await ev(`(async()=>{const hs=[...document.querySelectorAll('svg image, image')].map(i=>i.getAttribute('href')||i.getAttribute('xlink:href')).filter(u=>u&&!u.startsWith('#')&&!u.startsWith('data:'));const bad=[];for(const u of new Set(hs)){try{const im=new Image();im.src=u;await im.decode();}catch(e){bad.push(u)}}return hs.length+' refs / bad:'+JSON.stringify(bad)})()`));
  const seq = [
    ['world', `goWorld()`], ['farm', `goFarm()`],
    ['farm seeds', `(()=>{$('#fSeeds').click();return 1})()`],
    ['farm shop', `openShop('FARM')`],
    ['close+deco', `(()=>{closeModal&&closeModal();const F=farmData();F.deco={fence:1,lamp:1};openFarmDeco();return 1})()`],
    ['bag all', `(()=>{closeModal&&closeModal();openBag('all');return 1})()`],
    ['bag use', `openBag('use')`], ['bag teach', `openBag('teach')`], ['bag pet', `openBag('pet')`], ['bag furn', `openBag('furn')`],
    ['pond', `(()=>{closeModal&&closeModal();fishOpen();return 1})()`],
    ['pond dex', `(()=>{const b=$('#fdex');b&&b.click();return 1})()`],
    ['house', `(()=>{closeModal&&closeModal();goHouse&&goHouse();return 1})()`],
    ['gacha', `(()=>{closeModal&&closeModal();typeof gachaOpen==='function'&&gachaOpen();return 1})()`],
    ['mb preview', `(()=>{closeModal&&closeModal();if(typeof mbSetPrev==='function'){mbSetPrev(1218);}if(typeof mbSceneGo==='function')mbSceneGo('market');return 1})()`],
    ['mb ball', `(()=>{if(typeof mbSceneGo==='function')mbSceneGo('ball');return 1})()`],
    ['mb exit', `(()=>{if(typeof mbSetPrev==='function')mbSetPrev(0);closeModal&&closeModal();goHome&&goHome();return 1})()`],
  ];
  for (const [name, code] of seq) { const r = await ev(code); await sleep(1400); if (String(r).startsWith('EXC')) console.log(name, 'EXC', r); }
  await sleep(1200);
  console.log('=== 載入失敗的 assets ==='); const ks = Object.keys(bad); console.log(ks.length ? ks.map(k => `${k} → ${bad[k]}`).join('\n') : '（無）');
  ws.close(); p.kill(); process.exit(0);
})();
