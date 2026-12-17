// Transport layer. The UI always calls api(method, path, body).
// 1) Node server present  -> REST over fetch (/api/...), JWT auth.
// 2) Hosted on claude.ai  -> the same core rules run in the browser against the artifact database.
// 3) Opened as plain files -> same rules on an in-memory copy of the sample data.
import { createApp, TABLES, ymd } from '../shared/core.js';
import { MemoryStore } from '../shared/memstore.js';

export let MODE = 'server';
let token = null;
let local = null;
const TOKEN_KEY = 'dm_token';
const LOCAL_KEY = 'dm_demo_db', LOCAL_VER = 3;
export const resetLocalDemo = () => { try { localStorage.removeItem(LOCAL_KEY); sessionStorage.removeItem(TOKEN_KEY); } catch {} location.reload(); };
try { token = sessionStorage.getItem(TOKEN_KEY); } catch {}
export const hasToken = () => !!token;
export const setToken = t => { token = t; try { t ? sessionStorage.setItem(TOKEN_KEY, t) : sessionStorage.removeItem(TOKEN_KEY); } catch {} };

const sha = async s => { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('duriomira:' + s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); };
const demoDeps = store => ({
  store, hashPassword: sha, verifyPassword: async (pw, h) => (await sha(pw)) === h,
  signToken: (u, ttl) => `demo.${u.id}.${ttl ? Date.now() + 30 * 60e3 : 0}.${Math.random().toString(36).slice(2)}`,
  verifyToken: t => { const m = /^demo\.(\d+)\.(\d+)\./.exec(t || ''); return m && (m[2] === '0' || Number(m[2]) > Date.now()) ? { id: Number(m[1]) } : null; },
});

async function loadArtifactDb(onStatus) {
  const db = await Promise.race([window.claude?.use?.('db'), new Promise(r => setTimeout(() => r(null), 12000))]);
  if (!db) return null;
  onStatus?.('Opening the resort database…');
  const data = {}; let empty = true;
  const snaps = await Promise.all(Object.keys(TABLES).map(t => db.doc(`tables/${t}`).get().then(s => [t, s])));
  for (const [t, s] of snaps) { const rows = s.exists ? (s.data().rows || []) : []; data[t] = rows; if (rows.length) empty = false; }
  const store = new MemoryStore(data);
  const dirty = new Set(); let timer = null;
  const flush = async () => {
    timer = null; const tables = [...dirty]; dirty.clear();
    for (const t of tables) {
      let rows = store.t[t]; if (t === 'inventory_tx' || t === 'notifications') rows = rows.slice(-900);
      try { await db.doc(`tables/${t}`).set({ rows: JSON.parse(JSON.stringify(rows)) }); } catch (e) { console.error(e); window.dispatchEvent(new CustomEvent('dm-save-error', { detail: e.message })); }
    }
  };
  store.onChange = t => { dirty.add(t); if (!timer) timer = setTimeout(flush, 250); };
  store.flush = flush;
  return { store, empty, db };
}

export async function initApi(onStatus) {
  try {
    const r = await fetch('api/health', { headers: { accept: 'application/json' } });
    if (r.ok && (r.headers.get('content-type') || '').includes('json')) { MODE = 'server'; return { mode: MODE }; }
  } catch {}
  const art = window.claude ? await loadArtifactDb(onStatus).catch(e => (console.error(e), null)) : null;
  if (art && !art.empty) { MODE = 'artifact'; local = createApp(demoDeps(art.store)); return { mode: MODE }; }
  // Static hosting (GitHub Pages) or opened from files: same rules, data saved in this browser.
  MODE = 'memory';
  let saved = null; try { saved = JSON.parse(localStorage.getItem(LOCAL_KEY) || 'null'); } catch {}
  let store;
  if (saved && saved.v === LOCAL_VER && saved.day === ymd(new Date())) store = new MemoryStore(saved.data);
  else { store = new MemoryStore(); await seedLocal(store); }
  let t = null; const persist = () => { t = null; try { localStorage.setItem(LOCAL_KEY, JSON.stringify({ v: LOCAL_VER, day: ymd(new Date()), data: store.dump() })); } catch {} };
  store.onChange = () => { if (!t) t = setTimeout(persist, 300); }; persist();
  local = createApp(demoDeps(store));
  return { mode: MODE };
}
async function seedLocal(store) { const { seedDatabase } = await import('../shared/seed.js'); await seedDatabase(store, { hash: sha, today: ymd(new Date()) }); }

export async function api(method, path, body, opts = {}) {
  const tk = opts.token !== undefined ? opts.token : token;
  let status, data;
  if (MODE === 'server') {
    const res = await fetch('api' + path, { method, headers: { 'content-type': 'application/json', ...(tk ? { authorization: 'Bearer ' + tk } : {}) }, body: body && method !== 'GET' ? JSON.stringify(body) : undefined });
    status = res.status; data = await res.json().catch(() => ({ error: 'Unexpected server response' }));
  } else {
    const [p, qs] = path.split('?'); const query = Object.fromEntries(new URLSearchParams(qs || ''));
    ({ status, data } = await local.handle(method, p, { body: body ? JSON.parse(JSON.stringify(body)) : {}, query, token: tk }));
    data = JSON.parse(JSON.stringify(data ?? null));
  }
  if (status === 401 && opts.token !== undefined) { if (opts.token) window.dispatchEvent(new Event('dm-owner-locked')); }
  else if (status === 401 && token && !/\/auth\/login/.test(path)) { setToken(null); window.dispatchEvent(new Event('dm-logout')); }
  if (status >= 400) { const e = new Error(data?.error || 'Request failed'); e.status = status; throw e; }
  return data;
}
