import { ReleaseLab } from './ReleaseLab'
import { ApprovalLab } from './ApprovalLab'
import { DraftLab } from './DraftLab'
import { useState } from 'react'
import { FlaskConical } from 'lucide-react'
import { Button } from '@/components/ui/button'

function ChangeValue({
  label,
  min,
  max,
  step,
  value,
  onChange,
}: {
  label: string
  min: number
  max: number
  step: number
  value: number
  onChange: (n: number) => void
}) {
  return (
    <label className="slider">
      <span className="spread">
        {label}
        <b>{value}</b>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(e.currentTarget.valueAsNumber)}
      />
    </label>
  )
}

function EventLoop() {
  const [batch, setBatch] = useState(1000)
  return (
    <>
      <p>
        模拟处理 1,000 封邮件，每封占用主线程 1
        毫秒。计数接口的回调刚好在第一封开始时就绪。把批次调小，观察回调首次能执行的时间。
      </p>
      <ChangeValue
        label="每批邮件数"
        min={50}
        max={1000}
        step={50}
        value={batch}
        onChange={setBatch}
      />
      <div className="timeline">
        {Array.from({ length: 20 }, (_, i) => (
          <span key={i} className={i * 50 < batch ? 'busy' : ''} />
        ))}
      </div>
      <output>首次让出主线程：{batch} ms · 计算总量：1,000 ms</output>
      <small>
        每格 50
        ms，深色为首次连续占用。这里假设每批后让出一次，忽略调度开销；实际回调还要排队。分批改善响应性，不会减少计算量。
      </small>
    </>
  )
}

function Claim() {
  const [atomic, setAtomic] = useState(true)
  const [failure, setFailure] = useState(true)
  const [step, setStep] = useState(0)
  const rollback = failure && atomic
  const steps = [
    '小陈和小林同时申请认领工单 T7。两条更新语句都要求负责人为空。',
    atomic
      ? '小陈先获得行锁，写入负责人，事务尚未提交。小林等待锁释放。'
      : '小陈先更新并独立提交负责人。小林的条件更新已无法命中。',
    failure
      ? atomic
        ? '小陈写日志失败。整个事务回滚，负责人恢复为空。'
        : '小陈写日志失败。负责人已提交，无法一起回滚。'
      : '小陈成功写入日志，工单状态和操作记录均已提交。',
    rollback
      ? '小林获得锁，重新检查负责人为空，认领并写入日志。'
      : '小林更新了 0 行，没有产生认领日志。',
  ]
  return (
    <>
      <p>模拟 PostgreSQL 默认隔离级别下的两次条件更新。仅小陈的日志可能失败。</p>
      <div className="claim-options">
        <label>
          <input
            type="checkbox"
            checked={atomic}
            onChange={(e) => {
              setAtomic(e.target.checked)
              setStep(0)
            }}
          />{' '}
          认领与日志使用同一事务
        </label>
        <label>
          <input
            type="checkbox"
            checked={failure}
            onChange={(e) => {
              setFailure(e.target.checked)
              setStep(0)
            }}
          />{' '}
          模拟小陈写日志失败
        </label>
      </div>
      <ol className="pipeline">
        {steps.slice(0, step + 1).map((line, i) => (
          <li key={i}>
            <b>步骤</b>
            {line}
          </li>
        ))}
      </ol>
      <div className="lab-controls">
        <Button disabled={step === steps.length - 1} onClick={() => setStep(step + 1)}>
          执行下一步
        </Button>
        <Button variant="outline" onClick={() => setStep(0)}>
          重置
        </Button>
      </div>
      {step === 3 && (
        <output>
          负责人 · {rollback ? '小林' : '小陈'}　认领日志 · {failure && !atomic ? '缺失' : '1 条'}
        </output>
      )}
      <a className="plan-link" href="#/project/02/kit">
        用 PostgreSQL 复验 →
      </a>
    </>
  )
}

function Delivery() {
  const [count, setCount] = useState(1)
  return (
    <>
      <p>邮件 M42 已写入，但响应丢失了。试试重复投递同一封邮件，对比两种入队策略。</p>
      <div className="lab-controls">
        <Button onClick={() => setCount(count + 1)}>重发 M42</Button>
        <Button variant="outline" onClick={() => setCount(1)}>
          重置
        </Button>
      </div>
      <output>
        已投递 {count} 次 · 直接插入：{count} 个任务 · 联合唯一键：1 个任务
      </output>
      <small>
        {count === 1
          ? '第一次投递，两种方式都创建任务。'
          : '邮箱、租户和外部编号都相同，重复插入被跳过。这里模拟的是入队，执行结果还要单独去重。'}
      </small>
    </>
  )
}

function Tokens() {
  const [reserve, setReserve] = useState(600)
  const [mail, setMail] = useState(900)
  let left = 4000 - reserve - mail - 300
  const kept: number[] = []
  for (const cost of [400, 700, 600, 800]) {
    if (cost > left) break
    kept.unshift(cost)
    left -= cost
  }
  return (
    <>
      <p>窗口 4,000，指令 300。按下方示例优先保留最近几轮对话，试试增大输出预留或拉长来信。</p>
      <ChangeValue
        label="输出预留"
        min={100}
        max={2000}
        step={100}
        value={reserve}
        onChange={setReserve}
      />
      <ChangeValue
        label="来信 Token"
        min={100}
        max={3900}
        step={100}
        value={mail}
        onChange={setMail}
      />
      <output>
        {left < 0
          ? `超出 ${-left} 个 Token，请先精简邮件。`
          : `保留历史：[${kept.join(', ')}] · 预留输出后余 ${left}`}
      </output>
      <small>先放最新的 400，再尝试 700、600 和 800，放不下就停止。使用固定的模拟计数。</small>
    </>
  )
}

function Vectors() {
  const [angle, setAngle] = useState(37)
  const [length, setLength] = useState(5)
  const radians = (angle * Math.PI) / 180
  const score = Math.cos(radians)
  return (
    <>
      <p>绿色线段表示查询，橙色线段表示文档。先只改变长度，再拖动夹角。</p>
      <svg viewBox="0 0 300 130" height="132" width="100%" aria-label="两条向量的夹角">
        <path d="M10 115H290M150 115V8" stroke="var(--faint)" strokeDasharray="3 4" />
        <path d="M150 115H275" stroke="var(--brand)" strokeWidth="4" />
        <path
          d={`M150 115l${length * 10 * score} ${-length * 10 * Math.sin(radians)}`}
          stroke="var(--amber)"
          strokeWidth="4"
        />
      </svg>
      <ChangeValue
        label="夹角（度）"
        min={0}
        max={180}
        step={1}
        value={angle}
        onChange={setAngle}
      />
      <ChangeValue label="向量长度" min={1} max={10} step={1} value={length} onChange={setLength} />
      <output>余弦相似度：{score.toFixed(3)}</output>
    </>
  )
}

function Loop() {
  const [limit, setLimit] = useState(2)
  return (
    <>
      <p>查历史、查工单、确认结束各算一轮。两轮之后已经查到数据，能直接返回草稿吗？</p>
      <ChangeValue
        label="最多执行轮次"
        min={1}
        max={4}
        step={1}
        value={limit}
        onChange={setLimit}
      />
      <output>{['查询历史', '读取 T7 状态', '核对证据并结束'].slice(0, limit).join(' → ')}</output>
      <small>
        {limit < 3
          ? '没等到结束信号，预算已耗尽，转人工。'
          : '第 3 轮确认结束，可起草，剩余预算不会强制用完。'}
      </small>
    </>
  )
}

function Evaluation() {
  const [newRun, setNewRun] = useState(false)
  return (
    <>
      <p>三条模拟来信，两版总分一样。切换版本，找出应该拦截哪一条退步。</p>
      <Button variant="outline" onClick={() => setNewRun(!newRun)}>
        {newRun ? '切回旧版' : '试用新版'}
      </Button>
      <output>{newRun ? '新版' : '旧版'} · 命中 2 / 3</output>
      <div>A　查询退款 → 退款 ✓</div>
      <div>B　不要退款，只开发票 → {newRun ? '退款 ✗' : '开票 ✓'}</div>
      <div>C　麻烦处理一下 → {newRun ? '澄清 ✓' : '退款 ✗'}</div>
      <small>
        {newRun
          ? 'B 从正确变成错误，C 从错误变成正确。总分没变，但新版丢掉了对否定表达的判断。'
          : '旧版知道 B 只想开票，但对 C 过度推断。'}
      </small>
    </>
  )
}

const labs: Record<string, typeof EventLoop> = {
  'node-1': EventLoop,
  'db-3': Claim,
  'db-4': Delivery,
  'llm-1': Tokens,
  'llm-5': DraftLab,
  'rag-3': Vectors,
  'agent-1': Loop,
  'agent-4': ApprovalLab,
  'ship-1': Evaluation,
  'ship-4': ReleaseLab,
}

export function Lab({ id, standalone = false }: { id: string; standalone?: boolean }) {
  const Exercise = labs[id]
  if (!Exercise) return null
  return (
    <section className="lab" tabIndex={-1}>
      <h3>
        <FlaskConical size={19} />
        交互实验 · 模拟演示
      </h3>
      <Exercise />
      {!standalone && (
        <a className="plan-link" href={`#/labs/${id}`}>
          进入实验室记录预测与复盘 →
        </a>
      )}
    </section>
  )
}
