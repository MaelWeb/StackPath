// 故意有缺陷的起点。只改此文件，transaction(pool, async db => ...) 已在 database.mjs 提供。
export async function setup(pool) {
  // TODO 1 补齐组织内唯一约束和带组织的外键，防止跨组织引用。
  await pool.query(`
    CREATE TABLE emails (org text NOT NULL, message text NOT NULL, subject text NOT NULL);
    CREATE TABLE tickets (
      id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      org text NOT NULL, message text NOT NULL, owner text
    );
    CREATE TABLE events (
      org text NOT NULL, ticket int NOT NULL, action text NOT NULL, actor text,
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `)
}

export async function find(db, org, id) {
  // TODO 1 查询必须限定组织。
  const { rows } = await db.query('SELECT * FROM tickets WHERE id=$1', [id])
  return rows[0] ?? null
}

export async function deliver(pool, org, mail) {
  // TODO 2 同时投递也只能写入一次，重试时返回原工单。日志和业务写入应在同一事务内。
  await pool.query('INSERT INTO emails VALUES ($1,$2,$3)', [org, mail.id, mail.subject])
  const { rows } = await pool.query('INSERT INTO tickets(org,message) VALUES ($1,$2) RETURNING *', [
    org,
    mail.id,
  ])
  await pool.query("INSERT INTO events(org,ticket,action) VALUES ($1,$2,'created')", [
    org,
    rows[0].id,
  ])
  return rows[0]
}

export async function claim(pool, org, id, actor) {
  // TODO 3 条件更新，验证组织与当前状态。拒绝时返回 false，日志失败应回滚。
  await pool.query('UPDATE tickets SET owner=$1 WHERE id=$2', [actor, id])
  await pool.query("INSERT INTO events(org,ticket,action,actor) VALUES ($1,$2,'claimed',$3)", [
    org,
    id,
    actor,
  ])
  return true
}
