// 从代码导出事件总表（检定属性：把样例的每项属性各加减 12，看成算是否变化）：node tools/catalog.js [模拟家族数，默认 40，0 为不模拟]
// 写入 docs/EVENTS.md。数值取自真实数据；写成函数的数值与文字，用样例人物求值，仅供参考。
const fs = require('fs'), path = require('path'), JS = path.join(__dirname, '../js/'), SIM = process.argv[2] === undefined ? 40 : +process.argv[2];
const MODS = 'art data story family life events court exam trades clan stages auto funny career clanlife mulan gongdou gonggong buff goals miles'.split(' '), from = {}, src = {};
for (const f of MODS) { const p = JS + f + '.js'; if (!fs.existsSync(p)) continue; src[f] = fs.readFileSync(p, 'utf8'); require(p); const E = globalThis.Life && globalThis.Life.EVS || {}; for (const id in E) if (!from[id]) from[id] = f; }
const { DATA: D, Life: L } = globalThis, EVS = L.EVS, all = Object.values(EVS), STAT = L.STAT, sources = Object.values(src).join('\n');
const clone = o => JSON.parse(JSON.stringify(o)), one = x => String(x ?? '').replace(/\s+/g, ' ').replace(/\|/g, '/').trim();

/* ── 样例家庭 ── */
function sample(job, rank, g, age) {
  const S = L.create({ sur: '苏', name: '禾', g, o: 'farm', seed: 7 }); S.m += (age - 6) * 12; const p = L.me(S); Object.assign(p, { body: 60, mood: 55, learn: 50, might: 45, social: 50, looks: 55, fame: 40, skill: 50, job, rank: job ? rank : 0 }); Object.assign(S, { money: 200, land: 3, shop: 1, house: 1, fame: 200 }); S.f.preg = 0;
  if (age >= 18) { const q = L.marry(S, p, L.mates(S, p)[0]); q.b = p.b; for (const [i, y] of [2, 7, 13, 20].entries()) if (age - y >= 17) { const k = L.birth(S, g === 'f' ? p : q, g === 'f' ? q : p, { g: i % 2 ? 'm' : 'f' }); k.b = S.m - y * 12; k.learn = 35; } }
  S.q = []; S.ev = null; p.ill = { n: '风寒', lv: 1, at: S.m }; return S;
}
const val = (v, ...a) => typeof v === 'function' ? v(...a) : v;
/** 找一个能让事件成立的样例 */
function stageFor(e) {
  const jobs = e.job ? e.job.filter(j => D.TRACKS[j]) : [null, 'trade', 'exam']; if (!jobs.length) jobs.push(null); const lo = e.a ? e.a[0] : /^st_/.test(e.id) ? +e.id.slice(3) : 34, hi = e.a ? e.a[1] : 40, ages = [...new Set([Math.min(Math.max(34, lo), hi), lo, Math.min(55, hi)])]; let fallback = null;
  for (const j of jobs) for (const g of ['m', 'f']) for (const a of ages) { const n = j ? D.TRACKS[j].ranks.length : 1; for (const r of j ? [...new Set([Math.ceil(n / 2), 1, n])] : [0]) {
    try {
      const S = sample(j, r, g, a), p = L.me(S), v = L.view(S), kid = L.kids(S, p)[0] || p; let c = { id: kid.id, mo: p.id, l: L.mates(S, p), k: 'thrift', n: '赵石头', g: 'm' }, fit = true; if (e.pick) { const q = e.pick(S, v); if (q) c = q; else fit = false; } try { if (e.if && !e.if(v)) fit = false; } catch { fit = false; }
      if (/^of_/.test(e.id)) c = { l: [] }; if (e.id === 'cl_rule') c = { l: Object.keys(D.RULES).slice(0, 3) }; if (/^e_/.test(e.id)) c = { k: e.id.slice(2) }; S.ev = { id: e.id, c }; const opts = val(e.opts, v, c); if (!opts) continue; const text = val(e.text, v, c), title = val(e.title, v, c); const x = { S, p, v, c, opts, text, title }; if (fit) return x; fallback = fallback || x;
    } catch { }
  } } return fallback;
}
/** 实际执行一次结果里的 do，看它动了什么 */
function act(x, r) {
  const out = [], next = new Set(); if (!r) return { out, next }; const s = String(r.do || '');
  if (r.do) { try { const S = clone(x.S); S.ev = null; const p = L.me(S), b = clone(p), n = Object.keys(S.ppl).length, q0 = S.q.length, B = clone({ money: S.money, fame: S.fame, debt: S.debt, land: S.land, shop: S.shop, house: S.house }), live = L.living(S).length; r.do(S, p, clone(x.c), L);
    for (const k of L.KEYS) { const d = Math.round(p[k] - b[k]); if (d) out.push(`${STAT[k]}${d > 0 ? '+' : ''}${d}`); } for (const k in p.apt) { const d = +(p.apt[k] - b.apt[k]).toFixed(2); if (d) out.push(`资质·${STAT[k]}${d > 0 ? '+' : ''}${d}`); } if (Math.round(p.bond - b.bond)) out.push(`恩情${p.bond > b.bond ? '+' : ''}${Math.round(p.bond - b.bond)}`);
    if (p.job !== b.job) out.push(p.job ? `转为${D.TRACKS[p.job].n}` : '失去职业'); else if (p.rank !== b.rank) out.push(p.rank > b.rank ? '升阶' : '降阶'); if (p.plan !== b.plan) out.push(`培养改为${L.PLAN[p.plan]}`); if (p.sp !== b.sp) out.push(p.sp ? '成婚' : '离婚'); if (b.ill && !p.ill) out.push('病愈'); if ((p.ill || {}).lv > (b.ill || {}).lv) out.push('转重病');
    for (const [k, t] of [['money', '银两'], ['fame', '家声'], ['debt', '欠债'], ['land', '田'], ['shop', '铺'], ['house', '宅']]) { const d = Math.round((S[k] || 0) - (B[k] || 0)); if (d) out.push(`${t}${d > 0 ? '+' : ''}${d}`); }
    if (Object.keys(S.ppl).length > n) out.push('添人口'); if (L.living(S).length < live) out.push('有人去世'); if (S.phase === 'dead') out.push('离场'); S.q.slice(0).forEach((e, i) => { if (i >= q0 || q0 === 0) next.add(e.id); }); for (const k in p.f) if (b.f[k] !== p.f[k] && typeof p.f[k] !== 'object') out.push(`记 ${k}`); } catch { out.push('另有处理'); } }
  for (const m of s.matchAll(/id: ?'(\w+)'/g)) if (EVS[m[1]]) next.add(m[1]); if (r.die) out.push(`去世（${r.die}）`); if (r.rise) out.push('晋升画面'); if (r.bf) out.push(`限时「${D.BUFF[r.bf].n}」${D.BUFF[r.bf].m} 月`); if (r.hei) out.push(`把柄${r.hei > 0 ? '+' : ''}${r.hei}`); return { out, next };
}
const kind = e => { const i = e.id, m = from[i]; // 分类
  if (/^of_/.test(i)) return '时机弹窗'; if (/^st_/.test(i)) return '人生关口'; if (m === 'funny') return '搞笑'; if (m === 'career') return '职业事件'; if (m === 'gonggong') return '公公'; if (m === 'buff') return /^bf_/.test(i) ? '好运与倒霉' : '腹黑'; if (m === 'gongdou') return '宫斗'; if (m === 'mulan') return '替父从军'; if (m === 'clanlife') return '一家人的事'; if (m === 'goals') return '目标与二回目'; if (/^h_/.test(i)) return '天下大事'; if (/^(hr_|kg_|kq_|pal_)/.test(i) || /harem|king|palace/.test((e.job || []).join())) return '宫廷';
  if (m === 'exam' || e.job && e.job.every(j => ['exam', 'clerk', 'army'].includes(j))) return '科举仕途'; if (/^(f_|au_split|p_|y_love|y_quarrel|xmwed|ghostwed|coffin2)/.test(i)) return '婚丧嫁娶'; if (m === 'clan' || /^k_/.test(i)) return '家族子女'; if (m === 'trades' || e.job) return '各行业'; if (/^au_ill/.test(i)) return '疾病'; if (D.QI.some(q => q.id === i)) return '奇遇'; if (m === 'stages') return e.once || e.w === 0 ? '人生主题线' : '日常'; if (m === 'auto') return '疾病与变故'; return e.old ? '旧剧情' : '日常'; };
/** 条件函数的可读摘要：只取原始条件里的字段与数字 */
const WORD = { track: '职业', rank: '阶', money: '银两', fame: '名望', learn: '学识', might: '武艺', social: '人情', looks: '容貌', body: '健康', mood: '心情', skill: '本业', age: '年龄', bond: '恩情' };
const raw = {}; for (const e of [...D.EVENTS, ...D.QI, ...D.FAM, ...Object.values(D.HISTORY)]) raw[e.id] = e;
function cond(e) { const f = e.old && raw[e.id] ? raw[e.id].if : e.if; let s = f ? String(f) : ''; if (/e\.if\(s\)/.test(s)) { const m = sources.match(new RegExp(`'${e.id}',[^\\n]*?\\bif: ?([^,}]+(?:\\([^)]*\\))?[^,}]*)`)); s = m ? m[1] : ''; if (!s) return '见代码（按行内等级区间）'; }
  s = s.replace(/^\(?\w*(, ?\w+)*\)? ?=> ?/, '').replace(/s\.f\.(\w+)/g, '标记$1').replace(/v\.S\.|s\.S\.|v\.|s\./g, '').replace(/\b(track|rank|money|fame|learn|might|social|looks|body|mood|skill|age|bond)\b/g, m => WORD[m]).replace(/&&/g, '且').replace(/\|\|/g, '或').replace(/===/g, '='); return one(s).slice(0, 150); }

/* ── 汇总 ── */
const tot = {}, addT = (k, n) => { const t = tot[k] = tot[k] || { up: 0, upSum: 0, down: 0, downSum: 0 }; if (n > 0) { t.up++; t.upSum += n; } else { t.down++; t.downSum += n; } }, checks = {}, rows = [], flat = [], failed = []; let nOpt = 0, onlyUp = 0, noChange = 0, risky = 0, soft = 0; const links = {};
const eff = (x, r) => { if (!r) return null; const d = {}; for (const k in r.d || {}) { let n; try { n = val(r.d[k], x.v, x.c); } catch { n = NaN; } if (Number.isFinite(n) && Math.round(n)) d[k] = Math.round(n * 10) / 10; } return d; };
const name = k => k === 'doubt' ? '心情(疑心)' : STAT[k] || k, show = d => Object.entries(d).map(([k, n]) => `${name(k)}${n > 0 ? '+' : ''}${n}`).join(' ');
for (const e of all) {
  const x = stageFor(e); if (!x) { failed.push(e.id); continue; } const o2 = []; links[e.id] = new Set(); const sigs = new Set();
  for (const o of x.opts) { const ok = eff(x, o.ok), no = eff(x, o.no), a = act(x, o.ok), b = act(x, o.no); let p = null, cost = 0; try { p = o.p ? Math.max(.05, Math.min(.95, o.p(x.v, x.c))) : null; cost = Math.round(val(o.cost, x.v, x.c) || 0); } catch { }
    const keys = o.req ? [o.req[0]] : o.p ? [...L.KEYS, 'bond'].filter(k => [-12, 12].some(n => { try { const w = { ...x.v, [k]: x.v[k] + n, p: { ...x.p, [k]: x.p[k] + n } }; return Math.abs(o.p(w, x.c) - o.p(x.v, x.c)) > .001; } catch { return false; } })) : []; [...keys].forEach(k => checks[k] = (checks[k] || 0) + 1);
    for (const n of [...a.next, ...b.next]) links[e.id].add(n); for (const d of [ok, no]) for (const k in d || {}) addT(k === 'doubt' ? 'mood' : k, k === 'doubt' ? -Math.abs(d[k]) * .5 : d[k]); if (cost) addT('money', -cost);
    nOpt++; const v = [...Object.values(ok), ...Object.values(no || {})], special = a.out.length || b.out.length || a.next.size || o.ok.end || o.ok.f; if (!cost && !no && v.length && v.every(n => n > 0)) onlyUp++; if (!v.length && !special) noChange++; if (no) risky++;
    sigs.add(JSON.stringify([ok, no, cost, a.out, [...a.next], o.ok.end || 0, o.ok.f ? String(JSON.stringify(o.ok.f)) + String(o.ok.f) : 0])); const end = [o.ok.end, o.no && o.no.end].filter(Boolean);
    const say = (d, z) => [show(d || {}), z.out.join(' '), z.next.size ? `引出 ${[...z.next].join('、')}` : ''].filter(Boolean).join('；') || '无数值变化'; let t; try { t = val(o.t, x.v, x.c); } catch { t = '（动态）'; }
    o2.push(`  - ${one(t)}${cost ? `〔花 ${cost} 两〕` : ''}${p !== null ? `〔成算约 ${Math.round(p * 100)}%${keys.length ? '，看' + keys.map(name).join('、') : ''}〕` : ''}：${say(ok, a)}${no ? `；败则 ${say(no, b)}` : ''}${end.length ? `；结局 → ${end.map(i => (D.LIFE_ENDS.find(z => z.id === i) || { name: i }).name).join('、')}` : ''}${o.if ? '（有条件才出现）' : ''}`); }
  if (x.opts.length > 1 && sigs.size === 1 && !x.opts.some(o => o.ok.do)) flat.push(e.id); rows.push({ e, x, o2, k: kind(e) });
}
// 入口：能随机抽到，或在代码别处被点名，或属于拼接出来的编号
const dyn = /^(of_|st_|e_|h_)/, orphan = all.filter(e => e.w === 0 && !dyn.test(e.id) && (sources.match(new RegExp(`['"\`]${e.id}['"\`]`, 'g')) || []).length < 2 && !Object.values(links).some(s => s.has(e.id))).map(e => e.id);
const SOFT = Object.keys(L.SOFT), endIds = new Set(D.LIFE_ENDS.map(e => e.id)), missing = [...new Set(all.flatMap(e => { const x = rows.find(r => r.e === e); return x ? x.x.opts.flatMap(o => [o.ok && o.ok.end, o.no && o.no.end]) : []; }).filter(Boolean))].filter(i => !endIds.has(i) && !SOFT.includes(i));
/* ── 模拟：只点弹窗，随机选 ── */
const hit = {}, ends = {}; const age = [], cash = [], score = [], jobs = {}, clans = {}, cause = {}; let lives = 0, months = 0, evs = 0;
for (let s = 1; s <= SIM; s++) { let r = s * 97; const R = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, S = L.create({ sur: '苏', name: '禾', g: s % 2 ? 'm' : 'f', o: Object.keys(L.BIRTH)[s % 6], seed: s * 131 }); let n = 0; while (S.gen < 4 && S.phase !== 'over' && n++ < 9000) { if (S.phase !== 'play') { const e = L.ending(S); ends[e.id] = (ends[e.id] || 0) + 1; lives++; { const p = L.me(S), j = p.job ? D.TRACKS[p.job].n : '无业'; age.push(L.age(S, p)); cash.push(Math.round(S.money)); score.push(e.score); jobs[j] = (jobs[j] || 0) + 1; cause[p.cause] = (cause[p.cause] || 0) + 1; if (S.gen === 3) clans[L.clan(S)] = (clans[L.clan(S)] || 0) + 1; } if (!L.inherit(S, (L.heirs(S)[0] || { id: 'adopt' }).id)) break; continue; } if (S.ev) { hit[S.ev.id] = (hit[S.ev.id] || 0) + 1; evs++; const o = L.current(S).opts.filter(o => !o.off); if (!o.length || !L.choose(S, o[Math.floor(R() * o.length)].i)) break; } else { const m = S.m; L.step(S); if (S.m === m && !S.ev) break; months++; } } }

const mid = (l, q = .5) => l.slice().sort((a, b) => a - b)[Math.floor(l.length * q)] ?? '—', dist = d => Object.entries(d).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join('、');

/* ── 输出 ── */
const AGES = [['童年', 0, 12], ['少年', 13, 17], ['青年', 18, 34], ['中年', 35, 54], ['晚年', 55, 99]], CATS = '人生关口 时机弹窗 婚丧嫁娶 家族子女 疾病 科举仕途 各行业 职业事件 替父从军 宫廷 宫斗 公公 好运与倒霉 腹黑 一家人的事 人生主题线 日常 搞笑 奇遇 旧剧情 天下大事 目标与二回目 疾病与变故'.split(' '), o = [];
o.push('# 布衣行 · 事件与属性关联总表', '', '> 由 `node tools/catalog.js` 自动生成，请勿手改。函数型数值以样例人物求值（34 岁左右、各项属性约 50、存银 200 两），正增益在实际结算时还会按「越高越难涨」递减。', '', '## 一、汇总', '', `- 事件 **${all.length}** 个，选项 **${nOpt}** 个；有成败检定的选项 ${risky} 个（${Math.round(risky / nOpt * 100)}%）。`, `- 只增不减、又不花钱、无风险的选项 ${onlyUp} 个（${Math.round(onlyUp / nOpt * 100)}%）；完全没有数值与标记变化的选项 ${noChange} 个。`, `- 结局 ${D.LIFE_ENDS.length} 种。${SIM ? `模拟 ${SIM} 户、${lives} 段人生、${months} 个月：每月弹出 ${(evs / months).toFixed(2)} 件，见到 ${Object.keys(hit).length} 个事件、${Object.keys(ends).length} 种结局。` : ''}`, '');
if (SIM) o.push('### 模拟概况（只点弹窗、随机选）', '', `- 当家人寿数中位 ${mid(age)}；评分中位 ${mid(score)}，前一成 ${mid(score, .9)}；去世时存银中位 ${mid(cash)} 两，前一成 ${mid(cash, .9)} 两。`, `- 死因：${dist(cause)}。临终职业：${dist(jobs)}。`, `- 第三代当家人去世时的门第：${dist(clans)}。`, '');
o.push('### 属性的来源与消耗（各选项写明的数值相加；不含日常作息，也不含事件用代码另行增减的部分）', '', '| 属性 | 增加：次数 | 合计 | 减少：次数 | 合计 | 净值 | 作为检定的选项 |', '|---|--:|--:|--:|--:|--:|--:|'); for (const k of [...L.KEYS, 'money', 'bond']) { const t = tot[k] || { up: 0, upSum: 0, down: 0, downSum: 0 }; o.push(`| ${STAT[k]} | ${t.up} | +${Math.round(t.upSum)} | ${t.down} | ${Math.round(t.downSum)} | ${Math.round(t.upSum + t.downSum)} | ${checks[k] || 0} |`); }
const rand = all.filter(e => e.w !== 0); o.push('', '### 各年龄段可随机遇到的事件', '', '| 阶段 | 事件数 | 其中不限职业 |', '|---|--:|--:|'); for (const [n, a, b] of AGES) { const l = rand.filter(e => { const q = e.a || [16, 99]; return q[0] <= b && q[1] >= a; }); o.push(`| ${n} ${a}–${b} | ${l.length} | ${l.filter(e => !e.job).length} |`); }
o.push('', '### 各行业专属事件', '', '| 行业 | 等级数 | 专属事件 |', '|---|--:|--:|'); for (const [j, t] of Object.entries(D.TRACKS)) o.push(`| ${t.n}（${j}） | ${t.ranks.length} | ${all.filter(e => e.job && e.job.includes(j)).length} |`);
const by = {}; rows.forEach(r => (by[r.k] = by[r.k] || []).push(r)); o.push('', '### 分类', '', '| 类别 | 事件数 |', '|---|--:|', ...CATS.filter(c => by[c]).map(c => `| ${c} | ${by[c].length} |`));
const li = l => l.length ? l.map(i => `\`${i}\`${EVS[i] && typeof EVS[i].title === 'string' ? EVS[i].title.replace(/^.* · /, '') : ''}`).join('、') : '无'; o.push('', '### 待查清单', '', `- **选项之间没有后果差异**（${flat.length}）：${li(flat)}`, `- **找不到入口**（${orphan.length}）：${li(orphan)}`, `- **引用了不存在的结局**（${missing.length}）：${missing.join('、') || '无'}`, `- **样例无法求值**（${failed.length}）：${li(failed)}`); if (SIM) { const un = all.filter(e => !hit[e.id]).map(e => e.id); o.push(`- **模拟中没出现的事件**（${un.length}）：${li(un)}`, `- **模拟中没出现的结局**：${D.LIFE_ENDS.filter(e => !ends[e.id]).map(e => e.name).join('、')}`, `- **出现最多的事件**：${Object.entries(hit).sort((a, b) => b[1] - a[1]).slice(0, 15).map(([i, n]) => `${li([i])} ${n}`).join('、')}`); }
o.push('', '## 二、事件明细', '', '每条依次为：触发条件、主角、选项与后果。「引出」是后续事件的编号。');
for (const c of CATS) if (by[c]) { o.push('', `### ${c}（${by[c].length}）`); for (const { e, x, o2 } of by[c]) { const q = [e.a && `${e.a[0]}–${e.a[1]} 岁`, e.job && '职业：' + e.job.map(j => j === 'none' ? '无业' : (D.TRACKS[j] || { n: j }).n).join('、'), e.m && `${e.m.join('、')} 月`, e.once ? '一生一次' : e.cd ? `间隔 ${e.cd} 月` : '', e.gen1 && '仅第一代', e.w === 0 && '由其他事件或时机引出', cond(e) && '条件：' + cond(e)].filter(Boolean).join('；'); const many = e.pick || /^(f_|k_|w_)/.test(e.id) || String(e.text).includes('c.id'); o.push('', `**${one(x.title)}** \`${e.id}\`（${from[e.id]}.js${SIM ? `，模拟 ${hit[e.id] || 0} 次` : ''}）`, '', `- 触发：${q || '随时'}`, `- 主角：${many ? '本人与家人' : '本人（可为任一在家的人）'}`, '- 选项：', ...o2); } }
fs.writeFileSync(path.join(__dirname, '../docs/EVENTS.md'), o.join('\n') + '\n'); console.log(o.slice(0, o.indexOf('## 二、事件明细')).join('\n').slice(0, 14000));
