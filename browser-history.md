# 브라우저 실험·부분 지원 이력 복원

2026-12-22 표본. [조합별 근거 URL](audit.json)과 [분류기](audit.mjs)를 함께 보관했다. 기능 키와 플래그 이름, 일부 릴리스 및 보조 문서 URL은 조사자가 지정했다. 설정의 존재는 공개 배포나 최초 활성화 날짜를 보증하지 않는다.

| 대표 문법 | Chromium experimental 표본 | Gecko 설정 표본 | WebKit 근거 | 안정판 부분 지원 |
|---|---|---|---|---|
| :has() | 101–104 | Firefox 103 BCD 플래그, 119·120 Nightly | [STP 137](https://webkit.org/blog/13096/css-has-pseudo-class/) | 미확인 |
| CSS Nesting | 110·111 | 115·116 Nightly | preview 및 [STP 162](https://webkit.org/blog/13813/try-css-nesting-today-in-safari-technology-preview/) | Chrome 112–119, Safari 16.5–17.1 |
| text-wrap: balance | 113 | 120 Nightly | 7616·7617 testable, 기본 비활성. 공개 채널 미확인 | 미확인 |
| sibling-index() | 137 | 153 Nightly | [STP 플래그](https://bugs.webkit.org/show_bug.cgi?id=294895) | 미확인 |
| anchor-name | 110–113 그룹 설정 | 145·146 Nightly 그룹 설정 | 7620·7621 testable 및 [STP 플래그](https://webkit.org/blog/16458/announcing-interop-2025/) | 미확인 |

숫자는 표본 버전이다. Firefox의 Nightly는 릴리스 태그 속 Nightly 전용 조건이며 같은 버전 안정판의 기본 지원을 의미하지 않는다. Anchor Positioning과 sibling 함수는 묶음 설정이므로 대표 문법의 동작을 개별 시험하지 않았다. STP는 Safari Technology Preview다.

## 판정 및 재현

- Node.js 22에서 node audit.mjs로 저장한 입력을 재분류한다. automatic은 과거 BCD 플래그 또는 릴리스 소스 설정 일치 여부다. 13/15에서 일치했다. Safari :has()와 sibling-index()는 직접 찾은 문서가 유일한 근거다. 수동 지정 문서를 읽는 코드는 자동 발견 실적에서 제외했다.
- node history.mjs는 BCD 경로별 최근 100개 이하 커밋과 특정 날짜의 설정을 조회한다. BCD 변경 95건에서 해당 키가 있는 92개를 읽었다. 별도 엔진 날짜 표본은 GitHub API 403으로 33회 중 16회만 성공했다. 오류는 history.json에 남겼다.
- node releases.mjs는 공개 태그를 조회한다. 30개 중 28개를 읽었다. 구형 WebKit 두 건은 해당 경로를 읽지 못했다. 태그 목록이 바뀌면 선택된 표본도 달라질 수 있다.
- node evidence.mjs는 속성 정의와 수동 지정한 공식 문서를 확인한다. text-wrap의 balance 값과 플래그 연결을 코드에서 대조했다. 세 수집기를 재실행하면 원본 JSON이 바뀐다.
- 부분 지원은 BCD 대표 키에서 플래그와 접두사가 없는 partial_implementation을 찾았다. [Nesting 변경 기록](https://github.com/mdn/browser-compat-data/commit/69c382b1903d966b089004cf7b97a02b61c82a47)의 removed는 제한된 구간이 끝난 첫 버전이다. 다른 13개는 미확인이다. 하위 문법의 출시 시차와 WPT 실패만으로 부분 지원을 추정하지 않았다.

