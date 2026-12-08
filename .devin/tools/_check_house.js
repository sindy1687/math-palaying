const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function run(url, PORT, steps) {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, '--user-data-dir=' + path.join(__dirname, 'results', '_hprof' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url }); await sleep(3500);
  for (const s of steps) console.log('  ', await ev(s));
  ws.close(); p.kill();
}

(async () => {
  await run('http://localhost:8765/index.html', 9355, [
    // 建角色＋家具，直接進小屋（關掉可能出現的 modal）
    `(function(){ST.avatar='bear';ST.name='小測';ST.grade=4;ST.lbCode='K7QM-3XPA';ST.owned={bed:1,lamp:1,chair:1,painting:1};save();try{closeModal()}catch(e){}try{document.getElementById('mbox').classList.add('hidden')}catch(e){}goHouse();return 'goHouse ok'})()`,
    `(function(){return 'modes='+[...document.querySelectorAll('.hm')].map(b=>b.textContent.trim()).join(' | ')+' | clearBtn='+(!!document.getElementById('hClearAll'))+' | count='+((document.querySelector('.hcount')||{}).textContent||'')})()`,
    // 模擬背包拖放（未拖動=自動找位）
    `(function(){bagStart({clientX:0,clientY:0},'bed');bagEnd({clientX:0,clientY:0});return 'placed: list='+curList().length+' | undo='+HUNDO.length+' | undoBtn='+(!!document.getElementById('hUndoBtn'))+' | count='+document.querySelector('.hcount').textContent})()`,
    `(function(){bagStart({clientX:0,clientY:0},'lamp');bagEnd({clientX:0,clientY:0});return 'placed2: list='+curList().length+' | undo='+HUNDO.length})()`,
    // 還原一步
    `(function(){hUndo();return 'after undo: list='+curList().length+' | count='+document.querySelector('.hcount').textContent})()`,
    // 全部收回（確認流程）
    `(function(){document.getElementById('hClearAll').click();return 'confirm h2='+((document.querySelector('#mbox h2')||{}).textContent||'')})()`,
    `(function(){document.getElementById('hClearYes').click();return 'cleared: list='+curList().length+' | undo='+HUNDO.length})()`,
    // 還原全部收回
    `(function(){hUndo();return 'undo clear: list='+curList().length})()`,
    // 欣賞模式下背包區顯示提示、無裝飾鈕
    `(function(){HMODE='view';goHouse();return 'view mode: hint='+((document.querySelector('.hview')||{}).textContent||'').slice(0,20)+' | clearBtn='+(!!document.getElementById('hClearAll'))})()`,
  ]);
  process.exit(0);
})();
