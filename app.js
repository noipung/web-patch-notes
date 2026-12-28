const localFile=location.protocol==='file:'
const rootPath=localFile?location.pathname:new URL('.',document.currentScript.src).pathname
document.body.insertAdjacentHTML('afterbegin',`<header>
<a data-page="patchnotes" href="./" class="brand"><svg viewBox="0 0 36 36" width="35" aria-hidden="true"><rect width="36" height="36" rx="10" fill="#345cff"/><path d="m12 11-7 7 7 7m12-14 7 7-7 7M21 7l-6 22" stroke="white" fill="none" stroke-width="2.6" stroke-linejoin="round"/></svg>Web Patch Notes</a>
<div class="tools"><button id="search" aria-label="기능 검색"></button><div class="themePicker"><button id="theme" aria-label="사이트 설정" aria-haspopup="menu" aria-controls="themeOptions" aria-expanded="false"></button><div id="themeOptions" role="menu" aria-label="사이트 설정" hidden></div></div></div>
<button id="menu" aria-label="메뉴 열기" aria-expanded="false" aria-controls="navigation">☰</button>
<nav id="navigation">
<a data-page="patchnotes" href="./" class="primary"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12H4m7-7-7 7 7 7"/></svg>패치노트로 돌아가기</a>
<div id="explore"></div>
<a data-page="about" href="./about">사이트 소개</a>
<a href="https://github.com/noipung/web-patch-notes" target="_blank" rel="noopener">GitHub ↗</a>
</nav></header>
<main class="wrap"></main>

<aside id="preview" class="quick" role="dialog" aria-labelledby="previewName" hidden></aside>
<dialog aria-label="기능 검색"><div class="searchPanel"><form method="dialog"><div class="scopePicker"><button id="scopeButton" type="button" aria-haspopup="menu" aria-controls="scopeOptions" aria-expanded="false"></button><div class="choiceMenu" id="scopeOptions" role="menu" aria-label="검색 범위" hidden></div></div><div id="groupTrail" role="group" aria-label="그룹 필터" hidden></div><input type="search" placeholder="기능명 + 설명 검색" aria-label="기능 검색" autofocus><button aria-label="닫기">✕</button></form><div class="searchTools"><div class="ageHelp"><button type="button" aria-label="기능 표시 안내" aria-controls="ageGuide" aria-expanded="false">?</button><div id="ageGuide" hidden></div></div><div id="searchTech" role="group" aria-label="기술 필터, 복수 선택 가능"></div><label class="recentFilter"><input type="checkbox" id="recentOnly" aria-label="최근 3개월 Newly">최근 3개월<span>Newly</span></label><label class="recentFilter groupFilter"><input id="groupView" type="checkbox" checked>그룹별 보기</label><div class="sortPicker"><button id="featureSort" aria-haspopup="menu" aria-controls="sortOptions" aria-expanded="false"></button><div id="sortOptions" role="menu" aria-label="그룹 내 정렬" hidden></div></div><button id="expandGroups" aria-controls="matches">전체 펼치기</button></div></div><div class="resultsPanel"><div id="matches"></div></div></dialog>`)
const $=s=>document.querySelector(s)
const {data,date,paths,groups:featureGroups}=JSON.parse(JSON.stringify(snapshot).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'))
const ids=Object.keys(data).sort((a,b)=>data[a].name.localeCompare(data[b].name))
const qtext=text=>text.trim().toLowerCase()
const escapeText=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
let highlightQuery=''
function highlighted(text,query=highlightQuery){
 if(!query)return escapeText(text)
 const lower=text.toLowerCase()
 let html='',start=0
 for(let i=lower.indexOf(query);i!==-1;i=lower.indexOf(query,start)){
  const end=i+query.length
  html+=escapeText(text.slice(start,i))+'<mark>'+escapeText(text.slice(i,end))+'</mark>'
  start=end
 }
 return html+escapeText(text.slice(start))
}
const icon=(path,w=20)=>`<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`
const labels={low:'Newly available',high:'Widely available',limited:'Limited availability',unknown:'Baseline 미확인'}
const baselineIcon=n=>'<span class="baselineIcon b'+n+'" aria-hidden="true"></span>'
const badge=t=>t==='unknown'?labels[t]:'<span class="badge '+t+'">'+baselineIcon(['limited','low','high'].indexOf(t))+labels[t]+'</span>'

function news(id,[d,msg,url,t,node,body]){
 const group=t==='low'||t==='high'?'baseline':t==='dev'?'browser':t
 return {id,d,msg,url,t,group,body,node:node??(t==='low'?1:2)}
}
let showSamsung=false
try{showSamsung=localStorage.getItem('showSamsung')==='true'}catch{}
let all,histories,months,years
function indexEvents(){
 all=ids.flatMap(id=>[...data[id].history,...data[id].events].map(row=>news(id,row)).concat(samsungEvent(id)||[]))
  .filter(e=>e.d&&e.d<=date).sort((a,b)=>b.d.localeCompare(a.d))
 histories=new Map()
 all.forEach((e,index)=>{
  e.index=index
  if(!histories.has(e.id))histories.set(e.id,[])
  histories.get(e.id).push(e)
 })
 months=[...new Set(all.map(e=>e.d.slice(0,7)))]
 years=[...new Set(months.map(m=>m.slice(0,4)))]
}
indexEvents()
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
let month=months[0]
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
 if(!showSamsung)return {left,uncertain,reached:f.low&&f.low<=d,cells,info:d+' 기준 · '+notes.join(' / ')}
 const record=snapshot.samsung[id]
 const at=record?.date
 const supported=at&&at<=d
 const state=supported?(at.slice(0,7)===d.slice(0,7)?'added':'existing'):at||record?.status==='noFullSupport'?'pending':'unknown'
 const title='Samsung Internet · '+supportStates[state][1]+(supported?' '+record.version:'')
 notes.push(title)
 const complete=!!supported&&!left&&!uncertain
 return {samsung:{state,title},complete,left,uncertain,reached:f.low&&f.low<=d,cells,info:d+' 기준 · '+notes.join(' / ')}
}
function bars({cells,info,samsung}){
 const html=cells.map(({name,os,pc,phone})=>{
  const bar=(state,label)=>`<i class="${state}" title="${name} ${label} · ${supportStates[state][1]}">${state==='unknown'?'?':''}</i>`
  return `<span class="engine ${name}">${bar(pc,'데스크톱')}${os?bar(phone,os):''}</span>`
 }).join('')
 return `<span class="gauge" role="img" aria-label="${info}">${html}${samsung?`<span class="engine Samsung"><i class="${samsung.state}" title="${samsung.title}">${samsung.state==='unknown'?'?':''}</i></span>`:''}</span>`
}
function legend(){
 return `<div class="supportKey">${environments.map(([name,,,os])=>`<span class="engine ${name}"><i></i>${name}${os?' · '+os:''}</span>`).join('')}${showSamsung?'<span class="engine Samsung"><i></i>Samsung Internet</span>':''}</div>`
}
function calendar(){
 const year=month.slice(0,4),pos=months.indexOf(month)
 const step=(target,label,path)=>`<button aria-label="${label}" data-month="${target||''}" ${target?'':'disabled'}>${icon(path,17)}</button>`
 const options=years.map(y=>`<button role="menuitemradio" tabindex="-1" data-choice="${y}" aria-checked="${y===year}">${y}년</button>`).join('')
 const cells=Array.from({length:12},(_,i)=>{
  const key=year+'-'+String(i+1).padStart(2,'0')
  const count=months.includes(key)?monthlyRows(key).length:null
  return `<button data-month="${key}" aria-pressed="${key===month}" ${months.includes(key)?'':'disabled'}>${i+1}월<small>${count??""}</small></button>`
 }).join('')
 return `<div class="calendar"><button id="yearButton" aria-label="연도 선택 · ${year}년" aria-haspopup="menu" aria-expanded="false" aria-controls="yearOptions">${year}년${icon('m6 9 6 6 6-6',15)}</button><div id="yearOptions" class="choiceMenu" role="menu" aria-label="연도 선택" hidden>${options}</div>
 <div class="months">${cells}</div><div class="steps">${step(months[pos+1],'이전 기록 월','m15 6-6 6 6 6')}${step(months[pos-1],'다음 기록 월','m9 6 6 6-6 6')}</div>
 <button data-month="${months[0]}" class="latest" ${pos?'':'disabled'}>최신</button></div>`
}
const baselineOrder=['plus',1,2]
const sections=['Baseline','브라우저 지원','부분 지원','실험 지원','개발','표준화','제안과 논의']
function monthlyRows(period=month){
 const merged=new Map()
 for(const e of all){
  if(!e.d.startsWith(period)||selected.size&&!techIndex.get(e.id).some(k=>selected.has(k)))continue
  const priority=e.group==='baseline'?0:e.group==='browser'?4-e.node:e.group==='spec'?5:6
  const key=showSamsung&&e.t==='high'?e.id+':high':priority>=4?[priority,e.id,e.d,e.node,e.body].join(':'):e.id+':'+(priority<2?'support':priority+':'+e.node)
  if(!merged.has(key))merged.set(key,{id:e.id,priority,main:e,events:[]})
  const row=merged.get(key)
  if(priority<row.priority){row.priority=priority;row.main=e}
  row.events.push(e)
 }
 const rows=[...merged.values()]
 for(const row of rows){
  const {low,high}=data[row.id]
  const at=showSamsung&&snapshot.samsung[row.id]?.date
  const milestone=low&&at&&(!high||at<high)&&row.events.find(e=>e.t===(at>low?'samsung':'low'))
  if(milestone){
   row.priority=0
   row.stage='plus'
   row.main=milestone
  }else if(row.priority===0)row.stage=row.main.node
  if(row.priority===1)row.progress=progress(row.id,row.main.d)
  row.order=row.priority===0?baselineOrder.indexOf(row.stage):row.progress?row.progress.complete?-1:row.progress.uncertain||!row.progress.left&&!row.progress.reached?8:row.progress.left:0
 }
 return rows.sort((a,b)=>a.priority-b.priority||a.order-b.order||b.main.d.localeCompare(a.main.d)||data[a.id].name.localeCompare(data[b.id].name))
}
const releaseTime=d=>`<time datetime="${d}">${+d.slice(8)}일</time>`
function browserIcon(name,size){
 const paths={Samsung:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M4 12C-6 23 25 11 23 6Q22 4 18 6',Edge:'M2 12a10 10 0 0 1 20-1c0 3-2 5-5 5-3 0-5-2-5-4 2 0 3-1 3-2 0-2-2-3-4-3-4 0-7 2-9 5Zm0 0c0 6 4 10 10 10 4 0 7-2 9-5-6 3-14 0-14-5 0-2 2-4 4-5',Chrome:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 8h9M8.5 14 4 6m11.5 8-4.5 8',Safari:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M17 7l-3 7-7 3 3-7zM10 10l4 4',Firefox:'M4 5Q0 14 6 19a10 10 0 0 0 15-11l-3-5 1 5Q14 2 10 2l3 5Q7 6 8 12q1 5 7 2-5 7-10 0z'}
 return icon(paths[name],size)
}
const browserVersion=/^(?:(Android|iOS) )?(Chrome|Edge|Firefox|Safari) ([^에 ·]+)/
function releaseChips(events){
 const chips=new Map()
 for(const e of events){
  if(e.t==='samsung'){
   const {version}=snapshot.samsung[e.id]
   chips.set('Samsung',{d:e.d,name:'Samsung',desktop:version})
   continue
  }
  if(e.t!=='browser')continue
  const match=e.msg.match(browserVersion)
  if(!match)continue
  const [,os,name,v]=match
  const key=e.d+'/'+name+'/'+e.node
  if(!chips.has(key))chips.set(key,{d:e.d,name})
  const chip=chips.get(key)
  if(os){chip.os=os;chip.mobile=v}
  else chip.desktop=v
 }
 return [...chips.values()].sort((a,b)=>a.d.localeCompare(b.d)||a.name.localeCompare(b.name))
}
function versionIcon({name,desktop,os,mobile}){
 const label=[desktop&&(name==='Samsung'?'Samsung Internet Android ':name+' 데스크톱 ')+desktop,mobile&&name+' '+os+' '+mobile].filter(Boolean).join(' · ')
 const extra=mobile&&mobile!==desktop?`<small>${os} ${mobile}</small>`:''
 return `<span class="version ${name}" title="${label}" aria-label="${label}" role="img">${browserIcon(name,15)}${desktop||''}${extra}</span>`
}
function releaseChip(chip){
 return `<span class="release">${releaseTime(chip.d)}${versionIcon(chip)}</span>`
}
function bundles(rows){
 const groups=new Map()
 for(const row of rows){
  const {main:e,events}=row
  const chips=releaseChips(events)
  const key=JSON.stringify([e.d,e.group,e.node,row.stage,chips,row.progress?.complete])
  if(!groups.has(key))groups.set(key,{e,chips,stage:row.stage,items:[]})
  groups.get(key).items.push(row)
 }
 return [...groups.values()]
}
function stageTag(e,showBody=true){
 const key=e.body||e.group
 const [name,description]=stages[key][e.node]
 const path=milestones[key]?.[e.node]
 const symbol=e.group==='baseline'?baselineIcon(e.node):path?icon(path,15):''
 return `<span class="tag ${e.group} n${e.node}" title="${description}">${symbol}${showBody&&e.body?e.body+' ':''}${name}</span>`
}
function updateGroup({e,chips,items}){
 const showDate=!chips.length||e.group==='baseline'&&(e.node===2||chips.at(-1).d!==e.d)
 const heading=showDate?`<div class="releaseDate">${releaseTime(e.d)}${chips.length?'<small>도달</small>':''}</div>`:''
 return `<div class="entry bundle"><div class="shared">${heading}${chips.map(releaseChip).join('')}</div>${featureList(items)}</div>`
}
const techNames={mediatypes:'Media',webassembly:'Wasm',webextensions:'Extensions',webdriver:'WebDriver',css:'CSS',javascript:'JS',api:'Web API',html:'HTML',svg:'SVG',http:'HTTP',mathml:'MathML',manifests:'Web App Manifest'}
const techShort={api:'API',manifests:'Manifest'}
const techMark=k=>`<small class="techMark tech-${k}" title="${techNames[k]||'미분류'}">${techShort[k]||techNames[k]||'미분류'}</small>`
function marksFor(id){
 return data[id].technologies.length?data[id].technologies:['other']
}
function featureName(id,at){
 return flame(id,at)+data[id].name
}
function flame(id,at=date){
 const {signals}=data[id]
 if(!signals?.threshold||signals.threshold.slice(0,10)>at)return ''
 return `<svg class="flame" width="15" height="16" viewBox="0 0 20 22" role="img" aria-label="개발자 관심도 50표 이상"><title>50표 달성 · ${signals.threshold.slice(0,10)}</title><path fill="#f36522" d="M9 1c1 6-7 8-7 13a8 8 0 0 0 16 0c0-3-1-5-3-7 0 2-1 3-2 4 1-4-1-8-4-10Z"/><path fill="#ffcc59" d="M10 11c0 3-4 4-4 7a4 4 0 0 0 8 0c0-3-2-5-4-7Z"/></svg>`
}
function feedLink(main,body,cls='eventName',group){
 const {id,index}=main
 const marks=marksFor(id).filter(k=>k!==group).map(techMark).join('')
 return `<button class="${cls}" data-preview="${id}" data-event="${index}" aria-haspopup="dialog" aria-expanded="false">${marks}${body}</button>`
}
function featureList(items){
 const votes=id=>data[id].signals?.upvotes??-1
 const byInterest=(a,b)=>votes(b.id)-votes(a.id)||data[a.id].name.localeCompare(data[b.id].name)
 const links=(rows,group)=>'<div class="featureLinks">'+rows.sort(byInterest).map(({id,progress,main})=>feedLink(main,'<b>'+featureName(id,main.d)+'</b>'+(progress?bars(progress):''),'update',group)).join('')+'</div>'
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
  const day=items[i-1]?.main.d===e.d?'':+e.d.slice(8)+'일'
  return `<div class="entry eventRow ${e.group}"><time datetime="${e.d}">${day}</time>${e.group==='browser'?'':stageTag(e)}${feedLink(e,featureName(id,e.d))}<span>${events.map(x=>ext(x.url,eventTitle(x))).join('<br>')}</span></div>`
 }).join('')
}
function plusBadge(){
 return '<span class="tag baseline n1">'+baselineIcon(1)+plusLabel()+'</span>'
}
function plusLabel(){
 return '<span class="plusLabel" title="Newly와 Samsung Internet 지원을 모두 충족한 달 · 사이트 자체 분류">Newly + <span role="img" aria-label="Samsung Internet">'+browserIcon('Samsung',16)+'</span></span>'
}
function releaseRows(items){
 const rows=bundles(items)
 if(items[0].priority!==0)return rows.map(updateGroup).join('')
 const stagesByNode=new Map()
 for(const row of rows){
  if(!stagesByNode.has(row.stage))stagesByNode.set(row.stage,[])
  stagesByNode.get(row.stage).push(row)
 }
 return [...stagesByNode.values()].map(group=>`<div class="stageBlock" id="baseline-${group[0].stage}"><div class="stageLabel">${group[0].stage==='plus'?plusBadge():stageTag(group[0].e)}</div><div>${group.map(updateGroup).join('')}</div></div>`).join('')
}
function groupedFeed(rows,heading,section){
 const groups=new Map()
 let group
 sections.forEach((label,i)=>{
  if(guideGroups[i])group=guideGroups[i]
  const items=rows.filter(r=>r.priority===i)
  if(items.length)groups.set(group,(groups.get(group)||'')+section(label,i,items))
 })
 return [...groups].map(([name,content])=>heading(name)+content).join('')
}
function feed(){
 const rows=monthlyRows()
 const html=groupedFeed(rows,name=>'<div class="guideGroup">'+name+'</div>',(label,i,items)=>`<section class="bucket" id="section-${i}"><h2>${icon(guideSymbols[i],21)}${label}<small>${items.length}</small><a class="guideHelp" href="${guideUrl(guideIds[i])}" data-page="about" data-guide="${guideIds[i]}" aria-label="${label} 설명 보기">?</a></h2>${i===1?legend():''}<div class="feed">${i>=4?textRows(items):releaseRows(items)}</div></section>`)
 return `<h1 class="period">${month.slice(0,4)}년 ${+month.slice(5)}월 <small>${rows.length}건</small></h1>
 ${html||'<p class="empty">이번 달에는 해당 소식이 없어요. <button data-reset>전체 보기</button></p>'}`
}
const ext=(url,label)=>!/^https?:\/\/[^\s"<>]+$/.test(url)?label:`<a target="_blank" rel="noopener" href="${url}">${label} ↗</a>`
const stages={
 plan:[['선행 논의','같은 문제를 다룬 이른 기록입니다.'],['구체안 논의','구체적인 문법이나 동작을 제안하고 검토합니다.'],['의결','작업반이 관련 제안에 합의한 기록입니다. 현재 CSSWG 의결 댓글을 수집합니다.']],
 spec:[['ED','Editor’s Draft · 편집자가 수시로 갱신하는 초안입니다.'],['WD','Working Draft · W3C가 공개한 작업 초안입니다. 날짜는 조사한 발행본에서 문법을 확인한 시점입니다.'],['CR','Candidate Recommendation · 구현과 테스트로 명세를 검증하는 후보 권고안입니다.'],['REC','Recommendation · W3C가 공식 표준으로 채택한 권고안입니다.']],
 baseline:[['Limited','Limited availability · Baseline 대상 브라우저 중 지원하지 않는 곳이 있습니다.'],['Newly','Newly available · 대상 브라우저 모두에서 사용할 수 있습니다.'],['Widely','Widely available · 공통 지원 후 30개월이 지났습니다.']],
 browser:[['개발 진행','개발이 진행된 단계입니다. 표시한 날짜는 개발 기록 등록일입니다. 실제 구현 시작일과 다를 수 있습니다.'],['실험 지원','실험 채널 또는 플래그 기록입니다. 해당 그룹의 일부 문법일 수 있으며 최초 지원 버전과 다를 수 있습니다.'],['부분 지원','기본 설정에서 일부 문법만 지원합니다. 이 단계를 건너뛸 수도 있습니다.'],['정식 지원','기능 그룹을 기본 설정에서 지원하는 버전의 출시일입니다.']]
}
const milestones={
 plan:['M3 4h18v12H9l-6 5zM7 8h10M7 12h6','M9 18h6m-5 3h4M8 15a7 7 0 1 1 8 0v1H8z','M3 12l5 5L21 4M12 17l2 2 8-9'],
 spec:['M4 16 16 4l4 4-12 12H4zM13 7l4 4','M5 3h10l4 4v14H5zM9 11h6M9 15h6','M10 17a7 7 0 1 1 0-14 7 7 0 0 1 0 14m5-2 6 6M7 10l2 2 4-4','M12 2 3 6v6q1 6 9 10 8-4 9-10V6zM8 12l3 3 5-6'],
 browser:['M8 6l-6 6 6 6M16 6l6 6-6 6M14 3l-4 18','M8 3h8m-6 0v6L3 21h18L14 9V3M7 15h10','M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18v18M12 8h8m-8 4h9m-9 4h8','M3 4h18v16H3zM3 9h18M9 14l2 2 4-4']
}
for(const [k,names] of Object.entries(paths)){
 stages[k]=k==='W3C'?stages.spec:names.map(name=>[k==='TC39'&&name!=='연도판'?'Stage '+name:k==='Wasm'&&name!=='완료'?'Phase '+name:name,'공식 자료에 직접 연결되는 기록만 표시합니다.'])
 milestones[k]=names.map((_,i)=>milestones.spec[Math.min(i,3)])
}
function sidebar(){
 const rows=monthlyRows()
 const link=(id,name,count,symbol)=>count?`<button data-section="${id}">${symbol}${name}<small>${count}</small></button>`:''
 const list=groupedFeed(rows,name=>'<strong>'+name+'</strong>',(name,i,items)=>
  i?link('section-'+i,name,items.length,icon(guideSymbols[i],16)):
  baselineOrder.map(n=>link('baseline-'+n,n==='plus'?plusLabel():stages.baseline[n][0],items.filter(r=>r.stage===n).length,baselineIcon(n==='plus'?1:n))).join(''))
 return calendar()+'<div class="filters"><strong>기술</strong>'+techFilters()+'</div>'+(list?'<div class="outline guideMenu">'+list+'</div>':'')
}
let sectionJump
function markSection(){
 const buttons=[...document.querySelectorAll('[data-section]')]
 if(!buttons.length)return
 const atEnd=scrollY>0&&scrollY+innerHeight>=document.documentElement.scrollHeight-1
 if(sectionJump&&(!sectionJump.button.isConnected||(!sectionJump.moving&&Math.abs(sectionJump.y-scrollY)>1)))sectionJump=null
 const current=sectionJump?.button||(atEnd?buttons.at(-1):null)||buttons.filter(b=>document.getElementById(b.dataset.section).getBoundingClientRect().top<=90).at(-1)||buttons[0]
 for(const b of buttons)b.toggleAttribute('data-current',b===current)
}
window.addEventListener('scroll',markSection,{passive:true})
window.addEventListener('scrollend',()=>{
 if(sectionJump)sectionJump.moving=false
 markSection()
})
window.addEventListener('resize',markSection)
const menu=$('#menu')
function toggleMenu(open){
 menu.setAttribute('aria-expanded',String(open))
 menu.setAttribute('aria-label',open?'메뉴 닫기':'메뉴 열기')
 menu.textContent=open?'✕':'☰'
}
menu.onclick=()=>toggleMenu(menu.getAttribute('aria-expanded')!=='true')
$('nav').onclick=e=>{if(e.target.closest('a'))toggleMenu(false)}
const guideIds=['baseline','browser-support','partial-support','experimental-support','development','standardization','proposals','interest','sources']
const guideNames=[...sections,'개발자 관심도','출처와 업데이트']
const guideGroups={0:'지원 상태',4:'기능이 만들어지는 과정',7:'데이터 안내'}
const guideSymbols=['M3 12l5 5L19 6M12 17l2 2 8-9','M3 5h18v14H3zM3 9h18M6 7h1',milestones.browser[2],milestones.browser[1],milestones.browser[0],milestones.spec[1],milestones.plan[0],'M4 20V10m6 10V4m6 16v-7m5 7H2','M12 11v6m0-10v.5M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0']
function guideHeading(i){
 const group=guideGroups[i]?'<div class="guideGroup">'+guideGroups[i]+'</div>':''
 return group+'<h2 id="'+guideIds[i]+'" tabindex="-1">'+icon(guideSymbols[i],21)+guideNames[i]+'</h2>'
}
function guideMenu(){
 return '<div class="outline guideMenu">'+guideIds.map((id,i)=>
  (guideGroups[i]?'<strong>'+guideGroups[i]+'</strong>':'')+
  `<button data-section="${id}">${icon(guideSymbols[i],16)}${guideNames[i]}</button>`).join('')+'</div>'
}
function guideUrl(id){
 return pageUrl('about')+(id?(localFile?'/':'#')+id:'')
}
function guideTarget(){
 const id=localFile?location.hash.split('/')[2]:location.hash.slice(1)
 return guideIds.includes(id)?id:''
}
function focusAboutSection(id){
 const target=document.getElementById(id)
 if(!target)return
 target.focus({preventScroll:true})
 target.scrollIntoView()
 const button=$('[data-section="'+id+'"]')
 sectionJump={button,y:scrollY,moving:false}
 markSection()
}
function guideExample(e){
 if(!e)return ''
 const query=new URLSearchParams({month:e.d.slice(0,7),feature:e.id,event:eventKey(e),step:eventKey(e)})
 return `<a class="guideExample" href="${rootPath}?${query}"><time>${e.d}</time>${stageTag(e)}${releaseChips([e]).map(versionIcon).join('')}<b>${featureName(e.id,e.d)} ↗</b></a>`
}
function supportGuide(){
 const id='subgrid'
 const releases=(histories.get(id)||[]).filter(e=>e.group==='browser'&&e.node===3).reverse()
 const months=new Map()
 for(const e of releases){
  const key=e.d.slice(0,7)
  if(!months.has(key))months.set(key,[])
  months.get(key).push(e)
 }
 const rows=[...months].map(([m,events])=>{
  const d=events.at(-1).d
  return `<a href="${rootPath}?month=${m}&feature=${id}" class="gaugeRow"><time>${m.replace('-','.')}</time><span>${releaseChips(events).map(releaseChip).join('')}</span>${bars(progress(id,d))}</a>`
 }).join('')
 return `<div class="guideSample"><div class="sampleHead">${techMark('css')} Subgrid <small>지원 이력</small></div>
 ${rows}${legend()}</div>
 <div class="barKey">${['added','existing','pending','unknown'].map((s,i)=>`<span class="gauge"><span class="engine Chrome"><i class="${s}">${i===3?'?':''}</i></span>${['이번 달 추가','이전부터 지원','미지원','날짜 미확인'][i]}</span>`).join('')}</div>`
}
function browserExample(node){
 const e=all.find(e=>e.group==='browser'&&e.node===node&&data[e.id].name.length<25&&(node===0||browserVersion.test(e.msg)))
 return guideExample(e)
}
function interestGuide(){
 const id=ids.find(id=>flame(id))
 if(!id)return ''
 const votes=data[id].signals
 return `<div class="guideExample">${marksFor(id).map(techMark).join('')}<b>${featureName(id,date)}</b>${ext(votes.link,votes.upvotes+'표')}<small>50표 달성 · ${votes.threshold.slice(0,10)}</small></div>`
}
function standardsGuide(){
 const summaries={
  W3C:'CSS와 웹 접근성 지침 등 다양한 웹 표준을 개발하는 국제 컨소시엄입니다.',
  WHATWG:'HTML과 DOM 등 웹의 핵심 명세를 지속적으로 갱신하는 표준화 그룹입니다.',
  TC39:'JavaScript의 언어 표준인 ECMAScript를 개발하는 Ecma International의 기술 위원회입니다.',
  RFC:'HTTP 같은 인터넷 기술의 규격과 설계 원칙을 담은 문서 시리즈입니다.',
  Wasm:'WebAssembly(Wasm)는 브라우저 등에서 코드를 실행하는 바이너리 형식입니다. W3C의 WebAssembly 작업반이 표준화를 맡습니다.',
  WICG:'새로운 웹 기능을 표준으로 제안하기 전에 아이디어와 설계를 검토하는 W3C 커뮤니티 그룹입니다.'
 }
 const groups=[
 ['W3C','https://www.w3.org/policies/process/',[
   '편집자가 논의 중인 변경 사항을 수시로 반영하는 초안입니다.',
   '작업반이 초안을 공개하고 의견을 받습니다.',
   '후보 권고안을 여러 브라우저에서 구현하고 호환성을 검증합니다.',
   '검토를 마친 명세를 W3C 권고안으로 발행합니다.'
  ]],
 ['WHATWG','https://whatwg.org/working-mode',[
   '명세에서 해결할 문제나 개선할 점을 논의합니다.',
   '명세를 어떻게 바꿀지 구체적인 수정안을 제출합니다.',
   '검토를 마친 수정안을 명세에 반영합니다.',
   '계속 갱신되는 명세에서 기능을 확인한 기록입니다. 최초 반영일과 다를 수 있습니다.'
  ]],
 ['TC39','https://tc39.es/process-document/',[
   '새로운 JavaScript 기능에 대한 아이디어를 공유합니다.',
   '위원회가 문제와 해결 방향을 정식으로 검토합니다.',
   '문법과 동작을 명세 초안으로 작성합니다.',
   '주요 설계에 합의하고 테스트로 동작을 검증합니다.',
   '실제 구현과 사용 경험을 바탕으로 남은 문제를 확인합니다.',
   '검증을 마치고 ECMAScript 표준에 포함하기로 확정합니다.',
   '해당 기능이 실린 ECMAScript 연도별 발행본입니다.'
  ]],
 ['RFC','https://www.ietf.org/process/standards/',[
   '인터넷 기술의 설계와 동작을 초안으로 공개하고 의견을 받습니다.',
   '문서에 RFC 번호를 부여해 발행합니다. 실험이나 정보 제공 목적의 RFC도 있습니다.'
  ]],
 ['Wasm','https://github.com/WebAssembly/meetings/blob/main/process/phases.md',[
   'WebAssembly에 추가할 기능의 아이디어를 공유합니다.',
   '커뮤니티 그룹에서 정식 제안으로 논의합니다.',
   '기능의 동작과 설계를 구체적으로 문서화합니다.',
   '실제로 구현하고 테스트해 설계를 검증합니다.',
   '작업반에서 표준 명세에 반영할 내용을 검토합니다.',
   '기능의 표준화가 끝난 단계입니다.',
   '제안 목록에서 완료 상태를 확인한 기록입니다.'
  ]],
 ['WICG','https://wicg.io/',[
   '해결하려는 문제와 웹에 새 기능이 필요한 이유를 공유합니다.',
   '커뮤니티에서 설계를 구체화해 문서로 공개합니다. 이후 표준 채택 여부는 별도로 결정됩니다.'
  ]]
 ]
 return '<div class="standardsGuide">'+groups.map(([key,url,descriptions])=>{
  const steps=descriptions.map((text,node)=>'<li>'+stageTag({body:key,group:'spec',node},false)+'<span>'+text+'</span></li>').join('')
  return `<section><h3>${ext(url,key)}</h3><p class="groupIntro">${summaries[key]}</p><ol class="guideFlow">${steps}</ol></section>`
 }).join('')+'</div>'
}
function about(){
 return `<article class="about">
 <h1>사이트 소개</h1>
 <p class="lead">Web Patch Notes는 웹 기능이 언제 어떤 브라우저에서 지원되기 시작했는지 월별로 정리합니다.</p>
 <p class="asOf">데이터 기준일 <time>${date}</time> · 웹 기능 ${ids.length.toLocaleString('ko-KR')}개</p>
 <h2>이번 달에 달라진 점 찾기</h2>
 <p>패치노트에서 월을 선택하면 주요 브라우저가 공통으로 지원하기 시작한 기능과 브라우저별 변경 사항을 볼 수 있습니다. 기능 이름을 누르면 설명과 지원 버전, 변경 이력이 열립니다.</p>
 <p><button class="findFeature">기능 검색</button>에서 기술별로 범위를 좁히거나, 그룹별 보기를 끄고 전체 기능을 최신순·이름순·관심도순으로 살펴보세요.</p>
 ${guideHeading(0)}
 <p>Baseline은 Chrome, Edge, Firefox, Safari 등 주요 브라우저의 데스크톱과 모바일 지원 상태를 요약합니다.</p>
 <dl>${[
  [badge('limited'),'대상 브라우저 중 일부에서 아직 지원하지 않습니다.'],
  [badge('low'),'모든 대상 브라우저에서 지원하기 시작했습니다.'],
  [badge('high'),'공통 지원이 시작된 지 30개월 이상 지났습니다.']
 ].map(([symbol,desc])=>'<div><dt>'+symbol+'</dt><dd>'+desc+'</dd></div>').join('')}</dl>
 <aside class="samsungGuide">
 <h3><button id="guideSamsung" role="switch" aria-checked="${showSamsung}">Samsung Internet 표시<span aria-hidden="true"></span></button></h3>
 <p>켜면 패치노트와 기능 창에 Samsung Internet 지원 정보가 추가됩니다. 검색창 옆 설정에서도 변경할 수 있습니다.</p>
 <dl><div><dt>${plusBadge()}</dt><dd>Newly와 Samsung Internet 지원을 모두 충족한 달에 표시합니다. 이 사이트에서만 쓰는 분류로, 공식 Baseline 판정에는 영향을 주지 않습니다.</dd></div></dl>
 </aside>
 ${guideExample(all.find(e=>e.id==='subgrid'&&e.t==='low'))}
 <p>Subgrid의 Newly 기록을 눌러 지원 버전과 변경 이력을 확인해 보세요.</p>
 ${guideHeading(1)}
 <p>Subgrid가 Firefox에서 시작해 다른 브라우저로 확대되는 과정을 살펴보세요. 각 행을 누르면 해당 월의 기록이 열립니다.</p>
 <div id="guideSupport">${supportGuide()}</div>
 <p>날짜 옆 숫자는 브라우저 버전입니다. 두 칸씩 붙은 막대는 왼쪽이 데스크톱, 오른쪽이 모바일입니다. Edge는 데스크톱만 표시합니다.</p>
 ${guideHeading(2)}
 ${browserExample(2)}
 <p>기능의 일부만 쓸 수 있는 상태입니다. 예를 들어 CSS 속성은 인식하지만 일부 값이 동작하지 않을 수 있습니다. 기능 이름을 눌러 연결된 문서에서 필요한 문법의 지원 범위를 확인하세요.</p>
 ${guideHeading(3)}
 ${browserExample(1)}
 <p>브라우저 설정에서 실험 옵션을 켜거나 시험판을 사용해야 동작하는 경우입니다. 정식 출시 전에 동작이나 문법이 바뀔 수 있습니다.</p>
 ${guideHeading(4)}
 ${browserExample(0)}
 <p>브라우저 개발팀이 구현 작업을 공개적으로 기록한 시점입니다. 예를 들어 ChromeStatus 등록일은 실제 코드를 작성하기 시작한 날이나 사용자가 기능을 쓸 수 있게 된 날과 다를 수 있습니다.</p>
 ${guideHeading(5)}
 <p>표준화와 브라우저 구현은 동시에 진행될 수 있습니다. 명세가 초안인 동안에도 여러 브라우저가 기능을 지원해 Widely에 도달할 수 있습니다.</p>
 <p>각 분류의 이름을 누르면 원문 절차를 볼 수 있습니다.</p>
 ${standardsGuide()}
 ${guideHeading(6)}
 <div class="standardsGuide"><section><ol class="guideFlow">${['해결하려는 문제를 다룬 초기 기록입니다.','문제를 해결할 문법과 동작을 검토합니다.','작업반이 특정 쟁점에 합의합니다. 현재는 CSSWG의 공개 의결을 수집합니다.'].map((text,node)=>'<li>'+stageTag({group:'plan',node})+'<span>'+text+'</span></li>').join('')}</ol></section></div>
 ${guideHeading(7)}
 ${interestGuide()}
 <p>불꽃은 Developer Signals 이슈에서 50번째 추천을 확인한 날부터 표시합니다. 투표 수는 종료된 이슈를 포함해 수집 시점까지 누적한 값입니다. 투표 기록이 없는 기능은 관심도순에서 뒤에 표시합니다.</p>
 ${guideHeading(8)}
 <p>기능 목록과 브라우저 지원 정보, 개발자 투표는 매일 확인합니다. 명세와 제안, 구현 이력은 매주 추가로 확인합니다. 출처의 갱신 시점에 따라 반영이 늦어질 수 있습니다.</p>
 <p>패치노트에는 날짜를 확인한 소식만 싣습니다. 실험이나 부분 지원 기록이 없어도 해당 단계를 거쳤을 수 있습니다.</p>
 <div class="refs">${ext('https://github.com/web-platform-dx/web-features','web-features')}${ext('https://web-platform-dx.github.io/name-and-logo-usage-guidelines/','Baseline')}${ext('https://github.com/mdn/browser-compat-data','MDN BCD')}${ext('https://webstatus.dev/','WebStatus')}${ext('https://chromestatus.com/','ChromeStatus')}${ext('https://www.w3.org/TR/','W3C')}${ext('https://github.com/web-platform-dx/developer-signals','Developer Signals')}</div>
 </article>`
}
function feedQuery(includeMonth=false){
 const query=new URLSearchParams()
 if(includeMonth||month!==months[0])query.set('month',month)
 for(const key of selected)query.append('tech',key)
 return query
}
function pageUrl(page){
 if(page!=='patchnotes')return rootPath+(localFile?'#/':'')+page
 const query=feedQuery()
 return rootPath+(query.size?'?'+query:'')
}
function restorePage(){
 const query=new URLSearchParams(location.search)
 const path=location.pathname.slice(rootPath.length).split('/')[0]
 const route=(path!=='index.html'&&path)||(query.has('about')&&'about')||query.get('page')||location.hash.split('/')[1]
 const page=route==='about'?'about':'patchnotes'
 month=months.includes(query.get('month'))?query.get('month'):months[0]
 selected.clear()
 for(const key of query.getAll('tech'))if(key!=='all'&&Object.hasOwn(technologies,key))selected.add(key)
 toggleMenu(false)
 const id=query.get('feature')
 if(page==='patchnotes'&&id&&Object.hasOwn(data,id)){
  openFeature(id,query)
 }else{
  const target=page==='about'?guideTarget():''
  const y=history.state?.feedY||0
  render(page,true,target)
  if(target)focusAboutSection(target)
  else{
   scrollTo(0,y)
   if(y)requestAnimationFrame(()=>{if(history.state?.feedY===y)scrollTo(0,y)})
   markSection()
  }
 }
}
function eventKey(e){
 if(e.t==='samsung')return e.d+'-samsung'
 return [e.d,e.t,e.node,e.body].filter(x=>x!=null).join('-')
}
function previewUrl(id,event){
 const query=feedQuery(true)
 query.set('feature',id)
 const source=all[anchor.dataset.event]
 if(source&&document.querySelectorAll('[data-preview="'+CSS.escape(id)+'"]').length>1)query.set('event',eventKey(source))
 if(event&&source&&eventKey(event)!==eventKey(source))query.set('step',eventKey(event))
 history.replaceState(null,'',rootPath+'?'+query)
}
function openFeature(id,query,term=''){
 const events=histories.get(id)||[]
 const records=query?events.filter(e=>e.d.startsWith(query.get('month')||'')):[]
 const e=records.find(r=>eventKey(r)===query?.get('event'))||records[0]||events[0]
 if(e)month=e.d.slice(0,7)
 if(selected.size&&!techIndex.get(id).some(k=>selected.has(k)))selected.clear()
 render('patchnotes',!!query)
 const row=e&&monthlyRows().find(r=>r.events.includes(e))
 const el=row?$(`[data-event="${row.main.index}"]`):$('#search')
 const step=events.find(r=>eventKey(r)===query?.get('step'))
 const center=()=>{
  if(el===anchor&&row){
   el.scrollIntoView({block:'center'})
   positionPreview()
   markSection()
  }
 }
 if(row)el.scrollIntoView({block:'center'})
 showPreview(el,id,step||(query?row?.main:e),term)
 if(query)document.fonts.ready.then(()=>requestAnimationFrame(center))
}
function render(page='patchnotes',replace=false,target=''){
 hidePreview(false,false)
 const url=page==='about'?guideUrl(target):pageUrl(page)
 if(location.pathname+location.search+location.hash!==url)history[replace?'replaceState':'pushState'](null,'',url)
 for(const a of document.querySelectorAll('nav a')){
  if(a.dataset.page===page)a.setAttribute('aria-current','page')
  else a.removeAttribute('aria-current')
 }
 $('main').innerHTML=page==='about'?about():feed()
 for(const link of document.querySelectorAll('a[data-page]'))link.href=link.dataset.guide?guideUrl(link.dataset.guide):pageUrl(link.dataset.page)
 $('#explore').innerHTML=$('.period')?sidebar():guideMenu()
 bindYear()
 markSection()
 if(page==='about'){
  $('.findFeature').onclick=()=>$('#search').click()
  $('#guideSamsung').onclick=toggleSamsung
 }
 document.title=$('h1').textContent+' | Web Patch Notes'
}
const preview=$('#preview')
let anchor=null
function hidePreview(restore=false,sync=true){
 if(sync&&anchor)history.replaceState(null,'',pageUrl('patchnotes'))
 preview.hidden=true
 anchor?.setAttribute('aria-expanded','false')
 if(restore)anchor?.focus({preventScroll:true})
 anchor=null
}
function positionPreview(){
 if(preview.hidden)return
 const r=anchor?.getBoundingClientRect()
 const w=preview.offsetWidth,h=preview.offsetHeight
 const centered=!r||anchor===$('#search')||innerWidth<600
 const x=centered?(innerWidth-w)/2:Math.min(r.left,innerWidth-w-12)
 const y=centered?(innerHeight-h)/2:r.bottom+h+18<=innerHeight?r.bottom+6:r.top-h-6
 preview.style.left=Math.max(10,x)+'px'
 preview.style.top=Math.max(10,y)+'px'
}
function samsungEvent(id){
 if(!showSamsung)return null
 const record=snapshot.samsung[id]
 return record?.date?{d:record.date,t:'samsung',id,group:'browser',node:3,msg:'Samsung Internet '+record.version}:null
}
function samsungVersion(id){
 const {version,date,status}=snapshot.samsung[id]||{}
 const text=version||(status==='noFullSupport'?'—':'?')
 const detail=version?'지원 시작 버전':text==='—'?'정식 지원 버전 미확인':'자료 없음'
 const label='Samsung Internet (Android) '+text+' · '+detail+(date?' · '+date:'')+' · MDN BCD '+snapshot.samsungBCD
 return `<span class="version Samsung" role="img" aria-label="${label}" title="${label}">${browserIcon('Samsung',17)}<b>${text}</b></span>`
}
function historySteps(id){
 const groups=new Map()
 for(const e of histories.get(id)||[]){
  const match=e.group==='browser'&&e.msg.match(browserVersion)
  const release=match&&e.node===3
  const key=[e.d,release||e.t==='low'?'release':[e.group,e.body,e.node,match?.[2]].join(':')].join('/')
  if(!groups.has(key))groups.set(key,{main:e,events:[]})
  const step=groups.get(key)
  step.events.push(e)
  if(e.t==='low')step.main=e
 }
 return [...groups.values()].sort((a,b)=>a.main.d.localeCompare(b.main.d))
}
function previewTitle(id){
 const {name,mdn,spec,titleLinks,draftHeading}=data[id]
 function link(label,url,source='MDN'){
  if(!url||!/^https?:\/\/[^\s"<>]+$/.test(url))return label
  const badge=source==='MDN'?'':'<small>'+source+'</small>'
  return '<a target="_blank" rel="noopener" href="'+url+'" title="'+source+' 열기 (새 탭)">'+label+'<span>'+badge+'↗</span></a>'
 }
 if(data[id].reviewedLinks)return data[id].reviewedLinks.map(([text,url])=>{
  if(!url)return text
  const host=new URL(url).hostname
  return link(text,url,host==='developer.mozilla.org'?'MDN':host==='github.com'?'GitHub':url===spec?'명세':'문서')
 }).join('')
 if(titleLinks)return titleLinks.map(([text,url])=>link(text,url)).join('')
 if(mdn)return link(name,mdn)
 const target=draftHeading&&spec?.includes('#')?spec+':~:text='+encodeURIComponent(draftHeading):spec
 return link(name,target,spec?.startsWith('https://github.com/')?'제안':'명세')
}
function setupHistory(id,initialEvent){
 const steps=historySteps(id)
 const box=preview.querySelector('.quickHistory')
 if(!steps.length){box.remove();previewUrl(id);return}
 let pos=initialEvent?steps.findIndex(s=>s.events.includes(initialEvent)):steps.length-1
 const [prev,jump,next]=box.querySelectorAll('button')
 const track=box.querySelector('.positions')
 const dots=steps.map(()=>track.appendChild(document.createElement('i')))
 const visible=Math.min(7,dots.length)
 function update(){
  const {main:e,events}=steps[pos]
  previewUrl(id,e)
  if(initialEvent&&data[id].signals)preview.querySelector('.interestLabel').innerHTML=flame(id,e.d)+'개발자 관심도'
  const samsung=e.t==="samsung"
  const chips=samsung?[]:releaseChips(events)
  prev.disabled=pos===0
  next.disabled=pos===steps.length-1
  const label=samsung?samsungVersion(id):(e.group==='browser'&&e.node===3?'':stageTag(e))+chips.map(versionIcon).join('')
  jump.innerHTML=`<time datetime="${e.d}">${e.d.replaceAll('-','.')}</time>${label}`
  jump.title=samsung?jump.querySelector('.Samsung').title:'해당 월 패치노트로 이동 · '+e.msg
  const start=Math.max(0,Math.min(pos-3,dots.length-visible))
  dots.forEach((dot,i)=>{
   const slot=i-start
   const edge=Math.min(start>0?slot:3,start+visible<dots.length?visible-1-slot:3)
   let scale=[.38,.56,.75,.75][edge]
   if(slot<0||slot>=visible)scale=0
   if(i===pos)scale=1
   dot.style.transform=`translateX(${(slot-(visible-1)/2)*11}px) scale(${scale})`
   dot.classList.toggle('current',i===pos)
  })
  positionPreview()
 }
 function move(delta){
  pos+=delta
  update()
  if(delta<0?prev.disabled:next.disabled)jump.focus({preventScroll:true})
 }
 prev.onclick=()=>move(-1)
 next.onclick=()=>move(1)
 jump.onclick=()=>{
  const e=steps[pos].main
  month=e.d.slice(0,7)
  if(selected.size&&!techIndex.get(id).some(k=>selected.has(k)))selected.clear()
  const row=monthlyRows().find(r=>r.events.includes(e))
  render()
  const target=$(`[data-event="${row.main.index}"]`)
  target.scrollIntoView({block:'center'})
  target.focus({preventScroll:true})
 }
 update()
}
function groupPath(key){
 const path=[]
 for(;key;key=featureGroups[key].parent)path.unshift(key)
 return path
}
function groupLink(key){
 return '<button type="button" data-group-key="'+key+'">'+featureGroups[key].name+'</button>'
}
function previewGroups(groups){
 if(!groups?.length)return ''
 const siblings=new Map()
 for(const key of groups){
  const parent=featureGroups[key].parent
  if(!siblings.has(parent))siblings.set(parent,[])
  siblings.get(parent).push(groupLink(key))
 }
 const rows=[]
 for(const [parent,names] of siblings){
  const path=groupPath(parent).map(groupLink)
  path.push(names.join(' · '))
  rows.push('<li>'+path.join(' › ')+'</li>')
 }
 return '<ul class="previewGroups" aria-label="소속 그룹">'+rows.join('')+'</ul>'
}
function showPreview(el,id,initial=all[el.dataset.event],term=''){
 hidePreview()
 anchor=el
 anchor.setAttribute('aria-expanded','true')
 const f=data[id]
 const versions=new Map([...f.support,...f.misc])
 const browsers=environments.map(([name,key])=>{
  const v=versions.get(key)
  const label=name+' '+(v||'지원 버전 미확인')
  return `<span class="version ${name}" role="img" aria-label="${label}" title="${label}">${browserIcon(name,17)}<b>${v||'—'}</b></span>`
 }).join('')
 const links=[(f.reviewedLinks?!f.reviewedLinks.some(([,u])=>u===f.spec):f.mdn)&&f.spec&&ext(f.spec,'명세'),ext(f.url,'WebStatus')].filter(Boolean)
 preview.innerHTML=`${previewGroups(f.group)}<div class="quickTitle"><h2 id="previewName">${previewTitle(id)}</h2><button aria-label="닫기">${icon('M6 6l12 12M6 18 18 6',17)}</button></div>
 <div class="descriptionBar">${badge(f.status)}${f.original?'<button type="button" aria-controls="featureDescription">원문 보기</button>':''}</div>
 <p id="featureDescription" lang="${f.original?'ko':'en'}" aria-live="polite">${highlighted(snapshot.data[id].description,term)}</p>
 ${f.signals?`<div class="interest" title="Developer Signals 누적 추천 수"><span class="interestLabel">${flame(id)}개발자 관심도</span> ${ext(f.signals.link,f.signals.upvotes+'표')}${f.signals.threshold?`<small>50표 달성 · ${f.signals.threshold.slice(0,10)}</small>`:''}</div>`:''}
 <div class="quickSupport" title="지원 시작 버전 · — 표시는 지원 버전 미확인">${browsers}${showSamsung?samsungVersion(id):''}</div>
 <div class="quickHistory" role="group" aria-label="변경 이력">
 <button aria-label="이전 이력">${icon('m15 6-6 6 6 6',18)}</button>
 <button class="jump" aria-live="polite"></button>
 <button aria-label="다음 이력">${icon('m9 6 6 6-6 6',18)}</button>
 <div class="positions" aria-hidden="true"></div></div>
 <div class="quickLinks">${links.join('')}</div>`
 const toggle=preview.querySelector('.descriptionBar button')
 if(toggle)toggle.onclick=()=>{
  const body=$('#featureDescription')
  const original=body.lang!=='en'
  body.lang=original?'en':'ko'
  body.innerHTML=original?f.original:highlighted(snapshot.data[id].description,term)
  toggle.textContent=original?'번역 보기':'원문 보기'
  positionPreview()
 }
 setupHistory(id,initial)
 preview.hidden=false
 positionPreview()
 preview.querySelector('.quickTitle button').focus({preventScroll:true})
}
preview.onclick=e=>{
 const button=e.target.closest('[data-group-key]')
 if(button)openSearch(button.dataset.groupKey)
 else if(e.target.closest('.quickTitle button'))hidePreview(true)
}
document.addEventListener('pointerdown',e=>{
 if(!e.target.closest('header')&&menu.getAttribute('aria-expanded')==='true')toggleMenu(false)
 if(!preview.contains(e.target)&&!anchor?.contains(e.target))hidePreview()
})
document.addEventListener('focusin',e=>{
 if(anchor&&!preview.contains(e.target)&&!anchor?.contains(e.target))hidePreview()
})
window.addEventListener('resize',positionPreview)
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!preview.hidden)hidePreview(true)})
$('main').onclick=e=>{
 const el=e.target.closest('[data-preview]')
 if(el){
  if(el===anchor)hidePreview()
  else showPreview(el,el.dataset.preview)
  return
 }
 if(e.target.hasAttribute('data-reset')){selected.clear();render()}
}
function refreshFeed(){
 render()
 scrollTo(0,0)
 markSection()
}
$('#explore').onclick=e=>{
 const section=e.target.closest('[data-section]')
 if(section){
  toggleMenu(false)
  if($('.about'))history.replaceState(history.state,'',guideUrl(section.dataset.section))
  const target=document.getElementById(section.dataset.section)
  const top=scrollY+target.getBoundingClientRect().top-parseFloat(getComputedStyle(target).scrollMarginTop)
  const y=Math.max(0,Math.min(top,document.documentElement.scrollHeight-innerHeight))
  const moving=Math.abs(scrollY-y)>1&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&'onscrollend' in window
  sectionJump={button:section,y,moving}
  window.scrollTo({top:y,behavior:moving?'smooth':'instant'})
  markSection()
  return
 }
 const change=e.target.closest('[data-month]')
 if(change&&change.dataset.month){month=change.dataset.month;toggleMenu(false);refreshFeed();return}
 const btn=e.target.closest('[data-tab]')
 if(!btn)return
 const k=btn.dataset.tab
  if(k==='all')selected.clear()
  else if(!selected.delete(k))selected.add(k)
  refreshFeed()
  $(`[data-tab="${k}"]`).focus({preventScroll:true})
}
function bindChoice(button,menu,choose,columns=1){
 function show(open,focus=false){
  button.setAttribute('aria-expanded',open)
  menu.hidden=!open
  if(open){
   const current=menu.querySelector('[aria-checked=true]')
   current.focus({preventScroll:true})
   current.scrollIntoView({block:'nearest'})
  }else if(focus)button.focus({preventScroll:true})
 }
 button.onclick=()=>show(menu.hidden)
 button.onkeydown=e=>{
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();show(true)}
 }
 menu.onclick=e=>{
  const option=e.target.closest('[data-choice]')
  if(!option)return
  show(false,true)
  choose(option.dataset.choice)
 }
 menu.onkeydown=e=>{
  const buttons=[...menu.children],i=buttons.indexOf(document.activeElement)
  const move={ArrowDown:i+columns,ArrowUp:i-columns,ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:buttons.length-1}
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();show(false,true)}
  else if(Object.hasOwn(move,e.key)){
   e.preventDefault()
   buttons[Math.max(0,Math.min(buttons.length-1,move[e.key]))].focus()
  }
 }
}
function bindYear(){
 const button=$('#yearButton')
 if(!button)return
 bindChoice(button,$('#yearOptions'),year=>{
  if(year===month.slice(0,4))return
  const options=months.filter(m=>m.startsWith(year+'-'))
  month=options.find(m=>m.slice(5)===month.slice(5))||options[0]
  refreshFeed()
  $('#yearButton').focus({preventScroll:true})
 },3)
}
for(const event of ['pointerdown','focusin'])document.addEventListener(event,e=>{
 for(const menu of document.querySelectorAll('.choiceMenu:not([hidden])')){
  const button=$('[aria-controls="'+menu.id+'"]')
  if(!menu.contains(e.target)&&!button.contains(e.target)){
   menu.hidden=true
   button.setAttribute('aria-expanded','false')
  }
 }
})
const dlg=$('dialog'), input=$('dialog input[type=search]')
const scopeLabels={name:'기능명',description:'기능명 + 설명',group:'그룹명',all:'전체'}
const scopeButton=$('#scopeButton'),scopeMenu=$('#scopeOptions')
let scope='description'
function updateScope(){
 scopeButton.innerHTML=scopeLabels[scope]+icon('M6 9l6 6 6-6',14)
 scopeButton.setAttribute('aria-label','검색 범위 · '+scopeLabels[scope])
 scopeMenu.innerHTML=Object.entries(scopeLabels).map(([key,label])=>
  '<button type="button" role="menuitemradio" tabindex="-1" data-choice="'+key+'" aria-checked="'+(scope===key)+'">'+label+icon('M5 12l4 4L19 6',16)+'</button>').join('')
 input.placeholder=matchMedia('(max-width:540px)').matches?'검색':scopeLabels[scope]+' 검색'
}
bindChoice(scopeButton,scopeMenu,key=>{
 scope=key
 updateScope()
 applyFilters()
 input.focus()
})
const groupName=key=>snapshot.groups[key]?.name??'원본 그룹 없음'
const children=new Map(),byTopic=new Map([['ungrouped',[]]])
for(const [key,{parent=''}] of Object.entries(featureGroups)){
 if(!children.has(parent))children.set(parent,[])
 children.get(parent).push(key)
 byTopic.set(key,[])
}
for(const keys of children.values())keys.sort((a,b)=>groupName(a).localeCompare(groupName(b),'en'))
const searchable=new Map()
for(const id of ids){
 const f=snapshot.data[id],parents=new Set()
 for(let key of f.group||[]){
  while(key&&!parents.has(key)){
   parents.add(key)
   key=featureGroups[key].parent
  }
 }
 if(!parents.size)parents.add('ungrouped')
 for(const key of parents)byTopic.get(key).push(id)
 const name=[id,f.name].join(' ').toLowerCase()
 const description=name+' '+(f.description||'').toLowerCase()
 const group=[...parents,...Array.from(parents,groupName)].join(' ').toLowerCase()
 const all=[description,group,...f.technologies.map(k=>techNames[k]||k),...f.technologies,...f.compat].join(' ').toLowerCase()
 searchable.set(id,{name,description,group,all})
}
const monthIndex=d=>Number(d.slice(0,4))*12+Number(d.slice(5,7))
const age=id=>data[id].low?monthIndex(date)-monthIndex(data[id].low):Infinity
const recentFirst=(a,b)=>(data[b].low||'').localeCompare(data[a].low||'')
const recentOnly=$('#recentOnly')
const groupView=$('#groupView')
try{groupView.checked=localStorage.getItem('groupView')!=='false'}catch{}
const sortLabels={recent:'최신순',name:'이름순',votes:'관심도순'}
const sortButton=$('#featureSort'),sortMenu=$('#sortOptions')
const byName=new Intl.Collator('en',{numeric:true,sensitivity:'base'})
const votesFor=id=>data[id].signals?.upvotes??-1
let sortKey='recent'
try{
 const saved=localStorage.getItem('featureSort')
 if(Object.hasOwn(sortLabels,saved))sortKey=saved
}catch{}
function compareFeatures(a,b){
 const order=sortKey==='recent'?recentFirst(a,b):sortKey==='votes'?votesFor(b)-votesFor(a):0
 return order||byName.compare(data[a].name,data[b].name)
}
function updateSort(){
 sortButton.innerHTML=sortLabels[sortKey]+icon('M6 9l6 6 6-6',14)
 const scope=groupView.checked?'그룹 내 정렬':'전체 정렬'
 sortMenu.setAttribute('aria-label',scope)
 sortButton.setAttribute('aria-label',scope+' · '+sortLabels[sortKey])
 sortMenu.innerHTML=Object.entries(sortLabels).map(([key,label])=>
  '<button role="menuitemradio" tabindex="-1" data-sort="'+key+'" aria-checked="'+(key===sortKey)+'">'+label+icon('M5 12l4 4L19 6',16)+'</button>').join('')
}
updateSort()
function showSort(open,focus=false){
 sortMenu.hidden=!open
 sortButton.setAttribute('aria-expanded',open)
 if(open)sortMenu.querySelector('[aria-checked=true]').focus({preventScroll:true})
 else if(focus)sortButton.focus({preventScroll:true})
}
sortButton.onclick=()=>showSort(sortMenu.hidden)
sortMenu.onclick=e=>{
 const option=e.target.closest('[data-sort]')
 if(!option)return
 showSort(false,true)
 sortKey=option.dataset.sort
 try{localStorage.setItem('featureSort',sortKey)}catch{}
 updateSort()
 if(searchTimer!==null)return applyFilters()
 if(!groupView.checked)return search()
 for(const list of matches.querySelectorAll('.hitList')){
  list.innerHTML=Array.from(list.children,el=>el.dataset.result).sort(compareFeatures).map(searchHit).join('')
 }
 layoutGroups()
}
sortMenu.onkeydown=e=>{
 const items=[...sortMenu.children],i=items.indexOf(document.activeElement)
 const keys={ArrowDown:(i+1)%items.length,ArrowUp:(i+items.length-1)%items.length,Home:0,End:items.length-1}
 if(e.key==='Escape'){e.preventDefault();e.stopPropagation();showSort(false,true)}
 else if(Object.hasOwn(keys,e.key)){e.preventDefault();items[keys[e.key]].focus()}
}
for(const event of ['focusin','pointerdown'])dlg.addEventListener(event,e=>{
 if(!sortMenu.hidden&&!e.target.closest('.sortPicker'))showSort(false)
})
dlg.addEventListener('close',()=>showSort(false))
function searchHit(id){
 const f=data[id],monthsOld=age(id)
 const supported=f.low&&f.low<=date
 const state=supported?(f.status==='high'?'high':'low'):f.status
 const mark={limited:0,low:1,high:2}[state]
 const symbol=mark===undefined?'?':baselineIcon(mark)
 const key=marksFor(id).find(k=>searchTech.has(filterKey(k)))||marksFor(id)[0]
 const opacity=supported?1-.48*Math.min(monthsOld/30,1):.76
 const hint=(techNames[key]||key)+' · '+(labels[state]||'')+(supported?' · Newly '+f.low:'')+(f.high&&f.high<=date?' · Widely '+f.high:'')
 const raw=snapshot.data[id]
 const match=descriptionTerm()&&!raw.name.toLowerCase().includes(highlightQuery)&&raw.description.toLowerCase().includes(highlightQuery)
 const doc=match?'<span class="descriptionMatch" role="img" aria-label="설명 일치">'+icon('M5 3h10l4 4v14H5zM14 3v5h5M9 12h6M9 16h4',14)+'</span>':''
 const votes=sortKey==='votes'&&votesFor(id)>=0?'<small class="voteCount">'+votesFor(id).toLocaleString('ko-KR')+'표</small>':''
 return '<button data-result="'+id+'" class="tech-'+key+'" '+(match?'data-description-match':'title="'+hint+'"')+'><span class="hitStatus" role="img" aria-label="'+hint+'">'+symbol+'</span><span class="hitName" style="--opacity:'+opacity.toFixed(2)+'">'+flame(id)+(scope==='group'?data[id].name:highlighted(snapshot.data[id].name))+'</span>'+doc+votes+'</button>'
}
const roots=[...children.get(''),'ungrouped']
const direct=new Map([...byTopic].map(([key,list])=>[key,list.filter(id=>
 !(children.get(key)||[]).some(child=>byTopic.get(child).includes(id))
)]))
const matches=$('#matches')
function descriptionTerm(){
 return scope==='description'||scope==='all'?highlightQuery:''
}
const excerpt=document.createElement('div')
excerpt.id='descriptionExcerpt'
excerpt.setAttribute('role','tooltip')
excerpt.hidden=true
dlg.append(excerpt)
function hideExcerpt(){excerpt.hidden=true}
function showExcerpt(e){
 const result=e.target.closest('[data-description-match]')
 if(!result||!descriptionTerm())return hideExcerpt()
 const text=snapshot.data[result.dataset.result].description
 const index=text.toLowerCase().indexOf(highlightQuery)
 const start=Math.max(0,index-38),end=index+highlightQuery.length+54
 excerpt.innerHTML=(start?'…':'')+highlighted(text.slice(start,end))+(end<text.length?'…':'')
 excerpt.hidden=false
 const r=result.getBoundingClientRect()
 excerpt.style.left=Math.max(8,Math.min(r.left,innerWidth-excerpt.offsetWidth-8))+'px'
 excerpt.style.top=(r.bottom+excerpt.offsetHeight+14<innerHeight?r.bottom+6:Math.max(8,r.top-excerpt.offsetHeight-6))+'px'
}
matches.addEventListener('pointerover',e=>{if(e.pointerType==='mouse')showExcerpt(e)})
matches.addEventListener('pointerout',hideExcerpt)
matches.addEventListener('focusin',showExcerpt)
matches.addEventListener('focusout',hideExcerpt)
matches.addEventListener('scroll',hideExcerpt)
dlg.addEventListener('close',hideExcerpt)
const searchTech=new Set()
const expandGroups=$('#expandGroups')
const techBar=$('#searchTech')
techBar.innerHTML=Object.entries(technologies).map(([key,label])=>
 '<button class="tech-'+key+'" data-tech="'+key+'">'+label+'</button>').join('')
techBar.onclick=e=>{
 const key=e.target.closest('[data-tech]')?.dataset.tech
 if(!key)return
 if(key==='all')searchTech.clear()
 else if(searchTech.has(key))searchTech.delete(key)
 else searchTech.add(key)
 applyFilters()
}
function syncExpand(){
 const expanded=!matches.querySelector('details:not([open])')
 expandGroups.disabled=!matches.querySelector('details')
 expandGroups.textContent=expanded&&!expandGroups.disabled?'전체 접기':'전체 펼치기'
}
const columnWidths=[720,1120,1500,1900].map(width=>matchMedia('(min-width:'+width+'px)'))
// Keep each root intact and in order. Minimize squared column heights so a
// large group cannot force all remaining groups into a single short column.
function balanceColumns(grid,groups,count){
 const first=document.createElement('div')
 first.append(...groups)
 grid.replaceChildren(first)
 const heights=[0]
 for(const group of groups)heights.push(heights.at(-1)+group.offsetHeight)
 const size=groups.length
 const cost=Array.from({length:count+1},()=>Array(size+1).fill(Infinity))
 const cuts=cost.map(()=>[])
 cost[0][0]=0
 for(let col=1;col<=count;col++){
  for(let end=col;end<=size;end++){
   for(let start=col-1;start<end;start++){
    const score=cost[col-1][start]+(heights[end]-heights[start])**2
    if(score<cost[col][end]){
     cost[col][end]=score
     cuts[col][end]=start
    }
   }
  }
 }
 let end=size
 const columns=[]
 for(let col=count;col>0;col--){
  const start=cuts[col][end]
  const column=document.createElement('div')
  column.append(...groups.slice(start,end))
  columns.unshift(column)
  end=start
 }
 grid.replaceChildren(...columns)
}
// Wrapped titles and mobile rows change the height of the sticky stack.
function updateGroupOffsets(){
 const offsets=new Map()
 for(const group of matches.querySelectorAll('details[open]')){
  const parent=group.parentElement.closest('details')
  const top=offsets.get(parent)||0
  offsets.set(group,top+group.firstElementChild.offsetHeight)
 }
 for(const [group,bottom] of offsets){
  group.lastElementChild.style.setProperty('--group-top',bottom+'px')
 }
}
let offsetFrame
function scheduleOffsets(){
 cancelAnimationFrame(offsetFrame)
 offsetFrame=requestAnimationFrame(updateGroupOffsets)
}
function layoutGroups(){
 const flat=matches.querySelector('.flatList')
 if(flat){
  flat.style.columnCount=flat.childElementCount<=6?1:1+columnWidths.filter(m=>m.matches).length
  return
 }
 scheduleOffsets()
 const grid=matches.querySelector('.groupColumns')
 if(!grid)return
 const groups=[...grid.querySelectorAll('details')].filter(el=>!el.parentElement.closest('details'))
 const count=Math.min(groups.length,1+columnWidths.filter(m=>m.matches).length)
 grid.style.setProperty('--columns',count)
 if(count>1&&dlg.open&&matches.classList.contains('balanced'))return balanceColumns(grid,groups,count)
 grid.replaceChildren(...Array.from({length:count},(_,i)=>{
  const column=document.createElement('div')
  column.append(...groups.slice(Math.ceil(i*groups.length/count),Math.ceil((i+1)*groups.length/count)))
  return column
 }))
}
let layoutWidth=0
new ResizeObserver(()=>{
 if(!dlg.open||matches.clientWidth===layoutWidth)return
 layoutWidth=matches.clientWidth
 layoutGroups()
}).observe(matches)
for(const width of columnWidths)width.onchange=layoutGroups
document.fonts.ready.then(()=>{if(dlg.open)layoutGroups()})
expandGroups.onclick=()=>{
 if(searchTimer!==null)applyFilters()
 const expand=!!matches.querySelector('details:not([open])')
 matches.classList.toggle('balanced',expand)
 for(const group of matches.querySelectorAll('details'))group.open=expand
 layoutGroups()
 matches.scrollTop=0
 syncExpand()
}
matches.addEventListener('toggle',()=>{
 scheduleOffsets()
 syncExpand()
},true)
const help=$('.ageHelp button')
const guide=$('#ageGuide')
guide.innerHTML='<strong>기능 표시 안내</strong><p>글자색은 기술 종류를 나타내요. 위 필터에서 여러 기술을 함께 선택할 수 있어요.</p>'+
 ['Limited','Newly','Widely'].map((name,i)=>'<div><span class="hitStatus">'+baselineIcon(i)+'</span><b>'+name+'</b>'+['일부 브라우저만 지원','주요 브라우저 공통 지원 시작','공통 지원 후 30개월 경과'][i]+'</div>').join('')+
 '<p>Newly가 된 지 얼마 안 됐을수록 글자가 진해요. 이름에 마우스를 올리면 날짜를 볼 수 있어요.</p>'
function showGuide(open){
 guide.hidden=!open
 help.setAttribute('aria-expanded',open)
}
help.onclick=()=>showGuide(guide.hidden)
dlg.addEventListener('focusin',e=>{if(e.target!==help)showGuide(false)})
dlg.addEventListener('cancel',e=>{
 if(!guide.hidden){e.preventDefault();showGuide(false)}
})
let browsing=[],wasBalanced=false
function search(){
 hideExcerpt()
 const q=qtext(input.value)
 highlightQuery=q
 for(const button of techBar.children){
  const key=button.dataset.tech
  button.setAttribute('aria-pressed',key==='all'?!searchTech.size:searchTech.has(key))
 }
 const active=!!groupKey||!!q||recentOnly.checked||searchTech.size>0
 const pool=groupKey?byTopic.get(groupKey):ids
 const hits=new Set(pool.filter(id=>searchable.get(id)[scope].includes(q)&&
  (!searchTech.size||techIndex.get(id).some(k=>searchTech.has(k)))&&
  (!recentOnly.checked||(data[id].low<=date&&age(id)<3))))
 const filtered=list=>list.filter(id=>hits.has(id))
 function branch(key){
  const count=filtered(byTopic.get(key)).length
  if(!count)return ''
  const nested=(children.get(key)||[]).map(branch).join('')
  const rows=filtered(direct.get(key)).sort(compareFeatures).map(searchHit).join('')
  return accordion(key,groupName(key),count,nested+(rows?'<div class="hitList">'+rows+'</div>':''),active)
 }
 function accordion(key,name,count,body,expanded=false){
  return '<details data-group="'+key+'"'+(expanded||(!active&&browsing.includes(key))?' open':'')+'><summary><span>'+(scope==='group'||scope==='all'?highlighted(name):escapeText(name))+'</span><small>'+count+'</small></summary><div>'+body+'</div></details>'
 }
 expandGroups.hidden=!groupView.checked
 if(!groupView.checked){
  matches.dataset.filtered='flat'
  matches.innerHTML=hits.size?'<div class="flatList">'+[...hits].sort(compareFeatures).map(searchHit).join('')+'</div>':'<p>일치하는 기능이 없습니다.</p>'
  layoutGroups()
  matches.scrollTop=0
  return
 }
 const groups=(groupKey?[groupKey]:roots).map(branch).filter(Boolean)
 const columns=groups.length>1&&(!active||hits.size>6)
  ?'<div class="groupColumns">'+groups.join('')+'</div>'
  :groups.join('')
 matches.classList.toggle('balanced',active||wasBalanced)
 matches.dataset.filtered=String(active)
 matches.innerHTML=(columns||'<p>일치하는 기능이 없습니다.</p>')
 layoutGroups()
 matches.scrollTop=0
 syncExpand()
}
function selectHit(){
 if(composing)return
 if(searchTimer!==null)applyFilters()
 const results=[...matches.querySelectorAll('[data-result]')].filter(el=>el.getClientRects().length)
 const q=qtext(input.value)
 const best=results.find(el=>[el.dataset.result,snapshot.data[el.dataset.result].name.toLowerCase()].includes(q))||
  results.find(el=>snapshot.data[el.dataset.result].name.toLowerCase().includes(q))||results[0]
 best?.click()
}
$('#search').innerHTML=icon('M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6')+'<span>검색</span><kbd>/</kbd>'
const trail=$('#groupTrail')
let groupKey=''
function setGroup(key){
 groupKey=key
 trail.hidden=!key
 if(!key){trail.replaceChildren();return}
 const links=groupPath(key).map(k=>k===key?'<strong>'+featureGroups[k].name+'</strong>':groupLink(k))
 trail.innerHTML=links.join('<span aria-hidden="true">›</span>')+
  '<button type="button" aria-label="그룹 필터 해제">'+icon('M6 6l12 12M6 18 18 6',14)+'</button>'
}
function changeGroup(key){
 setGroup(key)
 applyFilters()
 input.focus({preventScroll:true})
}
trail.onclick=e=>{
 const button=e.target.closest('button')
 if(button)changeGroup(button.dataset.groupKey||'')
}
function openSearch(key=''){
 hidePreview()
 toggleMenu(false)
 input.value=''
 recentOnly.checked=false
 searchTech.clear()
 showGuide(false)
 browsing=[]
 wasBalanced=false
 updateScope()
 setGroup(key)
 search()
 dlg.showModal()
}
$('#search').onclick=()=>openSearch()
groupView.onchange=()=>{
 try{localStorage.setItem('groupView',String(groupView.checked))}catch{}
 updateSort()
 applyFilters()
}
let searchTimer=null,composing=false
function cancelSearch(){
 clearTimeout(searchTimer)
 searchTimer=null
}
function applyFilters(){
 cancelSearch()
 if(matches.dataset.filtered==='false'){
  wasBalanced=matches.classList.contains('balanced')
  browsing=[...matches.querySelectorAll('details[open]')].map(el=>el.dataset.group)
 }
 search()
}
function queueSearch(){
 cancelSearch()
 if(!input.value)return applyFilters()
 searchTimer=setTimeout(applyFilters,150)
}
recentOnly.onchange=applyFilters
input.addEventListener('compositionstart',()=>{composing=true;cancelSearch()})
input.addEventListener('compositionend',()=>{composing=false;queueSearch()})
input.oninput=e=>{if(!composing&&!e.isComposing)queueSearch()}
dlg.addEventListener('close',()=>{composing=false;cancelSearch()})
input.onkeydown=e=>{
 if(e.isComposing||composing)return
 if(e.key==='Backspace'&&!e.repeat&&!input.value&&groupKey){e.preventDefault();changeGroup('')}
 if(e.key==='Enter'){e.preventDefault();selectHit()}
}
$('form').onsubmit=e=>{if(e.submitter===null){e.preventDefault();selectHit()}}
dlg.onclick=e=>{
 if(!e.target.closest('.ageHelp'))showGuide(false)
 const result=e.target.closest('[data-result]')
 if(result){
  dlg.close()
  openFeature(result.dataset.result,null,descriptionTerm())
 }else if(e.target===dlg)dlg.close()
}
document.onkeydown=e=>{if(e.key==='Escape')toggleMenu(false);if(!dlg.open&&e.target.tagName!=='INPUT'&&e.key==='/'&&!e.ctrlKey){e.preventDefault();$('#search').click()}}
const themePicker=$('#theme'),themeOptions=$('#themeOptions')
const systemDark=matchMedia('(prefers-color-scheme: dark)')
const modes={system:'시스템 설정',light:'라이트',dark:'다크'}
const themeIcons={
 system:'M3 4h18v13H3zM12 17v4M8 21h8',
 light:'M12 7a5 5 0 1 0 0 10 5 5 0 1 0 0-10M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 dark:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z'
}
themeOptions.innerHTML=Object.entries(modes).map(([key,text])=>'<button role="menuitemradio" tabindex="-1" data-mode="'+key+'">'+icon(themeIcons[key],17)+text+icon('M5 12l4 4L19 6',16)+'</button>').join('')
let mode='system'
themeOptions.insertAdjacentHTML('beforeend','<button id="samsungSetting" role="menuitemcheckbox" tabindex="-1">Samsung Internet 표시<span aria-hidden="true"></span></button>')
const samsungSetting=$('#samsungSetting')
function toggleSamsung(){
 try{localStorage.setItem('showSamsung',String(!showSamsung))}catch{}
 setSamsung(!showSamsung)
}
function setSamsung(enabled){
 showSamsung=enabled
 samsungSetting.setAttribute('aria-checked',enabled)
 indexEvents()
 if(!months.includes(month))month=months.find(m=>m<month)||months[0]
 if($('#guideSamsung')){
  $('#guideSamsung').setAttribute('aria-checked',enabled)
  $('#guideSupport').innerHTML=supportGuide()
  markSection()
 }else render('patchnotes',true)
}
samsungSetting.setAttribute('aria-checked',showSamsung)
themePicker.innerHTML=icon('M19.63 10.38 21.9 10.61 21.9 13.39 19.63 13.62 18.54 16.25 19.99 18.02 18.02 19.99 16.25 18.54 13.62 19.63 13.39 21.9 10.61 21.9 10.38 19.63 7.75 18.54 5.98 19.99 4.01 18.02 5.46 16.25 4.37 13.62 2.1 13.39 2.1 10.61 4.37 10.38 5.46 7.75 4.01 5.98 5.98 4.01 7.75 5.46 10.38 4.37 10.61 2.1 13.39 2.1 13.62 4.37 16.25 5.46 18.02 4.01 19.99 5.98 18.54 7.75ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',20)
function applyTheme(){
 const dark=mode==='system'?systemDark.matches:mode==='dark'
 document.documentElement.classList.toggle('dark',dark)
 themePicker.title='사이트 설정 · '+modes[mode]+(mode==='system'?' ('+(dark?'다크':'라이트')+')':'')
 themePicker.setAttribute('aria-label',themePicker.title)
 for(const item of themeOptions.querySelectorAll('[data-mode]'))item.setAttribute('aria-checked',item.dataset.mode===mode)
}
function restoreTheme(){
 let value
 try{value=localStorage.getItem('dark')}catch{}
 mode=value==='true'?'dark':value==='false'?'light':'system'
 applyTheme()
}
function showThemes(open,focus=false){
 themeOptions.hidden=!open
 themePicker.setAttribute('aria-expanded',open)
 if(open){
  toggleMenu(false)
  themeOptions.querySelector('[aria-checked=true]').focus({preventScroll:true})
 }else if(focus)themePicker.focus({preventScroll:true})
}
themePicker.onclick=()=>showThemes(themeOptions.hidden)
themeOptions.onclick=e=>{
 if(samsungSetting.contains(e.target))return toggleSamsung()
 const item=e.target.closest('[data-mode]')
 if(!item)return
 mode=item.dataset.mode
 try{
  if(mode==='system')localStorage.removeItem('dark')
  else localStorage.setItem('dark',String(mode==='dark'))
 }catch{}
 applyTheme()
 showThemes(false,true)
}
themeOptions.onkeydown=e=>{
 const list=[...themeOptions.children],index=list.indexOf(document.activeElement)
 const keys={ArrowDown:(index+1)%list.length,ArrowUp:(index+list.length-1)%list.length,Home:0,End:list.length-1}
 if(e.key==='Escape'){e.stopPropagation();showThemes(false,true)}
 else if(Object.hasOwn(keys,e.key)){e.preventDefault();list[keys[e.key]].focus()}
}
document.addEventListener('pointerdown',e=>{if(!themeOptions.hidden&&!e.target.closest('.themePicker'))showThemes(false)})
document.addEventListener('focusin',e=>{if(!themeOptions.hidden&&!e.target.closest('.themePicker'))showThemes(false)})
systemDark.addEventListener('change',applyTheme)
window.addEventListener('storage',e=>{if(e.key==='dark'||e.key===null)restoreTheme();if(e.key==='showSamsung'||e.key===null)setSamsung(e.newValue==='true')})
restoreTheme()
document.addEventListener('click',e=>{
 const link=e.target.closest('a[data-page]')
 if(!link||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
 e.preventDefault()
 toggleMenu(false)
 if(link.matches('nav .primary')&&history.state?.fromFeed){
  history.back()
  return
 }
 const fromFeed=link.dataset.page==='about'&&!!$('.period')
 if(fromFeed)history.replaceState({feedY:scrollY},'',location.href)
 const target=link.dataset.guide
 render(link.dataset.page,false,target)
 if(fromFeed)history.replaceState({fromFeed:true},'',location.href)
 if(target)focusAboutSection(target)
 else scrollTo(0,0)
 markSection()
})
history.scrollRestoration='manual'
window.addEventListener('popstate',restorePage)
restorePage()
