export function active(rules, date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return []
  const time = Date.parse(date)
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== date) return []
  return rules.filter((rule) => rule.from <= date && date < rule.until)
}

export function search(rules, date, query, mode = 'hybrid') {
  const candidates = active(rules, date)
  // 词面命中 + 本地概念向量余弦。一个概念对应一组同义词，未命中的问题不补零分结果。
  const concepts = [...new Map(candidates.map((rule) => [rule.keyword, rule.terms])).entries()]
  const hits = concepts
    .filter(([, terms]) => terms.some((term) => query.includes(term)))
    .map(([key]) => key)
  return candidates
    .map((rule) => {
      const exact = Number(query.includes(rule.keyword))
      const semantic = hits.includes(rule.keyword) ? 1 / Math.sqrt(hits.length) : 0
      return { ...rule, score: exact + (mode === 'hybrid' ? semantic : 0) }
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
    .slice(0, 3)
}

export function answer(hits) {
  // 只有一个清晰来源时才允许给出承诺。多个候选先转人工判断。
  if (hits.length !== 1)
    return { status: 'manual', text: '缺少唯一有效依据，转人工核实。', citation: null }
  const source = hits[0]
  return {
    status: 'draft',
    text: source.text,
    citation: { id: source.id, version: source.version },
  }
}

export function grounded(reply, hits) {
  return (
    hits.length === 1 &&
    reply.status === 'draft' &&
    reply.citation?.id === hits[0].id &&
    reply.citation.version === hits[0].version &&
    reply.text === hits[0].text
  )
}
