/* 自动调度：玩家只看族谱、点弹窗。必须最后加载（在 stages.js 之后、main.js 之前）。
 * 一、事件的主角可以是任何一位在家的人：临时把 S.me 换成那个人，用原有事件库抽、算、结算，再把「你」改写成名字。
 * 二、上学、报考、择业、升迁、置产这些原本要自己去点的事，时机到了就弹出来问。
 * 三、祖荫：隔几年三选一，全家长期加成（数值见 D.BLESS，倍率由 life.js 的 mod 读取）。
 * 存档新增：S.ev.who 主角；p.que 各人自己的后续事件；S.bless、S.blessAt、S.earn 累计进项、S.m0 起始月。 */
(function (root) {
  const L = root.Life, D = root.DATA, O = { step: L.step, current: L.current, choose: L.choose, inherit: L.inherit, create: L.create };
  D.BLESS = {
    ren: { n: '人丁兴旺', x: '每年按人口添银，每人半两', max: 3, mod: {} }, tian: { n: '风调雨顺', x: '田铺收成多一成二', max: 3, mod: { est: 1.12 } }, jian: { n: '精打细算', x: '全家用度省一成', max: 2, mod: { live: .9 } },
    wen: { n: '文曲照门', x: '读书快一成二', max: 3, mod: { learn: 1.12 } }, wu: { n: '将门之风', x: '习武快一成二', max: 2, mod: { might: 1.12 } }, yi: { n: '祖师赏饭', x: '本业精进快一成', max: 3, mod: { skill: 1.1 } },
    he: { n: '家和万事兴', x: '情分不易淡', max: 2, mod: { bond: .8 } }, xi: { n: '喜上眉梢', x: '心情好得快些', max: 2, mod: { mood: 1.05 } }, de: { n: '积善之家', x: '家声涨得快一成二', max: 3, mod: { fame: 1.12 } }, ke: { n: '高朋满座', x: '人情长得快一成二', max: 2, mod: { social: 1.12 } },
    shou: { n: '松鹤延年', x: '每年正月，全家健康添一', max: 3, mod: {} }, qi: { n: '枯木逢春', x: '立得一笔横财，八十两', max: 1, mod: {} },
  };
  /** 把旁白里的「你」换成名字；引号里的话不动 */
  const third = (x, q) => { let n = 0; return String(x).split(/(「[^」]*」)/).map((s, i) => i % 2 ? s : s.replace(/你们家/g, '自家').replace(/你们/g, '两个人').replace(/你(自己)?/g, (m, z) => (n++ ? (q.g === 'f' ? '她' : '他') : q.n) + (z || ''))).join(''); };
  function as(S, q, fn) {
    if (!q || q.id === S.me) return fn();
    const k = { me: S.me, q: S.q, gen: S.gen, preg: S.f.preg, last: S.lastAge, focus: S.focus }, tail = S.log[S.log.length - 1]; q.seen = q.seen || {}; q.f = q.f || {};
    S.me = q.id; S.q = q.que || []; S.gen = Math.max(2, S.gen);
    try { return fn(); } finally {
      if (S.q.length) q.que = S.q; else delete q.que;
      Object.assign(S, { me: k.me, q: k.q, gen: k.gen, lastAge: k.last, focus: k.focus }); S.f.preg = k.preg;
      const at = S.log.lastIndexOf(tail) + 1, add = S.log.splice(at).filter(l => !/享年/.test(l.x)); for (const l of add) S.log.push({ ...l, a: L.age(S, L.me(S)), x: l.x.includes(q.n) ? l.x : `${q.n}：${third(l.x, q)}` });
      const h = L.me(S); if (h.dead && S.phase === 'play') { const c = h.cause; h.dead = 0; L.die(S, h, c); } else if (S.phase === 'dead') { S.phase = 'play'; if (q.dead) { const c = q.cause; q.dead = 0; L.die(S, q, c); } else q.out = 1; } // 离开的是家人，不是当家人
    }
  }
  const star = S => (S.ev && S.ev.who && S.ppl[S.ev.who]) || null, home = S => L.living(S).filter(p => !p.out && p.id !== S.me);

  /* ── 作息自动安排 ── */
  function focus(S) {
    const p = L.me(S), a = L.age(S, p), kin = L.spouse(S, p) || L.kids(S, p).some(k => L.alive(k) && !k.out) ? 'family' : 'rest';
    if (p.body < 42 || p.mood < 40) return ['rest', kin]; if (a < 13) return [['study', 'train', 'study', 'rest'][Math.floor(S.m / 3) % 4], 'rest'];
    const r = p.job ? L.nextRank(p) : null, MAP = { learn: 'study', might: 'train', skill: 'work', social: 'social', fame: 'social', body: 'rest', looks: 'rest' }, miss = r ? Object.entries(r.need).filter(([k, v]) => MAP[k] && p[k] < v + 4).map(([k]) => MAP[k]) : [];
    return [miss.length ? miss[S.m % miss.length] : p.job ? 'work' : 'study', S.m % 3 === 0 ? 'rest' : kin];
  }

  /* ── 时机：弹窗来问 ── */
  const T = {
    free: ['home', 'night', 'steward', '赎身', '攒下的银子够二十两了。那几张发黄的卖身契，就锁在主家的柜子里。'], turn: ['street', 'dusk', 'elder', '岔路口', '有个旧相识来找你，说：以你现在的本事，何不换条路走走？'], bless: ['temple', 'dusk', 'elder', '祖荫', '祭祖那夜，香灰落成一行字。老人说，祖宗问这一家：往后想要什么？'],
    school: ['study', 'day', 'elder', '上学', '你趴在学堂窗外，跟着里头的声音，一个字一个字地念。'], exam: ['study', 'dusk', 'shen', '考期将近', '县里贴出了考期。你站在告示前面，看了很久。'], door: ['study', 'dusk', 'officer', '门路', '有人递来一句话：眼下有个机会，就看你愿不愿意。'],
    job: ['street', 'day', 'elder', '谋个营生', '总不能一直闲在家里。你走了半条街，打听到几处正在招人。'], rise: ['study', 'day', 'officer', '更进一步', '位子空出来了，盯着的人不止一个。你要不要去争一争？'], work: ['street', 'day', 'lord', '手头的活计', '这个月不算忙，你琢磨着做点什么。'],
    estate: ['village', 'day', 'lord', '置产', '牙人上门，摊开几张契纸：「价钱正合适，晚了可就没了。」'], kin: ['home', 'dusk', 'elder', '家里的事', '晚饭后没有人起身。老人咳了一声：有件事，该定一定了。'],
  };
  const MORE = {
    estate: ['邻村有人急着用钱，托你问：手里的产业，要不要接过去？', '算盘拨到半夜，账上难得有了余钱。你看着窗外的地，动了心思。'],
    rise: ['有人在你耳边说：上头正在挑人。说完就走了，像是什么也没说过。', '你在门外站了一会儿，听见里头正提到你的名字。'],
    job: ['隔壁的后生背着包袱出了门。娘看看他，又看看你，什么也没说。', '米缸又见了底。你把鞋底补好，决定出门找一条活路。'],
    work: ['天还没亮你就醒了，躺着把手上的活计想了一遍。', '有位老主顾捎来口信，问你最近得不得空。'],
    kin: ['堂前的灯换了新芯，一家人都到齐了，等着你开口。', '年景还算平顺，你想着，该为这个家做点长久的事。'],
    school: ['你用树枝在地上写了一个字，写反了。过路的先生停下来，替你改了一笔。'], exam: ['同窗来敲窗：「考期定了，你去不去？」他已经把两个人的干粮都备好了。'],
  };
  const NO = { school: '先在家里玩两年', exam: '这一科先不去', door: '再想想', job: '再等等看', rise: '不争，安稳就好', turn: '老本行做熟了，不换', work: '歇一歇', estate: '银子先存着', kin: '改日再说', free: '再攒一攒' }, no = { ok: { x: '日子照旧过。', d: { mood: 2 } } };
  const RUN = { force, job: (S, i) => L.seekJob(S, i), rise(S, i) { const p = L.me(S), q = L.promo(S), w = q && D.RISE_WAYS && D.RISE_WAYS(S, p, q), r = L.rise(S, w && i ? w.add[i] : 0); if (!r) return r; if (r.rise) r.g = L.spread(S, p, [['home', { mood: 5 }]]); else if (i === 'c') { const c = D.RISE[p.job].c; r.x = c[1]; for (const [k, v] of Object.entries(L.apply(S, p, c[2]))) r.d[k] = (r.d[k] || 0) + v; } return r; }, turn: (S, i) => L.turn(S, i), buy: (S, i) => L.buy(S, i), act: (S, i) => L.doAction(S, i), bless(S, i) { S.bless = S.bless || {}; S.bless[i] = (S.bless[i] || 0) + 1; if (i === 'qi') S.money += 80; L.note(S, `得祖荫：${D.BLESS[i].n}。`); return { title: D.BLESS[i].n, x: `香燃尽了，灰还立着。${D.BLESS[i].x}。`, d: L.apply(S, L.me(S), { mood: 5 }) }; } };
  L.reg(Object.entries(T).map(([k, [a, b, c, n, x]]) => ({ id: 'of_' + k, w: 0, stage: [a, b, L_npc(c)], title: (v, c) => c.t || n, text: (v, c) => c.x ? c.x : k === 'bless' && c.first ? '新当家的头一回祭祖。香灰落成一行字，像在问：往后想要什么？' : [x, ...(MORE[k] || [])][v.S.m % (1 + (MORE[k] || []).length)], opts: (v, c) => [...c.l.map(o => ({ t: o.t, ok: { x: '', d: {}, do: (S, p, c) => { c.res = RUN[o.k](S, o.id) || { title: '错过了', x: '等你下定决心，机会已经不在了。', d: {} }; } } })), ...(NO[k] ? [{ t: NO[k], ...no }] : [])] })));
  function L_npc(c) { return root.Art && root.Art.NPC[c] ? c : 'elder'; }
  /** 差一点点的行当：可以硬着头皮去试，机会小，失败要受罚 */
  function hard(S, p) {
    if (S.m - p.tried < 12) return []; const l = L.jobs(S).filter(j => /^还差/.test(j.off) && !/银两/.test(j.off)).map(j => { const n = Object.entries(j.need).filter(([k, v]) => k !== 'money' && p[k] < v); return { j, r: Math.min(...n.map(([k, v]) => p[k] / v)), n }; }).filter(x => x.n.length && x.r > .5).sort((a, b) => b.r - a.r)[0];
    return l ? [{ k: 'force', id: l.j.id, t: `强求${l.j.n}（${l.n.map(([k, v]) => `${L.STAT[k]} ${Math.round(p[k])}/${v}`).join('，')}）`, cost: l.j.cost || 0, p: cl(.06 + .3 * l.r * l.r), force: 1 }] : [];
  }
  function force(S, id) {
    const p = L.me(S), t = D.TRACKS[id], r = t.ranks[0], j = L.jobs(S).find(x => x.id === id), n = j ? Object.entries(j.need).filter(([k, v]) => k !== 'money' && p[k] < v) : [], q = n.length ? Math.min(...n.map(([k, v]) => p[k] / v)) : 1; p.tried = S.m; S.money -= r.cost || 0;
    if (L.rnd(S) < cl(.06 + .3 * q * q)) { L.takeJob(S, p, id); L.note(S, `破格成为${r.n}。`); return { rise: 1, title: r.n, x: '本事还差一截，可那股不肯走的劲头，让人改了主意。', d: L.apply(S, p, { fame: 3, mood: 12 }) }; }
    return { title: '自取其辱', x: L.pick(S, ['当众出了丑。回来的路上，你绕了远路，怕遇见熟人。', '人家没有骂你，只是把门轻轻关上了。', '你逞强伤了身子，躺了半个月，药钱还是借的。']), d: { ...L.apply(S, p, { mood: -13, body: -7, fame: -4 }), ...(r.cost ? { money: -r.cost } : {}) } };
  }
  function chance(S, big) { // 在 as() 里调用：me 就是正在看的这个人
    const p = L.me(S), a = L.age(S, p), f = p.f, out = (k, cd, l) => { if (S.m - (f['o_' + k] ?? -999) < cd) return false; l = l(); const more = l.more; l = l.filter(o => (o.cost || 0) <= S.money).slice(0, 3); l.more = more; if (!l.length) return false; f['o_' + k] = S.m; S.ev = { id: 'of_' + k, c: { l, ...(l.more || {}) } }; return true; };
    const acts = re => L.actions(S).filter(x => !x.off && re.test(x.id) && (x.cost || 0) <= S.money).map(x => ({ k: 'act', id: x.id, t: x.n, cost: x.cost || 0, p: x.p ?? null }));
    if (S.f.bonded) return big && S.money >= 20 && out('free', 6, () => [{ k: 'buy', id: 'free', t: '全家赎身，从此做良民', cost: 20 }]);
    if (p.job === 'king' || f.nun) return false;
    if (a >= 6 && a < 16 && out('school', 36, () => acts(/^x_sch_/))) return true;
    if (a >= 10 && !f.reg && out('exam', 16, () => acts(/^(x_reg|g_wu)$/))) return true;
    if (a >= 16 && out('door', 15, () => acts(a >= 60 ? /^g_(appoint|retire)$/ : /^g_(appoint|wait|back|rec|yin|buy|jian|li)$/))) return true;
    if (!p.job && a >= 15 && a < 58 && !f.reg && !f.retire && p.id && out('job', a < 20 ? 20 : 26, () => L.jobs(S).filter(j => !j.off).sort((x, y) => y.p + (y.g || 0) * .05 - x.p - (x.g || 0) * .05).filter((j, i, l) => i < 2 || i === 2 + S.m % Math.max(1, l.length - 2)).map(j => ({ k: 'job', id: j.id, t: `${j.n}，从${j.first}做起`, cost: j.cost || 0, p: j.p })).slice(0, 2).concat(hard(S, p)))) return true;
    if (p.job && out('rise', 28, () => { const q = L.promo(S), w = q && !q.off && D.RISE_WAYS && D.RISE_WAYS(S, p, q); if (w) { w.l.more = { t: w.title, x: w.text }; return w.l; } return q && !q.off ? [{ k: 'rise', t: `谋「${q.r.n}」${q.r.pin ? '，' + q.r.pin : ''}`, cost: q.r.cost || 0, p: q.p }] : []; })) return true;
    if (p.job && L.turns && L.rnd(S) < .06 && out('turn', 90, () => L.turns(S, p).filter(x => x.ok).map(x => ({ k: 'turn', id: x.i, t: `${x.t}（${D.TRACKS[x.to].ranks[x.at - 1].n}）`, cost: x.cost })))) return true;
    if (p.job && L.rnd(S) < .05 && out('work', 24, () => acts(/^t_/).sort(() => 0).slice(S.m % 2))) return true;
    if (big && a >= 16) {
      if (S.money > 45 && out('estate', 32, () => { const e = L.estate(S), l = []; if (S.money > e.land * 1.3) l.push({ k: 'buy', id: 'land', t: '买田十亩', cost: e.land }); if (S.money > e.shop * 1.3) l.push({ k: 'buy', id: 'shop', t: '开一间铺', cost: e.shop }); if (e.house && S.money > e.house.cost * 1.3) l.push({ k: 'buy', id: 'house', t: `换${e.house.n}`, cost: e.house.cost }); return l; })) return true;
      if (L.rnd(S) < .08 && out('kin', 18, () => { const l = acts(/^cl_/); return l.slice(S.m % Math.max(1, l.length - 2)); })) return true;
    }
    return false;
  }

  /* ── 长相：九处五官，各随父母，偶有变化；兄弟姐妹不会一个样 ── */
  const GENE = [3, 4, 5, 4, 4, 4, 12, 3, 3], hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ h >>> 13) >>> 0; };
  function gene(S, p) {
    if (p.gene) return p.gene; const pa = [p.fa, p.mo].map(i => i && S.ppl[i]).filter(Boolean).map(q => gene(S, q)), sib = L.all(S).filter(q => q !== p && q.gene && (q.fa && q.fa === p.fa || q.mo && q.mo === p.mo)).map(q => q.gene); let g, k = 0;
    do { g = GENE.map((n, i) => { const h = hash(`${S.seed}/${p.id}/${i}/${k}`), w = h % 100, r = Math.floor(h / 100); return pa.length && i !== 6 && w < 72 - k * 8 ? pa[r % pa.length][i] : r % n; }); k++; } while (k < 9 && sib.some(q => q.filter((x, i) => x !== g[i]).length < 4));
    return p.gene = g;
  }

  /* ── 生病：先是小病，拖成大病，大病会死人 ── */
  const SICK = a => a < 10 ? ['痘疹', '惊风', '痢疾'] : a < 50 ? ['风寒', '伤寒', '疟疾', '咳疾'] : ['风寒', '心疾', '咳血', '中风'], dr = S => L.living(S).some(q => q.job === 'medic' && !q.out) ? .08 + (L.mod(S, 'heal') - 1) : 0, cl = v => Math.max(.05, Math.min(.95, v)), well = (S, p) => { delete p.ill; };
  L.reg([
    { id: 'au_ill', w: 0, stage: ['home', 'ill', 'elder'], title: v => v.p.ill ? `染了${v.p.ill.n}` : '病了', text: v => [`你夜里发起热来，盖了三床被子还说冷。大夫把过脉，说是${v.p.ill?.n}。`, `你端着碗，手忽然一软，碗碎了。大夫来看过，说是${v.p.ill?.n}，拖不得。`, `你已经两天没下床。屋里一股药味，大夫写了个方子：${v.p.ill?.n}。`][v.S.m % 3], opts: [
      { t: '请城里最好的大夫', cost: s => Math.max(8, Math.round(s.S.money * .07)), p: s => cl(.8 + dr(s.S) + s.p.body / 500), ok: { x: '七天后，屋里有了要粥喝的声音。', d: { body: 3, mood: 5 }, do: well }, no: { x: '药吃了一筐，病没有退。大夫摇摇头，把诊金退了一半。', d: { body: -10, mood: -6 }, do: worse } },
      { t: '抓几副药，在家养着', cost: 3, p: s => cl(.5 + dr(s.S) + s.p.body / 330), ok: { x: '病去如抽丝。能下地那天，院子里的花已经开过了。', d: { body: -3 }, do: well }, no: { x: '好了两天，又重了。', d: { body: -12, mood: -6 }, do: worse } },
      { t: '硬扛过去', p: s => cl(.22 + s.p.body / 210), ok: { x: '出了一身透汗，竟然好了。往后逢人就说这一回。', d: { body: -5, mood: 3 }, do: well }, no: { x: '到底没扛住。', d: { body: -14, mood: -8 }, do: worse } }] },
    { id: 'au_ill2', w: 0, stage: ['home', 'snow', 'elder', 'snow'], title: '病重', text: v => [`你瘦得脱了形，认人也慢了。大夫把家里人叫到门外，声音压得很低。`, `你半夜醒来，说梦见了小时候的院子。守夜的人背过脸去擦眼睛。`][v.S.m % 2], opts: [
      { t: '砸锅卖铁，也要求那味药', cost: s => Math.max(15, Math.round(s.S.money * .35)), p: s => cl(.6 + dr(s.S) + s.p.body / 500), ok: { x: '开春的时候，你扶着墙走到了门口，说：太阳真好。', d: { body: 14, mood: 10 }, do: well }, no: { x: '药熬好了，人没有等到。灯花爆了一下，屋里就静了。', d: {}, do: (S, p) => L.blow(S, p, 50) } },
      { t: '不折腾了，好好陪着', p: s => cl(.14 + s.p.body / 260), ok: { x: '谁也没想到，你自己慢慢缓了过来。大夫说：这是命里该有的。', d: { body: 6, mood: 14 }, do: well }, no: { x: '走的时候很安静，手一直被人握着。窗外的雪，下了一夜。', d: {}, do: (S, p) => L.blow(S, p, 50) } }] },
    { id: 'au_split', w: 0, stage: ['home', 'night', 'spouse', 'rain'], title: '过不下去', text: v => { const q = L.spouse(v.S, v.p), n = q ? q.n : '那个人'; return [`你和${n}已经三个月没说一句整话。今晚，桌上多了一张纸，写着「一别两宽」。`, `为了一只碗，你和${n}吵到半夜。吵到最后，两个人都不记得是为了什么。`, `${n}收拾好了包袱，坐在床沿上，像在等一个人开口留。`][v.S.m % 3]; }, opts: [
      { t: '签字和离，好聚好散', ok: { x: '你们在路口分手，一个往东，一个往西，都走得很慢。', d: { mood: -14, money: s => -Math.round(Math.max(0, s.S.money) * .18) }, do: split } },
      { t: '认个错，再过下去', p: s => cl(.4 + s.p.social / 220), ok: { x: '那张纸被拿去垫了桌脚。桌子从此不晃了。', d: { mood: 8, bond: 34 } }, no: { x: '「你去年也是这么说的。」', d: { mood: -10, bond: 5 } } },
      { t: '为了孩子，凑合着过', ok: { x: '两个人，两盏灯。', d: { mood: -9, bond: -3 } } }] },
  ]);
  /* ── 人生关口：七岁、十二、十六、三十、四十五、六十，人人都会遇到一次 ──
   * req 够了把握大；不够也能强求，机会小，失败要受罚。没钱的选项会灰掉。 */
  const REQ = (k, need, t, ok, bad, x = {}) => ({ t: v => v.p[k] >= need ? t : `${t}（${L.STAT[k]} ${Math.round(v.p[k])}/${need}，强求）`, p: s => s.p[k] >= need ? cl(.72 + (s.p[k] - need) / 90) : cl(.08 + .42 * (s.p[k] / need) ** 2), ok, no: bad, req: [k, need], ...x });
  const plan = (k, n, o = {}) => (S, p) => { p.plan = k; if (n) L.apply(S, p, n); for (const a in o) p.apt[a] = Math.min(1.7, p.apt[a] + o[a]); }, sch = id => (S, p) => { p.f.sch = id; p.plan = 'study'; L.note(S, `入${L.Exam.SCH[id].n}读书。`); };
  const school = (id, x) => { const c = L.Exam.SCH[id]; return { t: `进${c.n}${c.fee ? '' : '，不收钱'}`, cost: c.fee * 2, if: v => c.ok(v.S, v.p, v.age), ok: { x, d: { learn: 4 }, do: sch(id) } }; };
  const poor = v => v.S.money < 8, st7 = v => (v.S.m + v.p.id.length + v.S.ppl[v.p.id].b) % 3;
  L.reg([
    { id: 'st_7', w: 0, stage: ['village', 'day', 'elder', 'petal'], title: '开蒙', text: v => poor(v) ? '你七岁了，到了开蒙的年纪。家里把钱罐倒过来，磕了又磕，掉出来几个铜板。' : ['你七岁了，到了开蒙的年纪。学堂里的读书声，隔着一条河都听得见。', '你七岁了。抓来的笔、锄头和木剑摆在桌上，一家人看你先摸哪一样。', '你七岁了。先生路过门口，问了你三个字，你答对了两个。'][st7(v)], opts: () => [
      school('si', '先生的戒尺很响，字却写得真好看。'), school('jia', '帘子那头的先生说：这一句，再念一遍。'), school('she', '六十个孩子挤在一间庙里，念得屋檐上的麻雀都会了。'),
      { t: '站在窗外偷听，求先生收留', if: v => poor(v), p: s => cl(.2 + (s.p.apt.learn - .6) * .6), ok: { x: '先生推开窗：「进来听，外头冷。」束脩的事，他一个字也没提。', d: { learn: 7, mood: 10 }, do: (S, p) => { p.f.sch = p.g === 'm' ? 'she' : null; p.plan = 'study'; p.f.fav = 1; p.apt.learn = Math.min(1.7, p.apt.learn + .12); } }, no: { x: '窗子从里头关上了。你在雪地里站到散学。', d: { mood: -9, body: -5 } } },
      { t: '跟着师傅学手艺', ok: { x: '头三个月只许扫地。第四个月，师傅把一把旧凿子放进你手里。', d: { skill: 5 }, do: plan('craft', 0, { skill: .06 }) } }, { t: '扎马步，学几手拳脚', ok: { x: '你一炷香没站完就倒了，爬起来又站。', d: { might: 5, body: 3 }, do: plan('train', 0, { might: .06 }) } }, { t: '还小，满山跑去吧', ok: { x: '你认得了每一棵结果子的树。', d: { mood: 12, body: 5 }, do: plan('play') } }].slice(0, 99) },
    { id: 'st_12', w: 0, stage: ['street', 'day', 'elder', 'leaf'], title: '十二岁', text: v => ['你十二岁，裤脚又短了一截。大人们坐在一起，说的是你往后的路。', '你十二岁了，能挑半桶水，也能看懂大人的脸色。该往哪条路上走？'][st7(v) % 2], opts: () => [
      REQ('learn', 22, '苦读，奔着功名去', { x: '先生把自己批注过的旧书给了你，书页都翻软了。', d: { learn: 6, mood: 3 }, do: plan('study', 0, { learn: .14 }) }, { x: '先生合上你的文章，半天没说话。你把灯油熬干了，字还是认不全。', d: { mood: -12, body: -6 }, do: plan('study') }, { cost: 6 }),
      REQ('might', 20, '投武馆，练真本事', { x: '馆主捏了捏你的胳膊，点了头。', d: { might: 7, body: 4 }, do: plan('train', 0, { might: .14 }) }, { x: '头一天就摔断了胳膊。馆主说：回家养着吧。', d: { body: -15, mood: -7 } }, { cost: 4 }),
      REQ('skill', 12, '拜名匠，学一门绝活', { x: '师傅看完你做的小板凳，坐了上去，没散。', d: { skill: 7 }, do: plan('craft', 0, { skill: .14 }) }, { x: '你弄坏了一块好料，赔了钱，还被赶了出来。', d: { money: -6, mood: -9 } }),
      { t: '去帮工，给家里添点钱', ok: { x: '第一个月的工钱，你一文没动，全摆在了桌上。', d: { money: 7, body: -3, social: 4 }, do: plan('social') } }] },
    { id: 'st_16', w: 0, stage: ['temple', 'day', 'elder', 'petal'], title: '成人', text: v => v.g === 'f' ? '你十六岁，行了及笄礼。簪子插进发间那一刻，镜子里的人忽然有点陌生。' : '你十六岁，束发成人。长辈替你正了正衣冠，问：往后，想做个什么样的人？', opts: [
      { t: '有学问的人', ok: { x: '你把这句话写在了书的扉页上。', d: { learn: 3 }, do: plan('study', 0, { learn: .1 }) } }, { t: '有本事的人', ok: { x: '长辈笑了：本事这东西，偷不走。', d: { skill: 4 }, do: plan('craft', 0, { skill: .1 }) } }, { t: '走到哪里都有朋友的人', ok: { x: '那天的酒席上，你给每一桌都敬了酒。', d: { social: 5, mood: 3 }, do: plan('social', 0, { social: .12 }) } },
      REQ('might', 32, '谁也不敢欺负的人', { x: '你当场劈开了三块青砖。', d: { might: 5, fame: 4 }, do: plan('train', 0, { might: .12 }) }, { x: '砖没有断。你把手藏进袖子里，笑着说不疼。', d: { body: -9, fame: -3 } })] },
    { id: 'st_30', w: 0, stage: ['home', 'dusk', 'elder', 'leaf'], title: '而立', text: '你三十岁了。夜里算了一笔账：剩下的日子，也没有想的那么多。', opts: [
      { t: '拼一把，把本业做到顶', ok: { x: '铺盖搬进了作坊。家里的饭，总给你留一份在锅里。', d: { skill: 6, bond: -7, body: -4 }, do: plan('craft', 0, { skill: .1 }) } }, { t: '多陪陪家里人', ok: { x: '你开始记得每个人爱吃什么。', d: { bond: 16, mood: 9 } } }, REQ('social', 40, '设宴结交，攒下人脉', { x: '散席时，三个人邀你下个月再聚。', d: { social: 7, fame: 6 }, do: plan('social', 0, { social: .1 }) }, { x: '来的人比椅子少。剩菜一家人吃了四天。', d: { mood: -9, fame: -4 } }, { cost: 12 })] },
    { id: 'st_45', w: 0, stage: ['study', 'dusk', 'elder', 'leaf'], title: '知命之前', text: '你在梳子上看见一把白发。年轻时没做的那件事，还做不做？', opts: [
      REQ('fame', 40, '做！趁还走得动', { x: '你做成了。旁人问你图什么，你想了想，说：图睡得着。', d: { fame: 9, mood: 14 } }, { x: '折腾一年，钱花了，人瘦了，事没成。', d: { mood: -12, body: -8, fame: -5 } }, { cost: 15 }), { t: '把本事教给后生', ok: { x: '你讲得很慢，生怕漏掉哪一句。', d: { fame: 5, bond: 8 }, do: (S, p) => { for (const k of L.kids(S, p)) if (L.alive(k)) L.apply(S, k, { skill: 5, learn: 3 }); } } }, { t: '好好养身子', ok: { x: '你戒了酒，学会了打太极，比划得像在赶鸡。', d: { body: 15, mood: 4 } } }] },
    { id: 'st_60', w: 0, stage: ['home', 'day', 'elder', 'petal'], title: '花甲', text: '你六十岁了。满屋子的人给你敬酒，你忽然想不起其中一个孩子的名字。', opts: [
      { t: '把一辈子的事写下来', ok: { x: '写到第三本，你发现好事比记得的多。', d: { mood: 12, fame: 6 } } }, { t: '含饴弄孙，不问世事', ok: { x: '孩子揪着你的胡子或发髻荡秋千，谁劝也不听。', d: { mood: 16, bond: 10 } } }, { t: '再去看一次从前的地方', cost: 6, ok: { x: '河还是那条河，桥换过了。', d: { mood: 14, body: -4 } } }] },
    { id: 'au_quit', w: 0, stage: ['study', 'snow', 'elder', 'snow'], title: '束脩', text: '又到了交束脩的日子。你把书包收拾好，放在门后，说：我其实也不爱念书。', opts: [
      { t: '借钱也要接着念', ok: { x: '你低头看了很久的书，一页也没翻。', d: { mood: 6, learn: 3 }, do: (S, p) => { const n = 2 * (L.Exam.SCH[p.f.sch]?.fee || 2); S.debt = (S.debt || 0) + n; } } }, REQ('learn', 30, '去求先生免了束脩', { x: '先生说：「交一篇好文章，就当是束脩。」', d: { learn: 4, mood: 9 }, do: (S, p) => { p.f.fav = 1; } }, { x: '先生叹了口气，把你送到了巷子口。', d: { mood: -11 }, do: (S, p) => { p.f.sch = null; p.plan = 'craft'; } }), { t: '不念了，回家帮忙', ok: { x: '那只书包，后来装过鸡蛋、钉子和草药。', d: { mood: -8, skill: 4 }, do: (S, p) => { p.f.sch = null; p.plan = 'craft'; } } }] },
  ]);
  /** 在读的家人（当家人由 exam.js 处理）：每月长学识，二月八月交束脩，交不起就弹窗 */
  function lessons(S) {
    const m = L.month(S); for (const p of home(S)) { const c = p.f.sch && L.Exam.SCH[p.f.sch]; if (!c) continue; if (p.job && !['exam', 'poet', 'clerk'].includes(p.job) || !c.ok(S, p, L.age(S, p))) { p.f.sch = null; continue; }
      p.f.xue = (p.f.xue || 0) + 1; L.apply(S, p, { learn: c.up * .7 * p.apt.learn * (p.learn > 60 ? .8 : 1) }); if ((m === 2 || m === 8) && c.fee && !p.f.fav) { if (S.money >= c.fee) S.money -= c.fee; else if (!S.ev) S.ev = { id: 'au_quit', c: {}, who: p.id }; } } return !!S.ev;
  }
  function gate(S) { for (const p of [L.me(S), ...home(S)]) { const a = L.age(S, p); if (S.f.bonded && a < 30 || p.job === 'king' || p.f.nun) continue; for (const n of [7, 12, 16, 30, 45, 60]) if (a >= n && a <= n + 1 && !p.f['st' + n]) { p.f['st' + n] = 1; S.ev = { id: 'st_' + n, c: {} }; if (p.id !== S.me) S.ev.who = p.id; return true; } } return false; }
  function worse(S, p) { p.ill = { ...(p.ill || { n: '旧疾' }), lv: 2, at: S.m + 2 }; }
  function split(S, p) { // 嫁进来（或入赘）的那一位离开，孩子留下
    const q = L.spouse(S, p); if (!q) return; const go = q.fa || q.mo ? (p.fa || p.mo || p.id === S.first ? q : p) : q; p.sp = q.sp = null; p.f.divorced = q.f.divorced = 1; if (go.id !== S.me || go !== p) { go.out = 1; go.gone = 1; } L.note(S, `${p.n}与${q.n}和离。`); for (const k of L.kids(S, p)) if (L.alive(k)) k.mood = Math.max(5, k.mood - 12);
  }
  const gone = p => !!p.gone || !!(p.out && !p.sp && !p.fa && !p.mo);
  function mishap(S) { // 一个月最多一件
    const l = [L.me(S), ...home(S)], open = (id, q) => { S.ev = { id, c: {} }; if (q.id !== S.me) S.ev.who = q.id; return true; };
    if (L.month(S) === 1) for (const p of l) { const q = L.spouse(S, p); if (q && p.id !== S.me && q.id !== S.me && p.id < q.id) { p.bond = Math.max(4, Math.min(98, p.bond + L.rnd(S) * 22 - 11.5)); q.bond = p.bond; } }
    for (const p of l) if (p.ill) { p.body = Math.max(0, p.body - .8); if (S.m >= p.ill.at) return p.ill.lv > 1 ? open('au_ill2', p) : (delete p.ill, false); }
    for (const p of l) { const a = L.age(S, p); if (!p.ill && S.m - (p.f.sickAt ?? -99) > 30 && L.rnd(S) < .0021 * (p.body < 25 ? 3 : p.body < 45 ? 1.8 : 1) * (a < 7 ? 1.8 : a > 58 ? 2 : 1)) { p.f.sickAt = S.m; p.ill = { n: L.pick(S, SICK(a)), lv: 1, at: S.m + 3 }; return open('au_ill', p); } }
    for (const p of l) { const q = L.spouse(S, p); if (q && !q.out && !['king', 'harem'].includes(p.job) && !['king', 'harem'].includes(q.job) && p.bond < 30 && (p.id === S.me || q.id !== S.me) && S.m - Math.max(p.f.rowAt ?? -99, q.f.rowAt ?? -99) > 16 && L.rnd(S) < .12) { p.f.rowAt = S.m; return open('au_split', p); } }
    return false;
  }

  /* ── 每月 ── */
  function step(S) {
    if (S.phase !== 'play' || S.ev) return null;
    S.focus = focus(S); const b = L.budget(S), lines = O.step(S); S.earn = (S.earn || 0) + Math.max(0, b.job) + Math.max(0, b.others) + b.est; const lv = S.bless || {};
    if (S.phase !== 'play') return lines;
    if (L.month(S) === 1) { if (lv.ren) { const n = Math.round(home(S).length * .5 * lv.ren + .5); S.money += n; S.earn += n; } if (lv.shou) for (const p of L.living(S)) p.body = Math.min(100, p.body + lv.shou); }
    L.living(S).forEach(p => { gene(S, p); const q = L.spouse(S, p); if (q && q.out && !p.out && !p.fa && !p.mo && p.id !== S.me) p.out = 1; }); /* 嫁到外面的随夫家走 */ if (S.ev || lessons(S) || mishap(S) || gate(S)) return lines;
    if (S.m >= (S.blessAt ?? (S.blessAt = S.m + 30)) && !S.f.bonded) { const l = Object.keys(D.BLESS).filter(k => (lv[k] || 0) < D.BLESS[k].max), c = []; while (c.length < 3 && l.length) c.push(l.splice(Math.floor(L.rnd(S) * l.length), 1)[0]); const first = S.blessAt === S.heirAt; S.blessAt = S.m + 84; if (c.length) { S.ev = { id: 'of_bless', c: { first, l: c.map(k => ({ k: 'bless', id: k, t: D.BLESS[k].n })) } }; return lines; } }
    const kin = home(S).filter(p => L.age(S, p) >= 5), one = q => { as(S, q, () => { if (S.phase === 'play' && !S.ev) L.draw(S); }); if (S.ev && !S.ev.who && q.id !== S.me) S.ev.who = q.id; return !!S.ev; };
    for (const q of kin) if (q.que && q.que.some(e => !e.at || e.at <= S.m)) if (one(q)) return lines; // 早先埋下的后续
    if (L.calm(S)) return lines;
    // 按需要排：该成家的先说亲，再是各行的职业事件，再是一家人的事，再是时机，最后才是闲事
    const all0 = [L.me(S), ...kin.filter(q => q.id !== S.me)]; if (L.muster && (L.battle(S, all0) || L.muster(S, all0) || L.draft(S, all0) || L.castoff(S, all0) || (L.fate && L.fate(S, all0)))) return lines;
    const me = L.me(S), ask = id => { L.draw(S, e => e.id === id); return !!S.ev; };
    if (!me.sp && L.age(S, me) >= 17 && L.age(S, me) <= 48 && L.rnd(S) < .3 && ask('f_match')) return lines;
    if (kin.some(q => (q.fa === me.id || q.mo === me.id) && !q.sp && !q.f.nowed && L.age(S, q) >= 17) && L.rnd(S) < .07 && ask('k_wed')) return lines;
    if (D.CLANLIFE && S.m - (S.f.famAt ?? -99) > 14 && L.rnd(S) < .16) { S.f.famAt = S.m; L.draw(S, e => D.CLANLIFE.includes(e.id)); if (S.ev) return lines; }
    const busy = [L.me(S), ...kin].filter(q => q.job && S.m - (q.f.jobAt ?? -99) > (['harem', 'eunuch'].includes(q.job) ? (q.id === S.me ? 4 : 12) : q.id === S.me ? 9 : 30)); if (busy.length && L.rnd(S) < .35) { const q = L.rnd(S) < .6 && busy[0].id === S.me ? busy[0] : L.pick(S, busy); q.f.jobAt = S.m; as(S, q, () => L.draw(S, e => e.job && [].concat(e.job).includes(q.job))); if (S.ev) { if (q.id !== S.me) S.ev.who = q.id; return lines; } }
    if (L.rnd(S) < .75) { const all = [L.me(S), ...kin.map(q => [L.rnd(S), q]).sort((x, y) => x[0] - y[0]).map(x => x[1])]; for (const q of all) { const big = q.id === S.me; if (as(S, q, () => chance(S, big))) { if (q.id !== S.me) S.ev.who = q.id; return lines; } } }
    const q = kin.length && L.rnd(S) < .85 ? L.pick(S, kin) : L.me(S); one(q); return lines;
  }
  function current(S) {
    const q = star(S); if (!S.ev) return null; const l = S.ev.c && S.ev.c.l, own = /^of_/.test(S.ev.id), e = as(S, q, () => O.current(S)); if (!e) return e;
    as(S, q, () => { const v = L.view(S), val = x => typeof x === 'function' ? x(v, S.ev.c) : x, raw = val(L.EVS[S.ev.id].opts); for (const o of e.opts) { const r = raw[o.i], up = [], down = [], eat = d => { for (const k in d || {}) { let n; try { n = val(d[k]); } catch { n = 0; } if (n && L.STAT[k]) (n > 0 ? up : down).includes(k) || (n > 0 ? up : down).push(k); } }; eat(r.ok && r.ok.d); eat(r.no && r.no.d); o.up = up; o.down = down; o.g = [...((r.ok && r.ok.g) || []).map(x => [...x, 1]), ...((r.no && r.no.g) || []).map(x => [...x, 0])].map(([k, d]) => ({ n: L.SCOPE[k][0], up: Object.keys(d).filter(a => d[a] > 0), down: Object.keys(d).filter(a => d[a] < 0) })); if (r.req) o.force = v.p[r.req[0]] < r.req[1]; } });
    if (q) { e.title = third(e.title, q); e.text = third(e.text, q); e.who = q.id; e.opts.forEach(o => { o.t = third(o.t, q); }); }
    if (own) e.opts.forEach(o => { const x = l[o.i]; if (x) { o.cost = x.cost || 0; o.p = x.p ?? null; o.force = !!x.force; o.off = o.cost > S.money; } }); return e;
  }
  function choose(S, i) {
    const q = star(S), c = S.ev && S.ev.c; let r = as(S, q, () => O.choose(S, i)); if (!r) return r;
    if (c && c.res) { r = { ...c.res, stage: c.res.stage || r.stage }; } if (S.ev && q && !S.ev.who) S.ev.who = q.id;
    if (q) r = { ...r, title: third(r.title, q), x: third(r.x, q), who: q.id }; return r;
  }
  function inherit(S, id) { const r = O.inherit(S, id); if (S.phase === 'play') { const p = L.me(S); if (p.que) { S.q.push(...p.que); delete p.que; } S.blessAt = S.heirAt = S.m + 2; } return r; }
  /** 家族结算：分数来自历代评分、门第、人口与家产 */
  function tally(S) { const l = S.lives, pop = L.living(S).filter(p => !gone(p)).length, asset = S.land + S.shop + (S.house > 0 ? 1 : 0), years = Math.round((S.m - (S.m0 ?? 0)) / 12), best = l.reduce((a, b) => Math.max(a, b.s), 0), score = Math.round(l.reduce((a, b) => a + b.s, 0) * 10 + S.fame * 2 + pop * 15 + asset * 12 + Math.sqrt(Math.max(0, S.earn || 0)) * 6 + best * 5); return { gen: l.length || S.gen, pop, asset, years, earn: Math.round(S.earn || 0), score }; }
  Object.assign(L, { step, current, choose, inherit, as, third, star, tally, gene, gone, create(o) { const S = O.create(o); S.m0 = S.m; S.earn = 0; S.bless = {}; return S; } });
})(typeof window === 'undefined' ? globalThis : window);
