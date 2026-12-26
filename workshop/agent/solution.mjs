// 每次任务有独立的工具预算。只读工具只接受一个已知参数。
export function orderTool(lookup, limit = 2, timeoutMs = 500) {
  let calls = 0
  return async (input) => {
    if (
      !input ||
      typeof input.order !== 'string' ||
      !/^O-\d+$/.test(input.order) ||
      Object.keys(input).length !== 1
    )
      throw new Error('参数无效')
    if (calls >= limit) throw new Error('预算耗尽')
    calls++
    const controller = new AbortController()
    let timer
    try {
      const deadline = new Promise((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error('工具超时'))
          controller.abort()
        }, timeoutMs)
      })
      return await Promise.race([lookup(input.order, controller.signal), deadline])
    } finally {
      clearTimeout(timer)
    }
  }
}

export function apply(db, actor, p) {
  if (p.confirmed !== true || !actor.canAssign) throw new Error('没有确认或权限')
  if (
    !p.operation ||
    p.ticket !== 'T42' ||
    !['一线客服', '售后专员'].includes(p.target) ||
    p.previous === p.target
  )
    throw new Error('操作无效')
  db.exec('BEGIN IMMEDIATE')
  try {
    const old = db.prepare('SELECT * FROM actions WHERE operation=?').get(p.operation)
    if (old) {
      if (
        old.actor !== actor.id ||
        old.ticket !== p.ticket ||
        old.target !== p.target ||
        old.previous !== p.previous ||
        old.version !== p.version
      )
        throw new Error('编号冲突')
      db.exec('COMMIT')
      return old
    }
    const changed = db
      .prepare('UPDATE tickets SET owner=?, version=version+1 WHERE id=? AND owner=? AND version=?')
      .run(p.target, p.ticket, p.previous, p.version)
    if (!changed.changes) throw new Error('版本冲突')
    db.prepare('INSERT INTO actions VALUES(?,?,?,?,?,?)').run(
      p.operation,
      actor.id,
      p.ticket,
      p.previous,
      p.target,
      p.version,
    )
    const result = db.prepare('SELECT * FROM actions WHERE operation=?').get(p.operation)
    db.exec('COMMIT')
    return result
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}
