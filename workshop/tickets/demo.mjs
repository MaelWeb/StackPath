import { start, validate } from '../reference.mjs'
import inbox from '../inbox.json' with { type: 'json' }
import { withDatabase } from './database.mjs'

const store = await import(
  process.argv.includes('--reference') ? './solution.mjs' : './starter.mjs'
)
const error = validate(inbox)
if (error) throw new Error(error)

await withDatabase(async (db, restart) => {
  await store.setup(db)
  const batch = start(inbox, {
    read: (mail) => store.deliver(db, 'A', mail),
    log: (e) => console.log(e.status, e.count, '/', e.total),
  })
  await batch.done
  if (batch.job.status !== 'done') throw new Error('导入失败，请运行 npm test 查看失败用例')
  const mail = inbox[1]
  const original = (
    await db.query('SELECT id FROM tickets WHERE org=$1 AND message=$2', ['A', mail.id])
  ).rows[0]
  console.log('第一批已提交，模拟响应丢失。数据库内的原工单编号', original.id)
  db = await restart()
  const retries = await Promise.all([1, 2].map(() => store.deliver(db, 'A', mail)))
  console.log(
    '重启后重发两次，返回编号',
    retries.map((t) => t.id),
  )
  const actors = ['小陈', '小林']
  const claims = await Promise.all(actors.map((actor) => store.claim(db, 'A', original.id, actor)))
  console.log(
    '认领成功',
    actors.filter((_, i) => claims[i]),
  )
  console.log('组织 B 查看 A 的工单', await store.find(db, 'B', original.id))
  console.table((await db.query('SELECT * FROM tickets ORDER BY id')).rows)
  console.table((await db.query('SELECT * FROM events ORDER BY created_at')).rows)
})
