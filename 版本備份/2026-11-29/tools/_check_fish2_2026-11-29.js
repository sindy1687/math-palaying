const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9393', '--user-data-dir=' + path.join(__dirname, 'results', '_cf2' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9393/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(6500);
  for (const s of [
    `(function(){const s=document.getElementById('splash');if(s)s.style.display='none';ST.avatar='bear';ST.name='小測';ST.grade=4;ST.lbCode='X';ST.nameLocked=1;ST.leaves=999;delete ST.fish;save();return 1})()`,
    // 同一 opId 重試（重新讀取狀態驗證）
    `(function(){const u0=fishToday().used,t0=fishToday().total,lv0=ST.leaves;const r1=fishSettle('retryX');const r2=fishSettle('retryX');const f=fishToday();return 'again='+r2.again+' sameSp='+(r1.op.sp===r2.op.sp)+' used1='+(f.used===u0+1)+' lvOnce='+(ST.leaves===lv0-FISH_COST+(r1.op.gain||0))+' dexOnce='+(f.total===t0+(r1.op.hit?1:0))})()`,
    // 模擬另一分頁已用 6 次（直接寫 localStorage）→ 本分頁結算只能再 4 次
    `(function(){const j=JSON.parse(localStorage.getItem(pkey(PL.cur)));j.fish.used=6;j.fish.day=fishDay();localStorage.setItem(pkey(PL.cur),JSON.stringify(j));
      let ok=0,out=0;for(let i=0;i<8;i++){const r=fishSettle('tab'+i);r.ok?ok++:out++}
      return 'settled='+ok+' blocked='+out+' used='+fishToday().used+'(≤10)'})()`,
    // 背包圖鑑品項有魚
    `(function(){openBag('keep')||openBag();const e=bagEntries().find(x=>x.id==='fishdex');return 'dexInBag='+(e?e.q:'none')})()`,
  ]) console.log('  ', await ev(s));
  ws.close(); p.kill(); process.exit(0);
})();
