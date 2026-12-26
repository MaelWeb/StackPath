import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  Clock3,
  Copy,
  ExternalLink,
  Lightbulb,
  NotebookPen,
  RotateCcw,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import type { Lesson } from './content/types'
import { lessons } from './content/course'
import { dayKey, toggleItem, useStudy } from './study'
import { BookmarkButton } from './Home'
import { taskFor } from './route'
import { Lab } from './Labs'
import { LessonVideo } from './LessonVideo'

export function Quiz({ lesson }: { lesson: Lesson }) {
  const { setData } = useStudy()
  const [answer, setAnswer] = useState<number>()
  const { question, options, correct, reason } = lesson.quiz
  const right = answer === correct
  function choose(i: number) {
    setAnswer(i)
    setData((prev) => {
      const mistakes = prev.mistakes.filter((id) => id !== lesson.id)
      if (i !== correct) mistakes.push(lesson.id)
      return { ...prev, mistakes, days: [...new Set([...prev.days, dayKey()])] }
    })
  }
  return (
    <div className="quiz">
      <h3>{question}</h3>
      {options.map((opt, i) => (
        <button
          key={opt}
          onClick={() => choose(i)}
          disabled={answer !== undefined}
          className={
            answer === undefined ? '' : i === correct ? 'right' : answer === i ? 'wrong' : ''
          }
        >
          <b>{String.fromCharCode(65 + i)}</b>
          {opt}
        </button>
      ))}
      {answer !== undefined && (
        <div className="explain" role="status">
          <strong>
            {right ? '答对了！' : '已加入错题，答对后自动移出。'} 正确答案：
            {String.fromCharCode(65 + correct)}
          </strong>
          <p>{reason}</p>
          <Button variant="outline" size="sm" onClick={() => setAnswer(undefined)}>
            <RotateCcw />
            再试一次
          </Button>
        </div>
      )}
    </div>
  )
}

function Example({ lesson }: { lesson: Lesson }) {
  const [label, setLabel] = useState('复制')
  async function copy() {
    setLabel('复制中…')
    try {
      await navigator.clipboard.writeText(lesson.code)
      setLabel('已复制')
    } catch {
      setLabel('请手动复制')
    }
  }
  return (
    <>
      <div className="code-box">
        <div className="spread">
          {lesson.language}
          <Button size="sm" variant="ghost" onClick={copy}>
            <Copy />
            {label}
          </Button>
        </div>
        <pre>
          <code>{lesson.code}</code>
        </pre>
      </div>
      <p>{lesson.explanation}</p>
    </>
  )
}

function LessonNotes({ lesson }: { lesson: Lesson }) {
  const { data, setData, failed } = useStudy()
  return (
    <section className="panel note-editor">
      <label htmlFor="notes">
        <NotebookPen size={17} />
        随堂笔记
      </label>
      <Textarea
        id="notes"
        value={data.notes[lesson.id] ?? ''}
        onChange={(e) => {
          const note = e.target.value
          setData((prev) => ({ ...prev, notes: { ...prev.notes, [lesson.id]: note } }))
        }}
        placeholder="用自己的话解释一下，或者记下还没弄懂的地方…"
        rows={5}
      />
      <small>{failed ? '本地保存失败' : '自动保存至本地浏览器'}</small>
    </section>
  )
}

export function Reader({ lesson }: { lesson: Lesson }) {
  const { data, setData } = useStudy()
  const index = lessons.indexOf(lesson)
  const task = taskFor(lesson.id)
  const stage = task.stage
  const done = data.completed.includes(lesson.id)
  const next = lessons[index + 1]
  useEffect(() => {
    setData((prev) => ({ ...prev, last: lesson.id, days: [...new Set([...prev.days, dayKey()])] }))
  }, [lesson.id, setData])
  function toggleComplete() {
    setData((prev) => ({ ...prev, completed: toggleItem(prev.completed, lesson.id) }))
  }
  return (
    <>
      <div className="breadcrumbs">
        <a href="#/">
          <ArrowLeft size={16} />
          课程目录
        </a>
        <ChevronRight size={16} />
        {stage.title}
      </div>
      <div className="dashboard reading">
        <article className={`panel lesson ${data.large ? 'large' : ''}`}>
          <div className="spread">
            <div className="lesson-tag">
              阶段 {stage.number} · 第 {(index % 6) + 1} 节 <Clock3 size={14} /> {lesson.minutes}{' '}
              分钟
            </div>
            <BookmarkButton id={lesson.id} />
          </div>
          <h1>{lesson.title}</h1>
          <div className="intro">
            <Lightbulb size={21} />
            {lesson.intro}
          </div>
          {lesson.video && <LessonVideo key={lesson.video.youtubeId} video={lesson.video} />}
          {lesson.sections.map((s) => (
            <section key={s.title}>
              <h2>{s.title}</h2>
              <p>{s.body}</p>
            </section>
          ))}
          <Lab id={lesson.id} />
          {['node-2', 'node-5', 'llm-2', 'rag-2', 'ship-3'].includes(lesson.id) && (
            <a className="deep-link" href={`#/labs/${lesson.id}`}>
              进入本课交互实验 <ArrowRight size={16} />
            </a>
          )}
          {lesson.id === 'rag-6' && (
            <a className="deep-link" href="#/labs/rag-6">
              交互实验 · 政策检索与引用 <ArrowRight size={16} />
            </a>
          )}
          <h2>读一段代码</h2>
          <Example lesson={lesson} />
          <h2>动手练习</h2>
          <p>{lesson.task}</p>
          <details>
            <summary>
              查看参考解法
              <ChevronDown size={18} />
            </summary>
            <p>{lesson.solution}</p>
          </details>
          <a className="deep-link" href={task.href}>
            实战任务 {task.step + 1} · {stage.steps[task.step]} <ArrowRight size={16} />
          </a>
          <h2>随堂自测</h2>
          <Quiz lesson={lesson} />
          <a
            className="deep-link"
            href={lesson.resource.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            延伸阅读：{lesson.resource.name} <ExternalLink size={15} />
          </a>
          <div className="spread finish">
            <Button
              size="lg"
              variant={done ? 'outline' : 'default'}
              onClick={toggleComplete}
              aria-pressed={done}
            >
              <Check />
              {done ? '已完成 · 撤销' : '标记完成'}
            </Button>
            <a href={next ? `#/lesson/${next.id}` : task.href}>
              {next ? '下一节' : '前往实战'}
              <ArrowRight size={17} />
            </a>
          </div>
        </article>
        <aside className="overview side-reader">
          <LessonNotes lesson={lesson} />
          <section className="panel chapter">
            <h3>本阶段课程</h3>
            {stage.lessons.map((l, i) => (
              <a
                key={l.id}
                className={l.id === lesson.id ? 'highlight' : ''}
                href={`#/lesson/${l.id}`}
              >
                {data.completed.includes(l.id) ? <CircleCheck size={16} /> : <span>{i + 1}</span>}
                {l.title}
              </a>
            ))}
            <a href={task.href} className="highlight">
              阶段实战：{stage.project}
              <ChevronRight size={14} />
            </a>
          </section>
        </aside>
      </div>
    </>
  )
}
