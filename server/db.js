// SQLite store (Node's built-in node:sqlite) with real tables and foreign keys.
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { TABLES, parseField } from '../public/shared/core.js';

const SQL_TYPE = { text: 'TEXT', int: 'INTEGER', real: 'REAL' };

export function openDatabase(file) {
  mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  for (const [table, spec] of Object.entries(TABLES)) {
    const cols = ['id INTEGER PRIMARY KEY AUTOINCREMENT'];
    const fks = [];
    for (const [k, s] of Object.entries(spec)) {
      const f = parseField(s);
      cols.push(`${k} ${SQL_TYPE[f.type]}${f.required ? ' NOT NULL' : ''}`);
      if (f.fk) fks.push(`FOREIGN KEY (${k}) REFERENCES ${f.fk}(id) ON DELETE ${f.required ? 'RESTRICT' : 'SET NULL'}`);
    }
    db.exec(`CREATE TABLE IF NOT EXISTS ${table} (${cols.concat(fks).join(', ')})`);
    // simple migration: add columns introduced after the database was created
    const have = new Set(db.prepare(`PRAGMA table_info(${table})`).all().map(c => c.name));
    for (const [k, s] of Object.entries(spec)) if (!have.has(k)) { const f = parseField(s); db.exec(`ALTER TABLE ${table} ADD COLUMN ${k} ${SQL_TYPE[f.type]}${f.fk ? ` REFERENCES ${f.fk}(id)` : ''}`); }
  }
  db.exec(`
    CREATE UNIQUE INDEX IF NOT EXISTS ux_users_email ON users(email);
    CREATE UNIQUE INDEX IF NOT EXISTS ux_bookings_ref ON bookings(ref);
    CREATE UNIQUE INDEX IF NOT EXISTS ux_activity_bookings_ref ON activity_bookings(ref);
    CREATE UNIQUE INDEX IF NOT EXISTS ux_quota_date ON durian_quotas(date);
    CREATE INDEX IF NOT EXISTS ix_bookings_unit ON bookings(unit_id, check_in, check_out);
    CREATE INDEX IF NOT EXISTS ix_ab_activity ON activity_bookings(activity_id, date, slot);
    CREATE INDEX IF NOT EXISTS ix_tx_item ON inventory_tx(item_id);
  `);
  return db;
}

export class SqliteStore {
  constructor(db) { this.db = db; this.cols = Object.fromEntries(Object.entries(TABLES).map(([t, s]) => [t, Object.keys(s)])); }
  clean(table, row) {
    const out = {};
    for (const k of this.cols[table]) if (row[k] !== undefined) out[k] = typeof row[k] === 'boolean' ? Number(row[k]) : row[k];
    return out;
  }
  async all(table) { return this.db.prepare(`SELECT * FROM ${table} ORDER BY id`).all().map(r => ({ ...r })); }
  async get(table, id) { const r = this.db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(Number(id)); return r ? { ...r } : null; }
  async insert(table, row) {
    const r = this.clean(table, row); const keys = Object.keys(r);
    const info = this.db.prepare(`INSERT INTO ${table} (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`).run(...keys.map(k => r[k]));
    return this.get(table, info.lastInsertRowid);
  }
  async update(table, id, patch) {
    const r = this.clean(table, patch); const keys = Object.keys(r);
    if (keys.length) this.db.prepare(`UPDATE ${table} SET ${keys.map(k => `${k} = ?`).join(', ')} WHERE id = ?`).run(...keys.map(k => r[k]), Number(id));
    return this.get(table, id);
  }
  async remove(table, id) { this.db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(Number(id)); }
}
