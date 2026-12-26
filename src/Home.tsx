import { useState } from 'react'
import {
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  Circle,
  CircleCheck,
  Clock3,
  Flame,
  Layers,
  Play,
  Route,
} from 'lucide-react'
import { Today } from './Assessment'
import { Button } from '@/components/ui/button'
import { estimatedMinutes, lessons, stages } from './content/course'
import { dayKey, toggleItem, useStudy } from './study'

export function BookmarkButton({ id }: { id: string }) {
  const { data, setData } = useStudy()
  const saved = data.saved.includes(id)
  const label = saved ? '取消收藏' : '收藏课程'
  return (
    <Button
      size="icon"
      variant="ghost"
      className={`bookmark ${saved ? 'marked' : ''}`}
      title={label}
      aria-label={label}
      aria-pressed={saved}
      onClick={() => setData((prev) => ({ ...prev, saved: toggleItem(prev.saved, id) }))}
    >
      <Bookmark fill={saved ? 'currentColor' : 'none'} />
    </Button>
  )
}

function Overview() {
  const { data } = useStudy()
  const percent = Math.round((data.completed.length / lessons.length) * 100)
  const [week] = useState(() => {
    const today = new Date()
    return Array.from('一二三四五六日', (name, i) => {
      const date = new Date(today)
      date.setDate(today.getDate() - ((today.getDay() + 6) % 7) + i)
      return { name, id: dayKey(date), today: dayKey(date) === dayKey(today) }
    })
  })
  return (
    <section className="panel progress-panel">
      <div className="spread">
        <h2>学习进度</h2>
        <span className="streak" title="有学习记录的天数">
          <Flame size={17} />
          累计 {data.days.length} 天
        </span>
      </div>
      <div className="progress-summary">
        <div className="donut">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="44" fill="none" stroke="var(--track)" strokeWidth="9" />
            <circle
              cx="50"
              cy="50"
              r="44"
              fill="none"
              stroke="var(--brand)"
              strokeWidth="9"
              pathLength="100"
              strokeDasharray={`${percent} 100`}
              strokeLinecap="round"
              transform="rotate(-90 50 50)"
            />
          </svg>
          <div>
            <b>
              {percent}
              <small>%</small>
            </b>
            <span>总进度</span>
          </div>
        </div>
        <dl>
          <div>
            <dt>已完成课程</dt>
            <dd>
              <strong>{data.completed.length}</strong> / {lessons.length} 节
            </dd>
          </div>
          <div>
            <dt>已完成阶段</dt>
            <dd>
              <strong>
                {stages.filter((s) => s.lessons.every((l) => data.completed.includes(l.id))).length}
              </strong>{' '}
              / 6 个
            </dd>
          </div>
        </dl>
      </div>
      <div className="weekly">
        <div className="spread">
          <h3>本周学习</h3>
          <span>{week.filter((d) => data.days.includes(d.id)).length} / 7 天</span>
        </div>
        <div className="spread days">
          {week.map((day) => {
            const active = data.days.includes(day.id)
            return (
              <div
                key={day.id}
                className={`${day.today ? 'today' : ''} ${active ? 'active-day' : ''}`}
                title={`${day.id} ${active ? '已学习' : '未学习'}`}
              >
                <span>{day.name}</span>
                <i>{active ? <Check size={15} /> : null}</i>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

function Directory() {
  const { data, current, next } = useStudy()
  const selectedLesson = next?.lesson ?? current
  const [expanded, setExpanded] = useState([Math.floor(lessons.indexOf(selectedLesson) / 6)])
  const all = expanded.length === stages.length
  return (
    <section className="directory">
      <div className="spread directory-title">
        <h2>课程目录</h2>
        <a className="plan-link" href="#/map">
          知识图谱 <ArrowRight size={14} />
        </a>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setExpanded(all ? [] : stages.map((s) => s.index))}
        >
          <ChevronsUpDown />
          {all ? '全部收起' : '全部展开'}
        </Button>
      </div>
      {stages.map((stage) => {
        const isOpen = expanded.includes(stage.index)
        const count = stage.lessons.filter((l) => data.completed.includes(l.id)).length
        return (
          <section key={stage.title} className={`panel stage ${isOpen ? 'opened' : ''}`}>
            <button
              className="stage-header"
              aria-expanded={isOpen}
              onClick={() =>
                setExpanded((prev) =>
                  isOpen ? prev.filter((i) => i !== stage.index) : [...prev, stage.index],
                )
              }
            >
              <span className={`stage-icon ${stage.color}`}>
                <stage.icon />
              </span>
              <span className="stage-title">
                <small>阶段 {stage.number}</small>
                <b>{stage.title}</b>
              </span>
              <span className="mini-bar">
                <i style={{ width: `${(100 * count) / stage.lessons.length}%` }} />
              </span>
              <span className="stage-count">
                {count} / {stage.lessons.length}
              </span>
              <ChevronDown size={19} className={isOpen ? 'rotate-180' : ''} />
            </button>
            {isOpen && (
              <ol>
                {stage.lessons.map((l) => {
                  const isDone = data.completed.includes(l.id)
                  const selected = selectedLesson.id === l.id && !isDone
                  return (
                    <li key={l.id} className={selected ? 'selected' : ''}>
                      <a href={`#/lesson/${l.id}`}>
                        {isDone ? (
                          <CircleCheck className="checked" />
                        ) : selected ? (
                          <span className="start-dot">
                            <Play fill="currentColor" />
                          </span>
                        ) : (
                          <Circle className="empty-circle" />
                        )}
                        <span>{l.title}</span>
                        <small>
                          <Clock3 />
                          {l.minutes} 分钟
                        </small>
                      </a>
                      <BookmarkButton id={l.id} />
                    </li>
                  )
                })}
              </ol>
            )}
          </section>
        )
      })}
    </section>
  )
}

export function Home() {
  const { data, current, next } = useStudy()
  function primaryAction() {
    if (!next) return { href: '#/review', label: '开始复习' }
    if (data.last === current.id && !data.completed.includes(current.id)) {
      return { href: `#/lesson/${current.id}`, label: '继续学习' }
    }
    if (next.practice) return { href: next.href, label: '前往实战' }
    return { href: `#/lesson/${next.lesson.id}`, label: data.last ? '继续学习' : '开始学习' }
  }
  const { href, label } = primaryAction()
  return (
    <>
      <section className="hero">
        <div className="eyebrow">
          <Route size={17} /> 前端进阶计划
        </div>
        <h1>AI 全栈工程师成长路线</h1>
        <div className="hero-meta">
          <span>
            <Layers />
            {stages.length} 个阶段
          </span>
          <span>
            <BookOpen />
            {lessons.length} 节课程
          </span>
          <span>
            <Clock3 />约 {Math.round(estimatedMinutes / 60)} 小时
          </span>
        </div>
        <a className="primary-link" href={href}>
          {label}
          <ArrowRight size={18} />
        </a>
      </section>
      <Today />
      <section className="panel career-entry">
        <a className="eyebrow" href="#/career">
          <BriefcaseBusiness size={18} />
          作品与求职
        </a>
        <div className="plan-links">
          <a className="plan-link" href="#/career">
            整理作品集
          </a>
          <a className="plan-link" href="#/career/roles">
            岗位对照
          </a>
          <a className="plan-link" href="#/career/interview">
            模拟面试 <ArrowRight size={15} />
          </a>
        </div>
      </section>
      <div className="dashboard">
        <Directory />
        <aside className="overview">
          <Overview />
          <a className="panel project-link" href="#/project">
            <div className="eyebrow">
              <Layers size={16} />
              实战项目
            </div>
            <h3>智能邮件工单助手</h3>
            <p>用一个项目串联 6 个阶段</p>
            <span>
              查看项目 <ChevronRight size={15} />
            </span>
            <img src="./mail.svg" alt="" />
          </a>
          <a href="#/notes/saved" className="panel saved-link">
            <Bookmark size={18} />
            我的收藏<span>{data.saved.length} 节</span>
            <ChevronRight size={16} />
          </a>
        </aside>
      </div>
    </>
  )
}
