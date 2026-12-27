# Qwen3-8B 번역 예시와 코드 보호 실험

[기존 A](https://github.com/noipung/web-patch-notes/actions/runs/52083438543) · [B와 C](https://github.com/noipung/web-patch-notes/actions/runs/52110258887)

세 실행 모두 동일한 20개 원문과 용어집을 사용했다. B와 C는 평가 ID와 동일 원문을 제외한 기존 번역 중 영어 단어가 겹치는 예시를 항목별로 3개씩 사용했다. C는 코드 일부를 번호 기호로 바꾸고 번역 후 복원했다. 예시에도 치환을 적용할 수 있을 때 적용했다.

시간은 모델 다운로드와 서버 준비를 제외한 단일 실행값이다. 코드 검사는 C가 골라낸 문자열이 최종 번역에 대소문자까지 그대로 포함되는지 확인한다. 위치나 문맥이 맞는지는 별도로 읽고 판단했다.

|방식|20개 처리 시간|보호 대상 문자열 포함|
|---|---:|---:|
|A 기본|245.8초|22/23|
|B 예시|410.8초|23/23|
|C 예시 및 코드 보호|393.6초|23/23|

## 1. has

|구분|내용|
|---|---|
|원문|The :has() CSS functional pseudo-class matches an element if any of the selectors passed as parameters would match at least one element.|
|기존|:has() CSS 함수형 의사 클래스는 인수로 전달한 선택자 중 하나라도 해당 요소를 기준으로 하나 이상의 요소와 일치할 때 해당 요소를 선택합니다.|
|A 기본|:has() CSS 기능 의사 클래스는 파라미터로 전달된 선택자 중 하나라도 최소한 하나의 요소를 일치시키면 해당 요소를 일치시킵니다.|
|B 예시|:has() CSS 함수형 의사 클래스는 전달된 선택자 중 하나라도 최소한 하나의 요소와 일치할 경우 요소를 선택합니다.|
|C 예시 및 코드 보호|:has() CSS 함수형 의사 클래스는 파라미터로 전달된 선택자 중 하나라도 최소한 하나의 요소와 일치하면 요소를 선택합니다.|

B와 C가 ‘함수형 의사 클래스’를 복원했다. 기존 번역이 선택의 기준을 더 명확히 밝힌다.

예시 ID — is, not, focus-within

C 복원 전 — [[0]] CSS 함수형 의사 클래스는 파라미터로 전달된 선택자 중 하나라도 최소한 하나의 요소와 일치하면 요소를 선택합니다.

## 2. anchor-positioning

|구분|내용|
|---|---|
|원문|Anchor positioning places an element based on the position of another element. For example, you can place a tooltip next to the content it references.|
|기존|앵커 위치 지정은 다른 요소의 위치를 기준으로 요소를 배치합니다. 예를 들어 도구 설명을 해당 콘텐츠 옆에 배치할 수 있습니다.|
|A 기본|앵커 위치는 다른 요소의 위치 기준으로 요소를 배치합니다. 예를 들어, 참조하는 콘텐츠 옆에 팁을 배치할 수 있습니다.|
|B 예시|앵커 위치는 다른 요소의 위치에 기반하여 요소를 배치합니다. 예를 들어, 참조하는 콘텐츠 옆에 툴팁을 배치할 수 있습니다.|
|C 예시 및 코드 보호|앵커 위치는 다른 요소의 위치에 기반하여 요소를 배치합니다. 예를 들어, 참조하는 콘텐츠 옆에 툴팁을 배치할 수 있습니다.|

B와 C는 A의 ‘팁’을 ‘툴팁’으로 고쳤다.

예시 ID — container-anchor-position-queries, body, div

## 3. text-wrap-balance

|구분|내용|
|---|---|
|원문|The text-wrap: balance CSS declaration balances the length of each line when text is broken into multiple lines. Also known as headline balancing.|
|기존|text-wrap: balance CSS 선언은 텍스트를 여러 줄로 나눌 때 각 줄의 길이를 비슷하게 맞춥니다. 제목 줄 길이 균형 맞추기라고도 합니다.|
|A 기본|text-wrap: balance CSS 선언은 텍스트가 여러 줄로 나뉘는 경우 각 줄의 길이를 균형 있게 조절합니다. 또한 헤드라인 균형이라고도 합니다.|
|B 예시|text-wrap: balance CSS 선언은 텍스트를 여러 줄로 나누었을 때 각 줄의 길이를 균일하게 조정합니다. 또한 헤드라인 균형이라고도 합니다.|
|C 예시 및 코드 보호|text-wrap: balance CSS 선언은 텍스트를 여러 줄로 나누었을 때 각 줄의 길이를 균일하게 조정합니다. 또한 헤드라인 균형이라고도 합니다.|

B와 C의 ‘균일하게’는 길이가 같아진다고 읽힐 수 있다. 기존의 ‘비슷하게’가 더 정확하다.

예시 ID — text-wrap-pretty, flexbox-flex-wrap-balance, text-indent-each-line

C 복원 전 — [[0]] CSS 선언은 텍스트를 여러 줄로 나누었을 때 각 줄의 길이를 균일하게 조정합니다. 또한 헤드라인 균형이라고도 합니다.

## 4. container-queries

|구분|내용|
|---|---|
|원문|Container size queries with the @container (…) at-rule apply styles to an element based on a dimension of its container, such as width or height.|
|기존|@container (…) 앳 규칙으로 작성한 컨테이너 크기 쿼리는 컨테이너의 너비나 높이 같은 크기에 따라 요소에 스타일을 적용합니다.|
|A 기본|컨테이너 크기 쿼리(@container (…))는 요소의 컨테이너의 특정 차원(예: 너비 또는 높이)에 기반하여 스타일을 적용합니다.|
|B 예시|@container (…) 앳 규칙으로 작성한 컨테이너 크기 쿼리는 요소의 컨테이너 크기(예: 너비 또는 높이)에 따라 스타일을 적용합니다.|
|C 예시 및 코드 보호|@container (…) 앳 규칙으로 작성한 컨테이너 크기 쿼리는 요소의 컨테이너의 특정 차원(예: 너비 또는 높이)에 따라 스타일을 적용합니다.|

B의 ‘컨테이너 크기’가 C의 ‘컨테이너의 특정 차원’보다 간결하다.

예시 ID — container-style-queries, container-name-queries, container-anchor-position-queries

C 복원 전 — [[0]] 앳 규칙으로 작성한 컨테이너 크기 쿼리는 요소의 컨테이너의 특정 차원(예: 너비 또는 높이)에 따라 스타일을 적용합니다.

## 5. nesting

|구분|내용|
|---|---|
|원문|CSS nesting allows for shorter selectors, easier reading, and more modularity by nesting rules inside others.|
|기존|CSS 중첩을 사용하면 규칙 안에 다른 규칙을 넣어 선택자를 줄이고 스타일을 읽기 쉽고 모듈화하기 쉬운 형태로 구성할 수 있습니다.|
|A 기본|CSS 중첩은 규칙을 다른 규칙 안에 중첩함으로써 선택자를 짧게 만들고 읽기 쉽게 만들며 더 많은 모듈성을 제공합니다.|
|B 예시|CSS 네티ング은 규칙을 다른 규칙 안에 중첩함으로써 더 짧은 선택자, 더 쉬운 읽기, 더 높은 모듈성을 제공합니다.|
|C 예시 및 코드 보호|CSS 네티ング은 규칙을 다른 규칙 안에 중첩함으로써 선택자 길이를 짧게 하고 읽기 쉽게 만들며 더 많은 모듈성을 제공합니다.|

B와 C 모두 일본어 가타카나가 섞였다. A의 ‘CSS 중첩’이 정확하다.

예시 ID — scope, mixin, color-mix-variadic

## 6. subgrid

|구분|내용|
|---|---|
|원문|The subgrid value for the grid-template-columns and grid-template-rows properties allows a grid item to inherit the grid definition of its parent grid container.|
|기존|grid-template-columns와 grid-template-rows 속성의 subgrid 값은 그리드 항목이 부모 그리드 컨테이너의 그리드 정의를 이어받을 수 있게 합니다.|
|A 기본|subgrid 값은 grid-template-columns 및 grid-template-rows 속성의 그리드 아이템이 부모 그리드 컨테이너의 그리드 정의를 상속할 수 있도록 합니다.|
|B 예시|grid-template-columns와 grid-template-rows 속성의 subgrid 값은 그리드 아이템이 부모 그리드 컨테이너의 그리드 정의를 상속할 수 있도록 합니다.|
|C 예시 및 코드 보호|subgrid 값은 grid-template-columns과 grid-template-rows 속성에서 그리드 아이템이 부모 그리드 컨테이너의 그리드 정의를 상속할 수 있도록 합니다.|

B가 속성과 값의 관계를 자연스럽게 설명한다. C는 복원 후 조사 ‘과’가 어색하다.

예시 ID — grid-animation, inherit-value, currentcolor

C 복원 전 — [[0]] 값은 [[1]]과 [[2]] 속성에서 그리드 아이템이 부모 그리드 컨테이너의 그리드 정의를 상속할 수 있도록 합니다.

## 7. dialog

|구분|내용|
|---|---|
|원문|The &lt;dialog&gt; HTML element represents a modal or non-modal dialog box, such as a confirmation prompt or a subwindow used to enter data.|
|기존|&lt;dialog&gt; HTML 요소는 확인 메시지나 데이터 입력용 하위 창 같은 모달 또는 비모달 대화상자를 나타냅니다.|
|A 기본|&lt;dialog&gt; HTML 요소는 모달 또는 비모달 대화상자, 예를 들어 확인 알림창이나 데이터 입력을 위한 서브윈도우를 나타냅니다.|
|B 예시|&lt;dialog&gt; HTML 요소는 확인 메시지나 데이터 입력을 위한 하위 창과 같은 모달 또는 비모달 대화상자를 나타냅니다.|
|C 예시 및 코드 보호|&lt;dialog&gt; HTML 요소는 확인 메시지나 데이터 입력을 위한 서브 윈도우처럼 모달 또는 비모달 대화상자를 나타냅니다.|

B의 ‘하위 창’이 기존 번역과 일치한다.

예시 ID — backdrop, button, modal

C 복원 전 — [[0]] HTML 요소는 확인 메시지나 데이터 입력을 위한 서브 윈도우처럼 모달 또는 비모달 대화상자를 나타냅니다.

## 8. popover

|구분|내용|
|---|---|
|원문|The popover HTML attribute creates an overlay to display content on top of other page content. Popovers can be shown declaratively using HTML, or using the showPopover() method.|
|기존|popover HTML 속성은 다른 페이지 콘텐츠 위에 내용을 표시할 오버레이를 만듭니다. HTML로 선언적으로 표시하거나 showPopover() 메서드로 열 수 있습니다.|
|A 기본|Popover 속성은 HTML 요소에 오버레이를 추가하여 다른 페이지 콘텐츠 위에 콘텐츠를 표시합니다. Popover은 HTML을 사용하여 선언적으로 표시하거나 showPopover() 메서드를 사용하여 표시할 수 있습니다.|
|B 예시|popover HTML 속성은 다른 페이지 콘텐츠 위에 콘텐츠를 표시하기 위한 오버레이를 생성합니다. 팝오버는 HTML을 사용하여 선언적으로 표시하거나 showPopover() 메서드를 사용하여 표시할 수 있습니다.|
|C 예시 및 코드 보호|popover HTML 속성은 다른 페이지 콘텐츠 위에 콘텐츠를 표시하기 위한 오버레이를 생성합니다. 팝오버는 HTML을 사용하여 선언적으로 표시하거나 showPopover() 메서드를 사용하여 표시할 수 있습니다.|

B와 C가 A의 속성명 대소문자 오류와 조사 오류를 고쳤다.

예시 ID — popover-hint, document-picture-in-picture, autofocus

C 복원 전 — [[0]] HTML 속성은 다른 페이지 콘텐츠 위에 콘텐츠를 표시하기 위한 오버레이를 생성합니다. 팝오버는 HTML을 사용하여 선언적으로 표시하거나 [[1]] 메서드를 사용하여 표시할 수 있습니다.

## 9. details

|구분|내용|
|---|---|
|원문|The &lt;details&gt; element is a disclosure widget which can be expanded to reveal additional content. When closed, only the nested &lt;summary&gt; element is visible.|
|기존|&lt;details&gt; 요소는 펼치면 추가 콘텐츠를 표시하는 위젯입니다. 닫혀 있을 때는 내부의 &lt;summary&gt; 요소만 보입니다.|
|A 기본|&lt;details&gt; 요소는 추가적인 내용을 보여주는 폴더형 위젯입니다. 닫혀 있을 때는 내부에 있는 &lt;summary&gt; 요소만 보입니다.|
|B 예시|&lt;details&gt; 요소는 추가 콘텐츠를 표시할 수 있는 공개 위젯입니다. 닫혀 있을 때는 내부에 포함된 &lt;summary&gt; 요소만 보입니다.|
|C 예시 및 코드 보호|&lt;details&gt; 요소는 확장하여 추가 콘텐츠를 표시할 수 있는 공개 위젯입니다. 닫혀 있을 때는 내부에 포함된 &lt;summary&gt; 요소만 보입니다.|

B는 펼치는 동작을 생략했다. C는 동작을 살렸지만 둘 다 ‘공개 위젯’이 어색하다.

예시 ID — details-content, aside, body

C 복원 전 — [[0]] 요소는 확장하여 추가 콘텐츠를 표시할 수 있는 공개 위젯입니다. 닫혀 있을 때는 내부에 포함된 [[1]] 요소만 보입니다.

## 10. picture

|구분|내용|
|---|---|
|원문|The &lt;picture&gt; element is used for art direction in responsive images, where a different image is displayed based on the &lt;source&gt; element.|
|기존|&lt;picture&gt; 요소는 반응형 이미지의 시각적 구성을 제어하며, &lt;source&gt; 요소에 따라 다른 이미지를 표시합니다.|
|A 기본|&lt;picture&gt; 요소는 반응형 이미지에서 예술 지향(art direction)을 위해 사용되며, &lt;source&gt; 요소에 따라 다른 이미지가 표시됩니다.|
|B 예시|&lt;picture&gt; 요소는 반응형 이미지에서 아트 디렉션을 위해 사용되며, &lt;source&gt; 요소에 따라 다른 이미지가 표시됩니다.|
|C 예시 및 코드 보호|&lt;picture&gt; 요소는 반응형 이미지에서 아트 디렉션을 위해 사용되며, &lt;source&gt; 요소에 따라 다른 이미지가 표시됩니다.|

B와 C의 ‘아트 디렉션’이 A의 ‘예술 지향’보다 적절하다.

예시 ID — input-image, source, element

C 복원 전 — [[0]] 요소는 반응형 이미지에서 아트 디렉션을 위해 사용되며, [[1]] 요소에 따라 다른 이미지가 표시됩니다.

## 11. inert

|구분|내용|
|---|---|
|원문|The inert HTML attribute marks an element and its descendants as non-interactive. Inert elements don't get focus or fire click events.|
|기존|inert HTML 속성은 요소와 하위 요소를 상호작용할 수 없는 상태로 만듭니다. 이러한 요소는 포커스를 받거나 클릭 이벤트를 발생시키지 않습니다.|
|A 기본|inert 속성은 요소 및 그 하위 요소를 비상호형으로 표시합니다. inert 요소는 포커스를 받지 않으며 클릭 이벤트도 발생하지 않습니다.|
|B 예시|inert HTML 속성은 요소 및 그 하위 요소를 비상호형으로 표시합니다. inert 요소는 포커스를 받지 않으며 클릭 이벤트도 발생하지 않습니다.|
|C 예시 및 코드 보호|inert HTML 속성은 요소 및 그 하위 요소를 비상호형으로 표시합니다. 비활성 요소는 포커스를 받지 않으며 클릭 이벤트도 발생하지 않습니다.|

세 방식 모두 ‘비상호형’을 사용했다. 기존 번역처럼 상호작용할 수 없다고 풀어 쓰는 편이 명확하다.

예시 ID — autofocus, focus-events, translate

C 복원 전 — [[0]] HTML 속성은 요소 및 그 하위 요소를 비상호형으로 표시합니다. 비활성 요소는 포커스를 받지 않으며 클릭 이벤트도 발생하지 않습니다.

## 12. temporal

|구분|내용|
|---|---|
|원문|The Temporal API allows you to work with dates, times, time zones, and durations. It is more powerful than the Date API.|
|기존|Temporal API는 날짜, 시각, 시간대와 기간을 다루며 Date API보다 다양한 기능을 제공합니다.|
|A 기본|Temporal API는 날짜, 시간, 시간대 및 지속 시간을 작업할 수 있도록 합니다. Date API보다 더 강력합니다.|
|B 예시|Temporal API는 날짜, 시간, 시간대, 그리고 지속 시간을 작업할 수 있도록 합니다. Date API보다 더 강력합니다.|
|C 예시 및 코드 보호|Temporal API는 날짜, 시간, 시간대, 그리고 지속 시간과 같은 요소를 작업할 수 있도록 합니다. Date API보다 더 강력합니다.|

세 방식 모두 ‘기간을 작업하다’가 어색하다.

예시 ID — intl, date, web-otp

C 복원 전 — [[0]] API는 날짜, 시간, 시간대, 그리고 지속 시간과 같은 요소를 작업할 수 있도록 합니다. [[1]] API보다 더 강력합니다.

## 13. promise-allsettled

|구분|내용|
|---|---|
|원문|The Promise.allSettled() static method waits for an array of promises to settle (resolve or reject).|
|기존|Promise.allSettled() 정적 메서드는 배열의 모든 프로미스가 이행되거나 거부될 때까지 기다립니다.|
|A 기본|Promise.allSettled() 정적 메서드는 프로미스 배열이 완료될 때까지 기다립니다(해결 또는 거절).|
|B 예시|Promise.allSettled() 정적 메서드는 프로미스 배열이 완료되도록 기다립니다(해결 또는 거절).|
|C 예시 및 코드 보호|Promise.allSettled() 정적 메서드는 프로미스 배열이 완료되도록 기다립니다(해결 또는 거절).|

세 방식 모두 각 프로미스가 이행되거나 거부될 때까지 기다린다는 설명이 모호하다.

예시 ID — array-isarray, atomics-wait-async, array-fromasync

C 복원 전 — [[0]] 정적 메서드는 프로미스 배열이 완료되도록 기다립니다(해결 또는 거절).

## 14. array-at

|구분|내용|
|---|---|
|원문|The at() method of arrays and typed arrays returns the item at an index, including negative indices for getting items relative to the end of an array. Also known as the relative indexing method.|
|기존|배열과 형식화 배열의 at() 메서드는 지정한 인덱스의 항목을 반환합니다. 음수 인덱스를 사용하면 배열 끝을 기준으로 항목을 가져올 수 있어 상대 인덱싱 메서드라고도 합니다.|
|A 기본|배열의 at() 메서드는 배열 및 타입 배열의 인덱스에 해당하는 항목을 반환합니다. 음수 인덱스도 지원하여 배열 끝에서 상대적으로 항목을 가져올 수 있습니다. 이는 상대 인덱싱 메서드로도 알려져 있습니다.|
|B 예시|배열과 형식화 배열의 at() 메서드는 지정한 인덱스의 항목을 반환하며, 음수 인덱스를 사용하여 배열 끝에서 상대적인 위치의 항목을 가져올 수 있습니다. 또한 상대 인덱싱 메서드라고도 합니다.|
|C 예시 및 코드 보호|배열과 형식화 배열의 at() 메서드는 지정한 인덱스의 항목을 반환합니다. 음수 인덱스로 배열 끝부터 항목을 가져올 수 있어 상대 인덱싱 메서드라고도 합니다.|

C가 음수 인덱스의 동작을 두 문장으로 간결하게 전달한다.

예시 ID — string-at, array-copywithin, array-includes

C 복원 전 — 배열과 형식화 배열의 [[0]] 메서드는 지정한 인덱스의 항목을 반환합니다. 음수 인덱스로 배열 끝부터 항목을 가져올 수 있어 상대 인덱싱 메서드라고도 합니다.

## 15. structured-clone

|구분|내용|
|---|---|
|원문|The structuredClone() global method creates a deep copy of an object. Values that cannot be cloned can instead be transferred, making the original value no longer usable.|
|기존|structuredClone() 전역 메서드는 객체의 깊은 복사본을 만듭니다. 복제할 수 없는 값은 이전할 수 있으며, 이전하면 원본 값은 더 이상 사용할 수 없습니다.|
|A 기본|structuredClone() 글로벌 메서드는 객체의 깊은 복사를 생성합니다. 복사할 수 없는 값은 대신 이동될 수 있으며, 원래 값은 더 이상 사용할 수 없습니다.|
|B 예시|structuredClone() 전역 메서드는 객체의 깊은 복사를 생성합니다. 복사가 불가능한 값은 대신 이동되며, 원래 값은 더 이상 사용할 수 없습니다.|
|C 예시 및 코드 보호|structuredClone() 전역 메서드는 객체의 깊은 복사를 생성합니다. 복사할 수 없는 값은 대신 이동할 수 있도록 처리되며, 원래 값은 더 이상 사용할 수 없습니다.|

B는 이동이 자동으로 일어나는 것처럼 썼다. A와 C는 가능하다는 의미를 살렸다.

예시 ID — is-error, globalthis, get-computed-style

C 복원 전 — [[0]] 전역 메서드는 객체의 깊은 복사를 생성합니다. 복사할 수 없는 값은 대신 이동할 수 있도록 처리되며, 원래 값은 더 이상 사용할 수 없습니다.

## 16. fetch

|구분|내용|
|---|---|
|원문|The fetch() method makes asynchronous HTTP requests.|
|기존|fetch() 메서드는 비동기 HTTP 요청을 보냅니다.|
|A 기본|fetch() 메서드는 비동기 HTTP 요청을 수행합니다.|
|B 예시|fetch() 메서드는 비동기 HTTP 요청을 수행합니다.|
|C 예시 및 코드 보호|fetch() 메서드는 비동기 HTTP 요청을 수행합니다.|

세 방식의 결과가 같다.

예시 ID — xhr, connection-allowlists, vibration

C 복원 전 — [[0]] 메서드는 비동기 HTTP 요청을 수행합니다.

## 17. webgpu

|구분|내용|
|---|---|
|원문|The navigator.gpu API performs operations such as rendering and computation on dedicated graphics hardware (also known as a Graphics Processing Unit).|
|기존|navigator.gpu API는 GPU로도 알려진 전용 그래픽 하드웨어에서 렌더링과 계산 등의 작업을 실행합니다.|
|A 기본|navigator.gpu API는 전용 그래픽 하드웨어(또는 그래픽 처리 장치라고도 함)에서 렌더링 및 계산과 같은 작업을 수행합니다.|
|B 예시|navigator.gpu API는 전용 그래픽 하드웨어(또는 그래픽 처리 장치라고도 함)에서 렌더링 및 계산 같은 작업을 수행합니다.|
|C 예시 및 코드 보호|navigator.gpu API는 렌더링 및 계산 같은 작업을 전용 그래픽 하드웨어(또는 그래픽 처리 장치라고도 함)에서 수행합니다.|

B와 C 모두 API 이름과 작업 예시를 보존했다.

예시 ID — web-cryptography, wasm-simd, battery

C 복원 전 — [[0]] API는 렌더링 및 계산 같은 작업을 전용 그래픽 하드웨어(또는 그래픽 처리 장치라고도 함)에서 수행합니다.

## 18. view-transitions

|구분|내용|
|---|---|
|원문|View transitions allow you to create animated visual transitions between different states of a document.|
|기존|뷰 전환을 사용하면 문서의 서로 다른 상태 사이에 시각적 전환 애니메이션을 만들 수 있습니다.|
|A 기본|뷰 전환은 문서의 다양한 상태 간에 애니메이션된 시각적 전환을 만들 수 있도록 합니다.|
|B 예시|뷰 전환은 문서의 다양한 상태 간에 애니메이션으로 시각적 전환을 만들 수 있도록 합니다.|
|C 예시 및 코드 보호|뷰 전환은 문서의 다양한 상태 간에 애니메이션화된 시각적 전환을 만들 수 있습니다.|

B의 ‘애니메이션으로’가 C의 ‘애니메이션화된’보다 자연스럽다.

예시 ID — cross-document-view-transitions, clip-path-animatable, ident-function

## 19. intersection-observer

|구분|내용|
|---|---|
|원문|The IntersectionObserver API asynchronously observes changes in the intersection of a target element with an ancestor element or with a top-level document's viewport.|
|기존|IntersectionObserver API는 대상 요소가 조상 요소나 최상위 문서의 뷰포트와 교차하는 영역의 변화를 비동기적으로 관찰합니다.|
|A 기본|IntersectionObserver API는 타겟 요소가 조상 요소 또는 최상위 문서의 뷰포트와의 교차 상태 변화를 비동기적으로 감시합니다.|
|B 예시|IntersectionObserver API는 타겟 요소가 조상 요소 또는 최상위 문서의 뷰포트와의 교차 상태 변화를 비동기적으로 관찰합니다.|
|C 예시 및 코드 보호|IntersectionObserver API는 타겟 요소가 조상 요소나 최상위 문서의 뷰포트와의 교차 상태 변화를 비동기적으로 관찰합니다.|

B와 C의 ‘관찰’은 적절하나 주어와 조사 연결이 어색하다.

예시 ID — html, element-from-point, resize-observer

C 복원 전 — [[0]] API는 타겟 요소가 조상 요소나 최상위 문서의 뷰포트와의 교차 상태 변화를 비동기적으로 관찰합니다.

## 20. web-locks

|구분|내용|
|---|---|
|원문|The navigator.locks API coordinates work with shared resources through mutually exclusive ownership of a resource's name. Also known as web locks.|
|기존|navigator.locks API는 리소스 이름에 대한 배타적 소유권을 사용해 공유 리소스에 접근하는 작업을 조율합니다. 웹 잠금이라고도 합니다.|
|A 기본|navigator.locks API는 공유 리소스 작업을 상호 배타적인 리소스 이름 소유권을 통해 조율합니다. 또한 웹 락이라고도 합니다.|
|B 예시|navigator.locks API는 자원 이름의 상호 배타적 소유를 통해 공유 자원과의 작업을 조율합니다. web locks라고도 합니다.|
|C 예시 및 코드 보호|navigator.locks API는 자원 이름의 상호 배타적 소유를 통해 공유 자원과의 작업을 조율합니다. 또한 웹 락이라고도 합니다.|

B는 별칭을 영어로 남겼고 C는 음역했다. 기존 번역이 공유 리소스 접근을 더 명확히 설명한다.

예시 ID — share, battery, compute-pressure

C 복원 전 — [[0]] API는 자원 이름의 상호 배타적 소유를 통해 공유 자원과의 작업을 조율합니다. 또한 웹 락이라고도 합니다.
