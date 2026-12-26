export function validate(mails) {
  if (!Array.isArray(mails) || mails.length < 1 || mails.length > 100) return '需要 1 到 100 封邮件'
  for (const [index, mail] of mails.entries()) {
    for (const field of ['id', 'subject']) {
      const text = mail?.[field]
      if (typeof text !== 'string' || !text.trim() || text.length > 80) {
        return `第 ${index + 1} 封邮件的 ${field} 应为非空字符串，最多 80 个字符`
      }
    }
  }
  return ''
}

export function start(mails, { read, log }) {
  const job = { id: crypto.randomUUID(), total: mails.length, count: 0, status: 'running' }
  const controller = new AbortController()
  const { signal } = controller
  const started = Date.now()
  function record(reason) {
    log({ ...job, elapsedMs: Date.now() - started, reason })
  }
  async function run() {
    try {
      for (const mail of mails) {
        signal.throwIfAborted()
        await read(mail, signal)
        signal.throwIfAborted()
        job.count++
        record('read')
      }
      job.status = 'done'
      record('complete')
    } catch {
      job.status = signal.aborted ? 'cancelled' : 'failed'
      record(signal.aborted ? signal.reason : 'read-error')
    }
  }
  return {
    job,
    done: run(),
    cancel(reason = 'user') {
      if (job.status === 'running') controller.abort(reason)
    },
  }
}
