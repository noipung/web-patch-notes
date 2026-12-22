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
let count=0
for(const [id,f] of Object.entries(data)){
 assert.equal(f.status,features[id].baseline||'limited')
 assert.ok(f.name&&f.description&&f.spec)
 assert.equal(f.support.length,3)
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
console.log(summary.features,'features',summary.keys,'BCD keys',count,'events',pairs.length,'pairs OK')
