// 驗證：冒險公會（標記→介面→回合制戰鬥→掉落→升級→戰敗→逃跑）
const{spawn}=require('child_process');const path=require('path');
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe',PORT=9473;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const p=spawn(CH,['--headless=new','--disable-gpu','--remote-debugging-port='+PORT,'--window-size=1150,880','--user-data-dir='+path.join(__dirname,'results','_gd'+Date.now()),'http://localhost:8765/index.html'],{stdio:'ignore'});
let tab=null;
for(let i=0;i<50;i++){try{tab=await(await fetch(`http://localhost:${PORT}/json`)).json().then(l=>l.find(t=>t.type==='page'&&t.url.includes('index.html')));if(tab)break}catch(e){}await sleep(400)}
const ws=new WebSocket(tab.webSocketDebuggerUrl);let id=0;const P={};const logs=[];
ws.onmessage=e=>{const d=JSON.parse(e.data);if(d.id&&P[d.id]){P[d.id](d);delete P[d.id]}
if(d.method==='Runtime.exceptionThrown')logs.push('EXC '+(d.params.exceptionDetails.exception&&d.params.exceptionDetails.exception.description||d.params.exceptionDetails.text||'').slice(0,400));
if(d.method==='Runtime.consoleAPICalled'&&d.params.type==='error')logs.push('CON '+d.params.args.map(a=>a.value||a.description||'').join(' ').slice(0,300))};
await new Promise(r=>ws.onopen=r);
const send=(m,pr)=>{const i=++id;ws.send(JSON.stringify({id:i,method:m,params:pr}));return new Promise(r=>P[i]=r)};
await send('Page.enable');await send('Runtime.enable');
const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true});if(r.result&&r.result.exceptionDetails)return 'EVERR '+(r.result.exceptionDetails.exception&&r.result.exceptionDetails.exception.description||r.result.exceptionDetails.text);return r.result&&r.result.result&&r.result.result.value};
for(let i=0;i<60;i++){if(await ev("typeof goGuild==='function'"))break;await sleep(500)}
await ev("(()=>{const bl=document.getElementById('bootLoader');if(bl)bl.style.display='none';ST.name='測試';ST.nameLocked=1;ST.avatar='bunny';ST.leaves=99999;return 1})()");
await sleep(1200);await ev("(()=>{closeModal&&closeModal();return 1})()");
const T=async(name,x)=>{console.log(name.padEnd(24),await ev(x))};

await T('村莊有公會標記',"!!document.getElementById('hs-guild')");
await T('點標記→公會modal',`(()=>{closeModal&&closeModal();document.getElementById('hs-guild').dispatchEvent(new Event('click',{bubbles:true}));return 1})()`);
await sleep(600);await ev("(()=>{if(!/冒險公會/.test((document.querySelector('#mbox h2')||{}).textContent||'')){closeModal();goGuild()}return 1})()");
await T('公會modal',`(()=>{const m=document.querySelector('#mbox h2');return m?m.textContent:'NO MODAL'})()`);
await T('場地清單',`(()=>{const zs=[...document.querySelectorAll('.gvz')].map(z=>z.textContent.trim().slice(0,20));const mons=[...document.querySelectorAll('[data-mon]')].map(b=>b.dataset.mon);return JSON.stringify({zs,mons})})()`);
await T('史萊姆開戰',`(()=>{document.querySelector('[data-mon="slime"]').click();const m=document.querySelector('#mbox h2');return (m?m.textContent:'NO')+' | img='+!!document.querySelector('.abt-mimg')})()`);
await T('打到勝利',`(()=>{let n=0;while(ABT&&!ABT.over&&n<50){document.querySelector('#abtAtk').click();n++}return JSON.stringify({over:ABT.over,rounds:n,xp:ST.adv.xp,w:ST.adv.w,mats:ST.adv.mats})})()`);
await T('回公會',`(()=>{document.querySelector('#abtBack').click();const m=document.querySelector('#mbox h2');return m?m.textContent:'NO'})()`);
await T('野狼開戰→逃跑',`(()=>{document.querySelector('[data-mon="wolf"]').click();document.querySelector('#abtRun').click();const m=document.querySelector('#mbox h2');return m?m.textContent:'NO'})()`);
await T('戰敗路徑',`(()=>{document.querySelector('#abtBack').click();advFight('wolf');ABT.php=1;document.querySelector('#abtAtk').click();return JSON.stringify({over:ABT.over,l:ST.adv.l,end:document.querySelector('.abt-end')?document.querySelector('.abt-end').textContent.slice(0,20):'none'})})()`);
await T('升級檢查',`(()=>{const A=advData();A.lv=1;A.xp=58;advFight('slime');let n=0;while(!ABT.over&&n<50){document.querySelector('#abtAtk').click();n++}return JSON.stringify({lv:advData().lv,upTxt:(document.querySelector('.abt-end')||{}).innerHTML&&document.querySelector('.abt-end').innerHTML.includes('升')})})()`);
await T('Lv3洞窟解鎖',`(()=>{const A=advData();A.lv=3;document.querySelector('#abtBack').click();const locks=[...document.querySelectorAll('.gvz.lock')].length;return 'lock='+locks})()`);
console.log('LOGS:');logs.slice(0,8).forEach(l=>console.log(' ',l));console.log('(none)'.repeat(!logs.length));
p.kill();process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
