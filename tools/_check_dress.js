/* 換裝系統驗證：無頭 Chrome 開 index.html，驗證系列完整圖切換、解鎖、試穿/取消/裝備流程、截圖供目視
   用法：node tools/_check_dress.js [--shot=1]（--shot 產生 tools/results/_dress_shot.png + _dress_modal.png）
   需先開 `node _srv.js`（8765）。 */
const { spawn } = require('child_process'); const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9463;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, '--window-size=1720,1400', '--user-data-dir=' + path.resolve(__dirname, 'results', '_dr' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 50; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs && tabs.length) break; } catch (e) { } await sleep(300); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const P = {};
  ws.onmessage = e => { const d = JSON.parse(e.data); if (d.id && P[d.id]) { P[d.id](d); delete P[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; P[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async x => { const r = await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify(r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4500);
  const R = await ev(`(async()=>{
    const out={fail:[]},ok=(n,c)=>{out[n]=c?'ok':'FAIL';if(!c)out.fail.push(n)};
    ok('WEARS',typeof WEARS==='object'&&Object.keys(WEARS).length>=8);
    ok('OUTFIT_FULL',typeof OUTFIT_FULL==='object'&&OUTFIT_FULL.length>=4);
    ok('flowerSetEntries',['rose','daisy'].every(id=>lookEntry(id)&&lookEntry(id).have.girl&&lookEntry(id).have.boy&&wearSetItems(id).length===3));
    ok('genderSetEntries',lookEntry('pink').gender==='girl'&&lookEntry('cowboy').gender==='boy'&&lookEntry('pink').have.girl&&!lookEntry('pink').have.boy&&lookEntry('cowboy').have.boy&&!lookEntry('cowboy').have.girl&&wearSetItems('pink').length===3&&wearSetItems('cowboy').length===3);
    const newAssets=['assets/avatar/full_pink_girl.webp','assets/avatar/full_cowboy_boy.webp','assets/wear-pink-sweater.webp','assets/wear-pink-skirt.webp','assets/wear-pink-bag.webp','assets/wear-cowboy-cap.webp','assets/wear-cowboy-outfit.webp','assets/wear-cowboy-pack.webp'];
    const imageChecks=await Promise.all(newAssets.map(async src=>{try{const im=new Image();im.src=src;await im.decode();const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext('2d');x.drawImage(im,0,0);return x.getImageData(0,0,1,1).data[3]===0}catch(e){return false}}));
    ok('newTransparentAssets',imageChecks.length===newAssets.length&&imageChecks.every(Boolean));
    const craftImages={hat_rose:'wear-hat-rose',dress_rose:'wear-dress-rose',pin_rose:'wear-pin-rose',hat_daisy:'wear-hat-daisy',dress_daisy:'wear-dress-daisy',pin_daisy:'wear-pin-daisy'};
    const craftHtml=wearCraftCards();
    ok('craftObjectImages',Object.entries(craftImages).every(([k,img])=>WEARS[k]&&(WEARS[k].craftImg||WEARS[k].img)===img&&craftHtml.includes('assets/'+img+'.webp')));
    const savedAvatar=ST.avatar;ST.avatar='kidboy';
    const boyCraftHtml=wearCraftCards();
    const girlCraftHtml=(ST.avatar='kid',wearCraftCards());
    ST.avatar=savedAvatar;
    const boyCraftItems={shirt_lav:['wear-shirt-lav','薰衣草吊帶褲'],dress_rose:['wear-dress-rose','玫瑰吊帶褲'],dress_daisy:['wear-dress-daisy','雛菊吊帶褲']};
    ok('boyCraftObjectImages',Object.entries(boyCraftItems).every(([k,[img,name]])=>WEARS[k].boy&&boyCraftHtml.includes('assets/'+img+'-boy.webp')&&boyCraftHtml.includes('class="rcname">'+name+'</div>')));
    ok('genderCraftCards',girlCraftHtml.includes('assets/wear-pink-sweater.webp')&&!girlCraftHtml.includes('assets/wear-cowboy-cap.webp')&&boyCraftHtml.includes('assets/wear-cowboy-cap.webp')&&!boyCraftHtml.includes('assets/wear-pink-sweater.webp'));
    ok('helpers',[setUnlocked,lookUnlocked,fullImgKey,refreshOwnedSets,kidLook,setFullOf].every(f=>typeof f==='function'));
    // 底圖解析：base→ch_kid0；equippedSet 有系列但圖未就位(have=0)→回落 base
    ST.avatar='kid';ST.clothes={};ST.equippedSet='base';
    ok('kidBase',animal('kid',0,0,1,{cls:''}).includes('sc-ch_kid0'));
    const sunflower=OUTFIT_FULL.find(e=>e.id==='sunflower'),sunflowerGirlHave=sunflower.have.girl;
    ST.equippedSet='sunflower';sunflower.have.girl=0;
    ok('kidFullFallback',animal('kid',0,0,1,{cls:''}).includes('sc-ch_kid0'));
    sunflower.have.girl=sunflowerGirlHave;
    ok('kidFullSwap',animal('kid',0,0,1,{cls:''}).includes('sc-full_sunflower_girl'));
    ST.equippedSet='base';
    ok('kidSetOverride',animal('kid',0,0,1,{cls:'',set:'lavender'}).includes('sc-full_lavender_girl')&&animal('kid',0,0,1,{cls:'',set:'sunflower'}).includes('sc-full_sunflower_girl'));
    ok('kidboyBase',animal('kidboy',0,0,1,{cls:''}).includes('sc-ch_kidboy0'));
    ok('kidboySunflowerSwap',animal('kidboy',0,0,1,{cls:'',set:'sunflower'}).includes('sc-full_sunflower_boy'));
    ok('kidboyLavenderSwap',animal('kidboy',0,0,1,{cls:'',set:'lavender'}).includes('sc-full_lavender_boy'));
    ok('kidRoseSwap',animal('kid',0,0,1,{cls:'',set:'rose'}).includes('sc-full_rose_girl'));
    ok('kidboyRoseSwap',animal('kidboy',0,0,1,{cls:'',set:'rose'}).includes('sc-full_rose_boy'));
    ok('kidDaisySwap',animal('kid',0,0,1,{cls:'',set:'daisy'}).includes('sc-full_daisy_girl'));
    ok('kidboyDaisySwap',animal('kidboy',0,0,1,{cls:'',set:'daisy'}).includes('sc-full_daisy_boy'));
    ok('kidPinkSwap',animal('kid',0,0,1,{cls:'',set:'pink'}).includes('sc-full_pink_girl'));
    ok('kidboyCowboySwap',animal('kidboy',0,0,1,{cls:'',set:'cowboy'}).includes('sc-full_cowboy_boy'));
    ok('genderImageFallback',animal('kid',0,0,1,{cls:'',set:'cowboy'}).includes('sc-ch_kid0')&&animal('kidboy',0,0,1,{cls:'',set:'pink'}).includes('sc-ch_kidboy0'));
    ok('genderLookLists',(()=>{ST.avatar='kid';const girls=LOOK_LIST();ST.avatar='kidboy';const boys=LOOK_LIST();ST.avatar='kid';return girls.includes('pink')&&!girls.includes('cowboy')&&boys.includes('cowboy')&&!boys.includes('pink')&&!lookUnlocked('cowboy')})());
    // 動物疊裝路徑保留（o.wear／o.me）
    ST.outfit={hat:'hat_sun',top:null,acc:null};
    ok('bearWear',animal('bear',0,0,1,{me:1}).includes('wear-hat-sun'));
    ok('catWearOpt',animal('cat',0,0,1,{wear:{hat:'hat_rose'}}).includes('hat-rosecrown'));
    ok('npcNoHat',!animal('owl',0,0,1,{}).includes('hat-'));
    // 解鎖：集齊全部單件才有該系列
    ST.clothes={hat_sun:1,dress_sun:1,pin_sun:1};
    ok('setPartial',!setUnlocked('sunflower')&&!refreshOwnedSets().includes('sunflower'));
    ST.clothes.over_sun=1;
    ok('setFull',setUnlocked('sunflower')&&refreshOwnedSets().includes('sunflower')&&ST.ownedSets.includes('sunflower'));
    ST.clothes={hat_rose:1,dress_rose:1};
    ok('roseSetPartial',!setUnlocked('rose')&&!refreshOwnedSets().includes('rose'));
    ST.clothes.pin_rose=1;
    ok('roseSetFull',setUnlocked('rose')&&refreshOwnedSets().includes('rose'));
    ST.clothes={hat_daisy:1,dress_daisy:1};
    ok('daisySetPartial',!setUnlocked('daisy')&&!refreshOwnedSets().includes('daisy'));
    ST.clothes.pin_daisy=1;
    ok('daisySetFull',setUnlocked('daisy')&&refreshOwnedSets().includes('daisy'));
    ST.clothes={pink_sweater:1,pink_skirt:1};
    ok('pinkSetPartial',!setUnlocked('pink')&&!refreshOwnedSets().includes('pink'));
    ST.clothes.pink_bag=1;
    ST.avatar='kid';
    ok('pinkSetFull',setUnlocked('pink')&&lookUnlocked('pink')&&refreshOwnedSets().includes('pink'));
    ST.clothes={cowboy_cap:1,cowboy_outfit:1};
    ST.avatar='kidboy';
    ok('cowboySetPartial',!setUnlocked('cowboy')&&!refreshOwnedSets().includes('cowboy'));
    ST.clothes.cowboy_pack=1;
    ok('cowboySetFull',setUnlocked('cowboy')&&lookUnlocked('cowboy')&&refreshOwnedSets().includes('cowboy'));
    ST.clothes={hat_sun:1,dress_sun:1,over_sun:1,pin_sun:1};
    // 遷移：舊版成套 outfit → equippedSet
    const st={outfit:{hat:'hat_sun',top:'dress_sun',acc:'pin_sun'},clothes:{hat_sun:1,dress_sun:1,over_sun:1,pin_sun:1}};
    ok('setFullOf',setFullOf(st)==='sunflower');
    // 換裝介面：系列切換、取消不寫入、裝備寫入、鎖定阻擋
    ST.equippedSet='base';openDress();
    ok('dressModal',!!document.querySelector('.dress-m'));
    document.getElementById('dNext').click();
    ok('cycle',DTRIAL==='sunflower');
    ok('lockedBtn',document.getElementById('dOk').disabled===false); // sunflower 已集齊→可裝
    document.getElementById('dNo').click();
    ok('cancelKeeps',ST.equippedSet==='base');
    openDress();DTRIAL='sunflower';document.getElementById('dOk').click();
    ok('equip',ST.equippedSet==='sunflower');
    ST.clothes={hat_sun:1};refreshOwnedSets();
    openDress();DTRIAL='lavender';document.getElementById('dOk').click();
    ok('lockedRevert',ST.equippedSet==='sunflower'); // lavender 沒集齊→維持
    openDress();document.getElementById('dPrev').click();document.getElementById('dOk').click();
    ok('backToBase',ST.equippedSet==='base');
    ST.avatar='kid';ST.clothes={pink_sweater:1,pink_skirt:1,pink_bag:1};openDress();DTRIAL='pink';document.getElementById('dOk').click();
    ok('equipGirlExclusive',ST.equippedSet==='pink');
    ST.avatar='kidboy';ST.clothes={cowboy_cap:1,cowboy_outfit:1,cowboy_pack:1};openDress();
    ok('oppositeSetPreviewsBase',DTRIAL==='base'&&!LOOK_LIST().includes('pink'));
    DTRIAL='cowboy';document.getElementById('dOk').click();
    ok('equipBoyExclusive',ST.equippedSet==='cowboy');
    // 製作
    ST.clothes={};ST.items={};
    wearMake('hat_sun'); // 材料不足 → 失敗
    ok('noMatsFail',!ST.clothes.hat_sun);
    return JSON.stringify(out)})()`);
  const o = JSON.parse(R.startsWith('EXC') ? '{"fail":["eval"],"EXC":' + JSON.stringify(R) + '}' : R);
  Object.entries(o).forEach(([k, v]) => { if (k !== 'fail' && k !== 'EXC') console.log(String(v).padEnd(5), k); });
  if (o.EXC) console.log('EVAL ERR', o.EXC);
  if (process.argv.includes('--shot=1') || process.argv.includes('--shot')) {
    await ev(`(async()=>{
      document.getElementById('dshot')&&document.getElementById('dshot').remove();
      const d=document.createElement('div');d.id='dshot';d.style.cssText='position:fixed;inset:0;background:#fdf6e3;z-index:99999;overflow:auto;padding:8px';
      const kinds=['kid','kidboy','bear','bunny'];
      const sets=['base','sunflower','lavender','pink','cowboy'];
      d.innerHTML='<h3>完整穿搭預覽（欄：角色／列：equippedSet）</h3>'+sets.map(s=>'<div style="display:flex;gap:2px;align-items:flex-end;border-bottom:1px solid #d9bc86">'+kinds.map(k=>'<div style="text-align:center"><svg viewBox="-80 -148 160 160" width="160" height="160">'+animal(k,0,0,1.2,{cls:'',set:s})+'</svg><div style="font-size:10px">'+k+' '+s+'</div></div>').join('')+'</div>').join('')
        +'<div style="display:flex;gap:8px;align-items:center;padding:6px 0"><b style="font-size:11px">圓形頭像</b>'+kinds.map(k=>'<div style="text-align:center"><div style="width:96px;height:96px;border-radius:50%;border:2px solid #b99a68;overflow:hidden;background:#fdf6e3"><svg viewBox="'+(typeof avVB==='function'?avVB(k):'-48 -140 96 104')+'" width="96" height="96">'+animal(k,0,0,1,{cls:'',set:'sunflower'})+'</svg></div><div style="font-size:10px">'+k+'</div></div>').join('')+'</div>';
      document.body.appendChild(d);return 1})()`);
    await sleep(700);
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(__dirname, 'results', '_dress_shot.png'), Buffer.from(shot.result.data, 'base64'));
    console.log('shot → tools/results/_dress_shot.png');
    await ev(`document.getElementById('dshot').remove();ST.clothes={hat_sun:1,dress_sun:1,over_sun:1,pin_sun:1};ST.equippedSet='base';openDress();document.getElementById('dNext').click();1`);
    await sleep(400);
    const shot2 = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(__dirname, 'results', '_dress_modal.png'), Buffer.from(shot2.result.data, 'base64'));
    console.log('modal → tools/results/_dress_modal.png');
  }
  console.log(o.fail && o.fail.length ? 'FAIL: ' + o.fail.join(',') : 'ALL OK');
  ws.close(); p.kill(); process.exit(o.fail && o.fail.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
