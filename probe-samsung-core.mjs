// Run separately from the site. See samsung-report.md for the pinned inputs.
import {readFileSync,writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const requireProbe=createRequire(new URL('./.collection/wf-probe/run.cjs',import.meta.url))
const {computeBaseline,coreBrowserSet}=requireProbe('compute-baseline')
const {Compat}=requireProbe('compute-baseline/browser-compat-data')
const yaml=requireProbe('yaml')
const {features,versions}=JSON.parse(readFileSync('catalog.json'))
const previous=JSON.parse(readFileSync('.collection/samsung.json'))
const compat=new Compat()
assert.deepEqual(versions,['3.51.0','8.1.14'])
assert.equal(compat.version,versions[1])
assert.deepEqual(previous.summary.versions,versions)
const samsung='samsunginternet_android'
const browsers=[...coreBrowserSet]
const indexed=previous.rows
const items={}
const control={comparable:0,oldSame:0,newSame:0}
const releases=compat.data.browsers.chrome_android.releases
for(const [id,f] of Object.entries(features)){
 const src=yaml.parse(readFileSync('.collection/wf-probe/source/features/'+id+'.yml','utf8'))
 const override=src.status?.compute_from
 const sets=src.compat_features&&!Array.isArray(src.compat_features)
 const keys=sets?src.compat_features.core||[]:override?[override].flat():f.compat_features
 assert(keys.every(k=>f.compat_features.includes(k)),id)
 const manual=!!src.status&&!override
 const method=manual?'manual':!keys.length?'noCore':sets?'core':override?'compute_from':'all'
 const row=items[id]={method,keys}
 if(manual||!keys.length)continue
 const selector={compatKeys:keys,checkAncestors:true}
 const calculated=JSON.parse(computeBaseline(selector,compat).toJSON()).support||{}
 row.chrome=calculated.chrome_android??null
 row.official=f.support.chrome_android??null
 row.mismatch=browsers.filter(b=>calculated[b]!==f.support[b])
 const old=f.compat_features.map(k=>[compat.query(k).__compat.support.chrome_android].flat()
  .find(r=>r?.version_added&&!r.version_removed&&!r.partial_implementation&&!r.flags&&!r.prefix&&!r.alternative_name)?.version_added)
 if(releases[row.official]&&old.length&&old.every(v=>releases[v])){
  control.comparable++
  const last=old.reduce((a,b)=>releases[a].index>releases[b].index?a:b)
  if(last===row.official)control.oldSame++
  if(row.chrome===row.official)control.newSame++
 }
}
// Only the per-browser support map is used. Never publish a changed Baseline.
coreBrowserSet.splice(0,coreBrowserSet.length,'chrome_android',samsung)
try{
 for(const row of Object.values(items)){
  if(!row.mismatch)continue
  const keys=new Set()
  for(const key of row.keys){
   const parts=key.split('.')
   for(let i=2;i<=parts.length;i++){
    const k=parts.slice(0,i).join('.')
    if(compat.query(k)?.__compat)keys.add(k)
   }
  }
  const sources=new Set([...keys].map(k=>indexed[k]?.source))
  row.source=sources.size>1?'mixed':[...sources][0]
  if(sources.has('missing')||sources.has(undefined)){row.status='missing';continue}
  const result=computeBaseline({compatKeys:row.keys,checkAncestors:true},compat)
  assert.equal(result.support.get(compat.browser('chrome_android'))?.text??null,row.chrome)
  const v=result.support.get(compat.browser(samsung))?.text
  row.version=v??null
  row.status=!v?'noFullSupport':v.startsWith('≤')?'range':'version'
  if(row.status==='version')row.date=previous.releases[v]?.release_date
 }
}finally{coreBrowserSet.splice(0,coreBrowserSet.length,...browsers)}
const all=Object.values(items),tested=all.filter(r=>r.mismatch)
const count=(arr,by)=>arr.reduce((out,r)=>{const k=by(r);out[k]=(out[k]||0)+1;return out},{})
const summary={control,methods:count(all,r=>r.method),tested:tested.length,
 chrome:count(tested,r=>r.chrome===r.official?(r.official?'same':'bothAbsent'):'different'),
 mismatches:count(tested,r=>r.mismatch.join(',')||'none'),
 samsung:count(tested,r=>r.status),dated:tested.filter(r=>r.date).length,
 datedSources:count(tested.filter(r=>r.date),r=>r.source)}
assert.equal(tested.length,1221)
assert(tested.every(r=>!r.mismatch.length))
assert.equal(summary.dated,1043)
summary.changes=count(Object.keys(items),id=>{
 const before=previous.results[id].exact,after=items[id].date&&items[id].version
 return before?(after?(before===after?'same':'changed'):'lost'):(after?'new':'neither')
})
const fields=['id','method','previous','version','date','source','status']
const csv=Object.entries(items).map(([id,row])=>[id,row.method,previous.results[id].exact,row.version,row.date,row.source,row.status].join(','))
writeFileSync('.collection/samsung-core.csv',[fields.join(','),...csv].join('\n')+'\n')
console.log(summary)
writeFileSync('.collection/samsung-core.json',JSON.stringify({summary,items}))
if(process.argv.includes('--publish')){
 const compact=Object.fromEntries(Object.entries(items).map(([id,{version,date,source,status}])=>
  [id,version?{version,date,source}:{status}]))
 writeFileSync('samsung.json',JSON.stringify(compact,null,2)+'\n')
}
