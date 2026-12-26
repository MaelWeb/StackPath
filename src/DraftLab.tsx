import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { reduce, propose, type Draft } from '../workshop/drafts/solution.mjs'

const tickets = [
  { ticket: 'M42', subject: '耳机签收第十天，还能退货吗？' },
  { ticket: 'M41', subject: '电子发票什么时候开？', order: 'O-123' },
]
const empty = (ticket: string): Draft => ({
  ticket,
  status: '待处理',
  request: 0,
  text: '',
  preview: '',
})

export function DraftLab() {
  const [index, setIndex] = useState(0)
  const [states, setStates] = useState(() => tickets.map((t) => empty(t.ticket)))
  const [message, setMessage] = useState('')
  const state = states[index]
  const ticket = tickets[index]
  const answer = propose(ticket)
  const generating = state.status === '生成中'
  function send(type: string, text?: string) {
    const request = state.request + (type === 'start' ? 1 : type === 'late' && generating ? -1 : 0)
    const next = reduce(state, {
      ticket: state.ticket,
      request,
      type: type === 'late' ? 'chunk' : type,
      text,
    })
    setMessage(next === state ? '已丢弃迟到片段，正文和候选均未变化。' : '')
    setStates(states.with(index, next))
  }
  function advance() {
    const rest = answer.draft.slice(state.preview.length)
    if (rest) send('chunk', rest.slice(0, 10))
    else send('finish')
  }
  return (
    <>
      <p>
        手动推进模拟流。正文与建议分开保存，切换工单会停止当前生成。下载工程可观察真实 SSE 连接。
      </p>
      <div className="lab-controls">
        {tickets.map((t, i) => (
          <Button
            key={t.ticket}
            variant={index === i ? 'default' : 'outline'}
            aria-pressed={index === i}
            onClick={() => {
              if (i === index) return
              if (generating) send('cancel')
              setIndex(i)
              setMessage('')
            }}
          >
            {t.ticket}
          </Button>
        ))}
      </div>
      <p>
        {ticket.subject} {ticket.order}
      </p>
      <label>
        人工正文
        <Textarea
          placeholder="可以随时接管输入"
          value={state.text}
          onChange={(e) => send('edit', e.target.value)}
        />
      </label>
      <output>
        {state.status} · 请求 {state.request}
      </output>
      <p>候选回复　{state.preview || '尚无片段'}</p>
      <div className="lab-controls">
        <Button onClick={() => send('start')}>{state.request ? '重新生成' : '开始生成'}</Button>
        <Button disabled={!generating} onClick={advance}>
          {state.preview === answer.draft ? '结束流' : '接收下一段'}
        </Button>
        <Button variant="outline" disabled={!generating} onClick={() => send('cancel')}>
          停止
        </Button>
        <Button variant="outline" disabled={!generating} onClick={() => send('timeout')}>
          模拟超时
        </Button>
        <Button
          variant="outline"
          disabled={state.request === 0 || (generating && state.request === 1)}
          onClick={() => send('late', '过期内容')}
        >
          注入迟到片段
        </Button>
        <Button disabled={state.status !== '已完成'} onClick={() => send('accept')}>
          采用并替换正文
        </Button>
      </div>
      <small role="status">{message || '先接收一段，再手动输入或重新生成，最后注入旧片段。'}</small>
      <a className="plan-link" href="#/project/03/kit">
        下载流式草稿工程 →
      </a>
    </>
  )
}
