import { PairTraining } from './PairTraining'
import { useState } from 'react'
import { ArrowRight, Download, FlaskConical } from 'lucide-react'
import { Textarea } from '@/components/ui/textarea'
import { findLesson } from './content/course'
import { retrieve } from './retrieval'
import { ExtraLab } from './ExtraLabs'
import { Lab } from './Labs'
import { useStudy } from './study'

const experiments = [
  ['rag-6', '政策检索与引用', '顾客在签收第 10 天申请退货。调高召回数量就能找到正确政策吗？'],
  ['node-1', '事件循环', '把每批邮件数减半，首次响应时间和总计算量各会怎样变化？'],
  ['db-3', '并发认领与回滚', '小陈先更新了工单，但日志写入失败。小林还能认领吗？'],
  ['db-4', '重复投递', '同一封邮件重发两次，哪种方式会多出两条记录？'],
  ['llm-5', '流式草稿与取消', '在生成中途手改正文，再收到旧请求的片段，应该如何处理？'],
  ['llm-1', 'Token 预算', '增大输出预留后，哪一轮历史消息会最先被挤掉？'],
  ['rag-3', '向量相似度', '只改变文档向量长度，余弦相似度会变吗？'],
  ['agent-4', '转派与重试', '确认后响应丢失，再次提交会重复转派吗？'],
  ['agent-1', 'Agent 执行预算', '如果最多只能执行两轮，系统能安全生成草稿吗？'],
  ['ship-4', '灰度与降级', '正确率 90% 但出现一次错误承诺，应该继续灰度吗？'],
  ['ship-1', '回归评测', '新旧模型命中率相同，哪些用户仍可能受到影响？'],
  ['node-2', '吞吐与排队', '上游只有 4 条通道，把客户端并发调到 12 会怎样？'],
  ['node-5', 'SSE 断线重连', '不带事件编号重连，拼接得到的回复会完整吗？'],
  ['llm-2', '提示词对照', '只补充指令，不能访问订单记录，模型应该输出什么？'],
  ['rag-2', '切片与重叠', '条款在切片边界断开，怎样让检索重新命中？'],
  ['ship-3', '模型成本', '输入缩短一半，月度费用也会减半吗？'],
  ['review', 'AI 代码评审', '两次请求都先查再写，同一封邮件最后会创建几张工单？'],
]

function PolicyLab() {
  const [date, setDate] = useState('2025-06-01')
  const [limit, setLimit] = useState(1)
  const [byDate, setByDate] = useState(true)
  const [misquote, setMisquote] = useState(false)
  const { query, hits, ranked, source, answer, feedback } = retrieve(date, limit, byDate, misquote)
  return (
    <section className="lab">
      <h3>
        <FlaskConical size={18} />
        两版售后政策 · 本地模拟
      </h3>
      <p>
        「耳机到货第 10 天了，还能退吗？」旧版 R1 适用于 2024 年购买的订单，新版 R2 适用于 2025
        年。两版条款都按签收日计算期限。
      </p>
      <div className="plan-controls">
        <label>
          购买日期
          <select value={date} onChange={(e) => setDate(e.target.value)}>
            <option>2024-06-01</option>
            <option>2025-06-01</option>
          </select>
        </label>
        <label>
          召回条款数
          <select value={limit} onChange={(e) => setLimit(Number(e.target.value))}>
            <option value="1">Top 1</option>
            <option value="2">Top 2</option>
          </select>
        </label>
      </div>
      <div className="plan-links">
        <label>
          <input type="checkbox" checked={byDate} onChange={(e) => setByDate(e.target.checked)} />{' '}
          按日期筛选候选
        </label>
        <label>
          <input
            type="checkbox"
            checked={misquote}
            onChange={(e) => setMisquote(e.target.checked)}
          />{' '}
          模拟模型编造期限
        </label>
      </div>
      <ol className="pipeline">
        <li>
          <b>查询改写</b>耳机退货期限 · 购买于 {date} · 已签收 10 天
        </li>
        <li>
          <b>向量化</b>查询 [{query.join(', ')}]。用预设单位向量点积模拟相似度，日期单独处理。
        </li>
        <li>
          <b>召回</b>
          {hits.map((h) => (
            <div key={h.id}>
              {h.id} [{h.vector.join(', ')}] · 相似度 {h.score.toFixed(2)} ·{' '}
              {h.valid ? '当期' : '不适用'}
            </div>
          ))}
        </li>
        <li>
          <b>筛选与排序</b>
          {ranked.map((h) => h.id).join(' → ') || '无可用候选'}
        </li>
        <li>
          <b>构建上下文</b>
          {source ? `[${source.id}] ${source.text}` : '未提供条款'}
        </li>
        <li>
          <b>回答与引用</b>
          {answer}
        </li>
      </ol>
      <output>{feedback}</output>
      <small>
        一次只改一个参数。试试先扩大召回范围，再打开「模拟模型编造期限」，对照上下文和回答。
      </small>
    </section>
  )
}

function CodeReview() {
  const [mode, setMode] = useState('race')
  return (
    <section className="lab">
      <h3>AI 辅助开发 · 并发建单</h3>
      <p>先读这段模拟 AI 生成的代码。两个请求从哪里开始可能读到相同的旧状态？</p>
      <pre>{`const found = tickets.find(matches)
if (found) return found
await writeDelay()
tickets.push(ticket)
return ticket`}</pre>
      <div className="plan-controls">
        <label>
          切换执行方式
          <select value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="race">同时提交 · 先查后写</option>
            <option value="serial">串行重试 · 先查后写</option>
            <option value="atomic">同时提交 · 原子写入</option>
          </select>
        </label>
      </div>
      <output>
        {mode === 'race'
          ? 'A 查空 → B 查空 → A 写入 → B 写入 · 2 张工单'
          : mode === 'serial'
            ? 'A 查空并写入 → B 查到原工单 · 1 张工单'
            : 'A 写入 → B 命中唯一约束 → B 读取原工单 · 1 张工单'}
      </output>
      <p>
        回到实战工程中的 review.mjs，先独立写一个会失败的并发测试。再用 Codex 或 Claude Code
        分两轮评审。
      </p>
      <ol className="list-decimal pl-5">
        <li>只提供函数和失败用例，请工具标出异步边界、组织隔离条件和两种修复方案，先不改代码。</li>
        <li>
          选择一种修复，要求保留失败断言。重新运行 <code>node review.mjs</code>
          ，再用不同组织和相同邮件编号复验。
        </li>
      </ol>
      <p>
        把需要长期遵守的约束写进练习目录的
        AGENTS.md，例如「保留组织隔离用例，提交前运行并发测试」。不要粘贴真实来信或凭据。
      </p>
      <a href="./mail-workshop.zip" download className="plan-link">
        <Download size={16} />
        下载含评审练习的实战工程
      </a>
    </section>
  )
}

export function LabPage({ id }: { id: string }) {
  const [active, title, prompt] = experiments.find(([key]) => key === id) ?? experiments[0]
  const lesson = findLesson(active === 'review' ? 'db-4' : active)!
  const { data, setData } = useStudy()
  function note(field: 'prediction' | 'reflection', label: string, placeholder: string) {
    const key = active + '-' + field
    return (
      <label className="experiment-note">
        {label}
        <Textarea
          rows={2}
          placeholder={placeholder}
          value={data.experiments?.[key] ?? ''}
          onChange={(event) => {
            const text = event.target.value
            setData((prev) => ({ ...prev, experiments: { ...prev.experiments, [key]: text } }))
          }}
        />
      </label>
    )
  }
  return (
    <>
      <h1>交互实验室</h1>
      <p className="subtitle">
        先预测，改一个参数，再解释变化。所有演示都使用本地模拟数据，记录保存在当前浏览器。
      </p>
      <div className="experiment-grid">
        <label className="mobile-labs">
          切换实验
          <select
            value={active}
            onChange={(e) => {
              location.hash = '/labs/' + e.target.value
            }}
          >
            {experiments.map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <aside className="panel experiment-list" aria-label="实验目录">
          {experiments.map(([key, name], i) => (
            <a key={key} aria-current={active === key ? 'page' : undefined} href={`#/labs/${key}`}>
              <span>{String(i + 1).padStart(2, '0')}</span>
              {name}
            </a>
          ))}
        </aside>
        <section className="panel experiment">
          <span className="eyebrow">
            <FlaskConical size={16} />
            动手实验
          </span>
          <h2>{title}</h2>
          {note('prediction', prompt, '写下你预计会发生的变化…')}
          {active === 'review' ? (
            <>
              <CodeReview />
              <PairTraining />
            </>
          ) : active === 'rag-6' ? (
            <PolicyLab />
          ) : (
            <>
              <Lab id={active} standalone />
              <ExtraLab id={active} />
            </>
          )}
          {active === 'rag-6' && (
            <a className="plan-link" href="#/project/04/kit">
              用 20 个问题复验检索与引用 →
            </a>
          )}
          {note(
            'reflection',
            '实验复盘',
            active === 'review'
              ? '采纳和拒绝了哪些建议？用什么测试证实？'
              : '实际结果和预测有什么不同？下一次准备改哪个参数？',
          )}
          <a className="deep-link" href={`#/lesson/${lesson.id}`}>
            回到课程 · {lesson.title}
            <ArrowRight size={15} />
          </a>
        </section>
      </div>
    </>
  )
}
