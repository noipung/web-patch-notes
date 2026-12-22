import {readFileSync,writeFileSync,renameSync} from 'node:fs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'

const file=new URL('./translations/ko.json',import.meta.url)
const read=path=>JSON.parse(readFileSync(path,'utf8').replace(/^\uFEFF/,''))
const entries=read(file)
export function korean(id,source){
 const row=entries[id]
 return row?.source===source && row?.ko
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const {features}=read('catalog.json')
 const ids=Object.keys(features).sort()
 const pending=()=>ids.filter(id=>!korean(id,features[id].description))
 const [mode,path]=process.argv.slice(2)
 if(mode==='--apply'){
  const batch=read(path)
  assert.deepEqual(Object.keys(batch).sort(),pending().slice(0,50),'Expected the IDs from --next')
  for(const [id,ko] of Object.entries(batch)){
   assert.ok(typeof ko==='string'&&/[가-힣]/.test(ko)&&ko.trim()===ko&&!/[\r\n]/.test(ko),id)
   entries[id]={source:features[id].description,ko}
  }
  const tmp=new URL('ko.json.collecting',file)
  writeFileSync(tmp,JSON.stringify(entries,null,2)+'\n')
  renameSync(tmp,file)
 }else if(mode&&mode!=='--next')throw Error('Use --next or --apply <file>')
 const todo=pending()
 if(mode==='--next')console.log(JSON.stringify(todo.slice(0,50).map(id=>({id,name:features[id].name,source:features[id].description})),null,2))
 else console.log('전체',ids.length,'완료',ids.length-todo.length,'남음',todo.length)
}
