/*!
 * DAP 문제은행 매니페스트
 * encoding: UTF-8 (BOM 없음)
 *
 * 문제은행을 나중에 추가하려면
 *   1) data/ 폴더에 새 팩 파일을 만든다.  예) data/4.데이터모델링.extra1.js
 *   2) 파일 안에서 DAP_BANK.add({ chapter:4, pack:"extra1", questions:[...] }) 를 호출한다.
 *   3) 아래 files 배열에 파일명을 추가한다.
 *   4) index.html 을 새로고침하면 해당 과목 문항 수가 자동으로 늘어난다.
 *
 * 주의
 *   - 문항 id 는 전체 은행에서 유일해야 한다. 중복되면 나중에 읽힌 문항이 무시된다.
 *     새 팩은 접두사를 다르게 두는 것을 권장한다. 예) "C4X-001"
 *   - 모든 파일은 UTF-8(BOM 없음)로 저장한다. 그래야 한글이 깨지지 않는다.
 */
window.DAP_MANIFEST = {
  /* 시험 배점 규칙 — 모의고사 1세트(75문항 / 60점) 구성 */
  exam: { perQuestion: 0.8, totalQuestions: 75, totalScore: 60 },

  /* 과목 정의.
       perSet    = 모의고사 1세트에 출제되는 문항 수, score = 그 배점
       blockSize = 학습용 [문항 블록] 하나의 문항 수. 시험 출제 단위(perSet)의
                   정수배로 둔다. 과목 4는 출제 단위가 25라 블록도 25다.
                   생략하면 perSet 의 2배를 쓴다. */
  chapters: [
    { id: 1, name: "전사아키텍처 이해",      perSet: 10, score: 8.0,  blockSize: 20 },
    { id: 2, name: "데이터 요건 분석",        perSet: 10, score: 8.0,  blockSize: 20 },
    { id: 3, name: "데이터 표준화",           perSet: 10, score: 8.0,  blockSize: 20 },
    { id: 4, name: "데이터 모델링",           perSet: 25, score: 20.0, blockSize: 25 },
    { id: 5, name: "데이터베이스 설계와 이용", perSet: 10, score: 8.0,  blockSize: 20 },
    { id: 6, name: "데이터 품질 관리 이해",    perSet: 10, score: 8.0,  blockSize: 20 }
  ],

  /* 문제은행 묶음. 학습·모의고사는 묶음 단위로 따로 진행된다.
     풀이 기록은 문항 id 기준이라 묶음을 바꿔도 유지된다. */
  collections: [
    { id: "core",     name: "기본 문제은행",
      note: "교재·강의자료·요약 자료를 근거로 직접 만든 문항" },
    { id: "practice", name: "연습문제·모의고사",
      note: "외부 공개 연습문제" },
    { id: "dap2013",  name: "DAP 자격검정 실전문제(2013 Edition)",
      note: "실전문제집 원문과 모범답안 그대로 — 그림·표 포함" },
    { id: "v2",       name: "기본 문제은행 ver 2 (출제유형 적용)",
      note: "기본 문제은행을 실제 출제 유형에 맞춰 새로 쓴 문항 — 지엽적인 문항은 뺐다" }
  ],

  /* 읽어들일 팩 파일 목록 (data/ 기준, 나열 순서대로 로딩)
       collection : 어느 묶음에 속하는지 (기본값 "core")
       optional   : true 면 파일이 없어도 건너뛴다 (로컬 전용 팩)
       later      : true 면 첫 화면을 띄운 뒤에 읽는다. 지난번에 쓰던 묶음이면 처음부터 읽는다.
                    묶음 하나의 파일은 모두 같게 둔다 */
  files: [
    { file: "1.전사아키텍처이해.core.js",      collection: "core" },
    { file: "1.전사아키텍처이해.extra.js",     collection: "core" },
    { file: "1.전사아키텍처이해.extra2.js",    collection: "core" },
    { file: "2.데이터요건분석.core.js",        collection: "core" },
    { file: "2.데이터요건분석.extra.js",       collection: "core" },
    { file: "2.데이터요건분석.extra2.js",      collection: "core" },
    { file: "3.데이터표준화.core.js",          collection: "core" },
    { file: "3.데이터표준화.extra.js",         collection: "core" },
    { file: "3.데이터표준화.extra2.js",        collection: "core" },
    { file: "4.데이터모델링.core.js",          collection: "core" },
    { file: "4.데이터모델링.extra.js",         collection: "core" },
    { file: "4.데이터모델링.extra2.js",        collection: "core" },
    { file: "5.데이터베이스설계와이용.core.js", collection: "core" },
    { file: "5.데이터베이스설계와이용.extra.js", collection: "core" },
    { file: "5.데이터베이스설계와이용.extra2.js", collection: "core" },
    { file: "6.데이터품질관리이해.core.js",     collection: "core" },
    { file: "6.데이터품질관리이해.extra.js",    collection: "core" },
    { file: "6.데이터품질관리이해.extra2.js",   collection: "core" },

    { file: "practice.e1.js",  collection: "practice" },                    /* 평문 — 암호 없이 바로 */

    { file: "dap2013.js",      collection: "dap2013", later: true },      /* 그림까지 들어 있어 크다 — 첫 화면을 띄운 뒤에 읽는다 */

    { file: "1.전사아키텍처이해.v2.js", collection: "v2" },
    { file: "2.데이터요건분석.v2.js", collection: "v2" },
    { file: "3.데이터표준화.v2.js", collection: "v2" },
    { file: "4.데이터모델링.v2.js", collection: "v2" },
    { file: "5.데이터베이스설계와이용.v2.js", collection: "v2" },
    { file: "6.데이터품질관리이해.v2.js", collection: "v2" }
  ],

  /* 내용정리 — 과목별 이론 정리. 그 과목을 처음 열 때 불러온다(시작 속도와 무관).
     두 판이 있다. ed 가 없으면 2020 판이다.
       2020 : 요약본(I.~VI. hwpx). 원고 tools/notes-src/chN.md → node tools/notes-build.js N --write
       2013 : 준전문가 가이드(교재) 본문을 개조식으로. 원고 tools/notes-src/2013/chN.md
              → node tools/notes-build.js N --ed 2013 --write  (가이드에는 과목 I~IV 만 있다)
     여기 없는 과목은 그 판의 화면에 「준비 중」/「가이드에 없음」으로 나온다. */
  notes: [
    { ch: 1, file: "notes/1.전사아키텍처이해.js" },
    { ch: 2, file: "notes/2.데이터요건분석.js" },
    { ch: 3, file: "notes/3.데이터표준화.js" },
    { ch: 4, file: "notes/4.데이터모델링.js" },
    { ch: 5, file: "notes/5.데이터베이스설계와이용.js" },
    { ch: 6, file: "notes/6.데이터품질관리이해.js" },

    { ed: "2013", ch: 1, file: "notes/2013/1.전사아키텍처이해.js" },
    { ed: "2013", ch: 2, file: "notes/2013/2.데이터요건분석.js" },
    { ed: "2013", ch: 3, file: "notes/2013/3.데이터표준화.js" },
    { ed: "2013", ch: 4, file: "notes/2013/4.데이터모델링.js" },
    { ed: "2013", ch: 5, file: "notes/2013/5.데이터베이스설계와이용.js" },
    { ed: "2013", ch: 6, file: "notes/2013/6.데이터품질관리이해.js" }
  ],

  /* Data Modeling(실기) — 요구 사항 지문과 모범 답안 ERD 30문제. 「실기」 화면을 처음 열 때 불러온다.
     data_source/Data Modeling(실기)/Modeling 실습문제.hwpx → node tools/dm-build.js --write */
  dm: "dm/dm.js",
  /* 실기 작성 문제 예시 답안 — 원문에 정의서 답안이 없는 특급 4-1 ~ 4-12 를 ERD 로 만든 것. dm.js 다음에 읽는다. 손으로 고친다 */
  dmEx: "dm/dm-ex.js",

  /* 동영상 강의 — 과목별 강의 영상 목록(구글 드라이브 파일 id). 「동영상 강의」 화면을 처음 열 때 불러온다.
     영상 자체는 드라이브에 두고 미리보기 플레이어로 재생한다. 손으로 고친다 */
  video: "video/video.js",

  /* 강의 슬라이드 — 과목별 강의자료 PDF 목록(구글 드라이브 파일 id). 기본 이론 > 슬라이드 화면을 처음 열 때 불러온다.
     PDF 자체는 드라이브에 두고 미리보기로 연다. 손으로 고친다 */
  slides: "slides/slides.js"
};
