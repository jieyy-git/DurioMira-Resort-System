// Staff app: a phone-first, game-like portal for the 10 resort staff.
// Each role sees only its own screens. Work earns points, badges and a place on today's team leaderboard.
import { html, useState, useEffect, useRef, Field, Pill, toast, ask, Logo, fmtDate, fmtTime, label, Modal } from './ui.js';
import { api, MODE } from './api.js';
import { playEffect } from './sound.js';

const TABS = { today: ['Today', 'M12 8v4l3 2M12 3a9 9 0 100 18 9 9 0 000-18z'], rooms: ['Rooms', 'M3 11l9-7 9 7v9H3z'], frontdesk: ['Front desk', 'M4 7h16v12H4zM8 7V4h8v3'], buggy: ['Buggy', 'M5 16h14l-2-7H7zM7 19a1 1 0 100-2 1 1 0 000 2zm10 0a1 1 0 100-2 1 1 0 000 2z'], atv: ['ATVs', 'M5 17a3 3 0 106 0 3 3 0 00-6 0zm8 0a3 3 0 106 0 3 3 0 00-6 0zM7 14l3-6h5l3 6'], inventory: ['Stock', 'M4 7l8-4 8 4v10l-8 4-8-4zm0 0l8 4 8-4M12 11v10'] };
const HK = { dirty: ['Dirty', 'danger'], cleaning: ['Cleaning', 'pending'], clean: ['Clean', 'success'], inspected: ['Inspected', 'info'], out_of_order: ['Out of order', 'maintenance'] };
const BADGE_ICON = {
  early: 'M12 3v2M5.6 5.6l1.4 1.4M3 12h2M19 12h2M17 7l1.4-1.4M7 16a5 5 0 0110 0M3 20h18',
  rooms: 'M3 11l9-7 9 7v9H3zM9 20v-6h6v6',
  speed: 'M13 2L4 14h7l-1 8 9-12h-7z',
  tasks: 'M4 12l5 5L20 6',
  welcome: 'M12 21s-7-4.5-7-10a4 4 0 017-2.6A4 4 0 0119 11c0 5.5-7 10-7 10z',
  road: 'M5 16h14l-2-7H7zM7 19a1 1 0 100-2 1 1 0 000 2zm10 0a1 1 0 100-2 1 1 0 000 2z',
  fleet: 'M5 17a3 3 0 106 0 3 3 0 00-6 0zm8 0a3 3 0 106 0 3 3 0 00-6 0zM7 14l3-6h5l3 6',
  stock: 'M4 7l8-4 8 4v10l-8 4-8-4zm0 0l8 4 8-4M12 11v10',
};
const Icon = ({ d, size = 22 }) => html`<svg width=${size} height=${size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d=${d} /></svg>`;
const buzz = ms => { try { navigator.vibrate?.(ms); } catch {} };
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const ago = iso => { const m = Math.round((Date.now() - Date.parse(iso)) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : `${Math.floor(m / 60)} h ${m % 60} min ago`; };
const mmss = s => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;
function useTick(ms = 1000) { const [, set] = useState(0); useEffect(() => { const t = setInterval(() => set(x => x + 1), ms); return () => clearInterval(t); }, [ms]); }
function useLoad(path, every = 0) {
  const [d, setD] = useState(null); const [n, setN] = useState(0);
  useEffect(() => { let live = true; const go = () => api('GET', path).then(x => live && setD(x)).catch(e => live && toast(e.message, 'error')); go(); const t = every ? setInterval(go, every) : null; return () => { live = false; t && clearInterval(t); }; }, [path, n]);
  return [d, () => setN(x => x + 1)];
}

// ---------- celebration effects ----------
export function confetti(x = innerWidth / 2, y = innerHeight / 3) {
  if (reduced()) return;
  const c = document.createElement('canvas'); c.className = 'confetti'; c.width = innerWidth; c.height = innerHeight; document.body.appendChild(c);
  const g = c.getContext('2d'); const cols = ['#b8924a', '#e9d9b4', '#1f3d2b', '#8fa98a', '#c9a35b', '#ffffff'];
  const ps = Array.from({ length: 110 }, () => ({ x, y, vx: (Math.random() - 0.5) * 12, vy: -Math.random() * 11 - 3, r: Math.random() * 6 + 3, c: cols[Math.floor(Math.random() * cols.length)], a: Math.random() * 6, s: (Math.random() - 0.5) * 0.3 }));
  let f = 0; const step = () => { g.clearRect(0, 0, c.width, c.height); for (const p of ps) { p.vy += 0.32; p.x += p.vx; p.y += p.vy; p.a += p.s; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.globalAlpha = Math.max(0, 1 - f / 95); g.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); g.restore(); } if (++f < 95) requestAnimationFrame(step); else c.remove(); };
  requestAnimationFrame(step);
}

// ---------- interactive controls ----------
function SlideToConfirm({ text, onConfirm, tone = 'gold' }) {
  const track = useRef(); const [x, setX] = useState(0); const [drag, setDrag] = useState(false); const [done, setDone] = useState(false); const start = useRef(0);
  const max = () => (track.current?.clientWidth || 300) - 60;
  const finish = () => { setDone(true); setX(max()); buzz(40); onConfirm(); setTimeout(() => { setDone(false); setX(0); }, 900); };
  return html`<div class=${'slide ' + tone + (done ? ' done' : '')} ref=${track}>
    <span class="slide-text" style=${`opacity:${1 - x / (max() || 1)}`}>${text}</span>
    <button class="slide-knob" aria-label=${text} style=${`transform:translateX(${x}px);transition:${drag ? 'none' : 'transform .3s'}`}
      onPointerDown=${e => { e.currentTarget.setPointerCapture(e.pointerId); start.current = e.clientX - x; setDrag(true); }}
      onPointerMove=${e => drag && setX(Math.max(0, Math.min(max(), e.clientX - start.current)))}
      onPointerUp=${() => { setDrag(false); x > max() * 0.85 ? finish() : setX(0); }}
      onKeyDown=${e => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), finish())}>
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M9 6l6 6-6 6"/></svg></button></div>`;
}

function SwipeCard({ onRight, onLeft, rightLabel = 'Done', leftLabel = 'Start', children }) {
  const [dx, setDx] = useState(0); const [drag, setDrag] = useState(false); const [gone, setGone] = useState(false); const s = useRef(null); const el = useRef();
  const end = () => {
    setDrag(false); const w = el.current?.clientWidth || 300;
    if (dx > w * 0.35 && onRight) { setGone(true); setDx(w); buzz(30); setTimeout(onRight, 220); }
    else if (dx < -w * 0.35 && onLeft) { buzz(20); setDx(0); onLeft(); }
    else setDx(0);
  };
  return html`<div class=${'swipe' + (gone ? ' gone' : '')} ref=${el}>
    <div class="swipe-bg"><span class="r">${rightLabel} ✓</span>${onLeft && html`<span class="l">${leftLabel} ▸</span>`}</div>
    <div class="st-card swipe-fg" style=${`transform:translateX(${dx}px);transition:${drag ? 'none' : 'transform .25s'}`}
      onPointerDown=${e => { if (e.target.closest('button')) return; s.current = { x: e.clientX, y: e.clientY }; setDrag(true); }}
      onPointerMove=${e => { if (!drag || !s.current) return; const d = e.clientX - s.current.x; if (Math.abs(d) > 8) { e.currentTarget.setPointerCapture?.(e.pointerId); setDx(onLeft ? d : Math.max(0, d)); } }}
      onPointerUp=${end} onPointerCancel=${() => { setDrag(false); setDx(0); }}>${children}</div></div>`;
}

function Ring({ pct, size = 120, stroke = 12, children, color = 'var(--gold)' }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return html`<div class="ring" style=${`width:${size}px;height:${size}px`}><svg width=${size} height=${size}><circle cx=${size / 2} cy=${size / 2} r=${r} stroke="#eee6d6" stroke-width=${stroke} fill="none"/><circle cx=${size / 2} cy=${size / 2} r=${r} stroke=${color} stroke-width=${stroke} fill="none" stroke-linecap="round" stroke-dasharray=${c} stroke-dashoffset=${c * (1 - Math.min(1, Math.max(0, pct)))} transform=${`rotate(-90 ${size / 2} ${size / 2})`} style="transition:stroke-dashoffset .8s"/></svg><div class="ring-in">${children}</div></div>`;
}

function CountUp({ value }) {
  const [v, setV] = useState(value); const prev = useRef(value);
  useEffect(() => { const from = prev.current, to = value; prev.current = value; if (from === to || reduced()) return setV(to); let f = 0; const t = setInterval(() => { f++; setV(Math.round(from + (to - from) * Math.min(1, f / 20))); if (f >= 20) clearInterval(t); }, 30); return () => clearInterval(t); }, [value]);
  return html`${v}`;
}

// ---------- login ----------
export function StaffLogin({ onDone }) {
  const [f, setF] = useState({ email: '', password: '' }); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async e => { e?.preventDefault(); setErr(''); setBusy(true); try { onDone(await api('POST', '/auth/login', { ...f, portal: 'staff' })); } catch (x) { setErr(x.message); } finally { setBusy(false); } };
  const quick = email => setF({ email, password: 'Staff1234' });
  return html`<div class="st-login"><form onSubmit=${submit}>
    <div class="logo" style="color:#fff"><${Logo} /> DurioMira Staff</div>
    <p>Sign in to start your shift.</p>
    <${Field} label="Email"><input id="sl-email" type="email" autocomplete="username" value=${f.email} onInput=${e => setF({ ...f, email: e.target.value })} /></${Field}>
    <${Field} label="Password"><input type="password" autocomplete="current-password" value=${f.password} onInput=${e => setF({ ...f, password: e.target.value })} /></${Field}>
    ${err && html`<div class="err" role="alert">${err}</div>`}
    <button class="btn gold big" disabled=${busy}>${busy ? 'Signing in…' : 'Sign in'}</button>
    <p class="small"><a href="#admin" style="color:var(--gold2)">Admin dashboard</a> · <a href="#home" style="color:var(--gold2)">Resort website</a></p>
    <div class="who"><span class="small">Demo: tap a role to fill its login</span>${[['farid', 'Supervisor'], ['nadia', 'Front desk'], ['salmah', 'Housekeeping'], ['ravi', 'ATV & maintenance'], ['hamdan', 'Buggy & security']].map(([n, r]) => html`<button type="button" class="who-chip" onClick=${() => quick(`${n}@gmail.my`)}><b>${n[0].toUpperCase() + n.slice(1)}</b><span>${r}</span></button>`)}</div>
  </form></div>`;
}

// ---------- shell ----------
export function StaffApp({ page, roomCode, onLogout }) {
  const [me, reloadMe] = useLoad('/staff/me', 30000);
  const [pulse, reloadPulse] = useLoad('/staff/pulse', 20000);
  const last = useRef(null); const badges = useRef(null);
  useTick(1000);
  useEffect(() => {
    if (!pulse) return;
    const got = pulse.badges.filter(b => b.earned).map(b => b.id);
    if (badges.current) for (const b of pulse.badges) if (b.earned && !badges.current.includes(b.id)) { toast(`Badge unlocked: ${b.name}`); playEffect('chime'); confetti(); }
    last.current = pulse.points; badges.current = got;
  }, [pulse]);
  if (!me) return html`<div class="boot"><div class="boot-mark">DurioMira</div><p>Loading your shift…</p></div>`;
  const refresh = () => { reloadMe(); reloadPulse(); };
  const tab = me.screens.includes(page) ? page : roomCode && me.screens.includes('rooms') ? 'rooms' : 'today';
  const P = { today: Today, rooms: Rooms, frontdesk: FrontDesk, buggy: Buggy, atv: Atv, inventory: Inventory }[tab];
  const h = new Date().getHours(); const first = (me.staff?.name || me.user.name).split(' ')[0];
  return html`<div class="st">
    <header class="st-top">
      <div class="st-hello"><small>${h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'}, ${me.staff?.role || 'Administrator'}</small><b>${first}</b><span class="st-clock-live">${new Date().toLocaleTimeString('en-GB')}</span></div>
      <div class="st-score">
        ${pulse && html`${pulse.streak > 0 && html`<div class="chip-streak" title="Days in a row on shift"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c1 4 5 6 5 11a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-7 1-10z"/></svg>${pulse.streak}</div>`}
`}
        <a class="btn sm light" href="#admin" title="Go to the admin dashboard">Dashboard</a>
        <button class="btn sm light" aria-label="Sign out" onClick=${async () => (await ask('Sign out of the staff app?', { ok: 'Sign out' })) && onLogout()}>Exit</button>
      </div></header>
    <main class="st-main"><${P} me=${me} pulse=${pulse} refresh=${refresh} roomCode=${roomCode} /></main>
    <nav class="st-nav">${me.screens.map(k => html`<a href=${'#staff-' + k} class=${tab === k ? 'on' : ''}><${Icon} d=${TABS[k][1]} /><span>${TABS[k][0]}</span>${k === 'buggy' && me.counts.buggy > 0 && html`<i>${me.counts.buggy}</i>`}${k === 'rooms' && me.counts.dirty > 0 && html`<i>${me.counts.dirty}</i>`}</a>`)}</nav>
  </div>`;
}
const act = async (fn, ok) => { try { const r = await fn(); ok && toast(typeof ok === 'function' ? ok(r) : ok); return r ?? true; } catch (e) { toast(e.message, 'error'); buzz([60, 40, 60]); return null; } };

// ---------- Today ----------
function shiftWindow(shift) { const m = /(\d{2}):(\d{2})\s*-\s*(\d{2}):(\d{2})/.exec(shift || ''); if (!m) return null; const s = +m[1] * 60 + +m[2]; let e = +m[3] * 60 + +m[4]; if (e <= s) e += 1440; return [s, e]; }
function dueAt(t) { if (!t.due) return null; const [y, m, d] = t.due.split('-').map(Number); const [hh, mm] = (t.due_time || '23:59').split(':').map(Number); return new Date(y, m - 1, d, hh, mm); }
function DueChip({ t }) {
  const at = dueAt(t); if (!at) return html`<span class="due none">No due time</span>`;
  const mins = Math.round((at - Date.now()) / 60000); const today = at.toDateString() === new Date().toDateString();
  const when = `${today ? 'Today' : fmtDate(t.due)}${t.due_time ? ' · ' + t.due_time : ''}`;
  const rel = mins < 0 ? `overdue ${Math.abs(mins) >= 60 ? Math.floor(-mins / 60) + 'h ' : ''}${Math.abs(mins) % 60} min` : mins <= 60 ? `in ${mins} min` : mins < 1440 ? `in ${Math.floor(mins / 60)}h ${mins % 60}m` : '';
  return html`<span class=${'due ' + (mins < 0 ? 'late' : mins <= 60 ? 'soon' : '')}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>${when}${rel && html`<b>${rel}</b>`}</span>`;
}
function AssignTask({ me, onClose, onDone }) {
  const now = new Date(Date.now() + 60 * 60000);
  const [v, setV] = useState({ title: '', staff_id: '', area: '', due: new Date().toISOString().slice(0, 10), due_time: `${String(now.getHours()).padStart(2, '0')}:00`, priority: 'normal' }); const [err, setErr] = useState('');
  useEffect(() => { const d = new Date(); setV(x => ({ ...x, due: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` })); }, []);
  const save = async () => { setErr(''); if (!v.title.trim()) return setErr('Describe the task'); try { await api('POST', '/staff/tasks', { ...v, staff_id: v.staff_id || null }); toast('Task assigned'); playEffect('chime'); onDone(); onClose(); } catch (e) { setErr(e.message); } };
  return html`<${Modal} title="Assign a task" onClose=${onClose} footer=${html`<button class="btn big gold" onClick=${save}>Assign task</button>`}>
    <${Field} label="Task"><input id="as-title" placeholder="e.g. Set up Family Day tables" value=${v.title} onInput=${e => setV({ ...v, title: e.target.value })} /></${Field}>
    <${Field} label="Assign to"><select id="as-who" value=${v.staff_id} onChange=${e => setV({ ...v, staff_id: e.target.value })}><option value="">Anyone</option>${me.team.map(p => html`<option value=${p.id}>${p.name} · ${p.role}</option>`)}</select></${Field}>
    <div class="grid2"><${Field} label="Date"><input id="as-due" type="date" value=${v.due} onInput=${e => setV({ ...v, due: e.target.value })} /></${Field}><${Field} label="Time"><input id="as-time" type="time" value=${v.due_time} onInput=${e => setV({ ...v, due_time: e.target.value })} /></${Field}></div>
    <div class="chips">${['low', 'normal', 'high'].map(p => html`<button type="button" class=${'chip' + (v.priority === p ? ' on' : '')} onClick=${() => setV({ ...v, priority: p })}>${label(p)} priority</button>`)}</div>
    <${Field} label="Area"><input id="as-area" placeholder="Pool, Clubhouse, Room GC2…" value=${v.area} onInput=${e => setV({ ...v, area: e.target.value })} /></${Field}>
    ${err && html`<div class="err">${err}</div>`}</${Modal}>`;
}
function Today({ me, pulse, refresh }) {
  const a = me.attendance; const [assign, setAssign] = useState(false); useTick(30000);
  const clock = () => act(() => api('POST', '/staff/clock'), r => r.time_out ? `Shift finished at ${r.time_out}. Rest well!` : `On shift from ${r.time_in}. Have a great day!`).then(r => { if (r) { playEffect('chime'); refresh(); } });
  const setTask = (t, status) => act(() => api('PUT', `/staff/tasks/${t.id}`, { status }), status === 'done' ? 'Task done' : 'Task started').then(r => { if (r) { if (status === 'done') playEffect('chime'); refresh(); } });
  const win = shiftWindow(me.staff?.shift); const now = new Date(); const nowM = now.getHours() * 60 + now.getMinutes();
  const [inH, inM] = (a?.time_in || '0:0').split(':').map(Number); const inMin = inH * 60 + inM;
  const end = win ? (win[1] > 1440 && nowM < win[0] ? win[1] - 1440 : win[1]) : inMin + 540;
  const pct = a && !a.time_out ? (nowM - inMin) / Math.max(1, end - inMin) : a?.time_out ? 1 : 0;
  const left = Math.max(0, end - nowM);
  return html`
    ${me.staff && html`<section class="st-card st-shift">
      <${Ring} pct=${pct} color=${a?.time_out ? 'var(--sage)' : 'var(--gold)'}><b>${a ? (a.time_out ? 'Done' : `${Math.round(pct * 100)}%`) : '—'}</b><span>${a ? 'of shift' : 'not started'}</span></${Ring}>
      <div class="st-shift-txt"><small>${now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</small>
        <b>${!a ? 'Ready when you are' : a.time_out ? `Worked ${a.time_in}–${a.time_out}` : `${Math.floor((nowM - inMin) / 60)}h ${(nowM - inMin) % 60}m on shift`}</b>
        <span class="small muted">${me.staff.shift || ''}${a && !a.time_out ? ` · ${Math.floor(left / 60)}h ${left % 60}m to go` : ''}</span>${a && html`<${Pill} s=${a.status} />`}</div>
      ${!(a && a.time_out) && html`<div class="st-full"><${SlideToConfirm} text=${a ? 'Slide to clock out' : 'Slide to clock in'} tone=${a ? 'dark' : 'gold'} onConfirm=${clock} /></div>`}</section>`}

    ${pulse && html`<section class="st-card"><div class="st-row"><div><b>Today's badges</b><span class="small muted">${pulse.badges.filter(b => b.earned).length} of ${pulse.badges.length} earned. Tap one to see how.</span></div></div>
      <div class="badges">${pulse.badges.map(b => html`<button class=${'badge' + (b.earned ? ' on' : '')} onClick=${() => toast(b.earned ? `${b.name}: earned today` : `${b.name}: ${b.hint}`)} aria-label=${`${b.name}${b.earned ? ', earned' : ', locked'}`}><span><${Icon} d=${BADGE_ICON[b.id]} size=${20} /></span><small>${b.name}</small></button>`)}</div></section>`}

    <h2 class="st-h">${me.supervisor ? 'Open tasks (all staff)' : 'My tasks'} <span>${me.tasks.length}</span></h2>
    ${me.supervisor && html`<button class="btn big gold assign-btn" onClick=${() => setAssign(true)}>+ Assign a task with a time</button>`}
    ${me.tasks.length ? html`<p class="small muted swipe-hint">Swipe a task right when it's done${me.tasks.some(t => t.status === 'todo') ? ', or left to start it' : ''}.</p>${me.tasks.map(t => html`<${SwipeCard} key=${t.id} onRight=${() => setTask(t, 'done')} onLeft=${t.status === 'todo' ? () => setTask(t, 'in_progress') : null}>
      <div class="st-row"><div><b>${t.title}</b><span class="small muted">${t.area || ''}${me.supervisor ? ' · ' + t.who : ''}</span><${DueChip} t=${t} /></div><div style="display:grid;gap:4px;justify-items:end">${t.priority === 'high' && html`<span class="pill high">High priority</span>`}<${Pill} s=${t.status} /></div></div>
      <div class="st-btns">${t.status === 'todo' && html`<button class="btn ghost" onClick=${() => setTask(t, 'in_progress')}>Start</button>`}<button class="btn" onClick=${() => setTask(t, 'done')}>Mark done</button></div></${SwipeCard}>`)}`
      : html`<section class="st-card empty-state"><${Icon} d=${BADGE_ICON.tasks} size=${34} /><p>All clear. No open tasks.</p></section>`}

    ${pulse && html`
    <h2 class="st-h">Team activity <span class="live-dot">live</span></h2><section class="st-card feed">
      ${pulse.feed.map(f => html`<div class="fd" key=${f.id}><span class="fd-ico"><${Icon} d=${BADGE_ICON[{ stock: 'stock', room: 'rooms', room_start: 'rooms', inspect: 'rooms', task: 'tasks', checkin: 'welcome', checkout: 'welcome', buggy: 'road', atv: 'fleet', service: 'fleet', clock: 'early', report: 'speed' }[f.kind] || 'tasks']} size=${16} /></span><div><b>${f.who}</b> ${f.label.replace(/^./, c => c.toLowerCase())}<small>${ago(f.created_at)}</small></div></div>`)}</section>`}
    ${assign && html`<${AssignTask} me=${me} onClose=${() => setAssign(false)} onDone=${refresh} />`}`;
}

// ---------- Rooms ----------
function Rooms({ me, refresh, roomCode }) {
  const [rooms, reload] = useLoad('/staff/rooms', 20000); useTick(1000);
  const [f, setF] = useState('all'); const [open, setOpen] = useState(null); const [code, setCode] = useState('');
  useEffect(() => { if (rooms && roomCode) { const r = rooms.find(x => x.code.toLowerCase() === roomCode.toLowerCase()); r ? setOpen(r) : toast(`No room ${roomCode}`, 'error'); } }, [rooms, roomCode]);
  if (!rooms) return html`<p class="muted">Loading rooms…</p>`;
  const go = e => { e.preventDefault(); const r = rooms.find(x => x.code.toLowerCase() === code.trim().toLowerCase()); if (r) { setOpen(r); setCode(''); buzz(20); } else toast(`No room called ${code}`, 'error'); };
  const set = async (r, s) => {
    const ok = await act(() => api('POST', `/staff/rooms/${r.id}/status`, { hk_status: s }), `Room ${r.code}: ${HK[s][0]}`);
    if (ok) { if (s === 'clean' || s === 'inspected') { playEffect('chime'); confetti(); } setOpen(null); reload(); refresh(); if (location.hash.startsWith('#staff-room-')) location.hash = 'staff-rooms'; }
  };
  const elapsed = r => Math.round((Date.now() - Date.parse(r.updated_at)) / 1000);
  const ready = rooms.filter(r => ['clean', 'inspected'].includes(r.hk_status)).length;
  const list = rooms.filter(r => f === 'all' || r.hk_status === f);
  return html`
    <section class="st-card st-readiness"><${Ring} pct=${ready / rooms.length} size=${84} stroke=${9} color="var(--ok)"><b>${ready}</b><span>of ${rooms.length}</span></${Ring}><div><b>${ready === rooms.length ? 'Every room is ready' : `${rooms.length - ready} rooms still to turn around`}</b><span class="small muted">Target: 30 minutes per room. Cleaning timers turn red after that.</span></div></section>
    <form class="st-card st-scan" onSubmit=${go}><${Field} label="Scan the door QR or type the room code"><input id="room-code" placeholder="e.g. GC2" autocapitalize="characters" value=${code} onInput=${e => setCode(e.target.value)} /></${Field}><button class="btn big">Open</button></form>
    <div class="chips st-chips">${['all', 'dirty', 'cleaning', 'clean', 'inspected', 'out_of_order'].map(k => html`<button class=${'chip' + (f === k ? ' on' : '')} onClick=${() => setF(k)}>${k === 'all' ? 'All' : HK[k][0]} ${k === 'all' ? rooms.length : rooms.filter(r => r.hk_status === k).length}</button>`)}</div>
    <div class="st-grid">${list.map(r => html`<button class=${'st-room ' + r.hk_status} onClick=${() => { setOpen(r); buzz(15); }}><b>${r.code}</b><span>${r.unit}</span><${Pill} s=${HK[r.hk_status][1]}>${HK[r.hk_status][0]}</${Pill}>
      ${r.hk_status === 'cleaning' && html`<small class=${'timer' + (elapsed(r) > 1800 ? ' over' : '')}><i></i>${mmss(elapsed(r))}</small>`}${r.guest && html`<small>Occupied · out ${fmtDate(r.guest.check_out)}</small>`}</button>`)}</div>
    ${open && html`<${Modal} title=${`Room ${open.code} · ${open.unit}`} onClose=${() => setOpen(null)}>
      ${open.hk_status === 'cleaning' && html`<div class="st-bigtimer"><${Ring} pct=${elapsed(open) / 1800} size=${150} stroke=${14} color=${elapsed(open) > 1800 ? 'var(--danger)' : 'var(--gold)'}><b>${mmss(elapsed(open))}</b><span>${elapsed(open) > 1800 ? 'over 30 min target' : `${mmss(1800 - elapsed(open))} left of 30 min`}</span></${Ring}></div>`}
      <div class="summary"><div><span>Status</span><${Pill} s=${HK[open.hk_status][1]}>${HK[open.hk_status][0]}</${Pill}></div><div><span>Guest</span><b>${open.guest ? `${open.guest.name} · ${open.guest.guests} pax · out ${fmtDate(open.guest.check_out)}` : 'Vacant'}</b></div><div><span>Last update</span><b>${open.updated_by || '—'} · ${fmtTime(open.updated_at)}</b></div></div>
      <div class="st-actions">
        ${open.hk_status !== 'cleaning' && open.hk_status !== 'clean' && open.hk_status !== 'inspected' && html`<${SlideToConfirm} text="Slide to start cleaning" onConfirm=${() => set(open, 'cleaning')} />`}
        ${open.hk_status === 'cleaning' && html`<${SlideToConfirm} text="Slide when the room is clean" tone="dark" onConfirm=${() => set(open, 'clean')} />`}
        ${['dirty', 'out_of_order'].includes(open.hk_status) && html`<button class="btn big ghost" onClick=${() => set(open, 'clean')}>Mark clean without timer</button>`}
        ${me.supervisor && open.hk_status === 'clean' && html`<button class="btn big gold" onClick=${() => set(open, 'inspected')}>Inspected, ready for guests</button>`}
        ${!['dirty', 'cleaning'].includes(open.hk_status) && html`<button class="btn big ghost" onClick=${() => set(open, 'dirty')}>Mark dirty</button>`}
        <button class="btn big danger" onClick=${() => set(open, 'out_of_order')}>Report out of order</button>
      </div></${Modal}>`}`;
}

// ---------- Front desk ----------
function FrontDesk({ refresh }) {
  const [d, reload] = useLoad('/staff/frontdesk', 30000); const [welcome, setWelcome] = useState(null);
  if (!d) return html`<p class="muted">Loading…</p>`;
  const ci = b => act(() => api('POST', `/staff/bookings/${b.id}/checkin`)).then(r => { if (r && r !== true) { playEffect('chime'); confetti(); setWelcome({ ...b, room: r.room }); reload(); refresh(); } });
  const co = async b => { if (await ask(`Check out ${b.guest_name} from ${b.room ? 'room ' + b.room : b.unit}? Housekeeping gets a cleaning task automatically.`, { ok: 'Check out' })) act(() => api('POST', `/staff/bookings/${b.id}/checkout`), `${b.guest_name} checked out. Housekeeping notified.`).then(r => { if (r) { reload(); refresh(); } }); };
  const Row = ({ b, children }) => html`<section class="st-card"><div class="st-row"><div><b>${b.guest_name}</b><span class="small muted">${b.ref} · ${b.unit}${b.room ? ' · room ' + b.room : ''} · ${b.guests} pax · ${fmtDate(b.check_in)} → ${fmtDate(b.check_out)}</span>${b.requests && html`<span class="note-chip">${b.requests}</span>`}${b.phone && html`<span class="small">Tel ${b.phone}</span>`}</div></div>${children}</section>`;
  return html`
    <div class="fd-stats"><div><b>${d.arrivals.length}</b><span>to arrive</span></div><div><b>${d.departures.length}</b><span>to depart</span></div><div><b>${d.inhouse.length}</b><span>in house</span></div><div><b>${d.tomorrow.length}</b><span>tomorrow</span></div></div>
    <h2 class="st-h">Arrivals today <span>${d.arrivals.length}</span></h2>
    ${d.arrivals.length ? d.arrivals.map(b => html`<${Row} b=${b}><${SlideToConfirm} text=${`Slide to welcome ${b.guest_name.split(' ')[0]}`} onConfirm=${() => ci(b)} /></${Row}>`) : html`<section class="st-card empty-state"><${Icon} d=${BADGE_ICON.welcome} size=${30} /><p>All arrivals are in.</p></section>`}
    <h2 class="st-h">Departures due <span>${d.departures.length}</span></h2>
    ${d.departures.length ? d.departures.map(b => html`<${Row} b=${b}><div class="st-btns"><button class="btn big" onClick=${() => co(b)}>Check out</button></div></${Row}>`) : html`<p class="muted">No departures due.</p>`}
    <h2 class="st-h">In house <span>${d.inhouse.length}</span></h2>
    ${d.inhouse.map(b => html`<${Row} b=${b}><div class="st-btns"><button class="btn ghost" onClick=${() => co(b)}>Early check-out</button></div></${Row}>`)}
    <h2 class="st-h">Arriving tomorrow <span>${d.tomorrow.length}</span></h2>
    ${d.tomorrow.map(b => html`<${Row} b=${b} />`)}
    ${welcome && html`<${Modal} title="Guest checked in" onClose=${() => setWelcome(null)} footer=${html`<button class="btn big" onClick=${() => setWelcome(null)}>Done</button>`}>
      <div class="welcome-card"><small>Welcome to DurioMira</small><b>${welcome.guest_name}</b>${welcome.room ? html`<div class="room-key"><span>Room</span><b>${welcome.room}</b></div>` : html`<p class="err">No ready room. Ask housekeeping.</p>`}<span>${welcome.unit} · until ${fmtDate(welcome.check_out)}</span></div>
      <p class="small muted">Hand over the key, mention the buggy service in their booking page, and the 3 complimentary durians if it's durian season.</p></${Modal}>`}`;
}

// ---------- Buggy: animated resort map ----------
const MAP = { 'Main gate / car park': [40, 200], 'Lobby': [90, 160], 'Cafe': [150, 120], 'Swimming pool': [205, 150], 'Clubhouse': [150, 60], 'ATV base': [280, 200], 'Durian orchard': [300, 70], 'River': [245, 35], 'Fishing lake': [225, 95] };
const ptFor = name => MAP[name] || (/^Room (GC|GF)/.test(name) ? [110, 95] : /^Room (SC|FC|HC)/.test(name) ? [75, 110] : [90, 160]);
function ResortMap({ trips }) {
  return html`<svg class="rmap" viewBox="0 0 330 230" role="img" aria-label="Resort map with buggy trips">
    <rect width="330" height="230" rx="14" fill="#e5eddf"/>
    <path d="M0 40 C60 20 120 55 180 30 S290 10 330 30" stroke="#a8cbe0" stroke-width="14" fill="none" stroke-linecap="round"/>
    <ellipse cx="225" cy="98" rx="30" ry="16" fill="#b9d6e6"/>
    ${[[280, 60], [300, 82], [318, 64], [290, 95], [262, 72]].map(([x, y]) => html`<circle cx=${x} cy=${y} r="9" fill="#8fa98a"/>`)}
    <path d="M40 200 L90 160 L150 120 L205 150 L280 200 M150 120 L150 60 M150 120 L225 95 L300 70 M90 160 L75 110 L110 95 L150 120 M225 95 L245 35" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    ${Object.entries(MAP).map(([n, [x, y]]) => html`<g><circle cx=${x} cy=${y} r="4" fill="#1f3d2b"/><text x=${x + 7} y=${y + 4} font-size="9" fill="#1f3d2b">${n.replace(' / car park', '')}</text></g>`)}
    <rect x="62" y="85" width="22" height="16" rx="3" fill="#6b4f35" opacity=".8"/><rect x="100" y="82" width="22" height="14" rx="3" fill="#6b4f35" opacity=".8"/><text x="62" y="80" font-size="8" fill="#6b4f35">Cabins</text>
    ${trips.map((t, i) => { const [x1, y1] = ptFor(t.pickup), [x2, y2] = ptFor(t.dropoff); const path = `M${x1} ${y1} L${x2} ${y2}`;
      return t.status === 'requested'
        ? html`<g><circle cx=${x1} cy=${y1} r="7" fill="#b8924a" class="ping"/><circle cx=${x1} cy=${y1} r="5" fill="#b8924a"/></g>`
        : html`<g><path d=${path} stroke="#b8924a" stroke-width="3" stroke-dasharray="6 5" fill="none" class="dash"/><circle cx=${x2} cy=${y2} r="6" fill="none" stroke="#b8924a" stroke-width="2"/>
          <g><rect x="-9" y="-6" width="18" height="12" rx="3" fill="#1f3d2b" stroke="#fff" stroke-width="1.5"/><animateMotion dur=${`${6 + i}s`} repeatCount="indefinite" path=${path} /></g></g>`; })}
  </svg>`;
}
function Buggy({ refresh }) {
  const [list, reload] = useLoad('/staff/buggy', 10000); useTick(1000);
  const [seen, setSeen] = useState(null);
  useEffect(() => { if (!list) return; const waiting = list.filter(r => r.status === 'requested').map(r => r.id); if (seen && waiting.some(id => !seen.includes(id))) { playEffect('chime'); buzz([80, 60, 80]); toast('New buggy request!'); } setSeen(waiting); }, [list]);
  if (!list) return html`<p class="muted">Loading…</p>`;
  const doIt = (r, a, msg) => act(() => api('POST', `/staff/buggy/${r.id}/${a}`), msg).then(x => { if (x) { if (a === 'done') { playEffect('chime'); confetti(); } if (a === 'accept') playEffect('chime'); reload(); refresh(); } });
  const open = list.filter(r => ['requested', 'assigned'].includes(r.status)), past = list.filter(r => !['requested', 'assigned'].includes(r.status));
  const waitS = r => Math.round((Date.now() - Date.parse(r.created_at)) / 1000);
  return html`<section class="st-card map-card"><${ResortMap} trips=${open} /><div class="legend small"><span><i class="lg-ping"></i>Guest waiting</span><span><i class="lg-car"></i>Buggy on the way</span><span>Aim for drop-off within 10 minutes</span></div></section>
    <h2 class="st-h">Waiting and on the way <span>${open.length}</span></h2>
    ${open.length ? open.map(r => html`<section class=${'st-card' + (r.status === 'requested' ? ' st-alert' : '')}><div class="st-row"><div><b>${r.pickup} → ${r.dropoff}</b><span class="small muted">${r.guest_name} · ${r.pax} pax${r.driver ? ' · driver ' + r.driver : ''}</span>${r.notes && html`<span class="note-chip">${r.notes}</span>`}</div><div style="display:grid;justify-items:end;gap:4px"><${Pill} s=${r.status === 'requested' ? 'pending' : 'in_progress'}>${r.status === 'requested' ? 'Waiting' : 'On the way'}</${Pill}><span class=${'wait' + (waitS(r) > 600 ? ' over' : '')}>${mmss(waitS(r))}</span></div></div>
      ${r.status === 'requested' ? html`<${SlideToConfirm} text="Slide to accept trip" onConfirm=${() => doIt(r, 'accept', 'Trip accepted. Drive safe!')} />` : html`<${SlideToConfirm} text="Slide at drop-off" tone="dark" onConfirm=${() => doIt(r, 'done', 'Trip finished')} />`}
      <button class="btn link" onClick=${async () => (await ask('Cancel this buggy request?', { ok: 'Cancel request', danger: true })) && doIt(r, 'cancel', 'Request cancelled')}>Cancel request</button></section>`)
      : html`<section class="st-card empty-state"><${Icon} d=${BADGE_ICON.road} size=${30} /><p>No guests waiting. New requests chime and appear here.</p></section>`}
    <h2 class="st-h">Earlier today <span>${past.length}</span></h2>
    ${past.map(r => html`<section class="st-card"><div class="st-row"><div><b>${r.pickup} → ${r.dropoff}</b><span class="small muted">${r.guest_name} · ${r.driver || '—'} · ${fmtTime(r.done_at || r.created_at)}</span></div><${Pill} s=${r.status === 'done' ? 'completed' : 'cancelled'}>${label(r.status)}</${Pill}></div></section>`)}`;
}

// ---------- ATVs ----------
function Atv({ refresh }) {
  const [d, reload] = useLoad('/staff/atv', 15000); useTick(1000); const [ride, setRide] = useState(null); const [rider, setRider] = useState('');
  if (!d) return html`<p class="muted">Loading fleet…</p>`;
  const run = (path, msg, fx) => act(() => api('POST', path, { rider }), msg).then(r => { if (r) { fx && playEffect('atv'); setRide(null); setRider(''); reload(); refresh(); } });
  const out = d.atvs.filter(a => a.status === 'in_use').length;
  return html`<section class="st-card st-readiness"><${Ring} pct=${d.atvs.filter(a => a.status === 'available').length / d.atvs.length} size=${84} stroke=${9} color="var(--ok)"><b>${d.atvs.filter(a => a.status === 'available').length}</b><span>free</span></${Ring}><div><b>${out} out on the trails</b><span class="small muted">${d.atvs.filter(a => a.status === 'maintenance').length} in the workshop · rides close themselves when time is up</span></div></section>
    <h2 class="st-h">Today's ATV rides <span>${d.rides.length}</span></h2>
    ${d.rides.map(b => html`<section class="st-card"><div class="st-row"><div><b>${b.slot} · ${b.guest_name}</b><span class="small muted">${b.ref} · ${b.participants} riders</span></div><${Pill} s=${b.status} /></div>${b.status === 'confirmed' && html`<${SlideToConfirm} text=${`Slide to send ${b.participants} ATVs`} onConfirm=${() => run(`/staff/atv/${b.id}/dispatch`, `${b.participants} ATVs out. Tracking automatically.`, true)} />`}</section>`)}
    <h2 class="st-h">Fleet <span>${d.atvs.filter(a => a.status === 'available').length} free</span></h2>
    <div class="st-grid">${d.atvs.map(a => { const t = a.trip; const el = t ? Math.round((Date.now() - Date.parse(t.start_at)) / 1000) : 0; const plan = t?.planned_end ? (Date.parse(t.planned_end) - Date.parse(t.start_at)) / 1000 : 0;
      return html`<div class=${'st-room ' + (a.status === 'in_use' ? 'cleaning' : a.status === 'maintenance' ? 'out_of_order' : 'clean')}><b>${a.code}</b><span>${Number(a.hours).toFixed(1)} engine h</span><${Pill} s=${a.status} />
        ${t && html`<small>${t.rider}</small><small class="timer"><i></i>${mmss(el)}${plan ? ` / ${mmss(plan)}` : ''}</small>${plan > 0 && html`<div class="lb-bar"><i style=${`width:${Math.min(100, el / plan * 100)}%`}></i></div>`}`}
        ${a.status === 'available' && html`<button class="btn sm" onClick=${() => setRide(a)}>Start ride</button>`}${a.status === 'in_use' && html`<button class="btn sm gold" onClick=${() => run(`/staff/atv/${a.id}/end`, `${a.code} back at base`)}>End ride</button>`}${a.status === 'maintenance' && html`<button class="btn sm ghost" onClick=${() => run(`/staff/atv/${a.id}/service`, `${a.code} serviced and ready`)}>Serviced</button>`}</div>`; })}</div>
    ${ride && html`<${Modal} title=${`Start ride on ${ride.code}`} onClose=${() => setRide(null)} footer=${html`<button class="btn big gold" onClick=${() => run(`/staff/atv/${ride.id}/start`, `${ride.code} out on a ride`, true)}>Start ride</button>`}><${Field} label="Rider name"><input id="atv-rider" value=${rider} onInput=${e => setRider(e.target.value)} /></${Field}></${Modal}>`}`;
}

// ---------- Inventory (stock check, usage and deliveries) ----------
const REASONS = { out: ['Housekeeping', 'Guest request', 'Activity', 'Kitchen', 'Repair', 'Damaged'], in: ['Supplier delivery', 'Returned unused', 'Transfer from store'] };
function Inventory({ refresh }) {
  const [d, reload] = useLoad('/staff/inventory', 30000);
  const [q, setQ] = useState(''); const [cat, setCat] = useState('All'); const [low, setLow] = useState(false); const [mv, setMv] = useState(null);
  if (!d) return html`<p class="muted">Loading stock…</p>`;
  const cats = ['All', ...new Set(d.items.map(i => i.category))];
  const list = d.items.filter(i => (cat === 'All' || i.category === cat) && (!low || Number(i.stock) <= Number(i.min_stock)) && i.name.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => (Number(a.stock) / Math.max(1, a.min_stock)) - (Number(b.stock) / Math.max(1, b.min_stock)));
  const lowCount = d.items.filter(i => Number(i.stock) <= Number(i.min_stock)).length;
  return html`
    <section class="st-card st-readiness"><${Ring} pct=${1 - lowCount / d.items.length} size=${84} stroke=${9} color=${lowCount ? 'var(--warn)' : 'var(--ok)'}><b>${d.items.length - lowCount}</b><span>of ${d.items.length} OK</span></${Ring}><div><b>${lowCount ? `${lowCount} items need restocking` : 'All stock above minimum'}</b><span class="small muted">Record what you use and what arrives. The office sees it straight away.</span></div></section>
    <div class="st-card st-scan"><${Field} label="Find an item"><input id="inv-q" type="search" placeholder="Towels, petrol, bait…" value=${q} onInput=${e => setQ(e.target.value)} /></${Field}><button class=${'btn big ' + (low ? 'gold' : 'ghost')} onClick=${() => setLow(x => !x)}>${low ? 'Low only' : 'Show low'}</button></div>
    <div class="chips st-chips">${cats.map(c => html`<button class=${'chip' + (cat === c ? ' on' : '')} onClick=${() => setCat(c)}>${c}</button>`)}</div>
    ${list.map(i => { const ratio = Number(i.stock) / Math.max(1, Number(i.min_stock) * 3); const isLow = Number(i.stock) <= Number(i.min_stock);
      return html`<section class=${'st-card inv' + (isLow ? ' low' : '')}><div class="st-row"><div><b>${i.name}</b><span class="small muted">${i.category}${i.supplier ? ' · ' + i.supplier : ''}</span></div><div class="inv-qty"><b>${i.stock}</b><span>${i.unit}</span></div></div>
        <div class="inv-bar"><i style=${`width:${Math.min(100, ratio * 100)}%`}></i><em style=${`left:${Math.min(100, 100 / 3)}%`} title="Minimum"></em></div>
        <div class="st-row small"><span class=${isLow ? 'inv-warn' : 'muted'}>${isLow ? `Low: minimum is ${i.min_stock} ${i.unit}` : `Minimum ${i.min_stock} ${i.unit}`}</span></div>
        <div class="st-btns"><button class="btn ghost" onClick=${() => setMv({ i, type: 'out' })}>− Used</button><button class="btn" onClick=${() => setMv({ i, type: 'in' })}>+ Received</button></div></section>`; })}
    ${!list.length && html`<section class="st-card empty-state"><${Icon} d=${BADGE_ICON.stock} size=${30} /><p>No items match.</p></section>`}
    <h2 class="st-h">Latest movements</h2><section class="st-card feed">${d.recent.map(t => html`<div class="fd"><span class=${'fd-ico ' + (t.type === 'in' ? 'in' : 'out')}>${t.type === 'in' ? '+' : t.type === 'out' ? '−' : '='}</span><div><b>${t.item}</b> ${t.type === 'in' ? 'received' : t.type === 'out' ? 'used' : 'counted'} ${t.qty} ${t.unit}<small>${t.reason || ''} · ${t.by_user || ''} · ${ago(t.created_at)}</small></div><span class="small muted">${t.balance} left</span></div>`)}</section>
    ${mv && html`<${StockMove} mv=${mv} onClose=${() => setMv(null)} onDone=${() => { reload(); refresh(); }} />`}`;
}
function StockMove({ mv, onClose, onDone }) {
  const [qty, setQty] = useState(1); const [reason, setReason] = useState(REASONS[mv.type][0]); const [note, setNote] = useState(''); const [err, setErr] = useState('');
  const after = mv.type === 'in' ? Number(mv.i.stock) + Number(qty) : Number(mv.i.stock) - Number(qty);
  const save = async () => { setErr(''); try { await api('POST', `/staff/inventory/${mv.i.id}/move`, { type: mv.type, qty: Number(qty), reason: note ? `${reason}: ${note}` : reason }); buzz(30); playEffect('chime'); toast(`${mv.type === 'in' ? 'Received' : 'Used'} ${qty} ${mv.i.unit} ${mv.i.name}`); onDone(); onClose(); } catch (e) { setErr(e.message); buzz([60, 40, 60]); } };
  const step = n => setQty(q => Math.max(1, Number(q) + n));
  return html`<${Modal} title=${`${mv.type === 'in' ? 'Received' : 'Used'}: ${mv.i.name}`} onClose=${onClose} footer=${html`<button class=${'btn big ' + (mv.type === 'in' ? '' : 'gold')} disabled=${after < 0} onClick=${save}>${mv.type === 'in' ? `Add ${qty} ${mv.i.unit}` : `Take ${qty} ${mv.i.unit}`}</button>`}>
    <div class="stepper"><button type="button" aria-label="Less" onClick=${() => step(-1)}>−</button><input id="mv-qty" type="number" min="1" step="any" value=${qty} onInput=${e => setQty(e.target.value)} aria-label="Quantity" /><button type="button" aria-label="More" onClick=${() => step(1)}>+</button></div>
    <div class="chips">${[5, 10].map(n => html`<button type="button" class="chip" onClick=${() => step(n)}>+${n}</button>`)}</div>
    <div class="summary"><div><span>In stock now</span><b>${mv.i.stock} ${mv.i.unit}</b></div><div><span>After this</span><b class=${after < 0 ? 'inv-warn' : after <= mv.i.min_stock ? 'inv-warn' : ''}>${after < 0 ? 'Not enough stock' : `${Math.round(after * 100) / 100} ${mv.i.unit}`}</b></div></div>
    <div class="field"><span>${mv.type === 'in' ? 'Where from' : 'What for'}</span></div><div class="chips">${REASONS[mv.type].map(r => html`<button type="button" class=${'chip' + (reason === r ? ' on' : '')} onClick=${() => setReason(r)}>${r}</button>`)}</div>
    <${Field} label="Note (optional)"><input id="mv-note" placeholder=${mv.type === 'in' ? 'PO number, delivery note…' : 'Room GC2, ATV-04…'} value=${note} onInput=${e => setNote(e.target.value)} /></${Field}>
    ${err && html`<div class="err">${err}</div>`}</${Modal}>`;
}

// Printable QR codes for each room door (admin)
export function RoomQr({ rooms }) {
  const base = location.origin + location.pathname;
  const svg = text => { try { const q = window.qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch { return ''; } };
  return html`<div>${MODE !== 'server' && html`<p class="small muted">QR codes point to this page's address. Print them from the Node server version so they open the staff app on the resort's own address.</p>`}
    <div class="qrgrid">${rooms.map(r => html`<figure><div class="qr" dangerouslySetInnerHTML=${{ __html: svg(`${base}#staff-room-${r.code}`) }}></div><figcaption><b>${r.code}</b><span>${r.unit}</span></figcaption></figure>`)}</div></div>`;
}
