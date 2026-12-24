'use strict'
const fs = require('node:fs')
const {createHash} = require('node:crypto')

// Only the fixed layout emitted by the two-channel case-study writer.
// The visible whole-play list supplies the codes. No pointer decoding.
function candidate(b, n) {
  const all = 688 + 4*n
  if (b.readUInt32LE(all) !== n) return
  const actions = all + 4 + 4*n
  const points = [], playAll = []
  let next = 8200
  for (let i=0; i<n; i++) {
    const code = b.readUInt32LE(all+4+i*4)
    if (code !== i+1) return
    const p = actions+8*i
    const left = b.readUInt16LE(p+2), right = b.readUInt16LE(p+6)
    if (b.readUInt16LE(p)!==1 || b.readUInt16LE(p+4)!==1 ||
        left!==right || left<8200 || left>next) return
    if (left===next) next++
    points.push({code, tracks:[[left],[right]]})
    playAll.push(code)
  }
  // Parallel and auxiliary tables precede the eight-byte directory slots.
  const directory = actions+8*n + (4+12*n) + (4+4*n)
  const end = directory+8*next
  const start = Math.ceil((end+4)/512)*512
  if (start + (next-8200+1)*512 > b.length || b.readUInt32LE(end)!==b.length) return
  return {first:playAll[0],last:playAll.at(-1),channels:2,points,playAll,uniqueBodyMedia:next-8200}
}
function inspect(b) {
  if (!Buffer.isBuffer(b) || b.length<66560 || b.length%512 || b.toString('latin1',488,493)!=='Ver03')
    throw Error('版本或文件长度不符')
  const matches = []
  for (let n=1; n<=480; n++) {
    const result = candidate(b,n)
    if (result) matches.push(result)
  }
  if (matches.length!==1) throw Error('双通道布局无法唯一确认，拒绝推断范围')
  return {...matches[0],sha256:createHash('sha256').update(b).digest('hex')}
}
function catalogReader(rows) {
  const entries = new Map()
  if (!Array.isArray(rows) || !rows.length) throw Error('书号清单须为非空数组')
  for (const row of rows) {
    const hash = row.bnlSha256 ?? row.sha256
    if (typeof hash!=='string' || !/^[a-f0-9]{64}$/.test(hash) || entries.has(hash) ||
        !Number.isInteger(row.entry) || row.entry<1 || row.entry>65535) throw Error('书号或文件摘要无效，或摘要重复')
    entries.set(hash,row.entry)
  }
  return {inspectBook(file) {
    const data = inspect(fs.readFileSync(file))
    const bookId = entries.get(data.sha256)
    if (!bookId) throw Error('文件摘要未匹配可信书号清单')
    return {...data,bookId}
  }}
}
module.exports = {inspect,catalogReader}
if (require.main===module) {
  try {
    if (process.argv.length!==3) throw Error('请指定一个 BNL 文件')
    console.log(JSON.stringify(inspect(fs.readFileSync(process.argv[2])),null,2))
  } catch (err) { console.error(err.message); process.exitCode=2 }
}
