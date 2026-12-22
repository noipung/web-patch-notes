import fs from 'node:fs'
// node vote-audit.mjs --issues downloads issue lists. --dates checks 50+ Newly
// candidates (Interop sample by default, --all for other matches). No flags = offline.
const dir='.collection/votes'
fs.mkdirSync(dir,{recursive:true})
const repos={interop:'web-platform-tests/interop',signals:'web-platform-dx/developer-signals'}
const file=k=>dir+'/'+k+'.json'
const save=(k,v)=>fs.writeFileSync(file(k),JSON.stringify(v))
const read=k=>JSON.parse(fs.readFileSync(file(k)))
async function github(key,path){
 const r=await fetch('https://api.github.com/repos/'+repos[key]+'/'+path)
 if(!r.ok)throw Error(r.status+' '+(await r.text()).slice(0,100))
 const rows=await r.json()
 rows.next=r.headers.get('link')?.match(/<([^>]+)>; rel="next"/)?.[1]?.split('?')[1]
 if(rows.next)rows.next=path.split('?')[0]+'?'+rows.next
 return rows
}
if(process.argv.includes('--issues'))for(const key of Object.keys(repos)){
 const out=[]
 let path='issues?state=all&sort=created&direction=asc&per_page=100'
 while(path){
  const rows=await github(key,path)
  path=rows.next
  for(const r of rows)if(!r.pull_request)out.push({n:r.number,title:r.title,body:r.body||'',labels:r.labels.map(l=>l.name),votes:r.reactions['+1'],created:r.created_at,closed:r.closed_at})
  if(out.length>3000)throw Error("pagination")
  if(rows.length&&!path&&rows.length===100)console.warn('Check pagination')
 }
 save(key,out)
 console.log(key,out.length,out.at(-1).created)
}

const features=JSON.parse(fs.readFileSync('catalog.json')).features
const metrics=JSON.parse(fs.readFileSync('metrics.json'))
const norm=s=>s.trim().toLowerCase().replace(/['"\x60]/g,'').replace(/^css\s+/,'').replace(/\s+/g,' ').trim()
const old=id=>metrics[id]?.developer_signals?.upvotes>=50
const low=id=>features[id]?.baseline_low_date
for(const key of ['signals','interop']){
 const signals=key==='signals'
 const rows=read(key).filter(r=>signals?/<!-- (web-features|feature):/.test(r.body):r.labels.includes('focus-area-proposal'))
 if(new Set(rows.map(r=>r.n)).size!==rows.length)throw Error('duplicate')
 for(const r of rows){
  const refs=[...new Set([...r.body.matchAll(signals?/<!-- (?:web-features|feature):([\w-]+)/g:/(?:webstatus\.dev\/features\/|web-features-explorer\/(?:features\/)?)([\w-]+)/g)].map(m=>m[1]))]
  const titles=Object.keys(features).filter(i=>norm(features[i].name)===norm(r.title))
  if(refs.length===1&&Object.hasOwn(features,refs[0])){r.id=refs[0];r.source='ref'}
  else if(!signals&&!refs.length&&titles.length===1){r.id=titles[0];r.source='title'}
 }
 const matched=rows.filter(r=>r.id)
 const group=arr=>new Set(arr.map(r=>r.id)).size
 const hot=matched.filter(r=>r.votes>=50)
 console.log(key,rows.length,'closed',rows.filter(r=>r.closed).length,'votes>=50',rows.filter(r=>r.votes>=50).length,'ref',matched.filter(r=>r.source==='ref').length,'matched',matched.length,group(matched),'newly',group(matched.filter(r=>low(r.id))),'hot',group(hot),'added',group(hot.filter(r=>!old(r.id))),'hot Newly',group(hot.filter(r=>low(r.id))))

 const report=[]
 for(const r of matched){
  const cache=key+r.n
  const date=low(r.id)
  if(process.argv.includes('--dates')&&r.votes>=50&&date&&(signals||process.argv.includes('--all')||[423,709,752].includes(r.n))&&(!fs.existsSync(file(cache))||read(cache).length!==r.votes)){
   let path='issues/'+r.n+'/reactions?content=%2B1&per_page=100'
   const stamps=[]
   while(path){
    const page=await github(key,path)
    stamps.push(...page.filter(x=>x.content==='+1').map(x=>x.created_at))
    path=page.next
   }
   save(cache,stamps.sort())
  }
  const times=fs.existsSync(file(cache))?read(cache):null
  const byDate=times?.length===r.votes&&date?times.filter(t=>t.slice(0,10)<=date).length:null
  if(times)console.log(r.n,r.id,r.votes,times.length,byDate,times[49]?.slice(0,10))
  report.push({id:r.id,url:'https://github.com/'+repos[key]+'/issues/'+r.n,source:r.source,created:r.created,closed:r.closed,votes:r.votes,date,byDate,threshold:byDate!=null?times[49]:null})
 }
 save(key+'-report',report)
}

