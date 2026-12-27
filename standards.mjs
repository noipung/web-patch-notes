import {readFileSync,writeFileSync} from 'node:fs'
const {features}=JSON.parse(readFileSync('catalog.json'))
const links=Object.values(features).flatMap(f=>f.spec).concat(JSON.parse(readFileSync('chromium.json')).matches.filter(r=>r.official&&r.proposal?.startsWith('https://github.com/whatwg/')).map(r=>r.proposal))
const records={},errors=[]
const prev=process.argv.includes('--weekly')?JSON.parse(readFileSync('standards.json')).records:{}
const tasks=[]
const add=(url,parse)=>tasks.push(async()=>{
 if(prev[url]?.merged_at||prev[url]&&url.startsWith('https://www.rfc-editor.org/')){
  records[url]=prev[url]
  return
 }
 try{
  const r=await fetch(url,{signal:AbortSignal.timeout(25000)})
  if(!r.ok)throw Error(r.status)
  records[url]=parse(await r.text())
 }catch(e){errors.push([url,e.message])}
})
for(const url of new Set(links.map(u=>u.split('#')[0]))){
 const host=new URL(url).hostname
 if(host.endsWith('.spec.whatwg.org')||['tc39.es','drafts.csswg.org','drafts.css-houdini.org','w3c.github.io','svgwg.org','webassembly.github.io','gpuweb.github.io','immersive-web.github.io','webaudio.github.io','webmachinelearning.github.io','wicg.github.io'].includes(host)){
  add(url,s=>{
   const ids=new Set([...s.replace(/<!--[\s\S]*?-->/g,'').matchAll(/<[^<>]*?\sid\s*=\s*["']?([^"'\s>]+)/gi)].map(m=>m[1]))
   return {matches:links.filter(u=>u.startsWith(url+'#')&&ids.has(u.split('#')[1])),title:s.match(/<title[^>]*>(.*?)<\/title>/is)?.[1]?.trim().slice(0,150),type:s.match(/(?:W3C\s+)?(?:Editor's Draft|Editor’s Draft|Living Standard|Community Group Draft Report)/i)?.[0]}
  })
 }
 const n=url.match(/rfc(\d+)/i)?.[1]
 if(n)add('https://www.rfc-editor.org/rfc/rfc'+n+'.json',s=>JSON.parse(s))
 const pr=url.match(/^https:\/\/github.com\/(whatwg\/[\w.-]+)\/pull\/(\d+)/)
 if(pr)add('https://api.github.com/repos/'+pr[1]+'/pulls/'+pr[2],s=>{
  const {html_url,created_at,merged_at}=JSON.parse(s)
  return {html_url,created_at,merged_at}
 })
}
for(const path of ['README.md','finished-proposals.md','stage-0-proposals.md','stage-1-proposals.md','ecma402/README.md','ecma402/finished-proposals.md'])
 add('https://raw.githubusercontent.com/tc39/proposals/main/'+path,s=>s)
add('https://raw.githubusercontent.com/WebAssembly/proposals/main/proposals.json',s=>JSON.parse(s))
await Promise.all(Array.from({length:4},async()=>{while(tasks.length)await tasks.shift()()}))
writeFileSync('standards.json',JSON.stringify({records,errors})+'\n')
console.log(Object.keys(records).length,errors.length,errors.slice(0,10))
