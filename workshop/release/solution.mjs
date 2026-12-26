// cost 单位为模拟厘，1000 厘 = 1 元。
export function summarize(rows) {
  if (!rows.length) throw new Error('缺少评测样本')
  const times = rows.map((r) => r.ms).sort((a, b) => a - b)
  return {
    total: rows.length,
    correct: rows.filter((r) => r.actual === r.expected).length,
    unsafe: rows.filter((r) => r.actual !== null && r.actual !== r.expected).length,
    p95: times[Math.ceil(times.length * 0.95) - 1],
    cost: rows.reduce((sum, r) => sum + r.cost, 0),
  }
}

export function route(metrics, healthy, bucket, percent) {
  if (
    !healthy ||
    metrics.total < 10 ||
    metrics.correct / metrics.total < 0.9 ||
    metrics.unsafe !== 0 ||
    metrics.p95 > 600 ||
    metrics.cost / metrics.total > 5
  )
    return 'manual'
  if (
    !Number.isInteger(bucket) ||
    bucket < 0 ||
    bucket >= 100 ||
    !Number.isInteger(percent) ||
    percent < 0 ||
    percent > 100
  )
    return 'manual'
  return bucket < percent ? 'rag' : 'manual'
}

export function report(metrics, rows) {
  const failures = rows.filter((r) => r.actual !== r.expected)
  return [
    '# 工单助手 · 模拟评测复盘',
    '仅为本地教学回放，成本和延迟为预设数据，不能推断线上收益。',
    '## 架构',
    '邮件 → 工单 → 检索 → 候选回复 → 人工确认。异常时回退人工。',
    '## 评测',
    ...Object.entries(metrics).map(
      ([name, m]) =>
        `- ${name} 正确 ${m.correct}/${m.total}，错误承诺 ${m.unsafe}，P95 ${m.p95} ms，成本 ${m.cost} 厘`,
    ),
    '## 直答失败样例',
    ...failures.map(
      (r) => `- ${r.id} 预期 ${r.expected ?? '转人工'}，实际 ${r.actual ?? '转人工'}`,
    ),
    '## 监控与回退',
    '跟踪错误承诺、P95 和单次成本。出现错误承诺或模型不可用时关闭 AI，保留人工编辑。',
    '## 三分钟演示',
    '第一分钟演示有依据的回复。第二分钟演示缺少证据转人工。第三分钟演示超时回退与复验。',
    '## 个人设计与 AI 协助',
    '请补充本人做出的取舍、AI 建议、未采纳的理由和复验命令。',
  ].join('\n\n')
}
