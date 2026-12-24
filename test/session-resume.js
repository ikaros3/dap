const fs = require('fs'), vm = require('vm');
const src = fs.readFileSync('index.html', 'utf8');
function grab(name, re) {
  const m = src.match(re);
  if (!m) { console.error('추출 실패: ' + name); process.exit(1); }
  return m[0];
}
const ctx = {
  console, Date,
  S: { sessions: {}, stats: {} },
  DAP: { id: 'core' },
  QMAP: {},
  st: id => ctx.S.stats[id] || null,
  go: () => { ctx.went = true; },
  touch: () => {}, save: () => {}, toast: () => {}, session: null,
  went: false,
};
vm.createContext(ctx);
const parts = [
  ['rawKey',        /function rawKey\(k\)\{.*\n/],
  ['allDone',       /function allDone\(s\)\{[\s\S]*?\n\}/],
  ['sameSet',       /function sameSet\(a, b\)\{[\s\S]*?\n\}/],
  ['skey',          /function skey\(k\)\{.*\n/],
  ['savedSession',  /function savedSession\(key\)\{[\s\S]*?\n\}/],
  ['startSession',  /function startSession\(cfg\)\{[\s\S]*?\n\}/],
  ['isSeqKey',      /function isSeqKey\(fullKey\)\{[\s\S]*?\n\}/],
  ['resumeSession', /function resumeSession\(fullKey, fromHistory\)\{[\s\S]*?\n\}/],
  ['solvedCount',   /function solvedCount\(s\)\{[\s\S]*?\n\}/],
  ['firstUnsolved', /function firstUnsolved\(s\)\{[\s\S]*?\n\}/],
  ['qNo',           /function qNo\(s, i\)\{[\s\S]*?\n\}/],
  ['hydrate',       /function hydrate\(s\)\{[\s\S]*?\n\}/],
];
parts.forEach(([n, re]) => vm.runInContext(grab(n, re), ctx));

let bad = 0;
const chk = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) bad++;
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + ' → ' + JSON.stringify(got) + (ok ? '' : ' / 기대 ' + JSON.stringify(want)));
};

chk('isSeqKey core/ch1:b25',    ctx.isSeqKey('core/ch1:b25'), true);
chk('isSeqKey core/ch1:all',    ctx.isSeqKey('core/ch1:all'), true);
chk('isSeqKey core/wrong:3',    ctx.isSeqKey('core/wrong:3'), false);
chk('isSeqKey core/due',        ctx.isSeqKey('core/due'), false);
chk('isSeqKey core/set0',       ctx.isSeqKey('core/set0'), false);
chk('isSeqKey core/ch1:rand25', ctx.isSeqKey('core/ch1:rand25'), false);

/* 대시보드 이어풀기 목록이 넘기는 full key 로 실제 이어지는가 */
const ids = Array.from({ length: 25 }, (_, i) => 'C1-' + String(i + 26).padStart(3, '0'));
ids.slice(0, 4).forEach((id, i) => { ctx.S.stats[id] = { right: 1, wrong: 0, box: 1, due: 0, last: i, pick: 1 }; });
ctx.S.sessions['core/ch1:b25'] = { key: 'core/ch1:b25', mode: 'study', ids, idx: 0, ans: {}, revealed: {}, submitted: false, spent: 0 };

ctx.resumeSession('core/ch1:b25');
chk('화면 전환됨',     ctx.went, true);
chk('세션 연결됨',     ctx.session && ctx.session.key, 'core/ch1:b25');
chk('seq 자동 판정',   ctx.session.seq, true);
chk('이전 답 복원',    ctx.session.ans['C1-026'], 1);
chk('시작 위치 → 5번', ctx.session.idx + 1, 5);

/* 없는 키는 조용히 무시 */
ctx.went = false;
ctx.resumeSession('core/없는키');
chk('없는 키는 무시', ctx.went, false);

/* 옛 방식(접두사 이중) 이 더 이상 쓰이지 않는지 — resumeSession 안에 skey 호출이 없어야 한다 */
chk('resumeSession 안에 skey 없음', /skey\(/.test(grab('resumeSession', parts.find(p => p[0] === 'resumeSession')[1])), false);

/* ── 다 푼 묶음을 다시 열기 ── 답을 채워 두면 전 문항이 잠긴다. 빈 답으로 처음부터여야 한다 */
const ten = ids.slice(0, 10);
ten.forEach(id => { ctx.S.stats[id] = { right: 1, wrong: 0, box: 1, due: 0, last: 1, pick: 1 }; });
ctx.startSession({ key: 'ch1:b0', mode: 'study', seq: true, title: '블록', ids: ten });
chk('다 푼 블록 → 1번부터',      ctx.session.idx, 0);
chk('다 푼 블록 → 잠긴 문항 없음', Object.keys(ctx.session.revealed).length, 0);
ctx.session.ans[ten[0]] = 1; ctx.session.revealed[ten[0]] = true;       /* 한 문항 풀고 나갔다 */
ctx.startSession({ key: 'ch1:b0', mode: 'study', seq: true, title: '블록', ids: ten });
chk('다시 푸는 중 나갔다 오기 → 2번', ctx.session.idx + 1, 2);
chk('나머지는 여전히 비어 있음',  Object.keys(ctx.session.revealed).length, 1);
ctx.resumeSession('core/ch1:b0');
chk('대시보드로 이어도 같음',     [ctx.session.idx + 1, Object.keys(ctx.session.revealed).length], [2, 1]);
/* [처음부터 다시] */
ctx.startSession({ key: 'ch1:b25', mode: 'study', seq: true, fresh: true, title: '블록', ids });
chk('[처음부터 다시] → 빈 답',    [ctx.session.idx, Object.keys(ctx.session.ans).length], [0, 0]);

/* ── 오답·복습처럼 문항이 달라지는 풀이 ── */
ctx.S.sessions['core/due'] = { key: 'core/due', mode: 'study', ids: ['a', 'b', 'c'], idx: 0, ans: {}, revealed: {}, submitted: false };
ctx.startSession({ key: 'due', mode: 'study', live: true, title: '복습', ids: ['a', 'b', 'c', 'd', 'e'] });
chk('문항이 바뀌었으면 새 목록으로', ctx.session.ids.length, 5);
ctx.session.ans.a = 0; ctx.session.revealed.a = true;
ctx.startSession({ key: 'due', mode: 'study', live: true, title: '복습', ids: ['e', 'd', 'c', 'b', 'a'] });
chk('문항이 그대로면 이어서',     ctx.session.idx + 1, 2);

console.log(bad ? '\n실패 ' + bad + '건' : '\n전부 통과');
process.exit(bad ? 1 : 0);
