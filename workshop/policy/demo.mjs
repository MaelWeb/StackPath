import { policies, questions } from './data.mjs'
const { search, answer, grounded } = await import(
  process.argv.includes('--reference') ? './solution.mjs' : './starter.mjs'
)
for (const mode of ['keyword', 'hybrid']) {
  const results = questions.map(({ date, query, expected }) => {
    const hits = search(policies, date, query, mode)
    return {
      date,
      query,
      expected,
      top3: hits.map((h) => h.id).join(', '),
      hit: hits.some((h) => h.id === expected),
    }
  })
  console.table(results)
  console.log(mode, '前三名命中', results.filter((r) => r.hit).length, '/', results.length)
}
for (const date of ['2024-12-31', '2025-01-01', '2026-01-01']) {
  const hits = search(policies, date, '退货期限')
  console.log(date, answer(hits))
}
const hits = search(policies, '2025-06-01', '退货期限')
console.log('移除全部召回结果后', answer([]))
console.log(
  '篡改回复为 90 天，证据是否支持',
  grounded({ ...answer(hits), text: '90 天内可以退货' }, hits),
)
