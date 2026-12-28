# [Web Patch Notes](https://noipung.github.io/web-patch-notes/)

웹 플랫폼의 새 기능과 브라우저 지원 변화를 월별로 확인할 수 있습니다. [수집과 배포 방법](collection.md)

## 로컬 통합 검수

프로젝트 루트에서 `node translations/review.mjs`를 실행하고 [통합 검수](http://127.0.0.1:4179)를 엽니다. 종료는 터미널에서 Ctrl+C를 누릅니다.

- 통합 검수 상단의 ‘자동 수집 현황’을 펼치면 coverage.json 기준 항목별 수집률과 표준화 경로, 오류 집계를 확인할 수 있습니다.
- 검수 대기는 미검수 번역과 링크 확인이 필요한 기능을 합쳐서 보여 줍니다. 번역과 링크는 별도로 체크합니다. 기존 번역은 읽기 전용이고 전체 탭에서 모든 기능의 링크를 수정할 수 있습니다.
- 링크 옆의 열기 버튼으로 목적지를 확인합니다. 주소 입력란에는 자동으로 수집한 후보가 제공됩니다. 제목을 분리하려면 각 링크에 해당하는 문구를 제목과 똑같이 순서대로 입력하고 HTTPS 주소를 지정합니다. 자동 연결로 복원한 뒤 체크하고 저장하면 수동 지정이 해제됩니다.
- 탭과 검색을 바꿔도 선택과 입력은 유지됩니다. 저장은 화면 밖까지 체크한 항목에 적용됩니다. 새로고침하면 미저장 수정은 사라집니다.
- 빌드 때마다 `link-queue.json`에 확인 사유와 링크가 기록됩니다. 자동 연결이 바뀌면 재검수 대상이 됩니다. 제목이 유지되는 동안 수동 수정 주소를 우선하고, 제목이 달라지면 새 자동 링크를 보여 줍니다.
- 저장하면 `translations/ko.json`과 `translations/links.json` 중 해당 파일을 갱신하고 사이트 빌드 및 검증을 실행합니다. 빌드 실패 시 원인을 해결한 후 `node build.mjs`와 `node verify-catalog.mjs`를 실행합니다. 검수 페이지는 로컬 전용이며 직접 Git 작업을 실행하지 않습니다. 공개 반영 시 검수 파일과 변경된 대기열, 생성된 사이트 데이터를 함께 커밋합니다.

---

# CSS 기능 5종의 이력 복원 실험

2026-12-22에 공개 데이터를 조회했다. 기능마다 대표 BCD 키, 영문 검색어, 명세 모듈, WPT 폴더는 사람이 지정했다. 전체 CSS에서 기능을 자동 발견하는 실험은 아니다.

## 실행과 재현

Node.js 22에서 `node collect.mjs`, `node check.mjs`, `node implementation.mjs` 순으로 실행한다. 외부 패키지 설치나 토큰은 필요 없다. 실행 시 동명 JSON이 갱신된다. npm 버전은 web-features 3.51.0 및 @mdn/browser-compat-data 8.1.14로 고정했다. 나머지는 조회 시점과 API 제한에 따라 달라진다. 원본 스냅샷은 Git에 보존했다.

- snapshot.json에는 대표 키로 찾은 그룹, 하위 호환성 키, 브라우저 기록, 이슈 검색 후보와 의결 문구, ChromeStatus 후보가 있다. 첫 수집에서 W3C API 3건과 WPT 경로 1건이 실패했다.
- checks.json에는 대체 경로로 조회한 W3C 발행본 38건, WPT 파일명 후보, WebStatus 지표, 수동 지정한 초기 자료가 있다. publications의 false는 검색식 불일치다. 표준화 이전의 편집 초안은 조사 범위 밖이다.
- implementation.json은 ChromeStatus 추가 조회 및 2015년 문법 확인 결과다. 목록에 없는 기록은 미확인으로 취급한다.

## 초기 기록과 명세

| 기능 | 확인한 초기 근거 | 의결 또는 후속 근거 | 조사한 발행본에서 확인한 문법 |
|---|---|---|---|
| :has() | [1999 부모 선택자 논의](https://lists.w3.org/Archives/Public/www-style/1999Nov/0241.html), [2014-01-27 문법 논의](https://lists.w3.org/Archives/Public/www-style/2014Jan/0607.html) | [2014-02-19 :has() 채택](https://lists.w3.org/Archives/Public/www-style/2014Feb/0617.html) | [2018-02-01](https://www.w3.org/TR/2018/WD-selectors-4-20180201/) |
| Nesting | [2012-01-09 @with 논의](https://lists.w3.org/Archives/Public/www-style/2012Jan/0382.html) | [2018-07-05 편집 초안 의결 기록](https://github.com/w3c/csswg-drafts/issues/998#issuecomment-402672406) | [2021-08-31](https://www.w3.org/TR/2021/WD-css-nesting-1-20210831/) |
| text-wrap: balance | [2013-01-30 Adobe 제안](https://lists.w3.org/Archives/Public/www-style/2013Jan/0597.html) | 최초 채택 의결 미확인 | [2015-09-22 값 목록](https://www.w3.org/TR/2015/WD-css-text-4-20150922/) |
| sibling-index() | [2017-10-13 선행 제안](https://github.com/w3c/csswg-drafts/issues/1869), [2019-12-04 함수 쌍 제안](https://github.com/w3c/csswg-drafts/issues/4559) | [2023-07-19 초안 추가 의결 기록](https://github.com/w3c/csswg-drafts/issues/4559#issuecomment-1642880894) | [2024-09-03](https://www.w3.org/TR/2024/WD-css-values-5-20240903/) |
| Anchor Positioning | [2021-02-08 선행 요구](https://github.com/w3c/csswg-drafts/issues/5952), [2022-05-17 기능 소개](https://github.com/w3c/csswg-drafts/issues/7282) | [2022-09-16 초안 의결 기록](https://github.com/w3c/csswg-drafts/issues/7282#issuecomment-1249591201) | [2023-06-29](https://www.w3.org/TR/2023/WD-css-anchor-position-1-20230629/) |

GitHub 날짜는 댓글 게시일이다. 1999년과 2012년의 논의는 같은 문제를 다룬 선행 사례로만 분류했다. 첫 검색은 각 검색어로 CSSWG 이슈 제목을 검색해 오래된 5개와 각 첫 100개 댓글만 확인했다. 댓글에서 RESOLVED가 중복 인용되어 문구 개수를 사건 수로 사용할 수 없다. Nesting, sibling-index, Anchor의 초안 의결이 후보에 포함됐고 사람이 문맥을 검토했다. :has()는 일반 동사 has, balance는 다단과 Flexbox 관련 기록이 섞였다. 2015년 balance는 속성과 값이 표의 다른 행에 있어서 첫 검색이 2018년 변경 기록을 반환했다.

## 브라우저별 기록

대표 BCD 키의 지원 버전과 그 버전의 출시일이다. 실제 배포 개시 시각과 다를 수 있다. 뒤 두 열은 web-features 그룹 기준이며 WebStatus와 5건 모두 일치했다.

| 기능 | Chrome | Firefox | Safari | Newly | Widely |
|---|---|---|---|---|---|
| :has() | 105 · 2022-09-02 | 121 · 2023-12-19 | 15.4 · 2022-03-14 | 2023-12-19 | 2026-06-19 |
| Nesting | 120 · 2023-12-05 | 117 · 2023-08-29 | 17.2 · 2023-12-11 | 2023-12-11 | 2026-06-11 |
| text-wrap: balance | 114 · 2023-05-30 | 121 · 2023-12-19 | 17.5 · 2024-05-13 | 2024-05-13 | 2026-11-13 |
| sibling-index() | 138 · 2025-06-24 | 154 · 2026-08-18 | 26.2 · 2025-12-12 | 2026-08-18 | 미도달 |
| anchor-name | 125 · 2024-05-14 | 147 · 2026-01-13 | 26 · 2025-09-15 | 2026-12-08 | 미도달 |

Nesting은 Chrome 112(2023-04-04), Safari 16.5(2023-05-18)부터 부분 지원했다. 타입 선택자로 시작하는 중첩 규칙에 제한이 있었다. sibling-index()는 sibling-count와 한 그룹이다. Anchor 그룹은 키가 325개다. position-visibility의 anchor-valid와 anchor-visible 등은 Firefox 162에서 지원돼 anchor-name보다 늦다.

## 조회 시점의 관측치

[WebStatus API](https://api.webstatus.dev/v1/features/has)의 wpt.stable과 usage.chrome.daily에 100을 곱했다. 테스트 점수는 고정된 전체 명세의 구현률로 해석할 수 없다. Chrome 지표는 전체 웹사이트나 사용자 점유율로 일반화할 수 없고, 그룹별로 수집되는 카운터가 다를 수 있다.

| 그룹 | Chrome WPT | Firefox WPT | Safari WPT | Chrome daily |
|---|---:|---:|---:|---:|
| has | 94.7% | 98.9% | 89.5% | 57.548% |
| nesting | 98.0% | 100% | 96.1% | 9.612% |
| text-wrap-balance | 67.6% | 73.0% | 59.5% | 4.097% |
| sibling-count | 91.3% | 34.8% | 60.9% | 0.091% |
| anchor-positioning | 96.3% | 82.5% | 92.6% | 11.041% |

이 관측치만으로 사용 증가율이나 실제 대중화 날짜를 정할 수 없다. 최초 코드 커밋, 모든 실험 플래그의 전환일, 과거 WPT 추이, Firefox·Safari 개발 이슈 전수 조사는 완료하지 않았다.

## Chromium 추적

버전 검색으로 찾지 못한 두 건을 기능명으로 재조회했다. [has](https://chromestatus.com/feature/5794378545102848) 2021-05-11, [Nesting](https://chromestatus.com/feature/5800613594529792) 2022-10-03 및 [문법 완화](https://chromestatus.com/feature/5070369895743488) 2023-10-02, [sibling](https://chromestatus.com/feature/6225478530367488) 2025-02-27, [Anchor](https://chromestatus.com/feature/5124922471874560) 2022-05-13에 등록됐다. 이 날짜는 레코드 생성일이다. 네 기능에서 연결된 Intent 스레드를 확보했다. Anchor는 ChromeStatus의 플래그 상태와 BCD 정식 지원 기록이 충돌한다. text-wrap 검색 결과 5건 중 제목 필터에 맞는 항목은 없었다.

저장된 결과는 node verify.mjs로 오프라인 대조할 수 있다. 후보를 사실로 인정할지 여부는 자동 검증 범위 밖이다.
