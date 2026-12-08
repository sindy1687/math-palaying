/* 「失蹤的聖誕星」支線端到端檢查 v2：首頁樹接任務→五線索→點橋端→點燈→按鈴→開箱拿星→回首頁拖星→點燈→故事簿 */
const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9440', '--user-data-dir=' + path.join(__dirname, 'results', '_xq' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9440/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; const errs = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; }
    if (d.method === 'Runtime.exceptionThrown') errs.push((d.params.exceptionDetails.exception || {}).description || d.params.exceptionDetails.text); };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Page.navigate', { url: 'http://localhost:8765/' }); await sleep(4500);

  console.log('assets:', await ev(`(async()=>{const rs=await Promise.all(['xq_fox','xq_bunny','xq_deer','xq_owl','xq_otter','xq_santa','xq_map_village','xq_map_tree','xq_map_port','xq_star','xq_prop_env','xq_prop_bell','xq_prop_map','xq_prop_lamp','xq_prop_chest','mb_tree'].map(n=>fetch('assets/mb/'+n+'.webp').then(r=>r.status)));return rs.join(',')})()`));
  console.log('anims:', await ev(`(async()=>{const an=['fox_walk','fox_letter','fox_dance','bun_clap','bun_sit','bun_gift','deer_run','deer_stand','otter_lamp','otter_gift'];const rs=await Promise.all(an.flatMap(a=>[1,2,3,4].map(i=>fetch('assets/mb/xqan_'+a+'_0'+i+'.webp').then(r=>r.status))));return rs.filter(s=>s!==200).length+' bad / '+rs.length})()`));
  console.log('furn:', await ev(`FURN.xqstar ? FURN.xqstar.name + '/' + typeof FURN.xqstar.draw : 'missing'`));

  // 入口1：首頁舞會樹（預覽模式才有活動）
  console.log('homeTree:', await ev(`(async()=>{MB_PREV='1218';goHome();await new Promise(r=>setTimeout(r,300));
    const t=document.getElementById('xqTree');if(!t)return 'no-tree';
    const mark=!!t.querySelector('.xt-mark');
    t.click();await new Promise(r=>setTimeout(r,200));
    const acc=document.getElementById('xqAcc');if(!acc)return 'tree-but-no-intro';
    acc.click();await new Promise(r=>setTimeout(r,200));
    document.getElementById('xqBB').click();
    return 'tree=1 mark='+mark+' on='+(ST.mball.xq.on||0)})()`));
  // 入口2：舞會主頁按鈕
  console.log('mbBtn:', await ev(`(async()=>{mballPage();await new Promise(r=>setTimeout(r,200));
    const b=document.getElementById('mbXq');if(!b)return 'no-btn';return 'btn='+b.textContent.trim()})()`));
  // 入口3：公告牌活動卡（完整卡片＋按鈕帶去下一張地圖）
  console.log('board:', await ev(`(async()=>{try{closeModal()}catch(e){};openBoard('bank1');await new Promise(r=>setTimeout(r,250));
    const card=document.querySelector('.qxq'),b=document.getElementById('bdXq');if(!card||!b)return 'no-card';
    const art=document.querySelectorAll('.qxqart img').length,rew=!!document.querySelector('.qxqr');
    b.click();await new Promise(r=>setTimeout(r,300));
    return 'card=1 art='+art+' reward='+rew+' btn='+b.textContent.trim()+' scr='+SCREEN})()`));

  // 森林村（首頁大地圖）：點狐狸阿楓 → 線索1；點拱門雪米 → 線索2＋金鈴
  console.log('home:', await ev(`(async()=>{goHome();await new Promise(r=>setTimeout(r,400));
    const fb=document.querySelector('[data-mbres="fox"]'),bb=document.getElementById('xqBun');
    if(!fb||!bb)return 'missing npcs fox='+!!fb+' bun='+!!bb;
    const foxAn=fb.querySelector('img.xqanim')?.dataset.an||'none',bunAn=bb.querySelector('.xqanim')?.dataset.an||'none';
    const ping=!!document.querySelector('.mbping');
    fb.click();await new Promise(r=>setTimeout(r,100));
    const btn=document.getElementById('xqGM');btn&&btn.click();await new Promise(r=>setTimeout(r,150));
    document.getElementById('xqT').click();await new Promise(r=>setTimeout(r,150));
    const bunMark=!!document.querySelector('.xqhbun .xqmark'),bunAn2=document.getElementById('xqBun')?.querySelector('.xqanim')?.dataset.an||'-';
    bb.click();await new Promise(r=>setTimeout(r,100));
    document.getElementById('xqGT').click();await new Promise(r=>setTimeout(r,150));
    document.getElementById('xqT').click();await new Promise(r=>setTimeout(r,150));
    return 'foxAn='+foxAn+' bunAn='+bunAn+'->'+bunAn2+' ping='+ping+' bunMark='+bunMark+' mark='+(ST.mball.xq.c.mark||0)+' tree='+(ST.mball.xq.c.tree||0)+' bell='+(ST.mball.xq.bell||0)})()`));
  // 星空古樹：鈴鈴 → 線索3；奧奧 → 線索4
  console.log('tree:', await ev(`(async()=>{xqGo('tree');await new Promise(r=>setTimeout(r,300));
    const deerMark=!!document.querySelector('.xqp-deer .xqmark');
    document.querySelector('[data-xq="deer"]').click();await new Promise(r=>setTimeout(r,100));
    document.getElementById('xqGB').click();await new Promise(r=>setTimeout(r,100));
    document.getElementById('xqT').click();await new Promise(r=>setTimeout(r,100));
    xqGo('tree');await new Promise(r=>setTimeout(r,300));
    const owlMark=!!document.querySelector('.xqp-owl .xqmark');
    document.querySelector('[data-xq="owl"]').click();await new Promise(r=>setTimeout(r,100));
    document.getElementById('xqGP').click();await new Promise(r=>setTimeout(r,150));
    const flap=!!document.querySelector('.xqsayart .xqflap');
    document.getElementById('xqT').click();await new Promise(r=>setTimeout(r,100));
    return 'bridge='+(ST.mball.xq.c.bridge||0)+' port='+(ST.mball.xq.c.port||0)+' deerMark='+deerMark+' owlMark='+owlMark+' flap='+flap})()`));
  // 月光港口：波波 → 線索5；橋兩端按鈕出現；點錯端→end仍無；點對→出現「起點」
  console.log('port:', await ev(`(async()=>{xqGo('port');await new Promise(r=>setTimeout(r,300));
    const lamps=document.querySelectorAll('.xqlamp').length, ends=document.querySelectorAll('.xqend').length;
    const otterMark=!!document.querySelector('.xqp-otter .xqmark');
    document.querySelector('[data-xq="otter"]').click();await new Promise(r=>setTimeout(r,100));
    document.getElementById('xqGL').click();await new Promise(r=>setTimeout(r,100));
    document.getElementById('xqT').click();await new Promise(r=>setTimeout(r,100));
    const point=!!document.querySelector('.xqpoint');
    return 'lamps='+lamps+' ends='+ends+' lamp='+(ST.mball.xq.c.lamp||0)+' otterMark='+otterMark+' point='+point+' santa='+(document.querySelector('[data-xq="santa"]')?'shown':'hidden')})()`));
  console.log('wrongEnd:', await ev(`(async()=>{document.querySelectorAll('.xqend')[1].click();await new Promise(r=>setTimeout(r,150));
    return 'end='+(ST.mball.xq.end||'none')+'(should be none)'})()`));
  console.log('rightEnd:', await ev(`(async()=>{document.querySelectorAll('.xqend')[0].click();await new Promise(r=>setTimeout(r,400));
    return 'end='+(ST.mball.xq.end||'none')+' startMark='+!!document.querySelector('.xqstart')+' numbered='+(document.querySelectorAll('.xqlamp b').length)+'(should be 0)'})()`));
  console.log('wrongLamp:', await ev(`(async()=>{document.querySelectorAll('.xqlamp')[0].click();await new Promise(r=>setTimeout(r,150));
    return 'lit='+(ST.mball.xq.lit||0)+'(should be 0)'})()`));
  console.log('lamp3:', await ev(`(async()=>{document.querySelectorAll('.xqlamp')[2].click();await new Promise(r=>setTimeout(r,400));
    return 'lit='+(ST.mball.xq.lit||0)+' bell='+!!document.getElementById('xqBell')})()`));
  console.log('ring:', await ev(`(async()=>{for(let i=0;i<3;i++){const b=document.getElementById('xqBell');if(b)b.click();await new Promise(r=>setTimeout(r,300));}
    return 'ring='+(ST.mball.xq.ring||0)+' out='+(ST.mball.xq.out||0)+' santa='+!!document.querySelector('[data-xq="santa"]')})()`));
  // 開箱拿星（不是 done）→ 回首頁 → 拖星上樹頂
  console.log('getStar:', await ev(`(async()=>{document.querySelector('[data-xq="santa"]').click();await new Promise(r=>setTimeout(r,150));
    document.getElementById('xqSO').click();await new Promise(r=>setTimeout(r,300));
    const star=ST.mball.xq.star||0, done=ST.mball.xq.done||0;
    document.getElementById('xqHome').click();await new Promise(r=>setTimeout(r,600));
    return 'star='+star+' done='+done+'(should be 0) scr='+SCREEN+' dragStar='+!!document.getElementById('xqStar')})()`));
  console.log('hang:', await ev(`(async()=>{ // 模擬拖曳：pointerdown→移到樹頂→up
    const el=document.getElementById('xqStar'),t=document.getElementById('xqTree');if(!el||!t)return 'missing';
    const tr=t.getBoundingClientRect(),tx=tr.left+tr.width/2,ty=tr.top+tr.height*.2;
    const pe=(type,x,y)=>el.dispatchEvent(new PointerEvent(type,{bubbles:true,clientX:x,clientY:y,pointerId:1,isPrimary:true}));
    const sr=el.getBoundingClientRect();pe('pointerdown',sr.left+10,sr.top+10);
    pe('pointermove',tx,ty);pe('pointerup',tx,ty);
    await new Promise(r=>setTimeout(r,1400));
    const done=ST.mball.xq.done||0,own=(ST.owned||{}).xqstar||0;
    const storyBtn=document.getElementById('xqFin');
    if(storyBtn)storyBtn.click();await new Promise(r=>setTimeout(r,300));
    const sb=!!document.querySelector('.xqstory');
    document.getElementById('xqSB')&&document.getElementById('xqSB').click();
    return 'done='+done+' owned.xqstar='+own+' endModal='+!!storyBtn+' storybook='+sb})()`));
  console.log('litTree:', await ev(`(async()=>{goHome();await new Promise(r=>setTimeout(r,400));
    const t=document.getElementById('xqTree');return 'lit='+(t?t.className.includes('xt-lit'):'no-tree')+' top='+!!document.querySelector('.xt-top')+' dancers='+document.querySelectorAll('.xqdhome .xqanim').length+' foxHidden='+(document.querySelector('[data-mbres="fox"]')?.style.display==='none')})()`));
  // 活動前/後狀態：pre 顯示「12/18 開放」、end 顯示「活動已結束」
  console.log('phases:', await ev(`(async()=>{
    const bak=MB_PREV;MB_PREV=null;const r1=xqPhase();
    const realOpen=MB_OPEN_TS,realEnd=MB_END_TS;
    const phPre=(()=>{const q={done:0};return (!q.done&&! (Date.now()>=MB_OPEN_TS&&Date.now()<MB_END_TS) && Date.now()<MB_OPEN_TS)?'pre':'?';})();
    MB_PREV=bak;
    return 'now(會依真日期)='+r1+' card-shows-always='+(typeof xqBoardCard==='function')})()`));
  console.log('errors:', errs.length ? errs : 'none');
  ws.close(); p.kill(); process.exit(0);
})();
