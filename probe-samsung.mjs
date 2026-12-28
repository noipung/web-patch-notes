// Offline Samsung Browser coverage probe. See samsung-report.md for inputs.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const {features,keys,versions}=JSON.parse(readFileSync('catalog.json'))
const [version,rev,hash]=['8.1.14','ecb673255f3af4a697fbf46eccadaca726e45a87','nIUMIb8iiEJMU9B/gPRTn01WAgZ0xw1Ig6QHY/4FLe/J7WpwruAZfJXwtnI/iiHPoVsMgCuZEZzNv+uff4RBeA==']
assert.equal(versions[1],version,'Use the original catalog snapshot for this experiment')
const file='.collection/bcd-'+version+'.tgz'
assert.equal(createHash('sha512').update(readFileSync(file)).digest('base64'),hash)
const maxBuffer=160e6
const bcd=JSON.parse(execFileSync('tar',['-xzOf',file,'package/data.json'],{maxBuffer}))
assert.equal(bcd.__meta.version,version)
const repo='.collection/history-cache/mdn-browser-compat-data'
const git=(args,input)=>execFileSync('git',['-C',repo,...args],{input,maxBuffer,env:{...process.env,GIT_NO_LAZY_FETCH:'1'}})
const dirs=[...new Set(Object.keys(keys).map(k=>k.split('.')[0]))]
const cached=process.argv.includes('--cached')
const files=cached?[]:git(['ls-tree','-r',rev,'--',...dirs]).toString().trim().split('\n')
 .filter(line=>line.endsWith('.json')).map(line=>line.split(/\s+/,4).slice(2))
const blobs=cached?null:git(['cat-file','--batch'],files.map(([sha])=>sha+'\n').join(''))
const browser='samsunginternet_android',releases=bcd.browsers[browser].releases
const raw=new Map(),published=new Map()
function walk(obj,path,target,file){
 if(obj.__compat)target.set(path,{file,support:obj.__compat.support})
 for(const [key,v] of Object.entries(obj))if(key!=='__compat'&&v&&typeof v==='object')walk(v,path?path+'.'+key:key,target,file)
}
let at=0
for(const [sha,path] of files){
 const end=blobs.indexOf(10,at)
 const [id,type,bytes]=blobs.toString('ascii',at,end).split(' ')
 assert.equal(id,sha)
 assert.equal(type,'blob')
 at=end+1
 walk(JSON.parse(blobs.toString('utf8',at,at+Number(bytes))),'',raw,path)
 at+=Number(bytes)+1
}
for(const dir of dirs)walk(bcd[dir],dir,published)
const rows=cached?JSON.parse(readFileSync('.collection/samsung.json')).rows:{}
const stable=Object.entries(releases).filter(([,r])=>r.status==='current'||r.status==='retired')
const timeline=stable.sort((a,b)=>a[1].index-b[1].index).map(([v])=>v)
const current=timeline.at(-1)
const groupCount=(values,key)=>values.reduce((out,row)=>{
 const k=row[key];out[k]=(out[k]||0)+1;return out
},{})
for(const k of Object.keys(keys)){
 if(cached){assert(rows[k]);assert.deepEqual(rows[k].records,[published.get(k).support[browser]].flat().filter(Boolean));continue}
 const src=raw.get(k),s=src?.support?.[browser],v=published.get(k)?.support?.[browser]
 const source=s==='mirror'?'mirror':s!=null?'explicit':'missing'
 const upstream=s==='mirror'?(src.support.chrome_android==='mirror'?'chrome':'chrome_android'):null
 const records=v?[v].flat():[]
 const active=records.filter(r=>!r.version_removed&&r.version_added)
 const full=active.find(r=>!r.partial_implementation&&!r.flags&&!r.prefix&&!r.alternative_name)
 const added=full?.version_added
 const exact=timeline.includes(added)?added:null
 const state=full?'full':active.length?'restricted':records.some(r=>r.version_removed)?'removed':records.some(r=>r.version_added===false)?'unsupported':'unknown'
 rows[k]={source,upstream,state,added,exact,date:releases[exact]?.release_date,flags:records.some(r=>r.flags),
 partial:records.some(r=>r.partial_implementation),removed:records.some(r=>r.version_removed),notes:records.some(r=>r.notes),sourceFile:src?.file,raw:s,records}
}
const results={}
for(const [id,f] of Object.entries(features)){
 const list=f.compat_features.map(k=>rows[k])
 const n=list.length
 const sources=new Set(list.map(r=>r.source))
 const source=!n?'noKeys':sources.size>1?'mixed':list[0].source
 const full=list.filter(r=>r.state==='full').length
 const state=!n?'noKeys':full===n?'allFull':full?'someFull':list.every(r=>r.state==='unsupported')?'allUnsupported':'other'
 // The last start of current support across all keys, not the first historical release.
 const last=Math.max(-1,...list.map(r=>timeline.indexOf(r.exact)))
 const bound=Math.max(-1,...list.map(r=>timeline.indexOf(String(r.added).replace(/^≤/,''))))
 const exact=state==='allFull'&&last>=0&&last===bound&&list.every(r=>r.exact||
  (String(r.added).startsWith('≤')&&timeline.includes(r.added.slice(1))))?timeline[last]:null
 results[id]={source,state,n,full,exact,date:releases[exact]?.release_date,keys:f.compat_features}
}
const linked=[...new Set(Object.values(features).flatMap(f=>f.compat_features))]
function stats(names){
 const a=names.map(k=>rows[k])
 const count=field=>a.filter(x=>x[field]).length
 return {n:a.length,source:groupCount(a,'source'),upstream:groupCount(a,'upstream'),state:groupCount(a,'state'),
 ...Object.fromEntries(['exact','date','flags','partial','removed','notes'].map(k=>[k,count(k)]))}
}
if(!cached)assert(Object.keys(keys).every(k=>raw.has(k)&&published.has(k)))
const fs=Object.values(results)
for(const row of fs.filter(x=>x.exact)){
 row.decisive=[...new Set(row.keys.filter(k=>rows[k].exact===row.exact).map(k=>rows[k].source))].sort().join('+')
}
const history={}
for(const field of ['partial_implementation','version_removed','flags']){
 const matches=linked.filter(k=>rows[k].records.some(r=>r[field]))
 history[field]={keys:matches.length,dated:matches.filter(k=>rows[k].records.some(r=>
  r[field]&&releases[field==='version_removed'?r.version_removed:r.version_added]?.release_date)).length,
  features:fs.filter(f=>f.keys.some(k=>matches.includes(k))).length}
}
const summary={versions,rev,history,current,release:releases[current],catalog:stats(Object.keys(keys)),linked:stats(linked),
 explicit:stats(linked.filter(k=>rows[k].source==='explicit')),
 features:{n:fs.length,source:groupCount(fs,'source'),state:groupCount(fs,'state'),exact:fs.filter(f=>f.exact).length,dated:fs.filter(f=>f.date).length,
 decisive:groupCount(fs.filter(f=>f.date),'decisive'),datedSources:groupCount(fs.filter(f=>f.date),'source')}}

// Control: repeat the same conservative rule on Android Chrome, which has
// web-features versions. Agreement does not imply Samsung device testing.
const control={comparable:0,same:0,different:0}
for(const f of Object.values(features)){
 const actual=f.support.chrome_android
 if(!actual||!f.compat_features.length)continue
 const versions=f.compat_features.map(k=>[published.get(k).support.chrome_android].flat()
  .find(r=>r?.version_added&&!r.version_removed&&!r.partial_implementation&&!r.flags&&!r.prefix&&!r.alternative_name)?.version_added)
 const releases=bcd.browsers.chrome_android.releases
 if(!versions.every(v=>releases[v])||!releases[actual])continue
 const latest=versions.reduce((a,b)=>releases[a].index>releases[b].index?a:b)
 control.comparable++
 control[latest===actual?'same':'different']++
}
summary.control=control
const linkedSet=new Set(linked)
const issueLinks=[]
if(cached||process.argv.includes('--issues')){
 const issues=new Map()
 for(const qualifier of ['label:browser:samsunginternet_android','samsung in:title']){
  if(cached){
   const file=qualifier.startsWith('label')?'issues':'titles'
   for(const {number,title} of JSON.parse(readFileSync('.collection/samsung-'+file+'.json')))issues.set(number,title)
   continue
  }
  const query='repo:mdn/browser-compat-data is:issue '+qualifier
  const resp=await fetch('https://api.github.com/search/issues?per_page=100&q='+encodeURIComponent(query))
  if(!resp.ok)throw Error('GitHub '+resp.status)
  const page=await resp.json()
  assert(!page.incomplete_results&&page.total_count===page.items.length)
  for(const {number,title} of page.items)issues.set(number,title)
 }
 for(const [number,title] of issues){
  const key=title.split(' - ')[0]
  if(linkedSet.has(key))issueLinks.push({number,key,source:rows[key].source,features:Object.keys(results).filter(id=>results[id].keys.includes(key))})
 }
 summary.issueScan={issues:issues.size,matched:issueLinks.length,features:new Set(issueLinks.flatMap(i=>i.features)).size}
}
mkdirSync('.collection',{recursive:true})
writeFileSync('.collection/samsung.json',JSON.stringify({summary,releases,rows,results,issueLinks}))
const columns=['id','source','state','n','full','exact','date','decisive']
const lines=Object.entries(results).map(([id,result])=>columns.map(key=>key==='id'?id:result[key]).join(','))
writeFileSync('.collection/samsung.csv',[columns.join(','),...lines].join('\n')+'\n')
console.log(JSON.stringify(summary,null,2))
