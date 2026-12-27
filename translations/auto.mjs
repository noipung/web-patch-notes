import {readFileSync,writeFileSync,renameSync,appendFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createPrompt,mask} from './prompt.mjs'

export function pending(features,entries){
 return Object.keys(features).filter(id=>{
  const s=features[id].description
  return s?.trim() && !(entries[id]?.source===s && entries[id].ko)
 })
}

function intact(text,codes){
 // Count exact tokens, allowing Korean particles directly after identifiers.
 for(const token of new Set(codes)){
  const literal=token.replace(/[.*+?^$()|[\]\\]/g,'\\$&')
  const pattern=(/^\w/.test(token)?'(?<![a-zA-Z0-9_$])':'')+literal+(/\w$/.test(token)?'(?![a-zA-Z0-9_$])':'')
  if((text.match(new RegExp(pattern,'g'))??[]).length<codes.filter(t=>t===token).length)return false
 }
 return true
}

export async function translate(row,prepare,infer){
 const {codes}=mask(row.source)
 for(const mode of ['B','C']){
  const out=await infer(prepare(row,mode),mode)
  if(out.truncated||out.stopped_limit||out.stop_type==='limit')return
  let ko=out.content.trim()
  if(mode==='B'&&!intact(ko,codes))continue
  if(mode==='C'){
   if(!codes.every((_,i)=>ko.split('[['+i+']]').length===2))return
   ko=ko.replace(/\[\[(\d+)\]\]/g,(m,n)=>codes[n]??m)
  }
  if(!/[가-힣]/.test(ko)||/[\r\n\u0000-\u001f\u0400-\u04ff\u3040-\u30ff\u4e00-\u9fff�]|\[\[|\]\]|<\||<\/?think>|^(?:번역|한국어 번역|영어 원문|기능명)\s*:/.test(ko)||!intact(ko,codes))return
  return {source:row.source,ko,translator:'Qwen3-8B',variant:mode,reviewed:false}
 }
}

async function infer(prompt){
 const response=await fetch('http://127.0.0.1:8080/completion',{
  method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(120000),
  body:JSON.stringify({prompt,temperature:0,seed:42,n_predict:384,cache_prompt:true,stop:['<|im_end|>','<|im_start|>']})
 })
 if(!response.ok)throw Error('llama-server HTTP '+response.status)
 return response.json()
}

async function main(){
 const read=p=>JSON.parse(readFileSync(p,'utf8').replace(/^\uFEFF/,''))
 const path='translations/ko.json'
 const entries=read(path),{features}=read('catalog.json')
 const smoke=process.argv.includes('--smoke')
 const ids=smoke?['fetch','popover']:pending(features,entries)
 if(process.argv.includes('--count'))return console.log(ids.length)
 if(!ids.length)return
 const prepare=createPrompt(features,entries,ids,read('translations/glossary.json'))
 const stats={B:0,C:0,failed:0}
 const deadline=Date.now()+12*60*1000
 for(const id of ids){
  if(Date.now()>deadline)break
  const {name,description:source}=features[id]
  try{
   // The smoke test simulates a damaged first answer to exercise real C inference.
   const result=await translate({name,source},prepare,(prompt,mode)=>
    smoke&&id==='popover'&&mode==='B'?{content:'속성을 설정합니다.'}:infer(prompt))
   if(!result){stats.failed++;console.warn('Rejected',id);continue}
   stats[result.variant]++
   console.log(id,result.variant,smoke?result.ko:'')
   entries[id]=result
  }catch(error){
   console.warn(id,error.message)
   stats.failed++
   if(smoke)throw error
   if(error.name==='TimeoutError'||error.cause?.code==='ECONNREFUSED')break
  }
 }
 const summary='자동 번역 · 대상 '+ids.length+'개 · B '+stats.B+'개 · C '+stats.C+'개 · 미반영 '+(ids.length-stats.B-stats.C)+'개\n'
 console.log(summary)
 if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,summary)
 if(smoke){
  if(stats.B!==1||stats.C!==1)throw Error('Smoke test failed')
 }else if(stats.B+stats.C){
  writeFileSync(path+'.collecting',JSON.stringify(entries,null,2)+'\n')
  renameSync(path+'.collecting',path)
 }
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await main()
