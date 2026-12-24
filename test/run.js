/* 전체 점검을 한 번에 돌린다.   node test/run.js
   각 스크립트는 index.html / data 를 저장소 루트 기준으로 읽으므로 여기서 루트로 옮긴다. */
const { execFile } = require('child_process');
const path = require('path'), fs = require('fs');

const ROOT = path.resolve(__dirname, '..');
process.chdir(ROOT);

const SUITES = [
  ['구문 검사',                'test/syntax.js'],
  ['문제은행 빌드',            'test/bank-build.js'],
  ['로더 단독 실행',            'test/loader-scope.js'],
  ['묶음 나중에 읽기',         'test/lazy-bank.js'],
  ['오프라인',                 'test/offline.js'],
  ['문항 팩 형식',             'test/pack-format.js'],
  ['세션 이어풀기',            'test/session-resume.js'],
  ['두 탭·저장',               'test/store-tabs.js'],
  ['판정·이력·섞기',           'test/exam-rules.js'],
  ['문항 지도',                'test/quiz-map.js'],
  ['답이 기록되는 문항',       'test/quiz-answer-target.js'],
  ['정답 정정 재채점',         'test/regrade.js'],
  ['전체 초기화',              'test/wipe.js'],
  ['초기화 전파(epoch)',       'test/epoch.js'],
  ['두 기기 동기화',           'test/sync-two-devices.js'],
  ['덮어쓰기 감지·복구',       'test/sync-overwrite.js'],
  ['올리는 중 변경',           'test/sync-upload-window.js'],
  ['받아오는 중 변경',         'test/sync-read-window.js'],
  ['내용정리',                 'test/notes.js'],
  ['내용정리 변환·원고 범위',  'test/notes-core.js'],
  ['형광펜',                   'test/highlight.js'],
  ['실기',                     'test/dm.js'],
  ['동영상 강의',              'test/video.js'],
  ['강의 슬라이드',            'test/slides.js'],
];

/* 묶음끼리 서로 기대지 않으므로 몇 개씩 함께 돌린다. 결과는 위 순서대로 찍는다 */
const LANES = Math.max(2, Math.min(6, require('os').cpus().length - 2));
const run = file => new Promise(done => {
  execFile(process.execPath, [file], { encoding: 'utf8', maxBuffer: 64e6 }, (e, out, err) => done({ ok: !e, out: out + (e ? err : '') }));
});
(async () => {
const failed = [], res = [];
let at = 0;
await Promise.all(Array.from({ length: LANES }, async () => {
  while (at < SUITES.length) {
    const i = at++, file = SUITES[i][1];
    res[i] = fs.existsSync(path.join(ROOT, file)) ? await run(file) : null;
  }
}));
SUITES.forEach(([name, file], i) => {
  if (!res[i]) { console.log('SKIP  ' + name + '  (' + file + ' 없음)'); return; }
  const { ok, out } = res[i];
  if (!ok) failed.push(name);
  const last = out.trim().split('\n').filter(Boolean).pop() || '';
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name.padEnd(22) + last.trim());
  if (!ok) console.log(out.split('\n').filter(l => /FAIL|Error|추출/.test(l)).map(l => '        ' + l).join('\n'));
});

console.log(failed.length ? '\n실패한 묶음 : ' + failed.join(', ') : '\n전부 통과');
process.exit(failed.length ? 1 : 0);
})();
