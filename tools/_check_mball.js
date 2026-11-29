const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9369', '--user-data-dir=' + path.join(__dirname, 'results', '_mbprof' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9369/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(3500);
  for (const s of [
    // 1 時間閘：未開放 + 歡迎卡標籤
    `(function(){ST.avatar='bear';ST.name='小測';ST.grade=4;ST.lbCode='K7QM-3XPA';ST.nameLocked=1;hud();welcomeGate();const sm=document.querySelector('#wgBall small');return 'open='+mbOpen()+' | label='+(sm?sm.textContent:'無')+' | card='+(!!document.getElementById('wgBall'))})()`,
    // 2 點入口 → 預告介紹（不是活動頁）
    `(function(){document.getElementById('wgBall').click();return 'h2='+document.querySelector('#mbox h2').textContent+' | intro='+(document.querySelector('#mbox .mnote').textContent.includes('12 月 18 日'))+' | giftBtn='+(!!document.getElementById('mbGift'))})()`,
    // 3 直接開活動頁（繞過閘測 UI）：場景+動畫+3 功能+迎賓禮
    `(function(){mballPage();return 'anim='+(!!document.querySelector('.mbcard .mb-anim'))+' | slots='+document.querySelectorAll('.mbslot').length+' | btns='+[...document.querySelectorAll('#mbox .btn')].map(b=>b.textContent.trim().slice(0,4)).join(',')})()`,
    // 4 領迎賓禮 → 背包有燈串+禮盒、按鈕消失
    `(function(){document.getElementById('mbGift').click();return 'light='+mbHave('light')+' | gift='+mbHave('gift')+' | flag='+(mbData().gift===1)+' | btnGone='+(!document.getElementById('mbGift'))})()`,
    // 5 裝扮模式（大地圖編輯）：點標題上方槽 → 選燈串 → 預覽出現在地圖層
    `(function(){mballPage(1);document.querySelector('[data-ms="tt"]').click();const pick=document.querySelector('[data-pick="light"]');if(!pick)return 'no pick';pick.click();return 'workTt='+MB_EDIT_WORK.tt+' | img='+(!!document.querySelector('.mbx-layer .ms-tt .mbplace'))})()`,
    // 6 儲存布置 → slots 寫入存檔、退出編輯
    `(function(){document.getElementById('mbMapSave').click();return 'tt='+mbData().slots.tt+' | editGone='+(MB_EDIT_WORK===null)})()`,
    // 7 收回：進編輯點該槽 → 收回背包 → 儲存
    `(function(){mballPage(1);document.querySelector('[data-ms="tt"]').click();document.getElementById('msBack').click();document.getElementById('mbMapSave').click();return 'tt='+JSON.stringify(mbData().slots.tt)+' | have='+mbHave('light')})()`,
    // 8 取消編輯：改了沒存 → 彈確認 → 放棄
    `(function(){mballPage(1);document.querySelector('[data-ms="bl"]').click();const pk=document.querySelector('[data-pick="gift"]');if(pk)pk.click();document.getElementById('mbMapCancel').click();const has=!!document.getElementById('mbn');if(has)document.getElementById('mbn').click();return 'confirm='+has+' | bl='+JSON.stringify(mbData().slots.bl)})()`,
    // 9 任務列表 3 項
    `(function(){mballPage();document.getElementById('mbTasks').click();return 'tasks='+document.querySelectorAll('[data-mt]').length+' | h2='+document.querySelector('#mbox h2').textContent})()`,
    // 10 燈串任務：選紅→檢查→過關得彩色燈串+3星
    `(function(){document.querySelector('[data-mt="lights"]').click();document.querySelector('[data-pc="紅"]').click();document.getElementById('mlGo').click();return 'done='+(mbData().tasks.lights===1)+' | lights2='+mbHave('lights2')+' | stars='+mbData().stars+' | h2='+document.querySelector('#mbox h2').textContent})()`,
    // 11 分糖任務：直接驗證判分（UI 已測過）＋時間任務
    `(function(){mbTaskDone('candy');mbTaskDone('time');const m=mbData();return 'stars='+m.stars+' | gifts='+mbHave('gifts')+' | owl='+mbHave('owl')+' | outfit='+m.outfit+' | foxImg='+(function(){mballPage();return !!document.querySelector('.mbchar.fox')})()})()`,
    // 12 每日挑戰：同日重玩 +0；隔天重玩 +2
    `(function(){const s0=mbData().stars;mbTaskDone('lights');const same=mbData().stars-s0;mbData().daily.lights='2020-01-01';mbTaskDone('lights');return 'sameDay='+same+' | nextDay=+'+(mbData().stars-s0-same)+' | stars='+mbData().stars})()`,
    // 13 商店：買金星吊飾(2星) → 扣星入背包
    `(function(){mbShopPage();const s0=mbData().stars;const b=[...document.querySelectorAll('[data-mb]')].find(x=>x.dataset.mb==='star');b.click();return 'spent='+(s0-mbData().stars)+' | star='+mbHave('star')})()`,
    // 14 背包「首頁裝飾」分類有舞會物品＋前往布置
    `(function(){const e=bagEntries().filter(x=>x.cat==='mb');return 'mbItems='+e.length+' | names='+e.slice(0,4).map(x=>x.n).join(',')+' | act='+e[0].act})()`,
    // 15 點「前往布置」→ 進編輯模式
    `(function(){openBag('furn');const c=document.querySelector('[data-bg^="mb:"]');c.click();document.querySelector('#bagDet [data-bag]').click();return 'editMode='+(MB_EDIT_WORK!==null)})()`,
    // 16 動畫開關存檔
    `(function(){closeModal();mballPage();const c=document.getElementById('mbAnim');c.checked=false;c.dispatchEvent(new Event('change'));return 'anim='+mbData().anim+' | paused='+(!!document.querySelector('.mb-anim[style]'))})()`,
  ]) console.log('  ', await ev(s));
  ws.close(); p.kill(); process.exit(0);
})();
