import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { openStore, read, proposal, operator, history } from './store.mjs'
const reference = process.argv.includes('--reference')
const { orderTool, apply } = await import(reference ? './solution.mjs' : './starter.mjs')
const db = openStore(reference ? 'reference.sqlite' : 'exercise.sqlite')
const page = readFileSync(new URL('./index.html', import.meta.url))
let canAssign = true
let pending
const log = []
function trace(message) {
  log.unshift(message)
  log.length = Math.min(12, log.length)
}

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1')
  if (req.method === 'GET' && url.pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    return res.end(page)
  }
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST' || req.headers['content-type'] !== 'application/json')
    return res.writeHead(400).end()
  const action = url.pathname
  try {
    if (action === '/plan') {
      const query = orderTool(async (order) => ({ order, state: '已签收' }))
      trace('只读查询 ' + JSON.stringify(await query({ order: 'O-123' })))
      pending = proposal(read(db))
      trace('待确认 ' + pending.operation)
    } else if (action === '/permission') {
      canAssign = !canAssign
      trace(canAssign ? '已恢复权限' : '已撤销权限')
    } else if (action === '/change') {
      db.exec("UPDATE tickets SET version=version+1 WHERE id='T42'")
      trace('模拟其他人修改，版本已更新')
    } else if (action === '/execute') {
      if (!pending || url.searchParams.get('id') !== pending.operation)
        throw new Error('请重新查询并核对操作编号')
      const result = apply(
        db,
        { ...operator, canAssign },
        { ...pending, confirmed: url.searchParams.get('confirmed') === 'yes' },
      )
      trace('返回操作 ' + result.operation)
      if (url.searchParams.get('lost') === 'yes') {
        res.destroy()
        return
      }
    }
  } catch (error) {
    trace('未执行 · ' + error.message)
  }
  res.end(JSON.stringify({ ticket: read(db), pending, canAssign, log, actions: history(db) }))
}).listen(3035, '127.0.0.1', () => console.log('打开 http://127.0.0.1:3035'))
