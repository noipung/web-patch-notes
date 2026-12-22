import {readFileSync,writeFileSync} from 'node:fs'
const {features,time}=JSON.parse(readFileSync('catalog.json'))
const specs=Object.values(features).flatMap(f=>f.spec)
const editions={},errors=[]
for(const code of ['ecma262','ecma402']){
 const targets=specs.filter(u=>u.startsWith('https://tc39.es/'+code+'/')&&u.includes('#'))
 for(let year=2015;year<=Number(time.slice(0,4));year++){
  const url='https://tc39.es/'+code+'/'+year+'/'
  try{
   const r=await fetch(url,{signal:AbortSignal.timeout(30000)})
   if(!r.ok)throw Error(r.status)
   const s=await r.text()
   if(!s.match(/<title[^>]*>(.*?)<\/title>/is)?.[1]?.includes(String(year)))throw Error('edition mismatch')
   const ids=new Set([...s.matchAll(/<[^<>]*?\sid\s*=\s*["']?([^"'\s>]+)/gi)].map(m=>m[1]))
   editions[url]=targets.filter(u=>ids.has(u.split('#')[1]))
  }catch(e){errors.push([url,e.message])}
 }
}
writeFileSync('editions.json',JSON.stringify({editions,errors})+'\n')
console.log(Object.keys(editions).length,errors.length)
