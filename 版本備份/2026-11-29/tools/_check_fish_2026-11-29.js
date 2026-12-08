const { spawn } = require('child_process');
const path = require('path'); const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9394', '--window-size=900,1300', '--user-data-dir=' + path.join(__dirname, 'results', '_cf' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9394/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  const shot = async n => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(__dirname, 'results', n), Buffer.from(r.result.data, 'base64')); console.log('saved', n); };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(6500);
  for (const s of [
    // 準備
    `(function(){const s=document.getElementById('splash');if(s)s.style.display='none';ST.avatar='bear';ST.name='小測';ST.grade=4;ST.lbCode='X';ST.nameLocked=1;ST.leaves=999;delete ST.fish;save();fishOpen();return 'rem='+document.getElementById('frem').textContent+'|'+document.getElementById('frem').parentElement.textContent})()`,
    // 十次結算（含 first 必中）→ 0/10，第 11 次擋下
    `(function(){let log='';for(let i=0;i<10;i++){const r=fishSettle('t'+i);log+=(r.ok?'1':'0')}const f=fishToday();const r11=fishSettle('t10');return 'casts='+log+' used='+f.used+' rem='+Math.max(0,FISH_LIMIT-f.used)+' block11='+(r11.why||'no')+' dex='+Object.keys(f.dex).length+' total='+f.total+' left='+ST.leaves})()`,
    // 按鈕顯示已用完
    `(function(){fishOpen();return 'btn='+document.getElementById('fcast').textContent+'|dis='+document.getElementById('fcast').disabled+'|rem='+document.getElementById('frem').textContent})()`,
    // 連點：busy 擋掉第二次 fishCast（模擬快速點兩下）
    `(function(){const f=fishToday();f.used=0;f.dex={};f.total=0;f.lastOp=null;save();ST.leaves=999;fishOpen();FP.state='idle';fpAct();const u1=fishToday().used;fpAct();fpAct();const u2=fishToday().used;return 'afterClick='+u1+' multi='+u2+' state='+FP.state})()`,
    // 同一 opId 重試：不重抽不重扣不重發
    `(function(){fpClear();FP.state='idle';const f=fishToday();const dexN=f.total,lv=ST.leaves,u=f.used;const r1=fishSettle('retryX');const r2=fishSettle('retryX');return 'again='+r2.again+' sameSp='+(r1.op.sp===r2.op.sp)+' usedSame='+(f.used===u+1)+' leavesSame='+(ST.leaves===lv-(r1.op.hit?FISH_COST-(r1.op.gain||0):FISH_COST))+' dexSame='+(f.total===dexN+1)})()`,
    // 寫入失敗 → 全部回滾
    `(function(){const f=fishToday();const u=f.used,lv=ST.leaves,t=f.total;const _s=save;window.save=()=>false;const r=fishSettle('failX');window.save=_s;return 'ok='+r.ok+' why='+r.why+' usedBack='+(f.used===u)+' lvBack='+(ST.leaves===lv)+' totalBack='+(f.total===t)})()`,
    // 跨台灣午夜：改 day 為昨天 → fishToday 重置 10/10
    `(function(){const f=fishSt();f.day='2000-01-01';f.used=9;const g=fishToday();return 'day='+g.day+' used='+g.used+' rem='+Math.max(0,FISH_LIMIT-g.used)})()`,
    // 中途中斷（有 lastOp 未放生）→ 重新開啟補播領取卡
    `(function(){const f=fishToday();f.used=0;f.lastOp=null;save();ST.leaves=999;const r=fishSettle('reopen1');fishOpen();return 'hit='+r.op.hit+' state='+FP.state+' card='+(!!document.querySelector('#fq .fp-catch')||document.getElementById('fq').textContent.slice(0,20))})()`,
  ]) console.log('  ', await ev(s));
  await shot('_fish_out.png');
  ws.close(); p.kill(); process.exit(0);
})();
