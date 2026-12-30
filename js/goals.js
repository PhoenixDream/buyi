/* 经营目标、成就、二回目。在 auto.js（与 funny.js）之后、main.js 之前加载。
 * 存档新增：S.m0 起始月；S.due 到期待评定；S.duef 已到期过；S.vows 志愿 [{id,done}]；S.tk 统计；S.nf 待提示的成就；S.got 本局新成就；S.yrs 年度小结；S.world 世道；S.ng 周目；S.tax 继承越多开销越大；S.rep 评定只算一次。
 * localStorage：buyi.feats 成就；buyi.luck 福泽点；buyi.ng {n 完成局数, past 前世家人}。 */
(function (root) {
  const L = root.Life, D = root.DATA, O = { step: L.step, choose: L.choose, create: L.create, promo: L.promo, rise: L.rise, jobs: L.jobs, seekJob: L.seekJob }, YEARS = 60;
  const mem = {}, st = { get(k, d) { try { return JSON.parse(root.localStorage.getItem(k)) ?? d; } catch { return mem[k] ?? d; } }, set(k, v) { mem[k] = v; try { root.localStorage.setItem(k, JSON.stringify(v)); } catch { /* Node 或隐私模式：只记在内存里 */ } } };
  const kin = S => L.living(S).filter(p => !L.gone(p)), gong = p => L.Exam ? L.Exam.gong(p) : 0, y0 = S => Math.floor(S.m0 / 12), end = S => (y0(S) + YEARS) * 12 - 1;
  const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ h >>> 13) >>> 0; };

  /* ── 统计：每月看一眼全家，只记最高值与次数 ── */
  const tk = S => S.tk = S.tk || { land: 0, shop: 0, house: 0, fame: 0, money: 0, pop: 0, gong: 0, off: 0, top: 0, line: 0, old: 0, read: 0, young: 0, dead: 0, div: 0, wed: 0, born: 0, debt: 0, poor: 0, jobs: {}, ev: {}, sick: [], bad: 0, lose: 0, force: 0, forceNo: 0, ids: {}, spent: 0 };
  const depth = S => { const l = kin(S), ids = new Set(l.map(p => p.id)); let m = 1; for (const p of l) { let d = 1, q = p; for (let i = 0; i < 6; i++) { const u = [q.fa, q.mo].find(x => ids.has(x)); if (!u) break; q = S.ppl[u]; d++; } m = Math.max(m, d); } return m; };
  const officer = p => p.job === 'king' ? 10 : ['exam', 'army'].includes(p.job) && L.rankOf(p).pin ? L.rankOf(p).g || 0 : 0;
  function look(S) {
    const t = tk(S), l = kin(S), up = (k, v) => { if (v > t[k]) t[k] = v; };
    up('land', S.land); up('shop', S.shop); up('house', S.house); up('fame', S.fame); up('money', S.money); up('pop', l.length); up('debt', S.debt || 0); up('line', depth(S)); up('read', l.filter(p => (p.f.xue || 0) >= 24 || gong(p) >= 3 || p.learn >= 45).length); t.poor = S.money < 1 ? t.poor + 1 : 0;
    for (const p of l) { up('gong', gong(p)); up('off', officer(p)); up('old', L.age(S, p)); if (p.job) { t.jobs[p.job] = Math.max(t.jobs[p.job] || 0, p.rank); const n = D.TRACKS[p.job].ranks.length; if (p.rank === n && p.job !== 'king') t.top = 1; } }
    for (const p of L.all(S)) { const o = t.ids[p.id] = t.ids[p.id] || { b: p.b >= S.m0 ? 1 : 0 }; if (o.b === 1) { t.born++; o.b = 2; } if (p.dead && !o.d) { o.d = 1; if (p.dead >= S.m0) { t.dead++; if (L.age(S, p) < 14) t.young++; } } if (p.sp && o.s !== p.sp) { if (o.s !== undefined || L.age(S, p) < 45) t.wed += .5; o.s = p.sp; } if (p.f.divorced && !o.v) { o.v = 1; t.div += .5; } }
  }
  const skilled = (S, r) => Object.values(tk(S).jobs).filter(x => x >= r).length, ch = S => tk(S);

  /* ── 志愿：每档各抽一个 ── now 现值，max 目标；end 表示到期才算数；w 各出身的倾向 */
  const VOW = {
    land6: [1, '薄田六十亩', '手里有粮，心里不慌', 6, S => ch(S).land, { farm: 4 }], house1: [1, '搬出茅屋', '下雨天不用再挪床', 1, S => ch(S).house, {}], pop10: [1, '十口之家', '开饭要喊两遍', 10, S => ch(S).pop, { farm: 2 }], read3: [1, '六个读书人', '家里终于有人看得懂告示', 6, S => ch(S).read, { poet: 4 }],
    fame130: [1, '殷实之家', '街坊开始叫你们「府上」', 190, S => ch(S).fame, { servant: 3 }], old62: [1, '七十岁的寿星', '有人能活到把事情想通', 70, S => ch(S).old, {}], money250: [1, '四百两家底', '夜里起来数了两遍，数目还不一样', 400, S => ch(S).money, { trade: 4 }], pro3: [1, '两位行家', '两种行当，各有人做到第三级', 2, S => skilled(S, 3), { craft: 4, army: 2 }],
    land12: [2, '良田百亩', '站在地头，望不到另一头', 10, S => ch(S).land, { farm: 4 }], shop1: [2, '街上有间铺', '招牌上写着自家的姓', 1, S => ch(S).shop, { trade: 4, craft: 2 }], fame220: [2, '半个乡绅', '县里的事，偶尔有人来问你们的意思', 330, S => ch(S).fame, { servant: 3 }], ju: [2, '出一位举人', '从此有人见官不跪，还有人抢着送田', 4, S => ch(S).gong, { poet: 4 }],
    old69: [2, '七十三岁的老人', '老话说是道坎，迈过去再说', 73, S => ch(S).old, {}], pro4: [2, '名动一行', '任一行当做到第五职', 5, S => Math.max(0, ...Object.values(ch(S).jobs)), { craft: 4, army: 2 }], pop15: [2, '二十五口人', '过年得借邻居的凳子', 25, S => ch(S).pop, {}], three: [2, '三行三老', '三种行当，各有人做到第四职', 3, S => skilled(S, 4), { craft: 2 }],
    land20: [3, '良田百六十亩', '一天走不完自家的田埂', 16, S => ch(S).land, { farm: 4 }], shop3: [3, '三间铺面', '半条街都认得你家的伙计', 3, S => ch(S).shop, { trade: 4 }], fame360: [3, '一县之望', '说亲的人从东门排到西门', 460, S => ch(S).fame, { servant: 3 }], jin: [3, '出一位进士', '祖坟这回冒的真是青烟', 6, S => ch(S).gong, { poet: 4 }],
    off7: [3, '朝中有人', '家里有人做到知州或指挥使以上', 6, S => ch(S).off, { army: 4 }], doc3: [3, '悬壶名家', '出一位名医', 3, S => ch(S).jobs.medic || 0, {}], house2: [3, '搬进宅院', '孩子躲猫猫，找了半天', 2, S => ch(S).house, {}], top: [3, '登峰造极', '任一行当做到顶', 1, S => ch(S).top, { craft: 4 }], alive: [3, '一个也不少', '六十年里，没有孩子夭折', 1, S => ch(S).young ? 0 : 1, {}, 1],
    rich: [3, '九百两家底', '数银子数到手抽筋', 900, S => ch(S).money, { trade: 3 }], five: [3, '五行俱全', '五种行当，各有人做到第三级', 5, S => skilled(S, 3), {}], line4: [3, '四代同堂', '最小的那个，管最老的叫不清楚', 4, S => ch(S).line, {}], hall: [3, '立起祠堂', '祖宗也该有间不漏雨的屋子', 1, S => S.hall ? 1 : 0, {}],
  };
  const male = S => L.living(S).some(p => p.g === 'm');
  function pickVows(S) { // 不推进存档随机数，三档各一
    const used = new Set(), kindOf = k => k.replace(/\d+$/, '').replace(/^(ju|jin)$/, 'gong').replace(/^(money|rich)$/, 'cash').replace(/^(five|three)$/, 'pro'); return [1, 2, 3].map(t => { const l = Object.keys(VOW).filter(k => VOW[k][0] === t && k !== 'line4' && !used.has(kindOf(k)) && !(k === 'off7' && !male(S)) && (VOW[k][6] || VOW[k][4](S) < VOW[k][3])); let sum = l.reduce((n, k) => n + 1 + (VOW[k][5][S.o] || 0), 0), r = hash(`${S.seed0 ?? S.seed}/${S.o}/${t}/${S.ng || 0}`) % 10000 / 10000 * sum, i = 0; while (i < l.length - 1 && (r -= 1 + (VOW[l[i]][5][S.o] || 0)) >= 0) i++; used.add(kindOf(l[i])); return { id: l[i], done: 0 }; });
  }
  const over = S => S.m >= end(S);
  const vows = S => (S.vows || []).filter(v => VOW[v.id]).map(v => { const [tier, n, x, max, now, , late] = VOW[v.id], c = Math.min(max, Math.floor(now(S))); return { id: v.id, n, x, now: c, max, tier, late: !!late, done: !!v.done || (c >= max && (!late || over(S))) }; });
  const term = S => ({ year: Math.max(1, Math.floor(S.m / 12) - y0(S) + 1), of: YEARS, left: Math.max(0, end(S) - S.m), over: over(S) });

  /* ── 成就 ── [名字, 说明, 判定, 隐藏] */
  const n = (S, ...ids) => ids.reduce((a, i) => a + (tk(S).ev[i] || 0), 0), job = (j, r) => S => (tk(S).jobs[j] || 0) >= r, CAT = ['家业', '人丁', '功名', '情义', '奇趣'];
  const F = [
    { free: ['自由身', '赎回全家的卖身契', S => S.o === 'servant' && !S.f.bonded], land10: ['百亩之家', '田产达到一百亩', S => tk(S).land >= 10], land40: ['田连阡陌', '田产达到四百亩', S => tk(S).land >= 40], shop3: ['三家分号', '开到三间铺', S => tk(S).shop >= 3], shop10: ['半城招牌', '开到十间铺', S => tk(S).shop >= 10], house2: ['不漏雨了', '搬进宅院', S => tk(S).house >= 2], house4: ['侯门似海', '住进府邸', S => tk(S).house >= 4], m1000: ['千两之家', '存银过千两', S => tk(S).money >= 1000], m5000: ['银子压手', '存银过五千两', S => tk(S).money >= 5000], back: ['债清一身轻', '欠过五十两以上，又还清', S => tk(S).debt >= 50 && !(S.debt > 0)], bless5: ['祖宗偏心', '得过五重祖荫', S => Object.values(S.bless || {}).reduce((a, b) => a + b, 0) >= 5] },
    { pop10: ['十口之家', '在世家人满十口', S => tk(S).pop >= 10], pop20: ['开枝散叶', '在世家人满二十口', S => tk(S).pop >= 20], line4: ['四代同堂', '四代人同时在世', S => tk(S).line >= 4], line5: ['五世其昌', '五代人同时在世', S => tk(S).line >= 5, 1], old80: ['耄耋', '有人活过八十', S => tk(S).old >= 80], old90: ['阎王忘了', '有人活过九十', S => tk(S).old >= 90, 1], born10: ['稳婆的常客', '添丁十口', S => tk(S).born >= 10], gen3: ['三代当家', '家业传到第三代', S => S.gen >= 3], gen5: ['五代不绝', '家业传到第五代', S => S.gen >= 5], safe: ['一个也不少', '到期时没有孩子夭折，且添过五口', S => over(S) && !tk(S).young && tk(S).born >= 5] },
    { nine: ['九千岁', '家里有人权倾朝野', S => !!S.f.nine, 1], gong: ['宫斗冠军', '家里有人和柳贵妃斗到了最后', S => !!S.f.gong], mulan: ['安能辨我是雄雌', '家里有女子从军', S => !!S.f.mulan], xiu: ['见官不跪', '家里出了秀才', S => tk(S).gong >= 3], ju: ['孝廉门第', '家里出了举人', S => tk(S).gong >= 4], jin: ['金榜题名', '家里出了进士', S => tk(S).gong >= 6], guan: ['吃上皇粮', '家里出了品官', S => tk(S).off >= 1], xiang: ['位极人臣', '有人做到内阁首辅', job('exam', 9), 1], jiang: ['镇守一方', '有人做到总兵', job('army', 6), 1], king: ['这椅子硌得慌', '家里出了皇帝', S => !!tk(S).jobs.king, 1], hou: ['母仪天下', '家里出了皇后', job('harem', 6), 1], top: ['祖师爷点头', '任一行当做到顶', S => !!tk(S).top], wuhang: ['五行俱全', '五种行当各有人做到第三级', S => skilled(S, 3) >= 5], fame480: ['名门望族', '家声达到望族', S => tk(S).fame >= 480], fame1300: ['门阀', '家声达到门阀', S => tk(S).fame >= 1300, 1] },
    { love: ['白首', '当家人与配偶情分满九十', S => { const p = L.me(S); return !!L.spouse(S, p) && p.bond >= 90; }], hall: ['慎终追远', '建起祠堂', S => !!S.hall], rule3: ['家有家规', '立下三条家训', S => Object.values(S.rules || {}).filter(Boolean).length >= 3], nurse: ['药罐子会', '照料好五场病', S => tk(S).cured >= 5], split: ['一别两宽', '家里有人和离', S => tk(S).div >= 1], split3: ['缘分是流水', '六十年内和离三次', S => tk(S).div >= 3 && S.m <= end(S), 1], joy: ['一屋子笑声', '五口以上，平均心情过八十', S => { const l = kin(S).filter(p => !p.out); return l.length >= 5 && l.reduce((a, p) => a + p.mood, 0) / l.length >= 80; }], kind: ['寒门读书声', '交不起束脩，仍留在学堂', S => !!tk(S).keep], adopt: ['灯又亮了', '过继一个孩子当家', S => !!tk(S).adopt], quit: ['成全', '同意家人不读书了', S => !!tk(S).quit, 1] },
    { buff3: ['三喜临门', '同时走着三样好运', S => (S.buff || []).filter(b => D.BUFF[b.id] && D.BUFF[b.id].good && b.till > S.m).length >= 3], bad3: ['喝凉水都塞牙', '同时倒着三样霉', S => (S.buff || []).filter(b => D.BUFF[b.id] && !D.BUFF[b.id].good && b.till > S.m).length >= 3, 1], heik: ['那位', '家里有人坐稳了暗处的椅子', S => !!S.f.heiking, 1], sick3: ['大夫办了月卡', '一年之内，家里三个人病倒', S => tk(S).sick.length >= 3 && tk(S).sick.slice(-3)[0] > S.m - 12], fail3: ['孙山的邻居', '全家连续三次落第', S => tk(S).lose >= 3], force3: ['头铁', '强求失败三次', S => tk(S).forceNo >= 3], force: ['瞎猫碰上死耗子', '强求居然成了', S => tk(S).force >= 1], bad5: ['喝凉水都塞牙', '连着五次搏运气，全没成', S => tk(S).worst >= 5, 1], poor: ['老鼠含泪搬家', '连着三个月，家里掏不出一两银子', S => tk(S).poor >= 3], owe: ['债主比亲戚多', '欠债过百两', S => tk(S).debt >= 100], hens: ['鸡飞鸭跑', '管过邻家的鸡，也放过自家的鸭', S => n(S, 'z_hen') && n(S, 'z_chore'), 1], cat: ['猫奴世家', '收留过那只橘猫', S => L.all(S).some(p => p.f.i_cat), 1], no10: ['下次一定', '机会找上门，推掉十次', S => tk(S).no >= 10], lazy: ['躺平祖师', '一年里推掉五次机会', S => (tk(S).nos || []).length >= 5 && tk(S).nos.slice(-5)[0] > S.m - 12, 1], monk: ['六根清净', '有人出家做到住持', job('monk', 4), 1], cook: ['御膳房来的', '有人做到御厨', job('cook', 5), 1], again: ['再来一世', '开始第二回目', S => (S.ng || 0) >= 1], luan: ['乱世布衣', '在乱世里撑满六十年', S => S.world === 'luan' && over(S), 1] },
  ];
  const FL = F.flatMap((o, c) => Object.entries(o).map(([id, a]) => ({ id, n: a[0], x: a[1], ok: a[2], hide: !!a[3], cat: CAT[c] })));
  function check(S) {
    look(S); for (const v of vows(S)) if (v.done && !v.late) S.vows.find(x => x.id === v.id).done = S.vows.find(x => x.id === v.id).done || S.m;
    const has = st.get('buyi.feats', {}); let ch = 0; S.got = S.got || []; for (const f of FL) if (!S.got.includes(f.id) && f.ok(S)) { S.got.push(f.id); if (!has[f.id]) { has[f.id] = 1; ch = 1; (S.nf = S.nf || []).push(f.id); (S.fresh = S.fresh || []).push(f.id); } } if (ch) st.set('buyi.feats', has);
  }
  const view = f => ({ id: f.id, n: f.n, x: f.x, cat: f.cat, hide: f.hide }), feats = () => { const has = st.get('buyi.feats', {}); return FL.map(f => ({ ...view(f), got: !!has[f.id] })); };
  const newFeats = S => { const l = (S.nf || []).map(i => FL.find(f => f.id === i)).filter(Boolean).map(view); S.nf = []; return l; };

  /* ── 世道与继承 ── live 用度；ill 每月多病一场的机会；bad 每月添灾；rise 升迁与入行的折扣 */
  const WORLD = {
    tai: { n: '太平', x: '用度省一成。想慢慢看风景，就选它', mult: .6, at: 0, live: .9, ill: 0, bad: 0, rise: 1 }, xun: { n: '寻常', x: '不好不坏的年景', mult: 1, at: 0, live: 1, ill: 0, bad: 0, rise: 1 },
    shi: { n: '多事', x: '物价涨，病也多，升迁更难', mult: 1.5, at: 1, live: 1.25, ill: .008, bad: .003, rise: .85 }, luan: { n: '乱世', x: '三天两头出事，活下来就是本事', mult: 2.2, at: 2, live: 1.5, ill: .016, bad: .007, rise: .7 },
  };
  const ng = () => st.get('buyi.ng', { n: 0 }), worlds = () => Object.entries(WORLD).map(([id, w]) => ({ id, n: w.n, x: w.x, mult: w.mult, open: ng().n >= w.at, at: w.at })), W = S => { const w = WORLD[S.world] || WORLD.xun, t = tide(S); return { ...w, live: w.live + t.live, rise: w.rise * t.rise, ill: w.ill + t.ill, bad: w.bad + t.bad }; };
  /** 出身带来的起落。好人家：头八年用度省一成，之后三十年里开销涨到多四成五，升迁更难，是非更多；苦人家：头五年有人帮衬，用度省四成，到第十二年恢复正常 */
  function tide(S) {
    const y = (S.m - (S.m0 ?? S.m)) / 12; if (L.GOOD[S.o]) { const k = Math.max(0, Math.min(1, (y - 8) / 27)); return { live: y < 8 ? -.1 : k * .45, rise: 1 - k * .2, ill: k * .006, bad: k * .004 }; }
    return { live: L.LOW[S.o] ? -.4 * Math.max(0, Math.min(1, (12 - y) / 7)) : 0, rise: 1, ill: 0, bad: 0 };
  }
  const apt = (p, k, v) => { p.apt[k] = Math.min(1.6, p.apt[k] + v); }, folk = S => L.living(S), par = S => { const p = L.me(S); return [p.fa, p.mo].map(i => S.ppl[i]); };
  const trade = (id, nm, x) => ({ n: nm, x, cost: 4, max: 1, go: S => { S.f.kin = { ...(S.f.kin || {}), [id]: 1 }; const f = par(S)[0]; if (!L.GOOD[S.o] && D.TRACKS[id].who.includes('m') && !S.f.bonded) { L.takeJob(S, f, id); f.skill = Math.max(f.skill, 26); } } });
  const PERK = {
    lot: { n: '上上签', x: '赌出身时，投到好人家的机会加两成', cost: 3, max: 3, go: () => {} },
    silver: { n: '压箱底的银子', x: '开局多二十五两', cost: 2, max: 3, go: (S, k) => { S.money += 25 * k; } }, land: { n: '祖坟边的薄田', x: '开局有田十亩', cost: 3, max: 2, no: S => S.f.bonded, go: (S, k) => { S.land += k; } }, house: { n: '一处老宅', x: '开局住瓦房，屋檐下有燕子', cost: 3, max: 1, no: S => S.f.bonded, go: S => { S.house = Math.max(1, S.house); } },
    book: { n: '祖上藏书', x: '孩子们学识加六，读书资质略高', cost: 4, max: 2, go: (S, k) => folk(S).forEach(p => { if (L.age(S, p) < 14) { p.learn += 6 * k; apt(p, 'learn', .06 * k); } }) }, craft: { n: '祖传手艺', x: '全家本业资质略高，父亲本业加十', cost: 4, max: 2, go: (S, k) => { folk(S).forEach(p => apt(p, 'skill', .06 * k)); par(S)[0].skill += 10 * k; } }, fist: { n: '一本破拳谱', x: '孩子们武艺加六，健康加五', cost: 3, max: 2, go: (S, k) => folk(S).forEach(p => { if (L.age(S, p) < 14) { p.might += 6 * k; p.body = Math.min(100, p.body + 5 * k); } }) },
    name: { n: '还没忘的好名声', x: '开局家声加三十', cost: 3, max: 2, go: (S, k) => { S.fame += 30 * k; S.peak = S.fame; } }, soul: { n: '前世的家人', x: '上一局最出色的那位，把资质和长相带给你', cost: 6, max: 1, go: (S, k, o, from) => { const p = L.me(S), q = from || ng().past; if (q) { for (const a in q.apt) p.apt[a] = Math.max(p.apt[a], Math.min(1.5, q.apt[a])); if (q.gene) p.gene = q.gene.slice(); p.f.soul = q.n; L.note(S, `眉眼之间，像极了${q.n}。`); } } },
    box: { n: '家传木匣', x: '当家人二十岁时打开，里头的东西说不准', cost: 3, max: 1, go: S => { S.f.box = S.m + 14 * 12; } }, luck: { n: '灶王爷多吃了糖', x: '祭祖来得早，头一样祖荫提前到手', cost: 3, max: 1, go: S => { S.blessAt = S.m + 6; } }, sib: { n: '多一双筷子', x: '开局多一个兄弟姐妹', cost: 2, max: 2, go: (S, k) => { const [f, m] = par(S); for (let i = 0; i < k; i++) L.person(S, { fa: f.id, mo: m.id, b: S.m - 14 - i * 34 }); } },
    med: trade('medic', '药铺的门路', '父亲开局是药铺学徒，日后行医有门路'), shopk: trade('trade', '货栈的门路', '父亲开局跑买卖'), stove: trade('cook', '后厨的门路', '父亲开局在后厨，全家不愁一口热的'), boat: trade('boat', '码头的门路', '父亲开局上船，家里常有鱼腥味'),
  };
  /** 赌出身的机会：up 更好，low 更差，其余是普通人家。上上签每支把 up 加两成 */
  const lot = (pk, again) => { const up = Math.min(.95, (again ? .35 : .3) + .2 * Math.min(3, (pk && pk.lot) || 0)); return { up, low: (1 - up) * .4 }; };
  function bet(o, pk, again) {
    if (!o.bet) return o; const w = lot(pk, again), h = hash(`lot/${o.seed}`) % 10000 / 10000, take = (l, r) => ({ ...o, o: l[Math.min(l.length - 1, Math.floor(r * l.length))] });
    return h < w.up ? take(Object.keys(L.GOOD), h / w.up) : h < w.up + w.low ? take(Object.keys(L.LOW), (h - w.up) / w.low) : take(Object.keys(L.BIRTH), (h - w.up - w.low) / (1 - w.up - w.low));
  }
  const JOBS = ['med', 'shopk', 'stove', 'boat'], price = (id, k) => PERK[id].cost * k * (k + 1) / 2, perkCost = o => Object.entries(o || {}).reduce((a, [id, k]) => a + (PERK[id] && k > 0 ? price(id, Math.min(k, PERK[id].max)) : 0), 0);
  const perks = () => Object.entries(PERK).map(([id, p]) => ({ id, n: p.n, x: p.x, cost: p.cost, max: p.max, group: JOBS.includes(id) ? 'job' : '' })), luck = () => st.get('buyi.luck', 0);
  function begin(S, seed) { S.seed0 = seed; S.world = S.world || 'xun'; tk(S); look(S); S.vows = pickVows(S); weigh(S); S.yr = { money: S.money, fame: S.fame, pop: kin(S).length }; return S; }
  function weigh(S) { S.load = Math.round((W(S).live - 1 + (S.tax || 0)) * 1000) / 1000; } // 世道、出身、继承带来的开销，记进每月用度
  const create = o => begin(O.create(bet(o)), o.seed);
  /** 福泽不够或门路选了两样时返回 null */
  function createNG(o, { perks: pk = {}, world = 'xun', from } = {}) {
    const cost = perkCost(pk); if (cost > luck() || Object.keys(pk).filter(k => JOBS.includes(k) && pk[k]).length > 1 || !WORLD[world] || ng().n < WORLD[world].at) return null; st.set('buyi.luck', luck() - cost);
    o = bet(o, pk, 1); const S = O.create(o); S.ng = Math.max(1, ng().n); S.world = world; S.perks = {}; for (const [id, k] of Object.entries(pk)) if (PERK[id] && k > 0 && !(PERK[id].no && PERK[id].no(S))) { const c = Math.min(k, PERK[id].max); PERK[id].go(S, c, o, from); S.perks[id] = c; } S.tax = Math.min(.4, cost * .012); return begin(S, o.seed);
  }

  /* 升迁与入行：世道越乱越难。先按折扣拦一道，再走原来的判定 */
  const cutP = S => W(S).rise, promo = (S, p) => { const q = O.promo(S, p); if (q) q.p *= cutP(S); return q; }, jobs = (S, p) => O.jobs(S, p).map(j => ({ ...j, p: j.p * cutP(S) }));
  const block = (S, cost) => { const p = L.me(S); p.tried = S.m; S.money -= cost || 0; return { title: '世道不济', x: L.pick(S, ['文书递上去，回音是一场大雨。衙门漏了，你的名字正好在漏处。', '说好的位置，忽然多出一个姓王的侄子。', '人家说：不是你不行，是这年头不行。']), d: { ...L.apply(S, p, { mood: -7 }), ...(cost ? { money: -cost } : {}) } }; };
  function rise(S, more) { const q = O.promo(S); if (q && !q.off && L.rnd(S) > cutP(S)) return block(S, q.r.cost); return O.rise(S, more); }
  function seekJob(S, id) { const j = O.jobs(S).find(x => x.id === id); if (j && !j.off && L.rnd(S) > cutP(S)) return block(S, j.cost); return O.seekJob(S, id); }
  if (L.EVS && !L.EVS.go_box) L.reg([{ id: 'go_box', w: 0, stage: ['home', 'dusk', 'elder', 'leaf'], title: '家传木匣', text: '祖上留话：二十岁才许开。你等了十四年，锁早锈死了，一碰就掉了下来。', opts: [
    { t: '打开看看', p: () => .6, ok: { x: '里头是一张地契，和一张字条：「就知道你会提前掀开看。」', d: { mood: 10 }, do: S => { S.land += 2; } }, no: { x: '里头还有一只木匣。再里头，还有一只。最里面写着：贪。', d: { mood: 6, social: 3 } } }, { t: '不开，原样传下去', ok: { x: '你给它换了把新锁，把钥匙扔进了井里。家里人看你的眼神都变了。', d: { mood: 4, fame: 9 } } }] }]);

  /* ── 每月 ── */
  function yearly(S) { return S.yrs || []; }
  function sum(S) { // 正月里回头看一眼
    const a = S.yr || { money: S.money, fame: S.fame, pop: 0 }, pop = kin(S).length, y = L.date({ ...S, m: S.m - 1 }, 0), lines = S.log.filter(l => l.y === y && /去世|出生|成亲|进士|举人|秀才|升为|成为|和离|当家|祠堂|赎身/.test(l.x)).slice(-2).map(l => l.x);
    const dm = Math.round(S.money - a.money), dp = pop - a.pop; lines.push(`去年${dm >= 0 ? `攒下 ${dm} 两` : `亏空 ${-dm} 两`}，家里${dp > 0 ? `添了${L.cn(dp)}口` : dp < 0 ? `少了${L.cn(-dp)}口` : '人口没变'}，家声${S.fame >= a.fame + 3 ? '涨了' : S.fame < a.fame - 3 ? '落了' : '如旧'}。`); S.yrs = lines.slice(-3); S.yr = { money: S.money, fame: S.fame, pop };
  }
  function step(S) {
    if (S.m0 === undefined) S.m0 = S.m; if (!S.vows) begin(S, S.seed); weigh(S); if (S.phase !== 'play' || S.ev) return O.step(S);
    const w = W(S);
    const lines = O.step(S); if (!lines) return lines;
    if (S.phase === 'play' && !S.ev && S.f.box && S.m >= S.f.box) { S.f.box = 0; S.ev = { id: 'go_box', c: {} }; }
    if (w.bad && L.rnd(S) < w.bad && !(S.w.bad > S.m)) { S.w.bad = S.m + 9; lines.push(L.pick(S, ['蝗虫过境，连晾着的布鞋都啃了一只。', '兵过如篦，村里的鸡一夜之间学会了不出声。', '河水漫过田埂，稻草人漂走了，听说在下游找到了新差事。'])); }
    if (S.phase === 'play' && !S.ev && w.ill && L.rnd(S) < w.ill * 2) { const l = L.living(S).filter(p => !p.out && !p.ill && S.m - (p.f.sickAt ?? -99) > 18); if (l.length) { const p = L.pick(S, l); p.f.sickAt = S.m; p.ill = { n: L.pick(S, ['风寒', '伤寒', '时疫', '疟疾']), lv: 1, at: S.m + 3 }; S.ev = { id: 'au_ill', c: {} }; if (p.id !== S.me) S.ev.who = p.id; } }
    if (S.ev && S.ev.id === 'au_ill') { const t = tk(S); t.sick.push(S.m); t.sick = t.sick.slice(-5); }
    if (L.month(S) === 1) sum(S); check(S); if (!S.duef && S.m >= end(S)) { S.duef = 1; S.due = 1; } return lines;
  }
  function choose(S, i) {
    const id = S.ev && S.ev.id, e = id && L.current(S), o = e && e.opts.find(x => x.i === i), who = S.ev && S.ev.who ? S.ppl[S.ev.who] : L.me(S), was = who && who.ill, g = who && gong(who), fails = (who && who.f.fail) || 0, r = O.choose(S, i); if (!r) return r; const t = tk(S);
    t.ev[id] = (t.ev[id] || 0) + 1; const raw = L.EVS[id];
    if (o && o.force) { const bad = (r.d && ((r.d.mood || 0) < 0 || (r.d.body || 0) < 0)); if (bad) t.forceNo++; else t.force++; }
    if (o && o.p !== null && o.p !== undefined && !/^of_/.test(id)) { const lost = Array.isArray(raw.opts) && raw.opts[i] && raw.opts[i].no && typeof raw.opts[i].no.x === 'string' && r.x.slice(-6) === raw.opts[i].no.x.slice(-6); t.bad = lost ? t.bad + 1 : 0; t.worst = Math.max(t.worst || 0, t.bad); }
    if (was && !who.ill && !who.dead) t.cured = (t.cured || 0) + 1; if (/^of_/.test(id) && id !== 'of_bless' && e && i === e.opts[e.opts.length - 1].i && !(S.ev)) { const last = e.opts[e.opts.length - 1]; if (!last.cost && last.p === null) { t.no = (t.no || 0) + 1; t.nos = [...(t.nos || []), S.m].slice(-6); } }
    if (/^e_/.test(id) && who) { if (gong(who) > g) t.lose = 0; else if ((who.f.fail || 0) > fails) t.lose++; }
    if (id === 'au_quit') { if (who.f.sch) t.keep = 1; else if (i === 2) t.quit = 1; } check(S); return r;
  }
  const inh = L.inherit; function inherit(S, id) { const r = inh(S, id); if (id === 'adopt' && S.phase === 'play') tk(S).adopt = 1; check(S); return r; }

  /* ── 到期评定 ── */
  const GRADE = [['甲上', 21], ['甲', 16.5], ['乙上', 13], ['乙', 9.5], ['丙', 6], ['丁', -1]];
  function report(S) {
    if (S.rep) return S.rep; look(S); const v = vows(S), t = tk(S), done = v.filter(x => x.done), sc = done.reduce((a, x) => a + [0, 2, 4, 6][x.tier], 0) + Math.min(7, t.fame / 80) + Math.min(3, kin(S).length / 6) + Math.min(3, Math.log10(1 + (S.earn || 0)) * .8) + Math.min(2, (S.got || []).length / 8), grade = GRADE.find(x => sc >= x[1])[0], mult = W(S).mult, seen = S.fresh || [];
    const one = l => l[hash(S.seed0 + l[0]) % l.length], lines = [one(done.length === 3 ? ['三桩心愿，一桩不落。祖宗在牌位后头，怕是要互相敬一杯。', '立过的志，都做成了。往后吹牛，可以不打草稿。'] : done.length ? [`三桩心愿，成了${L.cn(done.length)}桩。剩下的，祖宗说不急，他们有的是时间。`, `心愿成了${L.cn(done.length)}桩。没成的那些，写进家训，专等后人头疼。`] : ['三桩心愿，一桩没成。好在当初立志时，声音不大。', '志愿一样没落地，可一家人都还坐在一张桌上。这也不算小事。'])];
    lines.push(one(t.debt >= 100 ? ['这些年债主上门比亲戚还勤，逢年过节，倒也热闹。'] : t.div >= 2 ? ['家里的和离书攒了一小叠，媒婆说：都是老主顾。'] : t.pop >= 16 ? ['人多到开饭要点名，有一回多数出一个，是隔壁的。'] : t.young ? ['有个小名，后来再没有人用过。每年清明，桌上多摆一副小碗。'] : t.cured >= 6 ? ['城里大夫换了新招牌，人人都说，有你家一半功劳。'] : ['六十年里，院墙修过六回，每回都说是最后一回。', '那口锅补了又补，如今已经说不清哪块是原来的。']));
    lines.push(one(sc >= 13 ? ['灯还亮着，来借火的人排到了巷口。'] : ['灯还亮着。这就很好。', '灶上的水又开了，日子没有要停的意思。']));
    const points = Math.max(2, Math.round((L.GOOD[S.o] ? .9 : L.LOW[S.o] ? 1.3 : 1) * (3 + done.reduce((a, x) => a + x.tier * 2, 0) + seen.length * .3) * mult)); st.set('buyi.luck', luck() + points);
    const best = L.all(S).filter(p => !p.gone && L.age(S, p) >= 16).map(p => ({ p, s: p.fame + (p.job ? L.rankOf(p).g || 0 : 0) * 8 })).sort((a, b) => b.s - a.s)[0], q = best && best.p; st.set('buyi.ng', { n: ng().n + 1, past: q ? { n: q.n, g: q.g, apt: { ...q.apt }, gene: q.gene, job: q.job } : ng().past });
    return S.rep = { score: L.tally(S).score + done.reduce((a, x) => a + [0, 200, 500, 900][x.tier], 0) + (S.got || []).length * 20, grade, vows: v, feats: seen.map(i => FL.find(f => f.id === i)).filter(Boolean).map(view), lines, points, world: W(S).n };
  }
  Object.assign(L, { step, choose, create, inherit, promo, rise, jobs, seekJob, term, vows, feats, newFeats, yearly, report, perks, lot, perkCost, worlds, createNG, luck, ngInfo: ng, VOW });
})(typeof window === 'undefined' ? globalThis : window);
