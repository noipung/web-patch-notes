import {gunzipSync} from 'node:zlib'
import {writeFileSync} from 'node:fs'
const errors=[]
async function request(url,mode='json'){
  const r=await fetch(url,{signal:AbortSignal.timeout(30000)})
  if(!r.ok) throw Error(r.status+' '+url)
  return r[mode]()
}
async function probe(url,fn=x=>x,mode='json'){
  try{return fn(await request(url,mode))}
  catch(e){errors.push([url,e.message]);return null}
}
async function data(name,version){
  const buf=gunzipSync(await request('https://registry.npmjs.org/'+name+'/-/'+name.split('/').pop()+'-'+version+'.tgz','arrayBuffer'))
  for(let i=0;i<buf.length-512;){
    const size=parseInt(buf.toString('utf8',i+124,i+135),8)
    i+=512
    if(buf.toString('utf8',i-512,i-412).split('\0')[0]==='package/data.json')
      return JSON.parse(buf.toString('utf8',i,i+size))
    i+=512*Math.ceil(size/512)
  }
  throw Error(name)
}
const [web,bcd]=await Promise.all([data('web-features','3.51.0'),data('@mdn/browser-compat-data','8.1.14')])
const targets=[
 ['has','css.selectors.has',':has()','selectors-4','css/selectors/has'],
 ['nesting','css.selectors.nesting','nesting','css-nesting-1','css/css-nesting'],
 ['balance','css.properties.text-wrap.balance','balance','css-text-4','css/css-text'],
 ['sibling','css.types.sibling-index','sibling-index','css-values-5','css/css-values'],
 ['anchor','css.properties.anchor-name','anchor positioning','css-anchor-position-1','css/css-anchor-position']
]
const results={}
const browsers=['chrome','firefox','safari']
const at=k=>k.split('.').reduce((a,p)=>a?.[p],bcd)
await Promise.all(targets.map(async ([id,key,term,spec,path])=>{
 const out=results[id]={key,term,spec,path}
 const features=Object.entries(web.features).filter(([,v])=>v.compat_features?.includes(key))
 out.features=features.map(([slug,v])=>{
   const {baseline,baseline_low_date,baseline_high_date,support}=v.status
   return {slug,spec:v.spec,keys:v.compat_features,baseline,baseline_low_date,baseline_high_date,support}
 })
 out.compat={}
 for(const k of new Set([key,...out.features.flatMap(f=>f.keys)])){
   const c=at(k)?.__compat
   if(c)out.compat[k]=Object.fromEntries(browsers.map(b=>[b,[c.support[b]].flat().map(s=>({...s,date:bcd.browsers[b].releases[s?.version_added]?.release_date}))]))
 }
 console.log(id,out.features.map(f=>f.slug),!!at(key))
 const q='repo:w3c/csswg-drafts is:issue in:title "'+term+'"'
 const issues='https://api.github.com/search/issues?sort=created&order=asc&per_page=5&q='+encodeURIComponent(q)
 const tr='https://api.w3.org/specifications/'+spec+'/versions?pagesize=100'
 const chrome='https://chromestatus.com/api/v0/features?q='+encodeURIComponent(term)+'&num=20'
 const tests='https://api.github.com/repos/web-platform-tests/wpt/contents/'+path
 out.sources={issues,tr,chrome,tests}
 await Promise.all([
 probe(issues,r=>r.items.map(i=>[i.number,i.created_at,i.title])).then(async rows=>{
   out.issues=rows
   out.decisions=[]
   for(const [n] of rows||[]){
     const url='https://api.github.com/repos/w3c/csswg-drafts/issues/'+n+'/comments?per_page=100'
     const res=await probe(url,r=>r.flatMap(c=>c.body.split('\n').filter(l=>/RESOLVED:/i.test(l)).map(l=>[c.created_at,c.html_url,l.trim()])))
     out.decisions.push(...res||[])
   }
 }),
 probe(tr,r=>r._links['version-history'].map(v=>[v.title,v.href])).then(r=>out.history=r),
 probe(chrome,s=>JSON.parse(s.slice(s.indexOf('{'))).features.map(f=>[f.id,f.name,f.browsers?.chrome?.status?.text,f.browsers?.chrome?.desktop]),'text').then(r=>out.chrome=r),
 probe(tests,r=>r.map(f=>f.name).filter(n=>n.includes(term.split(' ')[0].replace(/[:()]/g,'')))).then(r=>out.tests=r)
 ])
}))
writeFileSync('snapshot.json',JSON.stringify({time:new Date(),results,errors},null,2)+'\n')
console.log(errors.slice(0,5))
