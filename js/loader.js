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
    const tufts = [[40, 176], [118, 190], [210, 182], [300, 192], [370, 178]].map(([x, y], i) => `<path class="bl-tuft" style="animation-delay:${-i * .4}s" d="M${x} ${y} q-4 -12 -9 -14 M${x} ${y} q1 -14 0 -18 M${x} ${y} q5 -12 10 -14"/>`).join('');
    const flower = (x, y, c) => `<g transform="translate(${x} ${y})"><g fill="${c}"><circle cy="-3.4" r="1.9"/><circle cx="3.2" cy="-1" r="1.9"/><circle cx="2" cy="2.8" r="1.9"/><circle cx="-2" cy="2.8" r="1.9"/><circle cx="-3.2" cy="-1" r="1.9"/></g><circle r="1.6" fill="#ffd977"/></g>`;
    const flowers = flower(88, 178, '#ff9fb0') + flower(258, 190, '#9cc8ff') + flower(348, 176, '#b9a7ff');

    const el = document.createElement('div');
    el.id = 'bootLoader'; el.setAttribute('role', 'status'); el.setAttribute('aria-label', '載入中');
    if (still) el.classList.add('bl-still');
    el.innerHTML = `<div class="bl-title">動物派對</div>
      <div class="bl-scene">
        <svg class="bl-svg" viewBox="0 0 400 230" aria-hidden="true">
          <g class="bl-woods" fill="#7ba95e">
            <ellipse cx="14" cy="140" rx="46" ry="62"/><ellipse cx="52" cy="126" rx="30" ry="40"/><ellipse cx="80" cy="146" rx="22" ry="30"/>
            <ellipse cx="394" cy="136" rx="48" ry="64"/><ellipse cx="356" cy="122" rx="30" ry="40"/><ellipse cx="326" cy="144" rx="22" ry="30"/>
            <rect x="8" y="150" width="10" height="50" rx="5" fill="#8a6b4a"/><rect x="390" y="146" width="10" height="52" rx="5" fill="#8a6b4a"/>
          </g>
          <ellipse cx="200" cy="205" rx="700" ry="30" fill="#8fd05a"/>
          <path d="M-500 190 Q-200 168 0 186 Q120 168 210 186 T410 180 T900 184 L900 206 Q300 216 200 208 T-500 212 Z" fill="#f1d9a2" stroke="#d3b070" stroke-width="2"/>
          ${tufts}${flowers}
        </svg>
        ${ani(lead)}
      </div>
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
