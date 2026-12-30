(function () {
  const { DATA: D, Game: G, Art: A } = window, app = document.getElementById('app'), sheet = document.getElementById('sheet');
  const SAVE = 'buyi.save', ENDS = 'buyi.ends', BOOK = 'buyi.book';
  const NAMES = { m: ['陈石', '林舟', '许安', '周野', '沈禾', '江满仓', '陆平', '赵小川'], f: ['苏禾', '林舟', '许青', '周小满', '叶知秋', '江杏', '陆春生', '赵阿宁'] };
  const NPCNAME = { shen: '沈砚', shen2: '沈砚', aman: '阿蛮', aman2: '阿蛮', gu: '顾三娘', wife: '周砚秋', husband: '周砚秋', kid: '小满', man: '小满', prince: '七皇子', traveler: '程远', fox: '阿九', cat: '橘猫', swordsman: '剑客', foreigner: '胡商', taoist: '道士', emperor: '皇帝' };
  const ACTSTAGE = { work: ['port', 'dusk', null, 'leaf'], study: ['study', 'night'], social: ['street', 'dusk'], rest: ['home', 'night'] };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // 无痕模式下存储可能不可用，游戏照常能玩
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }, del(k) { try { localStorage.removeItem(k); } catch {} } };
  const $ = q => app.querySelector(q);
  let s = null, card = null, shown = {}; // card：刚发生的事；shown：舞台上已画的内容，避免重复绘制

  const odds = p => p >= .8 ? '十拿九稳' : p >= .62 ? '把握较大' : p >= .42 ? '五五之数' : p >= .25 ? '希望不大' : '凶多吉少';
  const chips = d => { const h = Object.entries(d || {}).filter(([, v]) => v).map(([k, v]) => `<span class="chip${(v < 0) !== (k === 'doubt') ? ' bad' : ''}">${A.icon(k)}${D.STATS[k] || '恩情'} ${v > 0 ? '+' : '−'}${Math.abs(v)}</span>`).join(''); return h && `<div class="chips">${h}</div>`; };
  const stageOf = id => G.find(id)?.stage || A.STAGE[id];
  const save = () => store.set(SAVE, { s, card });
  const btn = (attr, text, tip, cls = '', off) => `<button class="btn ${cls}" ${attr}${off ? ' disabled' : ''}><span>${text}</span>${tip ? `<small>${tip}</small>` : ''}</button>`;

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

  /* ── 舞台 ── */
  function shell() {
    if ($('.stage')) return;
    shown = {};
    app.innerHTML = '<div class="stage"><div class="bg"></div><div class="cast"></div><canvas></canvas><header class="hud"></header></div><section class="panel"></section>';
  }
  function setStage([place, mood, npc, bits, cloth], face) {
    const love = npc === 'spouse' || npc === 'bride';
    if (npc === 'bride') npc = s.g === 'f' ? 'bride_m' : 'bride_f';
    if (npc === 'spouse') { npc = s.g === 'f' ? 'husband' : 'wife'; if (A.NPC[npc + '_' + s.f.sp]) npc += '_' + s.f.sp; }
    cloth = cloth || (s.f.mourn ? 'white' : '');
    const bgKey = place + mood, castKey = [npc, cloth, s.f.sp, face, s.track, s.rank, s.age >= 30, s.age >= 38, s.age >= 42].join();
    if (shown.bg !== bgKey) {
      const bg = $('.bg'), old = bg.lastElementChild;
      while (bg.children.length > 1) bg.firstElementChild.remove();
      bg.insertAdjacentHTML('beforeend', A.scene(place, mood));
      if (old) setTimeout(() => old.remove(), 700);
      shown.bg = bgKey;
    }
    if (shown.cast !== castKey) {
      const me = A.person(A.dress(A.hero(s, face), cloth)), name = love ? G.mate(s) : NPCNAME[npc];
      $('.cast').innerHTML = npc ? `<div class="me">${me}</div><div class="npc">${A.person(A.NPC[npc])}${name ? `<span class="tag">${name}</span>` : ''}</div>` : `<div class="solo">${me}</div>`;
      shown.cast = castKey;
    }
    const bk = bits || ''; if (shown.bits !== bk || !fx) { particles($('.stage canvas'), bits); shown.bits = bk; }
    const bar = ['body', 'learn', 'social', 'fame', 'skill', 'doubt'].map(k => `<div class="stat${(k === 'body' ? s.body < 25 : k === 'doubt' && s.doubt >= 45) ? ' warn' : ''}" style="--v:${s[k]}%" title="${D.STATS[k]}">${A.icon(k)}<i>${D.STATS[k]}</i><b>${s[k]}</b></div>`).join('');
    $('.hud').innerHTML = `<div class="who"><div class="face">${A.person(A.hero(s))}</div><div class="id"><b>${esc(s.name)}</b><em>${G.title(s)}</em><span>${G.yearName(s)} · ${s.age} 岁</span></div>
      <div class="coin" title="银两">${A.icon('money')}${s.money}</div><button class="life" data-do="log">生平</button></div><div class="stats">${bar}</div>`;
  }
  function frame(stage, face, title, body, acts) {
    shell(); setStage(stage, face);
    $('.panel').innerHTML = `<h2 class="plaque">${title}</h2><div class="page story" aria-live="polite">${body}</div><div class="acts">${acts}</div>`;
    fit();
  }
  // 一屏放完：文字放不下时逐级缩小字号，最小 14px
  function fit() {
    const p = $('.panel'), g = $('.page'); if (!p || !g) return;
    for (let f = parseFloat(getComputedStyle(p).getPropertyValue('--fmax')) || 17; f >= 14; f -= .5) { p.style.setProperty('--fs', f + 'px'); if (g.scrollHeight <= g.clientHeight + 1) break; }
  }
  addEventListener('resize', () => hall && $('.hall') ? showHall() : fit());
  const text = x => `<p>${esc(x)}</p>`;
  const yearHtml = c => c.year ? c.year.lines.map(l => `<p class="small">${l}</p>`).join('') + chips(c.year.d) : '';
  const cardFace = c => { const d = c.d || {}, v = (d.body || 0) + (d.fame || 0) + (d.social || 0) + (d.learn || 0) + (d.skill || 0) - (d.doubt || 0) * .6; return s.dead || v < -3 ? 'sad' : v > 7 ? 'joy' : 'calm'; };

  function fete(c) {
    shell(); setStage(A.homeOf(s), 'joy');
    $('.fete')?.remove();
    app.insertAdjacentHTML('beforeend', `<div class="fete" role="dialog" aria-label="${c.title}"><div class="rays"></div><div class="ring">${A.person(A.hero(s, 'joy'))}</div><canvas></canvas><h2>${c.title}</h2><p>${esc(c.x)}</p>${chips(c.d)}${btn('data-do="next"', '继续前行', '', 'main go')}</div>`);
    particles($('.fete canvas'), 'gold');
  }

  function render() {
    if (!s) return cover();
    save();
    if ($('.fete')) { $('.fete').remove(); particles(null); }
    const home = A.homeOf(s), at = card && card.stage || home;
    if (s.phase === 'yearend') { card = { ...(card || {}), stage: at, year: G.endYear(s) }; return render(); }
    if (s.phase === 'end' && !card) return end();
    if (card && card.year) return frame(at, cardFace(card), card.title || '岁末', (card.x ? text(card.x) : '') + chips(card.d) + yearHtml(card), btn('data-do="next"', s.phase === 'end' ? '回望这一生' : `进入${G.yearName(s)}`, '', 'main go'));
    if (card && card.rise) return fete(card);
    if (s.phase === 'event') {
      if (card) return frame(at, cardFace(card), card.title, text(card.x) + chips(card.d), btn('data-do="next"', '继续', '', 'main go'));
      const e = G.drawEvent(s); save();
      return frame(stageOf(e.id) || home, 'calm', e.title, text(e.text), e.opts.map(o => btn(`data-opt="${o.i}"`, o.t, [o.cost && `花 ${o.cost} 两`, o.off ? '银两不够' : o.p !== null && odds(o.p)].filter(Boolean).join(' · '), '', o.off)).join(''));
    }
    const first = s.turn === 0 && s.slots === 2;
    const list = G.actions(s), main = list.filter(a => a.main), tools = list.filter(a => !a.main);
    let acts = main.map(a => btn(`data-act="${a.id}"`, a.n, a.off || a.x + (a.p ? ' · ' + odds(a.p) : ''), a.off ? '' : 'main pulse', a.off)).join('');
    if (G.canPickTrack(s)) acts += btn('data-do="tracks"', s.track ? '改行' : '择业', s.track ? '本业会荒废一些' : '选一条往上走的路', s.track ? '' : 'main');
    const sub = { work: '挣银两', train: '长本业', study: '长学识', social: '长人情', rest: s.f.married ? '添恩情' : '养体魄' };
    acts += `<div class="left">今年还能做 ${s.slots} 件事</div><div class="tools">${tools.map(a => `<button class="tool" data-act="${a.id}"><span>${A.icon(a.id)}</span>${a.n.slice(0, 2)}<small>${sub[a.id]}</small></button>`).join('')}</div>`;
    frame(at, card ? cardFace(card) : 'calm', card ? card.title : first ? '醒来' : '新的一年', card ? text(card.x) + chips(card.d) : text(first ? G.opening(s) : hint()), acts);
  }

  function hint() {
    if (s.f.mourn) return `你在守制，还有 ${s.f.mourn} 年。白衣素食，不得升迁，正好静下心来。`;
    if (s.f.married && s.bond < 30 && s.f.sp !== 'lu') return `${G.mate(s)}近来不怎么同你说话了。再不回家看看，怕是要散。`;
    if (s.body < 25) return '你的身子很虚，再不将养，怕是撑不过今年。';
    if (s.doubt >= 45) return '街坊看你的眼神不太对。有人在背后议论你的来历，该收敛些了。';
    if (s.f.bonded) return '卖身契还在主家手里。攒够二十两，才算是自己的人。';
    if (s.f.noreg) return '没有户帖，进不了学，也做不成正经营生。先攒八两银子入籍。';
    if (!s.track) return '你已是自由身。这世上有几条路可以往上走，总得选一条。';
    const r = G.nextRank(s);
    return r ? `你如今是${G.title(s)}。再往上一步，是${r.n}。` : `你已位至${G.title(s)}，前面没有路了，只有身后事。`;
  }

  /* ── 封面与开局 ── */
  let form = null;
  function cover() {
    app.innerHTML = `<div class="cover stage"><div class="bg">${A.scene('temple', 'day')}</div><canvas></canvas><h1>布衣行</h1><div class="seal">大晟朝</div>
      <div class="foot"><p>一觉醒来，你成了大晟朝最底层的人。<br>没有系统，没有金手指，只有三十年。</p>${btn('data-do="make"', '踏入大晟', '', 'main go pulse')}<button class="quit" data-do="hall">结局总览 ${seenEnds().length} / ${D.ENDINGS.length}</button></div></div>`;
    particles($('canvas'), 'petal');
  }
  const PLACE = { farm: ['village', 'day'], craft: ['street', 'dusk'], refugee: ['temple', 'snow'], servant: ['home', 'night'] }, TAL = { med: 'body', math: 'money', poem: 'study', talk: 'social' };
  function make() {
    particles(null);
    form = form || { g: 'f', o: 'farm', talent: 'med', name: NAMES.f[0] };
    const ends = seenEnds(), cur = (list, k) => list.find(o => o.id === form[k]);
    const opt = (key, o, pic) => `<button class="cardbtn" data-set="${key}:${o.id}" aria-pressed="${form[key] === o.id}">${pic}<b>${o.n}</b></button>`;
    const who = g => `<div class="pic tall">${A.person(A.hero({ g, track: null, rank: 0, age: 16 }, form.g === g ? 'joy' : 'calm'))}</div>`;
    const G2 = [{ id: 'f', n: '女子', x: '可走经商、行医、入宫三条路。' }, { id: 'm', n: '男子', x: '可走科举、从军、经商、行医四条路。' }];
    app.innerHTML = `<div class="make"><section class="grow"><h3>身份</h3><div class="two">${G2.map(o => opt('g', o, who(o.id))).join('')}</div><p>${cur(G2, 'g').x}</p></section>
      <div class="name"><label for="nm">姓名</label><input id="nm" maxlength="6" autocomplete="off" value="${esc(form.name)}">${btn('data-do="dice"', '换一个', '')}</div>
      <section><h3>出身</h3><div class="four">${D.ORIGINS.map(o => opt('o', o, `<div class="pic">${A.scene(...PLACE[o.id])}</div>`)).join('')}</div><p class="l2">${cur(D.ORIGINS, 'o').x}</p></section>
      <section><h3>带来的本事</h3><div class="four">${D.TALENTS.map(o => opt('talent', o, A.icon(TAL[o.id]))).join('')}</div><p class="l2">${cur(D.TALENTS, 'talent').x}</p></section>
      ${btn('data-do="begin"', '开始这一生', ends.length ? `已见 ${ends.length} 种结局` : '', 'main' + (ends.length ? '' : ' go'))}</div>`;
  }

  function end() {
    const e = G.ending(s), ends = store.get(ENDS) || [];
    if (!ends.includes(e.name)) store.set(ENDS, [...ends, e.name]);
    // 每局只记一次，刷新结局页不重复计数
    if (!s.booked) { const b = store.get(BOOK) || {}, o = b[e.id]; b[e.id] = { n: (o ? o.n : 0) + 1, best: Math.max(o ? o.best : 0, e.score), who: o ? o.who : s.name, x: e.x }; store.set(BOOK, b); s.booked = 1; save(); }
    const st = A.homeOf(s);
    frame([st[0], s.dead ? 'snow' : 'dusk', null, s.dead ? 'snow' : 'gold'], s.dead ? 'sad' : 'joy', e.name,
      `<p>${esc(s.name)}，${D.ORIGINS.find(o => o.id === s.o).n}出身，终为${G.title(s)}，${s.dead ? `卒年${G.cn(s.age)}` : `时年${G.cn(s.age)}`}。</p><p>${e.x}</p>${e.more.slice(0, 3).map(m => `<p>${m}</p>`).join('')}<p><b>${e.grade} · ${e.score} 分</b></p>`,
      `<div class="three">${btn('data-do="log"', '生平', '', 'go')}${btn('data-do="hall"', '结局总览', '', 'go')}${btn('data-do="copy"', '复制', '', 'go')}</div>${btn('data-do="again"', '再活一次', '', 'main go')}`);
  }

  function openSheet(html) { sheet.innerHTML = `<div class="sheet">${html}${btn('data-do="close"', '关闭', '', 'go')}</div>`; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; }
  let page = 0;
  function showLog() { page = 0; drawLog(); }
  function drawLog() {
    const t = s.track && D.TRACKS[s.track], over = s.phase === 'end', more = over ? G.ending(s).more.slice(3) : [];
    const bag = Object.keys(D.ITEMS).filter(i => s.f[i]).map(i => D.ITEMS[i]);
    const kids = [s.f.child && '一女', s.f.son && !s.f.sonlost && '一子'].filter(Boolean).join('、'), home = [G.sp(s) && `${s.g === 'f' ? '夫' : '妻'} ${G.mate(s)}，恩情 ${s.bond ?? 50}。${G.sp(s).x}`, kids].filter(Boolean);
    const rows = [...home.map(x => ['家室', x]), ...(bag.length ? [['行囊', bag.join('、')]] : []), ...more.map(m => ['后来', m]), ...s.log.slice().reverse().map(l => [`${l.y} ${l.a}岁`, l.x])];
    const per = Math.min(14, Math.max(2, Math.floor((innerHeight * .92 - (innerWidth >= 600 ? 272 : 300)) / 34))), pages = Math.ceil(rows.length / per);
    page = Math.max(0, Math.min(pages - 1, page));
    openSheet(`<h2>${esc(s.name)}的生平</h2>${t ? `<div class="ladder">${t.ranks.map((r, i) => `<span class="${i + 1 < s.rank ? 'past' : i + 1 === s.rank ? 'now' : ''}">${r.n}</span>`).join('')}</div>` : ''}
      <div class="ladder nums">${Object.keys(D.STATS).map(k => `<span>${A.icon(k)}${D.STATS[k]} ${s[k]}</span>`).join('')}</div>
      <ul class="log" style="height:${per * 34}px">${rows.slice(page * per, page * per + per).map(([k, x]) => `<li${k.length === 2 ? ' class="after"' : ''}><span>${k}</span>${esc(x)}</li>`).join('')}</ul>
      <div class="pager">${btn('data-do="prev"', '上一页', '', 'go', page === 0)}<span>${page + 1} / ${pages}</span>${btn('data-do="more"', '下一页', '', 'go', page >= pages - 1)}</div>
      ${over ? '' : '<div class="links"><button class="quit" data-do="hall">结局总览</button><button class="quit" data-do="quit">放弃这一生</button></div>'}`);
  }
  function showTracks() {
    openSheet(`<h2>选一条路</h2>${G.tracks(s).map(t => `<button class="road" data-track="${t.id}"${t.off ? ' disabled' : ''}><div class="pic">${A.person(A.hero({ ...s, track: t.id, rank: 3 }))}</div><div><b>${t.n} · 从${t.first}做起</b><small>${t.x}</small><small>${t.off || `${t.cost ? `花 ${t.cost} 两 · ` : ''}${odds(t.p)}`}</small></div></button>`).join('')}`);
  }

  // 结局总览：旧存档只记了名字；已取消的名字不计
  const seenEnds = () => { const l = store.get(ENDS) || []; return D.ENDINGS.filter(e => l.includes(e.name)); };
  let hall = null; // { c 分类, p 页, id 选中 }
  function showHall() {
    sheet.close(); $('.fete')?.remove(); particles(null);
    const got = new Set(seenEnds().map(e => e.id)), book = store.get(BOOK) || {}, wide = innerWidth >= 600 && innerWidth / innerHeight >= 1.1, cols = wide || innerWidth < 600 ? 2 : 3;
    hall = hall || { c: 0, p: 0 };
    const list = D.ENDINGS.filter(e => e.c === hall.c), rows = Math.max(2, Math.min(10, Math.floor((innerHeight - (wide ? 190 : innerWidth < 600 ? 372 : 430)) / 52))), per = rows * cols, pages = Math.ceil(list.length / per);
    hall.p = Math.max(0, Math.min(pages - 1, hall.p));
    const part = list.slice(hall.p * per, hall.p * per + per); if (!part.some(e => e.id === hall.id)) hall.id = (part.find(e => got.has(e.id)) || part[0]).id;
    const e = D.ENDINGS.find(x => x.id === hall.id), b = book[e.id], ok = got.has(e.id), pct = Math.round(got.size / D.ENDINGS.length * 100);
    app.innerHTML = `<div class="hall"><header><h2>结局总览</h2><b>${got.size} / ${D.ENDINGS.length}</b><div class="bar"><i style="width:${pct}%"></i></div></header>
      <nav>${D.CATS.map((n, i) => { const l = D.ENDINGS.filter(x => x.c === i); return `<button data-cat="${i}" class="${i === hall.c ? 'on' : ''}" aria-pressed="${i === hall.c}">${n}<small>${l.filter(x => got.has(x.id)).length}/${l.length}</small></button>`; }).join('')}</nav>
      <div class="cells" style="grid-template-columns:repeat(${cols},1fr);grid-template-rows:repeat(${rows},1fr)">${part.map(x => `<button data-end="${x.id}" class="${got.has(x.id) ? 'got' : ''}${x.id === e.id ? ' on' : ''}">${got.has(x.id) ? x.name : '？？？'}</button>`).join('')}</div>
      <article class="page"><h3>${ok ? e.name : '尚未达成'}</h3><p>${ok ? esc(b && b.x || (typeof e.x === 'function' ? e.x({ g: 'f', f: {} }) : e.x)) : '线索：' + e.h + '。'}</p>${ok && b ? `<p class="small">达成 ${b.n} 次 · 最高 ${b.best} 分 · 首次：${esc(b.who)}</p>` : ''}</article>
      <footer>${pages > 1 ? `<div class="pager">${btn('data-do="hprev"', '上一页', '', 'go', !hall.p)}<span>${hall.p + 1} / ${pages}</span>${btn('data-do="hmore"', '下一页', '', 'go', hall.p >= pages - 1)}</div>` : ''}${btn('data-do="hback"', '返回', '', 'main go')}</footer></div>`;
  }

  const doing = {
    hall() { hall = null; showHall(); }, hprev() { hall.p--; showHall(); }, hmore() { hall.p++; showHall(); }, hback() { hall = null; render(); },
    log: showLog, tracks: showTracks, make, close: () => sheet.close(),
    next() { card = null; render(); }, prev() { page--; drawLog(); }, more() { page++; drawLog(); },
    dice() { const a = NAMES[form.g].filter(n => n !== form.name); form.name = a[Math.floor(Math.random() * a.length)]; $('#nm').value = form.name; },
    begin() { form.name = form.name.trim() || NAMES[form.g][0]; s = G.create({ ...form, seed: Math.floor(Math.random() * 2 ** 31) }); card = null; render(); },
    quit(b) { if (b.dataset.sure) { sheet.close(); doing.again(); } else { b.dataset.sure = 1; b.textContent = '再点一次确认放弃'; } },
    again() { s = card = null; store.del(SAVE); make(); },
    async copy(b) {
      const e = G.ending(s), t = `《布衣行》${s.name}：${D.ORIGINS.find(o => o.id === s.o).n}出身，终为${G.title(s)}。结局「${e.name}」，${e.grade}，${e.score} 分。`;
      let ok = false;
      try { await navigator.clipboard.writeText(t); ok = true; } catch { // http 或本地文件打开时的退路
        const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); ok = document.execCommand('copy'); a.remove();
      }
      b.textContent = ok ? '已复制' : '复制失败';
    },
  };
  const go = (r, stage) => { if (r) { card = { ...r, stage }; render(); } };
  document.addEventListener('click', ev => {
    if (ev.target === sheet) return sheet.close();
    const b = ev.target.closest('button'); if (!b || b.disabled) return;
    const d = b.dataset;
    if (d.do) doing[d.do](b);
    else if (d.set) { const [k, v] = d.set.split(':'); if (k === 'g' && v !== form.g && NAMES[form.g].includes(form.name)) form.name = NAMES[v][0]; form[k] = v; make(); }
    else if (d.act) go(G.act(s, d.act), d.act === 'rest' && s.f.married ? ['home', 'night', 'spouse'] : ACTSTAGE[d.act]);
    else if (d.cat) { hall = { c: +d.cat, p: 0 }; showHall(); }
    else if (d.end) { hall.id = d.end; showHall(); }
    else if (d.track) { const r = G.act(s, 'track', d.track); if (r) { sheet.close(); go(r); } }
    else if (d.opt) { const st = stageOf(s.ev); go(G.choose(s, +d.opt), st); }
  });
  document.addEventListener('input', ev => { if (ev.target.id === 'nm') form.name = ev.target.value; });

  // 电脑键盘：数字键选第几项，回车或空格继续
  document.addEventListener('keydown', ev => {
    if (sheet.open || ev.target.closest('input,button') || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const b = /^[1-9]$/.test(ev.key) ? app.querySelectorAll('[data-opt],[data-act],[data-do=tracks]')[ev.key - 1] : ev.key === 'Enter' || ev.key === ' ' ? $('[data-do=next],[data-do=make]') : null;
    if (b && !b.disabled) { ev.preventDefault(); b.click(); }
  });

  const old = store.get(SAVE);
  if (old && old.s && old.s.v === 1) { s = old.s; card = old.card; }
  render();
})();
