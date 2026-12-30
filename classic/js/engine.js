/* 规则引擎：不碰页面，可在 Node 里直接跑（见 test/sim.js）。 */
(function (root) {
  const D = root.DATA;
  const val = (v, s) => typeof v === 'function' ? v(s) : v;
  const round = Math.round;

  function rnd(s) { // 随机状态存在存档里，刷新页面不能重抽结果
    s.seed = (s.seed + 0x6D2B79F5) | 0;
    let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const between = (s, a, b) => a + Math.floor(rnd(s) * (b - a + 1));

  function apply(s, d = {}) {
    const out = {};
    if (!Number.isFinite(s.bond)) s.bond = s.f.married ? (s.f.love ? 65 : 45) : 0; // 旧存档没有恩情
    for (const key in d) {
      if (key === 'bond' && !s.f.married) continue;
      const before = s[key];
      let n = round(val(d[key], s));
      // 越高越难涨，免得后期全满
      if (n > 0 && ['learn', 'social', 'fame', 'skill'].includes(key) && before > 40) n = Math.max(1, round(n * (before > 75 ? 0.35 : before > 55 ? 0.5 : 0.75)));
      if (n > 0 && key === 'doubt') n = round(n * 1.7);
      s[key] = key === 'money' ? before + n : Math.max(0, Math.min(100, before + n));
      if (s[key] !== before) out[key] = s[key] - before;
    }
    s.f.love = s.f.married && s.bond >= 60 ? 1 : 0;
    return out;
  }
  const sp = s => s.f.married ? D.SP[s.f.sp || 'yan'] : null, mate = s => D.SP[s.f.sp || 'yan'][s.g === 'f' ? 'm' : 'f'];
  const merge = (a, b) => { for (const x in b) a[x] = (a[x] || 0) + b[x]; return a; };

  function create({ g, name, o, talent, seed }) {
    const s = { v: 1, g, name, o, talent, seed: seed | 0, turn: 0, age: D.START_AGE, body: 50, learn: 0, social: 0, fame: 0, skill: 0, doubt: 0, money: 0, bond: 0,
      track: null, rank: 0, since: 0, f: {}, seen: {}, last: [], log: [], phase: 'plan', slots: 2, tried: false };
    const org = D.ORIGINS.find(x => x.id === o);
    Object.assign(s, org.d); Object.assign(s.f, org.f || {});
    apply(s, D.TALENTS.find(x => x.id === talent).d);
    note(s, `穿越至大晟，成为一名${org.n}。`);
    return s;
  }
  const org = s => D.ORIGINS.find(x => x.id === s.o);
  const opening = s => org(s).open(s);
  const reign = s => s.turn < 17 ? ['承平', 12 + s.turn] : ['景和', s.turn - 16];
  const CN = '零一二三四五六七八九十';
  const cn = n => n <= 10 ? CN[n] : n < 20 ? '十' + CN[n - 10] : CN[Math.floor(n / 10)] + '十' + (n % 10 ? CN[n % 10] : '');
  const yearName = s => { const [r, n] = reign(s); return r + (n === 1 ? '元' : cn(n)) + '年'; };
  function note(s, x) { s.log.push({ y: yearName(s), a: s.age, x }); }

  function title(s) {
    if (s.f.bonded) return '奴仆';
    if (s.f.noreg) return '流民';
    if (s.track) return rankOf(s).n;
    return { farm: '佃户', craft: '学徒' }[s.o] || '平民';
  }
  const rankOf = s => s.track ? D.TRACKS[s.track].ranks[s.rank - 1] : null;
  const nextRank = s => s.track ? D.TRACKS[s.track].ranks[s.rank] || null : null;

  function lacks(s, r) {
    const need = { ...r.need };
    need.money = Math.max(need.money || 0, r.cost);
    return Object.keys(need).filter(x => s[x] < need[x]).map(x => ({ key: x, need: need[x], has: s[x] }));
  }
  function chance(s, r) {
    const keys = Object.keys(r.need).filter(x => x !== 'money');
    const spare = keys.length ? keys.reduce((a, x) => a + s[x] - r.need[x], 0) / keys.length : 15;
    return Math.max(0.2, Math.min(0.92, 0.6 - s.rank * 0.07 + spare / 45 + (s.talent === 'talk' ? 0.05 : 0) + (s.f.married && s.f.sp === 'gao' ? 0.08 : 0)));
  }

  /** 资历：现职第几阶，就要任满几年（最多四年）才能再进 */
  const tenure = s => Math.max(0, Math.min(4, s.rank) - (s.turn - s.since));

  /** 本季可做的事 */
  function actions(s) {
    const a = [
      { id: 'work', n: '做工谋生', x: '挣钱，耗些体力' },
      { id: 'study', n: '读书习字', x: '长学识' },
      { id: 'social', n: '走动人情', x: '花点钱，长人情' },
      s.f.married ? { id: 'rest', n: '居家相守', x: '养身体，消疑心，添恩情' } : { id: 'rest', n: '将养藏拙', x: '养身体，消疑心' },
    ];
    if (s.track) a.splice(1, 0, { id: 'train', n: '钻研本业', x: `精进${D.TRACKS[s.track].n}` });
    if (s.f.bonded) a.unshift({ id: 'redeem', n: '赎身', x: '二十两，换回卖身契', cost: 20, main: 1, off: s.money < 20 && `还差 ${20 - s.money} 两` });
    if (s.f.noreg) a.unshift({ id: 'register', n: '入籍', x: '八两，买一张户帖', cost: 8, main: 1, off: s.money < 8 && `还差 ${8 - s.money} 两` });
    const r = nextRank(s);
    if (r) {
      const l = lacks(s, r);
      a.unshift({ id: 'rise', n: `谋「${r.n}」`, main: 1, p: chance(s, r), x: r.cost ? `花费 ${r.cost} 两` : '不花钱',
        off: s.f.mourn ? `守制期间不得升迁，还有 ${s.f.mourn} 年` : l.length || tenure(s) ? '还差 ' + [...l.map(i => `${D.STATS[i.key]} ${i.need - i.has}`), ...(tenure(s) ? [`资历 ${tenure(s)} 年`] : [])].join('、') : s.tried && '今年已经试过' });
    }
    return a;
  }
  const canPickTrack = s => !s.f.bonded && !s.f.noreg && s.track !== 'palace' && s.rank <= 2;
  function tracks(s) {
    return Object.entries(D.TRACKS).filter(([id, t]) => t.who.includes(s.g) && id !== s.track).map(([id, t]) => {
      const l = lacks(s, t.ranks[0]);
      let off = l.length ? '还差 ' + l.map(i => `${D.STATS[i.key]} ${i.need - i.has}`).join('、') : s.tried && '今年已经试过';
      if (id === 'palace' && s.f.married) off = '已婚，不得应选';
      else if (id === 'palace' && s.age > 24) off = '年过二十四，不得应选';
      return { id, n: t.n, x: t.x, first: t.ranks[0].n, cost: t.ranks[0].cost, p: chance(s, t.ranks[0]), off };
    });
  }

  function attempt(s, trackId, r) {
    s.tried = true;
    s.money -= r.cost;
    const paid = r.cost ? { money: -r.cost } : {};
    if (rnd(s) < chance(s, r)) {
      if (trackId !== s.track) { if (s.track) s.skill = round(s.skill * 0.6); s.track = trackId; s.rank = 0; }
      s.rank++; s.since = s.turn;
      note(s, `成为${r.n}。`);
      return { title: r.n, x: val(r.ok, s), d: merge(paid, apply(s, { fame: 3 + s.rank, skill: 2 })), rise: true };
    }
    note(s, `谋求${r.n}，未成。`);
    return { title: '未成', x: val(r.no, s), d: merge(paid, apply(s, { [D.TRACKS[trackId].stat === 'learn' ? 'learn' : 'skill']: 3 })) };
  }

  function act(s, id, trackId) {
    if (s.phase !== 'plan' || s.slots < 1) return null;
    let res;
    if (id === 'track') {
      const t = tracks(s).find(x => x.id === trackId);
      if (!canPickTrack(s) || !t || t.off) return null;
      res = attempt(s, trackId, D.TRACKS[trackId].ranks[0]);
    } else {
      const a = actions(s).find(x => x.id === id);
      if (!a || a.off) return null;
      const bonus = t => s.talent === t;
      if (id === 'rise') res = attempt(s, s.track, nextRank(s));
      else if (id === 'redeem') { delete s.f.bonded; note(s, '赎回卖身契，成为良民。'); res = { title: '赎身', x: '管事把那张发黄的契纸递给你。你走出大门，没有回头，在街角把它烧了。', d: apply(s, { money: -20, fame: 3 }), rise: true }; }
      else if (id === 'register') { delete s.f.noreg; note(s, '入籍临川，成为良民。'); res = { title: '入籍', x: '书吏蘸了蘸墨，在黄册上写下你的名字。从今天起，你算是这个世上的人了。', d: apply(s, { money: -8, social: 3 }), rise: true }; }
      else if (id === 'work') res = { title: '做工', x: pick(s, ['扛包、抄写、替人看铺子，能做的都做了。', '东家给钱时少数了两文，你没有作声。', '一季下来，手上又厚了一层茧。']),
        d: apply(s, { money: between(s, 4, 7) + (bonus('math') ? 2 : 0) + s.rank * 3 - (s.f.bonded ? 1 : 0), body: -3 }) };
      else if (id === 'study') res = { title: '读书', x: pick(s, ['竖排、繁体、没有标点。你慢慢读顺了。', '油灯熏黑了半面墙，你又读完一卷。', '你在书铺站着读了一季，掌柜后来给你搬了张凳子。']), d: apply(s, { learn: between(s, 5, 7) + (bonus('poem') ? 2 : 0), body: -1 }) };
      else if (id === 'social') res = { title: '人情', x: pick(s, ['红白喜事，你都去搭了把手。', '你记得每个人孩子的名字，这很管用。', '几顿酒下来，多了几个能说话的人。']), d: apply(s, { social: between(s, 5, 7) + (bonus('talk') ? 3 : 0), fame: 1, money: -(1 + s.rank) }) };
      else if (id === 'train') res = { title: '本业', x: pick(s, ['日子没有捷径，你把手上的事做熟了。', '你把前人的法子拆开，又照自己的想法装了回去。', '有人开始向你请教。']), d: apply(s, { skill: between(s, 5, 8), fame: 1, body: -2 }) };
      else if (s.f.married) res = { title: '居家', x: pick(s, [`你推掉应酬，陪${mate(s)}过了一季寻常日子。`, '你们一起修好了漏雨的屋顶，又一起赖了三天床。', `${mate(s)}嫌你碍事，又嫌你走远了。`]), d: apply(s, { body: between(s, 10, 14), doubt: -7, bond: between(s, 9, 13) }) };
      else res = { title: '将养', x: pick(s, ['你睡足了觉，说话也慢了下来，像个本地人。', '晒太阳，喝热汤，不说怪话。', '你学着他们的样子，拜了灶王爷。']), d: apply(s, { body: between(s, 10, 14), doubt: -7 }) };
    }
    s.slots--;
    if (s.body <= 0) s.phase = 'yearend';
    else if (s.slots === 0) s.phase = 'event';
    return res;
  }
  const pick = (s, a) => a[Math.floor(rnd(s) * a.length)];

  const all = [...D.EVENTS, ...D.FAM, ...D.QI, ...Object.values(D.HISTORY), D.WITCH];
  const find = id => all.find(e => e.id === id);

  const famPool = s => D.FAM.filter(x => !(x.once && s.seen[x.id]) && (!x.if || x.if(s)));
  const byWeight = (s, pool, w) => { let t = rnd(s) * w.reduce((a, b) => a + b, 0), i = 0; while (i < pool.length - 1 && (t -= w[i]) > 0) i++; return pool[i]; };
  const qiPool = s => D.QI.filter(x => !s.seen[x.id] && (!x.if || x.if(s)));

  function drawEvent(s) {
    if (s.phase !== 'event') return null;
    if (!s.ev) {
      let e;
      if (s.extra === 'fam') { // 家事：到了时候的先来
        const all = famPool(s), due = all.filter(x => x.due), pool = due.length ? due : all;
        e = byWeight(s, pool, pool.map(x => x.w || 1));
      } else if (s.extra) { // 奇遇：已经开了头的线优先
        const pool = qiPool(s), w = pool.map(x => /[2-9b]$/.test(x.id) ? 3 : 1); let t = rnd(s) * w.reduce((a, b) => a + b, 0), i = 0;
        while (i < pool.length - 1 && (t -= w[i]) > 0) i++;
        e = pool[i];
      } else if (s.doubt >= 70) e = D.WITCH;
      else if (D.HISTORY[s.turn] && !s.seen[D.HISTORY[s.turn].id]) e = D.HISTORY[s.turn];
      else {
        const pool = D.EVENTS.filter(x => !(x.once && s.seen[x.id]) && !s.last.includes(x.id) && (s.seen[x.id] || 0) < 2 && (!x.if || x.if(s)));
        const w = pool.map(x => (x.w || 1) * (x.once ? 1.8 : 1) / (1 + (s.seen[x.id] || 0) * 1.5));
        let t = rnd(s) * w.reduce((a, b) => a + b, 0), i = 0;
        while (i < pool.length - 1 && (t -= w[i]) > 0) i++;
        e = pool[i];
      }
      s.ev = e.id;
    }
    return view(s);
  }
  function view(s) {
    const e = find(s.ev);
    return { id: e.id, big: !!e.big, title: e.title, text: val(e.text, s), opts: e.opts.map((o, i) => ({ o, i })).filter(({ o }) => !o.if || o.if(s)).map(({ o, i }) => {
      const cost = round(val(o.cost, s) || 0);
      return { i, t: o.t, cost, p: o.p ? o.p(s) : null, off: cost > 0 && s.money < cost };
    }) };
  }

  function choose(s, i) {
    if (s.phase !== 'event' || !s.ev) return null;
    const e = find(s.ev), v = view(s).opts.find(x => x.i === i);
    if (!v || v.off) return null;
    const o = e.opts[i], r = v.p === null || rnd(s) < v.p ? o.ok : o.no;
    s.money -= v.cost;
    const x = val(r.x, s), was = s.f.married;
    if (r.fx) r.fx(s);
    if (!was && s.f.married) note(s, `与${mate(s)}成亲。`); else if (was && !s.f.married) note(s, s.f.spdead ? `${mate(s)}病故。` : `与${mate(s)}分离。`);
    const d = merge(v.cost ? { money: -v.cost } : {}, apply(s, r.d));
    Object.assign(s.f, val(r.f, s) || {});
    s.seen[e.id] = (s.seen[e.id] || 0) + 1;
    s.last = [e.id, ...s.last].slice(0, 5);
    s.ev = null;
    if (e.big || e.once) note(s, `${e.title.replace(/^.* · /, '')}：${o.t}。`);
    if (r.die) s.dead = r.die;
    if (r.end) s.fin = r.end;
    // 一年里除了寻常事，还可能撞上一桩奇遇
    const more = !s.extra && !s.dead && !s.fin && s.body > 0 && s.turn > 0, fam = more ? famPool(s) : [];
    if (fam.some(x => x.due) || (fam.length && rnd(s) < 0.38)) s.extra = 'fam';
    else if (more && rnd(s) < 0.55 && qiPool(s).length) s.extra = 1;
    else { s.phase = 'yearend'; delete s.extra; }
    return { title: e.title, x, d };
  }

  function endYear(s) {
    if (s.phase !== 'yearend') return null;
    const lines = [], d = {};
    if (!s.dead && !s.fin) {
      const r = rankOf(s);
      const pay = !r ? 1 : s.f.mourn ? (['exam', 'army'].includes(s.track) ? 0 : round(r.pay / 2)) : r.pay;
      const net = pay - (r ? r.live : 2) - (s.f.child ? 1 : 0) - (s.f.son ? 1 : 0) + (s.o === 'servant' && s.f.bonded ? 1 : 0);
      merge(d, apply(s, { money: net, body: s.age >= 38 ? -3 : s.age >= 30 ? -2 : -1, doubt: -1 }));
      lines.push(net >= 0 ? `一年进项扣去用度，结余 ${net} 两。` : `一年用度不敷，亏空 ${-net} 两。`);
      if (s.f.mourn) { s.f.mourn--; lines.push(s.f.mourn ? `守制在家，进项少了许多。还有 ${s.f.mourn} 年。` : '孝期满了，你脱下了白衣。'); }
      if (sp(s)) merge(d, apply(s, { ...sp(s).g, bond: -4 }));
      if (s.track === 'army' && rnd(s) < 0.4) { merge(d, apply(s, { body: -between(s, 6, 15), fame: 3 })); lines.push('边上打了几场小仗，你添了新伤。'); }
      if (s.money < 0) { const h = Math.min(14, 5 - s.money); s.money = 0; merge(d, apply(s, { body: -h })); lines.push('家里断了炊，靠借粮和野菜撑到开春。'); }
      if (s.f.graft >= 3 && rnd(s) < 0.3) { s.f.graft = 0; merge(d, apply(s, { money: -round(s.money * 0.5), fame: -15 })); lines.push('你收礼的旧账被人翻出，罚没了一半家产。'); note(s, '受贿事发，罚没家产。'); }
    }
    if (s.body <= 0 && !s.dead && !s.fin) s.dead = '病故';
    s.turn++; s.age++;
    if (s.dead || s.fin || s.turn >= D.YEARS) { s.phase = 'end'; note(s, s.dead ? (s.dead === '妖言' ? '以妖言获罪，卒。' : '积劳成疾，卒。') : s.fin ? `${D.ENDINGS.find(e => e.id === s.fin).name}。` : '告老还乡。'); }
    else { s.phase = 'plan'; s.slots = 2; s.tried = false; }
    return { lines, d };
  }

  function ending(s) {
    const tier = s.track ? s.rank / D.TRACKS[s.track].ranks.length : 0, f = s.f;
    const e = D.ENDINGS.find(x => s.fin ? x.id === s.fin : !x.fin && x.if(s));
    const name = e.name, x = val(e.x, s);
    const more = [];
    if (f.married) more.push(f.love ? `${mate(s)}陪你走到最后，是这世上最懂你的人。` : s.bond < 20 ? `你与${mate(s)}同住一个屋檐下，已经很多年没有说话。` : `你与${mate(s)}相敬如宾，过了一辈子。`);
    if (f.school) more.push('你办的女学传了下去，百年后仍有人在廊下读书。');
    else if (f.daughter) more.push('女儿后来画了一张海图，署了自己的名字。');
    if (f.xiaoman_book) more.push(`小满每年清明都来，带一条鱼，说是给猫的。`);
    else if (f.xiaoman) more.push('小满替你守着那间旧屋，桥下的孩子们都认得他。');
    if (f.aman_general) more.push('阿蛮做到了参将，喝醉了就讲你们当年抢粮的事。');
    else if (f.betray) more.push('青牛山后来怎样，你没有再打听。');
    if (f.remonstrate) more.push('你那封奏疏，被后人编进了蒙学课本。');
    if (f.saved) more.push('有七户改了姓的人家，世代供着一块没有名字的牌位。');
    if (f.plague) more.push('临川的《防疫八条》，沿用了两百年。');
    if (f.mother) more.push('那件棉衣，你一直没舍得扔。');
    for (const [key, t] of D.MORE) if (f[key]) more.push(t);
    const score = Math.max(1, Math.min(100, (e.b || 0) + round(tier * 36 + s.fame * 0.2 + Math.min(9, Math.log2(1 + Math.max(0, s.money)) * 0.8) + (s.dead ? 0 : 6) + Math.min(14, more.length * 2))));
    return { id: e.id, name, x, more, score, grade: score >= 85 ? '青史留名' : score >= 65 ? '不负此生' : score >= 45 ? '有所成就' : score >= 25 ? '平平淡淡' : '籍籍无名' };
  }

  root.Game = { create, opening, yearName, title, rankOf, nextRank, lacks, actions, tracks, canPickTrack, act, drawEvent, choose, endYear, ending, find, cn, sp, mate };
})(typeof window === 'undefined' ? globalThis : window);
