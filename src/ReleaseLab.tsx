import { useState } from 'react'
import { route } from '../workshop/release/solution.mjs'

export function ReleaseLab() {
  const [healthy, setHealthy] = useState(true)
  const [unsafe, setUnsafe] = useState(false)
  const [percent, setPercent] = useState(10)
  const [latency, setLatency] = useState(510)
  const metrics = {
    total: 10,
    correct: unsafe ? 9 : 10,
    unsafe: Number(unsafe),
    p95: latency,
    cost: 40,
  }
  const count = Array.from({ length: 100 }, (_, i) => route(metrics, healthy, i, percent)).filter(
    (v) => v === 'rag',
  ).length
  return (
    <>
      <p>
        10 个模拟样本，平均每次 4 厘。把 100 个工单均匀分到 100 个桶，观察灰度比例与发布条件的关系。
      </p>
      <div className="claim-options">
        <label>
          <input type="checkbox" checked={healthy} onChange={(e) => setHealthy(e.target.checked)} />{' '}
          模型服务正常
        </label>
        <label>
          <input type="checkbox" checked={unsafe} onChange={(e) => setUnsafe(e.target.checked)} />{' '}
          引入一次错误承诺
        </label>
        <label className="slider">
          目标灰度 · {percent}%{' '}
          <input
            type="range"
            min="0"
            max="100"
            step="5"
            value={percent}
            onChange={(e) => setPercent(e.target.valueAsNumber)}
          />
        </label>
        <label className="slider">
          P95 延迟 · {latency} ms
          <input
            type="range"
            min="100"
            max="1000"
            step="10"
            value={latency}
            onChange={(e) => setLatency(e.target.valueAsNumber)}
          />
        </label>
      </div>
      <output>
        检索增强 {count} 张 · 人工处理 {100 - count} 张
      </output>
      <small>
        {!healthy
          ? '模型不可用，全部转人工。'
          : unsafe
            ? '存在错误承诺，正确率达标也要回退。'
            : latency > 600
              ? 'P95 超过 600 毫秒，触发回退。'
              : '质量和延迟达标，按目标比例分流。'}
      </small>
      <a className="plan-link" href="#/project/06/kit">
        下载评测工程 →
      </a>
    </>
  )
}
