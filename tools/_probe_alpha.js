const{spawn}=require('child_process');const path=require('path');
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const p=spawn(CH,['--headless=new','--disable-gpu','--remote-debugging-port=9441','--user-data-dir='+path.join(__dirname,'results','_pa'+Date.now()),'about:blank'],{stdio:'ignore'});
let tabs;for(let i=0;i<40;i++){try{tabs=await(await fetch('http://127.0.0.1:9441/json')).json();if(tabs.length)break}catch(e){}await sleep(250)}
const ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let id=0;const pend={};ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id&&pend[d.id]){pend[d.id](d);delete pend[d.id]}};
const send=(m,pr={})=>new Promise(r=>{const i=++id;pend[i]=r;ws.send(JSON.stringify({id:i,method:m,params:pr}))});
const ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});
  if(r.result.exceptionDetails)return 'EXC '+JSON.stringify(r.result.exceptionDetails).slice(0,300);
  return r.result&&r.result.result?r.result.result.value:JSON.stringify(r)};
await send('Page.enable');await send('Page.navigate',{url:'http://localhost:8765/index.html'});await sleep(2000);
console.log(await ev(`(async()=>{
const load=u=>new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>rej('x'+u);im.src=u});
const probe=async(u)=>{const im=await load(u);const w=im.naturalWidth,h=im.naturalHeight;
const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(im,0,0);
const d=x.getImageData(0,0,w,h).data;const pts=[];
for(const pr of[[.5,.5],[.5,.3],[.3,.5],[.7,.6],[.5,.7]]){const q=((pr[1]*h|0)*w+(pr[0]*w|0))*4;pts.push([d[q],d[q+1],d[q+2],d[q+3]].join(','))}
return w+'x'+h+' ctr:['+pts.join('][')+']'};
return 'orig: '+await probe('/tools/results/_orig/assets__items__food_bread.webp')+' | new: '+await probe('/assets/items/food_bread.webp');
})()`));
ws.close();p.kill()})();
