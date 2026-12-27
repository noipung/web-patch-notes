const base='https://developer.mozilla.org/docs/Web/'
const leaf=url=>url.split('#')[0].split('/').pop()
const normalize=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
const mdn=url=>typeof url==='string'&&url.startsWith("https://developer.mozilla.org/docs/")&&!/[<>"\s]/.test(url)

// Verified sections and overview pages for features without a dedicated BCD link.
const sections={
 "column-breaks":"CSS/Guides/Multicol_layout/Handling_content_breaks_in_multicol_layout",
 "vertical-form-controls":"CSS/Guides/Writing_modes/Vertical_controls",
 "contenteditable-plaintextonly":"HTML/Reference/Global_attributes/contenteditable",
 "media-query-range-syntax":"CSS/Guides/Media_queries/Using",
 "js-modules-service-workers":"API/ServiceWorkerContainer/register#type",
 "notifications-apps":"API/ServiceWorkerRegistration/showNotification",
 "js-modules-workers":"API/Worker/Worker#type",
 "js-modules-shared-workers":"API/SharedWorker/SharedWorker#type",
 "absolute-positioning": "CSS/Reference/Properties/position#absolute",
 "anchor-positioning-animations": "CSS/Guides/Anchor_positioning",
 "anchor-positioning-transforms": "CSS/Guides/Anchor_positioning",
 "background-clip-border-area": "CSS/Reference/Properties/background-clip#border-area",
 "background-clip-text": "CSS/Reference/Properties/background-clip#text",
 "canvas-2d-alpha": "API/HTMLCanvasElement/getContext#alpha",
 "canvas-2d-color-management": "API/HTMLCanvasElement/getContext#colorspace",
 "canvas-2d-desynchronized": "API/HTMLCanvasElement/getContext#desynchronized",
 "canvas-2d-willreadfrequently": "API/HTMLCanvasElement/getContext#willreadfrequently",
 "cap": "CSS/Reference/Values/length#cap",
 "case-insensitive-attributes": "CSS/Reference/Selectors/Attribute_selectors#attr_operator_value_i",
 "case-sensitive-attributes": "CSS/Reference/Selectors/Attribute_selectors#attr_operator_value_s",
 "ch": "CSS/Reference/Values/length#ch",
 "contain-inline-size": "CSS/Reference/Properties/contain#inline-size",
 "contain-layout": "CSS/Reference/Properties/contain#layout",
 "contain-paint": "CSS/Reference/Properties/contain#paint",
 "contain-size": "CSS/Reference/Properties/contain#size",
 "contain-style": "CSS/Reference/Properties/contain#style",
 "container-anchor-position-queries": "CSS/Reference/Properties/container-type#anchored",
 "container-scroll-state-queries": "CSS/Reference/At-rules/@container#scroll-state_container_descriptors",
 "container-style-queries": "CSS/Reference/At-rules/@container#container_style_queries",
 "crisp-edges": "CSS/Reference/Properties/image-rendering#crisp-edges",
 "currentcolor": "CSS/Reference/Values/color_value#currentcolor_keyword",
 "display-animation": "CSS/Reference/Properties/display#animating_display",
 "display-contents": "CSS/Reference/Properties/display#contents",
 "display-flow-root": "CSS/Reference/Properties/display#flow-root",
 "display-ruby": "CSS/Reference/Properties/display#ruby",
 "display-table": "CSS/Reference/Properties/display#table",
 "em-unit": "CSS/Reference/Values/length#em",
 "ex": "CSS/Reference/Values/length#ex",
 "external": "API/Window/external",
 "fixed-positioning": "CSS/Reference/Properties/position#fixed",
 "flexbox-flex-wrap-balance": "CSS/Reference/Properties/flex-wrap#balance",
 "flexbox-gap": "CSS/Reference/Properties/gap",
 "font-family-math": "CSS/Reference/Properties/font-family#math",
 "font-family-system": "CSS/Reference/Properties/font-family#system-ui",
 "gradient-interpolation": "CSS/Reference/Values/gradient",
 "grid-lanes": "CSS/Reference/Properties/display#grid-lanes",
 "http2": "HTTP/Guides/Evolution_of_HTTP#http2_–_a_protocol_for_greater_performance",
 "http3": "HTTP/Guides/Evolution_of_HTTP#http3_-_http_over_quic",
 "ic": "CSS/Reference/Values/length#ic",
 "import-maps-multiple": "HTML/Reference/Elements/script/type/importmap#merging_multiple_import_maps",
 "intersection-observer-v2": "API/Intersection_Observer_API#trackvisibility",
 "justify-self-block": "CSS/Reference/Properties/justify-self",
 "lh": "CSS/Reference/Values/length#lh",
 "link-rel-expect": "HTML/Reference/Attributes/rel#expect",
 "nth-child-of": "CSS/Reference/Selectors/:nth-child#the_of_selector_syntax",
 "overflow-clip": "CSS/Reference/Properties/overflow#clip",
 "overflow-overlay": "CSS/Reference/Properties/overflow#overlay",
 "partitioned-cookies": "HTTP/Reference/Headers/Set-Cookie#partitioned",
 "popover-hint": "HTML/Reference/Global_attributes/popover#hint",
 "q-unit": "CSS/Reference/Values/length#q",
 "rcap": "CSS/Reference/Values/length#rcap",
 "rch": "CSS/Reference/Values/length#rch",
 "relative-color": "CSS/Guides/Colors/Using_relative_colors",
 "relative-positioning": "CSS/Reference/Properties/position#relative",
 "rem": "CSS/Reference/Values/length#rem",
 "rex": "CSS/Reference/Values/length#rex",
 "ric": "CSS/Reference/Values/length#ric",
 "rlh": "CSS/Reference/Values/length#rlh",
 "scroll-into-view-container": "API/Element/scrollIntoView#container",
 "shared-storage-locks": "API/Shared_Storage_API",
 "smooth": "CSS/Reference/Properties/image-rendering#smooth",
 "stable-array-sort": "JavaScript/Reference/Global_Objects/Array/sort#sort_stability",
 "static-positioning": "CSS/Reference/Properties/position#static",
 "sticky-positioning": "CSS/Reference/Properties/position#sticky",
 "stretch": "CSS/Reference/Properties/width#stretch",
 "style-query-range-syntax": "CSS/Guides/Containment/Container_size_and_style_queries#plain_versus_range_syntax_in_style_queries",
 "supports-at-rule": "CSS/Reference/At-rules/@supports#at-rule",
 "supports-named-feature": "CSS/Reference/At-rules/@supports#named-feature",
 "text-decoration-line-blink": "CSS/Reference/Properties/text-decoration-line#blink",
 "text-decoration-skip-ink-all": "CSS/Reference/Properties/text-decoration-skip-ink#all",
 "text-indent-each-line": "CSS/Reference/Properties/text-indent#each-line",
 "text-indent-hanging": "CSS/Reference/Properties/text-indent#hanging",
 "text-wrap-balance": "CSS/Reference/Properties/text-wrap#balance",
 "text-wrap-pretty": "CSS/Reference/Properties/text-wrap#pretty",
 "two-value-display": "CSS/Reference/Properties/display#multi-keyword_values",
 "viewport-units": "CSS/Reference/Values/length#relative_length_units_based_on_viewport",
 "webgl-desynchronized": "API/HTMLCanvasElement/getContext#desynchronized_2",
 "webgl2-desynchronized": "API/HTMLCanvasElement/getContext#desynchronized_2",
 "word-break-auto-phrase": "CSS/Reference/Properties/word-break#auto-phrase",
 "word-break-break-word": "CSS/Reference/Properties/word-break#break-word",
}

function primaryDoc(id,name,urls){
 const names=[id,name].map(normalize).filter(Boolean)
 function rank(url){
  const {pathname,hash}=new URL(url)
  const last=normalize(leaf(url))
  const path=normalize(pathname)
  return Math.max(...names.map(n=>last===n?100:path.endsWith(n)?60:last.length>2&&n.includes(last)?20:0))-(hash?1:0)
 }
 return [...urls].sort((a,b)=>rank(b)-rank(a))[0]||null
}

function parentDoc(id,name,compat,keys){
 if(['wasm-threads','private-network-access','bigint-math','display-state','resizable','focus-without-user-activation','webrtc-diagnostic-logging','filter-function'].includes(id))return null
 const candidates=new Set()
 for(let key of compat){
  while(key.includes('.')){
   key=key.slice(0,key.lastIndexOf('.'))
   const url=keys[key]?.mdn_url
   if(!mdn(url))continue
   if(!['Window','WorkerNavigator','SVGElement','Document','HTMLElement','Navigator','ReportingObserver','WorkerGlobalScope'].includes(leaf(url)))candidates.add(url)
   break
  }
 }
 if(candidates.size===1)return [...candidates][0]
 // Avoid linking an arbitrary property for cross-cutting changes.
 const subject=name.split(/[:=]/)[0].toLowerCase()
 return primaryDoc(id,name,[...candidates].filter(u=>{
  const token=leaf(u).toLowerCase()
  return subject===token||subject.endsWith(' '+token)||subject.startsWith(token+' ')
 }))
}

const aliases={
 'string-trim-leftright':{trimLeft:'trimStart',trimRight:'trimEnd'},
 'input-email-tel-url':{telephone:'tel'},
 'base64encodedecode':{encoding:'btoa',decoding:'atob'},
 'text-encoding':{encoding:'TextEncoder',decoding:'TextDecoder'},
 'audio-video-tracks':{Audio:'AudioTrack',video:'VideoTrack'},
 'text-stroke-fill':{stroke:'-webkit-text-stroke',fill:'-webkit-text-fill-color'},
 'canvas-context-lost':{contextlost:'contextlost_event',contextrestored:'contextrestored_event'},
 'number':{numbers:'Number'},
 'gamepad-vr':{hands:'hand',poses:'pose'},
 'async-iterators':{iterators:'AsyncIterator','for await..of':'for-await...of'},
 'iterators':{Iterators:'Iterator','for...of':'for...of'}
}
const overrides={
 'uint8array-base64-hex':{base64:'JavaScript/Reference/Global_Objects/Uint8Array#uint8array.frombase64',hex:'JavaScript/Reference/Global_Objects/Uint8Array#uint8array.fromhex'},
 'context-fill-stroke':{'context-fill':'SVG/Reference/Attribute/fill#context-fill_example','context-stroke':'SVG/Reference/Attribute/stroke#context-stroke_example'},
 'text-decoration-spelling-grammar':{Spelling:'CSS/Reference/Properties/text-decoration-line#spelling-error',grammar:'CSS/Reference/Properties/text-decoration-line#grammar-error'},
 'input-color-alpha':{alpha:'HTML/Reference/Elements/input/color#alpha',colorspace:'HTML/Reference/Elements/input/color#colorspace'},
 'loading-lazy':{images:'API/HTMLImageElement/loading',iframes:'API/HTMLIFrameElement/loading'},
 'srcset':{srcset:'HTML/Reference/Elements/img#srcset',sizes:'HTML/Reference/Elements/img#sizes'},
 'viewport-unit-variants':{Small:'CSS/Reference/Values/length#small_viewport_units',large:'CSS/Reference/Values/length#large_viewport_units',dynamic:'CSS/Reference/Values/length#dynamic_viewport_units'},
 'anchor-positioning-position-visibility-plurals':{'anchors-valid':'CSS/Reference/Properties/position-visibility#anchor-valid','anchors-visible':'CSS/Reference/Properties/position-visibility#anchor-visible'}
}
function splitTitle(id,name,urls){
 if(!/ and |, | or /.test(name))return
 const parts=[]
 let start=0
 for(const match of name.matchAll(/for await\.\.of|for\.\.\.of|<[\w-]+>|:{0,2}[\w-]+(?:\.\w+)*(?:\(\))?/g)){
  const token=match[0]
  if(['and','or','for','the'].includes(token))continue
  const word=token.replace(/[<>()]/g,'').split('.').pop()
  const names=Object.hasOwn(aliases,id)?aliases[id]:{}
  const target=Object.hasOwn(names,token)?names[token]:Object.hasOwn(names,word)?names[word]:word
  const manual=Object.hasOwn(overrides,id)&&Object.hasOwn(overrides[id],token)&&overrides[id][token]
  const url=manual?base+manual:urls.find(u=>leaf(u).toLowerCase()===target.toLowerCase())
  if(!url)continue
  parts.push([name.slice(start,match.index)], [token,url])
  start=match.index+token.length
 }
 if(parts.length<4||new Set(parts.map(p=>p[1]).filter(Boolean)).size<2)return
 parts.push([name.slice(start)])
 return parts.filter(p=>p[0])
}

// Keep the ReSpec fragment and add a text fallback for unrendered drafts.
const draftHeadings={
 'app-migration':'Web Application Origin Migration',
 'manifest-localization':'_localized',
 'usermedia':'usermedia'
}
export function documentation(id,name,compat,keys){
 const urls=[...new Set(compat.map(k=>keys[k]?.mdn_url).filter(mdn))]
 const display=id==='min-max-width-height'?'min-width, max-width, min-height and max-height':name
 const titleLinks=splitTitle(id,display,urls)
 if(id==='draganddrop')return {mdn:base+'API/HTML_Drag_and_Drop_API'}
 const url=titleLinks?.find(p=>p[1])?.[1]??primaryDoc(id,name,urls)??(sections[id]?base+sections[id]:parentDoc(id,name,compat,keys))
 const heading=Object.hasOwn(draftHeadings,id)?draftHeadings[id]:undefined
 return {mdn:url,titleLinks,draftHeading:!url?heading:undefined}
}
