import assert from 'node:assert/strict'
import { verify } from '../harness.mjs'
const initial = { ticket: 'M42', request: 0, text: '人工草稿', preview: '', status: '待处理' }
const event = (type, more = {}) => ({ ticket: 'M42', request: 1, type, ...more })
const start = event('start')
await verify(import.meta.url, 'drafts-v1', {
  结构化追问({ propose }) {
    for (const order of [null, '', 123, '无']) {
      const reply = propose({ subject: '收到耳机后能退吗？', order })
      assert.equal(reply.intent, '退货咨询')
      assert.equal(reply.order, null)
      assert.deepEqual(reply.missing, ['订单号'])
      assert.match(reply.draft, /订单号/)
      assert.doesNotMatch(reply.draft, /O-\d+/)
    }
    const reply = propose({ subject: '订单发货了吗', order: 'O-123' })
    assert.equal(reply.order, 'O-123')
    assert.equal(reply.intent, '订单咨询')
    assert.deepEqual(reply.missing, [])
    assert.match(reply.draft, /O-123/)
  },
  流式状态({ reduce }) {
    const running = reduce({ ...initial }, start)
    assert.equal(running.status, '生成中')
    const partial = reduce(running, event('chunk', { text: '你好' }))
    assert.equal(partial.preview, '你好')
    assert.equal(partial.text, initial.text)
    for (const [type, status] of [
      ['cancel', '已取消'],
      ['timeout', '已超时'],
      ['error', '模型不可用'],
    ]) {
      const stopped = reduce({ ...partial }, event(type))
      assert.equal(stopped.status, status)
      assert.equal(stopped.preview, '')
      assert.equal(stopped.text, initial.text)
      assert.equal(reduce(stopped, event('edit', { text: '继续人工回复' })).text, '继续人工回复')
    }
    const complete = reduce(reduce(partial, event('chunk', { text: '！' })), event('finish'))
    assert.equal(complete.status, '已完成')
    assert.equal(complete.text, initial.text)
    assert.equal(reduce(complete, event('accept')).text, '你好！')
  },
  迟到保护({ reduce }) {
    const running = reduce({ ...initial }, start)
    const chunk = event('chunk', { text: '旧结果' })
    const edited = reduce(running, event('edit', { text: '已手改' }))
    assert.equal(edited.status, '人工修改')
    assert.equal(edited.text, '已手改')
    const newer = reduce(running, event('start', { request: 2 }))
    assert.equal(newer.request, 2)
    for (const state of [
      edited,
      newer,
      reduce(running, event('cancel')),
      reduce(running, event('timeout')),
      { ...running, ticket: 'M41' },
    ]) {
      for (const late of [chunk, event('finish'), event('error')]) {
        assert.deepEqual(reduce({ ...state }, late), state, '旧事件不应修改状态')
      }
    }
    assert.equal(reduce(newer, { ...chunk, text: '新结果', request: 2 }).preview, '新结果')
  },
})
