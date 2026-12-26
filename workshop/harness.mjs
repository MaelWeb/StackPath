import { writeFileSync } from 'node:fs'

// 每个里程碑三项独立验收。参考实现不写入个人报告。
export async function verify(directory, version, tests) {
  const reference = process.argv.includes('--reference')
  const source = new URL(reference ? './solution.mjs' : './starter.mjs', directory)
  const implementation = await import(source.href)
  const passed = []
  for (const [label, run] of Object.entries(tests)) {
    let timer
    try {
      await Promise.race([
        Promise.resolve().then(() => run(implementation)),
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error('验收超时')), 5000)
        }),
      ])
      console.log('通过', label)
      passed.push(true)
    } catch (error) {
      console.error('未通过', label, error.message)
      passed.push(false)
    } finally {
      clearTimeout(timer)
    }
  }
  if (!reference) {
    const name = version.replace(/-v\d+$/, '') + '-result.json'
    writeFileSync(name, JSON.stringify({ version, passed }))
    console.log('已生成', name)
  }
  if (!passed.every(Boolean)) process.exitCode = 1
}
