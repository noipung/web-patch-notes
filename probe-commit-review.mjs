import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
// Frozen direct LLM judgements, not a model runner. Index in ranked.json, decision,
// primary catalog targets, reason. ? = insufficient evidence, - = no catalog target.
const labels=`
0 + dom hasFocus()가 탐색 컨텍스트 없는 문서에서 false를 반환
1 + form 파서가 만든 컨트롤도 삽입 단계 계속 실행
5 + embed 레거시 hspace·vspace IDL 속성 명시
6 + html-streaming-setters HTML 삽입 스트림 메서드와 파서 처리 추가
7 + srcset 후보 이미지 선택 및 픽셀 밀도 규칙 명문화
8 + img,picture 반응형 이미지 크기 출처를 동기적으로 결정
9 + customizable-select selectedcontent 복제 때 일부 요소 제거
10 + scoped-custom-element-registries 업그레이드 중 null 레지스트리 처리
11 + canvas-2d 2D 컨텍스트에 toneMapping 옵션 추가
12 - import-maps 예시 JSON 쉼표 수정
15 + customizable-select selectedcontent 갱신 시점 및 부모 추적 변경
16 ? cross-document-view-transitions 내부 설정 인자 정합성 수정으로 외부 효과 불명
17 - date UTC 예시 정정
19 - link-rel-preconnect 내부 호출 인자 형식 정정
20 + window close() 허용 여부를 호출 측 문서의 샌드박스 기준으로 판정
21 ? shared-workers 문자열 오버로드 사전 타입 정정의 기본값 영향 불명
22 + navigation 중단 시 기존 tracker의 finished 약속 거부
23 ? - 파서 완료 훅의 재구성과 실제 실행 순서 차이 분리 필요
24 + form DOM 이동과 삽입 시 폼 소유자 재설정 조건 명시
25 - autofill 전화번호 국가 코드 설명 정정
27 - base href 접근자 절차 표현 정리
28 + history 프래그먼트 이동 시 이력 길이와 인덱스 전달 순서 수정
29 + switch-control checkbox에 switch 속성 추가
30 + document-write 파서 입력 텍스트 병합과 플러시가 DOM 관찰 시점에 영향
31 - broadcast-channel postMessage 수신 객체 지칭 정리
33 - canvas-2d 글꼴 출처 객체 참조 정정
34 - navigation 활성 상태 확인 대상 문서 명확화
35 + user-activation 동일 출처 이동 시 사용자 활성 상태 유지
36 + script XML 빈 요소의 자식 파싱 완료 처리 명시
37 - - 문서 생성 절차의 변수명 정리
38 - subresource-integrity 무결성 검사 절차를 공통 알고리즘으로 분리
39 - - 속성 변경 단계를 공통 훅으로 재배치
40 - - javascript URL 내부 처리 용어 정리
41 + select select 바깥 optgroup 레이블 표시 변경
42 + constraint-validation,input readonly 입력의 유효성 검사 제외 범위 명시
43 + body,system-color 링크 색상 속성을 시스템 색상으로 반영
44 + sizes-auto,srcset sizes 자동 계산과 누락 시 대체 규칙 변경
45 + navigation 교차 출처 NavigateEvent.sourceElement를 null로 제한
46 + scoped-custom-element-registries customelementregistry 전역 속성 추가
47 + form form 제거 시 연결된 컨트롤의 소유자 재설정
48 + focus-events 포커스 불가 상태가 된 뒤에도 blur 허용
51 - - 워커 요청의 내부 메타데이터 표기 정정
52 - - 동적 코드 검사 정의를 JS 명세로 위임
53 + resource-timing,img 이미지 요청 initiatorType을 img로 설정
54 + download,referrer-policy 링크 다운로드에도 리퍼러 정책 적용
55 + navigation-timing 탐색 시간 측정에 전체 fetch 타이밍 정보 사용
56 + gamut-mapping 색역 경계 계산에서 길이와 반올림 오차 처리 수정
57 - - 보간 결과가 색역을 벗어나는 상황 설명과 예시
58 - - XYZ 변환 예시의 정밀도 및 표기 변경
59 - - 예제 행렬 저장 순서 설명 정정
60 ? - 휘도 계산식과 계수 추가의 규범적 적용 범위 확인 필요
`.trim().split('\n')
const root='.collection/spec-month/'
const read=p=>JSON.parse(readFileSync(p))
const events=read(root+'ranked.json'),features=read('catalog.json').features
const git=execFileSync('git',['-C','.collection/history-cache/whatwg-html','log','--first-parent','--format=%H%x00%s%x00%b%x1e','404b3eb14a7a936dddefb2d78e224dbeb01d2358..30f7046075a1c19999caef3a52388f64d96acad7'],{encoding:'utf8'})
const commits=new Map(git.trim().split('\x1e').filter(s=>s.trim()).map(s=>{const [sha,title,body]=s.trim().split('\0');return [sha,{title,body}]}))
const result=labels.map(line=>{
 const [id,impact,keys,...why]=line.split(' ')
 const [group,date,before,after,blocks]=events[id],sha=after.split('/').at(-2)
 const {title,body}=commits.get(sha)??{title:'CSS Color 4',body:''}
 assert(group==='css'||commits.has(sha))
 const targets=keys==='-'?[]:keys.split(',')
 targets.forEach(k=>assert(features[k],k))
 const proxy=/^Editorial:/i.test(title)?'editorial':/web-platform-tests\/wpt|wpt\.fyi/.test(body)?'WPT':''
 return {id:+id,group,date,before,after,title,impact,targets,why:why.join(' '),proxy,count:blocks.length}
})
assert.deepEqual(result.map(r=>r.id),events.flatMap((e,i)=>e[4].length?[i]:[]))
for(const proxy of ['WPT','editorial','']){
 for(const sign of ['+','-','?']) console.log(proxy,sign,result.filter(r=>r.proxy===proxy&&r.impact===sign).map(r=>r.id).join(','))
}
writeFileSync(root+'commit-review.json',JSON.stringify(result,null,2))
// Compare only to previously accepted block labels. This measures retention,
// not precision. Do not treat an absent annotation as a negative example.
const byBlock=events.flatMap((e,i)=>e[4].map(block=>({row:result.find(r=>r.id===i),block})))
const accepted=readFileSync('spec-link-audit.md','utf8').split('\n').filter(s=>/^\|[^|]+\|\d+\|/.test(s)).flatMap(s=>s.split('|')[3].split(' ').map(Number))
const missing={0:'dom',1144:'sizes-auto',1142:'sizes-auto',928:'text-tracks',844:'csp',527:'customizable-select',428:'srcset',425:'srcset',429:'srcset'}
function check(pairs){
 const matched=pairs.filter(([n,f])=>byBlock[n].row.targets.includes(f))
 const groups=new Set(pairs.map(([n])=>byBlock[n].row.id))
 const unique=new Set(pairs.map(([n,f])=>byBlock[n].row.id+'/'+f))
 const hit=new Set(matched.map(([n,f])=>byBlock[n].row.id+'/'+f))
 console.log('blocks',matched.length,pairs.length,'groups',groups.size,'pairs',hit.size,unique.size,'misses',[...unique].filter(x=>!hit.has(x)))
}
assert.equal(accepted.length,48)
const pairs=accepted.map(n=>[n,byBlock[n].block[6][0]])
check(pairs)
check(pairs.filter(([n])=>byBlock[n].row.impact==='+'))
check(Object.entries(missing))
console.log('published',new Set(result.filter(r=>r.impact==='+').flatMap(r=>r.targets)).size)
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const names={'+':'영향 있음','-':'편집·설명','?':'보류'}
const page=`<!doctype html><html lang=ko><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>2026.11 명세 검수</title>
<style>body{max-width:940px;margin:auto;padding:16px;font:15px/1.65 system-ui;color:#222}details{border-top:1px solid #ddd;padding:12px 0}summary{cursor:pointer}small{color:#586477}b{color:#126854}del,ins{display:block;text-decoration:none;background:#ffe9ea;padding:6px}ins{background:#e0f8ea}article{margin:12px;overflow-wrap:anywhere}a{color:#305ec4}</style>
<h1>2026.11 명세 검수</h1><p>커밋 또는 발행본 단위의 LLM 판정입니다. 제목을 누르면 변경 전후 본문이 열립니다. WPT는 커밋 본문에 테스트 링크가 있다는 뜻입니다.</p>
<select onchange="document.querySelectorAll('details').forEach(d=>d.hidden=!!this.value&&this.value!==d.dataset.sign)"><option value="">전체 51건</option><option value="+">영향 있음 30건</option><option value="-">편집·설명 17건</option><option value="?">보류 4건</option></select>
${result.map(r=>`<details data-sign="${r.impact}"><summary>${r.date} · ${names[r.impact]} · ${esc(r.why)}<br><b>${esc(r.targets.join(', ')||'연결 보류')}</b> <small>${r.group} · ${r.count}개 블록 · ${r.proxy}</small></summary>${esc(r.title)} <a href="${r.before}">이전</a> <a href="${r.after}">이후</a>${events[r.id][4].map(([a,b,h])=>`<article><small>${esc(h)}</small>${a?'<del>'+esc(a)+'</del>':''}${b?'<ins>'+esc(b)+'</ins>':''}</article>`).join('')}</details>`).join('')}</html>`
assert.equal(page.match(/<article>/g).length,1277)
writeFileSync(root+'commit-review.html',page)
