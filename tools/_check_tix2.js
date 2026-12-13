// 驗證：上限+券→可釣；上限無券→out（先 save 讓 fishPull 讀到上限狀態）
const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9380;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=' + PORT, '--window-size=1200,800', '--user-data-dir=' + path.join(__dirname, 'results', '_tixprof' + Date.now()), 'http://localhost:8765/index.html'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:' + PORT + '/json')).json(); if (tabs.length) break } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, p2 = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: p2 })) });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify(r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable');
  for (let i = 0; i < 40; i++) { const ok = await ev(`typeof ST!=='undefined'&&typeof fishOpen==='function'`); if (ok === true) break; await sleep(400); }
  console.log(await ev(`(()=>{
ST.leaves=100;ST.items={fishtix:1};
ST.fish=Object.assign(fishSt(),{total:3,dex:{orange:{n:3,best:15}}});
fishToday().used=FISH_LIMIT;save();
const r1=fishSettle('op-tix-1');          // 上限＋1 券 → 應成功扣券
const after1={tix:ST.items.fishtix,leaves:ST.leaves,used:fishSt().used,hit:r1.op&&r1.op.hit,tixFlag:r1.op&&r1.op.tix};
const r2=fishSettle('op-tix-2');          // 上限＋0 券 → 應 out
const r3=(ST.leaves=0,fishToday().used=0,save(),fishSettle('op-tix-3')); // 未達上限但沒券沒錢 → poor
return JSON.stringify({r1ok:r1.ok,after1,r2,r3});
})()`));
  console.log('done'); p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
