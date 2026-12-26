import assert from 'node:assert/strict'
import test from 'node:test'
import { splitText, batchStats, charge } from '../src/labMath.ts'
test('切片重叠保留边界短语，拒绝零步长', () => {
  assert.deepEqual(splitText('一二三四五六七', 4, 1), ['一二三四', '四五六七'])
  assert.throws(() => splitText('abcd', 2, 2))
})
test('上游容量限制吞吐，平均耗时包括排队', () => {
  assert.deepEqual(batchStats(4), { elapsed: 1200, rate: 20, mean: 700 })
  assert.deepEqual(batchStats(12), batchStats(4))
  assert.equal(batchStats(1).rate, 5)
})
test('模型费用同时累计输入与输出', () => assert.equal(charge(2000, 400, 10000, 2, 8), 72))
