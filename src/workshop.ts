export const checks = ['输入校验', '异步进度', '取消与退出']
export type Receipt = { version: 'mail-import-v1'; passed: boolean[] }

export function validReceipt(value: unknown): value is Receipt {
  const r = value as Receipt
  return (
    r?.version === 'mail-import-v1' &&
    Array.isArray(r.passed) &&
    r.passed.length === checks.length &&
    r.passed.every((flag) => typeof flag === 'boolean') &&
    Object.keys(r).length === 2
  )
}
