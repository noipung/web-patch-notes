const words=s=>new Set(s.toLowerCase().match(/[a-z]{3,}/g)?.filter(w=>!['the','and','for','with','that','from','can','are','you','when'].includes(w)))
const syntax=/\x60[^\x60\n]+\x60|\b[a-z]+(?:[A-Z][a-z0-9]+)+\b(?![.(])|\b[A-Z][a-z]+(?:[A-Z][a-z0-9]+)+\b(?![.(])|::?[a-z][\w-]*(?:\(\))?(?![\w-])|<[a-z][\w-]*>|:[\w-]+\(\)|\b[\w-]+:\s+[\w-]+(?=\s+CSS declaration)|@[\w-]+(?: \([^)]*\))?|\b[a-zA-Z_$][\w$-]*(?:\.[\w$]+)+(?:\(\))?|\b[\w$-]+\(\)|\b[\w]+(?:-[\w]+)+(?=\s+(?:and |properties|property))|\b(?:subgrid|popover|inert|Temporal|Date|IntersectionObserver)\b/g
export function mask(source){
 const codes=[]
 const text=source.replace(syntax,v=>'[['+(codes.push(v)-1)+']]')
 return {text,codes}
}
export function createPrompt(features,reference,ids,glossary){
const system=`웹 개발자를 위한 패치노트 번역가입니다. 영어 설명을 정확하고 자연스러운 한국어 합니다체로 번역하세요. 기능명은 문맥 참고용입니다. 기능명, 코드, HTML 태그, API 이름, 속성과 함수의 철자와 대소문자는 그대로 보존하세요. 원문의 조건과 예외를 생략하거나 새로운 정보를 추가하지 마세요. 제목, 부연 설명, 마크다운 없이 번역문만 출력하세요. 용어집: ${JSON.stringify(glossary)}`
const excluded=new Set(ids.map(id=>features[id].description))
const pool=Object.entries(reference).filter(([id,x])=>!ids.includes(id)&&x.reviewed!==false&&x.ko&&features[id]?.description===x.source&&x.source&&!excluded.has(x.source)&&x.source.length<230&&x.ko.length<170)
 .map(([id,x])=>({...x,id,name:features[id].name,terms:words(x.source)}))
function examples(source){
 const terms=words(source)
 return pool.map(x=>({x,score:[...x.terms].filter(w=>terms.has(w)).length/Math.sqrt(x.terms.size||1)}))
 .sort((a,b)=>b.score-a.score).slice(0,3).map(v=>v.x)
}
return function prepare(r,variant){
 const chosen=examples(r.source)
 r.examples=chosen.map(x=>x.id)
 const protect=variant==='C'
 const rule=protect?' [[0]], [[1]] 같은 기호는 원문에 나온 횟수 그대로 번역문에 유지하세요.':''
 const turns=chosen.map(x=>{
  let {text,codes}=mask(x.source),ko=x.ko
  if(protect)codes.forEach((v,i)=>{ko=ko.replace(v,'[['+i+']]')})
  const use=protect&&codes.every((_,i)=>ko.includes('[['+i+']]'))
  return '<|im_start|>user\n기능명: '+x.name+'\n영어 원문: '+(use?text:x.source)+'<|im_end|>\n<|im_start|>assistant\n'+(use?ko:x.ko)+'<|im_end|>\n'
 }).join('')
 const {text,codes}=protect?mask(r.source):{text:r.source,codes:[]}
 r.codes=codes
 return '<|im_start|>system\n'+system+rule+'<|im_end|>\n'+turns+'<|im_start|>user\n기능명: '+r.name+'\n영어 원문: '+text+'<|im_end|>\n<|im_start|>assistant\n<think>\n\n</think>\n\n'
}
}
