import {readFileSync,writeFileSync} from 'node:fs'
const {results}=JSON.parse(readFileSync('snapshot.json'))
const errors=[],limit=4
async function get(url,json=false){
 try{
  const r=await fetch(url,{signal:AbortSignal.timeout(20000)})
  if(!r.ok)throw Error(r.status)
  return json?await r.json():await r.text()
 }catch(e){errors.push([url,e.message]);return null}
}
async function pool(jobs){
 await Promise.all(Array.from({length:limit},async()=>{while(jobs.length)await jobs.shift()()}))
}
const raw='https://raw.githubusercontent.com/'
const commits=(repo,query)=>get('https://api.github.com/repos/'+repo+'/commits?'+query,true)
const output={time:new Date(),bcd:{},sources:[],errors}
const jobs=[]
for(const [id,{key}] of Object.entries(results)){
 const path=key.split('.').slice(0,3).join('/')+'.json',repo='mdn/browser-compat-data'
 const entries=await commits(repo,'per_page=100&path='+path)
 console.log(path,entries?.length)
 if(!entries)continue
 const rows=output.bcd[id]=[]
 for(const item of entries)jobs.push(async()=>{
  const url=raw+repo+'/'+item.sha+'/'+path
  const file=await get(url,true)
  const support=key.split('.').reduce((o,k)=>o?.[k],file)?.__compat.support
  if(!support)return
  const row={date:item.commit.committer.date,url,commit:item.html_url}
  for(const b of ['chrome','firefox','safari'])row[b]=support[b]
  rows.push(row)
 })
}
await pool(jobs)
for(const rows of Object.values(output.bcd)) rows.sort((a,b)=>a.date.localeCompare(b.date))
const save=()=>writeFileSync('history.json',JSON.stringify(output,null,2)+'\n')
save()
const repos={
 chrome:['chromium/chromium','third_party/blink/renderer/platform/runtime_enabled_features.json5'],
 firefox:['mozilla-firefox/firefox','modules/libpref/init/StaticPrefList.yaml'],
 safari:['WebKit/WebKit','Source/WTF/Scripts/Preferences/UnifiedWebPreferences.yaml']
}
const dates=['2022-02','2022-07','2023-02','2023-04','2023-07','2023-11','2024-04','2025-05','2025-08','2025-11','2026-06']
for(const [b,[repo,path]] of Object.entries(repos))for(const date of dates) jobs.push(async()=>{
 const entry=(await commits(repo,'per_page=1&until='+date+'-01T00:00:00Z'))?.[0]
 if(!entry)return
 const url=raw+repo+'/'+entry.sha+'/'+path
 const source=await get(url)
 if(!source)return
 const pattern=/^(?:\s*name: "|- name: |[A-Z])[^\n]*(?:PseudoHas|has[.-]selector|selector[.-]has|HasPseudo|CSSHas|css[.-]has\b|nesting|balance.*text|text.*balance|text[.-]wrap|sibling|anchor.?position)/i
 const lines=source.split('\n'),hits=[]
 lines.forEach((line,i)=>{if(pattern.test(line))hits.push(lines.slice(i,i+(b==='safari'?17:6)).join('\n').split(/\n(?:\s*\},|- name:|[A-Z])/)[0])})
 output.sources.push({b,date,url,revision:entry.commit.committer.date,hits})
})
await pool(jobs)
output.sources.sort((a,b)=>(a.b+a.date).localeCompare(b.b+b.date))
save()
console.log(output.sources.length,errors.length,errors.slice(-2))
