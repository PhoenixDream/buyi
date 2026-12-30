// 各出身的起落：node test/birth.js [每种户数]。看早期饥荒、五年与六十年的家底、志愿
const mem = {}; globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
for (const f of ['art', 'data', 'story', 'family', 'life', 'events', 'court', 'exam', 'trades', 'clan', 'stages', 'auto', 'funny', 'career', 'clanlife', 'mulan', 'gongdou', 'gonggong', 'buff', 'goals', 'miles']) require('../js/' + f + '.js');
const L = globalThis.Life, N = +process.argv[2] || 12, med = a => a.sort((x, y) => x - y)[a.length >> 1], out = {}, seen = { 好: 0, 差: 0, 普通: 0 };
for (let i = 0; i < 2000; i++) { const S = L.create({ sur: '苏', name: '禾', g: 'm', o: 'farm', seed: i * 7919 + 3, bet: true }); seen[L.GOOD[S.o] ? '好' : L.LOW[S.o] ? '差' : '普通']++; }
for (const o of ['farm', 'poet', ...Object.keys(L.LOW), ...Object.keys(L.GOOD)]) { const r = { 断炊月: 0, 早逝: 0, 五年: [], 二十年: [], 四十年: [], 六十年: [], 心情五年: [], 志愿: 0 };
  for (let i = 0; i < N; i++) { const S = L.create({ sur: '苏', name: '禾', g: i % 2 ? 'm' : 'f', o, seed: 900 + i * 131 }), first = S.me; let x = i * 7 + 1, g = 0; const R = () => (x = (x * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, hit = {};
    while (S.due !== 1 && g++ < 5000) { const y = (S.m - S.m0) / 12; for (const [n, k] of [[5, '五年'], [20, '二十年'], [40, '四十年']]) if (y >= n && !hit[k]) { hit[k] = 1; r[k].push(Math.round(S.money - (S.debt || 0) + S.land * 12 + S.shop * 45)); if (n === 5) r.心情五年.push(Math.round(L.me(S).mood)); }
      if (S.phase !== 'play') { if (y < 10 && S.me === first) r.早逝++; L.inherit(S, (L.heirs(S)[0] || { id: 'adopt' }).id); } else if (S.ev) { const l = L.current(S).opts.filter(q => !q.off), k = l.filter(q => !q.end); L.choose(S, (k.length ? k : l)[Math.floor(R() * (k.length || l.length))].i); } else { const l = L.step(S); if (l && y < 10 && l.some(t => /断了炊/.test(t))) r.断炊月++; } }
    r.六十年.push(Math.round(S.money - (S.debt || 0) + S.land * 12 + S.shop * 45)); r.志愿 += L.vows(S).filter(v => v.done).length; }
  for (const k in r) if (Array.isArray(r[k])) r[k] = med(r[k]); r.断炊月 = +(r.断炊月 / N).toFixed(1); r.志愿 = +(r.志愿 / N).toFixed(2); out[L.born(o).n] = r; }
console.log('赌 2000 次', seen); console.table(out);
