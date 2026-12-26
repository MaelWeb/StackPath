import assert from 'node:assert/strict'
import { verify } from '../harness.mjs'
import { policies, questions } from './data.mjs'
await verify(import.meta.url, 'policy-v1', {
  版本边界({ active }) {
    for (const date of ['2024-02-30', '2026-01-01', null, '2024-1-1'])
      assert.deepEqual(active(policies, date), [])
    for (const date of ['2024-01-01', '2024-12-31', '2025-01-01']) {
      const rules = active(policies, date)
      assert.equal(rules.length, 5)
      assert.ok(rules.every((rule) => rule.version === Number(date.slice(0, 4))))
    }
  },
  检索评测({ search }) {
    for (const { query, date, expected } of questions) {
      const exact = search(policies, date, query, 'keyword')
      const hits = search(policies, date, query, 'hybrid')
      assert.equal(
        exact.length,
        query.includes(policies.find((p) => p.id === expected).keyword) ? 1 : 0,
        query,
      )
      assert.equal(hits[0]?.id, expected, query)
      assert.ok(hits.length <= 3 && hits.every((hit) => hit.score > 0))
    }
    assert.deepEqual(search(policies, '2025-05-01', '直接退款给我'), [])
    const many = search(policies, '2024-10-01', '发票保修换货和邮费')
    assert.equal(many.length, 3)
    assert.ok(many.every((hit, i) => !i || hit.score <= many[i - 1].score))
  },
  引用与拒答({ answer, grounded }) {
    const rule = policies[1]
    const reply = answer([rule])
    assert.deepEqual(reply, {
      status: 'draft',
      text: rule.text,
      citation: { id: 'R2', version: 2025 },
    })
    assert.ok(grounded(reply, [rule]))
    assert.ok(!grounded({ ...reply, text: '随时退货' }, [rule]))
    assert.ok(!grounded(reply, [policies[0]]))
    for (const hits of [[], [rule, { ...rule, id: 'R3', text: '不允许退货' }]]) {
      assert.equal(answer(hits).status, 'manual')
      assert.equal(answer(hits).citation, null)
      assert.ok(!grounded(reply, hits))
    }
  },
})
