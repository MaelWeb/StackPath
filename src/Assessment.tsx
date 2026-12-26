import { ArrowLeft, ArrowRight, ListChecks } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { findLesson, stages } from './content/course'
import { experience, result, roles, scenarios } from './route'
import { useStudy } from './study'

export function Today({ inReport = false }: { inReport?: boolean }) {
  const { data, next } = useStudy()
  return (
    <section className="panel plan">
      <div className="spread">
        <span className="eyebrow">
          <ListChecks size={18} />
          今日任务{next && ` · 阶段 ${next.stage.number}`}
        </span>
        {!inReport && (
          <a href="#/assessment" className="plan-link">
            {data.assessment ? '查看诊断与调整路线' : '能力诊断 · 可选'}
            <ArrowRight size={15} />
          </a>
        )}
      </div>
      {next ? (
        <>
          <h3>{next.practice ? next.stage.steps[next.step] : next.lesson.title}</h3>
          <p>
            {data.assessment || next.practice
              ? next.reason
              : '可以直接开始，也可以先做 7 道场景题，找到适合自己的起点。'}
          </p>
          <div className="plan-links">
            <a className="plan-link" href={`#/lesson/${next.lesson.id}`}>
              {next.practice ? '回看课程' : `学习 ${next.lesson.minutes} 分钟`}{' '}
              <ArrowRight size={15} />
            </a>
            {next.lab && (
              <a className="plan-link" href={`#/lesson/${next.lesson.id}/lab`}>
                {next.lab}实验 <ArrowRight size={15} />
              </a>
            )}
            <a className="plan-link" href={next.href}>
              {data.tasks.includes(next.id) ? '回看实战' : '去实战'} · {next.stage.project} / 任务{' '}
              {next.step + 1}
            </a>
          </div>
        </>
      ) : (
        <a className="plan-link" href="#/review">
          课程与实战已全部完成，去复习 <ArrowRight size={16} />
        </a>
      )}
    </section>
  )
}

export function AssessmentPage({ retake }: { retake: boolean }) {
  const { data, setData } = useStudy()
  const a = data.assessment
  const report = a && !retake
  return (
    <div className="narrow assessment">
      <div className="breadcrumbs">
        <a href="#/">
          <ArrowLeft size={16} />
          学习路线
        </a>
      </div>
      <h1>{report ? '我的能力诊断' : '找到你的学习起点'}</h1>
      {report ? (
        <>
          <p className="subtitle">
            {experience[a.experience]} · 目标为{roles[a.role]}
            。每个领域只测一个场景，答对后仍需通过实战验证。
          </p>
          <Today inReport />
          <div className="spread plan-controls">
            <label>
              优先阶段
              <select
                value={a.start ?? ''}
                onChange={(e) => {
                  const start = e.target.value || undefined
                  setData((prev) => ({ ...prev, assessment: { ...a, start } }))
                }}
              >
                <option value="">自动推荐</option>
                {stages.map((s) => (
                  <option key={s.number} value={s.number}>
                    {s.number} · {s.title}
                  </option>
                ))}
              </select>
            </label>
            <a className="plan-link" href="#/assessment/new">
              重新诊断
            </a>
          </div>
          <p className="subtitle">
            自动推荐先补错题，再看待验证项。同类问题按开发经验和目标岗位排序。完成推荐课和关联任务后，今日任务会更新。
          </p>
          <h2>场景回顾</h2>
          {scenarios.map((s, i) => (
            <section className="panel scenario" key={s.lesson}>
              <div className="spread">
                <h3>{s.area}</h3>
                <span className={a.answers[i] === s.correct ? 'eyebrow' : ''}>
                  {result(a.answers[i], s.correct)}
                </span>
              </div>
              <p>{s.question}</p>
              <p>你的选择：{s.options[a.answers[i]] ?? '不确定'}</p>
              <p>
                参考做法：{s.options[s.correct]}。{s.reason}
              </p>
              <a className="plan-link" href={`#/lesson/${s.lesson}`}>
                {findLesson(s.lesson)?.title} <ArrowRight size={15} />
              </a>
            </section>
          ))}
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const fields = new FormData(e.currentTarget)
            const assessment = {
              role: Number(fields.get('role')),
              experience: Number(fields.get('experience')),
              answers: scenarios.map((s) => Number(fields.get(s.lesson) ?? -1)),
            }
            setData((prev) => ({ ...prev, assessment }))
            location.hash = location.hash === '#/assessment' ? '/assessment/report' : '/assessment'
          }}
        >
          <p className="subtitle">
            7 道工单场景题，可跳过不确定的题，留待实战验证。结果只保存在本地，不影响课程进度。
          </p>
          <div className="panel scenario plan-controls">
            <label>
              开发经验
              <select name="experience" defaultValue={a?.experience ?? 0}>
                {experience.map((name, i) => (
                  <option key={name} value={i}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              目标岗位
              <select name="role" defaultValue={a?.role ?? 0}>
                {roles.map((name, i) => (
                  <option key={name} value={i}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {scenarios.map((s, i) => (
            <div className="panel scenario" key={s.lesson}>
              <fieldset>
                <legend>
                  <span className="eyebrow">
                    {i + 1} / {scenarios.length} · {s.area}
                  </span>
                  {s.question}
                </legend>
                {[...s.options, '暂不确定'].map((option, j) => (
                  <label key={option}>
                    <input type="radio" name={s.lesson} value={j === s.options.length ? -1 : j} />
                    {option}
                  </label>
                ))}
              </fieldset>
            </div>
          ))}
          <div className="plan-links">
            <Button size="lg" type="submit">
              生成学习路线 <ArrowRight />
            </Button>
            <a className="plan-link" href={a ? '#/assessment' : '#/'}>
              {a ? '保留原诊断' : '跳过诊断'}
            </a>
          </div>
        </form>
      )}
    </div>
  )
}
