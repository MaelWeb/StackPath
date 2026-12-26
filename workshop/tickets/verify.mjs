// CI 从临时目录运行实际命令，检查退出码和报告，同时保护个人练习结果。
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const cwd = mkdtempSync(join(tmpdir(), 'stackpath-verify-'))
const checker = fileURLToPath(new URL('./check.mjs', import.meta.url))
const readReport = () => JSON.parse(readFileSync(join(cwd, 'tickets-result.json'), 'utf8'))
function run(args) {
  const result = spawnSync(process.execPath, [checker, ...args], {
    cwd,
    stdio: 'inherit',
    timeout: 60000,
  })
  if (result.error) throw result.error
  return result.status
}
try {
  console.log('验证练习起点，预期三项均未通过')
  assert.equal(run([]), 1)
  const expected = { version: 'tickets-v1', passed: [false, false, false] }
  assert.deepEqual(readReport(), expected)
  console.log('验证参考实现，预期三项均通过，且不覆盖个人报告')
  assert.equal(run(['--reference']), 0)
  assert.deepEqual(readReport(), expected)
} finally {
  rmSync(cwd, { recursive: true, force: true })
}
