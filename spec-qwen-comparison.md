# Qwen3-8B 명세 변경 판정 비교 · 2026년 11월

[GitHub Actions 실행](https://github.com/noipung/web-patch-notes/actions/runs/52342211446) · Q4_K_M · CPU · temperature 0 · no_think

기준은 probe-commit-review.mjs에 기록한 이전 LLM 판정이다. 독립적인 정답 검증이 아니다. HTML 46커밋과 CSS Color 4 발행본 5건에서 건별로 최대 8개 블록을 균등 발췌했다. 입력은 제목, 변경 전후 일부 문장, 규칙 기반 후보 ID 최대 16개다. 출력은 개발자 영향과 기능 ID 최대 2개다. 제목의 Editorial 표시도 노출됐다.

## 비교 지표

- 영향 3분류 일치 30/51 (58.8%)
- Editorial 표시 없는 변경의 영향 일치 30/37 (81.1%)
- HTML 영향 일치 29/46 (63.0%)
- CSS 영향 일치 1/5 (20.0%)
- 게시 여부 일치 30/51 (58.8%)
- 게시 후보 정밀도 30/51 (58.8%)
- 게시 후보 재현율 30/30 (100.0%)
- 기능 집합 완전 일치 (빈 집합 포함) 3/51 (5.9%)
- 기준 게시 후보 중 모든 기준 ID가 입력에 포함된 비율 23/30 (76.7%)
- 기준 게시 후보의 기능 집합 완전 일치 2/30 (6.7%)
- 기준 ID가 모두 제공된 게시 후보의 기능 집합 완전 일치 2/23 (8.7%)
- 기준 게시 후보의 기능 1개 이상 일치 22/30 (73.3%)
- 기준 게시 후보 중 게시 판단과 기능 집합 모두 일치 2/30 (6.7%)

|기준 판정|영향 있음|편집|보류|
|---|---:|---:|---:|
|영향 있음|30|0|0|
|편집|17|0|0|
|보류|4|0|0|

## 세부 판정

후보 누락은 이전 판정의 기능 중 일부가 모델 입력에 없었던 경우다.

|명세 변경|기준|Qwen|기준 기능|Qwen 기능|기능 비교|
|---|---|---|---|---|---|
|[2026-11-03 hasFocus()가 탐색 컨텍스트 없는 문서에서 false를 반환](https://html.spec.whatwg.org/commit-snapshots/01f5b54ccafc531f0fb0d9486eeeb4948d10741d/)|영향 있음|영향 있음|dom|has, focus-events|후보 누락|
|[2026-11-03 파서가 만든 컨트롤도 삽입 단계 계속 실행](https://html.spec.whatwg.org/commit-snapshots/6d7788bc56a4b39d955a9a7fdb501c7c7d27999a/)|영향 있음|영향 있음|form|form, dom|불일치|
|[2026-11-04 레거시 hspace·vspace IDL 속성 명시](https://html.spec.whatwg.org/commit-snapshots/a7f6aed507f478eea9517bd47e6628c3b7c99f20/)|영향 있음|영향 있음|embed|embed, dom|불일치|
|[2026-11-05 HTML 삽입 스트림 메서드와 파서 처리 추가](https://html.spec.whatwg.org/commit-snapshots/289f9189a5ffa6e2187780fca92e2f2f62a6dd04/)|영향 있음|영향 있음|html-streaming-setters|html-streaming-setters, html-setters|불일치|
|[2026-11-05 후보 이미지 선택 및 픽셀 밀도 규칙 명문화](https://html.spec.whatwg.org/commit-snapshots/5955a33e3629ddf5166bc734958b0f5b40b0a9b7/)|영향 있음|영향 있음|srcset|source, img|후보 누락|
|[2026-11-06 반응형 이미지 크기 출처를 동기적으로 결정](https://html.spec.whatwg.org/commit-snapshots/5fcc2318395821db61e353705e6368ad9a000af5/)|영향 있음|영향 있음|img, picture|img, source|불일치|
|[2026-11-09 selectedcontent 복제 때 일부 요소 제거](https://html.spec.whatwg.org/commit-snapshots/7a1d2b8107ef368c4951f15f091d82fb62e59dde/)|영향 있음|영향 있음|customizable-select|form, dom|후보 누락|
|[2026-11-09 업그레이드 중 null 레지스트리 처리](https://html.spec.whatwg.org/commit-snapshots/a0442320781555c99544448e30134662bfc39190/)|영향 있음|영향 있음|scoped-custom-element-registries|element, scoped-custom-element-registries|불일치|
|[2026-11-11 2D 컨텍스트에 toneMapping 옵션 추가](https://html.spec.whatwg.org/commit-snapshots/dce539fbb7eedb2bc8be2e6f06d331504ed6a4d1/)|영향 있음|영향 있음|canvas-2d|canvas-2d, canvas|불일치|
|[2026-11-11 예시 JSON 쉼표 수정](https://html.spec.whatwg.org/commit-snapshots/d446a0c036765a034012f21c7ee1dd6ca994116d/)|편집|영향 있음|import-maps|import, json|후보 누락|
|[2026-11-11 selectedcontent 갱신 시점 및 부모 추적 변경](https://html.spec.whatwg.org/commit-snapshots/be85290d8d96fca96746c2f4ff29235cc49af0b4/)|영향 있음|영향 있음|customizable-select|form, select|불일치|
|[2026-11-11 내부 설정 인자 정합성 수정으로 외부 효과 불명](https://html.spec.whatwg.org/commit-snapshots/5b3ea6916b2543ecd4a7905b71c13f15972cb496/)|보류|영향 있음|cross-document-view-transitions|navigation, dom|후보 누락|
|[2026-11-11 UTC 예시 정정](https://html.spec.whatwg.org/commit-snapshots/27d6a147576a1892abc486f90be41a5ecd112524/)|편집|영향 있음|date|date|일치|
|[2026-11-11 내부 호출 인자 형식 정정](https://html.spec.whatwg.org/commit-snapshots/fce1cbe3bee5f866e2154a2c05aa00dc9398c31b/)|편집|영향 있음|link-rel-preconnect|link, link-rel-preconnect|불일치|
|[2026-11-11 close() 허용 여부를 호출 측 문서의 샌드박스 기준으로 판정](https://html.spec.whatwg.org/commit-snapshots/91052e839c0e652f7fbc56c741f7bac43107ab0e/)|영향 있음|영향 있음|window|dom, document-write|불일치|
|[2026-11-12 문자열 오버로드 사전 타입 정정의 기본값 영향 불명](https://html.spec.whatwg.org/commit-snapshots/a92b7ebb88b7ee3cc936b56da2c4d0d847fe6522/)|보류|영향 있음|shared-workers|shared-workers, shared-workers-extended-lifetime|불일치|
|[2026-11-12 중단 시 기존 tracker의 finished 약속 거부](https://html.spec.whatwg.org/commit-snapshots/a3865384bc5069c058e1a8f523742af01b24c86f/)|영향 있음|영향 있음|navigation|navigation, aborting|불일치|
|[2026-11-12 파서 완료 훅의 재구성과 실제 실행 순서 차이 분리 필요](https://html.spec.whatwg.org/commit-snapshots/c18a7c56c963e4b86c653b21f634fb49eb8ba44e/)|보류|영향 있음|—|element, dom|불일치|
|[2026-11-13 DOM 이동과 삽입 시 폼 소유자 재설정 조건 명시](https://html.spec.whatwg.org/commit-snapshots/985d4435e195a4732ff4a060a51524060a57872e/)|영향 있음|영향 있음|form|form, dom|불일치|
|[2026-11-14 전화번호 국가 코드 설명 정정](https://html.spec.whatwg.org/commit-snapshots/2c918afd8b93117a304ecac82165afb86022c22f/)|편집|영향 있음|autofill|form, number|후보 누락|
|[2026-11-14 href 접근자 절차 표현 정리](https://html.spec.whatwg.org/commit-snapshots/0793d3d8544eee95a862e6637130a8106c3d11ca/)|편집|영향 있음|base|base, url|불일치|
|[2026-11-16 프래그먼트 이동 시 이력 길이와 인덱스 전달 순서 수정](https://html.spec.whatwg.org/commit-snapshots/f3de25a077a53eec656da9e41e090f5b1f038dbb/)|영향 있음|영향 있음|history|history, navigation|불일치|
|[2026-11-16 checkbox에 switch 속성 추가](https://html.spec.whatwg.org/commit-snapshots/9f0e398187ffda304a6bfc70c473ed05da723335/)|영향 있음|영향 있음|switch-control|input, switch-control|불일치|
|[2026-11-16 파서 입력 텍스트 병합과 플러시가 DOM 관찰 시점에 영향](https://html.spec.whatwg.org/commit-snapshots/61a2f78025e7ac78849c172d276f132d9f2fe8a3/)|영향 있음|영향 있음|document-write|dom, data|불일치|
|[2026-11-16 postMessage 수신 객체 지칭 정리](https://html.spec.whatwg.org/commit-snapshots/67a5940b0b623a70ab12b1758c0d8a07d041d319/)|편집|영향 있음|broadcast-channel|broadcast-channel, channel-messaging|불일치|
|[2026-11-16 글꼴 출처 객체 참조 정정](https://html.spec.whatwg.org/commit-snapshots/e39cc968c90f10f21c9f05a4ace32dd54aac31e3/)|편집|영향 있음|canvas-2d|canvas-2d, canvas|불일치|
|[2026-11-16 활성 상태 확인 대상 문서 명확화](https://html.spec.whatwg.org/commit-snapshots/efcc0bcdec596651e2cb316ab076c0bdc7c4d120/)|편집|영향 있음|navigation|navigation, cross-document-view-transitions|불일치|
|[2026-11-17 동일 출처 이동 시 사용자 활성 상태 유지](https://html.spec.whatwg.org/commit-snapshots/823898c0c763fb4026c1518208e1b60d7c18315e/)|영향 있음|영향 있음|user-activation|navigation, window|후보 누락|
|[2026-11-19 XML 빈 요소의 자식 파싱 완료 처리 명시](https://html.spec.whatwg.org/commit-snapshots/94e4f346fdb450f5088da17ec5fe995e8860cf35/)|영향 있음|영향 있음|script|element, script|불일치|
|[2026-11-19 문서 생성 절차의 변수명 정리](https://html.spec.whatwg.org/commit-snapshots/c4aab9ee4477adbbb7e546b2c4abfc864e918e04/)|편집|영향 있음|—|dom, object|불일치|
|[2026-11-19 무결성 검사 절차를 공통 알고리즘으로 분리](https://html.spec.whatwg.org/commit-snapshots/37b6146ce31a96c5ba2ea9ee4899c3c4b5ee3b3c/)|편집|영향 있음|subresource-integrity|subresource-integrity, link-rel-preload|불일치|
|[2026-11-19 속성 변경 단계를 공통 훅으로 재배치](https://html.spec.whatwg.org/commit-snapshots/3941bb4c6ecc16a97b473badba6f800fd37eb277/)|편집|영향 있음|—|script, iframe|불일치|
|[2026-11-20 javascript URL 내부 처리 용어 정리](https://html.spec.whatwg.org/commit-snapshots/0e292f402d0c3dd17fe00c1bb2ef3a3c94cd8bce/)|편집|영향 있음|—|javascript, url|불일치|
|[2026-11-22 select 바깥 optgroup 레이블 표시 변경](https://html.spec.whatwg.org/commit-snapshots/6eac2b50b1af183f30fa2760b0269a0410f58a91/)|영향 있음|영향 있음|select|select, appearance|불일치|
|[2026-11-23 readonly 입력의 유효성 검사 제외 범위 명시](https://html.spec.whatwg.org/commit-snapshots/546d834701d171e3b164da8463d62878deb1e954/)|영향 있음|영향 있음|constraint-validation, input|constraint-validation, input|일치|
|[2026-11-24 링크 색상 속성을 시스템 색상으로 반영](https://html.spec.whatwg.org/commit-snapshots/e8167f82d318dd935d890bd7bd0196621f83e6e7/)|영향 있음|영향 있음|body, system-color|color, system-color|불일치|
|[2026-11-25 sizes 자동 계산과 누락 시 대체 규칙 변경](https://html.spec.whatwg.org/commit-snapshots/46f1cb24d4f419047967a3654e7e78282a417ca5/)|영향 있음|영향 있음|sizes-auto, srcset|sizes-auto, srcset|일치|
|[2026-11-25 교차 출처 NavigateEvent.sourceElement를 null로 제한](https://html.spec.whatwg.org/commit-snapshots/d5be17224d3d02da91276f21c0dba2a53086afc7/)|영향 있음|영향 있음|navigation|navigation, element|불일치|
|[2026-11-25 customelementregistry 전역 속성 추가](https://html.spec.whatwg.org/commit-snapshots/7b79d79d32f028f6c30953c845d48e111cb8b4ff/)|영향 있음|영향 있음|scoped-custom-element-registries|scoped-custom-element-registries, dom|불일치|
|[2026-11-25 form 제거 시 연결된 컨트롤의 소유자 재설정](https://html.spec.whatwg.org/commit-snapshots/2a4e7866828adc0948cf397e48515fcd3bda8562/)|영향 있음|영향 있음|form|form, element|불일치|
|[2026-11-26 포커스 불가 상태가 된 뒤에도 blur 허용](https://html.spec.whatwg.org/commit-snapshots/0162cee0c42a82267354d38fbc6a2503ee295b77/)|영향 있음|영향 있음|focus-events|element, dom|후보 누락|
|[2026-11-27 워커 요청의 내부 메타데이터 표기 정정](https://html.spec.whatwg.org/commit-snapshots/440561694b79c2ae844cd2c5767c67b21e9bab78/)|편집|영향 있음|—|fetch, dom|불일치|
|[2026-11-27 동적 코드 검사 정의를 JS 명세로 위임](https://html.spec.whatwg.org/commit-snapshots/752c605591f005ffd4cd056d34ea2358c1605d49/)|편집|영향 있음|—|javascript, code|불일치|
|[2026-11-27 이미지 요청 initiatorType을 img로 설정](https://html.spec.whatwg.org/commit-snapshots/80371bf7267411b13a5ff7cb4e17dbe56b0e7400/)|영향 있음|영향 있음|resource-timing, img|img, set|후보 누락|
|[2026-11-27 링크 다운로드에도 리퍼러 정책 적용](https://html.spec.whatwg.org/commit-snapshots/bb960a8c9ceca9ccb979a7840e960b34da011341/)|영향 있음|영향 있음|download, referrer-policy|referrer-policy, fetch|후보 누락|
|[2026-11-27 탐색 시간 측정에 전체 fetch 타이밍 정보 사용](https://html.spec.whatwg.org/commit-snapshots/30f7046075a1c19999caef3a52388f64d96acad7/)|영향 있음|영향 있음|navigation-timing|navigation, navigation-timing|불일치|
|[2026-11-01 색역 경계 계산에서 길이와 반올림 오차 처리 수정](https://www.w3.org/TR/2026/CRD-css-color-4-20261101/)|영향 있음|영향 있음|gamut-mapping|color, gamut-mapping|불일치|
|[2026-11-03 보간 결과가 색역을 벗어나는 상황 설명과 예시](https://www.w3.org/TR/2026/CRD-css-color-4-20261103/)|편집|영향 있음|—|color, gradient-interpolation|불일치|
|[2026-11-12 XYZ 변환 예시의 정밀도 및 표기 변경](https://www.w3.org/TR/2026/CRD-css-color-4-20261112/)|편집|영향 있음|—|color, oklab|불일치|
|[2026-11-18 예제 행렬 저장 순서 설명 정정](https://www.w3.org/TR/2026/CRD-css-color-4-20261118/)|편집|영향 있음|—|code|불일치|
|[2026-11-23 휘도 계산식과 계수 추가의 규범적 적용 범위 확인 필요](https://www.w3.org/TR/2026/CRD-css-color-4-20261123/)|보류|영향 있음|—|color, display|불일치|

## 해석

실행 시간은 모델 다운로드 포함 7분 55초였다. 51건 모두 영향 있음으로 판정해 전부 게시하는 규칙과 결과가 같았다. 49건에서 기능을 두 개 선택했다. 출력 형식과 프롬프트가 미친 영향은 분리 측정하지 않았다.

이전 게시 후보 30건에서 기준 기능 하나 이상을 포함한 건수를 비교했다.

|선택 방식|첫 번째만|최대 두 개|
|---|---:|---:|
|입력 후보 순서 그대로|17|20|
|Qwen 출력 순서|16|22|

모델에 순위 정렬을 요구하지 않아 첫 번째 결과는 참고용이다. 모델이 두 번째 후보까지 고르면 두 건 더 포함하지만 이 결과만으로 자동 게시 여부를 결정하기는 어렵다.
