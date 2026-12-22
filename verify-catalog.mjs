import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const load=n=>JSON.parse(readFileSync(n+'.json','utf8'))
const {features,keys}=load('catalog')
const {summary,missing,pairs}=load('coverage')
const {data,detail,date}=runInNewContext(readFileSync('data.js','utf8')+';snapshot')
assert.deepEqual(Object.keys(data),Object.keys(features))
assert.deepEqual(Object.keys(detail),Object.keys(keys))
assert.equal(pairs.length,3*summary.features)
assert.equal(Object.values(summary.counts).reduce((a,b)=>a+b,0),summary.features)
assert.equal(Object.values(data).reduce((n,f)=>n+f.autoCount,0),summary.autoEvents)
assert.equal(Object.values(detail).filter(row=>row[4]).length,summary.linked)
let count=0
for(const [id,f] of Object.entries(data)){
 assert.equal(f.status,features[id].baseline==null?'unknown':features[id].baseline||'limited')
 assert.ok(f.name&&typeof f.description==='string'&&Array.isArray(f.compat))
 assert.equal(f.support.length,3)
 assert.deepEqual(Array.from(f.compat),features[id].compat_features)
 assert.deepEqual(Array.from(f.technologies),[...new Set(f.compat.map(k=>k.split('.')[0]))])
 for(const k of f.alternatives)assert.ok(Object.hasOwn(data,k))
 for(const [,v,w,t] of f.support)for(const s of [w,t])assert.ok(s==null||s>=0&&s<=100)
 for(const [d,msg,url,kind] of [...f.history,...f.events]){
  assert.ok(/^\d{4}-\d\d-\d\d$/.test(d)&&d<=date&&msg&&url.startsWith('https://'),id+' '+d+' '+url)
  if(kind==='high')assert.equal(d,f.high)
  if(kind==='low')assert.equal(d,f.low)
  count++
 }
}
assert.equal(count,summary.events)
for(const [field,{count,total}] of Object.entries(summary.stats)){
 assert.equal(count+(missing[field]?.length||0),total,field)
}
for(const [key,g] of Object.entries(summary.audit.groups)){
 const rows=Object.values(data).map(f=>f.tracks[key]).filter(Boolean)
 assert.equal(rows.length,g.total)
 assert.equal(rows.filter(r=>r.some(Boolean)).length,g.any)
 assert.equal(rows.filter(r=>r.some(n=>n?.[0])).length,g.dated)
 for(const [i,n] of g.steps.entries())assert.equal(rows.filter(r=>r[i]).length,n)
 for(const row of rows)for(const item of row.filter(Boolean))assert.match(item[2],/^https:\/\//)
}
console.log(summary.features,'features',summary.keys,'BCD keys',count,'events',pairs.length,'pairs OK')
