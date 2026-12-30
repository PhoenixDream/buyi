/* 家族里程碑：同一类事做得多了，就解锁一档，全家得奖。在 goals.js 之后、main.js 之前加载。
 * 存档新增：S.mile { 线: 已解锁档数 }；S.nm 待弹出的里程碑 [[线, 档]]。
 * 每档奖励分两份：once 一次性（银两、家声、全家属性），mod 长期加成（同一条线逐档相加，由 life.js 的 mod 读取）。 */
(function (root) {
  'use strict';
  const D = root.DATA, L = root.Life, O = { step: L.step, choose: L.choose }, t = S => S.tk || {}, ev = (S, f) => Object.entries(t(S).ev || {}).reduce((n, [k, v]) => n + (f(k) ? v : 0), 0);
  const fam = new Set(D.CLANLIFE), isJob = id => !!(L.EVS[id] && L.EVS[id].job);
  const MOD = { live: ['全家用度', -1], est: ['田铺收成', 1], heal: ['治病成算', 1], learn: ['学识长进', 1], might: ['武艺长进', 1], skill: ['本业长进', 1], social: ['人情长进', 1], mood: ['心情', 1], fame: ['家声长进', 1] };
  /* 线：n 名字，x 计什么，now 现值，key 长期加成，on 哪些事件会推进它，t 各档 [目标, 名字, 话, 一次性奖励, 长期加成] */
  const M = D.MILES = {
    born: { n: '添丁', x: '家里添的孩子', now: S => t(S).born || 0, key: 'live', on: id => id === 'f_birth', t: [
      [1, '头一声啼哭', '全家都没睡，也没有一个人喊困。', { money: 5, home: { mood: 6 } }, .02], [6, '一床睡不下', '孩子们横着睡，像一排刚出锅的馒头。', { money: 15, home: { mood: 6 } }, .02], [14, '满院都是鞋', '早上找鞋，成了一件大事。', { money: 30, fame: 8, home: { mood: 8 } }, .03], [26, '名字不够用了', '取名的先生翻完了整本书，建议从头再来。', { money: 60, fame: 15, home: { mood: 10 } }, .03]] },
    wed: { n: '婚嫁', x: '家里办的喜事', now: S => Math.floor(t(S).wed || 0), key: 'social', on: id => ['f_match', 'k_wed'].includes(id), t: [
      [1, '门上贴了喜字', '喜字贴歪了，谁也不肯揭下来重贴。', { money: 6, home: { mood: 6 } }, .03], [5, '亲家坐满一桌', '各家的方言混在一起，只有「干杯」都听得懂。', { fame: 8, home: { social: 3 } }, .03], [13, '半座城都是亲戚', '上街买葱，喊了一路的舅舅。', { fame: 16, money: 25, home: { social: 4 } }, .04]] },
    book: { n: '科名', x: '家里最高的功名：童生、秀才、举人、贡士、进士', now: S => t(S).gong || 0, key: 'learn', on: id => id === 'of_exam' || id === 'of_school', t: [
      [3, '门里有秀才', '见官不必跪，他却先给母亲磕了一个头。', { money: 10, fame: 6, home: { learn: 2 } }, .04], [4, '报喜的锣', '锣声进了巷子，先到的是来送田的人。', { money: 40, fame: 12, home: { learn: 3 } }, .04], [6, '金榜有名', '榜前有人笑，有人哭。你家的人，两样都做了。', { money: 90, fame: 25, home: { mood: 12 } }, .05]] },
    rank: { n: '百业', x: '各行做到的最高职位，加在一起', now: S => Object.values(t(S).jobs || {}).reduce((a, b) => a + b, 0), key: 'skill', on: id => id === 'of_rise' || id === 'of_job', t: [
      [6, '各有各的饭碗', '饭桌上说起行话，谁也听不懂谁。', { money: 8, home: { skill: 2 } }, .03], [14, '家里什么都会修', '锅漏了，三个人抢着补。', { money: 25, home: { skill: 3 } }, .03], [26, '行行有熟人', '出门办事，提你家的姓就行。', { money: 50, fame: 12, home: { skill: 3 } }, .04], [40, '状元不止一行', '街坊说，这家人开个集市都够了。', { money: 100, fame: 20, home: { skill: 4 } }, .04]] },
    work: { n: '敬业', x: '办过的差事', now: S => ev(S, isJob), key: 'fame', on: isJob, t: [
      [10, '交给他，放心', '这句话，比工钱来得慢，也走得慢。', { money: 10, fame: 5 }, .03], [35, '手上的茧', '茧子长在该长的地方，像一枚印。', { money: 30, fame: 10, home: { body: 2 } }, .04], [65, '口碑传三代', '有人来找你爷爷办事。爷爷不在了，你接了。', { money: 70, fame: 20 }, .05]] },
    home: { n: '团圆', x: '一家人一起经历的事', now: S => ev(S, k => fam.has(k)), key: 'mood', on: id => fam.has(id), t: [
      [3, '一张饭桌', '菜不多，话多。', { home: { mood: 8 } }, .015], [12, '吵不散的一家', '吵完了，还是一口锅里盛饭。', { money: 15, home: { mood: 8, body: 2 } }, .015], [26, '老屋的灯', '走得最远的那个，也认得这盏灯。', { fame: 12, home: { mood: 12, body: 3 } }, .02]] },
    heal: { n: '杏林', x: '照料好的病', now: S => t(S).cured || 0, key: 'heal', on: id => id === 'au_ill', t: [
      [3, '药罐不离灶', '家里人咳一声，就有人递水。', { home: { body: 3 } }, .02], [10, '久病成医', '郎中来了，你先把方子说了一遍。', { money: 15, home: { body: 4 } }, .02], [22, '阎王绕着走', '据说鬼差路过你家门口，会放轻脚步。', { fame: 10, home: { body: 6 } }, .03]] },
    land: { n: '置业', x: '田产，一间铺面抵三十亩', now: S => (t(S).land || 0) + 3 * (t(S).shop || 0), unit: 10, key: 'est', on: id => id === 'of_estate', t: [
      [4, '有了自己的地', '你蹲下来，抓了一把土，没舍得松手。', { money: 8, home: { mood: 5 } }, .03], [10, '仓里有粮', '老鼠也胖了。', { money: 25, fame: 6 }, .04], [20, '东家的算盘', '算盘响到半夜，隔壁以为在下雨。', { money: 60, fame: 14 }, .05]] },
    old: { n: '高寿', x: '家里最老的那位，活到的岁数', now: S => t(S).old || 0, key: 'might', on: () => false, t: [
      [62, '花甲已过', '孙子问：六十岁是不是就到头了？他说：才到一半。', { home: { mood: 6 } }, .03], [69, '古来稀', '他掉了最后一颗牙，把它埋在了石榴树下。', { fame: 10, home: { body: 3 } }, .03], [75, '一屋的长寿面', '一根面，从厨房牵到了堂屋。', { money: 40, fame: 18, home: { body: 5, mood: 8 } }, .04]] },
  };
  const got = S => S.mile = S.mile || {};
  /** 长期加成：同一把钥匙逐档相加 */
  D.mileMod = (S, key) => { if (!S.mile) return 1; let m = 1; for (const k in S.mile) if (M[k] && M[k].key === key) for (let i = 0; i < Math.min(S.mile[k], M[k].t.length); i++) m += M[k].t[i][4] * MOD[key][1]; return m; };
  const modText = (k, i) => `${MOD[M[k].key][0]} ${MOD[M[k].key][1] < 0 ? '−' : '+'}${+(M[k].t[i][4] * 100).toFixed(1)}%`;
  function grant(S, k, i) {
    const o = M[k].t[i][3]; if (o.money) S.money += o.money; if (o.fame) { S.fame += o.fame; S.peak = Math.max(S.peak || 0, S.fame); }
    const g = o.home ? L.spread(S, L.me(S), [['home', o.home]]) : []; L.note(S, `里程碑「${M[k].t[i][1]}」。`); (S.nm = S.nm || []).push([k, i, g.map(x => ({ n: x.n, c: x.c, d: x.d }))]);
  }
  function check(S) {
    if (!S.tk || S.phase !== 'play') return; const old = !S.mile && S.m - (S.m0 ?? S.m) > 2, g = got(S);
    for (const k in M) while ((g[k] || 0) < M[k].t.length && M[k].now(S) >= M[k].t[g[k] || 0][0]) { const i = g[k] || 0; g[k] = i + 1; if (!old) grant(S, k, i); } // 旧存档：从前的里程碑只补长期加成，不连着弹
  }
  L.step = S => { const r = O.step(S); check(S); return r; };
  L.choose = (S, i) => { const r = O.choose(S, i); check(S); return r; };
  /** 取一张待弹的里程碑卡 */
  L.mileCard = S => { const x = (S.nm || []).shift(); if (!x || !M[x[0]]) return null; const [k, i, g] = x, o = M[k].t[i]; return { mile: 1, title: o[1], sub: `${M[k].n} · 第 ${i + 1} 档 / 共 ${M[k].t.length} 档`, x: o[2], d: { ...(o[3].money && { money: o[3].money }) }, fame: o[3].fame || 0, g, mod: modText(k, i), stage: ['home', 'day', 'elder', 'petal'] }; };
  const val = (k, v) => k === 'land' ? v * 10 + ' 亩' : k === 'old' ? v + ' 岁' : v;
  L.miles = S => Object.entries(M).map(([k, m]) => { const i = got(S)[k] || 0, max = i >= m.t.length, o = m.t[Math.min(i, m.t.length - 1)]; return { k, n: m.n, x: m.x, at: i, of: m.t.length, max, title: o[1], now: val(k, Math.min(m.now(S), o[0])), goal: val(k, o[0]), pct: Math.min(100, m.now(S) / o[0] * 100), gain: [o[3].money && `银 ${o[3].money} 两`, o[3].fame && `家声 ${o[3].fame}`, o[3].home && '全家' + Object.entries(o[3].home).map(([a, v]) => `${L.STAT[a]}+${v}`).join('、')].filter(Boolean).join('，'), mod: modText(k, Math.min(i, m.t.length - 1)) }; });
  /** 这件事会推进哪条线 */
  L.mileOf = (S, id) => { const k = Object.keys(M).find(q => M[q].on(id)); if (!k) return null; const m = L.miles(S).find(x => x.k === k); return m.max ? null : m; };
})(typeof window === 'undefined' ? globalThis : window);
