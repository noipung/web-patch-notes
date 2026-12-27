import {readSnapshots} from './git-snapshots.mjs'
import {spawn,execFileSync} from 'node:child_process'
import {createInterface} from 'node:readline'
import {existsSync,readFileSync,writeFileSync,mkdirSync,renameSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {once} from 'node:events'

const load=k=>JSON.parse(readFileSync(k+'.json','utf8'))
const {features,keys,time}=load('catalog')
const cutoff=time?.slice(0,10)||'9999-12-31'
process.env.GIT_TERMINAL_PROMPT='0'
process.env.GCM_INTERACTIVE='Never'
const cache=resolve('../history-cache')
mkdirSync(cache,{recursive:true})
const save=(path,obj)=>{
 writeFileSync(path+'.tmp',JSON.stringify(obj)+'\n')
 renameSync(path+'.tmp',path)
}
const git=(cwd,...args)=>execFileSync('git',args,{cwd,encoding:'utf8',stdio:['ignore','pipe','inherit'],maxBuffer:128*1024*1024}).trim()
function repository(repo){
 const dir=join(cache,repo.replace('/','-'))
 if(process.env.WEB_HISTORY_FIXTURE&&!existsSync(dir))throw Error('fixture missing')
 const remote='https://github.com/'+repo+'.git'
 console.log('  Git · '+repo)
 if(!existsSync(dir))git(cache,'clone','--single-branch','--no-tags','--bare',remote,dir)
 else if(!process.env.WEB_HISTORY_FIXTURE)git(dir,'fetch','--no-tags',remote,'+HEAD:refs/history/latest')
 const rev=git(dir,'rev-parse',existsSync(join(dir,'FETCH_HEAD'))?'FETCH_HEAD':'HEAD')
 return {dir,rev}
}
const stamp=(ts)=>new Date(Number(ts)*1000).toISOString().slice(0,10)
const link=(repo,rev)=>'https://github.com/'+repo+'/commit/'+rev

// Read changed files on the default branch without checking out or executing repository code.
const snapshots=(repo,glob,visit)=>readSnapshots(repository(repo),glob,visit,cutoff)
async function tc(){
 const repo='tc39/proposals',entries={}
 const meta=await snapshots(repo,['*.md'],({path,date,sha},text)=>{
  if(!/^(ecma402\/)?(readme|stage-[0-4](?:\.7)?-proposals|finished-proposals)\.md$/i.test(path))return
  const refs=new Map([...text.matchAll(/^\s*\[([^\]]+)\]:\s*(\S+)/gm)].map(m=>[m[1].toLowerCase(),m[2]]))
  let stage=path.includes('finished-')?'4':path.match(/stage-(\d(?:\.7)?)/)?.[1]
  for(const line of text.split('\n')){
   if(/^#+\s/.test(line)&&/readme/i.test(path))stage=line.match(/^#+\s+Stage (\d(?:\.7)?)\b/i)?.[1]
   if(!stage||!line.includes('|'))continue
   const cell=line.replace(/^\s*\|/,'').split('|')[0].replace(/\]\[([^\]]+)\]/g,(_,k)=>']('+(refs.get(k.toLowerCase())||'')+')')
   const key=cell.match(/github\.com\/tc39\/(proposal-[\w-]+)/i)?.[1]?.toLowerCase()
   if(key)(entries[key]??={})[stage]??=[date,link(repo,sha)]
  }
 })
 return {meta,entries}
}
async function bcd(){
 const repo='mdn/browser-compat-data',found=new Map()
 let invalid=0
 const meta=await snapshots(repo,['*.json'],({date,sha},text)=>{
  if(!/"(flags|partial_implementation)"/.test(text))return
  let obj
  try{obj=JSON.parse(text)}catch{invalid++;return}
  function scan(o,path){
   if(!o||typeof o!=='object')return
   if(o.__compat&&Object.hasOwn(keys,path)){
    for(const b of ['chrome','firefox','safari'])for(const row of [o.__compat.support?.[b]].flat()){
     if(typeof row?.version_added!=='string'||row.prefix||row.alternative_name)continue
     const type=row.flags?.length?'flags':row.partial_implementation?'partial':null
     if(!type)continue
     const k=[path,b,type,row.version_added].join('/')
     if(!found.has(k))found.set(k,{key:path,b,type,start:row.version_added,stop:row.version_removed,flags:row.flags,notes:row.notes,date,source:link(repo,sha)})
    }
   }
   for(const [k,v] of Object.entries(o))if(k!=='__compat')scan(v,path?path+'.'+k:k)
  }
  scan(obj,'')
 })
 return {meta,invalid,records:[...found.values()]}
}

async function specs(kind){
 const repos=new Map()
 for(const f of Object.values(features))for(const u of f.spec){
  const {hostname,hash,pathname}=new URL(u)
  const id=hash.slice(1)
  if(!id||id.startsWith('ref-for-'))continue
  const module=pathname.split('/')[1]
  let repo
  if(kind==='whatwg'&&hostname.endsWith('.spec.whatwg.org')){
   const slug=hostname.split('.')[0]
   if(!['html','dom','fetch','streams','url','encoding','xhr','fullscreen','storage','console','websockets','notifications','compat','webidl','fs','compression','urlpattern'].includes(slug))continue
   repo='whatwg/'+slug
  }
  if(kind==='w3c'&&hostname==='drafts.csswg.org')repo='w3c/csswg-drafts'
  if(kind==='w3c'&&hostname==='w3c.github.io'&&/^[\w-]+$/.test(module))repo='w3c/'+module
  if(!repo)continue
  if(!repos.has(repo))repos.set(repo,new Map())
  const k=(repo==='w3c/csswg-drafts'?module+'/':'')+id
  const map=repos.get(repo)
  if(!map.has(k))map.set(k,[])
  map.get(k).push(u)
 }
 const entries={},errors=[],meta={}
 for(const [repo,targets] of repos){
  const checkpoint=join(cache,repo.replace('/','-')+'.json')
  try{
   const {dir,rev}=repository(repo)
   const signature=JSON.stringify([cutoff,...targets])
   const prev=existsSync(checkpoint)&&JSON.parse(readFileSync(checkpoint))
   if(prev&&prev.rev===rev&&prev.signature===signature){Object.assign(entries,prev.rows);meta[repo]=rev;continue}
   const rows={}
   const proc=spawn('git',['log','--first-parent','--reverse','--no-renames','--format=@%H %ct','-U0',rev,'--','source','*.bs','*.html','*.src.html'],{cwd:dir,stdio:['ignore','pipe','inherit']})
   const exit=once(proc,'close')
   let date,sha,file
   for await(const line of createInterface({input:proc.stdout,crlfDelay:Infinity})){
    if(line.startsWith('@')&&!line.startsWith('@@')){
     const [h,t]=line.slice(1).split(' ');sha=h;date=stamp(t)
    }else if(line.startsWith('+++ b/'))file=line.slice(6)
    else if(line.startsWith('+')&&date<=cutoff&&file&&!/(^|\/)(out|build|tests?|examples?|node_modules)\//i.test(file)){
     for(const match of line.matchAll(/(?:^|[\s<])id\s*=\s*["']?([A-Za-z0-9_:.-]+)/gi)){
      const k=(repo==='w3c/csswg-drafts'?file.split('/')[0]+'/':'')+match[1]
      for(const u of targets.get(k)||[])rows[u]??=[date,link(repo,sha),file]
     }
    }
   }
   if((await exit)[0])throw Error('git log failed')
   save(checkpoint,{rev,signature,rows})
   Object.assign(entries,rows);meta[repo]=rev
  }catch(e){
   errors.push([repo,e.message.slice(0,150)])
   if(errors.length>=3&&!Object.keys(meta).length)throw Error(kind+' 저장소 접근 실패')
  }
 }
 if(!Object.keys(meta).length)throw Error(kind+' 수집 결과 없음')
 return {meta,entries,errors}
}

async function bugs(){
 const entries={},errors=[]
 for(const [browser,host,pattern] of [
  ['firefox','bugzilla.mozilla.org',/^https:\/\/bugzil\.la\/(\d+)$/],
  ['safari','bugs.webkit.org',/^https:\/\/webkit\.org\/b\/(\d+)$/]
 ]){
  const ids=new Set()
  for(const [k,obj] of Object.entries(keys))for(const row of [obj.support[browser]].flat()){
   for(const url of [row?.impl_url].flat()){
    const id=typeof url==='string'&&url.match(pattern)?.[1]
    if(!id)continue
    ids.add(id)
    const item=(entries[browser]??={})[id]??={keys:[],url:'https://'+host+'/show_bug.cgi?id='+id}
    if(!item.keys.includes(k))item.keys.push(k)
   }
  }
  const prior=process.argv.includes('--weekly')&&existsSync('history-bugs.json')?load('history-bugs').entries[browser]:{}
  const queue=[...ids].filter(id=>{
   if(!prior?.[id]?.date)return true
   entries[browser][id].date=prior[id].date
   return false
  })
  console.log('  '+host+' · '+queue.length+'건')
  while(queue.length){
   const batch=queue.splice(0,30)
   try{
    const url='https://'+host+'/rest/bug?id='+batch.join(',')+'&include_fields=id,creation_time&permissive=1'
    const r=await fetch(url,{signal:AbortSignal.timeout(20000)})
    if(!r.ok){
     if([403,429].includes(r.status)){errors.push([host,r.status,batch.length+queue.length]);break}
     throw Error(r.status)
    }
    const json=await r.json()
    for(const row of json.bugs||[])if(batch.includes(String(row.id))&&row.creation_time)entries[browser][row.id].date=row.creation_time.slice(0,10)
    const missing=batch.filter(id=>!entries[browser][id].date)
    if(missing.length)errors.push([host,'no date',missing])
   }catch(e){errors.push([host,e.message,batch])}
   await wait(500)
  }
 }
 return {entries,errors}
}
const job=process.argv[3]
const run={ 'history-tc39':tc,'history-bcd':bcd,'history-bugs':bugs,'history-w3c':()=>specs('w3c'),'history-whatwg':()=>specs('whatwg') }
if(!Object.hasOwn(run,job))throw Error('node collect-all.mjs --only history')
const result=await run[job]()
if(job==='history-bcd'&&!result.records.length||job!=='history-bcd'&&!Object.keys(result.entries).length)throw Error(job+' 결과가 비어 있습니다.')
if(existsSync(job+'.json')&&result.errors?.length){
 const old=load(job)
 if(job==='history-bugs'){
  for(const [b,rows] of Object.entries(result.entries))for(const [id,item] of Object.entries(rows))item.date??=old.entries[b]?.[id]?.date
 }else result.entries={...old.entries,...result.entries}
}
save(job+'.json',result)
console.log(job,result.records?.length??Object.keys(result.entries).length,'오류',result.errors?.length||0)
