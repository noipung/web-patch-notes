import {readFileSync,writeFileSync,existsSync,mkdtempSync,rmSync,readdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'

const {features,versions,keys}=JSON.parse(readFileSync('catalog.json'))
const previous=existsSync('samsung.json')?JSON.parse(readFileSync('samsung.json')):{}
const browser='samsunginternet_android'
async function get(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(90000)})
 if(!r.ok)throw Error(r.status+' '+url)
 return r
}
async function source(dir,name,repo,version,folders){
 const {gitHead}=await (await get('https://registry.npmjs.org/'+name+'/'+version)).json()
 assert.match(gitHead,/^[a-f0-9]{40}$/)
 const archive=join(dir,name.split('/').pop()+'.tgz')
 const root=repo.split('/')[1]+'-'+gitHead
 const response=await get('https://codeload.github.com/'+repo+'/tar.gz/'+gitHead)
 writeFileSync(archive,Buffer.from(await response.arrayBuffer()))
 execFileSync('tar',['-xzf',archive,...folders.map(f=>root+'/'+f)],{cwd:dir})
 return join(dir,root)
}
function index(obj,path,map){
 if(obj.__compat){
  const value=obj.__compat.support?.[browser]
  map.set(path,value==='mirror'?'mirror':value!=null?'explicit':'missing')
 }
 for(const [key,v] of Object.entries(obj))if(key!=='__compat'&&v&&typeof v==='object')index(v,path?path+'.'+key:key,map)
}
async function collect(dir){
 const [wf,bcd]=versions
 for(const v of versions)assert.match(v,/^\d+\.\d+\.\d+$/)
 const folders=[...new Set(Object.keys(keys).map(k=>k.split('.')[0]))]
 const web=await source(dir,'web-features','web-platform-dx/web-features',wf,['features'])
 const raw=await source(dir,'@mdn/browser-compat-data','mdn/browser-compat-data',bcd,folders)
 const indexed=new Map()
 for(const folder of folders){
  for(const file of readdirSync(join(raw,folder),{recursive:true})){
   if(file.endsWith('.json'))index(JSON.parse(readFileSync(join(raw,folder,file))),'',indexed)
  }
 }
 writeFileSync(join(dir,'package.json'),'{"private":true}')
 execFileSync('npm',['install','--ignore-scripts','--no-fund','--no-audit','compute-baseline@0.5.0','yaml@2.9.1','@mdn/browser-compat-data@'+bcd],{cwd:dir,shell:process.platform==='win32',stdio:'inherit'})
 const require=createRequire(join(dir,'package.json'))
 const {computeBaseline,coreBrowserSet}=require('compute-baseline')
 const {Compat}=require('compute-baseline/browser-compat-data')
 const yaml=require('yaml')
 const compat=new Compat()
 assert.equal(compat.version,bcd)
 const items={},releases=compat.data.browsers[browser].releases
 // Isolated collector process. Never change the site's Baseline calculation.
 const original=[...coreBrowserSet]
 coreBrowserSet.splice(0,original.length,'chrome_android',browser)
 try{
  for(const [id,f] of Object.entries(features)){
   assert.match(id,/^[\w-]+$/)
   const src=yaml.parse(readFileSync(join(web,'features',id+'.yml'),'utf8'))
   const override=src.status?.compute_from
   const sets=src.compat_features&&!Array.isArray(src.compat_features)
   const core=sets?src.compat_features.core||[]:override?[override].flat():f.compat_features
   if((src.status&&!override)||!core.length){items[id]={};continue}
   const sources=new Set()
   for(const key of core){
    assert(f.compat_features.includes(key),id)
    const parts=key.split('.')
    for(let i=2;i<=parts.length;i++){
     const k=parts.slice(0,i).join('.')
     if(compat.query(k)?.__compat)sources.add(indexed.get(k))
    }
   }
   if(!sources.size||sources.has('missing')||sources.has(undefined)){items[id]={status:'missing'};continue}
   const source=sources.size>1?'mixed':[...sources][0]
   const result=computeBaseline({compatKeys:core,checkAncestors:true},compat)
   const version=result.support.get(compat.browser(browser))?.text
   const date=releases[version]?.release_date
   if(version&&!version.startsWith('≤'))assert.match(date,/^\d{4}-\d\d-\d\d$/,id)
   items[id]=version?{version,date,source}:{status:'noFullSupport'}
  }
 }finally{coreBrowserSet.splice(0,coreBrowserSet.length,...original)}
 const count=rows=>Object.values(rows).filter(r=>r.date).length
 assert(count(items)>0&&count(items)>=count(previous.items||{})*.95,'삼성 인터넷 수집량 급감')
 console.log('삼성 인터넷 지원일',count(items))
 writeFileSync('samsung.json',JSON.stringify({versions,items},null,2)+'\n')
}
if(!process.argv.includes('--refresh')&&versions.join('/')===previous.versions?.join('/')&&Object.keys(features).every(id=>Object.hasOwn(previous.items,id))){
 console.log('삼성 인터넷 원본 버전 동일 · 기존 기록 사용')
}else{
 const dir=mkdtempSync(join(tmpdir(),'web-patch-samsung-'))
 try{await collect(dir)}finally{rmSync(dir,{recursive:true,force:true})}
}
