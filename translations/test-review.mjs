import {reviewServer} from './review.mjs'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,readFileSync,mkdirSync,unlinkSync,rmdirSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {once} from 'node:events'

const dir=mkdtempSync(join(tmpdir(),'review-'))
mkdirSync(join(dir,'translations'))
const file=join(dir,'translations/ko.json'),catalog=join(dir,'catalog.json')
const entry={source:'HTML',ko:'테스트',reviewed:false,variant:'B'}
writeFileSync(file,JSON.stringify({a:entry,b:entry,c:{...entry,reviewed:true}}))
writeFileSync(catalog,JSON.stringify({features:{a:{description:'HTML'},b:{description:'changed'},c:{description:'HTML'}}}))
let builds=0
const server=reviewServer(dir,()=>builds++).listen(0,'127.0.0.1')
await once(server,'listening')
const origin='http://127.0.0.1:'+server.address().port
const api=origin+'/api/review'
const send=(body,site=origin)=>fetch(api,{method:'POST',headers:{origin:site,'content-type':'application/json'},body:JSON.stringify(body)}).then(r=>r.status)
const change={id:'a',source:'HTML',before:'테스트',ko:'검수 완료'}
try{
 assert.equal((await fetch(origin+'/translations/ko.json')).status,404)
 assert.equal((await (await fetch(api)).json()).length,2)
 assert.equal(await send([change],'https://example.com'),403)
 assert.equal(await send([{...change,ko:' '}]),400)
 for(const id of ['b','c'])assert.equal(await send([change,{...change,id}]),409)
 assert.equal(await send([{...change,before:'바뀜'}]),409)
 assert.equal(builds,0)
 assert.equal(await send([change]),200)
 assert.equal(await send([change]),409)
 assert.equal(builds,1)
 const rows=JSON.parse(readFileSync(file))
 assert.deepEqual(rows.a,{...entry,ko:change.ko,reviewed:true})
 assert.deepEqual(rows.b,entry)
 console.log('Review tests OK')
}finally{
 server.close()
 unlinkSync(file);unlinkSync(catalog);rmdirSync(join(dir,'translations'));rmdirSync(dir)
}
