import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'

const { start, validate } = await import(
  process.argv.includes('--reference') ? './reference.mjs' : './starter.mjs'
)
const page = readFileSync(new URL('./index.html', import.meta.url))
const samples = readFileSync(new URL('./inbox.json', import.meta.url))
const tasks = new Map()
let stopping = false

const server = createServer(async (req, res) => {
  function reply(status, value) {
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    })
    res.end(JSON.stringify(value))
  }
  if (req.method === 'GET' && req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    return res.end(page)
  }
  if (req.method === 'GET' && req.url === '/inbox.json') return reply(200, JSON.parse(samples))
  if (req.method === 'POST' && req.url === '/imports') {
    if (!req.headers['content-type']?.startsWith('application/json'))
      return reply(415, { error: '请提交 JSON' })
    let mails
    try {
      let size = 0
      const chunks = []
      for await (const chunk of req) {
        size += chunk.length
        if (size > 100000) return reply(413, { error: '请求超过 100 KB' })
        chunks.push(chunk)
      }
      mails = JSON.parse(Buffer.concat(chunks).toString())
    } catch {
      return reply(400, { error: '无法解析 JSON' })
    }
    if (stopping) return reply(503, { error: '正在退出' })
    const error = validate(mails)
    if (error) return reply(400, { error })
    const task = start(mails, {
      read: (_, signal) => delay(600, undefined, { signal }),
      log: (event) => console.log(JSON.stringify(event)),
    })
    tasks.set(task.job.id, task)
    return reply(202, task.job)
  }
  const id = req.url.match(/^\/imports\/([a-f0-9-]+)$/)?.[1]
  const task = tasks.get(id)
  if (task && req.method === 'GET') return reply(200, task.job)
  if (task && req.method === 'DELETE') {
    task.cancel('user')
    await task.done
    return reply(200, task.job)
  }
  reply(404, { error: '未找到该任务或接口' })
})
server.listen(3030, '127.0.0.1', () => console.log('打开 http://127.0.0.1:3030'))
function shutdown() {
  stopping = true
  server.close()
  for (const task of tasks.values()) task.cancel('shutdown')
}
process.once('SIGINT', shutdown)
process.once('SIGTERM', shutdown)
