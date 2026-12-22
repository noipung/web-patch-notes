const $=s=>document.querySelector(s)
const {data,date}=snapshot, ids=Object.keys(data)
const icon=(path,w=20)=>`<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`
const arrow=icon('M5 12h14m-6-6 6 6-6 6')
function diagram(id){
 const rect=(x,y,w,h,fill='none',rest='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${fill}" ${rest}/>`
 const drawings={
 anchor:rect(33,48,64,28,'var(--paper)')+rect(88,16,80,34,'currentColor')+'<path d="M98 27h60m-60 10h32" stroke="white" stroke-width="3"/><path d="M65 48V32h22" stroke-dasharray="3 3"/><circle cx="65" cy="48" r="4" fill="currentColor"/><path d="M48 62h34" stroke-width="3"/>',
 balance:[102,138,118,132].map((w,i)=>rect(100-w/2,16+i*17,w,8,i===0||i===3?'currentColor':'currentColor', 'opacity="'+[1,.75,.55,.35][i]+'" stroke="none"')).join('')+'<path d="M100 7v76" stroke-dasharray="2 4"/>',
 sibling:[0,1,2,3].map(i=>rect(20+i*42,28,33,35,i===2?'currentColor':'var(--paper)')+`<text x="${36+i*42}" y="51" text-anchor="middle" font-family="monospace" stroke="none" fill="${i===2?'white':'currentColor'}">${i+1}</text>`).join(''),
 has:rect(34,12,132,66,'var(--paper)')+rect(49,28,34,34,'currentColor')+rect(92,28,58,34,'none','stroke-dasharray="4 4"'),
 nesting:rect(24,10,152,70)+rect(42,21,116,48,'var(--paper)')+rect(60,32,80,26,'currentColor')}
 return `<div class="diagram ${id}"><svg viewBox="0 0 200 90" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">${drawings[id]}</svg></div>`
}
const labels={low:'Newly available',high:'Widely available',browser:'브라우저 지원'}
const badge=t=>`<span class="badge ${t}">${t==='browser'?icon('M3 4h18v16H3zM3 9h18',15):`<svg width="19" height="13" viewBox="0 0 22 14" fill="none" stroke-width="3" stroke="currentColor"><path d="m1 8 5 5 10-11 5 5" opacity=".4"/><path d="m1 7 5-5 10 11 5-6"/></svg>`}${labels[t]}</span>`
const link=(id,body,cls='')=>`<a class="${cls}" href="#/features/${id}">${body}</a>`
const all=ids.flatMap(id=>data[id].events.map(([d,msg,url,t])=>({id,d,msg,url,t}))).sort((a,b)=>b.d.localeCompare(a.d))
const current=id=>all.find(e=>e.id===id&&e.t!=='browser')
const tabs=(choices,active)=>`<div class="tabs">${Object.entries(choices).map(([key,label])=>`<button data-tab="${key}" aria-pressed="${active===key}">${label}</button>`).join('')}</div>`
const select=(choices,val)=>`<label>${icon('M4 5h16v16H4zM4 10h16M8 3v4m8-4v4',17)}<select aria-label="연도 선택">${choices.map(v=>`<option ${val===v?'selected':''}>${v}</option>`).join('')}</select>${icon('m6 9 6 6 6-6',15)}</label>`
let filter='all',year='전체 연도',stage='all'
function feed(){
 const rows=new Map()
 for(const e of all){
  if(year!=='전체 연도'&&!year.startsWith(e.d.slice(0,4)))continue
  if(filter!=='all'&&e.t!==filter)continue
  const k=e.id+e.d
  if(!rows.has(k)||e.t!=='browser')rows.set(k,e)
 }
 let last='',html=''
 for(const {id,d,t,msg} of rows.values()){
  const {name,description}=data[id],month=d.slice(0,7)
  const browser=all.find(e=>e.id===id&&e.d===d&&e.t==='browser')
  const detail=t==='browser'?msg+'.':t==='high'?'주요 브라우저가 모두 지원한 지 30개월이 지났어요.':(browser?browser.msg.split('에서')[0]+'의 지원으로 ':'')+'주요 브라우저에서 모두 사용할 수 있어요.'
  if(month!==last)html+=(last?'</div></section>':'')+`<section class="month"><h2>${month.slice(0,4)}년 ${+month.slice(5)}월</h2><div>`
  last=month
  html+=link(id,`<div class="copy"><div class="meta">${badge(t)}<time>${d.replaceAll('-','. ')}</time></div><h3>${name}</h3><p>${description}</p><small>${detail}</small></div>${diagram(id)}${arrow}`,'card')
 }
 return `<h1>CSS 패치노트</h1><div class="filters">${tabs({all:'전체',low:'Newly available',high:'Widely available',browser:'브라우저 지원'},filter)}${select(['전체 연도',...new Set(all.map(e=>e.d.slice(0,4)+'년'))],year)}</div><div class="rail">${html?html+'</div></section>':'<p class="empty">해당 기간에 변경 기록이 없어요. <button data-reset>필터 초기화</button></p>'}</div>`
}
const ext=(url,label)=>`<a target="_blank" rel="noopener" href="${url}">${label} ↗</a>`
function timeline(id,selection='all'){
 const f=data[id]
 return '<ol>'+[...f.history,...f.events].sort((a,b)=>b[0].localeCompare(a[0])).filter(e=>selection==='all'||(selection==='spec'?!e[3]:selection==='browser'?e[3]==='browser':['low','high'].includes(e[3]))).map(([d,msg,url])=>`<li><time>${d}</time>${ext(url,msg)}</li>`).join('')+'</ol>'
}
const stages={
 plan:[['선행 논의','같은 문제를 다룬 이른 기록입니다.'],['구체안 논의','구체적인 문법이나 동작을 제안하고 검토합니다.'],['CSSWG 의결','CSS 작업반이 문법을 채택하거나 초안 작업에 합의합니다.']],
 spec:[['ED','Editor’s Draft · 편집자가 수시로 갱신하는 초안입니다.'],['WD','Working Draft · W3C가 공개한 작업 초안입니다. 날짜는 조사한 발행본에서 문법을 확인한 시점입니다.'],['CR','Candidate Recommendation · 구현과 테스트로 명세를 검증하는 후보 권고안입니다.'],['REC','Recommendation · W3C가 공식 표준으로 채택한 권고안입니다.']],
 baseline:[['Limited','Limited availability · Baseline 대상 브라우저 중 지원하지 않는 곳이 있습니다.'],['Newly','Newly available · 대상 브라우저 모두에서 사용할 수 있습니다.'],['Widely','Widely available · 공통 지원 후 30개월이 지났습니다.']],
 browser:[['개발 진행','개발이 진행된 단계입니다. 표시한 날짜는 개발 기록 등록일입니다. 실제 구현 시작일과 다를 수 있습니다.'],['실험 지원','실험 채널 또는 플래그 기록입니다. 표시한 버전은 확인한 표본이며 최초 지원 버전과 다를 수 있습니다.'],['부분 지원','기본 설정에서 일부 문법만 지원합니다. 이 단계를 건너뛸 수도 있습니다.'],['정식 지원','대표 문법을 기본 설정에서 지원하는 버전의 출시일입니다.']]
}
const milestones={
 plan:['M3 4h18v12H9l-6 5zM7 8h10M7 12h6','M9 18h6m-5 3h4M8 15a7 7 0 1 1 8 0v1H8z','M3 12l5 5L21 4M12 17l2 2 8-9'],
 spec:['M4 16 16 4l4 4-12 12H4zM13 7l4 4','M5 3h10l4 4v14H5zM9 11h6M9 15h6','M10 17a7 7 0 1 1 0-14 7 7 0 0 1 0 14m5-2 6 6M7 10l2 2 4-4','M12 2 3 6v6q1 6 9 10 8-4 9-10V6zM8 12l3 3 5-6'],
 baseline:['M4 20v-4m6 4v-9m6 9V6m5 14V2','M3 12l5 5L21 4','M2 12l5 5L19 5M12 16l2 2 8-9'],
 browser:['M8 6l-6 6 6 6M16 6l6 6-6 6M14 3l-4 18','M8 3h8m-6 0v6L3 21h18L14 9V3M7 15h10','M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18v18M12 8h8m-8 4h9m-9 4h8','M3 4h18v16H3zM3 9h18M9 14l2 2 4-4']
}
function widelyDate(start){
 const [y,m,d]=start.split('-').map(Number)
 const last=new Date(Date.UTC(y,m+30,0))
 last.setUTCDate(Math.min(d,last.getUTCDate()))
 return last.toISOString().slice(0,10)
}
function feature(id){
 const f=data[id], {history,events}=f
 const plan={has:[0,1,2],nesting:[0,null,1],balance:[null,0,null],sibling:[0,1,2],anchor:[0,1,2]}
 const draft=history.find(e=>e[2].startsWith('https://www.w3.org/TR/'))
 const low=events.find(e=>e[3]==='low'), high=events.find(e=>e[3]==='high')
 function track(label,type,records=[],current=-1){
  const nodes=stages[type].map(([name,hint],i)=>{
   const record=records[i]
   if(type==='browser'&&(i===1||i===2)&&!record)return ''
   const inferred=!record && (i<current && type!=='browser' || type==='plan'&&i===1&&records[2] || type==='browser'&&i===0&&records[3])
   const forecast=type==='baseline'&&i===2&&low&&!high?widelyDate(low[0]):null
   const state=forecast?'forecast':i===current?'now':record?'done':inferred?'inferred':''
   const status=record?.[0]||(forecast?forecast+' 예상':'')
   const note=record?'<span>'+record[1]+'</span> '+ext(record[2],'출처'):forecast?'Newly 도달일 '+low[0]+'에서 30개월을 더한 예상일입니다. '+ext('https://web.dev/baseline','Baseline 기준'):inferred?'후속 기록을 근거로 진행을 추정했습니다. 정확한 날짜는 확인되지 않았습니다.':type==='spec'?'미도달':'이 단계의 기록은 확인되지 않았습니다.'
   return `<button class="point n${i} ${state}" aria-expanded="false"><i>${icon(milestones[type][i],14)}</i><b>${name}</b><small>${status}</small></button><template><b>${label} · ${name}</b><p>${hint}</p>${note}</template>`
  }).join('')
  return `<div class="track ${type}"><h3>${label}</h3><div class="points">${nodes}</div><div class="explain" hidden></div></div>`
 }
 const browsers=['Chrome','Firefox','Safari'].map(b=>{
  const list=events.filter(e=>e[3]==='browser'&&e[1].startsWith(b+' ')&&!e[1].includes('anchor-valid'))
  const release=list.find(e=>!e[1].includes('부분'))
  const dev=b==='Chrome'?history.find(e=>e[1].includes('ChromeStatus')&&!e[1].includes('Relaxed')):null
  return track(b,'browser',[dev,f.trials[b],list.find(e=>e[1].includes('부분')),release],release?3:-1)
 }).join('')
 const scope=id==='anchor'?'타임라인은 anchor-name 기준이며 아래 지원 버전은 Anchor Positioning 그룹 기준입니다.':id==='sibling'?'지원 버전과 지표는 sibling-count()와 함께 집계합니다.':'지원 버전은 데스크톱 기본 설정 기준입니다.'
 return `<section class="feature">
 <div class="heading"><h1>${f.name}</h1>${badge(current(id).t)}</div>
 <p>${f.description}</p>
 <section class="journey">
 ${track('제안과 논의','plan',plan[id].map(i=>history[i]))}
 ${track('표준화','spec',[null,draft],draft?1:-1)}
 ${track('Baseline','baseline',[null,low,high],high?2:low?1:-1)}
 <div class="divider">브라우저 구현 ${id==='anchor'?' · anchor-name':''}</div>${browsers}
 </section>
 <p class="caption">단계를 누르면 근거를 볼 수 있어요. 실험·부분 지원은 기록이 있을 때만 표시합니다.</p>
 <div class="stats"><section><h2>브라우저 지원</h2>
 <table><thead><tr><th>브라우저</th><th>지원 버전</th><th>WPT 점수</th></tr></thead>
 <tbody>${f.support.map(([b,v,w])=>`<tr><th>${b}</th><td>${v}+</td><td>${w}%</td></tr>`).join('')}</tbody></table><p>${scope}</p></section>
 <section><h2>Chrome 일일 사용 지표</h2><strong>${f.usage}%</strong>
 <p>Chrome 관측값 · ${date} 수집</p><div>${ext(f.spec,'CSS 명세')}　${ext(f.url,'WebStatus')}</div></section></div>
 <div class="heading"><h2>변경 이력</h2>${tabs({all:'전체',spec:'논의와 개발',browser:'브라우저',baseline:'Baseline'},stage)}</div><div id="log">${timeline(id,stage)}</div></section>`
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
function render(){
 const [,page,key]=location.hash.split('/')
 const id=['features','process'].includes(page)?(ids.includes(key)?key:ids[0]):null
 if(id&&page==='process')history.replaceState(null,'','#/features/'+id)
 const group=t=>`<h2>${labels[t]}</h2>${ids.filter(k=>current(k).t===t).map(k=>link(k,'<i></i>'+data[k].name,t+(k===id?' selected':''))).join('')}`
 $('nav').innerHTML=`<a href="#/" class="primary ${!page?'selected':''}">${icon('M5 3h14v18H5zM9 8h6m-6 4h6m-6 4h4',18)}Patch Notes</a>
 <a href="#/features" class="primary ${id?'active':''}">${icon('m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',18)}Features</a>
 ${group('low')}${group('high')}<a href="#/about" class="about">데이터 출처 및 기준 ↗</a>`
 $('main').innerHTML=id?feature(id):page==='about'?`<article><h1>데이터 출처 및 기준</h1><p>${date}에 수집한 CSS 기능 5개의 기록입니다. 실시간 데이터는 아닙니다.</p><h2>지원과 Baseline</h2><p>${ext('https://github.com/mdn/browser-compat-data','MDN BCD')}의 브라우저 버전 출시일을 사용합니다. ${ext('https://github.com/web-platform-dx/web-features','web-features')}의 기능 그룹과 개별 문법의 지원일은 다를 수 있습니다. 같은 날의 공통 지원과 출시는 전체 목록에서 묶었습니다.</p><h2>발전 과정</h2><p>W3C 발행본과 CSSWG 이슈, 회의록, ChromeStatus를 대조했습니다. 초기 기록은 확인한 선행 논의이며 최초 제안일을 보장하지 않습니다. 각 이력에서 원문을 열 수 있습니다.</p></article>`:feed()
 document.title=$('h1').textContent+' | CSS Patch Notes'
}
$('main').onclick=e=>{
 const btn=e.target.closest('[data-tab]')
 if(e.target.hasAttribute('data-reset')){filter='all';year='전체 연도';render()}
 if(!btn)return
 if($('#log')){
  stage=btn.dataset.tab
  btn.parentElement.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b===btn))
  $('#log').innerHTML=timeline(location.hash.split('/')[2]||ids[0],stage)
 }else{filter=btn.dataset.tab;render()}
}
$('main').onchange=e=>{year=e.target.value;render()}
const dlg=$('dialog'), input=$('input')
function search(){
 const hits=ids.filter(i=>[data[i].name,data[i].category,data[i].description].join(' ').toLowerCase().includes(input.value.trim().toLowerCase()))
 $('#matches').innerHTML=hits.map(i=>link(i,data[i].name+arrow)).join('')||'<p>일치하는 기능이 없습니다.</p>'
}
$('#search').innerHTML=icon('M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6')+'<span>검색</span><kbd>/</kbd>'
$('#search').onclick=()=>{toggleMenu(false);input.value='';search();dlg.showModal()}
input.oninput=search
input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();document.querySelector("#matches a")?.click()}}
$('form').onsubmit=e=>{if(e.submitter===null&&$('#matches a'))$('#matches a').click()}
dlg.onclick=e=>{if(e.target===dlg||e.target.closest('a'))dlg.close()}
document.onkeydown=e=>{if(e.key==='Escape')toggleMenu(false);if(!dlg.open&&e.key==='/'&&!e.ctrlKey){e.preventDefault();$('#search').click()}}
function theme(dark){
 document.documentElement.classList.toggle('dark',dark)
 $('#theme').innerHTML=icon(dark?'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2':'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z')
}
theme(localStorage.dark==='true')
$('#theme').onclick=()=>{theme(document.documentElement.classList.toggle('dark'));localStorage.dark=document.documentElement.classList.contains('dark')}
onhashchange=()=>{stage='all';toggleMenu(false);render();scrollTo(0,0)}
render()
