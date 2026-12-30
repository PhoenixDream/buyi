// 用本机 Chrome 按手机尺寸点完整局：node test/browser.js <截图目录>
const { spawn } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os');
const out = process.argv[2] || os.tmpdir(), CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const url = 'file:///' + path.resolve(__dirname, '../index.html').replace(/\\/g, '/');
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'buyi-'));
  const p = spawn(CH, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + dir, '--no-first-run', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  let log = '', code = 1; p.stderr.on('data', d => log += d); p.on('exit', c => log += ' 退出码 ' + c);
  try {
    let t; for (let i = 0; i < 100 && !t; i++) { await wait(250); const port = (log.match(/ws:\/\/127\.0\.0\.1:(\d+)/) || [])[1]; if (port) t = await fetch(`http://127.0.0.1:${port}/json`).then(r => r.json()).then(l => l.find(x => x.type === 'page')).catch(() => null); }
    if (!t) throw new Error('Chrome 没有启动：' + log.slice(0, 800));
    const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
    let id = 0; const wait4 = {}, errs = [];
    ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) wait4[d.id](d.result || d); else if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description); };
    const cmd = (method, params = {}) => new Promise(r => { wait4[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
    const js = async e => (await cmd('Runtime.evaluate', { expression: e, returnByValue: true })).result?.value;
    const size = (w, h) => cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true });
    const shot = async n => { await wait(450); fs.writeFileSync(path.join(out, n + '.png'), Buffer.from((await cmd('Page.captureScreenshot')).data, 'base64')); };
    await cmd('Runtime.enable'); await cmd('Page.enable'); await size(390, 844);
    await cmd('Page.navigate', { url }); await wait(600); await shot('u1');
    const click = q => js(`(()=>{const b=document.querySelector(${JSON.stringify(q)});if(!b)return false;b.click();return true})()`);
    await click('[data-do=make]'); await shot('u8'); const wide = await js(`(()=>{const m=document.querySelector('.make');return [...m.querySelectorAll('button,input')].filter(b=>b.getBoundingClientRect().right>innerWidth).length})()`); if (wide) errs.push('开局页有 ' + wide + ' 个控件出屏'); await click('[data-do=begin]'); await shot('u2'); await click('[data-do=tracks]'); await shot('u3'); await click('[data-do=close]');
    const layout = new Set(); let steps = 0, ev = 0, big = 0, reload = '';
    for (; steps < 600; steps++) {
      if (await js(`!!document.querySelector('[data-do=again]')`)) break;
      if (steps === 120) await size(360, 640);
      const bad = await js(`(()=>{const o=[];if(document.documentElement.scrollWidth>innerWidth)o.push('横向溢出');document.querySelectorAll('.btn>span,.btn>small,.tool,.stat,.who,.plaque').forEach(b=>{if(b.scrollWidth>b.clientWidth+1)o.push('文字溢出:'+b.textContent.slice(0,20))});const p=document.querySelector('.page'),q=document.querySelector('.stage'),z=document.querySelector('.acts');if(p.clientHeight<50)o.push('正文区过矮 '+p.clientHeight);if(q.clientHeight<190)o.push('画面过矮 '+q.clientHeight);if(z.getBoundingClientRect().bottom>innerHeight)o.push('按钮出屏');return o.join()})()`);
      if (bad) layout.add(bad);
      if (!ev && await js(`!!document.querySelector('[data-opt]')`)) { ev = 1; await shot('u4'); const a = await js(`document.querySelector('.story').textContent`); await cmd('Page.reload'); await wait(500); reload = a === await js(`document.querySelector('.story').textContent`) ? '刷新后进度一致' : '刷新后进度不一致'; }
      if (!big && await js(`!!document.querySelector('.fete')`)) { big = 1; await shot('u5'); }
      if (steps === 130) await shot('u9');
      await js(`(()=>{let b=document.querySelector('[data-do=next]');if(!b&&!document.querySelector('[data-opt]')){const t=document.querySelector('[data-do=tracks].main');if(t){t.click();b=document.querySelector('[data-track]:not(:disabled)');if(!b)document.getElementById('sheet').close()}b=b||document.querySelector('[data-act=rise]:not(:disabled)');const v=+document.querySelector('.stat b').textContent;if(!b&&v<40)b=document.querySelector('[data-act=rest]')}if(!b){const a=[...document.querySelectorAll('[data-opt]:not(:disabled),[data-act]:not(:disabled)')];b=a[${steps}*7%a.length]}b.click()})()`);
    }
    await shot('u6'); await click('[data-do=log]'); await shot('u7');
    console.log({ steps, ending: await js(`document.querySelector('.stamp')?.textContent || document.querySelector('.plaque').textContent`), reload, layout: [...layout], errs });
    code = errs.length || layout.size || steps >= 600 ? 1 : 0;
  } finally { p.kill(); await wait(500); try { fs.rmSync(dir, { recursive: true, force: true }); } catch {} }
  process.exit(code);
})();
