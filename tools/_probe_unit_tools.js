// 探測每個單元每一題實際打開的主要工具與換玩法：node tools/_probe_unit_tools.js → tools/results/_unit_tools.json
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9388, URL = pathToFileURL(path.resolve(__dirname, '..', 'index.html')).href;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--allow-file-access-from-files', `--remote-debugging-port=${PORT}`, '--user-data-dir=' + path.join(__dirname, 'results', '_prof_ut'), '--window-size=1400,1000', 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 60; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) { } await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  const rows = [];
  try {
    await send('Page.enable'); await send('Page.navigate', { url: URL }); await sleep(4000);
    console.log(await ev(`(async function(){try{ST.name=ST.name||'t';ST.nameLocked=true;save();}catch(e){} try{closeModal();}catch(e){} await loadMod('math-tools'); return 'ready '+!!window.TOOLS_READY})()`));
    const grades = (process.argv[2] || '1,2,3,4,5,6').split(',').map(Number);
    for (const g of grades) {
      const ids = JSON.parse(await ev(`JSON.stringify([].concat(...GMAP[${g}].map.map(id => GMAP[${g}].lv[id] ? GMAP[${g}].lv[id].sets.map(s => id + '|' + s) : [])))`));
      for (const pair of ids) { const [lid, set] = pair.split('|');
        const r0 = await ev(`(function(){try{ST.grade=${g};closeModal&&closeModal();startTask('${set}', false);return 'ok'}catch(e){return 'EXC '+e.message}})()`); await sleep(350);
        if (r0 !== 'ok') { console.log(g, lid, r0); continue; }
        const out = await ev(`(async function(){var o=[];if(typeof CUR==='undefined'||!CUR||!CUR.qs)return '[]';for(var i=0;i<CUR.qs.length;i++){try{CUR.i=i;showQ();}catch(e){continue}await new Promise(function(r){setTimeout(r,20)});var q=CUR.qs[i],B=BANK_BY[CUR.id]||{};var gm=[].map.call(document.querySelectorAll('#card .gmsw .gmb, .gmsw .gmb'),function(b){return b.dataset.tv});o.push({g:${g},lid:'${lid}',set:CUR.id,grp:B.group||'',title:B.title||'',i:i,kind:q.kind||'',mx:(typeof MX!=='undefined'&&MX.k)||'',tb:TB.k||'',sug:TB.sug||'',qtool:q.tool?q.tool.t:'',games:gm.filter(function(x,j){return gm.indexOf(x)===j}),t:(q.text||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').slice(0,60)});}return JSON.stringify(o)})()`);
        try { rows.push(...JSON.parse(out)); } catch (e) { console.log('parse fail', lid, String(out).slice(0, 160)); }
      }
      console.log('grade', g, 'rows so far', rows.length);
    }
  } catch (e) { console.log('ERR', e.message); }
  fs.mkdirSync(path.join(__dirname, 'results'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, 'results', '_unit_tools.json'), JSON.stringify(rows)); console.log('rows', rows.length);
  ws.close(); p.kill(); process.exit(0);
})();
