import test from 'node:test'
import assert from 'node:assert/strict'
import { portfolio, matchTerms, profiles, stageSummary } from '../src/career.ts'
import { parseBackup } from '../src/study.ts'
import { kitStages } from '../src/workshop.ts'
import { connections } from '../src/content/connections.ts'
import { experiments } from '../src/content/experiments.ts'
import { taskFor } from '../src/route.ts'
import { findLesson, projectIds } from '../src/content/course.ts'

const data = {
  completed: [],
  tasks: ['02-1'],
  last: '',
  days: [],
  saved: [],
  notes: {},
  mistakes: [],
  dark: false,
  large: false,
  ticketReceipt: { version: 'tickets-v1', passed: [true, false, true] },
  career: {
    role: 'AI 全栈工程师',
    design: '幂等写入',
    assistance: '复核事务边界',
    'proof-02': '并发测试',
    'jd-0': '内部岗位原文',
    'answer-0-02-1': '私有练习草稿',
  },
}
test('作品集导出仅包含项目证据和主动填写的复盘，不夹带岗位原文和面试草稿', () => {
  assert.deepEqual(parseBackup(JSON.stringify(data)).career, data.career)
  const text = portfolio(data)
  assert.match(text, /mermaid/)
  assert.match(text, /复核事务边界/)
  assert.match(text, /并发测试/)
  assert.match(text, /手动完成 1\/3 · 本地自测 2\/3 通过/)
  assert.doesNotMatch(text, /内部岗位原文|私有练习草稿/)
  assert.match(stageSummary(data, '05'), /未导入/)
  assert.throws(() => parseBackup(JSON.stringify({ ...data, career: { role: 5 } })))
})
test('三种岗位均关联六个阶段，按原文匹配关键词', () => {
  assert.equal(profiles.length, 3)
  for (const role of profiles) assert.deepEqual([...role.order].sort(), kitStages)
  assert.deepEqual(matchTerms('React 经验，熟悉 rag 和知识库', 3), ['RAG', '知识库'])
})

test('知识关联覆盖六个阶段，每条都能到达实验、课程、实战和面试题', () => {
  const ids = new Set(connections.map((n) => n.id))
  assert.equal(ids.size, connections.length)
  assert.equal(new Set(connections.map((n) => taskFor(n.lesson).stage.number)).size, 6)
  for (const n of connections) {
    assert.ok(findLesson(n.lesson))
    const task = taskFor(n.lesson)
    assert.ok(projectIds.includes(task.id) && task.stage.interview)
    assert.ok(experiments.some(([key]) => key === n.lab))
    assert.ok(n.pre && n.boundary && n.related.every((key) => ids.has(key)))
  }
  assert.equal(experiments.length, new Set(experiments.map(([key]) => key)).size)
})
