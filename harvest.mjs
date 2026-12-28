import {gunzipSync} from 'node:zlib'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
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

const weekly=process.argv.includes('--weekly')
const daily=process.argv.includes('--daily')
const prev=(daily||weekly)&&existsSync('catalog.json')?JSON.parse(readFileSync('catalog.json')):null
const time=new Date().toISOString()
const latest=async n=>(await request('https://registry.npmjs.org/'+n+'/latest')).version
const names=['web-features','@mdn/browser-compat-data']
const versions=weekly?prev.versions:await Promise.all(names.map(latest))
console.log(versions)
const [web,bcd]=await Promise.all(names.map((n,i)=>prev?.versions[i]===versions[i]&&(i!==0||prev.groups)?null:data(n,versions[i])))
const features=web?{}:prev.features,keys=bcd?{}:prev.keys,releases=bcd?{}:prev.releases,specs=new Set()
if(bcd)for(const b of ['chrome','firefox','safari','edge','chrome_android','firefox_android','safari_ios']){
 releases[b]=Object.fromEntries(Object.entries(bcd.browsers[b].releases).filter(([,r])=>r.release_date).map(([v,r])=>[v,r.release_date]))
}
if(web)for(const [slug,f] of Object.entries(web.features)){
 if(f.kind!=='feature')continue
 const {name,description,group,spec=[],compat_features=[],status,caniuse}=f
 const {baseline,baseline_low_date,baseline_high_date,support={}}=status||{}
 features[slug]={name,description,group,spec,compat_features,caniuse,baseline,baseline_low_date,baseline_high_date,support}
}
for(const {spec} of Object.values(features)){
 for(const url of spec||[]){
  const m=url.match(/^https:\/\/(?:drafts\.csswg\.org\/|www\.w3\.org\/TR\/)([\w-]+)/)
  if(m&&!/^\d{4}$/.test(m[1]))specs.add(m[1])
 }
}
function walk(v,k){
 if(v.__compat){
  const {mdn_url,spec_url,status,support}=v.__compat
  keys[k]={mdn_url,spec_url,status,support:Object.fromEntries(['chrome','firefox','safari'].map(b=>[b,support[b]]))}
 }
 for(const [n,o] of Object.entries(v))if(n!=='__compat'&&o&&typeof o==='object')walk(o,k+'.'+n)
}
if(bcd)for(const [k,v] of Object.entries(bcd))if(!['browsers','__meta'].includes(k))walk(v,k)
const save=(file,obj)=>writeFileSync(file+'.json',JSON.stringify(obj)+'\n')
if(!weekly){
 const due=d=>d>prev?.time.slice(0,10)&&d<=time.slice(0,10)
 if(web||bcd||Object.values(features).some(f=>due(f.baseline_low_date)||due(f.baseline_high_date))||
    Object.values(releases).some(r=>Object.values(r).some(due)))save('catalog',{time,versions,features,keys,releases,groups:web?.groups??prev.groups})
 console.log('npm 다운로드',Number(!!web)+Number(!!bcd))
}
console.log(Object.keys(features).length,specs.size)
async function pool(items,fn,n=4){
 const queue=[...items]
 await Promise.all(Array.from({length:n},async()=>{while(queue.length)await fn(queue.shift())}))
}
const metrics={},publications={}
async function stats(){
 let token
 for(let i=0;i<100;i++){
  const page=await probe('https://api.webstatus.dev/v1/features?page_size=100'+(token?'&page_token='+encodeURIComponent(token):''))
  if(!page?.data?.length){console.log('page',Object.keys(page||{}));break}
  for(const f of page.data)if(Object.hasOwn(features,f.feature_id))metrics[f.feature_id]=f
  token=page.metadata?.next_page_token
  if(!token)break
 }
 console.log('bulk',Object.keys(metrics).length)
 await pool(Object.keys(features).filter(k=>!metrics[k]),async k=>{
  if(errors.filter(([url])=>url.startsWith('https://api.webstatus.dev/')).length>80)return
  const obj=await probe('https://api.webstatus.dev/v1/features/'+k)
  if(obj?.feature_id===k)metrics[k]=obj
 })
 save('metrics',metrics)
}
async function standards(){
 await pool(specs,async slug=>{
  const url='https://www.w3.org/standards/history/'+slug+'/'
  const links=await probe(url,s=>[...new Set([...s.matchAll(/href="((?:https:\/\/www.w3.org)?\/TR\/\d{4}\/[^"]+)"/g)].map(m=>new URL(m[1],url).href))].sort(),'text')
  if(links?.length)publications[slug]=links
 })
 save('publications',publications)
}
if(!daily){
 await Promise.all([stats(),standards()])
 if(!Object.keys(metrics).length||!Object.keys(publications).length)throw Error('WebStatus/W3C 수집 결과 없음')
 errors.sort(([a],[b])=>a.localeCompare(b))
 save('harvest-log',{time,errors})
 console.log(Object.keys(metrics).length,Object.keys(publications).length,errors.length,errors.slice(0,2))
}
