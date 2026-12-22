const $=s=>document.querySelector(s)
const {data,date,summary,detail}=JSON.parse(JSON.stringify(snapshot).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'))
const ids=Object.keys(data).sort((a,b)=>data[a].name.localeCompare(data[b].name))
const aliases={anchor:'anchor-positioning',balance:'text-wrap-balance',sibling:'sibling-count'}
const keyIndex=Object.keys(detail)
const qtext=text=>text.trim().toLowerCase().replaceAll('<','&lt;').replaceAll('>','&gt;')
const icon=(path,w=20)=>`<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`
const arrow=icon('M5 12h14m-6-6 6 6-6 6')
const labels={low:'Newly available',high:'Widely available',limited:'Limited availability',unknown:'Baseline 미확인'}
const badge=t=>t==='unknown'?labels[t]:`<span class="badge ${t}">${t==='limited'?icon('M3 4h18v16H3zM3 9h18',15):`<svg width="19" height="13" viewBox="0 0 22 14" fill="none" stroke-width="3" stroke="currentColor"><path d="m1 8 5 5 10-11 5 5" opacity=".4"/><path d="m1 7 5-5 10 11 5-6"/></svg>`}${labels[t]}</span>`
const link=(id,body,cls='')=>`<a class="${cls}" href="#/features/${id}">${body}</a>`

const categories={all:'전체',plan:'제안과 논의',spec:'표준화',browser:'브라우저 구현',baseline:'Baseline'}
function news(id,[d,msg,url,t,node,body]){
 const group=t==='low'||t==='high'?'baseline':t==='dev'?'browser':t
 return {id,d,msg,url,t,group,body,node:node??(t==='low'?1:2)}
}
const all=ids.flatMap(id=>[...data[id].history,...data[id].events].map(row=>news(id,row)))
 .filter(e=>e.d&&e.d<=date).sort((a,b)=>b.d.localeCompare(a.d))
const tabs=(choices,active)=>`<div class="tabs">${Object.entries(choices).map(([key,label])=>`<button data-tab="${key}" aria-pressed="${active===key}">${label}</button>`).join('')}</div>`
const months=[...new Set(all.map(e=>e.d.slice(0,7)))]
const years=[...new Set(months.map(m=>m.slice(0,4)))]
const technologies={all:'전체',css:'CSS',html:'HTML',javascript:'JS',api:'Web API',svg:'SVG',other:'기타'}
const selected=new Set()
const filterKey=k=>Object.hasOwn(technologies,k)?k:'other'
function techKeys(id){
 const keys=data[id].technologies
 return keys.length?[...new Set(keys.map(filterKey))]:['other']
}
const techIndex=new Map(ids.map(id=>[id,techKeys(id)]))
function techFilters(){
 return `<div class="tabs" role="group" aria-label="기술 필터, 복수 선택 가능">${Object.entries(technologies).map(([k,label])=>
  `<button class="tech-${k}" data-tab="${k}" aria-pressed="${k==='all'?!selected.size:selected.has(k)}">${label}</button>`).join('')}</div>`
}
let stage='all',month=months[0]
const supportStates={added:['','이번 달 추가'],existing:['✓','기존 지원'],pending:['−','미지원'],unknown:['?','날짜 미확인']}
const environments=[
 ['Chrome','Chrome','chrome_android','Android'],
 ['Edge','edge'],
 ['Firefox','Firefox','firefox_android','Android'],
 ['Safari','Safari','safari_ios','iOS']
]
function progress(id,d){
 const f=data[id]
 const versions=new Map(f.misc.map(([key,v,at])=>[key,{v,at}]))
 for(const [name,v] of f.support){
  const release=f.events.find(r=>r[3]==='browser'&&r[4]===3&&r[1].startsWith(name+' '))
  if(v)versions.set(name,{v,at:release?.[0]})
 }
 let left=0,uncertain=0
 const notes=[]
 function status(key,name){
  const item=versions.get(key)
  let state
  if(!item||item.at>d){left++;state='pending'}
  else if(!item.at){uncertain++;state='unknown'}
  else state=item.at.slice(0,7)===d.slice(0,7)?'added':'existing'
  notes.push(name+' '+supportStates[state][1]+(item&&state!=='pending'?' ('+item.v+')':''))
  return state
 }
 const cells=environments.map(([name,desktop,mobile,os])=>{
  const pc=status(desktop,name+' 데스크톱')
  const phone=mobile?status(mobile,name+' '+os):pc
  return {name,os,pc,phone}
 })
 return {left,uncertain,reached:f.low&&f.low<=d,cells,info:d+' 기준 · '+notes.join(' / ')}
}
function bars({cells,info}){
 const html=cells.map(({name,os,pc,phone})=>{
  const bar=(state,label)=>`<i class="${state}" title="${name} ${label} · ${supportStates[state][1]}">${state==='unknown'?'?':''}</i>`
  return `<span class="engine ${name}">${bar(pc,'데스크톱')}${os?bar(phone,os):''}</span>`
 }).join('')
 return `<span class="gauge" role="img" aria-label="${info}">${html}</span>`
}
function legend(){
 return `<div class="supportKey">${environments.map(([name,,,os])=>`<span class="engine ${name}"><i></i>${name}${os?' · '+os:''}</span>`).join('')}</div>`
}
function calendar(){
 const year=month.slice(0,4),pos=months.indexOf(month)
 const step=(target,label,path)=>`<button aria-label="${label}" data-month="${target||''}" ${target?'':'disabled'}>${icon(path,17)}</button>`
 const options=years.map(y=>`<option value="${y}" ${year===y?'selected':''}>${y}년</option>`).join('')
 const cells=Array.from({length:12},(_,i)=>{
  const key=year+'-'+String(i+1).padStart(2,'0')
  return `<button data-month="${key}" aria-pressed="${key===month}" ${months.includes(key)?'':'disabled'}>${i+1}월</button>`
 }).join('')
 return `<div class="calendar"><label><select aria-label="연도 선택">${options}</select>${icon('m6 9 6 6 6-6',15)}</label>
 <div class="months">${cells}</div><div class="steps">${step(months[pos+1],'이전 기록 월','m15 6-6 6 6 6')}${step(months[pos-1],'다음 기록 월','m9 6 6 6-6 6')}</div>
 <button data-month="${months[0]}" class="latest" ${pos?'':'disabled'}>최신</button></div>`
}
const sections=['Baseline','브라우저 지원','부분 지원','실험 지원','개발','표준화','제안과 논의']
function monthlyRows(){
 const merged=new Map()
 for(const e of all){
  if(!e.d.startsWith(month)||selected.size&&!techIndex.get(e.id).some(k=>selected.has(k)))continue
  const priority=e.group==='baseline'?0:e.group==='browser'?4-e.node:e.group==='spec'?5:6
  const key=priority>=4?[priority,e.id,e.d,e.node,e.body].join(':'):e.id+':'+(priority<2?'support':priority+':'+e.node)
  if(!merged.has(key))merged.set(key,{id:e.id,priority,main:e,events:[]})
  const row=merged.get(key)
  if(priority<row.priority){row.priority=priority;row.main=e}
  row.events.push(e)
 }
 const rows=[...merged.values()]
 for(const row of rows){
  if(row.priority===1)row.progress=progress(row.id,row.main.d)
  row.order=row.priority===0?row.main.node:row.progress?row.progress.uncertain||!row.progress.left&&!row.progress.reached?8:row.progress.left:0
 }
 return rows.sort((a,b)=>a.priority-b.priority||a.order-b.order||b.main.d.localeCompare(a.main.d)||data[a.id].name.localeCompare(data[b.id].name))
}
const releaseTime=d=>`<time datetime="${d}">${+d.slice(5,7)}월 ${+d.slice(8)}일</time>`
function releaseChip([d,name,v]){
 const paths={Chrome:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 8h9M8.5 14 4 6m11.5 8-4.5 8',Safari:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M17 7l-3 7-7 3 3-7zM10 10l4 4',Firefox:'M4 5Q0 14 6 19a10 10 0 0 0 15-11l-3-5 1 5Q14 2 10 2l3 5Q7 6 8 12q1 5 7 2-5 7-10 0z'}
 return `<span class="release ${name}">${releaseTime(d)}<span class="version" title="${name} ${v}" aria-label="${name} ${v}" role="img">${icon(paths[name],15)}${v}</span></span>`
}
function bundles(rows){
 const groups=new Map()
 for(const row of rows){
  const {main:e,events}=row
  const releases=new Map()
  for(const event of events){
   if(event.group!=='browser')continue
   const match=event.msg.match(/^(Chrome|Firefox|Safari) ([^에 ·]+)/)
   if(match)releases.set(event.d+'/'+match[1]+'/'+match[2],[event.d,match[1],match[2]])
  }
  const chips=[...releases.values()].sort(([d,a],[t,b])=>d.localeCompare(t)||a.localeCompare(b))
  const key=JSON.stringify([e.d,e.group,e.node,chips])
  if(!groups.has(key))groups.set(key,{e,chips,items:[]})
  groups.get(key).items.push(row)
 }
 return [...groups.values()]
}
function stageTag(e){
 const [name,description]=stages[e.body||e.group][e.node]
 return `<span class="tag ${e.group} n${e.node}" title="${description}">${icon(milestones[e.group][e.node],15)}${e.body?e.body+' ':''}${name}</span>`
}
function updateGroup({e,chips,items}){
 const showDate=!chips.length||e.group==='baseline'&&(e.node===2||chips.at(-1)[0]!==e.d)
 const heading=showDate?`<div class="releaseDate">${releaseTime(e.d)}${chips.length?'<small>도달</small>':''}</div>`:''
 return `<div class="entry bundle"><div class="shared">${heading}${chips.map(releaseChip).join('')}</div>${featureList(items)}</div>`
}
const techNames={mediatypes:'Media',webassembly:'Wasm',webextensions:'Extensions',webdriver:'WebDriver',css:'CSS',javascript:'JS',api:'Web API',html:'HTML',svg:'SVG',http:'HTTP',mathml:'MathML',manifests:'Web App Manifest'}
const techShort={api:'API',manifests:'Manifest'}
const techMark=k=>`<small class="techMark tech-${k}" title="${techNames[k]||'미분류'}">${techShort[k]||techNames[k]||'미분류'}</small>`
function marksFor(id){
 return data[id].technologies.length?data[id].technologies:['other']
}
function feedLink(id,body,cls='eventName',group){
 const marks=marksFor(id).filter(k=>k!==group).map(techMark).join('')
 return `<a class="${cls}" data-preview="${id}" href="#/features/${id}/${month}">${marks}${body}</a>`
}
function featureList(items){
 const links=(rows,group)=>'<div class="featureLinks">'+rows.map(({id,progress})=>feedLink(id,'<b>'+data[id].name+'</b>'+(progress?bars(progress):''),'update',group)).join('')+'</div>'
 const order=Object.keys(technologies)
 const rank=k=>order.indexOf(filterKey(k))+(selected.size&&!selected.has(filterKey(k))?order.length:0)
 const groups=new Map()
 for(const row of items){
  const key=[...marksFor(row.id)].sort((a,b)=>rank(a)-rank(b))[0]
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(row)
 }
 return '<div class="techGroups">'+[...groups].sort(([a],[b])=>rank(a)-rank(b)).map(([key,rows])=>
  `<div class="techGroup">${techMark(key)}${links(rows,key)}</div>`).join('')+'</div>'
}
const eventTitle=e=>e.t==='dev'&&e.url.includes('chromestatus.com')?'Chrome · '+e.msg.replace(/ · ChromeStatus 등록$/,''):e.msg.replace(/ (WD|CR|CRD) 발행본에서 문서 식별자 확인$/,(_,type)=>type==='CRD'?' (CRD)':'').replace(/ · ChromeStatus 등록$/,'')
function textRows(items){
 return items.map(({main:e,id,events},i)=>{
  const day=items[i-1]?.main.d===e.d?'':+e.d.slice(5,7)+'월 '+ +e.d.slice(8)+'일'
  return `<div class="entry eventRow ${e.group}"><time datetime="${e.d}">${day}</time>${e.group==='browser'?'':stageTag(e)}${feedLink(id,data[id].name)}<span>${events.map(x=>ext(x.url,eventTitle(x))).join('<br>')}</span></div>`
 }).join('')
}
function releaseRows(items){
 const rows=bundles(items)
 if(items[0].priority===1)return rows.map(updateGroup).join('')
 const stagesByNode=new Map()
 for(const row of rows){
  if(!stagesByNode.has(row.e.node))stagesByNode.set(row.e.node,[])
  stagesByNode.get(row.e.node).push(row)
 }
 return [...stagesByNode.values()].map(group=>`<div class="stageBlock"><div class="stageLabel">${stageTag(group[0].e)}</div><div>${group.map(updateGroup).join('')}</div></div>`).join('')
}
function feed(){
 const rows=monthlyRows()
 const html=sections.map((label,i)=>{
  const items=rows.filter(r=>r.priority===i)
  return items.length?`<section class="bucket"><h2>${label}<small>${items.length}</small></h2>${i===1?legend():''}<div class="feed">${i>=4?textRows(items):releaseRows(items)}</div></section>`:''
 }).join('')
 return `<h1>웹 패치노트</h1>${calendar()}<div class="filters">${techFilters()}<b>${month.slice(0,4)}년 ${+month.slice(5)}월 · ${rows.length}건</b></div><a class="scopeNote" href="#/about">웹 기능 ${ids.length}개 수록 · 분류 기준 ↗</a>
 ${html||'<p class="empty">이번 달에는 해당 소식이 없어요. <button data-reset>전체 보기</button></p>'}`
}
const ext=(url,label)=>!/^https?:\/\/[^\s"<>]+$/.test(url)?label:`<a target="_blank" rel="noopener" href="${url}">${label} ↗</a>`
function timeline(id,selection='all'){
 const rows=all.filter(e=>e.id===id&&(selection==='all'||selection===e.group))
 if(!rows.length)return '<p class="empty">날짜가 확인된 기록이 없습니다.</p>'
 return '<ol>'+rows.map(({d,msg,url})=>`<li><time>${d}</time>${ext(url,msg)}</li>`).join('')+'</ol>'
}
const stages={
 plan:[['선행 논의','같은 문제를 다룬 이른 기록입니다.'],['구체안 논의','구체적인 문법이나 동작을 제안하고 검토합니다.'],['의결','작업반이 관련 제안에 합의한 기록입니다. 현재 CSSWG 의결 댓글을 수집합니다.']],
 spec:[['ED','Editor’s Draft · 편집자가 수시로 갱신하는 초안입니다.'],['WD','Working Draft · W3C가 공개한 작업 초안입니다. 날짜는 조사한 발행본에서 문법을 확인한 시점입니다.'],['CR','Candidate Recommendation · 구현과 테스트로 명세를 검증하는 후보 권고안입니다.'],['REC','Recommendation · W3C가 공식 표준으로 채택한 권고안입니다.']],
 baseline:[['Limited','Limited availability · Baseline 대상 브라우저 중 지원하지 않는 곳이 있습니다.'],['Newly','Newly available · 대상 브라우저 모두에서 사용할 수 있습니다.'],['Widely','Widely available · 공통 지원 후 30개월이 지났습니다.']],
 browser:[['개발 진행','개발이 진행된 단계입니다. 표시한 날짜는 개발 기록 등록일입니다. 실제 구현 시작일과 다를 수 있습니다.'],['실험 지원','실험 채널 또는 플래그 기록입니다. 해당 그룹의 일부 문법일 수 있으며 최초 지원 버전과 다를 수 있습니다.'],['부분 지원','기본 설정에서 일부 문법만 지원합니다. 이 단계를 건너뛸 수도 있습니다.'],['정식 지원','기능 그룹을 기본 설정에서 지원하는 버전의 출시일입니다.']]
}
const milestones={
 plan:['M3 4h18v12H9l-6 5zM7 8h10M7 12h6','M9 18h6m-5 3h4M8 15a7 7 0 1 1 8 0v1H8z','M3 12l5 5L21 4M12 17l2 2 8-9'],
 spec:['M4 16 16 4l4 4-12 12H4zM13 7l4 4','M5 3h10l4 4v14H5zM9 11h6M9 15h6','M10 17a7 7 0 1 1 0-14 7 7 0 0 1 0 14m5-2 6 6M7 10l2 2 4-4','M12 2 3 6v6q1 6 9 10 8-4 9-10V6zM8 12l3 3 5-6'],
 baseline:['M4 20v-4m6 4v-9m6 9V6m5 14V2','M3 12l5 5L21 4','M2 12l5 5L19 5M12 16l2 2 8-9'],
 browser:['M8 6l-6 6 6 6M16 6l6 6-6 6M14 3l-4 18','M8 3h8m-6 0v6L3 21h18L14 9V3M7 15h10','M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18v18M12 8h8m-8 4h9m-9 4h8','M3 4h18v16H3zM3 9h18M9 14l2 2 4-4']
}
const pathLabels={Wasm:'WebAssembly',RFC:'RFC Editor'}
for(const [k,names] of Object.entries(summary.audit.paths)){
 stages[k]=k==='W3C'?stages.spec:names.map(name=>[k==='TC39'&&name!=='연도판'?'Stage '+name:k==='Wasm'&&name!=='완료'?'Phase '+name:name,'공식 자료에 직접 연결되는 기록만 표시합니다.'])
 milestones[k]=names.map((_,i)=>milestones.spec[Math.min(i,3)])
}
function widelyDate(start){
 const [y,m,d]=start.split('-').map(Number)
 const last=new Date(Date.UTC(y,m+30,0))
 last.setUTCDate(Math.min(d,last.getUTCDate()))
 return last.toISOString().slice(0,10)
}
function monthPanel(id,period){
 const events=all.filter(e=>e.id===id&&e.d.startsWith(period))
 if(!events.length)return ''
 return `<section class="monthPanel"><strong>${period.slice(0,4)}년 ${+period.slice(5)}월 변경사항</strong>
 ${events.map(e=>`<div><time>${e.d.slice(5)}</time>${ext(e.url,e.msg)}</div>`).join('')}</section>`
}
function feature(id,period){
 const f=data[id], {history,events}=f
 const tcDates=f.tracks.TC39?.slice(0,6).map(row=>row?.[0]).filter(Boolean)||[]
 const reversed=tcDates.some((d,i)=>i>0&&d<tcDates[i-1])
 const planRows=[0,1,2].map(n=>history.find(r=>r[3]==='plan'&&r[4]===n&&r[2]!==f.tracks.WHATWG?.[0]?.[2]))
 const latest=rows=>rows.findLastIndex(Boolean)
 const low=f.low?[f.low,'Newly available',f.url]:null,high=f.high?[f.high,'Widely available',f.url]:null
 function track(label,type,records=[],current=-1){
  const nodes=stages[type].map(([name,hint],i)=>{
   const record=records[i]
   if(type==='browser'&&(i===1||i===2)&&!record)return ''
   const inferred=!record && (i<current && type==='baseline' || type==='plan'&&i===1&&records[2] || type==='browser'&&i===0&&records[3])
   const forecast=type==='baseline'&&i===2&&low&&!high&&!low[0].includes('≤')?widelyDate(low[0]):null
   const state=forecast?'forecast':i===current?'now':record?'done':inferred?'inferred':''
   const status=record?.[0]||(forecast?forecast+' 예상':'')
   const note=record?'<span>'+record[1]+'</span> '+ext(record[2],'출처'):forecast?'Newly 도달일 '+low[0]+'에서 30개월을 더한 예상일입니다. '+ext('https://web.dev/baseline','Baseline 기준'):inferred?'후속 기록을 근거로 진행을 추정했습니다. 정확한 날짜는 확인되지 않았습니다.':'이 단계의 기록은 확인되지 않았습니다.'
   return `<button class="point n${i} ${state}" aria-expanded="false"><i>${icon(milestones[type][i],14)}</i><b>${name}</b><small>${status}</small></button><template><b>${label} · ${name}</b><p>${hint}</p>${note}</template>`
  }).join('')
  return `<div class="track ${type}"><h3>${label}</h3><div class="points">${nodes}</div><div class="explain" hidden></div></div>`
 }
 const browsers=f.support.map(([b,v])=>{
  const list=events.filter(e=>e[3]==='browser'&&e[1].startsWith(b+' '))
  const release=list.find(e=>e[4]===3)||(v?[v,'지원 버전 표기 · 정확한 출시일 미확인',f.url]:null)
  const dev=history.filter(e=>e[3]==='dev'&&(b==='Chrome'?e[2].includes('chromestatus.com'):e[1].startsWith(b+' '))).sort((a,b)=>a[0].localeCompare(b[0]))[0]
  const partial=f.notes.filter(r=>r.name===b&&r.node===2).sort((a,b)=>parseFloat(a.version)-parseFloat(b.version))[0]
  const rows=[dev,f.trials[b],partial?[partial.version,partial.desc,partial.source]:null,release]
  return track(b,'browser',rows,latest(rows))
 }).join('')
 const scope='데스크톱 그룹 기준 · ≤는 해당 버전까지 지원 확인, —는 지원 버전 또는 측정값 미확인'
 return `<section class="feature">
 <div class="heading"><h1>${f.name}</h1>${badge(f.status)}</div>
 <p>${f.description}</p>
 <div class="techList">${f.technologies.map(k=>techNames[k]||k).join(' · ')}</div>
 ${f.discouraged?.length?`<p class="monthPanel">사용 비권장 · ${f.discouraged.map((u,i)=>ext(u,'근거 '+(i+1))).join(' ')} ${f.alternatives.map(k=>link(k,'대체 기능 '+data[k].name)).join(' ')}</p>`:''}
 ${period?monthPanel(id,period):''}
 <section class="journey">
 ${latest(planRows)>=0?track('제안과 논의','plan',planRows):''}
 ${Object.entries(f.tracks).map(([k,rows])=>track(pathLabels[k]||k,k,rows,latest(rows))).join('')}
 ${reversed?'<p class="caption">TC39 목록에서 처음 확인한 날짜가 단계 순서와 다릅니다. 실제 승인일은 확인되지 않았습니다.</p>':''}
 ${track('Baseline','baseline',[null,low,high],high?2:low?1:f.status==='unknown'?-1:0)}
 <div class="divider">브라우저 구현 </div>${browsers}
 </section>
 <p class="caption">단계를 누르면 근거를 볼 수 있어요. 실험·부분 지원은 세부 문법 기록을 포함합니다. 빈 단계는 기록 미확인 또는 미도달입니다.</p>
 <div class="stats"><section><h2>브라우저 지원</h2>
 <table><thead><tr><th>브라우저</th><th>지원 버전</th><th>WPT 점수</th></tr></thead>
 <tbody>${f.support.map(([b,v,w])=>`<tr><th>${b}</th><td>${v||'—'}</td><td>${w==null?'—':w+'%'}</td></tr>`).join('')}</tbody></table><p>${scope}</p></section>
 <section><h2>Chrome 일일 사용 지표</h2><strong>${f.usage==null?'자료 없음':f.usage+'%'}</strong>
 <p>Chrome 관측값 · ${date} 수집</p><div>${ext(f.spec,'명세')}　${ext(f.url,'WebStatus')}</div></section></div>
 ${sources(f)}<div class="heading"><h2>변경 이력</h2>${tabs(categories,stage)}</div><div id="log">${timeline(id,stage)}</div></section>`
}
$('main').addEventListener('click',e=>{
 const point=e.target.closest('.point')
 if(!point)return
 const track=point.closest('.track'), panel=track.querySelector('.explain')
 const close=point.getAttribute('aria-expanded')==='true'
 track.querySelectorAll('.point').forEach(b=>b.setAttribute('aria-expanded','false'))
 point.setAttribute('aria-expanded',String(!close))
 panel.hidden=close
 panel.replaceChildren(point.nextElementSibling.content.cloneNode(true))
})

const menu=$('#menu')
function toggleMenu(open){
 menu.setAttribute('aria-expanded',String(open))
 menu.setAttribute('aria-label',open?'메뉴 닫기':'메뉴 열기')
 menu.textContent=open?'✕':'☰'
}
menu.onclick=()=>toggleMenu(menu.getAttribute('aria-expanded')!=='true')
$('nav').onclick=()=>toggleMenu(false)
function keyTable(keys){
 return `<table class="compat"><thead><tr><th>웹 호환성 키</th><th>Chrome</th><th>Firefox</th><th>Safari</th></tr></thead><tbody>${keys.map(k=>{
  const row=detail[k]||[]
  return '<tr><th>'+ext(row[3],k)+'</th>'+[0,1,2].map(i=>'<td>'+(row[i]||'—')+'</td>').join('')+'</tr>'
 }).join('')}</tbody></table>`
}
function sources(f){
 const references=[
 ...(f.linkedProposals||[]).flatMap(r=>[ext('https://github.com/tc39/'+r.repo,r.repo),ext('https://github.com/mdn/browser-compat-data/commit/'+r.sha,'MDN 연결 근거 · '+r.key)]),
 ...(f.bugLinks||[]).map(r=>ext(r.url,r.browser+' 구현 이슈 · '+r.key+(r.date?' · '+r.date:''))),
 ...(f.confirmed||[]).map((u,i)=>ext(u,'현행 명세 ID 확인 '+(i+1))),
 ...(f.signals?.link?[ext(f.signals.link,'개발자 관심도 · '+f.signals.upvotes+'표')]:[]),
 ...f.specs.map((u,i)=>ext(u,'명세 '+(i+1))),...f.modules.map(m=>ext('https://www.w3.org/standards/history/'+m+'/',m+' 발행 이력')),
 ...f.mdn.map(u=>ext(u,'MDN '+u.split('/').at(-1))),
 ...f.proposals.map((u,i)=>ext(u,'관련 제안 '+(i+1))),...f.positions.map(p=>ext(p.url,p.vendor+' · '+(p.position||'관련 논의')))]
 return `<details><summary>추가 브라우저와 실험판 WPT</summary><p>${f.misc.map(([b,v,d])=>b+' '+v+(d?' ('+d+')':'')).join(' · ')||'추가 기록 없음'}</p><p>${f.support.map(([b,,,v])=>b+' '+(v==null?'—':v+'%')).join(' · ')}</p></details>
 <details><summary>세부 문법별 지원 · ${f.compat.length}</summary>${keyTable(f.compat)}</details>
 ${f.notes.length?`<details><summary>실험·부분 지원 기록 · ${f.notes.length}</summary>${f.notes.map(n=>'<p>'+ext(n.source,n.desc)+'</p>').join('')}</details>`:''}
 <details><summary>명세와 관련 자료</summary><div class="refs">${references.join('')}</div></details>`
}
function about(){
 return `<article><h1>자동 수집 현황</h1><p>${date} 기준 · web-features ${summary.versions[0]} · MDN BCD ${summary.versions[1]}</p>
 <p>기술 필터는 MDN 호환성 키 기준입니다. JS는 자바스크립트 언어 기능, Web API는 브라우저 API입니다. 기타에는 별도 필터가 없는 기술과 미분류 기능이 포함됩니다. 여러 기술을 선택하면 하나라도 해당하는 기능을 표시합니다.</p>
 <p>web-features의 개별 기능 ${ids.length}개를 집계했습니다. ${summary.keys}개 세부 키 중 ${summary.linked}개가 기능에 연결됩니다. ${summary.keys-summary.linked}개는 ${'<a href="#/compat">호환성 사전</a>'}에서 확인할 수 있습니다.</p>
 <table><thead><tr><th>항목</th><th>확보 / 대상</th><th>비율</th></tr></thead><tbody>${Object.entries(summary.stats).map(([field,{count,total}])=>`<tr><th>${field}</th><td>${count} / ${total}</td><td>${(100*count/total).toFixed(1)}%</td></tr>`).join('')}</tbody></table>
 <h2>표준화 경로별 자동 수집</h2>
 <p>${summary.audit.mapped}개 기능에 경로를 연결했습니다. 명세 및 제안 URL로 기관을 구분하며 단계별 근거는 기능 단위로 집계합니다. ${summary.audit.multiple}개는 복수 경로입니다. 각 경로에서 기록을 하나 이상 확인한 비율이며, 시점은 연도나 월만 확인한 경우도 포함합니다. CSS 세부 문법과 TC39 제안은 MDN에 연결된 하위 기능의 기록을 포함합니다. Git 날짜는 기본 브랜치에서 처음 확인한 커밋 시점이며 공식 승인일과 다를 수 있습니다. TC39 연도판은 절 ID 일치 기준이며 Stage 4 승인일로 환산하지 않습니다.</p>
 <table><thead><tr><th>경로</th><th>근거 / 대상</th><th>시점 확인</th></tr></thead><tbody>${Object.entries(summary.audit.groups).map(([k,g])=>`<tr><th>${pathLabels[k]||k}</th><td>${g.any} / ${g.total} · ${(100*g.any/g.total).toFixed(1)}%</td><td>${g.dated}</td></tr><tr><td colspan="3">${summary.audit.paths[k].map((n,i)=>n+' '+g.steps[i]+'건').join(' · ')}</td></tr>`).join('')}</tbody></table>
 <p>${summary.audit.full?`표준화 추가 조회 오류 ${summary.audit.errors.length}건`:"공식 목록 및 저장된 문서 표본 기준 · 추가 원문 조회 미완료"} · TC39 대조 연도판 ${summary.audit.years}개</p><h2>요청 실패 기록</h2><p>${Object.entries(summary.errors||{}).map(([k,n])=>k+' '+n+'건').join(' · ')}</p><h2>집계 방법</h2><p>기능별 또는 기능과 데스크톱 브라우저 3종의 조합별로 계산했습니다. Newly와 Widely 날짜는 각각 해당 단계에 도달한 기능 기준입니다. W3C 발행본과 CSSWG 의결 등은 해당 절차가 없는 기술도 전체 분모에 포함합니다. 실험·부분 지원 수치는 근거가 있는 비율입니다. 기록이 없다고 단계를 건너뛰었다는 뜻은 아닙니다. MDN 분기별 표본 ${summary.samples}개와 Chromium 소스 표본 ${summary.chromiumSamples}개를 대조했습니다. 실험판 WPT는 테스트 채널의 점수입니다.</p>
 <p>W3C 발행 단계는 발행본의 동일한 문서 식별자가 확인된 경우만 단계에 표시합니다. 과거 발행본 ${summary.failed}건은 요청 오류로 확인하지 못했습니다. 의결은 관련 이슈의 의결 댓글 게시일이며 기능 전체의 채택일과 다를 수 있습니다.</p>
 <p>전체 ${summary.events}건 가운데 자동으로 연결한 소식은 ${summary.autoEvents}건입니다. 기존 5개 기능의 별도 조사 기록은 자동 집계에서 제외했습니다. 패치노트는 정확한 날짜가 있는 소식만 표시합니다. 사용 지표는 Chrome 관측값입니다.</p>
 <div class="refs">${ext('https://github.com/web-platform-dx/web-features','web-features')}${ext('https://github.com/mdn/browser-compat-data','MDN BCD')}${ext('https://webstatus.dev/','WebStatus')}${ext('https://chromestatus.com/','ChromeStatus')}${ext('https://www.w3.org/TR/','W3C')}</div></article>`
}
function updateKeys(){
 const hits=keyIndex.filter(k=>(!$('#unlinked').checked||!detail[k][4])&&k.toLowerCase().includes(qtext($('#keyQuery').value)))
 $('#dictionary').innerHTML='<p>'+hits.length+'개 · 처음 150개 표시</p>'+keyTable(hits.slice(0,150))
}
function render(){
 hidePreview()
 const [,page,key,requested]=location.hash.split('/')
 const target=Object.hasOwn(aliases,key)?aliases[key]:key
 const id=['features','process'].includes(page)?(ids.includes(target)?target:ids[0]):null
 const period=id&&months.includes(requested)?requested:null
 if(period)month=period
 const path='#/features/'+id+(period?'/'+period:'')
 if(id&&location.hash!==path)history.replaceState(null,'',path)
 const group=t=>`<details ${(id?data[id].status===t:t==='low')?'open':''}><summary>${labels[t]} · ${summary.counts[t]}</summary>${ids.filter(k=>data[k].status===t).map(k=>link(k,'<i></i>'+data[k].name,t+(k===id?' selected':''))).join('')}</details>`
 if(!$('nav').childElementCount||$('nav').dataset.page!==location.hash){
  $('nav').dataset.page=location.hash
  $('nav').innerHTML=`<a href="#/" class="primary ${!page?'selected':''}">${icon('M5 3h14v18H5zM9 8h6m-6 4h6m-6 4h4',18)}Patch Notes</a>
 <a href="#/features" class="primary ${id?'active':''}">${icon('m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',18)}Features · ${ids.length}</a>
 <a href="#/compat">호환성 사전 · ${summary.keys}</a><a href="#/about">자동 수집 현황</a>
 <div class="groups">${group('low')}${group('high')}${group('limited')}${summary.counts.unknown?group('unknown'):''}</div>`
  const selected=$('.groups .selected')
  if(selected)$('.groups').scrollTop=selected.offsetTop-80
 }
 $('main').innerHTML=id?feature(id,period):page==='about'?about():page==='compat'?`<article><h1>웹 호환성 사전</h1><p>MDN 세부 문법별 지원 버전입니다. — 표시는 지원 버전 정보가 없는 경우입니다.</p><input type="search" id="keyQuery" placeholder="API, 요소, 속성 검색"><label><input type="checkbox" id="unlinked">그룹 미연결 항목만</label><div id="dictionary"></div></article>`:feed()
 if(page==='compat'){
  $('#keyQuery').oninput=updateKeys
  $('#unlinked').onchange=updateKeys
  updateKeys()
 }
 document.title=$('h1').textContent+' | Web Patch Notes'
}
const preview=document.createElement('aside')
preview.className='quick'
preview.hidden=true
document.body.append(preview)
let timer
function hidePreview(){
 clearTimeout(timer)
 preview.hidden=true
}
function deferHide(){
 clearTimeout(timer)
 timer=setTimeout(hidePreview,180)
}
$('main').addEventListener('pointerover',e=>{
 const a=e.target.closest('[data-preview]')
 if(!a||a.contains(e.relatedTarget)||e.pointerType!=='mouse')return
 hidePreview()
 timer=setTimeout(()=>{
  const id=a.dataset.preview
  const rect=a.getBoundingClientRect()
  preview.innerHTML=`<b>${data[id].name}</b><p>${data[id].description}</p>${monthPanel(id,month)}`
  preview.hidden=false
  preview.style.left=Math.max(10,Math.min(rect.left,innerWidth-preview.offsetWidth-12))+'px'
  preview.style.top=(rect.bottom+preview.offsetHeight+12<innerHeight?rect.bottom+6:Math.max(6,rect.top-preview.offsetHeight-6))+'px'
 },260)
})
$('main').addEventListener('pointerout',e=>{
 const a=e.target.closest('[data-preview]')
 if(a&&!a.contains(e.relatedTarget))deferHide()
})
preview.onpointerenter=()=>clearTimeout(timer)
preview.onpointerleave=deferHide
window.addEventListener('scroll',hidePreview)
window.addEventListener('resize',hidePreview)
document.addEventListener('keydown',e=>{if(e.key==='Escape')hidePreview()})
$('main').onclick=e=>{
 const change=e.target.closest('[data-month]')
 if(change&&change.dataset.month){month=change.dataset.month;render();return}
 const btn=e.target.closest('[data-tab]')
 if(e.target.hasAttribute('data-reset')){selected.clear();render()}
 if(!btn)return
 if($('#log')){
  stage=btn.dataset.tab
  btn.parentElement.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b===btn))
  $('#log').innerHTML=timeline(location.hash.split('/')[2]||ids[0],stage)
 }else{
  const k=btn.dataset.tab
  if(k==='all')selected.clear()
  else if(!selected.delete(k))selected.add(k)
  render()
  $(`[data-tab="${k}"]`).focus({preventScroll:true})
 }
}
$('main').onchange=e=>{if(e.target.tagName==='SELECT'){const options=months.filter(m=>m.startsWith(e.target.value));month=options.find(m=>m.slice(5)===month.slice(5))||options[0];render()}}
const dlg=$('dialog'), input=$('dialog input')
function search(){
 const q=qtext(input.value)
 const hits=ids.filter(i=>[data[i].name,data[i].category,data[i].description,i,...data[i].compat].join(' ').toLowerCase().includes(q))
 const rank=i=>[i,data[i].name.toLowerCase()].includes(q)?0:data[i].name.toLowerCase().includes(q)?1:2
 hits.sort((a,b)=>rank(a)-rank(b))
 $('#matches').innerHTML=hits.map(i=>link(i,data[i].name+arrow)).join('')||'<p>일치하는 기능이 없습니다.</p>'
}
$('#search').innerHTML=icon('M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6')+'<span>검색</span><kbd>/</kbd>'
$('#search').onclick=()=>{toggleMenu(false);input.value='';search();dlg.showModal()}
input.oninput=search
input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();document.querySelector("#matches a")?.click()}}
$('form').onsubmit=e=>{if(e.submitter===null&&$('#matches a'))$('#matches a').click()}
dlg.onclick=e=>{if(e.target===dlg||e.target.closest('a'))dlg.close()}
document.onkeydown=e=>{if(e.key==='Escape')toggleMenu(false);if(!dlg.open&&e.target.tagName!=='INPUT'&&e.key==='/'&&!e.ctrlKey){e.preventDefault();$('#search').click()}}
function theme(dark){
 document.documentElement.classList.toggle('dark',dark)
 $('#theme').innerHTML=icon(dark?'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2':'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z')
}
theme(localStorage.dark==='true')
$('#theme').onclick=()=>{theme(document.documentElement.classList.toggle('dark'));localStorage.dark=document.documentElement.classList.contains('dark')}
onhashchange=()=>{stage='all';toggleMenu(false);render();scrollTo(0,0)}
render()
