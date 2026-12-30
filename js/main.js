/* 界面：一屏一页，不上下滚动。规则都在 life.js，这里只负责画和点。 */
(function () {
  const L = window.Life, D = window.DATA, A = window.Art, SAVE = 'buyi.life', ENDS = 'buyi.ends', BOOK = 'buyi.book';
  const app = document.getElementById('app'), $ = q => app.querySelector(q);
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }, del(k) { try { localStorage.removeItem(k); } catch {} } };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let S = null, card = null, feed = [], view = null, form = null, shown = {}, hall = null, quitting = false;
  const save = () => store.set(SAVE, { S, card, feed });
  const odds = p => p >= .8 ? '十拿九稳' : p >= .62 ? '把握较大' : p >= .42 ? '五五之数' : p >= .25 ? '希望不大' : '凶多吉少';
  const btn = (attr, text, tip, cls = '', off) => `<button class="btn ${cls}" ${attr}${off ? ' disabled' : ''}><span>${text}</span>${tip ? `<small>${tip}</small>` : ''}</button>`;
  const ICON = { bond: 'body', mood: 'rest', might: 'sword', looks: 'mirror' }, icon = k => A.icon(ICON[k] || k), num = v => v >= 10000 ? (v / 10000).toFixed(1) + '万' : Math.floor(v);
  const chips = d => { const h = Object.entries(d || {}).filter(([k, v]) => v && L.STAT[k]).map(([k, v]) => `<span class="chip${v < 0 ? ' bad' : ''}">${icon(k)}${L.STAT[k]} ${v > 0 ? '+' : '−'}${Math.abs(v)}</span>`).join(''); return h && `<div class="chips">${h}</div>`; };
  const text = x => `<p>${esc(x)}</p>`, look = (p, mood) => A.look({ g: p.g, age: L.age(S, p), track: p.job, rank: p.rank, key: p.id, nun: p.f.nun, dowager: p.f.dowager, gene: L.gene(S, p) }, mood), pic = (p, mood) => A.person(look(p, mood)), bust = (p, mood) => A.person({ ...look(p, mood), bust: 1 });
  const wide = () => innerWidth >= 600 && innerWidth / innerHeight >= 1.1;

  /* ── 粒子 ── */
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const KIND = { petal: [22, '#f7b7bd'], snow: [55, '#fff'], ember: [34, '#ffb04a'], leaf: [14, '#e0a045'], rain: [70, '#a9c3d0'], dust: [26, '#e9cf9a'], firefly: [18, '#e8ff9a'], gold: [60, '#ffe08a'] };
  let fx = null, raf = 0;
  function particles(cv, kind) {
    cancelAnimationFrame(raf); fx = null;
    if (!cv) return;
    const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height);
    if (still || !KIND[kind]) return;
    const [n, color] = KIND[kind], R = Math.random, up = kind === 'ember' || kind === 'gold';
    const list = Array.from({ length: n }, () => ({ x: R(), y: R(), v: .4 + R() * .8, z: .5 + R(), a: R() * 6.3 }));
    fx = { cv, list }; let last = 0;
    const step = t => {
      raf = requestAnimationFrame(step);
      if (t - last < 30 || document.hidden) return;
      const dt = Math.min(60, t - last) / 1000; last = t;
      const w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      c.clearRect(0, 0, w, h); c.fillStyle = c.strokeStyle = color;
      for (const p of list) {
        p.a += dt * 2 * p.v;
        const sp = { rain: 1.5, dust: .02, firefly: .015 }[kind] || .1;
        p.y += (up ? -1 : 1) * sp * p.v * dt; p.x += (kind === 'dust' ? .12 : Math.sin(p.a) * .03 + (kind === 'petal' || kind === 'leaf' ? -.03 : 0)) * dt;
        if (p.y > 1.03) p.y = -.03; if (p.y < -.03) p.y = 1.03; if (p.x > 1.03) p.x = -.03; if (p.x < -.03) p.x = 1.03;
        const x = p.x * w, y = p.y * h; c.globalAlpha = kind === 'firefly' ? .2 + .8 * Math.abs(Math.sin(p.a)) : kind === 'dust' ? .35 : .85;
        c.beginPath();
        if (kind === 'rain') { c.moveTo(x, y); c.lineTo(x - 3, y + 14); c.stroke(); }
        else if (kind === 'petal' || kind === 'leaf') { c.ellipse(x, y, 5 * p.z, 2.6 * p.z, p.a, 0, 6.3); c.fill(); }
        else { c.arc(x, y, (kind === 'snow' ? 2.2 : 1.8) * p.z, 0, 6.3); c.fill(); }
      }
      c.globalAlpha = 1;
    };
    raf = requestAnimationFrame(step);
  }

  /* ── 舞台与顶栏 ── */
  const PLACE = { farm: 'village', craft: 'street', trade: 'street', exam: 'study', poet: 'study', army: 'fort', guard: 'fort', medic: 'clinic', opera: 'street', palace: 'palace', eunuch: 'palace', harem: 'palace', king: 'palace' };
  function homeStage() {
    const p = L.me(S), m = L.month(S), a = L.age(S, p), sky = [12, 1, 2].includes(m) ? 'snow' : m % 3 === 0 ? 'dusk' : m % 3 === 1 ? 'day' : 'day';
    const place = p.f.nun ? 'temple' : a < 13 ? (S.f.bonded ? 'home' : 'village') : PLACE[p.job] || (S.house >= 2 ? 'home' : 'village');
    return [place, place === 'home' && sky === 'day' ? 'dusk' : sky, null, sky === 'snow' ? 'snow' : [3, 4, 5].includes(m) ? 'petal' : [9, 10, 11].includes(m) ? 'leaf' : m === 7 || m === 8 ? 'firefly' : ''];
  }
  const NPCNAME = { consort: '贵妃', shen: '沈砚', shen2: '沈砚', aman: '阿蛮', aman2: '阿蛮', gu: '顾三娘', traveler: '程远', fox: '阿九', swordsman: '剑客' };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, star = () => S.ppl[(card && card.who) || (S.ev && S.ev.who)] || L.me(S);
  function shell() { // 过日子时弹在族谱上面；开局前与身后占满全屏
    if ($('.stage:not(.cover)')) return; const h = '<div class="stage"><div class="bg"></div><div class="cast"></div><canvas></canvas><header class="hud"></header></div><section class="panel"></section>';
    if (S.phase === 'play') { if (!$('.home')) home(); shown = { tree: shown.tree }; app.insertAdjacentHTML('beforeend', `<div class="pop">${h}</div>`); } else { shown = {}; app.innerHTML = h; }
  }
  function setStage(st, face) {
    let [place, mood, npc, bits, cloth] = st || homeStage(); const p = star(), c = S.ev && S.ev.c || {};
    const who = c.id && S.ppl[c.id]; cloth = cloth || (S.f.mourn > S.m ? 'white' : '');
    const bgKey = place + mood; if (shown.bg !== bgKey) { const bg = $('.bg'), old = bg.lastElementChild; while (bg.children.length > 1) bg.firstElementChild.remove(); bg.insertAdjacentHTML('beforeend', A.scene(place, mood)); if (old) setTimeout(() => old.remove(), 700); shown.bg = bgKey; }
    // 事件说的是哪位家人，就画哪位
    const real = who && who.id !== p.id && !who.dead && npc && cloth !== 'white', q = real ? A.dress(look(who), npc === 'bride' ? 'wed' : '') : npc === 'spouse' ? (L.spouse(S, p) ? look(L.spouse(S, p)) : null) : npc && npc !== 'bride' ? A.NPC[npc] : null;
    const name = real ? who.n : npc === 'spouse' ? L.spouse(S, p) && L.spouse(S, p).n : NPCNAME[npc], ck = JSON.stringify([q, name, look(p, face), cloth, p.id]);
    if (shown.cast !== ck) { const me = A.person(A.dress(look(p, face), cloth)), tag = p.id === S.me ? '' : `<span class="tag mine">${L.call(S, p)}</span>`; $('.cast').innerHTML = q ? `<div class="me">${me}${tag}</div><div class="npc">${A.person(q)}${name ? `<span class="tag">${esc(name)}</span>` : ''}</div>` : `<div class="solo">${me}${tag}</div>`; shown.cast = ck; }
    const bk = bits || ''; if (shown.bits !== bk || !fx) { particles($('.stage canvas'), bits); shown.bits = bk; }
    $('.hud').innerHTML = hud();
  }
  const bar = (p, k) => `<div class="stat${['body', 'mood'].includes(k) && p[k] < 28 ? ' warn' : ''}" style="--v:${p[k]}%" title="${L.STAT[k]}">${icon(k)}<i>${L.STAT[k]}</i><b>${Math.round(p[k])}</b></div>`;
  function hud() {
    const p = star(), b = L.budget(S).net;
    return `<div class="who"><div class="face">${bust(p)}</div><div class="id"><b>${esc(p.n)}</b><em>${L.title(S, p)}</em><span>${L.date(S)} · ${L.age(S, p)} 岁</span></div><div class="coin" title="银两，每月 ${b.toFixed(1)}">${A.icon('money')}<b>${num(S.money)}</b></div></div>
      <div class="stats named">${['body', 'mood', 'learn', 'might', 'social', 'fame'].map(k => `<div class="cell"><small>${L.STAT[k]}</small>${bar(p, k)}</div>`).join('')}</div>`;
  }
  function frame(stage, face, title, body, acts) { shell(); $('.view')?.remove(); setStage(stage, face); $('.panel').innerHTML = `<h2 class="plaque">${title}</h2><div class="page story" aria-live="polite">${body}</div><div class="acts">${acts}</div>`; fit(); }
  function fit() { const p = $('.panel'), g = $('.panel .page'); if (!p || !g) return; for (let f = parseFloat(getComputedStyle(p).getPropertyValue('--fmax')) || 17; f >= 14; f -= .5) { p.style.setProperty('--fs', f + 'px'); if (g.scrollHeight <= g.clientHeight + 1) break; } }
  const faceOf = c => { const d = c.d || {}, v = (d.mood || 0) + (d.body || 0) * .7 + (d.fame || 0) * .5; return v < -5 ? 'sad' : v > 6 ? 'joy' : 'calm'; };
  function fete(c) {
    shell(); setStage(null, 'joy'); $('.fete')?.remove(); $('.view')?.remove();
    app.insertAdjacentHTML('beforeend', `<div class="fete" role="dialog" aria-label="${esc(c.title)}"><div class="rays"></div><div class="ring">${pic(star(), 'joy')}</div><canvas></canvas><h2>${esc(c.title)}</h2><p>${c.who && S.ppl[c.who] ? `<b>${L.call(S, S.ppl[c.who])}${esc(S.ppl[c.who].n)}</b>　` : ''}${esc(c.x)}</p>${chips(c.d)}${btn('data-do="next"', '继续前行', '', 'main go')}</div>`); particles($('.fete canvas'), 'gold');
  }

  /* 选项底下标出可能增减的属性 */
  /** 牵动多人时，按范围列出：全家 5 人 心情 +4 */
  const groups = g => (g || []).map(x => `<div class="chips many"><b>${x.n} ${x.c} 人</b>${Object.entries(x.d).map(([k, v]) => `<span class="chip${v < 0 ? ' bad' : ''}">${icon(k)}${L.STAT[k]} ${v > 0 ? '+' : '−'}${Math.abs(v)}</span>`).join('')}</div>`).join('');
  const luckOf = l => (l || []).map(b => `<div class="chips many"><b>${b.off ? '抵消' : '限时'}</b><span class="chip omenchip${b.good ? '' : ' bad'}">${b.off ? `「${b.n}」没了` : `${b.n} · ${b.m} 个月`}</span>${b.off ? '' : `<small>${b.x}</small>`}</div>`).join('');
  const nth = p => p.job && p.job !== 'king' ? `第 ${p.rank} 职 / 共 ${D.TRACKS[p.job].ranks.length} 职` : '', net = r => { const n = (r.pay - r.live) / 12; return n < 9.95 ? n.toFixed(1) : String(Math.round(n)); };

  /* ── 主画面 ── */
  function toast() { if ($('.settle')) return; const l = L.newFeats && S ? L.newFeats(S) : []; if (!l.length) return; const e = document.createElement('div'); e.className = 'toast'; e.setAttribute('role', 'status'); e.innerHTML = l.slice(0, 2).map(f => `<b>成就</b> ${f.n}<small>${f.x}</small>`).join(''); app.append(e); setTimeout(() => e.remove(), 3200); }
  function render() { draw(); toast(); }
  const milestone = c => frame(c.stage, faceOf(c), `里程碑 · ${esc(c.title)}`, `<p class="mile"><b class="nth">${c.sub}</b></p>` + text(c.x) + chips(c.d) + groups(c.g) + `<div class="chips many">${c.fame ? `<b>家声</b><span class="chip">+${c.fame}</span>` : ''}<b>从此</b><span class="chip">${c.mod}</span></div>`, btn('data-do="next"', '收下', '', 'main go'));
  function draw() {
    if (!S) return cover();
    save(); if ($('.fete')) { $('.fete').remove(); particles(null); shown.bits = null; }
    if (!card && S.phase === 'play' && !S.ev && L.mileCard) card = L.mileCard(S);
    if (card && card.mile) return milestone(card);
    if (card) return card.rise ? fete(card) : frame(card.stage, faceOf(card), esc(card.title), text(card.x) + chips(card.d) + groups(card.g) + luckOf(card.bf), btn('data-do="next"', '继续', '', 'main go'));
    if (S.phase !== 'play') return over(); if (S.due === 1 && L.report && !S.ev) return settle();
    const e = L.current(S);
    if (e) return frame(e.stage, 'calm', esc(e.title), text(e.text) + (m => m ? `<span class="hint-mile">里程碑「${m.title}」 ${m.now} / ${m.goal}</span>` : '')(L.mileOf && L.mileOf(S, e.id || S.ev.id)), e.opts.map(o => btn(`data-opt="${o.i}"`, esc(o.t), [o.cost && `花 ${o.cost} 两`, o.off ? '银两不够' : o.p !== null && odds(o.p)].filter(Boolean).join(' · '), o.force ? 'force' : '', o.off)).join(''));
    if (view) return VIEWS[view.n]();
    home();
  }
  const news = () => { const q = L.promo(S); return (q && !q.off) || L.actions(S).some(a => a.hot && !a.off); };
  function hint() {
    const p = L.me(S), a = L.age(S, p), q = L.promo(S);
    if (S.f.bonded) return `全家的卖身契还在主家手里。攒够二十两，去「家业」里赎身。`;
    if (p.body < 28) return '身子很虚。再不休养，怕是撑不了多久。'; if (p.mood < 28) return '心里压着事，做什么都提不起劲。歇一歇，或者出去走走。';
    if (a < 13) return '你还是个孩子。读书、习武、玩耍，日子长着呢。'; if (!p.job) return '你还没有营生。去「前程」里看看。';
    if (q && !q.off) return `时机到了，可以去「前程」里谋一谋${q.r.n}。`;
    return ['炊烟升起来，又是寻常的一天。', '院子里的树，好像又高了一点。', '远处有人在唱歌，听不清词。', '灶上的粥滚了，满屋都是米香。'][S.m % 4];
  }

  /* ── 首页：一张会自己往前走的族谱 ── */
  const PACE = [0, 7000, 3000, 1000]; let clock = { on: false, sp: 1 }, cam = null, tick = 0, drag = null, paid = false;
  const NW = 80, NH = 132;
  /** 排族谱：夫妻并排，子女在下；父母都不在了，就往上找最近的在世长辈 */
  function lay() {
    const live = L.living(S).filter(p => !L.gone(p)), has = new Set(live.map(p => p.id)), kin = p => [p.fa, p.mo].filter(Boolean);
    const up = (p, d = 0) => { const k = kin(p); for (const i of k) if (has.has(i)) return i; if (d < 6) for (const i of k) if (S.ppl[i]) { const r = up(S.ppl[i], d + 1); if (r) return r; } return null; };
    const units = [], of = {};
    for (const p of live.slice().sort((a, b) => !up(a) - !up(b) || a.b - b.b)) { if (of[p.id]) continue; const q = L.spouse(S, p), u = { a: p, b: q && !of[q.id] ? q : null, kids: [] }; units.push(u); of[p.id] = u; if (u.b) of[q.id] = u; }
    const roots = []; for (const u of units) { const late = u.a.f && u.a.f.late && S.ppl[u.a.f.late], pa = up(u.a) || (u.b && up(u.b)) || (late && up(late)), o = pa && of[pa]; let bad = !o || o === u; for (let x = o; x && !bad; x = x.pa) if (x === u) bad = true; if (bad) roots.push(u); else { u.pa = o; o.kids.push(u); } }
    const nodes = [], ord = l => l.sort((x, y) => x.a.b - y.a.b), wide = u => u.w = Math.max(u.b ? 2 : 1, ord(u.kids).reduce((n, k) => n + wide(k), 0) + (u.kids.length ? .15 : 0));
    let deep = 0; const put = (u, x, d) => { deep = Math.max(deep, d); u.x = x + u.w / 2; u.d = d; const y = d * NH; if (u.b) { nodes.push([u.a, u.x * NW - NW / 2, y], [u.b, u.x * NW + NW / 2, y]); } else nodes.push([u.a, u.x * NW, y]); let c = x + (u.w - u.kids.reduce((n, k) => n + k.w, 0)) / 2; for (const k of u.kids) { put(k, c, d + 1); c += k.w; } };
    const kinOf = k => k.x + (k.b ? -.5 : 0);
    for (const u of roots) if (u.b && !u.a.fa && !u.a.mo && (u.b.fa || u.b.mo)) [u.a, u.b] = [u.b, u.a];
    let x = 0; ord(roots).forEach(wide); for (const u of roots) { put(u, x, 0); x += u.w + .15; }
    // 单身的线落在本人头上，夫妻的线落在本家那一位头上
    const ls = []; for (const u of units) if (u.kids.length) { const X = u.x * NW, y = u.d * NH, m = y + NH - 16; ls.push(`M${X},${y + (u.b ? 34 : 60)}V${m}`); for (const k of u.kids) ls.push(`M${X},${m}H${kinOf(k) * NW}V${m + 18}`); }
    // 父母已故的兄弟姐妹：头上用一条横线连起来；没有上一辈、又没有手足的，头上不画线
    const kinship = {}; for (const u of roots) { const k = u.a.fa || u.a.mo; if (k) (kinship[k] = kinship[k] || []).push(kinOf(u) * NW); }
    for (const l of Object.values(kinship)) if (l.length > 1) { ls.push(`M${Math.min(...l)},-22H${Math.max(...l)}`); for (const v of l) ls.push(`M${v},-22V2`); }
    return { nodes, lines: ls, pairs: units.filter(u => u.b).map(u => [u.a, u.b, u.x * NW, u.d * NH]), w: x * NW, h: (deep + 1) * NH };
  }
  const inch = v => (v > -.05 ? '+' : '−') + Math.abs(v).toFixed(1), happy = () => { const l = L.living(S).filter(p => !p.out); return Math.round(l.reduce((n, p) => n + p.mood, 0) / l.length); };
  function home() {
    if ($('.pop')) { $('.pop').remove(); particles(null); shown = { tree: shown.tree }; }
    if (!$('.home')) {
      particles(null); shown = {}; app.innerHTML = `<div class="home"><header class="top"><button class="pill time" data-do="play" aria-label="暂停或继续"><i class="pp"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="go" d="M8.500,5.600Q8.500,4.200 9.800,4.900L19,10.700Q20.300,11.900 19,13.200L9.800,19.100Q8.500,19.800 8.500,18.400Z"/><path class="hold" d="M8.500,6V18M15.500,6V18"/></svg></i><b></b></button><button class="pill sp" data-do="speed" aria-label="快慢"></button><div class="pill joy" title="全家心情">${icon('body')}<b></b></div><button class="pill cash" data-view="cash" title="银两">${A.icon('money')}<b></b><small></small></button></header>
        <div class="tree"><div class="paper"></div><div class="world"></div><div class="banner"><b></b><small></small></div><button class="goalbar" data-view="vows" aria-label="家族志愿"></button><button class="omens" data-view="omen" aria-label="家中近况"></button><div class="newsbox" aria-live="polite"></div></div>
        <section class="deck"><div class="stats named"></div><div class="zoom"><small>远</small><input type="range" min="40" max="160" aria-label="缩放族谱"><small>近</small></div><nav class="tabs"></nav></section></div>`; tree(); }
    const p = L.me(S), b = L.budget(S), set = (q, h) => { const e = $(q); if (e.dataset.h !== h) { e.innerHTML = h; e.dataset.h = h; } };
    set('.time b', L.date(S).replace(/ (.+)$/, `<small>$1${clock.on ? '' : ' · 已暂停'}</small>`)); $('.home').classList.toggle('run', clock.on); set('.sp', '×' + clock.sp); const j = happy(); set('.joy b', j + '%'); $('.joy').style.setProperty('--v', j + '%'); $('.joy').classList.toggle('warn', j < 35);
    set('.cash b', num(S.money)); set('.cash small', inch(b.net) + '/月'); $('.cash').classList.toggle('minus', b.net < 0);
    set('.banner b', `${esc(S.sur)}家 · 第${L.cn(S.gen)}代`); const tm = L.term && L.term(S), vs = L.vows ? L.vows(S) : []; set('.banner small', [L.clan(S), '家声 ' + Math.round(S.fame), b.est > .05 && `田铺 +${b.est.toFixed(1)}/月`].filter(Boolean).join(' · ')); set('.goalbar', tm ? `<b>${tm.over ? '无尽经营' : `第 ${tm.year} 年 / ${tm.of}`}</b>${vs.map(v => `<i class="${v.done ? 'ok' : ''}" style="--v:${Math.min(100, v.now / v.max * 100)}%"></i>`).join('')}<span>志愿 ${vs.filter(v => v.done).length}/${vs.length}</span>` : '');
    set('.omens', ((l, w) => [...l.slice(0, w ? 2 : 3).map(b => `<i class="${b.good ? '' : 'bad'}">${b.n}<small>${b.left}月</small></i>`), l.length > (w ? 2 : 3) ? `<i>+${l.length - (w ? 2 : 3)}</i>` : '', w ? `<i class="dark">${w}</i>` : ''].join(''))(L.buffs(S), L.wary(S)));
    set('.newsbox', (feed.length ? feed : [hint()]).slice(-3).map(text).join('')); set('.deck .stats', ['body', 'mood', 'learn', 'might', 'social', 'fame'].map(k => `<div class="cell"><small>${L.STAT[k]}</small>${bar(p, k)}</div>`).join(''));
    set('.tabs', [['kin', '家族'], ['estate', '家业'], ['bless', '祖荫'], ['vows', '志愿'], ['job', '前程'], ['me', '生平']].map(([k, n]) => `<button data-view="${k}">${n}${k === 'job' && news() ? '<i></i>' : ''}</button>`).join(''));
    const st = homeStage(), pk = st[0] + st[1]; if ($('.paper').dataset.k !== pk) { $('.paper').innerHTML = A.scene(st[0], st[1]); $('.paper').dataset.k = pk; }
    grow(); paid = false;
  }
  function grow() {
    const t = lay(), w = $('.world'), f = L.flow(S), sig = JSON.stringify([S.me, t.nodes.map(([p, x, y]) => [p.id, x, y, p.job, p.rank, L.age(S, p) < 3 ? 0 : L.age(S, p) < 13 ? 1 : 2 + Math.floor(L.age(S, p) / 4), p.out, !!p.ill, p.gene && 1, p.body < 30 && Math.round(p.body)])]), old = shown.tree;
    if (old !== sig) {
      w.innerHTML = `<svg class="twig" width="${t.w}" height="${t.h}"><path d="${t.lines.join('')}"/></svg>` + t.nodes.map(([p, x, y]) => `<button class="node ${p.g}${p.id === S.me ? ' self' : ''}${p.out ? ' away' : ''}" ${p.id === S.me ? 'data-view="me"' : `data-kin="${p.id}" data-tree="1"`} data-id="${p.id}" style="left:${x}px;top:${y}px">${p.body < 30 ? `<s class="weak" title="健康 ${Math.round(p.body)}，耗尽就会去世">体弱 ${Math.max(1, Math.round(p.body))}</s>` : ''}<span class="orb">${bust(p, p.ill ? 'sad' : undefined)}</span><i class="yr"></i>${p.ill ? '<i class="ill">病</i>' : ''}<span class="vit"><i title="健康"></i><i title="心情"></i></span><b>${esc(p.n)}</b><em></em></button>`).join('') + t.pairs.map(([a, b, x, y]) => `<span class="love" data-pair="${a.id},${b.id}" style="left:${x}px;top:${y + 34}px"></span>`).join('');
      shown.tree = sig; if (!cam || cam.me !== S.me || cam.vw !== innerWidth) aim(t); else move();
    }
    for (const n of w.querySelectorAll('.node')) { const p = S.ppl[n.dataset.id], v = f[p.id], e = n.querySelector('em'); n.querySelector('.yr').textContent = L.age(S, p); n.querySelectorAll('.vit i').forEach((b, i) => { const x = Math.round(p[i ? 'mood' : 'body']); b.style.setProperty('--v', x + '%'); b.classList.toggle('low', x < 30); }); e.textContent = p.out ? '在外' : inch(v) + '/月'; e.className = !p.out && v < 0 ? 'minus' : ''; if (paid && !p.out && v > .05) n.insertAdjacentHTML('beforeend', `<u class="fly">+${v.toFixed(1)}</u>`); n.querySelectorAll('.fly').forEach((u, i, l) => i < l.length - 1 && u.remove()); n.setAttribute('aria-label', `${p.n}，${L.call(S, p)}，${L.age(S, p)}岁，健康${Math.round(p.body)}，心情${Math.round(p.mood)}`); }
    for (const h of w.querySelectorAll('.love')) { const [a, b] = h.dataset.pair.split(',').map(i => S.ppl[i]), v = Math.round(a.id === S.me ? a.bond : b.id === S.me ? b.bond : (a.bond + b.bond) / 2); h.textContent = v; h.classList.toggle('cold', v < 30); }
  }
  const box = () => $('.tree').getBoundingClientRect();
  function move() { $('.world').style.transform = `translate(${cam.x}px,${cam.y}px) scale(${cam.k})`; const r = $('.zoom input'); if (r) r.value = Math.round(cam.k * 100); }
  function aim(t) { const b = box(), k = Math.max(.72, Math.min(1.15, (b.width - 24) / t.w, (b.height - 200) / (t.h - 26))), n = t.nodes.find(([p]) => p.id === S.me), fitW = t.w * k <= b.width, fitH = (t.h - 26) * k <= b.height - 190; cam = { me: S.me, vw: innerWidth, k, x: fitW ? (b.width - t.w * k) / 2 : Math.max(b.width - t.w * k - 10, Math.min(10, b.width / 2 - n[1] * k)), y: fitH ? 118 : Math.min(118, b.height * .45 - n[2] * k) }; move(); }
  function zoom(k, cx, cy) { const b = box(); cx ??= b.width / 2; cy ??= b.height / 2; k = Math.max(.4, Math.min(1.6, k)); cam.x = cx - (cx - cam.x) * k / cam.k; cam.y = cy - (cy - cam.y) * k / cam.k; cam.k = k; move(); }
  function tree() {
    const el = $('.tree'), pt = new Map(), gap = () => { const [a, b] = [...pt.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }; let far = 0, d0 = 0;
    el.addEventListener('pointerdown', e => { pt.set(e.pointerId, [e.clientX, e.clientY]); if (pt.size === 1) { far = 0; drag = null; } if (pt.size === 2) d0 = gap(); });
    el.addEventListener('pointermove', e => { const q = pt.get(e.pointerId); if (!q) return; const dx = e.clientX - q[0], dy = e.clientY - q[1]; if (pt.size === 1) { far += Math.hypot(dx, dy); if (far < 6) return; drag = 1; try { el.setPointerCapture(e.pointerId); } catch {} cam.x += dx; cam.y += dy; q[0] = e.clientX; q[1] = e.clientY; move(); } else { drag = 1; q[0] = e.clientX; q[1] = e.clientY; const b = box(), [a, c] = [...pt.values()], d = gap(); if (d0) zoom(cam.k * d / d0, (a[0] + c[0]) / 2 - b.left, (a[1] + c[1]) / 2 - b.top); d0 = d; } });
    const off = e => { pt.delete(e.pointerId); if (!pt.size) setTimeout(() => { drag = null; }, 0); }; for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, off);
    el.addEventListener('wheel', e => { e.preventDefault(); const b = box(); zoom(cam.k * (e.deltaY < 0 ? 1.12 : .89), e.clientX - b.left, e.clientY - b.top); }, { passive: false }); $('.zoom input').addEventListener('input', e => zoom(e.target.value / 100));
  }
  function beat() { clearTimeout(tick); tick = setTimeout(() => { if (clock.on && S && $('.home') && !$('.view') && !view && !card && !S.ev && S.phase === 'play' && !drag && !ring && !document.hidden) month(); beat(); }, PACE[clock.sp]); }

  /* ── 分页的整页视图 ── */
  const per = (rowH, head, cols = 1) => Math.max(1, Math.floor((innerHeight - head) / rowH)) * cols;
  const cut = (l, n) => { const pages = Math.max(1, Math.ceil(l.length / n)); view.p = Math.max(0, Math.min(pages - 1, view.p || 0)); return { part: l.slice(view.p * n, view.p * n + n), pages }; };
  const pager = pages => pages > 1 ? `<div class="pager">${btn('data-do="prev"', '上一页', '', 'go', !view.p)}<span>${view.p + 1} / ${pages}</span>${btn('data-do="more"', '下一页', '', 'go', view.p >= pages - 1)}</div>` : '';
  function page(title, sub, body, foot = '', cls = '') { $('.view')?.remove(); if (!$('.stage') && !$('.home')) shell(); particles(null); shown.bits = null; app.insertAdjacentHTML('beforeend', `<div class="view ${cls}"><header><h2>${title}</h2><b>${sub}</b></header><div class="vbody">${body}</div><footer>${foot}${btn('data-do="back"', '返回', '', 'main go')}</footer></div>`); }
  const row = (attr, n, x, tip, off, cls = '') => `<button class="row ${cls}" ${attr}${off ? ' disabled' : ''}><div><b>${n}</b><small>${x}</small></div><em>${tip}</em></button>`;
  const rules = () => Object.keys(S.rules || {}).filter(k => S.rules[k] && D.RULES).map(k => D.RULES[k].n);
  /* 功名与下一场考试：功名是身份，不是官职 */
  const study = p => { const X = L.Exam; if (!X || p.g !== 'm' && !X.gong(p)) return ''; const g = X.gong(p), e = X.nextExam(S, p); return `<p>功名：${X.GONG[g]}${e ? `　下一场：${e.n}（${e.off || e.when + '开考'}）` : ''}</p>`; };
  const gifts = p => ['learn', 'might', 'skill', 'social'].map(k => `${L.STAT[k]}${p.apt[k] >= 1.25 ? '上佳' : p.apt[k] >= 1.05 ? '良' : p.apt[k] >= .85 ? '平' : '拙'}`).join(' · ');
  const klass = () => L.klass ? L.klass(S) : '';
  const GROUPS = ['学业', '仕途', '本业'], HOMEG = ['家事', '家业'];
  const actRow = a => row(`data-go="${esc(a.id)}"`, esc(a.n), esc(a.off || a.x), a.off ? '' : [a.cost && a.cost + ' 两', a.p != null && odds(a.p)].filter(Boolean).join(' · '), a.off || (a.cost || 0) > S.money);
  const VIEWS = {
    job() {
      const p = L.me(S), t = p.job && D.TRACKS[p.job], r = L.rankOf(p), q = L.promo(S), l = L.actions(S).filter(a => !HOMEG.includes(a.group)), n = per(60, wide() ? 330 : 408), { part, pages } = cut(l, Math.min(n, 8));
      const top = `<section class="card">${t ? `<h3>${t.n} · ${r.n}${r.pin ? `<i>${r.pin}</i>` : ''}</h3><p><b class="nth">${nth(p)}</b>每月净得 ${net(r)} 两 · 名望上限 ${Math.min(100, r.g * 9)}</p>${L.perkText && L.perkText(p.job, p.rank) ? `<p>${L.perkText(p.job, p.rank)}</p>` : ''}${study(p)}<div class="ladder">${ladder(t, p.rank)}</div>` : `<h3>${L.title(S, p)}</h3><p>没有固定的营生。下面能做什么，看你自己。</p>${study(p)}`}</section>`;
      page('前程', klass() && '阶层 · ' + klass(), top + (q ? row('data-do="rise"', `谋「${q.r.n}」`, q.off || `品阶更高，第 ${p.rank + 1} 职，每月净得 ${net(q.r)} 两`.replace('品阶更高，', q.r.pin ? q.r.pin + '，' : ''), q.off ? '' : [q.r.cost && q.r.cost + ' 两', odds(q.p)].filter(Boolean).join(' · '), q.off, 'hot') : '') + part.map(actRow).join(''), pager(pages) + `<div class="three3 four">${btn('data-view="act"', '活动', '', 'go')}${btn('data-view="road"', '路线', '', 'go')}${btn('data-do="jobs"', p.job ? '换行' : '营生', '', 'go')}${btn('data-do="quit"', '辞差', '', 'go', !p.job || ['harem', 'king'].includes(p.job))}</div>`);
    },
    cash() { // 收支明细：每一笔占多少，从大到小
      const g = L.ledger(S), b = L.budget(S), cols = innerWidth >= 600 ? 2 : 1, line = (x, all, out, top) => `<div class="row still coin${out ? ' out' : ''}${top ? ' hot' : ''}"><div><b>${esc(x.n)}${top ? '<i>大头</i>' : ''}</b><small>${x.x || '花销'}</small><span class="meter"><i style="width:${Math.max(2, x.v / all * 100)}%"></i></span></div><em>${out ? '−' : '+'}${x.v.toFixed(1)} 两<br>${Math.round(x.v / all * 100)}%</em></div>`;
      const l = [...g.in.map((x, i) => line(x, g.sum, 0, !i)), ...g.out.map(x => line(x, g.cost, 1))], { part, pages } = cut(l, per(70, innerHeight < 480 ? 150 : 232, cols));
      page('收支明细', `每月 ${b.net >= 0 ? '+' : '−'}${Math.abs(b.net).toFixed(1)} 两`, `<p class="bag">进项共 ${g.sum.toFixed(1)} 两，花销共 ${g.cost.toFixed(1)} 两。${b.swell > 2 ? '存银越多，应酬越大，置产比攒着划算。' : S.land ? '田的秋收已摊到每月。' : ''}</p><div class="cols${cols}">${part.join('')}</div>`, pager(pages));
    },
    omen() { // 家中近况：限时状态与把柄
      const l = L.buffs(S), w = L.wary(S), cols = innerWidth >= 600 ? 2 : 1, rows = [...l.map(b => `<div class="row still coin omen${b.good ? '' : ' bad'}"><div><b>${b.n}</b><small>${b.x}</small></div><em>还剩<br>${b.left} 个月</em></div>`), ...(w ? [`<div class="row still coin omen dark"><div><b>${w}</b><small>家里做过的一些事，外头有人记着</small></div></div>`] : [])];
      page('家中近况', '好运会走，霉运也会', rows.length ? `<div class="cols${cols}">${rows.join('')}</div>` : '<p class="bag">眼下风平浪静，没有好运，也没有霉运。</p>', '');
    },
    miles() { // 里程碑：每条线显示下一档的进度和奖励
      const l = L.miles(S), cols = innerWidth >= 600 ? 2 : 1, { part, pages } = cut(l, per(84, 150, cols));
      page('里程碑', `已解锁 ${l.reduce((n, m) => n + m.at, 0)} / ${l.reduce((n, m) => n + m.of, 0)}`, `<div class="cols${cols}">${part.map(m => `<div class="row still rung miles${m.max ? ' past' : ''}"><i class="no">${m.at}</i><div><b>${m.n}<i>${m.max ? '全部解锁' : '下一档「' + m.title + '」'}</i></b><small>${m.max ? m.x : m.gain}</small><small>${m.max ? '' : '长期：' + m.mod}</small><span class="meter"><i style="width:${m.pct}%"></i></span></div><em>${m.max ? '已满' : `${m.now}<br>/ ${m.goal}`}</em></div>`).join('')}</div>`, pager(pages));
    },
    road() { // 职业路线：一行一页，标出第几职、月入、好处、门槛
      const p = L.me(S), ids = Object.keys(D.TRACKS).filter(k => k !== 'king' && (!D.TRACKS[k].hidden || k === p.job)); if (view.job === undefined) view.job = Math.max(0, ids.indexOf(p.job)); view.job = (view.job + ids.length) % ids.length;
      const id = ids[view.job], t = D.TRACKS[id], cur = p.job === id ? p.rank : 0, cols = innerWidth >= 600 ? 2 : 1, { part, pages } = cut(t.ranks.map((r, i) => [r, i + 1]), per(64, innerHeight < 480 ? 176 : 300, cols)), to = (D.TURN || {})[id] || [];
      page(t.n, `共 ${t.ranks.length} 职 · ${id === 'army' ? '女子须女扮男装' : t.who === 'm' ? '限男子' : t.who === 'f' ? '限女子' : '男女皆可'}`, `<div class="duo">${btn('data-road="-1"', '上一行', '', 'go')}${btn('data-road="1"', '下一行', '', 'go')}</div><p class="bag">${L.perkText && D.PERK[id] ? `每升一职，${L.perkText(id, 1)}` : t.x || ''}</p><div class="cols${cols}">${part.map(([r, i]) => `<div class="row still rung${i === cur ? ' hot' : cur && i < cur ? ' past' : ''}"><i class="no">${i}</i><div><b>${r.n}${r.pin ? `<i>${r.pin}</i>` : ''}${i === cur ? '<i>现任</i>' : ''}</b><small>${Object.entries(r.need).map(([k, v]) => k === 'gong' ? '须有功名' : `${k === 'money' ? '存银' : L.STAT[k]} ${v}`).join(' · ') || '考绩出众'}</small></div><em>${net(r)} 两/月${r.cost ? `<br>花 ${r.cost} 两` : ''}</em></div>`).join('')}</div>${to.map(x => `<p class="bag">岔路：做到第 ${x[0]} 职，可转${D.TRACKS[x[1]].n}第 ${x[2]} 职「${D.TRACKS[x[1]].ranks[x[2] - 1].n}」</p>`).join('')}`, pager(pages));
    },
    jobs() {
      const l = L.jobs(S).sort((a, b) => !!a.off - !!b.off), cols = innerWidth >= 600 ? 2 : 1, { part, pages } = cut(l, per(68, 190, cols));
      page('百业', '先过门槛，再看机会', `<div class="cols${cols}">${part.map(j => row(`data-job="${j.id}"`, `${j.n}<i>从${j.first}做起</i>`, esc(j.off || j.x), j.off ? '' : [j.cost && j.cost + ' 两', odds(j.p)].filter(Boolean).join('<br>'), j.off)).join('')}</div>`, pager(pages));
    },
    act() {
      const l = L.acts(S), cols = innerWidth >= 600 ? 3 : 2, { part, pages } = cut(l, per(74, 190, cols));
      page('活动', `本月精力 ${L.energy(S)} / 2`, `<div class="cols${cols}">${part.map(a => row(`data-act="${a.id}"`, a.n, esc(a.off || a.x), a.off ? '' : a.cost ? a.cost + ' 两' : '不花钱', a.off)).join('')}</div>`, pager(pages));
    },
    kin() {
      const me = L.me(S), od = { 自己: 0, 父亲: 1, 母亲: 1, 丈夫: 2, 妻子: 2, 儿子: 3, 女儿: 3, 儿媳: 4, 女婿: 4, 孙子: 5, 孙女: 5 }, l = L.living(S).filter(p => !L.gone(p)).sort((a, b) => (od[L.call(S, a)] ?? 6) - (od[L.call(S, b)] ?? 6) || a.b - b.b), sp = L.spouse(S, me), sum = k => Math.round(l.reduce((n, p) => n + p[k], 0)), cols = innerWidth >= 600 ? 2 : 1, { part, pages } = cut(l, per(86, wide() && innerHeight < 480 ? 150 : 318, cols)), five = ['might', 'learn', 'looks', 'body', 'mood'];
      page(`${esc(S.sur)}家`, L.clan(S), `<section class="card clan"><div class="frame">${sp ? pic(sp) : ''}${pic(me)}<i>${l.length} 口</i></div><div class="sums">${five.map(k => `<span>${icon(k)}<u>全家</u>${L.STAT[k]}<b>${sum(k)}</b></span>`).join('')}<span>${A.icon('fame')}在外<b>${l.filter(p => p.out).length} 人</b></span></div></section>
        <div class="cols${cols} folks">${part.map(p => `<button class="folk" data-kin="${p.id}">${p.body < 30 ? `<s class="weak" title="健康 ${Math.round(p.body)}，耗尽就会去世">体弱 ${Math.max(1, Math.round(p.body))}</s>` : ''}<span class="orb ${p.g}">${bust(p, p.ill ? 'sad' : undefined)}<i>${L.age(S, p)}</i></span><div><b>${esc(p.n)}<small>${p.id === S.me ? '当家' : L.call(S, p)} · ${L.title(S, p)}${p.ill ? ' · 病中' : ''}${p.out ? ' · 在外' : ''}</small></b><div class="five">${five.map(k => `<span title="${L.STAT[k]}">${icon(k)}${Math.round(p[k])}</span>`).join('')}</div></div></button>`).join('')}</div>`, pager(pages));
    },
    vows() {
      const vs = L.vows ? L.vows(S) : [], fs = L.feats ? L.feats() : [], tm = L.term && L.term(S), got = fs.filter(f => f.got), cols = innerWidth >= 600 ? 2 : 1, list = fs.slice().sort((a, b) => !!b.got - !!a.got), { part, pages } = cut(list, per(58, innerHeight < 480 ? 170 : innerWidth >= 600 ? 484 : 440, cols));
      page('家族志愿', tm ? (tm.over ? '无尽经营' : `还有 ${Math.floor(tm.left / 12)} 年 ${tm.left % 12} 个月`) : '', `<div class="vows">${vs.map(v => `<div class="vow${v.done ? ' ok' : ''}"><b>${v.n}</b><small>${v.x}</small><span class="meter"><i style="width:${Math.min(100, v.now / v.max * 100)}%"></i></span><em>${v.done ? '已成' : `${num(v.now)} / ${num(v.max)}`}</em></div>`).join('')}</div><div class="duo slim"><h3 class="sub">成就 ${got.length} / ${fs.length}</h3>${L.miles ? btn('data-view="miles"', '里程碑', `${L.miles(S).reduce((n, m) => n + m.at, 0)} / ${L.miles(S).reduce((n, m) => n + m.of, 0)}`, 'go') : ''}</div><div class="cols${cols}">${part.map(f => `<div class="row still feat${f.got ? '' : ' no'}"><div><b>${f.got || !f.hide ? f.n : '？？？'}</b><small>${f.got || !f.hide ? f.x : '做到了才知道'}</small></div><em>${f.got ? '达成' : f.cat}</em></div>`).join('')}</div>`, pager(pages));
    },
    luck() { // 二回目：用福泽换继承，世道越难，福泽越厚
      const ps = L.perks(), ws = L.worlds(), have = L.luck(), n = ng.perks, used = L.perkCost(n), cols = innerWidth >= 600 ? 2 : 1, { part, pages } = cut(ps, per(68, innerHeight < 480 ? 200 : innerWidth >= 600 ? 380 : 340, cols));
      page('再续前缘', `福泽 ${have - used} / ${have}`, `<div class="left">选一个世道</div><div class="worlds">${ws.map(w => `<button data-world="${w.id}" class="${ng.world === w.id ? 'on' : ''}"${w.open ? '' : ' disabled'} aria-pressed="${ng.world === w.id}"><b>${w.n}</b><small>${w.open ? `福泽 ×${w.mult}` : `满 ${w.at} 局开`}</small></button>`).join('')}</div><p class="bag">${(ws.find(w => w.id === ng.world) || {}).x || ''}</p><div class="cols${cols}">${part.map(p => { const k = n[p.id] || 0; return row(`data-perk="${p.id}"`, `${p.n}${k ? `<i>已选 ${k}</i>` : ''}`, p.x, k >= p.max ? '已满' : `${L.perkCost({ ...n, [p.id]: k + 1 }) - used} 点`, !k && (have - used < p.cost || (p.group && ps.some(q => q.group === p.group && n[q.id]))), k ? 'hot' : ''); }).join('')}</div>`, pager(pages) + btn('data-do="ngmake"', '带着这些去投胎', '', 'main go'));
    },
    bless() {
      const l = [...Object.entries(S.bless || {}).filter(x => D.BLESS[x[0]]).map(([k, n]) => [D.BLESS[k].n, D.BLESS[k].x, '一二三四'[n - 1] + '重']), ...rules().map(n => [n, Object.values(D.RULES).find(r => r.n === n).x, '家训'])], cols = innerWidth >= 600 ? 2 : 1, { part, pages } = cut(l, per(68, 210, cols)), w = Math.max(0, (S.blessAt ?? S.m + 30) - S.m);
      page('祖荫', `共 ${l.length} 样`, `<p class="bag">祖宗的保佑与立下的家训，全家长久受用。${S.f.bonded ? '赎身之后才有祖可祭。' : `再过${w >= 12 ? `约 ${Math.round(w / 12)} 年` : ` ${w} 个月`}祭祖，可再选一样。`}</p>${l.length ? `<div class="cols${cols}">${part.map(x => `<div class="row still"><div><b>${x[0]}</b><small>${x[1]}</small></div><em>${x[2]}</em></div>`).join('')}</div>` : '<p class="none">香案还是空的。</p>'}`, pager(pages));
    },
    one() {
      const p = S.ppl[view.id]; if (!p || p.dead) { view = { n: 'kin' }; return VIEWS.kin(); } const a = L.age(S, p), c = L.call(S, p), kid = a >= 4 && a < 16 && /[儿女孙]/.test(c), tags = (p.tags || []).join('、');
      page(esc(p.n), `${c} · ${a}岁`, `<section class="card face2"><div class="pic">${pic(p)}</div><div><h3>${L.title(S, p)}</h3>${nth(p) ? `<p><b class="nth">${nth(p)}</b></p>` : ''}<p>${[p.sp && S.ppl[p.sp] && !S.ppl[p.sp].dead && p.sp !== S.me ? `配偶 ${esc(S.ppl[p.sp].n)}` : '', L.kids(S, p).length && p.id !== S.me ? `子女 ${L.kids(S, p).length} 人` : '', tags].filter(Boolean).join(' · ') || '与你同住一个屋檐下'}</p><p>与你的情分 ${Math.round(p.id === L.me(S).sp ? L.me(S).bond : p.bond)}${p.ill ? `　<b class="sick">正患${p.ill.n}</b>` : ''}</p><p>资质　${gifts(p)}</p></div></section>
        <div class="nums">${L.KEYS.map(k => `<div class="cell"><small>${L.STAT[k]}</small>${bar(p, k)}</div>`).join('')}</div>${kid ? `<div class="left">平日里让孩子</div><div class="plans">${Object.entries(L.PLAN).map(([k, n]) => `<button data-plan="${k}" class="${p.plan === k ? 'on' : ''}" aria-pressed="${p.plan === k}">${n}</button>`).join('')}</div>` : ''}
        <div class="cols2">${L.talks(S, p.id).map(t => btn(`data-talk="${t.id}"`, t.n, t.cost ? t.cost + ' 两' : '', '', t.off)).join('')}</div>`, `<div class="left">本月精力 ${L.energy(S)} / 2</div>`);
    },
    estate() {
      const b = L.budget(S), e = L.estate(S), f = v => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(1), l = L.actions(S).filter(a => HOMEG.includes(a.group)), no = S.f.bonded, buys = [...(no ? [row('data-buy="free"', '全家赎身', '买回卖身契，从此是良民', '20 两', S.money < 20, 'hot')] : []), row('data-view="cash"', '收支明细', (g => g.in[0] ? `进项大头：${esc(g.in[0].n)}，占 ${Math.round(g.in[0].v / g.sum * 100)}%` : '每笔进项、花销各占多少')(L.ledger(S)), '查看', 0, 'hot'), row('data-buy="land"', '置田十亩', `已有 ${S.land * 10} 亩，每年看收成`, e.land + ' 两', no || S.money < e.land), row('data-buy="shop"', '开一间铺', `已有 ${S.shop} 间，每间每月约进 ${(L.SHOPIN * L.mod(S, 'est')).toFixed(1)} 两`, e.shop + ' 两', no || S.money < e.shop), ...(e.house ? [row('data-buy="house"', `换${e.house.n}`, `如今住${e.names[S.house]}，住得好心情也好`, e.house.cost + ' 两', no || S.money < e.house.cost)] : []), ...(S.land + S.shop ? [row('data-buy="sell"', '变卖家产', '先卖铺，再卖田，七折', '')] : []), ...l.map(actRow)];
      const { part, pages } = cut(buys, per(68, innerWidth >= 600 ? 400 : 350, wide() ? 2 : 1));
      page('家业', [L.clan(S), klass()].filter(Boolean).join(' · '), `<section class="card"><h3>${esc(S.sur)}家 · 第${L.cn(S.gen)}代</h3><p>家声 ${Math.round(S.fame)}　存银 ${num(S.money)} 两${S.debt ? `　欠债 ${Math.round(S.debt)} 两` : ''}</p><p>每月 ${f(b.net)} 两：你 ${f(b.job)}，家人 ${f(b.others)}，田铺 ${f(b.est)}，家用 −${b.live.toFixed(1)}${b.debt ? `，利息 −${b.debt.toFixed(1)}` : ''}</p>${rules().length ? `<p>家训：${rules().join('、')}</p>` : ''}</section><div class="assets">${[['田', S.land * 10 + ' 亩', (L.ledger(S).in.find(x => x.k === 'land') || { v: 0 }).v * 12], ['铺', S.shop + ' 间', b.shop * 12], ['宅', e.names[S.house], null]].map(([n, q, v]) => `<div><b>${n}</b><span>${q}</span><em>${v === null ? '安身' : `+${v.toFixed(0)} 两/年`}</em></div>`).join('')}</div><div class="cols${wide() ? 2 : 1}">${part.join('')}</div>`, pager(pages));
    },
    me() {
      const p = L.me(S), rows = [...S.lives.map((x, i) => [`第${L.cn(i + 1)}代`, `${x.n}，${x.t}，享年${L.cn(x.a)}。${x.e}`]).reverse(), ...S.log.slice().reverse().map(l => [`${l.y} ${l.a}岁`, l.x])], { part, pages } = cut(rows, per(34, wide() ? 330 : 380)), bag = Object.keys(D.ITEMS).filter(i => p.f[i]).map(i => D.ITEMS[i]);
      page('回忆录', `${L.age(S, p)}岁`, `<div class="nums">${L.KEYS.map(k => `<div class="cell"><small>${L.STAT[k]}</small>${bar(p, k)}</div>`).join('')}</div>${bag.length ? `<p class="bag">行囊：${bag.join('、')}</p>` : ''}<ul class="log">${part.map(([k, x]) => `<li><span>${k}</span>${esc(x)}</li>`).join('')}</ul>`, pager(pages) + `<div class="links"><button class="quit" data-do="hall">结局总览</button><button class="quit" data-do="giveup">${quitting ? '再点一次，放弃这个家族' : '重新开始'}</button></div>`);
    },
  };
  const ladder = (t, r) => t.ranks.length > 7 ? (() => { const a = Math.max(0, Math.min(t.ranks.length - 6, r - 3)); return t.ranks.slice(a, a + 6).map((x, i) => [x, a + i]); })().map(([x, i]) => step(x, i, r)).join('') : t.ranks.map((x, i) => step(x, i, r)).join(''), step = (x, i, r) => `<span class="${i + 1 < r ? 'past' : i + 1 === r ? 'now' : ''}">${x.n}</span>`;

  /* ── 身后与传承 ── */
  function over() {
    const e = L.ending(S), p = L.me(S), hs = L.heirs(S), ends = store.get(ENDS) || [];
    if (!ends.includes(e.name)) store.set(ENDS, [...ends, e.name]);
    if (S.booked !== S.gen + p.id) { const b = store.get(BOOK) || {}, o = b[e.id]; b[e.id] = { n: (o ? o.n : 0) + 1, best: Math.max(o ? o.best : 0, e.score), who: o ? o.who : p.n, x: e.x }; store.set(BOOK, b); S.booked = S.gen + p.id; save(); }
    if (S.phase === 'over') return settle();
    if (view && view.n === 'heir') {
      const cols = innerWidth >= 600 ? 3 : 2, rh = Math.min(210, Math.floor((innerHeight - 200) / Math.min(3, Math.max(1, Math.ceil(hs.length / cols))))) - 8;
      return page('谁来当家', `${esc(S.sur)}家`, hs.length ? `<div class="kin" style="grid-template-columns:repeat(${cols},1fr)">${hs.map(h => `<button class="man" data-heir="${h.id}" style="height:${rh}px"><div class="pic">${pic(h)}</div><b>${esc(h.n)}</b><small>${L.call(S, h)} · ${L.age(S, h)}岁 · ${L.title(S, h)}</small></button>`).join('')}</div>` : '<p class="none">你没有留下可以当家的后人。可以从远房过继一个孩子，让灯接着亮。</p>', (hs.length ? '' : btn('data-heir="adopt"', '过继一个孩子', '至多花 40 两，家声稍减', 'go')) + btn('data-do="finish"', '到此为止，合上族谱', '', 'go'));
    }
    frame([homeStage()[0], 'snow', null, 'snow'], p.fin || L.age(S, p) >= 60 ? 'calm' : 'sad', e.name, `<p>${esc(p.n)}，${L.title(S, p)}，${p.cause === '归隐' ? '时年' : '享年'}${L.cn(L.age(S, p))}。</p><p>${esc(e.x)}</p>${e.more.slice(0, 2).map(text).join('')}<p><b>${e.grade} · ${e.score} 分</b></p>`, `<div class="two">${btn('data-do="hall"', '结局总览', '', 'go')}${btn('data-do="copy"', '复制结局', '', 'go')}</div>${btn('data-do="heir"', '家里的灯，传给谁', '', 'main go')}`);
  }

  /** 家族结算：称号、分数、人口、家产、年限、总进项，附最亮的三个人 */
  function settle() {
    const due = S.phase === 'play', rp = S.rep || (S.due === 1 && L.report ? (S.rep = L.report(S)) : null), t = L.tally(S), best = store.get('buyi.best') || {}, fresh = {}; if (S.settled === undefined) { S.was = best; S.settled = 1; store.set('buyi.best', Object.fromEntries(['score', 'gen', 'pop', 'asset', 'years', 'earn'].map(k => [k, Math.max(best[k] || 0, t[k])]))); save(); }
    for (const k of ['score', 'gen', 'pop', 'asset', 'years', 'earn']) fresh[k] = t[k] > ((S.was || {})[k] || 0) ? '<u>新</u>' : ''; const top = S.lives.slice().sort((a, b) => b.s - a.s).slice(0, 3), c = L.clan(S);
    const say = t.score >= 6000 ? '后人修史，翻到这一姓时，都会把灯拨亮一点。' : t.score >= 3500 ? '家声传遍一方。虽未到传奇之境，但提起这个姓，人人都要拱一拱手。' : t.score >= 1800 ? '这一家人不算显赫，可街坊们说起来，总是笑着的。' : '灯火不大，却也亮过。知道的人不多，记得的人都还记得。', me = L.me(S);
    app.innerHTML = `<div class="settle"><div class="scroll"><h2>${esc(S.sur)}家 · ${due ? '六十年' : `传${L.cn(t.gen)}代`}${fresh.gen}</h2><div class="scene2">${A.scene('street', 'dusk')}<div class="fam">${L.living(S).filter(p => !p.out && !L.gone(p)).slice(0, 5).map(p => pic(p, 'joy')).join('') || pic(me)}</div><div class="mark">${rp ? `<strong>${rp.grade}</strong>` : ''}<small>分数</small><b>${num(t.score)}</b>${fresh.score}<small>最佳 ${num(Math.max((S.was || {}).score || 0, t.score))}</small></div></div><p>${rp ? rp.lines.slice(0, 2).map(esc).join('<br>') : `${c}。${say}`}</p>${rp ? `<div class="marks">${rp.vows.map(v => `<span class="${v.done ? 'ok' : ''}">${v.done ? '✓' : '✗'} ${v.n}</span>`).join('')}</div>` : ''}
      <div class="facts">${[['家产', t.asset + ' 处', 'asset'], ['人口', t.pop + ' 口', 'pop'], ['历经', t.years + ' 年', 'years'], ['总进项', num(t.earn) + ' 两', 'earn']].map(([n, v, k]) => `<div><small>${n}</small><b>${v}</b>${fresh[k]}</div>`).join('')}</div><div class="medals">${(rp && rp.feats.length ? rp.feats.slice(0, 3).map(f => [f.n, '本局成就']) : top.map(x => [x.e, `${esc(x.n)} · ${x.s} 分`])).map(x => `<div><b>${x[0]}</b><small>${x[1]}</small></div>`).join('')}</div>${rp ? `<p class="luck">得福泽 ${rp.points} 点，可在二回目换取继承</p>` : ''}<div class="two">${due ? btn('data-do="endless"', '继续经营', '', 'go') : btn('data-do="hall"', '结局总览', '', 'go')}${L.perks ? btn('data-do="luck"', '二回目', '', 'main go') : btn('data-do="again"', '另起一家', '', 'main go')}</div></div></div>`;
  }

  /* ── 封面与开局 ── */
  const seen = () => { const l = store.get(ENDS) || []; return D.LIFE_ENDS.filter(e => l.includes(e.name)); };
  function cover() {
    shown = {}; app.innerHTML = `<div class="cover stage"><div class="bg">${A.scene('temple', 'day')}</div><canvas></canvas><h1>布衣行</h1><div class="seal">家族人生</div><div class="foot"><p>一张族谱，从你开始往下长。<br>日子自己往前走，难处来了，你来拿主意。</p>${btn('data-do="make"', '投胎做人', '', 'main go pulse')}<div class="links"><button class="quit" data-do="hall">结局 ${seen().length} / ${D.LIFE_ENDS.length}</button>${L.perks && (store.get('buyi.luck') || 0) > 0 ? `<button class="quit" data-do="luck">二回目 · 福泽 ${store.get('buyi.luck')}</button>` : ''}</div></div></div>`; particles($('canvas'), 'petal');
  }
  const BP = { farm: ['village', 'day'], craft: ['street', 'dusk'], trade: ['port', 'day'], poet: ['study', 'day'], army: ['fort', 'day'], servant: ['home', 'night'] }, any = a => a[Math.floor(Math.random() * a.length)];
  function make() {
    form = form || { sur: any(L.SUR), name: any(L.GIVEN.f), g: 'f', o: 'farm' }; const kid = g => A.person(A.look({ g, age: 16, key: 'p' + (g === 'f' ? 3 : 0) }, form.g === g ? 'joy' : 'calm'));
    app.innerHTML = `<div class="make"><section class="grow"><h3>来生</h3><div class="two">${['f', 'm'].map(g => `<button class="cardbtn" data-set="g:${g}" aria-pressed="${form.g === g}"><div class="pic tall">${kid(g)}</div><b>${g === 'f' ? '女孩' : '男孩'}</b></button>`).join('')}</div></section>
      <div class="name"><label for="nm">姓名</label><input id="sur" maxlength="2" autocomplete="off" aria-label="姓" value="${esc(form.sur)}"><input id="nm" maxlength="3" autocomplete="off" value="${esc(form.name)}">${btn('data-do="dice"', '换', '')}</div>
      <section><h3>生在谁家</h3><div class="three3">${Object.entries(L.BIRTH).map(([k, b]) => `<button class="cardbtn" data-set="o:${k}" aria-pressed="${form.o === k}"><div class="pic">${A.scene(...BP[k])}</div><b>${b.n}</b></button>`).join('')}</div><p class="l2">${ng && ng.perks.lot ? '上上签要按「赌一把出身」才用得上' : L.BIRTH[form.o].x}</p></section><div class="duo">${btn('data-do="bet"', '赌一把出身', (w => `更好 ${Math.round(w.up * 100)}% · 更差 ${Math.round(w.low * 100)}%`)(L.lot(ng && ng.perks, ng)), 'go')}${btn('data-do="begin"', '就投这家', '', 'main go')}</div></div>`;
  }
  const keep = () => { const a = $('#sur'), b = $('#nm'); if (a) { form.sur = a.value.trim() || form.sur; form.name = b.value.trim() || form.name; } };

  /* ── 结局总览 ── */
  function showHall() {
    particles(null); shown = {}; const got = new Set(seen().map(e => e.id)), book = store.get(BOOK) || {}, w = wide(), cols = w || innerWidth < 600 ? 2 : 3; hall = hall || { c: 0, p: 0 };
    const list = D.LIFE_ENDS.filter(e => e.c === hall.c), rows = Math.max(2, Math.min(10, Math.floor((innerHeight - (w ? 190 : innerWidth < 600 ? 372 : 430)) / 52))), n = rows * cols, pages = Math.ceil(list.length / n); hall.p = Math.max(0, Math.min(pages - 1, hall.p));
    const part = list.slice(hall.p * n, hall.p * n + n); if (!part.some(e => e.id === hall.id)) hall.id = (part.find(e => got.has(e.id)) || part[0]).id;
    const e = D.LIFE_ENDS.find(x => x.id === hall.id), b = book[e.id], ok = got.has(e.id);
    app.innerHTML = `<div class="hall"><header><h2>结局总览</h2><b>${got.size} / ${D.LIFE_ENDS.length}</b><div class="bar"><i style="width:${got.size / D.LIFE_ENDS.length * 100}%"></i></div></header><nav style="grid-template-columns:repeat(${D.CATS.length},1fr)">${D.CATS.map((t, i) => { const l = D.LIFE_ENDS.filter(x => x.c === i); return `<button data-cat="${i}" class="${i === hall.c ? 'on' : ''}" aria-pressed="${i === hall.c}">${t}<small>${l.filter(x => got.has(x.id)).length}/${l.length}</small></button>`; }).join('')}</nav>
      <div class="cells" style="grid-template-columns:repeat(${cols},1fr);grid-template-rows:repeat(${rows},1fr)">${part.map(x => `<button data-end="${x.id}" class="${got.has(x.id) ? 'got' : ''}${x.id === e.id ? ' on' : ''}">${got.has(x.id) ? x.name : '？？？'}</button>`).join('')}</div>
      <article class="page"><h3>${ok ? e.name : '尚未达成'}</h3><p>${ok ? esc(b && b.x || (typeof e.x === 'string' ? e.x : '这一段，只有亲历的人知道。')) : '线索：' + e.h + '。'}</p>${ok && b ? `<p class="small">达成 ${b.n} 次 · 最高 ${b.best} 分 · 首次：${esc(b.who)}</p>` : ''}</article><footer>${pages > 1 ? `<div class="pager">${btn('data-do="hprev"', '上一页', '', 'go', !hall.p)}<span>${hall.p + 1} / ${pages}</span>${btn('data-do="hmore"', '下一页', '', 'go', hall.p >= pages - 1)}</div>` : ''}${btn('data-do="hback"', '返回', '', 'main go')}</footer></div>`;
  }

  /* ── 操作 ── */
  const done = c => { if (!c && !S.ev) return; card = c || null; render(); }; // 有的行动不给结果卡，直接引出一件事
  let ring = 0;
  function month() { // 事件来了：先在族谱上亮一下当事人，再弹出来
    if (ring) return; const l = S.ev ? [] : L.step(S) || []; feed = [...feed, ...l].slice(-3); paid = true; if (!S.ev || calm || !$('.home')) return render();
    home(); save(); const c = S.ev.c || {}; for (const id of [S.ev.who || S.me, c.id]) { const n = id && $(`.node[data-id="${id}"]`); if (n) n.classList.add('hit'); } ring = setTimeout(() => { ring = 0; if (S && S.ev) render(); }, 750);
  }
  let ng = null;
  const DO = {
    endless() { S.due = 0; save(); app.innerHTML = ''; render(); }, luck() { const w = L.worlds().filter(x => x.open); ng = { perks: {}, world: (w[1] || w[0]).id, from: S && S.lives ? { sur: S.sur } : null }; view = { n: 'luck' }; if (!$('.stage') && !$('.home')) app.innerHTML = '<div class="home"></div>'; VIEWS.luck(); }, ngmake() { S = null; view = null; form = null; make(); },
    next() { card = null; render(); }, play() { clock.on = !clock.on; home(); beat(); }, speed() { clock.sp = clock.sp % 3 + 1; home(); beat(); }, back() { quitting = false; if (view && view.n === 'luck') { view = null; app.innerHTML = ''; return render(); } view = view && view.n === 'one' && !view.home ? { n: 'kin', p: view.back } : view && ['jobs', 'road'].includes(view.n) ? { n: 'job' } : view && view.n === 'miles' ? { n: 'vows' } : view && view.n === 'cash' && view.from ? { n: 'estate' } : null; $('.view')?.remove(); render(); }, prev() { view.p--; VIEWS[view.n](); }, more() { view.p++; VIEWS[view.n](); },
    rise() { done(L.rise(S)); }, jobs() { view = { n: 'jobs' }; VIEWS.jobs(); }, quit() { done(L.quit(S)); }, make, bet() { DO.begin(1); }, begin(bet) { keep(); const o = { ...form, bet: bet === 1, seed: Math.floor(Math.random() * 2 ** 31) }; S = ng && L.createNG ? L.createNG(o, ng) : L.create(o); if (!S) { DO.luck(); return; } ng = null; const up = L.GOOD[S.o], low = L.LOW[S.o]; feed = [...(up ? [`手气真好，投到了${up.n}！家大业大，往后开销也大。`] : low ? [`手气不好，投到了${low.n}。好在邻里帮衬，头几年花销省四成，孩子们资质也更好。`] : o.bet ? [`不好不坏，投到了${L.born(S.o).n}家。`] : []), `你睁开眼，成了${form.sur}家十六岁的孩子，叫${form.sur}${form.name}。`, L.born(S.o).x]; card = null; view = null; cam = null; clock.on = true; app.innerHTML = ''; render(); beat(); },
    dice() { keep(); form.sur = any(L.SUR); form.name = any(L.GIVEN[form.g]); make(); }, hall() { hall = null; showHall(); }, hprev() { hall.p--; showHall(); }, hmore() { hall.p++; showHall(); }, hback() { hall = null; app.innerHTML = ''; render(); },
    heir() { view = { n: 'heir' }; over(); }, me() { view = { n: 'me' }; VIEWS.me(); }, finish() { L.over(S); view = null; $('.view')?.remove(); render(); }, again() { store.del(SAVE); S = card = view = null; feed = []; form = null; ng = null; cover(); }, giveup() { if (quitting) { quitting = false; DO.again(); } else { quitting = true; VIEWS.me(); } },
    async copy(b) { const e = L.ending(S), p = L.me(S), t = `《布衣行》${p.n}，${L.title(S, p)}，${L.cn(L.age(S, p))}岁。\n结局「${e.name}」：${e.x}\n${e.grade} · ${e.score} 分`; try { await navigator.clipboard.writeText(t); } catch { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); } b.querySelector('span').textContent = '已复制'; },
  };
  app.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b || b.disabled || (drag && b.closest('.tree'))) return; const d = b.dataset;
    if (d.do) DO[d.do](b); else if (d.opt) done(L.choose(S, +d.opt)); else if (d.view) { view = { n: d.view, from: view && view.n }; VIEWS[d.view](); }
    else if (d.job) done(L.seekJob(S, d.job)); else if (d.act) done(L.doAct(S, d.act)); else if (d.go) done(L.doAction(S, d.go)); else if (d.buy) done(L.buy(S, d.buy)); else if (d.kin) { view = { n: 'one', id: d.kin, back: view && view.p, home: !!d.tree }; VIEWS.one(); } else if (d.talk) done(L.doTalk(S, view.id, d.talk)); else if (d.plan) { S.ppl[view.id].plan = d.plan; save(); VIEWS.one(); }
    else if (d.road) { view = { n: 'road', job: view.job + +d.road }; VIEWS.road(); } else if (d.world) { ng.world = d.world; VIEWS.luck(); } else if (d.perk) { const p = L.perks().find(x => x.id === d.perk), k = ng.perks[p.id] || 0, up = { ...ng.perks, [p.id]: k + 1 }; if (k < p.max && L.perkCost(up) <= L.luck()) ng.perks = up; else delete ng.perks[p.id]; VIEWS.luck(); }
    else if (d.heir) { if (L.inherit(S, d.heir)) { view = null; const p = L.me(S); feed = [`你是${p.n}，${L.cn(L.age(S, p))}岁。从今天起，这个家由你来当。`]; $('.view')?.remove(); render(); } }
    else if (d.set) { keep(); const [k, v] = d.set.split(':'); if (k === 'g' && v !== form.g && L.GIVEN[form.g].includes(form.name)) form.name = any(L.GIVEN[v]); form[k] = v; make(); } else if (d.cat) { hall = { c: +d.cat, p: 0 }; showHall(); } else if (d.end) { hall.id = d.end; showHall(); }
  });
  document.addEventListener('keydown', ev => { if (ev.target.closest('input,button') || ev.ctrlKey || ev.metaKey || ev.altKey) return; const b = /^[1-9]$/.test(ev.key) ? app.querySelectorAll('[data-opt]')[ev.key - 1] : ev.key === 'Enter' || ev.key === ' ' ? $('[data-do=next],[data-do=make],.home [data-do=play]') : ev.key === 'Escape' ? $('[data-do=back],[data-do=hback]') : null; if (b && !b.disabled) { ev.preventDefault(); b.click(); } });
  addEventListener('resize', () => { if ($('.hall')) showHall(); else if ($('.view') && view) view.n === 'heir' ? over() : VIEWS[view.n](); else if ($('.home')) { shown.tree = null; home(); } else fit(); });
  window.Buyi = { month }; // 测试用：不等时钟，直接过一月
  beat();
  const old = store.get(SAVE); if (old && old.S && old.S.v === 2) { S = old.S; card = old.card; feed = old.feed || []; if (S.ev && !L.EVS[S.ev.id]) S.ev = null; S.q = (S.q || []).filter(x => L.EVS[x.id]); /* 旧存档里已删掉的事件 */ if (L.migrate) L.migrate(S); if (L.fixRank) L.fixRank(S); }
  render();
})();
