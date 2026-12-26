import { kitStages, kits } from './workshop'
import { Workshop } from './Workshop'
import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  NotebookPen,
  RotateCcw,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { findLesson, lessons, projectIds, stages } from './content/course'
import { dayKey, toggleItem, useStudy } from './study'
import { BookmarkButton } from './Home'
import { Quiz } from './Reader'

export function Project({ stageId, step }: { stageId: string; step: string }) {
  const focused = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (step === 'kit') {
      const kit = document.querySelector<HTMLElement>('main .kit')
      kit?.focus({ preventScroll: true })
      kit?.scrollIntoView({ block: 'start' })
      return
    }
    focused.current?.focus({ preventScroll: true })
    focused.current?.scrollIntoView({ block: 'center' })
  }, [step])
  const { data, setData } = useStudy()
  const [active] = useState(
    () =>
      stages.find((s) => s.number === stageId)?.index ??
      Math.floor(projectIds.findIndex((id) => !data.tasks.includes(id)) / 3),
  )
  return (
    <div className="narrow project">
      <section className="project-banner panel">
        <img src="./mail.svg" alt="" />
        <span className="eyebrow">
          贯穿实战 · {data.tasks.length} / {projectIds.length} 项完成
        </span>
        <h1>智能邮件工单助手</h1>
        <p>
          从接收邮件到生成有依据的回复，逐步交付一个可演示的 AI
          产品。沿用自己的技术栈，在本地用模拟数据练习，无需连接真实邮箱。
        </p>
      </section>
      <details className="panel milestone">
        <summary>
          <h3>开始前：用已有项目做一次能力自测</h3>
          <ChevronDown />
        </summary>
        <div className="milestone-body">
          <p>
            挑一个自己有权修改的应用，选一个会写入数据的动作。可以查文档，先关掉 AI
            补全，看看自己能走到哪一步。
          </p>
          <ol className="list-decimal pl-5 my-3">
            <li>从一次点击追到最终写入。画出进程、接口和数据库边界，在图上标出实际函数名。</li>
            <li>先写失败用例，再改一条规则：重复提交只能生成一条记录。说清前端防抖为什么不够。</li>
            <li>
              在本地模拟响应延迟、进程重启，用日志还原任务状态。最后再让 AI 评审，自己复验每个建议。
            </li>
          </ol>
          <p>
            第一步卡住，从阶段 01 开始；第二、三步卡住，先补阶段
            02。若都能独立完成，可先做复习题再进入阶段
            03。每次只做一个练习，下一次先不看答案复述原理。
          </p>
        </div>
      </details>
      <Workshop stage={kitStages[active] ?? '01'} />
      <h2>项目里程碑</h2>
      {stages.map((stage) => (
        <details key={stage.number} className="panel milestone" open={stage.index === active}>
          <summary>
            <span className={`stage-icon ${stage.color}`}>
              <stage.icon />
            </span>
            <div>
              <small>
                阶段 {stage.number} · {stage.title} ·{' '}
                {data.tasks.filter((id) => id.startsWith(stage.number + '-')).length}/3
              </small>
              <h3>{stage.project}</h3>
            </div>
            <ChevronDown />
          </summary>
          <div className="milestone-body">
            <p>{stage.goal}</p>
            {stage.index < kitStages.length && (
              <a className="plan-link" href={`#/project/${stage.number}/kit`}>
                查看本阶段工程和验收结果 <ArrowRight size={14} />
              </a>
            )}
            {stage.steps.map((description, i) => {
              const id = `${stage.number}-${i}`
              const kit = kitStages.find((key) => key === stage.number)
              const report = kit && data[kits[kit].field]
              const selected = stage.number === stageId && String(i + 1) === step
              return (
                <div
                  key={id}
                  className={selected ? 'project-task focused-task' : 'project-task'}
                  ref={selected ? focused : null}
                  tabIndex={selected ? -1 : undefined}
                >
                  <label>
                    <input
                      type="checkbox"
                      checked={data.tasks.includes(id)}
                      onChange={() =>
                        setData((prev) => ({
                          ...prev,
                          tasks: toggleItem(prev.tasks, id),
                          days: [...new Set([...prev.days, dayKey()])],
                        }))
                      }
                    />
                    任务 {i + 1} · {description}
                    {report && (report.passed[i] ? '（本地自测通过）' : '（本地自测未通过）')}
                  </label>
                  <div className="plan-links">
                    {stage.stepLessons[i].map((lessonId) => (
                      <a className="plan-link" key={lessonId} href={`#/lesson/${lessonId}`}>
                        {findLesson(lessonId)?.title} <ArrowRight size={14} />
                      </a>
                    ))}
                  </div>
                </div>
              )
            })}
            <div className="explain">
              <b>验收标准</b>
              <p>{stage.proof}</p>
              <b>面试追问</b>
              <p>{stage.interview}</p>
              <a className="plan-link" href={`#/career/interview/${stage.number}`}>
                练习本阶段追问 <ArrowRight size={15} />
              </a>
            </div>
            <a className="deep-link" href={`#/lesson/${stage.lessons[0].id}`}>
              学习本阶段课程
              <ArrowRight size={16} />
            </a>
          </div>
        </details>
      ))}
      <section className="panel guidance">
        <h3>怎样把它讲成一个资深工程师的案例？</h3>
        <a href="#/career" className="plan-link">
          整理并导出作品集 <ArrowRight size={15} />
        </a>
        <p>
          先给出业务约束，再讲取舍和证据。试着在三分钟内演示一次成功处理、一次无依据转人工、一次超时恢复。说明哪些代码由
          AI 协助，哪些判断是你独立做出的。
        </p>
        <p>
          找同城的 AI 产品前端、偏前端全栈与 Agent
          应用职位，对照岗位要求标注「能举证、需练习、缺生产经历」。如果反复遇到相同的面试追问，回到对应里程碑补一个可复现的案例。
        </p>
      </section>
    </div>
  )
}

export function Notes({ saved }: { saved: boolean }) {
  const { data, current } = useStudy()
  const [query, setQuery] = useState('')
  const items = lessons.filter(
    (l) =>
      (saved ? data.saved.includes(l.id) : data.notes[l.id]?.trim()) &&
      `${l.title} ${data.notes[l.id] ?? ''}`.toLowerCase().includes(query.trim().toLowerCase()),
  )
  return (
    <div className="narrow">
      <h1>我的笔记</h1>
      <p className="subtitle">记录思考，随时回到课程继续学习。笔记与收藏仅保存在本地。</p>
      <div className="spread collection-tools">
        <div className="tabs">
          <a href="#/notes" className={!saved ? 'chosen' : ''}>
            随堂笔记
          </a>
          <a href="#/notes/saved" className={saved ? 'chosen' : ''}>
            我的收藏
          </a>
        </div>
        <Input
          placeholder="搜索标题或笔记"
          aria-label="搜索标题或笔记"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      {items.length === 0 && (
        <div className="panel empty">
          <NotebookPen />
          <h3>{query ? '没有匹配的记录' : saved ? '还没有收藏课程' : '还没有笔记'}</h3>
          <p>
            {query
              ? '试试其他关键词。'
              : saved
                ? '点击课程右侧的书签，方便下次查找。'
                : '打开任意课程，在随堂笔记里写下你的理解。'}
          </p>
          <a href={`#/lesson/${current.id}`}>
            去学习 <ArrowRight size={16} />
          </a>
        </div>
      )}
      {items.map((l) => (
        <section key={l.id} className="panel note-detail">
          <div className="spread">
            <a href={`#/lesson/${l.id}`}>
              {l.title}
              <ArrowUpRight size={16} />
            </a>
            <BookmarkButton id={l.id} />
          </div>
          <p>{data.notes[l.id]?.trim() || l.intro}</p>
        </section>
      ))}
    </div>
  )
}

export function Review() {
  const { data } = useStudy()
  const [pool, setPool] = useState('全部课程')
  const [queue, setQueue] = useState(lessons)
  const [position, setPosition] = useState(0)
  const pools: Record<string, typeof lessons> = {
    全部课程: lessons,
    已完成: lessons.filter((l) => data.completed.includes(l.id)),
    错题集: lessons.filter((l) => data.mistakes.includes(l.id)),
    收藏: lessons.filter((l) => data.saved.includes(l.id)),
  }
  function start(name: string) {
    setQueue(pools[name])
    setPool(name)
    setPosition(0)
  }
  const lesson = queue[position]
  return (
    <div className="narrow">
      <h1>复习中心</h1>
      <p className="subtitle">合上笔记，先想清楚理由再选答案。答错的题会自动进入错题集。</p>
      <div className="tabs">
        {Object.entries(pools).map(([name, items]) => (
          <button
            key={name}
            aria-pressed={pool === name}
            className={pool === name ? 'chosen' : ''}
            onClick={() => start(name)}
          >
            {name} · {items.length}
          </button>
        ))}
      </div>
      {lesson ? (
        <section className="panel review">
          <div className="spread">
            <span>
              {position + 1} / {queue.length}
            </span>
            <a href={`#/lesson/${lesson.id}`}>
              {lesson.title} <ChevronRight size={15} />
            </a>
          </div>
          <Quiz key={lesson.id} lesson={lesson} />
          <div className="spread">
            <Button
              variant="outline"
              disabled={position === 0}
              onClick={() => setPosition(position - 1)}
            >
              上一题
            </Button>
            <Button onClick={() => setPosition(position + 1)}>
              {position === queue.length - 1 ? '结束本轮' : '下一题'}
              <ArrowRight />
            </Button>
          </div>
        </section>
      ) : (
        <section className="panel empty">
          <Check />
          <h3>{queue.length ? '本轮复习结束' : `「${pool}」暂无题目`}</h3>
          <p>可以复习全部课程，也可以回到课程目录继续学习。</p>
          <Button onClick={() => start('全部课程')}>
            <RotateCcw />
            复习全部课程
          </Button>
        </section>
      )}
    </div>
  )
}
