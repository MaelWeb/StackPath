export const kits = {
  '01': {
    title: '邮件导入',
    version: 'mail-import-v1',
    field: 'receipt',
    checks: ['输入校验', '异步进度', '取消与退出'],
    file: 'mail-workshop.zip',
    result: 'result.json',
  },
  '02': {
    title: '工单系统',
    version: 'tickets-v1',
    field: 'ticketReceipt',
    checks: ['组织隔离', '去重与事务', '并发认领与重启'],
    file: 'tickets-workshop.zip',
    result: 'tickets-result.json',
  },
  '03': {
    title: '回复草稿',
    version: 'drafts-v1',
    field: 'draftReceipt',
    file: 'drafts-workshop.zip',
    result: 'drafts-result.json',
    checks: ['结构化追问', '流式状态', '迟到保护'],
    heading: '草稿生成到一半，你修改了正文',
    description:
      '切换两张工单，模拟超时或服务不可用。用本机 SSE 流观察消息顺序，确保旧请求无法覆盖人工回复。',
    demo: 'node drafts/server.mjs',
    check: 'node drafts/check.mjs',
    source: 'drafts/starter.mjs',
    lab: 'llm-5',
    experiment: '流式草稿与取消',
  },
  '04': {
    title: '售后知识库',
    version: 'policy-v1',
    field: 'policyReceipt',
    file: 'policy-workshop.zip',
    result: 'policy-result.json',
    checks: ['版本边界', '检索评测', '引用与拒答'],
    heading: '同一封来信，为何适用两种退货期限？',
    description:
      '用 20 个标注问题比较关键词与混合检索。切换购买日期，观察条款、引用与转人工条件。所有政策和向量均为本地模拟。',
    demo: 'node policy/demo.mjs',
    check: 'node policy/check.mjs',
    source: 'policy/starter.mjs',
    lab: 'rag-6',
    experiment: '政策检索与引用',
  },
  '05': {
    title: '审批转派',
    version: 'agent-v1',
    field: 'agentReceipt',
    file: 'agent-workshop.zip',
    result: 'agent-result.json',
    checks: ['工具边界', '审批与版本', '重试与恢复'],
    heading: '转派已提交，但页面没有收到响应',
    description:
      '从只读订单工具开始，在本地审批页核对变更。分别撤销权限、改变工单版本和模拟响应丢失，检查 SQLite 操作记录。',
    demo: 'node agent/server.mjs',
    check: 'node agent/check.mjs',
    source: 'agent/starter.mjs',
    lab: 'agent-4',
    experiment: '转派与重试',
  },
  '06': {
    title: '评测交付',
    version: 'release-v1',
    field: 'releaseReceipt',
    file: 'release-workshop.zip',
    result: 'release-result.json',
    checks: ['评测统计', '灰度与降级', '作品复盘'],
    heading: '正确率达标，为什么还要回退？',
    description:
      '回放 10 个独立样本，比较模板、模拟模型直答与检索增强的成本、延迟和错误承诺。生成 Markdown 复盘，演练故障时的人工回退。',
    demo: 'node release/demo.mjs',
    check: 'node release/check.mjs',
    source: 'release/starter.mjs',
    lab: 'ship-4',
    experiment: '灰度与降级',
  },
} as const

export type KitStage = keyof typeof kits
export const kitStages = Object.keys(kits) as KitStage[]
export type Receipt = { version: (typeof kits)[KitStage]['version']; passed: boolean[] }
export function validReceipt(value: unknown, stage: KitStage = '01'): value is Receipt {
  const r = value as Receipt
  const kit = kits[stage]
  return (
    r?.version === kit.version &&
    Array.isArray(r.passed) &&
    r.passed.length === kit.checks.length &&
    r.passed.every((flag) => typeof flag === 'boolean') &&
    Object.keys(r).length === 2
  )
}

export type Reports = Partial<Record<(typeof kits)[KitStage]['field'], Receipt>>
export function parseReports(data: Reports) {
  const reports: Reports = {}
  for (const stage of kitStages) {
    const { field } = kits[stage]
    const report = data[field]
    if (report === undefined) continue
    if (!validReceipt(report, stage)) throw new Error('备份格式不正确')
    reports[field] = report
  }
  return reports
}
