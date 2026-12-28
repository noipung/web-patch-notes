// Offline regression tests. Each collector runs against files in an isolated fixture.
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {gzipSync} from 'node:zlib'
import {conditional} from './conditional.mjs'

const root=process.cwd(),dir=mkdtempSync(join(tmpdir(),'web-patch-test-'))
const save=(file,value)=>writeFileSync(file+'.json',JSON.stringify(value))
const read=file=>JSON.parse(readFileSync(file+'.json'))
let seq=0
const run=async(file,mode='daily')=>{
 process.argv=['node',file,'--'+mode]
 await import('./'+file+'.mjs?run='+ ++seq)
}
function archive(data){
 const payload=Buffer.from(JSON.stringify(data)),header=Buffer.alloc(512)
 header.write('package/data.json')
 header.write(payload.length.toString(8).padStart(11,'0'),124)
 return gzipSync(Buffer.concat([header,payload]))
}
try{
 process.chdir(dir)
 const features={demo:{name:'A',spec:['https://www.w3.org/TR/demo/'],support:{}}}
 const catalog={time:'2025-01-01T00:00:00Z',groups:{},versions:['1','2'],features,keys:{demo:{}},releases:{}}
 save('catalog',catalog)
 let version='1'
 const requests=[]
 globalThis.fetch=async url=>{
  requests.push(url)
  if(url.endsWith('/latest'))return Response.json({version:url.includes('web-features')?version:'2'})
  if(url.endsWith('/web-features-3.tgz'))return new Response(archive({groups:{css:{name:'CSS'}},features:{demo:{kind:'feature',name:'B',spec:features.demo.spec}}}))
  throw Error('unexpected request '+url)
 }
 const samsung={versions:['1.0.0','2.0.0'],items:{demo:{version:'9.0',source:'mirror'}}}
 save('catalog',{...catalog,versions:samsung.versions})
 save('samsung',samsung)
 await run('samsung')
 assert.equal(requests.length,0)
 for(const versions of [['1.0.1','2.0.0'],['1.0.0','2.0.1']]){
  save('catalog',{...catalog,versions})
  await assert.rejects(run('samsung'),/unexpected request/)
  assert.deepEqual(read('samsung'),samsung)
 }
 requests.length=0
 save('catalog',catalog)
 await run('harvest')
 assert.deepEqual(read('catalog'),catalog)
 assert.equal(requests.length,2)
 version='3'
 await run('harvest')
 assert.equal(read('catalog').features.demo.name,'B')
 assert.deepEqual(read('catalog').keys,catalog.keys)
 assert.equal(read('catalog').groups.css.name,'CSS')
 const snapshot=read('catalog')
 await run('harvest')
 assert.deepEqual(read('catalog'),snapshot)
 assert.equal(requests.filter(x=>x.endsWith('.tgz')).length,1)
 version='4'
 await assert.rejects(run('harvest'),/unexpected request/)
 assert.deepEqual(read('catalog'),snapshot)
 globalThis.fetch=async url=>{
  if(url.startsWith('https://api.webstatus.dev'))return Response.json({data:[{feature_id:'demo'}]})
  if(url.startsWith('https://www.w3.org/'))return new Response('<a href="/TR/2025/WD-demo-20250101/">')
  throw Error(url)
 }
 await run('harvest','weekly')
 assert.ok(read('metrics').demo)
 assert.equal(read('publications').demo.length,1)
 assert.deepEqual(read('catalog'),snapshot)
 // Daily ChromeStatus reads through the previous high-water day and retains older matches.
 const rows=[{id:2,feature:'demo',created:'2025-03-10'},{id:1,feature:'demo',created:'2024-01-01'}]
 save('chromium',{matches:rows,errors:[]})
 const item=(id,when)=>({id,web_feature:'demo',created:{when}})
 let pages=0
 globalThis.fetch=async()=>Response.json({total_count:5,features:[
  [item(3,'2025-03-11'),item(2,'2025-03-10')],[item(4,'2025-03-09')],[]][pages++]})
 await run('chromium')
 assert.equal(pages,2)
 assert.deepEqual(read('chromium').matches.map(x=>x.id).sort(),[1,2,3,4])
 globalThis.fetch=async()=>{throw Error('network error')}
 await assert.rejects(run('chromium'),/fetch failed/)
 assert.equal(read('chromium').matches.length,4)
 let count=0
 const get=conditional(async (url,{headers})=>{
  if(++count===1)return new Response('first',{headers:{etag:'"v1"',link:'next'}})
  assert.equal(headers['If-None-Match'],'"v1"')
  if(count===2)return new Response(null,{status:304})
  return new Response('changed',{headers:{etag:'"v2"'}})
 },'cache','test')
 assert.equal(await (await get('demo')).text(),'first')
 const same=await get('demo')
 assert.equal(same.headers.get('link'),'next')
 assert.equal(await same.text(),'first')
 assert.equal(await (await get('demo')).text(),'changed')
 console.log('Periodic collection tests OK')
}finally{
 process.chdir(root)
 rmSync(dir,{recursive:true,force:true})
}
