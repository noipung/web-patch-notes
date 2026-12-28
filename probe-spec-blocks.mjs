// Offline experiment. First extract ranges locally, then render them in an inert browser template.
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createRequire} from 'node:module'
import {join} from 'node:path'
const out='.collection/spec-month/'
const source=JSON.parse(readFileSync(out+'diffs.json'))
const {features}=JSON.parse(readFileSync('catalog.json'))
const anchors=new Map(),props=new Map()
function add(map,k,id){if(!map.has(k))map.set(k,new Set());map.get(k).add(id)}
for(const [id,f] of Object.entries(features)){
 for(const url of f.spec){
  const u=new URL(url)
  if(u.hash&&['drafts.csswg.org','html.spec.whatwg.org'].includes(u.hostname)){
   const prefix=u.hostname==='drafts.csswg.org'?u.pathname.split('/')[1]:'html'
   add(anchors,prefix+'/'+decodeURIComponent(u.hash.slice(1)),id)
  }
 }
 for(const k of f.compat_features){
  const p=k.match(/^css\.properties\.([\w-]+)$/)
  if(p)add(props,p[1],id)
 }
}
function fileAt(repo,ref){
 if(/^0+$/.test(ref))return []
 const dir='.collection/history-cache/'+repo.replace('/','-')
 return execFileSync('git',['-C',dir,'cat-file','blob',ref],{encoding:'utf8',maxBuffer:40e6,env:{...process.env,GIT_ALLOW_PROTOCOL:'none',GIT_NO_LAZY_FETCH:'1'}}).split('\n')
}
function ranges(chunk){
 const result=[]
 for(const h of chunk.split(/^@@ -/m).slice(1)){
  const [header,...lines]=h.split('\n')
  const pos=header.match(/^(\d+)(?:,\d+)? \+(\d+)/)
  let a=+pos[1]-1,b=+pos[2]-1,last
  for(const l of lines){
   if(!l||l.startsWith('\\'))continue
   if(l[0]===' '){a++;b++;last=null;continue}
   if(!last){last={old:a,next:b,left:[],right:[]};result.push(last)}
   if(l[0]==='-'){last.left.push(l.slice(1));a++}
   if(l[0]==='+'){last.right.push(l.slice(1));b++}
  }
 }
 return result
}
function context(lines){
 const headings=[]
 for(let i=0;i<lines.length;i++){
  const m=lines[i].match(/^\s*<h([1-6])\b/i)
  if(!m)continue
  const block=lines.slice(i,i+8).join(' ').split(/<\/h\d>/i)[0]
  const title=block.replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim().slice(0,160)
  const key=block.match(/<h\d\b[^>]*\bid=["']?([-\w.:()=]+)/i)?.[1]
  headings.push({i,level:+m[1],title,key})
 }
 return headings
}
function segment(lines,at,size,css){
 if(!size)return ''
 const frag=lines.slice(at,at+size).join('\n').trim()
 if(css)return frag
 const pre=lines.slice(Math.max(0,at-26),at).join('\n')+'\n'
 const post='\n'+lines.slice(at+size,at+size+26).join('\n')
 const full=pre+frag+post
 const begin=full.lastIndexOf('<p',pre.length)
 const end=full.indexOf('</p>',pre.length+frag.length-4)
 if(begin>=0&&end>=0){
  const raw=full.slice(begin,end+4)
  if(/^<p[\s>]/.test(raw)&&!/<\/p>[\s\S]*<p[\s>]/.test(raw)&&!raw.slice(0,-4).includes('</p>'))return raw
 }
 return frag
}
function extract(){
 const changes=[]
 for(const row of source){
  for(const f of row.files.filter(x=>x.spec)){
   const [,oldRef,newRef]=f.chunk.match(/^index (\w+)\.\.(\w+)/m)
   const old=fileAt(row.repo,oldRef),next=fileAt(row.repo,newRef)
   const oh=context(old),nh=context(next)
   const css=f.path!=='source'
   const mod=css?f.path.split('/')[0]:'html'
   for(const r of ranges(f.chunk)){
    for(const [arr,at,vals] of [[old,r.old,r.left],[next,r.next,r.right]]){
     if(vals.some((v,i)=>arr[at+i]!==v))throw Error(row.sha+' line '+at)
    }
    const at=r.right.length?r.next:r.old
    const current=r.right.length?next:old
    const hs=r.right.length?nh:oh
    const heading=hs.findLast(x=>x.i<=at)
    const nearby=current.slice(Math.max(0,at-30),at+1).join('\n')
    const def=css&&nearby.match(/<pre[^>]*class=["']?(?:propdef|descdef)\b[^>]*>(?:(?!<\/pre>)[\s\S])*$/i)?.[0]
    const name=def&&def.match(/^\s*Name:\s*([-\w]+)/m)?.[1]
    const field=/^\s*(Value|Initial|Inherited|Computed value|Applies to|Animation type):/i
    const left=r.left.join('\n'),right=r.right.join('\n')
    const table=name&&[left,right].every(v=>!v||v.split('\n').every(l=>field.test(l)))&&!!(left||right)
    const mapped=new Set(),evidence=[]
    function consider(map,key,proof){
     if(!map.has(key))return
     for(const k of map.get(key))mapped.add(k)
     evidence.push(proof)
    }
    if(name&&def.includes('propdef'))consider(props,name,'BCD · css.properties.'+name)
    if(heading?.key)consider(anchors,mod+'/'+heading.key,'명세 절 · #'+heading.key)
    for(const m of (left+'\n'+right).matchAll(/<(?:dfn|h[1-6])\b[^>]*?\s(?:id|data-x)=["']?([-\w.:()=]+)/gi)){
     consider(anchors,mod+'/'+m[1],'정의 · #'+m[1])
    }
    changes.push({sha:row.sha,mod,path:f.path,line:at+1,section:heading?.title||'',name:table?name:null,
     before:segment(old,r.old,r.left.length,css),after:segment(next,r.next,r.right.length,css),
     ids:[...mapped],evidence:[...new Set(evidence)]})
   }
  }
 }
 writeFileSync(out+'ranges.json',JSON.stringify(changes))
 console.log(changes.length)
}
if(process.argv.includes('--extract'))extract()

const changes=JSON.parse(readFileSync(out+'ranges.json'))
const require=createRequire(import.meta.url)
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined})
const rendered=[]
try{
 const page=await browser.newPage()
 await page.route('**/*',r=>r.abort())
 const html=changes.filter(c=>c.mod==='html'&&[c.before,c.after].every(v=>!v||/^<p(?:\s|>)/i.test(v)&&/<\/p>$/i.test(v)&&!/<(?:script|style|img|iframe|svg|math|pre|table|form|object|video|audio|link|input|template)\b/i.test(v)))
 const parsed=await page.evaluate(pairs=>{
  const tmp=document.createElement('template')
  function read(raw){
   if(!raw)return ''
   tmp.innerHTML=raw
   const root=tmp.content
   if(root.children.length!==1||root.firstElementChild.tagName!=='P')return null
   for(const el of root.querySelectorAll('script,style,[hidden],.remove'))el.remove()
   for(const br of root.querySelectorAll('br'))br.replaceWith(' ')
   return root.textContent.replace(/\s+/g,' ').trim()
  }
  return pairs.map(r=>[read(r.before),read(r.after)])
 },html)
 for(const [i,c] of html.entries()){
  const [before,after]=parsed[i]
  if(before===null||after===null||before===after)continue
  const slug=c.section.toLowerCase().replace(/\s+/g,'-')
  if(!c.ids.length&&anchors.has('html/'+slug)){
   c.ids=[...anchors.get('html/'+slug)]
   c.evidence=['제목에서 추정 · #'+slug]
  }
  rendered.push({...c,before,after})
 }
}finally{await browser.close()}
function clean(v){
 return v.replace(/<<([^<>]+)>>/g,'<$1>').replace(/\[=([^=\]]+)=\]/g,'$1').replace(/''(?:[\w-]+\/)?([^']+)''/g,'$1').replace(/\s+/g,' ').trim()
}
for(const c of changes.filter(c=>c.name)){
 const fields=text=>Object.fromEntries(text.split('\n').filter(Boolean).map(v=>[v.split(':')[0].trim(),clean(v.slice(v.indexOf(':')+1))]))
 const a=fields(c.before),b=fields(c.after)
 for(const field of new Set([...Object.keys(a),...Object.keys(b)])){
  const before=a[field]||'',after=b[field]||''
  if(before!==after)rendered.push({...c,field,before,after})
 }
}
const records=[...new Map(rendered.map(c=>[JSON.stringify([c.sha,c.path,c.name,c.field,c.section,c.before,c.after]),c])).values()]
for(const c of records){
 const r=source.find(r=>r.sha===c.sha)
 c.day=r.day
 c.repo=r.repo
 c.names=c.ids.map(id=>features[id].name)
 c.level=c.ids.length===1?(c.evidence.some(e=>e.startsWith('BCD'))?'속성 일치':c.evidence.some(e=>e.startsWith('제목'))?'제목 후보':'명세 ID 후보'):c.ids.length?'복수 후보':'미연결'
}
const stats=list=>[list.length,new Set(list.map(c=>c.sha)).size,new Set(list.flatMap(c=>c.ids)).size]
for(const [k,v] of Object.entries(Object.groupBy(records,r=>r.level)))console.log(k,stats(v))
console.log('all',stats(records),'HTML',stats(records.filter(r=>!r.name)),'CSS',stats(records.filter(r=>r.name)))
writeFileSync(out+'blocks.json',JSON.stringify(records,null,2))

const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function diff(left,right){
 const split=s=>s.match(/\s+|[\w-]+|[^\s\w]/gu)||[]
 const a=split(left),b=split(right)
 const dp=Array.from({length:a.length+1},()=>new Uint16Array(b.length+1))
 for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--)
  dp[i][j]=a[i]===b[j]?1+dp[i+1][j+1]:Math.max(dp[i+1][j],dp[i][j+1])
 let i=0,j=0,head='',tail='',text=''
 function flush(){
  if(head)text+='<del>'+esc(head)+'</del>'
  if(tail)text+='<ins>'+esc(tail)+'</ins>'
  head=tail=''
 }
 while(i<a.length||j<b.length){
  if(a[i]===b[j]){flush();text+=esc(a[i++]);j++}
  else if(j===b.length||i<a.length&&dp[i+1][j]>=dp[i][j+1])head+=a[i++]
  else tail+=b[j++]
 }
 flush()
 return text
}
const ordered=records.sort((a,b)=>b.day.localeCompare(a.day))
for(const c of ordered){
 const body=diff(c.before,c.after)
 c.html='<div class="spec-read" lang="en">'+(c.name?'<table><tr><th>Name</th><td>'+esc(c.name)+'</td></tr><tr><th>'+esc(c.field)+'</th><td>'+body+'</td></tr></table>':body)+'</div>'
 c.titleHtml=esc(c.name||c.section||c.path)
 c.nameHtml=c.names.map(esc)
 c.evidenceHtml=esc(c.evidence.join(' · '))
}
const template=readFileSync('spec-blocks-template.html','utf8')
const json=x=>JSON.stringify(x).replaceAll('<','\\u003c')
writeFileSync(out+'reading.html',template.replace('DATA_HERE',()=>json(ordered)))
// Embed in an isolated copy of the local app, without modifying the published assets.
const demo=out+'demo'
execFileSync(process.execPath,['prepare-pages.mjs',demo])
const samples={}
for(const c of ordered)for(const id of c.ids){
 const href='https://github.com/'+c.repo+'/commit/'+c.sha
 samples[id]=(samples[id]||'')+'<small>'+c.day+' · '+c.level+' · <a href="'+href+'" target="_blank" rel="noopener">원문 ↗</a></small>'+c.html
}
const app=readFileSync(demo+'/app.js','utf8')
if(!app.includes(' setupHistory(id,initial)'))throw Error('Preview hook changed')
writeFileSync(demo+'/app.js','const localSpecSamples='+json(samples)+'\n'+app.replace(' setupHistory(id,initial)',()=>[
 ' setupHistory(id,initial)',
 ' if(Object.hasOwn(localSpecSamples,id)){',
 '  preview.querySelector(".quickLinks").insertAdjacentHTML("beforebegin",\'<details class="spec-demo" open><summary>명세 변경 후보 · 2026.11</summary>\'+localSpecSamples[id]+\'</details>\')',
 '  preview.querySelector(".spec-demo").ontoggle=positionPreview',
 ' }'
].join('\n')))
writeFileSync(demo+'/style.css',readFileSync(demo+'/style.css','utf8')+'\n'+template.split('<style id="shared">')[1].split('</style>')[0])
