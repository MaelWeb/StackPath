import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { batchStats, charge, splitText } from './labMath'

function Slider({
  label,
  value,
  set,
  min,
  max,
  step = 1,
}: {
  label: string
  value: number
  set: (n: number) => void
  min: number
  max: number
  step?: number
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
        onChange={(e) => set(e.target.valueAsNumber)}
      />
    </label>
  )
}

function Slices() {
  const [size, setSize] = useState(12)
  const [overlap, setOverlap] = useState(0)
  const phrase = '签收后14天内'
  const chunks = splitText(
    '新版售后政策规定，签收后14天内可申请退货。旧版政策适用于去年购买的订单。',
    size,
    overlap,
  )
  const count = chunks.filter((chunk) => chunk.includes(phrase)).length
  return (
    <>
      <p>用完整短语「{phrase}」搜索切片。观察日期条件有没有被截断，重叠会带来多少重复文字。</p>
      <Slider label="每片字符数" value={size} set={setSize} min={10} max={28} />
      <Slider label="重叠字符数" value={overlap} set={setOverlap} min={0} max={8} />
      <ol className="pipeline">
        {chunks.map((chunk, i) => (
          <li key={i}>
            <b>{chunk.includes(phrase) ? '命中' : '未命中'}</b>
            {chunk}
          </li>
        ))}
      </ol>
      <output>
        命中 {count} / {chunks.length} 片 · 重复存储 {(chunks.length - 1) * overlap} 字
      </output>
      <small>这里按字符切分并精确匹配，真实检索还要保留标题、版本与语义边界。</small>
    </>
  )
}
function Capacity() {
  const [width, setWidth] = useState(1)
  const stats = batchStats(width)
  return (
    <>
      <p>同时收到 24 封邮件，每封调用上游耗时 200 ms。上游最多同时处理 4 封，超出的请求排队。</p>
      <Slider label="客户端并发上限" value={width} set={setWidth} min={1} max={12} />
      <div className="timeline">
        {Array.from({ length: 12 }, (_, i) => (
          <span key={i} className={i < Math.min(width, 4) ? 'busy' : ''} />
        ))}
      </div>
      <output>
        总耗时 {stats.elapsed} ms · 每秒 {stats.rate.toFixed(1)} 封 · 平均完成时间{' '}
        {stats.mean.toFixed(0)} ms
      </output>
      <small>
        平均时间从提交开始计算，包含排队。绿色表示实际并行处理数。超过上游容量后继续提高并发不会再缩短耗时。
      </small>
    </>
  )
}
function Costs() {
  const [input, setInput] = useState(2000)
  const [output, setOutput] = useState(400)
  const [calls, setCalls] = useState(10000)
  return (
    <>
      <p>单价为每百万 Token 的虚构人民币价格。两种模型使用相同的输入和输出长度。</p>
      <Slider label="单次输入" value={input} set={setInput} min={200} max={12000} step={200} />
      <Slider label="单次输出" value={output} set={setOutput} min={100} max={2000} step={100} />
      <Slider
        label="月调用量（含重试）"
        value={calls}
        set={setCalls}
        min={1000}
        max={100000}
        step={1000}
      />
      {[
        [2, 8],
        [8, 24],
      ].map(([x, y], i) => (
        <output key={x}>
          模型 {i ? 'B' : 'A'} · 输入 ¥{x} / 输出 ¥{y} · 每月 ¥
          {charge(input, output, calls, x, y).toFixed(2)}
        </output>
      ))}
      <small>费用只含模型调用。比较方案时还要看合格回复数量、人工改写与检索成本。</small>
    </>
  )
}
function Prompt() {
  const [guard, setGuard] = useState(false)
  const [info, setInfo] = useState(false)
  return (
    <>
      <p>来信「我签收了十天，可以退吗？」</p>
      <div className="claim-options">
        <label>
          <input type="checkbox" checked={guard} onChange={(e) => setGuard(e.target.checked)} />{' '}
          要求引用条款，材料不足时追问
        </label>
        <label>
          <input type="checkbox" checked={info} onChange={(e) => setInfo(e.target.checked)} />{' '}
          提供已核实的 2025 年购买记录与 R2 条款
        </label>
      </div>
      <b>提示词</b>
      <p>
        回答退货问题。{guard ? '仅依据提供的条款，附编号。缺证据时先问购买日期。' : ''}
        {info ? '订单购于 2025 年，R2 规定签收后 14 天内可申请。' : ''}
      </p>
      <output>
        {info
          ? '第十天仍在申请期限内。' + (guard ? '[R2]' : '')
          : guard
            ? '请提供购买日期，以便确认适用条款。'
            : '可以，退货期为 30 天。'}
      </output>
      <small>
        {!info && !guard ? '这条预设输出编造了 30 天的期限。' : '对照原文检查回复是否有依据。'}
        四种组合均为固定回放，没有调用在线模型。
      </small>
    </>
  )
}
function Resume() {
  const [cursor, setCursor] = useState(0)
  const [phase, setPhase] = useState('已连接')
  const [received, setReceived] = useState<number[]>([])
  const [resume, setResume] = useState(true)
  const parts = ['您好，', '请提供', '订单号，', '我们将', '协助核对。']
  const live = phase === '已连接'
  const reconnect = ['已断线', '已超时'].includes(phase)
  return (
    <>
      <p>模拟服务器保留最近 5 条 SSE 事件。先收两段，断线，再试着带上一次收到的事件编号重连。</p>
      <label>
        <input type="checkbox" checked={resume} onChange={(e) => setResume(e.target.checked)} />{' '}
        重连时携带 Last-Event-ID
      </label>
      <output>
        {phase} · 事件序列 {received.join(' → ') || '空'}
      </output>
      <p>{received.map((n) => parts[n - 1]).join('') || '等待第一条事件'}</p>
      <div className="lab-controls">
        <Button
          disabled={!live}
          onClick={() => {
            setReceived([...received, cursor + 1])
            setCursor(cursor + 1)
            if (cursor + 1 === parts.length) setPhase('已完成')
          }}
        >
          接收一段
        </Button>
        {['已断线', '已超时', '已取消'].map((s, i) => (
          <Button key={s} variant="outline" disabled={!live} onClick={() => setPhase(s)}>
            {['断线', '超时', '取消'][i]}
          </Button>
        ))}
        <Button
          disabled={!reconnect}
          onClick={() => {
            setPhase('已连接')
            setCursor(resume ? (received.at(-1) ?? 0) : 0)
          }}
        >
          重连
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            setCursor(0)
            setReceived([])
            setPhase('已连接')
          }}
        >
          重置
        </Button>
      </div>
      <small>
        {new Set(received).size < received.length
          ? '出现重复事件。客户端还可以按事件编号去重。'
          : '重连必须由服务端支持按编号回放。用户主动取消后不会自动重连。'}
      </small>
    </>
  )
}
const demos: Record<string, typeof Costs> = {
  'rag-2': Slices,
  'node-2': Capacity,
  'node-5': Resume,
  'ship-3': Costs,
  'llm-2': Prompt,
}
export function ExtraLab({ id }: { id: string }) {
  const Demo = demos[id]
  return Demo ? (
    <section className="lab">
      <Demo />
    </section>
  ) : null
}
