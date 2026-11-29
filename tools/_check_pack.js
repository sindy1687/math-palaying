const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9368', '--user-data-dir=' + path.join(__dirname, 'results', '_packprof' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9368/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(3500);
  for (const s of [
    // 舊存檔首次進入 → 自動發背包＋預設穿戴＋頭像疊圖
    `(function(){ST.avatar='bear';ST.name='小測';ST.grade=4;ST.lbCode='K7QM-3XPA';ST.nameLocked=1;ST.leaves=99999;delete ST.items;delete ST.equip;hud();return 'have='+(ST.items.forest_backpack===1)+' | worn='+(ST.equip.backpack===1)+' | avImg='+(!!document.querySelector('#meAvatar .pk-av'))+' | bagBtn='+(!!document.getElementById('bagBtn'))})()`,
    // 農場：角色旁有背包疊圖
    `(function(){goFarm();document.getElementById('mbox').classList.add('hidden');return 'pkfme='+(!!document.querySelector('.pk-fme'))+' | src='+(document.querySelector('.pk-fme')||{src:''}).src.split('/').pop()})()`,
    // 打開背包：物品格直接顯示、8 個分類鈕、第一格是森林背包
    `(function(){openBag();const cells=[...document.querySelectorAll('#bagGrid .bgc:not(.bge)')];return 'title='+document.querySelector('#mbox h2').textContent+' | cats='+document.querySelectorAll('[data-bc]').length+' | first='+cells[0].getAttribute('aria-label')+' | st='+cells[0].querySelector('.bgst').textContent+' | det='+(!!document.getElementById('bagDet'))})()`,
    // 點森林背包格 → 詳情有「卸下」鈕；卸下→穿戴中消失、疊圖消失；再穿戴回來
    `(function(){document.querySelector('[data-bg="forest_backpack"]').click();document.querySelector('#bagDet [data-bag]').click();const off=ST.equip.backpack===0&&!document.querySelector('#meAvatar .pk-av');document.querySelector('[data-bg="forest_backpack"]').click();document.querySelector('#bagDet [data-bag]').click();return 'unequip='+off+' | requip='+(ST.equip.backpack===1)+' | avBack='+(!!document.querySelector('#meAvatar .pk-av'))})()`,
    // 放進種子/收成/道具/家具 → 各自出現在對應分類
    `(function(){const F=farmData();F.seeds.carrot=3;F.seeds.tomato=2;F.barn.pumpkin=4;ST.items.dew=2;ST.items.sun=1;ST.items.fert=1;ST.items.rename=1;ST.owned.ch_wood=1;ST.owned.mirror=1;save();const cats={};bagEntries().forEach(e=>cats[e.cat]=(cats[e.cat]||0)+1);return JSON.stringify(cats)})()`,
    // 分類切換：種子格數＋點格亮起＋詳情顯示名稱與按鈕
    `(function(){openBag('seed');const seeds=document.querySelectorAll('#bagGrid .bgc:not(.bge)').length;const c=document.querySelector('#bagGrid .bgc');c.click();return 'seedCells='+seeds+' | lit='+document.querySelectorAll('#bagGrid .bgc.on').length+' | det='+document.querySelector('#bagDet b').textContent+' | act='+document.querySelector('#bagDet [data-bag]').textContent})()`,
    // 點「播種」→ 跳農場播種模式
    `(function(){document.querySelector('#bagDet [data-bag]').click();return 'screen='+SCREEN+' | mode='+FMODE})()`,
    // 點加速道具 → 農場加速模式；點肥料 → 施肥模式
    `(function(){openBag('use');document.querySelector('[data-bg="sun"]').click();document.querySelector('#bagDet [data-bag]').click();const m1=FMODE;openBag('use');document.querySelector('[data-bg="fert"]').click();document.querySelector('#bagDet [data-bag]').click();return 'boostMode='+m1+' | fertMode='+FMODE})()`,
    // 點家具 → 進小屋裝飾模式
    `(function(){openBag('furn');const n=document.querySelectorAll('#bagGrid .bgc:not(.bge)').length;const c=[...document.querySelectorAll('[data-bg^="fn:"]')][0];c.click();document.querySelector('#bagDet [data-bag]').click();return 'furnCells='+n+' | screen='+SCREEN+' | hmode='+HMODE})()`,
    // 小屋鏡子 → 背包疊圖
    `(function(){goHouse();closeModal();furnMirror({},{},{},{},0,0);return 'pkmir='+(!!document.querySelector('.pk-mir'))+' | modal='+document.querySelector('#mbox h2').textContent})()`,
    // 教具分類 16 件
    `(function(){closeModal();openBag('teach');const n=document.querySelectorAll('#bagGrid .bgc:not(.bge)').length;closeModal();return 'teach='+n})()`,
  ]) console.log('  ', await ev(s));
  ws.close(); p.kill(); process.exit(0);
})();
