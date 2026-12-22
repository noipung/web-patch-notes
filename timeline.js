const proofLabels={confirmed:'확정',observed:'최초 확인',inferred:'추정',forecast:'예상',unknown:'미확인'}
const proofHelp={
 confirmed:'해당 사건이나 상태가 출처에 직접 기록되어 있습니다.',
 observed:'수집한 기록에서 처음 확인한 시점입니다. 실제 시작은 더 이를 수 있습니다.',
 inferred:'후속 단계가 확인되어 앞 단계가 진행됐다고 추정합니다. 날짜는 추정하지 않습니다.',
 forecast:'Newly 날짜에 30개월을 더한 예상일입니다. 지원 상태가 바뀌면 달라질 수 있습니다.',
 unknown:'현재 자료로는 이 단계에 도달했는지 확인할 수 없습니다.'
}
function proof(kind,row,version=''){
 const [when='',message='',url='']=row||[]
 return {kind:when.startsWith('≤')?'observed':kind,date:when.replace(/^≤\s*/,''),message,url,version}
}
function timelineRows(f){
 const rows=[]
 const earliest=list=>list.slice().sort((a,b)=>a[0].localeCompare(b[0]))[0]
 const baseline=[f.status==='limited'?proof('confirmed',['','현재 일부 환경에서만 지원합니다.',f.url]):null,
  f.low?proof('confirmed',[f.low,'Newly available',f.url]):null,
  f.high?proof('confirmed',[f.high,'Widely available',f.url]):null]
 if(f.status==='low'&&/^\d{4}-\d\d-\d\d$/.test(f.low)&&!f.high)baseline[2]=proof('forecast',[widelyDate(f.low),'Newly · '+f.low,'https://web.dev/baseline'])
 if(baseline.some(Boolean))rows.push({label:'Baseline',type:'baseline',nodes:baseline})
 for(const [label,v] of f.support){
  const releases=f.events.filter(e=>e[3]==='browser'&&e[1].startsWith(label+' '))
  const dev=earliest(f.history.filter(e=>e[3]==='dev'&&(label==='Chrome'?e[2].includes('chromestatus.com'):e[1].startsWith(label+' '))))
  const optional=n=>{
   const event=earliest(releases.filter(e=>e[4]===n))
   const notes=f.notes.filter(r=>r.name===label&&r.node===n)
   if(event){
    const version=event[1].split(' ')[1]
    const note=notes.find(r=>r.version===version&&r.source===event[2])
    return proof('observed',[event[0],note?.desc||event[1],event[2]],version)
   }
   const note=notes.sort((a,b)=>a.version.localeCompare(b.version,'en',{numeric:true}))[0]
   if(note)return proof('observed',['',note.desc,note.source],note.source.includes('/chromium/chromium/')&&note.version.split('.').length>2?note.version.split('.')[0]:note.version)
   const trial=n===1&&f.trials[label]
   return trial?proof('observed',['',trial[1],trial[2]],trial[0].replace(/^Chrome /,'')):null
  }
  const shipped=releases.find(e=>e[4]===3)
  const nodes=[dev?proof('observed',dev):null,optional(1),optional(2),
   shipped?proof('confirmed',shipped,v):v?proof('observed',['','지원 버전은 확인했지만 정확한 출시일은 알 수 없습니다.',f.url],v):null]
  if(nodes.some(Boolean))rows.push({label,type:'browser',nodes})
 }
 for(const [type,records] of Object.entries(f.tracks)){
  const nodes=records.map((row,i)=>row?proof((type==='WHATWG'&&i<3)||(type==='RFC'&&i===1)?'confirmed':'observed',row):null)
  const urls=[...f.specs,...f.proposals].filter(u=>({
   W3C:/\/\/(?:drafts\.csswg\.org|drafts\.css-houdini\.org|www\.w3\.org|w3c\.github\.io|svgwg\.org|gpuweb\.github\.io|webassembly\.github\.io|immersive-web\.github\.io|webaudio\.github\.io|webmachinelearning\.github\.io|github\.com\/w3c)\//,
   WHATWG:/\.spec\.whatwg\.org\/|github\.com\/whatwg\//,
   TC39:/\/\/tc39\.es\/|github\.com\/tc39\//,
   WICG:/wicg\.github\.io\/|github\.com\/wicg\//i,
   Wasm:/github\.com\/webassembly\//i,RFC:/rfc-editor\.org\/|httpwg\.org\//
  })[type]?.test(u))
  if(nodes.some(Boolean)||urls.length)rows.push({type,label:pathLabels[type]||type,nodes,url:urls[0]})
 }
 if(!Object.keys(f.tracks).length&&f.spec)rows.push({label:new URL(f.spec).hostname,type:'link',nodes:[],url:f.spec})
 const plan=[0,1,2].map(i=>{
  const row=earliest(f.history.filter(r=>r[3]==='plan'&&r[4]===i&&r[2]!==f.tracks.WHATWG?.[0]?.[2]))
  return row?proof('observed',row):null
 })
 if(plan.some(Boolean))rows.push({label:'제안과 논의',type:'plan',nodes:plan})
 for(const {type,nodes} of rows){
  for(let i=0;i<nodes.length;i++){
   if(nodes[i])continue
   const next=type==='baseline'?nodes.slice(i+1).find(n=>n&&n.kind!=='forecast'):
    type==='browser'&&i===0?nodes[3]:
    type==='TC39'&&[1,2,4].includes(i)?nodes.slice(i+1,6).find(n=>n&&n.kind==='observed'&&n.date):null
   if(next)nodes[i]=proof('inferred',['','근거가 된 후속 기록 · '+next.message,next.url])
   else if(type!=='browser'||(i!==1&&i!==2))nodes[i]=proof('unknown')
  }
 }
 return rows
}
function sourceLink(url){
 if(!url)return ''
 const u=new URL(url)
 const commit=u.pathname.match(/\/commit\/([0-9a-f]{7,40})/)
 const site=({'webstatus.dev':'WebStatus','api.webstatus.dev':'WebStatus','chromestatus.com':'ChromeStatus',
 'www.w3.org':'W3C 발행본','www.npmjs.com':'MDN BCD','bugzilla.mozilla.org':'Bugzilla','bugs.webkit.org':'WebKit',
 'github.com':'GitHub','raw.githubusercontent.com':'GitHub 원문','tc39.es':'TC39','web.dev':'Baseline 기준'})[u.hostname]||u.hostname
 return ext(url,site+(commit?' · '+commit[1].slice(0,7):''))
}
function evidenceKey(){
 return '<div class="proofKey">'+Object.entries(proofLabels).map(([k,name])=>
  `<span class="${k}" title="${proofHelp[k]}"><i></i>${k==='observed'?'≤ ':''}${name}</span>`).join('')+'</div>'
}
function renderTrack({type,label,nodes,url},f){
 if(!nodes.some(n=>n&&n.kind!=='unknown'))return `<div class="referenceOnly"><b>${label}</b>${ext(url,'명세 보기')}</div>`
 const current=nodes.findLastIndex(n=>n&&['confirmed','observed'].includes(n.kind))
 const dates=nodes.map(n=>n?.date).filter(d=>/^\d{4}-\d\d-\d\d$/.test(d))
 const reversed=dates.some((d,i)=>i&&d<dates[i-1])
 const caution=reversed?(type==='browser'?'개발 이슈 등록과 세부 문법 지원 시점은 기능 전체의 출시 순서와 다를 수 있습니다.':type==='TC39'?'제안 목록에서 처음 확인한 순서가 단계 순서와 다릅니다. 실제 승인일은 확인되지 않았습니다.':'출처마다 기록 시점이 달라 단계 순서와 날짜 순서가 다릅니다.'):''
 const heading=type==='browser'?`<span class="version ${label}">${browserIcon(label,17)}${label}</span>`:label
 const points=nodes.map((n,i)=>{
  if(!n)return ''
  const [name,hint]=stages[type][i]
  const {kind,date:d,version,message}=n
  const overdue=kind==='forecast'&&d<date
  const dateText=d?(kind==='observed'?'≤ ':'')+d+(overdue?' 예상 경과':kind==='forecast'?' 예상':''):''
  const title=name+(version?' '+version:'')
  const help=overdue?'예상일이 지났지만 '+date+' 기준 자료에서는 Widely 도달이 확인되지 않았습니다.':kind==='observed'&&!d?'출처에서 단계는 확인했지만 날짜는 확인되지 않았습니다.':proofHelp[kind]
  const links=[sourceLink(n.url)]
  if(overdue)links.push(sourceLink(f.url))
  if(type==='browser'&&i===3&&version&&f.mdn.length)links.push(ext(f.mdn[0],'MDN'))
  const evidence=`<div class="proofHead"><b>${label} · ${title}</b><span class="proofBadge ${kind}">${proofLabels[kind]}</span></div>
   ${d?'<strong>'+dateText+'</strong>':''}<p>${kind==='inferred'||kind==='forecast'||kind==='unknown'?help:hint+' '+(kind==='observed'&&(!d||type!=='browser')?help:'')}</p>
   ${message?'<p class="proofMessage">'+message+'</p>':''}
   ${caution?'<p>'+caution+'</p>':''}
   ${links.some(Boolean)?'<div class="proofSources">'+links.join('')+'</div>':''}`
  return `<button class="point n${i} ${kind} ${i===current?'now':''}" data-proof="${kind}" title="${proofLabels[kind]} · ${help}" aria-expanded="false">
   <i>${icon(milestones[type][i],14)}</i><b>${name}${version?' <span>'+version+'</span>':''}</b>
   <small>${dateText}</small><span class="srProof">${proofLabels[kind]}</span></button><template>${evidence}</template>`
 }).join('')
 return `<div class="track ${type}"><h3>${heading}</h3><div class="points">${points}</div>
 ${caution?'<p class="dateWarning">'+caution+'</p>':''}<div class="explain" hidden></div></div>`
}
function journeys(f){
 const rows=timelineRows(f)
 const panel=(title,items)=>items.length?`<section class="journey"><h2>${title}</h2>${items.map(row=>renderTrack(row,f)).join('')}</section>`:''
 const support=r=>r.type==='baseline'||r.type==='browser'
 return evidenceKey()+panel('지원 현황',rows.filter(support))+panel('표준화 과정',rows.filter(r=>!support(r)))
}
