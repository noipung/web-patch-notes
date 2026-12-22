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
const paths=[...new Set(Object.values(features).flatMap(f=>f.spec).filter(s=>s.startsWith('https://drafts.csswg.org/')).map(s=>s.split('#')[0]))]
async function draft(){
 while(paths.length){
  const url=paths.shift(),html=await get(url)
  if(!html)continue
  const ids=[...html.matchAll(/<[^<>]*?\sid=["']([^"']+)["']/gi)].map(m=>m[1])
  const targets=Object.values(features).flatMap(f=>f.spec).filter(s=>s.startsWith(url+'#')).map(s=>s.split('#')[1])
  drafts[url]={anchors:targets.filter(k=>ids.includes(k)),issues:[...new Set([...html.matchAll(/github.com\/w3c\/csswg-drafts\/issues\/(\d+)/g)].map(m=>+m[1]))]}
 }
}
await Promise.all([draft(),draft(),draft()])
writeFileSync('platform.json',JSON.stringify({drafts,errors})+'\n')
console.log(Object.keys(drafts).length,errors.length)
