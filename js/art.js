/* 全部美术素材：用代码画的 SVG。Art.scene(场景) / Art.person(人物) / Art.icon(图标) */
(function (root) {
  const GOLD = '#d9b36a', INK = '#2a2230';
  let uid = 0;
  const rng = seed => () => ((seed = (seed * 16807) % 2147483647) & 0xfffffff) / 0x10000000;
  const lg = (id, stops, h) => `<linearGradient id="${id}" x1="0" y1="0" x2="${h ? 1 : 0}" y2="${h ? 0 : 1}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('')}</linearGradient>`;

  /* ── 场景 ── */
  const SKY = {
    day: { sky: ['#5f9d9a', '#a9cdb9', '#f3e2b8'], hill: ['#7fb3a4', '#3f8a80', '#1f6660', '#154a49'], sun: '#fff3cf', cloud: '#fdf6e0', wall: '#e9d9b6', lit: '#8a5a34' },
    dusk: { sky: ['#4b3a63', '#c2645a', '#f8c37a'], hill: ['#a8707a', '#6d4a6b', '#443458', '#2b2543'], sun: '#ffe2a0', cloud: '#ffd9a8', wall: '#d9a878', lit: '#ffd57a' },
    night: { sky: ['#0b1730', '#1d3a57', '#4a7583'], hill: ['#3b6474', '#234a5e', '#173548', '#0e2334'], sun: '#fdf4d2', cloud: '#7fa3ac', wall: '#5e6a72', lit: '#ffcf6b' },
    snow: { sky: ['#6f8fa3', '#b4c8cf', '#eef1ec'], hill: ['#c3d3d8', '#93acb8', '#66869a', '#44657b'], sun: '#ffffff', cloud: '#ffffff', wall: '#d8d6cc', lit: '#ffc86a' },
    dry: { sky: ['#b0683a', '#e0a35c', '#f7dfa3'], hill: ['#cf9a5e', '#a97043', '#7d4f33', '#573628'], sun: '#fff0c0', cloud: '#f6d9a0', wall: '#d8b27c', lit: '#6b4028' },
    ill: { sky: ['#3d4a4a', '#75857a', '#c3c5a4'], hill: ['#8b9a8a', '#647769', '#45594f', '#2d3f3a'], sun: '#e8e8cc', cloud: '#c9cfb9', wall: '#a9a68e', lit: '#e6c878' },
    war: { sky: ['#2a1220', '#8d2f2a', '#f0974e'], hill: ['#8c453c', '#5d2c33', '#3c1f2b', '#241420'], sun: '#ffd089', cloud: '#c96a4c', wall: '#8a5a48', lit: '#ffb347' },
  };

  function ridge(seed, y, amp, c, id, peaks = 5) {
    const r = rng(seed), step = 390 / peaks, pts = [];
    for (let i = -1; i <= peaks + 1; i++) pts.push([i * step + (r() - .5) * step * .5, y - (i % 2 ? amp * (.55 + r() * .45) : amp * r() * .3)]);
    let d = `M${pts[0]}`;
    for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [e, f] = pts[i], m = (a + e) / 2; d += `C${m},${b} ${m},${f} ${e},${f}`; }
    const creases = pts.filter((_, i) => i % 2 === 0).map(([x, t]) => `<path d="M${x},${t + 6}q${8},${amp * .22} ${-4},${amp * .5}M${x + 9},${t + 14}q10,${amp * .2} 4,${amp * .42}" stroke="${GOLD}" stroke-opacity=".28" fill="none"/>`).join('');
    return `<defs>${lg(id, [[0, c], [.75, c, .8], [1, c, .25]])}</defs><path d="${d}V470H-60Z" fill="url(#${id})"/><path d="${d}" fill="none" stroke="${GOLD}" stroke-width="1.1" stroke-opacity=".75"/>${creases}`;
  }
  // 祥云
  const cloud = (x, y, k, c, o = .9, cls = '') => `<g class="${cls}"><g transform="translate(${x},${y}) scale(${k})" opacity="${o}"><path d="M-62,14H64c12,0 14,-15 2,-16c-3,0 -6,1 -8,3c2,-15 -19,-20 -26,-8c-4,-18 -31,-20 -36,-2c-10,-9 -27,-2 -25,10c-14,-4 -22,12 -33,13Z" fill="${c}"/><path d="M-12,6c-12,1 -12,-15 0,-14c8,1 8,11 1,11M30,7c-10,0 -9,-13 1,-12c6,1 6,9 1,9" fill="none" stroke="${GOLD}" stroke-width="1.6" stroke-opacity=".7"/></g></g>`;
  function roof(x, y, w, h, c = '#2f5b63', edge = GOLD) {
    const a = x - w / 2, b = x + w / 2, r = w * .27; let tiles = '';
    for (let i = 1; i < 12; i++) { const t = i / 12; tiles += `M${x - r + 2 * r * t},${y - h + 2}Q${a + w * t + (t - .5) * -w * .12},${y - h * .35} ${a + w * t},${y - 1}`; }
    return `<path d="M${a - 13},${y - 9}C${a + 4},${y + 1} ${x - r - 7},${y - h * .45} ${x - r},${y - h}H${x + r}C${x + r + 7},${y - h * .45} ${b - 4},${y + 1} ${b + 13},${y - 9}Q${b + 3},${y + 7} ${b - 8},${y + 5}H${a + 8}Q${a - 3},${y + 7} ${a - 13},${y - 9}Z" fill="${c}" stroke="${edge}" stroke-width="1.2"/><path d="${tiles}" stroke="#000" stroke-opacity=".22" fill="none"/><path d="M${x - r - 6},${y - h - 5}q3,6 9,5H${x + r - 3}q6,1 9,-5v8H${x - r - 6}Z" fill="${edge}"/>`;
  }
  function house(x, y, w, h, p, o = {}) {
    const t = y - h, n = o.bays || 3, bw = (w - 14) / n; let s = `<rect x="${x - w / 2 + 7}" y="${t}" width="${w - 14}" height="${h}" fill="${o.wall || p.wall}"/>`;
    for (let i = 0; i < n; i++) {
      const bx = x - w / 2 + 7 + i * bw, door = i === (n >> 1);
      s += `<rect x="${bx + 4}" y="${t + 9}" width="${bw - 8}" height="${door ? h - 9 : h * .5}" fill="${p.lit}" fill-opacity=".85" stroke="#4a2a22" stroke-width="1.6"/>`;
      let l = ''; for (let k = 1; k < 4; k++) l += `M${bx + 4 + (bw - 8) * k / 4},${t + 9}v${door ? h - 9 : h * .5}`; for (let k = 1; k < 4; k++) l += `M${bx + 4},${t + 9 + k * h * .12}h${bw - 8}`;
      s += `<path d="${l}" stroke="#4a2a22" stroke-width="1" fill="none"/>`;
    }
    for (let i = 0; i <= n; i++) s += `<rect x="${x - w / 2 + 5 + i * bw}" y="${t}" width="4.5" height="${h}" fill="${o.post || '#8e2f26'}"/>`;
    return s + `<rect x="${x - w / 2}" y="${y - 3}" width="${w}" height="6" fill="#6d6a62"/>` + roof(x, t + 2, w + 14, o.rh || h * .62, o.roof);
  }
  const lantern = (x, y, k = 1) => `<g transform="translate(${x},${y}) scale(${k})"><g class="sway"><path d="M0,-12V0" stroke="#4a2a22"/><circle cy="10" r="24" fill="#ffb347" opacity=".22"/><ellipse cy="10" rx="11" ry="10" fill="#d23c2a" stroke="${GOLD}"/><path d="M-4,1q-4,9 0,18M4,1q4,9 0,18M-5,0h10M-5,20h10M0,20v10" stroke="${GOLD}" fill="none"/></g></g>`;
  function pine(x, y, k, c = '#1d5a4c') {
    const pad = (a, b, w) => `<path d="M${a - w},${b}q${w * .3},${-w * .55} ${w},${-w * .5}q${w * .8},0 ${w},${w * .5}q${-w * .5},${w * .16} ${-w},${w * .08}q${-w * .5},${w * .1} ${-w},${-w * .08}Z" fill="${c}" stroke="${GOLD}" stroke-opacity=".6"/>`;
    return `<g transform="translate(${x},${y}) scale(${k})"><path d="M-5,0C-2,-40 -20,-58 -4,-92C2,-108 12,-118 10,-140l5,1C18,-112 6,-96 4,-80C0,-56 10,-40 7,0ZM-6,-62q-22,-6 -34,-22M4,-86q20,-4 34,-20" fill="#4b3329" stroke="#4b3329" stroke-width="3"/>${pad(-42, -80, 32)}${pad(40, -104, 30)}${pad(10, -136, 34)}${pad(-12, -108, 24)}</g>`;
  }
  function blossom(x, y, k, c = '#ef9fa6') {
    const r = rng(x * 7 + 11); let f = '';
    for (let i = 0; i < 46; i++) { const t = r(), a = -150 * t + r() * 26 - 13, b = -30 - 70 * Math.sin(t * 2.6) + r() * 40 - 16; f += `<circle cx="${a}" cy="${b}" r="${3 + r() * 4}" fill="${i % 3 ? c : '#fde3dc'}"/>`; }
    return `<g transform="translate(${x},${y}) scale(${k})"><path d="M14,6C-20,-40 -60,-60 -150,-44M-30,-42q-20,-40 -56,-48M-76,-58q-14,20 -40,24" stroke="#4a2f2c" stroke-width="6" fill="none" stroke-linecap="round"/>${f}</g>`;
  }
  const flag = (x, y, c, t = '') => `<path d="M${x},${y}v-78" stroke="#3a2620" stroke-width="3"/><g class="wave" style="transform-origin:${x}px ${y - 60}px"><path d="M${x},${y - 78}q18,-7 32,0t26,0l-8,17l8,17q-14,7 -28,0t-30,0Z" fill="${c}" stroke="${GOLD}"/><text x="${x + 24}" y="${y - 55}" font-size="17" font-family="serif" text-anchor="middle" fill="#ffe9b8">${t}</text></g>`;
  let air = 'day';
  const LAND = { snow: ['#f4f7f5', '#9fb5bf'], dry: ['#c99a5a', '#7a5030'], ill: ['#7d8a70', '#39463c'], night: ['#2d5450', '#122a2e'], war: ['#5a3a34', '#241614'] };
  const ground = (y, a, b, id, [c1, c2] = LAND[air] || [a, b]) => `<defs>${lg(id, [[0, c1], [1, c2]])}</defs><path d="M-5,${y}Q100,${y - 13} 200,${y}T395,${y - 5}V470H-5Z" fill="url(#${id})"/><path d="M-5,${y}Q100,${y - 13} 200,${y}T395,${y - 5}" stroke="${GOLD}" stroke-opacity=".6" fill="none"/>`;
  function waves(y) { let s = ''; for (let i = 0; i < 8; i++) for (let j = -1; j < 9; j++) { const x = j * 50 + (i % 2) * 25; s += `M${x},${y + i * 17}q12.5,-9 25,0t25,0`; } return `<path d="${s}" fill="none" stroke="#e9f3e4" stroke-opacity=".35" stroke-width="1.4"/>`; }
  const boat = (x, y, k) => `<g transform="translate(${x},${y}) scale(${k})"><g class="bob"><path d="M0,-4V-118" stroke="#4a2f22" stroke-width="4"/><path d="M4,-114Q62,-92 54,-20L4,-14ZM-4,-104Q-46,-84 -42,-24L-4,-16Z" fill="#c9693c" stroke="${GOLD}" stroke-width="1.5"/><path d="M4,-90q30,8 53,14M4,-64q30,6 54,8M4,-40q30,2 52,2M-4,-82q-20,4 -39,14M-4,-58q-20,3 -41,8M-4,-36q-20,1 -39,2" stroke="#7d3520" fill="none"/><path d="M-78,-22Q-60,14 -40,16H44Q66,14 84,-26Q54,-6 0,-6T-78,-22Z" fill="#5d3526" stroke="${GOLD}" stroke-width="1.5"/></g></g>`;

  const room = (p, id, wall, floor) => `<defs>${lg(id, wall.map((c, i) => [i, c]))}</defs><rect x="-5" y="-5" width="400" height="475" fill="url(#${id})"/><path d="M-5,372H395V470H-5Z" fill="${floor}"/><path d="M-5,372H395" stroke="${GOLD}" stroke-opacity=".7"/><path d="M-5,398H395M-5,430H395M60,372L20,470M150,372L130,470M240,372L260,470M330,372L370,470" stroke="#000" stroke-opacity=".2"/><path d="M-5,-5H395V26H-5Z" fill="#4a2320"/><path d="M-5,26H395" stroke="${GOLD}" stroke-width="2"/>${[14, 376].map(x => `<rect x="${x - 11}" y="0" width="22" height="378" fill="#7a2a22"/><path d="M${x - 5},26V372" stroke="#fff" stroke-opacity=".13" stroke-width="3"/>`).join('')}`;
  const table = (x, y, w) => `<path d="M${x - w / 2 - 8},${y}h${w + 16}q5,0 5,7h${-w - 26}q0,-7 5,-7Z" fill="#6f3a28" stroke="${GOLD}"/><path d="M${x - w / 2 + 6},${y + 7}v70M${x + w / 2 - 6},${y + 7}v70" stroke="#522a1e" stroke-width="9"/><path d="M${x - w / 2 + 12},${y + 11}q10,12 24,3H${x + w / 2 - 36}q14,9 24,-3" fill="none" stroke="${GOLD}" stroke-opacity=".6"/>`;
  const candle = (x, y) => `<circle cx="${x}" cy="${y - 27}" r="58" fill="#ffcb66" opacity=".16"/><circle cx="${x}" cy="${y - 27}" r="28" fill="#ffd98a" opacity=".25"/><path d="M${x - 10},${y}h20l-6,-5h-8ZM${x - 3},${y - 5}v-14h6v14Z" fill="#e7d2a6"/><path class="flame" style="transform-origin:${x}px ${y - 20}px" d="M${x},${y - 38}q8,11 0,18q-8,-7 0,-18Z" fill="#fff0b0" stroke="#ff9b3d"/>`;
  function moonwin(x, y, r, p, id) {
    let b = ''; const q = rng(77);
    for (let i = 0; i < 5; i++) { const a = x - r * .8 + i * r * .38; b += `<path d="M${a},${y + r}q6,-${r} ${8 + i * 3},-${r * 2}" stroke="#2f7a5c" stroke-width="4" fill="none"/>`; for (let j = 0; j < 7; j++) { const l = a + 4 + j, m = y + r * .6 - j * r * .27; b += `<path d="M${l},${m}q${q() > .5 ? 16 : -16},-3 ${q() > .5 ? 26 : -26},9q-16,1 -20,-9" fill="#3c9270"/>`; } }
    return `<defs><clipPath id="${id}c"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath>${lg(id, [[0, p.sky[0]], [.6, p.sky[1]], [1, p.sky[2]]])}</defs><g clip-path="url(#${id}c)"><rect x="${x - r}" y="${y - r}" width="${2 * r}" height="${2 * r}" fill="url(#${id})"/><circle cx="${x + r * .4}" cy="${y - r * .4}" r="${r * .22}" fill="${p.sun}"/><path d="M${x - r},${y + r * .5}q${r * .5},-${r * .7} ${r},-${r * .2}t${r},-${r * .1}V${y + r}H${x - r}Z" fill="${p.hill[1]}" opacity=".7"/>${b}</g><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#4a2320" stroke-width="9"/><circle cx="${x}" cy="${y}" r="${r + 5}" fill="none" stroke="${GOLD}" stroke-width="1.6"/>`;
  }
  const shelf = (x, y, w, h) => { let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#5a2f22" stroke="${GOLD}"/>`; const c = ['#c8a96b', '#5f8d86', '#a8493a', '#e4d6b2', '#3f5f78'], r = rng(x + 5); for (let i = 0; i < 4; i++) { const t = y + 5 + i * (h - 6) / 4, H = (h - 6) / 4 - 7; s += `<rect x="${x + 4}" y="${t}" width="${w - 8}" height="${H + 2}" fill="#341a15"/>`; let a = x + 6; while (a < x + w - 14) { const b = 5 + r() * 6, k = H * (.6 + r() * .35); s += `<rect x="${a}" y="${t + H + 2 - k}" width="${b}" height="${k}" fill="${c[Math.floor(r() * 5)]}"/>`; a += b + 1 + (r() > .8 ? 7 : 0); } } return s; };
  function drawers(x, y, c, r) { let s = `<rect x="${x - 6}" y="${y - 8}" width="${c * 32 + 12}" height="${r * 30 + 14}" fill="#54291d" stroke="${GOLD}" stroke-width="1.5"/>`; const t = '参芪归芍草苓术陈夏枣姜桂麻杏桔梗连柏黄芩柴胡葛根芎地丹皮菊薄荷银翘防风'; for (let j = 0; j < r; j++) for (let i = 0; i < c; i++) s += `<rect x="${x + i * 32}" y="${y + j * 30}" width="29" height="27" fill="#8a4f34" stroke="#3b1c14"/><rect x="${x + i * 32 + 8}" y="${y + j * 30 + 4}" width="13" height="13" fill="#f0e2bd"/><text x="${x + i * 32 + 14.5}" y="${y + j * 30 + 14}" font-size="10" text-anchor="middle" font-family="serif" fill="#3a2420">${t[(j * c + i) % t.length]}</text><circle cx="${x + i * 32 + 14.5}" cy="${y + j * 30 + 22}" r="2" fill="${GOLD}"/>`; return s; }

  const PLACES = {
    village: (p, u) => ground(352, '#7f9a5b', '#3e5b3d', u + 'g') + `<path d="M210,470L252,362H395V470Z" fill="#a8a452" opacity=".55"/><path d="M232,470L268,364M270,470L296,362M310,470L324,360M350,470L352,358M390,460L380,357" stroke="#e5d58a" stroke-opacity=".6"/>` +
      `<path d="M28,372V304H132V372Z" fill="#b98f63"/><path d="M64,372V326H92V372Z" fill="#4a2c22"/><rect x="102" y="322" width="18" height="18" fill="${p.lit}" stroke="#4a2c22" stroke-width="2"/><path d="M10,312Q34,264 60,256H104Q130,268 152,312Q120,304 80,308T10,312Z" fill="#c9a25e" stroke="${GOLD}"/><path d="M40,306L62,258M66,305L76,257M94,305L92,257M122,307L106,259" stroke="#85602f" stroke-opacity=".7"/><path d="M150,378v-22M166,380v-24M182,381v-24M198,381v-22M144,364H206" stroke="#6d4a33" stroke-width="3"/>` + pine(346, 372, .95),
    street: (p, u) => house(195, 322, 120, 40, p, { roof: '#3b5964', bays: 3 }) + roof(195, 262, 84, 24, '#3b5964') + ground(342, '#a9947a', '#5d4c48', u + 'g') + `<path d="M150,470L178,344H212L240,470Z" fill="#cbb594" opacity=".5"/>` + house(48, 392, 150, 92, p, { roof: '#274c56' }) + house(346, 392, 150, 92, p, { roof: '#274c56' }) + `<path d="M118,268h28v64l-14,-8l-14,8Z" fill="#b8382a" stroke="${GOLD}"/><text x="132" y="304" font-size="20" font-family="serif" text-anchor="middle" fill="#ffe9b8">酒</text><path d="M250,268h28v64l-14,-8l-14,8Z" fill="#2d5f63" stroke="${GOLD}"/><text x="264" y="304" font-size="20" font-family="serif" text-anchor="middle" fill="#ffe9b8">布</text>` + lantern(20, 318) + lantern(86, 318) + lantern(312, 318) + lantern(376, 318),
    palace: (p, u) => `<path d="M-5,340H395V376H-5Z" fill="#8f2f27"/><path d="M-5,338H395" stroke="${GOLD}" stroke-width="5"/>` + house(195, 350, 290, 78, p, { roof: '#c08a2e', bays: 5, wall: '#8f2f27', post: '#b83a2c', rh: 42 }) + `<rect x="92" y="206" width="206" height="24" fill="#8f2f27"/>` + roof(195, 212, 236, 50, '#c08a2e') + `<rect x="172" y="216" width="46" height="15" fill="#1f4e63" stroke="${GOLD}"/><text x="195" y="228" font-size="11" font-family="serif" text-anchor="middle" fill="#ffe9b8">承 运</text>` + `<path d="M-5,366H395V470H-5Z" fill="#cfc6b2"/><path d="M120,366H270L300,470H90Z" fill="#ece5d2" stroke="${GOLD}"/><path d="M116,384H274M110,404H280M104,426H286M97,450H293" stroke="#a99f88"/>`,
    fort: (p, u) => ground(372, '#6d5a48', '#33291f', u + 'g') + `<path d="M-5,300H270L395,262V350L280,392H-5Z" fill="#82715e" stroke="#4b4034"/><path d="M-5,300h14v-12h16v12h16v-12h16v12h16v-12h16v12h16v-12h16v12h16v-12h16v12h16v-12h16v12h16v-12h16v12h16v-12h16v12" fill="#82715e" stroke="${GOLD}" stroke-opacity=".7"/><path d="M-5,324H270M-5,350H274M30,300v24M90,300v24M150,300v24M210,300v24M60,324v26M120,324v26M180,324v26M240,324v26" stroke="#4b4034" stroke-opacity=".6"/><path d="M40,300V214H146V300Z" fill="#92806a" stroke="#4b4034"/><path d="M80,300v-34q13,-16 26,0v34Z" fill="#2c211b"/>` + house(93, 216, 96, 30, p, { roof: '#40474e' }) + flag(178, 300, '#a92e24', '晟') + flag(250, 300, '#a92e24', '晟') + `<path d="M330,276v-40h26v36" fill="#92806a" stroke="#4b4034"/><g class="flame" style="transform-origin:343px 236px"><path d="M343,196q22,24 10,42h-20q-14,-16 10,-42Z" fill="#ff8a35"/><path d="M343,212q10,14 4,26h-9q-6,-10 5,-26Z" fill="#ffe08a"/></g>`,
    port: (p, u) => `<defs>${lg(u + 'w', [[0, p.hill[1]], [1, p.hill[3]]])}</defs><rect x="-5" y="322" width="400" height="150" fill="url(#${u}w)"/>` + waves(338) + boat(290, 366, .72) + boat(92, 392, 1.15) + `<path d="M210,470L236,418H395V470Z" fill="#6a4632" stroke="${GOLD}"/><path d="M228,436H395M220,452H395" stroke="#3f281d"/>`,
    temple: (p, u) => { let s = ''; for (let i = 0; i < 5; i++) { const w = 66 - i * 8, y = 330 - i * 40; s += `<rect x="${96 - w / 2 + 8}" y="${y - 26}" width="${w - 16}" height="28" fill="${p.wall}"/><path d="M${90},${y + 2}v-17q6,-7 12,0v17Z" fill="#6b2d24"/>` + roof(96, y - 24, w + 14, 14, '#2f5b63'); } return s + `<path d="M96,132V104" stroke="${GOLD}" stroke-width="3"/><circle cx="96" cy="106" r="4" fill="${GOLD}"/>` + ground(334, '#5e8668', '#2a4a41', u + 'g') + `<path d="M160,470L196,344H222L262,470Z" fill="#c9bd9c"/><path d="M190,364H227M184,388H235M177,414H244M169,442H253" stroke="#8d8268"/>` + pine(326, 396, 1.35); },
    study: (p, u) => room(p, u + 'r', ['#c5a97c', '#9b7a58'], '#5b3a2c') + moonwin(195, 176, 92, p, u + 'm') + shelf(34, 150, 60, 210) + shelf(302, 150, 60, 210) + table(195, 338, 220) + `<path d="M120,338h48l6,-8h-44ZM126,330h42l3,-7h-40Z" fill="#5f8d86" stroke="#24433f"/><path d="M196,336q28,-9 56,0" fill="#f3e8cc" stroke="#8a6a44"/>` + candle(284, 338),
    clinic: (p, u) => room(p, u + 'r', ['#b99a6e', '#8c6a4a'], '#533428') + drawers(36, 108, 10, 7) + `<rect x="120" y="44" width="150" height="40" fill="#233f3c" stroke="${GOLD}" stroke-width="2"/><text x="195" y="72" font-size="25" font-family="serif" text-anchor="middle" letter-spacing="8" fill="${GOLD}">济世堂</text>` + table(195, 346, 280) + `<path d="M88,346q-10,-30 14,-32q24,2 14,32Z" fill="#dfe8e2" stroke="#35605a"/><path d="M96,314h14v-8h-14Z" fill="#a8493a"/>` + candle(300, 346),
    home: (p, u) => room(p, u + 'r', ['#6b4a45', '#4a3236'], '#3a2523') + moonwin(195, 166, 82, p, u + 'm') + `<path d="M40,60h46v170h-46Z" fill="#e9dcbc" stroke="#8a4a34" stroke-width="4"/>${`<path d="M48,190q16,-50 30,-60M56,200q8,-20 26,-24" stroke="#35605a" stroke-width="3" fill="none"/>`}<path d="M304,60h46v170h-46Z" fill="#e9dcbc" stroke="#8a4a34" stroke-width="4"/><text x="327" y="118" font-size="28" font-family="serif" text-anchor="middle" fill="#3a2420">平</text><text x="327" y="166" font-size="28" font-family="serif" text-anchor="middle" fill="#3a2420">安</text>` + table(195, 342, 200) + candle(264, 342) + `<path d="M126,342q-6,-22 14,-24q20,2 14,24Z" fill="#7fb0a2" stroke="#24433f"/><path d="M154,328q12,-2 14,-8" stroke="#7fb0a2" stroke-width="4" fill="none"/>`,
  };
  const INDOOR = { study: 1, clinic: 1, home: 1 };

  function scene(place, mood = 'day') {
    air = mood;
    const p = SKY[mood], u = 'a' + (++uid); let s;
    if (INDOOR[place]) s = PLACES[place](p, u);
    else {
      const seed = place.length * 97 + place.charCodeAt(0);
      s = `<defs>${lg(u + 's', [[0, p.sky[0]], [.45, p.sky[1]], [.8, p.sky[2]]])}</defs><rect x="-5" y="-5" width="400" height="475" fill="url(#${u}s)"/><circle cx="286" cy="112" r="52" fill="${p.sun}" opacity=".18"/><circle cx="286" cy="112" r="33" fill="${p.sun}" stroke="${GOLD}" stroke-opacity=".6"/>`;
      if (mood === 'night') { const r = rng(5); for (let i = 0; i < 40; i++) s += `<circle cx="${r() * 390}" cy="${r() * 190}" r="${.6 + r()}" fill="#fff" opacity="${.3 + r() * .6}"/>`; }
      s += cloud(70, 96, .8, p.cloud, .7, 'drift2') + ridge(seed, 262, 120, p.hill[0], u + '1', 4) + cloud(300, 214, .95, p.cloud, .75, 'drift') + ridge(seed + 9, 306, 104, p.hill[1], u + '2', 5) + ridge(seed + 21, 342, 74, p.hill[2], u + '3', 6) + cloud(96, 270, 1.1, p.cloud, .7, 'drift2') + PLACES[place](p, u);
      if (mood === 'day' && place !== 'fort') s += blossom(404, 120, .9);
    }
    if (mood === 'ill') s += '<rect x="-5" y="-5" width="400" height="475" fill="#8fa08a" opacity=".22"/>';
    return `<svg class="sc" viewBox="0 0 390 460" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${s}</svg>`;
  }

  /* ── 人物 ── */
  const SKIN = { fair: ['#fde3cd', '#eeb898'], tan: ['#f3cba4', '#d69c70'], old: ['#f1d3b8', '#d2a688'] };
  const LINE = '#4a2c2a';
  /** Q 版人物：大头小身，全身像。画布 240×320，头约占一半。 */
  function person(o) {
    if (o.cat) return CAT();
    const u = 'p' + (++uid), G = o.gene || [0, 0, 0, 0, 0, 0, 9, 0, 1], [sk, sh] = o.skin ? SKIN[o.skin] : [SKIN.fair, ['#f9d9bd', '#e4ae8a'], ['#fbe6d6', '#efbfa8']][G[0]], f = o.g === 'f', hair = o.hair || ['#33262e', '#231c24', '#4b3228', '#3a2b40'][G[1]], c = o.robe || '#5d7f86', c2 = o.trim || '#e8dcc0', c3 = o.under || '#fff8ea', rib = o.ribbon || '#8a7a5c';
    const L = `stroke="${LINE}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`, G1 = `stroke="${GOLD}" stroke-width="2" stroke-linejoin="round"`;
    const both = d => `${d}<g transform="translate(240,0) scale(-1,1)">${d}</g>`;
    const mood = o.mood || 'calm', sad = mood === 'sad', joy = mood === 'joy';
    // 后发
    const back = o.baby ? '' : f && o.up && o.hat !== 'helmet' ? `<path d="M52,100C40,140 44,172 62,184H178C196,172 200,140 188,100Z" fill="${hair}" ${L}/>` : f && o.hat !== 'helmet' ? `<path d="M52,100C32,160 40,214 56,246Q72,254 82,226H158Q168,254 184,246C200,214 208,160 188,100Z" fill="${hair}" ${L}/>` : '';
    // 身体
    let body = `<defs>${lg(u + 'b', [[0, c], [1, o.robe2 || c]])}</defs><ellipse cx="120" cy="302" rx="70" ry="9" fill="#000" opacity=".22"/>
      ${both(`<path d="M84,300q0,-14 16,-14t16,14q-16,6 -32,0Z" fill="#33262e" ${L}/>`)}
      <path d="M96,178C78,184 72,202 68,226L56,288Q88,298 120,297T184,288L172,226C168,202 162,184 144,178Z" fill="url(#${u}b)" ${L}/>
      <path d="M58,280Q88,290 120,289T182,280" fill="none" stroke="${c2}" stroke-width="5" opacity=".85"/>
      <path d="M92,254q-2,18 -6,34M148,254q2,18 6,34" stroke="#000" stroke-opacity=".18" stroke-width="2.4" fill="none"/>
      <path d="M98,178H142L124,214H112Z" fill="${c3}"/>
      <path d="M97,177L87,182Q94,204 116,220L124,209Q104,196 97,177Z" fill="${c2}" ${L}/>
      <path d="M143,177L154,182Q142,216 96,236L90,225Q130,206 143,177Z" fill="${c2}" ${L}/>
      <path d="M67,232Q120,242 173,232L175,248Q120,259 64,248Z" fill="${o.belt || '#6b3230'}" ${L}/><rect x="109" y="236" width="22" height="19" rx="6" fill="${GOLD}" ${L}/>`;
    if (o.badge) body += `<path d="M94,176Q120,204 146,176L152,184Q120,216 88,184Z" fill="${c2}" ${L}/><rect x="99" y="198" width="42" height="36" rx="5" fill="#24507a" ${G1}/><path d="M103,229q4,-6 8,0t8,0t8,0t8,0" stroke="#8fd0c2" stroke-width="2.4" fill="none"/><path d="M120,203q5,4 3,8q10,-4 13,2q-9,0 -11,9h-10q-2,-8 -11,-9q3,-6 12,-2q0,-6 4,-8Z" fill="#fff8e6"/>`;
    if (o.armor) { let s = ''; for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) s += `M${78 + i * 14 + (j % 2) * 7 - 3},${194 + j * 11}q7,10 14,0`; body += `<path d="M88,182Q120,204 152,182L168,234Q120,246 72,234Z" fill="${o.armor}" ${L}/><path d="${s}" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="2"/><circle cx="120" cy="214" r="13" fill="#f6e2a8" ${G1}/><path d="M66,250L56,284Q84,293 104,294L100,256ZM174,250L184,284Q156,293 136,294L140,256Z" fill="${o.armor}" ${L}/><path d="M92,177Q120,202 148,177L154,188Q120,214 86,188Z" fill="#c23c2e" ${L}/>`; }
    if (o.shawl) body += both(`<path d="M92,180Q74,196 70,226L62,288L86,293Q88,238 106,194Z" fill="${o.shawl}" ${G1}/><circle cx="82" cy="224" r="5" fill="${GOLD}"/><circle cx="77" cy="262" r="5" fill="${GOLD}"/>`);
    if (o.patch) body += `<path d="M136,260l17,-3l3,17l-17,3Z" fill="#c2a877" stroke="${LINE}" stroke-dasharray="4 3" stroke-width="2"/>`;
    // 袖与手
    const sleeve = `<circle cx="50" cy="250" r="10" fill="${sk}" ${L}/><path d="M88,186C64,190 44,214 34,240Q48,256 68,250L86,220Z" fill="${c}" ${L}/><path d="M34,240Q48,256 68,250L71,243Q52,247 38,232Z" fill="${c2}" ${L}/>${o.armor ? `<path d="M90,184Q58,182 50,212Q66,226 84,214Z" fill="${o.armor}" ${G1}/>` : ''}`;
    body += both(sleeve);
    const P = { book: `<path d="M170,226l28,-8l10,30l-28,8Z" fill="#4f8f98" ${L}/><path d="M177,229l14,-4M180,237l14,-4" stroke="#fff8ea" stroke-width="3"/>`, spear: `<path d="M194,300V70" stroke="#8a5534" stroke-width="7" stroke-linecap="round"/><path d="M194,36q13,20 0,40q-13,-20 0,-40Z" fill="#dfe8ea" ${L}/><path d="M184,76h20l4,18l-14,-6l-14,6Z" fill="#d23c2a" ${L}/>`, purse: `<path d="M180,236q-14,26 10,30q24,-4 10,-30Z" fill="#d9a441" ${L}/><path d="M178,235h24" stroke="#c23c2e" stroke-width="6" stroke-linecap="round"/><circle cx="190" cy="252" r="5" fill="none" stroke="${LINE}" stroke-width="2"/>`, gourd: `<path d="M190,226q9,0 7,9q-3,5 1,8q11,8 4,20q-12,10 -24,0q-7,-12 4,-20q4,-3 1,-8q-2,-9 7,-9Z" fill="#d98b3f" ${L}/><path d="M180,244h20" stroke="#c23c2e" stroke-width="4"/>`, lamp: `<path d="M190,206v20" stroke="#8a5534" stroke-width="4"/><circle cx="190" cy="244" r="28" fill="#ffcf6b" opacity=".3"/><rect x="176" y="226" width="28" height="32" rx="9" fill="#ffe3a0" ${L}/><path d="M178,226h24M178,258h24" stroke="#c23c2e" stroke-width="5" stroke-linecap="round"/>`, ladle: `<path d="M196,290V212" stroke="#8a5534" stroke-width="6" stroke-linecap="round"/><path d="M180,200a17,13 0 0 0 34,0Z" fill="#b9c2c4" ${L}/>`, hoe: `<path d="M196,300V150" stroke="#8a5534" stroke-width="7" stroke-linecap="round"/><path d="M196,150h-30q-4,12 2,22h28Z" fill="#8d979b" ${L}/>`, hammer: `<path d="M194,268V206" stroke="#8a5534" stroke-width="7" stroke-linecap="round"/><rect x="174" y="190" width="40" height="22" rx="4" fill="#7f8a90" ${L}/>`, oar: `<path d="M196,300V120" stroke="#a9743f" stroke-width="7" stroke-linecap="round"/><path d="M186,60q10,-12 20,0v62h-20Z" fill="#c08a4e" ${L}/>`, baton: `<path d="M196,300V180" stroke="#2b2228" stroke-width="10" stroke-linecap="round"/><path d="M196,180V70" stroke="#b3322b" stroke-width="10" stroke-linecap="round"/>`, fan: `<path d="M190,262V226" stroke="#8a5534" stroke-width="5"/><circle cx="190" cy="210" r="22" fill="#fbe3c0" ${G1}/><circle cx="190" cy="210" r="6" fill="#d8503f"/>`, beads: `<circle cx="190" cy="252" r="17" fill="none" stroke="#7a4a2c" stroke-width="7" stroke-dasharray="1 9" stroke-linecap="round"/>`, pole: `<path d="M178,208L212,262" stroke="#8a5534" stroke-width="7" stroke-linecap="round"/>` };
    const prop = P[o.prop] || '';
    if (o.fur) body += `<path d="M90,172Q66,180 64,202Q78,198 84,208Q94,202 102,212Q111,206 120,214Q129,206 138,212Q146,202 156,208Q162,198 176,202Q174,180 150,172Z" fill="${o.fur}" ${L}/>`;
    // 头
    const eye = joy ? `<path d="M75,138Q89,120 103,138" fill="none" stroke="${LINE}" stroke-width="5" stroke-linecap="round"/>` :
      `<ellipse cx="89" cy="134" rx="${EYE[G[2]][0]}" ry="${EYE[G[2]][1]}" fill="#3a2226"/><ellipse cx="89" cy="140" rx="8.500" ry="7.500" fill="${['#a8604a', '#7d5a44', '#6b6a48', '#8a4a5c'][(G[1] + G[2]) % 4]}"/><circle cx="85" cy="127" r="5" fill="#fff"/><circle cx="94" cy="141" r="2.500" fill="#fff"/><path d="M${f ? 72 : 75},${f ? 129 : 126}Q86,113 102,124" fill="none" stroke="${LINE}" stroke-width="${f ? 4.5 : 3.6}" stroke-linecap="round"/>`;
    const brow = `<path d="${sad ? 'M74,112Q86,106 100,101' : joy ? 'M76,106Q88,97 100,103' : ['M75,108Q87,102 100,106', 'M75,106L100,104', 'M74,110Q86,96 101,107', 'M75,102Q88,102 101,110'][G[3]]}" fill="none" stroke="${o.age === 'old' ? '#a39a94' : hair}" stroke-width="${(f ? 3 : 5) * [1, 1.35, .8, 1.1][G[3]]}" stroke-linecap="round"/>`;
    let front = `${both(`<path d="M58,124q-14,-5 -13,10q3,17 17,15Z" fill="${sk}" ${L}/>`)}<path d="M58,118C56,70 84,50 120,50S184,70 182,118C182,160 156,184 120,184S58,160 58,118Z" fill="${sk}" ${L}/><path d="M61,140Q74,180 120,182Q166,180 179,140Q164,170 120,172T61,140Z" fill="${sh}" opacity=".35"/>
      ${both(`<ellipse cx="74" cy="155" rx="11" ry="6.500" fill="#f58a7c" opacity=".5"/>${eye}${brow}`)}
      ${joy ? `<path d="M106,156Q120,161 134,156Q132,174 120,174T106,156Z" fill="#a8322f" ${L}/><path d="M113,169q7,-5 14,0q-6,6 -14,0Z" fill="#f58a7c"/>` : `<path d="${sad ? 'M111,164Q120,155 129,164' : ['M110,158Q115,164 120,159Q125,164 130,158', 'M110,158Q120,168 130,158', 'M114,161Q120,164 126,161', 'M111,161Q121,166 130,157'][G[4]]}" fill="none" stroke="${LINE}" stroke-width="3" stroke-linecap="round"/>`}
      ${o.scar ? '<path d="M158,106l12,30M157,122l12,-5" stroke="#c7604f" stroke-width="3" stroke-linecap="round"/>' : ''}${sad ? '<path d="M176,98q9,13 0,17q-9,-4 0,-17Z" fill="#9fd6e6" stroke="#4d8fa8" stroke-width="1.500"/>' : ''}`;
    // 痣、雀斑、酒窝；上了年纪的皱纹
    front += ['<circle cx="96" cy="158" r="2.400" fill="#5b3a32"/>', '<path d="M68,150h.1M75,146h.1M82,151h.1M158,151h.1M165,146h.1M172,150h.1" stroke="#c98a66" stroke-width="3.600" stroke-linecap="round"/>', '<circle cx="134" cy="167" r="2.400" fill="#5b3a32"/>', '<path d="M98,162q-3,4 0,7M142,162q3,4 0,7" stroke="#c98a66" stroke-width="2.400" fill="none" stroke-linecap="round"/>', '<circle cx="146" cy="157" r="2.400" fill="#5b3a32"/>'][G[6]] || '';
    if (o.wr) front += both(`<path d="M63,140q5,1 8,-2M64,147q5,1 9,0" stroke="#b98667" stroke-width="2" fill="none" stroke-linecap="round"/>${o.wr > 1 ? '<path d="M99,150q-6,7 -4,14M78,155q8,5 16,2" stroke="#b98667" stroke-width="2" fill="none" stroke-linecap="round"/>' : ''}`) + (o.wr > 1 ? '<path d="M106,101q14,-4 28,0M110,94q10,-3 20,0" stroke="#b98667" stroke-width="2" fill="none" stroke-linecap="round"/>' : '');
    const bc = o.beardc || hair;
    if (o.beard) front += o.beard === 'long' ? `<path d="M98,151Q110,146 120,152Q130,146 142,151Q134,158 120,156T98,151Z" fill="${bc}"/><path d="M94,166Q100,204 120,222Q140,204 146,166Q132,176 120,175T94,166Z" fill="${bc}" ${L}/>` : `<path d="M100,151Q111,146 120,152Q129,146 140,151Q132,157 120,155T100,151Z" fill="${bc}"/><path d="M111,172Q120,168 129,172Q127,186 120,191Q113,186 111,172Z" fill="${bc}"/>`;
    // 头发
    const shine = '<path d="M80,64Q100,44 132,46" stroke="#fff" stroke-opacity=".28" stroke-width="7" fill="none" stroke-linecap="round"/>';
    let hat = o.baby ? `<path d="M66,96Q74,56 120,52T174,96Q150,72 120,72T66,96Z" fill="${hair}" opacity=".42"/><path d="M112,58Q104,42 114,34Q116,44 122,44Q120,36 128,30Q136,44 127,58Q119,54 112,58Z" fill="${hair}"/>` : o.bald ? `${[0, 1, 2].map(i => `<circle cx="${106 + i * 14}" cy="68" r="3.500" fill="#b5795a"/>`).join('')}<path d="M82,72Q96,56 114,56" stroke="#fff" stroke-opacity=".5" stroke-width="6" fill="none" stroke-linecap="round"/>`
      : f ? `<path d="M47,146C34,64 76,30 120,30S206,64 193,146${["Q186,112 172,96Q150,104 134,80Q108,108 70,98Q54,112", "Q188,118 178,104Q150,111 120,109T62,104Q52,118", "Q190,102 120,62Q50,102", "Q186,112 176,98L160,111L146,92L130,109L114,90L98,109L84,94L66,110Q54,122"][G[5]]} 47,146Z" fill="${hair}" ${L}/>${shine}` : `<path d="M49,130C38,62 78,32 120,32S202,62 191,130${["Q186,102 170,90Q156,96 146,82Q120,98 72,90Q54,102", "Q180,88 120,78Q60,88", "Q186,94 120,62Q54,94", "Q186,104 174,92L158,105L144,88L128,103L110,86L94,105L78,90Q54,104"][G[5]]} 49,130Z" fill="${hair}" ${L}/>${shine}`;
    const H = o.hat, fl = (x, y, k = 1, q = '#ee6a5c') => `<g transform="translate(${x},${y}) scale(${k})">${[0, 72, 144, 216, 288].map(a => `<circle cx="0" cy="-6" r="5.500" transform="rotate(${a})" fill="${q}" stroke="${LINE}" stroke-width="1.200"/>`).join('')}<circle r="4" fill="#ffe08a"/></g>`;
    if (H === 'bun') hat += f ? `<circle cx="120" cy="20" r="25" fill="${hair}" ${L}/><path d="M106,12q10,-10 24,-4" stroke="#fff" stroke-opacity=".28" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M84,26L160,12" stroke="#b98a55" stroke-width="6" stroke-linecap="round"/>` : `<circle cx="120" cy="18" r="19" fill="${hair}" ${L}/><path d="M102,30Q120,40 138,30L137,40Q120,48 103,40Z" fill="${rib}" ${L}/>`;
    if (H === 'twin') hat += both(`<circle cx="58" cy="46" r="24" fill="${hair}" ${L}/><path d="M46,40q6,-10 16,-10" stroke="#fff" stroke-opacity=".28" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M50,66l-14,30l12,-4l6,10l10,-32Z" fill="${o.ribbon || '#e4574a'}" ${L}/>`);
    if (H === 'high') hat += `${both(`<path d="M116,34Q70,42 76,10Q86,-12 118,6Z" fill="${hair}" ${L}/><path d="M86,12q8,-10 20,-6" stroke="#fff" stroke-opacity=".28" stroke-width="5" fill="none" stroke-linecap="round"/>`)}${fl(120, 28, 1.25)}${fl(94, 40, .8, '#ffd9d0')}${fl(146, 40, .8, '#ffd9d0')}<path d="M162,36L186,26" stroke="${GOLD}" stroke-width="5" stroke-linecap="round"/><g class="sway" style="transform-origin:186px 26px"><path d="M186,26v30" stroke="${GOLD}" stroke-width="3"/><circle cx="186" cy="42" r="4" fill="#ee6a5c"/><circle cx="186" cy="58" r="5" fill="${GOLD}"/></g>`;
    if (H === 'crown') hat += `<path d="M70,58Q56,8 92,14Q120,-22 148,14Q184,8 170,58Q120,34 70,58Z" fill="#1f5f74" stroke="${GOLD}" stroke-width="4" stroke-linejoin="round"/>${both(`<path d="M86,46q-4,-20 12,-24q10,12 0,24Z" fill="${GOLD}"/><path d="M58,62v44" stroke="${GOLD}" stroke-width="3"/><circle cx="58" cy="78" r="5" fill="#ee6a5c"/><circle cx="58" cy="94" r="5" fill="${GOLD}"/><circle cx="58" cy="110" r="6" fill="#ee6a5c"/>`)}<path d="M120,-4q18,18 0,42q-18,-24 0,-42Z" fill="${GOLD}"/><circle cx="120" cy="20" r="8" fill="#d8432f" stroke="#fff3d0" stroke-width="2"/>`;
    if (H === 'cloth') hat += `${`<path d="M168,60q34,-10 40,14q-18,-2 -28,2ZM170,66q28,14 22,38q-18,-10 -28,-24Z" fill="${rib}" ${L}/>`}<path d="M50,92Q42,26 120,24T190,92Q120,56 50,92Z" fill="${rib}" ${L}/><path d="M58,72Q120,40 182,72" stroke="#fff" stroke-opacity=".25" stroke-width="4" fill="none"/>`;
    if (H === 'square') hat += `${both(`<path d="M60,74q-20,40 -8,84l12,-4q-8,-40 6,-72Z" fill="#2c3b46" ${L}/>`)}<path d="M56,82L66,8Q120,-10 174,8L184,82Q120,54 56,82Z" fill="#2c3b46" ${L}/><path d="M120,0V62M70,24Q120,8 170,24" stroke="#fff" stroke-opacity=".2" stroke-width="4" fill="none"/><rect x="111" y="44" width="18" height="18" rx="5" fill="#7cc4ae" ${G1}/>`;
    if (H === 'wusha') hat += `${both(`<path d="M58,62Q28,48 6,58Q-2,70 10,77Q34,74 58,76Z" fill="#26222c" ${G1}/>`)}<path d="M52,86Q48,50 74,44Q76,-4 120,-4T166,44Q192,50 188,86Q120,54 52,86Z" fill="#26222c" ${L}/><path d="M74,44Q120,28 166,44" stroke="${GOLD}" stroke-width="3.500" fill="none"/><path d="M90,14Q102,4 120,5" stroke="#fff" stroke-opacity=".3" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="110" y="46" width="20" height="17" rx="5" fill="#7cc4ae" ${G1}/>`;
    if (H === 'helmet') hat = `<path d="M120,10Q142,-22 170,-4Q152,0 148,18Q134,8 120,14Z" fill="#e0452f" ${L}/><path d="M44,156Q26,46 120,20T196,156L176,150Q184,102 168,90Q120,66 72,90Q56,102 64,150Z" fill="${o.armor}" ${L}/><path d="M56,96Q120,52 184,96L182,80Q120,38 58,80Z" fill="${GOLD}" ${L}/><path d="M76,60Q90,40 112,36" stroke="#fff" stroke-opacity=".4" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="120" cy="66" r="9" fill="#e0452f" stroke="#fff3d0" stroke-width="2.500"/>`;
    if (H === 'cap') hat += `<path d="M52,86Q46,2 120,0T188,86Q120,54 52,86Z" fill="${o.ribbon || '#6d2f48'}" ${L}/><path d="M54,82Q120,50 186,82" stroke="${GOLD}" stroke-width="7" fill="none"/><path d="M76,34Q90,14 112,12" stroke="#fff" stroke-opacity=".3" stroke-width="6" fill="none" stroke-linecap="round"/><rect x="108" y="30" width="24" height="24" rx="7" fill="#7cc4ae" ${G1}/>`;
    if (H === 'straw') hat += `<path d="M14,86Q120,46 226,86Q210,100 120,92T14,86Z" fill="#d9b36a" ${L}/><path d="M52,72Q96,20 120,4Q144,20 188,72Q120,54 52,72Z" fill="#e6c682" ${L}/><path d="M120,6V58M96,28L82,62M144,28L158,62" stroke="#a97f3d" stroke-width="2.400" fill="none"/>`;
    if (H === 'mian') hat += `${both(`<path d="M52,14v46M64,14v50M76,14v52" stroke="${GOLD}" stroke-width="2"/>${[52, 64, 76].map((x, i) => [26, 38, 50].map(y => `<circle cx="${x}" cy="${y + i * 3}" r="3.600" fill="${y === 38 ? '#ee6a5c' : '#fff3d6'}"/>`).join('')).join('')}`)}<path d="M66,84Q66,14 120,14T174,84Q120,54 66,84Z" fill="#26222c" ${L}/><path d="M36,14L54,-10H186L204,14Z" fill="#26222c" stroke="${GOLD}" stroke-width="4" stroke-linejoin="round"/><path d="M70,76Q120,48 170,76" stroke="${GOLD}" stroke-width="7" fill="none"/><circle cx="120" cy="54" r="8" fill="#e0452f" ${G1}/>`;
    if (o.ears) hat += both(`<path d="M56,70L46,4Q78,14 96,44Z" fill="${hair}" ${L}/><path d="M62,54L58,20Q74,28 84,44Z" fill="#f3a9a0"/>`);
    if (o.mark && f) front += '<g transform="translate(120,110)"><circle r="3" fill="#e0452f"/><circle cx="-6" cy="-3" r="2.300" fill="#e0452f"/><circle cx="6" cy="-3" r="2.300" fill="#e0452f"/></g>';
    return `<svg class="ps${o.bust ? ' bust' : ''}" viewBox="${o.bust ? (o.baby || o.kid ? '30 -2 180 192' : '16 -26 208 222') : '0 -26 240 340'}" aria-hidden="true"><g transform="${o.bust ? '' : o.baby ? 'translate(43,106) scale(.64)' : o.kid ? 'translate(26,66) scale(.78)' : ['translate(6,-6) scale(.95,1.02)', '', 'translate(-7,3) scale(1.06,.99)'][G[8]]}">${back}${body}${prop}${front}${hat}</g></svg>`;
  }

  /** 主角装束：随身份、阶位、年龄变化 */
  function hero(s, mood) {
    const f = s.g === 'f', r = s.rank, old = s.age >= 38, o = { g: s.g, mood, hair: s.age >= 42 ? '#5b5355' : old ? '#443b40' : undefined, skin: !s.track ? 'tan' : 'fair' };
    if (!f && s.age >= 30) o.beard = s.age >= 38 ? 'long' : 'short';
    o.prop = { exam: 'book', army: 'spear', trade: 'purse', medic: 'gourd', palace: 'lamp' }[s.track];
    const set = x => Object.assign(o, x);
    if (!s.track) return set(f ? { hat: 'bun', robe: '#8a7f66', robe2: '#6a604e', trim: '#b9a985', belt: '#5e4d3a', patch: 1 } : { hat: 'cloth', robe: '#80735c', robe2: '#5f5546', trim: '#ab9a77', belt: '#4e4032', patch: 1 });
    if (s.track === 'exam') return set(r >= 6 ? { hat: 'wusha', robe: '#b3322b', robe2: '#7d1f22', badge: 1 } : r >= 5 ? { hat: 'wusha', robe: '#9c3340', robe2: '#6a2230', badge: 1 } : r >= 4 ? { hat: 'wusha', robe: '#27616e', robe2: '#174450', badge: 1 } : r >= 2 ? { hat: 'square', robe: '#e2ddcd', robe2: '#a9bab5', trim: '#26323a', belt: '#26323a' } : { hat: 'bun', robe: '#7f9da0', robe2: '#5a7a80', trim: '#e6dcc4', ribbon: '#35605a' });
    if (s.track === 'army') return set(r >= 5 ? { hat: 'helmet', armor: '#b98a35', robe: '#a92e24', robe2: '#6d1c1a' } : r >= 3 ? { hat: 'helmet', armor: '#6e7c86', robe: '#8f2f27', robe2: '#5a1d1b' } : { hat: 'cloth', ribbon: '#a8382b', robe: '#a55a3c', robe2: '#73402f', trim: '#3a2a26', skin: 'tan' });
    if (s.track === 'trade') return set(f ? (r >= 4 ? { hat: 'high', mark: 1, robe: '#9a2f45', robe2: '#5f1c34', trim: GOLD, fur: '#f3ece0' } : r >= 2 ? { hat: 'high', robe: '#c26a4a', robe2: '#8d4238', trim: '#f0e0bd' } : { hat: 'bun', robe: '#b98352', robe2: '#8c5d3e', trim: '#ecd9b2' }) : (r >= 4 ? { hat: 'cap', robe: '#5c2f63', robe2: '#371d45', trim: GOLD, fur: '#efe4d2' } : r >= 2 ? { hat: 'cap', ribbon: '#3a4a5c', robe: '#4c6a86', robe2: '#2f465f', trim: '#e6d3a4' } : { hat: 'cloth', ribbon: '#5d7f6c', robe: '#a98358', robe2: '#7b5c40' }));
    if (s.track === 'medic') return set(f ? { hat: r >= 3 ? 'high' : 'bun', mark: r >= 4, robe: r >= 4 ? '#2c6b78' : r >= 2 ? '#5f9c8a' : '#8fae9a', robe2: r >= 4 ? '#17434f' : '#3c7468', trim: '#f4eddc', shawl: r >= 5 ? '#8c2f4a' : 0 } : { hat: r >= 4 ? 'wusha' : r >= 2 ? 'square' : 'cloth', ribbon: '#54796a', robe: r >= 4 ? '#2c6b78' : '#6f9f8d', robe2: r >= 4 ? '#17434f' : '#47776a', trim: '#f4eddc', badge: r >= 5 });
    return set(r >= 5 ? { hat: 'crown', mark: 1, robe: '#a92c38', robe2: '#651a2c', trim: GOLD, shawl: '#1f4e63' } : r >= 3 ? { hat: 'high', mark: 1, robe: '#7a4b8c', robe2: '#4b2d63', trim: '#f0d9e0', shawl: r >= 4 ? '#b06a3a' : 0 } : { hat: 'twin', robe: '#e3a1a0', robe2: '#c0706f', trim: '#fbeee2', belt: '#8c3b46' });
  }
  const EYE = [[12.5, 15.5], [13.8, 13.2], [13, 10.8], [10.8, 13.5], [14.2, 16.8]];
  const ROYAL = { patch: 0, armor: 0, shawl: 0, prop: 0, badge: 1, robe: '#e8b93e', robe2: '#b0791f', trim: '#a92e24', belt: '#7d211e' };
  /** 任何一个家人的画像：q = { g, age, track, rank, key 用来固定衣色, nun, dowager } */
  const CLOTH = [['#7f9da0', '#5a7a80'], ['#b98352', '#8c5d3e'], ['#8fae9a', '#5f8573'], ['#a9788a', '#7c5264'], ['#9a8fb0', '#6c6288'], ['#c2925a', '#946739'], ['#7d97b5', '#566f8f'], ['#b5716a', '#854b48']];
  function look(q, mood) {
    const f = q.g === 'f', a = q.age, r = q.rank, t = q.track, gray = a >= 72 ? '#e3ded6' : a >= 58 ? '#a59d98' : a >= 48 ? '#5b5355' : undefined;
    const [c, c2] = CLOTH[[...(q.key || 'p1')].reduce((n, x) => n + x.charCodeAt(0), 0) % CLOTH.length], beard = f || t === 'eunuch' || a < 28 ? 0 : a >= 42 ? 'long' : a >= 32 ? 'short' : 0;
    let o = { g: q.g, robe: c, robe2: c2, trim: '#efe3c6', hat: a < 13 ? (f ? 'twin' : 'bun') : f ? (a < 18 ? 'twin' : 'bun') : a < 20 ? 'bun' : 'cloth', ribbon: c2 };
    const G = q.gene; o.gene = G; if (G && f && !t && a >= 18) o.hat = ['bun', 'high', 'bun'][G[7]]; if (G && !f && a >= 20 && !t && G[7] === 1) o.hat = 'bun';
    if (a < 3) return { ...o, mood, kid: 1, baby: 1, hat: '', robe: '#d8503f', robe2: '#a8342b' }; if (a < 13) return { ...o, mood, kid: 1 };
    if (q.nun) o = { ...o, bald: f ? 0 : 1, hat: 'cloth', ribbon: '#8c8f94', robe: '#9a9da2', robe2: '#6d7076', trim: '#d9d6cc' };
    else if (t === 'king') o = { ...o, ...ROYAL, hat: f ? 'crown' : 'mian' };
    else if (q.dowager) o = { ...o, hat: 'crown', mark: 1, robe: '#5b2f6b', robe2: '#341a45', trim: GOLD, shawl: '#b98a35' };
    else if (t === 'eunuch') Object.assign(o, { hat: 'cap', ribbon: r >= 6 ? GOLD : '#1f4e63', robe: r >= 6 ? '#a92e24' : r >= 4 ? '#6d3f7d' : '#3f6d86', robe2: r >= 6 ? '#6d1c1a' : r >= 4 ? '#40234c' : '#24475a', trim: r >= 6 ? GOLD : '#e6dcc4', badge: r >= 4 ? 1 : 0, prop: 'lamp' });
    else if (t === 'harem') Object.assign(o, r >= 6 ? { hat: 'crown', mark: 1, robe: '#c2352c', robe2: '#7d1d1c', trim: GOLD, shawl: '#1f4e63' } : r >= 4 ? { hat: 'crown', mark: 1, robe: '#9a3f78', robe2: '#5d2350', trim: GOLD } : { hat: 'high', mark: r >= 2, robe: r >= 2 ? '#d9799a' : '#e6a7a0', robe2: r >= 2 ? '#a34c70' : '#c0706f', trim: '#fbeee2' });
    else if (['exam', 'army', 'trade', 'medic', 'palace'].includes(t)) o = { ...hero({ g: q.g, track: t, rank: Math.min(r, 6), age: a }) }, o.gene = G, o.skin === 'fair' && delete o.skin;
    else if (t === 'clerk') Object.assign(o, { hat: f ? 'high' : 'square', robe: r >= 4 ? '#4b5f78' : '#77808a', robe2: r >= 4 ? '#2d3d52' : '#535c66', trim: '#e6dcc4', belt: '#2b3b44', prop: 'book' });
    else if (t === 'cook') Object.assign(o, { hat: f ? 'bun' : 'cloth', ribbon: '#f4efe2', robe: '#efe7d4', robe2: '#cdbf9c', trim: r >= 4 ? '#d9b36a' : '#b3532f', belt: r >= 4 ? '#a92e24' : '#8a5534', prop: 'ladle' });
    else if (t === 'boat') Object.assign(o, { hat: r >= 4 ? 'cap' : 'straw', ribbon: '#2a5a72', robe: r >= 4 ? '#2f6d8f' : '#5f8fa3', robe2: r >= 4 ? '#1c4560' : '#3d6b80', trim: '#e9dcb8', skin: 'tan', prop: r >= 4 ? 'purse' : 'oar' });
    else if (t === 'yamen') Object.assign(o, { hat: f ? 'high' : 'cap', ribbon: '#1f2229', robe: r >= 4 ? '#7d211e' : '#2f3440', robe2: r >= 4 ? '#4a1416' : '#1c2029', trim: '#c23c2e', belt: '#c23c2e', prop: 'baton' });
    else if (t === 'monk') Object.assign(o, { bald: f ? 0 : 1, hat: f ? 'cloth' : '', ribbon: '#8c8f94', robe: r >= 4 ? '#c9803a' : '#9a8f7c', robe2: r >= 4 ? '#94521f' : '#6d6453', trim: r >= 4 ? '#ffe08a' : '#d9d0ba', shawl: r >= 4 ? '#a92e24' : 0, prop: 'beads' });
    else if (t === 'opera') Object.assign(o, { hat: r >= 3 ? 'crown' : 'high', mark: 1, robe: '#d8503f', robe2: '#7a2f6b', trim: '#ffe08a', prop: 'fan', shawl: r >= 3 ? '#2f8f8a' : 0 }, f || r >= 3 ? {} : { hat: 'cap', ribbon: '#2f8f8a' });
    else if (t === 'guard') Object.assign(o, { hat: f ? 'high' : 'cloth', ribbon: '#a8382b', robe: r >= 4 ? '#2f3d57' : '#4a4f63', robe2: '#292c3c', trim: '#c23c2e', prop: 'spear', skin: 'tan', scar: r >= 3 });
    else if (t === 'poet') Object.assign(o, { hat: f ? 'high' : 'square', robe: r >= 4 ? '#dfe6e0' : '#a9bdc0', robe2: r >= 4 ? '#9fb4ae' : '#6d8c96', trim: '#2b3b44', belt: '#2b3b44', prop: 'book' });
    else if (t === 'craft') Object.assign(o, { robe: r >= 4 ? '#8a5a3c' : '#a07a50', robe2: r >= 4 ? '#5c3826' : '#74552f', trim: '#e9d3a2', skin: 'tan', patch: r < 2, prop: 'hammer', hat: f ? 'bun' : r >= 4 ? 'cap' : 'cloth' });
    else if (t === 'farm') Object.assign(o, { robe: r >= 3 ? '#6f8a5c' : '#8a7f66', robe2: r >= 3 ? '#4b6340' : '#6a604e', trim: '#d9cba0', skin: 'tan', patch: r < 2, prop: r < 4 ? 'hoe' : 0, hat: r < 4 ? 'straw' : f ? 'bun' : 'cap' });
    if (gray) o.hair = gray; else if (a < 48) delete o.hair; if (t || G?.[7] === 2) { /* 有差事的照行头，蓄须的照旧 */ } if (G && G[7] === 0 && a < 55) { delete o.beard; } else if (beard) { o.beard = beard; if (gray) o.beardc = gray; } if (a >= 65) o.age = 'old'; o.wr = a >= 62 ? 2 : a >= 46 ? 1 : 0; if (f && a >= 32 && !['harem', 'king', 'opera'].includes(t)) o.up = 1; if (f && a >= 56 && o.hat === 'high') o.hat = 'bun';
    return { ...o, mood };
  }
  const NPC = {
    shen: { g: 'm', prop: 'book', hat: 'square', robe: '#a9bdc0', robe2: '#6d8c96', trim: '#2b3b44', belt: '#2b3b44' },
    shen2: { g: 'm', hat: 'wusha', robe: '#27616e', robe2: '#174450', badge: 1 },
    aman: { g: 'f', hat: 'bun', robe: '#8c5a3c', robe2: '#5e3a2a', trim: '#3f2a22', skin: 'tan', patch: 1 },
    aman2: { g: 'f', hat: 'high', armor: '#6b5a4a', robe: '#8a2a24', robe2: '#541a1a', skin: 'tan', scar: 1 },
    gu: { g: 'f', prop: 'purse', hat: 'high', mark: 1, robe: '#2d6a68', robe2: '#184548', trim: GOLD, fur: '#e9dcc8' },
    wife: { g: 'f', hat: 'high', robe: '#8fb8b0', robe2: '#5b8f8c', trim: '#fbf0de' },
    husband: { g: 'm', hat: 'bun', ribbon: '#35605a', robe: '#c5d2c4', robe2: '#86a596', trim: '#2f4a48' },
    kid: { g: 'm', kid: 1, hat: 'bun', robe: '#a08a66', robe2: '#76634a', patch: 1, skin: 'tan' },
    man: { g: 'm', hat: 'bun', ribbon: '#a8382b', robe: '#5f8d86', robe2: '#3b635f', trim: '#efe3c6' },
    girl: { g: 'f', kid: 1, hat: 'twin', robe: '#e6a05c', robe2: '#c4743c', trim: '#fdf0d8' },
    monk: { g: 'm', bald: 1, skin: 'old', robe: '#c98a3a', robe2: '#94592a', trim: '#7a3a22', beard: 'long', beardc: '#d9d2c6', age: 'old' },
    officer: { g: 'm', hat: 'cap', ribbon: '#1c1a22', robe: '#8f2f27', robe2: '#5a1d1b', trim: '#1c1a22', beard: 'short', skin: 'tan' },
    lord: { g: 'm', prop: 'purse', hat: 'cap', robe: '#4d3560', robe2: '#2c1f3d', trim: GOLD, beard: 'short', fur: '#5d463c' },
    elder: { g: 'f', hat: 'bun', hair: '#9b9390', age: 'old', skin: 'old', robe: '#7b7466', robe2: '#5b5549', trim: '#b9ad92', patch: 1 },
    poor: { g: 'm', hat: 'cloth', robe: '#7a6b56', robe2: '#574b3e', skin: 'tan', beard: 'short', patch: 1, mood: 'sad' },
    maid: { g: 'f', hat: 'twin', robe: '#e3a1a0', robe2: '#c0706f', trim: '#fbeee2', mood: 'sad' },
    prince: { g: 'm', kid: 1, hat: 'bun', ribbon: GOLD, robe: '#c79a35', robe2: '#93691f', trim: '#7a2a22' },
    eunuch: { g: 'm', prop: 'lamp', hat: 'cap', ribbon: '#22303a', robe: '#3c5a72', robe2: '#24394c', skin: 'old', age: 'old', hair: '#8d8580' },
    general: { g: 'm', prop: 'spear', hat: 'helmet', armor: '#6e7c86', robe: '#8f2f27', robe2: '#5a1d1b', beard: 'long', skin: 'tan' },
  };

  // 事件 → [场景, 天色, 对话人物, 粒子]
  const STAGE = {
    rent: ['village', 'dusk', 'lord'], master: ['home', 'night', 'maid'], guard: ['street', 'day', 'officer'], cold: ['village', 'snow', 'elder', 'snow'], orphan: ['port', 'dusk', 'kid'], xiaoman2: ['village', 'day', 'man', 'petal'], xiaoman3: ['study', 'day', 'man'],
    shen1: ['street', 'snow', 'shen', 'snow'], shen2: ['study', 'night', 'shen2'], man1: ['street', 'dry', 'aman'], man2: ['home', 'night', 'aman2'], gu1: ['street', 'day', 'gu'], gu2: ['port', 'day', 'gu'],
    marry: ['street', 'day', 'spouse', 'petal'], child: ['home', 'night', 'elder'], childbook: ['study', 'day', 'girl'], spouse: ['home', 'night', 'spouse'], mother: ['village', 'snow', 'elder', 'snow'],
    gamble: ['street', 'night', 'lord'], poemfair: ['temple', 'dusk', 'shen', 'leaf'], bully: ['street', 'day', 'lord'], foe2: ['street', 'night', 'officer'], monk: ['temple', 'day', 'monk', 'petal'], soap: ['clinic', 'day', 'lord'], thief: ['home', 'night', 'poor'], fire: ['street', 'war', 'poor', 'ember'], famine_kid: ['street', 'snow', 'poor', 'snow'], bribe: ['study', 'night', 'lord'], ill: ['home', 'snow', 'elder'], homesick: ['temple', 'night', null, 'firefly'], diary2: ['study', 'night', 'officer'],
    exam_cheat: ['study', 'night', 'shen'], case: ['palace', 'day', 'poor'], raid: ['fort', 'night', 'general', 'ember'], pay: ['fort', 'dusk', 'general'], price: ['port', 'dusk', 'lord'], rival: ['street', 'day', 'lord'], hard_case: ['clinic', 'night', 'poor'], poor_ill: ['clinic', 'day', 'poor'], pal_food: ['palace', 'dusk', 'maid'], pal_prince: ['palace', 'snow', 'prince', 'snow'], pal_letter: ['palace', 'night', 'eunuch', 'firefly'],
    h_drought: ['village', 'dry', 'poor', 'dust'], h_plague: ['street', 'ill', 'poor', 'dust'], h_war: ['fort', 'war', 'general', 'ember'], h_throne: ['palace', 'night', 'eunuch', 'snow'], h_reform: ['palace', 'day', 'shen2', 'petal'], h_purge: ['palace', 'war', 'officer', 'rain'], witch: ['street', 'war', 'officer', 'ember'],
  };
  Object.assign(NPC, {
    traveler: { g: 'm', hat: 'cloth', ribbon: '#3f6f86', robe: '#4f86a0', robe2: '#2f566e', trim: '#f0e6cc', prop: 'book' },
    fox: { g: 'f', hat: 'bun', ears: 1, mark: 1, hair: '#e9e3dc', robe: '#fbf4ea', robe2: '#e6cfc4', trim: '#d8503f', belt: '#c23c2e' },
    cat: { cat: 1 },
    ghost: { g: 'f', hat: 'bun', skin: 'old', hair: '#4d5f62', robe: '#a9c9bd', robe2: '#5f8a80', trim: '#e2f0e4', prop: 'lamp', mood: 'sad' },
    taoist: { g: 'm', hat: 'bun', ribbon: GOLD, robe: '#e0b040', robe2: '#a87420', trim: '#3a3a44', beard: 'long' },
    swordsman: { g: 'm', hat: 'cloth', ribbon: '#3a3a48', robe: '#4a4f63', robe2: '#292c3c', trim: '#a8382b', beard: 'short', skin: 'tan', scar: 1, prop: 'spear' },
    foreigner: { g: 'm', hat: 'cap', ribbon: '#d98b3f', robe: '#a8452f', robe2: '#6d2a26', trim: '#f0c25a', beard: 'long', beardc: '#9a5a30', skin: 'tan', prop: 'purse' },
    boyking: { g: 'm', kid: 1, hat: 'cap', ribbon: '#c79a35', robe: '#e8c25a', robe2: '#b98a2c', trim: '#a92e24' },
    consort: { mark: 1, hat: 'crown', robe: '#9a3f78', robe2: '#5d2350', trim: GOLD, shawl: '#c08a2e', g: 'f', brow: 'soft' },
    emperor: { g: 'm', hat: 'cap', ribbon: '#c79a35', robe: '#e8b93e', robe2: '#b0791f', trim: '#a92e24', badge: 1 },
  });
  Object.assign(NPC, {
    wife_he: { g: 'f', hat: 'bun', skin: 'tan', robe: '#7f9a5c', robe2: '#566e3e', trim: '#efe3c6' }, husband_he: { g: 'm', hat: 'cloth', ribbon: '#8a6a3c', skin: 'tan', robe: '#9a7b4e', robe2: '#6d5434', trim: '#efe3c6', beard: 'short' },
    wife_rich: { g: 'f', hat: 'high', mark: 1, prop: 'purse', robe: '#e08a3c', robe2: '#a8552a', trim: GOLD, fur: '#f3e2c4' }, husband_rich: { g: 'm', hat: 'cap', ribbon: '#a8552a', prop: 'purse', robe: '#d98b3f', robe2: '#9a5327', trim: GOLD },
    wife_gao: { g: 'f', hat: 'crown', mark: 1, robe: '#6f7fb8', robe2: '#46528a', trim: '#f3ead6', shawl: '#c9a9c9' }, husband_gao: { g: 'm', hat: 'square', robe: '#6a78ae', robe2: '#414d80', trim: '#f3ead6', prop: 'book' },
    wife_lu: { g: 'f', hat: 'high', mark: 1, robe: '#5b3a66', robe2: '#38213f', trim: '#c23c2e' }, husband_lu: { g: 'm', hat: 'cap', ribbon: '#38213f', robe: '#5b3a66', robe2: '#38213f', trim: '#c23c2e', beard: 'short' },
    bride_f: { g: 'f', hat: 'crown', mark: 1, robe: '#c2352c', robe2: '#7d1d1c', trim: GOLD, belt: GOLD }, bride_m: { g: 'm', hat: 'wusha', robe: '#c2352c', robe2: '#7d1d1c', trim: GOLD, belt: GOLD },
  });
  /** 喜服与孝服 */
  const dress = (o, c) => c === 'royal' ? { ...o, ...ROYAL, hat: o.g === 'f' ? 'crown' : 'mian' } : c === 'wed' ? { ...o, patch: 0, armor: 0, shawl: 0, badge: 0, prop: 0, robe: '#c2352c', robe2: '#7d1d1c', trim: GOLD, hat: o.g === 'f' ? 'crown' : 'wusha' } : c === 'white' ? { ...o, patch: 0, armor: 0, shawl: 0, badge: 0, fur: 0, prop: 0, robe: '#efe9dd', robe2: '#cfc6b5', trim: '#ffffff', belt: '#b9ae99', hat: o.g === 'f' ? 'bun' : 'cloth', ribbon: '#efe9dd' } : o;
  const CAT = () => `<svg class="ps" viewBox="0 -26 240 340" aria-hidden="true"><ellipse cx="120" cy="302" rx="76" ry="10" fill="#000" opacity=".22"/><g stroke="#4a2c2a" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M176,276q44,-6 34,-52q-4,-18 -18,-10q12,30 -22,38Z" fill="#e8923a"/><path d="M62,292Q50,212 88,192H152Q190,212 178,292Q120,308 62,292Z" fill="#f0a04a"/><path d="M92,296Q90,226 120,222T148,296Z" fill="#fff3df" stroke="none"/><path d="M56,130L58,76L96,96Q120,90 144,96L182,76L184,130Q190,196 120,198T56,130Z" fill="#f0a04a"/><path d="M106,98l4,20M120,95v24M134,98l-4,20M62,146l18,2M178,146l-18,2M66,240l16,4M174,240l-16,4" fill="none" stroke="#c4682a" stroke-width="5"/><path d="M94,170Q120,150 146,170Q142,192 120,192T94,170Z" fill="#fff3df" stroke="none"/><ellipse cx="94" cy="146" rx="10" ry="13" fill="#3a2226"/><ellipse cx="146" cy="146" rx="10" ry="13" fill="#3a2226"/><path d="M114,164h12l-6,7Z" fill="#e8746a"/><path d="M108,178q6,6 12,-2q6,8 12,2M66,168l-24,-4M66,176l-24,6M174,168l24,-4M174,176l24,6" fill="none"/><ellipse cx="98" cy="294" rx="17" ry="10" fill="#fff3df"/><ellipse cx="142" cy="294" rx="17" ry="10" fill="#fff3df"/></g><circle cx="91" cy="141" r="4" fill="#fff"/><circle cx="143" cy="141" r="4" fill="#fff"/></svg>`;
  function homeOf(s) {
    const t = s.track, m = ['day', 'dusk', 'day', 'snow'][s.turn % 4];
    const p = !t ? (s.f.bonded ? 'home' : s.f.noreg ? 'temple' : s.o === 'craft' ? 'street' : 'village') : t === 'exam' ? (s.rank >= 6 ? 'palace' : 'study') : t === 'army' ? 'fort' : t === 'palace' ? 'palace' : t === 'medic' ? (s.rank >= 4 ? 'palace' : 'clinic') : s.rank >= 3 ? 'port' : 'street';
    return [p, m, null, m === 'snow' ? 'snow' : m === 'day' ? 'petal' : 'leaf'];
  }

  /* ── 图标 ── */
  const I = {
    body: '<path d="M12,21C4,15 3,10 5,7Q8,3 12,8Q16,3 19,7C21,10 20,15 12,21Z" fill="#e0604c"/>',
    learn: '<path d="M12,6Q8,3 3,5V19Q8,17 12,20Q16,17 21,19V5Q16,3 12,6Z" fill="#6fb0a4"/><path d="M12,6V20" stroke="#173a3a" stroke-width="1.5"/>',
    social: '<path d="M4,9H17V13Q17,19 10.500,19T4,13Z" fill="#e8d5a6"/><path d="M17,10q5,0 4,4t-5,2M8,3q-2,2 0,4M12,3q-2,2 0,4" stroke="#e8d5a6" stroke-width="1.8" fill="none"/>',
    fame: '<path d="M5,2V22" stroke="#d9b36a" stroke-width="2.4"/><path d="M6,3H20L16,8L20,13H6Z" fill="#d8503f"/>',
    skill: '<path d="M12,2L15,9L22,9.500L16.500,14L18.500,21L12,17L5.500,21L7.500,14L2,9.500L9,9Z" fill="#f0c25a"/>',
    doubt: '<path d="M2,12Q12,2 22,12Q12,22 2,12Z" fill="#cbb7e0"/><circle cx="12" cy="12" r="4.500" fill="#4b2d63"/><circle cx="13.500" cy="10.500" r="1.400" fill="#fff"/>',
    money: '<path d="M2,10Q5,9 6,12Q12,7 18,12Q19,9 22,10Q22,19 12,19T2,10Z" fill="#f0c25a" stroke="#a87a2a"/><ellipse cx="12" cy="10" rx="5" ry="3.500" fill="#ffe39a"/>',
    work: '<path d="M6,21L17,5" stroke="#b98352" stroke-width="3" stroke-linecap="round"/><path d="M12,3Q19,1 22,8L17,9Q15,5 11,6Z" fill="#c9d3d4"/>',
    study: '<path d="M12,6Q8,3 3,5V19Q8,17 12,20Q16,17 21,19V5Q16,3 12,6Z" fill="#f4ead0"/><path d="M12,6V20M5.500,8.500l4,.8M5.500,12l4,.8M18.500,8.500l-4,.8M18.500,12l-4,.8" stroke="#7a5230" stroke-width="1.300"/>',
    sword: '<path d="M21,2L9.500,15.500L7.500,13.500L18,3Z" fill="#dfe8ea" stroke="#6f8086" stroke-width="1"/><path d="M4.500,12.500L11,19" stroke="#d9b36a" stroke-width="2.800" stroke-linecap="round"/><path d="M7,16.500L3,21" stroke="#a5412f" stroke-width="3.400" stroke-linecap="round"/>',
    mirror: '<path d="M12,14V22" stroke="#a5613a" stroke-width="3.400" stroke-linecap="round"/><circle cx="12" cy="9" r="7.300" fill="#bfe3e6" stroke="#d9b36a" stroke-width="2"/><path d="M8,9Q9,5.500 12,5" stroke="#fff" stroke-width="1.800" fill="none" stroke-linecap="round"/>',
    rest: '<path d="M15,3A9.500,9.500 0 1 0 21,16A8,8 0 0 1 15,3Z" fill="#ffe39a"/><path d="M17,5l1,2l2,1l-2,1l-1,2l-1,-2l-2,-1l2,-1Z" fill="#fff"/>',
    train: '<path d="M19,2Q23,5 20,8L12,16L8,12L16,4Z" fill="#b98352"/><path d="M8,12L12,16Q11,21 3,22Q4,19 4,17T8,12Z" fill="#2a2230"/><path d="M13,7l4,4" stroke="#d9b36a" stroke-width="2"/>',
  };
  const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${I[n === 'bond' ? 'body' : n]}</svg>`;

  root.Art = { dress, look, scene, person, hero, icon, NPC, STAGE, homeOf, PLACES: Object.keys(PLACES), SKY: Object.keys(SKY) };
})(typeof window === 'undefined' ? globalThis : window);
