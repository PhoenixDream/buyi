// 批量模拟：node test/sim.js [每组局数]。检查崩溃、死剧情和各路线难度。
require('../js/data.js'); require('../js/story.js'); require('../js/family.js'); require('../js/engine.js');
const { DATA: D, Game: G } = globalThis;
const N = +process.argv[2] || 300;
const bad = [], seen = {}, optSeen = {}, ends = {}, table = {};
function check(s, where) {
  for (const x of ['body', 'learn', 'social', 'fame', 'skill', 'doubt', 'money', 'bond']) if (!Number.isFinite(s[x])) bad.push(`${where}: ${x}=${s[x]}`);
  if (JSON.stringify(JSON.parse(JSON.stringify(s))) !== JSON.stringify(s)) bad.push(where + ': 存档不可还原');
}
function play(g, o, talent, goal, seed) {
  const s = G.create({ g, o, talent, name: '试', seed });
  let r = seed * 7919 + 13; const R = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const smart = goal !== 'random'; let guard = 0;
  while (s.phase !== 'end') {
    if (++guard > 500) { bad.push('死循环'); break; }
    if (s.phase === 'plan') {
      const a = G.actions(s).filter(x => !x.off); let done;
      if (!smart) {
        const t = G.canPickTrack(s) ? G.tracks(s).filter(x => !x.off) : [];
        done = t.length && R() < 0.2 ? G.act(s, 'track', t[Math.floor(R() * t.length)].id) : G.act(s, a[Math.floor(R() * a.length)].id);
      } else {
        const main = a.find(x => x.main), want = s.track ? G.nextRank(s) : D.TRACKS[goal].ranks[0];
        const t = !s.track && G.canPickTrack(s) && G.tracks(s).find(x => x.id === goal && !x.off);
        if (s.body < 32 || s.doubt > 60 || (s.f.married && s.bond < 30)) done = G.act(s, 'rest');
        else if (t) done = G.act(s, 'track', goal);
        else if (main) done = G.act(s, main.id);
        else {
          const l = (s.f.bonded || s.f.noreg) ? [{ key: 'money' }] : want ? G.lacks(s, want) : [{ key: 'skill' }];
          const map = { money: 'work', learn: 'study', social: 'social', skill: 'train', fame: s.track ? 'train' : 'social', body: 'rest' };
          const id = map[(l[Math.floor(R() * l.length)] || { key: 'money' }).key];
          done = G.act(s, a.some(x => x.id === id) ? id : 'work');
        }
      }
      if (!done) { bad.push('行动无效'); break; }
    } else if (s.phase === 'event') {
      const e = G.drawEvent(s);
      if (!e) { if (s.body <= 0) { s.phase = 'yearend'; } else { bad.push('没有事件'); break; } }
      else {
        const os = e.opts.filter(x => !x.off); if (!os.length) { bad.push(e.id + ': 没有可选项'); break; }
        const o = os[Math.floor(R() * os.length)];
        seen[e.id] = (seen[e.id] || 0) + 1; optSeen[e.id + '#' + o.i] = 1;
        if (/undefined|NaN|\[object/.test(e.text)) bad.push(e.id + ' 文字异常');
        const q = G.choose(s, o.i); if (!q || /undefined|NaN/.test(q.x)) bad.push(e.id + ' 结果异常');
      }
    } else G.endYear(s);
    check(s, 'T' + s.turn);
  }
  return s;
}
// 直达结局：逐个强制触发，成败两边都要走到对应的结局
const reached = new Set();
for (const e of [...D.EVENTS, ...D.FAM, ...D.QI]) e.opts.forEach((o, i) => {
  for (const r of [o.ok, o.no]) if (r && r.end) for (let k = 0; k < 200 && !reached.has(r.end); k++) {
    const s = G.create({ g: 'm', o: 'farm', talent: 'med', name: '试', seed: 9000 + k });
    Object.assign(s, { turn: 20, age: 36, body: 60, social: 50, fame: 50, phase: 'event', ev: e.id, extra: 1, f: { rebel: 1, foxlove: 1, married: k % 2 }, bond: 80 });
    G.choose(s, i); if (s.fin) { G.endYear(s); if (s.phase === 'end') reached.add(G.ending(s).id); }
  }
});
for (const e of D.ENDINGS) if (e.fin && !reached.has(e.id)) bad.push('直达结局走不到：' + e.name);
let n = (+process.argv[3] || 0) * 1e6;
for (const g of ['m', 'f']) for (const goal of ['random', ...Object.keys(D.TRACKS).filter(t => D.TRACKS[t].who.includes(g))]) {
  const row = { 局数: 0, 早亡: 0, 登顶: 0, 平均阶: 0, 平均分: 0 };
  for (let i = 0; i < N; i++) {
    const s = play(g, D.ORIGINS[i % 4].id, D.TALENTS[(i >> 2) % 4].id, goal, ++n), e = G.ending(s);
    row.局数++; if (s.dead) row.早亡++; if (s.track && s.rank === D.TRACKS[s.track].ranks.length) row.登顶++;
    row.平均阶 += s.rank; row.平均分 += e.score; ends[e.name] = (ends[e.name] || 0) + 1;
  }
  row.平均阶 = +(row.平均阶 / N).toFixed(1); row.平均分 = Math.round(row.平均分 / N);
  row.早亡 = Math.round(row.早亡 / N * 100) + '%'; row.登顶 = Math.round(row.登顶 / N * 100) + '%';
  table[(g === 'm' ? '男·' : '女·') + (goal === 'random' ? '乱选' : D.TRACKS[goal].n)] = row;
}
console.table(table); console.log('结局', Object.keys(ends).length, '/', D.ENDINGS.length, '未达成：', D.ENDINGS.filter(e => !ends[e.name]).map(e => e.name).join('、'));
console.log('最常见', Object.entries(ends).sort((a, b) => b[1] - a[1]).slice(0, 8).map(e => e.join(' ')).join('，'));
const evs = [...D.EVENTS, ...D.FAM, ...D.QI, ...Object.values(D.HISTORY), D.WITCH];
console.log('事件数', evs.length, '从未出现的事件', evs.filter(e => !seen[e.id]).map(e => e.id));
console.log('从未选到的选项', evs.flatMap(e => e.opts.map((o, i) => e.id + '#' + i)).filter(x => !optSeen[x]));
console.log('重复 id', evs.map(e => e.id).filter((x, i, a) => a.indexOf(x) !== i));
console.log(bad.length ? '异常 ' + bad.length + ' ' + [...new Set(bad)].slice(0, 10).join(' | ') : '无异常');
process.exit(bad.length ? 1 : 0);
