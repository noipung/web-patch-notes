import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import {existsSync} from 'node:fs'
import {join} from 'node:path'
export async function readSnapshots({dir,rev},glob,visit,cutoff){
 const log=execFileSync('git',['--git-dir='+(existsSync(join(dir,'.git'))?join(dir,'.git'):dir),'log','--first-parent','--reverse','--raw','--no-renames','--no-abbrev','--format=@%H %ct',rev,'--',...glob],{encoding:'utf8',maxBuffer:128*1024*1024})
 let sha,date
 const files=[]
 for(const line of log.split('\n')){
  if(line.startsWith('@')){const [h,t]=line.slice(1).split(' ');sha=h;date=new Date(Number(t)*1000).toISOString().slice(0,10)}
  const m=line.match(/^:\d+ \d+ \w+ (\w+) [AM]\t(.+)$/)
  if(m)files.push({oid:m[1],path:m[2],date,sha})
 }
 if(!files.length)throw Error(dir+' 변경 파일 없음')
 const p=spawn('git',['--git-dir='+(existsSync(join(dir,'.git'))?join(dir,'.git'):dir),'cat-file','--batch'],{cwd:dir,stdio:['pipe','pipe','inherit']})
 const exit=once(p,'close')
 p.stdin.end(files.map(f=>f.oid+'\n').join(''))
 let buf=Buffer.alloc(0),i=0
 for await(const chunk of p.stdout){
  buf=Buffer.concat([buf,chunk])
  while(buf.length){
   const end=buf.indexOf(10)
   if(end<0)break
   const [hash,type,size]=buf.toString('ascii',0,end).split(' ')
   if(hash!==files[i]?.oid||type!=='blob'||!Number.isSafeInteger(+size))throw Error('Git 파일 읽기 오류')
   const stop=end+1+Number(size)
   if(buf.length<stop+1)break
   if(files[i].date<=cutoff)visit(files[i],buf.toString('utf8',end+1,stop))
   i++
   buf=buf.subarray(stop+1)
   if(i%5000===0)console.log('  '+i+' / '+files.length)
  }
 }
 if((await exit)[0]||i!==files.length)throw Error('Git 기록 읽기 중단')
 return {rev,files:i}
}
