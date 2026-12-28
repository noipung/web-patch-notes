// The existing cache is the only input. Disallow Git network transports and lazy fetching.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const out='.collection/spec-month'
mkdirSync(out,{recursive:true})
const replay=process.argv.includes("--replay")
const rows=replay?JSON.parse(readFileSync(out+"/diffs.json")):[]
if(!replay){
 for(const repo of ['w3c/csswg-drafts','whatwg/html']){
  const dir='.collection/history-cache/'+repo.replace('/','-')
  const rev=repo.startsWith('w3c')?'36d05684a4da0ce98ace15e7f7c17b6ad8ee09af':'dfb63a41172a0a91253f9165cf6db69cd6a396ca'
  const css=repo.startsWith('w3c')
  const git=(...args)=>execFileSync('git',['-C',dir,...args],{encoding:'utf8',env:{...process.env,GIT_ALLOW_PROTOCOL:'none',GIT_NO_LAZY_FETCH:'1',GIT_PAGER:'cat'},maxBuffer:200e6})
  const log=git('log','--first-parent','--diff-merges=first-parent','--no-ext-diff','--no-textconv','--no-color','-U2','--format=%x1e%H%x1f%ct%x1f%s%x1f%P','--since=2026-10-29T00:00:00Z','--until=2026-12-03T00:00:00Z',rev)
  for(const item of log.split('\x1e').slice(1)){
   const [head,...diff]=item.split('\n')
   const [sha,t,title,parents]=head.split('\x1f')
   const day=new Date(+t*1000).toISOString().slice(0,10)
   if(!day.startsWith('2026-11'))continue
   const files=diff.join('\n').split(/^diff --git /m).slice(1).map(chunk=>{
    const path=chunk.split('\n')[0].split(' b/').pop()
    const spec=css?/\/(Overview\.(bs|html|src\.html)|[^/]+\.bs)$/.test(path):path==='source'
    return {path,spec,chunk}
   })
   if(parents&&!files.length&&git('diff','--name-only',sha+'^',sha).trim())throw Error(sha)
   rows.push({repo,rev,sha,day,title,files})
  }
 }
 rows.sort((a,b)=>a.repo.localeCompare(b.repo)||a.day.localeCompare(b.day)||a.sha.localeCompare(b.sha))
 writeFileSync(out+'/diffs.json',JSON.stringify(rows))
}
const {features}=JSON.parse(readFileSync('catalog.json'))
const index=new Map()
for(const [id,f] of Object.entries(features))for(const url of f.spec){
 const u=new URL(url)
 const mod=u.hostname==='html.spec.whatwg.org'?'html':u.hostname==='drafts.csswg.org'||u.hostname==='www.w3.org'?u.pathname.replace(/^\/TR\//,'/').split('/')[1]:null
 if(!mod||!u.hash)continue
 const key=mod+'/'+u.hash.slice(1)
 if(!index.has(key))index.set(key,new Set())
 index.get(key).add(id)
}
const tokens=new Map()
for(const [id,f] of Object.entries(features)){
 const mods=f.spec.map(raw=>{
  const u=new URL(raw)
  if(u.hostname==='html.spec.whatwg.org')return 'html'
  if(u.hostname==='drafts.csswg.org')return u.pathname.split('/')[1]
 }).filter(Boolean)
 const words=[id,...f.compat_features.flatMap(key=>{
  const [ns,kind,name,attr]=key.split('.')
  if(ns==='css')return [name]
  if(ns==='html')return [name]
  if(ns==='api')return [kind,name]
  return []
 })]
 for(const mod of mods)for(const word of words){
  if(!word||word.length<5||/^(?:value|input|style|width|color|image|document|element|window|length|number|select|event|script|block|range|target|source|default|inline|property|transform|display|update|start|index|focus|media|object|position|format|content|border|hidden|origin)$/i.test(word))continue
  const key=mod+'/'+word.toLowerCase()
  if(!tokens.has(key))tokens.set(key,new Set())
  tokens.get(key).add(id)
 }
}
// Literal differences in structured fields, not a conclusion about observable behavior.
function deltas(files){
 const found=new Set()
 for(const {chunk,path,spec} of files){
  if(!spec)continue
  for(const hunk of chunk.split(/^@@ /m).slice(1)){
   const lines=hunk.split('\n')
   if(path==='source'){
    for(const l of lines.filter(l=>/^\+/.test(l))){
     const clean=l.replace(/<[^>]+>/g,'')
     const m=clean.match(/(?:\battribute\s+[\w?]+\s+(\w+);|\bWritableStream\s+(\w+)\()/)
     if(m)found.add('IDL 선언에 등장 · '+(m[1]||m[2]+'()'))
    }
   }else{
    const names=[...hunk.matchAll(/^[+ ]\s*Name:\s*([-\w]+)/gm)]
    const name=names.length===1?names[0][1]:path.split('/')[0]
    for(const key of ['Value','Initial']){
     const field=sign=>lines.filter(l=>l[0]===sign&&l.slice(1).trim().startsWith(key+':')).map(l=>l.slice(l.indexOf(':')+1).trim())
     const before=field('-'),after=field('+')
     if(after.length===1&&before.length<=1&&before[0]!==after[0]&&after[0].length<150)
      found.add(name+' · '+key+' · '+(before.length?before[0]+' → ':'추가 행 · ')+after[0])
    }
   }
  }
 }
 return [...found]
}
function classify({files,title}){
 const specs=files.filter(f=>f.spec)
 const related=new Set(),hits=new Set(),signatures=new Set()
 let add=0,del=0
 for(const f of specs){
  const mod=f.path==='source'?'html':f.path.split('/')[0]
  for(const token of f.chunk.toLowerCase().match(/[a-z][a-z0-9-]{4,}/g)||[]){
   for(const id of tokens.get(mod+'/'+token)||[])related.add(id)
  }
  for(const line of f.chunk.split('\n')){
   if(!/^[+-]/.test(line)||/^(\+\+\+|---) /.test(line))continue
   if(line.startsWith('+'))add++;else del++
   for(const m of line.matchAll(/\b(?:id|data-x)=["']?([\w.:-]+)|\bName:\s*([\w-]+)/gi)){
    for(const anchor of m[1]?[m[1]]:[m[2],'propdef-'+m[2]])for(const k of index.get(mod+'/'+anchor)||[])hits.add(k)
   }
   if(/^\s*(?:Name|Value|Initial|Applies to|Computed value|Inherited):/i.test(line.slice(1)))signatures.add('CSS 정의')
   if(/(?:\battribute\s+\w+|WritableStream stream\w+|^\s*(?:partial )?(?:interface|dictionary|enum) \w+)/.test(line.slice(1).replace(/<[^>]+>/g,'')))signatures.add('IDL 후보')
   if(/\b(?:must|shall|should|required|may not)\b/i.test(line))signatures.add('규범 문구')
  }
 }
 const skip=/\beditorial\b|^meta:|\b(?:typo|spelling|wpt|changelog|acknowledg[e]?ments?)\b|update changes|fix (?:the )?(?:links?|markup)|\bexamples?\b/i.test(title)
 const tier=!specs.length?'본문 외':skip?'편집 후보':signatures.size?'구조 단서':'검토 후보'
 return {tier,deltas:deltas(files),candidates:[...new Set([...related,...hits])],hits:[...hits],signals:[...signatures],add,del}
}
const records=rows.map((r,i)=>({i,repo:r.repo,sha:r.sha,day:r.day,title:r.title,...classify(r)}))
writeFileSync(out+'/audit.json',JSON.stringify(records,null,2))
for(const repo of new Set(records.map(r=>r.repo))){
 const set=records.filter(r=>r.repo===repo)
 console.log(repo,set.length,Object.entries(Object.groupBy(set,r=>r.tier)).map(([k,v])=>[k,v.length]),'anchors',set.filter(r=>r.hits.length).length)
}

const notes=JSON.parse(readFileSync('spec-notes-2026-11.json'))
const selected=new Set(notes.flatMap(n=>n.commits))
const included=records.filter(r=>selected.has(r.sha))
if(records.length!==207||notes.length!==44||selected.size!==61||included.length!==61)throw Error('Unexpected snapshot or note references')
const view=readFileSync('spec-month-template.html','utf8').replace('DATA_HERE',()=>JSON.stringify({notes,records}).replaceAll('<','\\u003c'))
writeFileSync(out+'/patch-notes.html',view)
for(const repo of new Set(records.map(r=>r.repo))){
 const group=records.filter(r=>r.repo===repo)
 const own=included.filter(r=>r.repo===repo)
 console.log(repo,'notes',notes.filter(n=>own.some(r=>r.sha===n.commits[0])).length,'links',own.length,'candidates',group.filter(r=>['구조 단서','검토 후보'].includes(r.tier)).length)
}
