/* 舞會市集/廣場場景背景圖＋年級寬版背景 載入檢查 */
const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9439', '--user-data-dir=' + path.join(__dirname, 'results', '_ms' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9439/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; const errs = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; }
    if (d.method === 'Runtime.exceptionThrown') errs.push((d.params.exceptionDetails.exception || {}).description || d.params.exceptionDetails.text); };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Page.navigate', { url: 'http://localhost:8765/' }); await sleep(4500);
  // 直接 fetch 四個場景圖確認存在
  console.log('files:', await ev(`(async()=>{const rs=await Promise.all(['assets/mb/mb_market.webp','assets/mb/mb_ball.webp','assets/mb/fw_2.webp','assets/mb/fw_3.webp'].map(u=>fetch(u).then(r=>r.status)));return rs.join(',')})()`));
  // 市集場景（開預覽模式）
  console.log('market:', await ev(`(async()=>{MB_PREV='1218';mbSceneGo('market');await new Promise(r=>setTimeout(r,400));
    const im=document.querySelector('.mbsc-bg');return im?('src='+im.src.slice(-24)+' natural='+im.naturalWidth+'x'+im.naturalHeight):'no-img'})()`));
  // 廣場場景
  console.log('plaza:', await ev(`(async()=>{mbSceneGo('plaza');await new Promise(r=>setTimeout(r,400));
    const im=document.querySelector('.mbsc-bg');return im?('src='+im.src.slice(-24)+' natural='+im.naturalWidth+'x'+im.naturalHeight):'no-img'})()`));
  // 年級寬版背景圖存在性
  console.log('grade-wide:', await ev(`(async()=>{const rs=await Promise.all([1,2,3,4,5,6,7,8,9].map(i=>fetch('assets/grade-wide-'+i+'.webp').then(r=>r.status)));return rs.join(',')})()`));
  console.log('errors:', errs.length ? errs : 'none');
  ws.close(); p.kill(); process.exit(0);
})();
