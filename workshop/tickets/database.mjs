import EmbeddedPostgres from 'embedded-postgres'
import pg from 'pg'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'node:net'
import { once } from 'node:events'

// 只启动本次练习自己的实例，不读取或修改开发者已有的数据库。
const host = '127.0.0.1'
async function freePort() {
  const server = createServer()
  server.listen(0, host)
  await once(server, 'listening')
  const { port } = server.address()
  await new Promise((resolve) => server.close(resolve))
  return port
}

export async function withDatabase(work) {
  const port = await freePort()
  const dir = await mkdtemp(join(tmpdir(), 'stackpath-pg-'))
  const connection = {
    host,
    port,
    user: 'learner',
    password: crypto.randomUUID(),
    database: 'postgres',
  }
  const cluster = new EmbeddedPostgres({
    port,
    user: connection.user,
    password: connection.password,
    databaseDir: dir,
    persistent: true,
    authMethod: 'scram-sha-256',
    initdbFlags: ['--encoding=UTF8', '--locale=C'],
    postgresFlags: ['-h', host, '-c', 'unix_socket_directories=', '-c', 'lc_messages=C'],
    onLog: (message) => {
      if (process.env.PG_DEBUG) console.log(message)
    },
  })
  let pool
  const clients = new Set()
  async function open() {
    await cluster.start()
    pool = new pg.Pool({
      ...connection,
      ssl: false,
      statement_timeout: 5000,
      connectionTimeoutMillis: 5000,
    })
    pool.on('connect', (client) => clients.add(client))
    pool.on('remove', (client) => clients.delete(client))
    return pool
  }
  async function close() {
    await pool.end()
    // pg-pool 清空池后，空闲连接可能仍在断开。等最后一个连接关闭再停库。
    while (clients.size) await once(pool, 'remove')
    await cluster.stop()
    pool = undefined
  }
  async function restart() {
    await close()
    return open()
  }
  try {
    await cluster.initialise()
    return await work(await open(), restart)
  } finally {
    if (pool) await close()
    await rm(dir, { recursive: true, force: true })
  }
}

export async function transaction(pool, work) {
  const db = await pool.connect()
  try {
    await db.query('BEGIN')
    const result = await work(db)
    await db.query('COMMIT')
    return result
  } catch (error) {
    await db.query('ROLLBACK')
    throw error
  } finally {
    db.release()
  }
}
