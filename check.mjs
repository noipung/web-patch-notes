import {readFileSync,writeFileSync} from 'node:fs'
const {results}=JSON.parse(readFileSync('snapshot.json'))
const checks={},errors=[]
async function read(url,fn){
 try{
  const r=await fetch(url,{signal:AbortSignal.timeout(25000)})
  if(!r.ok)throw Error(r.status)
  return fn(await r.text())
 }catch(e){errors.push([url,e.message]);return null}
}
const config={
 has:[/:has\s*\(/i,'selectors','has-','CSS :has'],
 nesting:[/nested style rules|nesting selector/i,'css-nesting','nesting','CSS nesting'],
 balance:[/text-wrap(?:-style)?\s*:\s*balance|valdef-text-wrap(?:-style)?-balance/i,'css-text','balance','text-wrap balance'],
 sibling:[/sibling-index\(/i,'css-values','sibling-index','sibling-index'],
 anchor:[/anchor-name\s*[:<]|propdef-anchor-name/i,'css-anchor-position','anchor','CSS anchor positioning']
}
const plain=s=>s.replace(/<!--[\s\S]*?-->|<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi,'').replace(/<[^>]+>/g,'').replace(/\s+/g,' ')
const api='https://api.github.com/repos/'
await Promise.all(Object.entries(results).map(async ([id,x])=>{
 const [re,folder,word,query]=config[id]
 const c=checks[id]={}
 const history='https://www.w3.org/standards/history/'+x.spec+'/'
 c.history=history
 const links=await read(history,s=>[...new Set([...s.matchAll(/href="((?:https:\/\/www.w3.org)?\/TR\/\d{4}\/[^"]+)"/g)].map(m=>new URL(m[1],history).href))].sort())
 c.publications=[]
 for(const url of links||[]){
  const match=await read(url,s=>{const t=plain(s),i=t.search(re);return i<0?false:t.slice(i-35,i+80)})
  c.publications.push([url,match])
 }
 const root=api+'web-platform-tests/wpt/git/trees/'
 const tree=await read(root+'master:css/'+folder+'?recursive=1',s=>JSON.parse(s))
 const paths=tree?.tree.filter(t=>t.path.includes(word)&&t.path.endsWith('.html')).map(t=>t.path)
 c.tests={count:paths?.length,truncated:tree?.truncated,sample:paths?.slice(0,4)}
 const slug=x.features[0].slug
 const url='https://api.webstatus.dev/v1/features/'+slug
 c.statusURL=url
 c.status=await read(url,s=>{const v=JSON.parse(s);return {keys:Object.keys(v),baseline:v.baseline,wpt:v.wpt,usage:v.usage}})
 const cu='https://chromestatus.com/api/v0/features?q='+encodeURIComponent('name: "'+query+'"')
 c.chrome=await read(cu,s=>JSON.parse(s.slice(s.indexOf('{'))).features.slice(0,5).map(f=>[f.id,f.name]))
 const seeds={has:['2014Feb/0617','2014Jan/0607','1999Nov/0241'],nesting:['2012Jan/0382'],balance:['2013Jan/0597'],sibling:[1869,4559],anchor:[5952,7282]}
 c.review=[]
 for(const seed of seeds[id]){
  const u=typeof seed==='number'?api+'w3c/csswg-drafts/issues/'+seed:'https://lists.w3.org/Archives/Public/www-style/'+seed+'.html'
  c.review.push([u,await read(u,s=>{
   if(typeof seed==='number'){const v=JSON.parse(s);return [v.created_at,v.title,v.body.slice(0,240)]}
   const t=plain(s);return [t.slice(0,180),t.match(/.{0,40}(?:subject indicator|:has\(|nesting selectors|balance text|parent selector).{0,90}/gi)?.slice(-4)]
  })])
 }
 console.log(id,c.publications.length,c.tests.count,c.status?.keys,c.chrome?.[0])
}))
writeFileSync('checks.json',JSON.stringify({time:new Date(),checks,errors},null,2)+'\n')
console.log(errors.slice(0,6))
