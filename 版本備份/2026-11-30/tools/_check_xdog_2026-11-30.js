/* 聖誕狗季節寵物：活動期間出現在寵物欄、可入住小屋、姿勢換圖動畫 */
const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9417', '--user-data-dir=' + path.join(__dirname, 'results', '_xp' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9417/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; const errs = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; }
    if (d.method === 'Runtime.exceptionThrown') errs.push((d.params.exceptionDetails.exception || {}).description || d.params.exceptionDetails.text); };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Page.navigate', { url: 'http://localhost:8765/' }); await sleep(4500);
  const steps = [
    // 0) 素材檔都在
    `(async()=>{const rs=await Promise.all([1,2,3,4,5].map(i=>fetch('assets/pet-xdog'+i+'.webp').then(r=>r.status)));return 'files: '+rs.join(',')})()`,
    // 1) 非活動期：寵物欄沒有聖誕狗
    `(async()=>{if(!ST.house)ST.house={lv:0,cur:0,rooms:{},pets:{}};await goHouse();await new Promise(r=>setTimeout(r,600));
      const names=[...document.querySelectorAll('#hpet .hpc b')].map(b=>b.textContent);
      return 'offseason: mbOpen='+mbOpen()+' cards='+names.join(',')+' hasXdog='+names.includes('聖誕狗')})()`,
    // 2) 開預覽（=活動期）：聖誕狗卡出現＋入住按鈕＋sprite 圖掛上
    `(async()=>{MB_PREV='1218';petUpdate();
      const cards=[...document.querySelectorAll('#hpet .hpc')];const c=cards.find(x=>x.textContent.includes('聖誕狗'));
      const btn=c&&c.querySelector('[data-pet="xdog"]');const use=c&&c.querySelector('use');
      const im=document.getElementById('sc-pet_xdog');
      return 'inseason: card='+!!c+' btn='+!!(btn&&btn.textContent.includes('入住'))+' use='+(use?use.getAttribute('href'):'-')+' spriteHref='+(im?im.getAttribute('href').slice(-20):'-')+' dim='+JSON.stringify(SC_DIM.pet_xdog)})()`,
    // 3) 點入住 → 存檔有 home、房間裡出現聖誕狗
    `(async()=>{const b=document.querySelector('#hpet [data-pet="xdog"]');b.click();await new Promise(r=>setTimeout(r,700));
      const P=ST.house.pets.xdog;const inRoom=!!document.querySelector('.pet[data-p="xdog"] use[href^="#sc-pet_xdog"]');
      const recs=[...document.querySelectorAll('#hpet .hpc')].find(x=>x.textContent.includes('聖誕狗'));
      return 'movein: home='+(P&&P.home)+' room='+(P&&P.room)+' inRoom='+inRoom+' btnText='+(recs&&recs.querySelector('[data-pet]').textContent)})()`,
    // 4) AM 姿勢換圖：sleep→xdog5、happy→xdog4、idle→回 xdog1
    `(async()=>{const b=document.querySelector('.pet[data-p="xdog"] .petb');const r=b&&AM.wm.get(b);if(!r)return 'am: noRec';
      const u=b.querySelector('use');
      AM.play(r,'sleep',{pri:4});const s1=u.getAttribute('href');
      AM.play(r,'happy',{pri:4});const s2=u.getAttribute('href');
      AM.home(r);const s3=u.getAttribute('href');
      return 'frames: sleep='+s1+' happy='+s2+' idle='+s3+' prof='+r.prof})()`,
    // 5) 摸牠加愛心
    `(async()=>{const el=document.querySelector('.pet[data-p="xdog"]');el&&petTap('xdog',el);return 'love: '+(ST.house.pets.xdog.love||0)})()`,
    // 6) 回森林後關閉預覽 → 寵物欄消失；再入住後關預覽仍顯示
    `(async()=>{const b=document.querySelector('#hpet [data-pet="xdog"]');b.click();await new Promise(r=>setTimeout(r,500));
      MB_PREV=null;petUpdate();
      const gone=![...document.querySelectorAll('#hpet .hpc b')].some(x=>x.textContent==='聖誕狗');
      document.querySelector('#hpet'); // back
      return 'gone-when-forest: '+gone+' home='+(ST.house.pets.xdog&&ST.house.pets.xdog.home)})()`,
    `(async()=>{MB_PREV='1218';petUpdate();document.querySelector('#hpet [data-pet="xdog"]').click();await new Promise(r=>setTimeout(r,500));
      MB_PREV=null;petUpdate();
      const kept=[...document.querySelectorAll('#hpet .hpc b')].some(x=>x.textContent==='聖誕狗');
      return 'kept-when-home: '+kept+' home='+ST.house.pets.xdog.home})()`,
  ];
  for (const s of steps) console.log(await ev(s));
  if (errs.length) console.log('JSERR:', errs.slice(0, 5).join(' | ')); else console.log('no js errors');
  ws.close(); p.kill(); process.exit(0);
})();
