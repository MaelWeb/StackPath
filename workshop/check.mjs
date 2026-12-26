import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import inbox from './inbox.json' with { type: 'json' }

export async function check({ validate, start }) {
  const checks = []
  async function verify(name, test) {
    let timer
    try {
      const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('验收超时，请检查 done 是否能结束')), 3000)
      })
      await Promise.race([test(), timeout])
      checks.push({ name, pass: true })
    } catch (error) {
      checks.push({ name, pass: false, error: error.message })
    } finally {
      clearTimeout(timer)
    }
  }
  const log = () => {}
  await verify('输入校验', () => {
    assert.equal(validate(inbox), '')
    assert.equal(validate([inbox[0]]), '')
    assert.equal(validate(Array(100).fill({ id: 'M', subject: '退'.repeat(80) })), '')
    for (const invalid of [
      null,
      [],
      Array(101).fill(inbox[0]),
      [{}],
      [{ id: 'M' }],
      [{ subject: '退货' }],
      [inbox[0], { id: 'M', subject: ' ' }],
      [{ id: 'M', subject: '退'.repeat(81) }],
    ]) {
      assert.ok(validate(invalid)?.trim(), '非法邮件应返回具体错误，包括缺字段和超长输入')
    }
  })
  await verify('异步进度', async () => {
    const first = Promise.withResolvers()
    const second = Promise.withResolvers()
    const reads = []
    const { job, done } = start(inbox.slice(0, 2), {
      read: (mail) => {
        reads.push(mail.id)
        return reads.length === 1 ? first.promise : second.promise
      },
      log,
    })
    assert.ok(job.id)
    assert.equal(typeof done?.then, 'function', 'done 应为 Promise')
    assert.equal(job.status, 'running', '读取还未结束，任务应处于 running')
    assert.equal(job.count, 0)
    assert.equal(job.total, 2)
    first.resolve()
    await new Promise((resolve) => setImmediate(resolve))
    assert.equal(job.count, 1, '每读完一封才更新进度')
    assert.deepEqual(reads, ['M41', 'M42'])
    second.resolve()
    await done
    assert.equal(job.count, 2)
    assert.equal(job.status, 'done')
  })
  await verify('取消与退出', async () => {
    for (const reason of ['user', 'shutdown']) {
      const events = []
      const signals = []
      const task = start(inbox, {
        read: (_, signal) => {
          signals.push(signal)
          return Promise.resolve()
        },
        log: (e) => events.push(e),
      })
      task.cancel(reason)
      await task.done
      assert.equal(signals.length, 1, '取消后不应继续读取下一封')
      assert.equal(signals[0]?.aborted, true, '将取消信号传入 read')
      assert.equal(task.job.status, 'cancelled')
      assert.equal(task.job.count, 0)
      assert.equal(events.at(-1)?.reason, reason)
      assert.equal(events.at(-1)?.id, task.job.id)
      assert.ok(events.at(-1)?.elapsedMs >= 0)
    }
  })
  return checks
}

if (import.meta.main) {
  const reference = process.argv.includes('--reference')
  const implementation = await import(reference ? './reference.mjs' : './starter.mjs')
  const checks = await check(implementation)
  for (const c of checks) console.log(c.pass ? '通过' : '未通过', c.name, c.error ?? '')
  if (!reference) {
    writeFileSync(
      'result.json',
      JSON.stringify({ version: 'mail-import-v1', passed: checks.map((c) => c.pass) }),
    )
    console.log('已生成 result.json，可导入栈途实战页。')
  }
  if (checks.some((c) => !c.pass)) process.exitCode = 1
}
