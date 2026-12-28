// node probe-development.mjs --fetch, then node probe-development.mjs for offline replay
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const {date,data}=runInNewContext(readFileSync('data.js','utf8')+';snapshot')
const events=Object.entries(data).flatMap(([id,f])=>f.history.filter(e=>e[3]==='dev'&&e[0]<=date).map(([d,title,url])=>({id,d,title,url})))
const cache='.collection/dev-types.json'
if(process.argv.includes('--fetch')){
 mkdirSync('.collection',{recursive:true})
 const wanted=new Set(events.map(e=>e.url.split('/').pop()))
 const records={}
 for(let start=0;;){
  const url='https://chromestatus.com/api/v0/features?num=500&start='+start
  const res=await fetch(url,{signal:AbortSignal.timeout(60000)})
  if(!res.ok)throw Error(res.status)
  const text=await res.text()
  const {features,total_count}=JSON.parse(text.slice(text.indexOf('{')))
  if(!features.length)break
  for(const f of features)if(wanted.has(String(f.id))){
   const chrome=f.browsers?.chrome
   records[f.id]={type:f.feature_type,status:chrome?.status?.text,desktop:chrome?.desktop,android:chrome?.android,feature:f.web_feature}
  }
  start+=features.length
  console.log(start,total_count,Object.keys(records).length)
  if(start>=total_count||start>15000)break
 }
 writeFileSync(cache,JSON.stringify(records))
}
if(process.argv.includes('--bugs')){
 const bugs={}
 for(const host of ['bugzilla.mozilla.org','bugs.webkit.org']){
  const ids=[...new Set(events.filter(e=>new URL(e.url).hostname===host).map(e=>new URL(e.url).searchParams.get('id')))]
  for(let i=0;i<ids.length;i+=30){
   try{
    const r=await fetch('https://'+host+'/rest/bug?id='+ids.slice(i,i+30).join(',')+'&include_fields=id,summary,type,resolution,keywords',{signal:AbortSignal.timeout(18000)})
    if(!r.ok)throw Error(r.status)
    for(const bug of (await r.json()).bugs)bugs[host+'/'+bug.id]=bug
   }catch(e){console.log(host,e.message);break}
  }
 }
 console.log(Object.keys(bugs).length)
 writeFileSync('.collection/dev-bugs.json',JSON.stringify(bugs))
}
const types=JSON.parse(readFileSync(cache))
const bugs=JSON.parse(readFileSync('.collection/dev-bugs.json'))
const count=(rows,key)=>Object.fromEntries(Object.entries(Object.groupBy(rows,r=>r[key])).map(([k,v])=>[k,v.length]))
const removalWords=/^(?:deprecat(?:e|ion)|remov(?:e|al)|unship)\b/i
const rows=events.map(({id,d,title,url})=>{
 const u=new URL(url)
 const chrome=types[u.pathname.split('/').pop()]
 const bug=bugs[u.hostname+'/'+u.searchParams.get('id')]
 const browser=u.hostname==='chromestatus.com'?'Chrome':u.hostname==='bugzilla.mozilla.org'?'Firefox':'Safari'
 const record=chrome||bug
 const name=bug?.summary||title.split(' · ChromeStatus')[0]
 const f=data[id]
 const platform=chrome?.android&&!chrome.desktop?'Android Chrome':browser
 const release=f.events.find(r=>r[3]==='browser'&&r[4]===3&&r[1].startsWith(platform+' '))?.[0]
 const timing=!release?'unknown':release===d?'sameDay':release>d?'before':'after'
 const removal=chrome?.type==='Feature removal'
 const status=['Deprecated','Removed'].includes(chrome?.status)
 const inactive=['No longer pursuing','On hold','No active development'].includes(chrome?.status)
 const end=removal?'type':status?'status':removalWords.test(name)?'title':'none'
 const entry={id,d,url,browser,name,platform,release,timing,end,type:record?.type,status:chrome?.status||bug?.resolution}
 function result(label,reason){return {...entry,label,reason}}
 if(!record||chrome&&chrome.feature!==id)return result('hold','source')
 if(inactive||bug?.resolution&&bug.resolution!=='FIXED')return result('hold','inactive')
 if(removal)return result('removal','type')
 // Current state can reflect retirement long after the original registration.
 if(status||removalWords.test(name))return status&&removalWords.test(name)?result('removal','status+title'):result('hold','removalHint')
 if(chrome?.type==='No developer-visible change')return result('hold','internal')
 if(bug?.type==='defect')return result('hold','defect')
 if(chrome&&!['New or changed feature','Chromium catches up'].includes(chrome.type))return result('hold','other')
 if(timing==='unknown'||timing==='sameDay')return result('hold',timing)
 if(chrome&&!chrome.desktop&&!chrome.android){
  const android=f.events.find(r=>r[3]==='browser'&&r[4]===3&&r[1].startsWith('Android Chrome '))?.[0]
  if(android&&(android===d||(android<d)!==(release<d)))return result('hold','platform')
 }
 return timing==='before'?result('development','before'):result('change','after')
})
const summary={date,total:rows.length,unique:new Set(rows.map(r=>r.url)).size,labels:count(rows,'label'),reasons:count(rows,'reason'),signals:count(rows,'end'),timing:count(rows,'timing')}
for(const [browser,subset] of Object.entries(Object.groupBy(rows,r=>r.browser)))summary[browser]={total:subset.length,...count(subset,'label')}

// Contrast registration dates with ChromeStatus milestone numbers.
const {features,versions}=JSON.parse(readFileSync('catalog.json'))
for(const row of rows){
 row.strict='hold'
 if(row.label==='removal'){row.strict=row.label;continue}
 if(row.browser!=='Chrome'||row.label==='hold')continue
 const android=row.platform==='Android Chrome'
 const target=types[row.url.split('/').pop()][android?'android':'desktop']
 const first=features[row.id].support[android?'chrome_android':'chrome']
 row.milestone=target
 row.first=first
 row.compare=!Number(target)||!Number(first)?'missing':+target>+first?'later':+target===+first?'same':'earlier'
 if(row.compare===(row.label==='change'?'later':'same'))row.strict=row.label
}
summary.versions=versions
summary.strict=count(rows,'strict')
for(const label of ['development','change'])summary[label]=count(rows.filter(r=>r.label===label&&r.browser==='Chrome'),'compare')
console.log(summary)
writeFileSync('.collection/dev-classification.json',JSON.stringify({summary,rows},null,2))
