// 從遊戲頁面把名稱表匯出成 data/level-names.js（teacher.html 用；關卡/題庫/徽章有改時重跑）
const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9371', '--user-data-dir=' + path.join(__dirname, 'results', '_dprof' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 60; i++) { try { tabs = await (await fetch('http://127.0.0.1:9371/json')).json(); if (tabs && tabs.length) break; } catch (e) {} await sleep(300); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails)); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4000);
  const data = await ev(`(()=>({
    areas: Object.fromEntries(Object.entries(AREAS).map(([k,v])=>[k,v.name||k])),
    banks: Object.fromEntries(Object.entries(BANK_BY).map(([k,v])=>[k,(v.group?v.group+'・':'')+(v.title||k)])),
    md: Object.fromEntries(Object.entries(MCAT).map(([k,v])=>[k,v.name||k])),
    z: (ZCAT||[]).map(v=>v.name)
  }))()`);
  const n = Object.keys(data.areas).length + Object.keys(data.banks).length + Object.keys(data.md).length + data.z.length;
  fs.writeFileSync(path.join(__dirname, '..', 'data', 'level-names.js'), '/* 由 tools/_dump_names.js 產生，勿手編 */\nwindow.MF_LVNAMES=' + JSON.stringify(data) + ';\n');
  console.log(`寫入 data/level-names.js：關卡 ${Object.keys(data.areas).length}、題庫 ${Object.keys(data.banks).length}、徽章 ${Object.keys(data.md).length}+${data.z.length}`);
  ws.close(); p.kill(); process.exit(0);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
