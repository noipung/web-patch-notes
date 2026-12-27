import {createPrompt} from './prompt.mjs'
import {readFileSync,writeFileSync,appendFileSync} from 'node:fs'
import {setTimeout as sleep} from 'node:timers/promises'

const load=file=>JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,''))
const {features}=load('catalog.json')
const glossary=load('translations/glossary.json')
const ids=['has','anchor-positioning','text-wrap-balance','container-queries','nesting','subgrid',
 'dialog','popover','details','picture','inert',
 'temporal','promise-allsettled','array-at','structured-clone',
 'fetch','webgpu','view-transitions','intersection-observer','web-locks']
const model=process.env.MODEL||'Qwen3-4B'
const gemma=model==='TranslateGemma-4B'
const system=`웹 개발자를 위한 패치노트 번역가입니다. 영어 설명을 정확하고 자연스러운 한국어 합니다체로 번역하세요. 기능명은 문맥 참고용입니다. 기능명, 코드, HTML 태그, API 이름, 속성과 함수의 철자와 대소문자는 그대로 보존하세요. 원문의 조건과 예외를 생략하거나 새로운 정보를 추가하지 마세요. 제목, 부연 설명, 마크다운 없이 번역문만 출력하세요. 용어집: ${JSON.stringify(glossary)}`
const variant=process.env.VARIANT||'A'
const reference=load('translations/ko.json')
const prepare=createPrompt(features,reference,ids,glossary)
const url='http://127.0.0.1:8080'
const samples=ids.map(id=>({id,name:features[id].name,source:features[id].description}))
if(process.argv.includes('--check')){
 if(samples.some(r=>!r.source)||new Set(ids).size!==20)throw Error('Invalid sample')
 if(variant!=='A') for(const r of samples){prepare(r,variant); console.log(r.id,r.codes,r.examples)}
 console.log(samples.length,'samples')
 process.exit()
}
const start=Date.now()
for(let n=0;n<90;n++){
 if(await fetch(url+'/health').then(r=>r.ok).catch(()=>false))break
 await sleep(1000)
}
const ready=Date.now()
for(const r of samples){
 const prompt=variant!=='A'?prepare(r,variant):gemma?`<start_of_turn>user
You are a professional English (en) to Korean (ko) translator. Your goal is to accurately convey the meaning and nuances of the original English text while adhering to Korean grammar, vocabulary, and cultural sensitivities.
Produce only the Korean translation, without any additional explanations or commentary. Please translate the following English text into Korean:


${r.source}<end_of_turn>
<start_of_turn>model
`:`<|im_start|>system
${system}<|im_end|>
<|im_start|>user
기능명: ${r.name}
영어 원문: ${r.source}<|im_end|>
<|im_start|>assistant
<think>

</think>

`
 const t=Date.now()
 const response=await fetch(url+'/completion',{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({prompt,temperature:0,seed:42,n_predict:384,cache_prompt:true,stop:gemma?['<end_of_turn>','<start_of_turn>']:['<|im_end|>','<|im_start|>']})})
 if(!response.ok)throw Error(await response.text())
 const out=await response.json()
 r.raw=out.content.trim()
 r.translation=r.raw.replace(/\[\[(\d+)\]\]/g,(m,n)=>r.codes?.[n]??m)
 r.valid=!out.truncated&&!r.translation.includes('[[')&&(r.codes??[]).every((_,i)=>r.raw.split('[['+i+']]').length===2)
 r.ms=Date.now()-t
 r.tokens=out.tokens_predicted
 r.truncated=out.stopped_limit||out.stop_type==='limit'
 console.log(r.id,r.ms,r.tokens)
}
const elapsed=Date.now()-ready

for(const r of samples){
 if(reference[r.id]?.source!==r.source)throw Error('Reference changed: '+r.id)
 r.existing=reference[r.id].ko
}
const result={variant,model:model+'-Q4_K_M',runtime:'llama.cpp b13729',downloadSeconds:Number(process.env.DOWNLOAD_SECONDS),startupMs:ready-start,elapsedMs:elapsed,samples}
writeFileSync('comparison.json',JSON.stringify(result,null,2))
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('|','&#124;').replaceAll('\n','<br>')
const report=['# '+variant+' '+model+' 한국어 번역 비교',`다운로드 ${result.downloadSeconds}초 · 준비 ${result.startupMs}ms · 20개 추론 ${elapsed}ms`,'','기능 | 영어 원문 | 기존 번역 | 모델 번역 | ms','---|---|---|---|---:']
for(const r of samples)report.push([r.name,r.source,r.existing,r.translation,String(r.ms)].map(escape).join(' | '))
appendFileSync(process.env.GITHUB_STEP_SUMMARY,report.join('\n')+'\n')
