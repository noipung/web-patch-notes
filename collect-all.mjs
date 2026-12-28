import {isDeepStrictEqual} from 'node:util'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {readdirSync,rmdirSync,existsSync,readFileSync,writeFileSync,copyFileSync,mkdirSync,renameSync,unlinkSync,mkdtempSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {setTimeout as wait} from 'node:timers/promises'
const self=fileURLToPath(import.meta.url)
const root=fileURLToPath(new URL('.',import.meta.url))
const jobs=[
 ['harvest','웹 기능 · MDN · WebStatus · W3C 목록','catalog metrics publications harvest-log'],
 ['samsung','삼성 인터넷 지원 기록','samsung'],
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
const schedules={
 daily:['harvest','samsung','signals','chromium'],
 weekly:['harvest','chromium','standards','editions','platform','current','proposals','match-spec','history-bugs']
}
const args=process.argv.slice(2)
const period=Object.keys(schedules).find(k=>args.includes('--'+k))
const scheduled=period&&schedules[period]
if(args[0]==='--child'){
 const job=args[1]
 if(![...jobs,...historyJobs].some(j=>j[0]===job))throw Error('unknown job')
 const request=globalThis.fetch
 let count=0
 globalThis.fetch=async(url,options={})=>{
  // Send the Actions token only to GitHub's API for public issue and PR reads.
  if(process.env.COLLECTION_TOKEN&&new URL(url).origin==='https://api.github.com'){
   options={...options,headers:{...options.headers,Authorization:'Bearer '+process.env.COLLECTION_TOKEN}}
  }
  for(let n=0;n<3;n++){
   if(++count%25===0)console.log('  요청 '+count+'건')
   try{
    const response=await request(url,options)
    if(response.status<500||n===2)return response
    await response.body?.cancel()
   }catch(e){if(n===2||options.signal?.aborted)throw e}
   await wait(1000*(n+1))
  }
 }
 if(period){
  const {conditional}=await import('./conditional.mjs')
  globalThis.fetch=conditional(globalThis.fetch,join(root,'.collection','http'),job)
 }
 if(job==='current')process.argv.push('--current')
 await import('./'+(job.startsWith('history-')?'history-scan':job==='current'?'platform':job)+'.mjs')
 console.log('  네트워크 요청',count)
}else{
 try{main()}catch(e){console.error('중단 · '+e.message);process.exitCode=1}
}
function main(){
 if(+process.versions.node.split('.')[0]<22)throw Error('Node.js 22 이상이 필요합니다.')
 const mode=period||(args.includes('--only')?args[args.indexOf('--only')+1]:'all')
 if(args.includes('--help')){
  console.log('node collect-all.mjs [--daily|--weekly] [--check] [--force] [--only tc39|history|'+[...jobs,...historyJobs].map(j=>j[0]).join('|')+']')
  return
 }
 const check=args.includes('--check'),force=args.includes('--force')
 const tasks=scheduled?scheduled.map(k=>{
  if(k==='harvest')return period==='daily'?[k,'웹 기능 · MDN','catalog']:[k,'WebStatus · W3C 목록','metrics publications harvest-log']
  return [...jobs,...historyJobs].find(j=>j[0]===k)
 }):mode==='history'?historyJobs:mode?.startsWith('history-')?historyJobs.filter(([k])=>k===mode):jobs.filter(([k])=>mode==='all'||mode===k||mode==='tc39'&&['editions','standards'].includes(k))
 if(period&&(args.includes('--only')||args.includes('--daily')&&args.includes('--weekly')))throw Error('수집 주기는 한 번에 하나만 선택하세요.')
 if(!tasks.length||args.some(k=>!['--check','--only','--force',mode,'--daily','--weekly'].includes(k)))throw Error('옵션 확인 · node collect-all.mjs --help')
 const outputs=['coverage.json','standards-coverage.json','web-coverage.md','data.js','link-queue.json']
 const files=job=>job[2].split(' ').map(k=>k+'.json')
 const sources=[...jobs,...historyJobs].flatMap(files)
 const json=(path)=>JSON.parse(readFileSync(path,'utf8').replace(/^\uFEFF/,''))
 const old=json(join(root,'coverage.json')).summary
 const base=join(root,'.collection')
 mkdirSync(base,{recursive:true})
 const marker=join(base,mode==='samsung'?'samsung-run.json':mode+'.json')
 const stamp=join(base,mode+'-last.json')
 const fingerprint=()=>{
  const h=createHash('sha256')
  for(const name of [...new Set([...tasks.flatMap(files).filter(name=>name!=='chromium.json'),'catalog.json','chromium.json','translations/ko.json','translations/links.json','link-review.mjs','documentation.mjs'])]){
   const path=join(root,name)
   if(existsSync(path))h.update(readFileSync(path))
  }
  return h.digest('hex')
 }
 // Day boundaries use UTC. 1970-01-01 was a Thursday, so shift by three days for Monday.
 const cycle=Math.floor((Date.now()/86400000+(period==='weekly'?3:0))/(period==='weekly'?7:1))
 if(period&&!force&&!check&&!existsSync(marker)&&existsSync(stamp)){
  const last=json(stamp)
  if(last.cycle===cycle&&last.hash===fingerprint()){
   console.log(mode,'이번 주기 수집 완료 · 요청 0건 · 변경 없음')
   return
  }
 }
 const resume=!check&&!force&&existsSync(marker)&&(!period||json(marker).input===fingerprint())
 const state=resume?json(marker):{dir:mkdtempSync(join(base,check?'check-':'run-')).split(/[\\/]/).pop(),done:[],input:period?fingerprint():undefined}
 if(!/^(check|run)-\w+$/.test(state.dir))throw Error('저장 경로 확인 필요')
 const dir=join(base,state.dir)
 const save=()=>writeFileSync(marker,JSON.stringify(state))
 if(!resume){
  for(const name of [...sources,'history-local.json','legacy.json','registry-cache.json']){
   const src=join(root,name)
   if(existsSync(src))copyFileSync(src,join(dir,name))
  }
  if(force&&!check&&!period)for(const k of ['anchors','proposals'])writeFileSync(join(dir,k+'.json'),'{}')
  if(!check)save()
 }
 function run(...args){
  const proc=spawnSync(process.execPath,args,{cwd:dir,stdio:'inherit'})
  if(proc.status!==0)throw Error('실행 실패 · '+args.at(-1)+' · 같은 명령으로 재개할 수 있습니다.')
 }
 const differs=name=>!existsSync(join(root,name))||!readFileSync(join(root,name)).equals(readFileSync(join(dir,name)))
 const changed=[]
 if(!check)for(const [i,task] of tasks.entries()){
  const [job,title]=task
  console.log('['+(i+1)+'/'+tasks.length+'] '+title)
  changed.push(...files(task))
  if(state.done.includes(job)){console.log('  이전 완료 단계 사용');continue}
  run(self,'--child',job,...(period?['--'+period]:[]))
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
   if(period&&name==='harvest-log.json'&&JSON.stringify(prev.errors)===JSON.stringify(result.errors))result.time=prev.time
   if(period&&existsSync(join(root,name))&&isDeepStrictEqual(result,prev))copyFileSync(join(root,name),dst)
   else if(name!=='signals.json'&&name!=='samsung.json')writeFileSync(dst,JSON.stringify(result)+'\n')
  }
  state.done.push(job)
  save()
 }
 if(period){
  const catalog=json(join(dir,'catalog.json'))
  const today=new Date().toISOString()
  if(catalog.time.slice(0,10)<today.slice(0,10)&&changed.some(differs)){
   catalog.time=today
   writeFileSync(join(dir,'catalog.json'),JSON.stringify(catalog)+'\n')
   changed.push('catalog.json')
  }
 }
 console.log('사이트 생성 및 무결성 검사')
 run(join(root,'build.mjs'))
 run(join(root,'verify-catalog.mjs'))
 const next=json(join(dir,'coverage.json')).summary
 for(const k of ['features','keys','events'])console.log(k,old[k],'→',next[k])
 function cleanStaging(){
  for(const name of new Set([...sources,...outputs,'history-local.json','legacy.json','registry-cache.json'])){
   const path=join(dir,name)
   if(existsSync(path))unlinkSync(path)
  }
  if(!readdirSync(dir).length)rmdirSync(dir)
 }
 if(check){cleanStaging();console.log('오프라인 검사 완료 · 사이트 변경 없음');return}
 if(period&&state.input!==fingerprint())throw Error('수집 중 원본이 바뀌어 적용하지 않았습니다. 다시 실행하세요.')
 if(next.features<old.features||next.keys<old.keys||next.events<old.events){
  state.done=[];save();throw Error('기존보다 데이터가 줄어 사이트 적용을 보류했습니다. '+dir)
 }
 if(mode.startsWith('history')){
  console.table(Object.fromEntries(Object.entries(next.stats).filter(([k])=>/Git 기록|구현 이슈|BCD Git/.test(k))))
  console.log('단계별 통계 · standards-coverage.json')
 }
 const updates=[...new Set([...changed,...outputs])].filter(differs)
 console.log('변경 파일',updates.length,updates.join(', '))
 const backup=updates.length&&mkdtempSync(join(base,'backup-'))
 const published=[]
 try{
  for(const name of updates){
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
 if(backup)console.log('이전 자료 보관 위치',backup)
 if(period){
  run(join(root,'translation-status.mjs'))
  cleanStaging()
  writeFileSync(stamp,JSON.stringify({cycle,hash:fingerprint()}))
 }
}
