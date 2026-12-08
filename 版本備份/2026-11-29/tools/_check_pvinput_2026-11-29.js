const { spawn } = require('child_process');
const path = require('path'); const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9381', '--window-size=900,1400', '--user-data-dir=' + path.join(__dirname, 'results', '_pvi' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9381/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result.exceptionDetails ? 'EXC ' + JSON.stringify(r.result.exceptionDetails) : r.result.result.value; };
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 900, height: 1400, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(6500);
  console.log(await ev(`(function(){const s=document.getElementById('splash');if(s)s.style.display='none';const l=document.getElementById('loading');if(l)l.style.display='none';ST.avatar='bear';ST.name='小測';ST.grade=4;ST.lbCode='X';ST.nameLocked=1;hud();closeModal();
    TCH.set({tok:'FAKETOK',acc:'admin',name:'管理員',admin:true});
    // 假 GAS：正確口令回 mode，錯的回 pw
    TCH.call = async function(a,d){ if(a==='mbpreview'){ return {ok:true, mode: d.pw==='sindy16872000'?'1218':d.pw==='sweetlove1024'?'1225':'', ...(d.pw!=='sindy16872000'&&d.pw!=='sweetlove1024'?{ok:false,err:'pw'}:{})}; } return {ok:true,rows:[],total:0}; };
    tHome('list'); return 'opened'})()`));
  await sleep(900);
  console.log('input:', await ev(`(function(){var i=document.getElementById('tMbPv');return 'exists='+!!i})()`));
  console.log('打錯口令:', await ev(`(function(){var i=document.getElementById('tMbPv');i.value='wrong';var e=new KeyboardEvent('keydown',{key:'Enter'});i.dispatchEvent(e);return 'sent'})()`));
  await sleep(600);
  console.log('msg:', await ev(`(function(){return (document.getElementById('tMbPvMsg')||{}).textContent||'-'})()`));
  console.log('打對口令:', await ev(`(function(){var i=document.getElementById('tMbPv');if(!i)return 'no input';i.value='sweetlove1024';i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}));return 'sent'})()`));
  await sleep(900);
  console.log('result:', await ev(`(function(){var b=document.querySelector('.mbprev');return 'prev='+MB_PREV+' badge='+(b?b.textContent.trim():'-')+' fwbtn='+(document.getElementById('mbFwBtn')||{textContent:'-'}).textContent.trim()})()`));
  ws.close(); p.kill(); process.exit(0);
})();
