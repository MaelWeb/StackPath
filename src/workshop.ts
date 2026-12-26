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
