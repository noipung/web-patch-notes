import {writeFileSync} from 'node:fs'
const base='https://chromestatus.com/api/v0/features'
async function read(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(25000)})
 if(!r.ok)throw Error(r.status+' '+url)
 const t=await r.text()
 return JSON.parse(t.replace(/^\)\]\}'\s*/,''))
}
const evidence={}
const urls=['has','balance','nesting','sibling','anchor']
for(const [i,query] of ['relational pseudo-class','text-wrap','CSS Nesting','sibling-index','anchor positioning'].entries()){
 try{
 const re=[/:has\(/i,/text-wrap.*balance/i,/^(relaxed )?css nesting$/i,/CSS sibling-index/i,/^CSS Anchor Positioning$/i][i]
 const list=await read(base+'?num=200&q='+encodeURIComponent(query))
 const matches=list.features.filter(f=>re.test(f.name))
 const result=evidence[urls[i]]=[]
 console.log(query,list.features.length,matches.map(f=>f.name))
 for(const m of matches){
  const f=await read(base+'/'+m.id)
  const pick=(o,re)=>Object.fromEntries(Object.entries(o).filter(([k,v])=>re.test(k)&&v!=null&&typeof v!=='object'))
  result.push({id:m.id,name:m.name,created:f.created?.when,chrome:pick(m.browsers.chrome,/bug|flag|desktop/),status:m.browsers.chrome.status,meta:pick(f,/intent|^bug_url|flag|milestone|thread|tracking_bug/),stages:f.stages?.map(s=>pick(s,/name|intent|milestone|thread|stage_type|experiment/))})
 }
 }catch(e){evidence[urls[i]]=e.message}
}
const u='https://www.w3.org/TR/2015/WD-css-text-4-20150922/'
const t=(await (await fetch(u)).text()).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ')
evidence.balanceGrammar=[u,t.match(/.{0,75}normal\s*\|\s*nowrap\s*\|\s*balance.{0,50}/i)?.[0]]
console.log(evidence.balanceGrammar)
writeFileSync('implementation.json',JSON.stringify(evidence,null,2)+'\n')

