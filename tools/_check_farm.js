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
    // 商店：加速道具可買
    `(function(){closeModal();openShop('FARM');const rows=[...document.querySelectorAll('[data-fbuy^="boost:"]')];const hasLuck=document.querySelector('[data-fbuy="boost:luckfert"]');const lv=ST.leaves;rows[0].click();return 'boostItems='+rows.length+' | luckfert='+!!hasLuck+' | bought='+(ST.items.dew===1)+' | leavesDropped='+(ST.leaves<lv)})()`,
    // 獎勵：每日澆水任務 → 晨露滴瓶
    `(function(){closeModal();const F=farmData();delete F.dewDay;F.water=5;F.plots[3]={c:'carrot',t0:null,dur:0,water:false,fert:false};FMODE='water';plotTap(3);return 'dew='+(ST.items.dew||0)+' | dewDay='+F.dewDay})()`,
    // 獎勵：首次種植 → 冒芽膠囊；第 10 株 → 綠葉木牌組
    `(function(){const F=farmData();delete F.seeded;ST.items.capsule=0;F.seeds.carrot=12;let m1=farmSeedGrant(1),m2=farmSeedGrant(9);return 'first='+(m1.includes('冒芽'))+' | ten='+(m2.includes('木牌'))+' | capsule='+ST.items.capsule+' | planks='+ST.items.planks})()`,
    // 收成 25 次 → 森林堆肥
    `(function(){const F=farmData();F.harvests=24;F.plots[4]={c:'carrot',t0:Date.now()-7200000,dur:3600000,water:true,fert:false};ST.items.compost=0;harvest(4,false);return 'compost='+ST.items.compost+' | harvests='+F.harvests})()`,
    // 種子掉落率：等級基礎值、特殊作物、30% 上限與機率邊界
    `(function(){CROPS.seedDropTest={lv:3,special:true};const r=[getSeedDropRate('carrot'),getSeedDropRate('potato'),getSeedDropRate('berry'),getSeedDropRate('pumpkin'),getSeedDropRate('star'),getSeedDropRate('seedDropTest'),getSeedDropRate('carrot',{fertilizer:.1,farmLevel:.02,achievement:.03,event:.05})];const old=Math.random;let rolls;try{Math.random=()=>.149;const yes=rollSeedDrop('carrot');Math.random=()=>.15;rolls=yes&&!rollSeedDrop('carrot')}finally{Math.random=old;delete CROPS.seedDropTest}return 'rates='+r.join(',')+' | ok='+(JSON.stringify(r)==='[0.15,0.12,0.1,0.08,0.05,0.03,0.3]'&&rolls)})()`,
    // 幸運加成來源：農場 LV5、已領豐收達人、活動期間與幸運肥料
    `(function(){const F=farmData(),lv=F.lv,md=(ST.md||{}).a_farm,until=ST.seedDropEventUntil;ST.md=ST.md||{};ST.md.a_farm=Date.now();F.lv=5;ST.seedDropEventUntil=Date.now()+60000;const b=farmSeedDropBonuses({seedLuck:true}),r=getSeedDropRate('carrot',b);F.lv=lv;if(md)ST.md.a_farm=md;else delete ST.md.a_farm;if(until)ST.seedDropEventUntil=until;else delete ST.seedDropEventUntil;return 'bonuses='+JSON.stringify(b)+' | capped='+(r===.3)})()`,
    // 幸運肥料只能用一次，且會被存入作物狀態
    `(function(){const F=farmData();ST.items.luckfert=1;F.plots[6]={c:'carrot',t0:null,dur:0,water:false,fert:false};boostPick(6);const b=document.querySelector('[data-bst="luckfert"]');const enabled=b&&!b.disabled;if(b)b.click();const desc=document.querySelector('.bprev').textContent;document.getElementById('bpOk').click();return 'enabled='+enabled+' | applied='+F.plots[6].seedLuck+' | marker='+!!document.querySelector('[data-pl="6"] .fluck')+' | spent='+(ST.items.luckfert===0)+' | desc='+desc.replace(/\\s+/g,' ')})()`,
    // 單株成熟收成：額外種子與正常收成一起進存檔；未成熟不能領取
    `(function(){const F=farmData(),oldLv=F.lv,oldClaim=(ST.md||{}).a_farm,oldEvent=ST.seedDropEventUntil;ST.md=ST.md||{};F.lv=5;delete ST.md.a_farm;delete ST.seedDropEventUntil;const sb=F.seeds.carrot||0,bb=F.barn.carrot||0;F.plots[7]={c:'carrot',t0:Date.now()-7200000,dur:3600000,water:true,seedLuck:true};const old=Math.random;Math.random=()=>.269;harvest(7,false);Math.random=old;const stored=JSON.parse(localStorage.getItem(pkey(PL.cur))).farm;const got=stored.seeds.carrot===sb+1&&stored.barn.carrot===bb+1&&!stored.plots[7].c;const before=F.seeds.carrot;F.plots[7]={c:'carrot',t0:Date.now()-1000,dur:3600000,water:true};Math.random=()=>0;harvest(7,false);Math.random=old;const blocked=F.seeds.carrot===before;F.lv=oldLv;if(oldClaim)ST.md.a_farm=oldClaim;else delete ST.md.a_farm;if(oldEvent)ST.seedDropEventUntil=oldEvent;else delete ST.seedDropEventUntil;return 'savedTogether='+got+' | unripeBlocked='+blocked+' | animation='+farmStageArt('picked','carrot','basic',false,true).includes('farm-seed-fx')})()`,
    // 一鍵收成也會套用掉落，並只計入真的觸發的種子動畫
    `(function(){const F=farmData(),sb=F.seeds.tomato||0,bb=F.barn.tomato||0,old=Math.random;F.plots[5]={c:'tomato',t0:Date.now()-7200000,dur:3600000,water:true};Math.random=()=>0;farmHarvestAll();Math.random=old;const stored=JSON.parse(localStorage.getItem(pkey(PL.cur))).farm;return 'savedTogether='+(stored.seeds.tomato===sb+1&&stored.barn.tomato===bb+3)+' | seedAnimation='+farmPicked.get(5).seedDrop})()`,
    // 關卡獎勵對照表
    `(function(){ST.boostDay={};const a=farmBoostGrant('farmq',2);ST.boostDay={};const b=farmBoostGrant('x1',3);return 'farmq='+a+' | normal='+b+' | items='+JSON.stringify({sun:ST.items.sun,cloud:ST.items.cloud})})()`,
  ]) console.log('  ', await ev(s));
  ws.close(); p.kill(); process.exit(0);
})();
