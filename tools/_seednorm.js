const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9464;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TARGET = +(process.env.TGT||0.73);
(async()=>{
  const files = JSON.parse(fs.readFileSync('tools/_seedlist.json'));
  const p = spawn(CH, ['--headless=new','--disable-gpu','--remote-debugging-port='+PORT,'--user-data-dir='+path.join(__dirname,'results','_sn'+Date.now()),'http://localhost:8765/tools/_seednorm.html'], {stdio:'ignore'});
  let tab=null;
  for(let i=0;i<50;i++){try{tab=await(await fetch(`http://localhost:${PORT}/json`)).json().then(l=>l.find(t=>t.type==='page'&&t.url.includes('_seednorm')));if(tab)break}catch(e){}await sleep(400)}
  const ws=new WebSocket(tab.webSocketDebuggerUrl);let id=0;const P={};
  ws.onmessage=e=>{const d=JSON.parse(e.data);if(P[d.id]){P[d.id](d);delete P[d.id]}};
  await new Promise(r=>ws.onopen=r);
  const send=(m,pr)=>{const i=++id;ws.send(JSON.stringify({id:i,method:m,params:pr}));return new Promise(r=>P[i]=r)};
  for(let i=0;i<30;i++){const t=(await send('Runtime.evaluate',{expression:'document.title',returnByValue:true})).result.result.value;if(t==='ready')break;await sleep(400)}
  for(const f of files){
    const r=(await send('Runtime.evaluate',{expression:`normOne(${JSON.stringify(f)},${TARGET})`,returnByValue:true,awaitPromise:true})).result.result.value;
    if(!r){console.log('FAIL',f);continue}
    fs.writeFileSync('assets/seed_packets/'+f,Buffer.from(r.split(',')[1],'base64'));
    console.log('ok',f);
  }
  p.kill();process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
