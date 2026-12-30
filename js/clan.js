/* 家族：性格、家训、族产、祭祖修谱、分家争产、借债与兴衰。只挂引擎的接口，不改引擎。
 * 存档字段：S.rules 家训；S.hall 祠堂；S.school 族学；S.trust 族田(份)；S.rent 佃租 0 轻 1 常 2 重；S.debt 欠债；p.tags 性格。 */
(function (root) {
  const D = root.DATA, L = root.Life, { O, by, cl, W, flag, many, add } = D.H;
  /* ═══ 性格：六岁、十二岁、十六岁各定一条 ═══ */
  D.TAGS = {
    勤勉: { x: '肯下苦功', mod: { skill: 1.2, learn: 1.1 } }, 懒散: { x: '能坐着绝不站着', mod: { skill: .82, mood: 1.08 } }, 聪慧: { x: '一点就透', mod: { learn: 1.25 } }, 好动: { x: '一刻也坐不住', mod: { might: 1.2, learn: .9 } },
    仁厚: { x: '见不得人受苦', mod: { social: 1.12, mood: 1.04 } }, 精明: { x: '心里有本账', mod: { skill: 1.12, social: 1.05 } }, 倔强: { x: '认准了不回头', mod: { might: 1.1, social: .9, skill: 1.08 } }, 怯懦: { x: '遇事先退半步', mod: { might: .8, social: .88 } },
    豁达: { x: '天塌下来也睡得着', mod: { mood: 1.14 } }, 多思: { x: '夜里想得太多', mod: { learn: 1.12, mood: .9 } }, 顾家: { x: '心里装着家里人', mod: { social: 1.05, mood: 1.04 } }, 乖戾: { x: '话里总带刺', mod: { social: .78, mood: .92 } },
  };
  const CLASH = [['勤勉', '懒散'], ['豁达', '多思'], ['仁厚', '乖戾'], ['倔强', '怯懦'], ['顾家', '乖戾']];
  const pickTag = (S, p, stage) => { // 资质、教养、陪伴、父母共同决定
    const w = {}, a = (k, n) => { if (n > 0) w[k] = (w[k] || 0) + n; }, bond = p.bond;
    a('聪慧', (p.apt.learn - 1) * 6); a('好动', (p.apt.might - 1) * 6); a('精明', (p.apt.skill - 1) * 5); a('仁厚', (p.apt.social - 1) * 5);
    ({ study: () => { a('多思', 1.2); a('勤勉', 1); }, train: () => { a('好动', 1.2); a('倔强', 1); }, craft: () => { a('勤勉', 1.4); a('精明', .6); }, social: () => { a('精明', 1); a('豁达', .8); }, play: () => { a('懒散', 1.2); a('豁达', 1.2); } }[p.plan] || (() => {}))();
    if (stage > 6) { if (bond > 65) { a('顾家', 2); a('仁厚', 1.4); a('豁达', .8); } else if (bond < 32) { a('乖戾', 2); a('怯懦', 1.2); a('多思', .8); } if (p.mood < 38) a('多思', 1.4); }
    for (const i of [p.fa, p.mo]) for (const t of (i && S.ppl[i]?.tags) || []) a(t, .7);
    a('倔强', .3); a('懒散', .3); a('勤勉', .3);
    const l = Object.entries(w).filter(([k]) => !p.tags.includes(k) && !CLASH.some(c => c.includes(k) && p.tags.some(t => t !== k && c.includes(t))));
    let t = L.rnd(S) * l.reduce((s, x) => s + x[1], 0); for (const [k, v] of l) if ((t -= v) <= 0) return k; return l[0] && l[0][0];
  };
  const STAGE = [6, 12, 16];
  function shape(S, p, lines) { const a = L.age(S, p), need = STAGE.filter(x => a >= x).length; while (p.tags.length < need) { const t = pickTag(S, p, STAGE[p.tags.length]); if (!t) break; p.tags.push(t); if (lines && p.id !== S.me && /[儿女孙]/.test(L.call(S, p)) && !p.out) lines.push(`${p.n}的性子显出来了：${t}。`); } }

  /* ═══ 家训：最多三条，代代生效 ═══ */
  D.RULES = {
    thrift: { n: '勤俭持家', x: '用度省一成半，日子清苦些', mod: { live: .85, mood: .97 } }, study: { n: '耕读传家', x: '子弟读书更快，经营稍疏', mod: { learn: 1.15, est: .93 } }, might: { n: '子弟习武', x: '武艺长得快，读书慢些', mod: { might: 1.18, learn: .95 } },
    peace: { n: '和睦为先', x: '夫妻情分不易淡，兄弟少争', mod: { bond: .72 } }, trust: { n: '诚信立身', x: '家声涨得快，田铺少赚些', mod: { fame: 1.2, est: .95 } }, work: { n: '一技传家', x: '本业精进更快', mod: { skill: 1.13, social: .95 } }, kind: { n: '广结善缘', x: '人情长得快，开销大一成', mod: { social: 1.18, live: 1.1 } },
  };
  const rules = S => Object.keys(S.rules).filter(k => S.rules[k]);

  const kinds = S => { const u = L.me(S); return { kids: L.kids(S, u).filter(L.alive), sibs: L.living(S).filter(p => p.id !== u.id && ((u.fa && p.fa === u.fa) || (u.mo && p.mo === u.mo))), par: [u.fa, u.mo].map(i => i && S.ppl[i]).filter(p => p && L.alive(p)) }; };
  const homeSibs = S => kinds(S).sibs.filter(p => !p.out && L.age(S, p) >= 16), n$ = x => Math.max(1, Math.round(x));
  const fork = (S, p) => { p.out = 1; const q = L.spouse(S, p); if (q) q.out = 1; for (const k of L.kids(S, p)) k.out = 1; };
  /** 分家：我得 share 份，其余随兄弟带走。族田不分 */
  const divide = share => (S, p) => { const l = homeSibs(S); S.money *= share; S.land = Math.ceil(S.land * share); S.shop = Math.ceil(S.shop * share); if (share < 1) S.debt = Math.round(S.debt * share); l.forEach(q => fork(S, q)); if (l.length) L.note(S, `与${l.map(q => q.n).join('、')}分家。`); };
  const all$ = (n, f = 'bond') => (S, p) => { for (const q of L.living(S)) if (!q.out && q.id !== p.id) q[f] = Math.max(0, Math.min(100, q[f] + n)); p.bond = Math.min(100, Math.max(0, p.bond + (f === 'bond' ? n / 2 : 0))); };
  const fam = n => S => { S.fame = Math.max(0, S.fame + n); }, busy = p => ['harem', 'palace', 'king', 'eunuch'].includes(p.job), grown = (S, p) => L.age(S, p) >= 15;
  const boss = v => v.age >= 16 && !v.S.f.bonded && !busy(v.p), bagged = S => S.land + S.shop * 4 + S.money / 40;
  const list = [], V = (id, stage, title, text, opts, e = {}) => list.push({ id, stage, title, text, opts, a: [16, 99], cd: 120, ...e, if: v => boss(v) && (!e.if || e.if(v)) });
  const X = (id, stage, title, text, opts, e = {}) => list.push({ id, stage, title, text, opts, w: 0, ...e }); // 只由别处触发
  const who = (v, c) => v.S.ppl[c.id], nm = (v, c) => who(v, c)?.n || '那人', cal = (v, c) => { const p = who(v, c); return p ? L.call(v.S, p) + p.n : '族亲'; };
  const rel = t => (S, v) => { const l = L.living(S).filter(p => p.id !== S.me && t(p, S)); return l.length ? { id: L.pick(S, l).id } : null; };
  const isSib = (p, S) => /^(哥哥|弟弟|姐姐|妹妹)$/.test(L.call(S, p)), isKid = (p, S) => /^(儿子|女儿)$/.test(L.call(S, p));
  const has = (p, t) => p && (p.tags || []).includes(t), kidTag = (t, a = 7, b = 40) => rel((p, S) => isKid(p, S) && !p.out && has(p, t) && L.age(S, p) >= a && L.age(S, p) <= b);

  /* ── 分家与争产 ── */
  X('cl_split', ['home', 'dusk', 'man', 'leaf'], '分家', v => `长辈不在了，${homeSibs(v.S).map(p => p.n).slice(0, 2).join('、') || '兄弟们'}都看着你。桌上摆着地契、钥匙，和一杆没人去碰的秤。`, [
    W(O('按人头均分', '秤很平。各家搬走那天，还是有人回头看了看灶台。', { mood: -4, social: 3 }), (S, p) => { const n = homeSibs(S).length + 1; divide(1 / n)(S, p); kinds(S).sibs.forEach(q => { q.bond = Math.min(100, q.bond + 12); }); }),
    W(O('长房多得，其余贴补', '没有人说不公平。只是过年时，少来了一家。', { mood: -5 }), (S, p) => { divide(.68)(S, p); kinds(S).sibs.forEach(q => { q.bond = Math.max(0, q.bond - 14); }); }),
    W(O('不分，一锅吃饭', '钥匙挂回墙上。锅换了一口更大的。', { mood: 5, fame: 3 }), (S, p) => { S.f.whole = S.m; all$(5)(S, p); }),
    W(O('都给他们，我另起炉灶', '你只带走一床被子。街坊讲起这件事，讲了好多年。', { fame: 14, mood: 3 }, { if: v => v.S.gen > 1 }), (S, p) => { divide(.12)(S, p); kinds(S).sibs.forEach(q => { q.bond = 95; }); })], { valid: S => homeSibs(S).length > 0 });
  V('cl_quarrel', ['home', 'night', 'man'], '一堵墙', (v, c) => `${cal(v, c)}嫌你当家偏心，连夜在院子中间砌了半堵墙。砖缝里的灰还是湿的。`, [
    W(O('账本摊开，一笔笔对', '对到半夜，查出是账房多写了一横。墙拆了，砖拿去垒了鸡窝。', { social: 3, mood: 4 }, { p: by('social', 28, .55), no: ['越对越糊涂，最后连小时候的一只碗都算了进去。', { mood: -9 }] }), add('bond', 16), add('bond', -14)),
    W(O('提一壶酒翻墙过去', '他在墙那头也备了一壶。两个人都没提墙的事。', { mood: 9 }), add('bond', 20)), W(O('那就分开过', '墙砌完了。两家的炊烟，还是往一处飘。', { mood: -7 }), (S, p, c) => { const n = homeSibs(S).length + 1, q = S.ppl[c.id], s = 1 / n * .9; S.money *= 1 - s; S.land -= Math.floor(S.land * s); S.shop -= Math.floor(S.shop * s); fork(S, q); L.note(S, `与${q.n}分家。`); })],
    { pick: rel((p, S) => isSib(p, S) && !p.out && L.age(S, p) >= 18 && p.bond < 55), w: 2.4, cd: 80, if: v => !v.S.rules.peace || v.S.m % 3 === 0 });
  V('cl_sue', ['palace', 'day', 'officer'], '对簿公堂', (v, c) => `${cal(v, c)}一纸状子告到县衙，说祖产分得不明。差役来传你时，邻居都把门开了一条缝。`, [
    O('当堂拿出分书', '县令看了看分书上的手印，又看了看两个人相似的眉眼，叹了口气，销了案。', { fame: 3, social: 2 }, { p: by('learn', 22, .6), no: ['分书少盖了一个印。你赔了一笔，还赔了脸面。', { money: v => -n$(v.S.money * .22), fame: -5, mood: -9 }] }),
    W(O('撤了吧，再给他一份', '他接过地契时，手抖得比你厉害。', { money: v => -n$(v.S.money * .15), fame: 5, mood: 3 }), add('bond', 40))], { pick: rel((p, S) => isSib(p, S) && p.out && p.bond < 34), w: 2, cd: 200 });
  V('cl_return', ['street', 'snow', 'man', 'snow'], '折回来的人', (v, c) => `分出去的${cal(v, c)}赔光了家当，带着一家老小站在雪地里，不肯进门，只说路过。`, [
    W(O('多摆几双筷子', '饭吃到一半，他低着头说：汤咸了。跟小时候一个口气。', { mood: 8, fame: 4 }), (S, p, c) => { const q = S.ppl[c.id]; q.out = 0; q.bond = 85; const m = L.spouse(S, q); if (m) m.out = 0; for (const k of L.kids(S, q)) k.out = 0; }),
    W(O('送一笔本钱，再试一回', '三年后他把钱还了，用红纸包着，多包了一双鞋。', { mood: 5 }, { cost: v => 10 + n$(v.S.money * .06) }), add('bond', 25)), W(O('让他们路过', '雪地上的脚印，第二天就看不见了。', { mood: -15, fame: -4 }), add('bond', -60))], { pick: rel((p, S) => isSib(p, S) && p.out && p.g === 'm' && L.age(S, p) >= 22), w: 1, cd: 220 });

  /* ── 继承之后 ── */
  X('cl_young', ['home', 'dusk', 'lord'], '幼主当家', v => `你才${L.cn(v.age)}岁，成了一家之主。族老们坐了一屋子，说要替你「暂管」田契，等你长大。`, [
    O('钥匙挂在自己脖子上', '钥匙很凉，也很重。那一夜你没有摘。', { skill: 5, mood: -8 }, { p: .62, no: ['他们笑着夸你有志气，第二天就牵走了两头牛。', { money: v => -n$(v.S.money * .25), mood: -10 }] }),
    W(O('交给一位信得过的长辈', '他每月来报一次账，字很大，怕你看不清。', { mood: 3, learn: 3 }, { p: .75, no: ['几年后你才学会看账，也才看懂少了多少。', { money: v => -n$(v.S.money * .3), learn: 4 }] }), null), O('请先生来，边学边管', '先生教你的第一个字是「慎」。你写了三百遍。', { learn: 7, skill: 3 }, { cost: v => 5 + n$(v.S.money * .05) })]);
  X('cl_adopt', ['home', 'dusk', 'kid'], '过继来的孩子', '你是从远房抱来的。祠堂里的名字你一个也不认得，灶间却早早给你留了一碗热汤。', [O('喝完，喊一声家里人', '满屋的人都应了，应得参差不齐。', { mood: 14, social: 4 }), O('先把每个牌位认一遍', '你认到天黑。从此清明，数你磕头最稳。', { learn: 4, fame: 4 })]);
  X('cl_estate', ['study', 'night', 'elder'], '遗下的账', v => v.S.debt > 5 ? `翻开前人的箱子，最底下压着一叠借据，连本带利${Math.round(v.S.debt)}两。` : '翻开前人的箱子，最底下是一叠别人写来的借据，纸都黄了，大半是穷亲戚。', [
    O('认账，慢慢还', '债主听说你认，反倒让了三个月的利。', { fame: 5, mood: -5 }, { if: v => v.S.debt > 5 }), W(O('变卖旧物，先还一半', '那只老钟搬走后，屋里安静了很久。', { mood: -8 }, { if: v => v.S.debt > 5 }), S => { S.debt = Math.round(S.debt * .5); }), W(O('推说人死债消', '「人死了，姓还在。」债主把这话说得全街都听见了。', { fame: -9 }, { if: v => v.S.debt > 5, p: .4, no: ['他们搬走了桌椅，连门环都卸了。', { fame: -9, mood: -12 }] }), S => { S.debt = 0; }, S => { S.money *= .5; S.debt = Math.round(S.debt * .7); }),
    O('一把火烧了', '灰飞出院墙。那年除夕，门口放着七篮鸡蛋。', { fame: 9, mood: 8 }, { if: v => v.S.debt <= 5 }), O('挨家去收', '收回三成，剩下的都是叹气。', { money: v => 6 + v.S.gen * 5, social: -5 }, { if: v => v.S.debt <= 5 })]);

  /* ── 债 ── */
  V('cl_dun', ['street', 'day', 'officer'], '讨债', v => `债主带着两个伙计坐在你家门槛上嗑瓜子，也不吵，就等着。你一共欠着${Math.round(v.S.debt)}两。`, [
    W(O('还上一半', '他把借据撕下半张还你，瓜子壳也扫走了。', { mood: 3 }, { cost: v => n$(v.S.debt / 2) }), S => { S.debt = Math.round(S.debt / 2); }), W(O('拿田地抵', '界石换了位置。你绕路走了一年。', { mood: -11 }, { if: v => v.S.land > 0 }), (S, p) => { const n = Math.min(S.land, Math.ceil(S.debt / L.price(S, 'land'))); S.land -= n; S.debt = Math.max(0, Math.round(S.debt - n * L.price(S, 'land'))); L.note(S, `以${n}份田抵债。`); }),
    W(O('请他再宽限些日子', '他临走时说：「我也有老娘要养。」利息又添了一笔。', { social: 1 }, { p: by('social', 26, .6), no: ['他们抬走了家里的柜子，衣裳叠好放在了地上。', { mood: -13, fame: -4 }] }), S => { S.debt = Math.round(S.debt * 1.08); }, S => { S.debt = Math.round(S.debt * .85); }), W(O('去他家做工抵', '你扛了三个月的包。最后一天，他留你吃了顿饭。', { body: -11, might: 3, mood: -5 }), S => { S.debt = Math.max(0, S.debt - 14); })], { if: v => v.S.debt >= 12, w: 7, cd: 10 });
  V('cl_flip', ['home', 'war', 'officer', 'rain'], '抄产', v => `欠债太久，债主拿着官府的批文来了。一件件东西被搬到院中，孩子的木马也在里面。`, [
    W(O('让他们搬', '最后屋里只剩回声。你把木马要了回来。', { mood: -16, fame: -6 }), S => { if (S.house > 0) S.house--; S.shop = Math.max(0, S.shop - 1); S.land = Math.floor(S.land * .5); S.money *= .3; S.debt = Math.round(S.debt * .15); L.note(S, '家产被抵，搬了小屋。'); }), W(O('求族里凑一凑', '各家凑来的钱，有的还带着体温。', { social: -7, mood: 4 }, { p: v => cl(.25 + v.S.fame / 500 + v.social / 200), no: ['门一扇扇关上，关得都很轻。', { mood: -17 }] }), S => { S.debt = Math.round(S.debt * .25); }, S => { if (S.house > 0) S.house--; S.land = Math.floor(S.land * .4); S.debt = Math.round(S.debt * .3); })], { if: v => v.S.debt > 60 && v.S.debt > bagged(v.S) * 14, w: 6, cd: 60 });
  V('cl_lend', ['village', 'dusk', 'poor'], '借粮', '佃户老赵站在门外，帽子拿在手里揉。他想借两斗粮，秋后还，说着说着自己先不信了。', [O('借，不写字据', '秋后他挑来三斗，非说是你记错了。', { fame: 5, mood: 5 }, { cost: 3 }), O('借，利钱照市价', '他按了手印。还清那年，他搬走了。', { money: 3, fame: -3 }), O('说家里也紧', '他戴上帽子，走得很慢。', { mood: -5 })], { if: v => v.S.land > 0, cd: 100 });
  V('cl_rent', ['village', 'dry', 'poor', 'dust'], '减租', v => `年成不好，佃户们推了个最老的来说话。他没说减租，只把一把瘪谷子放在你桌上。${v.S.rent === 2 ? '你的租，是全乡最重的。' : ''}`, [
    W(O('免了今年的', '第二天清早，院子有人扫过了，水缸也是满的。', { fame: 11, mood: 7 }, { cost: v => 2 + v.S.land }), fam(5)), O('减三成', '老人数了数手指，把谷子又收了回去：「够种了。」', { fame: 5 }, { cost: v => 1 + n$(v.S.land * .4) }), O('一粒也不能少', '租收齐了。那年冬天，你家草垛起了三回火。', { money: v => v.S.land, fame: -9, mood: -6 })], { if: v => v.S.land >= 2, m: [8, 9, 10], cd: 90, w: 1.5 });
  V('cl_buyer', ['street', 'day', 'lord'], '急售', v => `城东有户人家败了，急着卖田，价钱只有市面六成。来谈的是个半大孩子，眼睛红红的。`, [
    W(O('六成买下', '地契很新。孩子走到门口，又回头看了一眼。', { mood: -4 }, { cost: v => n$(L.price(v.S, 'land') * 1.2) }), S => { S.land += 2; }), W(O('按市价买', '他愣了愣，朝你深深作了个揖。后来他中了榜，还记得你。', { fame: 9, mood: 6 }, { cost: v => L.price(v.S, 'land') * 2 }), S => { S.land += 2; }), O('劝他别卖，借他一笔', '他把地契攥紧了，纸边攥得起了毛。', { fame: 6 }, { cost: 15 })], { if: v => v.S.money >= 30, cd: 130 });

  /* ── 家声起落 ── */
  V('cl_fall', ['home', 'snow', 'elder', 'snow'], '门前冷落', '从前过年，门口的车能排到街角。今年只有一只麻雀，在石狮子头上站了站。', [
    O('撤了排场，从头来过', '你把多余的灯笼都摘了，留下门口一盏，擦得很亮。', { skill: 6, mood: -3 }, { f: flag('fallback') }), O('借钱也要撑住门面', '那年的宴席很热闹。散席后，你在厨房吃剩菜。', { social: 6, mood: -7 }, { cost: v => 8 + n$(v.S.money * .2) }), O('翻出祖上的旧物看看', '是一根磨得发亮的扁担。原来家业是这么来的。', { mood: 11, fame: 2 })], { if: v => v.S.peak > 90 && v.S.fame < v.S.peak * .8, w: 3, cd: 140 });
  V('cl_rise', ['street', 'day', 'lord', 'petal'], '中兴', '修匾的师傅把那块旧匾取下来，擦掉三层灰，底下的金字居然还在。他问你：重描，还是换新的？', [O('照原样重描', '描到最后一笔，围观的老人里有人抹了把脸。', { fame: 9, mood: 11 }, { cost: 12 }), O('换一块，写自己的字', '字不如旧的好，但是你的。', { fame: 6, mood: 14 }, { cost: 8 }), O('就这样挂回去', '金字缺了半边。来往的人，反倒都要停下来认一认。', { fame: 4, mood: 9 })], { if: v => v.f.fallback && v.S.fame > v.S.peak * .88, once: 1, w: 8 });
  V('cl_plaque', ['street', 'day', 'officer', 'petal'], '乡饮酒礼', '县里办乡饮酒礼，请你家坐上席。上席那把椅子，从前你家的人只在旁边端过菜。', [W(O('坐下，敬满堂一杯', '酒不算好。你却想起了好几个喝不到的人。', { fame: 6, mood: 8 }), fam(8)), W(O('让给乡里最老的农人', '老人坐得笔直，一口菜也没敢夹。全县都记住了这件事。', { fame: 10, social: 4 }), fam(12))], { if: v => v.S.fame >= 130, cd: 260, w: 1.6 });
  V('cl_fake', ['study', 'day', 'taoist'], '攀附', '一个修谱先生说，花二十两，就能让你家成为前朝宰相的后人，世系都已经编好了，丝丝入扣。', [W(O('买', '从此客人来了，你都要先讲一遍那位宰相。讲多了，你自己也信了。', { social: 4 }, { cost: 20, p: .6, no: ['隔年，另有三十七家也成了那位宰相的后人。', { fame: -10, mood: -6 }] }), fam(14), fam(-8)), O('「我家祖上种地的。」', '先生讪讪地收起谱，你留他吃了碗自家的饭。', { fame: 6, mood: 6 })], { if: v => v.S.fame >= 50 && v.S.gen > 1, cd: 9999 });
  V('cl_marry', ['palace', 'day', 'lord'], '两姓之好', (v, c) => `城里的大族托人带话，愿与你家结亲，看中的是${nm(v, c)}。对方门第高，规矩也重。`, [
    W(O('应下这门亲', '礼单念了半个时辰。新人始终没有抬头。', { social: 6, mood: 2 }), (S, p, c) => { const q = S.ppl[c.id]; L.marry(S, q, { ...L.mates(S, q)[0] }); q.bond = Math.max(5, q.bond - 12); S.fame += 16; }), W(O('先问孩子愿不愿意', '孩子想了一夜，说：「我想见见再说。」对方觉得失礼，事情就淡了。', { mood: 6 }), add('bond', 18)), O('齐大非偶，谢绝', '媒人走后，你把那盒点心分给了满院的人。', { fame: 3 })], { pick: rel((p, S) => isKid(p, S) && !p.out && !p.sp && !p.f.nowed && L.age(S, p) >= 17 && L.age(S, p) < 30), if: v => v.S.fame >= 130, w: 2, cd: 100 });
  V('cl_shame', ['street', 'dusk', 'man'], '同姓的丑事', '一个族侄在外头冒用你家名号骗钱，苦主找上门来，手里攥着写有你家堂号的收条。', [W(O('先赔钱，再去找他', '苦主数完钱，说：「这才像是这家人。」', { fame: 7 }, { cost: v => 6 + n$(v.S.money * .05) }), fam(5)), W(O('开祠堂，除了他的名', '他跪在门外喊了一夜叔伯。天亮时，人走了。', { mood: -9, fame: 3 }), fam(2)), W(O('说不认识', '收条上的字，被风翻过来，又翻过去。', { mood: -4 }), fam(-12))], { if: v => v.S.fame >= 60, cd: 200 });

  /* ── 祠堂、祖宅、族学 ── */
  X('cl_tablet', ['temple', 'day', 'elder', 'petal'], '修谱', '谱师研好了墨，问你：旧谱里女儿只写「女一」，没有名字。这回，怎么写？', [W(O('都写上名字', '写到夜里，墨添了四回。有个早逝的小姑，如今也有了名字。', { fame: 5, mood: 12 }, { f: flag('namedall') }), fam(6)), W(O('照旧例', '谱很厚，也很安静。', { fame: 4 }), fam(8)), W(O('把丢脸的事也写进去', '第三页写着：三世祖好赌，输掉祖田。后来的孩子都爱翻这一页。', { learn: 4, mood: 6 }), S => { S.f.honest = 1; S.fame += 7; })]);
  X('cl_rule', ['study', 'dusk', 'elder', 'leaf'], '立家训', '你要给后人留一句话。纸铺开了，满屋子的人都不出声，等着你落笔。', (v, c) => [...(c.l || []).map(k => W(O(`${D.RULES[k].n}`, `墨干了，挂上了墙。${D.RULES[k].x}。`, { mood: 6 }), S => { S.rules[k] = S.gen; S.f.ruleAt = S.m; S.fame += 5; L.note(S, `立下家训：${D.RULES[k].n}。`); })), W(O('搁笔，再想想', '纸空着挂了三天，孩子在上面画了只鸡。', { mood: 4 }), null)]);
  V('cl_rulebreak', ['home', 'night', 'man'], '墙上的字', (v, c) => `${cal(v, c)}指着墙上那句「${D.RULES[c.k].n}」，问你：「定下这规矩的人，自己做到了吗？」`, [W(O('「没有。所以才写下来。」', '孩子没再说话，第二天把那幅字重新裱了一遍。', { mood: 8 }), add('bond', 14)), W(O('罚抄一百遍', '抄到第六十遍，字比墙上的还好。', { mood: -2 }), many(add('learn', 5), add('bond', -9))), W(O('那就把它摘了', '墙上留下一块白印，比字还显眼。', { mood: 2 }), (S, p, c) => { S.rules[c.k] = 0; S.fame *= .95; L.note(S, `废去家训：${D.RULES[c.k].n}。`); })], { pick: (S, v) => { const r = rules(S), k = rel((p, S) => isKid(p, S) && !p.out && L.age(S, p) >= 12)(S, v); return r.length && k ? { ...k, k: L.pick(S, r) } : null; }, cd: 220 });
  V('cl_oldhouse', ['village', 'dusk', 'elder', 'leaf'], '祖宅', '老屋塌了一角，露出墙里一只坛子。封泥上的指印很小，像是哪个先人小时候按的。', [O('打开', '半坛铜钱，和一张字条：「留给最难的那个后人。」', { money: v => 12 + v.S.gen * 8, mood: 8 }), W(O('原样封回去', '你在旁边也放了一坛。字条上写：「我还不算最难。」', { mood: 15 }, { cost: 10 }), S => { S.f.jar = S.gen; S.fame += 6; })], { if: v => v.S.gen >= 2, cd: 9999, w: 1.5 });
  V('cl_jar', ['village', 'snow', 'elder', 'snow'], '最难的那个', '你走投无路，回到老屋，坐在墙角。手指碰到了一块松动的砖，后面是两只坛子。', [O('打开', '字条上写着：「我还不算最难。」你抱着坛子，哭出了声。', { money: 60, mood: 12 }), O('摸了摸，又放回去', '你忽然觉得，还能再撑一撑。', { mood: 19, fame: 4 })], { if: v => v.S.f.jar && v.S.gen > v.S.f.jar && v.S.money < 15 && v.mood < 45, once: 1, w: 12 });
  V('cl_school', ['study', 'day', 'girl'], '族学的窗', '族学里坐着自家的孩子。窗外趴着个卖柴的小孩，听了三天，把先生问住了。', [W(O('添一张凳子', '添了一张，第二天来了六个。先生说：那就再添一间屋。', { fame: 9, mood: 7 }, { cost: 8 }), fam(6)), O('送他一套旧书', '他用柴换。你家那年冬天，一直很暖。', { fame: 4, social: 3 }), O('族学只收本族', '窗子关上了。先生那天讲得格外没精神。', { fame: -4 })], { if: v => v.S.school, cd: 160, w: 2.2 });
  V('cl_feast', ['home', 'dusk', 'kid', 'petal'], '一大家子', v => `族里人齐聚，坐满了${L.cn(Math.max(2, Math.min(9, Math.ceil(L.living(v.S).length / 7))))}桌。两个没见过面的孩子，正为一只鸡腿打架，长得一模一样。`, [W(O('一人一只', '他们啃着鸡腿，成了一辈子的朋友。', { mood: 12 }, { cost: 3 }), all$(6)), O('让他们打完', '赢的那个，把鸡腿掰了一半给输的。', { mood: 14 })], { if: v => L.living(v.S).length >= 14, cd: 120 });

  /* ── 性格引出的事 ── */
  V('cl_t_lazy', ['village', 'day', 'man'], '树下的懒人', (v, c) => `让${nm(v, c)}去看鸭子，回来时人躺在树下，鸭子躺在旁边，睡得都很香。`, [W(O('也躺下来', '两个人谁也没说话。那天的云，走得很慢。', { mood: 13 }), add('bond', 15)), W(O('让他自己把鸭子找齐', '找到天黑，多找回来一只。', { mood: 4 }), many(add('skill', 6), add('bond', -4)))], { pick: kidTag('懒散', 7, 25), cd: 110 });
  V('cl_t_stub', ['home', 'dusk', 'man'], '犟', (v, c) => `你跟${nm(v, c)}争了三天，谁也不肯先低头。饭桌上，两个人夹菜都绕着对方走。`, [W(O('先开口', '「菜凉了。」「嗯。」这就算是和好了。', { mood: 6 }), add('bond', 16)), W(O('比他更犟', '第七天，家里人把两个人锁进了同一间柴房。', { mood: 2, might: 2 }), add('bond', 6)), W(O('请长辈来评理', '长辈听完，说你小时候更气人。', { mood: 5 }), add('bond', 9))], { pick: kidTag('倔强', 10, 40), cd: 110 });
  V('cl_t_think', ['study', 'night', 'girl', 'rain'], '灯还亮着', (v, c) => `三更了，${nm(v, c)}房里的灯还亮着。推开门，人坐在那里，也没看书，只是坐着。`, [W(O('坐下，陪着不说话', '灯油烧尽时，孩子靠着你睡着了。', { mood: 4, body: -2 }), many(add('bond', 18), add('mood', 25))), W(O('劝一句：想开些', '「嗯。」灯灭了。你在门外站了一会儿，听见翻身的声音。', { mood: -4 }), add('mood', 4)), W(O('明天带去山里走走', '走到山顶，孩子忽然说：「原来风这么大。」', { mood: 8 }, { cost: 2 }), many(add('bond', 11), add('mood', 18)))], { pick: kidTag('多思', 11, 30), cd: 110 });
  V('cl_t_kind', ['street', 'snow', 'kid', 'snow'], '少了一件棉衣', (v, c) => `${nm(v, c)}冻得直哆嗦地跑回来，棉衣没了，说是「借」给了桥下的人。借几天？没问。`, [W(O('再做一件', '新棉衣做大了一号。「这样能裹两个人。」你说。', { mood: 9, fame: 3 }, { cost: 3 }), add('bond', 15)), W(O('告诉他：先顾好自己', '他点头，然后把手炉也送了出去。', { mood: 3 }), add('bond', -3))], { pick: kidTag('仁厚', 6, 16), m: [10, 11, 12, 1], cd: 90, w: 2 });
  V('cl_t_sharp', ['street', 'day', 'kid'], '小账房', (v, c) => `${nm(v, c)}在巷口摆摊，把自家的枣三文一捧卖给邻居。邻居们付了钱，还夸孩子机灵。`, [W(O('入一股', '月底分红，你得了两文，和一份字迹工整的账目。', { mood: 11, money: 1 }), many(add('skill', 7), add('bond', 8))), W(O('让他把钱退回去', '一家家退完，兜里反倒装满了糖。', { mood: 5, fame: 2 }), add('social', 6))], { pick: kidTag('精明', 7, 15), cd: 90, w: 2 });
  V('cl_t_bad', ['home', 'night', 'man', 'rain'], '摔门', (v, c) => `「你什么时候管过我？」${nm(v, c)}说完，摔门进了雨里。桌上的菜，一口都没动。`, [W(O('追出去', '两个人在雨里站着，谁都不会说软话。最后是你把蓑衣给他披上的。', { body: -5, mood: 3 }), add('bond', 24)), W(O('留着门，留着灯', '后半夜，门响了一声，又轻轻关好了。', { mood: -2 }), add('bond', 11)), W(O('把门闩上', '第二天，院外的石阶上，有一块干的地方，正好坐一个人。', { mood: -15 }), add('bond', -22))], { pick: rel((p, S) => isKid(p, S) && !p.out && L.age(S, p) >= 12 && L.age(S, p) < 30 && (has(p, '乖戾') || p.bond < 26)), cd: 60, w: 2.6 });

  L.reg(list);

  /* ═══ 主动行动 ═══ */
  const act = (group, f) => L.hooks.action.push({ group, list: S => { const p = L.me(S); return grown(S, p) && !S.f.bonded && !busy(p) ? f(S, p).filter(Boolean) : []; } });
  const pay = (S, n) => { S.money -= n; return n ? { money: -n } : {}; }, open = (S, id, c, title, x, d = {}) => { S.ev = { id, c: c || {} }; return { title, x, d }; };
  const year = (S, k, m) => { const t = S.f[k]; return t !== undefined && S.m - t < m ? `${m - (S.m - t)} 个月后再办` : ''; };
  act('家事', (S, p) => [
    { id: 'cl_worship', n: '祭祖', x: '家声、心情，全家情分', cost: 3 + Math.round(S.fame / 60), off: year(S, 'worAt', 12), run(S) { const c = this.cost; S.f.worAt = S.m; S.fame += 2 + (S.hall ? 3 : 0); all$(3)(S, L.me(S)); return { title: '祭祖', x: L.pick(S, ['香烧得很直。最小的孩子磕完头，问祖宗吃不吃糖。', '你念着一个个名字，念到最近的那个，停了一停。', '供桌上的橘子少了一个。大家都看着那个鼓着腮帮的孩子。']), d: { ...L.apply(S, L.me(S), { mood: 6 }), ...pay(S, c) } }; } },
    { id: 'cl_dinner', n: '办家宴', x: '一家人的情分都长', cost: 2 + L.living(S).filter(q => !q.out).length, off: year(S, 'dinAt', 6), run(S) { const c = this.cost; S.f.dinAt = S.m; all$(7)(S, L.me(S)); return { title: '家宴', x: L.pick(S, ['菜上到第三道，已经没人记得为什么请客了。', '有人喝多了，说起小时候的事，说得全桌都脸红。', '散席时，每个人手里都被塞了一包吃的。']), d: { ...L.apply(S, L.me(S), { mood: 9 }), ...pay(S, c) } }; } },
    { id: 'cl_newrule', n: '立家训', x: `传给后代，最多三条（已有 ${rules(S).length}）`, off: rules(S).length >= 3 ? '已有三条家训' : L.age(S, p) < 25 ? '二十五岁以后再说' : S.f.ruleAt && S.m - S.f.ruleAt < 120 ? '家训不宜常改' : '', run(S) { const l = Object.keys(D.RULES).filter(k => !S.rules[k]), c = []; while (c.length < 3 && l.length) c.push(l.splice(Math.floor(L.rnd(S) * l.length), 1)[0]); S.f.ruleAt = S.m; return open(S, 'cl_rule', { l: c }, '立家训', '你把全家叫到堂前，铺开了一张大纸。'); } },
    S.gen > 1 && { id: 'cl_book', n: '修家谱', x: '家声大涨', cost: 20 + S.gen * 5, off: year(S, 'bookAt', 240), run(S) { const c = this.cost; S.f.bookAt = S.m; S.fame += 8; L.note(S, '重修家谱。'); return open(S, 'cl_tablet', {}, '修家谱', '你请来谱师，把散落各处的名字，一个个找回来。', pay(S, c)); } },
    !kinds(S).kids.length && L.age(S, p) >= 34 && { id: 'cl_take', n: '过继一个孩子', x: '从族中抱养，承继香火', cost: 15, off: year(S, 'takeAt', 36), run(S) { S.f.takeAt = S.m; const u = L.me(S), sp = L.spouse(S, u), k = L.person(S, { b: S.m - 12 * (3 + Math.floor(L.rnd(S) * 6)), fa: u.g === 'm' ? u.id : sp && sp.id, mo: u.g === 'f' ? u.id : sp && sp.id, bond: 40, learn: 4, social: 6 }); k.f.adopt = 1; L.note(S, `过继${k.n}。`); return { title: '过继', x: `${k.n}抱着自己的小包袱站在门口，问：「我睡哪儿？」你说：「哪儿都行。」`, d: { ...L.apply(S, u, { mood: 14 }), ...pay(S, 15) } }; } },
    homeSibs(S).length > 0 && !kinds(S).par.length && { id: 'cl_dosplit', n: '分家', x: '各立门户，家产也要分', off: year(S, 'whole', 36), run: S => open(S, 'cl_split', {}, '分家', '你让人去请各房的人来，说有话要讲。') },
  ]);
  act('家业', (S, p) => {
    const room = L.credit(S) - Math.ceil(S.debt), small = Math.min(15, room), big = Math.min(80, room);
    return [
      { id: 'cl_loan', n: '借一笔小债', x: `月息一分半，借 ${Math.max(0, small)} 两`, off: small < 5 ? '没有人肯再借给你' : '', run(S) { const n = L.borrow(S, small); return { title: '借债', x: '你在借据上按了手印。印泥很红，洗了三天才掉。', d: { money: n, ...L.apply(S, L.me(S), { mood: -3 }) } }; } },
      big >= 40 && { id: 'cl_loan2', n: '借一笔大债', x: `月息一分半，借 ${big} 两`, off: '', run(S) { const n = L.borrow(S, big); return { title: '借债', x: '掌柜把银子推过来，笑着说不急。你知道，说不急的人最急。', d: { money: n, ...L.apply(S, L.me(S), { mood: -7 }) } }; } },
      S.debt > 0 && { id: 'cl_repay', n: '还债', x: `欠 ${Math.ceil(S.debt)} 两，能还多少还多少`, off: S.money < 1 ? '手头没有银两' : '', run(S) { const n = L.repay(S); return { title: '还债', x: S.debt ? '还了一截。借据换了张新的，数目小了些。' : '借据当面烧了。你走出门，脚步轻得像要飘起来。', d: { money: -n, ...L.apply(S, L.me(S), { mood: S.debt ? 3 : 14 }) } }; } },
      { id: 'cl_tenant', n: `佃租：${['轻租', '常租', '重租'][S.rent]}`, x: '轻租得人心，重租多收两成半', off: !S.land ? '还没有田' : year(S, 'rentAt', 12), run(S) { S.f.rentAt = S.m; S.rent = (S.rent + 1) % 3; S.fame = Math.max(0, S.fame + [6, 0, -7][S.rent]); return { title: '改租', x: ['你把租减了。佃户们不信，来问了三回。', '租子照乡里的老规矩收。', '租子加了。来交租的人，不再进门喝茶。'][S.rent], d: L.apply(S, L.me(S), { fame: [3, 0, -4][S.rent], mood: [3, 0, -2][S.rent] }) }; } },
      !S.hall && { id: 'cl_hall', n: '建祠堂', x: '家声不易衰落，祭祖更隆重', cost: 120, off: S.fame < 60 ? '家声到 60 再建' : '', run(S) { S.hall = 1; S.fame += 15; L.note(S, '建成祠堂。'); return { title: '祠堂落成', x: '牌位一排排请了进去。最前面留着一格空的，谁也没说是给谁的。', d: { ...L.apply(S, L.me(S), { mood: 9, fame: 3 }), ...pay(S, 120) } }; } },
      !S.school && { id: 'cl_academy', n: '办族学', x: '家中子弟读书更快，每年花四两', cost: 80, off: S.fame < 50 ? '家声到 50 再办' : '', run(S) { S.school = 1; S.fame += 10; L.note(S, '开办族学。'); return { title: '开学', x: '头一天，先生点了十一个名，应了十二声。多的那声，是只八哥。', d: { ...L.apply(S, L.me(S), { mood: 8, fame: 3 }), ...pay(S, 80) } }; } },
      { id: 'cl_trust', n: '置族田', x: `拿一份田充公，断炊时救急（已有 ${S.trust}）`, off: S.land < 2 ? '至少要有两份田' : S.trust >= 3 ? '族田已足' : '', run(S) { S.land--; S.trust++; S.fame += 7; return { title: '族田', x: '界石上刻了四个字：子孙勿卖。刻字的师傅说，这四个字他刻得最多。', d: L.apply(S, L.me(S), { mood: 5, fame: 2 }) }; } },
    ];
  });

  /* ═══ 岁月 ═══ */
  L.hooks.month.push((S, lines) => { for (const p of L.living(S)) if ((S.m - p.b) % 12 === 0 && p.tags.length < 3) shape(S, p, lines); });
  L.hooks.year.push((S, p, lines) => {
    if (S.f.whole && homeSibs(S).length && S.m - S.f.whole > 240) S.f.whole = 0;
    if (S.trust && L.rnd(S) < .3) S.fame += S.trust;
    if (S.debt > 20) lines.push(`这一年，利息又滚了 ${Math.round(S.debt * .18)} 两。`);
  });
  L.hooks.heir.push((S, h, old) => {
    if (h.tags) shape(S, h); const age = L.age(S, h);
    if (S.f.whole) S.f.whole = 0; if (S.f.takeAt) delete S.f.takeAt;
    if (h.job === 'king' || old.job === 'king') return;
    if (age < 15) S.q.push({ id: 'cl_young', at: S.m + 1, c: {} }); else if (homeSibs(S).length) S.q.push({ id: 'cl_split', at: S.m + 6, c: {} });
    if (!old.n.startsWith(h.sur) || (h.fa === old.id || h.mo === old.id) && age === 9 && !h.tags.length) S.q.push({ id: 'cl_adopt', at: S.m + 2, c: {} });
    if (S.debt > 5 || L.rnd(S) < .25) S.q.push({ id: 'cl_estate', at: S.m + 3, c: {} });
  });
  Object.assign(L, { rules, shape, divide });
})(typeof window === 'undefined' ? globalThis : window);
