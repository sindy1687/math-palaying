// 驗證多土地：頁籤/解鎖鏈/作物分地/一鍵收成澆水/土地資訊列/木牌等級
const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9455;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=' + PORT, '--window-size=1200,900', '--user-data-dir=' + path.join(__dirname, 'results', '_lnd' + Date.now()), 'http://localhost:8765/index.html'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:' + PORT + '/json')).json(); if (tabs.length) break } catch (e) {} await sleep(250); }
  const pg = tabs.find(t => t.type === 'page'); if (!pg) { console.log('NO-TAB'); p.kill(); process.exit(1); }
  const ws = new WebSocket(pg.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, p2 = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: p2 })) });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable');
  for (let i = 0; i < 40; i++) { if (await ev(`typeof goFarm==='function'&&typeof LAND_DEFS==='object'`) === true) break; await sleep(400); }
  console.log('setup:', await ev(`(()=>{const bl=document.getElementById('bootLoader');if(bl)bl.style.display='none';
    document.querySelectorAll('.mbox,#modal').forEach(m=>m.classList.add('hidden'));
    ST.leaves=999999;delete ST.farm;delete ST.farm2;delete ST.farm3;farmData('farm');return 'ok'})()`));
  console.log('tabs-lv1:', await ev(`(()=>{goFarm();
    return JSON.stringify({tabs:[...document.querySelectorAll('[data-land]')].map(b=>b.textContent.trim().slice(0,20)),
      hasRanchTab:!!document.querySelector('[data-land="ranch"]'),
      locked:[...document.querySelectorAll('[data-land]')].map(b=>b.disabled),
      info:document.querySelector('.farm-landinfo')?document.querySelector('.farm-landinfo').textContent.replace(/\s+/g,' ').slice(0,80):'MISSING',
      bulk:!!document.getElementById('fHarvAll')&&!!document.getElementById('fWaterAll'),
      beds:document.querySelectorAll('#fLand .bed').length,locks:document.querySelectorAll('#fLand .bed.lock b').length});})()`));
  console.log('cropzone-ui:', await ev(`(async()=>{const imgs=[...document.querySelectorAll('.cropzone-screen img')].filter(e=>e.src.includes('/ui/'));await Promise.all(imgs.map(e=>e.decode().catch(()=>null)));return JSON.stringify({title:document.querySelector('.cropzone-brand h1').textContent,
    zones:[...document.querySelectorAll('.cropzone-zones span')].map(e=>e.textContent),
    sidebar:[...document.querySelectorAll('.cropzone-sidebutton span')].map(e=>e.textContent),
    artLoaded:imgs.length>0&&imgs.every(e=>e.complete&&e.naturalWidth>0),
    lockArt:document.querySelectorAll('.cropzone-lock-art').length,
    hudHidden:getComputedStyle(document.getElementById('hud')).display==='none',
    noCurrency:!(/金幣|鑽石/.test(document.querySelector('.cropzone-screen').textContent)),
    mainColumns:getComputedStyle(document.querySelector('.cropzone-main')).gridTemplateColumns.split(' ').length===1})})()`));
  console.log('cropzone-admin:', await ev(`(()=>{document.getElementById('fHelp').click();const panel=document.getElementById('fHelpBox'),result={visible:!panel.hidden,landTabs:panel.querySelectorAll('[data-land]').length,upgrade:!!panel.querySelector('#fUp'),task:!!panel.querySelector('#fQuiz')};document.getElementById('fHelp').click();return JSON.stringify(result)})()`));
  console.log('crop-plot-alignment-setup:', await ev(`(async()=>{const F=farmData('farm'),now=Date.now();window.__farmPlotBeforeAlign=F.plots;F.plots=[
    {c:'carrot',t0:null,dur:1000000,water:false},
    {c:'carrot',t0:now-400,dur:1000000,water:true},
    {c:'carrot',t0:now-5000,dur:1000000,water:true},
    {c:'carrot',t0:now-700000,dur:1000000,water:true},
    {c:'cabbage',t0:now-5000,dur:1000000,water:true},
    {c:'onion',t0:now-700000,dur:1000000,water:true},
    {c:'corn',t0:now-2000000,dur:1000000,water:true},
    {c:'tomato',t0:now-2000000,dur:1000000,water:true}];
    drawLand();const imgs=[...document.querySelectorAll('#fLand .bed:not(.lock) .plot .farm-plot-art>img')];await Promise.all(imgs.map(e=>e.decode().catch(()=>null)));await new Promise(r=>setTimeout(r,900));return 'ok'})()`));
  const cropMeasure=`(()=>{const plots=[...document.querySelectorAll('#fLand .bed:not(.lock) .plot')],overlay=document.getElementById('farmPlantOverlay'),overlayStyle=overlay&&getComputedStyle(overlay),modal=document.getElementById('modal'),modalZ=modal?Number(getComputedStyle(modal).zIndex):0,items=plots.map((p,i)=>{const img=overlay&&overlay.querySelector('[data-plot-index="'+p.dataset.pl+'"]');if(!img)return{index:i,missing:true};const r=p.getBoundingClientRect(),a=img.getBoundingClientRect(),delta=Math.round((a.left+a.width/2-(r.left+r.width/2))*10)/10,bottomGap=(r.bottom-a.bottom)/r.height,transform=getComputedStyle(img).transform,scaleX=transform.startsWith('matrix(')?Number(transform.slice(7).split(',')[0]):1;return{index:i,row:i<4?1:2,phase:(p.className.match(/farm-phase-\\w+/)||[])[0],height:a.height,centered:Math.abs(delta)<1.5,scaleMatches:Math.abs(scaleX-.9)<0.01,bottomGap,extendsUp:a.top<r.top,extendsSide:a.left<r.left||a.right>r.right,overlayOk:img.parentElement===overlay&&!p.querySelector('.farm-plot-art>img.cstage')}});const phaseHeights={};items.forEach(x=>{if(x.phase){if(!phaseHeights[x.phase])phaseHeights[x.phase]=[];phaseHeights[x.phase].push(x.height)}});return JSON.stringify({count:items.length,allAtTargetScale:items.every(x=>x.scaleMatches),allCentered:items.every(x=>x.centered),sameHeightByPhase:Object.values(phaseHeights).every(h=>Math.max(...h)-Math.min(...h)<1),allInOverlay:items.every(x=>x.overlayOk),overlayLayering:!!overlay&&overlayStyle.position==='fixed'&&overlayStyle.overflow==='visible'&&overlayStyle.pointerEvents==='none'&&overlayStyle.zIndex==='10',modalAbovePlants:!!overlay&&!!modal&&modalZ>Number(overlayStyle.zIndex),bottomAligned:items.every(x=>Math.abs(x.bottomGap-items[0].bottomGap)<0.02),plantsExtendAbove:items.some(x=>x.extendsUp),plantsExtendSideways:items.some(x=>x.extendsSide),rowHeights:[...new Set(plots.map(p=>Math.round(p.getBoundingClientRect().height)))],phases:[...new Set(items.map(x=>x.phase))]})})()`;
  const cropDesktop=JSON.parse(await ev(cropMeasure));
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await sleep(250);
  await sleep(900);
  const cropMobile=JSON.parse(await ev(cropMeasure));
  await send('Emulation.clearDeviceMetricsOverride');
  await ev(`(()=>{const F=farmData('farm');F.plots=window.__farmPlotBeforeAlign;delete window.__farmPlotBeforeAlign;drawLand();return 'restored'})()`);
  console.log('crop-plot-alignment:', JSON.stringify({desktop:cropDesktop,mobile:cropMobile}));
  console.log('cropbook:', await ev(`(()=>{document.getElementById('fCropBook').click();const title=document.querySelector('#mbox h2').textContent,cards=document.querySelectorAll('.cropbook-card').length;closeModal();return JSON.stringify({title,cards})})()`));
  console.log('cropbook-empty-state:', await ev(`(()=>{const old={farm:ST.farm,farm2:ST.farm2,farm3:ST.farm3};delete ST.farm;delete ST.farm2;delete ST.farm3;openCropBook();const starter=CROPS.carrot.n,visible=[...document.querySelectorAll('.cropbook-card')].some(c=>c.querySelector('b').textContent===starter);closeModal();for(const k of Object.keys(old)){if(old[k]===undefined)delete ST[k];else ST[k]=old[k]}return JSON.stringify({starterVisible:visible})})()`));
  console.log('locks:', await ev(`JSON.stringify([...document.querySelectorAll('#fLand .bed.lock b')].map(b=>b.textContent))`));
  console.log('unlock-farm2:', await ev(`(()=>{const F=ST.farm;F.lv=7;F.xp=flvAt(8).xp;ST.leaves=99999999;farmUpgrade();
    return JSON.stringify({lv:ST.farm.lv,unlocked2:landUnlocked('farm2'),unlocked3:landUnlocked('farm3')})})()`));
  await sleep(400);
  console.log('switch-farm2:', await ev(`(()=>{document.querySelector('[data-land="farm2"]').click();return 'cur='+CURLAND})()`));
  await sleep(400);
  console.log('farm2-plant-scale:', await ev(`(()=>{const F=farmData('farm2');F.plots[0]={c:'mango',t0:Date.now()-99999999,dur:1000,water:true};drawLand();const imgs=[...document.querySelectorAll('#farmPlantOverlay img')],scales=imgs.map(i=>i.style.transform),img=imgs[0],plot=document.querySelector('#fLand .plot[data-pl="'+img.dataset.plotIndex+'"]'),gap=plot.getBoundingClientRect().bottom-img.getBoundingClientRect().bottom,expected=parseFloat(getComputedStyle(plot).borderBottomWidth)+plot.clientHeight*.04-15;return JSON.stringify({land:CURLAND,count:imgs.length,allAtTargetScale:scales.length>0&&scales.every(s=>s==='scale(2)'),shiftedDown:Math.abs(gap-expected)<1})})()`));
  console.log('farm2-shop:', await ev(`(()=>{openShop('FARM');
    const names=[...document.querySelectorAll('.shop-seed .si b')].map(b=>b.textContent);
    return JSON.stringify({n:names.length,has:[names.filter(t=>/芒果|釋迦|楊桃|冰晶葡萄/.test(t)),names.filter(t=>/胡蘿蔔|薰衣草/.test(t))]});})()`));
  console.log('bulk:', await ev(`(()=>{document.querySelectorAll('.mbox,#modal').forEach(m=>m.classList.add('hidden'));
    const F=farmData('farm2');
    F.plots[0]={c:'mango',t0:Date.now()-99999999,dur:1000,water:true};F.plots[1]={c:'mango',t0:Date.now()-99999999,dur:1000,water:true};F.plots[2]={c:'mango',t0:null,dur:0,water:false};
    drawLand();
    const ripe=F.plots.filter(p=>plotState(p)==='ripe').length;
    farmHarvestAll();const barn=F.barn.mango;
    F.plots[3]={c:'mango',t0:null,dur:0,water:false};F.water=5;farmWaterAll();
    const wet=F.plots.filter(p=>p.water).length;
    return JSON.stringify({ripe,barn,water:F.water,wet});})()`));
  console.log('unlock-farm3:', await ev(`(()=>{ST.farm2.lv=8;goFarm();document.querySelector('[data-land="farm3"]').click();const F=farmData('farm3');F.plots[0]={c:'lavender',t0:Date.now()-99999999,dur:1000,water:true};drawLand();const imgs=[...document.querySelectorAll('#farmPlantOverlay img')],scales=imgs.map(i=>i.style.transform),img=imgs[0],plot=document.querySelector('#fLand .plot[data-pl="'+img.dataset.plotIndex+'"]'),gap=plot.getBoundingClientRect().bottom-img.getBoundingClientRect().bottom,expected=parseFloat(getComputedStyle(plot).borderBottomWidth)+plot.clientHeight*.04-15;return JSON.stringify({land:CURLAND,unlocked:landUnlocked('farm3'),allAtTargetScale:scales.length>0&&scales.every(s=>s==='scale(2)'),shiftedDown:Math.abs(gap-expected)<1,crops:Object.keys(CROPS).filter(k=>landOfCrop(k)==='farm3').length})})()`));
  console.log('done'); p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
