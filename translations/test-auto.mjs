import assert from 'node:assert/strict'
import {pending,translate} from './auto.mjs'
import {createPrompt,mask} from './prompt.mjs'

const features={x:{description:'The fetch() method.'},y:{description:'A new method.'},z:{description:'An old method.'}}
const entries={y:{source:'old',ko:'기존'},z:{source:features.z.description,ko:'보존'}}
assert.deepEqual(pending(features,entries),['x','y'])
const prepare=createPrompt(features,entries,['x','y'],{})
async function check(answers,variant,source=features.x.description){
 const calls=[]
 const result=await translate({name:'test',source},prepare,(prompt,mode)=>{
  calls.push(mode)
  if(mode==='C')assert(prompt.includes('[[0]]'))
  return {content:answers[calls.length-1]}
 })
 assert.deepEqual(calls,answers.length===1?['B']:['B','C'])
 assert.equal(result?.variant,variant)
 if(result)assert.equal(result.reviewed,false)
 return result?.ko
}
await check(['fetch() 메서드입니다.'],'B')
assert.equal(await check(['Fetch() 메서드입니다.','[[0]] 메서드입니다.'],'C'),'fetch() 메서드입니다.')
await check(['fetch() 네티ング'],undefined)
await check(['설명입니다.','[[0]] [[0]] 중복입니다.'],undefined)
await check(['설명입니다.','[[1]] 오답입니다.'],undefined)
await check(['설명입니다.','[[0]] 및 [[1]]입니다.'],'C','<dialog> and navigator.locks')
await check(['popovers입니다.','[[0]]입니다.'],'C','popover')
await check([''],undefined,'No code here.')
assert.deepEqual(mask('text-wrap: balance CSS declaration :has() showPopover()').codes,['text-wrap: balance',':has()','showPopover()'])
console.log('Translation checks passed')
