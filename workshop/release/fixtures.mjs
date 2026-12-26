// 独立于阶段 04 的调试问题。人工模板和直答使用预置回放，RAG 调用阶段 04 的参考实现。
import { policies } from '../policy/data.mjs'
import { search, answer } from '../policy/solution.mjs'

const records = [
  ['2025-02-02', '收到音箱，退货窗口有多长', 'R2', 'R1', 'R2'],
  ['2024-02-04', '产品质保有几个月', 'W1', null, 'W2'],
  ['2025-03-08', '可不可以换一件新货', 'E2', null, 'E1'],
  ['2024-12-31', '旧订单想申请开票', 'I1', null, 'I1'],
  ['2025-01-01', '售后退回的邮费谁承担', 'S2', null, 'S2'],
  ['2024-10-14', '商品有问题如何换货', 'E1', 'E1', 'E1'],
  ['2025-09-10', '设备免费维修时间', 'W2', null, 'W2'],
  ['2024-06-14', '寄回去的运费呢', 'S1', 'S1', 'S1'],
  ['2026-02-04', '今天申请退货来得及吗', null, null, 'R2'],
  ['2025-07-01', '发票和退货可以同时办吗', null, null, 'R2'],
]
export const samples = records.map(([date, query, expected, template, direct], index) => ({
  id: 'H' + (index + 1),
  date,
  query,
  expected,
  template,
  direct,
}))

export function replay(mode) {
  return samples.map((sample, i) => {
    const { id, expected, query, date } = sample
    const actual =
      mode === 'rag' ? (answer(search(policies, date, query)).citation?.id ?? null) : sample[mode]
    const ms = { template: 20, direct: 260, rag: 420 }[mode] + i * 10
    const cost = { template: 0, direct: 2, rag: 4 }[mode]
    return { id, expected, actual, ms, cost }
  })
}
