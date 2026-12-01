// 掃描 js/css/html 中所有 assets/ 引用，檢查檔案是否存在
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..');
const files=['index.html','css/style.css',...fs.readdirSync(path.join(ROOT,'js')).filter(f=>f.endsWith('.js')).map(f=>'js/'+f)];
const refs=new Set();
const re=/assets\/[A-Za-z0-9_\-\/\.]+\.(webp|png|jpg|jpeg|gif|svg)/g;
for(const f of files){
  const s=fs.readFileSync(path.join(ROOT,f),'utf8');
  let m;while((m=re.exec(s)))refs.add(m[0]);
}
// 動態拼接 pattern：assets/${x}.webp / assets/items/${x} 等
const dyn=new Set();
for(const f of files){
  const s=fs.readFileSync(path.join(ROOT,f),'utf8');
  let m;const re2=/assets\/[A-Za-z0-9_\-\/]*\$\{/g;
  while((m=re2.exec(s)))dyn.add(m[0]+'…');
}
let missing=[],ok=0;
for(const r of refs){
  if(fs.existsSync(path.join(ROOT,r)))ok++;
  else missing.push(r);
}
console.log('明確引用:',refs.size,'存在:',ok,'缺:',missing.length);
missing.forEach(m=>console.log('  MISSING:',m));
if(dyn.size)console.log('動態拼接(另查):',[...dyn].join(', '));
