import { ArrowRight, ArrowLeft, Network } from 'lucide-react'
import { connections } from './content/connections'
import { findLesson } from './content/course'
import { taskFor } from './route'
import { useStudy } from './study'

export default function Knowledge({ id }: { id: string }) {
  const node = connections.find((n) => n.id === id) ?? connections[0]
  const task = taskFor(node.lesson)
  const { data } = useStudy()
  return (
    <div className="narrow">
      <div className="breadcrumbs">
        <a href="#/">
          <ArrowLeft size={16} />
          学习路线
        </a>
      </div>
      <h1>前端知识图谱</h1>
      <p className="subtitle">
        选一个熟悉的前端概念，看看它能解释哪些工程问题，以及类比在哪里失效。
      </p>
      <div className="tabs">
        {connections.map((n) => (
          <a
            key={n.id}
            href={`#/map/${n.id}`}
            className={n === node ? 'chosen' : ''}
            aria-current={n === node ? 'page' : undefined}
          >
            {n.from}
          </a>
        ))}
      </div>
      <section className="panel scenario knowledge">
        <span className="eyebrow">
          <Network size={16} />
          阶段 {task.stage.number} · {task.stage.title}
        </span>
        <div className="knowledge-edge">
          <b>{node.from}</b>
          <ArrowRight />
          <b>{node.to}</b>
        </div>
        <p>
          <strong>前置知识　</strong>
          {node.pre}
        </p>
        <p>{node.bridge}</p>
        <div className="explain">
          <b>类比边界</b>
          <p>{node.boundary}</p>
        </div>
        <h2>动手验证</h2>
        <ol className="pipeline">
          <li>
            <b>课程 · {data.completed.includes(node.lesson) ? '已完成' : '可学习'}</b>
            <a className="plan-link" href={`#/lesson/${node.lesson}`}>
              {findLesson(node.lesson)?.title}
              <ArrowRight size={15} />
            </a>
          </li>
          <li>
            <b>实验</b>
            <a className="plan-link" href={`#/labs/${node.lab}`}>
              {node.tryIt}
              <ArrowRight size={15} />
            </a>
          </li>
          <li>
            <b>实战 · {data.tasks.includes(task.id) ? '已勾选' : '待练习'}</b>
            <a className="plan-link" href={task.href}>
              {task.stage.steps[task.step]}
              <ArrowRight size={15} />
            </a>
          </li>
          <li>
            <b>面试追问</b>
            <a className="plan-link" href={`#/career/interview/${task.stage.number}`}>
              {task.stage.interview}
              <ArrowRight size={15} />
            </a>
          </li>
        </ol>
        <h3>继续探索</h3>
        <div className="plan-links">
          {node.related.map((key) => {
            const other = connections.find((n) => n.id === key)!
            return (
              <a key={key} className="plan-link" href={`#/map/${key}`}>
                {other.from} → {other.to}
              </a>
            )
          })}
        </div>
      </section>
    </div>
  )
}
