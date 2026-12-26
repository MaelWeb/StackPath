import { verify } from '../harness.mjs'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { openStore, read, history, proposal, operator } from './store.mjs'
await verify(import.meta.url, 'agent-v1', {
  async 工具边界({ orderTool }) {
    const calls = []
    const order = orderTool(
      async (id) => {
        calls.push(id)
        return id
      },
      1,
      200,
    )
    for (const input of [{ order: 'O-1', refund: true }, { order: 'X' }, null, { order: 12 }]) {
      await assert.rejects(order(input), /参数/)
    }
    assert.equal(await order({ order: 'O-1' }), 'O-1')
    await assert.rejects(order({ order: 'O-2' }), /预算/)
    assert.deepEqual(calls, ['O-1'])
    let signal
    const slow = orderTool(
      (_, s) => {
        signal = s
        return new Promise(() => {})
      },
      1,
      15,
    )
    await assert.rejects(slow({ order: 'O-1' }), /超时/)
    assert.equal(signal.aborted, true)
  },
  审批与版本({ apply }) {
    const db = openStore()
    try {
      const before = read(db)
      const p = proposal(before)
      assert.throws(() => apply(db, operator, p))
      p.confirmed = true
      assert.throws(() => apply(db, { ...operator, canAssign: false }, p))
      assert.throws(() => apply(db, operator, { ...p, version: 0 }))
      assert.throws(() => apply(db, operator, { ...p, target: '未知部门' }))
      assert.deepEqual(read(db), before)
      assert.equal(history(db).length, 0)
      db.exec(
        "CREATE TRIGGER reject_log BEFORE INSERT ON actions BEGIN SELECT RAISE(ABORT,'日志失败'); END",
      )
      assert.throws(() => apply(db, operator, p), /日志失败/)
      assert.deepEqual(read(db), before)
    } finally {
      db.close()
    }
  },
  重试与恢复({ apply }) {
    const dir = mkdtempSync(join(tmpdir(), 'stackpath-agent-'))
    const file = join(dir, 'state.db')
    let db = openStore(file)
    try {
      const p = { ...proposal(read(db)), confirmed: true }
      const saved = apply(db, operator, p)
      assert.equal(read(db).owner, p.target)
      db.close()
      db = openStore(file)
      assert.deepEqual(apply(db, operator, p), saved)
      assert.equal(read(db).version, 2)
      assert.deepEqual(history(db), [saved])
      assert.throws(() => apply(db, operator, { ...p, version: 2 }))
      assert.throws(() => apply(db, { ...operator, id: 'other' }, p))
      assert.throws(() => apply(db, operator, { ...p, operation: 'another' }))
      assert.equal(history(db).length, 1)
    } finally {
      db.close()
      rmSync(dir, { recursive: true, force: true })
    }
  },
})
