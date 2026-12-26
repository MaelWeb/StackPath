import { Braces, Bot, Database, LibraryBig, Rocket, Sparkles } from 'lucide-react'
import { backend } from './backend.ts'
import { model } from './model.ts'
import { agent } from './agent.ts'

export const lessons = [...backend, ...model, ...agent]

export const stages = [
  {
    title: 'Node.js 后端工程',
    icon: Braces,
    color: 'green',
    goal: '让每封来信都能被稳定接收、查询和取消处理。',
    project: '搭建邮件导入服务',
    stepLessons: [
      ['node-3', 'node-4'],
      ['node-1', 'node-2'],
      ['node-5', 'node-6'],
    ],
    steps: [
      '用本地 JSON 模拟收件箱，准备正常、缺字段和超长邮件。',
      '设计 POST /imports 和 GET /imports/:id，异步返回任务状态，前端展示进度。',
      '模拟中途取消与进程退出，记录每一步的任务编号、耗时和终止原因。',
    ],
    proof: '同时导入多封邮件时界面保持可用。非法输入有清晰提示，取消后停止读取，服务能正常退出。',
    interview: '导入大附件为什么会影响其他用户？你如何证明改动有效？',
  },
  {
    title: '数据库与系统设计',
    icon: Database,
    color: 'blue',
    goal: '把来信变成可追踪的工单，避免并发处理出错。',
    project: '实现可恢复的工单系统',
    stepLessons: [
      ['db-1', 'db-2'],
      ['db-3', 'db-6'],
      ['db-4', 'db-5'],
    ],
    steps: [
      '用 PostgreSQL 建立邮件、工单和操作记录，标记所属组织。',
      '用组织和邮件编号做联合唯一约束，事务内认领工单并记录状态变化。',
      '用两个并发请求争抢同一工单，测试重复投递和服务重启。',
    ],
    proof:
      '同一来信只有一张工单，重复请求返回已创建的记录；只有一位处理人能认领，不同组织的数据互不可见。',
    interview: '数据库提交成功但客户端没收到响应，下一次请求会怎样？',
  },
  {
    title: '大模型应用开发',
    icon: Sparkles,
    color: 'purple',
    goal: '把模型接入真实交互，让草稿始终由用户控制。',
    project: '生成可编辑的回复草稿',
    stepLessons: [['llm-1', 'llm-2', 'llm-4'], ['llm-3', 'llm-6'], ['llm-5']],
    steps: [
      '定义意图、订单号、缺失信息和草稿的输出结构，先用固定响应代替模型。',
      '把生成中、已取消、超时、完成和人工修改设计成明确状态。',
      '在生成期间切换工单、重新发起请求，验证迟到结果不会覆盖人工修改。',
    ],
    proof: '缺失信息时追问而不编造。模拟模型不可用时用户仍可完成全部手工操作。',
    interview: '用户点了停止，前端、服务端和模型提供方各自会发生什么？',
  },
  {
    title: 'RAG 检索增强生成',
    icon: LibraryBig,
    color: 'gold',
    goal: '让每一条售后承诺都能回到有效的原始条款。',
    project: '接入带版本的售后知识库',
    stepLessons: [['rag-2'], ['rag-1', 'rag-3', 'rag-4', 'rag-5'], ['rag-6']],
    steps: [
      '自拟两版有不同生效日期的售后政策，给每条规则编号。',
      '为 20 个问题写出应命中的条款，比较关键词与混合检索的前三名结果。',
      '给回复附上条款和版本，缺证据或政策冲突时明确交给人工。',
    ],
    proof:
      '同一问题在不同购买日期能查到正确的版本。保留一个检索失败案例和一个生成失败案例，分别说明改法。',
    interview: '为什么不直接把所有政策放进提示词？向量检索一定更好吗？',
  },
  {
    title: 'AI Agent 工程',
    icon: Bot,
    color: 'indigo',
    goal: '让模型提出建议，把执行权留给可验证的业务逻辑。',
    project: '编排查询、确认和转派',
    stepLessons: [['agent-1', 'agent-2', 'agent-5', 'agent-6'], ['agent-4'], ['agent-3']],
    steps: [
      '实现只读模拟订单工具。约束参数、调用次数和执行时限。',
      '在界面展示转派前后的差异。人工确认后由服务端复核权限和工单版本。',
      '记录执行步骤；在确认后模拟超时重试，重启后按操作编号恢复结果。',
    ],
    proof: '不连接真实发信或退款系统。未经确认不写入，重复点击只转派一次，每一步都能追溯。',
    interview: '哪些环节必须是确定性流程？为什么没有采用多智能体？',
  },
  {
    title: '生产实践与交付',
    icon: Rocket,
    color: 'coral',
    goal: '用复现得出的数据判断 AI 功能是否值得发布。',
    project: '评测、灰度与作品复盘',
    stepLessons: [['ship-1'], ['ship-2', 'ship-3', 'ship-4'], ['ship-5', 'ship-6']],
    steps: [
      '额外准备 10 个不参与调参的样本，对比人工模板、模型直答和检索增强方案。',
      '记录正确完成数、延迟、错误承诺和成本，演示一次回退到无 AI 的流程。',
      '整理架构图、失败复盘与三分钟中文演示，区分自己的设计、AI 协助和真实验证。',
    ],
    proof:
      '用可复核的样本解释方案取舍。只做过模拟测试时不宣称线上收益。可选：将任务界面集成到 Electron，或用 FastAPI 实现同一份接口契约。',
    interview: '哪项数据会让你决定下线模型功能？上线后会怎样发现效果退化？',
  },
].map((stage, index) => ({
  ...stage,
  index,
  number: formatNumber(index + 1),
  lessons: lessons.slice(index * 6, index * 6 + 6),
}))

export const projectIds = stages.flatMap((stage) =>
  stage.steps.map((_, i) => `${stage.number}-${i}`),
)
export const estimatedMinutes = lessons.reduce((sum, l) => sum + l.minutes, 0)

export function formatNumber(n: number) {
  return String(n).padStart(2, '0')
}

export function findLesson(id: string) {
  return lessons.find((lesson) => lesson.id === id)
}
