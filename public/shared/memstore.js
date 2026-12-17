// In-memory store with the same async interface as the SQLite and artifact stores.
import { TABLES } from './core.js';

export class MemoryStore {
  constructor(data = {}) {
    this.t = {}; this.seq = {};
    for (const k of Object.keys(TABLES)) { this.t[k] = (data[k] || []).map(r => ({ ...r })); this.seq[k] = Math.max(0, ...this.t[k].map(r => Number(r.id) || 0)); }
  }
  async all(table) { return this.t[table].map(r => ({ ...r })); }
  async get(table, id) { const r = this.t[table].find(r => String(r.id) === String(id)); return r ? { ...r } : null; }
  async insert(table, row) { const r = { ...row, id: ++this.seq[table] }; this.t[table].push(r); this.onChange?.(table, r, 'set'); return { ...r }; }
  async update(table, id, patch) {
    const r = this.t[table].find(r => String(r.id) === String(id)); if (!r) return null;
    Object.assign(r, patch); this.onChange?.(table, r, 'set'); return { ...r };
  }
  async remove(table, id) { const i = this.t[table].findIndex(r => String(r.id) === String(id)); if (i >= 0) { const [r] = this.t[table].splice(i, 1); this.onChange?.(table, r, 'delete'); } }
  dump() { return JSON.parse(JSON.stringify(this.t)); }
}
