const assert = require('node:assert/strict')
const {plan} = require('../tools/scan.cjs')
const book = (entry, n) => ({entry, first:1, last:n, codes:Array.from({length:n},(_,i)=>i+1)})
assert.equal(plan([book(1,9),book(2,137)]).required,137)
assert.equal(plan([book(1,9)],12,20).decision,'keep')
assert.equal(plan([book(1,9)],5,20).decision,'review_expansion')
assert.equal(plan([book(1,9)],5,8).decision,'blocked')
assert.equal(plan([book(1,9)]).decision,'unknown_device')
for(const set of [[],[book(1,2),book(1,3)],[book(0,2)],[book(1,0)],
 [{...book(1,3),codes:[1,3]}],[{...book(1,3),codes:[1,1,3]}],
 [{entry:2,first:8,last:9,codes:[8,9]}],[{...book(1,3),last:4}]]) {
 assert.equal(plan(set).required,null)
}
console.log('Range checks passed')
