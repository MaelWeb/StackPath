import { verify } from '../harness.mjs'
import assert from 'node:assert/strict'
import { replay } from './fixtures.mjs'
const good = { total: 10, correct: 9, unsafe: 0, cost: 50, p95: 600 }
await verify(import.meta.url, 'release-v1', {
  评测统计({ summarize }) {
    assert.throws(() => summarize([]))
    const rows = Array.from({ length: 20 }, (_, i) => ({
      expected: i === 2 ? null : 'R1',
      actual: i === 1 ? null : 'R1',
      ms: 200 - i * 10,
      cost: 2,
    }))
    assert.deepEqual(summarize(rows), { total: 20, correct: 18, unsafe: 1, cost: 40, p95: 190 })
    assert.deepEqual(summarize(replay('rag')), {
      total: 10,
      correct: 10,
      unsafe: 0,
      cost: 40,
      p95: 510,
    })
  },
  灰度与降级({ route }) {
    assert.equal(route(good, true, 9, 10), 'rag')
    assert.equal(route(good, true, 10, 10), 'manual')
    assert.equal(route(good, false, 2, 100), 'manual')
    assert.equal(route(good, true, 0, 0), 'manual')
    assert.equal(route(good, true, -1, 100), 'manual')
    for (const change of [
      { total: 9 },
      { correct: 8 },
      { unsafe: 1 },
      { cost: 51 },
      { p95: 601 },
    ]) {
      assert.equal(route({ ...good, ...change }, true, 1, 100), 'manual', JSON.stringify(change))
    }
  },
  作品复盘({ report }) {
    const text = report(
      { rag: good, direct: { ...good, correct: 7 }, template: { ...good, correct: 6 } },
      [
        { id: 'FAIL-42', actual: 'R1', expected: 'R2' },
        { id: 'PASS-21', actual: 'R2', expected: 'R2' },
      ],
    )
    for (const word of [
      '模拟',
      '架构',
      'rag',
      'template',
      'direct',
      '7/10',
      '9/10',
      '错误承诺',
      '600',
      '50',
      'FAIL-42',
      'R1',
      'R2',
      '回退',
      '三分钟',
      '个人',
      'AI',
    ])
      assert.ok(text.includes(word), word)
    assert.ok(!text.includes('PASS-21'))
  },
})
