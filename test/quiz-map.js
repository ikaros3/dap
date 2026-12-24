/* 문항 지도 — 지금 푸는 단위만 보여 주는가. 과목 전체는 블록씩, 오답·복습은 20문항씩, 모의고사는 전체.
   index.html 의 segsOf / qNo 원문을 그대로 쓴다. */
const fs = require('fs'), vm = require('vm');
const src = fs.readFileSync('index.html', 'utf8');
const ctx = { QMAP: {}, blockSize: ch => (ch === 4 ? 25 : 20) };
vm.createContext(ctx);
[/function rawKey\(k\)\{.*\n/, /function segsOf\(s\)\{[\s\S]*?\n\}/, /function qNo\(s, i\)\{[\s\S]*?\n\}/].forEach(re => {
  const m = src.match(re);
  if (!m) { console.error('추출 실패: ' + re); process.exit(1); }
  vm.runInContext(m[0], ctx);
});
let bad = 0;
const chk = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) bad++;
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + ' → ' + JSON.stringify(got) + (ok ? '' : ' / 기대 ' + JSON.stringify(want)));
};
const S = (key, n, mode, off) => {
  const ids = Array.from({ length: n }, (_, i) => key + i);
  ids.forEach((id, i) => { ctx.QMAP[id] = { no: (off || 0) + i + 1 }; });
  return { key: 'core/' + key, ids, mode: mode || 'study' };
};
const seg = s => ctx.segsOf(s).map(g => [g.name, g.from, g.to]);
const b = S('ch5:b40', 20, 'study', 40);
chk('블록 하나', seg(b), [['블록 3', 0, 20]]);
chk('블록의 번호는 과목 안 번호', [ctx.qNo(b, 0), ctx.qNo(b, 19)], [41, 60]);
chk('4과목 블록은 25문항', seg(S('ch4:b25', 25, 'study', 25)), [['블록 2', 0, 25]]);
const all = ctx.segsOf(S('ch4:all', 400));
chk('과목 전체는 블록씩', [all.length, all[0].to - all[0].from, all[15].name], [16, 25, '블록 16']);
chk('끝 블록은 남은 만큼', seg(S('ch1:all', 45))[2], ['블록 3', 40, 45]);
chk('모의고사는 75문항 한 장', seg(S('set0', 75, 'exam')), [['전체 문항', 0, 75]]);
chk('오답 25문항 이하는 한 장', seg(S('wrong:1', 23)), [['이번 문항', 0, 23]]);
chk('오답이 많으면 20문항씩', seg(S('wrong:0', 47)).map(x => x[2] - x[1]), [20, 20, 7]);
chk('오답 풀이의 번호는 순서', ctx.qNo(S('due', 30, 'study', 100), 4), 5);
process.exit(bad ? 1 : 0);
