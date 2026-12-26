import { useState } from 'react'
import { Button } from '@/components/ui/button'

export function ApprovalLab() {
  const [version, setVersion] = useState(1)
  const [confirmed, setConfirmed] = useState(false)
  const [allowed, setAllowed] = useState(true)
  const [lost, setLost] = useState(false)
  const [committed, setCommitted] = useState(false)
  const [log, setLog] = useState<string[]>([])
  function execute() {
    let result
    if (!confirmed || !allowed) result = '未执行 · 需要人工确认和当前转派权限'
    else if (committed) result = '重试 · 找到操作 A42，返回原结果'
    else if (version !== 1) result = '未执行 · 工单版本已变化，必须重新核对'
    else {
      setVersion(2)
      setCommitted(true)
      setLost(false)
      result = lost ? '响应丢失 · 用相同编号重试' : '已转派 · 操作 A42 已提交'
    }
    setLog((prev) => [result, ...prev].slice(0, 5))
  }
  function reset() {
    setVersion(1)
    setConfirmed(false)
    setAllowed(true)
    setCommitted(false)
    setLost(false)
    setLog([])
  }
  return (
    <>
      <p>
        只读查询 O-123 返回「已签收」。模型建议把 T42 从一线客服转给售后专员。操作 A42 绑定工单版本
        v1。
      </p>
      <div className="claim-options">
        <label>
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
          />{' '}
          人工确认转派
        </label>
        <label>
          <input type="checkbox" checked={allowed} onChange={(e) => setAllowed(e.target.checked)} />{' '}
          当前有转派权限
        </label>
        <label>
          <input
            type="checkbox"
            checked={lost}
            disabled={committed}
            onChange={(e) => setLost(e.target.checked)}
          />{' '}
          模拟首次提交后响应丢失
        </label>
      </div>
      <div className="lab-controls">
        <Button onClick={execute}>提交操作 A42</Button>
        <Button
          variant="outline"
          disabled={committed || version !== 1}
          onClick={() => setVersion(2)}
        >
          模拟版本变化
        </Button>
        <Button variant="outline" onClick={reset}>
          重置
        </Button>
      </div>
      <output>
        服务端 · {committed ? '售后专员' : '一线客服'} · v{version} · 成功写入 {Number(committed)}{' '}
        次
      </output>
      <ol>
        {log.map((entry, i) => (
          <li key={log.length - i}>{entry}</li>
        ))}
      </ol>
      <a className="plan-link" href="#/project/05/kit">
        用本地服务复验 →
      </a>
    </>
  )
}
