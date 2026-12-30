/* 家族模拟引擎：一月一回合。只有规则，不碰页面。
 * S 存档：m 总月数；ppl 全部家人；me 当前扮演的人；money/fame/house/land/shop 归全家；ev 待选的事件。
 * 人物：b 出生月；body 健康 mood 心情 learn 学识 might 武艺 social 人情 looks 容貌 fame 名望 skill 本业；job 职业 rank 阶。 */
(function (root) {
  const D = root.DATA, KEYS = ['body', 'mood', 'learn', 'might', 'social', 'looks', 'fame', 'skill'];
  const STAT = { body: '健康', mood: '心情', learn: '学识', might: '武艺', social: '人情', looks: '容貌', fame: '名望', skill: '本业', money: '银两', bond: '恩情' };
  const HOUSE = [['茅屋', 0], ['瓦房', 60], ['宅院', 300], ['大宅', 1200], ['府邸', 4000]], LAND = 30, SHOP = 120;
  const CLAN = [['寒门', 0], ['小康', 50], ['殷实之家', 130], ['乡绅', 260], ['望族', 480], ['世家', 800], ['门阀', 1300]];
  const REIGN = ['承平', '景和', '永昌', '天顺', '建宁', '嘉佑', '咸安', '德兴', '元丰', '太初', '宝历', '延康'];
  const GIVEN = { m: '安 石 林 川 远 明 山 诚 志 文 武 衡 朗 睿 恒 岳 松 柏 承业 子谦 元礼 景行 长青 怀瑾 知远 伯言 仲安 守拙 云起 天佑'.split(' '), f: '禾 杏 青 月 兰 宁 婉 清 芸 容 舒 棠 薇 岚 素 采薇 知秋 令仪 如玉 静姝 念慈 云舒 明珠 小满 阿宁 扶摇 若华 灵犀 望舒 锦书'.split(' ') };
  const SUR = '王李张刘陈杨赵黄周吴徐孙马朱胡郭何林罗高郑梁谢宋唐许韩冯邓曹'.split('');
  const FOCUS = { work: '上工', study: '读书', train: '习武', social: '交际', rest: '休养', family: '陪家人' };
  const PLAN = { study: '读书', train: '习武', craft: '学艺', social: '待人接物', play: '随他玩耍' };

  /* ── 扩展接口：各玩法模块只往这里挂，不改引擎 ──
   * hooks.month (S, lines)          每月结算后调用，可往 lines 加一句话
   * hooks.year  (S, p, lines)       主角每年生日调用
   * hooks.action[] = { group, list(S) → [{ id, n, x, off, p, cost, run(S) → 卡片 }] }
   *   group：'学业' | '仕途' | '本业' | '家事' | '家业'，界面会自动列成按钮；run 返回 { title, x, d, rise? }
   * TRACKS[job].gate(S, p) / ranks[i].gate(S, p)  返回不能入行 / 不能晋升的原因，空串为可以
   * TRACKS[job].hide(S, p)          返回 true 时不在求职列表里出现 */
  const hooks = { month: [], year: [], action: [], heir: [] }; // heir (S, 新当家, 前任)：换代后调用
  const actions = (S, group) => hooks.action.filter(a => !group || a.group === group).flatMap(a => a.list(S).map(x => ({ group: a.group, ...x })));
  function doAction(S, id) { if (S.ev || S.phase !== 'play') return null; const a = actions(S).find(x => x.id === id); return a && !a.off && (a.cost || 0) <= S.money ? a.run(S) : null; }

  const rnd = S => { S.seed = (S.seed + 0x6D2B79F5) | 0; let t = Math.imul(S.seed ^ (S.seed >>> 15), 1 | S.seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = (S, a) => a[Math.floor(rnd(S) * a.length)], val = (v, ...a) => typeof v === 'function' ? v(...a) : v;
  const cap = v => Math.max(0, Math.min(100, v)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const P = (S, id) => S.ppl[id], me = S => { if (S.nv !== 3) norm(S); return S.ppl[S.me]; }, age = (S, p) => Math.floor(((p.dead || S.m) - p.b) / 12), alive = p => p && !p.dead;
  /** 旧存档补齐字段；每份存档只跑一次 */
  function norm(S) {
    S.nv = 3; const def = (o, d) => { for (const k in d) if (o[k] === undefined || o[k] === null || (typeof d[k] === 'number' && !Number.isFinite(o[k]))) o[k] = d[k]; };
    def(S, { money: 0, fame: 0, house: 0, land: 0, shop: 0, debt: 0, trust: 0, hall: 0, school: 0, rent: 1, gen: 1, focus: ['study', 'rest'], q: [], log: [], lives: [], f: {}, rules: {}, w: {}, phase: 'play', nid: 9999 }); def(S.w, { r: 0, y: 0, last: {}, land: 1, shop: 1, bad: 0 }); if (!Number.isFinite(S.peak)) S.peak = S.fame;
    for (const p of Object.values(S.ppl)) { def(p, { body: 60, mood: 55, learn: 0, might: 0, social: 5, looks: 45, fame: 0, skill: 0, bond: 50, rank: p.job ? 1 : 0, since: S.m, tried: -99, plan: 'play', f: {}, seen: {}, apt: {}, tags: [] }); def(p.apt, { learn: 1, might: 1, social: 1, skill: 1 }); if (p.job && !D.TRACKS[p.job]) { p.job = null; p.rank = 0; } if (p.job) p.rank = Math.max(1, Math.min(D.TRACKS[p.job].ranks.length, p.rank)); }
    if (S.ev && !EVS[S.ev.id]) S.ev = null; S.q = S.q.filter(q => EVS[q.id]);
  }
  /** 家训与性格的倍率：D.RULES[家训].mod、D.TAGS[性格].mod，由 clan.js 提供 */
  let pk = {}; // 同一个月里只算一次：各行职位最高的家人
  const jobPerk = (S, key) => { if (!D.PERK) return 1; if (pk.S !== S || pk.m !== S.m || pk.t !== S.jt) { pk = { S, m: S.m, t: S.jt, top: {} }; for (const p of home(S)) if (p.job && D.PERK[p.job]) pk.top[p.job] = Math.max(pk.top[p.job] || 0, p.rank); } let m = 1; for (const j in pk.top) if (D.PERK[j][0] === key) m += D.PERK[j][1] * pk.top[j]; return Math.max(.7, Math.min(1.4, m)); };
  const mod = (S, key) => { let m = jobPerk(S, key) * (D.mileMod ? D.mileMod(S, key) : 1) * (D.buffMod ? D.buffMod(S, key) : 1); for (const r in S.rules) if (S.rules[r]) m *= D.RULES?.[r]?.mod[key] ?? 1; for (const b in S.bless) m *= (D.BLESS?.[b]?.mod[key] ?? 1) ** S.bless[b]; return m; };
  const tag = (p, key) => { let m = 1; for (const t of p.tags || []) m *= D.TAGS?.[t]?.mod[key] ?? 1; return m; };
  const all = S => Object.values(S.ppl), kids = (S, p) => all(S).filter(x => x.fa === p.id || x.mo === p.id), living = S => all(S).filter(alive);
  const spouse = (S, p) => p.sp && alive(P(S, p.sp)) ? P(S, p.sp) : null, month = S => S.m % 12 + 1;
  const T = p => p.job ? D.TRACKS[p.job] : null, rankOf = p => p.job ? T(p).ranks[p.rank - 1] : null;
  const home = S => living(S).filter(p => !p.out);
  const clan = S => { if (living(S).some(p => p.job === 'king')) return '皇族'; if (S.f.bonded) return '奴籍'; let n = CLAN[0][0]; for (const [x, v] of CLAN) if (S.fame >= v) n = x; return n; };
  const title = (S, p) => p.job === 'king' ? (p.g === 'f' ? '女皇' : '皇帝') : p.f.dowager ? '太后' : p.f.nun ? '女尼' : p.job ? rankOf(p).n : age(S, p) < 13 ? '孩童' : age(S, p) >= 60 ? '老人' : S.f.bonded ? '家奴' : '白身';
  const CN = '零一二三四五六七八九十', cn = n => n <= 10 ? CN[n] : n < 20 ? '十' + CN[n - 10] : n < 100 ? CN[Math.floor(n / 10)] + '十' + (n % 10 ? CN[n % 10] : '') : '百' + (n % 100 ? '余' : '');
  const reignName = S => S.w.name || REIGN[S.w.r % REIGN.length];
  const date = (S, full = 1) => { const y = Math.floor(S.m / 12) - S.w.y + 1; return reignName(S) + (y === 1 ? '元' : cn(y)) + '年' + (full ? ' ' + (month(S) === 1 ? '正' : month(S) === 11 ? '冬' : month(S) === 12 ? '腊' : CN[month(S)] || cn(month(S))) + '月' : ''); };
  const note = (S, x) => { S.log.push({ y: date(S, 0), a: age(S, me(S)), x }); if (S.log.length > 400) S.log.shift(); };

  function person(S, o) {
    const id = 'p' + (++S.nid), q = () => .75 + rnd(S) * .6, par = [o.fa, o.mo].map(i => i && P(S, i)).filter(Boolean);
    const inh = k => par.length ? clamp((par.reduce((a, p) => a + p.apt[k], 0) / par.length) * .5 + q() * .5, .6, 1.5) : q();
    const p = { id, g: rnd(S) < .5 ? 'm' : 'f', b: S.m, sur: S.sur, body: 60, mood: 60, learn: 0, might: 0, social: 5, looks: Math.round(25 + rnd(S) * 55), fame: 0, skill: 0, job: null, rank: 0, since: S.m, tried: -99, plan: 'play', bond: 50, f: {}, seen: {}, tags: [], apt: { learn: inh('learn'), might: inh('might'), social: inh('social'), skill: inh('skill') }, ...o };
    if (par.length) p.looks = Math.round(par.reduce((a, x) => a + x.looks, 0) / par.length * .5 + p.looks * .5);
    if (!p.n) { const used = all(S).map(x => x.n), c = GIVEN[p.g].filter(n => !used.includes(p.sur + n)); p.n = p.sur + pick(S, c.length ? c : GIVEN[p.g]); }
    S.ppl[id] = p; return p;
  }
  /** 按年龄捏一个成年人 */
  function adult(S, o, years, lv = 1) {
    const r = (a, b) => Math.round(a + rnd(S) * (b - a));
    return person(S, { b: S.m - years * 12 - r(0, 11), learn: r(4, 16) * lv, might: r(5, 20) * lv, social: r(12, 26) * lv, skill: r(8, 22) * lv, ...o });
  }

  const BIRTH = {
    farm: { n: '佃户', x: '租种八亩薄田，交完租只剩半年粮。', job: 'farm', money: 6, apt: { might: 1.2 } },
    craft: { n: '匠户', x: '世代做木匠，手艺传家。', job: 'craft', money: 14, apt: { skill: 1.25 } },
    trade: { n: '小贩', x: '走街串巷，从小会算账。', job: 'trade', money: 26, apt: { social: 1.2 } },
    poet: { n: '寒儒', x: '家里有书，锅里没米。', job: 'poet', money: 9, apt: { learn: 1.3 } },
    army: { n: '军户', x: '世袭当兵，父亲常年在边关。', job: 'army', money: 12, apt: { might: 1.35 } },
    servant: { n: '家奴', x: '全家的卖身契都在陆府。先赎身，才有路。', job: null, money: 4, apt: { social: 1.1 } },
  };
  /* 赌出身才会遇到的人家，不能直接选。好人家先松后紧，苦人家先有人帮衬、资质也更高，见 goals.js 的 tide */
  const GOOD = {
    rich: { n: '富商', x: '三代行商，后院有口井，专门用来镇西瓜。', job: 'trade', rank: 3, money: 160, fame: 70, house: 2, shop: 1, land: 0, apt: { social: 1.25 }, start: [20, 12, 14] },
    scholar: { n: '书香门第', x: '家里的书比米多，好在米也不少。', job: 'poet', rank: 3, money: 70, fame: 100, house: 1, shop: 0, land: 4, apt: { learn: 1.35 }, start: [36, 8, 8] },
    general: { n: '将门', x: '兵器架摆在饭桌边上，吃饭没人敢挑食。', job: 'army', rank: 5, money: 90, fame: 130, house: 2, shop: 0, land: 2, apt: { might: 1.4 }, start: [16, 34, 8] },
    office: { n: '官宦之家', x: '父亲是一县父母官。门槛高，规矩也高。', job: 'exam', rank: 4, money: 120, fame: 160, house: 2, shop: 0, land: 4, apt: { learn: 1.25, social: 1.2 }, start: [32, 10, 8] },
  }, LOW = {
    refugee: { n: '流民', x: '一路逃荒过来，全部家当是一口锅，锅还是借的。', job: null, money: 3, apt: { might: 1.25, social: 1.2 }, lift: .12 },
    debtor: { n: '欠债人家', x: '爷爷赌输的，孙子接着还。好在债主也姓得同情。', job: 'craft', money: 4, debt: 8, apt: { skill: 1.3 }, lift: .1 },
    fallen: { n: '破落户', x: '祖上阔过，如今只剩一块匾，下雨天拿来挡窗。', job: null, money: 3, fame: 12, apt: { learn: 1.3 }, start: [24, 10, 8], lift: .1 },
  }, born = o => BIRTH[o] || GOOD[o] || LOW[o];
  function create({ sur, name, g, o, seed }) {
    const S = { v: 2, seed: seed | 0, m: 11 * 12 + 2, sur, o, money: born(o).money, fame: born(o).fame || (o === 'poet' ? 12 : 0), house: born(o).house || 0, land: born(o).land || 0, shop: born(o).shop || 0, gen: 1, ppl: {}, nid: 0, focus: ['study', 'rest'], ev: null, q: [], w: { r: 0, y: 0, last: {} }, f: {}, log: [], lives: [], phase: 'play', rv: 1 };
    if (o === 'servant') S.f.bonded = 1;
    const B = born(o), fa = adult(S, { g: 'm', job: B.job, rank: B.rank || (B.job ? 1 : 0) }, 39), mo = adult(S, { g: 'f', sur: pick(S, SUR.filter(x => x !== sur)) }, 36);
    fa.sp = mo.id; mo.sp = fa.id;
    const p = person(S, { fa: fa.id, mo: mo.id, g, n: sur + name, b: S.m - 192, social: 16 }); // 十六岁成人，四十年后正好儿孙满堂
    for (const k in B.apt) p.apt[k] = Math.max(p.apt[k], B.apt[k]);
    const start = B.start ? B.start : o === 'poet' ? [30, 8, 8] : o === 'army' ? [9, 28, 8] : o === 'craft' ? [10, 14, 18] : [12, 15, 10]; ['learn', 'might', 'skill'].forEach((k, i) => { p[k] = Math.round(start[i] * (.6 + p.apt[k] * .4)); });
    if (['poet', 'scholar', 'office'].includes(o) && g === 'm') p.f.xue = 24; // 寒儒家的孩子从小念书，可以直接应试
    for (const [a, c] of [[12, 1], [7, .75], [2, .5]]) if (rnd(S) < c) { const k = person(S, { fa: fa.id, mo: mo.id, b: S.m - a * 12 - Math.floor(rnd(S) * 12), social: 6 }); if (a > 2) k.learn = k.might = 4; }
    if (B.debt) S.debt = B.debt; if (B.lift) for (const q of living(S)) if (q !== fa && q !== mo) for (const k in q.apt) q.apt[k] = Math.min(1.5, q.apt[k] + B.lift);
    S.me = p.id; S.first = p.id;
    note(S, `穿越而来，成了${B.n}${sur}家十六岁的${g === 'f' ? '女儿' : '儿子'}。`);
    return S;
  }

  /* ── 给旧剧情用的视图：字段名与旧版一致 ── */
  function view(S, p = me(S)) {
    const a = age(S, p), ks = kids(S, p), sp = spouse(S, p), turn = a - 16;
    return { g: p.g, name: p.n, o: S.gen === 1 ? S.o : '', talent: '', track: p.job, rank: p.rank, age: a, turn, body: p.body, mood: p.mood, learn: p.learn, might: p.might, social: p.social, looks: p.looks, fame: p.fame, skill: p.skill, doubt: 0, money: S.money, bond: p.bond, dead: p.cause && p.cause !== '寿终' ? p.cause : null, last: p.last || [], seen: p.seen,
      f: { ...p.f, bonded: S.f.bonded || 0, married: sp ? 1 : 0, love: sp && p.bond >= 60 ? 1 : 0, widow: p.f.widow || 0, child: ks.some(alive) ? 1 : 0, son: ks.some(k => k.g === 'm' && alive(k)) ? 1 : 0 }, S, p };
  }

  /* ── 数值 ── */
  function gain(p, k, n) { // 越高越难涨
    if (n > 0 && k !== 'body' && k !== 'mood') n *= Math.max(.06, Math.pow(1 - p[k] / 100, 1.3));
    p[k] = cap(p[k] + n);
  }
  function apply(S, p, d = {}, scale = 1, v = view(S, p)) {
    const out = {};
    for (const k in d) {
      let n = val(d[k], v), key = k === 'doubt' ? 'mood' : k; if (!Number.isFinite(n)) continue;
      if (k === 'doubt') n = n > 0 ? -n * .5 : 0;
      if (n > 0 && !['money', 'body', 'mood', 'bond'].includes(key)) n *= scale;
      if (key === 'money') { const b = S.money; S.money = Math.max(0, S.money + Math.round(n)); n = Math.round(S.money) - Math.round(b); }
      else if (key === 'bond') { if (!spouse(S, p)) continue; const b = p.bond; p.bond = cap(b + n); n = p.bond - b; }
      else { const b = p[key]; gain(p, key, n); n = Math.round(p[key]) - Math.round(b); if (key === 'fame') S.fame = Math.max(0, S.fame + n * .25); }
      if (Math.round(n)) out[key] = (out[key] || 0) + Math.round(n);
    }
    return out;
  }

  /* ── 职业 ── */
  const nextRank = p => p.job ? T(p).ranks[p.rank] || null : null;
  const lacks = (S, p, r) => { const n = { ...r.need }; if (r.cost || n.money) n.money = Math.max(n.money || 0, r.cost); return Object.keys(n).filter(k => (k === 'money' ? S.money : Math.round(p[k])) < n[k]).map(k => ({ key: k, need: n[k] })); };
  const lackText = l => '还差 ' + l.map(x => `${STAT[x.key]}到 ${x.need}`).join('、');
  const chance = (S, p, r) => { const ks = Object.keys(r.need).filter(k => k !== 'money'), sp = ks.length ? ks.reduce((a, k) => a + p[k] - r.need[k], 0) / ks.length : 15; return clamp(.52 - p.rank * .05 + sp / 45 + (p.mood - 50) / 250 + (p.f.patron ? .1 : 0) + (D.buffAdd ? D.buffAdd(S, 'rise') : 0), .15, .95); };
  const wait = (S, p) => Math.max(0, Math.min(p.job === 'harem' ? 18 : 12 + p.rank * 6, 36) - (S.m - p.since));
  function promo(S, p = me(S)) {
    const r = nextRank(p); if (!r || p.job === 'king') return null;
    const l = lacks(S, p, r), w = wait(S, p), t = 12 - (S.m - p.tried);
    return { r, p: chance(S, p, r), off: p.f.nun ? '出家之人，不问名位' : S.f.mourn > S.m && p.job === 'exam' ? '丁忧守制，不得升迁' : l.length ? lackText(l) : r.gate && r.gate(S, p) ? r.gate(S, p) : w > 0 ? `资历还差 ${w} 个月` : t > 0 ? `${t} 个月后再试` : '' };
  }
  const STUCK = ['harem', 'king', 'eunuch'];
  const L0 = () => root.Life;
  function jobs(S, p = me(S)) {
    const a = age(S, p);
    return Object.entries(D.TRACKS).filter(([id, t]) => (t.who.includes(p.g) || id === 'army' && L0().disguise && L0().disguise(S, p)) && !t.hidden && id !== p.job && !(t.hide && t.hide(S, p))).map(([id, t]) => {
      const r = t.ranks[0], l = lacks(S, p, r);
      const off = S.f.bonded ? '家奴之身，不得自谋生路' : STUCK.includes(p.job) ? '身在宫中，身不由己' : a < (t.min || 13) ? `年满 ${t.min || 13} 岁才行` : t.max && a > t.max ? `年过 ${t.max}，太迟了` : t.single && p.sp ? '已有婚配，不得应选' : l.length ? lackText(l) : root.Life.entry(S, p, id) || (t.gate && t.gate(S, p)) || (S.m - p.tried < 12 ? `刚碰过壁，${12 - S.m + p.tried} 个月后再试` : '');
      const girl = !t.who.includes(p.g); return { id, n: t.n, x: girl ? p.f.mlopen ? '营里还记得你的枪法。' : '束起头发，压低嗓子，女扮男装去投军。' : t.x, first: r.n, cost: r.cost, g: r.g, cls: t.cls, need: r.need, p: clamp(t.base + chance(S, { ...p, rank: 0 }, r) - .55 + root.Life.entryBonus(S, p, id), .08, .96) * (girl && !p.f.mlopen ? .6 : 1), off };
    });
  }
  function takeJob(S, p, id, rank = 1) { if (p.job && p.job !== id) p.skill *= .5; p.job = id; p.rank = rank; p.since = S.m; S.jt = (S.jt || 0) + 1; if (['harem', 'palace'].includes(id)) p.f.inpalace = 1; }
  function seekJob(S, id) {
    const p = me(S), j = jobs(S).find(x => x.id === id); if (!j || j.off) return null;
    const r = D.TRACKS[id].ranks[0], v = view(S); p.tried = S.m; S.money -= r.cost;
    if (rnd(S) < j.p) { L0().takeJob(S, p, id); p.tried = -99; note(S, `成为${r.n}。`); return { rise: 1, title: r.n, x: val(r.ok, v), d: { ...apply(S, p, { fame: 2, mood: 8 }), ...(r.cost && { money: -r.cost }) } }; }
    return { title: '没成', x: val(r.no, v), d: { ...apply(S, p, { mood: -6 }), ...(r.cost && { money: -r.cost }) } };
  }
  function rise(S, more = 0) {
    const p = me(S), q = promo(S); if (!q || q.off) return null;
    p.tried = S.m; S.money -= q.r.cost; const v = view(S), paid = q.r.cost ? { money: -q.r.cost } : {};
    if (rnd(S) < q.p + more) { p.rank++; S.jt = (S.jt || 0) + 1; p.since = S.m; p.tried = -99; S.fame += (rankOf(p).g ?? p.rank) * 1.6; note(S, `升为${q.r.n}。`); return { rise: 1, title: q.r.n, x: val(q.r.ok, v), d: { ...apply(S, p, { fame: 3 + p.rank, mood: 14 }), ...paid } }; }
    note(S, `谋求${q.r.n}，未成。`); return { title: '未成', x: val(q.r.no, v), d: { ...apply(S, p, { mood: -10, skill: 2 }), ...paid } };
  }
  function quit(S) { const p = me(S); if (!p.job || STUCK.includes(p.job)) return null; const n = title(S, p); p.job = null; p.rank = 0; p.skill *= .6; note(S, `辞去${n}。`); return { title: '一身轻', x: '你把差事交了出去，走在街上，觉得天比平时高。', d: apply(S, p, { mood: 10 }) }; }

  /* ── 家业 ── */
  const wage = (S, p) => p.job ? (rankOf(p).pay - rankOf(p).live) / 12 * (S.f.mourn > S.m && p.job === 'exam' ? 0 : 1) : 0;
  const SHOPIN = 1.6; // 一间铺每月进项；行情 S.sw 每季一变，家里有人经商再多一成到三成
  const keeper = S => { const r = Math.max(0, ...home(S).filter(p => p.job === 'trade').map(p => p.rank)); return Math.min(.3, r * .1); };
  /** 每一笔进项是谁挣的：[{ id 或 k, n, v }]，从多到少；秋收按月摊进田里 */
  function ledger(S) {
    const b = budget(S), mine = me(S), bad = S.w.bad > S.m, l = [];
    for (const p of home(S)) { const v = p.job && (p.id === S.me || age(S, p) >= 13) ? wage(S, p) * (p.id === S.me ? 1 : age(S, mine) < 16 ? .85 : .5) : age(S, p) >= 16 && age(S, p) < 60 && !p.job && p.id !== S.me ? .18 : 0; if (v > 0) l.push({ id: p.id, n: p.n, x: `${p.id === S.me ? '你' : call(S, p)} · ${p.job ? title(S, p) : '打零工'}`, v }); }
    if (S.land) l.push({ k: 'land', n: '田', x: `${S.land * 10} 亩，含秋收`, v: b.land + S.land * .9 / 12 * (bad ? .15 : 1) * [.8, 1, 1.25][S.rent] * mod(S, 'est') });
    if (S.shop) l.push({ k: 'shop', n: '铺', x: `${S.shop} 间，${(S.sw || 1) > 1.15 ? '生意兴隆' : (S.sw || 1) < .85 ? '生意冷清' : '生意平稳'}`, v: b.shop });
    const out = [['吃穿用度', b.food], ['应酬人情', b.swell], ['宅子养护', b.up], ['束脩', b.study], ['利息', b.debt]].filter(x => x[1] > .005).map(([n, v]) => ({ n, v })), by = (x, y) => y.v - x.v;
    return { in: l.sort(by), out: out.sort(by), sum: l.reduce((n, x) => n + x.v, 0), cost: out.reduce((n, x) => n + x.v, 0) };
  }
  function budget(S) {
    const mine = me(S), h = home(S); let inc = 0;
    for (const p of h) if (age(S, p) >= 13 && p.job) inc += wage(S, p) * (p.id === S.me ? 1 : age(S, mine) < 16 ? .85 : .5); else if (age(S, p) >= 16 && age(S, p) < 60 && !p.job && p.id !== S.me) inc += .18;
    const bad = S.w.bad > S.m, em = mod(S, 'est'), landIn = S.land * .13 * [.8, 1, 1.25][S.rent] * (bad ? .3 : 1) * em, shopIn = S.shop * SHOPIN * (S.sw || 1) * (bad ? .8 : 1) * (1 + keeper(S)) * em * mod(S, 'shop'), est = landIn + shopIn;
    const heads = h.reduce((a, p) => a + (age(S, p) < 10 ? .5 : 1), 0), swell = Math.max(0, S.money - 100) * .013 + Math.max(0, S.money - 600) * .010; // 家底越厚，应酬、下人、亲戚越多
    const food = heads * .15 * (1 + S.house * .55) * (bad ? 1.35 : 1), up = S.house * S.house * .12, k = mod(S, 'live') * (1 + (S.load || 0)) * (S.f.bonded ? .3 : 1), live = (food + swell + up) * k + S.school * .35, debt = S.debt * .015;
    return { job: wage(S, mine), others: inc - wage(S, mine), est, land: landIn, shop: shopIn, food: food * k, swell: swell * k, up: up * k, study: S.school * .35, live, debt, net: inc + est - live - debt };
  }
  /** 每个在家的人每月添多少、花多少，合起来等于 budget 的 job + others − live */
  function flow(S) {
    const h = home(S), b = budget(S), w = p => age(S, p) < 10 ? .5 : 1, heads = h.reduce((n, p) => n + w(p), 0), out = {};
    for (const p of h) { const self = p.id === S.me; out[p.id] = (self ? b.job : age(S, p) >= 13 && p.job ? wage(S, p) * (age(S, me(S)) < 16 ? .85 : .5) : age(S, p) >= 16 && age(S, p) < 60 && !p.job ? .18 : 0) - b.live * w(p) / heads; }
    return out;
  }
  const price = (S, k) => Math.round((k === 'land' ? LAND : SHOP) * (S.w[k] || 1));
  const estate = S => ({ house: S.house < 4 ? { n: HOUSE[S.house + 1][0], cost: HOUSE[S.house + 1][1] } : null, land: price(S, 'land'), shop: price(S, 'shop'), names: HOUSE.map(h => h[0]) });
  function buy(S, k) {
    if (k === 'free') { if (!S.f.bonded || S.money < 20) return null; S.money -= 20; S.f.bonded = 0; S.fame += 5; note(S, '全家赎身，成为良民。'); return { rise: 1, title: '赎身', x: '管事把几张发黄的契纸递过来。你们一家走出陆府大门，谁也没有回头，在街角把它们烧了。', d: { money: -20, ...apply(S, me(S), { mood: 25 }) } }; }
    if (S.f.bonded) return null;
    if (k === 'house') { const e = estate(S).house; if (!e || S.money < e.cost) return null; S.money -= e.cost; S.house++; S.fame += 5 * S.house; note(S, `搬进${e.n}。`); return { title: '乔迁之喜', x: `一家人搬进了${e.n}。头一晚，谁都没睡着，都在数房梁。`, d: { money: -e.cost, ...apply(S, me(S), { mood: 15 }) } }; }
    if (k === 'sell') { if (!S.land && !S.shop) return null; const s = S.shop ? 'shop' : 'land', c = Math.round(price(S, s) * .7); S[s]--; S.money += c; return { title: '变卖家产', x: s === 'shop' ? '铺子换了招牌。你绕着走了一个月。' : '地契交出去时，你又摸了一把那块地的土。', d: { money: c, ...apply(S, me(S), { mood: -7 }) } }; }
    if (k !== 'land' && k !== 'shop') return null; const c = price(S, k); if (S.money < c) return null; S.money -= c; S[k]++; S.fame += k === 'land' ? .8 : 2;
    return { title: k === 'land' ? '置田' : '开铺', x: k === 'land' ? '你在地头插下界石。从今往后，这十亩地的收成姓' + S.sur + '。' : `鞭炮响过，伙计卸下门板，第一位客人是来问路的。每月约进 ${(SHOPIN * mod(S, 'est') * (1 + keeper(S))).toFixed(1)} 两，每季报一次账。`, d: { money: -c, ...apply(S, me(S), { mood: 5 }) } };
  }

  /** 最多能借多少：看家声、田铺与宅子 */
  const credit = S => Math.round(12 + Math.min(300, S.fame * .5) + S.land * 12 + S.shop * 45 + S.house * 25);
  function borrow(S, n) { n = Math.min(n, credit(S) - Math.ceil(S.debt)); if (n < 1) return 0; S.debt += n; S.money += n; if (!S.debtAt) S.debtAt = S.m; return n; }
  function repay(S, n = S.debt) { n = Math.ceil(Math.min(n, S.debt, S.money)); if (n <= 0) return 0; S.money -= n; S.debt = Math.max(0, S.debt - n); if (S.debt < 1) { S.debt = 0; S.debtAt = 0; } return n; }

  /* ── 婚育与生死 ── */
  const MATE = [
    { k: '同乡', x: '踏实肯干', lv: .9, dow: 2, fame: 0, job: 'farm' }, { k: '匠人之后', x: '心灵手巧', lv: 1, dow: 6, fame: 1, job: 'craft' }, { k: '书香门第', x: '知书达理', lv: 1.2, dow: 5, fame: 6, learn: 45, job: 'poet' },
    { k: '商户人家', x: '精明能算', lv: 1.1, dow: 40, fame: 2, job: 'trade' }, { k: '武官之后', x: '爽利泼辣', lv: 1.2, dow: 15, fame: 6, might: 45, job: 'army' }, { k: '杏林世家', x: '细致温和', lv: 1.2, dow: 12, fame: 5, learn: 40, job: 'medic' }, { k: '官宦千金', m: '官宦公子', x: '见过世面', lv: 1.5, dow: 80, fame: 22, learn: 50, min: 130 }, { k: '侯门贵女', m: '侯门公子', x: '骄傲好强', lv: 1.7, dow: 220, fame: 50, learn: 55, min: 420 },
  ];
  const mates = (S, p) => { const l = MATE.filter(m => !m.min || S.fame + p.fame * 2 >= m.min), top = l.slice(-1)[0], a = [top]; while (a.length < 3) { const m = pick(S, l); if (!a.includes(m)) a.push(m); } return a.map(m => { const g = p.g === 'm' ? 'f' : 'm', sur = pick(S, SUR.filter(x => x !== S.sur)); return { t: MATE.indexOf(m), n: sur + pick(S, GIVEN[g]), sur, looks: Math.round(25 + rnd(S) * 60), age: clamp(age(S, p) + Math.round(rnd(S) * 6 - 3), 16, 60) }; }); };
  const mateText = (p, c) => { const m = MATE[c.t]; return `${c.n}，${p.g === 'f' && m.m || m.k}，${m.x}`; };
  function marry(S, p, c, into) {
    const m = MATE[c.t], q = adult(S, { n: c.n, sur: c.sur, g: p.g === 'm' ? 'f' : 'm', looks: c.looks }, c.age, m.lv);
    for (const k of ['learn', 'might']) if (m[k]) q[k] = m[k]; if (q.g === 'm' && m.job) { q.job = m.job; q.rank = 1; }
    p.sp = q.id; q.sp = p.id; p.bond = q.bond = 45; q.mood = 60; S.fame += m.fame * (p.id === S.me ? .7 : .4); S.money += p.g === 'f' && p.id !== S.me && !into ? Math.round(m.dow * .4) : Math.round(m.dow * .6);
    if (p.g === 'f' && p.id !== S.me && !into) p.out = q.out = 1;
    note(S, p.id === S.me ? `与${q.n}成亲。` : `${p.n}与${q.n}成亲。`); return q;
  }
  function birth(S, mo, fa, x = {}) { const k = person(S, { mo: mo.id, fa: fa && fa.id, out: mo.out && fa && fa.out ? 1 : undefined, sur: mo.out && fa ? fa.sur : S.sur, body: 45, ...x }); if (k.sur !== S.sur) k.n = k.n; note(S, `${k.n}出生。`); return k; }
  function die(S, p, cause) {
    if (p.dead) return; if (cause !== '归隐' && cause !== '远嫁') p.body = 0; p.dead = S.m; p.cause = cause; const sp = p.sp && P(S, p.sp);
    if (sp && !sp.dead) { // 配偶不在了就恢复单身，可以再娶再嫁；嫁进来又没有孩子的，离开这个家
      sp.sp = null; sp.f.late = p.id;
      if (sp.id !== S.me && p.id !== S.me && !sp.fa && !sp.mo && sp.id !== S.first) { if (kids(S, sp).some(alive)) sp.f.nowed = 1; else { sp.out = 1; sp.gone = 1; note(S, `${p.n}去后，${sp.n}另觅归宿。`); } }
    }
    if (p.id === S.me) { S.phase = 'dead'; note(S, `${cause === '寿终' ? '寿终正寝' : cause === '归隐' ? '离开了家' : cause + '而逝'}，享年${cn(age(S, p))}。`); return; }
    note(S, `${call(S, p)}${p.n}去世，享年${cn(age(S, p))}。`);
    if (sp && sp.id === S.me) { sp.f.widow = Math.max(1, age(S, sp) - 15); S.q.unshift({ id: 'f_widow', c: { id: p.id } }); }
    else if ([me(S).fa, me(S).mo].includes(p.id)) S.q.unshift({ id: 'f_parent', c: { id: p.id } });
    else if (p.fa === S.me || p.mo === S.me) S.q.unshift({ id: 'f_lost', c: { id: p.id } });
  }
  /** 当前角色怎么称呼这个人 */
  function call(S, p, u = me(S)) {
    const f = p.g === 'f', older = p.b < u.b;
    if (p.id === u.id) return '自己'; if (p.id === u.fa) return '父亲'; if (p.id === u.mo) return '母亲'; if (p.id === u.sp) return f ? '妻子' : '丈夫';
    if (p.fa === u.id || p.mo === u.id) return f ? '女儿' : '儿子';
    const par = [p.fa, p.mo].map(i => i && P(S, i)).filter(Boolean);
    if (par.some(x => x.fa === u.id || x.mo === u.id)) return f ? '孙女' : '孙子';
    if ((u.fa && p.fa === u.fa) || (u.mo && p.mo === u.mo)) return f ? (older ? '姐姐' : '妹妹') : (older ? '哥哥' : '弟弟');
    const q = p.sp && P(S, p.sp); if (q && (q.fa === u.id || q.mo === u.id)) return f ? '儿媳' : '女婿';
    const gp = [u.fa, u.mo].map(i => i && P(S, i)).filter(Boolean); if (gp.some(x => x.fa === p.id || x.mo === p.id)) return f ? '祖母' : '祖父';
    return '族亲';
  }
  /* 生死只看健康：掉到 0 才会去世。年老、生病、难产、挨饿都只扣健康，不直接判死 */
  const shock = a => a < 2 ? .1 : a < 6 ? .05 : a < 14 ? .02 : a < 45 ? .018 : a < 55 ? .04 : a < 65 ? .07 : .1; // 每年得一场大病的机会
  const vigor = a => a < 30 ? 100 : a < 50 ? 100 - (a - 30) * 1.1 : Math.max(-30, 78 - (a - 50) * 1.2 - Math.max(0, a - 55) ** 2 * .15); // 这个年纪撑得住的健康
  const sturdy = (S, p) => { const n = Math.sin((S.seed % 9973) * 12.9 + (+String(p.id).replace(/\D/g, '') || 0) * 78.2) * 43758.5; return (n - Math.floor(n)) * 18 - 9; }; // 各人底子不同，差出前后九年
  function wane(S, p, a) { if (p.body <= 0) return; const v = a < 50 ? vigor(a) : Math.min(78, vigor(Math.max(50, a - sturdy(S, p)))); if (p.mood < 18) p.body -= .8; if (p.body > v) p.body -= (p.body - v) * .12; else if (!p.ill) p.body += a < 30 ? .3 : a < 60 ? .15 : .05; p.body = cap(p.body); }
  /** 重击：扣健康，扣光才去世。挺过来时返回一句话，替掉原来写去世的文字 */
  function blow(S, p, n, cause = '病') { p.body = cap(p.body - n); if (p.body <= 0) { die(S, p, cause); return; } delete p.ill; return `鬼门关前走了一遭，${p.id === S.me ? '你' : p.n}靠着底子硬，到底挺了过来，只是健康大不如前。`; }

  /* ── 一个月 ── */
  /** 品级带来名望：每月自然增长，到品级对应的上限为止；同时抬高家声 */
  function renown(S, p, x) { if (!p.job) return; const g = rankOf(p).g; if (p.fame < g * 9) p.fame = Math.min(g * 9, p.fame + g * .05 * x); else if (g < 10) p.fame -= (p.fame - g * 9) * .003; if (!p.out) S.fame += g * .017 * x * mod(S, 'fame'); }
  function live(S) { // 主角的作息
    const p = me(S), a = age(S, p), s = (p.mood < 25 ? .5 : p.mood < 40 ? .8 : p.mood > 75 ? 1.15 : 1) * (p.body < 25 ? .7 : 1), kid = a < 13, up = k => p.apt[k] * s * tag(p, k) * mod(S, k);
    for (const k of S.focus) {
      if (k === 'work') { if (p.job) { gain(p, 'skill', .8 * up('skill')); if (['army', 'guard'].includes(p.job)) gain(p, 'might', .3); } else { S.money += kid ? .15 : .55; gain(p, 'skill', .2); } p.body -= .45; p.mood -= .95; }
      if (k === 'study') { gain(p, 'learn', (kid ? .55 : .85) * up('learn') * (S.o === 'servant' && S.f.bonded ? .6 : 1)); p.mood -= .55; }
      if (k === 'train') { gain(p, 'might', (kid ? .5 : .85) * up('might')); p.body += .5; p.mood -= .35; }
      if (k === 'social') { gain(p, 'social', (kid ? .5 : .85) * up('social')); if (!kid) { S.money -= Math.min(S.money, .12 + p.rank * .25); gain(p, 'fame', .1); } p.mood += .4; }
      if (k === 'rest') { p.body += 1.9; p.mood += 1.7; }
      if (k === 'family') { p.mood += 1.3; p.bond = cap(p.bond + 2.4); for (const c of kids(S, p)) if (alive(c) && !c.out) { c.mood = cap(c.mood + 1.5); c.bond = cap(c.bond + 1.2); if (age(S, c) >= 4 && age(S, c) < 16) gain(c, 'learn', .15); } }
    }
    renown(S, p, 1);
    p.bond = cap(p.bond - .75 * mod(S, 'bond')); if (a > 40) p.might = Math.max(0, p.might - .08); if (a > 34) p.looks = Math.max(8, p.looks - .05);
    const base = 43 + S.house * 3.5 - (S.debt > 0 ? 5 : 0) + (tag(p, 'mood') * mod(S, 'mood') - 1) * 50 + (spouse(S, p) ? (p.bond - 45) / 8 : 0);
    p.mood = cap(p.mood + (base - p.mood) * .06); wane(S, p, a);
  }
  function grow(S, p) { // 其他家人
    const a = age(S, p), up = k => p.apt[k] * tag(p, k) * mod(S, k) * (k === 'learn' && S.school ? 1.2 : 1) * (.85 + p.bond / 330); p.mood = cap(p.mood + (52 - p.mood) * .05); if (a < 16) p.bond = cap(p.bond - .25); wane(S, p, a);
    if (a >= 4 && a < 16) { const q = p.plan, r = .62; if (q === 'study') { gain(p, 'learn', r * up('learn')); p.mood -= .3; } if (q === 'train') { gain(p, 'might', r * up('might')); p.body = cap(p.body + .2); } if (q === 'craft') gain(p, 'skill', r * up('skill')); if (q === 'social') gain(p, 'social', r * up('social')); if (q === 'play') { p.mood = cap(p.mood + .8); p.body = cap(p.body + .3); gain(p, 'social', .15); } }
    else if (a >= 16 && p.job) { renown(S, p, .6); gain(p, 'skill', .45 * up('skill')); gain(p, 'social', .15); if (rnd(S) < .03) gain(p, 'fame', 3); if (['exam', 'poet', 'medic'].includes(p.job)) gain(p, 'learn', .3 * p.apt.learn); if (['army', 'guard'].includes(p.job)) gain(p, 'might', .3 * p.apt.might); }
  }
  /** 只有近亲才继续添丁，免得旁支无限繁衍：自己、子女、孙辈、兄弟姐妹及其配偶 */
  function near(S, p) { const c = call(S, p); if (c !== '族亲') return !(p.out && /孙/.test(c)); return false; }
  /** 旁人升迁的天花板：多数人止步中途，资质和家世好的能再上一两阶；高官、后妃、天子不会自己冒出来 */
  function npcMay(S, p, r) { let gate = ''; try { gate = r.gate ? r.gate(S, p) : ''; } catch { gate = '不可'; } const best = Math.max(...Object.values(p.apt)); return !gate && (r.g || 1) <= 3 + (best > 1.2 ? 1 : 0) + (best > 1.38 ? 1 : 0) + (S.fame >= 480 ? 1 : 0); }
  function yearly(S, p, lines) {
    for (const k of KEYS) p[k] = Math.round(p[k] * 100) / 100; if (age(S, p) > 40) p.might *= .985; // 其他家人每年一次：升迁、婚配、添丁、去世
    const a = age(S, p), r = nextRank(p), mine = p.fa === S.me || p.mo === S.me;
    if (rnd(S) < shock(a)) { p.body = cap(p.body - (25 + rnd(S) * 45) * (S.f.doctor ? .7 : 1)); if (p.body > 0 && !p.out) lines.push(`${call(S, p)}${p.n}大病一场，身子虚了不少。`); }
    if (p.job && r && p.job !== 'king' && p.job !== 'harem' && a < 62 && rnd(S) < .34 / (1 + (r.g || 1) * .35) && npcMay(S, p, r) && Object.keys(r.need).every(k => k === 'money' ? rnd(S) < .35 : p[k] >= r.need[k] - 6)) { p.rank++; p.since = S.m; p.fame = cap(p.fame + 3); S.fame += (r.g ?? p.rank) * (p.out ? .4 : 1); if (!p.out || mine) { lines.push(`${call(S, p)}${p.n}做了${r.n}。`); note(S, `${p.n}升为${r.n}。`); } }
    if (a >= 16 && a < 60 && !p.job && !mine && p.g === 'm' && !S.f.bonded && p.f.idle !== 1) takeJob(S, p, p.learn > 34 ? 'poet' : p.might > 34 ? 'guard' : p.skill > 20 ? 'craft' : 'farm');
    if (a >= 18 && a < 40 && !p.sp && !mine && !p.f.nowed && rnd(S) < .25) marry(S, p, mates(S, p)[1]);
    const sp = spouse(S, p); if (p.g === 'f' && sp && a < 41 && p.id !== S.me && sp.id !== S.me) { const n = kids(S, p).length; if (n < 5 && near(S, p) && rnd(S) < .28 - n * .055 - (p.out ? .1 : 0)) { const k = birth(S, p, sp); if (!p.out || mine) lines.push(`${call(S, p)}${p.n}生了${k.g === 'f' ? '女儿' : '儿子'}，取名${k.n}。`); } }
  }
  function step(S) {
    if (S.phase !== 'play' || S.ev) return null;
    const lines = [], p = me(S); S.m++;
    live(S); const b = budget(S); S.money += b.net;
    if (S.money < 0) { // 先赊借，借不动了才挨饿
      const lim = credit(S), need = -S.money; S.money = 0;
      if (S.debt + need <= lim) { S.debt += Math.ceil(need); if (month(S) % 3 === 0) lines.push(`入不敷出，赊借度日，已欠 ${Math.round(S.debt)} 两。`); }
      else if (S.trust) { p.mood = cap(p.mood - .5); lines.push('揭不开锅，族田送来了救急的粮。'); }
      else { p.mood = cap(p.mood - 2.5); p.body = cap(p.body - 1.6); lines.push('家里断了炊，靠野菜和邻居接济撑着。'); }
    }
    if (month(S) === 1) { for (const k of ['land', 'shop']) S.w[k] = clamp(S.w[k] * (.9 + rnd(S) * .22) + (1 - S.w[k]) * .15, .6, 1.7); S.fame *= S.fame > 40 ? (S.hall ? .986 : .975) : 1; S.peak = Math.max(S.peak * .995, S.fame); if (S.debt > 0 && S.money > S.debt * 2 + 6) { const n = repay(S); if (n) lines.push(`年关清账，还了 ${n} 两。`); } S.money = Math.round(S.money * 100) / 100; }
    for (const q of living(S)) if (q.id !== S.me) { grow(S, q); if ((S.m - q.b) % 12 === 0) yearly(S, q, lines); if (q.body <= 0 && !q.dead) { const old = age(S, q) >= 60; die(S, q, old ? '寿终' : '病'); lines.push(`${call(S, q)}${q.n}${old ? '油尽灯枯，安详离世' : '身子垮了，没能熬过去'}。`); } }
    const a = age(S, p);
    if ((S.m - p.b) % 12 === 0) { lines.unshift(`你${cn(a)}岁了。`); S.fame += p.fame * .015; if (a === 60) lines.push('儿孙们给你做了花甲寿。'); }
    if (S.shop && month(S) % 3 === 0) { const g = Math.round(budget(S).shop * 3), t = S.shop > 1 ? `${cn(S.shop)}间铺子` : '铺子', w = S.sw || 1; lines.push(w > 1.15 ? `${t}生意兴隆，这一季进账 ${g} 两。` : w < .85 ? `${t}生意冷清，这一季只进账 ${g} 两。` : `${t}这一季进账 ${g} 两。`); const r = rnd(S); S.sw = r < .2 ? .7 : r > .75 ? 1.4 : 1; }
    if (month(S) === 9 && S.land) { const h = S.w.bad > S.m ? .15 : .5 + rnd(S), g = Math.round(S.land * .9 * h * [.8, 1, 1.25][S.rent] * mod(S, 'est')); S.money += g; lines.push(h < .8 ? `今年歉收，只多得 ${g} 两。` : h > 1.2 ? `大丰收！多得 ${g} 两。` : `秋收入仓，多得 ${g} 两。`); }
    if (p.body > 30) p.f.frail = 0; else if (!p.f.frail && p.body > 0) { p.f.frail = 1; lines.push('你的身子一天不如一天。健康耗尽，人就走了。'); }
    if (p.body <= 0) { die(S, p, a >= 60 ? '寿终' : '病'); return lines; }
    // 孕育
    const sp = spouse(S, p), mo = p.g === 'f' ? p : sp, n = kids(S, p).length;
    if (S.f.preg && !sp && p.g === 'm') S.f.preg = 0;
    if (S.f.preg) { if (S.m >= S.f.preg) { S.f.preg = 0; S.q.unshift({ id: 'f_birth', c: { mo: mo.id } }); } }
    else if (sp && mo && !['harem', 'palace'].includes(p.job) && !(mo.job === 'army' && mo.f.mulan) && age(S, mo) >= 17 && age(S, mo) < 43 && n < 7 && rnd(S) < (.042 - n * .007) * (p.bond > 60 ? 1.4 : p.bond < 25 ? .3 : 1)) { S.f.preg = S.m + 9; lines.push(p.g === 'f' ? '你有喜了。' : `${sp.n}有喜了。`); }
    if (a !== S.lastAge) { S.lastAge = a; hooks.year.forEach(f => f(S, p, lines)); }
    hooks.month.forEach(f => f(S, lines));
    if (S.phase === 'play' && !S.ev) draw(S); return lines;
  }

  /* ── 事件 ── */
  const EVS = {}; const reg = l => l.forEach(e => { if (EVS[e.id]) throw new Error('重复事件 ' + e.id); EVS[e.id] = e; });
  const fits = (S, e, v) => {
    if (e.gen1 && S.gen > 1) return false; if (e.a && (v.age < e.a[0] || v.age > e.a[1])) return false;
    if (e.job && !e.job.includes(v.track || 'none')) return false; if (!e.job && STUCK.includes(v.track) && !e.court) return false;
    if (e.m && !e.m.includes(month(S))) return false;
    const last = v.p.seen[e.id]; if (last !== undefined && (e.once || S.m - last < (e.cd || 96))) return false;
    return !e.if || !!e.if(v);
  };
  /** 刚处理完一件事，先清静一个月，让人看看家里；生病和早先埋下的后续不受限 */
  const calm = S => S.m - (S.evAt ?? -99) <= 1;
  /* 影响范围：一件事可以同时牵动几个人。outcome.g = [[范围, { 属性: 增减 }], …] */
  const SCOPE = {
    home: ['全家', S => home(S)], kin: ['全族', S => living(S).filter(p => !p.gone)], couple: ['夫妻', (S, p) => [p, spouse(S, p)]], nest: ['小家', (S, p) => [p, spouse(S, p), ...kids(S, p).filter(q => !q.out)]],
    kids: ['孩子们', (S, p) => home(S).filter(q => age(S, q) < 16 && q.id !== p.id)], young: ['年轻一辈', S => home(S).filter(q => age(S, q) >= 6 && age(S, q) < 30)], sib: ['兄弟姐妹', (S, p) => [p, ...living(S).filter(q => q !== p && (q.fa && q.fa === p.fa || q.mo && q.mo === p.mo))]], elders: ['长辈', S => home(S).filter(q => age(S, q) >= 50)], work: ['当差的几位', S => home(S).filter(q => q.job)],
  };
  const crowd = (S, p, k) => [...new Set(SCOPE[k][1](S, p).filter(q => q && alive(q)))];
  function spread(S, p, g) { return (g || []).map(([k, d]) => { const l = crowd(S, p, k); for (const q of l) for (const a in d) gain(q, a, d[a]); return { n: SCOPE[k][0], c: l.length, who: l.slice(0, 4).map(q => q.n), ids: l.map(q => q.id), d }; }).filter(x => x.c); }
  function draw(S, only) {
    if (only) { const v = view(S), l = Object.values(EVS).filter(e => e.w !== 0 && only(e) && fits(S, e, v)).map(e => ({ e, c: e.pick ? e.pick(S, v) : {} })).filter(x => x.c); if (l.length) { const x = pick(S, l); S.ev = { id: x.e.id, c: x.c }; } return; }
    const p = me(S);
    while (S.q.length) { const i = S.q.findIndex(q => !q.at || q.at <= S.m); if (i < 0) break; const [q] = S.q.splice(i, 1), e = EVS[q.id]; if (e && (!e.valid || e.valid(S, q.c, view(S)))) { S.ev = { id: q.id, c: q.c || {} }; return; } }
    const v = view(S), a = v.age, w = S.w;
    if (a >= 14 && !p.f.nun && S.m - (w.at || 0) > 18 && rnd(S) < .022) { // 天下大事
      const l = ['h_drought', 'h_plague', 'h_war', 'h_throne', 'h_reform'].filter(id => S.m - (w.last[id] ?? -999) > (id === 'h_throne' ? 200 : 130) && !(id === 'h_throne' && (p.job === 'king' || S.f.royal)));
      if (p.job !== 'harem' && l.length) { const id = pick(S, l); w.at = w.last[id] = S.m; if (id === 'h_reform') S.q.push({ id: 'h_purge', at: S.m + 60, c: {} }); S.ev = { id, c: {} }; return; }
    }
    if (calm(S) || rnd(S) > (a < 13 ? .14 : .17)) return;
    let pool = Object.values(EVS).filter(e => e.w !== 0 && fits(S, e, v)).map(e => ({ e, c: e.pick ? e.pick(S, v) : {} })).filter(x => x.c);
    if (!pool.length) return;
    const wt = x => (x.e.w || 1) * (/[2-9b]$/.test(x.e.id) && x.e.once ? 3 : 1); let t = rnd(S) * pool.reduce((s, x) => s + wt(x), 0), i = 0; while (i < pool.length - 1 && (t -= wt(pool[i])) > 0) i++;
    S.ev = { id: pool[i].e.id, c: pool[i].c };
  }
  function current(S) {
    if (!S.ev) return null; const e = EVS[S.ev.id], c = S.ev.c, v = view(S);
    const opts = val(e.opts, v, c).map((o, i) => ({ o, i })).filter(({ o }) => !o.if || o.if(v, c)).map(({ o, i }) => { const cost = Math.round(val(o.cost, v, c) || 0); return { i, t: val(o.t, v, c), cost, p: o.p ? clamp(o.p(v, c) + (p => (p.mood - 50) / 400)(me(S)) + (D.buffAdd ? D.buffAdd(S, 'luck') : 0), .05, .97) : null, off: cost > S.money, end: !!(o.ok.end && !SOFT[o.ok.end]) }; });
    return { id: e.id, stage: val(e.stage, v, c), title: fix(S, val(e.title, v, c).replace(/^.* · /, '')), text: fix(S, val(e.text, v, c)), opts };
  }
  const fix = (S, x) => x.replace(/改元景和/g, '改元' + REIGN[(S.w.r + (EVS[S.ev?.id]?.id === 'h_throne' ? 1 : 0)) % REIGN.length]);
  // 这些旧结局在新版里不结束人生，而是改变身份
  const SOFT = { emperor: (S, p) => crown(S, p), marquis: (S, p) => { S.fame += 220; p.f.marquis = 1; S.money += 300; note(S, '受封侯爵。'); } };
  function crown(S, p) { takeJob(S, p, 'king'); if (!S.f.royal) S.fame += 500; S.house = 4; p.f.king1 = S.m; S.f.royal = S.sur; S.w = { ...S.w, r: S.w.r + 1, y: Math.floor(S.m / 12) }; S.q = S.q.filter(q => /^f_/.test(q.id)); note(S, `登基，改元${reignName(S)}。`); }
  function choose(S, i) {
    const c = S.ev && S.ev.c, q = current(S), o1 = q && q.opts.find(x => x.i === i); if (!o1 || o1.off) return null;
    const p = me(S), e = EVS[S.ev.id], v = view(S), o = val(e.opts, v, c)[i], win = o1.p === null || rnd(S) < o1.p, r = win ? o.ok : o.no;
    let x = fix(S, val(r.x, v, c)); S.money -= o1.cost; const d = apply(S, p, r.d, e.old ? .55 : 1, v), g = spread(S, p, r.g); if (o1.cost) d.money = (d.money || 0) - o1.cost;
    Object.assign(p.f, val(r.f, v) || {}); p.seen[e.id] = S.evAt = S.m; p.last = [e.id, ...(p.last || [])].slice(0, 5); S.ev = null;
    if (e.once || e.big) note(S, `${q.title}：${o1.t}。`);
    if (r.do) { const y = r.do(S, p, c, root.Life); if (typeof y === 'string') x = y; }
    if (r.hei && root.Life.scheme) root.Life.scheme(S, p, r.hei); if (r.bf && root.Life.give) root.Life.give(S, r.bf);
    if (e.id === 'h_drought') S.w.bad = S.m + 14;
    if (e.id === 'h_throne' && !S.f.royal) { S.w.r++; S.w.y = Math.floor(S.m / 12); }
    if (r.end) { if (SOFT[r.end]) SOFT[r.end](S, p); else { p.fin = r.end; die(S, p, '归隐'); } }
    else if (r.die) die(S, p, r.die); else if (S.phase === 'dead') { /* 远嫁等：已离场 */ } else if (p.body <= 0) die(S, p, '病');
    return { title: q.title, x, d, g, stage: q.stage, rise: r.rise && win ? 1 : 0 };
  }

  /* ── 身后 ── */
  function ending(S, p = me(S)) {
    const v = view(S, p), e = (p.fin && D.LIFE_ENDS.find(x => x.id === p.fin)) || D.LIFE_ENDS.find(x => !x.fin && x.if(v)) || { id: 'plain', name: '寻常一生', x: '来过，活过，也被人记得过。' }, more = D.MORE.filter(([k]) => p.f[k]).map(x => x[1]), t = T(p), tier = t ? p.rank / t.ranks.length : 0, ks = kids(S, p);
    if (ks.length) more.unshift(`膝下${cn(ks.length)}个孩子，活到成年的有${cn(ks.filter(k => age(S, k) >= 16).length)}个。`);
    const g = t ? rankOf(p).g ?? tier * 7 : 0, a = age(S, p), up = S.fame - (S.fame0 ?? 0);
    const score = clamp(Math.round(6 + (e.b || 0) * .7 + g * 2.4 + p.fame * .15 + Math.min(7, Math.log2(1 + S.money) * .65) + Math.min(9, a / 8) + Math.min(6, ks.filter(alive).length * 1.3) + p.mood * .06 + clamp(up / 40, -4, 7) + (p.job === 'king' ? 6 : 0) - (S.debt > 30 ? 4 : 0) - (a < 25 ? 6 : 0)), 1, 100);
    return { id: e.id, name: e.name, x: val(e.x, v), more, score, grade: score >= 85 ? '青史留名' : score >= 68 ? '不负此生' : score >= 48 ? '有所成就' : score >= 28 ? '平平淡淡' : '籍籍无名' };
  }
  const line = (S, id, seen = new Set()) => { for (const k of all(S)) if ((k.fa === id || k.mo === id) && !seen.has(k.id)) { seen.add(k.id); line(S, k.id, seen); } return seen; };
  function heirs(S) {
    const p = me(S), own = line(S, p.id), near = line(S, p.fa || p.mo || ''), first = line(S, S.first), sc = h => (own.has(h.id) ? 0 : near.has(h.id) ? 1 : 2) * 100 + (h.out ? 40 : 0) - Math.min(30, age(S, h)) - (h.fa === p.id || h.mo === p.id ? 30 : 0);
    return living(S).filter(h => own.has(h.id) || near.has(h.id) || first.has(h.id)).sort((a, b) => sc(a) - sc(b)).slice(0, 6);
  }
  function inherit(S, id) {
    const old = me(S), e = ending(S); let h = id === 'adopt' ? null : P(S, id);
    if (id === 'adopt') { S.money -= Math.min(40, Math.round(S.money)); S.fame *= .85; h = person(S, { b: S.m - 12 * 9, learn: 10, might: 8, social: 12, fa: old.g === 'm' ? old.id : undefined, mo: old.g === 'f' ? old.id : undefined }); }
    if (!alive(h)) return null;
    S.lives.push({ n: old.n, a: age(S, old), t: title(S, old), e: e.name, s: e.score }); const royal = old.job === 'king' || (old.f.dowager && old.f.heir === h.id);
    if (h.out) { h.out = 0; if (spouse(S, h)) spouse(S, h).out = 0; for (const k of kids(S, h)) k.out = 0; }
    S.me = h.id; S.gen++; S.phase = 'play'; S.q = []; S.ev = null; S.f.preg = 0; S.f.mourn = 0; S.focus = age(S, h) < 13 ? ['study', 'rest'] : ['work', 'family']; S.lastAge = age(S, h); S.fame *= royal ? 1 : .9; S.fame0 = S.fame; h.f.nowed = 0;
    prune(S);
    hooks.heir.forEach(f => f(S, h, old));
    note(S, `${h.n}当家，是为第${cn(S.gen)}代。`); if (royal) { crown(S, h); }
    return h;
  }
  /** 换代时只留近亲；其余旁支从此不再往来 */
  function prune(S) {
    const u = me(S), keep = new Set([u.id, S.first]), par = [u.fa, u.mo].filter(Boolean); par.forEach(i => { keep.add(i); const x = P(S, i); if (x) [x.fa, x.mo].forEach(j => j && keep.add(j)); });
    for (const p of all(S)) if (par.includes(p.fa) || par.includes(p.mo)) keep.add(p.id);
    line(S, u.id).forEach(i => keep.add(i)); for (const p of all(S)) if (par.some(i => line(S, i).has(p.id)) && !p.dead) keep.add(p.id);
    [...keep].forEach(i => { const x = P(S, i); if (x && x.sp) keep.add(x.sp); });
    for (const id of Object.keys(S.ppl)) if (!keep.has(id)) delete S.ppl[id];
    for (const p of all(S)) for (const k of ['fa', 'mo', 'sp']) if (p[k] && !S.ppl[p[k]]) p[k] = null;
    if (!S.ppl[S.first]) S.first = u.id;
  }
  const over = S => { const e = ending(S), p = me(S); if (S.phase !== 'over') { S.lives.push({ n: p.n, a: age(S, p), t: title(S, p), e: e.name, s: e.score }); S.phase = 'over'; } };

  root.Life = { norm, mod, tag, price, credit, borrow, repay, hooks, actions, doAction, prune, near, lackText, lacks, chance, create, step, draw, choose, current, view, apply, reg, EVS, me, P, age, alive, all, living, kids, spouse, call, title, rankOf, nextRank, clan, date, month, cn, promo, rise, jobs, seekJob, takeJob, quit, budget, ledger, SHOPIN, flow, estate, buy, mates, mateText, marry, birth, die, crown, ending, heirs, inherit, over, note, rnd, pick, person, adult, vigor, blow, STAT, KEYS, FOCUS, PLAN, BIRTH, GOOD, LOW, born, calm, SCOPE, crowd, spread, GIVEN, SUR, CLAN, MATE, SOFT };
})(typeof window === 'undefined' ? globalThis : window);
