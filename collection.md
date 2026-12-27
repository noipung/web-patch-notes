# 웹 패치노트 갱신

Node.js 22 이상에서 프로젝트 루트를 기준으로 실행한다. 아래 명령은 각각 한 번만 실행되며 예약, Git 커밋, 배포는 하지 않는다.

| 명령 | 범위 |
|---|---|
| `node collect-all.mjs --daily` | web-features, MDN BCD, Developer Signals, ChromeStatus 최근 등록분 |
| `node collect-all.mjs --weekly` | WebStatus, W3C 발행 이력, ChromeStatus 전체 대조, 표준화 기관별 명세와 연도판, 편집 초안, GitHub 제안, Firefox·WebKit 구현 이슈 등록일 |
| `node collect-all.mjs --check` | 로컬 원본으로 별도 빌드 후 무결성 검사. 사이트 파일은 변경하지 않는다. |
| `node test-periodic.mjs` | 임시 폴더와 모의 응답을 사용한 증분 수집 테스트 |
| `node translation-status.mjs --next` | 새로 번역하거나 갱신할 항목을 최대 50개 표시 |

매일 일간 명령을 실행하고 월요일에는 그 뒤에 주간 명령을 실행한다. 작업 중에는 다른 수집기를 동시에 실행하지 않는다. 주간 명령은 현재 로컬 카탈로그를 사용한다. 이전 Git 이력, 과거 BCD 표본, 과거 Chromium 소스 표본은 두 명령 모두 새로 받지 않는다. 인수 없는 전체 수집은 별도 수동 작업이다.

## GitHub Actions

`.github/workflows/collect.yml`에서 한국 시간 매일 06시 17분에 실행을 예약한다. 월요일에는 일간 수집 후 주간 수집도 실행한다. 실행 대기열에 따라 실제 시작이 늦어질 수 있다. Actions의 Web Patch Notes 수집 → Run workflow에서 main 브랜치로 daily, weekly, both 중 하나를 선택해 수동 실행할 수 있다.

실행마다 main을 새로 체크아웃하고 공개 HTTP 응답 캐시만 재사용한다. 로컬의 주기별 완료 표시는 공유하지 않는다. 검증을 통과한 변경 파일만 main에 커밋하며 강제 푸시하지 않는다. 실행 요약에서 누락된 번역 수와 출처별 오류 수를 확인한다. 수집으로 변경 사항을 푸시하면 pages.yml을 직접 호출해 GitHub Pages에 배포한다. 번역은 별도 작업이다. 사이트 파일을 main에 직접 푸시해도 자동 배포되며 Actions의 Web Patch Notes 배포에서 수동 실행할 수도 있다.

## 증분 처리

- UTC 날짜 및 월요일 시작 주차를 기준으로 성공 기록과 입력 파일 지문이 일치하면 요청을 생략한다. 같은 주기에 다시 확인하려면 명령 뒤에 `--force`를 붙인다. 주기별 실행에서는 기존 원본과 HTTP 캐시를 유지한다.
- npm은 버전이 바뀐 패키지만 받는다. ChromeStatus는 최근 등록일이 기존 최신 기록보다 이른 페이지까지 조회하고, 오래된 항목의 수정은 주간 전체 대조로 반영한다. Developer Signals는 종료된 이슈도 처리하고 기존 50표 달성 시각을 재사용한다.
- 주간에는 발행 시점이 고정된 자료와 확인이 끝난 이슈를 재사용한다. 변경 가능한 문서는 서버가 지원할 때 ETag 또는 Last-Modified로 확인한다. 매번 본문을 받는 출처도 있다.
- 캐시, 성공 기록, 중간 작업과 이전 자료 사본은 Git에서 제외되는 `.collection/`에 둔다. 이 폴더가 없는 환경에서는 첫 실행 비용이 다시 든다.
- 명령이 중단되면 같은 명령으로 재개한다. 일부 자료가 누락되면 기존 값을 유지할 수 있으며 오류는 수집 로그와 자동 수집 현황에서 확인한다. 기능·호환성 키·이벤트 수가 줄거나 검증이 실패하면 사이트 반영을 보류한다.
- 신규 기능과 설명 변경은 번역 상태 명령으로 확인한다. 갱신 직후 번역이 없는 항목은 기본 설명을 사용한다.

---

# 초기 CSS 수집 실험 기록

2026-12-22 조회. 사이트는 index.html을 직접 열어 이용한다. 왼쪽의 자동 수집 현황에 분모와 분자가 표시된다. coverage.json의 summary는 같은 통계, missing은 항목별 빈 ID 목록, pairs는 3종 브라우저별 근거 건수다.

## 로컬 빌드

Node.js 22에서 node build.mjs를 실행하고 node verify-catalog.mjs로 검증한다. 저장한 입력 JSON을 사용하므로 네트워크나 AI가 필요 없다. 기존 5개 기능 조사 내용은 legacy.json에 분리했다. 이전 조사용 collect.mjs, check.mjs, implementation.mjs 등은 전체 사이트의 빌드에 필요하지 않다.

## 공개 데이터 갱신

아래 순서대로 실행하면 입력 파일이 갱신된다. 기존 결과를 대체하므로 새 커밋에서 오류 목록과 집계 차이를 확인한다.

1. node harvest.mjs — npm 최신 web-features 및 MDN BCD, WebStatus 목록, W3C 발행 이력. 실패는 harvest-log.json에 남는다.
2. node sample-bcd.mjs — 2021년부터 분기 마지막 npm 배포본에서 플래그와 부분 구현을 추출한다. 이번 24개 중 23개 사용. 3.2.2는 동일한 data.json을 읽을 수 없어 제외했다.
3. node platform.mjs — CSSWG 편집 초안의 앵커와 모듈별 관련 이슈 후보를 수집한다. 모듈 안의 모든 이슈를 개별 기능에 자동 할당하지 않는다.
4. node match-spec.mjs — W3C 발행본의 실제 HTML id와 기능 명세 링크의 fragment를 대조한다. 캐시에서 성공한 발행본은 건너뛴다. 이번 655개 URL 중 318개 성공, 337개 HTTP 429. 60초 간격 재시도 후 중단했다. 발행본 식별자 일치는 최초 제안이나 정확한 문법 도입을 증명하지 않는다.
5. node chromium.mjs, node proposals.mjs, node engine-flags.mjs — ChromeStatus의 공식 web_feature 식별자만 사용한다. initial_public_proposal_url이 직접 가리키는 CSSWG 이슈와 해당 페이지에 실린 css-meeting-bot의 RESOLVED 댓글을 조사한다. 댓글 날짜는 게시일이다. ChromeStatus 플래그 이름과 Chromium 안정 버전 49개 표본의 experimental 설정을 정확히 대조한다. 표본은 최초 실험일을 나타내지 않는다.
6. node build.mjs, node verify-catalog.mjs — 사이트 및 누락 목록 생성과 검사.

## 해석 주의

- 대상은 web-features의 kind가 feature이고 css. 키를 하나 이상 가진 항목이다. 순수 API나 아직 이 목록에 없는 제안은 포함되지 않는다. 별도 호환성 사전에 BCD의 전체 CSS 키를 제공한다. 원문은 영어이며 기존 한국어 설명은 유지한다.
- 정식 지원은 기능 그룹, 실험·부분 지원은 연결된 CSS 키의 일부 문법 기준이다. 같은 날의 같은 브라우저·종류별 세부 기록은 묶는다. BCD의 지원 버전으로 출시일을 연결하며 ≤ 또는 preview 같은 표기에서 날짜를 추정하지 않는다. WPT·사용 지표는 이번 조회 시점의 수치다.
- ChromeStatus 등록은 개발 착수일과 다를 수 있다. 공식 연결이 있는 그룹의 하위 변경도 포함한다. Firefox와 WebKit의 전체 개발 저장소 이력은 조사하지 않았다. 실험 및 부분 지원 기록이 비어 있어도 그 단계를 건너뛴 것으로 판정하지 않는다.
- 기존 조사 자료의 표시와 자동 집계를 분리한다. 사이트의 날짜별 소식 수는 빌드 결과 기준이며 자동 수집률은 수동 보완 전 계산한다.
