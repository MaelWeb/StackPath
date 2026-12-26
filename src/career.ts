import { stages } from './content/course.ts'
import { kits, kitStages, type Reports } from './workshop.ts'

export type CareerData = Record<string, string>
export const profiles = [
  {
    focus: '全链路交付',
    order: ['01', '02', '03', '06', '04', '05'],
    question: '从浏览器发起请求到写入数据库，哪一步失败会留下不一致的状态？',
  },
  {
    focus: '生成式交互',
    order: ['03', '01', '05', '06', '04', '02'],
    question: '界面如何让用户看到当前状态，并随时接管操作？',
  },
  {
    focus: '工具与决策边界',
    order: ['05', '04', '06', '03', '02', '01'],
    question: '哪些决定能交给模型，哪些必须由业务代码复核？',
  },
]
export const skills = [
  {
    name: '后端与异步任务',
    terms: ['Node.js', 'NodeJS', '后端', '并发', 'Stream', 'SSE', '接口'],
    ask: '服务已收到取消请求，为什么下游仍可能继续工作？',
    proof: '用两批同时导入的日志，说明取消信号传到了哪里。',
  },
  {
    name: '数据一致性',
    terms: ['SQL', '数据库', '事务', '幂等', 'Redis', '多租户'],
    ask: '如果应用多开一个实例，进程内锁还够用吗？',
    proof: '用唯一约束、条件更新和一次失败回滚解释并发行为。',
  },
  {
    name: '大模型与交互',
    terms: ['大模型', 'LLM', 'AI SDK', '流式', 'React', '交互', '提示词'],
    ask: '取消请求后用户立即切换工单，你如何复现旧消息覆盖问题？',
    proof: '展示迟到片段与手动接管的测试，解释候选区和正文的区别。',
  },
  {
    name: '检索与知识库',
    terms: ['RAG', '向量', '检索', '知识库', 'Embedding'],
    ask: '如果成本增加三倍，什么数据能支持你保留这套检索方案？',
    proof: '对照同一问题的召回候选、适用日期、最终引用和成本。',
  },
  {
    name: '工具调用与审批',
    terms: ['Agent', '智能体', '工作流', '工具调用', 'MCP', '审批'],
    ask: '确认之后权限发生了变化，服务端怎么发现？重复请求会怎样？',
    proof: '对照工单版本、审批记录和操作编号，展示一次重试。',
  },
  {
    name: '评测与发布',
    terms: ['评测', '部署', '灰度', '监控', '成本', 'Tracing', 'Docker'],
    ask: '如何设计一次能复现的灰度回退演练？',
    proof: '说明样本来源、错误承诺、延迟、成本和触发回退的条件。',
  },
]
export function matchTerms(text: string, stageIndex: number) {
  const normalized = text.toLowerCase()
  return skills[stageIndex].terms.filter((term) => normalized.includes(term.toLowerCase()))
}
export const fields = [
  ['problem', '业务约束', '谁在处理什么问题？哪些操作必须人工确认？'],
  ['design', '个人设计', '列出自己做出的决定、放弃的方案和取舍。'],
  ['failure', '失败复盘', '怎样复现？根因在哪里？修复后跑了哪些用例？'],
  ['metrics', '评测与限制', '哪些数据来自本地回放？样本量与观察结果是什么？'],
  ['assistance', 'AI 协助', '工具做过什么？你如何核查、修改或拒绝建议？'],
  ['resume', '简历项目描述', '用约束、行动和可复验结果写一句话，注明模拟范围。'],
  ['minute1', '第 1 分钟 · 正常处理', '从邮件到带引用的草稿，说明设计取舍。'],
  ['minute2', '第 2 分钟 · 证据不足', '演示缺失信息时追问或交给人工。'],
  ['minute3', '第 3 分钟 · 超时恢复', '演示取消、重试与降级，指出仍未验证的边界。'],
] as const
export function stageSummary(data: Reports & { tasks: string[] }, number: string) {
  const stage = kitStages.find((id) => id === number)!
  const kit = kits[stage]
  const report = data[kit.field]
  const checked = data.tasks.filter((id) => id.startsWith(number + '-')).length
  return (
    '手动完成 ' +
    checked +
    '/3 · ' +
    (report ? '本地自测 ' + report.passed.filter(Boolean).length + '/3 通过' : '未导入自测')
  )
}
export function portfolio(data: Reports & { tasks: string[]; career?: CareerData }) {
  const form = data.career ?? {}
  // 导出只采用作品栏中显式填写的字段。岗位原文、面试草稿和其他笔记保留在本地。
  const value = (key: string) => form[key]?.trim() || '待补充'
  const lines = [
    '# 智能邮件工单助手',
    '工程练习 · 使用模拟邮件和本机服务。自测报告由学习者导入，不能作为生产业绩证明。',
    '## 参考架构（各阶段独立演练）',
    '```mermaid\nflowchart LR\n  A[邮件导入] --> B[工单]\n  B --> C[候选草稿]\n  D[政策检索] --> C\n  C --> E[人工确认]\n  E --> F[工具执行]\n  G[评测与回退] -.-> C\n```',
  ]
  for (const [key, title] of fields.slice(0, 6)) lines.push('## ' + title, value(key))
  lines.push('## 分阶段证据')
  for (const s of stages)
    lines.push(
      '### ' + s.number + ' · ' + s.project,
      stageSummary(data, s.number),
      value('proof-' + s.number),
    )
  lines.push('## 三分钟演示')
  for (const [key, title] of fields.slice(6)) lines.push('### ' + title, value(key))
  return lines.join('\n\n') + '\n'
}
