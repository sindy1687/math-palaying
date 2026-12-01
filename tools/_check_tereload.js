/* 驗證：編輯器操作不會讓預覽框（iframe）整個遊戲重新載入；改草稿後預覽原地更新。需 node _srv.js */
const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--window-size=1280,860', '--remote-debugging-port=9375', '--user-data-dir=' + path.join(__dirname, 'results', '_t5' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9375/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m2, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m2, params: pr })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception||{}).description||r.result.exceptionDetails.text).slice(0,300); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4000);
  console.log("setup", await ev(`(function(){ST.avatar='fox';ST.name='sindy';ST.grade=4;ST.lbCode='X1';ST.nameLocked=1;save();
    TCH.set({tok:'x',acc:'a',name:'測',admin:1});modal('<div id=tPanel></div>','wide fmm');TE={id:'xmas2026',sel:'vil-pond',map:'home',dev:'d'};tThemePanel();
    window.__loads=0; document.getElementById('teFrame').addEventListener('load',()=>__loads++); return 1;})()`));
  await sleep(6000); // 等預覽框第一次載入完
  const fr0 = await ev(`(function(){window.__F=document.getElementById('teFrame');return __loads})()`);
  const act = async (name, code) => { await ev(code); await sleep(1500); console.log(name.padEnd(14), await ev(`'sameFrame='+(document.getElementById('teFrame')===__F)+' loads='+__loads`)); };
  await act('展開古樹', `document.querySelector('[data-tef]').click()`);
  await act('切手機', `document.querySelector('[data-ted="m"]').click()`);
  await act('切桌機', `document.querySelector('[data-ted="d"]').click()`);
  await act('存草稿', `document.getElementById('teSave').click()`);
  await act('外觀開關', `document.getElementById('teLook').click()`);
  await act('外觀開關回', `document.getElementById('teLook').click()`);
  // 改草稿 → 預覽原地更新（池塘換圖）
  await ev(`(function(){TE.map='home';TE.sel='vil-pond';tThemePanel();const t=themeAll()[TE.id];t.items['vil-pond']={m:'swap',img:'mb/mb_gifts.webp'};tSaveDraft(t);return 1})()`);
  await sleep(2500);
  console.log('即時更新      ', await ev(`(function(){const d=document.getElementById('teFrame').contentDocument;const im=d.querySelector('#hs-pond image.vil-art, [data-ts="vil-pond"] image, [data-ts="vil-pond"] img');return 'pondImg='+(im&&(im.getAttribute('href')||im.src))+' loads='+__loads})()`));
  console.log('試玩日期(應重載)', await ev(`(function(){const e=document.getElementById('teTDate');e.value='2026-12-24';e.onchange({target:e});return 1})()`), await (async () => { await sleep(500); return ev(`'sameFrame='+(document.getElementById('teFrame')===__F)`); })());
  ws.close(); p.kill(); process.exit(0);
})();
