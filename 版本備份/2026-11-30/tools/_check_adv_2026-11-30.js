/* 驗證冒險 RPG 第一條路線（js/adv.js）：首頁入口 → 公會接委託 → 古樹打史萊姆（4 年級等值分數＋1 年級數線） → 料理台煮湯 → 港口合成療傷藥。
 * 需先開 node _srv.js；截圖寫到 tools/results/_adv_*.png */
const { spawn } = require('child_process'); const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe'; const sleep = ms => new Promise(r => setTimeout(r, ms));
const PORT = 9391 + Math.floor(Math.random() * 300);
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--window-size=1600,860', '--remote-debugging-port=' + PORT, '--user-data-dir=C:/Temp/_chradv' + Date.now(), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 80; i++) { try { const j = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (j && j.length) { tabs = j; break; } } catch (e) {} await sleep(300); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}, errs = []; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description?.slice(0, 200) || d.params.exceptionDetails.text); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m2, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m2, params: pr })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC:' + (r.result.exceptionDetails.exception?.description || '').slice(0, 300); return r.result.result.value; };
  const shot = async n => { const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(__dirname, 'results', `_adv_${n}.png`), Buffer.from(s.result.data, 'base64')); };
  await send('Runtime.enable'); await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' });
  await sleep(7000);
  const out = {};
  out.init = await ev(`(function(){ST.avatar='bunny';ST.name='t';ST.grade=4;ST.lbCode='X';ST.nameLocked=1;ST.leaves=200;ST.villageGuide='done';delete ST.adv;save();setVillageGuide('');hud();closeModal();goHome();return 1})()`);
  await sleep(3500);
  out.entry = await ev(`(function(){const b=document.querySelector('.adv-guild');if(!b)return 'missing';const r=b.getBoundingClientRect();return Math.round(r.left)+','+Math.round(r.top)+' vis='+(r.width>0)})()`);
  await shot('home');
  out.guild = await ev(`(function(){document.querySelector('.adv-guild').click();return SCREEN+' acc='+!!document.getElementById('advAcc')})()`);
  await sleep(500); await shot('guild');
  out.accept = await ev(`(function(){document.getElementById('advAcc').click();return ST.adv.q.main})()`);
  // 比價（答錯一次再答對）
  out.cmp = await ev(`(function(){document.querySelector('[data-advcmp="1"]').click();document.querySelector('[data-advcmp="5"]').click();return ST.adv.q.cmp+' leaves='+ST.leaves})()`);
  out.map = await ev(`(function(){advMap('tree');return SCREEN+' mons='+document.querySelectorAll('[data-advmon]').length+' nodes='+document.querySelectorAll('[data-advnode]').length})()`);
  await sleep(1200); await shot('tree');
  out.gather = await ev(`(function(){document.querySelector('[data-advnode="ore"]').click();return 'ore='+advHave('ore')+' cd='+document.querySelector('[data-advnode="ore"]').classList.contains('cd')})()`);
  // 4 年級：等值分數破盾。先標錯（反擊 -1），再標對、選錯卡、選對卡
  out.battle = await ev(`(function(){document.querySelector('[data-advmon]').click();return SCREEN+' band='+AB.band+' '+AB.s+'/'+AB.d+'-'+AB.c+'/'+AB.e+' L='+AB.L+' K='+AB.K})()`);
  await sleep(600); await shot('battle1');
  out.wrongCut = await ev(`(function(){document.querySelector('.advseg.on').click();document.getElementById('advCut').click();return 'hp='+ST.adv.hp+' msg='+document.getElementById('advMsg').textContent.slice(0,40)})()`);
  out.rightCut = await ev(`(async function(){const segs=[...document.querySelectorAll('.advseg.on')];segs.forEach(s=>{if(s.classList.contains('cut'))s.click()});for(let i=0;i<AB.K;i++)segs[i].click();document.getElementById('advCut').click();await new Promise(r=>setTimeout(r,900));return 'step='+AB.step+' cards='+document.querySelectorAll('[data-card]').length})()`);
  await shot('battle2');
  out.cards = await ev(`(async function(){const rn=AB.S-AB.K;const i=AB.cards.findIndex(([n,d])=>n*AB.L!==rn*d);if(i>=0)document.querySelector('[data-card="'+i+'"]').click();const hp=ST.adv.hp;const j=AB.cards.findIndex(([n,d])=>n*AB.L===rn*d);document.querySelector('[data-card="'+j+'"]').click();await new Promise(r=>setTimeout(r,1400));return 'hpAfterWrong='+hp+' bag='+JSON.stringify(ST.adv.bag)+' quest='+ST.adv.q.main})()`);
  await shot('battle3');
  // 料理：做 2 份需要 6 野莓 4 胡蘿蔔。補足材料後先放錯、再放對
  out.cook = await ev(`(function(){advAdd('berry',10);advAdd('carrot',4);advKitchen();
    const cl=(k,d)=>document.querySelector('[data-pk="'+k+'"][data-pd="'+d+'"]').click();
    cl('berry',5);cl('carrot',1);document.getElementById('advCook').click();const m1=document.getElementById('advMsg').textContent;
    cl('berry',1);cl('carrot',1);cl('carrot',1);cl('carrot',1);document.getElementById('advCook').click();
    return 'wrongMsg='+m1.slice(0,30)+' soup='+advHave('soup')+' quest='+ST.adv.q.main})()`);
  await sleep(300);
  out.kitchenUI = await ev(`(function(){closeModal();advKitchen();return !!document.getElementById('advCook')})()`);
  await shot('kitchen');
  out.eat = await ev(`(function(){closeModal();const h=ST.adv.hp;advUse('soup');return h+'->'+ST.adv.hp})()`);
  // 港口合成：療傷藥 1 瓶 = 藥草 2 ＋清水 1；先缺清水 → 算缺多少 → 補 → 合成
  out.port = await ev(`(function(){advMap('port');return SCREEN+' spots='+document.querySelectorAll('[data-advspot]').length})()`);
  await sleep(1200); await shot('port');
  out.forge = await ev(`(function(){delete ST.adv.bag.water;ST.adv.bag.herb=5;document.querySelector('[data-advspot="forge"]').click();
    const set=(sel,v)=>{const i=document.querySelector(sel);i.value=v;};
    set('[data-need="herb"]','3');set('[data-need="water"]','1');document.getElementById('advFC').click();const m1=document.getElementById('advMsg').textContent;
    set('[data-need="herb"]','2');set('[data-need="water"]','1');document.getElementById('advFC').click();
    const lackUI=!!document.getElementById('advFL');set('[data-lack="water"]','1');document.getElementById('advFL').click();const m2=document.getElementById('advMsg').textContent;
    return 'm1='+m1.slice(0,20)+' lackUI='+lackUI+' m2='+m2.slice(0,24)})()`);
  await shot('forge');
  out.craft = await ev(`(function(){advAdd('water',1);closeModal();advForge('potion');
    document.querySelector('[data-need="herb"]').value='2';document.querySelector('[data-need="water"]').value='1';document.getElementById('advFC').click();
    document.getElementById('advFM').click();return 'potion='+advHave('potion')+' done='+ST.adv.q.done+' shield='+advHave('shield')+' leaves='+ST.leaves})()`);
  // 1 年級：數線
  out.nl = await ev(`(async function(){closeModal();ST.grade=1;advBattle('slime','tree');const r=[];for(let k=0;k<2;k++){const t=AB.a+AB.b;document.querySelector('[data-tk="'+t+'"]').click();await new Promise(r=>setTimeout(r,1000));r.push(AB.round)}await new Promise(r=>setTimeout(r,500));return 'band='+AB.band+' rounds='+r+' won='+!!document.getElementById('advBk')})()`);
  await shot('nl');
  // 5 年級：異分母
  out.g5 = await ev(`(function(){ST.grade=5;advBattle('slime','tree');return AB.band+' '+AB.s+'/'+AB.d+'-'+AB.c+'/'+AB.e+' L='+AB.L})()`);
  await sleep(400); await shot('g5');
  out.house = await ev(`(async function(){goHouse();await new Promise(r=>setTimeout(r,400));return !!document.getElementById('advKitB')})()`);
  out.log = await ev(`ST.adv.log.map(x=>x.k+':'+x.ok+':t'+x.tries+':f'+x.first).join(' ')`);
  out.saved = await ev(`(function(){const s=JSON.parse(localStorage.getItem(pkey(PL.cur)));return !!(s.adv&&s.adv.q.done)})()`);
  out.errs = errs.join(' | ') || 'none';
  console.log(JSON.stringify(out, null, 1));
  ws.close(); p.kill(); process.exit(0);
})();
