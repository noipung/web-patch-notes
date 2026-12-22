import {readFileSync,existsSync} from 'node:fs'
const read=file=>JSON.parse(readFileSync(file+'.json','utf8').replace(/^\uFEFF/,''))
export const archive=Object.fromEntries(['tc39','whatwg','w3c','bcd','bugs'].map(k=>[k,existsSync('history-'+k+'.json')?read('history-'+k):null]))
const local=existsSync('history-local.json')?read('history-local'):{matches:{},proposals:{}}
export function localProposals(id,feature){
 return Object.entries(local.proposals[id]||{}).filter(([,v])=>feature.compat_features.includes(v.key)).map(([repo,v])=>({...v,repo}))
}
const cache=read('registry-cache')
const {records:live={},errors=[]}=existsSync('standards.json')?read('standards'):{}
const records={...cache.records,...live}
const {editions={},errors:editionErrors=[]}=existsSync('editions.json')?read('editions'):{}
const cached={...read('current-specs').drafts,...read('platform').drafts}
const issues=read('proposals')
export const paths={
 W3C:['ED','WD','CR','REC'],
 WHATWG:['이슈','PR','병합','현행 명세'],
 TC39:['0','1','2','2.7','3','4','연도판'],
 RFC:['초안','RFC 발행'],
 Wasm:['0','1','2','3','4','5','완료'],
 WICG:['제안','초안']
}
export const audit={full:existsSync('standards.json'),years:Object.keys(editions).length,errors:[...errors,...editionErrors],groups:{}}
const tcIndex=new Map(Object.entries(cache.tc))
for(const [url,md] of Object.entries(records)){
 if(!url.includes('/tc39/proposals/')||typeof md!=='string')continue
 const refs=new Map([...md.matchAll(/^\[([^\]]+)\]:\s*(\S+)/gm)].map(m=>[m[1],m[2]]))
 let stage=url.includes('finished-')?'4':url.match(/stage-(\d)/)?.[1]
 for(const line of md.split('\n')){
  const section=line.match(/^#+\s+Stage (\d(?:\.7)?)/i)
  if(section)stage=section[1]
  if(!stage||!line.includes('|'))continue
  const expanded=line.replace(/\]\[([^\]]+)\]/g,(_,k)=>']('+(refs.get(k)||'')+')')
  for(const m of expanded.matchAll(/github\.com\/tc39\/(proposal-[\w-]+)/gi))tcIndex.set(m[1].toLowerCase(),{stage,url})
 }
}
export function timelines(spec,proposals,standards,history,links=[],id){
 const out={}
 const linked=links.length===1&&!spec.some(u=>/\/proposal-[\w-]+/.test(u))?links[0]:null
 const git={}
 const group=k=>out[k]??=Array(paths[k].length).fill(null)
 const put=(k,i,d,msg,url)=>{
  const rows=group(k)
  if(i<0||!url)return
  if(!rows[i]||d&&(!rows[i][0]||d<rows[i][0]))rows[i]=[d,msg,url]
 }
 for(const u of [...spec,...proposals]){
  const {hostname:h,pathname:p}=new URL(u)
  const doc=records[u.split('#')[0]]
  const match=doc?.matches?.includes(u)||cached[u.split('#')[0]]?.anchors.includes(u.split('#')[1])
  const org=h==='github.com'?p.split('/')[1].toLowerCase():''
  if(h.endsWith('.spec.whatwg.org')||org==='whatwg'){
   group('WHATWG')
   const issue=u.match(/^https:\/\/github\.com\/whatwg\/[\w-]+\/issues\/\d+/)?.[0]
   if(issues[issue]?.created)put('WHATWG',0,issues[issue].created,'연결된 WHATWG 이슈 등록',issue)
   const pr=p.match(/^\/(whatwg\/[\w-]+)\/pull\/(\d+)/)
   const row=pr&&records['https://api.github.com/repos/'+pr[1]+'/pulls/'+pr[2]]
   if(pr)put('WHATWG',1,row?.created_at?.slice(0,10)||'','WHATWG PR 연결',u)
   if(row?.merged_at)put('WHATWG',2,row.merged_at.slice(0,10),'WHATWG PR 병합',row.html_url)
   if(match||doc&&!u.includes('#'))put('WHATWG',3,'',match?'Living Standard에서 식별자 확인':'Living Standard 문서 링크 확인',u)
  }
  if(h==='tc39.es'||org==='tc39'){
   group('TC39')
   const repo=p.match(/\/(proposal-[\w-]+)/i)?.[1]?.toLowerCase()
   const tc=tcIndex.get(repo)
   if(tc)put('TC39',paths.TC39.indexOf(tc.stage),'',repo+' · 공식 제안 목록 Stage '+tc.stage,tc.url)
   for(const [url,targets] of Object.entries(editions))if(targets.includes(u)){
    put('TC39',6,url.split('/')[4],'조사한 연도판 중 동일한 절 ID가 처음 확인된 판입니다. 단계 승인일과 다를 수 있습니다.',url+'#'+u.split('#')[1])
    break
   }
  }
  if(h==='tc39.es'||org==='tc39'){
   const repo=p.match(/\/(proposal-[\w-]+)/i)?.[1]?.toLowerCase()||linked?.repo
   for(const [stage,[d,url]] of Object.entries(archive.tc39?.entries[repo]||{})){
    const i=paths.TC39.indexOf(stage)
    if(i<0)continue
    const msg=(linked?linked.key+' · ':'')+repo+' · Stage '+stage+' 목록에서 처음 확인'
    put('TC39',i,d,msg,url)
    if(!history.some(e=>e[2]===url&&e[1]===msg))history.push([d,msg,url,'spec',i,'TC39'])
   }
  }
  if(!spec.includes(u))continue
  const extra=local.matches[u]
  if(extra){
   const k=extra.repo.split('/')[0]
   if(!git[k]||extra.date<git[k][0])git[k]=[extra.date,'https://github.com/'+extra.repo+'/commit/'+extra.sha,extra.file,extra.reason+' · '+u.split('#')[1]]
  }
  for(const k of ['whatwg','w3c']){
   const row=archive[k]?.entries[u]
   if(row&&(!git[k]||row[0]<=git[k][0]))git[k]=row
  }
  if(['drafts.csswg.org','drafts.css-houdini.org','w3c.github.io','www.w3.org','svgwg.org','webassembly.github.io','gpuweb.github.io','immersive-web.github.io','webaudio.github.io','webmachinelearning.github.io'].includes(h)||org==='w3c'){
   group('W3C')
   if(match&&h!=='www.w3.org'&&!/Community Group/i.test(doc?.type||''))put('W3C',0,'','편집 문서에서 같은 ID 확인',u)
  }
  if(h==='wicg.github.io'||org==='wicg'){
   group('WICG')
   if(org==='wicg')put('WICG',0,'','기능에 연결된 WICG 저장소',u)
   if(match||doc&&!u.includes('#'))put('WICG',1,'','WICG 초안 확인',u)
  }
  if(org==='webassembly'){
   group('Wasm')
   const key=p.match(/\/proposals\/([^/]+)/)?.[1]
   const url='https://raw.githubusercontent.com/WebAssembly/proposals/main/proposals.json'
   const wasm=records[url]?.proposals||{}
   const w=wasm[key]||Object.values(wasm).find(v=>v.url===u||u.startsWith(v.url+'/')&&v.url!=='https://github.com/WebAssembly/spec'||key&&v.url?.toLowerCase()==='https://github.com/webassembly/'+key.toLowerCase())
   const meeting=w?.meeting_notes
   if(/^\d{4}-\d\d-\d\d$/.test(meeting?.date)&&meeting.url?.startsWith('https://github.com/WebAssembly/meetings/')&&!history.some(r=>r[2]===meeting.url))
    history.push([meeting.date,w.name+' · WebAssembly 공식 제안 목록에 연결된 회의록',meeting.url,'plan',1])
   if(w?.phase==='finished')put('Wasm',6,'',w.name+' · Finished',url)
   if(Number.isInteger(w?.phase)&&w.phase<=5)put('Wasm',w.phase,'',w.name+' · Phase '+w.phase,url)
  }
  const rfc=p.match(/rfc(\d+)/i)
  if(rfc&&['www.rfc-editor.org','httpwg.org'].includes(h)){
   group('RFC')
   const url='https://www.rfc-editor.org/rfc/rfc'+rfc[1]+'.json',r=records[url]
   if(r?.draft)put('RFC',0,'',r.draft,url)
   if(r?.pub_date)put('RFC',1,r.pub_date,'RFC '+rfc[1]+' · '+r.status,url)
  }
 }
 const part=local.components?.[id]
 if(!git.w3c&&part&&spec.includes(part.spec))put('W3C',0,part.date,'MDN 세부 문법 대조 · '+part.key+' · '+part.reason+' · '+part.path,'https://github.com/w3c/csswg-drafts/commit/'+part.sha)
 if(git.w3c)put('W3C',0,git.w3c[0],(git.w3c[3]||'편집 원문에서 ID 추가를 처음 확인')+' · '+git.w3c[2],git.w3c[1])
 if(git.whatwg)put('WHATWG',3,git.whatwg[0],(git.whatwg[3]||'명세 원문에서 ID 추가를 처음 확인')+' · '+git.whatwg[2],git.whatwg[1])
 for(const r of standards)put('W3C',r[4],...r.slice(0,3))
 for(const [name,rows] of Object.entries(out)){
  const stat=audit.groups[name]??={total:0,any:0,dated:0,steps:paths[name].map(()=>0)}
  stat.total++
  if(rows.some(Boolean))stat.any++
  if(rows.some(r=>r?.[0]))stat.dated++
  rows.forEach((r,i)=>{
   if(!r)return
   stat.steps[i]++
   if((name==='WHATWG'&&i>0||name==='W3C'&&i===0)&&/^\d{4}-\d\d-\d\d$/.test(r[0]))history.push([...r,'spec',i,name])
  })
 }
 return out
}
