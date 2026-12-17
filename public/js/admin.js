// Administrative dashboard.
import { html, useState, useEffect, useMemo, IMG, RM, todayStr, addDays, fmtDate, fmtTime, Field, Pill, toast, ask, useApi, Loading, DataTable, FormModal, Modal, Bars, Columns, Legend, Stat, Logo, label, copyText, toCsv } from './ui.js';
import { api, MODE } from './api.js';
import { playEffect } from './sound.js';
import { RoomQr } from './staff.js';

const C = { stays: '#1f3d2b', activities: '#8fa98a', durian: '#b8924a', expenses: '#b3412e' };
const PAGES = [
  ['overview', 'Overview', 'M3 13h8V3H3zm10 8h8V11h-8zM3 21h8v-6H3zm10-18v6h8V3z'],
  ['stays', 'Accommodation', 'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z'],
  ['activities', 'Activities & ATVs', 'M5 17a3 3 0 106 0 3 3 0 00-6 0zm8 0a3 3 0 106 0 3 3 0 00-6 0zM7 14l3-6h5l3 6'],
  ['inventory', 'Inventory', 'M4 7l8-4 8 4v10l-8 4-8-4zm0 0l8 4 8-4M12 11v10'],
  ['durian', 'Durian & quota', 'M12 3c-5 4-7 8-7 12a7 7 0 0014 0c0-4-2-8-7-12z'],
  ['staff', 'Staff', 'M16 11a4 4 0 10-8 0 4 4 0 008 0zM4 21a8 8 0 0116 0'],
  ['finance', 'Finance', 'M4 19h16M7 16V9m5 7V5m5 11v-4'],
  ['reports', 'Reports', 'M6 3h9l4 4v14H6zM9 12h6M9 16h6'],
  ['notifications', 'Notifications', 'M6 8a6 6 0 1112 0c0 7 3 8 3 8H3s3-1 3-8m4 12a2 2 0 004 0'],
  ['settings', 'Settings', 'M12 15a3 3 0 100-6 3 3 0 000 6zm7-3l2-1-2-4-2 1-2-2V4h-4v2l-2 2-2-1-2 4 2 1v0l-2 1 2 4 2-1 2 2v2h4v-2l2-2 2 1 2-4z'],
];
const Icon = ({ d }) => html`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d=${d} /></svg>`;
const run = async (fn, ok) => { try { const r = await fn(); if (ok) toast(ok); return r; } catch (e) { toast(e.message, 'error'); throw e; } };

export function AdminLogin({ onDone }) {
  const [f, setF] = useState({ email: 'admin@duriomira.my', password: '' }); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async e => { e.preventDefault(); setErr(''); setBusy(true); try { onDone(await api('POST', '/auth/login', { ...f, portal: 'admin' })); } catch (x) { setErr(x.message); } finally { setBusy(false); } };
  return html`<div class="login-wrap"><div class="art"><img src=${IMG('pool')} alt="Pool pavilion at DurioMira" /></div>
    <form onSubmit=${submit}><a class="logo" href="#home" style="color:var(--forest)"><${Logo} /> DurioMira</a>
      <h1 style="font-size:34px">Resort management</h1><p class="muted">Staff and administrator sign-in. Guests can <a href="#home">return to the resort site</a>.</p>
      <${Field} label="Email"><input id="al-email" type="email" autocomplete="username" value=${f.email} onInput=${e => setF({ ...f, email: e.target.value })} /></${Field}>
      <${Field} label="Password"><input type="password" autocomplete="current-password" value=${f.password} onInput=${e => setF({ ...f, password: e.target.value })} /></${Field}>
      ${err && html`<div class="err" role="alert">${err}</div>`}
      <button class="btn" disabled=${busy}>${busy ? 'Signing in…' : 'Sign in to dashboard'}</button>
      <p class="small muted">Demo administrator: admin@duriomira.my / Admin1234</p></form></div>`;
}

export function Admin({ page, user, onLogout }) {
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const refreshBadge = () => api('GET', '/admin/notifications').then(n => setUnread(n.filter(x => !Number(x.read)).length)).catch(() => {});
  useEffect(() => { refreshBadge(); const t = setInterval(refreshBadge, 30000); return () => clearInterval(t); }, [page]);
  const P = { overview: Overview, stays: Stays, activities: Activities, inventory: Inventory, durian: Durian, staff: Staff, finance: Finance, reports: Reports, notifications: Notes, settings: Settings }[page] || Overview;
  const title = (PAGES.find(p => p[0] === page) || PAGES[0])[1];
  return html`<div class="admin">
    <aside class=${'side' + (open ? ' open' : '')} onClick=${() => setOpen(false)}>
      <a class="logo" href="#admin"><${Logo} size=${30} /> DurioMira Ops</a>
      ${PAGES.map(([k, l, d]) => html`<a href=${'#admin-' + k} class=${page === k ? 'on' : ''}><${Icon} d=${d} />${l}${k === 'notifications' && unread > 0 && html`<span class="badge">${unread}</span>`}</a>`)}
      <span class="sp"></span>
      <a href="#home"><${Icon} d="M15 18l-6-6 6-6" />Guest website</a>
      <a href="#admin" onClick=${e => { e.preventDefault(); onLogout(); }}><${Icon} d="M9 21H5V3h4m7 14l5-5-5-5m5 5H9" />Sign out</a>
    </aside>
    <main class="main">
      <div class="topbar"><div style="display:flex;gap:10px;align-items:center"><button class="btn sm ghost mtoggle" aria-label="Open menu" onClick=${() => setOpen(true)}>☰</button><div><h1>${title}</h1><div class="sub">${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · ${user.name}</div></div></div>
        <a class="btn sm ghost" href="#admin-notifications">Alerts${unread ? ` (${unread})` : ''}</a></div>
      <${P} refreshBadge=${refreshBadge} user=${user} />
    </main></div>`;
}

// ---------------- overview ----------------
function Overview() {
  const [d, , err] = useApi('/admin/overview');
  if (!d) return html`<${Loading} error=${err} />`;
  const t = d.totals;
  return html`
    <div class="stats">
      <${Stat} label="Active reservations" value=${t.bookings} note=${`${t.in_house} families in house`} />
      <${Stat} label="Occupancy tonight" value=${t.occupancy_today + '%'} note="of family capacity" />
      <${Stat} label="Revenue this month" value=${RM(t.revenue_month)} note="stays, activities, durian" />
      <${Stat} label="Activity guests today" value=${t.activity_today} note="participants booked" />
      <${Stat} label="Inventory alerts" value=${t.low_stock} note="items at or below minimum" alert=${t.low_stock > 0} />
      <${Stat} label="ATVs out" value=${`${t.atvs_out}/${t.atvs_total}`} note="fleet in use" />
      <${Stat} label="Rooms to clean" value=${t.rooms_dirty} note="dirty or being cleaned" alert=${t.rooms_dirty > 3} />
      <${Stat} label="Buggy requests" value=${t.buggy_waiting} note="guests waiting" alert=${t.buggy_waiting > 0} />
      <${Stat} label="Durian quota today" value=${d.durian.in_season ? `${d.durian.remaining}/${d.durian.quota}` : 'Off'} note=${d.durian.in_season ? 'fruits left' : 'out of season'} />
    </div>
    <div class="panels">
      <div class="panel"><h3>Revenue and expenses, last 6 months</h3><${Columns} items=${d.months} keys=${['stays', 'activities', 'durian']} colors=${[C.stays, C.activities, C.durian]} fmt=${v => v >= 1000 ? 'RM ' + (v / 1000).toFixed(1) + 'k' : RM(v)} />
        <${Legend} items=${[['Stays', C.stays], ['Activities', C.activities], ['Durian', C.durian]]} />
        <p class="small muted mt">Expenses this month: ${RM(d.months.at(-1).expenses)}</p></div>
      <div class="panel"><h3>Occupancy, next 14 days</h3><div class="spark">${d.occupancy.map((o, i) => html`<i class=${o.pct >= 75 ? 'hi' : ''} style=${`height:${Math.max(2, o.pct)}%`} title=${`${fmtDate(o.date)}: ${o.used}/${o.capacity} families (${o.pct}%)`}></i>`)}</div>
        <div class="legend mt"><span>${fmtDate(d.occupancy[0].date)}</span><span style="margin-left:auto">${fmtDate(d.occupancy.at(-1).date)}</span></div><p class="small muted">Gold bars are nights at 75% or more of the privacy cap.</p></div>
      <div class="panel"><h3>Upcoming check-ins <a class="btn sm ghost" href="#admin-stays">All</a></h3><div class="list">${d.upcoming.length ? d.upcoming.map(b => html`<div class="li"><div><b>${b.guest_name}</b><small>${b.unit} · ${fmtDate(b.check_in)} · ${b.guests} guests</small></div><${Pill} s=${b.status} /></div>`) : html`<p class="muted">No arrivals in the next 7 days.</p>`}</div></div>
      <div class="panel"><h3>Today's activities <a class="btn sm ghost" href="#admin-activities">Manage</a></h3><div class="list">${d.today_activities.length ? d.today_activities.map(b => html`<div class="li"><div><b>${b.slot} · ${b.activity}</b><small>${b.guest_name} · ${b.participants} pax</small></div><${Pill} s=${b.status} /></div>`) : html`<p class="muted">Nothing booked today.</p>`}</div></div>
      <div class="panel"><h3>Inventory alerts <a class="btn sm ghost" href="#admin-inventory">Restock</a></h3><div class="list">${d.alerts.length ? d.alerts.map(a => html`<div class="li"><div><b>${a.name}</b><small>Minimum ${a.min_stock} ${a.unit}</small></div><span class="pill danger">${a.stock} ${a.unit}</span></div>`) : html`<p class="muted">All stock above minimum.</p>`}</div></div>
    </div>`;
}

// ---------------- accommodation ----------------
function Stays() {
  const [tab, setTab] = useState('reservations');
  const [bookings, reload] = useApi('/admin/bookings'); const [units, reloadUnits] = useApi('/admin/units');
  const [ci, setCi] = useState(todayStr()); const [co, setCo] = useState(addDays(todayStr(), 1));
  const [load] = useApi(`/admin/units/availability?check_in=${ci}&check_out=${co}`, [bookings]);
  const [form, setForm] = useState(null); const [view, setView] = useState(null);
  const unitOpts = (units || []).map(u => ({ value: String(u.id), label: u.name }));
  const fields = [
    { k: 'guest_name', label: 'Guest name', required: true }, { k: 'email', label: 'Email', type: 'email', required: true }, { k: 'phone', label: 'Phone' },
    { k: 'unit_id', label: 'Unit', type: 'select', options: unitOpts, required: true }, { k: 'guests', label: 'Guests', type: 'number', min: 1, required: true, default: 2 },
    { k: 'check_in', label: 'Check-in', type: 'date', required: true, default: todayStr() }, { k: 'check_out', label: 'Check-out', type: 'date', required: true, default: addDays(todayStr(), 1) },
    { k: 'status', label: 'Status', type: 'select', options: ['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled'], required: true, default: 'confirmed' },
    { k: 'requests', label: 'Requests / notes', type: 'textarea' },
  ];
  const unitFields = [{ k: 'name', label: 'Name', required: true }, { k: 'type', label: 'Type', type: 'select', options: ['glamping', 'cabin'], required: true }, { k: 'price', label: 'Price per night (RM)', type: 'number', min: 0, required: true }, { k: 'max_guests', label: 'Max guests per family', type: 'number', min: 1, required: true }, { k: 'family_cap', label: 'Family cap (3 or 4)', type: 'number', min: 3, max: 4, required: true, default: 4 }, { k: 'status', label: 'Status', type: 'select', options: ['active', 'maintenance'], required: true, default: 'active' }, { k: 'image', label: 'Photo', type: 'select', options: ['glamping-couple', 'cabin-slope', 'standard-cabin', 'cabin-exterior', 'porch', 'cabins', 'garden-path'], default: 'cabins' }, { k: 'amenities', label: 'Amenities (comma separated)' }, { k: 'description', label: 'Description', type: 'textarea' }];
  const setStatus = async (b, status) => { await run(() => api('PUT', `/admin/bookings/${b.id}`, { status }), `${b.ref} → ${label(status)}`); reload(); };
  const del = async b => { if (await ask(`Delete ${b.ref} permanently? Use Cancel instead to keep the record.`, { ok: 'Delete', danger: true })) { await run(() => api('DELETE', `/admin/bookings/${b.id}`), 'Booking deleted'); reload(); } };
  return html`<div class="tabs">${['reservations', 'units', 'rooms', 'availability'].map(t => html`<button class=${'chip' + (tab === t ? ' on' : '')} onClick=${() => setTab(t)}>${label(t)}</button>`)}</div>
  ${tab === 'reservations' && html`<div class="panel">${!bookings ? html`<${Loading} />` : html`<${DataTable} rows=${bookings} search=${['ref', 'guest_name', 'email', 'unit']} sort=${{ k: 'check_in', dir: -1 }}
      filters=${[{ k: 'status', label: 'Status', options: ['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled'] }, { k: 'unit_id', label: 'Unit', options: unitOpts }, { k: 'when', label: 'When', options: [{ value: 'upcoming', label: 'Upcoming' }, { value: 'inhouse', label: 'In house now' }, { value: 'past', label: 'Past' }], test: (b, v) => v === 'upcoming' ? b.check_in >= todayStr() : v === 'past' ? b.check_out < todayStr() : b.check_in <= todayStr() && b.check_out > todayStr() }]}
      tools=${html`<button class="btn" style="align-self:end" onClick=${() => setForm({})}>New reservation</button>`}
      columns=${[{ k: 'ref', label: 'Ref' }, { k: 'guest_name', label: 'Guest', render: b => html`<button class="btn link" onClick=${() => setView(b)}>${b.guest_name}</button>` }, { k: 'unit', label: 'Unit' }, { k: 'check_in', label: 'Check-in', render: b => fmtDate(b.check_in) }, { k: 'check_out', label: 'Check-out', render: b => fmtDate(b.check_out) }, { k: 'guests', label: 'Pax', num: true }, { k: 'total', label: 'Total', num: true, render: b => RM(b.total) }, { k: 'status', label: 'Status', render: b => html`<${Pill} s=${b.status} />` }]}
      actions=${b => html`${['confirmed', 'pending'].includes(b.status) && html`<button class="btn sm" onClick=${() => setStatus(b, 'checked_in')}>Check in</button>`}${b.status === 'checked_in' && html`<button class="btn sm gold" onClick=${() => setStatus(b, 'checked_out')}>Check out</button>`}<button class="btn sm ghost" onClick=${() => setForm(b)}>Edit</button>${b.status !== 'cancelled' && b.status !== 'checked_out' && html`<button class="btn sm link" onClick=${async () => (await ask(`Cancel ${b.ref}?`, { ok: 'Cancel booking', danger: true })) && setStatus(b, 'cancelled')}>Cancel</button>`}<button class="btn sm link" onClick=${() => del(b)}>Delete</button>`} />`}</div>`}
  ${tab === 'units' && html`<div class="panel"><${DataTable} rows=${units} search=${['name', 'type']} tools=${html`<button class="btn" style="align-self:end" onClick=${() => setForm({ unit: true })}>Add unit</button>`}
      columns=${[{ k: 'name', label: 'Unit', render: u => html`<span style="display:flex;gap:10px;align-items:center"><img src=${IMG(u.image || 'cabins')} alt="" style="width:54px;height:40px;object-fit:cover;border-radius:8px" />${u.name}</span>` }, { k: 'type', label: 'Type', render: u => label(u.type) }, { k: 'price', label: 'Price', num: true, render: u => RM(u.price) }, { k: 'max_guests', label: 'Max guests', num: true }, { k: 'family_cap', label: 'Family cap', num: true }, { k: 'status', label: 'Status', render: u => html`<${Pill} s=${u.status} />` }]}
      actions=${u => html`<button class="btn sm ghost" onClick=${() => setForm({ unit: true, ...u })}>Edit</button><button class="btn sm link" onClick=${async () => { if (await ask(`Delete ${u.name}?`, { ok: 'Delete', danger: true })) { await run(() => api('DELETE', `/admin/units/${u.id}`), 'Unit deleted'); reloadUnits(); } }}>Delete</button>`} /></div>`}
  ${tab === 'rooms' && html`<${RoomsAdmin} />`}
  ${tab === 'availability' && html`<div class="panel"><div class="tools"><${Field} label="From"><input type="date" value=${ci} onInput=${e => { setCi(e.target.value); if (co <= e.target.value) setCo(addDays(e.target.value, 1)); }} /></${Field}><${Field} label="To"><input type="date" min=${addDays(ci, 1)} value=${co} onInput=${e => setCo(e.target.value)} /></${Field}></div>
      <p class="small muted">Each unit takes at most its family cap (3 to 4 families) on any night. When it is reached, new bookings for those nights are refused automatically.</p>
      ${units && load && html`<${Bars} items=${units.map(u => { const l = load.find(x => String(x.id) === String(u.id)) || { used: 0 }; return { label: u.name, parts: [l.used, Math.max(0, u.family_cap - l.used)] }; })} colors=${['#1f3d2b', '#dfe8d9']} fmt=${() => ''} />
      <div class="list mt">${units.map(u => { const l = load.find(x => String(x.id) === String(u.id)) || { used: 0, remaining: u.family_cap }; return html`<div class="li"><b>${u.name}</b><span class=${'avail ' + (l.remaining === 0 ? 'full' : l.remaining === 1 ? 'low' : '')}>${l.used}/${u.family_cap} families · ${l.remaining === 0 ? 'Full' : l.remaining + ' free'}</span></div>`; })}</div>`}</div>`}
  ${form && !form.unit && html`<${FormModal} title=${form.id ? `Edit ${form.ref}` : 'New reservation'} fields=${fields} initial=${form.id ? { ...form, unit_id: String(form.unit_id) } : {}} onClose=${() => setForm(null)}
      onSubmit=${async v => { if (form.id) await run(() => api('PUT', `/admin/bookings/${form.id}`, v), 'Reservation updated'); else await run(() => api('POST', '/admin/bookings', v), 'Reservation created'); reload(); }} />`}
  ${form?.unit && html`<${FormModal} title=${form.id ? `Edit ${form.name}` : 'Add unit'} fields=${unitFields} initial=${form} onClose=${() => setForm(null)}
      onSubmit=${async v => { if (form.id) await run(() => api('PUT', `/admin/units/${form.id}`, v), 'Unit saved'); else await run(() => api('POST', '/admin/units', v), 'Unit added'); reloadUnits(); }} />`}
  ${view && html`<${Modal} title=${`${view.ref} · ${view.guest_name}`} onClose=${() => setView(null)}><div class="summary">
      ${[['Unit', view.unit], ['Dates', `${fmtDate(view.check_in)} → ${fmtDate(view.check_out)} (${view.nights} nights)`], ['Guests', view.guests], ['Email', view.email], ['Phone', view.phone || '—'], ['Requests', view.requests || '—'], ['Booked', fmtTime(view.created_at)], ['Total', RM(view.total)]].map(([a, b]) => html`<div><span>${a}</span><b style="text-align:right">${b}</b></div>`)}
      <div><span>Status</span><${Pill} s=${view.status} /></div></div></${Modal}>`}`;
}

function RoomsAdmin() {
  const [rooms, reload] = useApi('/admin/rooms-view'); const [units] = useApi('/admin/units'); const [form, setForm] = useState(null); const [qr, setQr] = useState(false);
  const HK = ['dirty', 'cleaning', 'clean', 'inspected', 'out_of_order'];
  if (!rooms) return html`<${Loading} />`;
  return html`<div class="panel"><p class="small muted">Rooms are the physical cabins and tents inside each unit type. Check-in assigns a ready room automatically, and check-out marks it dirty and gives a cleaning task to the housekeeper with the fewest open tasks. Staff update status from the staff app by scanning the QR code on the door.</p>
    <div class="stats">${HK.map(k => html`<${Stat} label=${label(k)} value=${rooms.filter(r => r.hk_status === k).length} note="rooms" alert=${k === 'dirty' && rooms.some(r => r.hk_status === k)} />`)}</div>
    <${DataTable} rows=${rooms} search=${['code', 'unit']} sort=${{ k: 'code', dir: 1 }} filters=${[{ k: 'hk_status', label: 'Status', options: HK }]}
      tools=${html`<button class="btn ghost" style="align-self:end" onClick=${() => setQr(true)}>Room QR codes</button><button class="btn" style="align-self:end" onClick=${() => setForm({})}>Add room</button>`}
      columns=${[{ k: 'code', label: 'Room' }, { k: 'unit', label: 'Unit' }, { k: 'hk_status', label: 'Housekeeping', render: r => html`<${Pill} s=${{ dirty: 'danger', cleaning: 'pending', clean: 'success', inspected: 'info', out_of_order: 'maintenance' }[r.hk_status]}>${label(r.hk_status)}</${Pill}>` }, { k: 'guest', label: 'Guest', sortVal: r => r.guest?.name || '', render: r => r.guest ? `${r.guest.name} (out ${fmtDate(r.guest.check_out)})` : 'Vacant' }, { k: 'updated_at', label: 'Updated', render: r => `${fmtTime(r.updated_at)} · ${r.updated_by || ''}` }]}
      actions=${r => html`<select aria-label=${'Set status of ' + r.code} value=${r.hk_status} onChange=${async e => { await run(() => api('POST', `/admin/rooms/${r.id}/status`, { hk_status: e.target.value }), `Room ${r.code} updated`); reload(); }} style="min-height:36px;border-radius:10px;border:1px solid var(--line)">${HK.map(k => html`<option value=${k}>${label(k)}</option>`)}</select><button class="btn sm link" onClick=${async () => { if (await ask(`Delete room ${r.code}?`, { ok: 'Delete', danger: true })) { await run(() => api('DELETE', `/admin/rooms/${r.id}`), 'Room deleted'); reload(); } }}>Delete</button>`} />
    ${form && html`<${FormModal} title="Add room" fields=${[{ k: 'code', label: 'Room code', required: true, hint: 'e.g. GC5' }, { k: 'unit_id', label: 'Unit', type: 'select', options: (units || []).map(u => ({ value: String(u.id), label: u.name })), required: true }, { k: 'hk_status', label: 'Status', type: 'select', options: HK, required: true, default: 'inspected' }]} onClose=${() => setForm(null)} onSubmit=${async v => { await run(() => api('POST', '/admin/rooms', { ...v, updated_at: new Date().toISOString(), updated_by: 'Admin' }), 'Room added'); reload(); }} />`}
    ${qr && html`<${Modal} title="Room QR codes" wide onClose=${() => setQr(false)}><p class="small muted">Print and stick one on each door. Scanning it opens that room in the staff app.</p><${RoomQr} rooms=${[...rooms].sort((a, b) => a.code.localeCompare(b.code))} /></${Modal}>`}
  </div>`;
}

// ---------------- activities & ATVs ----------------
function Activities() {
  const [tab, setTab] = useState('bookings');
  const [rows, reload] = useApi('/admin/activity-bookings'); const [acts, reloadActs] = useApi('/admin/activities');
  const [atvs, reloadAtvs] = useApi('/admin/atvs'); const [trips, reloadTrips] = useApi('/admin/atv-trips');
  const [form, setForm] = useState(null); const [ride, setRide] = useState(null);
  const [sd, setSd] = useState(todayStr()); const [sa, setSa] = useState('');
  const [slots] = useApi(sa ? `/admin/activities/${sa}/slots?date=${sd}` : null, [rows]);
  useEffect(() => { if (acts && !sa) setSa(String(acts[0]?.id)); }, [acts]);
  useEffect(() => { if (tab !== 'atv') return; const t = setInterval(() => { reloadAtvs(); reloadTrips(); }, 15000); return () => clearInterval(t); }, [tab]);
  const actOpts = (acts || []).map(a => ({ value: String(a.id), label: a.name }));
  const all = () => { reload(); reloadAtvs(); reloadTrips(); };
  const dispatch = async b => { await run(() => api('POST', `/admin/activity-bookings/${b.id}/dispatch`), `${b.participants} ATVs dispatched, tracking automatically`); playEffect('atv'); all(); };
  const setStatus = async (b, status) => { await run(() => api('PUT', `/admin/activity-bookings/${b.id}`, { status }), `${b.ref} → ${label(status)}`); all(); };
  const actFields = [{ k: 'name', label: 'Name', required: true }, { k: 'category', label: 'Category', type: 'select', options: ['ATV', 'Durian', 'Water', 'Nature', 'Camping', 'Leisure'], required: true }, { k: 'price', label: 'Price per person (RM)', type: 'number', min: 0, required: true }, { k: 'duration_min', label: 'Duration (minutes)', type: 'number', min: 1, required: true }, { k: 'capacity_per_slot', label: 'Participant limit per slot', type: 'number', min: 1, required: true }, { k: 'slots', label: 'Time slots', hint: 'Comma separated, e.g. 09:00,14:00', required: true }, { k: 'sound', label: 'Sound effect', type: 'select', options: ['atv', 'water', 'birds', 'chime'], default: 'chime' }, { k: 'image', label: 'Photo', type: 'select', options: ['atv', 'orchard-view', 'pool', 'fishing-pond', 'cascade', 'river', 'garden-path', 'cafe', 'flowers', 'waterfall'] }, { k: 'active', label: 'Status', type: 'select', options: [{ value: '1', label: 'Active' }, { value: '0', label: 'Inactive' }], default: '1', required: true }, { k: 'description', label: 'Description', type: 'textarea' }];
  const bookFields = [{ k: 'activity_id', label: 'Activity', type: 'select', options: actOpts, required: true }, { k: 'date', label: 'Date', type: 'date', required: true, default: todayStr() }, { k: 'slot', label: 'Time slot', required: true, hint: 'One of the activity slots, e.g. 09:00' }, { k: 'participants', label: 'Participants', type: 'number', min: 1, required: true, default: 2 }, { k: 'guest_name', label: 'Guest name', required: true }, { k: 'email', label: 'Email', type: 'email' }, { k: 'requests', label: 'Notes', type: 'textarea' }];
  return html`<div class="tabs">${[['bookings', 'Bookings'], ['schedule', 'Slots & schedule'], ['catalog', 'Activities'], ['atv', 'ATV tracking']].map(([t, l]) => html`<button class=${'chip' + (tab === t ? ' on' : '')} onClick=${() => setTab(t)}>${l}</button>`)}</div>
  ${tab === 'bookings' && html`<div class="panel">${!rows ? html`<${Loading} />` : html`<${DataTable} rows=${rows} search=${['ref', 'guest_name', 'activity']} sort=${{ k: 'date', dir: -1 }}
      filters=${[{ k: 'activity_id', label: 'Activity', options: actOpts }, { k: 'status', label: 'Status', options: ['confirmed', 'in_progress', 'completed', 'cancelled'] }, { k: 'd', label: 'Date', options: [{ value: 'today', label: 'Today' }, { value: 'upcoming', label: 'Upcoming' }, { value: 'past', label: 'Past' }], test: (b, v) => v === 'today' ? b.date === todayStr() : v === 'upcoming' ? b.date >= todayStr() : b.date < todayStr() }]}
      tools=${html`<button class="btn" style="align-self:end" onClick=${() => setForm({ booking: true })}>New booking</button>`}
      columns=${[{ k: 'ref', label: 'Ref' }, { k: 'activity', label: 'Activity' }, { k: 'date', label: 'Date', render: b => fmtDate(b.date) }, { k: 'slot', label: 'Slot' }, { k: 'guest_name', label: 'Guest' }, { k: 'participants', label: 'Pax', num: true }, { k: 'total', label: 'Total', num: true, render: b => RM(b.total) }, { k: 'status', label: 'Status', render: b => html`<${Pill} s=${b.status} />` }]}
      actions=${b => html`${b.category === 'ATV' && b.status === 'confirmed' && html`<button class="btn sm gold" onClick=${() => dispatch(b)}>Auto-dispatch ATVs</button>`}${b.status === 'confirmed' && b.category !== 'ATV' && html`<button class="btn sm" onClick=${() => setStatus(b, 'in_progress')}>Start</button>`}${b.status === 'in_progress' && html`<button class="btn sm" onClick=${() => setStatus(b, 'completed')}>Complete</button>`}${['confirmed', 'in_progress'].includes(b.status) && html`<button class="btn sm link" onClick=${async () => (await ask(`Cancel ${b.ref}? Stock used by this booking is returned.`, { ok: 'Cancel booking', danger: true })) && setStatus(b, 'cancelled')}>Cancel</button>`}`} />`}</div>`}
  ${tab === 'schedule' && html`<div class="panel"><div class="tools"><${Field} label="Activity"><select value=${sa} onChange=${e => setSa(e.target.value)}>${actOpts.map(o => html`<option value=${o.value}>${o.label}</option>`)}</select></${Field}><${Field} label="Date"><input type="date" value=${sd} onInput=${e => setSd(e.target.value)} /></${Field}></div>
      ${slots ? html`<${Bars} items=${slots.map(s => ({ label: s.slot, parts: [s.used, s.remaining] }))} colors=${['#1f3d2b', '#dfe8d9']} fmt=${() => ''} /><div class="list mt">${slots.map(s => html`<div class="li"><b>${s.slot}</b><span class=${'avail ' + (s.remaining === 0 ? 'full' : s.remaining < 3 ? 'low' : '')}>${s.used}/${s.capacity} booked${s.remaining === 0 ? ' · Full' : ''}</span></div>`)}</div>
        <h3 class="mt">Bookings on this day</h3><div class="list">${(rows || []).filter(b => String(b.activity_id) === sa && b.date === sd && b.status !== 'cancelled').map(b => html`<div class="li"><div><b>${b.slot} · ${b.guest_name}</b><small>${b.ref} · ${b.participants} pax${b.requests ? ' · ' + b.requests : ''}</small></div><${Pill} s=${b.status} /></div>`)}</div>` : html`<${Loading} />`}</div>`}
  ${tab === 'catalog' && html`<div class="panel"><${DataTable} rows=${acts} search=${['name', 'category']} tools=${html`<button class="btn" style="align-self:end" onClick=${() => setForm({ act: true })}>Add activity</button>`}
      columns=${[{ k: 'name', label: 'Activity' }, { k: 'category', label: 'Category' }, { k: 'price', label: 'Price', num: true, render: a => RM(a.price) }, { k: 'duration_min', label: 'Minutes', num: true }, { k: 'capacity_per_slot', label: 'Limit / slot', num: true }, { k: 'slots', label: 'Slots' }, { k: 'active', label: 'Status', render: a => html`<${Pill} s=${Number(a.active) ? 'active' : 'inactive'} />` }]}
      actions=${a => html`<button class="btn sm ghost" onClick=${() => setForm({ act: true, ...a, active: String(a.active) })}>Edit</button><button class="btn sm link" onClick=${async () => { if (await ask(`Delete ${a.name}?`, { ok: 'Delete', danger: true })) { await run(() => api('DELETE', `/admin/activities/${a.id}`), 'Activity deleted'); reloadActs(); } }}>Delete</button>`} /></div>`}
  ${tab === 'atv' && html`<div class="panel"><h3>Fleet status <span class="small muted">Auto mode: dispatching an ATV booking starts trips that close themselves after the ride time. Manual mode: start and end rides here.</span></h3>
      ${!atvs ? html`<${Loading} />` : html`<div class="atvgrid">${atvs.map(a => { const t = (trips || []).find(x => String(x.atv_id) === String(a.id) && !x.end_at); return html`<div class=${'atv ' + a.status}><b>${a.code}</b><${Pill} s=${a.status} /><span class="small muted">${a.model} · ${Number(a.hours).toFixed(1)} h</span>${t && html`<span class="small">${t.rider} · ${t.mode} · since ${fmtTime(t.start_at)}</span>`}
        ${a.status === 'available' && html`<button class="btn sm" onClick=${() => setRide(a)}>Start ride</button>`}${a.status === 'in_use' && html`<button class="btn sm gold" onClick=${async () => { await run(() => api('POST', `/admin/atvs/${a.id}/end`), `${a.code} back at base`); all(); }}>End ride</button>`}${a.status === 'maintenance' && html`<button class="btn sm ghost" onClick=${async () => { await run(() => api('POST', `/admin/atvs/${a.id}/service`), `${a.code} serviced`); all(); }}>Mark serviced</button>`}</div>`; })}</div>`}
      <h3 class="mt" style="margin-top:24px">Ride log</h3>${trips && html`<${DataTable} rows=${trips} search=${['code', 'rider']} sort=${{ k: 'start_at', dir: -1 }} filters=${[{ k: 'mode', label: 'Mode', options: ['manual', 'auto'] }]}
        columns=${[{ k: 'code', label: 'ATV' }, { k: 'rider', label: 'Rider' }, { k: 'mode', label: 'Mode', render: t => html`<${Pill} s=${t.mode === 'auto' ? 'info' : 'pending'}>${label(t.mode)}</${Pill}>` }, { k: 'start_at', label: 'Start', render: t => fmtTime(t.start_at) }, { k: 'end_at', label: 'End', render: t => t.end_at ? fmtTime(t.end_at) : html`<span class="pill in_use">Out now</span>` }, { k: 'minutes', label: 'Minutes', num: true }]} />`}</div>`}
  ${form?.act && html`<${FormModal} title=${form.id ? `Edit ${form.name}` : 'Add activity'} fields=${actFields} initial=${form} onClose=${() => setForm(null)} onSubmit=${async v => { if (form.id) await run(() => api('PUT', `/admin/activities/${form.id}`, v), 'Activity saved'); else await run(() => api('POST', '/admin/activities', v), 'Activity added'); reloadActs(); }} />`}
  ${form?.booking && html`<${FormModal} title="New activity booking" fields=${bookFields} onClose=${() => setForm(null)} onSubmit=${async v => { await run(() => api('POST', '/admin/activity-bookings', v), 'Booking created'); reload(); }} />`}
  ${ride && html`<${FormModal} title=${`Start ride on ${ride.code}`} fields=${[{ k: 'rider', label: 'Rider name', required: true }, { k: 'minutes', label: 'Planned minutes (optional)', type: 'number', min: 1 }]} submitLabel="Start ride" onClose=${() => setRide(null)} onSubmit=${async v => { await run(() => api('POST', `/admin/atvs/${ride.id}/start`, v), `${ride.code} out on a ride`); playEffect('atv'); all(); }} />`}`;
}

// ---------------- inventory ----------------
function Inventory() {
  const [tab, setTab] = useState('stock');
  const [items, reload] = useApi('/admin/inventory'); const [sup, reloadSup] = useApi('/admin/suppliers'); const [tx, reloadTx] = useApi('/admin/inventory-tx');
  const [rules, reloadRules] = useApi('/admin/usage-rules'); const [acts] = useApi('/admin/activities');
  const [form, setForm] = useState(null); const [move, setMove] = useState(null);
  const supOpts = (sup || []).map(s => ({ value: String(s.id), label: s.name }));
  const cats = ['Food', 'Beverages', 'Cleaning', 'Maintenance', 'Activity equipment', 'Guest amenities', 'Fuel'];
  const rows = (items || []).map(i => ({ ...i, supplier: sup?.find(s => String(s.id) === String(i.supplier_id))?.name, low: Number(i.stock) <= Number(i.min_stock) }));
  const itemFields = [{ k: 'name', label: 'Item', required: true }, { k: 'category', label: 'Category', type: 'select', options: cats, required: true }, { k: 'unit', label: 'Unit', required: true, hint: 'e.g. kg, packs, litres' }, { k: 'stock', label: 'Opening stock', type: 'number', min: 0, step: 'any', required: true, default: 0 }, { k: 'min_stock', label: 'Minimum stock (alert level)', type: 'number', min: 0, step: 'any', required: true }, { k: 'cost', label: 'Unit cost (RM)', type: 'number', min: 0, step: 'any' }, { k: 'supplier_id', label: 'Supplier', type: 'select', options: supOpts }];
  const reloadAll = () => { reload(); reloadTx(); };
  return html`<div class="tabs">${[['stock', 'Stock balance'], ['tx', 'Transaction history'], ['suppliers', 'Suppliers'], ['rules', 'Auto-deduction rules']].map(([t, l]) => html`<button class=${'chip' + (tab === t ? ' on' : '')} onClick=${() => setTab(t)}>${l}</button>`)}</div>
  ${tab === 'stock' && html`<div class="panel">${!items ? html`<${Loading} />` : html`<${DataTable} rows=${rows} search=${['name', 'supplier', 'category']} sort=${{ k: 'name', dir: 1 }}
      filters=${[{ k: 'category', label: 'Category', options: cats }, { k: 'lv', label: 'Level', options: [{ value: 'low', label: 'Low stock only' }], test: i => i.low }]}
      tools=${html`<button class="btn" style="align-self:end" onClick=${() => setForm({})}>Add item</button>`}
      columns=${[{ k: 'name', label: 'Item' }, { k: 'category', label: 'Category' }, { k: 'stock', label: 'Balance', num: true, sortVal: i => Number(i.stock), render: i => html`<b style=${i.low ? 'color:var(--danger)' : ''}>${i.stock} ${i.unit}</b>` }, { k: 'min_stock', label: 'Minimum', num: true, sortVal: i => Number(i.min_stock) }, { k: 'supplier', label: 'Supplier' }, { k: 'low', label: 'Alert', sortVal: i => i.low ? 0 : 1, render: i => i.low ? html`<span class="pill danger">Reorder</span>` : html`<span class="pill ok">OK</span>` }]}
      actions=${i => html`<button class="btn sm" onClick=${() => setMove({ i, type: 'in' })}>Stock in</button><button class="btn sm ghost" onClick=${() => setMove({ i, type: 'out' })}>Stock out</button><button class="btn sm link" onClick=${() => setMove({ i, type: 'adjust' })}>Adjust</button><button class="btn sm link" onClick=${() => setForm(i)}>Edit</button><button class="btn sm link" onClick=${async () => { if (await ask(`Delete ${i.name}?`, { ok: 'Delete', danger: true })) { await run(() => api('DELETE', `/admin/inventory/${i.id}`), 'Item deleted'); reload(); } }}>Delete</button>`} />`}</div>`}
  ${tab === 'tx' && html`<div class="panel">${tx && html`<${DataTable} rows=${tx} search=${['item', 'reason', 'ref', 'by_user']} sort=${{ k: 'created_at', dir: -1 }} filters=${[{ k: 'type', label: 'Type', options: ['in', 'out', 'adjust'] }]}
      columns=${[{ k: 'created_at', label: 'When', render: t => fmtTime(t.created_at) }, { k: 'item', label: 'Item' }, { k: 'type', label: 'Type', render: t => html`<${Pill} s=${t.type === 'in' ? 'success' : t.type === 'out' ? 'warning' : 'info'}>${t.type === 'in' ? 'Stock in' : t.type === 'out' ? 'Stock out' : 'Adjust'}</${Pill}>` }, { k: 'qty', label: 'Qty', num: true }, { k: 'balance', label: 'Balance', num: true, render: t => `${t.balance} ${t.unit || ''}` }, { k: 'reason', label: 'Reason' }, { k: 'ref', label: 'Ref' }, { k: 'by_user', label: 'By' }]} />`}</div>`}
  ${tab === 'suppliers' && html`<div class="panel"><${DataTable} rows=${sup} search=${['name', 'contact', 'supplies']} tools=${html`<button class="btn" style="align-self:end" onClick=${() => setForm({ sup: true })}>Add supplier</button>`}
      columns=${[{ k: 'name', label: 'Supplier' }, { k: 'contact', label: 'Contact' }, { k: 'phone', label: 'Phone' }, { k: 'email', label: 'Email' }, { k: 'supplies', label: 'Supplies' }]}
      actions=${s => html`<button class="btn sm ghost" onClick=${() => setForm({ sup: true, ...s })}>Edit</button><button class="btn sm link" onClick=${async () => { if (await ask(`Delete ${s.name}?`, { ok: 'Delete', danger: true })) { await run(() => api('DELETE', `/admin/suppliers/${s.id}`), 'Supplier deleted'); reloadSup(); } }}>Delete</button>`} /></div>`}
  ${tab === 'rules' && html`<div class="panel"><p class="muted small">When an activity booking is confirmed, or a guest checks in, these items are deducted automatically and logged in the transaction history. Cancellations return the stock.</p>
      <${DataTable} rows=${(rules || []).map(r => ({ ...r, item: items?.find(i => String(i.id) === String(r.item_id))?.name, what: r.trigger === 'stay' ? 'Every stay (at check-in)' : acts?.find(a => String(a.id) === String(r.ref_id))?.name }))}
        tools=${html`<button class="btn" style="align-self:end" onClick=${() => setForm({ rule: true })}>Add rule</button>`}
        columns=${[{ k: 'what', label: 'Trigger' }, { k: 'item', label: 'Deducts item' }, { k: 'qty', label: 'Qty', num: true }, { k: 'per', label: 'Per', render: r => label(r.per) }]}
        actions=${r => html`<button class="btn sm link" onClick=${async () => { await run(() => api('DELETE', `/admin/usage-rules/${r.id}`), 'Rule removed'); reloadRules(); }}>Remove</button>`} /></div>`}
  ${form && !form.sup && !form.rule && html`<${FormModal} title=${form.id ? `Edit ${form.name}` : 'Add inventory item'} fields=${form.id ? itemFields.filter(f => f.k !== 'stock') : itemFields} initial=${{ ...form, supplier_id: form.supplier_id ? String(form.supplier_id) : '' }} onClose=${() => setForm(null)} onSubmit=${async v => { if (form.id) await run(() => api('PUT', `/admin/inventory/${form.id}`, v), 'Item saved'); else await run(() => api('POST', '/admin/inventory', v), 'Item added'); reload(); }} />`}
  ${form?.sup && html`<${FormModal} title=${form.id ? 'Edit supplier' : 'Add supplier'} fields=${[{ k: 'name', label: 'Name', required: true }, { k: 'contact', label: 'Contact person' }, { k: 'phone', label: 'Phone' }, { k: 'email', label: 'Email', type: 'email' }, { k: 'supplies', label: 'Supplies' }]} initial=${form} onClose=${() => setForm(null)} onSubmit=${async v => { if (form.id) await run(() => api('PUT', `/admin/suppliers/${form.id}`, v), 'Supplier saved'); else await run(() => api('POST', '/admin/suppliers', v), 'Supplier added'); reloadSup(); }} />`}
  ${form?.rule && html`<${FormModal} title="Add auto-deduction rule" fields=${[{ k: 'trigger', label: 'Trigger', type: 'select', options: ['activity', 'stay'], required: true, default: 'activity' }, { k: 'ref_id', label: 'Activity (for activity rules)', type: 'select', options: (acts || []).map(a => ({ value: String(a.id), label: a.name })) }, { k: 'item_id', label: 'Item', type: 'select', options: (items || []).map(i => ({ value: String(i.id), label: i.name })), required: true }, { k: 'qty', label: 'Quantity', type: 'number', min: 0, step: 'any', required: true, default: 1 }, { k: 'per', label: 'Per', type: 'select', options: ['participant', 'booking', 'night'], required: true, default: 'participant' }]} onClose=${() => setForm(null)} onSubmit=${async v => { await run(() => api('POST', '/admin/usage-rules', v), 'Rule added'); reloadRules(); }} />`}
  ${move && html`<${FormModal} title=${`${move.type === 'in' ? 'Stock in' : move.type === 'out' ? 'Stock out' : 'Adjust balance'}: ${move.i.name}`} submitLabel="Record movement"
      fields=${[{ k: 'qty', label: move.type === 'adjust' ? `New balance (${move.i.unit})` : `Quantity (${move.i.unit})`, type: 'number', min: 0, step: 'any', required: true }, { k: 'reason', label: 'Reason', required: true, default: move.type === 'in' ? 'Supplier delivery' : move.type === 'out' ? 'Used in operations' : 'Stock count correction' }, { k: 'ref', label: 'Reference (PO / booking)' }]}
      onClose=${() => setMove(null)} onSubmit=${async v => { await run(() => api('POST', `/admin/inventory/${move.i.id}/move`, { ...v, type: move.type }), 'Stock updated'); reloadAll(); }} />`}`;
}

// ---------------- durian ----------------
function Durian() {
  const [vars, reloadV] = useApi('/admin/durian/varieties'); const [sales, reloadS] = useApi('/admin/durian/sales'); const [quota, reloadQ] = useApi('/admin/durian/quota');
  const [settings] = useApi('/admin/settings'); const [form, setForm] = useState(null);
  const all = () => { reloadV(); reloadS(); reloadQ(); };
  const vOpts = (vars || []).map(v => ({ value: String(v.id), label: `${v.name} (${v.stock} left)` }));
  const today = quota?.[0];
  return html`<div class="stats">
      <${Stat} label="Season" value=${today?.in_season ? 'Open' : 'Closed'} note=${settings ? `${fmtDate(settings.durian_season_start)} to ${fmtDate(settings.durian_season_end)}` : ''} />
      <${Stat} label="Today's quota" value=${today ? `${today.used}/${today.quota}` : '…'} note=${today ? `${today.remaining} fruits left` : ''} alert=${today && today.remaining === 0} />
      <${Stat} label="Total stock" value=${vars ? vars.reduce((a, v) => a + Number(v.stock), 0) : '…'} note="fruits across varieties" />
      <${Stat} label="Sales value (all time)" value=${sales ? RM(sales.filter(s => s.status === 'confirmed').reduce((a, s) => a + Number(s.amount || 0), 0)) : '…'} note="sales and reservations" />
    </div>
    <div class="panels">
      <div class="panel"><h3>Varieties and stock <button class="btn sm" onClick=${() => setForm({ v: true })}>Add variety</button></h3>
        ${vars && html`<div class="list">${vars.map(v => html`<div class="li"><div><b>${v.name}</b><small>${v.grade} · ${RM(v.price)} each · ${v.notes || ''}</small></div><div style="display:flex;gap:6px;align-items:center"><span class=${'pill ' + (v.stock <= 10 ? 'danger' : 'success')}>${v.stock} fruits</span><button class="btn sm link" onClick=${() => setForm({ v: true, ...v })}>Edit</button></div></div>`)}</div>`}</div>
      <div class="panel"><h3>Daily quota, next 14 days <button class="btn sm ghost" onClick=${() => setForm({ q: true, date: todayStr(), quota: today?.quota })}>Set quota</button></h3>
        ${quota && html`<${Bars} items=${quota.map(q => ({ label: fmtDate(q.date), parts: [q.used, q.remaining] }))} colors=${['#b8924a', '#f0e6cf']} fmt=${() => ''} />`}
        <p class="small muted mt">Every confirmed sale, reservation, orchard tasting and complimentary stay durian reduces stock and the quota for its date automatically.</p></div>
      <div class="panel full"><h3>Sales and reservations <button class="btn sm gold" onClick=${() => setForm({ sale: true })}>Record sale</button></h3>
        ${sales && html`<${DataTable} rows=${sales} search=${['customer', 'ref', 'variety']} sort=${{ k: 'date', dir: -1 }} filters=${[{ k: 'type', label: 'Type', options: ['sale', 'reservation', 'complimentary', 'tasting'] }, { k: 'status', label: 'Status', options: ['confirmed', 'cancelled'] }]}
          columns=${[{ k: 'date', label: 'Date', render: s => fmtDate(s.date) }, { k: 'variety', label: 'Variety' }, { k: 'qty', label: 'Fruits', num: true }, { k: 'amount', label: 'Amount', num: true, render: s => RM(s.amount) }, { k: 'customer', label: 'Customer' }, { k: 'type', label: 'Type', render: s => html`<${Pill} s=${s.type === 'sale' ? 'success' : s.type === 'reservation' ? 'reservation' : 'info'}>${label(s.type)}</${Pill}>` }, { k: 'ref', label: 'Ref' }, { k: 'status', label: 'Status', render: s => html`<${Pill} s=${s.status} />` }]}
          actions=${s => s.status === 'confirmed' && html`<button class="btn sm link" onClick=${async () => { if (await ask('Cancel this record and return the fruits to stock?', { ok: 'Cancel record', danger: true })) { await run(() => api('POST', `/admin/durian/sales/${s.id}/cancel`), 'Cancelled, stock returned'); all(); } }}>Cancel</button>`} />`}</div>
    </div>
    ${form?.v && html`<${FormModal} title=${form.id ? `Edit ${form.name}` : 'Add variety'} fields=${[{ k: 'name', label: 'Variety', required: true }, { k: 'grade', label: 'Grade' }, { k: 'price', label: 'Price per fruit (RM)', type: 'number', min: 0, step: 'any', required: true }, { k: 'stock', label: 'Stock (fruits)', type: 'number', min: 0, required: true }, { k: 'notes', label: 'Notes' }]} initial=${form} onClose=${() => setForm(null)} onSubmit=${async v => { if (form.id) await run(() => api('PUT', `/admin/durian/varieties/${form.id}`, v), 'Variety saved'); else await run(() => api('POST', '/admin/durian/varieties', v), 'Variety added'); all(); }} />`}
    ${form?.q && html`<${FormModal} title="Set daily quota" fields=${[{ k: 'date', label: 'Date', type: 'date', required: true }, { k: 'quota', label: 'Fruits released that day', type: 'number', min: 0, required: true }]} initial=${form} onClose=${() => setForm(null)} onSubmit=${async v => { await run(() => api('POST', '/admin/durian/quota', v), 'Quota saved'); all(); }} />`}
    ${form?.sale && html`<${FormModal} title="Record durian sale" submitLabel="Confirm sale" fields=${[{ k: 'variety_id', label: 'Variety', type: 'select', options: vOpts, required: true }, { k: 'qty', label: 'Fruits', type: 'number', min: 1, required: true, default: 1 }, { k: 'date', label: 'Date', type: 'date', required: true, default: todayStr() }, { k: 'type', label: 'Type', type: 'select', options: ['sale', 'reservation', 'complimentary'], required: true, default: 'sale' }, { k: 'customer', label: 'Customer' }]} onClose=${() => setForm(null)} onSubmit=${async v => { await run(() => api('POST', '/admin/durian/sales', v), 'Sale recorded, stock and quota updated'); all(); }} />`}`;
}

// ---------------- staff ----------------
function Staff() {
  const [tab, setTab] = useState('team');
  const [staff, reload] = useApi('/admin/staff'); const [tasks, reloadT] = useApi('/admin/tasks'); const [att, reloadA] = useApi('/admin/attendance');
  const [form, setForm] = useState(null); const [logins, reloadLogins] = useApi('/admin/users');
  const sOpts = (staff || []).map(s => ({ value: String(s.id), label: s.name }));
  const name = id => staff?.find(s => String(s.id) === String(id))?.name || '—';
  const todayAtt = (att || []).filter(a => a.date === todayStr());
  const roles = ['Supervisor', 'Front Desk', 'Housekeeping', 'Maintenance / ATV', 'Security / Buggy'];
  return html`<div class="tabs">${[['team', 'Team'], ['tasks', 'Tasks'], ['attendance', 'Attendance'], ['schedule', 'Schedule']].map(([t, l]) => html`<button class=${'chip' + (tab === t ? ' on' : '')} onClick=${() => setTab(t)}>${l}</button>`)}</div>
  ${tab === 'team' && html`<div class="panel"><${DataTable} rows=${staff} search=${['name', 'role', 'phone']} filters=${[{ k: 'role', label: 'Role', options: roles }, { k: 'status', label: 'Status', options: ['active', 'on_leave', 'inactive'] }]}
      tools=${html`<button class="btn" style="align-self:end" onClick=${() => setForm({ s: true })}>Add staff</button>`}
      columns=${[{ k: 'name', label: 'Name' }, { k: 'role', label: 'Role' }, { k: 'shift', label: 'Shift' }, { k: 'login', label: 'App login', nosort: true, render: s => (logins || []).find(u => String(u.staff_id) === String(s.id))?.email || html`<span class="muted">None</span>` }, { k: 'phone', label: 'Phone' }, { k: 'open', label: 'Open tasks', num: true, sortVal: s => (tasks || []).filter(t => String(t.staff_id) === String(s.id) && t.status !== 'done').length, render: s => (tasks || []).filter(t => String(t.staff_id) === String(s.id) && t.status !== 'done').length }, { k: 'status', label: 'Status', render: s => html`<${Pill} s=${s.status} />` }]}
      actions=${s => html`<button class="btn sm" onClick=${() => setForm({ login: true, ...s })}>${(logins || []).some(u => String(u.staff_id) === String(s.id)) ? 'Reset login' : 'Create login'}</button><button class="btn sm ghost" onClick=${() => setForm({ s: true, ...s })}>Edit</button><button class="btn sm link" onClick=${async () => { if (await ask(`Remove ${s.name}?`, { ok: 'Remove', danger: true })) { await run(() => api('DELETE', `/admin/staff/${s.id}`), 'Staff removed'); reload(); } }}>Remove</button>`} /></div>`}
  ${tab === 'tasks' && html`<div class="panel"><${DataTable} rows=${(tasks || []).map(t => ({ ...t, who: name(t.staff_id) }))} search=${['title', 'who', 'area']} sort=${{ k: 'due', dir: 1 }} filters=${[{ k: 'status', label: 'Status', options: ['todo', 'in_progress', 'done'] }, { k: 'staff_id', label: 'Assigned to', options: sOpts }]}
      tools=${html`<button class="btn" style="align-self:end" onClick=${() => setForm({ t: true })}>Assign task</button>`}
      columns=${[{ k: 'title', label: 'Task' }, { k: 'who', label: 'Assigned to' }, { k: 'area', label: 'Area' }, { k: 'due', label: 'Due', render: t => html`<span style=${t.due < todayStr() && t.status !== 'done' ? 'color:var(--danger);font-weight:700' : ''}>${fmtDate(t.due)}</span>` }, { k: 'priority', label: 'Priority', render: t => html`<${Pill} s=${t.priority === 'high' ? 'high' : 'checked_out'}>${label(t.priority)}</${Pill}>` }, { k: 'status', label: 'Status', render: t => html`<${Pill} s=${t.status} />` }]}
      actions=${t => html`${t.status !== 'done' && html`<button class="btn sm" onClick=${async () => { await run(() => api('PUT', `/admin/tasks/${t.id}`, { status: t.status === 'todo' ? 'in_progress' : 'done' }), 'Task updated'); reloadT(); }}>${t.status === 'todo' ? 'Start' : 'Done'}</button>`}<button class="btn sm ghost" onClick=${() => setForm({ t: true, ...t, staff_id: t.staff_id ? String(t.staff_id) : '' })}>Edit</button><button class="btn sm link" onClick=${async () => { await run(() => api('DELETE', `/admin/tasks/${t.id}`), 'Task deleted'); reloadT(); }}>Delete</button>`} /></div>`}
  ${tab === 'attendance' && html`<div class="panel"><h3>Today · ${todayAtt.length} of ${(staff || []).filter(s => s.status === 'active').length} clocked</h3>
      <div class="atvgrid">${(staff || []).filter(s => s.status !== 'inactive').map(s => { const a = todayAtt.find(x => String(x.staff_id) === String(s.id)); return html`<div class=${'atv ' + (a && !a.time_out ? 'in_use' : '')}><b style="font-size:16px">${s.name}</b><span class="small muted">${s.role}</span>${a ? html`<span class="small">In ${a.time_in || '—'}${a.time_out ? ` · Out ${a.time_out}` : ''}</span>` : html`<span class="small muted">${s.status === 'on_leave' ? 'On leave' : 'Not clocked in'}</span>`}
        ${s.status === 'active' && !(a && a.time_out) && html`<button class="btn sm" onClick=${async () => { await run(() => api('POST', '/admin/attendance/clock', { staff_id: s.id }), a ? `${s.name} clocked out` : `${s.name} clocked in`); reloadA(); }}>${a ? 'Clock out' : 'Clock in'}</button>`}</div>`; })}</div>
      <h3 class="mt" style="margin-top:24px">History</h3>
      <${DataTable} rows=${(att || []).map(a => ({ ...a, who: name(a.staff_id) }))} search=${['who']} sort=${{ k: 'date', dir: -1 }} filters=${[{ k: 'status', label: 'Status', options: ['present', 'late', 'absent', 'leave'] }]}
        columns=${[{ k: 'date', label: 'Date', render: a => fmtDate(a.date) }, { k: 'who', label: 'Staff' }, { k: 'time_in', label: 'In' }, { k: 'time_out', label: 'Out' }, { k: 'status', label: 'Status', render: a => html`<${Pill} s=${a.status} />` }]}
        actions=${a => html`<button class="btn sm link" onClick=${() => setForm({ a: true, ...a, staff_id: String(a.staff_id) })}>Edit</button>`} /></div>`}
  ${tab === 'schedule' && html`<div class="panel"><h3>Operational schedule</h3><p class="small muted">Shifts by role, with each person's open tasks.</p>
      <div class="panels">${roles.map(r => html`<div class="panel" style="background:#faf8f2"><h3>${r}</h3><div class="list">${(staff || []).filter(s => s.role === r).map(s => html`<div class="li"><div><b>${s.name}</b><small>${s.shift || 'No shift set'}${(tasks || []).filter(t => String(t.staff_id) === String(s.id) && t.status !== 'done').map(t => html`<br/>• ${t.title} (${fmtDate(t.due)})`)}</small></div><${Pill} s=${s.status} /></div>`)}</div></div>`)}</div></div>`}
  ${form?.s && html`<${FormModal} title=${form.id ? `Edit ${form.name}` : 'Add staff member'} fields=${[{ k: 'name', label: 'Name', required: true }, { k: 'role', label: 'Role', type: 'select', options: roles, required: true }, { k: 'shift', label: 'Shift', hint: 'e.g. Day 08:00-17:00' }, { k: 'phone', label: 'Phone' }, { k: 'email', label: 'Email', type: 'email' }, { k: 'status', label: 'Status', type: 'select', options: ['active', 'on_leave', 'inactive'], required: true, default: 'active' }]} initial=${form} onClose=${() => setForm(null)} onSubmit=${async v => { if (form.id) await run(() => api('PUT', `/admin/staff/${form.id}`, v), 'Saved'); else await run(() => api('POST', '/admin/staff', v), 'Staff added'); reload(); }} />`}
  ${form?.login && html`<${FormModal} title=${`Staff app login for ${form.name}`} submitLabel="Save login" fields=${[{ k: 'email', label: 'Email', type: 'email', required: true, default: form.email || '' }, { k: 'password', label: 'New password', type: 'password', required: true, hint: 'At least 8 characters with letters and a number' }]} onClose=${() => setForm(null)} onSubmit=${async v => { await run(() => api('POST', `/admin/staff/${form.id}/account`, v), `${form.name} can now sign in to the staff app`); reloadLogins(); }} />`}
  ${form?.t && html`<${FormModal} title=${form.id ? 'Edit task' : 'Assign task'} fields=${[{ k: 'title', label: 'Task', required: true }, { k: 'staff_id', label: 'Assign to', type: 'select', options: sOpts }, { k: 'area', label: 'Area / responsibility' }, { k: 'due', label: 'Due', type: 'date', default: todayStr() }, { k: 'priority', label: 'Priority', type: 'select', options: ['low', 'normal', 'high'], default: 'normal' }, { k: 'status', label: 'Status', type: 'select', options: ['todo', 'in_progress', 'done'], required: true, default: 'todo' }]} initial=${form} onClose=${() => setForm(null)} onSubmit=${async v => { if (form.id) await run(() => api('PUT', `/admin/tasks/${form.id}`, v), 'Task saved'); else await run(() => api('POST', '/admin/tasks', v), 'Task assigned'); reloadT(); }} />`}
  ${form?.a && html`<${FormModal} title="Edit attendance" fields=${[{ k: 'time_in', label: 'Time in', type: 'time' }, { k: 'time_out', label: 'Time out', type: 'time' }, { k: 'status', label: 'Status', type: 'select', options: ['present', 'late', 'absent', 'leave'], required: true }]} initial=${form} onClose=${() => setForm(null)} onSubmit=${async v => { await run(() => api('PUT', `/admin/attendance/${form.id}`, v), 'Attendance saved'); reloadA(); }} />`}`;
}

// ---------------- finance ----------------
function Finance() {
  const [period, setPeriod] = useState('monthly'); const [date, setDate] = useState(todayStr());
  const [f, reloadF] = useApi(`/admin/finance?period=${period}&date=${date}`); const [ex, reloadE] = useApi('/admin/expenses'); const [ov] = useApi('/admin/overview');
  const [form, setForm] = useState(null);
  const all = () => { reloadF(); reloadE(); };
  return html`<div class="tools"><${Field} label="Period"><select value=${period} onChange=${e => setPeriod(e.target.value)}><option value="daily">Day</option><option value="weekly">Week</option><option value="monthly">Month</option></select></${Field}><${Field} label="Date in period"><input type="date" value=${date} onInput=${e => setDate(e.target.value)} /></${Field}>${f && html`<span class="muted small" style="align-self:center">${fmtDate(f.from)} to ${fmtDate(f.to)}</span>`}</div>
    ${!f ? html`<${Loading} />` : html`<div class="stats">
      <${Stat} label="Total income" value=${RM(f.income)} note="all revenue streams" /><${Stat} label="Accommodation" value=${RM(f.stays)} note="by check-in date" /><${Stat} label="Activity sales" value=${RM(f.activities)} note="by activity date" /><${Stat} label="Durian sales" value=${RM(f.durian)} note="sales and reservations" /><${Stat} label="Expenses" value=${RM(f.expenses)} note="recorded costs" /><${Stat} label="Net" value=${RM(f.net)} note="income minus expenses" alert=${f.net < 0} /></div>
    <div class="panels">
      <div class="panel"><h3>Income mix</h3><${Bars} items=${[{ label: 'Accommodation', parts: [f.stays] }, { label: 'Activities', parts: [f.activities] }, { label: 'Durian', parts: [f.durian] }, { label: 'Expenses', parts: [f.expenses] }]} colors=${[C.stays]} fmt=${RM} /></div>
      <div class="panel"><h3>Activity sales</h3><${Bars} items=${f.byActivity.filter(a => a.revenue > 0).sort((a, b) => b.revenue - a.revenue).map(a => ({ label: a.name, value: a.revenue }))} colors=${[C.activities]} fmt=${RM} /></div>
      ${ov && html`<div class="panel full"><h3>Six-month trend</h3><${Columns} items=${ov.months} keys=${['stays', 'activities', 'durian']} colors=${[C.stays, C.activities, C.durian]} fmt=${v => 'RM ' + (v / 1000).toFixed(1) + 'k'} /><${Legend} items=${[['Stays', C.stays], ['Activities', C.activities], ['Durian', C.durian]]} /></div>`}
      <div class="panel full"><h3>Expenses</h3><${DataTable} rows=${ex} search=${['description', 'category']} sort=${{ k: 'date', dir: -1 }} filters=${[{ k: 'category', label: 'Category', options: ['Utilities', 'Supplies', 'Maintenance', 'Marketing', 'Other'] }]}
        tools=${html`<button class="btn" style="align-self:end" onClick=${() => setForm({})}>Add expense</button>`}
        columns=${[{ k: 'date', label: 'Date', render: e => fmtDate(e.date) }, { k: 'category', label: 'Category' }, { k: 'description', label: 'Description' }, { k: 'amount', label: 'Amount', num: true, render: e => RM(e.amount) }]}
        actions=${e => html`<button class="btn sm ghost" onClick=${() => setForm(e)}>Edit</button><button class="btn sm link" onClick=${async () => { if (await ask('Delete this expense?', { ok: 'Delete', danger: true })) { await run(() => api('DELETE', `/admin/expenses/${e.id}`), 'Expense deleted'); all(); } }}>Delete</button>`} /></div>
    </div>`}
    ${form && html`<${FormModal} title=${form.id ? 'Edit expense' : 'Add expense'} fields=${[{ k: 'date', label: 'Date', type: 'date', required: true, default: todayStr() }, { k: 'category', label: 'Category', type: 'select', options: ['Utilities', 'Supplies', 'Maintenance', 'Marketing', 'Other'], required: true, default: 'Supplies' }, { k: 'description', label: 'Description' }, { k: 'amount', label: 'Amount (RM)', type: 'number', min: 0, step: 'any', required: true }]} initial=${form} onClose=${() => setForm(null)} onSubmit=${async v => { if (form.id) await run(() => api('PUT', `/admin/expenses/${form.id}`, v), 'Expense saved'); else await run(() => api('POST', '/admin/expenses', v), 'Expense added'); all(); }} />`}`;
}

// ---------------- reports ----------------
function Reports() {
  const [period, setPeriod] = useState('daily'); const [date, setDate] = useState(todayStr());
  const [r, , err] = useApi(`/admin/reports?period=${period}&date=${date}`);
  const exportCsv = (name, rows) => {
    const csv = toCsv(rows); if (!csv) return toast('Nothing to export', 'warn');
    if (MODE === 'server') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = `duriomira-${name}-${r.from}.csv`; a.click(); }
    else copyText(csv);
  };
  const exportLabel = MODE === 'server' ? 'Download CSV' : 'Copy CSV';
  return html`<div class="tools"><div class="tabs" style="margin:0">${['daily', 'weekly', 'monthly'].map(p => html`<button class=${'chip' + (period === p ? ' on' : '')} onClick=${() => setPeriod(p)}>${label(p)}</button>`)}</div><${Field} label="Date in period"><input type="date" value=${date} onInput=${e => setDate(e.target.value)} /></${Field}>
      ${MODE === 'server' && html`<button class="btn ghost" style="align-self:end" onClick=${() => print()}>Print</button>`}</div>
    ${!r ? html`<${Loading} error=${err} />` : html`<p class="muted">${label(r.period)} report · ${fmtDate(r.from)}${r.from !== r.to ? ' to ' + fmtDate(r.to) : ''}</p>
    <div class="stats"><${Stat} label="Arrivals" value=${r.bookings.arrivals} note=${`${r.bookings.departures} departures`} /><${Stat} label="Average occupancy" value=${r.occupancy.avg + '%'} note=${`of ${r.occupancy.capacity} family places a night`} /><${Stat} label="Activity guests" value=${r.activities.participants} note=${`${r.activities.count} bookings`} /><${Stat} label="Stock movements" value=${r.inventory.stock_in + r.inventory.stock_out} note=${`${r.inventory.stock_in} in · ${r.inventory.stock_out} out`} /><${Stat} label="Income" value=${RM(r.revenue.income)} note=${`net ${RM(r.revenue.net)}`} /></div>
    <div class="panels">
      <div class="panel full"><h3>Bookings <button class="btn sm ghost" onClick=${() => exportCsv('bookings', r.bookings.list)}>${exportLabel}</button></h3><${DataTable} rows=${r.bookings.list.map((b, i) => ({ ...b, id: i }))} search=${['ref', 'guest', 'unit']} columns=${[{ k: 'ref', label: 'Ref' }, { k: 'guest', label: 'Guest' }, { k: 'unit', label: 'Unit' }, { k: 'check_in', label: 'In', render: b => fmtDate(b.check_in) }, { k: 'check_out', label: 'Out', render: b => fmtDate(b.check_out) }, { k: 'guests', label: 'Pax', num: true }, { k: 'status', label: 'Status', render: b => html`<${Pill} s=${b.status} />` }, { k: 'total', label: 'Total', num: true, render: b => RM(b.total) }]} empty="No stays in this period." /></div>
      <div class="panel"><h3>Occupancy <button class="btn sm ghost" onClick=${() => exportCsv('occupancy', r.occupancy.days)}>${exportLabel}</button></h3><${Bars} items=${r.occupancy.days.slice(0, 31).map(d => ({ label: fmtDate(d.date), value: d.pct }))} colors=${[C.stays]} fmt=${v => v + '%'} /></div>
      <div class="panel"><h3>Activities <button class="btn sm ghost" onClick=${() => exportCsv('activities', r.activities.list)}>${exportLabel}</button></h3><${Bars} items=${r.activities.list.map(a => ({ label: a.name, value: a.participants }))} colors=${[C.activities]} fmt=${v => v + ' pax'} /></div>
      <div class="panel"><h3>Revenue <button class="btn sm ghost" onClick=${() => exportCsv('revenue', [{ from: r.from, to: r.to, accommodation: r.revenue.stays, activities: r.revenue.activities, durian: r.revenue.durian, expenses: r.revenue.expenses, net: r.revenue.net }])}>${exportLabel}</button></h3>
        <div class="summary">${[['Accommodation', r.revenue.stays], ['Activities', r.revenue.activities], ['Durian', r.revenue.durian], ['Expenses', -r.revenue.expenses]].map(([a, b]) => html`<div><span>${a}</span><b>${RM(b)}</b></div>`)}<div class="tot"><span>Net</span><span>${RM(r.revenue.net)}</span></div></div></div>
      <div class="panel"><h3>Inventory <button class="btn sm ghost" onClick=${() => exportCsv('inventory', r.inventory.moves)}>${exportLabel}</button></h3>
        <p class="small muted">Items at or below minimum</p><div class="list">${r.inventory.low.length ? r.inventory.low.map(i => html`<div class="li"><b>${i.name}</b><span class="pill danger">${i.stock}/${i.min} ${i.unit}</span></div>`) : html`<p class="muted">None.</p>`}</div>
        <p class="small muted mt">${r.inventory.moves.length} movements recorded in this period.</p></div>
    </div>`}`;
}

// ---------------- notifications ----------------
function Notes({ refreshBadge }) {
  const [n, reload] = useApi('/admin/notifications'); const [f, setF] = useState('all');
  const act = async (fn, ok) => { await run(fn, ok); reload(); refreshBadge(); };
  const types = [['all', 'All'], ['unread', 'Unread'], ['low_stock', 'Low stock'], ['slot_full', 'Full slots'], ['arrival', 'Arrivals'], ['maintenance', 'Maintenance'], ['booking', 'Bookings'], ['durian', 'Durian'], ['enquiry', 'Enquiries']];
  const list = (n || []).filter(x => f === 'all' || (f === 'unread' ? !Number(x.read) : x.type === f || (f === 'booking' && ['booking', 'activity', 'capacity'].includes(x.type))));
  return html`<div class="tools"><div class="tabs" style="margin:0">${types.map(([k, l]) => html`<button class=${'chip' + (f === k ? ' on' : '')} onClick=${() => setF(k)}>${l}</button>`)}</div><button class="btn ghost" style="margin-left:auto" onClick=${() => act(() => api('POST', '/admin/notifications/read-all'), 'All marked as read')}>Mark all read</button></div>
    ${!n ? html`<${Loading} />` : html`<div class="list">${list.length ? list.map(x => html`<div class=${'note' + (Number(x.read) ? '' : ' unread')}><${Pill} s=${x.level}>${label(x.type)}</${Pill}><div style="flex:1"><b>${x.title}</b><div class="small">${x.message}</div><small>${fmtTime(x.created_at)}</small></div><div class="acts" style="display:flex;gap:4px;align-items:start">${!Number(x.read) && html`<button class="btn sm ghost" onClick=${() => act(() => api('POST', `/admin/notifications/${x.id}/read`))}>Mark read</button>`}<button class="btn sm link" aria-label="Dismiss" onClick=${() => act(() => api('DELETE', `/admin/notifications/${x.id}`))}>Dismiss</button></div></div>`) : html`<div class="empty">No notifications here.</div>`}</div>`}`;
}

// ---------------- settings ----------------
function Settings() {
  const [s, reload] = useApi('/admin/settings'); const [users] = useApi('/admin/users'); const [v, setV] = useState(null); const [err, setErr] = useState('');
  useEffect(() => { if (s) setV(s); }, [s]);
  if (!v) return html`<${Loading} />`;
  const save = async () => { setErr(''); try { await api('PUT', '/admin/settings', v); toast('Settings saved'); reload(); } catch (e) { setErr(e.message); } };
  const set = (k, x) => setV(o => ({ ...o, [k]: x }));
  return html`<div class="panels"><div class="panel"><h3>Policies</h3><div class="grid2">
      <${Field} label="Default family cap per unit" hint="Privacy policy allows 3 or 4"><select value=${v.family_cap_default} onChange=${e => set('family_cap_default', e.target.value)}><option value="3">3 families</option><option value="4">4 families</option></select></${Field}>
      <${Field} label="ATV service interval (engine hours)"><input type="number" min="1" value=${v.atv_service_hours} onInput=${e => set('atv_service_hours', e.target.value)} /></${Field}>
      <${Field} label="Durian season starts"><input type="date" value=${v.durian_season_start} onInput=${e => set('durian_season_start', e.target.value)} /></${Field}>
      <${Field} label="Durian season ends"><input type="date" value=${v.durian_season_end} onInput=${e => set('durian_season_end', e.target.value)} /></${Field}>
      <${Field} label="Default daily durian quota"><input type="number" min="0" value=${v.durian_daily_quota} onInput=${e => set('durian_daily_quota', e.target.value)} /></${Field}>
      <${Field} label="Free durians per stay"><input type="number" min="0" value=${v.free_durians_per_stay} onInput=${e => set('free_durians_per_stay', e.target.value)} /></${Field}>
    </div>${err && html`<div class="err mt">${err}</div>`}<button class="btn mt" onClick=${save}>Save settings</button></div>
    <div class="panel"><h3>Accounts</h3><p class="small muted">Guests register on the website. Administrators sign in through the separate dashboard login.</p>
      <div class="list">${(users || []).map(u => html`<div class="li"><div><b>${u.name}</b><small>${u.email}</small></div><${Pill} s=${u.role === 'admin' ? 'info' : 'checked_out'}>${label(u.role)}</${Pill}></div>`)}</div>
      <p class="small muted mt">${MODE === 'server' ? 'Data is stored in SQLite on the server.' : MODE === 'artifact' ? 'Hosted demo: data is stored in this page\'s database and shared with everyone who opens it.' : 'Offline demo: data lives in memory and resets on reload.'}</p></div></div>`;
}
