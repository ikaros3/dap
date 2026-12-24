/* 오프라인 — 받을 자료의 목록과 sw.js 의 동작.
   index.html 의 OFF_PACKS / offImgs / offOwn 원문과 sw.js 를 그대로 돌린다. */
const fs = require('fs'), vm = require('vm'), zlib = require('zlib');
const src = fs.readFileSync('index.html', 'utf8');
let bad = 0;
const chk = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) bad++;
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + ' → ' + JSON.stringify(got) + (ok ? '' : ' / 기대 ' + JSON.stringify(want)));
};
const grab = re => { const m = src.match(re); if (!m) { console.error('추출 실패: ' + re); process.exit(1); } return m[0]; };

/* ── 자료 목록 ── */
const ctx = { window: {}, console };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync('data/manifest.js', 'utf8'), ctx);
vm.runInContext([/var OFF_PACKS = \(function\(\)\{[\s\S]*?\n\}\)\(\);/, /function offImgs\(f, text\)\{[\s\S]*?\n\}/, /function offOwn\(p, url\)\{[\s\S]*?\n\}/].map(grab).join('\n'), ctx);
const M = ctx.window.DAP_MANIFEST, packs = ctx.OFF_PACKS, own = {};
packs.forEach(p => {
  const js = [...p.js], imgs = js.flatMap(f => ctx.offImgs(f, fs.readFileSync('data/' + f, 'utf8')));
  const all = js.concat(imgs), lost = all.filter(f => !fs.existsSync('data/' + f));
  chk(p.name + ' — 파일이 모두 있음(' + all.length + '개)', lost, []);
  const mb = (js.reduce((a, f) => a + zlib.gzipSync(fs.readFileSync('data/' + f)).length, 0) + imgs.reduce((a, f) => a + fs.statSync('data/' + f).size, 0)) / 1048576;
  chk(p.name + ' — 화면의 크기가 실제와 비슷함(' + p.mb + ' / ' + mb.toFixed(2) + 'MB)', Math.abs(mb - p.mb) <= Math.max(0.12, mb * 0.1), true);
  all.forEach(f => { own[f] = p.id; });
});
const want = M.files.map(f => f.file).concat(M.notes.map(n => n.file), [M.dm, M.dmEx, M.video, M.slides]);
chk('manifest 의 파일이 빠짐없이 어느 자료에 들어 있음', want.filter(f => !own[f]), []);
const wrongOwn = Object.keys(own).filter(f => packs.filter(p => ctx.offOwn(p, 'https://x.io/dap/data/' + encodeURI(f))).map(p => p.id).join() !== own[f]);
chk('지울 때 자기 파일만 고름(한글 주소)', wrongOwn, []);
chk('그림이 있는 자료', packs.filter(p => p.js.some(f => ctx.offImgs(f, fs.readFileSync('data/' + f, 'utf8')).length)).map(p => p.id), ['n2020', 'n2013', 'dm']);

/* ── sw.js ── */
const ROOT = 'https://x.io/dap/';
function worker() {
  const store = {}, on = {}, w = { store, net: {}, down: false, slow: false, asked: [], timers: [] };
  const res = (body, status) => ({ body, status: status || 200, ok: !status || status < 300, type: 'basic', clone(){ return res(body, status); } });
  const open = n => { const c = store[n] || (store[n] = {}); return Promise.resolve({
    match: u => Promise.resolve(c[u] && c[u].clone()), put: (u, r) => { c[u] = r; return Promise.resolve(); },
    addAll: us => Promise.all(us.map(u => { c[u] = res(w.net[u] || 'shell'); })) }); };
  const env = { URL, Date, Promise, console,
    setTimeout: f => { w.timers.push(f); },
    caches: { open, keys: () => Promise.resolve(Object.keys(store)), delete: n => { delete store[n]; return Promise.resolve(true); } },
    fetch: r => { const u = r.url || r; w.asked.push(u);
      if (w.down) return Promise.reject(new TypeError('offline'));
      if (w.slow) return new Promise(() => {});
      return Promise.resolve(u in w.net ? res(w.net[u]) : res('', 404)); } };
  env.self = { location: ROOT + 'sw.js', addEventListener: (k, f) => { on[k] = f; }, skipWaiting: () => Promise.resolve(), clients: { claim: () => Promise.resolve() } };
  vm.createContext(env); vm.runInContext(fs.readFileSync('sw.js', 'utf8'), env);
  w.life = async k => { let p; on[k]({ waitUntil: x => { p = x; } }); await p; };
  w.get = async (path, o) => {
    let p, bg = []; const url = /^https:/.test(path) ? path : ROOT + path;
    on.fetch({ request: Object.assign({ url, method: 'GET', mode: 'no-cors', headers: { get: () => null } }, o), respondWith: x => { p = x; }, waitUntil: x => { bg.push(x); } });
    if (!p) return '(지나감)';
    if (w.slow) { await new Promise(r => setImmediate(r)); w.timers.splice(0).forEach(f => f()); }
    const r = await p.then(x => x.ok ? x.body : 'HTTP ' + x.status, () => '실패');
    if (!w.slow) await Promise.all(bg);
    return r;
  };
  w.put = (cache, path, body) => { (store[cache] || (store[cache] = {}))[ROOT + path] = res(body); };
  return w;
}
(async () => {
  const w = worker(), nav = { mode: 'navigate' };
  w.store['dapath-old'] = {}; w.store['other-site'] = {};
  w.net[ROOT] = '화면1'; w.net[ROOT + 'data/a.js'] = 'a1'; w.net[ROOT + 'data/notes/n.js'] = 'n1'; w.net[ROOT + 'data/notes/img/1.png'] = '그림1';
  await w.life('install'); await w.life('activate');
  chk('옛 저장소만 지움', Object.keys(w.store).sort(), ['dapath-app', 'other-site']);
  chk('연결돼 있으면 인터넷 것', await w.get('', nav), '화면1');
  w.net[ROOT] = '화면2';

  chk('고쳐 올린 화면이 바로 보임', await w.get('', nav), '화면2');
  await w.get('data/notes/n.js');
  chk('고르지 않은 자료는 저장하지 않음', Object.keys(w.store['dapath-data'] || {}), []);
  w.put('dapath-data', 'data/notes/n.js', 'n0'); w.put('dapath-data', 'data/notes/img/1.png', '그림0');
  chk('받아 둔 자료도 인터넷 것을 먼저', await w.get('data/notes/n.js'), 'n1');
  chk('그림은 받아 둔 것을 바로', await w.get('data/notes/img/1.png'), '그림0');
  chk('뒤에서 새 그림으로 바꿈', await w.get('data/notes/img/1.png'), '그림1');
  w.down = true;
  chk('끊기면 저장된 화면', await w.get('', nav), '화면2');
  chk('끊기면 새것으로 바꿔 둔 자료', await w.get('data/notes/n.js'), 'n1');
  chk('받지 않은 자료는 실패', await w.get('data/a.js'), '실패');
  const s = worker(); s.net[ROOT] = '빠름'; await s.life('install'); s.slow = true;
  chk('느리면 3초 뒤 저장된 화면', await s.get('', nav), '빠름');
  const f = worker(), css = 'https://cdn.jsdelivr.net/x.css';
  chk('다른 사이트는 건드리지 않음', await f.get('https://api.github.com/gists/1'), '(지나감)');
  chk('POST 는 건드리지 않음', await f.get('data/a.js', { method: 'POST' }), '(지나감)');
  chk('cors 가 아닌 글꼴 요청은 건드리지 않음', await f.get(css), '(지나감)');
  const shell = fs.readFileSync('sw.js', 'utf8').match(/var SHELL = \[(.*?)\]/)[1].match(/"([^"]+)"/g).map(x => x.slice(1, -1)).filter(x => x !== './');
  const icons = JSON.parse(fs.readFileSync('manifest.webmanifest', 'utf8')).icons.map(i => i.src);
  chk('앱 화면 파일이 모두 있음', shell.concat(icons).filter(x => !fs.existsSync(x)), []);
  console.log(bad ? '\n실패 ' + bad + '건' : '\n전부 통과');
  process.exit(bad ? 1 : 0);
})();
