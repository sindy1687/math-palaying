// 驗證：商城道具店賣釣魚券＋水獺轉蛋券；釣魚券優先扣券、用完每日 10 次還能釣；轉蛋券直接入水獺帳
const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9379;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=' + PORT, '--window-size=1200,800', '--user-data-dir=' + path.join(__dirname, 'results', '_tixprof' + Date.now()), 'http://localhost:8765/index.html'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:' + PORT + '/json')).json(); if (tabs.length) break } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, p2 = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: p2 })) });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify(r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable');
  for (let i = 0; i < 40; i++) { const ok = await ev(`typeof ST!=='undefined'&&typeof fishOpen==='function'&&typeof openShop==='function'`); if (ok === true) break; await sleep(400); }
  console.log('shop:', await ev(`const bl=document.getElementById('bootLoader');if(bl)bl.style.display='none';
document.querySelectorAll('.mbox,#modal').forEach(m=>m.classList.add('hidden'));
ST.leaves=1000;ST.items={};ST.otter={tix:0,shells:0,taskDay:'',expTix:0,miles:[],last:null,seen:1};
openShop('I');'opened'`));
  await sleep(500);
  console.log('buy:', await ev(`(()=>{
const names=[...document.querySelectorAll('.si b')].map(b=>b.textContent);
document.querySelector('[data-ibuy="fishtix"]').click();
document.querySelector('[data-ibuy="ottertix"]').click();
document.querySelector('[data-ibuy="fishtix"]').click();
return JSON.stringify({names,fishtix:ST.items.fishtix,otterTix:ST.otter.tix,leaves:ST.leaves});
})()`));
  console.log('pond:', await ev(`(()=>{
ST.fish=Object.assign(fishSt(),{total:3,dex:{orange:{n:3,best:15}}});
fishOpen();return 'btn='+document.getElementById('fcast').textContent.trim()+' ftix='+document.getElementById('ftix').textContent;
})()`));
  await sleep(500);
  console.log('cast:', await ev(`(()=>{
const l0=ST.leaves;fishCast();fpClear();FP.state='idle';
const r1={leaves0:l0,leaves1:ST.leaves,tix:ST.items.fishtix,used:fishSt().used};
fishToday().used=FISH_LIMIT;fpBtn();
const btnAtLimit=document.getElementById('fcast').textContent.trim(),dis=document.getElementById('fcast').disabled;
fishCast();fpClear();FP.state='idle';
const r2={leaves:ST.leaves,tix:ST.items.fishtix,used:fishSt().used,btn:btnAtLimit,dis};
fishToday().used=FISH_LIMIT;fpBtn();
const btnNoTix=document.getElementById('fcast').textContent.trim(),disNoTix=document.getElementById('fcast').disabled;
const r3=fishSettle('test-op-x');
openBag('use');
const bagNames=[...document.querySelectorAll('#bagGrid .bgc')].map(b=>b.getAttribute('aria-label'));
otterGacha();
return JSON.stringify({r1,r2,btnNoTix,disNoTix,out:r3,bagNames,otgoDisabled:document.getElementById('otgo').disabled});
})()`));
  console.log('done'); p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
