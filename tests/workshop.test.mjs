import assert from 'node:assert/strict'
import test from 'node:test'
import { unzipSync } from 'fflate'
import { workshopZip } from '../workshop/build.ts'
import { check } from '../workshop/check.mjs'
import * as reference from '../workshop/reference.mjs'
import * as starter from '../workshop/starter.mjs'
import { validReceipt } from '../src/workshop.ts'
import { parseBackup } from '../src/study.ts'
import { retrieve } from '../src/retrieval.ts'

test('工程包包含完整的离线练习文件，不包含本地结果', () => {
  const entries = unzipSync(workshopZip())
  assert.deepEqual(Object.keys(entries).sort(), [
    'README.md',
    'check.mjs',
    'inbox.json',
    'index.html',
    'reference.mjs',
    'review.mjs',
    'server.mjs',
    'starter.mjs',
  ])
})
test('初始工程暴露三个问题，参考实现通过相同验收', async () => {
  assert.deepEqual(
    (await check(starter)).map((c) => c.pass),
    [false, false, false],
  )
  assert.deepEqual(
    (await check(reference)).map((c) => c.pass),
    [true, true, true],
  )
})
test('取消只影响当前批次，迟到的读取不会写回', async () => {
  const pending = Promise.withResolvers()
  const deps = { read: () => pending.promise, log: () => {} }
  const a = reference.start([1, 2], deps)
  const b = reference.start([1, 2], deps)
  assert.notEqual(a.job.id, b.job.id)
  a.cancel()
  pending.resolve()
  await Promise.all([a.done, b.done])
  assert.equal(a.job.count, 0)
  assert.equal(a.job.status, 'cancelled')
  assert.equal(b.job.count, 2)
  assert.equal(b.job.status, 'done')
})
test('模拟读取异常能记录终止原因', async () => {
  const logs = []
  const job = reference.start([1], {
    read: async () => {
      throw new Error('read')
    },
    log: (e) => logs.push(e),
  })
  await job.done
  assert.equal(job.job.status, 'failed')
  assert.equal(logs.at(-1).reason, 'read-error')
})
test('自测与实验记录随备份保留，不伪造手动任务', () => {
  const receipt = { version: 'mail-import-v1', passed: [true, false, true] }
  const progress = {
    receipt,
    experiments: { 'review-reflection': '复验', 'rag-6-prediction': 'R1' },
    completed: [],
    tasks: [],
    last: '',
    days: [],
    saved: [],
    notes: {},
    mistakes: [],
    dark: false,
    large: false,
  }
  const restored = parseBackup(JSON.stringify(progress))
  assert.deepEqual(restored.receipt, receipt)
  assert.deepEqual(restored.experiments, progress.experiments)
  assert.deepEqual(restored.tasks, [])
  for (const bad of [
    null,
    {},
    { ...receipt, passed: [true] },
    { ...receipt, passed: [true, true, 1] },
    { ...receipt, version: 'x' },
    { ...receipt, extra: 'x' },
  ]) {
    assert.equal(validReceipt(bad), false)
    assert.throws(() => parseBackup(JSON.stringify({ ...progress, receipt: bad })))
  }
  assert.throws(() =>
    parseBackup(JSON.stringify({ ...progress, experiments: { 'review-reflection': 5 } })),
  )
})
test('同一封来信能区分旧政策、漏召回、版本错误和回答编造', () => {
  const old = retrieve('2024-06-01', 1, true, false)
  assert.match(old.answer, /已超过期限.*R1/)
  assert.match(retrieve('2025-06-01', 1, true, false).answer, /转人工/)
  assert.match(retrieve('2025-06-01', 2, false, false).feedback, /检索问题/)
  assert.match(retrieve('2025-06-01', 2, true, false).answer, /14 天.*R2/)
  assert.match(retrieve('2025-06-01', 2, true, true).feedback, /生成问题/)
})

test('阶段 02 包含导入器、PostgreSQL 工程与锁文件，不含数据库或个人报告', () => {
  const files = unzipSync(workshopZip('tickets-workshop.zip'))
  assert.deepEqual(Object.keys(files).sort(), [
    'inbox.json',
    'reference.mjs',
    'tickets/README.md',
    'tickets/check.mjs',
    'tickets/database.mjs',
    'tickets/demo.mjs',
    'tickets/package-lock.json',
    'tickets/package.json',
    'tickets/solution.mjs',
    'tickets/starter.mjs',
  ])
  const readJson = (key) => JSON.parse(new TextDecoder().decode(files[key]))
  assert.equal(readJson('inbox.json').length, 6)
  assert.deepEqual(
    readJson('tickets/package-lock.json').packages[''].dependencies,
    readJson('tickets/package.json').dependencies,
  )
})

test('阶段 01 与 02 的自测独立保存，拒绝跨阶段导入和不完整报告', () => {
  const receipt = { version: 'mail-import-v1', passed: [true, false, false] }
  const ticketReceipt = { version: 'tickets-v1', passed: [false, true, true] }
  const backup = {
    receipt,
    ticketReceipt,
    completed: [],
    tasks: ['02-0'],
    last: '',
    days: [],
    saved: [],
    notes: {},
    mistakes: [],
    dark: false,
    large: false,
  }
  const restored = parseBackup(JSON.stringify(backup))
  assert.deepEqual(restored.receipt, receipt)
  assert.deepEqual(restored.ticketReceipt, ticketReceipt)
  assert.deepEqual(restored.tasks, backup.tasks)
  assert.equal(validReceipt(receipt, '02'), false)
  assert.equal(validReceipt(ticketReceipt, '01'), false)
  assert.equal(validReceipt(ticketReceipt, '02'), true)
  for (const bad of [
    receipt,
    null,
    { ...ticketReceipt, passed: [true] },
    { ...ticketReceipt, passed: [true, 0, true] },
  ]) {
    assert.throws(() => parseBackup(JSON.stringify({ ...backup, ticketReceipt: bad })))
  }
})
