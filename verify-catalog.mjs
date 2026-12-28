import {inspectLinks} from './link-review.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const load=n=>JSON.parse(readFileSync(n+'.json','utf8'))
const {features,keys,releases,groups}=load('catalog')
const signals=load('signals')
const linkReviews=JSON.parse(readFileSync(new URL('./translations/links.json',import.meta.url),'utf8'))
const linkQueue=load('link-queue')
assert.ok(Object.keys(linkQueue).every(id=>Object.hasOwn(features,id)))
const {summary,missing,pairs}=load('coverage')
const {data,paths,date,groups:publishedGroups}=runInNewContext(readFileSync('data.js','utf8')+';snapshot')
assert.deepEqual(JSON.parse(JSON.stringify(publishedGroups)),groups)
for(const slug of Object.keys(groups)){
 const seen=new Set()
 for(let key=slug;key;key=groups[key].parent){
  assert.ok(groups[key]?.name&&!seen.has(key),key)
  seen.add(key)
 }
}
for(const [id,f] of Object.entries(features)){
 assert.deepEqual(Array.from(data[id].group||[]),f.group||[],id)
 for(const key of f.group||[])assert.ok(groups[key],key)
}
assert.deepEqual(Object.keys(data),Object.keys(features))
assert.deepEqual(JSON.parse(JSON.stringify(paths)),summary.audit.paths)
assert.equal(Object.keys(keys).length,summary.keys)
assert.equal(pairs.length,3*summary.features)
assert.equal(Object.values(summary.counts).reduce((a,b)=>a+b,0),summary.features)
assert.equal(Object.values(data).reduce((n,f)=>n+f.autoCount,0),summary.autoEvents)
const linked=new Set(Object.values(data).flatMap(f=>f.compat))
assert.equal(Object.keys(keys).filter(k=>linked.has(k)).length,summary.linked)
let count=0
for(const [id,f] of Object.entries(data)){
 assert.equal(f.status,features[id].baseline==null?'unknown':features[id].baseline||'limited')
 assert.ok(f.name&&typeof f.description==='string'&&Array.isArray(f.compat))
 if(features[id].description)assert.equal(f.original??f.description,features[id].description)
 assert.equal(JSON.stringify(f.signals),JSON.stringify(signals[id]))
 if(f.signals){
  assert.match(f.signals.link,/^https:\/\/github\.com\/web-platform-dx\/developer-signals\/issues\/\d+$/)
  if(f.signals.upvotes>=50)assert.ok(Number.isFinite(Date.parse(f.signals.threshold)),id)
  else assert.equal(f.signals.threshold,undefined)
 }
 assert.equal(f.support.length,3)
 for(const [key,name] of Object.entries({chrome:'Chrome',edge:'Edge',firefox:'Firefox',safari:'Safari',chrome_android:'Android Chrome',firefox_android:'Android Firefox',safari_ios:'iOS Safari'})){
  const version=features[id].support[key],released=releases[key][version]
  const starts=f.events.filter(r=>r[3]==='browser'&&r[4]===3&&r[1].startsWith(name+' '))
  assert.equal(starts.length,released&&released<=date?1:0,id+' '+name)
  if(starts.length){
   assert.equal(starts[0][0],released,id)
   assert.ok(starts[0][1].startsWith(name+' '+version+'에서'),id)
  }
 }
 assert.deepEqual(Array.from(f.compat),features[id].compat_features)
 assert.deepEqual(Array.from(f.technologies),[...new Set(f.compat.map(k=>k.split('.')[0]))])
 const check=inspectLinks(id,f.name,features[id],keys,linkReviews[id])
 assert.deepEqual(linkQueue[id],check.reasons.length?{reasons:check.reasons,links:check.links}:undefined,id)
 assert.equal(JSON.stringify(f.reviewedLinks),JSON.stringify(check.docs.reviewedLinks),id)
 if(f.mdn)assert.equal(new URL(f.mdn).hostname,'developer.mozilla.org')
 if(f.titleLinks){
  assert.equal(f.titleLinks.map(([label])=>label).join(''),id==='min-max-width-height'?'min-width, max-width, min-height and max-height':f.name)
  const urls=f.titleLinks.map(([,url])=>url).filter(Boolean)
  assert.ok(new Set(urls).size>=2,id)
  for(const url of urls)assert.equal(new URL(url).origin,'https://developer.mozilla.org')
 }
 if(id==='rect-xywh')assert.equal(f.titleLinks.filter(([,u])=>u).map(([,u])=>u.split('/').pop()).join(','),'rect,xywh')
 if(id==='nth-child-of')assert.ok(f.mdn.endsWith('/:nth-child#the_of_selector_syntax'))
 if(id==='text-wrap-balance')assert.ok(f.mdn.endsWith('/text-wrap#balance'))
 for(const row of f.support)assert.equal(row.length,2)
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
