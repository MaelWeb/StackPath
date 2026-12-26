import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { useStudy } from './study'

const steps = [
  [
    '读懂工程',
    '从 review.mjs 里的 create 开始。先自己标出读、等待和写三个位置，让工具复述调用顺序，再逐行核对。',
    '只读 review.mjs。列出数据存放位置、异步边界和已有断言，附函数名。不要修改文件或推测未提供的服务。',
  ],
  [
    '限定范围',
    '在练习目录写一份 AGENTS.md。列出可改文件、必须保持的业务规则、禁止使用的真实数据和验收命令。',
    '请检查以下约束是否足以保护组织隔离。仅修改 review.mjs，使用合成邮件，保留既有断言，运行 node review.mjs。',
  ],
  [
    '拆解任务',
    '先写一个失败测试，再计划最小修复。每次只提供相关函数、失败断言和输出，避免把整份仓库或隐私数据贴进对话。',
    '只给出分步计划。分开讨论单进程内存和多实例数据库两种情况，指出每一步该观察什么，不写实现。',
  ],
  [
    '独立验证',
    '先运行 node review.mjs 证明串行通过。用 Promise.all 同时提交两个 A / M42。先看到重复建单的失败，再请求工具复核。',
    '请审查我的并发用例是否一定经过相同的等待点。补充跨组织反例，解释为什么单次调用通过仍不足以证明正确。',
  ],
  [
    '评审修改',
    '对照差异，检查工具是否删除断言、丢掉组织字段或只做了前端防抖。修复后独立重跑，记录采纳与拒绝的理由。',
    '按影响排序评审改动。检查同组织重试、不同组织共用邮件号、以及多进程下的限制。引用实际代码，并明确哪些结论需要额外测试。',
  ],
  [
    '迁移到 PostgreSQL',
    '把同一条业务规则迁移到阶段 02。阅读事务助手，找出同一连接上的操作，在实际数据库中重跑验收。',
    '用已知的 JavaScript 事件循环类比解释数据库事务，再指出类比失效的位置。请用一个并发时间线说明联合唯一约束的作用。',
  ],
]
export function PairTraining() {
  const [index, setIndex] = useState(0)
  const { data, setData } = useStudy()
  const [title, task, prompt] = steps[index]
  const key = 'pair-' + (index + 1) + '-reflection'
  return (
    <section className="lab training">
      <h3>
        AI 辅助开发训练 · 第 {index + 1} / {steps.length} 步
      </h3>
      <p>
        用本地练习配合 Codex 或 Claude
        Code。本站不向外部工具发送内容。每一步先独立判断，再参考提示词。
      </p>
      <div className="tabs">
        {steps.map(([label], i) => (
          <button
            key={label}
            aria-pressed={i === index}
            className={i === index ? 'chosen' : ''}
            onClick={() => setIndex(i)}
          >
            {label}
          </button>
        ))}
      </div>
      <b>{title}</b>
      <p>{task}</p>
      <details>
        <summary>查看示例提示词</summary>
        <p>{prompt}</p>
      </details>
      <label className="experiment-note">
        我的判断与复验记录
        <Textarea
          rows={3}
          value={data.experiments?.[key] ?? ''}
          onChange={(e) => {
            const text = e.target.value
            setData((prev) => ({ ...prev, experiments: { ...prev.experiments, [key]: text } }))
          }}
        />
      </label>
      <div className="plan-links">
        {index < steps.length - 1 ? (
          <Button onClick={() => setIndex(index + 1)}>下一步</Button>
        ) : (
          <a className="plan-link" href="#/project/02/kit">
            进入数据库实战 →
          </a>
        )}
        <a className="plan-link" href="./mail-workshop.zip" download>
          下载 review.mjs 所在工程
        </a>
      </div>
    </section>
  )
}
