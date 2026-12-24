/* 모의고사 판정·이력 정리, 복습 대상, 섞기를 index.html 의 원문으로 확인한다. */
const fs = require('fs'), vm = require('vm');
const src = fs.readFileSync('index.html', 'utf8');
function grab(name) {
  const m = src.match(new RegExp('function ' + name + '\\([^)]*\\)\\{(?:[^\\n]*\\}\\n|[\\s\\S]*?\\n\\})'));
  if (!m) { console.error('추출 실패: ' + name); process.exit(1); }
  return m[0];
}
let bad = 0;
const chk = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) bad++;
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + ' → ' + JSON.stringify(got) + (ok ? '' : ' / 기대 ' + JSON.stringify(want)));
};
const Q = {}; for (let i = 0; i < 80; i++) Q['q' + i] = { id: 'q' + i, ch: 1 + i % 6, a: 0 };
const c = {
  Date, Math, PER_Q: 0.8, TOTAL_SCORE: 60, CHLIST: [1, 2, 3, 4, 5, 6].map(id => ({ id })), QMAP: Q, DAP: { id: 'x', sets: [] },
  S: { settings: { target: 52 }, exams: [], stats: {} }, session: null, record: () => {}, save: () => {}, go: () => {}, endSession: () => {},
};
vm.createContext(c);
vm.runInContext(src.match(/function ansList[\s\S]*?\nfunction numText[^\n]*\n/)[0], c);
['examMax', 'examTarget', 'examFails', 'examPass', 'examIds', 'missedIds', 'dueIds', 'shuffle', 'submitExam'].forEach(n => vm.runInContext(grab(n), c));

/* 40문항 묶음(6과목 없음) — 32점 만점 */
const by = {}; for (let i = 1; i <= 5; i++) by[i] = { count: 8, correct: 7 }; by[6] = { count: 0, correct: 0 };
const e40 = { count: 40, correct: 35, score: 28, byCh: by };
chk('40문항 만점·목표', [c.examMax(e40), c.examTarget(e40)], [32, 27.7]);
chk('안 나온 과목은 과락이 아님', c.examFails(e40).length, 0);
chk('비율로 합격권', c.examPass(e40), true);
const e75 = { count: 75, correct: 65, score: 52, byCh: { 1: { count: 10, correct: 3 } } };
chk('75문항은 그대로 60·52', [c.examMax(e75), c.examTarget(e75)], [60, 52]);
chk('40% 미만은 과락', c.examPass(e75), false);
chk('과락은 반올림하지 않은 값으로', c.examFails({ byCh: { 1: { count: 1000, correct: 396 } } }).length, 1);

chk('못 맞힌 문항에 미응답도 들어감', c.missedIds({ ids: ['q0', 'q1', 'q2'], answers: { q0: 0, q1: 3 } }), ['q1', 'q2']);

/* 합친 뒤 최신순으로 놓인 60회 뒤에 새 응시 */
c.S.exams = Array.from({ length: 60 }, (_, i) => ({ id: 'E' + (60 - i), ts: (60 - i) * 1000 }));
c.session = { ids: ['q0'], ans: { q0: 0 }, start: Date.now(), title: 't' };
c.submitExam();
chk('60회를 넘기면 가장 오래된 것부터', [c.S.exams.length, c.S.exams.some(e => e.id === 'E1'), c.S.exams.some(e => e.id === 'E60')], [60, false, true]);

const now = Date.now();
c.S.stats = { q1: { box: 6, due: now - 1 }, q2: { box: 6, due: now + 1e6 }, q3: { box: 0, due: now - 2 } };
chk('35일 단계도 기한이 되면 복습', c.dueIds(), ['q3', 'q1']);

const base = Array.from({ length: 160 }, (_, i) => i);
const runs = Array.from({ length: 6 }, () => c.shuffle(base).slice(0, 10).join());
chk('연달아 섞어도 서로 다름', new Set(runs).size, 6);
chk('씨앗을 주면 같은 순서', c.shuffle(base, 7).join() === c.shuffle(base, 7).join(), true);

console.log(bad ? '\n실패 ' + bad + '건' : '\n전부 통과');
process.exit(bad ? 1 : 0);
