# 전체 CSS 기능 수집과 재현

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
