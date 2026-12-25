# 우마이지심 (레이스 시뮬레이터)

우마무스메 프리티 더비 한국 서버의 레이스를 브라우저에서 계산해 보는 **비공식 팬 프로그램**입니다. 무료이고 광고나 결제가 없습니다.
Cygames, 카카오게임즈와 관계가 없습니다.

웹에서 바로 쓰기: https://umaeasysim.github.io/

출주 설정, 코스·각질 분석, 마신표, 캐릭터 랭킹, 인자 설계, 덱 짜기, 더미 제작, 스킬 도감, 레이스 보기가 있습니다.
계산과 캡처 읽기는 모두 브라우저 안에서 하며, 입력한 내용과 캡처를 서버로 보내지 않습니다.

## 이 저장소에 있는 것과 없는 것

화면과 빌드 **코드만** 있습니다. 이 저장소만 받아서는 바로 실행되지 않습니다.

| 없는 것 | 이유와 준비하는 법 |
|---|---|
| 게임 자료와 그림 (`sim_data.json`) | 권리가 원래 권리자에게 있어 넣지 않았습니다. 아래 형식으로 직접 만듭니다 |
| `web/screens/**/*_data.js` | 게임 자료에서 정리한 표입니다. 아래 표를 보고 직접 만듭니다 |
| 레이스 엔진 (WASM) | 소스를 공개하지 않습니다. `ENGINE_IO.md` 의 입출력을 지키는 엔진이면 바꿔 끼울 수 있습니다 |
| 글자 읽기 모델 (`web/capture/assets/`) | PP-OCRv5 검출·한국어 인식 모델(ONNX)과 onnxruntime-web 1.31.1 을 받아 넣습니다. 파일 이름은 `web/capture/build_assets.js` 에 있습니다 |

## 빌드

Node.js 가 필요합니다. 따로 설치할 패키지는 없습니다.

1. `sim_data.json` 을 만듭니다.
2. 아래 `*_data.js` 를 만듭니다.
3. 캡처 읽기를 쓰려면 모델을 넣고 `node web/capture/build_assets.js` 로 `capture_ocr.js` 를 만듭니다.
4. 빌드합니다.
   - `node web/build.js sim_data.json` : `race_simulator.html` 과 `db/`. 같은 폴더에 두고 더블클릭으로 엽니다. 파이썬도 필요합니다.
   - `node web/build.js sim_data.json --web` : 웹용 `dist_web/`. `capture_ocr.js` 가 있어야 합니다.
5. 웹용은 `node tests/serve.js` 로 열어 봅니다.

`data/build_data.py` 는 우리가 `sim_data.json` 을 만들 때 쓰는 코드입니다. 공개하지 않은 앱의 모듈(`global_utils`)과 자료 폴더를 쓰므로 그대로는 돌지 않습니다. 게임 DB 부분은 `data/dbgen.py`, 웹 자동 업데이트는 `site/` 에 있습니다. 각 칸을 어떻게 채우는지 보는 참고용입니다.

### sim_data.json 의 주요 칸

| 칸 | 내용 |
|---|---|
| `courses`, `tracks`, `ev`, `paths` | 코스 목록 `[번호, 경기장, 거리, 마장, 안/바깥, 방향, 경로 이름들]`, 경기장 이름, 코스 구간, 코스 경로 |
| `skills`, `sk2`, `cost`, `low`, `rate`, `kind`, `ph`, `fix` | 스킬 이름·설명·등급, 발동 조건과 효과, 필요 Pt, 단계, 분류 |
| `inh`, `evo`, `evoS`, `evoC` | 계승 고유기, 진화 스킬과 조건 |
| `cards`, `cev`, `sup`, `gh`, `scn`, `lim` | 캐릭터 의상, 이벤트 스킬, 서포트 카드, 금색 힌트, 시나리오, 제한 |
| `events`, `ban`, `loh`, `sets` | 대회 일정, 디버프 금지 스킬, LOH 상대 말, 인기 편성 |
| `faces`, `icons`, `supi`, `sr`, `rb`, `gr` | 그림. `data:` 주소로 넣으면 웹용 빌드가 파일로 나눕니다 |
| `gfont` | 글꼴 (woff2 를 `data:` 주소로) |
| `wasm2`, `master2`, `ours_courses`, `ours_skills`, `ours_ver` | 엔진 WASM 과 엔진용 코스·스킬 자료 (gzip 후 base64), 엔진이 아는 번호, 버전 |

나머지 칸과 정확한 모양은 `data/build_data.py` 에서 `D['칸이름']` 을 찾으면 됩니다.

### 따로 만드는 표

| 파일 | 정의할 것 |
|---|---|
| `web/screens/inherit_data.js` | `IH_REL`(관계 번호 → 점수), `IH_MEM`(캐릭터 번호 → 관계 번호들) 등 상성 자료 |
| `web/screens/krcmp_data.js` | `A_KR` 실제 기록과 비교한 집계값 |
| `web/screens/deck/rating_data.js` | `RGRADE`(스킬 → 평가점), `RSTAT`(스탯 → 평가점) |
| `web/screens/deck/disp_data.js` | `DISP`(스킬 → 표시 순서) |

더미 제작의 그림에 넣는 숨은 표시(`web/screens/deck/wm.js`, `wm_data.js`)는 이 저장소에 없습니다. 이 코드로 직접 빌드하면 그림 만들기와 '이미지 검사'에서 쓰는 함수를 따로 만들어야 합니다.

## 라이선스

- 이 저장소의 코드: [MIT](LICENSE). © 2026 UmaEasyPlay 팀
- 웹페이지에 함께 들어가는 글꼴, 글자 읽기 모델, 라이브러리: [licenses/THIRD_PARTY.txt](licenses/THIRD_PARTY.txt)
- 웹페이지에 들어 있는 레이스 엔진과 게임 자료·그림은 MIT 대상이 아닙니다. 게임 자료와 그림의 권리는 Cygames 등 원래 권리자에게 있습니다.
- 자료 출처: [GameTora](https://gametora.com/)

권리자의 삭제 요청은 이 저장소의 Issues 로 알려 주세요.
