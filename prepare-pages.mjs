import {createHash} from 'node:crypto'
import {mkdirSync,readFileSync,writeFileSync,copyFileSync} from 'node:fs'
import {dirname,join} from 'node:path'

const output=process.argv[2]||'_site'
function write(file,body){
 const path=join(output,file)
 mkdirSync(dirname(path),{recursive:true})
 writeFileSync(path,body)
}
// Keep the original paths usable by older cached HTML.
function asset(file,body=readFileSync(file)){
 write(file,body)
 return file+'?v='+createHash('sha256').update(body).digest('hex').slice(0,16)
}
function replaceAsset(text,file,url){
 const ref='"'+file+'"'
 if(!text.includes(ref))throw Error('Missing asset reference: '+file)
 return text.replaceAll(ref,'"'+url+'"')
}
const font='PretendardVariable.woff2'
let css=replaceAsset(readFileSync('style.css','utf8'),'./'+font,'./'+asset(font))
for(const state of ['limited','newly','widely'])for(const theme of ['','-dark']){
 const file='baseline/baseline-'+state+'-icon'+theme+'.svg'
 css=replaceAsset(css,'./'+file,'./'+asset(file))
}
const urls={'style.css':asset('style.css',css),'app.js':asset('app.js'),'data.js':asset('data.js')}
for(const file of ['index.html','about/index.html']){
 let html=readFileSync(file,'utf8')
 for(const [name,url] of Object.entries(urls))html=replaceAsset(html,name,url)
 write(file,html)
}
write('compat/index.html',readFileSync('compat/index.html'))
copyFileSync('Pretendard-LICENSE.txt',join(output,'Pretendard-LICENSE.txt'))
