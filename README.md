# 짭국지 카드전 (yongmin_cardgame)
삼국지 궨트식 카드 대결. 기획: 프로젝트 파일 `짭국지_카드전_기획가이드.md`.
- `src/engine.js` 규칙 엔진(순수 JS, UI 없음) · `test/` 단위 테스트(`npm test`)
- `tools/build_cards.mjs` 짭국지 데이터 → `data/cards.json`(161장), `data/bonds.json`(26 결속)
- 전선 모드: `newGame({ lanes: true })` 3전선·전선당 4장·병종 상성(창>기병>궁·연노>검·극>창)·후위 보호, `tools/sim_lanes.mjs`로 승률 확인
- 진형 모드(플레이 샘플 기본): `newGame({ grid: true })` 3x3 칸(전·중·후열 × 3칸), 방진·학익진·장사진·어린진·원진 + 진영 고유 진형(군단진·팔진도·강동진·함진영). 조건을 채우면 자동 시너지, 같은 줄 앞 유닛이 뒤 유닛을 보호
- `tools/render_cards.mjs` 짭국지 장수 스프라이트(Scale2x)로 카드 이미지 생성 → `assets/cards/<id>.png`(330x462), `_sheet.png`
- `ui/play.src.html` + `tools/build_play.mjs` → `dist/play.html` 플레이 샘플(엔진·AI·카드 이미지 인라인 단일 HTML)
