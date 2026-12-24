'use strict'
const fs = require('node:fs')
const path = require('node:path')
const positive = x => Number.isSafeInteger(x) && x > 0
function plan(rows, current, safe) {
  const seen = new Set(), issues = [], books = []
  let max = 0
  if (!rows.length) issues.push('没有可用的点读包')
  for (const [i,row] of rows.entries()) {
    const {entry,first,last,codes,error,file} = row || {}
    const label = file || `#${i+1}`
    if (error) { issues.push(`${label} ${error}`); continue }
    if (!positive(entry) || entry>65535 || seen.has(entry)) issues.push(`${label} 书号无效或重复`)
    seen.add(entry)
    const n = Array.isArray(codes) ? codes.length : 0
    books.push({file,entry,first,last,count:n})
    if (first!==1 || !positive(last) || last!==n || new Set(codes).size!==n ||
        codes.some(c=>!positive(c) || c>last)) issues.push(`${label} 非连续小码、重复或范围不符`)
    else max = Math.max(max,last)
  }
  if (issues.length) return {books,issues,required:null,decision:'blocked'}
  const decision = !positive(safe) || !positive(current) ? 'unknown_device' :
    current>safe || max>safe ? 'blocked' : max<=current ? 'keep' : 'review_expansion'
  return {books,required:max,current,safe,decision}
}
function readBook(reader,file) {
  if (typeof reader?.inspectBook !== 'function') throw Error('读取模块须导出 inspectBook(file)')
  const {bookId,first,last,points} = reader.inspectBook(path.resolve(file))
  if (!Array.isArray(points)) throw Error('读取结果缺少正文点位数组 points')
  return {file:path.basename(file),entry:bookId,first,last,codes:points.map(p=>p.code)}
}
function run(args) {
  const files = [], rows = []
  let reader, current, safe
  while (args.length) {
    const item = args.shift()
    if (item==='--reader' || item==='--catalog') {
      if (reader) throw Error('只能指定一个读取器或书号清单')
      const source = path.resolve(args.shift())
      reader = item==='--reader' ? require(source) :
        require('./bnl-inspector/index.cjs').catalogReader(JSON.parse(fs.readFileSync(source,'utf8')))
    }
    else if (item==='--current') current = Number(args.shift())
    else if (item==='--safe') safe = Number(args.shift())
    else if (fs.statSync(item).isDirectory()) {
      const matches = fs.readdirSync(item).filter(n=>/\.bnl$/i.test(n)).sort()
      if (!matches.length) throw Error(`目录没有 BNL 文件 ${item}`)
      files.push(...matches.map(n=>path.join(item,n)))
    } else files.push(item)
  }
  for (const file of files) {
    try {
      if (/\.json$/i.test(file)) {
        const data=JSON.parse(fs.readFileSync(file,'utf8'))
        if (!Array.isArray(data) || !data.length) throw Error('需要非空范围清单数组')
        for (const row of data) rows.push(row)
      } else if (/\.bnl$/i.test(file) && reader) rows.push(readBook(reader,file))
      else throw Error('请提供可信的 --catalog 书号清单、--reader 模块或范围 JSON')
    } catch (e) { rows.push({file:path.basename(file),error:e.message}) }
  }
  const result=plan(rows,current,safe)
  console.log(JSON.stringify(result,null,2))
  if (result.decision==='blocked') process.exitCode=2
}
module.exports={plan}
if (require.main===module) {
  try {run(process.argv.slice(2))} catch(e) {console.error(e.message);process.exitCode=2}
}
