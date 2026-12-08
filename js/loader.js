'use strict';

/* 開場載入動畫「跟著小動物跑進森林」：一隻小動物沿小徑向右跑進森林
   （四格循環：騰空伸展→前腳落地→收腿→後腳蹬地，每格約 110ms），
   進度條走完顯示「森林到了！」再淡出。每次載入輪替一隻動物。
   減少動態／動畫關閉時顯示靜態角色與進度文字。 */
(function () {
  try {
    let still = false;
    try {
      still = localStorage.getItem('mfv-anim') === 'off' || localStorage.getItem('mfv-rm') === '1';
    } catch (e) { }
    if (!still && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) still = true;

    const ANI = ['bunny', 'fox', 'bear', 'deer', 'capy'];
    let pi = 0;
    try { pi = (+localStorage.getItem('mfv-bootani') || 0) % ANI.length; localStorage.setItem('mfv-bootani', String(pi + 1)); } catch (e) { }
    const lead = ANI[pi];

    const CW = { bunny: 388, fox: 434, bear: 375, deer: 392, capy: 460 }, CH = 360; // ani-*.webp 每格尺寸（_pack_strip.js 產生）
    const LEAF = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.5C4.8 4.6 3.4 11.6 5.2 17.4 10.5 16.6 15.4 11.6 16 5.2c-1.9-1.4-4-2.6-6-3.7z" fill="#79c255" stroke="#4e8a2e" stroke-width="1.2"/><path d="M6 16.5C7.5 12 10.5 8 14.5 5" fill="none" stroke="#4e8a2e" stroke-width="1" stroke-linecap="round"/></svg>';
    const ani = k => `<div class="bl-ani bl-lead"><i class="bl-sh"></i><div class="bl-strip" style="aspect-ratio:${CW[k]}/${CH}"><img src="assets/ani-${k}.webp" alt=""></div></div>`;

    const el = document.createElement('div');
    el.id = 'bootLoader'; el.setAttribute('role', 'status'); el.setAttribute('aria-label', '載入中');
    if (still) el.classList.add('bl-still');
    el.innerHTML = `<div class="bl-seasons" aria-hidden="true">
        <img class="bl-bg bl-b1" src="assets/bl-spring.webp" alt="">
        <img class="bl-bg bl-b2" src="assets/bl-summer.webp" alt="">
        <img class="bl-bg bl-b3" src="assets/bl-autumn.webp" alt="">
      </div>
      <div class="bl-logo" role="img" aria-label="動物派對"><img class="bl-logof" src="assets/bl-logo-strip.webp" alt=""></div>
      ${ani(lead)}
      <div class="bl-bar"><i></i><span class="bl-leaf">${LEAF}</span></div>
      <div class="bl-text" id="blText">正在前往森林村莊<span>.</span><span>.</span><span>.</span></div>
      <span class="bl-drift d1">${LEAF}</span><span class="bl-drift d2">${LEAF}</span>`;
    document.body.appendChild(el);
    let gone = false;
    const done = () => {
      if (gone) return; gone = true;
      const t = document.getElementById('blText');
      if (t) { t.innerHTML = '森林到了！'; t.classList.add('bl-done'); }
      setTimeout(() => { el.classList.add('bl-out'); setTimeout(() => el.remove(), 600); }, still ? 300 : 550);
    };
    el.addEventListener('click', done);
    setTimeout(done, still ? 2600 : 4100);
  } catch (e) { const el = document.getElementById('bootLoader'); if (el) el.remove(); }
})();
