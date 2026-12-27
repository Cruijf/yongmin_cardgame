# 짭국지 카드전 (yongmin_cardgame)
삼국지 궨트식 카드 대결. 기획: 프로젝트 파일 `짭국지_카드전_기획가이드.md`.
- `src/engine.js` 규칙 엔진(순수 JS, UI 없음) · `test/` 단위 테스트(`npm test`)
- `tools/build_cards.mjs` 짭국지 데이터 → `data/cards.json`(161장), `data/bonds.json`(26 결속)
- 전선 모드: `newGame({ lanes: true })` 3전선·전선당 4장·병종 상성(창>기병>궁·연노>검·극>창)·후위 보호, `tools/sim_lanes.mjs`로 승률 확인
- 진형 모드(플레이 샘플 기본): `newGame({ grid: true })` 3x3 칸(전·중·후열 × 3칸). 진형 14종은 칸마다 병종이 정해져 있고(`FORMATIONS`의 `shape`: i 보병·c 기병·a 궁노), 완성하면 결속되어 그 카드 합계에 배율(`TUNE.bond`: 3칸 ×1.2, 4칸 ×1.4, 5칸 ×1.6, 8칸 ×2)이 붙음. 한 번에 하나만 적용(`formationsOf`·`syncBonds`·`bondScore`), 상성에 막히거나 카드가 쓰러지면 깨지고 그 라운드에는 복구 불가. 같은 줄 앞 유닛이 뒤 유닛을 보호
- 차례마다 배치·발동·지도자·패스 중 하나. 할 수 있는 일이 없고 상대가 패스하지 않았으면 `{type:'wait'}`(차례만 넘김)도 가능, 둘이 잇따라 넘겨도 할 일이 없으면 라운드 종료. 발동(`{type:'skill', uid, target}`, `skillState`)은 배치한 다음 내 차례부터 라운드마다 한 번, S·A급만
- `tools/render_cards.mjs` 짭국지 장수 스프라이트(Scale2x)로 카드 이미지 생성 → `assets/cards/<id>.png`(330x462), `_sheet.png`
- `ui/play.src.html` + `tools/build_play.mjs` → `dist/play.html` 플레이 샘플(엔진·AI·카드 이미지 인라인 단일 HTML)

## 재미 강화(12/17)
- 성장·눈덩이·대기만성·불사 카드, 정찰·파기·교체(상대 손패 간섭) 키워드: `data/cards.json` kw, 규칙은 `src/engine.js`.
- 판 사이 보상(`newGame({reward:true, pool})`): 라운드 후 3장 중 1장 영입. 진형 상성은 형마다 하나만 이김: 방진→장사진→어린진→원진→안행진→방진(`matchupsOf`, `FBEATS`).
- 날씨는 낸 사람 유닛에 영향 없이 상대 줄만. 승률 시뮬: `GRID=1 REWARD=1 node tools/sim.mjs 25` (FE=선공 보정 확률, FM=0 상성 끔).

## 웹에서 플레이(GitHub Pages)
- `npm run pages`로 단일 HTML(`index.html`, `docs/index.html`)을 갱신해 커밋하면 https://cruijf.github.io/yongmin_cardgame/ 에 반영돼요.
- Pages 설정(Settings → Pages): Branch `main`, 폴더 `/ (root)` 또는 `/docs` 중 하나.

## 연승 모드 런(12/22)
- PC 가로 화면(12/23): `ui/run/wide.js`·`wide.css`(출정 `runNewW`, 정벌 지도 `runMapW`, 아래 지휘대 `runHudW`). 폭 821px 이상 가로에서만 쓰고 세로 화면은 `run.js` 그대로. 투항한 적장·보스 용병(`isAlien`)은 어떤 시너지도 주고받지 않음, 창병의 기병 대응 보너스는 카드에 '기병 상대 +N'으로 표시
- 빌드 요소(12/23): 놓친 인재(`R.lost`, 영입 때 남긴 가장 강한 1명이 그 막 보스의 용병, `runFoeDeck`) · 적장 투항(정예전 영입의 `foe`, 카드에 `alien:true`라 포로 규칙 적용) · 막별 전공(`RUN_FEATS` 판정, `R.feats`, 2개 달성 시 다음 갈림길 `two`). 수치는 `data/run.json`의 `lostMax`·`feats`
- `src/run.js` 규칙(할 일 종류 `RUN_STEPS`: 전투·상대 고르기·나라 고르기·영입·갈림길, 시설은 `RUN_SITES`, 새 요소는 여기에 추가) · `data/run.json` 수치·진행 순서·초기 덱·보상 · `ui/run/` 화면(할 일마다 `RUNVIEW` 하나) · 저장 `jjg_run`(보관함 `jjg_save`와 분리, 내 차례마다 전투도 저장, 깨진 저장은 복구) · `tools/run_sim.mjs` 승률 점검 · `test/run.test.mjs`

## 소리(12/25)
- 배경음 `assets/bgm/*.mp3`: 악보 `tools/bgm/score.js`, 연주기 `tools/bgm/synth.js`. 고친 뒤 `node tools/bgm/render.mjs [곡,…]`(playwright·ffmpeg 필요)과 `npm run pages`. 재생은 `ui/sound/bgm.js`(`BGM.scene`): 로비·연승·나라별 전투 4곡·보스·승리·패배. 마지막 라운드는 같은 곡을 온음 높고 빠르게
- 효과음 `ui/sound/sfx.js`: `SFX.play('이름')`, Web Audio 합성. 자기 소리가 없는 버튼은 자동으로 기본 누름 소리. 음량 저장 `jjg_vol`, 전체 끄기 `jjg_mute`

## 손맛(12/26)
- `ui/fx/feel.js`(FEEL)·`feel.css`: 카드 끌어서 던지기, 내리꽂힘, 진형 점수 쌓기, 점수 굴리기. 움직이는 동안만 WebGL 캔버스(#feel)에 그림. 소리는 `sfx.js`의 smack·point·rise·multi·roll·sum·turnover
- 세기: 오른쪽 위 환경 설정의 '손맛'(끔·약·중·강, 기본 중), localStorage `jjg_feel`(0~3). 끔이거나 WebGL2가 없으면 예전 연출
- 연습 전투: `ui/tut/tut.js`(TUT)·`tut.css`, 내용 `data/tutorial.json`, 규칙 `src/tutorial.js`. 저장이 없으면 켜자마자 시작(그다음 초기팩), 게임 방법에서 다시. 마치거나 건너뛰면 localStorage `jjg_tut`
- 처음 만난 순간의 한 줄 안내: 문구 `data/tips.json`, 조건 `src/tips.js`(`tipSnap`·`nextTip`), 테스트 `test/tips.test.mjs`.
- S급 등장: `ui/fx/hero.js`(`heroShow`)·`hero.css`. 고유 스킬 묶음(`HGRP`)마다 다른 장면 다섯 종류. 장수팩과 장수 조합에서 사용. 새 S급 장수는 `HGRP`에 스킬 키를 추가

## 오프라인 실행(12/26)
- `sw.js`(저장·새 버전 확인)·`manifest.webmanifest`·`assets/icon`(`tools/app_icon.py`)·`ui/pwa/offline.js`(OFF: 환경 설정의 기록 옮기기, 새 버전 알림, 홈 화면 앱 첫 실행).
- 켤 때마다 `version.json`을 확인해 버전이 다르면 새 본체를 받음. `npm run pages`가 함께 만들므로 `index.html`과 **반드시 같이 커밋**(`test/offline.test.mjs`가 확인).
- 게임이 새 파일을 인터넷에서 불러오게 되면 `sw.js`에도 저장하도록 추가할 것
