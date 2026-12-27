import {createServer} from 'node:http'
import {readFileSync,writeFileSync,renameSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {join} from 'node:path'

const root=fileURLToPath(new URL('../',import.meta.url))
const assets=new Map([
 ['/', ['translations/review.html','text/html; charset=utf-8']],
 ['/font.woff2',['PretendardVariable.woff2','font/woff2']]
])
function fail(status,message){throw Object.assign(new Error(message),{status})}
function build(dir){
 for(const file of ['build.mjs','verify-catalog.mjs'])
  execFileSync(process.execPath,[file],{cwd:dir,stdio:'pipe'})
}
export function reviewServer(dir=root,rebuild=build){
 const file=join(dir,'translations/ko.json')
 const read=p=>JSON.parse(readFileSync(p,'utf8').replace(/^\uFEFF/,''))
 return createServer(async(req,res)=>{
  const host='127.0.0.1:'+req.socket.localPort
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
  function json(status,obj){
   res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'})
   res.end(JSON.stringify(obj))
  }
  try{
   if(req.headers.host!==host||req.headers.origin&&req.headers.origin!=='http://'+host)fail(403,'로컬 주소에서 열어 주세요.')
   if(req.method==='GET'&&assets.has(req.url)){
    const [path,type]=assets.get(req.url)
    res.setHeader('Content-Type',type)
    return res.end(readFileSync(join(root,path)))
   }
   if(req.url!=='/api/review')fail(404,'잘못된 경로입니다.')
   if(req.method==='GET'){
    const {features}=read(join(dir,'catalog.json'))
    const rows=Object.entries(read(file)).flatMap(([id,x])=>
     features[id]?.description===x.source&&x.ko?
      [{id,name:features[id].name,source:x.source,ko:x.ko,pending:x.reviewed===false,translator:x.translator,variant:x.variant}]:[])
    return json(200,rows)
   }
   if(req.method!=='POST'||req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json')fail(403,'잘못된 요청입니다.')
   let body=''
   req.setEncoding('utf8')
   for await(const chunk of req){
    body+=chunk
    if(body.length>4000000)fail(413,'한 번에 저장할 항목을 줄여 주세요.')
   }
   let changes
   try{changes=JSON.parse(body)}catch{fail(400,'저장 형식이 올바르지 않습니다.')}
   if(!Array.isArray(changes)||!changes.length)fail(400,'검수 항목을 선택해 주세요.')
   const entries=read(file),{features}=read(join(dir,'catalog.json'))
   for(const item of changes){
    const {id,source,before,ko}=item??{}
    const row=entries[id]
    if(typeof id!=='string'||row?.reviewed!==false||row.source!==source||features[id]?.description!==source||row.ko!==before)
     fail(409,'파일이 변경됐습니다. 수정한 내용을 복사한 뒤 새로고침해 주세요.')
    if(typeof ko!=='string'||ko.length>10000||!/[\uac00-\ud7a3]/.test(ko)||/[\r\n\u0000-\u001f]|\[\[\d+\]\]/.test(ko))
     fail(400,id+' 번역을 확인해 주세요. 한국어 한 문단으로 작성해 주세요.')
    row.ko=ko.trim()
    row.reviewed=true
   }
   const tmp=file+'.review.collecting'
   writeFileSync(tmp,JSON.stringify(entries,null,2)+'\n')
   renameSync(tmp,file)
   try{rebuild(dir)}catch(e){
    console.error(e.message)
    return json(200,{warning:'번역은 저장했지만 사이트 갱신에 실패했어요. 터미널을 확인해 주세요.'})
   }
   json(200,{saved:changes.length})
  }catch(e){
   if(!e.status)console.error(e)
   json(e.status||500,{error:e.status?e.message:'파일을 확인할 수 없습니다. 터미널을 확인해 주세요.'})
  }
 })
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const port=Number(process.env.REVIEW_PORT||4179)
 reviewServer().listen(port,'127.0.0.1',()=>console.log('번역 검수  http://127.0.0.1:'+port+'   종료 Ctrl+C'))
}
