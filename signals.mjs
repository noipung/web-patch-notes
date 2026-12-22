// node collect-all.mjs --only signals
import {existsSync,readFileSync,writeFileSync,renameSync} from 'node:fs'
const repo='web-platform-dx/developer-signals'
const file='signals.json'
const read=path=>JSON.parse(readFileSync(path,'utf8'))
const previous=existsSync(file)?read(file):{}
const {features}=read('catalog.json')
async function pages(path){
 const items=[]
 let url=new URL('https://api.github.com/repos/'+repo+'/'+path)
 while(url){
  const response=await fetch(url,{signal:AbortSignal.timeout(30000)})
  if(!response.ok)throw Error('Developer Signals '+response.status+' '+(await response.text()).slice(0,160))
  items.push(...await response.json())
  const next=response.headers.get('link')?.match(/<([^>]+)>; rel="next"/)?.[1]
  url=next?new URL(next):null
  if(url&&url.origin!=='https://api.github.com')throw Error('Unexpected pagination link')
 }
 return items
}
const issues=(await pages('issues?state=all&per_page=100')).filter(r=>!r.pull_request)
 .map(r=>({n:r.number,body:r.body,votes:r.reactions['+1'],closed:r.closed_at}))
const best=new Map()
for(const issue of issues){
 const id=issue.body?.match(/<!-- (?:web-features|feature):([\w-]+)/)?.[1]
 if(!id||!Object.hasOwn(features,id))continue
 // Duplicate proposals can have the same voters. Never add their counts together.
 const other=best.get(id)
 if(!other||issue.votes>other.votes||(issue.votes===other.votes&&issue.n<other.n))best.set(id,issue)
}
if(!best.size||best.size<Object.keys(previous).filter(id=>Object.hasOwn(features,id)).length)throw Error('Incomplete Developer Signals list')
const result={}
for(const [id,{n,votes,closed}] of [...best].sort(([a],[b])=>a.localeCompare(b))){
 const link='https://github.com/'+repo+'/issues/'+n
 const row=result[id]={link,upvotes:votes,closed:!!closed}
 if(votes<50)continue
 if(previous[id]?.link===link&&previous[id].threshold){
  row.threshold=previous[id].threshold
  continue
 }
 const stamps=
  (await pages('issues/'+n+'/reactions?content=%2B1&per_page=100'))
  .filter(r=>r.content==='+1').map(r=>r.created_at)
 if(stamps.length!==votes)throw Error('Reaction count changed: '+id+' '+stamps.length+'/'+votes)
 row.threshold=stamps.sort()[49]

 console.log(id,row.threshold)
}
writeFileSync(file+'.collecting',JSON.stringify(result,null,2)+'\n')
renameSync(file+'.collecting',file)
console.log('Developer Signals',best.size,'50+',Object.values(result).filter(x=>x.threshold).length)
