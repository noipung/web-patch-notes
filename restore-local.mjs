import {readSnapshots} from './git-snapshots.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
process.env.GIT_ALLOW_PROTOCOL=''
process.env.GIT_NO_LAZY_FETCH='1'
const read=k=>JSON.parse(readFileSync(k+'.json','utf8'))
const {features,keys,time}=read('catalog'),cutoff=time.slice(0,10)
const dir=repo=>resolve('.collection/history-cache',repo.replace('/','-'))
const tc=read('history-tc39').entries
const matches={},byKey=new Map()
for(const [id,f] of Object.entries(features))for(const key of f.compat_features){
 if(!byKey.has(key))byKey.set(key,[])
 byKey.get(key).push(id)
}
const proposals={}
const rev=read('history-bcd').meta.rev
await readSnapshots({dir:dir('mdn/browser-compat-data'),rev},['javascript/*.json'],({sha,date},text)=>{
 if(!text.includes('proposal-'))return
 let obj
 try{obj=JSON.parse(text)}catch{return}
 function scan(v,key){
  if(!v||typeof v!=='object')return
  if(v.__compat&&byKey.get(key)?.length===1){
   const id=byKey.get(key)[0]
   if(features[id].spec.some(u=>u.startsWith('https://tc39.es/')))for(const u of [v.__compat.spec_url].flat()){
    const repo=typeof u==='string'&&u.match(/^https:\/\/(?:tc39\.es|github\.com\/tc39)\/(proposal-[\w-]+)(?:\/|#|$)/i)?.[1]?.toLowerCase()
    if(repo&&tc[repo])(proposals[id]??={})[repo]??={key,date,sha}
   }
  }
  for(const [k,sub] of Object.entries(v))if(k!=='__compat')scan(sub,key?key+'.'+k:k)
 }
 scan(obj,'')
},cutoff)
console.log('TC39',Object.keys(proposals).length)
const components={}
const cssTargets=new Map()
for(const [id,f] of Object.entries(features)){
 for(const spec of f.spec){
  const mod=spec.match(/^https:\/\/drafts\.csswg\.org\/([\w-]+)\//)?.[1]
  if(!mod)continue
  const targets=cssTargets.get(mod)??[]
  for(const key of f.compat_features){
   if(byKey.get(key)?.length!==1||!/^css\.(properties|selectors|types|at-rules)\.[\w-]+(?:\.[\w-]+)?$/.test(key))continue
   for(const u of [keys[key]?.spec_url].flat()){
    const m=typeof u==='string'&&u.match(/^https:\/\/drafts\.csswg\.org\/([\w-]+)\/#([\w-]+)$/)
    if(!m||![mod,mod.replace(/-\d+$/,'')].includes(m[1]))continue
    targets.push({id,key,anchor:m[2],spec})
   }
  }
  if(targets.length)cssTargets.set(mod,targets)
 }
}
const cssRev=read('history-w3c').meta['w3c/csswg-drafts']
const globs=[...cssTargets.keys()].flatMap(k=>[k+'/Overview.bs',k+'/Overview.src.html',k+'/Overview.html'])
await readSnapshots({dir:dir('w3c/csswg-drafts'),rev:cssRev},globs,({sha,date,path},text)=>{
 const mod=path.split('/')[0]
 const targets=cssTargets.get(mod)?.filter(t=>!components[t.id])
 if(!targets?.length)return
 const anchors=new Set([...text.matchAll(/\{#([\w-]+)\}|\sid=["']?([\w-]+)(?=["'\s>])/gi)].map(m=>m[1]||m[2]))
 const properties=new Map()
 for(const m of text.matchAll(/^[ \t]*Name:[ \t]*([\w-]+)[ \t]*\r?\n[ \t]*Value:[ \t]*([^\r\n]+)/gmi))properties.set(m[1],m[2].split(/\s*\|\s*/))
 for(const {id,key,anchor,spec} of targets){
  const [,type,prop,val]=key.split('.')
  const property=type==='properties'&&properties.has(prop)&&(!val||properties.get(prop).includes(val))
  if(property||anchors.has(anchor))components[id]??={sha,date,path,key,anchor,spec,reason:property?'속성 문법':'절 ID'}
 }
},cutoff)
console.log('CSS',Object.keys(components).length)
if(process.argv.includes('--css-only')){
 const old=read('history-local')
 writeFileSync('history-local.json',JSON.stringify({...old,components,proposals},null,2)+'\n')
 process.exit(0)
}
const scopes=new Map()
const source=u=>{
 const {hostname:h,pathname:p,hash}=new URL(u)
 const name=p.split('/')[1],anchor=hash.slice(1)
 if(!anchor||anchor.startsWith('ref-for-'))return
 if(h==='drafts.csswg.org')return ['w3c/csswg-drafts',name+'/'+anchor]
 if(h==='w3c.github.io')return ['w3c/'+name,anchor]
 if(h.endsWith('.spec.whatwg.org'))return ['whatwg/'+h.split('.')[0],anchor]
}
for(const [id,f] of Object.entries(features)){
 for(const u of f.spec){
  const s=source(u)
  if(!s)continue
  const [repo,key]=s
  if(!scopes.has(repo))scopes.set(repo,new Map())
  const m=scopes.get(repo)
  if(!m.has(key))m.set(key,new Set())
  m.get(key).add(u)
 }
}
async function scanRepo(repo,rev){
 const m=scopes.get(repo)
 if(!m)return
 const css=repo==='w3c/csswg-drafts'
 const proc=spawn('git',['--git-dir='+dir(repo),'log','--first-parent','--reverse','--no-renames','--no-ext-diff','--no-textconv','--format=@%H %ct','-U0',rev,'--','source','*.bs','*.html','*.src.html'],{stdio:['ignore','pipe','inherit']})
 const exit=once(proc,'close')
 let sha,date,file
 const find=(key,reason)=>{
  const urls=m.get((css?file.split('/')[0]+'/':'')+key)
  if(urls)for(const url of urls)matches[url]??={date,sha,repo,file,reason}
 }
 for await(const line of createInterface({input:proc.stdout,crlfDelay:Infinity})){
  if(line.startsWith('@')&&!line.startsWith('@@')){
   const [h,t]=line.slice(1).split(' ');sha=h;date=new Date(+t*1000).toISOString().slice(0,10)
  }else if(line.startsWith('+++ b/'))file=line.slice(6)
  else if(line.startsWith('+')&&date<=cutoff&&file&&!/(^|\/)(out|build|tests?|examples?|node_modules)\//i.test(file)){
   const s=line.slice(1)
   if(s.trim().startsWith('<!--'))continue
   for(const x of s.matchAll(/\{#([\w:.-]+)\}/g))find(x[1],'Bikeshed 절 ID')
   for(const x of s.matchAll(/<(?:dfn|code|span)\b[^>]*\sdata-x=["']([^"']+)["'][^>]*>/gi)){
    if(/<dfn\b|\bsubdfn\b/i.test(s))find(x[1].toLowerCase(),'정의 data-x')
   }
   for(const x of s.matchAll(/<(h[1-6]|dfn)(?:\s[^>]*)?>(.+?)<\/\1>/gi)){
    if(/\s(?:id|data-x)=/.test(x[0]))continue
    const key=x[2].replace(/<[^>]*>/g,'').replaceAll('&amp;','&').trim().toLowerCase().replace(/\s+/g,'-')
    if(key.length>=5)find(key,'제목·정의 일치')
   }
   if(css){
    const prop=s.match(/^\s*Name:\s*([a-z][\w-]*(?:,\s*[\w-]+)*)\s*$/i)
    if(prop)for(const k of prop[1].split(/,\s*/))find('propdef-'+k,'속성 정의')
   }
   for(const x of s.matchAll(/<dfn\b[^>]*\bfor=["']?([\w-]+)["']?[^>]*>(?:<code>)?([\w-]+)/gi))find('dom-'+x[1].toLowerCase()+'-'+x[2].toLowerCase(),'인터페이스·멤버 정의')
  }
 }
 if((await exit)[0])throw Error(repo)
}
for(const k of ['whatwg','w3c'])for(const [repo,rev] of Object.entries(read('history-'+k).meta)){
 await scanRepo(repo,rev)
 console.log(repo,Object.keys(matches).length)
}
writeFileSync('history-local.json',JSON.stringify({matches,proposals,components},null,2)+'\n')
