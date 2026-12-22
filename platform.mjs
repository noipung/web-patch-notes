import {writeFileSync,readFileSync} from 'node:fs'
const {features}=JSON.parse(readFileSync('catalog.json'))
const chrome={},drafts={},errors=[]
async function get(url){
 try{
  const r=await fetch(url,{signal:AbortSignal.timeout(20000)})
  if(!r.ok)throw Error(r.status)
  return await r.text()
 }catch(e){errors.push([url,e.message]);return ''}
}
async function chromium(){
 for(let start=0;start<8000;){
  const url='https://chromestatus.com/api/v0/features?num=500&start='+start
  const body=await get(url)
  if(!body)break
  const obj=JSON.parse(body.slice(body.indexOf('{')))
  const rows=obj.features
  if(!start)console.log('chrome',Object.keys(obj),Object.keys(rows[0]),rows.length)
  if(!rows.length||chrome[rows[0].id])break
  for(const f of rows)chrome[f.id]={name:f.name,spec:f.standards?.spec,created:f.created?.when,id:f.id,version:f.browsers?.chrome?.desktop}
  start+=rows.length
  if(start>=obj.total_count)break
 }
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
await Promise.all([chromium(),draft(),draft(),draft()])
writeFileSync('platform.json',JSON.stringify({chrome,drafts,errors})+'\n')
console.log(Object.keys(chrome).length,Object.keys(drafts).length,errors.length)
