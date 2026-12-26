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
