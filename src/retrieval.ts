const policies = [
  {
    id: 'R1',
    days: 7,
    from: '2024-01-01',
    until: '2025-01-01',
    vector: [1, 0],
    text: '耳机退货：签收后 7 天内可申请。',
  },
  {
    id: 'R2',
    days: 14,
    from: '2025-01-01',
    until: '2026-01-01',
    vector: [0.8, 0.6],
    text: '耳机退货：签收后 14 天内可申请。',
  },
]

export function retrieve(date: string, limit: number, byDate: boolean, misquote: boolean) {
  const query = [1, 0]
  const hits = policies
    .map((p) => ({
      ...p,
      score: p.vector[0] * query[0] + p.vector[1] * query[1],
      valid: p.from <= date && date < p.until,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
  const ranked = byDate ? hits.filter((hit) => hit.valid) : hits
  const source = ranked[0]
  const days = source && (misquote ? 30 : source.days)
  const answer = source
    ? `签收后 ${days} 天内可申请，第 10 天${days >= 10 ? '仍在期限内' : '已超过期限'}。[${source.id}]`
    : '缺少有效条款，转人工核实。'
  let feedback = '回答与购买日期对应的条款一致。'
  if (!source || !source.valid)
    feedback = '检索问题：没有选中当期条款。先检查召回数量和日期过滤，证据不足时应转人工。'
  else if (source.days !== days)
    feedback = '生成问题：条款正确，但回答中的天数没有依据。检查引用与承诺是否一致。'
  return { query, hits, ranked, source, answer, feedback }
}
