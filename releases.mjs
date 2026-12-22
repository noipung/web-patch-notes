import {execFileSync} from 'node:child_process'
import {writeFileSync} from 'node:fs'
const tags=execFileSync('git',['ls-remote','--tags','https://github.com/WebKit/WebKit.git'],{encoding:'utf8',maxBuffer:16e6}).split('\n').map(l=>l.split('refs/tags/')[1]).filter(t=>t&&!t.endsWith('^{}'))
const webkit=[]
for(const n of [613,614,615,616,617,618,619,620,621,622,623]){
 const list=tags.filter(t=>new RegExp('^(Safari|WebKit)-[0-9]?'+n+'[.]').test(t)).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}))
 if(list.length)webkit.push(list[Math.floor(list.length/2)])
}
console.log(webkit,tags.slice(-4))
const sources={
 chrome:['chromium/chromium','third_party/blink/renderer/platform/runtime_enabled_features.json5',['100.0.4896.60','101.0.4951.41','102.0.5005.61','103.0.5060.53','104.0.5112.79','110.0.5481.77','111.0.5563.64','112.0.5615.49','113.0.5672.63','137.0.7151.55']],
 firefox:['mozilla-firefox/firefox','modules/libpref/init/StaticPrefList.yaml',[103,115,116,119,120,145,146,152,153].map(v=>'FIREFOX_'+v+'_0_RELEASE')],
 safari:['WebKit/WebKit','Source/WTF/Scripts/Preferences/UnifiedWebPreferences.yaml',webkit]
}
const out=[], jobs=[]
for(const [b,[repo,path,versions]] of Object.entries(sources))for(const version of versions)jobs.push(async()=>{
 const url='https://raw.githubusercontent.com/'+repo+'/'+version+'/'+path
 const row={b,version,url}
 out.push(row)
 try{
 const r=await fetch(url,{signal:AbortSignal.timeout(18000)})
 if(!r.ok)throw Error(r.status)
 const lines=(await r.text()).split('\n')
 row.hits=[]
 lines.forEach((s,i)=>{
 if(!/^\s*(?:name: "CSS|- name: layout\.css\.|CSS|TextWrap|AnchorPosition|Sibling|HasPseudo)/.test(s)||!/has|nest|balance|wrap|sibling|anchor/i.test(s))return
 const hit=lines.slice(i,i+25).join('\n').split(/\n(?:\s*\},|- name:|[A-Z]|\s*# )/)[0]
 row.hits.push(hit.trim())
 })
 }catch(e){row.error=e.message}
})
await Promise.all(Array.from({length:4},async()=>{while(jobs.length)await jobs.shift()()}))
out.sort((a,b)=>a.version.localeCompare(b.version))
writeFileSync('releases.json',JSON.stringify(out,null,2)+'\n')
console.log(out.length,out.filter(x=>x.error).map(x=>x.version))
