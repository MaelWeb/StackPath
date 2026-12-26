import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import inbox from '../inbox.json' with { type: 'json' }
import { withDatabase } from './database.mjs'

export async function check(store) {
  return withDatabase(async (db, restart) => {
    const passed = []
    async function verify(name, work) {
      try {
        await work()
        passed.push(true)
        console.log('通过', name)
      } catch (error) {
        passed.push(false)
        console.log('未通过', name, error.message)
      }
    }
    await store.setup(db)

    await verify('组织隔离', async () => {
      const a = await store.deliver(db, 'A', inbox[0])
      const b = await store.deliver(db, 'B', inbox[0])
      assert.notEqual(a.id, b.id, '不同组织可使用相同邮件号')
      assert.equal((await store.find(db, 'A', a.id))?.message, inbox[0].id)
      assert.equal(await store.find(db, 'B', a.id), null, '查询时需要校验组织')
      assert.equal(await store.claim(db, 'B', a.id, '小林'), false, '其他组织不能认领')
      assert.equal((await store.find(db, 'A', a.id)).owner, null)
      await assert.rejects(
        db.query("INSERT INTO events(org,ticket,action) VALUES ('B',$1,'created')", [a.id]),
        { code: '23503' },
        '日志外键应包含组织与工单编号',
      )
      await assert.rejects(
        db.query("INSERT INTO tickets(org,message) VALUES ('B','missing')"),
        { code: '23503' },
        '工单必须引用本组织的邮件',
      )
    })

    await verify('去重与事务', async () => {
      const mail = inbox[1]
      const [a, b] = await Promise.all([store.deliver(db, 'A', mail), store.deliver(db, 'A', mail)])
      assert.equal(a.id, b.id, '同时投递要复用同一工单')
      for (const table of ['emails', 'tickets']) {
        const rows = await db.query(`SELECT * FROM ${table} WHERE org=$1 AND message=$2`, [
          'A',
          mail.id,
        ])
        assert.equal(rows.rowCount, 1, `${table} 中应只有一条记录`)
      }
      await assert.rejects(
        db.query("INSERT INTO tickets(org,message) VALUES ('A',$1)", [mail.id]),
        { code: '23505' },
        '数据库应阻止重复工单',
      )
      const created = await db.query("SELECT * FROM events WHERE ticket=$1 AND action='created'", [
        a.id,
      ])
      assert.equal(created.rowCount, 1, '重复投递不能重复记账')

      // 模拟日志写入失败，验证业务变更与日志在同一事务内。
      await db.query(
        "ALTER TABLE events ADD CONSTRAINT reject_write CHECK (actor IS DISTINCT FROM '故障注入')",
      )
      await assert.rejects(store.claim(db, 'A', a.id, '故障注入'), { code: '23514' })
      assert.equal((await store.find(db, 'A', a.id)).owner, null, '日志失败时必须回滚认领')
    })

    await verify('并发认领与重启', async () => {
      const mail = inbox[2]
      const ticket = await store.deliver(db, 'A', mail)
      const people = ['小陈', '小林']
      const wins = await Promise.all(
        people.map((person) => store.claim(db, 'A', ticket.id, person)),
      )
      const holder = people[wins.indexOf(true)]
      db = await restart()
      const retry = await store.deliver(db, 'A', mail)
      assert.equal(wins.filter(Boolean).length, 1, '两个请求只能有一个认领成功')
      assert.equal(retry.id, ticket.id, '响应丢失后，重启重试应返回原工单')
      assert.equal(retry.owner, holder, '重投不应覆盖认领人')
      assert.equal(await store.claim(db, 'A', ticket.id, '第三人'), false)
      const events = await db.query(
        "SELECT actor FROM events WHERE org='A' AND ticket=$1 AND action='claimed'",
        [ticket.id],
      )
      assert.deepEqual(events.rows, [{ actor: holder }], '仅成功认领产生一条操作记录')
    })
    return passed
  })
}

if (import.meta.main) {
  const reference = process.argv.includes('--reference')
  const store = await import(reference ? './solution.mjs' : './starter.mjs')
  const passed = await check(store)
  if (!reference) {
    writeFileSync('tickets-result.json', JSON.stringify({ version: 'tickets-v1', passed }))
    console.log('已生成 tickets-result.json，可导入阶段 02。')
  }
  // 数据库与连接已关闭，报告已同步写入。显式退出以免数据库依赖的 beforeExit 覆盖失败码。
  if (!passed.every(Boolean)) process.exit(1)
}
