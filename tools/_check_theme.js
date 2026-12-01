/* 主題換裝 e2e：引擎讀檔→預覽套用→換圖/隱藏/裝飾/位置→恢復。需先開 node _srv.js */
const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9370', '--user-data-dir=' + path.join(__dirname, 'results', '_thprof' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9370/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  // 造一個測試主題存進草稿＋設 live
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(3500);
  const R = await ev(`(async function(){
    const T={id:'tchk',name:'測試主題',ver:1,on:{look:1,quest:0},sched:{},scope:{home:1,port:1,'lv-bridge':1},
      items:{'vil-pond':{m:'swap','img':'mb/mb_pond.webp'},'vil-arch':{m:'hide'},'home.bg':{m:'swap','img':'mb/mb_market.webp'},
             'xq.lamp.3':{m:'swap','img':'mb/xq_prop_chest.webp','x':55,'y':45}},
      adds:[{id:'d1',map:'home','img':'mb/mb_gifts.webp','x':30,'y':40,'w':10,'z':3}]};
    const ls=themeLS();ls.drafts=ls.drafts||{};ls.drafts.tchk=T;ls.live={id:'tchk'};themeLSset(ls);
    ST.avatar='bear';ST.name='t';ST.grade=4;ST.lbCode='K7QM-3XPA';ST.nameLocked=1;hud();goHome();
    await new Promise(r=>setTimeout(r,400));
    const q=s=>document.querySelector(s);
    const pond=q('#hs-pond image.vil-art'), arch=q('#hs-go-next'), bg=q('image[data-ts="home.bg"]');
    const r1='pond='+(pond&&pond.getAttribute('href').includes('mb_pond'))
      +' | bg='+(bg&&bg.getAttribute('href').includes('mb_market'))
      +' | archHidden='+(arch&&getComputedStyle(arch).display==='none')
      +' | add='+!!q('[data-tadd="d1"]')
      +' | treeHidden(questoff)='+(!q('#xqTree')||getComputedStyle(q('#xqTree')).display==='none');
    // 港口：藍燈③換圖＋移位；其餘維持（MB_PREV 繞過活動期檢查）
    if(typeof xqGo==='function'){MB_PREV='1218';xqGo('port');await new Promise(r=>setTimeout(r,300));}
    const l3=q('[data-ts="xq.lamp.3"]'),l1=q('[data-ts="xq.lamp.1"]');
    const r2='lamp3src='+(l3&&l3.querySelector('img').src.includes('xq_prop_chest'))
      +' | lamp3pos='+(l3&&l3.style.left+'/'+l3.style.top)
      +' | lamp1ok='+(l1&&l1.querySelector('img').src.includes('xq_prop_lamp'));
    // 關卡：橋關加 data-ts 標籤在場景
    startTask('bridge');await new Promise(r=>setTimeout(r,800));
    const r3='scr='+SCREEN+' cur='+(CUR&&CUR.id)+' | scene='+(!!q('[data-ts="lv.bridge.scene"]'))+' | flag='+(!!q('[data-ts="lv.bridge.flag"]'))+' | duck='+(!!q('[data-ts="lv.bridge.duck"]'));
    // 恢復平日 → 元素回來
    MB_PREV=null;const ls2=themeLS();delete ls2.live;themeLSset(ls2);goHome();await new Promise(r=>setTimeout(r,300));
    const pond2=q('#hs-pond image.vil-art');
    const r4='plain='+(pond2&&pond2.getAttribute('href').includes('vil-pond'))+' | addGone='+!q('[data-tadd="d1"]');
    return r1+'\\n  '+r2+'\\n  '+r3+'\\n  '+r4;
  })()`);
  console.log(' ', R);
  // 檢查腳本錯誤
  const errs = await ev(`window.__err||'none'`);
  console.log('  jserr=', errs);
  ws.close(); p.kill(); process.exit(0);
})();
