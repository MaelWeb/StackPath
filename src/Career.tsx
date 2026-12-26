import { kits, kitStages } from './workshop'
import { useState } from 'react'
import { ArrowRight, BriefcaseBusiness, Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { useStudy } from './study'
import { stages } from './content/course'
import { roles } from './route'
import { fields, matchTerms, portfolio, profiles, skills, stageSummary } from './career'

function useCareer() {
  const { data, setData } = useStudy()
  const form = data.career ?? {}
  const role =
    roles.indexOf(form.role) >= 0 ? roles.indexOf(form.role) : (data.assessment?.role ?? 0)
  function write(key: string, text: string) {
    setData((prev) => ({ ...prev, career: { ...prev.career, [key]: text } }))
  }
  return { form, role, write, data }
}

function Field({ name, title, hint }: { name: string; title: string; hint: string }) {
  const { form, write } = useCareer()
  return (
    <label className="career-field">
      {title}
      <Textarea
        value={form[name] ?? ''}
        rows={3}
        placeholder={hint}
        onChange={(e) => write(name, e.target.value)}
      />
    </label>
  )
}

function Evidence({ stage }: { stage: (typeof stages)[number] }) {
  const { data } = useCareer()
  return (
    <section className="panel scenario">
      <div className="spread">
        <h3>
          {stage.number} · {stage.project}
        </h3>
        <a className="plan-link" href={`#/project/${stage.number}/kit`}>
          复验 <ArrowRight size={14} />
        </a>
      </div>
      <small>{stageSummary(data, stage.number)}</small>
      <Field
        name={'proof-' + stage.number}
        title="我的证据"
        hint={skills[stage.index].proof + ' 可写代码路径、测试命令或演示链接。'}
      />
    </section>
  )
}

function Work() {
  const { data, form } = useCareer()
  const [active, setActive] = useState(0)
  const stage = stages[active]
  const text = portfolio(data)
  function download() {
    const a = document.createElement('a')
    a.download = 'stackpath-portfolio.md'
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/markdown;charset=utf-8' }))
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  return (
    <>
      <section className="panel scenario">
        <span className="eyebrow">
          智能邮件工单助手 · 已记录 {stages.filter((s) => form['proof-' + s.number]?.trim()).length}{' '}
          / 6 项证据
        </span>
        <h2>整理项目经历</h2>
        <p>每个阶段保留一条能复验的证据。模拟结果请注明样本与测试环境，避免写成线上收益。</p>
        <div className="plan-links">
          <Button onClick={download}>
            <Download />
            导出 Markdown 作品集
          </Button>
          <small>包含参考架构图、复盘、证据与演示提纲</small>
        </div>
        <details>
          <summary>预览导出内容</summary>
          <pre>{text}</pre>
        </details>
      </section>
      <h2>分阶段证据</h2>
      <div className="tabs">
        {stages.map((s) => (
          <button
            key={s.number}
            aria-pressed={s.index === active}
            className={s.index === active ? 'chosen' : ''}
            onClick={() => setActive(s.index)}
          >
            {s.number} · {kits[kitStages[s.index]].title}
          </button>
        ))}
      </div>
      <Evidence stage={stage} />
      <section className="panel scenario">
        <h3>工程复盘与简历</h3>
        {fields.slice(0, 6).map(([name, title, hint]) => (
          <Field key={name} name={name} title={title} hint={hint} />
        ))}
      </section>
      <section className="panel scenario">
        <h3>三分钟演示提纲</h3>
        {fields.slice(6).map(([name, title, hint]) => (
          <Field key={name} name={name} title={title} hint={hint} />
        ))}
        <div className="plan-links">
          <Button onClick={download}>
            <Download />
            导出作品集
          </Button>
          <a href="#/career/interview" className="plan-link">
            练习追问 <ArrowRight size={14} />
          </a>
        </div>
      </section>
    </>
  )
}

function RolePicker() {
  const { role, write } = useCareer()
  return (
    <div className="plan-controls">
      <label>
        目标岗位
        <select value={roles[role]} onChange={(e) => write('role', e.target.value)}>
          {roles.map((title) => (
            <option key={title}>{title}</option>
          ))}
        </select>
      </label>
      <span className="eyebrow">侧重{profiles[role].focus}</span>
    </div>
  )
}

function Roles() {
  const { data, form, role, write } = useCareer()
  const jd = 'jd-' + role
  return (
    <>
      <section className="panel scenario">
        <RolePicker />
        <Field
          name={jd}
          title="岗位要求"
          hint="粘贴已脱敏的要求，或手动写下想申请岗位的关键技能。"
        />
        <p>
          按岗位侧重点排序。仅在本地匹配关键词，未命中也可以手动对照。标为「能举证」前，请写下能复现的例子。
        </p>
      </section>
      {profiles[role].order.map((number) => {
        const s = stages[Number(number) - 1]
        const matches = matchTerms(form[jd] ?? '', s.index)
        const skill = skills[s.index]
        const key = 'level-' + role + '-' + number
        const proof = form['proof-' + number]?.trim()
        return (
          <section className="panel scenario" key={number}>
            <div className="plan-controls">
              <h3>{skill.name}</h3>
              <select
                aria-label={skill.name + ' 自评'}
                value={form[key] ?? ''}
                onChange={(e) => write(key, e.target.value)}
              >
                <option value="">尚未自评</option>
                <option>能举证</option>
                <option>需练习</option>
                <option>缺生产经历</option>
              </select>
            </div>
            {form[jd] && <p>匹配词 · {matches.join('、') || '未找到相关词'}</p>}
            <small>{stageSummary(data, number)}</small>
            <p>{proof || skill.proof}</p>
            {form[key] === '能举证' && !proof && (
              <p className="eyebrow">还缺一条具体证据，填入后会同步到作品集。</p>
            )}
            <details>
              <summary>{proof ? '修改证据' : '记录证据'}</summary>
              <Field name={'proof-' + number} title={s.project} hint={skill.proof} />
            </details>
            <div className="plan-links">
              <a className="plan-link" href={`#/project/${number}/kit`}>
                去实战
              </a>
              <a className="plan-link" href={`#/career/interview/${number}`}>
                模拟追问 <ArrowRight size={14} />
              </a>
            </div>
          </section>
        )
      })}
    </>
  )
}

function Interview({ stageId }: { stageId: string }) {
  const { form, role } = useCareer()
  const [position, setPosition] = useState(0)
  const profile = profiles[role]
  const stage = stages.find((s) => s.number === (stageId || profile.order[0])) ?? stages[0]
  const questions = [
    stage.interview,
    skills[stage.index].ask,
    profile.question,
    '请用一次具体失败、测试结果和你的个人判断支持刚才的回答。',
  ]
  const key = 'answer-' + role + '-' + stage.number + '-'
  const completed = questions.filter((_, i) => form[key + i]?.trim()).length
  return (
    <>
      <section className="panel scenario">
        <RolePicker />
        <div className="tabs">
          {profile.order.map((number) => (
            <a
              key={number}
              className={number === stage.number ? 'chosen' : ''}
              href={`#/career/interview/${number}`}
            >
              {number} · {skills[Number(number) - 1].name}
            </a>
          ))}
        </div>
        <span className="eyebrow">
          第 {position + 1} / 4 问 · 已记录 {completed} 个回答
        </span>
        <h2>{questions[position]}</h2>
        <Field
          name={key + position}
          title="我的回答"
          hint="先口述 60 秒，再记录关键取舍、证据和适用边界。"
        />
        <details key={key + position}>
          <summary>对照证据与提示</summary>
          <p>{skills[stage.index].proof}</p>
          <p>{form['proof-' + stage.number] || '作品集尚未记录本阶段证据。'}</p>
          <a className="plan-link" href={`#/project/${stage.number}/kit`}>
            回到对应工程 <ArrowRight size={14} />
          </a>
        </details>
        <div className="spread plan-links">
          <Button variant="outline" disabled={!position} onClick={() => setPosition(position - 1)}>
            上一问
          </Button>
          {position < 3 ? (
            <Button onClick={() => setPosition(position + 1)}>
              继续追问 <ArrowRight />
            </Button>
          ) : (
            <Button onClick={() => setPosition(0)}>重新演练</Button>
          )}
        </div>
      </section>
      {position === 3 && (
        <section className="panel scenario">
          <h3>本轮回顾</h3>
          {questions.map((q, i) => (
            <p key={q}>
              <b>{q}</b>
              <br />
              {form[key + i] || '尚未作答'}
            </p>
          ))}
          <a href="#/career" className="plan-link">
            整理为作品集 <ArrowRight size={14} />
          </a>
        </section>
      )}
    </>
  )
}

export function Career({ tab, stageId }: { tab: string; stageId: string }) {
  const { role } = useCareer()
  return (
    <div className="narrow career">
      <span className="eyebrow">
        <BriefcaseBusiness size={17} />
        前端转型实践
      </span>
      <h1>作品与求职</h1>
      <p className="subtitle">
        只在本地保存，随学习备份迁移。导出作品集时不包含岗位原文和面试回答。请勿填写机密信息。
      </p>
      <div className="tabs">
        {[
          ['', '作品集'],
          ['roles', '岗位对照'],
          ['interview', '模拟面试'],
        ].map(([id, label]) => (
          <a
            key={id}
            href={id ? '#/career/' + id : '#/career'}
            className={id === tab ? 'chosen' : ''}
            aria-current={id === tab ? 'page' : undefined}
          >
            {label}
          </a>
        ))}
      </div>
      {tab === 'roles' ? (
        <Roles />
      ) : tab === 'interview' ? (
        <Interview key={role + '-' + stageId} stageId={stageId} />
      ) : (
        <Work />
      )}
    </div>
  )
}
