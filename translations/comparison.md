# 웹 기능 한국어 번역 비교

[Qwen3 4B 실행](https://github.com/noipung/web-patch-notes/actions/runs/52082694667) · [8B와 TranslateGemma 실행](https://github.com/noipung/web-patch-notes/actions/runs/52083438543)

동일한 영어 설명 20개를 사용했다. 기존 번역은 모델에 제공하지 않았다. Qwen은 지침과 용어집을, TranslateGemma는 번역 전용 입력 형식을 사용했다. 시간은 다운로드와 서버 시작을 제외한 20개 처리 시간이다. 여러 줄과 원문 포함은 중복될 수 있으며 의미 정확도를 측정하지 않는다.

|모델|초|여러 줄|영어 원문 전체 포함|한글 없음|
|---|---:|---:|---:|---:|
|Qwen3 4B|153.1|11|4|0|
|Qwen3 8B|245.8|0|0|0|
|TranslateGemma 4B|108.2|0|0|0|

## 1. has

|구분|내용|
|---|---|
|원문|The :has() CSS functional pseudo-class matches an element if any of the selectors passed as parameters would match at least one element.|
|기존|:has() CSS 함수형 의사 클래스는 인수로 전달한 선택자 중 하나라도 해당 요소를 기준으로 하나 이상의 요소와 일치할 때 해당 요소를 선택합니다.|
|Qwen3 4B|의사 클래스 :has()는 파라미터로 전달된 선택자 중 하나가 최소 하나의 요소와 매칭할 경우 해당 요소를 선택합니다.|
|Qwen3 8B|:has() CSS 기능 의사 클래스는 파라미터로 전달된 선택자 중 하나라도 최소한 하나의 요소를 일치시키면 해당 요소를 일치시킵니다.|
|TranslateGemma 4B|&#96;:has()&#96; CSS 기능적 가상 클래스는 전달된 선택자 중 하나라도 최소한 하나의 요소와 일치하는 경우 해당 요소를 일치하는 것으로 간주합니다.|

기존 번역이 선택의 기준이 되는 요소를 가장 명확히 설명한다.

## 2. anchor-positioning

|구분|내용|
|---|---|
|원문|Anchor positioning places an element based on the position of another element. For example, you can place a tooltip next to the content it references.|
|기존|앵커 위치 지정은 다른 요소의 위치를 기준으로 요소를 배치합니다. 예를 들어 도구 설명을 해당 콘텐츠 옆에 배치할 수 있습니다.|
|Qwen3 4B|요소 위치는 다른 요소의 위치를 기준으로 요소를 배치합니다. 예를 들어, 툴팁을 참조하는 콘텐츠의 둘레에 위치시킬 수 있습니다.|
|Qwen3 8B|앵커 위치는 다른 요소의 위치 기준으로 요소를 배치합니다. 예를 들어, 참조하는 콘텐츠 옆에 팁을 배치할 수 있습니다.|
|TranslateGemma 4B|앵커 위치 설정은 다른 요소의 위치를 기준으로 특정 요소를 배치하는 방식입니다. 예를 들어, 참조하는 콘텐츠 옆에 툴팁을 배치할 수 있습니다.|

Gemma의 ‘콘텐츠 옆에 툴팁’이 정확하다. 8B는 ‘팁’, 4B Qwen은 ‘둘레’로 옮겼다.

## 3. text-wrap-balance

|구분|내용|
|---|---|
|원문|The text-wrap: balance CSS declaration balances the length of each line when text is broken into multiple lines. Also known as headline balancing.|
|기존|text-wrap: balance CSS 선언은 텍스트를 여러 줄로 나눌 때 각 줄의 길이를 비슷하게 맞춥니다. 제목 줄 길이 균형 맞추기라고도 합니다.|
|Qwen3 4B|기능명: text-wrap: balance  <br>text-wrap: balance CSS 선언은 텍스트가 여러 줄로 나뉘어질 때 각 줄의 길이를 균형 있게 조정합니다. 또한 headlines balancing이라고도 불립니다.|
|Qwen3 8B|text-wrap: balance CSS 선언은 텍스트가 여러 줄로 나뉘는 경우 각 줄의 길이를 균형 있게 조절합니다. 또한 헤드라인 균형이라고도 합니다.|
|TranslateGemma 4B|텍스트 레이아웃: 텍스트가 여러 줄로 분할될 때 각 줄의 길이를 균등하게 조정하는 CSS 속성입니다. 또한, 헤드라인 균등 조정이라고도 합니다.|

8B는 선언을 보존했다. Gemma는 코드 자체를 ‘텍스트 레이아웃’으로 바꿨다.

## 4. container-queries

|구분|내용|
|---|---|
|원문|Container size queries with the @container (…) at-rule apply styles to an element based on a dimension of its container, such as width or height.|
|기존|@container (…) 앳 규칙으로 작성한 컨테이너 크기 쿼리는 컨테이너의 너비나 높이 같은 크기에 따라 요소에 스타일을 적용합니다.|
|Qwen3 4B|기능명: Container queries (size)  <br>Container size queries with the @container (…) at-rule apply styles to an element based on a dimension of its container, such as width or height.|
|Qwen3 8B|컨테이너 크기 쿼리(@container (…))는 요소의 컨테이너의 특정 차원(예: 너비 또는 높이)에 기반하여 스타일을 적용합니다.|
|TranslateGemma 4B|&#96;@container (...)&#96; 규칙을 사용하여 컨테이너의 크기(너비 또는 높이 등)에 따라 요소를 스타일링하는 방법은, 컨테이너의 크기를 기준으로 스타일을 적용하는 것입니다.|

8B는 너비와 높이 예시를 보존했다. Gemma는 같은 설명을 반복한다.

## 5. nesting

|구분|내용|
|---|---|
|원문|CSS nesting allows for shorter selectors, easier reading, and more modularity by nesting rules inside others.|
|기존|CSS 중첩을 사용하면 규칙 안에 다른 규칙을 넣어 선택자를 줄이고 스타일을 읽기 쉽고 모듈화하기 쉬운 형태로 구성할 수 있습니다.|
|Qwen3 4B|CSS 네스팅은 규칙을 다른 규칙 내부에 포함시켜 더 짧은 선택자, 더 쉽게 읽을 수 있는 코드, 그리고 더 모듈화된 구조를 가능하게 합니다.|
|Qwen3 8B|CSS 중첩은 규칙을 다른 규칙 안에 중첩함으로써 선택자를 짧게 만들고 읽기 쉽게 만들며 더 많은 모듈성을 제공합니다.|
|TranslateGemma 4B|CSS 중첩은 더 짧은 선택자를 사용하고, 가독성을 높이며, 규칙을 다른 규칙 안에 포함시켜 모듈성을 향상시킬 수 있도록 합니다.|

두 신규 번역 모두 핵심은 전달한다. 8B의 ‘더 많은 모듈성’은 어색하다.

## 6. subgrid

|구분|내용|
|---|---|
|원문|The subgrid value for the grid-template-columns and grid-template-rows properties allows a grid item to inherit the grid definition of its parent grid container.|
|기존|grid-template-columns와 grid-template-rows 속성의 subgrid 값은 그리드 항목이 부모 그리드 컨테이너의 그리드 정의를 이어받을 수 있게 합니다.|
|Qwen3 4B|Subgrid 값은 grid-template-columns와 grid-template-rows 속성에 사용될 수 있으며, grid 항목은 부모 grid 컨테이너의 grid 정의를 상속할 수 있습니다.|
|Qwen3 8B|subgrid 값은 grid-template-columns 및 grid-template-rows 속성의 그리드 아이템이 부모 그리드 컨테이너의 그리드 정의를 상속할 수 있도록 합니다.|
|TranslateGemma 4B|&#96;grid-template-columns&#96; 및 &#96;grid-template-rows&#96; 속성에 대한 서브그리드 값은 그리드 아이템이 부모 그리드 컨테이너의 그리드 정의를 상속받을 수 있도록 합니다.|

8B는 subgrid 철자를 지켰지만 속성과 항목의 관계가 모호하다. Gemma는 값 이름을 음역했다.

## 7. dialog

|구분|내용|
|---|---|
|원문|The &lt;dialog&gt; HTML element represents a modal or non-modal dialog box, such as a confirmation prompt or a subwindow used to enter data.|
|기존|&lt;dialog&gt; HTML 요소는 확인 메시지나 데이터 입력용 하위 창 같은 모달 또는 비모달 대화상자를 나타냅니다.|
|Qwen3 4B|기능명: &lt;dialog&gt;  <br>한국어 번역: &lt;dialog&gt; HTML 요소는 확인 메시지나 데이터 입력을 위한 서브윈도우와 같은 모달 또는 비모달 대화상자을 나타냅니다.|
|Qwen3 8B|&lt;dialog&gt; HTML 요소는 모달 또는 비모달 대화상자, 예를 들어 확인 알림창이나 데이터 입력을 위한 서브윈도우를 나타냅니다.|
|TranslateGemma 4B|&#96;&lt;dialog&gt;&#96; HTML 요소는 모달 창 또는 비모달 대화 상자를 나타내며, 예를 들어 확인 메시지나 데이터를 입력하는 데 사용되는 하위 창과 같은 대화 상자를 의미합니다.|

8B가 간결하다. Gemma는 대화 상자 설명을 반복한다.

## 8. popover

|구분|내용|
|---|---|
|원문|The popover HTML attribute creates an overlay to display content on top of other page content. Popovers can be shown declaratively using HTML, or using the showPopover() method.|
|기존|popover HTML 속성은 다른 페이지 콘텐츠 위에 내용을 표시할 오버레이를 만듭니다. HTML로 선언적으로 표시하거나 showPopover() 메서드로 열 수 있습니다.|
|Qwen3 4B|요소 속성은 다른 페이지 콘텐츠 위에 콘텐츠를 표시하기 위한 오버레이를 생성합니다. HTML을 사용하여 선언적으로 표시할 수 있으며, showPopover() 메서드를 사용하여도 표시할 수 있습니다.|
|Qwen3 8B|Popover 속성은 HTML 요소에 오버레이를 추가하여 다른 페이지 콘텐츠 위에 콘텐츠를 표시합니다. Popover은 HTML을 사용하여 선언적으로 표시하거나 showPopover() 메서드를 사용하여 표시할 수 있습니다.|
|TranslateGemma 4B|&#96;popover&#96; HTML 속성은 다른 페이지 콘텐츠 위에 콘텐츠를 표시하기 위한 오버레이를 생성합니다. &#96;popover&#96;는 HTML을 사용하여 명시적으로 표시하거나 &#96;showPopover()&#96; 메서드를 사용하여 표시할 수 있습니다.|

8B는 popover의 대소문자를 바꿨고 Gemma는 ‘선언적으로’를 ‘명시적으로’로 옮겼다.

## 9. details

|구분|내용|
|---|---|
|원문|The &lt;details&gt; element is a disclosure widget which can be expanded to reveal additional content. When closed, only the nested &lt;summary&gt; element is visible.|
|기존|&lt;details&gt; 요소는 펼치면 추가 콘텐츠를 표시하는 위젯입니다. 닫혀 있을 때는 내부의 &lt;summary&gt; 요소만 보입니다.|
|Qwen3 4B|기능명: &lt;details&gt;  <br>&lt;details&gt; 요소는 추가적인 콘텐츠를 펼치는 펼치기 위젯입니다. 닫혀 있을 때는만 nested &lt;summary&gt; 요소만 보입니다.|
|Qwen3 8B|&lt;details&gt; 요소는 추가적인 내용을 보여주는 폴더형 위젯입니다. 닫혀 있을 때는 내부에 있는 &lt;summary&gt; 요소만 보입니다.|
|TranslateGemma 4B|&#96;&lt;details&gt;&#96; 요소는 추가 콘텐츠를 표시할 수 있는 래퍼 요소로, 展開하면 추가 콘텐츠를 확인할 수 있습니다. 닫으면 &#96;&lt;summary&gt;&#96; 요소만 표시됩니다.|

8B의 ‘폴더형’은 부정확하고 Gemma는 한자 ‘展開’를 섞었다.

## 10. picture

|구분|내용|
|---|---|
|원문|The &lt;picture&gt; element is used for art direction in responsive images, where a different image is displayed based on the &lt;source&gt; element.|
|기존|&lt;picture&gt; 요소는 반응형 이미지의 시각적 구성을 제어하며, &lt;source&gt; 요소에 따라 다른 이미지를 표시합니다.|
|Qwen3 4B|&lt;picture&gt; 요소는 반응형 이미지에서 예술 지향을 위해 사용되며, &lt;source&gt; 요소에 따라 다른 이미지를 표시합니다.|
|Qwen3 8B|&lt;picture&gt; 요소는 반응형 이미지에서 예술 지향(art direction)을 위해 사용되며, &lt;source&gt; 요소에 따라 다른 이미지가 표시됩니다.|
|TranslateGemma 4B|&#96;&lt;picture&gt;&#96; 요소는 반응형 이미지에서 아트 디렉션을 위해 사용되며, &#96;&lt;source&gt;&#96; 요소에 따라 다른 이미지가 표시됩니다.|

Gemma의 ‘아트 디렉션’이 8B의 ‘예술 지향’보다 적절하다.

## 11. inert

|구분|내용|
|---|---|
|원문|The inert HTML attribute marks an element and its descendants as non-interactive. Inert elements don't get focus or fire click events.|
|기존|inert HTML 속성은 요소와 하위 요소를 상호작용할 수 없는 상태로 만듭니다. 이러한 요소는 포커스를 받거나 클릭 이벤트를 발생시키지 않습니다.|
|Qwen3 4B|요능명: inert  <br>영어 원문: The inert HTML attribute marks an element and its descendants as non-interactive. Inert elements don't get focus or fire click events.|
|Qwen3 8B|inert 속성은 요소 및 그 하위 요소를 비상호형으로 표시합니다. inert 요소는 포커스를 받지 않으며 클릭 이벤트도 발생하지 않습니다.|
|TranslateGemma 4B|"inert" HTML 속성은 요소와 그 자손들을 비호환 요소로 표시합니다. 비호환 요소는 포커스를 받거나 클릭 이벤트를 발생시키지 않습니다.|

Gemma의 ‘비호환’은 의미 오류다. 8B의 ‘비상호형’도 기존의 ‘상호작용할 수 없는’으로 다듬는 편이 좋다.

## 12. temporal

|구분|내용|
|---|---|
|원문|The Temporal API allows you to work with dates, times, time zones, and durations. It is more powerful than the Date API.|
|기존|Temporal API는 날짜, 시각, 시간대와 기간을 다루며 Date API보다 다양한 기능을 제공합니다.|
|Qwen3 4B|Temporal API는 날짜, 시간, 시간대, 그리고 지속기간을 처리할 수 있도록 해줍니다. 이는 Date API보다 더 강력합니다.|
|Qwen3 8B|Temporal API는 날짜, 시간, 시간대 및 지속 시간을 작업할 수 있도록 합니다. Date API보다 더 강력합니다.|
|TranslateGemma 4B|Temporal API는 날짜, 시간, 시간대, 기간과 같은 요소를 다루는 데 사용됩니다. Date API보다 훨씬 강력한 기능을 제공합니다.|

Gemma가 자연스럽지만 ‘훨씬’은 원문보다 강하다.

## 13. promise-allsettled

|구분|내용|
|---|---|
|원문|The Promise.allSettled() static method waits for an array of promises to settle (resolve or reject).|
|기존|Promise.allSettled() 정적 메서드는 배열의 모든 프로미스가 이행되거나 거부될 때까지 기다립니다.|
|Qwen3 4B|기능명: Promise.allSettled()<br>영어 원문: Promise.allSettled() 정적 메서드는 프로미스 배열을 기다리며(해결 또는 거절) 설정합니다.|
|Qwen3 8B|Promise.allSettled() 정적 메서드는 프로미스 배열이 완료될 때까지 기다립니다(해결 또는 거절).|
|TranslateGemma 4B|&#96;Promise.allSettled()&#96; 정적 메서드는 여러 개의 Promise가 모두 완료(결정 또는 거부)될 때까지 기다립니다.|

두 신규 번역 모두 각 프로미스의 이행 또는 거부를 명시한 기존 번역보다 모호하다.

## 14. array-at

|구분|내용|
|---|---|
|원문|The at() method of arrays and typed arrays returns the item at an index, including negative indices for getting items relative to the end of an array. Also known as the relative indexing method.|
|기존|배열과 형식화 배열의 at() 메서드는 지정한 인덱스의 항목을 반환합니다. 음수 인덱스를 사용하면 배열 끝을 기준으로 항목을 가져올 수 있어 상대 인덱싱 메서드라고도 합니다.|
|Qwen3 4B|배열의 at() 메서드는 배열 및 유형 배열의 특정 인덱스에 있는 항목을 반환합니다. 음수 인덱스도 사용하여 배열의 끝에서의 항목을 가져올 수 있습니다. 또한, 이는 상대 인덱싱 메서드로도 알려져 있습니다.|
|Qwen3 8B|배열의 at() 메서드는 배열 및 타입 배열의 인덱스에 해당하는 항목을 반환합니다. 음수 인덱스도 지원하여 배열 끝에서 상대적으로 항목을 가져올 수 있습니다. 이는 상대 인덱싱 메서드로도 알려져 있습니다.|
|TranslateGemma 4B|&#96;at()&#96; 메서드는 배열과 타입 배열에서 특정 인덱스의 요소를 반환하며, 배열의 끝에서 상대적인 위치를 지정하는 데에도 사용될 수 있습니다. 이는 "상대 인덱싱" 방법이라고도 합니다.|

8B는 음수 인덱스를 명시했고 Gemma는 생략했다.

## 15. structured-clone

|구분|내용|
|---|---|
|원문|The structuredClone() global method creates a deep copy of an object. Values that cannot be cloned can instead be transferred, making the original value no longer usable.|
|기존|structuredClone() 전역 메서드는 객체의 깊은 복사본을 만듭니다. 복제할 수 없는 값은 이전할 수 있으며, 이전하면 원본 값은 더 이상 사용할 수 없습니다.|
|Qwen3 4B|기능명: structuredClone()  <br>structuredClone() 글об럴 메서드는 객체의 깊은 복사본을 생성합니다. 복사할 수 없는 값은 대신 이전으로 전송할 수 있으며, 이로 인해 원본 값은 더이상 사용할 수 없습니다.|
|Qwen3 8B|structuredClone() 글로벌 메서드는 객체의 깊은 복사를 생성합니다. 복사할 수 없는 값은 대신 이동될 수 있으며, 원래 값은 더 이상 사용할 수 없습니다.|
|TranslateGemma 4B|&#96;structuredClone()&#96; 전역 메서드는 객체의 깊은 복사본을 생성합니다. 복제가 불가능한 값은 대신 전송될 수 있으며, 이로 인해 원래 값은 더 이상 사용할 수 없게 됩니다.|

두 신규 번역 모두 이전 후 원본을 사용할 수 없다는 조건을 보존했다.

## 16. fetch

|구분|내용|
|---|---|
|원문|The fetch() method makes asynchronous HTTP requests.|
|기존|fetch() 메서드는 비동기 HTTP 요청을 보냅니다.|
|Qwen3 4B|메서드: Fetch<br>영어 원문: fetch() 메서드는 비동기 HTTP 요청을 생성합니다.|
|Qwen3 8B|fetch() 메서드는 비동기 HTTP 요청을 수행합니다.|
|TranslateGemma 4B|&#96;fetch()&#96; 메서드는 비동기 HTTP 요청을 수행합니다.|

8B와 Gemma의 결과가 같고 의미가 정확하다.

## 17. webgpu

|구분|내용|
|---|---|
|원문|The navigator.gpu API performs operations such as rendering and computation on dedicated graphics hardware (also known as a Graphics Processing Unit).|
|기존|navigator.gpu API는 GPU로도 알려진 전용 그래픽 하드웨어에서 렌더링과 계산 등의 작업을 실행합니다.|
|Qwen3 4B|기능명: WebGPU  <br>영어 원문: The navigator.gpu API performs operations such as rendering and computation on dedicated graphics hardware (also known as a Graphics Processing Unit).|
|Qwen3 8B|navigator.gpu API는 전용 그래픽 하드웨어(또는 그래픽 처리 장치라고도 함)에서 렌더링 및 계산과 같은 작업을 수행합니다.|
|TranslateGemma 4B|navigator.gpu API는 전용 그래픽 하드웨어(그래픽 처리 장치라고도 함)에서 렌더링 및 계산과 같은 작업을 수행합니다.|

두 신규 번역 모두 API 이름과 두 가지 작업 예시를 보존했다.

## 18. view-transitions

|구분|내용|
|---|---|
|원문|View transitions allow you to create animated visual transitions between different states of a document.|
|기존|뷰 전환을 사용하면 문서의 서로 다른 상태 사이에 시각적 전환 애니메이션을 만들 수 있습니다.|
|Qwen3 4B|뷰트랜지션은 문서의 다양한 상태 간에 애니메이션된 시각적 전환을 만들 수 있도록 합니다.|
|Qwen3 8B|뷰 전환은 문서의 다양한 상태 간에 애니메이션된 시각적 전환을 만들 수 있도록 합니다.|
|TranslateGemma 4B|뷰 전환 기능을 사용하면 문서의 다양한 상태 간에 애니메이션 효과를 주는 시각적 전환을 만들 수 있습니다.|

두 신규 번역 모두 의미가 통한다. 기존 번역이 간결하다.

## 19. intersection-observer

|구분|내용|
|---|---|
|원문|The IntersectionObserver API asynchronously observes changes in the intersection of a target element with an ancestor element or with a top-level document's viewport.|
|기존|IntersectionObserver API는 대상 요소가 조상 요소나 최상위 문서의 뷰포트와 교차하는 영역의 변화를 비동기적으로 관찰합니다.|
|Qwen3 4B|기능명: Intersection observer  <br>IntersectionObserver API는 타겟 요소와 조상 요소 또는 최상위 문서의 뷰포트의 상호작용 변화를 비동기적으로 감시합니다.|
|Qwen3 8B|IntersectionObserver API는 타겟 요소가 조상 요소 또는 최상위 문서의 뷰포트와의 교차 상태 변화를 비동기적으로 감시합니다.|
|TranslateGemma 4B|IntersectionObserver API는 대상 요소와 조상 요소 또는 최상위 문서의 뷰포트 간의 교차 여부를 비동기적으로 감지합니다.|

Gemma의 ‘교차 여부’는 영역 변화를 가리키는 원문보다 범위가 좁다.

## 20. web-locks

|구분|내용|
|---|---|
|원문|The navigator.locks API coordinates work with shared resources through mutually exclusive ownership of a resource's name. Also known as web locks.|
|기존|navigator.locks API는 리소스 이름에 대한 배타적 소유권을 사용해 공유 리소스에 접근하는 작업을 조율합니다. 웹 잠금이라고도 합니다.|
|Qwen3 4B|기능명: Locks  <br>영어 원문: The navigator.locks API coordinates work with shared resources through mutually exclusive ownership of a resource's name. Also known as web locks.  <br><br>한국어 번역: navigator.locks API는 공유 자원과 함께 일치하는 작업을 조율하며, 자원의 이름에 대해 상호 배제 소유권을 통해 작동합니다. 또한 웹 �лок스로도 알려집니다.|
|Qwen3 8B|navigator.locks API는 공유 리소스 작업을 상호 배타적인 리소스 이름 소유권을 통해 조율합니다. 또한 웹 락이라고도 합니다.|
|TranslateGemma 4B|네비게이터.락 API의 좌표는 공유 자원에 대해 서로 다른 소유권을 가진 방식으로 작동합니다. 웹 락이라고도 합니다.|

8B는 API 이름과 상호 배타성을 살렸다. Gemma는 이름을 바꾸고 작업 조율을 ‘좌표’로 오역했다.
