import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const load=name=>JSON.parse(readFileSync(name+'.json'))
const {results}=load('snapshot')
const {checks,errors}=load('checks')
const impl=load('implementation')
assert.deepEqual(errors,[])
assert.equal(Object.keys(results).length,5)
assert.match(impl.balanceGrammar[1],/nowrap.*balance/)
for(const [id,x] of Object.entries(results)){
 const c=checks[id]
 assert.equal(x.features.length,1)
 const f=x.features[0]
 assert.equal(c.status.baseline.low_date,f.baseline_low_date)
 assert.equal(c.status.baseline.high_date,f.baseline_high_date)
 assert.ok(c.publications.some(p=>p[1]))
 assert.ok(Number.isFinite(c.status.usage.chrome.daily))
 for(const b of ['chrome','firefox','safari']){
  assert.ok(Number.isFinite(c.status.wpt.stable[b].score))
  assert.ok(x.compat[x.key][b].some(s=>s.date && !s.flags && !s.partial_implementation))
 }
 console.log(id,f.slug,c.publications.length,impl[id]?.length)
}
