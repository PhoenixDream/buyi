// 婚姻与族谱规则：node test/family.js。去世、和离的配偶不留在族谱上，剩下的人可以再婚
for (const f of ['art', 'data', 'story', 'family', 'life', 'events', 'court', 'exam', 'trades', 'clan', 'stages', 'auto', 'funny', 'career', 'clanlife', 'goals', 'miles']) require('../js/' + f + '.js');
const L = globalThis.Life, bad = []; let again = 0, left = 0, stay = 0; const ok = (c, t) => { if (!c) bad.push(t); };
const shown = S => L.living(S).filter(p => !L.gone(p)).map(p => p.id);
{ const S = L.create({ sur: '苏', name: '禾', g: 'm', o: 'farm', seed: 3 }), p = L.me(S), q = L.marry(S, p, L.mates(S, p)[0]); L.die(S, q, '病'); ok(!p.sp, '丧偶后仍有配偶'); ok(!shown(S).includes(q.id), '亡妻仍在族谱'); ok(L.view(S).f.married !== 1, '丧偶后仍算已婚'); const r = L.marry(S, p, L.mates(S, p)[0]); ok(L.spouse(S, p) === r && shown(S).includes(r.id), '不能续弦'); }
for (const withKid of [0, 1]) { const S = L.create({ sur: '苏', name: '禾', g: 'm', o: 'farm', seed: 4 }), p = L.me(S), q = L.marry(S, p, L.mates(S, p)[0]), k = L.birth(S, q, p, { g: 'm' }); k.b = S.m - 240; const w = L.marry(S, k, L.mates(S, k)[0]); if (withKid) L.birth(S, w, k); L.die(S, k, '病'); ok(shown(S).includes(w.id) === !!withKid, `儿媳去留不对 ${withKid}`); }
for (let s = 1; s <= 24; s++) { const S = L.create({ sur: '苏', name: '禾', g: s % 2 ? 'm' : 'f', o: Object.keys(L.BIRTH)[s % 6], seed: s * 77 }); let r = s, g = 0; const R = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  while (S.due !== 1 && g++ < 4000) { if (S.phase !== 'play') { const h = L.heirs(S)[0]; ok(!h || !L.gone(S.ppl[h.id]), '离开的人成了继承人'); L.inherit(S, h ? h.id : 'adopt'); } else if (S.ev) { const o = L.current(S).opts.filter(o => !o.off); L.choose(S, o[Math.floor(R() * o.length)].i); } else L.step(S);
    for (const p of L.living(S)) if (p.sp) { const q = S.ppl[p.sp]; if (!q || q.dead) ok(0, `${p.n} 的配偶已去世仍挂着`); else ok(q.sp === p.id, `${p.n} 与 ${q.n} 婚配不对等`); } }
  for (const p of Object.values(S.ppl)) { if (p.f.late || p.f.divorced) { if (p.sp) again++; else if (p.gone) left++; else stay++; } } }
console.log(`再婚 ${again}，离开 ${left}，单身留下 ${stay}`); console.log(bad.length ? `异常 ${bad.length}\n` + [...new Set(bad)].slice(0, 8).join('\n') : '无异常'); process.exit(bad.length ? 1 : 0);
