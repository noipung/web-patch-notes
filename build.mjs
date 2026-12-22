import {korean} from './translation-status.mjs'
import {timelines,paths,audit,archive,localProposals} from './tracks.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const load=n=>JSON.parse(readFileSync(n+'.json','utf8'))
const {features,keys,releases,versions,time}=load('catalog')
const date=time.slice(0,10)
const metrics=load('metrics'),pub=load('publications'),anchors=load('anchors')
const {drafts}=load('platform'), {matches}=load('chromium')
const current=load('current-specs')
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
const sampleMap=Map.groupBy([...archived.records,...(archive.bcd?.records||[])],r=>r.key)
const byBrowser={}
for(const [browser,items] of Object.entries(archive.bugs?.entries||{})){
 byBrowser[browser]=Map.groupBy(Object.values(items).flatMap(({keys,date,url})=>keys.map(key=>({key,date,url}))),r=>r.key)
}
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
 const m=metrics[id]||{},spec=f.spec.filter(safe),css=f.compat_features
 css.forEach(k=>allKeys.add(k))
 const mdn=[...new Set(css.map(k=>keys[k]?.mdn_url).filter(safe))]
 const url='https://webstatus.dev/features/'+id
 const api='https://api.webstatus.dev/v1/features/'+id
 const modules=[...new Set(spec.map(modOf).filter(k=>pub[k]))]
 const edits=spec.filter(u=>drafts[u.split('#')[0]]?.anchors.includes(u.split('#')[1]))
 const confirmed=spec.filter(u=>current.drafts[u.split('#')[0]]?.anchors.includes(u.split('#')[1]))
 const signals=m.developer_signals
 const discouraged=m.discouraged?.according_to?.map(x=>x.link).filter(safe)||[]
 const alternatives=m.discouraged?.alternatives?.map(x=>x.id).filter(k=>Object.hasOwn(features,k))||[]
 const standards=publications(spec)
 const status=f.baseline==null?'unknown':f.baseline||'limited'
 const events=[],notes=[],trials={},history=[...standards]
 const support=[],positions=(m.vendor_positions||[]).filter(v=>safe(v.url))
 const chromium=engine.evidence.filter(r=>r.id===id).sort((a,b)=>parseInt(a.version)-parseInt(b.version))
 const article=matches.filter(r=>r.official&&r.feature===id)
 const proposals=[...new Set(article.map(r=>r.proposal).filter(safe))]
 for(const r of article)if(exact(r.created?.slice(0,10)))history.push([r.created.slice(0,10),r.name+' · ChromeStatus 등록','https://chromestatus.com/feature/'+r.id,'dev',0])
 for(const [d,t] of [[f.baseline_low_date,'low'],[f.baseline_high_date,'high']])
  if(exact(d))events.push([d,'Baseline '+(t==='low'?'Newly':'Widely')+' available 도달',api,t])
 function addRelease(name,version,d){
  if(exact(d))events.push([d,name+' '+version+'에서 기능 그룹 지원 시작',api,'browser',3])
 }
 // Edge release dates are available independently of the three-browser evidence audit.
 addRelease('Edge',f.support.edge,releases.edge[f.support.edge])
 for(const [key,name] of Object.entries({chrome_android:'Android Chrome',firefox_android:'Android Firefox',safari_ios:'iOS Safari'})){
  const v=f.support[key]
  addRelease(name,v,releases[key][v])
 }
 let dated=0
 for(const [b,name] of Object.entries(desktop)){
  const version=f.support[b],d=releases[b][version]
  if(byBrowser[b]){
   const rows=[...new Map(css.flatMap(key=>byBrowser[b].get(key)||[]).map(row=>[row.url,row])).values()]
   const datedIssues=rows.filter(row=>exact(row.date)).sort((a,b)=>a.date.localeCompare(b.date))
   check(name+' 구현 이슈 연결',id,rows.length)
   check(name+' 구현 이슈 등록일',id,datedIssues.length)
   if(datedIssues.length){
    const first=datedIssues[0]
    history.push([first.date,name+' 구현 이슈 등록 · '+first.key,first.url,'dev',0])
   }
  }
  const pair=id+'/'+b
  const flags=evidence(css,b,'flags'),partial=evidence(css,b,'partial')
  const wpt=score(m.wpt?.stable?.[b]?.score)
  support.push([name,version||null,wpt,score(m.wpt?.experimental?.[b]?.score)])
  if(exact(d))dated++
  addRelease(name,version,d)
  for(const [rows,node,title] of [[flags,1,'실험 지원'],[partial,2,'부분 지원']]){
   for(const r of rows){
    const source=r.source||'https://www.npmjs.com/package/@mdn/browser-compat-data/v/'+r.version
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
  const u=link.match(/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/issues\/\d+/)?.[0],item=issues[u]
  if(!item?.created)continue
  history.push([item.created,'관련 GitHub 이슈 등록 · '+(item.title||u.split('/').at(-1)),u,'plan',1])
  for(const r of item.resolutions||[])history.push([r.date,'관련 이슈에 CSSWG 의결 기록 게시',r.url,'plan',2])
 }
 const usage=m.usage?.chrome?.daily
 const ratio=Number.isFinite(usage)?+(usage*100).toPrecision(4):null
 for(const [key,dates] of Object.entries(releases)){
  const version=f.support[key]
  check(key+' 출시일',id,exact(dates[version]))
 }
 for(const [node,label] of [[1,'WD'],[2,'CR·CRD'],[3,'REC']])check(label+' 문서 ID 확인',id,standards.some(r=>r[4]===node))
 check('연결된 GitHub 이슈 중 등록일',id,history.some(r=>r[3]==='plan'&&r[4]===1),proposals.some(u=>/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/issues\/\d+/.test(u)))
 const checks={
 '개발자 관심도 링크':safe(signals?.link),'사용 비권장 근거':discouraged.length,'대체 기능 연결':alternatives.length,
 '현행 명세 ID 일치':confirmed.length,'명세 ID 일치 (초안·현행·발행본)':confirmed.length||edits.length||standards.length,
 '원문 설명':f.description,'분류 그룹':f.group?.length,'명세 링크':spec.length,'MDN 문서':mdn.length,
 'BCD 연결':css.some(k=>keys[k]),'WebStatus 응답':m.feature_id===id,'Baseline 상태':f.baseline!=null,
 '데스크톱 1종 이상 출시일':dated>0,'데스크톱 3종 출시일':dated===3,
 'W3C 모듈 발행 이력':modules.length,'편집 초안 ID 일치':edits.length,'W3C 발행본 ID 일치':standards.length,
 'ChromeStatus 공식 연결':article.length,'ChromeStatus 등록일':history.some(r=>r[3]==='dev'&&r[2].includes('chromestatus.com')),
 'ChromeStatus 제안 링크':proposals.length,'GitHub 제안 이슈 등록일':history.some(r=>r[3]==='plan'),
 'CSSWG 의결 댓글':history.some(r=>r[3]==='plan'&&r[4]===2),
 '개발사 입장 논의 링크':positions.length,'개발사 입장 표기':positions.some(p=>p.position),'Chromium 실험 설정 일치':chromium.length,'Chrome 일일 사용 지표':ratio!=null,
 '안정판 WPT 1종 이상':support.some(r=>r[2]!=null),'안정판 WPT 3종':support.every(r=>r[2]!=null),
 '실험 플래그 1종 이상':notes.some(r=>r.node===1),'부분 지원 1종 이상':notes.some(r=>r.node===2)
 }
 for(const [field,v] of Object.entries(checks))check(field,id,v)
 check('Newly 정확한 날짜',id,exact(f.baseline_low_date),!!f.baseline)
 check('Widely 정확한 날짜',id,exact(f.baseline_high_date),status==='high')
 // Only use pre-existing editorial material after measuring the automated results.
 const linkedProposals=localProposals(id,f)
 const tracks=timelines(spec,proposals,standards,history,linkedProposals,id)
 check('WebAssembly 제안 회의록',id,history.some(r=>r[2].includes('WebAssembly/meetings/')),!!tracks.Wasm)
 check('MDN 세부 문법으로 확인한 ED',id,tracks.W3C?.[0]?.[1].startsWith('MDN 세부 문법'),!!tracks.W3C)
 check('MDN 과거 TC39 제안 연결',id,linkedProposals.length,!!tracks.TC39)
 for(const [k,label] of [['tc39','TC39 단계 목록'],['whatwg','WHATWG 원문 대조'],['w3c','W3C 원문 대조']]){
  if(archive[k])check(label+' Git 기록',id,history.some(r=>r[3]==='spec'&&r[2].includes('/commit/')&&r[5]?.toLowerCase()===k),!!tracks[k.toUpperCase()])
 }
 if(archive.bcd)check('BCD Git 실험·부분 기록 추가',id,notes.some(n=>n.source.includes('/commit/')))
 const autoCount=history.length+events.length
 const old=legacy[id]
 if(old){
  for(const r of old.history)if(!history.some(e=>e[2]===r[2]||e[0]===r[0]&&e[3]===r[3]))history.push(r)
 }
 const misc=Object.entries(f.support).filter(([b])=>!desktop[b]).map(([b,v])=>[b,v,releases[b]?.[v]])
 data[id]={name:old?.name||f.name,description:korean(id,f.description)||old?.description||f.description||'',category:old?.category||f.group?.join(', ')||'기타',status,
  signals:safe(signals?.link)&&Number.isInteger(signals.upvotes)?{link:signals.link,upvotes:signals.upvotes}:undefined,
  tracks,autoCount,history,events,support:support.map(([name,v])=>[name,v]),compat:css,technologies:[...new Set(css.map(k=>k.split('.')[0]))],spec:spec[0],mdn:primaryDoc(id,old?.name||f.name,mdn),misc,url,
  low:f.baseline_low_date,high:f.baseline_high_date}
}
assert.equal(Object.keys(data).length,Object.keys(features).length)
const detail={}
for(const [k,obj] of Object.entries(keys)){
 const versions=Object.values(obj.support).map(v=>[v].flat().filter(Boolean).map(s=>s.version_added?(String(s.version_added)+(s.flags?' 실험':s.partial_implementation?' 일부':'')+(s.version_removed?' → '+s.version_removed+' 제거':'')):'').filter(Boolean).join(', '))
 detail[k]=[...versions,obj.mdn_url||[obj.spec_url].flat().find(safe)||null,allKeys.has(k)]
}
const allEvents=Object.values(data).flatMap(f=>[...f.events,...f.history]).filter(r=>exact(r[0]))
audit.mapped=Object.values(data).filter(f=>Object.keys(f.tracks).length).length
audit.multiple=Object.values(data).filter(f=>Object.keys(f.tracks).length>1).length
audit.paths=paths
writeFileSync('standards-coverage.json',JSON.stringify(audit,null,2))
const summary={audit,samples:archived.samples.length,chromiumSamples:engine.checked.length,errors:{
 ...Object.fromEntries(Object.entries(archive).filter(([,v])=>v).map(([k,v])=>['이력 '+k,(v.errors?.length||0)+(v.invalid||0)])),
 'WebStatus':load('harvest-log').errors.filter(([u])=>u.includes('api.webstatus.dev')).length,
 'W3C 목록':load('harvest-log').errors.filter(([u])=>u.includes('www.w3.org')).length,
 'Chromium 소스':engine.errors.length,'ChromeStatus':load('chromium').errors.length,
 '호환성 표본':archived.errors.length,'초안':load('platform').errors.length,'현행 명세':current.errors.length,
 '제안 이슈':Object.values(issues).filter(x=>x.error).length
 },failed:Object.values(anchors).filter(r=>r.error).length,date,versions,features:Object.keys(features).length,keys:Object.keys(keys).length,linked:Object.keys(keys).filter(k=>allKeys.has(k)).length,
 counts:Object.fromEntries(['limited','low','high','unknown'].map(t=>[t,Object.values(data).filter(f=>f.status===t).length])),
 autoEvents:Object.values(data).reduce((n,f)=>n+f.autoCount,0),events:allEvents.length,days:new Set(allEvents.map(r=>r[0])).size,stats}
writeFileSync('coverage.json',JSON.stringify({summary,missing,pairs},null,2)+'\n')
function primaryDoc(id,name,urls){
 const normalize=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
 const names=[id,name].map(normalize).filter(Boolean)
 function rank(url){
  const {pathname,hash}=new URL(url)
  const leaf=normalize(pathname.split('/').pop())
  const path=normalize(pathname)
  return Math.max(...names.map(n=>leaf===n?100:path.endsWith(n)?60:leaf.length>2&&n.includes(leaf)?20:0))-(hash?1:0)
 }
 return urls.sort((a,b)=>rank(b)-rank(a))[0]||null
}
for(const [key,g] of Object.entries(summary.audit.groups)){
 const rows=Object.values(data).map(f=>f.tracks[key]).filter(Boolean)
 assert.equal(rows.length,g.total)
 assert.equal(rows.filter(r=>r.some(Boolean)).length,g.any)
 assert.equal(rows.filter(r=>r.some(n=>n?.[0])).length,g.dated)
 for(const [i,n] of g.steps.entries())assert.equal(rows.filter(r=>r[i]).length,n)
 for(const row of rows)for(const item of row.filter(Boolean))assert.match(item[2],/^https:\/\//)
}
for(const f of Object.values(data))delete f.tracks
writeFileSync('data.js','const snapshot = '+JSON.stringify({date,data,summary,detail})+'\n')
const lines=[
 '# 웹 패치노트 자동 수집 현황',
 '',
 date+' 기준 · web-features '+versions[0]+' · MDN BCD '+versions[1],
 '',
 '웹 기능 '+summary.features+'개, 호환성 키 '+summary.keys+'개 중 '+summary.linked+'개 연결. 정확한 날짜가 있는 자동 기록 '+summary.autoEvents+'건. 기존 편집 기록은 통계에서 제외.',
 '',
 '| 항목 | 확보 | 대상 | 비율 |',
 '|---|---:|---:|---:|',
 ...Object.entries(stats).map(([name,{count,total}])=>'| '+name+' | '+count+' | '+total+' | '+(100*count/total).toFixed(1)+'% |'),
 '',
 '## 표준화 경로별 근거',
 '',
 audit.full?'추가 명세 수집 실행 · 연도판 '+audit.years+'개 대조':'공식 목록과 저장된 표본 기준. 추가 명세 원문과 연도판 대조 미완료.',
 '',
 '대상은 출처가 연결된 기능이다. 복수 경로를 허용하며, 시점은 연도와 월만 확인된 경우도 포함한다.',
 '',
 '| 경로 | 대상 | 근거 확인 | 시점 확인 | 단계별 확인 건수 |',
 '|---|---:|---:|---:|---|',
 ...Object.entries(audit.groups).map(([k,g])=>'| '+k+' | '+g.total+' | '+g.any+' ('+(100*g.any/g.total).toFixed(1)+'%) | '+g.dated+' | '+paths[k].map((s,i)=>(/^\d/.test(s)?(k==='TC39'?'Stage ':'Phase '):'')+s+' '+g.steps[i]).join(' · ')+' |'),
 '',
 '- TC39 목록에서 처음 확인된 순서가 단계 순서와 다른 경우가 있다.',
 '- 추가 원문 대조는 명세의 절 표기, 속성 정의, 제목과 인터페이스 멤버를 사용한다. 커밋 시점은 제안일이나 공식 승인일을 뜻하지 않는다.',
 '- MDN 과거 자료에서 한 기능에 여러 TC39 제안이 연결되면 출처만 표시하고 한 타임라인으로 합치지 않는다.',
 '',
 '## 해석',
 '',
 '- 전체 기능은 web-features의 kind가 feature인 항목이다. MDN 키가 없는 기능도 포함한다.',
 '- 브라우저 조합은 Chrome, Firefox, Safari 데스크톱 기준이다. 지원 버전이 상한으로만 표시된 경우 정확한 지원 시작일로 세지 않는다.',
 '- Newly와 Widely 날짜는 각 단계에 도달한 기능 기준이다. 브라우저별 출시일은 전체 기능 기준이다.',
 '- 제안은 ChromeStatus의 공식 연결에서 찾은 공개 제안이다. GitHub 이슈 등록일과 CSSWG 의결 댓글은 최초 제안일이나 기능 전체의 승인일과 다를 수 있다.',
 '- W3C 단계는 발행본에 같은 문서 ID가 있는 경우에만 인정한다. W3C 절차를 따르지 않는 기술도 전체 분모에 포함된다.',
 '- 실험과 부분 지원은 현재 BCD와 과거 표본 '+summary.samples+'개, Chromium 소스 '+summary.chromiumSamples+'개에서 확인된 기록이다. 기록이 없으면 단계 생략 여부는 알 수 없다.',
 '- 사용 비권장, 대체 기능 및 개발자 관심도 등은 해당 데이터가 있는 비율이다. 자료가 없는 항목 전체를 수집 실패로 해석할 수 없다.',
 '',
 '## 요청 오류',
 '',
 ...Object.entries({...summary.errors,'W3C 발행본':summary.failed}).map(([k,n])=>'- '+k+' '+n+'건'),
 '',
 '[항목별 누락 목록과 브라우저별 근거 수](coverage.json) · [web-features](https://github.com/web-platform-dx/web-features) · [MDN BCD](https://github.com/mdn/browser-compat-data) · [WebStatus](https://webstatus.dev/) · [ChromeStatus](https://chromestatus.com/) · [W3C](https://www.w3.org/TR/)',
 ''
]
writeFileSync('web-coverage.md',lines.join('\n'))
console.log(summary)
