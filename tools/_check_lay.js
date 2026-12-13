const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9470;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const LAY = {"0.0":{"dx":-13,"dy":-10},"__add":[{"k":"pet_sheep","id":"mx1xfmt2","x":608,"y":273,"w":140},{"k":"cr_chick","id":"mx3hh4j6","x":614,"y":276,"w":140}],"add:mx1xfmt2":{"s":0.5,"dx":562,"dy":45,"del":1},"0.1.0.1.0.0":{"dx":17,"dy":-11,"del":1},"0.1.0.2.0.0":{"del":1},"0.1.0.0.0.0":{"del":1},"0.1.0.3.0.0":{"del":1},"0.0.12.0":{"dx":213,"dy":-112},"0.0.8.0":{"dx":91,"dy":-25,"s":0.76},"0.0.3.0":{"dx":69,"dy":29,"s":0.87},"0.0.4.0":{"dx":-36,"dy":10},"0.1.1.1":{"dx":-429,"dy":223,"s":1.15},"0.0.10.0":{"dx":72,"dy":-1},"0.1.1.3.0":{"dx":-584,"dy":-154,"s":0.57},"0.1.1.2.0":{"dx":-54,"dy":57},"0.1.1.2":{"dx":75,"dy":-86},"0.0.13.0":{"dx":238,"dy":-125},"0.0.9.0":{"dx":46,"dy":-25,"s":0.87},"0.1.1.4.0":{"dx":104,"dy":22,"s":0.66,"del":1},"0.1.1.4":{"dx":-39,"dy":-29},"0.0.14.0":{"dx":155,"dy":-137},"0.0.15.0":{"dx":122,"dy":-120},"0.0.16.0":{"dx":30,"dy":-108,"del":1},"0.0.17.0":{"dx":-200,"dy":-68},"0.0.5.0":{"dx":96,"dy":19,"s":0.87},"0.0.7.0":{"dx":63,"dy":-65},"0.0.6.0":{"dx":12,"dy":28},"0.1.1.0.0":{"dx":-52,"dy":-3},"0.1.1.2.1":{"dx":-77,"dy":-14},"0.2.0":{"dx":-286,"dy":59},"0.1.0.1.0":{"del":1},"0.0.12":{"dx":0,"dy":2},"0.1.0.3.0":{"dx":-348,"dy":-50,"del":1},"0.0.10":{"dx":-67,"dy":46},"add:mx3hh4j6":{"dx":37,"dy":1,"s":0.37},"1.0":{"dx":-4,"dy":-1},"1.1":{"dx":-1,"dy":-1}};
(async()=>{
  const p = spawn(CH, ['--headless=new','--disable-gpu','--remote-debugging-port='+PORT,'--window-size=1400,760','--user-data-dir='+path.join(__dirname,'results','_ly'+Date.now()),'http://localhost:8765/index.html'], {stdio:'ignore'});
  let tab=null;
  for(let i=0;i<50;i++){try{tab=await(await fetch(`http://localhost:${PORT}/json`)).json().then(l=>l.find(t=>t.type==='page'&&t.url.includes('index.html')));if(tab)break}catch(e){}await sleep(400)}
  const ws=new WebSocket(tab.webSocketDebuggerUrl);let id=0;const P={};
  ws.onmessage=e=>{const d=JSON.parse(e.data);if(P[d.id]){P[d.id](d);delete P[d.id]}};
  await new Promise(r=>ws.onopen=r);
  const send=(m,pr)=>{const i=++id;ws.send(JSON.stringify({id:i,method:m,params:pr}));return new Promise(r=>P[i]=r)};
  const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true});return r.result&&r.result.value};
  for(let i=0;i<60;i++){if(await ev("typeof goHome==='function'"))break;await sleep(500)}
  console.log(await ev(`(()=>{const bl=document.getElementById('bootLoader');if(bl)bl.style.display='none';ST.name='測試';ST.nameLocked=1;ST.avatar='bunny';ST.pageLay=ST.pageLay||{};ST.pageLay.homeGlade_L=${JSON.stringify(LAY)};goHome();
    return JSON.stringify({locs:VILLAGE_LOCATIONS.map(x=>x[0]),visible:[...document.querySelectorAll('.vil-entry')].map(g=>g.id+':'+(g.getBoundingClientRect().width>0?1:0))})})()`));
  const shot=await send('Page.captureScreenshot',{format:'png'});
  fs.writeFileSync('tools/results/village-userlay.png',Buffer.from(shot.result.data,'base64'));
  console.log('ok');p.kill();process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
