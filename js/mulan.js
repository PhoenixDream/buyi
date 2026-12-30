/* 替父从军：女子也能投军。在 clanlife.js 之后、goals.js 之前加载。
 * 两条路：军帖上门（L.muster，由 auto.js 每月调用）；或武艺够了自己女扮男装去投（L.jobs 里的从军，成算打六折）。
 * p.f：mulan 从过军；mlopen 身份已公开；mlhome 功成还乡；mlcall 已接过军帖。S.f.mulan 家里出过。 */
(function (root) {
  'use strict';
  const D = root.DATA, L = root.Life, { O, by } = D.H, act = (o, f) => { o.ok.do = f; return o; }, fall = (o, f) => { o.no.do = f; return o; }, G = (o, g) => { o.ok.g = g; return o; };
  const T0 = L.takeJob, serve = (S, p) => p.job === 'army' && p.f.mulan, hid = (S, p) => serve(S, p) && !p.f.mlopen;
  const father = (S, p) => { const f = p.fa && S.ppl[p.fa]; return f && !f.dead && !f.gone && !f.out ? f : null; };
  const leave = (S, p) => { p.job = null; p.rank = 0; p.tried = S.m; S.jt = (S.jt || 0) + 1; };
  /** 女子投军，不论哪条路，都走这里：记下身份，埋好后续 */
  L.takeJob = (S, p, id, rank) => { T0(S, p, id, rank); if (id !== 'army' || p.g !== 'f') return; p.f.mulan = S.f.mulan = 1; if (p.f.mlopen) return; const q = p.id === S.me ? S.q : p.que = p.que || []; for (const [e, m, o] of [['ml_wash', 7, .6], ['ml_found', 26, .5], ['ml_home', 62, .5]]) if (L.rnd(S) < o && !q.some(x => x.id === e)) q.push({ id: e, at: S.m + m, c: {} }); };
  L.disguise = (S, p) => p.g === 'f' && !S.f.bonded && L.age(S, p) >= 15 && L.age(S, p) <= 32 && (p.might >= 26 || p.f.mlopen);
  const call = c => ({ fa: '军帖到了，点的是你爹的名字。他把旧甲翻出来，穿到一半，扣不上了。夜里，你听见他在咳。', boy: '军帖到了，每户出一个男丁。家里唯一的男孩，还没有枪杆高。', none: '边关吃紧，城门口贴了募兵的榜。你看了三天，把上面的字都背下来了。' })[c.k];

  L.reg([
    { id: 'ml_call', w: 0, stage: ['home', 'night', 'man'], title: '', text: (s, c) => call(c), opts: (s, c) => [
      act(fall(G(O(c.k === 'fa' ? '替爹去' : c.k === 'boy' ? '替弟弟去' : '剪短头发，去投军', '东市买马，西市买鞍。点卯时你压低嗓子应了一声，没有人回头。', { might: 14, body: 5, fame: 5 }, { p: q => Math.max(.4, Math.min(.88, .62 + (q.might - 25) / 160)), no: ['点卯时一阵风吹散了你的头发。把总愣了半天，雇车把你送了回来。', { might: 6, fame: 4, mood: -4 }] }), [['elders', { mood: -4 }]]), () => {}), (S, p) => { L.takeJob(S, p, 'army', 1); L.note(S, `${p.n}女扮男装，${c.k === 'fa' ? '替父从军' : c.k === 'boy' ? '替弟从军' : '投军去了'}。`); }),
      c.k === 'none' ? O('把榜文念给不识字的人听', '听的人里，有三个第二天就走了。', { learn: 2, social: 4, mood: -3 }) : O('变卖东西，雇人顶名', '那人收了银子，回头看了你家一眼。', { mood: -4 }, { cost: s => Math.round(12 + s.S.money * .06) }),
      c.k === 'fa' ? act(O('送爹出门', '他走时说，去去就回。半年后回来，少了两根手指。', { mood: -8 }), (S, p) => { const f = father(S, p); if (f) f.body = Math.max(8, f.body - 16); }) : O('装作没看见', '夜里，鼓声隔着三十里也听得见。', { mood: -5 })] },
    { id: 'ml_wash', w: 0, valid: hid0, stage: ['fort', 'dusk', 'officer'], title: '同去洗澡', text: '打完一仗，全营都往河里跳。同伍的人光着膀子冲你喊：下来啊，你怎么从不洗澡？', opts: [
      O('「我怕水。」', '从此他们过河都抢着背你。', { social: 5, mood: 3 }), O('「我守着你们的刀。」', '那晚真有人来偷袭。只有你手里有刀。', { fame: 9, might: 4 }, { p: by('might', 34, .6), no: ['没有敌人，只有蚊子。你被咬了一夜。', { body: -4, social: 2 }] }),
      O('半夜一个人去', '月亮很亮。你头一回在水里看清自己的样子，黑了，也结实了。', { mood: 9, body: 3 }, { p: .7, no: ['水太凉，你烧了三天，嘴里一直喊娘。', { body: -9 }] })] },
    { id: 'ml_found', w: 0, valid: hid0, stage: ['fort', 'night', 'general', 'snow'], title: '军医的帐篷', text: '你肩上中了一箭，昏了过去。醒来时，军医背对着你，主将坐在床边，谁也不说话。', opts: [
      act(fall(O('把军功簿推到他面前', '主将一页一页翻完，说：「本将只认得这上面的名字。」', { fame: 14, mood: 8 }, { p: s => Math.max(.35, Math.min(.92, .5 + (s.fame + s.rank * 8 - 24) / 110)), no: ['主将叹了口气，给你备了马和盘缠。全营列队，送了你三里。', { fame: 7, mood: -7, money: 20 }] }), (S, p) => { leave(S, p); p.f.mlopen = 1; L.note(S, `${p.n}身份败露，离营还乡。`); }), (S, p) => { p.f.mlopen = 1; L.note(S, `${p.n}以女子之身留在军中。`); }),
      O('「求将军替我瞒着。」', '他站起来，把帐帘放下了。', { social: 6, body: -3 }), act(O('趁夜离营', '天亮时，你的枪还插在帐前，上面系着一条红头绳。', { body: 4, mood: -5 }), (S, p) => { leave(S, p); })] },
    { id: 'ml_home', w: 0, valid: (S, c, s) => serve(S, s.p), stage: ['palace', 'day', 'emperor', 'petal'], title: '归来见天子', text: '仗打完了。天子坐在明堂上，问你想要什么官职。', opts: [
      act(G(O('「愿借千里马，送我回家。」', '你换上旧时的衣裳出来，同伍的人张着嘴，半天才说：一起走了这么多年，竟不知道你是姑娘。', { mood: 20, fame: 22, money: 90 }), [['home', { mood: 14 }]]), (S, p) => { leave(S, p); p.f.mlopen = p.f.mlhome = 1; S.fame += 30; L.note(S, `${p.n}辞官还乡，十里相迎。`); }),
      act(O('「请容臣以女子之身领兵。」', '满朝哗然。天子笑了：「准。」', { fame: 26, social: 6 }, { p: by('fame', 38, .6), no: ['言官吵了三天。你的名字，还是写成了原来那个假名。', { fame: 9, mood: -6 }] }), (S, p) => { p.f.mlopen = 1; const n = D.TRACKS.army.ranks.length; if (p.rank < Math.min(5, n)) { p.rank++; p.since = S.m; S.jt = (S.jt || 0) + 1; } S.fame += 20; L.note(S, `${p.n}奉旨以女子之身领兵。`); }),
      O('什么也不要，回营', '营里的人给你留了一碗酒，已经凉了。', { social: 9, might: 4, mood: 4 })] },
  ]);
  /* 上阵：当兵的男女都会遇到。输了要受伤，武艺越低伤得越重；健康归零就是阵亡 */
  L.wound = (S, p) => Math.max(8, Math.round(92 - p.might * .9 + L.rnd(S) * 24));
  const hit = k => (S, p) => { const n = p.n, r = L.blow(S, p, Math.round(L.wound(S, p) * k), '阵亡'); if (p.dead) L.note(S, `${n}战死沙场。`); return r && `你从死人堆里爬了出来，只剩半条命。同伍的人，少了一半。`; };
  L.reg([{ id: 'ar_battle', w: 0, stage: ['fort', 'war', 'general', 'ember'], title: '上阵', text: '号角响了三遍。这一回不是操练，对面黑压压的，望不到边。', opts: [
    fall(O('冲在最前头', '你夺下了那面旗。回头看，身后的人都跟上来了。', { fame: 13, might: 5, skill: 6, body: -4 }, { p: by('might', 48, .55), no: ['号角停了。同伍的人找到你时，你手里还攥着半截旗杆。', { fame: 9 }] }), hit(1)),
    fall(O('跟紧同伍，不离左右', '五个人出去，五个人回来。', { social: 5, might: 3, skill: 4 }, { p: by('might', 30, .72), no: ['阵被冲散了。后来清点人数，你的名字没有人应。', { fame: 4 }] }), hit(.85)),
    fall(O('请命去守粮草', '前头杀声震天，你守着三百袋米，一夜没合眼。', { skill: 2, mood: -4, fame: -2 }, { p: by('might', 20, .86), no: ['敌人绕到了后面。粮草烧了一夜，守粮的人，没有一个回来。', {}] }), hit(.75))] }]);
  /** 每月看一次：哪个当兵的该上阵了，同一人至少隔两年 */
  L.battle = (S, l) => { for (const p of l) if (p.job === 'army' && S.m - (p.f.fought ?? p.since) >= (p.f.fought ? 24 : 6) && L.rnd(S) < .03) { p.f.fought = S.m; S.ev = { id: 'ar_battle', c: {} }; if (p.id !== S.me) S.ev.who = p.id; return p; } return null; };
  function hid0(S, c, s) { return hid(S, s.p); }
  L.EVS.ml_call.title = (s, c) => c.k === 'fa' ? '替父从军' : c.k === 'boy' ? '军帖' : '募兵榜';

  /** 军帖上门：十六到二十八岁的女子，一生一次；一家五年内只来一回 */
  L.muster = (S, l) => {
    if (S.f.bonded || S.m - (S.f.mlAt ?? -99) < 60) return null;
    for (const p of l) { const a = L.age(S, p); if (p.g !== 'f' || a < 16 || a > 28 || p.f.mlcall || p.f.nun || p.body < 35 || ['harem', 'palace', 'king', 'army'].includes(p.job) || p.id === S.me && S.f.preg || L.rnd(S) >= .004) continue;
      const f = father(S, p), boy = L.living(S).some(q => q.g === 'm' && !q.out && q !== p && q.fa && q.fa === p.fa && L.age(S, q) < 15 && L.age(S, q) >= 6); p.f.mlcall = 1; S.f.mlAt = S.m; S.ev = { id: 'ml_call', c: { k: f && L.age(S, f) >= 38 ? 'fa' : boy ? 'boy' : 'none' } }; if (p.id !== S.me) S.ev.who = p.id; return p; }
    return null;
  };
  D.LIFE_ENDS.unshift({ id: 'mulan', name: '木兰归', x: '后来有人把你的事编成了歌。唱的人不知道你就坐在台下，还嫌他把马的颜色唱错了。', h: '女子从军，功成还乡', c: 2, if: s => !!s.f.mlhome, b: 7 });
})(typeof window === 'undefined' ? globalThis : window);
