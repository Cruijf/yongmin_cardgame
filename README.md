# 짭국지 카드전 (yongmin_cardgame)
삼국지 궨트식 카드 대결. 기획: 프로젝트 파일 `짭국지_카드전_기획가이드.md`.
- `src/engine.js` 규칙 엔진(순수 JS, UI 없음) · `test/` 단위 테스트(`npm test`)
- `tools/build_cards.mjs` 짭국지 데이터 → `data/cards.json`(161장), `data/bonds.json`(26 결속)
- 전선 모드: `newGame({ lanes: true })` 3전선·전선당 4장·병종 상성(창>기병>궁·연노>검·극>창)·후위 보호, `tools/sim_lanes.mjs`로 승률 확인
- 진형 모드(플레이 샘플 기본): `newGame({ grid: true })` 3x3 칸(전·중·후열 × 3칸), 방진·안행진·장사진·어린진·원진·봉시진·언월진·팔문금쇄진 + 진영 고유 진형(군단진·팔진도·강동진·함진영). 조건을 채우면 자동 시너지(한 번에 하나만 적용, `formationsOf`), 같은 줄 앞 유닛이 뒤 유닛을 보호
- `tools/render_cards.mjs` 짭국지 장수 스프라이트(Scale2x)로 카드 이미지 생성 → `assets/cards/<id>.png`(330x462), `_sheet.png`
- `ui/play.src.html` + `tools/build_play.mjs` → `dist/play.html` 플레이 샘플(엔진·AI·카드 이미지 인라인 단일 HTML)

## 재미 강화(12/17)
- 성장·눈덩이·대기만성·불사 카드, 정찰·파기·교체(상대 손패 간섭) 키워드: `data/cards.json` kw, 규칙은 `src/engine.js`.
- 판 사이 보상(`newGame({reward:true, pool})`): 라운드 후 3장 중 1장 영입. 진형 상성: `matchupsOf`, `FBEATS`.
- 날씨는 낸 사람 유닛에 영향 없이 상대 줄만. 승률 시뮬: `GRID=1 REWARD=1 node tools/sim.mjs 25` (FE=선공 보정 확률, FM=0 상성 끔).

## 웹에서 플레이(GitHub Pages)
- `npm run pages`로 단일 HTML(`index.html`, `docs/index.html`)을 갱신해 커밋하면 https://cruijf.github.io/yongmin_cardgame/ 에 반영돼요.
- Pages 설정(Settings → Pages): Branch `main`, 폴더 `/ (root)` 또는 `/docs` 중 하나.

## 연승 모드 런(12/22)
- `src/run.js` 규칙(할 일 종류 `RUN_STEPS`: 전투·영입, 새 요소는 여기에 추가) · `data/run.json` 수치·진행 순서·초기 덱·보상 · `ui/run/` 화면(할 일마다 `RUNVIEW` 하나) · 저장 `jjg_run`(보관함 `jjg_save`와 분리, 내 차례마다 전투도 저장, 깨진 저장은 복구) · `tools/run_sim.mjs` 승률 점검 · `test/run.test.mjs`
