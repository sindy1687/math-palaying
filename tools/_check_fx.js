// 驗證裝備徽章特效 badgeFx + sfx('equip') + 錨定位置
const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9350', '--mute-audio', '--user-data-dir=' + path.join(__dirname, 'results', '_fprof' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9350/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(3500);
  for (const s of [
    `'badgeFx=' + typeof badgeFx`,
    `(()=>{badgeFx(document.body);return 'called'})()`,
    `(async()=>{await new Promise(r=>setTimeout(r,200));return 'fx elements='+document.querySelectorAll('.bgfx').length+' stars='+document.querySelectorAll('.bgfx i').length+' ring='+document.querySelectorAll('.bgfx .bgring').length})()`,
    `(()=>{const w=document.querySelector('.bgfx');const s=getComputedStyle(w);return 'pos='+s.position+' z='+s.zIndex})()`,
    `(()=>{try{sfx('equip');return 'sfx ok'}catch(e){return 'sfx ERR '+e}})()`,
    `(async()=>{await new Promise(r=>setTimeout(r,1400));return 'after fade='+document.querySelectorAll('.bgfx').length})()`,
    `(()=>{const d=document.createElement('div');d.style.cssText='position:fixed;left:100px;top:200px;width:50px;height:60px';document.body.appendChild(d);badgeFx(d);const w=document.querySelector('.bgfx');return 'anchored at '+w.style.left+','+w.style.top+' (expect 125px,230px)'})()`,
  ]) console.log('  ', await ev(s));
  ws.close(); p.kill(); process.exit(0);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
