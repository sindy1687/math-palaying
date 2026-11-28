const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9358', '--user-data-dir=' + path.join(__dirname, 'results', '_fprof' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9358/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(3500);
  for (const s of [
    // 準備角色
    `(function(){ST.avatar='bear';ST.name='小測';ST.grade=4;ST.lbCode='K7QM-3XPA';ST.nameLocked=1;ST.leaves=500;save();try{document.getElementById('mbox').classList.add('hidden')}catch(e){}return 'setup ok'})()`,
    // funMath：6 個年級各抽 30 題檢查唯一選項＋含正解
    `(function(){let bad=0;for(let g=1;g<=6;g++)for(let i=0;i<30;i++){const m=funMath(g);if(m.opts.length!==4||new Set(m.opts).size!==4||!m.opts.includes(m.a))bad++}return 'funMath bad='+bad})()`,
    // 釣魚：開啟→拋竿→(stub 題目)→答對→捕獲
    `(function(){fishOpen();return 'pond h2='+document.querySelector('#mbox h2').textContent+' | cast='+(!!document.getElementById('fcast'))+' | left='+document.getElementById('fleft').textContent})()`,
    `(function(){funMath=()=>({t:'1+1=？',a:2,opts:[1,2,3,4]});document.getElementById('fcast').click();return 'cast clicked'})()`,
    `(async function(){await new Promise(r=>setTimeout(r,3200));const opts=[...document.querySelectorAll('.fqopts .btn')];if(!opts.length)return 'no question';opts.find(b=>b.textContent==='2').click();await new Promise(r=>setTimeout(r,300));const c=document.querySelector('.fcatch');return 'catch='+(c?c.querySelector('b').textContent+' '+c.querySelector('.fsize').textContent:'NONE')+' | total='+ST.fish.total+' | left='+document.getElementById('fleft').textContent})()`,
    // 魚圖鑑
    `(function(){document.getElementById('fdex').click();return 'dex h2='+document.querySelector('#mbox h2').textContent+' | got='+document.querySelectorAll('.fdex.got').length+'/'+document.querySelectorAll('.fdex').length})()`,
    // 扭蛋：開啟→免費抽→有獎品
    `(function(){document.getElementById('fdback').click();gachaOpen();return 'gacha h2='+document.querySelector('#mbox h2').textContent+' | btn='+document.getElementById('gpull').textContent.trim()})()`,
    `(async function(){document.getElementById('gpull').click();await new Promise(r=>setTimeout(r,1200));const o=document.querySelector('.gprize');return 'prize='+(o?o.querySelector('b').textContent:'NONE')+' | pulls='+ST.gacha.pulls+' | free='+ST.gacha.free+' | leaves='+ST.leaves})()`,
    // 運動會：開啟→4 跑道→開始→答 10 題→名次
    `(function(){raceOpen();return 'race h2='+document.querySelector('#mbox h2').textContent+' | lanes='+document.querySelectorAll('.rlane').length+' | start='+(!!document.getElementById('rstart'))})()`,
    `(async function(){document.getElementById('rstart').click();await new Promise(r=>setTimeout(r,3000));let n=0;for(let i=0;i<40;i++){const opts=[...document.querySelectorAll('.rqopts .btn:not([disabled])')];if(!opts.length){await new Promise(r=>setTimeout(r,300));if(document.querySelector('.rresult'))break;continue}opts.find(b=>b.textContent==='2').click();n++;await new Promise(r=>setTimeout(r,120));if(document.querySelector('.rresult'))break}return 'answered='+n+' | result='+(document.querySelector('.rresult')?document.querySelector('.rresult b').textContent:'none')+' | race='+JSON.stringify(ST.race)})()`,
    // 小屋按讚：自己家有留言本鈕；參觀模式有按讚貼紙
    `(function(){closeModal();goHouse();return 'house gb='+(!!document.getElementById('hgb'))+' | like='+(!!document.getElementById('hlike'))})()`,
    `(function(){VIEW={n:'同學',u:'uTEST123',lv:1,cur:0,rooms:{lv1:[]},pets:{}};goHouse(true);return 'visit like='+(!!document.getElementById('hlike'))+' | stamp='+(!!document.getElementById('hstamp'))+' | gb='+(!!document.getElementById('hgb'))})()`,
    // 留言本：mock gasSend → hinbox
    `(async function(){VIEW=null;goHouse();gasSend=async d=>d.action==='hinbox'?{ok:true,likes:5,list:[{t:Date.now(),n:'小春',u6:'abc123',type:'like',v:'❤️'},{t:Date.now()-60000,n:'阿明',u6:'def456',type:'stamp',v:'🌟'}]}:{ok:true};await hsGuestbook();return 'gbstat='+document.getElementById('gbstat').textContent+' | rows='+document.querySelectorAll('.gbrow').length})()`,
  ]) console.log('  ', await ev(s));
  ws.close(); p.kill(); process.exit(0);
})();
