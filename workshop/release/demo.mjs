import { writeFileSync } from 'node:fs'
import { replay } from './fixtures.mjs'
const reference = process.argv.includes('--reference')
const { summarize, route, report } = await import(reference ? './solution.mjs' : './starter.mjs')
const metrics = {}
for (const mode of ['template', 'direct', 'rag']) {
  const rows = replay(mode)
  console.log(mode)
  console.table(rows)
  metrics[mode] = summarize(rows)
}
console.table(metrics)
for (const healthy of [true, false]) {
  console.log(healthy ? '服务正常，灰度 10%' : '服务不可用，检查是否全部转人工')
  console.table(
    [0, 9, 10, 99].map((bucket) => ({ bucket, mode: route(metrics.rag, healthy, bucket, 10) })),
  )
}
const file = reference ? 'reference-report.md' : 'release-report.md'
writeFileSync(file, report(metrics, replay('direct')))
console.log('已生成', file)
