// Run only public data collectors. Build separately after inspecting failure logs.
import {spawn} from 'node:child_process'
function run(file,...args){
 return new Promise((resolve,reject)=>{
  const proc=spawn(process.execPath,[file+'.mjs',...args],{stdio:'inherit'})
  proc.on('error',reject)
  proc.on('exit',code=>code?reject(Error(file+' exited '+code)):resolve())
 })
}
await Promise.all([
 run('sample-bcd'),
 run('harvest').then(()=>Promise.all([
  run('editions'),run('chromium').then(()=>Promise.all([run('standards'),run('engine-flags'),run('proposals')])),
  run('platform'),run('platform','--current'),run('match-spec')
 ]))
])
