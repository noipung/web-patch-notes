# Android용 삼성 브라우저 지원 데이터 실험

web-features 3.51.0 · MDN BCD 8.1.14 · 수집 당시 최신 안정판 Samsung Browser 31.0 (Blink 148). 공개 사이트 및 Baseline 계산에는 반영하지 않았다.

## 데이터 범위

카탈로그 21,477개 키 중 실제 기능에 연결된 16,433개를 중복 없이 집계했다. 모든 연결 키에 삼성 응답이 있고, 전체 카탈로그에서는 2,115개 키에 삼성 값이 없다. 키가 하나도 없는 기능은 15개다.

[원본](https://github.com/mdn/browser-compat-data/tree/ecb673255f3af4a697fbf46eccadaca726e45a87)과 같은 버전의 npm 배포본을 비교했다. [미러 처리](https://github.com/mdn/browser-compat-data/blob/ecb673255f3af4a697fbf46eccadaca726e45a87/scripts/build/mirror.js)는 [삼성의 상위 브라우저 설정](https://github.com/mdn/browser-compat-data/blob/ecb673255f3af4a697fbf46eccadaca726e45a87/browsers/samsunginternet_android.json)에 따라 Android Chrome의 지원 정보를 엔진 버전으로 환산한다. 배포본의 숫자만으로는 출처를 알 수 없다.

| 연결 키의 근거 | 키 수 |
|---|---:|
| Chrome → Android Chrome → 삼성 | 14,590 |
| Android Chrome → 삼성 | 1,318 |
| 삼성 별도 기재 | 525 |

현재 일반 지원으로 분류한 키 14,693개 중 14,661개에 단일 버전과 출시일을 연결했다. 32개는 상한만 있다. 다른 키는 미지원 1,571개, 제거 기록이 있고 현재 지원이 없는 키 89개, 제한적 지원 80개다. 과거 포함 부분 지원 기록은 259개 키(83개 기능), 그중 256개 키에 시작 버전 날짜가 있다. 제거 기록은 388개 키(98개 기능)에 날짜가 있다. 이력 유형은 중복될 수 있다. 플래그 기록 0건은 실험이 없었다는 증거가 아니다. 삼성 브라우저 설정은 accepts_flags를 false로 둔다.

## 기능 단위 집계

| 분류 | 기능 수 |
|---|---:|
| 모든 키의 현행 일반 지원 시작 버전을 하나로 계산 가능 | 943 |
| 모든 키 일반 지원, 시작 시점은 상한만 가능 | 2 |
| 일반 지원과 그 외 항목 혼재 | 140 |
| 모든 키 미지원 | 128 |
| 일반 지원 없이 제한·제거 등 포함 | 16 |
| 연결 키 없음 | 15 |

일반 지원은 현재 유효하고 부분 지원, 플래그, 접두사, 대체 이름 표시가 없는 항목이다. notes는 해석하지 않았다. 943개 중 120개에는 한 개 이상 키에 주석이 있어 별도 주의가 필요하다. 모든 키의 현행 지원 구간 시작 버전 중 가장 늦은 것을 후보로 삼는다. 938개는 모든 버전이 단일값이고 5개는 상한이 더 이른 버전에 묶여 있어 가장 늦은 값이 확정된다. opacity-svg와 title-attr은 날짜를 보류했다. 날짜는 해당 버전 출시일로, 최초 구현일이나 실측일과 다르다.

전체 기능의 근거는 미러만 1,142개, 별도 기재만 11개, 혼합 76개, 키 없음 15개다. 943개 후보 중 모든 키가 미러인 경우 889개, 혼합 46개, 모두 별도 기재인 경우 8개다. **최종 버전을 결정한 키만** 보면 미러만 919개, 별도 기재만 15개, 양쪽이 같은 버전인 경우 9개다.

대조군으로 Android Chrome에서 모든 세부 버전과 web-features 공식 버전이 단일 버전으로 비교되는 998개를 집계했다. 822개가 일치하고 176개는 달랐다. 이 비율은 삼성 지원의 정확도가 아니다. web-features의 대표 키 선택과 별도 판단을 단순 최댓값으로 완전히 재현할 수 없다. 예를 들어 CSS Anchor Positioning은 325개 중 321개가 일반 지원으로 표시돼도 전체 지원으로 올리지 않았다.

## 직접 테스트 판별

삼성 별도 기재는 자동 상속을 쓰지 않았다는 정보만 준다. 525개 연결 키에는 실기기 검증 여부를 나타내는 공통 필드가 없다. 반대로 미러도 독립적인 테스트 사례가 있을 수 있다. 데이터 산출 방식과 실측 증거를 별도 필드로 유지한다.

공개 이슈에서 삼성 전용 라벨 또는 제목에 Samsung이 들어간 항목을 합쳐 22건을 찾았다. 제목의 첫 구분자 앞 문자열이 연결 키와 정확히 같은 경우는 10건(9개 기능)이었다. 내용 확인 전에는 제보 후보로만 취급한다. 수집 시점에 따라 달라지고 전체 PR·댓글·외부 테스트를 포괄하지 않는다.

[이슈 29774](https://github.com/mdn/browser-compat-data/issues/29774)는 NavigatorUAData를 22, 23, 29, 30에서 확인한 외부 보고다. [PR 30244](https://github.com/mdn/browser-compat-data/pull/30244)는 이를 근거로 여섯 항목을 23.0으로 수정했다. 이 결과를 ua-client-hints 기능 전체 26개 키의 실측으로 확대할 수 없다. Open Web Docs mdn-bcd-results의 조회 당시 main 및 2023년 12월부터 2026년 6월까지 반년 간격 6개 시점의 최상위 파일명에서는 Samsung 표기 파일을 찾지 못했다.

## 재현

- 이 실험 커밋의 catalog.json과 .collection/history-cache/mdn-browser-compat-data에 있는 해당 BCD Git 커밋을 사용한다.
- [npm 배포 파일](https://registry.npmjs.org/@mdn/browser-compat-data/-/browser-compat-data-8.1.14.tgz)을 .collection/bcd-8.1.14.tgz에 두면 스크립트가 SHA-512를 확인한다.
- node probe-samsung.mjs는 로컬 원본과 배포본을 대조한다. --issues를 추가하면 GitHub 공개 이슈를 조회한다. --cached는 기존 samsung.json 및 samsung-issues.json, samsung-titles.json이 있는 실험 환경에서만 사용하는 오프라인 재집계 모드다.
- .collection/samsung.csv에는 기능별 결과, samsung.json에는 키별 원본과 배포값, 출시일, 검증 후보가 들어 있다. exact는 계산된 단일 버전 후보, decisive는 해당 버전 결정 근거다. 수집 시점이 다른 버전을 혼합하지 않도록 실험 버전을 고정했다.
