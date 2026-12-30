// 批量模拟：node test/life.js [家族数] [批号]。检查崩溃、死剧情、各结局与难度。
const MODS = process.env.MODS === undefined ? ['exam', 'trades', 'clan', 'stages', 'auto', 'funny', 'career', 'clanlife', 'mulan', 'gongdou', 'gonggong', 'buff', 'goals', 'miles'] : process.env.MODS.split(','); // 可选模块
for (const f of ['art', 'data', 'story', 'family', 'life', 'events', 'court', ...MODS]) if (f && require('fs').existsSync(__dirname + '/../js/' + f + '.js')) require('../js/' + f + '.js');
const { DATA: D, Life: L } = globalThis, N = +process.argv[2] || 40, base = (+process.argv[3] || 0) * 1e5, bad = new Set(), seen = {}, ends = {}, jobs = {}, A = {}; let steps = 0, evn = 0, lives = 0, gens = 0, kings = 0, clicks = 0;
const goals = ['none', ...Object.keys(D.TRACKS).filter(t => t !== 'king')], add = (o, k, n = 1) => o[k] = (o[k] || 0) + n;
const BAD = /undefined|NaN|\[object|null/, ck = (t, w) => { if (BAD.test(String(t))) bad.add(w + ' 文字异常：' + String(t).slice(0, 60)); };
for (let i = 0; i < N; i++) {
  const goal = goals[i % goals.length], g = goal === 'harem' || goal === 'palace' ? 'f' : ['exam', 'army'].includes(goal) ? 'm' : i % 2 ? 'm' : 'f'; let r = base + i * 7919 + 13; const R = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  let S = L.create({ sur: '苏', name: '试', g, o: Object.keys(L.BIRTH)[i % 6], seed: base + i + 1 });
  for (let gen = 0; gen < 4; gen++) {
    let guard = 0; const need = () => { const p = L.me(S), t = p.job === goal ? L.nextRank(p) : D.TRACKS[goal]?.ranks[0]; return t && Object.entries(t.need).filter(([k, v]) => k !== 'money' && p[k] < v + 6).map(([k]) => ({ learn: 'study', might: 'train', skill: 'work', social: 'social', fame: 'social', body: 'rest', looks: 'rest' })[k]); };
    while (S.phase === 'play') {
      if (++guard > 3000) { const h = L.me(S); bad.add(`死循环 ${h.n} ${L.age(S, h)}岁 健康${Math.round(h.body)} dead=${h.dead} ev=${S.ev && S.ev.id} who=${S.ev && S.ev.who} 月=${S.m - S.m0}`); break; }
      if (S.ev) { const e = L.current(S); if (S.ev.who) add(seen, '#家人'); if (/^of_/.test(e.id)) add(seen, '#时机'); if (e.text.length > 95) bad.add(e.id + ' 正文过长 ' + e.text.length); const os = e.opts.filter(o => !o.off); add(seen, e.id); evn++; ck(e.text + e.title + e.opts.map(o => o.t), e.id); if (!e.stage) bad.add(e.id + ' 无舞台'); if (!os.length) { bad.add(e.id + ' 没有可选项'); break; } const pool = goal === 'none' || R() < .3 ? os : os.filter(o => !o.end).length ? os.filter(o => !o.end) : os, c = L.choose(S, pool[Math.floor(R() * pool.length)].i); if (!c) bad.add(e.id + ' 选择无效'); else ck(c.x, e.id); if (S.phase === 'play' && !S.ppl[S.me]) bad.add('人没了'); }
      else {
        if (process.env.AUTO) { const l = L.step(S); steps++; if (l) l.forEach(x => ck(x, 'step')); continue; } // 只点弹窗的玩法
        const p = L.me(S); if (p.mood < 35 || p.body < 35) S.focus = ['rest', L.spouse(S, p) ? 'family' : 'rest']; else { const n = need() || []; S.focus = [n[0] || (p.job ? 'work' : 'study'), n[1] || (R() < .5 ? 'rest' : 'family')]; }
        if (S.f.bonded && S.money >= 20) L.buy(S, 'free'); else if (S.money > 200 && R() < .1) L.buy(S, R() < .5 ? 'land' : 'house') || L.buy(S, 'shop');
        if (goal !== 'none' && p.job !== goal && p.job !== 'king') { const j = L.jobs(S).find(j => j.id === goal); if (j && !j.off) { const c = L.seekJob(S, goal); c && ck(c.x, goal); } }
        const q = L.promo(S); if (q && !q.off) { const c = L.rise(S); ck(c.x, 'rise'); }
        if (R() < .15) { const a = L.acts(S).filter(a => !a.off); if (a.length) { const c = L.doAct(S, a[Math.floor(R() * a.length)].id); c && ck(c.x, 'act'); } }
        if (R() < .1) { const f = L.living(S).filter(x => x.id !== S.me); if (f.length) { const x = f[Math.floor(R() * f.length)], t = L.talks(S, x.id).filter(t => !t.off); if (t.length) { const c = L.doTalk(S, x.id, t[0].id); c && ck(c.x, 'talk'); } } }
        if (R() < .3) { const l = L.actions(S).filter(x => !x.off && (x.cost || 0) <= S.money); if (l.length) { const x = l[Math.floor(R() * l.length)], c = L.doAction(S, x.id); if (!c) bad.add('行动无效 ' + x.id); else ck(c.x + c.title, x.id); add(seen, '行动:' + x.id); } }
        if (S.phase !== 'play' || S.ev) continue;
        const l = L.step(S); steps++; if (l) l.forEach(x => ck(x, 'step'));
      }
      const p = L.me(S); for (const k of L.KEYS) if (!Number.isFinite(p[k])) bad.add('数值 ' + k); if (!Number.isFinite(S.money) || !Number.isFinite(S.fame)) bad.add('银两/家声');
      if (guard % 97 === 0) { const j = JSON.stringify(S); if (JSON.stringify(JSON.parse(j)) !== j) bad.add('存档不可还原'); S = JSON.parse(j); }
    }
    for (const q of Object.values(S.ppl)) { const y = Math.floor(((q.dead || S.m) - q.b) / 12); if (y > 100) bad.add(`活到 ${y} 岁 ${q.n}`); if (q.dead && q.body > 0 && !['归隐', '远嫁'].includes(q.cause)) bad.add(`健康 ${Math.round(q.body)} 却去世 ${q.cause}`); }
    const p = L.me(S), e = L.ending(S); ck(e.x + e.more, e.id); lives++; add(ends, e.name); const a = L.age(S, p); const row = A[goal] = A[goal] || { 人数: 0, 寿数: 0, 阶: 0, 登顶: 0, 分: 0, 银: 0, 孩: 0, 家声: 0 }; row.人数++; row.寿数 += a; if (p.job === goal) { row.阶 += p.rank; if (p.rank === D.TRACKS[goal].ranks.length) row.登顶++; } row.分 += e.score; row.银 += S.money; row.孩 += L.kids(S, p).length; row.家声 += S.fame; if (p.job === 'king') kings++; add(jobs, p.job || '无');
    const h = L.heirs(S); if (!h.length) { if (!L.inherit(S, 'adopt')) break; } else L.inherit(S, h[0].id); gens++; if (JSON.stringify(S).length > 400000) bad.add('存档过大 ' + JSON.stringify(S).length);
  }
}
for (const k in A) { const n = A[k].人数; for (const c in A[k]) if (c !== '人数') A[k][c] = c === '登顶' ? Math.round(A[k][c] / n * 100) + '%' : +(A[k][c] / n).toFixed(1); }
if (!process.argv[4]) console.table(A);
console.log(`家人事件 ${seen['#家人']}，时机 ${seen['#时机']}，总 ${evn}，每月 ${(evn / steps).toFixed(2)}`);
console.log(`人生 ${lives}，传承 ${gens}，称帝 ${kings}，月 ${steps}，每生事件 ${(evn / lives).toFixed(0)}`);
console.log('结局', Object.keys(ends).length, '/', D.LIFE_ENDS.length, '未见：', D.LIFE_ENDS.filter(e => !ends[e.name]).map(e => e.name).join('、')); console.log('最多：', Object.entries(ends).sort((a, b) => b[1] - a[1]).slice(0, 9).map(x => x.join(' ')).join('，'));
console.log('未出现的事件：', Object.keys(L.EVS).filter(k => !seen[k]).join(' ')); console.log(bad.size ? '异常 ' + bad.size + '\n' + [...bad].slice(0, 15).join('\n') : '无异常'); process.exit(bad.size ? 1 : 0);
