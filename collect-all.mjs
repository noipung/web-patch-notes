import {spawnSync} from 'node:child_process'
import {existsSync,readFileSync,writeFileSync,copyFileSync,mkdirSync,renameSync,unlinkSync,mkdtempSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {setTimeout as wait} from 'node:timers/promises'
const self=fileURLToPath(import.meta.url)
const root=fileURLToPath(new URL('.',import.meta.url))
const jobs=[
 ['harvest','웹 기능 · MDN · WebStatus · W3C 목록','catalog metrics publications harvest-log'],
 ['signals','Developer Signals · 종료 이슈 포함','signals'],
 ['chromium','ChromeStatus','chromium'],
 ['standards','기관별 명세 · 제안 목록','standards'],
 ['editions','TC39 연도판','editions'],
 ['platform','편집 초안','platform'],
 ['current','현행 명세','current-specs'],
 ['engine-flags','Chromium 실험 설정','engine-flags'],
 ['sample-bcd','과거 MDN 표본','bcd-samples'],
 ['proposals','GitHub 제안 이슈','proposals'],
 ['match-spec','W3C 발행본','anchors']
]
const historyJobs=['tc39','whatwg','w3c','bcd','bugs'].map((k,i)=>['history-'+k,['TC39 단계','WHATWG 원문','W3C 원문','MDN 변경 기록','Firefox · WebKit 이슈'][i],'history-'+k])
const args=process.argv.slice(2)
if(args[0]==='--child'){
 const job=args[1]
 if(![...jobs,...historyJobs].some(j=>j[0]===job))throw Error('unknown job')
 const request=globalThis.fetch
 let count=0
 globalThis.fetch=async(url,options={})=>{
  if(++count%25===0)console.log('  요청 '+count+'건')
  for(let n=0;n<3;n++){
   try{
    const response=await request(url,options)
    if(response.status<500||n===2)return response
    await response.body?.cancel()
   }catch(e){if(n===2||options.signal?.aborted)throw e}
   await wait(1000*(n+1))
  }
 }
 if(job==='current')process.argv.push('--current')
 await import('./'+(job.startsWith('history-')?'history-scan':job==='current'?'platform':job)+'.mjs')
}else{
 try{main()}catch(e){console.error('중단 · '+e.message);process.exitCode=1}
}
function main(){
 if(+process.versions.node.split('.')[0]<22)throw Error('Node.js 22 이상이 필요합니다.')
 const mode=args.includes('--only')?args[args.indexOf('--only')+1]:'all'
 if(args.includes('--help')){
  console.log('node collect-all.mjs [--check] [--force] [--only tc39|history|'+[...jobs,...historyJobs].map(j=>j[0]).join('|')+']')
  return
 }
 const check=args.includes('--check'),force=args.includes('--force')
 const tasks=mode==='history'?historyJobs:mode?.startsWith('history-')?historyJobs.filter(([k])=>k===mode):jobs.filter(([k])=>mode==='all'||mode===k||mode==='tc39'&&['editions','standards'].includes(k))
 if(!tasks.length||args.some(k=>!['--check','--only','--force',mode].includes(k)))throw Error('옵션 확인 · node collect-all.mjs --help')
 const outputs=['coverage.json','standards-coverage.json','web-coverage.md','data.js']
 const files=job=>job[2].split(' ').map(k=>k+'.json')
 const sources=[...jobs,...historyJobs].flatMap(files)
 const json=(path)=>JSON.parse(readFileSync(path,'utf8').replace(/^\uFEFF/,''))
 const old=json(join(root,'coverage.json')).summary
 const base=join(root,'.collection')
 mkdirSync(base,{recursive:true})
 const marker=join(base,mode+'.json')
 const resume=!check&&!force&&existsSync(marker)
 const state=resume?json(marker):{dir:mkdtempSync(join(base,check?'check-':'run-')).split(/[\\/]/).pop(),done:[]}
 if(!/^(check|run)-\w+$/.test(state.dir))throw Error('저장 경로 확인 필요')
 const dir=join(base,state.dir)
 const save=()=>writeFileSync(marker,JSON.stringify(state))
 if(!resume){
  for(const name of [...sources,'history-local.json','legacy.json','registry-cache.json']){
   const src=join(root,name)
   if(existsSync(src))copyFileSync(src,join(dir,name))
  }
  if(force&&!check)for(const k of ['anchors','proposals'])writeFileSync(join(dir,k+'.json'),'{}')
  if(!check)save()
 }
 function run(...args){
  const proc=spawnSync(process.execPath,args,{cwd:dir,stdio:'inherit'})
  if(proc.status!==0)throw Error('실행 실패 · '+args.at(-1)+' · 같은 명령으로 재개할 수 있습니다.')
 }
 const changed=[]
 if(!check)for(const [i,task] of tasks.entries()){
  const [job,title]=task
  console.log('['+(i+1)+'/'+tasks.length+'] '+title)
  changed.push(...files(task))
  if(state.done.includes(job)){console.log('  이전 완료 단계 사용');continue}
  run(self,'--child',job)
  for(const name of files(task)){
   const dst=join(dir,name),result=json(dst)
   const prev=existsSync(join(root,name))?json(join(root,name)):{}
   const field=({'standards.json':'records','editions.json':'editions','platform.json':'drafts','current-specs.json':'drafts'})[name]
   if(field){
    if(!Object.keys(result[field]).length)throw Error(name+' 수집 결과 없음')
    result[field]={...prev[field],...result[field]}
   }
   if(['metrics.json','publications.json','anchors.json','proposals.json'].includes(name)){
    for(const [k,v] of Object.entries(prev))if(!Object.hasOwn(result,k)||result[k].error&&!v.error)result[k]=v
   }
   if(['chromium.json','engine-flags.json','bcd-samples.json'].includes(name)){
    const key=({'chromium.json':'matches','engine-flags.json':'checked','bcd-samples.json':'samples'})[name]
    if(!result[key].length||result.errors.length&&result[key].length<(prev[key]?.length||0))throw Error(name+' 불완전 수집 · 원본 유지')
   }
   writeFileSync(dst,JSON.stringify(result)+'\n')
  }
  state.done.push(job)
  save()
 }
 console.log('사이트 생성 및 무결성 검사')
 run(join(root,'build.mjs'))
 run(join(root,'verify-catalog.mjs'))
 const next=json(join(dir,'coverage.json')).summary
 for(const k of ['features','keys','events'])console.log(k,old[k],'→',next[k])
 if(check){console.log('오프라인 검사 완료 · 사이트 변경 없음');return}
 if(next.features<old.features||next.keys<old.keys||next.events<old.events){
  state.done=[];save();throw Error('기존보다 데이터가 줄어 사이트 적용을 보류했습니다. '+dir)
 }
 if(mode.startsWith('history')){
  console.table(Object.fromEntries(Object.entries(next.stats).filter(([k])=>/Git 기록|구현 이슈|BCD Git/.test(k))))
  console.log('단계별 통계 · standards-coverage.json')
 }
 const backup=mkdtempSync(join(base,'backup-'))
 const published=[]
 try{
  for(const name of [...changed,...outputs]){
   const dest=join(root,name)
   if(existsSync(dest))copyFileSync(dest,join(backup,name))
   copyFileSync(join(dir,name),dest+'.collecting')
   renameSync(dest+'.collecting',dest)
   published.push(name)
  }
 }catch(e){
  for(const name of published.reverse()){
   const src=join(backup,name)
   if(existsSync(src))copyFileSync(src,join(root,name))
   else unlinkSync(join(root,name))
  }
  throw e
 }
 unlinkSync(marker)
 console.log('수집 및 사이트 적용 완료 · web-coverage.md')
 console.log('이전 자료 보관 위치',backup)
}
