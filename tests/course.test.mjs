import assert from 'node:assert/strict'
import test from 'node:test'
import { backend } from '../src/content/backend.ts'
import { model } from '../src/content/model.ts'
import { agent } from '../src/content/agent.ts'

const lessons = [...backend, ...model, ...agent]

function checkVideo(video, id) {
  assert.match(video.youtubeId ?? '', /^[A-Za-z0-9_-]{11}$/, `${id} youtubeId 须为 11 位视频 ID`)
  assert.ok(video.title?.trim(), `${id} 视频缺少标题`)
  if (video.durationSeconds !== undefined) assert.ok(video.durationSeconds > 0, id)
}

test('课节视频使用合法的 YouTube ID 并带有标题', () => {
  for (const lesson of lessons) if (lesson.video) checkVideo(lesson.video, lesson.id)
})

test('视频校验能拦截非法 ID 和空标题', () => {
  checkVideo({ youtubeId: 'aB3_-xYz09Q', title: '事件循环讲解' }, 'ok')
  for (const youtubeId of ['aB3_-xYz09', 'aB3_-xYz09QQ', 'aB3 -xYz09Q', 'aB3_-xYz0?Q', undefined]) {
    assert.throws(() => checkVideo({ youtubeId, title: '事件循环讲解' }, 'id'), String(youtubeId))
  }
  assert.throws(() => checkVideo({ youtubeId: 'aB3_-xYz09Q', title: '  ' }, 'blank'))
  assert.throws(() => checkVideo({ youtubeId: 'aB3_-xYz09Q' }, 'missing'))
})

test('课程路由和本地进度使用固定、不重复的课节编号', () => {
  const expected = ['node', 'db', 'llm', 'rag', 'agent', 'ship'].flatMap((stage) =>
    Array.from({ length: 6 }, (_, i) => `${stage}-${i + 1}`),
  )
  assert.deepEqual(
    lessons.map((lesson) => lesson.id),
    expected,
  )
})

test('每节课都可独立学习、动手和判题', () => {
  for (const lesson of lessons) {
    const { id, quiz, sections, resource } = lesson
    assert.ok(sections.length && lesson.minutes > 0, id)
    assert.ok(
      [
        lesson.title,
        lesson.intro,
        lesson.code,
        lesson.explanation,
        lesson.task,
        lesson.solution,
        quiz.question,
        quiz.reason,
        ...quiz.options,
        ...sections.flatMap((section) => [section.title, section.body]),
      ].every((text) => text.trim().length > 0),
      id,
    )
    assert.equal(quiz.options.length, 3, id)
    assert.equal(new Set(quiz.options).size, 3, id)
    assert.ok(quiz.options[quiz.correct], id)
    assert.equal(new URL(resource.url).protocol, 'https:', id)
  }
})
