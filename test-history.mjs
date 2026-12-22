import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
const root=process.cwd()
fs.mkdirSync('.collection',{recursive:true})
process.env.GIT_AUTHOR_DATE=process.env.GIT_COMMITTER_DATE='2020-01-02T00:00:00Z'
const dir=fs.mkdtempSync(resolve('.collection/history-test-'))
const work=join(dir,'run')
fs.mkdirSync(work)
const catalog=JSON.parse(fs.readFileSync('catalog.json'))
const features=Object.fromEntries(['temporal','has','a'].map(k=>[k,catalog.features[k]]))
const keys={'css.selectors.has':{support:{firefox:{impl_url:'https://bugzil.la/123'},safari:{impl_url:'https://webkit.org/b/456'}}}}
fs.writeFileSync(join(work,'catalog.json'),JSON.stringify({features,keys}))
const git=(cwd,...args)=>execFileSync('git',args,{cwd})
for(const [repo,file,body] of [
 ['whatwg-html','source','<h4 id=the-a-element>'],
 ['w3c-csswg-drafts','selectors-4/Overview.bs','<dfn id="relational">'],
 ['tc39-proposals','README.md','### Stage 3\n| [Temporal][proposal] | A |\n[proposal]: https://github.com/tc39/proposal-temporal'],
 ['mdn-browser-compat-data','css/selectors/has.json',JSON.stringify({css:{selectors:{has:{__compat:{support:{firefox:{version_added:'97',flags:[{name:'test'}]}}}}}}})]
]){
 const path=join(dir,'history-cache',repo)
 fs.mkdirSync(path,{recursive:true})
 git(path,'init','-q')
 fs.mkdirSync(resolve(path,file,'..'),{recursive:true})
 fs.writeFileSync(join(path,file),body)
 git(path,'add','.')
 git(path,'-c','user.name=Fixture','-c','user.email=test@example.invalid','commit','-qm','fixture')
}
fs.writeFileSync(join(work,'mock.mjs'),"globalThis.fetch=async url=>({ok:true,json:async()=>({bugs:[{id:url.includes('mozilla')?123:456,creation_time:'2020-01-01T00:00:00Z'}]})})")
for(const k of ['tc39','w3c','whatwg','bcd','bugs']){
 const job='history-'+k
 execFileSync(process.execPath,['--import','./mock.mjs',join(root,'collect-all.mjs'),'--child',job],{cwd:work,stdio:'inherit',env:{...process.env,WEB_HISTORY_FIXTURE:'1'}})
 const obj=JSON.parse(fs.readFileSync(join(work,job+'.json')))
 assert.equal(obj.errors?.length||0,0)
 if(k==='bugs')assert.equal(obj.entries.safari['456'].date,'2020-01-01')
 else if(k==='tc39')assert.ok(obj.entries['proposal-temporal']['3'])
 else assert.equal(obj.records?.length??Object.keys(obj.entries).length,1)
}
for(const f of fs.readdirSync(root).filter(n=>n.endsWith('.json')))if(!f.startsWith('history-'))fs.copyFileSync(f,join(work,f))
for(const name of ['build','verify-catalog'])execFileSync(process.execPath,[join(root,name+'.mjs')],{cwd:work})
const data=eval(fs.readFileSync(join(work,'data.js'),'utf8')+';snapshot.data')
assert.ok(data.temporal.history.some(r=>r[5]==='TC39'&&r[4]===4))
assert.ok(data.has.history.some(r=>r[5]==='W3C'&&r[4]===0))
assert.ok(data.a.history.some(r=>r[5]==='WHATWG'&&r[4]===3))
assert.equal(data.has.history.filter(r=>r[1].includes('구현 이슈 등록')).length,2)
console.log('OK')
