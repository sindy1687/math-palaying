'use strict';

const VILLAGE_LOCATIONS = [
  ['hs-board', '公告牌', [399, 142], [730, 145]],
  ['hs-pond', '釣魚池', [145, 195], [444, 152]],
  ['hs-race', '運動場', [420, 320], [590, 205]],
  ['hs-shop', '森林家具店', [112, 315], [198, 190]],
  ['hs-farm', '開心農場', [308, 466], [439, 334]],
  ['hs-house', '我的小屋', [145, 466], [995, 190]],
  ['hs-nm', '奇想探險島', [90, 609], [211, 304]],
  ['hs-map2', '森林地圖', [325, 626], [727, 310]],
  ['hs-go-next', '下一關', [327, 783], [991, 332]]
];

function villageMarker(id, label, [x, y], shortcut = false, delay = 0) {
  const appearance = shortcut ? ' village-shortcut' : id === 'hs-go-next' ? ' village-primary' : '';
  return `<g transform="translate(${x} ${y})">
    <g id="${id}" class="hot village-stop${appearance}" style="--gd:${delay}ms">
      <rect class="village-label" x="-67" y="-24" width="134" height="48" rx="18"/>
      <text class="village-label-text">${label}</text>
    </g>
  </g>`;
}

/* 草地氛圍層：漂浮光點、閃爍星星與蝴蝶（純裝飾，不擋點擊） */
function gladeAmbient(wide) {
  const W = wide ? 1200 : 512, H = wide ? 340 : 780;
  const motes = Array.from({ length: wide ? 12 : 14 }, (_, i) => {
    const x = 28 + (i * 167) % (W - 56), y = 60 + (i * 97) % H;
    return `<circle class="glade-mote" cx="${x}" cy="${y}" r="${(2 + (i % 3) * .9).toFixed(1)}" style="animation-delay:${(-i * .83).toFixed(2)}s;animation-duration:${(4.6 + (i % 5) * .9).toFixed(1)}s"/>`;
  }).join('');
  const starPath = r => `M0 ${-r} Q${(r * .18).toFixed(1)} ${(-r * .18).toFixed(1)} ${r} 0 Q${(r * .18).toFixed(1)} ${(r * .18).toFixed(1)} 0 ${r} Q${(-r * .18).toFixed(1)} ${(r * .18).toFixed(1)} ${-r} 0 Q${(-r * .18).toFixed(1)} ${(-r * .18).toFixed(1)} 0 ${-r} Z`;
  const stars = (wide
    ? [[88, 168, 9], [262, 66, 7], [488, 44, 8], [700, 52, 7], [905, 60, 9], [1136, 140, 8], [1058, 268, 7], [64, 352, 8], [560, 150, 6], [952, 240, 7]]
    : [[60, 120, 8], [452, 96, 7], [256, 178, 9], [430, 290, 7], [70, 430, 8], [452, 540, 7], [60, 700, 8], [440, 820, 7], [150, 270, 6], [330, 640, 7]]
  ).map(([x, y, r], i) =>
    `<g transform="translate(${x} ${y})"><path class="glade-star" d="${starPath(r)}" style="animation-delay:${(-i * .74).toFixed(2)}s"/></g>`
  ).join('');
  const flies = (wide ? [[1080, 92], [330, 84], [80, 240]] : [[250, 108], [66, 386]]).map(([x, y], i) =>
    `<g transform="translate(${x} ${y})"><g class="glade-bfly"${i ? ` style="animation-delay:${(-i * 3.2).toFixed(1)}s"` : ''}><ellipse class="wl" cx="-4.6" cy="-2" rx="5.6" ry="7.6"/><ellipse class="wr" cx="4.6" cy="-2" rx="5.6" ry="7.6"/><rect x="-1.3" y="-9" width="2.6" height="13" rx="1.3"/></g></g>`
  ).join('');
  return `<g class="glade-fx" aria-hidden="true">${motes}${stars}${flies}</g>`;
}

function villageGladeSVG(st, wide = false) {
  const sites = VILLAGE_LOCATIONS.map(([id, label, portrait, landscape], i) =>
    villageMarker(id, label, wide ? landscape : portrait, false, 120 + i * 55)
  ).join('');
  const links = [
    ['hs-stars', `徽章 ${st.badges}`, [174, 919]],
    ['hs-lb', '排行榜', [338, 919]],
    ['hs-exam', '評量', [174, 975]],
    ['hs-party', '派對消息', [338, 975]]
  ].map(([id, label, portrait], index) =>
    villageMarker(id, label, wide ? [360 + index * 160, 483] : portrait, true, 880 + index * 55)
  ).join('');

  const friends = [...new Set(st.friends)].slice(0, 4);
  const neighbors = [st.avatar, ...friends].map((kind, i) => {
    const x = (i - friends.length / 2) * 62;
    const props = i ? `data-friend="${kind}"` : 'id="hs-me" aria-label="我的角色"';
    return `<g class="hot village-stop" ${props} style="--gd:${620 + i * 80}ms">
      ${animal(kind, x, 0, .43, { crown: i === 0 })}
      <rect x="${x - 29}" y="-61" width="58" height="64" rx="12" fill="transparent"/>
    </g>`;
  }).join('');

  const panel = wide ? 'x="279" y="448" width="642" height="70"' : 'x="88" y="885" width="336" height="124"';
  return `<svg class="scene-svg village-glade-map" viewBox="${wide ? '0 0 1200 532' : '0 0 512 1024'}">
    ${DEFS}
    <image ${wide ? 'visibility="hidden"' : 'href="assets/home-meadow.webp"'} width="512" height="1024" aria-hidden="true" pointer-events="none"/>
    ${gladeAmbient(wide)}
    <g${wide ? ' transform="translate(344 -12)"' : ''}><g class="village-title-sign">
      <path d="M196 53l12-18m108 18-12-18" aria-hidden="true"/>
      <rect x="149" y="51" width="214" height="55" rx="18" aria-hidden="true"/>
      <text class="village-title" x="256" y="80" role="heading" aria-level="1">動物派對</text>
    </g></g>
    ${sites}
    <g transform="translate(${wide ? '600 437' : '256 877'})">${neighbors}</g>
    <rect class="village-shortcut-panel" ${panel} rx="24" aria-hidden="true" pointer-events="none"/>
    ${links}
  </svg>`;
}
