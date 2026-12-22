import {gunzipSync} from 'node:zlib'
import {writeFileSync} from 'node:fs'
const errors=[]
async function request(url,mode='json'){
  const r=await fetch(url,{signal:AbortSignal.timeout(30000)})
  if(!r.ok) throw Error(r.status+' '+url)
  return r[mode]()
}
async function probe(url,fn=x=>x,mode='json'){
  try{return fn(await request(url,mode))}
  catch(e){errors.push([url,e.message]);return null}
}
async function data(name,version){
  const buf=gunzipSync(await request('https://registry.npmjs.org/'+name+'/-/'+name.split('/').pop()+'-'+version+'.tgz','arrayBuffer'))
  for(let i=0;i<buf.length-512;){
    const size=parseInt(buf.toString('utf8',i+124,i+135),8)
    i+=512
    if(buf.toString('utf8',i-512,i-412).split('\0')[0]==='package/data.json')
      return JSON.parse(buf.toString('utf8',i,i+size))
    i+=512*Math.ceil(size/512)
  }
  throw Error(name)
}

const name='@mdn/browser-compat-data'
const {time}=await request('https://registry.npmjs.org/'+name)
const versions=new Map()
for(const [v,d] of Object.entries(time).sort((a,b)=>a[1].localeCompare(b[1]))){
 if(!/^\d+\.\d+\.\d+$/.test(v)||d<'2021')continue
 versions.set(d.slice(0,4)+'Q'+Math.ceil(+d.slice(5,7)/3),v)
}
const records={},samples=[]
for(const v of versions.values()){
 try{
  const bcd=await data(name,v)
  function scan(o,path){
   if(o.__compat)for(const b of ['chrome','firefox','safari']){
    for(const s of [o.__compat.support[b]].flat()){
     if(!s?.version_added||(!s.flags?.length&&!s.partial_implementation))continue
     const type=s.flags?.length?'flags':'partial'
     const item={key:path,b,type,start:s.version_added,stop:s.version_removed,flags:s.flags,notes:s.notes,prefix:s.prefix}
     const k=JSON.stringify(item)
     records[k]??={...item,firstSample:v}
     records[k].lastSample=v
    }
   }
   for(const [k,child] of Object.entries(o))if(k!=='__compat'&&child&&typeof child==='object')scan(child,path+'.'+k)
  }
  for(const [k,v] of Object.entries(bcd))if(!['browsers','__meta'].includes(k))scan(v,k)
  samples.push(v)
 }catch(e){errors.push([v,e.message])}
}
writeFileSync('bcd-samples.json',JSON.stringify({samples,errors,records:Object.values(records)})+'\n')
console.log(samples,errors,Object.keys(records).length)
