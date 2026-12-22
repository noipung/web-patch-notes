import {readFileSync,writeFileSync,existsSync} from 'node:fs'
const load=name=>JSON.parse(readFileSync(name+'.json'))
const {features}=load('catalog'),pub=load('publications')
const records=existsSync('anchors.json')?load('anchors'):{}
const work=[]
for(const [mod,urls] of Object.entries(pub)){
 const fragments=new Set(Object.values(features).flatMap(f=>f.spec).filter(url=>new URL(url).pathname.split('/').filter(Boolean).at(-1)===mod).map(url=>new URL(url).hash.slice(1)).filter(Boolean))
 if(!fragments.size)continue
 for(const url of urls){
  if(!/\/(WD|CRD?|REC)-/.test(url))continue
  const known=records[url]
  if(known?.checked===fragments.size&&!known.error)continue
  work.push({url,fragments})
 }
}
const save=()=>writeFileSync('anchors.json',JSON.stringify(records)+'\n')
let count=0
async function worker(){
 while(work.length){
  const {url,fragments}=work.shift()
  try{
   const r=await fetch(url,{signal:AbortSignal.timeout(16000)})
   if(!r.ok)throw Error(r.status)
   const s=(await r.text()).replace(/<!--[\s\S]*?-->/g,'')
   const ids=new Set([...s.matchAll(/<[^<>]*?\sid\s*=\s*["']?([^"'\s>]+)/gi)].map(m=>m[1]))
   records[url]={checked:fragments.size,matches:[...fragments].filter(k=>ids.has(k))}
  }catch(e){records[url]={error:e.message}}
  if(++count%100===0){save();console.log(count,work.length)}
  await new Promise(r=>setTimeout(r,120))
 }
}
await Promise.all(Array.from({length:4},worker))
save()
console.log('checked',count,'failed',Object.values(records).filter(r=>r.error).length)
