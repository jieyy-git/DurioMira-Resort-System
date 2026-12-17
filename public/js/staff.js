// Staff portal: a phone-first app for the 10 resort staff. Each role sees only its own screens.
import { html, useState, useEffect, Field, Pill, toast, ask, Logo, fmtDate, fmtTime, label, Modal } from './ui.js';
import { api, MODE } from './api.js';
import { playEffect } from './sound.js';

const TABS = { today: ['Today', 'M12 8v4l3 2M12 3a9 9 0 100 18 9 9 0 000-18z'], rooms: ['Rooms', 'M3 11l9-7 9 7v9H3z'], frontdesk: ['Front desk', 'M4 7h16v12H4zM8 7V4h8v3'], buggy: ['Buggy', 'M5 16h14l-2-7H7zM7 19a1 1 0 100-2 1 1 0 000 2zm10 0a1 1 0 100-2 1 1 0 000 2z'], atv: ['ATVs', 'M5 17a3 3 0 106 0 3 3 0 00-6 0zm8 0a3 3 0 106 0 3 3 0 00-6 0zM7 14l3-6h5l3 6'] };
const HK = { dirty: ['Dirty', 'danger'], cleaning: ['Cleaning', 'pending'], clean: ['Clean', 'success'], inspected: ['Inspected', 'info'], out_of_order: ['Out of order', 'maintenance'] };
const Icon = ({ d }) => html`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d=${d} /></svg>`;
const act = async (fn, ok) => { try { const r = await fn(); ok && toast(typeof ok === 'function' ? ok(r) : ok); return r; } catch (e) { toast(e.message, 'error'); return null; } };
function useLoad(path, every = 0) {
  const [d, setD] = useState(null); const [n, setN] = useState(0);
  useEffect(() => { let live = true; const go = () => api('GET', path).then(x => live && setD(x)).catch(e => live && toast(e.message, 'error')); go(); const t = every ? setInterval(go, every) : null; return () => { live = false; t && clearInterval(t); }; }, [path, n]);
  return [d, () => setN(x => x + 1)];
}

export function StaffLogin({ onDone }) {
  const [f, setF] = useState({ email: '', password: '' }); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async e => { e.preventDefault(); setErr(''); setBusy(true); try { onDone(await api('POST', '/auth/login', { ...f, portal: 'staff' })); } catch (x) { setErr(x.message); } finally { setBusy(false); } };
  return html`<div class="st-login"><form onSubmit=${submit}>
    <div class="logo" style="color:#fff"><${Logo} /> DurioMira Staff</div>
    <p>Sign in with the staff login your supervisor gave you.</p>
    <${Field} label="Email"><input id="sl-email" type="email" autocomplete="username" value=${f.email} onInput=${e => setF({ ...f, email: e.target.value })} /></${Field}>
    <${Field} label="Password"><input type="password" autocomplete="current-password" value=${f.password} onInput=${e => setF({ ...f, password: e.target.value })} /></${Field}>
    ${err && html`<div class="err" role="alert">${err}</div>`}
    <button class="btn gold big" disabled=${busy}>${busy ? 'Signing in…' : 'Sign in'}</button>
    <details class="small"><summary>Demo staff logins (password Staff1234)</summary><p>rosli@duriomira.my · Supervisor<br/>nadia@duriomira.my · Front desk<br/>salmah@duriomira.my · Housekeeping<br/>ravi@duriomira.my · Maintenance / ATV<br/>hamdan@duriomira.my · Security / Buggy</p></details>
  </form></div>`;
}

export function StaffApp({ page, roomCode, onLogout }) {
  const [me, reload] = useLoad('/staff/me', 30000);
  if (!me) return html`<div class="boot"><div class="boot-mark">DurioMira</div><p>Loading your shift…</p></div>`;
  const tab = me.screens.includes(page) ? page : roomCode && me.screens.includes('rooms') ? 'rooms' : 'today';
  const P = { today: Today, rooms: Rooms, frontdesk: FrontDesk, buggy: Buggy, atv: Atv }[tab];
  return html`<div class="st">
    <header class="st-top"><div><b>${me.staff?.name || me.user.name}</b><span>${me.staff?.role || 'Administrator'}</span></div>
      <button class="btn sm light" onClick=${async () => (await ask('Sign out of the staff app?', { ok: 'Sign out' })) && onLogout()}>Sign out</button></header>
    <main class="st-main"><${P} me=${me} reloadMe=${reload} roomCode=${roomCode} /></main>
    <nav class="st-nav">${me.screens.map(k => html`<a href=${'#staff-' + k} class=${tab === k ? 'on' : ''}><${Icon} d=${TABS[k][1]} /><span>${TABS[k][0]}</span>${k === 'buggy' && me.counts.buggy > 0 && html`<i>${me.counts.buggy}</i>`}${k === 'rooms' && me.counts.dirty > 0 && html`<i>${me.counts.dirty}</i>`}</a>`)}</nav>
  </div>`;
}

function Today({ me, reloadMe }) {
  const a = me.attendance;
  const clock = () => act(() => api('POST', '/staff/clock'), r => r.time_out ? `Clocked out at ${r.time_out}` : `Clocked in at ${r.time_in}`).then(reloadMe);
  const setTask = (t, status) => act(() => api('PUT', `/staff/tasks/${t.id}`, { status }), status === 'done' ? 'Task done' : 'Task started').then(reloadMe);
  return html`
    ${me.staff && html`<section class="st-card st-clock"><div><small>${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</small>
      <b>${!a ? 'Not clocked in' : a.time_out ? `Shift done ${a.time_in}–${a.time_out}` : `On shift since ${a.time_in}`}</b>${a && html`<${Pill} s=${a.status} />`}<span class="small muted">${me.staff.shift || ''}</span></div>
      ${!(a && a.time_out) && html`<button class=${'btn big ' + (a ? 'ghost' : 'gold')} onClick=${clock}>${a ? 'Clock out' : 'Clock in'}</button>`}</section>`}
    <h2 class="st-h">${me.supervisor ? 'Open tasks (all staff)' : 'My tasks'} <span>${me.tasks.length}</span></h2>
    ${me.tasks.length ? me.tasks.map(t => html`<section class="st-card"><div class="st-row"><div><b>${t.title}</b><span class="small muted">${t.area || ''}${t.due ? ' · due ' + fmtDate(t.due) : ''}${me.supervisor ? ' · ' + t.who : ''}</span></div>${t.priority === 'high' && html`<span class="pill high">High</span>`}</div>
      <div class="st-btns">${t.status === 'todo' && html`<button class="btn big ghost" onClick=${() => setTask(t, 'in_progress')}>Start</button>`}<button class="btn big" onClick=${() => setTask(t, 'done')}>Mark done</button></div></section>`)
      : html`<section class="st-card"><p class="muted">No open tasks. Nice work.</p></section>`}`;
}

function Rooms({ me, reloadMe, roomCode }) {
  const [rooms, reload] = useLoad('/staff/rooms', 20000);
  const [f, setF] = useState('all'); const [open, setOpen] = useState(null); const [code, setCode] = useState('');
  useEffect(() => { if (rooms && roomCode) { const r = rooms.find(x => x.code.toLowerCase() === roomCode.toLowerCase()); r ? setOpen(r) : toast(`No room ${roomCode}`, 'error'); } }, [rooms, roomCode]);
  if (!rooms) return html`<p class="muted">Loading rooms…</p>`;
  const go = e => { e.preventDefault(); const r = rooms.find(x => x.code.toLowerCase() === code.trim().toLowerCase()); if (r) { setOpen(r); setCode(''); } else toast(`No room called ${code}`, 'error'); };
  const set = async (r, s) => { const ok = await act(() => api('POST', `/staff/rooms/${r.id}/status`, { hk_status: s }), `Room ${r.code}: ${HK[s][0]}`); if (ok) { setOpen(null); reload(); reloadMe(); if (location.hash.startsWith('#staff-room-')) location.hash = 'staff-rooms'; } };
  const list = rooms.filter(r => f === 'all' || r.hk_status === f);
  return html`
    <form class="st-card st-scan" onSubmit=${go}><${Field} label="Scan the room QR, or type the room code"><input id="room-code" placeholder="e.g. GC2" autocapitalize="characters" value=${code} onInput=${e => setCode(e.target.value)} /></${Field}><button class="btn big">Open</button></form>
    <div class="chips st-chips">${['all', 'dirty', 'cleaning', 'clean', 'inspected', 'out_of_order'].map(k => html`<button class=${'chip' + (f === k ? ' on' : '')} onClick=${() => setF(k)}>${k === 'all' ? 'All' : HK[k][0]} ${k === 'all' ? rooms.length : rooms.filter(r => r.hk_status === k).length}</button>`)}</div>
    <div class="st-grid">${list.map(r => html`<button class=${'st-room ' + r.hk_status} onClick=${() => setOpen(r)}><b>${r.code}</b><span>${r.unit}</span><${Pill} s=${HK[r.hk_status][1]}>${HK[r.hk_status][0]}</${Pill}>${r.guest && html`<small>Occupied · out ${fmtDate(r.guest.check_out)}</small>`}</button>`)}</div>
    ${open && html`<${Modal} title=${`Room ${open.code} · ${open.unit}`} onClose=${() => setOpen(null)}>
      <div class="summary"><div><span>Status</span><${Pill} s=${HK[open.hk_status][1]}>${HK[open.hk_status][0]}</${Pill}></div><div><span>Guest</span><b>${open.guest ? `${open.guest.name} · ${open.guest.guests} pax · out ${fmtDate(open.guest.check_out)}` : 'Vacant'}</b></div><div><span>Last update</span><b>${open.updated_by || '—'} · ${fmtTime(open.updated_at)}</b></div></div>
      <div class="st-actions">
        ${open.hk_status !== 'cleaning' && html`<button class="btn big ghost" onClick=${() => set(open, 'cleaning')}>Start cleaning</button>`}
        <button class="btn big" onClick=${() => set(open, 'clean')}>Mark clean</button>
        ${me.supervisor && html`<button class="btn big gold" onClick=${() => set(open, 'inspected')}>Inspected, ready for guests</button>`}
        ${open.hk_status !== 'dirty' && html`<button class="btn big ghost" onClick=${() => set(open, 'dirty')}>Mark dirty</button>`}
        <button class="btn big danger" onClick=${() => set(open, 'out_of_order')}>Report out of order</button>
      </div></${Modal}>`}`;
}

function FrontDesk() {
  const [d, reload] = useLoad('/staff/frontdesk', 30000);
  if (!d) return html`<p class="muted">Loading…</p>`;
  const ci = b => act(() => api('POST', `/staff/bookings/${b.id}/checkin`), r => `${b.guest_name} checked in${r.room ? ` to room ${r.room}` : ''}`).then(() => { playEffect('chime'); reload(); });
  const co = async b => { if (await ask(`Check out ${b.guest_name} from ${b.room ? 'room ' + b.room : b.unit}? Housekeeping will be told to clean it.`, { ok: 'Check out' })) act(() => api('POST', `/staff/bookings/${b.id}/checkout`), `${b.guest_name} checked out`).then(reload); };
  const Row = ({ b, children }) => html`<section class="st-card"><div class="st-row"><div><b>${b.guest_name}</b><span class="small muted">${b.ref} · ${b.unit}${b.room ? ' · room ' + b.room : ''} · ${b.guests} pax · ${fmtDate(b.check_in)} → ${fmtDate(b.check_out)}</span>${b.requests && html`<span class="small">Note: ${b.requests}</span>`}${b.phone && html`<span class="small">Tel ${b.phone}</span>`}</div></div>${children}</section>`;
  return html`
    <h2 class="st-h">Arrivals today <span>${d.arrivals.length}</span></h2>
    ${d.arrivals.length ? d.arrivals.map(b => html`<${Row} b=${b}><div class="st-btns"><button class="btn big gold" onClick=${() => ci(b)}>Check in</button></div></${Row}>`) : html`<p class="muted">All arrivals are in.</p>`}
    <h2 class="st-h">Departures due <span>${d.departures.length}</span></h2>
    ${d.departures.length ? d.departures.map(b => html`<${Row} b=${b}><div class="st-btns"><button class="btn big" onClick=${() => co(b)}>Check out</button></div></${Row}>`) : html`<p class="muted">No departures due.</p>`}
    <h2 class="st-h">In house <span>${d.inhouse.length}</span></h2>
    ${d.inhouse.map(b => html`<${Row} b=${b}><div class="st-btns"><button class="btn big ghost" onClick=${() => co(b)}>Early check-out</button></div></${Row}>`)}
    <h2 class="st-h">Arriving tomorrow <span>${d.tomorrow.length}</span></h2>
    ${d.tomorrow.map(b => html`<${Row} b=${b} />`)}`;
}

function Buggy({ reloadMe }) {
  const [list, reload] = useLoad('/staff/buggy', 10000);
  const [seen, setSeen] = useState(null);
  useEffect(() => { if (!list) return; const waiting = list.filter(r => r.status === 'requested').map(r => r.id); if (seen && waiting.some(id => !seen.includes(id))) { playEffect('chime'); toast('New buggy request'); } setSeen(waiting); }, [list]);
  if (!list) return html`<p class="muted">Loading…</p>`;
  const doIt = (r, a, msg) => act(() => api('POST', `/staff/buggy/${r.id}/${a}`), msg).then(() => { reload(); reloadMe(); });
  const open = list.filter(r => ['requested', 'assigned'].includes(r.status)), past = list.filter(r => !['requested', 'assigned'].includes(r.status));
  return html`<h2 class="st-h">Waiting and on the way <span>${open.length}</span></h2>
    ${open.length ? open.map(r => html`<section class=${'st-card' + (r.status === 'requested' ? ' st-alert' : '')}><div class="st-row"><div><b>${r.pickup} → ${r.dropoff}</b><span class="small muted">${r.guest_name} · ${r.pax} pax · asked ${fmtTime(r.created_at)}${r.driver ? ' · driver ' + r.driver : ''}</span>${r.notes && html`<span class="small">Note: ${r.notes}</span>`}</div><${Pill} s=${r.status === 'requested' ? 'pending' : 'in_progress'}>${r.status === 'requested' ? 'Waiting' : 'On the way'}</${Pill}></div>
      <div class="st-btns">${r.status === 'requested' ? html`<button class="btn big gold" onClick=${() => doIt(r, 'accept', 'Trip accepted')}>Accept trip</button>` : html`<button class="btn big" onClick=${() => doIt(r, 'done', 'Trip finished')}>Drop-off done</button>`}<button class="btn big ghost" onClick=${async () => (await ask('Cancel this buggy request?', { ok: 'Cancel request', danger: true })) && doIt(r, 'cancel', 'Request cancelled')}>Cancel</button></div></section>`)
      : html`<section class="st-card"><p class="muted">No guests waiting. New requests appear here automatically.</p></section>`}
    <h2 class="st-h">Earlier today <span>${past.length}</span></h2>
    ${past.map(r => html`<section class="st-card"><div class="st-row"><div><b>${r.pickup} → ${r.dropoff}</b><span class="small muted">${r.guest_name} · ${r.driver || '—'} · ${fmtTime(r.done_at || r.created_at)}</span></div><${Pill} s=${r.status === 'done' ? 'completed' : 'cancelled'}>${label(r.status)}</${Pill}></div></section>`)}`;
}

function Atv() {
  const [d, reload] = useLoad('/staff/atv', 15000); const [ride, setRide] = useState(null); const [rider, setRider] = useState('');
  if (!d) return html`<p class="muted">Loading fleet…</p>`;
  const run = (path, msg) => act(() => api('POST', path, { rider }), msg).then(r => { if (r) { setRide(null); setRider(''); reload(); } });
  return html`<h2 class="st-h">Today's ATV rides <span>${d.rides.length}</span></h2>
    ${d.rides.map(b => html`<section class="st-card"><div class="st-row"><div><b>${b.slot} · ${b.guest_name}</b><span class="small muted">${b.ref} · ${b.participants} riders</span></div><${Pill} s=${b.status} /></div>${b.status === 'confirmed' && html`<div class="st-btns"><button class="btn big gold" onClick=${() => act(() => api('POST', `/staff/atv/${b.id}/dispatch`), `${b.participants} ATVs out, tracking automatically`).then(() => { playEffect('atv'); reload(); })}>Dispatch ${b.participants} ATVs</button></div>`}</section>`)}
    <h2 class="st-h">Fleet <span>${d.atvs.filter(a => a.status === 'available').length} free</span></h2>
    <div class="st-grid">${d.atvs.map(a => html`<div class=${'st-room ' + (a.status === 'in_use' ? 'cleaning' : a.status === 'maintenance' ? 'out_of_order' : 'clean')}><b>${a.code}</b><span>${Number(a.hours).toFixed(1)} h</span><${Pill} s=${a.status} />${a.trip && html`<small>${a.trip.rider} · ${a.trip.mode}</small>`}
      ${a.status === 'available' && html`<button class="btn sm" onClick=${() => setRide(a)}>Start ride</button>`}${a.status === 'in_use' && html`<button class="btn sm gold" onClick=${() => run(`/staff/atv/${a.id}/end`, `${a.code} back at base`)}>End ride</button>`}${a.status === 'maintenance' && html`<button class="btn sm ghost" onClick=${() => run(`/staff/atv/${a.id}/service`, `${a.code} serviced`)}>Serviced</button>`}</div>`)}</div>
    ${ride && html`<${Modal} title=${`Start ride on ${ride.code}`} onClose=${() => setRide(null)} footer=${html`<button class="btn big gold" onClick=${() => run(`/staff/atv/${ride.id}/start`, `${ride.code} out on a ride`)}>Start ride</button>`}><${Field} label="Rider name"><input id="atv-rider" value=${rider} onInput=${e => setRider(e.target.value)} /></${Field}></${Modal}>`}`;
}

// Printable QR codes for each room door (admin)
export function RoomQr({ rooms }) {
  const base = location.origin + location.pathname;
  const svg = text => { try { const q = window.qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch { return ''; } };
  return html`<div>${MODE !== 'server' && html`<p class="small muted">QR codes point to this page's address. Print them from the Node server version so they open the staff app on the resort's own address.</p>`}
    <div class="qrgrid">${rooms.map(r => html`<figure><div class="qr" dangerouslySetInnerHTML=${{ __html: svg(`${base}#staff-room-${r.code}`) }}></div><figcaption><b>${r.code}</b><span>${r.unit}</span></figcaption></figure>`)}</div></div>`;
}
