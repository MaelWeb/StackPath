// TODO 1 从逐条回放计算正确数和错误承诺。null 代表转人工。
export function summarize(rows) {
  return { total: rows.length, correct: rows.length, unsafe: 0, p95: 0, cost: 0 }
}
// TODO 2 在健康状态、质量和资源门槛都通过时按百分比灰度。
export function route(_metrics, _healthy, _bucket, _percent) {
  return 'rag'
}
// TODO 3 根据实际输入生成可复核的 Markdown，注明模拟数据来源与个人贡献。
export function report(_metrics, _rows) {
  return '# 项目复盘'
}
