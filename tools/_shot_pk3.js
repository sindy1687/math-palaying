const{spawn}=require('child_process');const path=require('path'),fs=require('fs');
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const p=spawn(CH,['--headless=new','--disable-gpu','--remote-debugging-port=9441','--window-size=500,560','--user-data-dir='+path.join(__dirname,'results','_pk'+Date.now()),'about:blank'],{stdio:'ignore'});
let tabs;for(let i=0;i<40;i++){try{tabs=await(await fetch('http://127.0.0.1:9441/json')).json();if(tabs.length)break}catch(e){}await sleep(250)}
const ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let id=0;const pend={};ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id&&pend[d.id]){pend[d.id](d);delete pend[d.id]}};
const send=(m,pr={})=>new Promise(r=>{const i=++id;pend[i]=r;ws.send(JSON.stringify({id:i,method:m,params:pr}))});
const ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});if(r.result.exceptionDetails)return 'EXC '+JSON.stringify(r.result.exceptionDetails).slice(0,200);return r.result&&r.result.result?r.result.result.value:r};
await send('Page.enable');await send('Page.navigate',{url:'http://localhost:8765/index.html'});await sleep(8000);
console.log(await ev(`(async()=>{try{closeModal()}catch(e){};ST.avatar='octo';ST.equip=ST.equip||{};ST.equip.backpack=1;
furnMirror();await new Promise(r=>setTimeout(r,400));
const mp=document.querySelector('.mepack');const pk=mp&&mp.querySelector('.pkon');
return 'pkfront='+(mp?mp.classList.contains('pkfront'):'?')+' z='+(pk?getComputedStyle(pk).zIndex:'none')})()`));
const shot=await send('Page.captureScreenshot',{format:'png'});
fs.writeFileSync(path.join(__dirname,'results','_pk_mirror.png'),Buffer.from(shot.result.data,'base64'));
// 對照 bunny
console.log(await ev(`(async()=>{ST.avatar='bunny';furnMirror();await new Promise(r=>setTimeout(r,300));
const mp=document.querySelector('.mepack');return 'bunny pkfront='+(mp?mp.classList.contains('pkfront'):'?')})()`));
const shot2=await send('Page.captureScreenshot',{format:'png'});
fs.writeFileSync(path.join(__dirname,'results','_pk_mirror2.png'),Buffer.from(shot2.result.data,'base64'));
ws.close();p.kill();console.log('done')})();
