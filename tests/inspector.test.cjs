'use strict'
const assert = require('node:assert/strict')
const {inspect, catalogReader} = require('../tools/bnl-inspector/index.cjs')
const fs = require('node:fs'), path = require('node:path')
const b = Buffer.alloc(66560 + 1536)
b.write('Ver03', 488)
const put = (p,v) => b.writeUInt32LE(v,p)
const all = 700
put(all,3)
for (const [i,id] of [8200,8201,8200].entries()) {
  put(all+4+4*i,i+1)
  for (const p of [716,720]) put(p+8*i,1+id*65536)
}
put(700+12+84+8202*8,b.length)
const s = inspect(b)
assert.deepEqual(s.points.map(x=>x.tracks), [[[8200],[8200]],[[8201],[8201]],[[8200],[8200]]])
assert.deepEqual(s.playAll,[1,2,3])
assert.deepEqual([s.first,s.last,s.channels],[1,3,2])
assert.equal(s.bookId,undefined)
for (const p of [488,700,708,716,722,700+96+8202*8]) {
  const bad=Buffer.from(b)
  bad[p] ^= 1
  assert.throws(()=>inspect(bad))
}
assert.throws(()=>inspect(b.subarray(0,-512)))
const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(),'lab-test-'))
const file = path.join(dir,'999.bnl')
try {
  fs.writeFileSync(file,b)
  const row={entry:42,bnlSha256:s.sha256}
  assert.deepEqual(catalogReader([row]).inspectBook(file),{...s,bookId:42})
  assert.throws(()=>catalogReader([row,row]))
  assert.throws(()=>catalogReader([{entry:42,sha256:'a'.repeat(64)}]).inspectBook(file))
  const scan = path.resolve(__dirname,'../tools/scan.cjs')
  const run = (...args) => JSON.parse(require('node:child_process').execFileSync(process.execPath,[scan,...args,file]))
  const catalog = path.join(dir,'catalog.json'), plugin = path.join(dir,'reader.cjs')
  try {
    fs.writeFileSync(catalog,JSON.stringify([row]))
    fs.writeFileSync(plugin,'exports.inspectBook = () => ({bookId:42,first:1,last:3,points:[{code:1},{code:2},{code:3}]})')
    const report = run('--catalog',catalog)
    assert.deepEqual(report.books,[{file:'999.bnl',entry:42,first:1,last:3,count:3}])
    assert.deepEqual(run('--reader',plugin),report)
  } finally {
    for (const temp of [catalog,plugin]) fs.rmSync(temp,{force:true})
  }
} finally { fs.unlinkSync(file); fs.rmdirSync(dir) }
console.log('Inspector checks passed')
