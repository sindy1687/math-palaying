/* 「失蹤的聖誕星」支線端到端檢查：預覽模式走完五條線索→選端→點燈→按鈴→開箱 */
const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9440', '--user-data-dir=' + path.join(__dirname, 'results', '_xq' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9440/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; const errs = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; }
    if (d.method === 'Runtime.exceptionThrown') errs.push((d.params.exceptionDetails.exception || {}).description || d.params.exceptionDetails.text); };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Page.navigate', { url: 'http://localhost:8765/' }); await sleep(4500);

  console.log('assets:', await ev(`(async()=>{const rs=await Promise.all(['xq_fox','xq_bunny','xq_deer','xq_owl','xq_otter','xq_santa','xq_map_village','xq_map_tree','xq_map_port','xq_star'].map(n=>fetch('assets/mb/'+n+'.webp').then(r=>r.status)));return rs.join(',')})()`));
  console.log('furn:', await ev(`FURN.xqstar ? FURN.xqstar.name + '/' + typeof FURN.xqstar.draw + '/' + (SC_DIM.f_xqstar||[]).join('x') : 'missing'`));

  // 入口：舞會主頁應有 ⭐ 尋找聖誕星
  console.log('entry:', await ev(`(async()=>{MB_PREV='1218';mballPage();await new Promise(r=>setTimeout(r,200));return !!document.getElementById('mbXq')})()`));

  // 森林村：阿楓 → 線索1
  console.log('village:', await ev(`(async()=>{xqGo('village');await new Promise(r=>setTimeout(r,300));
    const npcs=[...document.querySelectorAll('.xqsc [data-xq]')].map(b=>b.dataset.xq).join(',');
    document.querySelector('[data-xq="fox"]').click();await new Promise(r=>setTimeout(r,100));
    const btn=document.getElementById('xqGM');btn&&btn.click();await new Promise(r=>setTimeout(r,100));
    document.getElementById('xqT').click();await new Promise(r=>setTimeout(r,100));
    return 'npcs='+npcs+' mark='+(ST.mball.xq.c.mark||0)})()`));
  // 雪米 → 線索2＋金鈴
  console.log('bunny:', await ev(`(async()=>{document.querySelector('[data-xq="bunny"]').click();await new Promise(r=>setTimeout(r,100));
    document.getElementById('xqGT').click();await new Promise(r=>setTimeout(r,100));
    document.getElementById('xqT').click();await new Promise(r=>setTimeout(r,100));
    return 'tree='+(ST.mball.xq.c.tree||0)+' bell='+(ST.mball.xq.bell||0)})()`));
  // 提前找麋鹿（沒拿鈴前應該不理人）已在 bell 之後；試先按燈沒線索 → toast
  // 星空古樹：鈴鈴 → 線索3；奧奧 → 線索4
  console.log('tree:', await ev(`(async()=>{xqGo('tree');await new Promise(r=>setTimeout(r,300));
    document.querySelector('[data-xq="deer"]').click();await new Promise(r=>setTimeout(r,100));
    document.getElementById('xqGB').click();await new Promise(r=>setTimeout(r,100));
    document.getElementById('xqT').click();await new Promise(r=>setTimeout(r,100));
    document.querySelector('[data-xq="owl"]').click();await new Promise(r=>setTimeout(r,100));
    document.getElementById('xqGP').click();await new Promise(r=>setTimeout(r,100));
    document.getElementById('xqT').click();await new Promise(r=>setTimeout(r,100));
    return 'bridge='+(ST.mball.xq.c.bridge||0)+' port='+(ST.mball.xq.c.port||0)})()`));
  // 月光港口：波波 → 線索5；點燈前先點 → 問端點；選錯端 → toast；選對 → 編號出現
  console.log('port:', await ev(`(async()=>{xqGo('port');await new Promise(r=>setTimeout(r,300));
    const lamps=document.querySelectorAll('.xqlamp').length;
    document.querySelector('[data-xq="otter"]').click();await new Promise(r=>setTimeout(r,100));
    document.getElementById('xqGL').click();await new Promise(r=>setTimeout(r,100));
    document.getElementById('xqT').click();await new Promise(r=>setTimeout(r,100));
    return 'lamps='+lamps+' lamp='+(ST.mball.xq.c.lamp||0)+' santa='+(document.querySelector('[data-xq="santa"]')?'shown':'hidden')})()`));
  console.log('wrongEnd:', await ev(`(async()=>{document.querySelector('.xqlamp').click();await new Promise(r=>setTimeout(r,150));
    const m=document.getElementById('xqEP');if(!m)return 'no-modal';
    m.click();await new Promise(r=>setTimeout(r,100));
    return 'end='+(ST.mball.xq.end||'none')+'(should be none)'})()`));
  console.log('rightEnd:', await ev(`(async()=>{document.querySelector('.xqlamp').click();await new Promise(r=>setTimeout(r,150));
    document.getElementById('xqET').click();await new Promise(r=>setTimeout(r,400));
    return 'end='+(ST.mball.xq.end||'none')+' numbered='+(document.querySelectorAll('.xqlamp b').length)})()`));
  console.log('wrongLamp:', await ev(`(async()=>{document.querySelectorAll('.xqlamp')[0].click();await new Promise(r=>setTimeout(r,150));
    return 'lit='+(ST.mball.xq.lit||0)+'(should be 0)'})()`));
  console.log('lamp3:', await ev(`(async()=>{document.querySelectorAll('.xqlamp')[2].click();await new Promise(r=>setTimeout(r,400));
    return 'lit='+(ST.mball.xq.lit||0)+' bell='+!!document.getElementById('xqBell')})()`));
  console.log('ring:', await ev(`(async()=>{for(let i=0;i<3;i++){const b=document.getElementById('xqBell');if(b)b.click();await new Promise(r=>setTimeout(r,300));}
    return 'ring='+(ST.mball.xq.ring||0)+' out='+(ST.mball.xq.out||0)+' santa='+!!document.querySelector('[data-xq="santa"]')})()`));
  console.log('ending:', await ev(`(async()=>{document.querySelector('[data-xq="santa"]').click();await new Promise(r=>setTimeout(r,150));
    document.getElementById('xqSO').click();await new Promise(r=>setTimeout(r,400));
    const done=ST.mball.xq.done||0,own=(ST.owned||{}).xqstar||0;
    document.getElementById('xqFin').click();await new Promise(r=>setTimeout(r,300));
    return 'done='+done+' owned.xqstar='+own+' screen='+SCREEN})()`));
  console.log('book:', await ev(`(async()=>{xqBook();await new Promise(r=>setTimeout(r,150));
    const n=document.querySelectorAll('.xqclue:not(.lock)').length;
    document.getElementById('xqBB').click();
    return 'clues-shown='+n+'/5'})()`));
  console.log('errors:', errs.length ? errs : 'none');
  ws.close(); p.kill(); process.exit(0);
})();
