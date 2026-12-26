// 模拟 AI 给出的实现。先保留原样运行，再写出能复现并发问题的断言。
import assert from 'node:assert/strict'
const tickets = []

async function create(org, message) {
  const found = tickets.find((t) => t.org === org && t.message === message)
  if (found) return found
  await Promise.resolve() // 模拟等待数据写入
  const ticket = { id: tickets.length + 1, org, message }
  tickets.push(ticket)
  return ticket
}

const first = await create('A', 'M41')
assert.equal((await create('A', 'M41')).id, first.id)
console.log('串行重试通过')
// TODO 用 Promise.all 同时提交两次 A / M42，断言两个返回值的 id 相同，且只新增一条。
// 再提交 B / M42，验证不同组织之间不会共用工单。
