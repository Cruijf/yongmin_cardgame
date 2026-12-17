# 짭국지 카드전 (yongmin_cardgame)
삼국지 궨트식 카드 대결. 기획: 프로젝트 파일 `짭국지_카드전_기획가이드.md`.
- `src/engine.js` 규칙 엔진(순수 JS, UI 없음) · `test/` 단위 테스트(`npm test`)
- `tools/build_cards.mjs` 짭국지 데이터 → `data/cards.json`(161장), `data/bonds.json`(26 결속)
- `tools/render_cards.mjs` 카드 전용 도트 초상화(`tools/portrait.js`)로 카드 이미지 생성 → `assets/cards/<id>.png`(330x462), `_sheet.png`
- 단일 HTML 빌드는 UI 단계에서 추가 예정
