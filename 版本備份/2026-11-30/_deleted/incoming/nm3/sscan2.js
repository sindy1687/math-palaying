const { spawn } = require('child_process'); const path = require('path'), os = require('os');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9500 + Math.floor(Math.random()*300), sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const [src, x, y, w, h, verb] = process.argv.slice(2);
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--user-data-dir=${path.join(os.tmpdir(), 'pdfr-' + Date.now())}`, `--remote-debugging-port=${PORT}`, 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m2, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m2, params: pr })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0,300)); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/incoming/nm3/crop.html' });
  for (let i = 0; i < 30 && !(await ev('window.shapeScan2?1:0')); i++) await sleep(300);
  const o = JSON.parse(await ev(`shapeScan2('pages/${src}',${x},${y},${w},${h})`));
  console.log('cols', JSON.stringify(o.colL)); console.log('rows', JSON.stringify(o.rowL));
  if (verb) o.cells.forEach((r, i) => console.log(('' + i).padStart(2), r.join(''), '|', o.fr[i].join(' ')));
  o.shapes.forEach((sh, i) => { const S = new Set(sh.map(([r, c]) => r + ',' + c)); let per = 0;
    for (const [r, c] of sh) for (const [dr, dc] of [[1,0],[-1,0],[0,1],[0,-1]]) if (!S.has((r+dr) + ',' + (c+dc))) per++;
    const rs = sh.map(a => a[0]), cs = sh.map(a => a[1]), r1 = Math.min(...rs), c1 = Math.min(...cs);
    const bmp = {}; sh.forEach(([r, c]) => { bmp[r - r1] = (bmp[r - r1] || ''); });
    const rows = []; for (let r = Math.min(...rs); r <= Math.max(...rs); r++) { let s = '';
      for (let c = c1; c <= Math.max(...cs); c++) s += S.has(r + ',' + c) ? '1' : '0'; rows.push(s); }
    console.log(`shape${i+1} cells=${sh.length} per=${per} box r${r1}-${Math.max(...rs)} c${c1}-${Math.max(...cs)} map=${JSON.stringify(rows)}`); });
  ws.close(); p.kill(); process.exit(0);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
