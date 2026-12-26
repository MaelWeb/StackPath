import { transaction } from './database.mjs'

export async function setup(pool) {
  await pool.query(`
    CREATE TABLE emails (
      org text NOT NULL, message text NOT NULL, subject text NOT NULL,
      PRIMARY KEY (org, message)
    );
    CREATE TABLE tickets (
      id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      org text NOT NULL, message text NOT NULL, owner text,
      UNIQUE (org, message), UNIQUE (org, id),
      FOREIGN KEY (org, message) REFERENCES emails(org, message)
    );
    CREATE TABLE events (
      org text NOT NULL, ticket int NOT NULL, action text NOT NULL, actor text,
      created_at timestamptz NOT NULL DEFAULT now(),
      FOREIGN KEY (org, ticket) REFERENCES tickets(org, id)
    );
  `)
}

export async function find(db, org, id) {
  const { rows } = await db.query('SELECT * FROM tickets WHERE org=$1 AND id=$2', [org, id])
  return rows[0] ?? null
}

export async function deliver(pool, org, mail) {
  return transaction(pool, async (db) => {
    await db.query('INSERT INTO emails VALUES ($1,$2,$3) ON CONFLICT (org,message) DO NOTHING', [
      org,
      mail.id,
      mail.subject,
    ])
    const { rows } = await db.query(
      'INSERT INTO tickets (org,message) VALUES ($1,$2) ON CONFLICT (org,message) DO NOTHING RETURNING *',
      [org, mail.id],
    )
    if (!rows.length) {
      // 在默认 READ COMMITTED 下，新语句可以看到已提交的竞争事务。
      const existing = await db.query('SELECT * FROM tickets WHERE org=$1 AND message=$2', [
        org,
        mail.id,
      ])
      return existing.rows[0]
    }
    await db.query("INSERT INTO events(org,ticket,action) VALUES ($1,$2,'created')", [
      org,
      rows[0].id,
    ])
    return rows[0]
  })
}

export async function claim(pool, org, id, actor) {
  return transaction(pool, async (db) => {
    const { rowCount } = await db.query(
      'UPDATE tickets SET owner=$3 WHERE org=$1 AND id=$2 AND owner IS NULL',
      [org, id, actor],
    )
    if (!rowCount) return false
    await db.query("INSERT INTO events(org,ticket,action,actor) VALUES ($1,$2,'claimed',$3)", [
      org,
      id,
      actor,
    ])
    return true
  })
}
