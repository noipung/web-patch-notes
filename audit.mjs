import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const load=file=>JSON.parse(readFileSync(file+'.json'))
const {bcd}=load('history'), tags=load('releases'), evidence=load('evidence')
const config={
 has:['CSSPseudoHas','has-selector','Preview 137'],
 nesting:['CSSNesting','nesting','Preview 162'],
 balance:['CSSTextWrap','text-wrap-balance',''],
 sibling:['CSSSiblingFunctions','tree-counting-functions','feature flag'],
 anchor:['CSSAnchorPositioning','anchor-positioning','feature flag']
}
const records=[]
for(const [id,[flag,pref,keyword]] of Object.entries(config)){
 for(const browser of ['chrome','firefox','safari']){
  const traces=[],partial=new Map()
  for(const row of bcd[id]){
   for(const s of [row[browser]].flat()){
    if(s?.partial_implementation&&!s.flags&&!s.prefix)
      partial.set(s.version_added,{start:s.version_added,last:s.version_last,removed:s.version_removed,notes:s.notes,source:row.commit})
    if(s?.flags&&!traces.some(t=>t.method==='BCD'))traces.push({method:'BCD',version:s.version_added,flag:s.flags[0].name,url:row.commit})
   }
  }
  for(const tag of tags.filter(t=>t.b===browser&&t.hits)){
   for(const hit of tag.hits){
    let match=false
    if(browser==='chrome')match=hit.startsWith('name: "'+flag+'"')&&hit.includes('status: "experimental"')
    if(browser==='firefox')match=hit.startsWith('- name: layout.css.'+pref+'.enabled\n')&&hit.includes('value: @IS_NIGHTLY_BUILD@')
    if(browser==='safari'){
     match=hit.startsWith(({nesting:'CSSNestingEnabled:',anchor:'CSSAnchorPositioningEnabled:',balance:'CSSTextWrapNewValuesEnabled:'})[id]||'!')&&/status: (preview|testable)/.test(hit)
    }
    if(match)traces.push({method:'source',version:tag.version,flag:hit.split('\n')[0],url:tag.url})
   }
  }
  const snippets=k=>evidence[k].matches.map(m=>m.snippet).join('\n')
  if(id==='balance'&&browser!=='firefox'){
   const key=browser==='chrome'?'chromeProps':'kitProps'
   assert.match(snippets(key),browser==='chrome'?/keywords: \["wrap", "balance"\][\s\S]*runtime_flag: "CSSTextWrap"/:/"value": "balance",\s*"settings-flag": "cssTextWrapNewValuesEnabled"/)
   traces.push({method:'grammar',url:evidence[key].url+'#L'+evidence[key].matches[0].line})
  }
  if(browser==='firefox'&&id==='sibling'&&snippets('firefox').includes('tree-counting-functions.enabled')&&snippets('firefox').includes('@IS_NIGHTLY_BUILD@'))
   traces.push({method:'source',version:'FIREFOX_153_0_RELEASE',url:evidence.firefox.url})
  if(browser==='safari'&&keyword&&snippets(id).includes(keyword))traces.push({method:'manual-seed',url:evidence[id].url})
  const automatic=traces.some(t=>['BCD','source'].includes(t.method))
  records.push({id,browser,automatic,traces,partial:[...partial.values()]})
 }
}
assert.equal(records.length,15)
writeFileSync('audit.json',JSON.stringify(records,null,2)+'\n')
console.table(records.map(r=>({id:r.id,browser:r.browser,auto:r.automatic,evidence:r.traces.length,partial:r.partial.length})))
