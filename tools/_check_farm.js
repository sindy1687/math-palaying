const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9367', '--user-data-dir=' + path.join(__dirname, 'results', '_farmprof' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9367/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(3500);
  for (const s of [
    // 準備角色 + 進農場
    `(function(){ST.avatar='bear';ST.name='小測';ST.grade=4;ST.lbCode='K7QM-3XPA';ST.nameLocked=1;ST.leaves=99999;save();goFarm();document.getElementById('mbox').classList.add('hidden');return 'farm='+SCREEN})()`,
    // 頂部種子列：三個按鈕、說明與種子列表預設收合
    `(function(){return 'btns='+(!!document.getElementById('fSeedShop'))+'/'+(!!document.getElementById('fSeeds'))+'/'+(!!document.getElementById('fHelp'))+' | helpHidden='+document.getElementById('fHelpBox').hidden+' | seedlHidden='+document.getElementById('fSeedList').hidden+' | cards='+document.querySelectorAll('[data-fstep]').length})()`,
    // 點？種植說明展開→再點收合；點作物種子展開列表→選種子→空田高亮→點空地直接播種扣 1 包
    `(function(){document.getElementById('fHelp').click();const h=document.getElementById('fHelpBox');const open=!h.hidden&&h.textContent.includes('播種');document.getElementById('fHelp').click();return 'open='+open+' | closed='+h.hidden})()`,
    `(function(){const F=farmData();F.seeds.carrot=3;save();document.getElementById('fSeeds').click();const n=document.getElementById('fSeedN').textContent;const it=document.querySelector('[data-fsd="carrot"]');it.click();const lit=document.querySelectorAll('#fLand .plot.can-plant').length;const before=F.seeds.carrot;plotTap(0);const after=farmData().seeds.carrot;const selAgain=(FSEL_SEED===null?0:1);return 'n='+n+' | lit='+lit+' | before='+before+' | after='+after+' | phase='+farmPlotPhase(farmData().plots[0],Date.now())+' | selOff='+!selAgain})()`,
    // 種一塊地並澆水（直接造狀態），驗證加速入口
    `(function(){const F=farmData();F.seeds.carrot=5;F.plots[0]={c:'carrot',t0:Date.now()-60000,dur:3600000,water:true,fert:false};F.plots[1]={c:'tomato',t0:null,dur:0,water:false,fert:false};F.tut=4;save();drawLand();FMODE='boost';plotTap(0);return 'modal h2='+document.querySelector('#mbox h2').textContent+' | rows='+document.querySelectorAll('[data-bst]').length})()`,
    // 給日光精華 → 預覽顯示 → 確認 → sun 生效＋田格有☀徽記
    `(function(){ST.items=ST.items||{};ST.items.sun=1;boostPick(0);document.querySelector('[data-bst="sun"]').click();const prev=document.querySelector('.bprev').textContent;document.getElementById('bpOk').click();const p=farmData().plots[0];return 'prev='+prev.replace(/\\s+/g,' ')+' | sunUntil='+(p.sun&&p.sun.until>Date.now())+' | badge='+(!!document.querySelector('[data-pl="0"] .fsun'))})()`,
    // 沙漏：剩餘時間-30%（先給 1 個，對第 0 格再加速）
    `(function(){ST.items.hourglass=1;const F=farmData(),p=F.plots[0],before=growLeft(p);boostPick(0);document.querySelector('[data-bst="hourglass"]').click();document.getElementById('bpOk').click();const after=growLeft(F.plots[0]);return 'before='+Math.round(before/60000)+'m | after='+Math.round(after/60000)+'m | cut~30%='+(after<before)})()`,
    // 冒芽膠囊：第 1 格是已播種未澆水 → 用後直接發芽生長
    `(function(){ST.items.capsule=1;boostPick(1);const el=[...document.querySelectorAll('[data-bst]')].find(b=>b.dataset.bst==='capsule');const dis=el.disabled;el.click();document.getElementById('bpOk').click();const p=farmData().plots[1];return 'wasEnabled='+!dis+' | t0='+(!!p.t0)+' | phase='+farmPlotPhase(p,Date.now())})()`,
    // 群體道具：灑水壺選 2 株
    `(function(){const F=farmData();F.plots[2]={c:'potato',t0:Date.now()-60000,dur:3600000,water:true,fert:false};ST.items.cloud=1;save();boostPick(0);document.querySelector('[data-bst="cloud"]').click();const cells=document.querySelectorAll('[data-bcell]').length;[...document.querySelectorAll('[data-bcell]')].find(b=>+b.dataset.bcell===2).click();document.getElementById('bpOk').click();return 'cells='+cells+' | left='+(ST.items.cloud)+' | p2dur='+(farmData().plots[2].dur<3600000)})()`,
    // 商店：9 格加速道具可買
    `(function(){closeModal();openShop('FARM');const rows=[...document.querySelectorAll('[data-fbuy^="boost:"]')];const lv=ST.leaves;rows[0].click();return 'boostItems='+rows.length+' | bought='+(ST.items.dew===1)+' | leavesDropped='+(ST.leaves<lv)})()`,
    // 獎勵：每日澆水任務 → 晨露滴瓶
    `(function(){closeModal();const F=farmData();delete F.dewDay;F.water=5;F.plots[3]={c:'carrot',t0:null,dur:0,water:false,fert:false};FMODE='water';plotTap(3);return 'dew='+(ST.items.dew||0)+' | dewDay='+F.dewDay})()`,
    // 獎勵：首次種植 → 冒芽膠囊；第 10 株 → 綠葉木牌組
    `(function(){const F=farmData();delete F.seeded;ST.items.capsule=0;F.seeds.carrot=12;let m1=farmSeedGrant(1),m2=farmSeedGrant(9);return 'first='+(m1.includes('冒芽'))+' | ten='+(m2.includes('木牌'))+' | capsule='+ST.items.capsule+' | planks='+ST.items.planks})()`,
    // 收成 25 次 → 森林堆肥
    `(function(){const F=farmData();F.harvests=24;F.plots[4]={c:'carrot',t0:Date.now()-7200000,dur:3600000,water:true,fert:false};ST.items.compost=0;harvest(4,false);return 'compost='+ST.items.compost+' | harvests='+F.harvests})()`,
    // 關卡獎勵對照表
    `(function(){ST.boostDay={};const a=farmBoostGrant('farmq',2);ST.boostDay={};const b=farmBoostGrant('x1',3);return 'farmq='+a+' | normal='+b+' | items='+JSON.stringify({sun:ST.items.sun,cloud:ST.items.cloud})})()`,
  ]) console.log('  ', await ev(s));
  ws.close(); p.kill(); process.exit(0);
})();
