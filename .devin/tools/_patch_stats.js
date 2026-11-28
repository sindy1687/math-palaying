const fs=require('fs');let s=fs.readFileSync('js/fun.js','utf8');
const rep=(a,b)=>{if(!s.includes(a)){console.log('MISS',a.slice(0,50));process.exit(1)}s=s.replace(a,b)};
// side: remove task, prac, how
let i=s.indexOf('  return `<div class="fp-card fp-task">'),j=s.indexOf('    <button class="fp-card fp-dexbtn"');
s=s.slice(0,i)+'  return `'+s.slice(j).replace(/^    /,'');
s=s.replace(/\n    <button class="fp-card fp-prac[^\n]*/,'').replace(/\n    <button class="fp-card fp-how"[^\n]*/,'');
// stats fn
rep('function fpSide() {',`function fpStats() {
  const f = fishToday(), tk = fishTask(), pct = Math.round(tk.prog / tk.def.goal * 100);
  return \`<div class="fp-card fp-task fp-taskm"><h3>每日任務</h3><b>\${tk.def.t}</b><div class="fp-bar"><i style="width:\${pct}%"></i></div><small>\${tk.done ? '已完成！' : \`\${tk.prog}／\${tk.def.goal}・領 \${tk.def.gain} 🍃\`}</small></div><div class="fpstat"><b id="fused">\${f.used}</b><span>今日拋竿</span></div><div class="fpstat"><b>\${f.total}</b><span>累計釣到</span></div><button class="fpstat fp-howm" id="fhow" type="button"><b>📖</b><span>釣魚說明</span></button>\`;
}
function fpSide() {`);
rep("  const f = fishSt(), kinds = fishKinds(), tk = fishTask(), pct = Math.round(tk.prog / tk.def.goal * 100);","  const f = fishSt(), kinds = fishKinds();");
rep("  $('#fpside').innerHTML = fpSide();","  $('#fpside').innerHTML = fpSide(); const st = $('#fpstats'); if (st) st.innerHTML = fpStats();");
// remove prac handler
s=s.replace(/  \$\('#fprac'\)\.onclick = \(\) => \{[\s\S]*?fpRefreshSide\(\);\n  \};\n/,'');
rep('<div class="fp-stats"><div class="fpstat"><b id="fused">${f.used}</b><span>今日拋竿</span></div><div class="fpstat"><b>${f.total}</b><span>累計釣到</span></div></div>','<div class="fp-stats" id="fpstats"></div>');
s=s.replace("const win = fishSt().practice ? 0 :","const win =").replace("!f.practice && ","");
s=s.replace('練習模式會讓提示一直亮著，等準備好再收竿，而且練習時魚不會掙脫。','');
fs.writeFileSync('js/fun.js',s);console.log('ok');
