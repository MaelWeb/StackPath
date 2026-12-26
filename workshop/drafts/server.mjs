import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'
import inbox from '../inbox.json' with { type: 'json' }
const file = process.argv.includes('--reference') ? 'solution.mjs' : 'starter.mjs'
const { propose } = await import('./' + file)
const tickets = [inbox[1], { ...inbox[0], order: 'O-123' }]

createServer(async (req, res) => {
  const { pathname, searchParams } = new URL(req.url, 'http://localhost')
  res.setHeader('Cache-Control', 'no-store')
  if (pathname === '/' || pathname === '/model.mjs') {
    res.setHeader(
      'Content-Type',
      pathname === '/' ? 'text/html; charset=utf-8' : 'text/javascript; charset=utf-8',
    )
    return res.end(
      readFileSync(new URL(pathname === '/' ? './index.html' : './' + file, import.meta.url)),
    )
  }
  if (pathname === '/tickets') return res.end(JSON.stringify(tickets))
  const ticket = tickets.find((t) => t.id === searchParams.get('id'))
  if (pathname !== '/stream' || !ticket) return res.writeHead(404).end()
  const mode = searchParams.get('mode')
  if (mode === 'error') return res.writeHead(503).end()
  const signal = new AbortController()
  res.on('close', () => signal.abort())
  res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8' })
  res.flushHeaders()
  try {
    const answer = propose(ticket)
    if (mode === 'timeout') await delay(8000, null, { signal: signal.signal })
    for (const text of answer.draft.match(/.{1,3}/gu) ?? []) {
      await delay(200, null, { signal: signal.signal })
      res.write('data: ' + JSON.stringify({ type: 'chunk', text }) + '\n\n')
    }
    res.end('data: {"type":"finish"}\n\n')
  } catch (error) {
    if (!signal.signal.aborted) {
      console.error(error)
      res.end()
    }
  }
}).listen(3033, '127.0.0.1', () => console.log('打开 http://127.0.0.1:3033'))
