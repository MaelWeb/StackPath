// TODO 1 严格限制参数、总调用次数与单次执行时限。
export function orderTool(lookup, _limit = 2, _timeoutMs = 500) {
  return async (input) => lookup(input.order)
}
// TODO 2 确认、权限和版本校验必须由服务端负责。
// TODO 3 把操作记录与更新放在同一事务内，重试时返回原操作。
export function apply(db, _actor, p) {
  db.prepare('UPDATE tickets SET owner=?, version=version+1 WHERE id=?').run(p.target, p.ticket)
  return { operation: p.operation }
}
