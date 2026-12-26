import assert from 'node:assert/strict'
import test from 'node:test'
import { lessons, projectIds, stages } from '../src/content/course.ts'
import { result, scenarios, taskFor, today } from '../src/route.ts'
import { parseBackup } from '../src/study.ts'

const empty = {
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
const answers = scenarios.map((s) => s.correct)
const assessment = { role: 2, experience: 2, answers }
const unknown = answers.map(() => -1)
const parse = (value) => parseBackup(JSON.stringify(value))

test('所有课节都能定位到唯一任务，18 项任务都能返回本阶段课节', () => {
  for (const stage of stages) {
    assert.equal(stage.stepLessons.length, stage.steps.length)
    assert.deepEqual(stage.stepLessons.flat().sort(), stage.lessons.map((l) => l.id).sort())
    stage.stepLessons.forEach((ids, i) => {
      assert.ok(ids.length)
      for (const id of ids) {
        const task = taskFor(id)
        assert.equal(task.href, `#/project/${stage.number}/${i + 1}`)
        assert.ok(projectIds.includes(task.id))
      }
    })
  }
})

test('可跳过诊断，按原有课程进度继续，全部学完后提示未完成实战', () => {
  assert.equal(today(empty, 'rag-2').lesson.id, 'rag-2')
  const completed = lessons.map((l) => l.id)
  const progress = { ...empty, completed, tasks: projectIds.slice(1) }
  assert.equal(today(progress, 'node-1').id, projectIds[0])
  assert.equal(today({ ...progress, tasks: projectIds, assessment }, 'node-1'), undefined)
})

test('七个场景都能优先补错，再做对应实战，完成两项才继续', () => {
  assert.equal(scenarios.length, 7)
  assert.equal(result(-1, 0), '待验证')
  scenarios.forEach((s, i) => {
    assert.ok(s.options[s.correct])
    const wrong = unknown.with(i, (s.correct + 1) % s.options.length)
    const data = { ...empty, assessment: { ...assessment, answers: wrong } }
    const next = today(data, 'node-1')
    assert.equal(next.lesson.id, s.lesson)
    assert.ok(next.reason.includes(s.reason))
    const read = { ...data, completed: [s.lesson] }
    assert.equal(today(read, 'node-1').practice, true)
    assert.notEqual(today({ ...read, tasks: [next.id] }, 'node-1').lesson.id, s.lesson)
  })
})

test('经验、岗位和手动优先阶段影响推荐，优先阶段完成后自动接续', () => {
  const plan = (options, progress = {}) =>
    today(
      {
        ...empty,
        ...progress,
        assessment: { ...assessment, answers: unknown, ...options },
      },
      'node-1',
    )
  assert.equal(plan({ experience: 0 }).lesson.id, 'node-1')
  assert.equal(plan({ experience: 1 }).lesson.id, 'db-4')
  assert.equal(plan({ role: 1 }).lesson.id, 'llm-5')
  assert.equal(plan({ role: 2 }).lesson.id, 'agent-4')
  assert.equal(plan({ answers }).stage.number, '05')
  assert.equal(plan({ start: '04' }).lesson.id, 'rag-1')
  assert.equal(
    plan(
      { start: '04' },
      {
        completed: stages[3].lessons.map((l) => l.id),
        tasks: projectIds.filter((id) => id.startsWith('04-')),
      },
    ).lesson.id,
    'agent-4',
  )
})

test('旧备份和含诊断的备份都能导入，拒绝无效答案、岗位与阶段', () => {
  assert.equal(parse(empty).assessment, undefined)
  const data = { ...empty, assessment: { ...assessment, start: '06', answers: unknown } }
  assert.deepEqual(parse(data), data)
  for (const invalid of [
    { start: '00' },
    { role: 3 },
    { experience: -1 },
    { answers: [] },
    { answers: answers.with(0, 3) },
    { answers: answers.with(1, null) },
  ]) {
    assert.throws(() => parse({ ...empty, assessment: { ...assessment, ...invalid } }), /备份格式/)
  }
})
