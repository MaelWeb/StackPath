// 只改这个文件。先运行 node check.mjs，逐项修复失败用例。
export function validate(mails) {
  // TODO 1 按 README 校验数组和每封邮件，返回第一条错误消息。
  return Array.isArray(mails) ? '' : '需要邮件数组'
}

export function start(mails, { read, log }) {
  const job = { id: crypto.randomUUID(), total: mails.length, count: 0, status: 'running' }
  // TODO 2 等待读取成功后再计数。把异步过程放进 done，立即返回任务句柄。
  for (const mail of mails) {
    read(mail)
    job.count++
  }
  job.status = 'done'
  log(job)
  // TODO 3 让取消信号到达正在进行的读取，统一记录终态。
  return { job, done: Promise.resolve(), cancel() {} }
}
