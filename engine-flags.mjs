import {readFileSync,writeFileSync} from 'node:fs'
const load=file=>JSON.parse(readFileSync(file+'.json'))
const {features,releases}=load('catalog')
const {matches}=load('chromium')
const flags=matches.filter(x=>x.official&&features[x.feature]&&/^[A-Z]\w+$/.test(x.flag||''))
const result={checked:[],errors:[],evidence:[]}
const url='https://chromiumdash.appspot.com/fetch_releases?channel=Stable&platform=Windows&num=700'
const response=await fetch(url,{signal:AbortSignal.timeout(30000)})
if(!response.ok)throw Error(response.status)
const seen=new Set()
for(const {milestone,version} of await response.json()){
 if(milestone<90||!releases.chrome[milestone]||seen.has(milestone)||!/^\d+\.\d+\.\d+\.\d+$/.test(version))continue
 seen.add(milestone)
 const source='https://raw.githubusercontent.com/chromium/chromium/'+version+'/third_party/blink/renderer/platform/runtime_enabled_features.json5'
 try{
  const r=await fetch(source,{signal:AbortSignal.timeout(10000)})
  if(!r.ok)throw Error(r.status)
  const text=(await r.text()).replace(/\/\/[^\n]*/g,'')
  result.checked.push(version)
  for(const [,name] of text.matchAll(/name:\s*"([A-Za-z0-9_]+)"\s*,[^{}]*?status:\s*"experimental"/g)){
   for(const row of flags.filter(f=>f.flag===name))result.evidence.push({id:row.feature,version,name,title:row.name,source,chromium:row.id})
  }
 }catch(e){result.errors.push([version,e.message])}
}
writeFileSync('engine-flags.json',JSON.stringify(result)+'\n')
console.log(result.checked.length,result.errors.length,result.evidence.length)
