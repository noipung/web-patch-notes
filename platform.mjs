import {writeFileSync,readFileSync} from 'node:fs'
const {features}=JSON.parse(readFileSync('catalog.json'))
const drafts={},errors=[]
async function get(url){
 try{
  const r=await fetch(url,{signal:AbortSignal.timeout(20000)})
  if(!r.ok)throw Error(r.status)
  return await r.text()
 }catch(e){errors.push([url,e.message]);return ''}
}
const current=process.argv.includes('--current')
const paths=[...new Set(Object.values(features).flatMap(f=>f.spec).filter(s=>current?/^https:\/\/([\w-]+\.spec\.whatwg\.org|tc39\.es|www\.rfc-editor\.org|httpwg\.org|www\.w3\.org)\//.test(s)&&s.includes('#'):/^https:\/\/(drafts\.csswg\.org|[\w-]+\.github\.io)\//.test(s)&&s.includes('#')).map(s=>s.split('#')[0]))]
async function draft(){
 while(paths.length){
  const url=paths.shift(),html=await get(url)
  if(!html)continue
  const ids=[...html.replace(/<!--[\s\S]*?-->/g,'').matchAll(/<[^<>]*?\sid\s*=\s*["']?([^"'\s>]+)/gi)].map(m=>m[1])
  const targets=Object.values(features).flatMap(f=>f.spec).filter(s=>s.startsWith(url+'#')).map(s=>s.split('#')[1])
  drafts[url]={anchors:targets.filter(k=>ids.includes(k)),issues:[...new Set([...html.matchAll(/github.com\/w3c\/csswg-drafts\/issues\/(\d+)/g)].map(m=>+m[1]))]}
 }
}
await Promise.all([draft(),draft(),draft()])
writeFileSync(current?'current-specs.json':'platform.json',JSON.stringify({drafts,errors})+'\n')
console.log(Object.keys(drafts).length,errors.length)
