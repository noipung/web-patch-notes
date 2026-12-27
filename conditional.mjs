import {createHash} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,writeFileSync,renameSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {join} from 'node:path'

// Only public GET requests are cached. Replay the response body and pagination
// links on a 304 so collectors can parse it against the latest feature IDs.
export function conditional(request,dir,job){
 mkdirSync(dir,{recursive:true})
 let hits=0,bytes=0
 process.once('exit',()=>console.log('  HTTP 304',hits,'· 응답 본문',Math.round(bytes/1024),'KiB (압축 해제 기준)'))
 return async(url,options={})=>{
  if(options.method&&options.method!=='GET'||options.headers)return request(url,options)
  const key=createHash('sha256').update(String(url)).digest('hex')
  const file=join(dir,key)
  const headers={}
  let saved
  if(existsSync(file)){
   try{
    saved=JSON.parse(gunzipSync(readFileSync(file)))
    if(saved.etag)headers['If-None-Match']=saved.etag
    else if(saved.modified)headers['If-Modified-Since']=saved.modified
   }catch{saved=null}
  }
  const response=await request(url,{...options,headers})
  if(saved&&response.status===304){
   hits++
   return new Response(Buffer.from(saved.body,'base64'),{headers:saved.link?{link:saved.link}:{}})
  }
  if(!response.ok)return response
  const body=Buffer.from(await response.arrayBuffer())
  bytes+=body.length
  const etag=response.headers.get('etag'),modified=response.headers.get('last-modified')
  if((etag||modified)&&body.length<=12*1024*1024&&!String(url).endsWith('.tgz')){
   const entry={etag,modified,link:response.headers.get('link'),body:body.toString('base64')}
   const tmp=file+'.'+process.pid+'.'+job+'.tmp'
   writeFileSync(tmp,gzipSync(JSON.stringify(entry),{level:1}))
   renameSync(tmp,file)
  }
  return new Response(body,{headers:response.headers,status:response.status})
 }
}
