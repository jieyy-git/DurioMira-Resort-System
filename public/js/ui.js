// Reusable UI components (Preact + htm, vendored, no build step).
import { html, useState, useEffect, useMemo, useRef, useCallback } from '../vendor/preact-htm.js';
import { api } from './api.js';
export { html, useState, useEffect, useMemo, useRef, useCallback };

export const IMG = n => `img/${n}.jpg`;
export const RM = n => 'RM ' + Number(n || 0).toLocaleString('en-MY', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
export const pad = n => String(n).padStart(2, '0');
export const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
export const addDays = (s, n) => { const [y, m, d] = s.split('-').map(Number); const x = new Date(y, m - 1, d + n); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`; };
export const fmtDate = s => { if (!s) return '—'; const [y, m, d] = s.slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
export const fmtTime = s => s ? new Date(s).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';
export const label = s => String(s ?? '').replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase());

// ---- toasts ----
export const toast = (msg, kind = 'ok') => window.dispatchEvent(new CustomEvent('dm-toast', { detail: { msg, kind, id: Math.random() } }));
export function Toasts() {
  const [list, setList] = useState([]);
  useEffect(() => {
    const on = e => { setList(l => [...l, e.detail]); setTimeout(() => setList(l => l.filter(x => x.id !== e.detail.id)), 4200); };
    const se = e => toast('Could not save to the database: ' + e.detail, 'error');
    addEventListener('dm-toast', on); addEventListener('dm-save-error', se);
    return () => { removeEventListener('dm-toast', on); removeEventListener('dm-save-error', se); };
  }, []);
  return html`<div class="toasts" role="status" aria-live="polite">${list.map(t => html`<div class=${'toast ' + t.kind} key=${t.id}>${t.msg}</div>`)}</div>`;
}

// ---- modal ----
export function Modal({ title, onClose, children, footer, wide, image }) {
  const ref = useRef();
  useEffect(() => {
    const k = e => e.key === 'Escape' && onClose();
    addEventListener('keydown', k); const prev = document.activeElement;
    ref.current?.querySelector('input,select,textarea,button:not(.x)')?.focus();
    document.body.style.overflow = 'hidden';
    return () => { removeEventListener('keydown', k); document.body.style.overflow = ''; prev?.focus?.(); };
  }, []);
  return html`<div class="modal-bg" onClick=${e => e.target === e.currentTarget && onClose()}>
    <div class=${'modal' + (wide ? ' wide' : '')} role="dialog" aria-modal="true" aria-label=${title} ref=${ref}>
      <div class="mh"><h3>${title}</h3><button class="x" aria-label="Close" onClick=${onClose}>×</button></div>
      ${image && html`<img class="modal-hero" src=${image} alt="" />`}
      <div class="mb">${children}</div>
      ${footer && html`<div class="mf">${footer}</div>`}
    </div></div>`;
}

// confirm() is blocked in sandboxed pages, so confirmations use this dialog
let askFn = null;
export const ask = (message, { ok = 'Confirm', danger = false } = {}) => new Promise(res => askFn?.({ message, ok, danger, res }));
export function AskHost() {
  const [q, setQ] = useState(null);
  useEffect(() => { askFn = setQ; return () => { askFn = null; }; }, []);
  if (!q) return null;
  const done = v => { q.res(v); setQ(null); };
  return html`<${Modal} title="Please confirm" onClose=${() => done(false)} footer=${html`<button class="btn ghost" onClick=${() => done(false)}>Keep it</button><button class=${'btn ' + (q.danger ? 'danger' : '')} onClick=${() => done(true)}>${q.ok}</button>`}><p>${q.message}</p></${Modal}>`;
}

export function Lightbox({ src, onClose }) {
  useEffect(() => { const k = e => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  return html`<div class="lightbox" onClick=${onClose} role="dialog" aria-label="Photo"><img src=${src} alt="Resort photo, enlarged" /></div>`;
}

// ---- form fields ----
export function Field({ label: l, hint, children }) { return html`<label class="field"><span>${l}</span>${children}${hint && html`<span class="hint">${hint}</span>`}</label>`; }
export const Pill = ({ s, children }) => html`<span class=${'pill ' + s}>${children || label(s)}</span>`;

// Generic form for admin CRUD: fields = [{k, label, type, options, required, min, step}]
export function FormModal({ title, fields, initial = {}, onSubmit, onClose, submitLabel = 'Save' }) {
  const first = f => f.type === 'select' && f.required && f.options?.length ? (typeof f.options[0] === 'object' ? f.options[0].value : f.options[0]) : '';
  const [v, setV] = useState(() => Object.fromEntries(fields.map(f => [f.k, initial[f.k] ?? f.default ?? first(f)])));
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async e => {
    e?.preventDefault(); setErr('');
    for (const f of fields) if (f.required && (v[f.k] === '' || v[f.k] == null)) return setErr(`${f.label} is required`);
    setBusy(true);
    try { await onSubmit(v); onClose(); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  const set = (k, val) => setV(o => ({ ...o, [k]: val }));
  return html`<${Modal} title=${title} onClose=${onClose} footer=${html`<button class="btn ghost" onClick=${onClose}>Cancel</button><button class="btn" disabled=${busy} onClick=${submit}>${busy ? 'Saving…' : submitLabel}</button>`}>
    <form onSubmit=${submit} class="grid2">
      ${fields.map(f => html`<${Field} label=${f.label + (f.required ? ' *' : '')} hint=${f.hint}>
        ${f.type === 'select' ? html`<select id=${'f-' + f.k} value=${v[f.k]} onChange=${e => set(f.k, e.target.value)}>${!f.required && html`<option value="">—</option>`}${(f.options || []).map(o => typeof o === 'object' ? html`<option value=${o.value}>${o.label}</option>` : html`<option value=${o}>${label(o)}</option>`)}</select>`
        : f.type === 'textarea' ? html`<textarea id=${'f-' + f.k} value=${v[f.k]} onInput=${e => set(f.k, e.target.value)} />`
        : html`<input id=${'f-' + f.k} type=${f.type || 'text'} min=${f.min} max=${f.max} step=${f.step} value=${v[f.k]} onInput=${e => set(f.k, e.target.value)} />`}
      </${Field}>`)}
      <button type="submit" hidden></button>
    </form>
    ${err && html`<div class="err" role="alert">${err}</div>`}
  </${Modal}>`;
}

// ---- data table with search, filters and sorting ----
export function DataTable({ columns, rows, search = [], filters = [], sort: s0, actions, empty = 'Nothing here yet.', tools, pageSize = 25 }) {
  const [q, setQ] = useState(''); const [fv, setFv] = useState({}); const [sort, setSort] = useState(s0 || { k: columns[0].k, dir: 1 }); const [page, setPage] = useState(0);
  const out = useMemo(() => {
    let r = rows || [];
    const ql = q.trim().toLowerCase();
    if (ql) r = r.filter(x => search.some(k => String(x[k] ?? '').toLowerCase().includes(ql)));
    for (const f of filters) if (fv[f.k]) r = r.filter(x => f.test ? f.test(x, fv[f.k]) : String(x[f.k]) === fv[f.k]);
    const col = columns.find(c => c.k === sort.k);
    const val = x => col?.sortVal ? col.sortVal(x) : x[sort.k];
    return [...r].sort((a, b) => { const A = val(a), B = val(b); return (typeof A === 'number' && typeof B === 'number' ? A - B : String(A ?? '').localeCompare(String(B ?? ''), undefined, { numeric: true })) * sort.dir; });
  }, [rows, q, fv, sort]);
  useEffect(() => setPage(0), [q, fv]);
  const pages = Math.max(1, Math.ceil(out.length / pageSize)); const shown = out.slice(page * pageSize, page * pageSize + pageSize);
  return html`<div>
    <div class="tools">
      ${search.length > 0 && html`<label class="field grow"><span>Search</span><input type="search" placeholder="Search…" value=${q} onInput=${e => setQ(e.target.value)} /></label>`}
      ${filters.map(f => html`<label class="field"><span>${f.label}</span><select value=${fv[f.k] || ''} onChange=${e => setFv(o => ({ ...o, [f.k]: e.target.value }))}><option value="">All</option>${f.options.map(o => typeof o === 'object' ? html`<option value=${o.value}>${o.label}</option>` : html`<option value=${o}>${label(o)}</option>`)}</select></label>`)}
      ${tools}
    </div>
    <div class="scroll"><table>
      <thead><tr>${columns.map(c => html`<th class=${(c.num ? 'num ' : '') + (c.nosort ? 'nos' : '')} onClick=${() => !c.nosort && setSort(o => ({ k: c.k, dir: o.k === c.k ? -o.dir : 1 }))} aria-sort=${sort.k === c.k ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none'}>${c.label}${sort.k === c.k ? (sort.dir > 0 ? ' ▲' : ' ▼') : ''}</th>`)}${actions && html`<th class="nos">Actions</th>`}</tr></thead>
      <tbody>${shown.length ? shown.map(r => html`<tr key=${r.id}>${columns.map(c => html`<td class=${c.num ? 'num' : ''}>${c.render ? c.render(r) : (r[c.k] ?? '—')}</td>`)}${actions && html`<td><div class="acts">${actions(r)}</div></td>`}</tr>`) : html`<tr><td colspan=${columns.length + (actions ? 1 : 0)} class="empty">${empty}</td></tr>`}</tbody>
    </table></div>
    <div class="tools mt" style="justify-content:space-between"><span class="muted small">${out.length} record${out.length === 1 ? '' : 's'}</span>
      ${pages > 1 && html`<span style="display:flex;gap:6px;align-items:center"><button class="btn sm ghost" disabled=${page === 0} onClick=${() => setPage(p => p - 1)}>Previous</button><span class="small">Page ${page + 1} of ${pages}</span><button class="btn sm ghost" disabled=${page >= pages - 1} onClick=${() => setPage(p => p + 1)}>Next</button></span>`}</div>
  </div>`;
}

// ---- charts (plain HTML bars) ----
export function Bars({ items, colors = ['#1f3d2b'], fmt = x => x }) {
  const max = Math.max(1, ...items.map(i => (i.parts || [i.value]).reduce((a, b) => a + b, 0)));
  return html`<div class="bars">${items.map(i => { const parts = i.parts || [i.value]; const tot = parts.reduce((a, b) => a + b, 0); return html`<div class="bar"><span>${i.label}</span><div class="tr">${parts.map((p, j) => html`<i style=${`width:${p / max * 100}%;background:${colors[j % colors.length]}`}></i>`)}</div><span class="num">${fmt(tot)}</span></div>`; })}</div>`;
}
export function Columns({ items, colors, keys, fmt = x => x }) {
  const max = Math.max(1, ...items.map(i => keys.reduce((a, k) => a + (i[k] || 0), 0)));
  return html`<div class="cols">${items.map(i => html`<div class="c" title=${keys.map(k => `${label(k)}: ${fmt(i[k] || 0)}`).join('\n')}><span>${fmt(keys.reduce((a, k) => a + (i[k] || 0), 0))}</span><div class="stack" style=${`height:${keys.reduce((a, k) => a + (i[k] || 0), 0) / max * 75}%`}>${keys.map((k, j) => html`<i style=${`display:block;flex:${i[k] || 0} 0 0;background:${colors[j]}`}></i>`)}</div><b>${i.label}</b></div>`)}</div>`;
}
export const Legend = ({ items }) => html`<div class="legend">${items.map(([l, c]) => html`<span><i style=${'background:' + c}></i>${l}</span>`)}</div>`;
export const Stat = ({ label: l, value, note, alert }) => html`<div class=${'stat' + (alert ? ' alert' : '')}><small>${l}</small><b>${value}</b><span>${note}</span></div>`;

// ---- data hook ----
export function useApi(path, deps = []) {
  const [data, setData] = useState(null); const [error, setError] = useState(null); const [n, setN] = useState(0);
  useEffect(() => { let live = true; if (!path) return; api('GET', path).then(d => live && (setData(d), setError(null))).catch(e => live && setError(e.message)); return () => { live = false; }; }, [path, n, ...deps]);
  return [data, useCallback(() => setN(x => x + 1), []), error];
}
export const Loading = ({ error }) => html`<div class="empty">${error ? html`<div class="err">${error}</div>` : 'Loading…'}</div>`;

export function copyText(text) { return navigator.clipboard.writeText(text).then(() => toast('Copied to clipboard'), () => toast('Copy was blocked by the browser', 'error')); }
export function toCsv(rows) {
  if (!rows?.length) return '';
  const keys = Object.keys(rows[0]); const esc = v => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return [keys.join(','), ...rows.map(r => keys.map(k => esc(r[k])).join(','))].join('\n');
}

export const Logo = ({ size = 34 }) => html`<svg width=${size} height=${size} viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="#b8924a"/><path d="M20 7c-6 5-9 10-9 15a9 9 0 0018 0c0-5-3-10-9-15z" fill="#1f3d2b"/><path d="M14 22l3-3 3 3 3-3 3 3M15 26l2.5-2.5L20 26l2.5-2.5L25 26" stroke="#e9d9b4" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>`;
