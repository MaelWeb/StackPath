// TODO 1 按购买日期选择规则，验证日期格式和真实日历日期。
export function active(rules, _date) {
  return rules
}
// TODO 2 完成关键词基线与混合检索，拒绝零分候选。
export function search(rules, date, query, _mode = 'hybrid') {
  return active(rules, date)
    .filter((rule) => query.includes(rule.keyword))
    .slice(0, 3)
}
// TODO 3 回复附上条款编号与版本，证据不足或冲突时转人工。
export function answer(hits) {
  return { status: 'draft', text: hits[0]?.text ?? '符合规定。', citation: null }
}
export function grounded(_reply, _hits) {
  return true
}
