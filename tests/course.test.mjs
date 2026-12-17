import assert from 'node:assert/strict'
import test from 'node:test'
import { backend } from '../src/content/backend.ts'
import { model } from '../src/content/model.ts'
import { agent } from '../src/content/agent.ts'

const lessons = [...backend, ...model, ...agent]

function checkVideo(video, id) {
  assert.equal(new URL(video.src).protocol, 'https:', `${id} 视频必须使用 https`)
  if (video.poster) assert.equal(new URL(video.poster).protocol, 'https:', `${id} 封面必须使用 https`)
  assert.ok(Array.isArray(video.captions) && video.captions.length > 0, `${id} 视频缺少字幕`)
  for (const caption of video.captions) {
    assert.ok(
      [caption.lang, caption.label, caption.src].every((text) => text?.trim()),
      `${id} 字幕需填写 lang、label、src`,
    )
  }
  if (video.durationSeconds !== undefined) assert.ok(video.durationSeconds > 0, id)
}

test('课节视频使用 https 并附带字幕', () => {
  for (const lesson of lessons) if (lesson.video) checkVideo(lesson.video, lesson.id)
})

test('视频校验能拦截缺字幕和非 https 地址', () => {
  const captions = [{ lang: 'zh-CN', label: '中文', src: '/captions/demo.vtt' }]
  checkVideo({ src: 'https://example.com/demo.mp4', captions }, 'ok')
  assert.throws(() => checkVideo({ src: 'http://example.com/demo.mp4', captions }, 'http'))
  assert.throws(() => checkVideo({ src: 'https://example.com/demo.mp4', captions: [] }, 'empty'))
  assert.throws(() => checkVideo({ src: 'https://example.com/demo.mp4' }, 'missing'))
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
