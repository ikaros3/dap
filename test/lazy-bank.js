/* 묶음을 나중에 읽는 로더 — 큰 묶음(later)은 자리만 두고 시작하고, 부르면 채운다.
   파일 하나라도 못 읽은 묶음은 통째로 비워 둔다(문항이 모자라면 모의고사 세트가 달라진다).
   index.html 의 앞쪽 script(로더)를 실제 data/ 로 돌린다. */
const fs = require('fs'), vm = require('vm');
const html = fs.readFileSync('index.html', 'utf8');
const loader = [...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)][0][1];
let bad = 0;
const chk = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) bad++;
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + ' → ' + JSON.stringify(got) + (ok ? '' : ' / 기대 ' + JSON.stringify(want)));
};
const texts = {};
const read = f => texts[f] || (texts[f] = fs.readFileSync(f, 'utf8'));

/* 브라우저처럼: 한꺼번에 넣은 script 가 넣은 순서대로, 나중에 실행된다. currentScript 도 채운다 */
async function boot(saved, missing) {
  const el = () => ({ style: { setProperty(){} }, classList: { add(){} }, setAttribute(){}, textContent: '' });
  const queue = [], state = { booted: 0, asked: [], error: '' };
  const document = {
    readyState: 'complete', documentElement: el(), currentScript: null, addEventListener(){},
    getElementById: id => (id === 'bootErr' ? { style: {}, set textContent(v){ state.error = v; } } : el()),
    createElement: () => ({}),
    head: { appendChild: n => { if (n.src) queue.push(n); } },
  };
  const window = { addEventListener(){}, DAP_APP_BOOT(){ state.booted++; } };
  const ctx = { console, window, document, setTimeout: () => 0,
    localStorage: { getItem: () => saved ? JSON.stringify({ settings: { bank: saved } }) : null } };
  Object.defineProperty(ctx, 'DAP_BANK', { get: () => window.DAP_BANK });
  vm.createContext(ctx);
  vm.runInContext(loader, ctx);
  const drain = () => {
    while (queue.length) {
      const n = queue.shift(); state.asked.push(n.src);
      if (state.missing.some(m => n.src.includes(m))) { n.onerror(); continue; }
      document.currentScript = n;
      vm.runInContext(read(n.src), ctx, { filename: n.src });
      document.currentScript = null;
      n.onload();
    }
  };
  state.missing = missing || [];
  drain();
  state.window = window; state.drain = drain;
  state.bank = id => (window.DAP_BANKS || []).find(b => b.id === id);
  return state;
}
(async () => {
  const a = await boot();
  chk('시작함', a.booted, 1);
  chk('2013 실전문제는 처음에 읽지 않음', a.asked.some(s => s.includes('dap2013')), false);
  chk('자리만 둠', [a.bank('dap2013').pending, a.bank('dap2013').questions.length], [true, 0]);
  chk('기본 묶음이 첫째', a.window.DAP.id, 'core');
  const n = { core: a.bank('core').questions.length, v2: a.bank('v2').questions.length, practice: a.bank('practice').questions.length };
  chk('다른 묶음의 문항이 섞이지 않음', a.bank('v2').questions.some(q => a.bank('core').questions.some(p => p.id === q.id)), false);
  let got = 0, twice = 0;
  a.window.DAP_LOAD_BANK('dap2013', b => { got = b.questions.length; }, () => { got = -1; });
  a.window.DAP_LOAD_BANK('dap2013', () => { twice++; });
  a.drain();
  chk('부르면 채움', got > 300, true);
  chk('함께 부른 쪽도 받음 · 파일은 한 번만', [twice, a.asked.filter(s => s.includes('dap2013')).length], [1, 1]);

  const b = await boot('dap2013');
  chk('지난번에 쓰던 묶음이면 처음부터 읽음', [!!b.bank('dap2013').pending, b.bank('dap2013').questions.length], [false, got]);

  const c = await boot('', ['4.데이터모델링.v2']);
  chk('한 파일이 빠진 묶음은 통째로 비움', [c.booted, c.bank('v2').pending, c.bank('core').questions.length], [1, true, n.core]);
  let no = 0, v2 = 0;
  c.window.DAP_LOAD_BANK('v2', () => {}, () => { no++; }); c.drain();
  chk('여전히 없으면 실패를 알림', no, 1);
  c.missing = [];
  c.window.DAP_LOAD_BANK('v2', x => { v2 = x.questions.length; }); c.drain();
  chk('다시 부르면 채움 · 중복 없음', v2, n.v2);

  const d = await boot('', ['1.전사아키텍처이해.core']);
  chk('기본 묶음이 빠지면 시작하지 않고 알림', [d.booted, /1\.전사아키텍처이해\.core/.test(d.error)], [0, true]);
  console.log(bad ? '\n실패 ' + bad + '건' : '\n전부 통과');
  process.exit(bad ? 1 : 0);
})();
