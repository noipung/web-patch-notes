import {writeFileSync} from 'node:fs'
const raw='https://raw.githubusercontent.com/'
const chrome=raw+'chromium/chromium/113.0.5672.63/third_party/blink/renderer/core/css/'
const kit=raw+'WebKit/WebKit/WebKit-7617.1.17.10.6/Source/WebCore/'
const pages={
 chromeValues:[chrome+'css_value_keywords.json5',/balance|textwrap/i],
 chromeParse:[chrome+'properties/longhands/longhands_custom.cc',/CSSTextWrap|TextWrap::|kBalance/],
 chromeProps:[chrome+'css_properties.json5',/CSSTextWrap|text-wrap/],
 firefox:[raw+'mozilla-firefox/firefox/FIREFOX_153_0_RELEASE/modules/libpref/init/StaticPrefList.yaml',/sibling|tree-count/i],
 kitParse:[kit+'css/parser/CSSPropertyParser.cpp',/CSSValueBalance|TextWrapNewValues/],
 kitProps:[kit+'css/CSSProperties.json',/CSSValueBalance|TextWrapNewValues|balance"/],
 kitDefinitions:[kit+'css/CSSValueKeywords.in',/balance/i],
 has:['https://webkit.org/blog/13096/css-has-pseudo-class/',/preview 137/i],
 nesting:['https://webkit.org/blog/13813/try-css-nesting-today-in-safari-technology-preview/',/Preview 162|Chrome Dev/i],
 sibling:['https://bugs.webkit.org/show_bug.cgi?id=294895',/behind a feature flag/i],
 anchor:['https://webkit.org/blog/16458/announcing-interop-2025/',/behind a feature flag/i]
}
const out={}
for(const [key,[url,re]] of Object.entries(pages)){
 const item=out[key]={url}
 try{
 const r=await fetch(url,{signal:AbortSignal.timeout(15000)})
 if(!r.ok)throw Error(r.status)
 const lines=(await r.text()).split('\n')
 item.matches=[]
 lines.forEach((s,i)=>{
 if(!re.test(s))return
 const snippet=url.startsWith(raw)?lines.slice(i-3,i+5).join('\n'):s.replace(/<[^>]*>/g,'').trim()
 item.matches.push({line:i+1,snippet:snippet.slice(0,700)})
 })
 console.log(key,item.matches.length)
 }catch(e){item.error=e.message}
}
writeFileSync('evidence.json',JSON.stringify(out,null,2)+'\n')
