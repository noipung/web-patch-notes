import {writeFileSync,readFileSync} from 'node:fs'
const {features}=JSON.parse(readFileSync('catalog.json'))
const daily=process.argv.includes('--daily')
const prior=daily?JSON.parse(readFileSync('chromium.json')).matches:[]
const cutoff=prior.map(r=>r.created?.slice(0,10)).filter(Boolean).sort().at(-1)
const chrome={},errors=[]
async function get(url){
 try{
  const r=await fetch(url,{signal:AbortSignal.timeout(20000)})
  if(!r.ok)throw Error(r.status)
  return await r.text()
 }catch(e){errors.push([url,e.message]);return ''}
}
async function chromium(){
 for(let start=0;start<8000;){
  const url='https://chromestatus.com/api/v0/features?num='+(daily?100:500)+'&start='+start
  const body=await get(url)
  if(!body)break
  const obj=JSON.parse(body.slice(body.indexOf('{')))
  const rows=obj.features
  if(!start)console.log('chrome',Object.keys(obj),rows.filter(x=>x.web_feature).slice(0,3).map(x=>[x.web_feature,x.created?.when,x.is_official_web_feature]),rows.length)
  if(!rows.length||chrome[rows[0].id])break
  for(const f of rows)chrome[f.id]={name:f.name,spec:f.spec_link||f.standards?.spec,feature:f.web_feature,official:f.is_official_web_feature,proposal:f.initial_public_proposal_url,flag:f.flag_name,created:f.created?.when||f.created,id:f.id,version:f.browsers?.chrome?.desktop}
  start+=rows.length
  if(start>=obj.total_count)break
  // Daily scans include the whole last known day. Weekly refreshes reconcile edits to older records.
  if(cutoff&&rows.at(-1).created?.when?.slice(0,10)<cutoff)break
 }
}

await chromium()
if(daily&&(errors.length||!Object.keys(chrome).length))throw Error('ChromeStatus daily fetch failed')
const matches=Object.values(chrome).filter(r=>Object.hasOwn(features,r.feature)||r.spec?.includes?.('#')&&Object.values(features).some(f=>f.spec.includes(r.spec)))
for(const r of matches)if(typeof r.created!=='string')delete r.created
for(const row of prior)if(!Object.hasOwn(chrome,row.id))matches.push(row)
writeFileSync('chromium.json',JSON.stringify({matches,errors})+'\n')
console.log(Object.keys(chrome).length,matches.length,errors.length)
