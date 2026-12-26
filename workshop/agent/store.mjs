import { DatabaseSync } from 'node:sqlite'

export function openStore(path = ':memory:') {
  const db = new DatabaseSync(path)
  db.exec(`
    CREATE TABLE IF NOT EXISTS tickets(id TEXT PRIMARY KEY, owner TEXT NOT NULL, version INTEGER NOT NULL);
    INSERT OR IGNORE INTO tickets VALUES ('T42','一线客服',1);
    CREATE TABLE IF NOT EXISTS actions(
      operation TEXT PRIMARY KEY, actor TEXT NOT NULL, ticket TEXT NOT NULL,
      previous TEXT NOT NULL, target TEXT NOT NULL, version INTEGER NOT NULL
    );
  `)
  return db
}
export function read(db) {
  return db.prepare("SELECT * FROM tickets WHERE id='T42'").get()
}
export function history(db) {
  return db.prepare('SELECT * FROM actions ORDER BY rowid').all()
}
export const operator = { id: 'staff-7', canAssign: true }
export function proposal(row) {
  return {
    operation: crypto.randomUUID(),
    ticket: row.id,
    previous: row.owner,
    target: row.owner === '一线客服' ? '售后专员' : '一线客服',
    version: row.version,
    confirmed: false,
  }
}
