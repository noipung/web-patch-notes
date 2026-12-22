import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const load=n=>JSON.parse(readFileSync(n+'.json','utf8'))
const {features,keys,releases,versions,time}=load('catalog')
const date=time.slice(0,10)
const metrics=load('metrics'),pub=load('publications'),anchors=load('anchors')
const {drafts}=load('platform'), {matches}=load('chromium')
const engine=load('engine-flags')
const issues=load('proposals')
const archived=load('bcd-samples'),legacy=load('legacy')
const desktop={chrome:'Chrome',firefox:'Firefox',safari:'Safari'}
const data={},stats={},missing={},pairs=[],allKeys=new Set()
const exact=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&d<=date
const safe=url=>typeof url==='string'&&/^https?:\/\/[^\s"'<>]+$/.test(url)
const score=v=>Number.isFinite(v)?+(100*v).toFixed(1):null
function check(field,id,ok,applicable=true){
 if(!applicable)return
 stats[field]??={count:0,total:0}
 stats[field].total++
 if(ok)stats[field].count++
 else (missing[field]??=[]).push(id)
}
const sampleMap=Map.groupBy(archived.records,r=>r.key)
function evidence(css,b,type){
 const found=[]
 for(const key of css){
  const v=keys[key]?.support[b]
  for(const row of [v].flat()){
   if(!row?.version_added||row.prefix||row.alternative_name)continue
   if(type==='flags'?row.flags?.length:!row.flags&&row.partial_implementation)
    found.push({key,start:row.version_added,stop:row.version_removed,flags:row.flags,notes:row.notes,version:versions[1]})
  }
  for(const r of sampleMap.get(key)||[])if(r.b===b&&r.type===type&&!r.prefix)found.push({...r,version:r.lastSample})
 }
 return found.filter((r,i)=>typeof r.start==='string'&&found.findIndex(s=>s.key===r.key&&s.start===r.start)===i)
}
const modOf=url=>url.match(/^https:\/\/(?:drafts\.csswg\.org\/|www\.w3\.org\/TR\/)([\w-]+)/)?.[1]
function publications(spec){
 const records=[]
 for(const url of spec){
  const mod=modOf(url),frag=new URL(url).hash.slice(1)
  if(!frag)continue
  for(const tr of pub[mod]||[]){
   if(!anchors[tr]?.matches?.includes(frag))continue
   const m=tr.match(/\/(WD|CRD?|REC)-.*-(\d{4})(\d{2})(\d{2})\/$/)
   if(!m)continue
   const node=m[1]==='WD'?1:m[1]==='REC'?3:2
   records.push([m.slice(2).join('-'),mod+' '+m[1]+' 발행본에서 문서 식별자 확인',tr+'#'+frag,'spec',node])
  }
 }
 return records.sort((a,b)=>a[0].localeCompare(b[0])).filter((r,i,a)=>a.findIndex(s=>s[4]===r[4])===i)
}
for(const [id,f] of Object.entries(features)){
 const m=metrics[id]||{},spec=f.spec.filter(safe),css=f.compat_features.filter(k=>k.startsWith('css.'))
 css.forEach(k=>allKeys.add(k))
 const mdn=[...new Set(css.map(k=>keys[k]?.mdn_url).filter(safe))]
 const url='https://webstatus.dev/features/'+id
 const api='https://api.webstatus.dev/v1/features/'+id
 const modules=[...new Set(spec.map(modOf).filter(k=>pub[k]))]
 const edits=spec.filter(u=>drafts[u.split('#')[0]]?.anchors.includes(u.split('#')[1]))
 const standards=publications(spec)
 const status=f.baseline||'limited'
 const events=[],notes=[],trials={},history=[...standards]
 const support=[],positions=(m.vendor_positions||[]).filter(v=>safe(v.url))
 const chromium=engine.evidence.filter(r=>r.id===id).sort((a,b)=>parseInt(a.version)-parseInt(b.version))
 const article=matches.filter(r=>r.official&&r.feature===id)
 const proposals=[...new Set(article.map(r=>r.proposal).filter(safe))]
 for(const r of article)if(exact(r.created?.slice(0,10)))history.push([r.created.slice(0,10),r.name+' · ChromeStatus 등록','https://chromestatus.com/feature/'+r.id,'dev',0])
 for(const [d,t] of [[f.baseline_low_date,'low'],[f.baseline_high_date,'high']])
  if(exact(d))events.push([d,'Baseline '+(t==='low'?'Newly':'Widely')+' available 도달',api,t])
 let dated=0
 for(const [b,name] of Object.entries(desktop)){
  const version=f.support[b],d=releases[b][version]
  const pair=id+'/'+b
  const flags=evidence(css,b,'flags'),partial=evidence(css,b,'partial')
  const wpt=score(m.wpt?.stable?.[b]?.score)
  support.push([name,version||null,wpt,score(m.wpt?.experimental?.[b]?.score)])
  if(exact(d)){
   dated++
   events.push([d,name+' '+version+'에서 기능 그룹 지원 시작',api,'browser',3])
  }
  for(const [rows,node,title] of [[flags,1,'실험 지원'],[partial,2,'부분 지원']]){
   for(const r of rows){
    const source='https://www.npmjs.com/package/@mdn/browser-compat-data/v/'+r.version
    const msg=name+' '+r.start+' · '+r.key+' '+title
    const desc=[msg,r.stop&&r.stop+'부터 이 기록 종료',r.flags?.map(x=>x.name).join(', '),r.notes].filter(Boolean).join(' · ')
    const at=releases[b][r.start]
    notes.push({name,node,key:r.key,version:r.start,desc,source})
    if(exact(at)){
     const prior=events.find(r=>r[0]===at&&r[4]===node&&r[1].startsWith(name+' '))
     if(!prior)events.push([at,msg,source,'browser',node])
     else prior[1]=name+' '+r.start+' · 세부 문법 '+notes.filter(n=>n.name===name&&n.node===node&&releases[b][n.version]===at).length+'개 '+title
    }
    if(node===1&&!trials[name])trials[name]=[String(r.start),desc,source]
   }
  }
  check('지원 버전 표기',pair,version)
  check('정확한 버전 출시일',pair,exact(d))
  check('버전 표기 중 정확한 출시일',pair,exact(d),!!version)
  if(b==='chrome'){
   const seen=new Set()
   for(const r of chromium){
    if(seen.has(r.name))continue
    seen.add(r.name)
    const desc=r.title+' · '+r.name+' 실험 설정 확인 (Chromium '+r.version+' 소스 표본)'
    notes.push({name,node:1,key:r.name,version:r.version,desc,source:r.source})
    trials[name]??=['Chrome '+parseInt(r.version),desc,r.source]
   }
  }
  check('실험 플래그 기록',pair,!!trials[name])
  check('부분 지원 기록',pair,partial.length)
  check('안정판 WPT',pair,wpt!=null)
  check('실험판 WPT',pair,Number.isFinite(m.wpt?.experimental?.[b]?.score))
  pairs.push({id,b,version,date:d,flags:notes.filter(r=>r.name===name&&r.node===1).length,partial:partial.length,wpt})
 }

 for(const link of proposals){
  const u=link.split('#')[0],item=issues[u]
  if(!item?.created)continue
  history.push([item.created,'관련 CSSWG 이슈 등록 · '+(item.title||u.split('/').at(-1)),u,'plan',1])
  for(const r of item.resolutions||[])history.push([r.date,'관련 이슈에 CSSWG 의결 기록 게시',r.url,'plan',2])
 }
 const usage=m.usage?.chrome?.daily
 const ratio=Number.isFinite(usage)?+(usage*100).toPrecision(4):null
 const checks={
 '원문 설명':f.description,'분류 그룹':f.group?.length,'명세 링크':spec.length,'MDN 문서':mdn.length,
 'BCD 연결':css.some(k=>keys[k]),'WebStatus 응답':m.feature_id===id,'Baseline 상태':f.baseline!==undefined,
 '데스크톱 1종 이상 출시일':dated>0,'데스크톱 3종 출시일':dated===3,
 'W3C 모듈 발행 이력':modules.length,'편집 초안 ID 일치':edits.length,'W3C 발행본 ID 일치':standards.length,
 'ChromeStatus 공식 연결':article.length,'ChromeStatus 등록일':history.some(r=>r[3]==='dev'),
 '최초 공개 제안 링크':proposals.length,'CSSWG 이슈 등록일':history.some(r=>r[3]==='plan'),
 'CSSWG 의결 댓글':history.some(r=>r[3]==='plan'&&r[4]===2),
 '개발사 입장 논의 링크':positions.length,'개발사 입장 표기':positions.some(p=>p.position),'Chromium 실험 설정 일치':chromium.length,'Chrome 일일 사용 지표':ratio!=null,
 '안정판 WPT 1종 이상':support.some(r=>r[2]!=null),'안정판 WPT 3종':support.every(r=>r[2]!=null),
 '실험 플래그 1종 이상':notes.some(r=>r.node===1),'부분 지원 1종 이상':notes.some(r=>r.node===2)
 }
 for(const [field,v] of Object.entries(checks))check(field,id,v)
 check('Newly 정확한 날짜',id,exact(f.baseline_low_date),!!f.baseline)
 check('Widely 정확한 날짜',id,exact(f.baseline_high_date),status==='high')
 // Only use pre-existing editorial material after measuring the automated results.
 const autoCount=history.length+events.length
 const old=legacy[id]
 if(old){
  for(const r of old.history)if(!history.some(e=>e[2]===r[2]||e[0]===r[0]&&e[3]===r[3]))history.push(r)
  for(const [b,r] of Object.entries(old.trials))if(r&&!trials[b])trials[b]=r
 }
 const misc=Object.entries(f.support).filter(([b])=>!desktop[b]).map(([b,v])=>[b,v,releases[b]?.[v]])
 data[id]={name:old?.name||f.name,description:old?.description||f.description,category:old?.category||f.group?.join(', ')||'CSS',status,
  autoCount,history,events,trials,support,usage:ratio,notes,css,technologies:[...new Set(f.compat_features.map(k=>k.split('.')[0]))],spec:spec[0],specs:spec,mdn,edits,modules,positions,proposals,misc,url,
  low:f.baseline_low_date,high:f.baseline_high_date,legacy:!!old}
}
assert.equal(Object.keys(data).length,Object.keys(features).length)
const detail={}
for(const [k,obj] of Object.entries(keys)){
 const versions=Object.values(obj.support).map(v=>[v].flat().filter(Boolean).map(s=>s.version_added?(String(s.version_added)+(s.flags?' 실험':s.partial_implementation?' 일부':'')+(s.version_removed?' → '+s.version_removed+' 제거':'')):'').filter(Boolean).join(', '))
 detail[k]=[...versions,obj.mdn_url||[obj.spec_url].flat().find(safe)||null,allKeys.has(k)]
}
const allEvents=Object.values(data).flatMap(f=>[...f.events,...f.history]).filter(r=>exact(r[0]))
const summary={failed:Object.values(anchors).filter(r=>r.error).length,date,versions,features:Object.keys(features).length,keys:Object.keys(keys).length,linked:Object.keys(keys).filter(k=>allKeys.has(k)).length,
 counts:Object.fromEntries(['limited','low','high'].map(t=>[t,Object.values(data).filter(f=>f.status===t).length])),
 autoEvents:Object.values(data).reduce((n,f)=>n+f.autoCount,0),events:allEvents.length,days:new Set(allEvents.map(r=>r[0])).size,stats}
writeFileSync('coverage.json',JSON.stringify({summary,missing,pairs},null,2)+'\n')
writeFileSync('data.js','const snapshot = '+JSON.stringify({date,data,summary,detail})+'\n')
console.log(summary)
