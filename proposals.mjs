import {readFileSync,writeFileSync} from 'node:fs'
const {matches}=JSON.parse(readFileSync('chromium.json'))
const issues=JSON.parse(readFileSync('proposals.json')),urls=[...new Set(matches.filter(r=>r.official).map(r=>r.proposal?.match(/^https:\/\/github.com\/[\w.-]+\/[\w.-]+\/issues\/\d+/)?.[0]).filter(Boolean))]
for(const url of urls){
 if(issues[url]?.created&&(!process.argv.includes('--weekly')||issues[url].closed))continue
 try{
  const r=await fetch(url,{signal:AbortSignal.timeout(12000)})
  if(!r.ok){issues[url]={error:r.status};if([429,403].includes(r.status))break;continue}
  const html=await r.text()
  const data=JSON.parse(html.match(/<script type="application\/json" data-target="react-app.embeddedData">([\s\S]*?)<\/script>/)?.[1]||'{}')
  const result={resolutions:[]}
  function visit(node){
   if(!node||typeof node!=='object')return
   if(node.__typename==='Issue'&&node.createdAt&&String(node.number)===url.split('/').at(-1)){
    result.closed=node.state==='CLOSED'
    result.title=node.title
    result.created=node.createdAt.slice(0,10)
   }
   if(node.__typename==='IssueComment'&&node.createdAt&&node.author?.login==='css-meeting-bot'&&node.body?.includes('RESOLVED:')&&node.url?.startsWith(url+'#')){
    if(!result.resolutions.some(v=>v.url===node.url))result.resolutions.push({date:node.createdAt.slice(0,10),url:node.url})
   }
   Object.values(node).forEach(visit)
  }
  visit(data)
  result.created??=html.match(/"datePublished"\s*:\s*"(\d{4}-\d\d-\d\d)/)?.[1]
  if(result.created)issues[url]=result
 }catch(e){issues[url]={error:e.message}}
 await new Promise(r=>setTimeout(r,280))
}
writeFileSync('proposals.json',JSON.stringify(issues)+'\n')
console.log(urls.length,Object.values(issues).filter(r=>r.created).length,Object.values(issues).filter(r=>r.resolutions?.length).length)
