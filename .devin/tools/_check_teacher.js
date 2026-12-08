// 驗證老師專區：登入→全班總表→個人明細→管理員帳號（mock gasSend）
const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9352', '--user-data-dir=' + path.join(__dirname, 'results', '_tprof' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9352/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(3500);
  const steps = [
    // 首啟動閘 → 老師專區按鈕存在
    `(()=>{const b=document.getElementById('lbTch');return 'lbTch btn='+(b?b.textContent:'MISSING')})()`,
    // mock gasSend：tlogin/tstudents/tstu/tlist/tmake
    `(()=>{document.getElementById('lbTch').click();gasSend=async d=>{
      if(d.action==='tlogin')return{ok:true,tok:'tok123',acc:'admin',name:'管理員',admin:true,exp:Date.now()+9e8};
      if(d.action==='tstudents')return{ok:true,admin:true,total:2,now:Date.now(),rows:[
        {u:'uAAA111',n:'小春',a:'bear',g:3,x:1200,s:45,b:6,c:15,t:Date.now()-3600000,code:true},
        {u:'uBBB222',n:'阿明',a:'',g:4,x:300,s:8,b:2,c:3,t:Date.now()-86400000*2,code:false}]};
      if(d.action==='tstu')return{ok:true,u:'uAAA111',n:'小春',code:'K7QM-3XPA',acc:'',ver:12,updatedAt:new Date().toISOString(),
        data:{name:'小春',avatar:'bear',grade:3,xp:1200,leaves:88,best:{'g1a1':3,'g1a2':2,'g1a3':0},rec:{'g1a1':{plays:2,self:2,retry:0,hint:0,shown:0},'g1a3':{plays:4,self:0,retry:5,hint:2,shown:1}},
          weekly:{wk:'2026-11-24',lv:{a:{m:3,t:5}}},lastWeek:{wk:'2026-11-17',prog:6,sum:14},sign:{days:['2026-11-25'],total:12,streak:3,last:'2026-11-25'},
          exam:{hist:[{title:'三下第一次段考',score:88,total:100,t:Date.now()-86400000}]},
          nonMath:{badges:{b1:{tier:2},b2:{tier:1}},done:{u1:1},sum:{nmu_abc:{acc:45,rc:60,adv:10,tier:1},nmu_def:{acc:92,tier:2}}} },
        led:{xp:1200,coin:88,items:{}},ops:[{t:Date.now(),k:'xp',c:'first',key:'g1a1',v:30,res:'ok'}]};
      if(d.action==='tlist')return{ok:true,rows:[{acc:'wang',name:'王老師',ct:Date.now()-86400000*10,last:Date.now()-3600000,off:false,admin:true},{acc:'sindy16872000',name:'Sindy',ct:Date.now(),last:0,off:false,admin:false}]};
      if(d.action==='tmake')return{ok:true,acc:'lee',gotAdm:d.adm};
      if(d.action==='tadm')return{ok:true,admin:true};
      if(d.action==='tlogout')return{ok:true};
      return{ok:false,err:'bad action'}};
      return 'gate->tlogin h2='+document.querySelector('#mbox h2').textContent})()`,
    // 登入（管理員）
    `(async()=>{document.getElementById('tAcc').value='管理員';document.getElementById('tPw').value='pw';document.getElementById('tGo').click();await new Promise(r=>setTimeout(r,300));return 'home h2='+document.querySelector('#mbox h2').textContent+' tabs='+(!!document.getElementById('tTabA'))})()`,
    // 總表內容
    `(async()=>{await new Promise(r=>setTimeout(r,400));const rows=document.querySelectorAll('[data-tstu]');return 'students='+rows.length+' first='+rows[0].textContent.slice(0,80)})()`,
    // 點第一位學生 → 明細
    `(async()=>{document.querySelectorAll('[data-tstu]')[0].click();await new Promise(r=>setTimeout(r,400));const p=document.getElementById('tPanel');return 'detail: name='+p.querySelector('b').textContent+' | weak='+(p.querySelector('.tweak')?'有':'無')+' | tables='+p.querySelectorAll('.ttab').length+' | h3s='+p.querySelectorAll('h3').length})()`,
    // 弱點內容
    `(()=>{const w=document.querySelector('.tweak ul');return 'weak items='+(w?w.children.length:0)+' | '+[...document.querySelectorAll('.tweak li')].map(x=>x.textContent).join('；').slice(0,120)})()`,
    // 回總表 → 管理員分頁
    `(async()=>{document.getElementById('tBack').click();await new Promise(r=>setTimeout(r,300));document.getElementById('tTabA').click();await new Promise(r=>setTimeout(r,400));return 'acc panel: add='+(!!document.getElementById('taAdd'))+' rows='+document.querySelectorAll('#taList .excard').length})()`,
    // 新增老師（勾管理員）
    `(async()=>{document.getElementById('taName').value='李老師';document.getElementById('taAcc').value='lee';document.getElementById('taPw').value='123456';document.getElementById('taAdm').checked=true;document.getElementById('taAdd').click();await new Promise(r=>setTimeout(r,300));return 'after tmake: '+document.getElementById('taMsg').textContent.slice(0,50)})()`,
    // 列表有管理員標籤＋切換鈕
    `(async()=>{await new Promise(r=>setTimeout(r,300));const b=document.querySelector('[data-tadm]');return 'adm tag='+(!!document.querySelector('.tadm'))+' tadm btn='+(b?b.textContent.trim():'NONE')})()`,
    // 圖示檢查：HUD 是 svg 不是 emoji、h2 有 .tchic
    `(()=>{return 'hud svg='+(!!document.querySelector('#tchBtn svg'))+' h2 ic='+(!!document.querySelector('#mbox .tchic'))})()`,
  ];
  for (const s of steps) console.log('  ', await ev(s));
  ws.close(); p.kill(); process.exit(0);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
