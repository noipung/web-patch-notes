import {documentation} from './documentation.mjs'
import {createHash} from 'node:crypto'

export function validUrl(url){
 if(typeof url!=='string'||url.length>4096||!/^https:\/\/[^\s<>"\\]+$/.test(url))return false
 try{const u=new URL(url);return !u.username&&!u.password&&!!u.hostname}catch{return false}
}

export function segments(title,links){
 if(!Array.isArray(links)||!links.length||links.length>32)throw Error('링크를 한 개 이상 입력해 주세요.')
 const parts=[]
 let pos=0
 for(const pair of links){
  if(!Array.isArray(pair)||pair.length!==2||!validUrl(pair[1]))throw Error('HTTPS 문서 주소를 입력해 주세요.')
  const [label,url]=pair
  const at=typeof label==='string'&&label.trim()?title.indexOf(label,pos):-1
  if(at<0)throw Error('제목에 있는 문구를 순서대로 입력해 주세요.')
  if(at>pos)parts.push([title.slice(pos,at)])
  parts.push([label,url])
  pos=at+label.length
 }
 if(pos<title.length)parts.push([title.slice(pos)])
 return parts
}

const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
export function inspectLinks(id,name,f,keys,saved){
 const compat=f.compat_features??[]
 const docs=documentation(id,name,compat,keys)
 const spec=f.spec?.find(validUrl)
 const title=docs.titleLinks?.map(([text])=>text).join('')||name
 const target=docs.draftHeading&&spec?.includes('#')?spec+':~:text='+encodeURIComponent(docs.draftHeading):spec
 const auto=docs.titleLinks?.filter(([,url])=>url)??[[title,docs.mdn||target||'']]
 const direct=[...new Set(compat.map(k=>keys[k]?.mdn_url).filter(validUrl))]
 const candidates=[...new Set([...auto.map(p=>p[1]),...direct,spec].filter(validUrl))]
 const reasons=[]
 const norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
 if(!auto[0][1])reasons.push('링크 없음')
 else if(!docs.mdn)reasons.push('명세·제안 대체')
 else if(!docs.titleLinks){
  if(!direct.length&&!docs.mdn.includes('#')&&compat.some(k=>k.split('.').some((_,i)=>keys[k.split('.').slice(0,i).join('.')]?.mdn_url===docs.mdn)))reasons.push('상위 문서')
  if(direct.length>1&&direct.includes(docs.mdn)){
   const leaf=norm(new URL(docs.mdn).pathname.split('/').pop())
   const path=norm(new URL(docs.mdn).pathname)
   if(![norm(id),norm(name)].some(n=>n&&(leaf===n||path.endsWith(n))))reasons.push('대표 문서 불명확')
  }
 }
 if(!docs.titleLinks&&/ and |, | or /.test(name))reasons.push('복합 제목')
 const signature=hash([title,auto,reasons])
 let links=auto
 if(saved){
  if(saved.signature!==signature)reasons.unshift('자동 연결 변경')
  else reasons.length=0
  if(saved.links&&saved.title===title){
   docs.reviewedLinks=segments(title,saved.links)
   links=saved.links
  }
 }
 return {docs,title,auto,links,candidates,reasons,signature,version:hash([signature,saved]),approved:!!saved&&!reasons.length}
}
