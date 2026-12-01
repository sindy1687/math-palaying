const{spawn}=require('child_process');const path=require('path'),fs=require('fs');
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const p=spawn(CH,['--headless=new','--disable-gpu','--remote-debugging-port=9441','--window-size=400,400','--user-data-dir='+path.join(__dirname,'results','_pk'+Date.now()),'about:blank'],{stdio:'ignore'});
let tabs;for(let i=0;i<40;i++){try{tabs=await(await fetch('http://127.0.0.1:9441/json')).json();if(tabs.length)break}catch(e){}await sleep(250)}
const ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let id=0;const pend={};ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id&&pend[d.id]){pend[d.id](d);delete pend[d.id]}};
const send=(m,pr={})=>new Promise(r=>{const i=++id;pend[i]=r;ws.send(JSON.stringify({id:i,method:m,params:pr}))});
const ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});if(r.result.exceptionDetails)return 'EXC '+JSON.stringify(r.result.exceptionDetails).slice(0,200);return r.result&&r.result.result?r.result.result.value:r};
await send('Page.enable');await send('Page.navigate',{url:'http://localhost:8765/index.html'});await sleep(8000);
// 直接渲染兩種身形的合成：直立(bunny) vs 矮寬(octo)
await ev(`ST.equip={backpack:1};document.body.innerHTML='<div style="display:flex;gap:20px;padding:20px;background:#b8d97a">'
  +'<div id="a1" class="mepack" style="background:#fff2;padding:10px;border-radius:8px"></div>'
  +'<div id="a2" class="mepack pkfront" style="background:#fff2;padding:10px;border-radius:8px"></div></div>';
  document.getElementById('a1').innerHTML=packImg('front','pk-mir')+'<svg viewBox="-60 -140 120 145" style="width:170px">'+animal('bunny',0,0,1,{cls:''})+'</svg>';
  document.getElementById('a2').innerHTML=packImg('front','pk-mir')+'<svg viewBox="-60 -140 120 145" style="width:170px">'+animal('octo',0,0,1,{cls:''})+'</svg>';
  'ok'`);
await sleep(800);
const shot=await send('Page.captureScreenshot',{format:'png'});
fs.writeFileSync(path.join(__dirname,'results','_pk_cmp.png'),Buffer.from(shot.result.data,'base64'));
ws.close();p.kill();console.log('done')})();
