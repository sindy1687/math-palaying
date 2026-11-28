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

function villageMarker(id, label, [x, y], shortcut = false) {
  const appearance = shortcut ? ' village-shortcut' : id === 'hs-go-next' ? ' village-primary' : '';
  return `<g transform="translate(${x} ${y})">
    <g id="${id}" class="hot village-stop${appearance}">
      <rect class="village-label" x="-67" y="-24" width="134" height="48" rx="18"/>
      <text class="village-label-text">${label}</text>
    </g>
  </g>`;
}

function villageGladeSVG(st, wide = false) {
  const sites = VILLAGE_LOCATIONS.map(([id, label, portrait, landscape]) =>
    villageMarker(id, label, wide ? landscape : portrait)
  ).join('');
  const links = [
    ['hs-stars', `徽章 ${st.badges}`, [174, 919]],
    ['hs-lb', '排行榜', [338, 919]],
    ['hs-exam', '評量', [174, 975]],
    ['hs-party', '派對消息', [338, 975]]
  ].map(([id, label, portrait], index) =>
    villageMarker(id, label, wide ? [360 + index * 160, 483] : portrait, true)
  ).join('');

  const friends = [...new Set(st.friends)].slice(0, 4);
  const neighbors = [st.avatar, ...friends].map((kind, i) => {
    const x = (i - friends.length / 2) * 62;
    const props = i ? `data-friend="${kind}"` : 'id="hs-me" aria-label="我的角色"';
    return `<g class="hot village-stop" ${props}>
      ${animal(kind, x, 0, .43, { crown: i === 0 })}
      <rect x="${x - 29}" y="-61" width="58" height="64" rx="12" fill="transparent"/>
    </g>`;
  }).join('');

  const panel = wide ? 'x="279" y="448" width="642" height="70"' : 'x="88" y="885" width="336" height="124"';
  return `<svg class="scene-svg village-glade-map" viewBox="${wide ? '0 0 1200 532' : '0 0 512 1024'}">
    ${DEFS}
    <image ${wide ? 'visibility="hidden"' : 'href="assets/home-meadow.png"'} width="512" height="1024" aria-hidden="true" pointer-events="none"/>
    <g class="village-title-sign"${wide ? ' transform="translate(344 -12)"' : ''}>
      <path d="M196 53l12-18m108 18-12-18" aria-hidden="true"/>
      <rect x="149" y="51" width="214" height="55" rx="18" aria-hidden="true"/>
      <text class="village-title" x="256" y="80" role="heading" aria-level="1">動物派對</text>
    </g>
    ${sites}
    <g transform="translate(${wide ? '600 437' : '256 877'})">${neighbors}</g>
    <rect class="village-shortcut-panel" ${panel} rx="24" aria-hidden="true" pointer-events="none"/>
    ${links}
  </svg>`;
}
