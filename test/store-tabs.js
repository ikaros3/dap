/* 같은 브라우저의 두 탭이 서로의 기록을 덮지 않는지, 저장·불러오기 실패를 조용히 넘기지 않는지 본다.
   index.html 의 원문을 탭마다 따로 올리고 localStorage 만 함께 쓴다. */
const fs = require('fs'), vm = require('vm');
const src = fs.readFileSync('index.html', 'utf8');
function grab(name) {
  const m = src.match(new RegExp('function ' + name + '\\([^)]*\\)\\{[\\s\\S]*?\\n\\}'));
  if (!m) { console.error('추출 실패: ' + name); process.exit(1); }
  return m[0];
}
let bad = 0;
const chk = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) bad++;
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + ' → ' + JSON.stringify(got) + (ok ? '' : ' / 기대 ' + JSON.stringify(want)));
};
const disk = {};
let full = false;
const store = { getItem: k => (k in disk ? disk[k] : null), setItem: (k, v) => { if (full) throw new Error('Quota'); disk[k] = v; } };

function tab() {
  const c = {
    console, Date, localStorage: store, KEY: 'k', stored: null, session: null, writeFailAt: 0, wroteAt: 0,
    FONTS: [{ id: 'p', stack: 'x' }], FONT_MAP: { p: { id: 'p', stack: 'x' } }, FS_MIN: 0.8, FS_MAX: 1.6,
    sync: { dirty: false, base: 0 }, changeSeq: 0, loadSync: () => ({ dirty: false, base: 0 }),
    msgs: [], toast: m => c.msgs.push(m), setTimeout: f => f(),
  };
  vm.createContext(c);
  ['blank', 'normalize', 'load', 'applyEpoch', 'mergeState', 'writeState', 'takeStored'].forEach(n => vm.runInContext(grab(n), c));
  vm.runInContext(src.match(/function clone\(o\)\{.*\n/)[0], c);
  c.S = c.load();
  return c;
}
const solve = (c, id, t) => { c.S.stats[id] = { right: 1, wrong: 0, box: 1, due: 0, last: t, pick: 0 }; };
const ids = () => Object.keys(JSON.parse(disk.k).stats).sort();

const A = tab(); solve(A, 'q1', 1); A.writeState();
const B = tab();                                   /* q1 까지 본 두 번째 탭 */
solve(A, 'q2', 2); A.writeState();
solve(B, 'q3', 3); B.writeState();                 /* 알림을 못 받은 채 저장 */
chk('늦게 저장한 탭이 앞 기록을 지우지 않음', ids(), ['q1', 'q2', 'q3']);
chk('합친 것은 올릴 것으로 표시', B.sync.dirty, true);

A.takeStored(disk.k, false);
chk('저장하지 않은 변경이 없으면 그대로 받음', Object.keys(A.S.stats).sort(), ['q1', 'q2', 'q3']);
B.S.bookmarks = { z: true }; B.writeState(); A.takeStored(disk.k, false);
B.S.bookmarks = {}; B.writeState(); A.takeStored(disk.k, false); A.writeState();
chk('저쪽에서 뺀 북마크가 되살아나지 않음', JSON.parse(disk.k).bookmarks, {});

A.session = { key: 'core/x', ids: ['q9'], ans: { q9: 1 } };
B.S.sessions['core/x'] = { key: 'core/x', ids: ['q9'], ans: {} }; B.writeState(); A.takeStored(disk.k, false);
chk('풀고 있는 세션은 이쪽 것을 지킴', A.S.sessions['core/x'].ans, { q9: 1 });
chk('화면의 세션과 같은 것', A.S.sessions['core/x'] === A.session, true);

B.S = B.blank(); B.S.epoch = Date.now(); B.writeState(true);
chk('전체 초기화는 합치지 않음', ids(), []);
A.takeStored(disk.k, false);
chk('다른 탭의 초기화를 따름', [Object.keys(A.S.stats).length, A.session], [0, null]);

full = true; solve(A, 'q1', 9);
chk('저장 실패를 알림', [A.writeState(), A.msgs.length], [false, 1]);
A.writeState();
chk('알림은 되풀이하지 않음', A.msgs.length, 1);

/* 1MB 를 넘는 Gist 의 원본을 못 받으면 "비어 있음"이 아니라 실패여야 한다 */
function read(status, text) {
  let out = null;
  const c = {
    sync: { gistId: 'g' }, SYNC_FILE: 'f', encodeURIComponent,
    ghReq: (m, p, b, ok) => ok({ files: { f: { truncated: true, raw_url: 'u' } } }),
    XMLHttpRequest: function () { this.open = () => {}; this.send = () => { this.status = status; this.responseText = text; this.onload(); }; },
  };
  vm.createContext(c); vm.runInContext(grab('gistRead'), c);
  c.gistRead(t => { out = ['ok', t]; }, () => { out = ['err']; });
  return out;
}
chk('원본 받기 성공', read(200, '{}'), ['ok', '{}']);
chk('원본 받기 실패(500)', read(500, 'x'), ['err']);
chk('원본이 빈 채로 옴', read(200, ''), ['err']);

console.log(bad ? '\n실패 ' + bad + '건' : '\n전부 통과');
process.exit(bad ? 1 : 0);
