// 检查每个画面在各种屏幕下是否一屏放完：node test/fit.js <截图目录> [宽x高 ...]
const { spawn } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os');
require('../js/data.js'); require('../js/story.js'); require('../js/family.js'); require('../js/engine.js'); const { DATA: D, Game: G } = globalThis;
const out = process.argv[2] || os.tmpdir(), url = 'file:///' + path.resolve(__dirname, '../index.html').replace(/\\/g, '/'), wait = ms => new Promise(r => setTimeout(r, ms));
const SIZES = (process.argv.length > 3 ? process.argv.slice(3) : ['360x560', '360x640', '390x844', '844x390', '768x1024', '1024x768', '1440x900', '1920x1080']).map(x => x.split('x').map(Number));
const val = (v, s) => typeof v === 'function' ? v(s) : v;
const base = (g = 'f') => { const s = G.create({ g, o: 'farm', talent: 'med', name: '欧阳知秋', seed: 7 }); Object.assign(s, { money: 1234, learn: 100, social: 88, fame: 77, skill: 66, turn: 20, age: 36, slots: 0, phase: 'event', track: 'trade', rank: 3, f: { married: 1, love: 1, shen: 1, reform: 1, xiaoman: 1, shen_reform: 1 } }); return s; };
const cases = [];
for (const e of [...D.EVENTS, ...D.FAM, ...D.QI, ...Object.values(D.HISTORY), D.WITCH]) { const s = base(); s.ev = e.id; cases.push(['事件 ' + e.id, { s, card: null }]); }
const res = []; for (const e of [...D.EVENTS, ...D.FAM, ...D.QI, ...Object.values(D.HISTORY)]) for (const o of e.opts) for (const r of [o.ok, o.no]) if (r) res.push([e, val(r.x, base())]);
for (const [e, x] of res.sort((a, b) => b[1].length - a[1].length).slice(0, 8)) { const s = base(); s.phase = 'plan'; cases.push(['结果 ' + e.id, { s, card: { title: e.title, x, d: { money: -120, body: -12, fame: 13, social: -5, doubt: 9 }, year: { lines: ['一年进项扣去用度，结余 120 两。', '你收礼的旧账被人翻出，罚没了一半家产。'], d: { money: 120, body: -3, doubt: -1 } } } }]); }
for (const [t, T] of Object.entries(D.TRACKS)) T.ranks.forEach((r, i) => { const s = base(T.who.includes('f') ? 'f' : 'm'); Object.assign(s, { track: t, rank: i + 1, phase: 'plan', slots: 1 }); cases.push(['升迁 ' + r.n, { s, card: { rise: true, title: r.n, x: val(r.ok, s), d: { money: -90, fame: 7, skill: 2 } } }]); const q = JSON.parse(JSON.stringify(s)); Object.assign(q, { skill: 0, fame: 0, social: 0, money: 0, learn: 0 }); cases.push(['行动 ' + r.n, { s: q, card: null }]); });
for (const o of D.ORIGINS) { const s = G.create({ g: 'm', o: o.id, talent: 'med', name: '欧阳知秋', seed: 3 }); cases.push(['开场 ' + o.id, { s, card: null }]); }
const fin = base(); Object.assign(fin, { phase: 'end', turn: 30, age: 46, f: { married: 1, love: 1, school: 1, xiaoman_book: 1, aman_general: 1, remonstrate: 1, saved: 1, plague: 1, mother: 1 } }); for (let i = 0; i < 30; i++) fin.log.push({ y: '承平二十' + '一二三四五六七八九'[i % 9] + '年', a: 20 + i, x: '出海：教她看风候、备青菜豆芽。' }); cases.push(['结局', { s: fin, card: null }]);
for (const e of [...D.ENDINGS].filter(e => e.fin).sort((a, b) => b.x.length - a.x.length).slice(0, 4)) { const s = JSON.parse(JSON.stringify(fin)); s.fin = e.id; cases.push(['终局 ' + e.name, { s, card: null }]); }
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'buyi-')), p = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + dir, '--no-first-run', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  let log = '', code = 1; p.stderr.on('data', d => log += d);
  try {
    let t; for (let i = 0; i < 100 && !t; i++) { await wait(200); const q = (log.match(/ws:\/\/127\.0\.0\.1:(\d+)/) || [])[1]; if (q) t = await fetch(`http://127.0.0.1:${q}/json`).then(r => r.json()).then(l => l.find(x => x.type === 'page')).catch(() => null); }
    if (!t) throw new Error('Chrome 没有启动');
    const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
    let id = 0, loaded; const w = {}, bad = new Set();
    ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) w[d.id](d.result || d); else if (d.method === 'Page.loadEventFired') loaded?.(); else if (d.method === 'Runtime.exceptionThrown') bad.add('脚本错误 ' + d.params.exceptionDetails.exception?.description); };
    const cmd = (method, params = {}) => new Promise(r => { w[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
    const js = async e => (await cmd('Runtime.evaluate', { expression: e, returnByValue: true })).result?.value;
    const load = async f => { const q = new Promise(r => loaded = r); await f(); await q; };
    const shot = async n => { await wait(700); fs.writeFileSync(path.join(out, n + '.png'), Buffer.from((await cmd('Page.captureScreenshot')).data, 'base64')); };
    const check = async (n, size) => { const r = await js(`(()=>{const o=[];for(const q of ['.page','.make','.panel','dialog[open]','.log'])for(const e of document.querySelectorAll(q))if(e.scrollHeight>e.clientHeight+2)o.push(q+' 超出 '+(e.scrollHeight-e.clientHeight));for(const e of document.querySelectorAll('button,.fete h2,.fete p,.fete .ring')){const b=e.getBoundingClientRect(),d=document.querySelector('dialog[open]');if(d&&!d.contains(e))continue;if(document.querySelector('.fete')&&!e.closest('.fete'))continue;if(b.height&&(b.bottom>innerHeight+1||b.top<-1||b.right>innerWidth+3))o.push('出屏 '+e.textContent.slice(0,8))}const R=document.querySelector('.fete .ring'),H=document.querySelector('.fete h2');if(R&&(a=>b=>a.bottom>b.top&&a.right>b.left)(R.getBoundingClientRect())(H.getBoundingClientRect()))o.push('标题压住人物');return o.join('；')})()`); if (r) bad.add(`${size} ${n}: ${r}`); };
    await cmd('Runtime.enable'); await cmd('Page.enable'); await cmd('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    for (const [W, H] of SIZES) {
      const z = W + 'x' + H; await cmd('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: W > 700 ? 1 : 2, mobile: true });
      await load(() => cmd('Page.navigate', { url })); await js('localStorage.clear()'); await load(() => cmd('Page.reload')); await check('封面', z); await shot(`f_${H}_cover`); await js(`localStorage.setItem('buyi.ends',${JSON.stringify(JSON.stringify(D.ENDINGS.map(e => e.name).filter((_, i) => i % 3)))})`); await js(`document.querySelector('[data-do=hall]').click()`); for (let c = 0; c < 5; c++) { await js(`document.querySelector('[data-cat="${c}"]').click()`); const n = await js(`document.querySelectorAll('[data-end]').length`); for (let i = 0; i < n; i++) { await js(`document.querySelectorAll('[data-end]')[${i}].click()`); await check('总览 ' + c + '-' + i, z); } if (c === 1) await shot(`f_${H}_hall`); } await js(`localStorage.clear(),document.querySelector('[data-do=hback]').click()`);
      await js(`document.querySelector('[data-do=make]').click()`); for (const o of D.ORIGINS) { await js(`document.querySelector('[data-set="o:${o.id}"]').click()`); await check('开局 ' + o.id, z); } await shot(`f_${H}_make`);
      for (const [n, v] of cases) {
        await js(`localStorage.setItem('buyi.save',${JSON.stringify(JSON.stringify(v))})`); await load(() => cmd('Page.reload')); await check(n, z);
        if (['事件 wed', '事件 kin2'].includes(n)) await shot(`f_${H}_${n.slice(3)}`); if (n === '事件 h_purge' || n === '行动 行首' || n === '升迁 知县' || n === '结局') await shot(`f_${H}_${{ 事: 'event', 行: 'plan', 升: 'rise', 结: 'end' }[n[0]]}`);
        if (n === '结局' || n === '行动 行首') { await js(`document.querySelector('[data-do=log]').click()`); await check(n + ' 生平', z); if (n === '结局') await shot(`f_${H}_log`); }
        if (n === '开场 farm') { await js(`document.querySelector('[data-do=tracks]').click()`); await check('择业', z); await shot(`f_${H}_tracks`); }
      }
    }
    console.log(`画面 ${cases.length} 个 × ${SIZES.map(x => x.join('x')).join('、')}，问题 ${bad.size}`); [...bad].slice(0, 25).forEach(x => console.log(x)); code = bad.size ? 1 : 0;
  } finally { p.kill(); await wait(400); try { fs.rmSync(dir, { recursive: true, force: true }); } catch {} }
  process.exit(code);
})();
