/* 上学 → 科举 → 入仕 → 官场（参照明制）。
 * 功名记在人身上，和官职分开：p.f.gong  1 过县试 2 童生 3 秀才 4 举人 5 贡士 6 进士；f.jian 捐监。
 * TRACKS.exam 前三阶是读书人的身份（无品），第 4 阶知县起才是官；吏员与佐杂小官另走 TRACKS.clerk。
 * f.path 入仕出身：juan 捐纳 yin 恩荫 jian 举荐 li 吏员；决定仕途天花板。f.hanlin 入过翰林，方可入阁。 */
(function (root) {
  const D = root.DATA, L = root.Life, { O, W, flag, by, cl } = D.H, T = D.TRACKS;
  const R = (n, need, cost, pay, live, g, pin, ok, no = '吏部的回文只有两个字：再议。', gate) => ({ n, need, cost, pay, live, g, pin, ok, no, ...(gate && { gate }) });
  const k = s => 1 + s.rank, note = L.note, age = L.age, has = (p, x) => !!p.f[x];
  const GONG = ['白丁', '县试取中', '童生', '秀才', '举人', '贡士', '进士'];
  const gong = p => Math.max(p.f.gong || 0, p.job === 'exam' ? ([0, 0, 3, 4][p.rank] ?? (p.f.path ? 0 : 6)) : 0);
  const CAP = { juan: 5, li: 5, jian: 6, yin: 7 }, PATH = { juan: '捐纳出身', li: '吏员出身', jian: '举荐出身', yin: '恩荫出身' };

  /* ═══ 文官、吏员、武官 ═══ */
  const viaExam = (S, p) => { const q = nextExam(S, p); return q ? `须考取功名：${q.n}${q.off ? '，' + q.off : '，' + q.when + '开考'}` : '须先考取功名'; };
  const ceil = r => (S, p) => p.f.path && r > CAP[p.f.path] ? `${PATH[p.f.path]}，至此为止` : r === 9 && !p.f.hanlin ? '非翰林不入内阁' : p.id === S.me && !p.f.zhuo && !(p.f.hanlin && r <= 8) ? '须三年考满得「卓异」' : '';
  Object.assign(T.exam, { n: '读书入仕', x: '寒窗应试，或经他途为官。功名要一场场考出来。', base: .85, cls: '士', stat: 'learn', min: 13, ranks: [
    R('读书人', { learn: 20 }, 0, 1.5, 1.5, 1, '', '你在门上贴了张红纸：「闭户读书」。邻居的鸡，从此不敢在你窗下打鸣。', '先生翻了翻你的字，说：先把书读熟。'),
    R('秀才', { gong: 3 }, 0, 8, 4, 3, '', '', '', viaExam), R('举人', { gong: 4 }, 0, 28, 12, 4, '', '', '', viaExam), R('知县', { gong: 6 }, 0, 62, 26, 5, '正七品', '', '', viaExam),
    R('知州', { skill: 40, fame: 26 }, 20, 88, 34, 6, '从五品', '你升了知州。离任那天，县里的人往你轿子里塞满了鸡蛋。', '考语只有「平常」二字。', ceil(5)),
    R('知府', { skill: 52, fame: 40, social: 42 }, 40, 135, 50, 7, '正四品', '绯袍上身，你管着七个县、四十万口人。夜里你算了算，那是四十万顿晚饭。', '吏部门房暗示，是孝敬没有到。', ceil(6)),
    R('侍郎', { skill: 66, fame: 56, social: 56 }, 60, 185, 72, 7, '正三品', '你入京做了侍郎。衙门的椅子很硬，据说是为了让人坐不久。', '圣旨下来，是别人的名字。', ceil(7)),
    R('尚书', { skill: 72, fame: 62, social: 58 }, 90, 270, 98, 8, '正二品', '廷推过半，御笔圈了你的名字。你走进六部大门，忽然想起蒙学里那张缺腿的桌子。', '廷推差了两票。你在值房里坐到天黑。', ceil(8)),
    R('内阁首辅', { skill: 76, fame: 68, social: 62, learn: 72 }, 120, 400, 145, 9, '正一品', '你坐上了那把离龙椅最近的椅子。票拟的笔很轻，落下去，是天下。', '有人比你早到了一步，等了比你多十年。', ceil(9)),
  ] });
  const clerk = { n: '衙门', who: 'm', x: '从书办做起。官是流水，吏是石头。', base: .5, cls: '吏', min: 16, ranks: [
    R('书办', { learn: 20, social: 14 }, 3, 6, 2, 1, '', '你抄的头一份公文，是催你自家税的。', '户房说，缺早有人占了。'), R('典吏', { skill: 24, learn: 26 }, 8, 13, 4, 2, '', '新来的县太爷什么都要问你。你什么都知道，但只说一半。'),
    R('典史', { skill: 42, social: 34 }, 25, 24, 8, 3, '未入流', '你管着一县的牢狱和捕快。虽不入流，街上的人已改口叫你老爷。'), R('主簿', { skill: 56, social: 44, fame: 20 }, 40, 36, 12, 4, '正九品', '你有了官服，补子上是只练鹊。你对着水缸照了半天。'),
    R('县丞', { skill: 66, social: 52, fame: 32 }, 50, 50, 18, 4, '正八品', '你成了一县的二老爷。坐的椅子，比大老爷的矮一寸。')] };
  // 原地插到读书入仕之后：别的文件握着 D.TRACKS 的引用，不能换新对象
  for (const [id, t] of Object.entries(T)) { delete T[id]; T[id] = t; if (id === 'exam') T.clerk = clerk; }
  const ar = T.army.ranks; T.army.ranks = [ar[0], ar[1], ar[2], ar[3], R('指挥使', { skill: 66, might: 60, fame: 46, social: 40 }, 40, 125, 42, 7, '正三品', '一卫五千六百人归你统领。你下的第一道令，是把伙房的锅换大一号。', '兵部说你资历尚浅。'), ar[4]];
  [['', 1], ['从七品', 2], ['正六品', 4], ['正五品', 5], ['正三品', 7], ['正二品', 9]].forEach(([pin, g], i) => { T.army.ranks[i].pin = pin; T.army.ranks[i].g = g; });
  Object.assign(ar[4].need, { fame: 62 });

  /* ═══ 资格与考期 ═══ */
  const official = p => p.job === 'exam' && p.rank >= 4, stuck = p => ['palace', 'harem', 'king', 'eunuch'].includes(p.job) || official(p);
  const schooled = (S, p) => (p.f.xue || 0) >= 12 || gong(p) > 0 || (p.job === 'exam') || ((p.f.fromheir || S.gen > 1) && p.learn >= 24);
  const banned = (S, p) => S.f.bonded ? '家奴之籍，不得应试' : p.g === 'f' && !p.f.guise ? '女子不得应试' : p.f.banexam ? '已被革去功名，永不许考' : [p.fa, p.mo].some(i => i && S.ppl[i] && S.ppl[i].job === 'opera') || p.job === 'opera' ? '优伶之家，不得应试' : '';
  const yr = m => Math.floor(m / 12), mo = m => m % 12 + 1, xiangY = (S, y) => y % 3 === 0 || S.w.enke === y;
  const EX = {
    xian: { n: '县试', g: 1, mon: 2, need: 26, cost: 1, base: .72, on: () => true }, fu: { n: '府试', g: 2, mon: 4, need: 32, cost: 2, base: .6, on: () => true }, yuan: { n: '院试', g: 3, mon: 6, need: 40, cost: 3, base: .2, sl: 200, on: (S, y) => y % 3 !== 2 },
    xiang: { n: '乡试', g: 4, mon: 8, need: 60, cost: 10, base: .02, sl: 700, on: xiangY }, hui: { n: '会试', g: 5, mon: 3, need: 70, cost: 24, base: .055, sl: 550, on: (S, y) => xiangY(S, y - 1) },
    wx: { n: '武乡试', mon: 10, need: 45, cost: 6, base: .42, wu: 1, on: xiangY }, wh: { n: '武会试', mon: 9, need: 58, cost: 18, base: .34, wu: 1, on: (S, y) => xiangY(S, y - 1) },
  };
  const examAt = (S, x) => { for (let m = S.m + 1; m < S.m + 50; m++) if (mo(m) === x.mon && x.on(S, yr(m))) return m; return S.m + 36; };
  const when = (S, m) => { const d = yr(m) - yr(S.m); return (d === 0 ? '今年' : d === 1 ? '明年' : d === 2 ? '后年' : `${L.cn(d)}年后`) + L.cn(mo(m)) + '月'; };
  const kindOf = p => { const g = gong(p); return g >= 6 ? null : g >= 4 ? 'hui' : g === 3 || p.f.jian ? 'xiang' : g === 2 ? 'yuan' : g === 1 ? 'fu' : 'xian'; };
  /** 下一场文试：{ id, n, at, when, cost, off } 供界面显示还差什么 */
  function nextExam(S, p = L.me(S), wu) {
    const id = wu ? (p.f.wuju ? 'wh' : 'wx') : kindOf(p); if (!id || (wu && p.f.wujin)) return null;
    const x = EX[id], at = examAt(S, x), key = wu ? 'might' : 'learn', cost = Math.round(x.cost * (p.f.lin && id === 'xiang' ? .5 : 1)); let off = wu ? (S.f.bonded ? '家奴之籍，不得应试' : p.learn < 14 ? '武科也考策论：学识到 14' : '') : banned(S, p);
    if (!off && !wu && !schooled(S, p)) off = '没上过学，无人作保';
    if (!off && age(S, p) < (wu ? 17 : id === 'xian' ? 10 : id === 'hui' ? 16 : 11)) off = '年纪太小'; if (!off && p[key] < x.need) off = `还差${L.STAT[key]}到 ${x.need}`;
    if (!off && S.f.mourn > at) off = '丁忧守制，不得赴考'; if (!off && p.body < 20) off = '病体支离，进不了考场'; if (!off && at - S.m > 7) off = '未到报名之时';
    return { id, n: x.n, at, when: when(S, at), cost, off };
  }

  /* ═══ 授官与进退 ═══ */
  function office(S, p, rank, path, job = 'exam') {
    L.takeJob(S, p, job, rank); p.tried = -99; if (job === 'exam') { if (path) p.f.path = path; else delete p.f.path; p.f.gpeak = Math.max(p.f.gpeak || 0, rank); } p.f.sch = null; p.skill = Math.max(p.skill, 12); S.fame += rank * 5;
    note(S, `${path ? PATH[path] + '，' : ''}授${L.title(S, p)}${L.rankOf(p).pin ? '（' + L.rankOf(p).pin + '）' : ''}。`);
  }
  const demote = (S, p, n = 1) => { if (!official(p)) return; if (p.rank - n < 4) return sack(S, p); p.rank -= n; p.since = S.m; note(S, `贬为${L.title(S, p)}。`); };
  const sack = (S, p) => { if (!official(p)) return; p.f.ex = Math.max(4, p.rank - 1); p.f.exat = S.m; note(S, `罢${L.title(S, p)}归乡。`); p.job = null; p.rank = 0; p.f.patron = 0; };
  const favor = (S, p, n = 14) => { p.f.patron = 1; p.f.patrontill = S.m + n; };
  /** 取得功名 */
  function pass(S, p, g) {
    p.f.gong = Math.max(p.f.gong || 0, g); p.f.prep = 0; p.f.hfail = 0; if (g === 3) { S.fame += 10; } if (g === 4) S.fame += 35; if (g === 6) S.fame += 90;
    if (g >= 3 && g <= 4) { if (!p.job || p.job === 'exam') { if (p.job !== 'exam') L.takeJob(S, p, 'exam', g - 1); p.rank = g - 1; p.since = S.m; } }
    note(S, g === 1 ? '县试取中。' : g === 6 ? '金榜题名，成为进士。' : `中${GONG[g]}。`);
  }
  const spend = S => { S.en = { m: S.m, n: L.energy(S) - 1 }; }, tired = S => L.energy(S) < 1 ? '这个月没有精力了' : '';
  const pay = (S, p, cost, d) => { S.money -= cost; const o = L.apply(S, p, d); if (cost) o.money = (o.money || 0) - cost; return o; };

  /* ═══ 上学 ═══ */
  const SCH = { // fee 每半年束脩；up 每月多长的学识
    she: { n: '社学', x: '官办，不收钱，先生要管六十个孩子', fee: 0, up: .2, ok: (S, p, a) => p.g === 'm' && a >= 6 && a <= 14 }, si: { n: '私塾', x: '束脩每半年二两，先生盯得紧', fee: 2, up: .38, ok: (S, p, a) => p.g === 'm' && a >= 6 && a <= 20 },
    zu: { n: '族学', x: '本家的学堂，乡绅以上方有', fee: 0, up: .44, ok: (S, p, a) => p.g === 'm' && a >= 6 && a <= 20 && S.fame >= 260 }, jia: { n: '家塾', x: '请先生上门，隔着帘子教', fee: 3, up: .36, ok: (S, p, a) => p.g === 'f' && a >= 6 && a <= 22 },
    xian: { n: '县学', x: '秀才方可入，廪生有米领', fee: 0, up: .34, ok: (S, p, a) => gong(p) === 3 && a < 50 }, shu: { n: '书院', x: '名师讲学，天下同窗，半年六两', fee: 6, up: .5, ok: (S, p, a) => (p.g === 'm' || p.f.guise) && a >= 15 && a < 45 && p.learn >= 42 },
  };
  const canSchool = p => !p.job || ['exam', 'poet', 'clerk'].includes(p.job) && !official(p);
  const act = (id, n, x, off, run, cost = 0) => ({ id, n, x, off: off || '', cost, run });
  L.hooks.action.push({ group: '学业', list(S) {
    const p = L.me(S), a = age(S, p), l = []; if (a > 60 || stuck(p) && p.job !== 'king' || p.job === 'king' || p.f.retire) return l;
    if (!S.f.bonded && canSchool(p)) {
      if (p.f.sch) l.push(act('x_skip', '逃学', '心情好，书不好', tired(S), S => { spend(S); return { title: '逃学', x: L.pick(S, ['你在河边躺了一下午。回去时，先生正在你的座位上打盹。', '你翻出后墙，正撞见另一个翻墙的，是先生。', '你去看了半场戏，后半场被人拧着耳朵看完。']), d: L.apply(S, p, { mood: 10, learn: -1 }), stage: ['port', 'day', 'kid'] }; }), act('x_leave', `离开${SCH[p.f.sch].n}`, '不再交束脩', '', S => { const n = SCH[p.f.sch].n; p.f.sch = null; return { title: '收拾书箱', x: `你把桌面擦干净，离开了${n}。抽屉里留了一只纸折的青蛙。`, d: L.apply(S, p, { mood: -2 }) }; }));
      const opt = Object.entries(SCH).filter(([id, c]) => id !== p.f.sch && c.ok(S, p, a) && !(p.f.sch && c.up <= SCH[p.f.sch].up)).slice(-2);
      for (const [id, c] of opt) l.push(act('x_sch_' + id, `入${c.n}`, c.x, c.fee > S.money ? `束脩要 ${c.fee} 两` : '', S => { p.f.sch = id; note(S, `入${c.n}读书。`); return { title: c.n, x: { she: '六十个孩子挤在一间庙里，跟着先生喊「天地玄黄」，喊得屋檐上的麻雀都会了。', si: '你捧着束脩磕了头。先生收下肉干，先尝了一条：「尚可。」不知说的是肉还是你。', zu: '学堂正中挂着祖宗画像。你背不出书时，他好像皱了皱眉。', jia: '先生隔着帘子教书。你答对了，帘子那边就咳一声。', xian: '明伦堂的石碑上，刻着历科举人的名字。你用袖子擦亮了最末一行空白。', shu: '山门上写着「不问来处」。头一晚，八个人为一句话争到天亮。' }[id], d: pay(S, p, c.fee, { mood: 3 }), stage: ['study', 'day', id === 'she' ? 'monk' : 'shen'] }; }, c.fee));
    }
    if (p.g === 'f' && !p.f.guise && !S.f.bonded && canSchool(p) && a >= 14 && a <= 32 && p.learn >= 38 && !p.sp) l.push(act('x_guise', '女扮男装应试', '一旦败露，功名尽革，重则下狱', '', S => { p.f.guise = 1; note(S, '剪短头发，换上长衫，以男子之名求学。'); return { title: '长衫', x: '你剪下的头发装了一匣子。镜中的少年朝你作了个揖，你还了礼。', d: pay(S, p, 12, { mood: 6, looks: -3 }), stage: ['home', 'night'] }; }, 12));
    const g = gong(p), e = nextExam(S, p);
    if (e && !p.f.reg && (p.g === 'm' || p.f.guise) && !S.f.bonded && a >= 8) {
      l.push(act('x_reg', `报考${e.n}`, `${e.when}开考 · 盘缠保银 ${e.cost} 两`, e.off || (S.money < e.cost ? `盘缠要 ${e.cost} 两` : ''), S => { p.f.reg = { id: e.id, at: e.at }; S.q.push({ id: 'e_' + e.id, at: e.at, c: { k: e.id } }); return { title: `报考${e.n}`, x: { xian: '你找廪生作了保，在名册上写下三代姓名。写到「白丁」二字时，笔顿了一顿。', fu: '船钱、店钱、笔墨钱，你数了三遍。母亲又往包袱里塞了六个煮鸡蛋。', yuan: '学政大人的告示贴出来了，墨迹没干，已经围了三层人。', xiang: '贡院在省城。你和三个同乡凑钱雇了条船，船家说：上一科，我也送过四位。', hui: '雪地里，举人的车插着黄旗：「奉旨会试」。沿途关卡，不敢拦你。' }[e.id], d: pay(S, p, e.cost, { mood: 2 }), stage: ['street', 'day', 'officer'] }; }, e.cost));
    }
    if (p.f.reg && !EX[p.f.reg.id].wu || (e && a >= 12 && schooled(S, p) && !banned(S, p))) {
      l.push(act('x_prep', '闭门备考', `把握更大（已备 ${p.f.prep || 0}/5）`, tired(S) || ((p.f.prep || 0) >= 5 ? '已经背得滚瓜烂熟' : ''), S => { spend(S); p.f.prep = (p.f.prep || 0) + 1; return { title: '备考', x: L.pick(S, ['你把历科程文抄了一遍，抄到最后，已经分不清哪句是自己的。', '灯油又涨价了。你把灯芯剪短，把字写小。', '你破了二十个题。第二十一个，在梦里破的。']), d: L.apply(S, p, { learn: 1.6, mood: -5, body: -1 }), stage: ['study', 'night'] }; }));
      if (g >= 2) l.push(act('x_juan', '投卷名公', '求人赏识，也攒名声', tired(S) || (p.learn < 42 ? '学识到 42 再去献丑' : ''), S => { spend(S); const ok = L.rnd(S) < .3 + p.learn / 250; if (ok) p.f.shi = Math.min(2, (p.f.shi || 0) + 1); return { title: '投卷', x: ok ? '门房三天后来回话：「老爷问，第二篇的末句，是抄的还是想的？」他记住了你的名字。' : '你的文章被垫在了茶盘底下。茶很香。', d: pay(S, p, 3, ok ? { fame: 3, social: 2, mood: 6 } : { mood: -5 }), stage: ['palace', 'day', 'lord'] }; }, 3));
      if (a >= 15) l.push(act('x_trip', '负笈游学', '长见识，交朋友', tired(S), S => { spend(S); return { title: '游学', x: L.pick(S, ['你走了三百里，去问一个字的读音。老先生想了想，说：我也不确定。', '破庙里躲雨，你和一个赶考的瞎子对了一夜的诗。', '你在碑林里拓了七张帖，袖口从此再没洗干净。']), d: pay(S, p, 10, { learn: 3.5, social: 3, mood: 8 }), stage: ['temple', 'dusk', 'shen', 'leaf'] }; }, 10));
    }
    return l;
  } });

  L.hooks.action.push({ group: '仕途', list(S) {
    const p = L.me(S), a = age(S, p), l = [], off = official(p), g = gong(p); if (p.job === 'king' || ['palace', 'harem', 'eunuch'].includes(p.job) || S.f.bonded) return l; const male = p.g === 'm' || p.f.guise;
    if (off) {
      const c = 14 + p.rank * 8;
      l.push(act('g_gift', '孝敬上司', '一年之内升迁更易，手也脏一分', tired(S) || (p.f.patrontill > S.m ? '礼已经送到了' : ''), S => { spend(S); favor(S, p); p.f.tan = (p.f.tan || 0) + 1; return { title: '冰敬炭敬', x: '礼单夹在一部《论语》里送进去。第二天，书还了回来，礼单没有。', d: pay(S, p, c, { social: 3, mood: -3 }), stage: ['palace', 'night', 'lord'] }; }, c));
      l.push(act('g_work', p.f.jing ? '整顿部务' : '巡乡问苦', '长本业与名望', tired(S), S => { spend(S); return { title: p.f.jing ? '部务' : '巡乡', x: L.pick(S, p.f.jing ? ['积了十一年的旧档，你理了出来。最底下压着一只风干的苹果。', '你改了一条旧例，省下三千里的公文往返。没有人谢你，也没有人骂你。'] : ['你脱了官靴下田。老农看了看你的脚，说：大人，苗踩死了。', '你在村口坐了一天，听来四十一件事，办成了三十件。']), d: L.apply(S, p, { skill: 3, fame: 2.5, body: -3 }), stage: p.f.jing ? ['palace', 'day', 'officer'] : ['village', 'day', 'elder'] }; }));
      l.push(act('g_memo', '上书言事', '一纸荣辱', tired(S) || (S.m - (p.f.memo ?? -99) < 18 ? '刚上过书，缓一缓' : ''), S => { spend(S); p.f.memo = S.m; const ok = L.rnd(S) < cl(.35 + p.fame / 220 + p.learn / 400); if (!ok && L.rnd(S) < .45) { demote(S, p); return { title: '触怒天颜', x: '奏疏被掷在殿阶上。你捡起来，掸了掸灰，去收拾行李。', d: L.apply(S, p, { fame: 8, mood: -12 }), stage: ['palace', 'war', 'officer'] }; } return ok ? { title: '留中，照准', x: '朱批四个字：「所言极是。」茶馆里已经有人在背你的奏疏。', d: L.apply(S, p, { fame: 8, mood: 9 }), stage: ['palace', 'day', 'emperor'] } : { title: '石沉大海', x: '奏疏没有回音。你每天路过通政司，都要看一眼那扇窗。', d: L.apply(S, p, { fame: 2, mood: -5 }), stage: ['palace', 'dusk', 'eunuch'] }; }));
      if (p.rank < 9 && S.m - (p.f.moved ?? -99) >= 36) l.push(act('g_move', p.f.jing ? '自请外放' : '谋调京职', p.f.jing ? '外任油水足，离是非远' : '京官清苦，但离圣上近', '', S => { p.f.moved = S.m; const cost = p.f.jing ? 0 : 15; p.f.jing = p.f.jing ? 0 : 1; note(S, p.f.jing ? '调任京职。' : '外放地方。'); return { title: p.f.jing ? '入京' : '外放', x: p.f.jing ? '京城米贵。你在胡同尽头赁了间小院，隔壁住着一位二品，也在自己劈柴。' : '出城时你回头看了一眼。城墙很高，你忽然觉得能喘过气了。', d: pay(S, p, cost, p.f.jing ? { social: 3 } : { mood: 9 }), stage: p.f.jing ? ['street', 'dusk', 'officer'] : ['port', 'day', null, 'petal'] }; }, p.f.jing ? 0 : 15));
      if (a >= 55) l.push(act('g_retire', '告老致仕', '体面还乡，领半俸', '', S => { const n = L.title(S, p); p.f.retire = p.rank; p.job = null; p.rank = 0; note(S, `以${n}致仕还乡。`); return { title: '致仕', x: '你把官印擦了又擦，交了出去。回乡的船走得很慢，你头一回看清两岸有些什么树。', d: L.apply(S, p, { mood: 24, body: 6, fame: 4 }), stage: ['port', 'dusk', null, 'leaf'] }; }));
      return l;
    }
    if (p.f.retire || !male) return l;
    const cool = (f, n) => S.m - (p.f[f] ?? -99) < n ? `${n - S.m + p.f[f]} 个月后再试` : '', enter = (f, n, ok, no, r, path, job, cost, stage) => S => { p.f[f] = S.m; const win = L.rnd(S) < n; if (win) office(S, p, r, path, job); return { title: win ? L.title(S, p) : '没有下文', x: win ? ok : no, d: pay(S, p, cost, win ? { mood: 12 } : { mood: -8 }), stage, rise: win ? 1 : 0 }; };
    if (p.f.ex) l.push(act('g_back', '谋求起复', `旧识多，机会就大 · 花 ${30} 两`, S.f.mourn > S.m ? '守制未满' : S.m - p.f.exat < 24 ? '风头未过，至少等两年' : cool('backat', 12), S => { p.f.backat = S.m; const win = L.rnd(S) < cl(.2 + p.social / 170), r = p.f.ex; if (win) { delete p.f.ex; L.takeJob(S, p, 'exam', r); note(S, `起复为${L.title(S, p)}。`); } return { title: win ? '起复' : '无人应声', x: win ? '旧官服从箱底翻出来，被虫蛀了三个洞。你穿上，正好透风。' : '你递出去七张名帖，回来六张。还有一张，是丢了。', d: pay(S, p, 30, { mood: win ? 14 : -8 }), rise: win ? 1 : 0, stage: ['palace', 'day', 'officer'] }; }, 30));
    if (g >= 6 && !p.f.ex) l.push(act('g_appoint', '赴部候选', '进士正途，候缺授官', S.f.mourn > S.m ? '守制未满' : '', S => { office(S, p, 4); return { title: '知县', x: '吏部掣签，你抽中一个没听说过的县。你在舆图上找了半天，在一滴墨渍下面。', d: L.apply(S, p, { mood: 10 }), rise: 1, stage: ['palace', 'day', 'officer'] }; }));
    if (g === 4 && p.job !== 'army' && !(p.job === 'clerk' && p.rank >= 4)) l.push(act('g_wait', '举人候补', '不再等春闱，先补个县丞', S.f.mourn > S.m ? '守制未满' : a < 24 ? '年满 24 再说' : cool('waitat', 12), enter('waitat', cl(.35 + p.social / 200), '你补了县丞的缺。同科里还有人在考，你把旧书分给了他们。', '候补的名册上，你排在第三百一十七。', 5, null, 'clerk', 20, ['palace', 'day', 'officer']), 20));
    if (p.job === 'clerk' && p.rank >= 5) l.push(act('g_li', '求保举知县', g >= 4 ? '举人出身，机会大些' : '吏员升转，千中取一', p.skill < 66 ? '本业到 66' : cool('liat', 24), enter('liat', cl((g >= 4 ? .3 : .14) + p.fame / 300), '你坐上了那把高一寸的椅子。堂下的县丞，正用你从前的眼神看你。', '上司说：你走了，这县衙谁来管？', 4, g >= 4 ? 'jian' : 'li', 'exam', 40, ['palace', 'day', 'officer']), 40));
    if (a >= 16 && a < 40) { const f = [p.fa, p.mo].map(i => i && S.ppl[i]).find(x => x && Math.max(x.job === 'exam' ? x.rank : 0, x.f.gpeak || 0) >= 7); if (f && !p.f.yinat) l.push(act('g_yin', '恩荫入仕', '凭父辈的品级得官，止于侍郎', '', enter('yinat', .7, '你没有考过一场，就穿上了官服。同僚们很客气，客气得很冷。', '荫额给了你那位堂兄。', 4, 'yin', 'exam', 0, ['palace', 'day', 'lord']))); }
    if (a >= 18 && S.money >= 100) {
      if (g < 3 && !p.f.jian && !banned(S, p)) l.push(act('g_jian', '捐监生', '免考童试，可直接应乡试', S.money < 150 ? '要银 150 两' : '', S => { p.f.jian = 1; p.f.xue = Math.max(12, p.f.xue || 0); note(S, '捐银得监生。'); return { title: '监生', x: '执照上写着「俊秀」。秀才们见了你，拱手时袖子抬得很低。', d: pay(S, p, 150, { mood: 3, fame: -2 }), stage: ['study', 'day', 'shen'] }; }, 150));
      if (!banned(S, p)) l.push(act('g_buy', '捐纳知县', '银子买的官，止于知州，遭人轻看', S.money < 700 ? '要银 700 两' : cool('buyat', 12), enter('buyat', .75, '你的官帽是新的，补子是新的，名声也是新的：「铜臭县令」。', '银子收了，缺没有。经手的人说：再添一点。', 4, 'juan', 'exam', 700, ['palace', 'day', 'eunuch']), 700));
    }
    if (a >= 28 && p.fame >= 45 && g < 6) l.push(act('g_rec', '求荐于朝', '以才名得官，止于知府', banned(S, p) || (p.learn < 52 ? '学识到 52' : p.social < 50 ? '人情到 50' : cool('recat', 30)), enter('recat', cl(.12 + p.fame / 350), '诏书到时你正在喂鸡。使者等你洗了手，才念完了后半段。', '荐书递上去了。皇帝问：他考过吗？', 4, 'jian', 'exam', 15, ['palace', 'day', 'emperor']), 15));
    const w = p.g === 'm' && a >= 16 && a <= 42 && (p.might >= 32 || p.job === 'army') && nextExam(S, p, 1);
    if (w && !p.f.reg) l.push(act('g_wu', `报考${w.n}`, `${w.when}开考 · 弓马策论 · ${w.cost} 两`, w.off || (S.money < w.cost ? `盘缠要 ${w.cost} 两` : ''), S => { p.f.reg = { id: w.id, at: w.at }; S.q.push({ id: 'e_' + w.id, at: w.at, c: { k: w.id } }); return { title: `报考${w.n}`, x: '你把弓弦换了新的，又翻出一本《武经》。前半本是新的，后半本也是。', d: pay(S, p, w.cost, { mood: 3 }), stage: ['fort', 'day', 'general'] }; }, w.cost));
    return l;
  } });

  /* ═══ 每月 ═══ */
  L.hooks.month.push((S, lines) => {
    const p = L.me(S), m = mo(S.m);
    if (S.w.rseen === undefined) S.w.rseen = S.w.r; if (S.w.r !== S.w.rseen) { S.w.rseen = S.w.r; let y = yr(S.m) + 1; if (y % 3 === 0) y++; if (y % 3 !== 0) { S.w.enke = y; lines.push('新帝登基，诏开恩科，明年加试乡闱。'); } }
    if (p.f.patrontill && p.f.patrontill <= S.m) { p.f.patron = 0; p.f.patrontill = 0; }
    if (p.job === 'king') return;
    const c = p.f.sch && SCH[p.f.sch];
    if (c) {
      if (!canSchool(p) || S.f.bonded || !c.ok(S, p, age(S, p))) { p.f.sch = null; lines.push(`你离开了${c.n}。`); }
      else { const q = p.mood < 30 ? .5 : 1; p.f.xue = (p.f.xue || 0) + 1; L.apply(S, p, { learn: c.up * p.apt.learn * q * (p.learn > 60 ? .8 : 1), social: .12 }); if (p.f.sch === 'xian' && p.f.lin) S.money += .3;
        if ((m === 2 || m === 8) && c.fee) { if (S.money >= c.fee) S.money -= c.fee; else { p.f.sch = null; p.mood -= 8; lines.push(`交不起束脩，你离开了${c.n}。`); } } }
    } else if (p.f.xue === undefined) p.f.xue = S.gen > 1 && p.plan === 'study' ? 12 : 0;
    const g = p.f.reg; if (g && g.at <= S.m) { if (S.f.mourn > S.m || p.body < 14 || !S.q.some(q => q.id === 'e_' + g.id)) { S.q = S.q.filter(q => q.id !== 'e_' + g.id); p.f.reg = null; lines.push(S.f.mourn > S.m ? `你在守制，误了这一科${EX[g.id].n}。` : `你没能赶上这一科${EX[g.id].n}。`); } }
    if (official(p)) {
      if (p.f.zhuo && p.f.krank && p.f.krank !== p.rank) { p.f.zhuo = 0; if (p.f.hanlin && p.rank > p.f.krank) { p.since -= 24; } } p.f.krank = p.rank; // 卓异只管一次升迁
      if (p.f.jing) L.apply(S, p, { social: .15, fame: .06 }); else { S.money += p.rank * .25; L.apply(S, p, { skill: .12 }); } p.f.gpeak = Math.max(p.f.gpeak || 0, p.rank);
      if (S.m > p.since && (S.m - p.since) % 36 === 0 && !S.q.some(q => q.id === 'g_kao')) S.q.push({ id: 'g_kao', c: {} });
    }
    if (p.f.retire) S.money += p.f.retire * 1.1;
    // 家人里的读书人：每年一次，按各自的学识应考
    for (const q of L.living(S)) if (q.id !== p.id && q.job === 'exam' && q.rank < 4 && (S.m - q.b) % 12 === 5 && !(S.f.mourn > S.m && q.fa === p.fa)) {
      const x = [0, [38, .2, 3], [56, .06, 4], [63, .07, 6]][q.rank]; if (q.learn >= x[0] && L.rnd(S) < x[1] + (q.learn - x[0]) / 250) { q.f.gong = x[2]; q.rank++; q.since = S.m; S.fame += [0, 0, 8, 25, 60][q.rank]; lines.push(`${L.call(S, q)}${q.n}中了${GONG[x[2]]}${q.rank === 4 ? '，授知县' : ''}！`); note(S, `${q.n}中${GONG[x[2]]}。`); }
      else if (q.rank === 1 && age(S, q) >= 30) { q.f.gong = 2; L.takeJob(S, q, 'poet', q.learn >= 34 ? 2 : 1); }
    }
  });

  /* ═══ 考场 ═══ */
  const list = [], V = (id, stage, title, text, opts, e = {}) => list.push({ id, stage, title, text, opts, ...e });
  const luck = (x, key, extra = 0) => s => { const hard = x.g >= 4, q = hard ? .3 : 1; // 乡会试录取极少：学识、备考、名声只添一点把握；锐气一科科磨掉
    return Math.max(.05, Math.min(.95, x.base + extra * q + (s[key] - x.need) / (x.sl || 75) + (s.f.prep || 0) * .02 * q + (s.f.shi || 0) * .03 * q + (x.g === 4 && s.f.lin ? .012 : 0) + (hard ? (s.mood - 50) / 500 + .08 - Math.min(6, s.f.hfail || 0) * .02 : 0))); }, done = (S, p) => { p.f.reg = null; };
  const win = g => (S, p) => { done(S, p); pass(S, p, g); }, lose = (S, p) => { if (p.f.reg && EX[p.f.reg.id].g >= 4) p.f.hfail = (p.f.hfail || 0) + 1; done(S, p); p.f.fail = (p.f.fail || 0) + 1; p.f.prep = Math.floor((p.f.prep || 0) / 2); };
  const caught = (S, p) => { done(S, p); p.f.banexam = 1; if (p.job === 'exam') { p.job = null; p.rank = 0; } p.f.gong = 0; note(S, '科场夹带，革去功名，永不许考。'); }, okc = (S, c, s) => !!S.ppl[S.me].f.reg;
  const EXAM = (key, stage, text, a, b, dare) => { const x = EX[key], g = x.g; V('e_' + key, stage, x.n, text, [W(O(a[0], a[1], { mood: 14, fame: g + 1 }, { p: luck(x, 'learn'), no: [a[2], { mood: -13 }] }), win(g), lose), W(O(b[0], b[1], { mood: 15, fame: g + 3 }, { p: luck(x, 'learn', -.05), no: [b[2], { mood: -11, learn: 2 }] }), win(g), lose), ...(dare ? [W(O(dare[0], dare[1], { mood: 2 }, { p: s => cl(.5 + s.social / 400), no: [dare[2], { mood: -28, fame: -9, body: -8 }] }), win(g), caught)] : [])], { w: 0, valid: okc }); };
  EXAM('xian', ['study', 'day', 'officer'], '天没亮，县衙前挤满了提篮子的人。最小的七岁，最老的七十，排在一起，互相叫「小友」。', ['稳稳当当地写', '案上有名！你从榜尾往前找，找了很久，原来在前头。', '榜上没有你。七十岁那位拍拍你：「明年，还排一起。」'], ['头场就交卷，抢个先', '知县当堂看了你的卷子，留你喝了碗茶。', '知县说：「快是快。」然后没有然后了。']);
  EXAM('fu', ['study', 'day', 'shen'], '府城的考棚漏风。隔壁的考生冻得打颤，桌子跟着响，响得很有节奏。', ['按规矩破题', '你过了府试。从今往后，可以自称「童生」了。', '卷子批了四个字：「文理欠通」。你盯着「欠」字看了很久。'], ['把外衣借给隔壁', '两个人都过了。二十年后他还记得那件衣裳。', '他过了，你没有。他追出二里地，把衣裳还了你。']);
  EXAM('yuan', ['study', 'night', 'officer'], '院试由学政亲临。搜检的人把你的馒头都掰开了，还尝了一口。', ['中正平和', '红案贴出，你中了秀才！从此见官不跪，家里的徭役也免了。', '你站在榜前，直到贴榜的人来收浆糊桶。'], ['写自己真想说的', '学政批：「少年狂，可喜。」你中了秀才。', '学政批：「少年狂。」少了两个字。'], ['把小抄缝进鞋底', '没有人看你的鞋。你中了，走路却一直不稳。', '「脱鞋。」你被戴枷示众三日，永不许考。']);
  EXAM('xiang', ['study', 'night', null, 'rain'], '贡院九天，三场，一间三尺宽的号舍。雨从瓦缝里滴下来，正滴在你的卷子上方。', ['用身子护住卷子', '桂花开时放了榜。报子敲着锣跑来，鞋都跑丢了一只：「老爷，中了！」', '桂花开了，没有报子来。你听着隔壁的锣声，把花扫了扫。'], ['把滴水声写进文章', '主考说，三千份卷子里，只有这一份是湿的，也是活的。你中了举人。', '卷子洇开了，名字糊成一片。你忽然笑了起来。'], ['买通誊录改几个字', '你中了举人。那几个字，你一辈子没敢再念。', '科场案发，牵连七十余人，你在其中。']);
  EXAM('hui', ['palace', 'snow', 'shen', 'snow'], '京城倒春寒。四千举人候在贡院外，呵出的白气连成一片。有人的靴子，是你同乡借他的。', ['沉住气，一笔不苟', '杏榜第一百零九名。你在榜下站着，有人往你怀里塞了个炊饼，不要钱。', '杏榜没有你。会馆里空了一半的床，另一半都在喝酒。'], ['策论直言时弊', '房师力争，说「此人可用」。你成了贡士。', '房师叹道「可惜」。你的卷子，被他自己留下了。']);
  V('e_dian', ['palace', 'day', 'emperor', 'petal'], '殿试', '奉天殿前，日影移得很慢。御座上的人忽然走下来，在你案边站住了。', [['头也不抬，写完这一句', .1], ['起身行礼，答他所问', .07], ['把末段改成一句大实话', .13]].map(([t, x], i) => ({ t, ok: { x: '你只记得墨很香。几天后传胪，鸿胪寺的人拖着长声，唱出了你的名字。', d: { mood: 10, fame: 5 }, do: (S, p) => { p.f.gong = 5; const r = L.rnd(S) + (100 - p.learn) / 160 - x, j = r < .06 ? 0 : r < .5 ? 1 : 2; p.f.jia = j + 1; S.q.unshift({ id: 'e_bang', c: { j, k: j === 0 ? Math.floor(L.rnd(S) * 3) : 0 } }); } } })), { w: 0 });
  V('e_bang', ['street', 'day', 'girl', 'gold'], '传胪', (s, c) => c.j === 0 ? `「第一甲第${'一二三'[c.k]}名——」${['状元', '榜眼', '探花'][c.k]}！御街上的花，朝你一个人落下来。` : c.j === 1 ? '「第二甲——」进士出身。同年们互相找着名字，有人找到了，蹲在地上哭。' : '「第三甲——」同进士出身。有人说「同」字刺眼，你觉得，它挺圆的。', [
    W(O('留翰林院，修书养望', '七品的官，一品的前程。你每天抄先帝的起居注，抄得肩膀一高一低。', { learn: 4, fame: 8, mood: 12 }, { if: (s, c) => c.j === 0 }), (S, p, c) => { if (c.k === 0) p.f.zhuang = 1; pass(S, p, 6); p.f.hanlin = 1; p.f.jing = 1; office(S, p, 4); favor(S, p, 40); }),
    W(O('考庶吉士，搏一个翰林', '馆选的名单上有你。老翰林说：从这扇门出去的，才进得了内阁。', { fame: 6, mood: 12 }, { if: (s, c) => c.j === 1, p: s => cl(.34 + s.learn / 400), no: ['名单上没有你。吏部给了你一个县，和一匹跛脚的马。', { mood: 2, fame: 3 }] }), (S, p) => { pass(S, p, 6); p.f.hanlin = 1; p.f.jing = 1; office(S, p, 4); }, (S, p) => { pass(S, p, 6); office(S, p, 4); }),
    W(O('外放知县，去做点实事', '你带着一箱书、一床被上任。城门口没有人接你，只有一头挡路的牛。', { mood: 14, fame: 4 }), (S, p, c) => { if (c.j === 0 && c.k === 0) p.f.zhuang = 1; pass(S, p, 6); office(S, p, 4); }),
    W(O('不做官，回乡教书', '你把进士牌坊的石料，铺成了学堂的台阶。', { mood: 20, fame: 9 }), (S, p) => { pass(S, p, 6); L.takeJob(S, p, 'poet', 3); p.f.yinshi = 1; })], { w: 0 });
  const huiPass = list.find(e => e.id === 'e_hui').opts; huiPass.forEach(o => { o.ok.do = (S, p) => { done(S, p); p.f.gong = 5; p.f.prep = 0; note(S, '会试中式，成为贡士。'); S.q.push({ id: 'e_dian', at: S.m + 1, c: {} }); }; });
  V('e_wx', ['fort', 'day', 'general'], '武乡试', '校场上立着三个箭靶、一块三百斤的石头，和一张让人头疼的策论卷子。', [W(O('先射箭，趁手稳', '九箭七中。主考说：「剩下两箭，留着打仗用。」你成了武举人。', { mood: 13, fame: 5 }, { p: luck(EX.wx, 'might'), no: ['起了一阵怪风。你对着空靶子，行了个礼。', { mood: -9 }] }), wuWin(1), lose), W(O('先举石头，压住场面', '石头离地三尺，全场静了一瞬。你成了武举人。', { mood: 14, fame: 6, body: -3 }, { p: luck(EX.wx, 'might', .03), no: ['石头落下来，砸在离你脚趾一寸的地方。', { mood: -9, body: -7 }] }), wuWin(1), lose)], { w: 0, valid: okc });
  V('e_wh', ['fort', 'snow', 'general', 'snow'], '武会试', '京营校场，三百武举。皇帝坐在远处的棚子里，看不清脸，只看得见一点明黄。', [W(O('马上三箭，连珠而发', '弓弦响成一声。你中了武进士，授百户之职。', { mood: 16, fame: 9 }, { p: luck(EX.wh, 'might'), no: ['马惊了。你死死抱着马脖子，跑完了全场。', { mood: -11, body: -8 }] }), wuWin(2), lose), W(O('策论写「如何少死人」', '兵部侍郎把你的卷子读了两遍。你中了武进士，授百户之职。', { mood: 14, fame: 10 }, { p: s => cl(luck(EX.wh, 'might')(s) + s.learn / 400 - .04), no: ['考官批：「妇人之仁。」', { mood: -10 }] }), wuWin(2), lose)], { w: 0, valid: okc });
  function wuWin(n) { return (S, p) => { done(S, p); p.f.prep = 0; if (n === 1) { p.f.wuju = 1; note(S, '中武举人。'); if (!p.job || p.job === 'army' && p.rank < 2) office(S, p, 2, null, 'army'); } else { p.f.wujin = 1; note(S, '中武进士。'); if (p.job !== 'army' || p.rank < 3) office(S, p, 3, null, 'army'); } }; }

  /* ═══ 学堂与士林 ═══ */
  const insch = (...a) => s => s.f.sch && (!a.length || a.includes(s.f.sch)), offs = (lo = 4, hi = 9) => s => s.rank >= lo && s.rank <= hi, G = (id, st, t, x, o, e = {}) => V(id, st, t, x, o, { job: ['exam'], a: [16, 99], cd: 70, w: 1.5, ...e, if: s => s.rank >= 4 && (!e.if || e.if(s)) });
  const tan = n => (S, p) => { p.f.tan = Math.max(0, (p.f.tan || 0) + n); };
  V('s_nap', ['study', 'day', 'monk'], '先生睡着了', '先生讲到一半，头一点一点，胡子垂进了砚台里。满屋的孩子都屏住了气。', [O('在他胡子上打个结', '他醒来，若无其事地顶着结讲完了课。第二天，考的全是你没听的。', { mood: 11, social: 3 }), O('替他把砚台挪开', '他没睁眼，嘴角动了动。', { learn: 3, social: 2 }), O('接着念，念给大家听', '你念到末尾，他忽然开口：「第三句，错了一个字。」', { learn: 5 })], { if: insch(), a: [6, 16], cd: 60, w: 2 });
  V('s_copy', ['study', 'dusk', 'kid'], '同窗的作业', '同桌求你借功课抄。他爹说，再交不出来，就送他去打铁。', [O('借', '他抄得太认真，连你的名字也抄了上去。两个人一起挨了戒尺。', { social: 6, mood: 4, body: -1 }), O('教他做', '教到掌灯，他忽然懂了，高兴得打翻了灯。', { learn: 3, social: 4 }), O('不借', '他真的去打铁了。多年后，你家的锅是他打的，没收钱。', { mood: -5 })], { if: insch(), a: [7, 18], cd: 60, w: 2 });
  V('s_fee', ['home', 'night', 'elder'], '束脩', '你听见父母在隔壁小声算账：先生的束脩，和冬天的棉衣，只够一样。', [O('说自己不冷', '那年冬天你跑着上学，跑得比谁都快。', { body: -5, learn: 4, might: 2 }), O('去给先生挑水抵钱', '先生喝着你挑的水，单独给你多讲了一篇。', { learn: 4, might: 2, social: 2 }), O('说不想念了', '父亲第一次打了你，然后把自己的棉衣当了。', { mood: -9, learn: 3 })], { if: s => insch('si', 'jia')(s) && s.money < 40, a: [7, 16], cd: 90, w: 2 });
  V('s_ruler', ['study', 'day', 'monk'], '戒尺', '你背错一句，先生举起戒尺。窗外的蝉忽然不叫了。', [O('伸出手', '落下来很轻。他说：「记住的是疼，还是句子？」', { learn: 5, mood: -2 }), O('说书上那句才是错的', '他翻了一夜的书。第二天，把戒尺递到了你手里。', { learn: 6, fame: 3 }, { p: by('learn', 26, .5), no: ['书没有错。你站着上了三天的课。', { mood: -6, learn: 2 }] })], { if: insch(), a: [7, 18], cd: 70 });
  V('s_girl', ['study', 'day', 'maid'], '帘子那边', '家塾的先生问了一个难题，堂兄们都答不上来。你在帘子后面，知道答案。', [O('大声说出来', '一屋子静了。先生起身，朝帘子作了个揖。', { fame: 4, learn: 3, mood: 8 }), O('写在纸上，从帘底推出去', '堂兄照着念了。先生说：「替我谢谢帘子。」', { social: 4, mood: 5 }), O('不出声', '晚上你把答案写了一百遍，写满了，烧掉。', { learn: 4, mood: -7 })], { if: s => insch('jia')(s) && s.g === 'f', a: [7, 22], cd: 80, w: 3 });
  V('s_shu', ['temple', 'night', 'shen', 'firefly'], '书院夜辩', '题目是「人可不可以不做圣人」。辩到后半夜，灯油干了，没有人去添。', [O('可以', '「那做什么？」「做个好邻居。」黑暗里有人鼓掌。', { social: 6, learn: 3, mood: 6 }), O('不可以', '你说得慷慨激昂，说完肚子叫了一声，满堂大笑。', { learn: 5, fame: 2 }), O('去添灯油', '山长站在门外，也提着一壶油。两个人对视了一眼。', { social: 5, mood: 7 })], { if: insch('shu', 'xian'), a: [15, 50], cd: 60, w: 2 });
  V('s_sui', ['study', 'day', 'officer'], '岁考', '学政三年一到，秀才们都要考。考得好补廪生，月月有米；考得差，当堂打板子。', [W(O('认真应考', '一等第三名，补了廪生。你领到第一斗米，先抓了一把给麻雀。', { mood: 9, fame: 3 }, { p: by('learn', 48), no: ['三等。不赏不罚，像没有来过。', { mood: -4 }] }), (S, p) => { p.f.lin = 1; }), O('请病假', '你躺在床上，听见窗外有人替你答了一声「到」。', { mood: 4, fame: -2 })], { if: s => L.me(s.S).f.gong === 3 || s.track === 'exam' && s.rank === 2, a: [14, 60], cd: 34, w: 3 });
  V('s_bao', ['street', 'dusk', 'poor'], '作保', '一个穷孩子跪求你替他应试作保。他说不清自己祖父的名字，作保的人，是要连坐的。', [O('替他画押', '他中了。每年除夕，他都来你门前磕个头，不进来。', { fame: 6, mood: 8 }, { p: .8, no: ['他是冒籍。你被罚停一科，学里看你的眼神都变了。', { fame: -6, mood: -8 }] }), O('陪他回乡查族谱', '走了四十里，在一块断碑上找到了他祖父。他抱着碑哭了。', { social: 6, body: -3, fame: 4 }), O('婉拒', '他说「不打扰了」，说得比你还客气。', { mood: -5 })], { if: s => [3, 4].includes(L.me(s.S).f.gong), a: [16, 60], cd: 160 });
  V('s_fail', ['port', 'dusk', 'shen', 'rain'], '下第', '又一次落榜。回乡的船上，全是和你一样的人。船家见怪不怪，把酒摆在了船头。', [O('喝，喝到天亮', '几个人把试题编成了曲子唱。唱得比写得好。', { mood: 13, social: 5, body: -3 }), O('点灯，看下一科的书', '船晃得厉害，字也晃。你一个一个按住它们。', { learn: 5, mood: -4 }), O('问船家：你送过中的吗？', '「送过。中的没跟我说过话。」你陪他聊了一夜。', { mood: 9, learn: 2 })], { if: s => (s.f.fail || 0) >= 2 && !(s.track === 'exam' && s.rank >= 4), a: [15, 65], cd: 40, w: 3 });
  V('s_old', ['study', 'dusk', 'elder', 'leaf'], '白发童生', '镜子里有了第一根白发。你教过的学生，今年和你一起进考场。', [O('把笔墨分他一半', '他中了，你没有。他谢师那天，你喝得比谁都高兴。', { mood: 12, fame: 4 }), O('把书卖了，买头驴', '驴很听话。你骑着它把一辈子没看的春天都看了。', { mood: 21, learn: -2 }), O('再考一回', '你把白发拔了。它又长了出来。', { mood: -6, learn: 4 })], { if: s => s.track === 'exam' && s.rank < 3, a: [38, 70], once: 1, w: 3 });
  V('s_son', ['street', 'day', 'lord', 'petal'], '榜下捉婿', '你刚从榜下挤出来，就被四个家丁架进了轿子。轿里坐着一位二品大员，笑眯眯地看你。', [W(O('「小婿……拜见岳父？」', '你进轿子时是一个人，出来时，多了一门亲。', { mood: 9, social: 8 }), (S, p) => { const m = { ...L.mates(S, p)[0], t: L.MATE.length - 2 }; L.marry(S, p, m); favor(S, p, 36); S.q.unshift({ id: 'f_wed', c: { id: p.sp } }); }), O('说家中已有相知的人', '他叹口气，还是让轿子把你送到了住处，绕了远路。', { fame: 5, mood: 5 }), O('跳轿就跑', '满街的人都在喊：进士跑了！', { mood: 11, body: 2 })], { if: s => L.me(s.S).f.gong >= 6 && s.g === 'm' && !L.me(s.S).sp, a: [16, 45], once: 1, w: 9 });
  V('s_guise1', ['study', 'night', 'shen', 'firefly'], '同窗起疑', '同住三年的好友忽然问你：「你怎么从不与我们一起洗沐？」烛火跳了一下。', [O('说身上有疤', '他哦了一声。第二天，他在门外替你守着，一守就是三年。', { social: 5, mood: 3 }), O('告诉他真相', '他愣了很久，说：「那你的文章，比我以为的还要好。」', { mood: 14, social: 6 }, { p: .8, no: ['他答应不说。可他喝醉了。', { mood: -12, fame: -4 }] }), O('连夜搬走', '你留下一方砚台。他后来到处找一个「不辞而别的兄弟」。', { mood: -8 })], { if: s => s.f.guise, a: [14, 40], cd: 90, w: 4 });
  V('s_guise2', ['palace', 'war', 'officer'], '女扮男装', '有人告发了你。搜检官站在面前，满堂的人都看着：「请大人，解下发冠。」', [
    W(O('自己解下来：「功名，也请收回去。」', '长发落下来，满堂无声。你被革去功名，出门时，有个老吏朝你拱了手。', { fame: 16, mood: -10 }), (S, p) => { p.f.guise = 0; p.f.banexam = 1; p.f.mulan = 1; if (['exam', 'clerk'].includes(p.job)) { p.job = null; p.rank = 0; } p.f.gong = 0; delete p.f.ex; note(S, '女子身份败露，革去功名。'); }),
    W(O('上殿自辩：何曾误过一件事？', '皇帝翻完你的考绩，说：「朕看见的，是个好官。」此后再没人敢提。', { fame: 26, mood: 22 }, { if: s => s.track === 'exam' && s.rank >= 4, p: s => cl(.2 + s.fame / 180 + s.skill / 400), no: ['「欺君。」你在牢里过了一个冬天，被放归乡里。', { body: -20, mood: -18, fame: 10 }] }), (S, p) => { p.f.guiseok = 1; p.f.mulan = 1; }, (S, p) => { p.f.guise = 0; p.f.banexam = 1; p.f.mulan = 1; p.f.gong = 0; p.job = null; p.rank = 0; delete p.f.ex; }),
    O('一口咬定是诬告', '你找来三个同窗作证，他们说得比真的还真。', { social: 4, mood: -6 }, { p: s => cl(.35 + s.social / 200), no: ['证人里，有一个先哭了。你在公堂上跪了一天，罚银才脱身。', { mood: -14, body: -8, money: s => -Math.round(s.money * .4) }] })], { if: s => s.f.guise && !s.f.guiseok && L.me(s.S).f.gong >= 2, a: [15, 60], cd: 50, w: 3 });

  /* ═══ 官场 ═══ */
  const zhuo = (S, p) => { p.f.zhuo = 1; note(S, '考满，得「卓异」。'); };
  V('g_kao', ['palace', 'day', 'officer'], '考满', s => `三年任满，吏部来人考绩。钱粮、刑名、户口，一页页翻过去。翻到最后一页，他停住了。`, [
    W(O('把账册全摊开', '考语：「卓异」。你送他出门，他回头说：这样的账，我十年没见过了。', { fame: 6, mood: 11 }, { p: s => cl(.42 + s.skill / 200 - (s.f.tan || 0) * .06 - (s.rank - 4) * .08 + (s.f.hanlin ? .3 : 0)), no: ['考语：「平常」。', { mood: -6 }] }), zhuo), W(O('备一份「土仪」', '考语：「卓异」。他走时，行李比来时重。', { mood: -3, social: 3 }, { cost: s => 15 * s.rank, p: s => .85 - (s.rank - 4) * .1, no: ['他当众把礼盒打开，念出了数目。', { fame: -12, mood: -14 }] }), (S, p) => { zhuo(S, p); tan(1)(S, p); }, (S, p) => { tan(1)(S, p); demote(S, p); }), O('说自己做得不够', '他反倒坐下，陪你喝了一壶茶。考语：「勤慎」。', { mood: 5, fame: 3 })], { w: 0, valid: (S, c, s) => s.track === 'exam' && s.rank >= 4 });
  G('g_first', ['street', 'day', 'poor'], '到任', '你头一天坐堂，师爷递来三样东西：一本账、一张本地大户的名单、一把伞。', [O('先看账', '亏空三千两。前任的字很好看。', { skill: 6, mood: -3 }), O('先拜大户', '酒席摆了七天。你记住了每张笑脸底下的地契。', { social: 7 }), O('撑伞出门', '你淋着雨走完了四条街。第二天，满城都知道新官不坐轿。', { fame: 7, body: -3 })], { if: s => s.rank === 4, once: 1, w: 6 });
  G('g_silver', ['port', 'night', 'lord', 'rain'], '河工银', '朝廷拨了十万两修堤。上司说，层层都有规矩，到你这里，该留两成。', [W(O('留下两成', '银子很重。你此后听见雨声就会醒。', { money: s => 45 * k(s), mood: -10 }), tan(2)), O('一两不动，全用在堤上', '那年大水，别处都决了口。没有人来谢你，因为没有事发生。', { fame: 10, skill: 6, mood: 8, social: -5 }), O('把「规矩」写成折子', '折子到了京城，倒了三个官。你的轿子，被人卸了一根杠。', { fame: 14, social: -9 }, { p: by('fame', 40, .5), no: ['折子被截在了省里。你病了一个月，是吓的。', { mood: -14, body: -8 }] })], { w: 2 });
  G('g_dang', ['palace', 'night', 'shen2', 'rain'], '站队', '两位阁老斗得正凶。两边都送来了请帖，同一天，同一个时辰。', [W(O('去清流的席', '席上没有肉，骂了一晚上的人。你觉得痛快，也觉得冷。', { fame: 7, social: 3 }, { f: flag('qing') }), S => { S.q.push({ id: 'g_dang2', at: S.m + 20, c: {} }); }), W(O('去首辅的席', '席上什么都有，只是没有人把话说完。', { social: 9, fame: -4 }, { f: flag('yan') }), S => { S.q.push({ id: 'g_dang2', at: S.m + 20, c: {} }); }), O('两边都不去，说拉肚子', '两边都送来了止泻药。你吃了半个月的粥。', { mood: 4, skill: 3 })], { if: s => s.rank >= 5, once: 1, w: 3 });
  V('g_dang2', ['palace', 'war', 'officer', 'rain'], '翻云覆雨', s => `一夜之间，首辅倒了。抄家的队伍排到了巷口。${s.f.yan ? '他的门生名册上，有你。' : '你当年的席友们，如今都在弹冠相庆。'}`, [
    W(O('闭门待罪', '贬书来得很快。你松了口气：只是贬。', { mood: -9 }, { if: s => s.f.yan }), (S, p) => demote(S, p)), O('抢先上书，揭发首辅', '你保住了位子。从此席间你一开口，别人就放下筷子。', { fame: -12, mood: -8 }, { if: s => s.f.yan }), O('去狱中给首辅送碗饭', '他吃完说：「满朝，只有你来。」这话不知怎么传了出去。', { fame: 13, mood: 5 }, { if: s => s.f.yan || s.f.qing, p: .7, no: ['你也被留在了里面，三个月。', { body: -14, fame: 9 }] }), W(O('论功受赏', '赏赐里有一方端砚，是从首辅书房抄出来的，墨还没干。', { fame: 4, social: 6, mood: -2 }, { if: s => s.f.qing }), (S, p) => favor(S, p, 30))], { w: 0, valid: (S, c, s) => s.track === 'exam' && s.rank >= 4 && (s.f.yan || s.f.qing) });
  G('g_impeach', ['palace', 'war', 'officer'], '弹劾', '御史参了你一本，列了七条。你一条条看下来，有五条是真的。', [W(O('认下来，退赃请罪', '银子抬出去那天，你睡了三年来第一个整觉。', { money: s => -Math.round(s.money * .45), mood: 6, fame: -5 }), (S, p) => { p.f.tan = 0; demote(S, p); }), W(O('上下打点', '折子留中不发。御史去了岭南。', { mood: -9, social: -3 }, { cost: s => 40 * k(s), p: .6, no: ['打点的银子，成了第八条。', { fame: -15, mood: -18, money: s => -Math.round(s.money * .5) }] }), tan(-1), (S, p) => { p.f.tan = 0; sack(S, p); }), W(O('反参御史一本', '御史自己也不干净。两个人一起被调去了更远的地方。', { fame: -3, mood: -4 }, { p: by('social', 58, .45), no: ['满朝都在等你说这句话。', { fame: -12, mood: -15 }] }), null, (S, p) => sack(S, p))], { if: s => (s.f.tan || 0) >= 3, cd: 30, w: 7 });
  G('g_exile', ['port', 'dusk', null, 'rain'], '贬谪', '一首诗里的一句话，被人解出了三层意思。圣旨到时，你正在给菊花浇水。', [W(O('接旨，带上菊花', '你在贬所种了一院子菊，写了一本菜谱。后人说，那是你写得最好的一本书。', { learn: 6, mood: 7, fame: 7 }), (S, p) => demote(S, p)), W(O('辩解：那只是写菊花', '「朕知道。」皇帝说，「朕也只是想换个人浇花。」此事作罢。', { mood: 4 }, { p: by('social', 56, .45), no: ['越辩越多，解出了第四层意思。', { mood: -14 }] }), null, (S, p) => demote(S, p, 2))], { if: s => s.learn >= 60, cd: 150, w: .9 });
  G('g_umbrella', ['street', 'day', 'elder', 'petal'], '万民伞', '你要离任了。百姓送来一把大伞，伞面上密密麻麻，缝着一万个人的名字。', [O('收下，一路撑着走', '路上下了雨。你没舍得撑，淋着回的京。', { mood: 19, fame: 9 }), O('一个个名字看过去', '有个名字缝歪了，旁边添了小字：「孩子缝的，大人莫怪。」', { mood: 14, fame: 6 })], { if: s => s.fame >= 45 && !(s.f.tan > 1), once: 1, w: 3 });
  G('g_kin', ['home', 'day', 'man'], '乡亲', '老家来了四拨人：表舅要差事，邻居要减税，族长要牌坊，还有一个，只是来看看你胖了没有。', [O('留那个「看看你」的吃饭', '他带来一包炒豆子。你吃着，把前三拨的事都忘了。', { mood: 14 }), W(O('能办的都办了', '老家的狗见了你都站起来。', { social: 8, fame: -5 }), tan(1)), O('都请回去，附送盘缠', '族谱上，你的名字旁边多了四个字：「六亲不认」。', { fame: 6, mood: -5 }, { cost: 8 })], { cd: 90 });
  G('g_gui', ['palace', 'day', 'lord'], '出身', '同僚聚会行酒令，轮到你，有人笑道：「这位的功名，是论斤称的，还是论两称的？」', [O('「论良心称，您那份我称过，轻。」', '满座哑然，然后有人先笑了出来。', { fame: 7, mood: 9 }, { p: by('social', 42), no: ['你越说越急，声音大得隔壁都停了琴。', { mood: -9, fame: -3 }] }), O('低头喝酒', '酒是好酒。你喝不出味道。', { mood: -8, skill: 4 }), O('回去把案子办得更好', '三年后，那人托你的门路求情。', { skill: 8, fame: 3 })], { if: s => ['juan', 'yin', 'li'].includes(s.f.path), cd: 100, w: 3 });
  G('g_famine', ['village', 'dry', 'poor', 'dust'], '开仓', '饥民堵了县门。官仓有粮，可开仓要请旨，一来一回，要四十天。', [W(O('先开仓，再请罪', '粮放完那天，请罪的折子和嘉奖的圣旨，在驿站擦肩而过。', { fame: 20, mood: 13 }, { p: .65, no: ['圣旨说：「擅动官粮。」百姓跪着送了你三十里。', { fame: 17, mood: -4 }] }), null, (S, p) => sack(S, p)), O('把自家的粮先搬出来', '大户们看着，也只好一家家开了门。', { fame: 12, social: 4 }, { cost: s => 15 * k(s) }), O('等旨意', '第三十八天，门外已经没有声音了。', { mood: -24, fame: -13 })], { w: 1.6, cd: 120 });
  G('g_eunuch', ['palace', 'night', 'eunuch', 'firefly'], '司礼监的茶', '司礼监的大太监请你喝茶。茶很好，他慢慢地说：「外廷，总得有个自己人。」', [W(O('喝完，拱手应下', '从此你的折子，总在最上面一摞。', { social: 8, fame: -9 }), (S, p) => { favor(S, p, 36); tan(1)(S, p); }), O('夸他茶好，问他老家的山', '他说了一个时辰的山，忘了正事。临走，包了半斤茶给你。', { social: 6, mood: 5 }, { p: by('social', 50, .6), no: ['他笑了笑：「大人不渴。」此后你渴了很久。', { mood: -8 }] }), O('不喝', '满朝都听说了。有人敬你，有人躲你。', { fame: 10, social: -7 })], { if: s => s.rank >= 6, cd: 160, w: 1.8 });
  G('g_teacher', ['home', 'snow', 'monk', 'snow'], '蒙师来访', '一个老人在你府门外站了半天，门房不让进。你认出来了：是当年用戒尺打你手心的先生。', [O('跑出去，鞋都没穿好', '他看着你的官服，说：「领口歪了。」伸手替你正了正。', { mood: 17, fame: 5 }), O('请他坐上首，再背一遍书', '你背到一半，错了一个字。他从袖子里，慢慢摸出了那把戒尺。', { mood: 20, learn: 3 })], { if: s => (L.me(s.S).f.xue || 0) > 12, once: 1, a: [28, 80], w: 2 });
  G('g_case', ['palace', 'dusk', 'girl'], '拦轿', '一个小姑娘拦了你的轿，状纸写在一片衣襟上。她告的，是你的顶头上司。', [O('接下状纸', '案子办了两年。结案那天，她把那片衣襟洗干净，要了回去。', { fame: 15, social: -8, skill: 6 }, { p: by('skill', 48, .5), no: ['人证一夜之间都改了口。只有她没有。', { mood: -13, fame: 7, social: -7 }] }), O('悄悄指点她去京城', '你给了她路引和干粮。半年后，钦差来了。', { mood: 6, fame: 3 }, { cost: 10 }), O('放下轿帘', '轿子走得很稳。你一路都听见，后面有人在跑。', { mood: -17, skill: 2 })], { cd: 140, w: 1.6 });
  G('g_top', ['palace', 'night', 'emperor', 'firefly'], '票拟', '内阁值房里只剩你一个人。案上两份急报，南边水，北边兵，国库的银子只够一处。', [O('救水', '北边丢了一座城，南边活了八十万人。史书上记了那座城。', { fame: 6, mood: -6, skill: 5 }), O('救兵', '边关守住了。你让人把南边的灾民名册，抄了一份放在枕边。', { fame: 7, mood: -13 }), O('停了宫里的修造，两处都救', '皇帝三天没有理你。第四天，送来一碗汤圆。', { fame: 16, mood: 9 }, { p: by('social', 66, .55), no: ['皇帝说：「朕的寿宫，也是国事。」', { mood: -14, fame: 5 }] })], { if: s => s.rank >= 8, cd: 60, w: 3 });
  L.reg(list);

  /* ═══ 旧剧情里的官阶条件，对应到新的品阶 ═══ */
  const E = L.EVS; if (E.kg_min) E.kg_min.if = s => s.g === 'm' && s.track === 'exam' && s.rank >= 9; if (E.kg_army) E.kg_army.if = s => s.g === 'm' && s.track === 'army' && s.rank >= 6 && s.fame >= 60;
  if (E.x_essay) { const f0 = E.x_essay.if; E.x_essay.if = s => f0(s) && s.rank >= 2; }
  /* 十六岁择业：不能应试的不给读书这条路（由引擎的职业门槛统一判断） */
  T.exam.gate = (S, p) => banned(S, p) || (schooled(S, p) ? '' : '没上过学，谈不上应试：先入社学或私塾'); T.exam.hide = (S, p) => stuck(p);
  clerk.gate = (S, p) => p.learn < 20 ? '识字不多，做不了文书' : ''; clerk.hide = (S, p) => official(p);

  /* ═══ 结局 ═══ */
  const at = id => D.LIFE_ENDS.find(e => e.id === id), peak = s => Math.max(s.track === 'exam' ? s.rank : 0, s.f.gpeak || 0);
  if (at('t_exam_bad')) at('t_exam_bad').if = s => peak(s) >= 8 && ((s.f.tan || 0) >= 3 || !!s.f.graft || !!s.f.bought); if (at('t_exam_r')) at('t_exam_r').if = s => peak(s) >= 8 && !!s.f.reform; if (at('t_exam')) at('t_exam').if = s => peak(s) >= 8;
  const N = (id, name, x, h, cond, b, c = 2) => ({ id, name, x, h, c, if: cond, b }), put = (before, ...l) => D.LIFE_ENDS.splice(Math.max(0, D.LIFE_ENDS.findIndex(e => e.id === before)), 0, ...l);
  put('t_exam_bad', N('e_mulan', '帘外之人', '史书里没有你的名字，只有一句：「是科有女子冒试，文甚佳。」三百年后，一个女学生把这一行，抄在了课本第一页。', '以男子之名，走进考场', s => !!s.f.mulan, 14), N('e_pillar', '国之柱石', '你做了首辅。灵柩出京那天，百官送到城门，百姓送到了河边，河上的船都没有开。', '翰林出身，位极人臣', s => peak(s) >= 9 && (s.f.tan || 0) < 3, 10));
  put('high', N('e_zhuang', '状元及第', '你当了很多年的官，人们记得的，还是御街上那场花雨。你自己记得的，是那天鞋有点挤脚。', '殿试第一名', s => !!s.f.zhuang, 9), N('e_qing', '两袖清风', '抄检你家的人翻了一天，只翻出一把伞，伞上全是名字。', '为官清廉，百姓记得', s => peak(s) >= 4 && !(s.f.tan > 0) && s.fame >= 45, 8), N('e_retire', '归去来', '你在乡下教孩子念书。有个孩子问：「先生，做官好玩吗？」你想了很久，说：「没有你们好玩。」', '体面致仕', s => !!s.f.retire, 6), N('e_yinshi', '不赴琼林', '你把进士的功名，换成了一间学堂。学生里出了十一个举人，和一个很会种瓜的。', '考中了，却没有去', s => !!s.f.yinshi, 9), N('e_wu', '马上功名', '你的弓挂在墙上，弦早松了。孙儿每次来，都要踮着脚去够一够。', '武举出身', s => !!s.f.wujin, 5));
  put('mid', N('e_xiucai', '老秀才', '全村的春联、家信、状纸都是你写的。你走后那年春节，好些人家的门上，是空的。', '止步秀才，一生读书', s => s.f.gong === 3 && s.age >= 45, 3), N('e_tong', '白头童生', '你考了一辈子，最后一次进考场，考官起身扶了你。你的卷子交得很早，上面只写着：「谢谢。」', '屡试不第', s => (s.f.fail || 0) >= 5 && (s.f.gong || 0) < 3, 6));

  L.Exam = { nextExam, gong, GONG, schooled, banned, SCH, official, PATH, office, EX };
})(typeof window === 'undefined' ? globalThis : window);
