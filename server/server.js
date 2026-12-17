// DurioMira API server: Express + SQLite + JWT auth.
import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createApp, ymd } from '../public/shared/core.js';
import { seedDatabase } from '../public/shared/seed.js';
import { openDatabase, SqliteStore } from './db.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA = process.env.DATA_DIR || join(ROOT, 'data');
const DB_FILE = join(DATA, 'duriomira.db');
const PORT = Number(process.env.PORT || 3000);
mkdirSync(DATA, { recursive: true });

if (process.argv.includes('--reseed') && existsSync(DB_FILE)) for (const f of [DB_FILE, DB_FILE + '-wal', DB_FILE + '-shm']) rmSync(f, { force: true });

const secretFile = join(DATA, '.jwt-secret');
const SECRET = process.env.JWT_SECRET || (existsSync(secretFile) ? readFileSync(secretFile, 'utf8') : (() => { const s = randomBytes(48).toString('hex'); writeFileSync(secretFile, s, { mode: 0o600 }); return s; })());

const db = openDatabase(DB_FILE);
const store = new SqliteStore(db);
const hash = pw => bcrypt.hash(pw, 10);

if (!(await store.all('users')).length) {
  db.exec('BEGIN');
  try { await seedDatabase(store, { hash, today: ymd(new Date()) }); db.exec('COMMIT'); console.log('Seeded sample DurioMira data'); }
  catch (e) { db.exec('ROLLBACK'); throw e; }
}
if (process.argv.includes('--exit')) process.exit(0);

const core = createApp({
  store,
  hashPassword: hash,
  verifyPassword: (pw, h) => bcrypt.compare(pw, h),
  signToken: (u, ttl) => jwt.sign({ id: u.id, role: u.role }, SECRET, { expiresIn: ttl || '12h' }),
  verifyToken: t => { try { return jwt.verify(t, SECRET); } catch { return null; } },
});

// One request at a time against SQLite, each inside a transaction.
let queue = Promise.resolve();
const exclusive = fn => { const run = queue.then(fn, fn); queue = run.catch(() => {}); return run; };

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '200kb' }));
app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'SAMEORIGIN' });
  next();
});

// basic login throttling
const attempts = new Map();
app.use('/api/auth', (req, res, next) => {
  const k = req.ip; const now = Date.now(); const a = (attempts.get(k) || []).filter(t => now - t < 10 * 60e3);
  if (a.length >= 30) return res.status(429).json({ error: 'Too many attempts. Please wait a few minutes.' });
  a.push(now); attempts.set(k, a); next();
});

app.all('/api/*', (req, res) => exclusive(async () => {
  const token = (req.get('authorization') || '').replace(/^Bearer\s+/i, '') || null;
  const write = req.method !== 'GET';
  db.exec('BEGIN');
  let out;
  try { out = await core.handle(req.method, req.path.slice(4), { body: req.body, query: req.query, token }); }
  catch (e) { out = { status: 500, data: { error: 'Server error' } }; console.error(e); }
  db.exec(out.status < 400 || !write ? 'COMMIT' : 'ROLLBACK');
  res.status(out.status).json(out.data);
}));

app.use(express.static(join(ROOT, 'public'), { extensions: ['html'] }));
app.get('*', (req, res) => res.sendFile(join(ROOT, 'public', 'index.html')));

app.listen(PORT, () => console.log(`DurioMira running at http://localhost:${PORT}\n  Admin: admin@duriomira.my / Admin1234\n  Guest: guest@duriomira.my / Guest1234`));
