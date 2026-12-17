// DurioMira core: schema, validation, business rules and API routes.
// The same module runs on the Node/Express server (SQLite store) and in the
// browser demo (artifact database store), so every rule lives in one place.

export const TABLES = {
  users: { name: 'text!', email: 'text!', password_hash: 'text!', role: 'text!', phone: 'text', staff_id: 'int>staff', created_at: 'text' },
  settings: { family_cap_default: 'int', durian_season_start: 'text', durian_season_end: 'text', durian_daily_quota: 'int', free_durians_per_stay: 'int', atv_service_hours: 'int' },
  units: { name: 'text!', type: 'text!', description: 'text', price: 'real!', max_guests: 'int!', family_cap: 'int!', image: 'text', amenities: 'text', status: 'text!' },
  rooms: { unit_id: 'int!>units', code: 'text!', hk_status: 'text!', note: 'text', updated_by: 'text', updated_at: 'text' },
  bookings: { ref: 'text!', user_id: 'int>users', unit_id: 'int!>units', room_id: 'int>rooms', guest_name: 'text!', email: 'text!', phone: 'text', check_in: 'text!', check_out: 'text!', guests: 'int!', nights: 'int!', total: 'real!', status: 'text!', requests: 'text', created_at: 'text' },
  activities: { name: 'text!', category: 'text!', description: 'text', duration_min: 'int!', price: 'real!', capacity_per_slot: 'int!', slots: 'text!', sound: 'text', image: 'text', active: 'int' },
  activity_bookings: { ref: 'text!', user_id: 'int>users', activity_id: 'int!>activities', guest_name: 'text!', email: 'text!', date: 'text!', slot: 'text!', participants: 'int!', total: 'real!', status: 'text!', requests: 'text', created_at: 'text' },
  atvs: { code: 'text!', model: 'text', status: 'text!', hours: 'real', service_hours: 'real', notes: 'text' },
  atv_trips: { atv_id: 'int!>atvs', activity_booking_id: 'int>activity_bookings', rider: 'text', mode: 'text!', start_at: 'text!', planned_end: 'text', end_at: 'text', minutes: 'int' },
  suppliers: { name: 'text!', contact: 'text', phone: 'text', email: 'text', supplies: 'text' },
  inventory_items: { name: 'text!', category: 'text!', unit: 'text!', stock: 'real!', min_stock: 'real!', supplier_id: 'int>suppliers', cost: 'real' },
  inventory_tx: { item_id: 'int!>inventory_items', type: 'text!', qty: 'real!', balance: 'real', reason: 'text', ref: 'text', by_user: 'text', created_at: 'text' },
  usage_rules: { trigger: 'text!', ref_id: 'int', item_id: 'int!>inventory_items', qty: 'real!', per: 'text!' },
  durian_varieties: { name: 'text!', grade: 'text', stock: 'int!', price: 'real!', notes: 'text' },
  durian_quotas: { date: 'text!', quota: 'int!' },
  durian_sales: { date: 'text!', variety_id: 'int!>durian_varieties', qty: 'int!', amount: 'real', customer: 'text', type: 'text!', ref: 'text', status: 'text!', created_at: 'text' },
  staff: { name: 'text!', role: 'text!', phone: 'text', email: 'text', shift: 'text', status: 'text!' },
  tasks: { staff_id: 'int>staff', title: 'text!', area: 'text', due: 'text', due_time: 'text', priority: 'text', status: 'text!', done_at: 'text' },
  staff_activity: { staff_id: 'int!>staff', kind: 'text!', label: 'text!', points: 'int!', created_at: 'text!' },
  attendance: { staff_id: 'int!>staff', date: 'text!', time_in: 'text', time_out: 'text', status: 'text!' },
  expenses: { date: 'text!', category: 'text!', description: 'text', amount: 'real!' },
  buggy_requests: { user_id: 'int>users', booking_id: 'int>bookings', guest_name: 'text!', pickup: 'text!', dropoff: 'text!', pax: 'int!', notes: 'text', status: 'text!', staff_id: 'int>staff', created_at: 'text', done_at: 'text' },
  notifications: { type: 'text!', level: 'text!', title: 'text!', message: 'text', read: 'int', key: 'text', created_at: 'text' },
};

export const ENUMS = {
  'users.role': ['guest', 'staff', 'admin', 'owner'],
  'rooms.hk_status': ['clean', 'dirty', 'cleaning', 'inspected', 'out_of_order'],
  'buggy_requests.status': ['requested', 'assigned', 'done', 'cancelled'],
  'units.type': ['glamping', 'cabin'],
  'units.status': ['active', 'maintenance'],
  'bookings.status': ['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled'],
  'activity_bookings.status': ['confirmed', 'in_progress', 'completed', 'cancelled'],
  'atvs.status': ['available', 'in_use', 'maintenance'],
  'atv_trips.mode': ['manual', 'auto'],
  'inventory_items.category': ['Food', 'Beverages', 'Cleaning', 'Maintenance', 'Activity equipment', 'Guest amenities', 'Fuel'],
  'inventory_tx.type': ['in', 'out', 'adjust'],
  'usage_rules.trigger': ['activity', 'stay'],
  'usage_rules.per': ['participant', 'booking', 'night'],
  'durian_sales.type': ['sale', 'reservation', 'complimentary', 'tasting'],
  'durian_sales.status': ['confirmed', 'cancelled'],
  'staff.status': ['active', 'on_leave', 'inactive'],
  'tasks.status': ['todo', 'in_progress', 'done'],
  'tasks.priority': ['low', 'normal', 'high'],
  'attendance.status': ['present', 'late', 'absent', 'leave'],
  'notifications.level': ['info', 'warning', 'danger', 'success'],
};

export function parseField(spec) {
  const m = /^(text|int|real)(!?)(?:>(\w+))?$/.exec(spec);
  return { type: m[1], required: !!m[2], fk: m[3] || null };
}

export class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
const fail = (s, m) => { throw new HttpError(s, m); };

// ---------- dates ----------
export const pad = n => String(n).padStart(2, '0');
export const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseDay = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = parseDay(s); d.setDate(d.getDate() + n); return ymd(d); };
export const nightsBetween = (a, b) => Math.round((parseDay(b) - parseDay(a)) / 864e5);
export const isDay = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) && ymd(parseDay(s)) === s;
const nightsOf = (ci, co) => { const out = []; for (let d = ci; d < co; d = addDays(d, 1)) out.push(d); return out; };
const eq = (a, b) => a != null && b != null && String(a) === String(b);
const localDay = iso => iso ? ymd(new Date(iso)) : '';
const money = n => Math.round(Number(n) * 100) / 100;
const inSeason = (s, d) => s.durian_season_start && s.durian_season_end && d >= s.durian_season_start && d <= s.durian_season_end;
const ACTIVE_STAY = ['pending', 'confirmed', 'checked_in'];
const ACTIVE_ACT = ['confirmed', 'in_progress'];
const REVENUE_STAY = ['confirmed', 'checked_in', 'checked_out'];
const REVENUE_ACT = ['confirmed', 'in_progress', 'completed'];

// ---------- validation ----------
export function validate(table, body, { partial = false } = {}) {
  const spec = TABLES[table]; const out = {}; const errs = [];
  for (const [k, s] of Object.entries(spec)) {
    const f = parseField(s); let v = body?.[k];
    if (v === undefined) { if (!partial && f.required) errs.push(`${k} is required`); continue; }
    if (v === '' || v === null) { if (f.required) errs.push(`${k} is required`); else out[k] = null; continue; }
    if (f.type === 'int' || f.type === 'real') {
      const n = Number(v);
      if (!Number.isFinite(n)) { errs.push(`${k} must be a number`); continue; }
      if (f.type === 'int' && !Number.isInteger(n) && !f.fk) { errs.push(`${k} must be a whole number`); continue; }
      v = f.fk ? (isNaN(Number(v)) ? v : Number(v)) : n;
      if (!f.fk && n < 0) { errs.push(`${k} cannot be negative`); continue; }
    } else {
      v = String(v).trim();
      if (v.length > 2000) { errs.push(`${k} is too long`); continue; }
      if (f.required && !v) { errs.push(`${k} is required`); continue; }
    }
    const en = ENUMS[`${table}.${k}`];
    if (en && !en.includes(v)) { errs.push(`${k} must be one of: ${en.join(', ')}`); continue; }
    if (/(^|_)(date|check_in|check_out|due|durian_season_start|durian_season_end)$/.test(k) && v && !isDay(v)) { errs.push(`${k} must be a valid date (YYYY-MM-DD)`); continue; }
    if (k === 'email' && v) { v = v.toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { errs.push('email is not valid'); continue; } }
    if (['due_time', 'time_in', 'time_out'].includes(k) && v && !/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) { errs.push(`${k.replace('_', ' ')} must be a time like 14:30`); continue; }
    out[k] = v;
  }
  if (errs.length) fail(400, errs.join('; '));
  return out;
}

// ---------- the app ----------
export function createApp(deps) {
  const { store } = deps;
  const today = () => deps.today ? deps.today() : ymd(new Date());
  const nowISO = () => deps.now ? deps.now() : new Date().toISOString();
  const routes = [];
  const route = (m, p, role, fn) => {
    const keys = []; const re = new RegExp('^' + p.replace(/:(\w+)/g, (_, k) => (keys.push(k), '([^/]+)')) + '$');
    routes.push({ m, re, keys, role, fn });
  };
  let lock = Promise.resolve();
  const serial = fn => { const run = lock.then(fn, fn); lock = run.catch(() => {}); return run; };

  const all = t => store.all(t);
  const get = async (t, id) => (await store.get(t, id)) || fail(404, `${t.replace(/_/g, ' ').replace(/s$/, '')} not found`);
  const settings = async () => (await all('settings'))[0] || { family_cap_default: 4, durian_daily_quota: 40, free_durians_per_stay: 3, atv_service_hours: 50 };
  const notify = async (type, level, title, message, key) => {
    if (key && (await all('notifications')).some(n => n.key === key)) return;
    await store.insert('notifications', { type, level, title, message, read: 0, key: key || null, created_at: nowISO() });
  };
  const nextRef = async (prefix, table) => {
    const n = (await all(table)).length + 1001;
    return `${prefix}-${n}${Math.floor(Math.random() * 90 + 10)}`;
  };

  // ----- inventory -----
  async function moveStock(itemId, type, qty, reason, ref, by, { allowShort = false } = {}) {
    const item = await get('inventory_items', itemId); qty = Number(qty);
    if (!(qty >= 0) || (type !== 'adjust' && qty <= 0)) fail(400, 'Quantity must be greater than zero');
    let stock = Number(item.stock), moved = qty;
    if (type === 'in') stock += qty;
    else if (type === 'out') {
      if (qty > stock) { if (!allowShort) fail(409, `Not enough ${item.name} in stock (${stock} ${item.unit} left)`); moved = stock; }
      stock -= moved;
    } else stock = qty;
    stock = money(stock);
    await store.update('inventory_items', item.id, { stock });
    await store.insert('inventory_tx', { item_id: item.id, type, qty: type === 'adjust' ? qty : moved, balance: stock, reason: reason || null, ref: ref || null, by_user: by || 'system', created_at: nowISO() });
    if (stock <= Number(item.min_stock) && (type !== 'in')) {
      await notify('low_stock', stock === 0 ? 'danger' : 'warning', `Low stock: ${item.name}`, `${stock} ${item.unit} left (minimum ${item.min_stock}). Reorder from supplier.`, `low:${item.id}:${today()}`);
    }
    return { ...item, stock };
  }
  async function applyUsage(trigger, refId, counts, ref, direction, by) {
    const rules = (await all('usage_rules')).filter(r => r.trigger === trigger && (r.ref_id == null || eq(r.ref_id, refId)));
    const needs = rules.map(r => ({ r, qty: money(Number(r.qty) * (counts[r.per] ?? 1)) })).filter(x => x.qty > 0);
    if (direction === 'out' && trigger === 'activity') {
      for (const { r, qty } of needs) {
        const item = await get('inventory_items', r.item_id);
        if (Number(item.stock) < qty) fail(409, `Sorry, this activity is temporarily unavailable: ${item.name} is out of stock`);
      }
    }
    for (const { r, qty } of needs) await moveStock(r.item_id, direction, qty, direction === 'out' ? `Auto deduction (${trigger})` : 'Restocked after cancellation', ref, by, { allowShort: true });
  }

  // ----- durian -----
  async function durianQuota(date) {
    const s = await settings();
    const q = (await all('durian_quotas')).find(x => x.date === date);
    const quota = q ? Number(q.quota) : Number(s.durian_daily_quota || 0);
    const used = (await all('durian_sales')).filter(x => x.date === date && x.status === 'confirmed').reduce((a, x) => a + Number(x.qty), 0);
    return { date, quota, used, remaining: Math.max(0, quota - used), in_season: !!inSeason(s, date) };
  }
  async function durianMove({ variety_id, date, qty, type, customer, ref }, { soft = false } = {}) {
    const s = await settings(); qty = Number(qty);
    if (!Number.isInteger(qty) || qty < 1) fail(400, 'Quantity must be at least 1 durian');
    if (!isDay(date)) fail(400, 'A valid date is required');
    try {
      if (!inSeason(s, date)) fail(409, `Durians are out of season on ${date} (season ${s.durian_season_start} to ${s.durian_season_end})`);
      const v = await get('durian_varieties', variety_id);
      if (Number(v.stock) < qty) fail(409, `Only ${v.stock} ${v.name} left in stock`);
      const q = await durianQuota(date);
      if (q.remaining < qty) fail(409, `Daily durian quota reached for ${date}: ${q.remaining} of ${q.quota} left`);
      const stock = Number(v.stock) - qty;
      await store.update('durian_varieties', v.id, { stock });
      const amount = ['sale', 'reservation'].includes(type) ? money(qty * Number(v.price)) : 0;
      const row = await store.insert('durian_sales', { date, variety_id: v.id, qty, amount, customer: customer || null, type, ref: ref || null, status: 'confirmed', created_at: nowISO() });
      if (stock <= 10) await notify('durian', 'warning', `Durian stock low: ${v.name}`, `${stock} fruits left.`, `durian:${v.id}:${today()}`);
      if (q.remaining - qty <= 0) await notify('durian', 'info', 'Durian quota fully used', `All ${q.quota} durians for ${date} are allocated.`, `dquota:${date}`);
      return row;
    } catch (e) {
      if (soft && e instanceof HttpError) { await notify('durian', 'warning', 'Complimentary durians not reserved', `${ref}: ${e.message}`); return null; }
      throw e;
    }
  }
  async function cancelDurianByRef(ref) {
    for (const s of (await all('durian_sales')).filter(x => x.ref === ref && x.status === 'confirmed')) {
      await store.update('durian_sales', s.id, { status: 'cancelled' });
      const v = await store.get('durian_varieties', s.variety_id);
      if (v) await store.update('durian_varieties', v.id, { stock: Number(v.stock) + Number(s.qty) });
    }
  }

  // ----- stays -----
  async function unitLoad(unit, ci, co, excludeId) {
    const bookings = (await all('bookings')).filter(b => eq(b.unit_id, unit.id) && ACTIVE_STAY.includes(b.status) && !eq(b.id, excludeId));
    let max = 0;
    for (const n of nightsOf(ci, co)) max = Math.max(max, bookings.filter(b => b.check_in <= n && b.check_out > n).length);
    return { used: max, remaining: Math.max(0, Number(unit.family_cap) - max) };
  }
  async function checkStay(b, { excludeId, admin } = {}) {
    if (!isDay(b.check_in) || !isDay(b.check_out)) fail(400, 'Choose valid check-in and check-out dates');
    if (!admin && b.check_in < today()) fail(400, 'Check-in date cannot be in the past');
    const nights = nightsBetween(b.check_in, b.check_out);
    if (nights < 1) fail(400, 'Check-out must be after check-in');
    if (nights > 30) fail(400, 'Stays are limited to 30 nights');
    const unit = await get('units', b.unit_id);
    if (unit.status !== 'active') fail(409, `${unit.name} is closed for maintenance`);
    const g = Number(b.guests);
    if (!Number.isInteger(g) || g < 1) fail(400, 'Guest count must be at least 1');
    if (g > Number(unit.max_guests)) fail(409, `${unit.name} takes up to ${unit.max_guests} guests per family`);
    const load = await unitLoad(unit, b.check_in, b.check_out, excludeId);
    if (load.remaining < 1) fail(409, `${unit.name} is full for those dates: the privacy cap of ${unit.family_cap} families is reached`);
    if (b.user_id && (await all('bookings')).some(x => !eq(x.id, excludeId) && eq(x.user_id, b.user_id) && eq(x.unit_id, unit.id) && ACTIVE_STAY.includes(x.status) && x.check_in < b.check_out && x.check_out > b.check_in))
      fail(409, 'You already have a booking for this unit on these dates');
    return { unit, nights, total: money(nights * Number(unit.price)) };
  }
  async function createStay(body, user, { admin = false } = {}) {
    const b = {
      unit_id: body.unit_id, check_in: body.check_in, check_out: body.check_out, guests: Number(body.guests),
      guest_name: String(body.guest_name || user?.name || '').trim(), email: String(body.email || user?.email || '').trim().toLowerCase(),
      phone: body.phone || user?.phone || null, requests: body.requests ? String(body.requests).slice(0, 1000) : null,
      user_id: admin ? (body.user_id || null) : user.id,
    };
    if (!b.guest_name) fail(400, 'Guest name is required');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email)) fail(400, 'A valid email is required');
    const { unit, nights, total } = await checkStay(b, { admin });
    const row = await store.insert('bookings', { ...b, ref: await nextRef('DM-S', 'bookings'), nights, total, status: body.status && admin ? body.status : 'confirmed', created_at: nowISO() });
    await notify('booking', 'success', 'New stay booking', `${row.ref}: ${row.guest_name}, ${unit.name}, ${row.check_in} to ${row.check_out}`);
    const s = await settings();
    const free = Number(s.free_durians_per_stay || 0);
    const seasonNight = nightsOf(row.check_in, row.check_out).find(d => inSeason(s, d));
    if (free > 0 && seasonNight) {
      const v = (await all('durian_varieties')).filter(x => Number(x.stock) >= free).sort((a, c) => a.price - c.price)[0];
      if (v) await durianMove({ variety_id: v.id, date: seasonNight, qty: free, type: 'complimentary', customer: row.guest_name, ref: row.ref }, { soft: true });
    }
    const after = await unitLoad(unit, row.check_in, row.check_out);
    if (after.remaining === 0) await notify('capacity', 'warning', `${unit.name} fully booked`, `Privacy cap reached between ${row.check_in} and ${row.check_out}.`);
    return row;
  }
  async function setStayStatus(b, status, by) {
    if (!ENUMS['bookings.status'].includes(status)) fail(400, 'Unknown status');
    if (b.status === 'cancelled' && status !== 'cancelled') {
      await checkStay(b, { excludeId: b.id, admin: true });
    }
    let patch = { status };
    if (status === 'checked_in' && b.status !== 'checked_in') {
      await applyUsage('stay', b.unit_id, { night: b.nights, booking: 1, participant: b.guests }, b.ref, 'out', by);
      if (!b.room_id) { const room = await pickRoom(b.unit_id, b.id); if (room) patch.room_id = room.id; else await notify('housekeeping', 'warning', 'No ready room', `${b.ref}: no clean room free in this unit. Assign one manually.`); }
    }
    if (status === 'checked_out' && b.status === 'checked_in' && b.room_id) await roomDirty(b.room_id, b.ref, by);
    if (status === 'cancelled' && b.status !== 'cancelled') await cancelDurianByRef(b.ref);
    return store.update('bookings', b.id, patch);
  }

  // ----- staff points -----
  async function award(staff, kind, label, points) {
    if (!staff) return null;
    return store.insert('staff_activity', { staff_id: staff.id, kind, label, points, created_at: nowISO() });
  }
  const minsSince = iso => iso ? Math.max(0, Math.round((Date.parse(nowISO()) - Date.parse(iso)) / 60000)) : null;

  // ----- rooms & housekeeping -----
  async function pickRoom(unitId, bookingId) {
    const [rooms, bk] = await Promise.all([all('rooms'), all('bookings')]);
    const taken = new Set(bk.filter(x => x.status === 'checked_in' && x.room_id && !eq(x.id, bookingId)).map(x => String(x.room_id)));
    const free = rooms.filter(r => eq(r.unit_id, unitId) && !taken.has(String(r.id)) && r.hk_status !== 'out_of_order');
    const rank = { inspected: 0, clean: 1, cleaning: 2, dirty: 3 };
    free.sort((a, c) => rank[a.hk_status] - rank[c.hk_status]);
    if (free[0] && !['clean', 'inspected'].includes(free[0].hk_status)) await notify('housekeeping', 'warning', `Room ${free[0].code} assigned before cleaning`, 'Guest checked in to a room that is not marked clean.');
    return free[0] || null;
  }
  async function roomDirty(roomId, ref, by) {
    const room = await store.get('rooms', roomId); if (!room) return;
    await store.update('rooms', room.id, { hk_status: 'dirty', updated_by: by || 'system', updated_at: nowISO() });
    const hk = (await all('staff')).filter(s => s.role === 'Housekeeping' && s.status === 'active');
    const tasks = await all('tasks');
    hk.sort((a, c) => tasks.filter(t => eq(t.staff_id, a.id) && t.status !== 'done').length - tasks.filter(t => eq(t.staff_id, c.id) && t.status !== 'done').length);
    const dueAt = new Date(Date.parse(nowISO()) + 2 * 3600e3); const due_time = `${String(dueAt.getHours()).padStart(2, '0')}:${String(dueAt.getMinutes()).padStart(2, '0')}`;
    await store.insert('tasks', { staff_id: hk[0]?.id || null, title: `Clean room ${room.code} after check-out`, area: `Room ${room.code}`, due: ymd(dueAt), due_time, priority: 'high', status: 'todo' });
    await notify('housekeeping', 'info', `Room ${room.code} needs cleaning`, `${ref} checked out. Task assigned to ${hk[0]?.name || 'housekeeping'}.`);
  }
  async function setRoomStatus(room, hk_status, user, staff) {
    if (!ENUMS['rooms.hk_status'].includes(hk_status)) fail(400, 'Unknown room status');
    if (hk_status === 'inspected' && !(user.role === 'admin' || staff?.role === 'Supervisor')) fail(403, 'Only a supervisor can mark a room inspected');
    const took = room.hk_status === 'cleaning' && hk_status === 'clean' ? minsSince(room.updated_at) : null;
    const r = await store.update('rooms', room.id, { hk_status, updated_by: staff?.name || user.name, updated_at: nowISO() });
    if (hk_status === 'clean' && room.hk_status !== 'clean') await award(staff, 'room', took != null ? `Cleaned room ${room.code} in ${took} min` : `Cleaned room ${room.code}`, took != null && took <= 30 ? 15 : 10);
    if (hk_status === 'cleaning' && room.hk_status !== 'cleaning') await award(staff, 'room_start', `Started cleaning room ${room.code}`, 1);
    if (hk_status === 'inspected') await award(staff, 'inspect', `Inspected room ${room.code}`, 5);
    if (hk_status === 'out_of_order') await award(staff, 'report', `Reported room ${room.code} out of order`, 3);
    if (['clean', 'inspected'].includes(hk_status)) for (const t of (await all('tasks')).filter(t => t.area === `Room ${room.code}` && t.status !== 'done')) await store.update('tasks', t.id, { status: 'done' });
    if (hk_status === 'out_of_order') await notify('maintenance', 'warning', `Room ${room.code} out of order`, `Reported by ${staff?.name || user.name}.`);
    return r;
  }

  // ----- activities -----
  const slotList = a => String(a.slots || '').split(',').map(s => s.trim()).filter(Boolean);
  async function slotUsage(activity, date, excludeId) {
    const bs = (await all('activity_bookings')).filter(b => eq(b.activity_id, activity.id) && b.date === date && ACTIVE_ACT.includes(b.status) && !eq(b.id, excludeId));
    let cap = Number(activity.capacity_per_slot);
    if (activity.category === 'ATV') cap = Math.min(cap, (await all('atvs')).filter(x => x.status !== 'maintenance').length);
    return slotList(activity).map(slot => {
      const used = bs.filter(b => b.slot === slot).reduce((a, b) => a + Number(b.participants), 0);
      return { slot, capacity: cap, used, remaining: Math.max(0, cap - used) };
    });
  }
  async function checkActivity(b, { excludeId, admin } = {}) {
    const a = await get('activities', b.activity_id);
    if (!Number(a.active)) fail(409, `${a.name} is not available right now`);
    if (!isDay(b.date)) fail(400, 'Choose a valid date');
    if (!admin && b.date < today()) fail(400, 'Date cannot be in the past');
    if (!admin && b.date > addDays(today(), 180)) fail(400, 'Bookings open up to 6 months ahead');
    const slot = (await slotUsage(a, b.date, excludeId)).find(s => s.slot === b.slot);
    if (!slot) fail(400, 'Choose one of the listed time slots');
    const p = Number(b.participants);
    if (!Number.isInteger(p) || p < 1) fail(400, 'Participants must be at least 1');
    if (p > slot.remaining) fail(409, slot.remaining ? `Only ${slot.remaining} places left at ${b.slot}` : `The ${b.slot} slot is full. Please pick another time`);
    return { a, slot, total: money(p * Number(a.price)) };
  }
  async function createActivityBooking(body, user, { admin = false } = {}) {
    const b = { activity_id: body.activity_id, date: body.date, slot: body.slot, participants: Number(body.participants),
      guest_name: String(body.guest_name || user?.name || '').trim(), email: String(body.email || user?.email || '').trim().toLowerCase(),
      requests: body.requests ? String(body.requests).slice(0, 1000) : null, user_id: admin ? (body.user_id || null) : user.id };
    if (!b.guest_name) fail(400, 'Guest name is required');
    const { a, slot, total } = await checkActivity(b, { admin });
    const ref = await nextRef('DM-A', 'activity_bookings');
    await applyUsage('activity', a.id, { participant: b.participants, booking: 1, night: 1 }, ref, 'out', admin ? user?.name : 'guest booking');
    let row;
    try {
      if (a.category === 'Durian') {
        const v = (await all('durian_varieties')).filter(x => Number(x.stock) >= b.participants).sort((x, y) => y.stock - x.stock)[0];
        if (!v) fail(409, 'Durian tasting is sold out');
        await durianMove({ variety_id: v.id, date: b.date, qty: b.participants, type: 'tasting', customer: b.guest_name, ref });
      }
      row = await store.insert('activity_bookings', { ...b, ref, total, status: 'confirmed', created_at: nowISO() });
    } catch (e) { await applyUsage('activity', a.id, { participant: b.participants, booking: 1, night: 1 }, ref, 'in', 'system'); throw e; }
    await notify('activity', 'success', 'New activity booking', `${ref}: ${a.name}, ${b.date} ${b.slot}, ${b.participants} pax`);
    if (slot.remaining - b.participants <= 0) await notify('slot_full', 'warning', `${a.name} slot full`, `${b.date} at ${b.slot} is fully booked.`, `full:${a.id}:${b.date}:${b.slot}`);
    return row;
  }
  async function cancelActivity(b, by) {
    if (b.status === 'cancelled') return b;
    await applyUsage('activity', b.activity_id, { participant: b.participants, booking: 1, night: 1 }, b.ref, 'in', by);
    await cancelDurianByRef(b.ref);
    return store.update('activity_bookings', b.id, { status: 'cancelled' });
  }

  // ----- ATV tracking -----
  async function startTrip(atvId, { rider, activity_booking_id, mode = 'manual', minutes }) {
    const atv = await get('atvs', atvId);
    if (atv.status === 'in_use') fail(409, `${atv.code} is already out on a ride`);
    if (atv.status === 'maintenance') fail(409, `${atv.code} is under maintenance`);
    const start = nowISO();
    const planned = minutes ? new Date(Date.parse(start) + minutes * 60000).toISOString() : null;
    await store.update('atvs', atv.id, { status: 'in_use' });
    return store.insert('atv_trips', { atv_id: atv.id, activity_booking_id: activity_booking_id || null, rider: rider || null, mode, start_at: start, planned_end: planned, end_at: null, minutes: null });
  }
  async function endTrip(trip, endAt) {
    const end = endAt || nowISO();
    const minutes = Math.max(1, Math.round((Date.parse(end) - Date.parse(trip.start_at)) / 60000));
    await store.update('atv_trips', trip.id, { end_at: end, minutes });
    const atv = await store.get('atvs', trip.atv_id);
    const s = await settings();
    const hours = money(Number(atv.hours || 0) + minutes / 60);
    const due = hours - Number(atv.service_hours || 0) >= Number(s.atv_service_hours || 50);
    await store.update('atvs', atv.id, { status: due ? 'maintenance' : 'available', hours });
    if (due) await notify('maintenance', 'warning', `${atv.code} due for service`, `${Math.round(hours)} engine hours logged. Moved to maintenance automatically.`, `svc:${atv.id}:${Math.round(hours)}`);
    if (trip.activity_booking_id) {
      const open = (await all('atv_trips')).filter(t => eq(t.activity_booking_id, trip.activity_booking_id) && !t.end_at);
      if (!open.length) { const ab = await store.get('activity_bookings', trip.activity_booking_id); if (ab && ab.status === 'in_progress') await store.update('activity_bookings', ab.id, { status: 'completed' }); }
    }
  }
  async function autoCloseTrips() {
    const now = nowISO();
    for (const t of (await all('atv_trips')).filter(t => !t.end_at && t.mode === 'auto' && t.planned_end && t.planned_end <= now)) await endTrip(t, t.planned_end);
  }

  // ----- sweeps (approaching reservations) -----
  async function sweep() {
    const t = today(), tm = addDays(t, 1);
    for (const b of (await all('bookings')).filter(b => ['confirmed', 'pending'].includes(b.status) && (b.check_in === t || b.check_in === tm)))
      await notify('arrival', 'info', `Arrival ${b.check_in === t ? 'today' : 'tomorrow'}: ${b.guest_name}`, `${b.ref}, ${b.guests} guests. Prepare unit and welcome kit.`, `arr:${b.id}:${b.check_in}`);
    for (const a of (await all('atvs')).filter(a => a.status === 'maintenance'))
      await notify('maintenance', 'warning', `${a.code} in maintenance`, a.notes || 'Awaiting service.', `mnt:${a.id}:${t}`);
    await autoCloseTrips();
  }

  // ----- reporting -----
  async function revenueBetween(from, to) {
    const [bk, ab, ds, ex, acts] = await Promise.all([all('bookings'), all('activity_bookings'), all('durian_sales'), all('expenses'), all('activities')]);
    const inR = d => d >= from && d <= to;
    const stays = bk.filter(b => REVENUE_STAY.includes(b.status) && inR(b.check_in)).reduce((a, b) => a + Number(b.total), 0);
    const actRows = ab.filter(b => REVENUE_ACT.includes(b.status) && inR(b.date));
    const activities = actRows.reduce((a, b) => a + Number(b.total), 0);
    const durian = ds.filter(s => s.status === 'confirmed' && inR(s.date)).reduce((a, s) => a + Number(s.amount || 0), 0);
    const expenses = ex.filter(e => inR(e.date)).reduce((a, e) => a + Number(e.amount), 0);
    const byActivity = acts.map(a => ({ name: a.name, bookings: actRows.filter(b => eq(b.activity_id, a.id)).length, participants: actRows.filter(b => eq(b.activity_id, a.id)).reduce((s, b) => s + Number(b.participants), 0), revenue: money(actRows.filter(b => eq(b.activity_id, a.id)).reduce((s, b) => s + Number(b.total), 0)) }));
    const byExpense = {}; ex.filter(e => inR(e.date)).forEach(e => byExpense[e.category] = money((byExpense[e.category] || 0) + Number(e.amount)));
    const income = stays + activities + durian;
    return { from, to, stays: money(stays), activities: money(activities), durian: money(durian), income: money(income), expenses: money(expenses), net: money(income - expenses), byActivity, byExpense };
  }
  async function occupancy(from, to) {
    const [units, bk] = await Promise.all([all('units'), all('bookings')]);
    const act = units.filter(u => u.status === 'active');
    const cap = act.reduce((a, u) => a + Number(u.family_cap), 0);
    const days = [];
    for (let d = from; d <= to; d = addDays(d, 1)) {
      const used = bk.filter(b => ACTIVE_STAY.concat('checked_out').includes(b.status) && b.check_in <= d && b.check_out > d && act.some(u => eq(u.id, b.unit_id))).length;
      days.push({ date: d, used, capacity: cap, pct: cap ? Math.round(used / cap * 100) : 0 });
    }
    const avg = days.length ? Math.round(days.reduce((a, d) => a + d.pct, 0) / days.length) : 0;
    return { days, avg, capacity: cap };
  }
  function periodRange(period, date) {
    if (period === 'daily') return [date, date];
    if (period === 'weekly') { const d = parseDay(date); const dow = (d.getDay() + 6) % 7; const s = addDays(date, -dow); return [s, addDays(s, 6)]; }
    const d = parseDay(date); const s = ymd(new Date(d.getFullYear(), d.getMonth(), 1)); const e = ymd(new Date(d.getFullYear(), d.getMonth() + 1, 0));
    return [s, e];
  }

  // ---------- auth ----------
  const publicUser = u => u && ({ id: u.id, name: u.name, email: u.email, role: u.role, phone: u.phone, staff_id: u.staff_id ?? null });
  route('POST', '/auth/register', null, async ({ body }) => {
    const name = String(body.name || '').trim(), email = String(body.email || '').trim().toLowerCase(), password = String(body.password || '');
    if (name.length < 2) fail(400, 'Please enter your full name');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail(400, 'Please enter a valid email');
    if (password.length < 8 || !/\d/.test(password) || !/[a-z]/i.test(password)) fail(400, 'Password needs at least 8 characters with letters and a number');
    if ((await all('users')).some(u => u.email.toLowerCase() === email)) fail(409, 'An account with this email already exists');
    const u = await store.insert('users', { name, email, phone: body.phone || null, role: 'guest', password_hash: await deps.hashPassword(password), created_at: nowISO() });
    return { token: await deps.signToken(u), user: publicUser(u) };
  });
  route('POST', '/auth/login', null, async ({ body }) => {
    const email = String(body.email || '').trim().toLowerCase();
    const u = (await all('users')).find(x => x.email.toLowerCase() === email);
    if (!u || !(await deps.verifyPassword(String(body.password || ''), u.password_hash))) fail(401, 'Email or password is incorrect');
    if (body.portal === 'admin' && u.role !== 'admin') fail(403, 'This account does not have administrator access');
    if (body.portal === 'staff' && !['staff', 'admin'].includes(u.role)) fail(403, 'This account does not have staff access');
    if (body.portal === 'owner' && u.role !== 'owner') fail(403, 'Only the owner can open the finance area');
    if (body.portal !== 'owner' && u.role === 'owner' && body.portal) fail(403, 'Use the owner finance login');
    return { token: await deps.signToken(u, body.portal === 'owner' ? '30m' : undefined), user: publicUser(u) };
  });
  route('GET', '/auth/me', 'user', async ({ user }) => publicUser(user));

  // ---------- public ----------
  route('GET', '/health', null, async () => ({ ok: true }));
  route('GET', '/units', null, async ({ query }) => {
    const ci = isDay(query.check_in) ? query.check_in : today();
    const co = isDay(query.check_out) && query.check_out > ci ? query.check_out : addDays(ci, 1);
    const units = (await all('units')).filter(u => u.status === 'active');
    return Promise.all(units.map(async u => ({ ...u, availability: await unitLoad(u, ci, co), check_in: ci, check_out: co })));
  });
  route('GET', '/activities', null, async ({ query }) => {
    const date = isDay(query.date) ? query.date : today();
    const acts = (await all('activities')).filter(a => Number(a.active));
    return Promise.all(acts.map(async a => { const slots = await slotUsage(a, date); return { ...a, date, slots_detail: slots, remaining: slots.reduce((s, x) => s + x.remaining, 0) }; }));
  });
  route('GET', '/durian', null, async ({ query }) => {
    const s = await settings(); const date = isDay(query.date) ? query.date : today();
    return { season_start: s.durian_season_start, season_end: s.durian_season_end, free_per_stay: s.free_durians_per_stay, quota: await durianQuota(date), varieties: (await all('durian_varieties')).map(v => ({ id: v.id, name: v.name, grade: v.grade, price: v.price, available: Number(v.stock) > 0, stock: v.stock, notes: v.notes })) };
  });
  route('POST', '/contact', null, async ({ body }) => serial(async () => {
    const name = String(body.name || '').trim(), email = String(body.email || '').trim().toLowerCase(), message = String(body.message || '').trim();
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 5) fail(400, 'Please give your name, a valid email and a message');
    await notify('enquiry', 'info', `Enquiry from ${name}`, `${email}: ${message.slice(0, 400)}`);
    return { ok: true };
  }));

  // ---------- guest ----------
  route('POST', '/bookings', 'user', ({ body, user }) => serial(() => createStay(body, user)));
  route('POST', '/activity-bookings', 'user', ({ body, user }) => serial(() => createActivityBooking(body, user)));
  route('POST', '/durian/reserve', 'user', ({ body, user }) => serial(async () => {
    const ref = await nextRef('DM-D', 'durian_sales');
    const row = await durianMove({ variety_id: body.variety_id, date: body.date, qty: body.qty, type: 'reservation', customer: user.name, ref });
    await notify('durian', 'success', 'Durian reservation', `${ref}: ${user.name}, ${row.qty} fruits for ${row.date}`);
    return row;
  }));
  route('GET', '/my/bookings', 'user', async ({ user }) => {
    const [units, acts, vars] = await Promise.all([all('units'), all('activities'), all('durian_varieties')]);
    return {
      stays: (await all('bookings')).filter(b => eq(b.user_id, user.id)).map(b => ({ ...b, unit: units.find(u => eq(u.id, b.unit_id))?.name })).sort((a, b) => b.check_in.localeCompare(a.check_in)),
      activities: (await all('activity_bookings')).filter(b => eq(b.user_id, user.id)).map(b => ({ ...b, activity: acts.find(a => eq(a.id, b.activity_id))?.name })).sort((a, b) => b.date.localeCompare(a.date)),
      durians: (await all('durian_sales')).filter(s => s.type === 'reservation' && s.customer === user.name).map(s => ({ ...s, variety: vars.find(v => eq(v.id, s.variety_id))?.name })),
    };
  });
  route('POST', '/my/bookings/:id/cancel', 'user', ({ params, user }) => serial(async () => {
    const b = await get('bookings', params.id);
    if (!eq(b.user_id, user.id)) fail(403, 'Not your booking');
    if (!['confirmed', 'pending'].includes(b.status)) fail(409, 'Only upcoming bookings can be cancelled');
    if (b.check_in <= today()) fail(409, 'Same-day cancellations must go through the front desk');
    await notify('booking', 'warning', 'Stay cancelled by guest', `${b.ref}: ${b.guest_name}`);
    return setStayStatus(b, 'cancelled', user.name);
  }));
  route('POST', '/my/activity-bookings/:id/cancel', 'user', ({ params, user }) => serial(async () => {
    const b = await get('activity_bookings', params.id);
    if (!eq(b.user_id, user.id)) fail(403, 'Not your booking');
    if (b.status !== 'confirmed') fail(409, 'Only upcoming activity bookings can be cancelled');
    await notify('activity', 'warning', 'Activity cancelled by guest', `${b.ref}: ${b.guest_name}`);
    return cancelActivity(b, user.name);
  }));

  // ---------- admin: overview ----------
  route('GET', '/admin/overview', 'admin', () => serial(async () => {
    await sweep();
    const t = today();
    const [bk, ab, items, atvs, notes, units, acts] = await Promise.all(['bookings', 'activity_bookings', 'inventory_items', 'atvs', 'notifications', 'units', 'activities'].map(all));
    const m = parseDay(t); const months = [];
    for (let i = 5; i >= 0; i--) { const s = ymd(new Date(m.getFullYear(), m.getMonth() - i, 1)); const e = ymd(new Date(m.getFullYear(), m.getMonth() - i + 1, 0)); months.push({ label: parseDay(s).toLocaleString('en', { month: 'short' }), stays: bk.filter(b => REVENUE_STAY.includes(b.status) && b.check_in >= s && b.check_in <= e).length, activity_guests: ab.filter(b => REVENUE_ACT.includes(b.status) && b.date >= s && b.date <= e).reduce((a, b) => a + Number(b.participants), 0) }); }
    const [ms, me] = periodRange('monthly', t);
    const occ = await occupancy(t, addDays(t, 13));
    return {
      today: t,
      totals: {
        bookings: bk.filter(b => ACTIVE_STAY.includes(b.status)).length,
        in_house: bk.filter(b => b.status === 'checked_in').length,
        occupancy_today: occ.days[0]?.pct || 0,
        guests_month: bk.filter(b => REVENUE_STAY.includes(b.status) && b.check_in >= ms && b.check_in <= me).reduce((a, b) => a + Number(b.guests), 0),
        activity_today: ab.filter(b => b.date === t && ACTIVE_ACT.concat('completed').includes(b.status)).reduce((a, b) => a + Number(b.participants), 0),
        low_stock: items.filter(i => Number(i.stock) <= Number(i.min_stock)).length,
        atvs_out: atvs.filter(a => a.status === 'in_use').length, atvs_total: atvs.length,
        staff_total: (await all('staff')).filter(s => s.status !== 'inactive').length,
        staff_on_duty: (await all('attendance')).filter(a => a.date === t && a.time_in && !a.time_out).length,
        unread: notes.filter(n => !Number(n.read)).length,
        rooms_dirty: (await all('rooms')).filter(r => ['dirty', 'cleaning'].includes(r.hk_status)).length,
        buggy_waiting: (await all('buggy_requests')).filter(r => r.status === 'requested').length,
      },
      durian: await durianQuota(t),
      months, occupancy: occ.days,
      upcoming: bk.filter(b => ['confirmed', 'pending'].includes(b.status) && b.check_in >= t && b.check_in <= addDays(t, 7)).sort((a, b) => a.check_in.localeCompare(b.check_in)).slice(0, 8).map(b => ({ ...b, unit: units.find(u => eq(u.id, b.unit_id))?.name })),
      today_activities: ab.filter(b => b.date === t && b.status !== 'cancelled').sort((a, b) => a.slot.localeCompare(b.slot)).map(b => ({ ...b, activity: acts.find(a => eq(a.id, b.activity_id))?.name })),
      alerts: items.filter(i => Number(i.stock) <= Number(i.min_stock)).map(i => ({ id: i.id, name: i.name, stock: i.stock, min_stock: i.min_stock, unit: i.unit })),
    };
  }));

  // ---------- admin: generic CRUD ----------
  const guards = {
    units: async id => { if ((await all('bookings')).some(b => eq(b.unit_id, id) && ACTIVE_STAY.includes(b.status))) fail(409, 'This unit has active reservations. Cancel or move them first'); },
    activities: async id => { if ((await all('activity_bookings')).some(b => eq(b.activity_id, id) && ACTIVE_ACT.includes(b.status))) fail(409, 'This activity has upcoming bookings. Set it inactive instead'); },
    inventory_items: async id => { if ((await all('usage_rules')).some(r => eq(r.item_id, id))) fail(409, 'This item is used by an auto-deduction rule. Remove the rule first'); },
    suppliers: async id => { if ((await all('inventory_items')).some(i => eq(i.supplier_id, id))) fail(409, 'Items are still linked to this supplier'); },
    rooms: async id => { if ((await all('bookings')).some(b => eq(b.room_id, id) && b.status === 'checked_in')) fail(409, 'A guest is staying in this room'); },
    staff: async id => { if ((await all('tasks')).some(t => eq(t.staff_id, id) && t.status !== 'done')) fail(409, 'This staff member still has open tasks. Reassign them first'); },
    durian_varieties: async id => { if ((await all('durian_sales')).some(s => eq(s.variety_id, id))) fail(409, 'This variety has sales records. Set stock to 0 instead'); },
    atvs: async id => { if ((await all('atv_trips')).some(t => eq(t.atv_id, id) && !t.end_at)) fail(409, 'This ATV is out on a ride'); },
  };
  const checks = {
    units: v => { if (v.family_cap != null && (v.family_cap < 3 || v.family_cap > 4)) fail(400, 'Privacy policy: family cap must be 3 or 4 families per unit'); if (v.max_guests != null && v.max_guests < 1) fail(400, 'Max guests must be at least 1'); },
    activities: v => { if (v.slots != null && !String(v.slots).split(',').every(s => /^\d{2}:\d{2}$/.test(s.trim()))) fail(400, 'Slots must be times like 09:00, 14:00'); if (v.capacity_per_slot != null && v.capacity_per_slot < 1) fail(400, 'Capacity must be at least 1'); },
  };
  async function checkFks(table, v) {
    for (const [k, s] of Object.entries(TABLES[table])) { const f = parseField(s); if (f.fk && v[k] != null && !(await store.get(f.fk, v[k]))) fail(400, `${k}: linked record not found`); }
  }
  function crud(table, path, { create = true, update = true, del = true, area = 'admin' } = {}) {
    route('GET', `/${area}/${path}`, area, () => all(table));
    if (create) route('POST', `/${area}/${path}`, area, ({ body }) => serial(async () => { const v = validate(table, body); checks[table]?.(v); await checkFks(table, v); return store.insert(table, v); }));
    if (update) route('PUT', `/${area}/${path}/:id`, area, ({ body, params }) => serial(async () => { await get(table, params.id); const v = validate(table, body, { partial: true }); checks[table]?.(v); await checkFks(table, v); return store.update(table, params.id, v); }));
    if (del) route('DELETE', `/${area}/${path}/:id`, area, ({ params }) => serial(async () => { await get(table, params.id); await guards[table]?.(params.id); await store.remove(table, params.id); return { ok: true }; }));
  }
  crud('units', 'units'); crud('activities', 'activities'); crud('suppliers', 'suppliers');
  crud('inventory_items', 'inventory'); crud('usage_rules', 'usage-rules'); crud('durian_varieties', 'durian/varieties');
  crud('staff', 'staff'); crud('tasks', 'tasks'); crud('expenses', 'expenses', { area: 'owner' }); crud('atvs', 'atvs');
  crud('attendance', 'attendance'); crud('durian_quotas', 'durian/quotas'); crud('rooms', 'rooms');

  // ---------- admin: stays ----------
  route('GET', '/admin/bookings', 'admin', async () => {
    const units = await all('units');
    return (await all('bookings')).map(b => ({ ...b, unit: units.find(u => eq(u.id, b.unit_id))?.name }));
  });
  route('GET', '/admin/units/availability', 'admin', async ({ query }) => {
    const ci = isDay(query.check_in) ? query.check_in : today(); const co = isDay(query.check_out) && query.check_out > ci ? query.check_out : addDays(ci, 1);
    return Promise.all((await all('units')).map(async u => ({ id: u.id, ...(await unitLoad(u, ci, co)) })));
  });
  route('POST', '/admin/bookings', 'admin', ({ body, user }) => serial(() => createStay(body, user, { admin: true })));
  route('PUT', '/admin/bookings/:id', 'admin', ({ body, params, user }) => serial(async () => {
    const b = await get('bookings', params.id);
    const next = { ...b };
    for (const k of ['unit_id', 'check_in', 'check_out', 'guests', 'guest_name', 'email', 'phone', 'requests']) if (body[k] !== undefined) next[k] = k === 'guests' ? Number(body[k]) : k === 'email' ? String(body[k]).trim().toLowerCase() : body[k];
    const changed = ['unit_id', 'check_in', 'check_out', 'guests'].some(k => String(next[k]) !== String(b[k]));
    let patch = { guest_name: next.guest_name, email: next.email, phone: next.phone, requests: next.requests };
    if (!String(next.guest_name || '').trim()) fail(400, 'Guest name is required');
    if (changed && ACTIVE_STAY.includes(b.status)) { const r = await checkStay({ ...next, user_id: null }, { excludeId: b.id, admin: true }); patch = { ...patch, unit_id: next.unit_id, check_in: next.check_in, check_out: next.check_out, guests: next.guests, nights: r.nights, total: r.total }; }
    else if (changed) fail(409, 'Only active bookings can be moved');
    if (body.total !== undefined && body.total !== '' && Number(body.total) >= 0) patch.total = money(body.total);
    await store.update('bookings', b.id, patch);
    if (body.status && body.status !== b.status) return setStayStatus({ ...b, ...patch }, body.status, user.name);
    return store.get('bookings', b.id);
  }));
  route('DELETE', '/admin/bookings/:id', 'admin', ({ params }) => serial(async () => { const b = await get('bookings', params.id); await cancelDurianByRef(b.ref); await store.remove('bookings', b.id); return { ok: true }; }));

  // ---------- admin: activity bookings & ATVs ----------
  route('GET', '/admin/activity-bookings', 'admin', async () => {
    const acts = await all('activities');
    return (await all('activity_bookings')).map(b => ({ ...b, activity: acts.find(a => eq(a.id, b.activity_id))?.name, category: acts.find(a => eq(a.id, b.activity_id))?.category }));
  });
  route('GET', '/admin/activities/:id/slots', 'admin', async ({ params, query }) => slotUsage(await get('activities', params.id), isDay(query.date) ? query.date : today()));
  route('POST', '/admin/activity-bookings', 'admin', ({ body, user }) => serial(() => createActivityBooking(body, user, { admin: true })));
  route('PUT', '/admin/activity-bookings/:id', 'admin', ({ body, params, user }) => serial(async () => {
    const b = await get('activity_bookings', params.id);
    if (body.status === 'cancelled') return cancelActivity(b, user.name);
    if (b.status === 'cancelled' && body.status && body.status !== 'cancelled') fail(409, 'Cancelled bookings cannot be reopened. Create a new booking');
    const next = { ...b }; for (const k of ['date', 'slot', 'participants', 'guest_name', 'email', 'requests']) if (body[k] !== undefined) next[k] = k === 'participants' ? Number(body[k]) : body[k];
    const patch = { guest_name: next.guest_name, email: next.email, requests: next.requests };
    if (['date', 'slot', 'participants'].some(k => String(next[k]) !== String(b[k]))) {
      if (Number(next.participants) > Number(b.participants)) fail(409, 'To add participants, create an extra booking so stock is deducted');
      const r = await checkActivity(next, { excludeId: b.id, admin: true }); Object.assign(patch, { date: next.date, slot: next.slot, participants: next.participants, total: r.total });
    }
    if (body.status && ENUMS['activity_bookings.status'].includes(body.status)) patch.status = body.status;
    return store.update('activity_bookings', b.id, patch);
  }));
  route('POST', '/admin/activity-bookings/:id/dispatch', 'admin', ({ params }) => serial(async () => {
    const b = await get('activity_bookings', params.id); const a = await get('activities', b.activity_id);
    if (a.category !== 'ATV') fail(400, 'Automatic dispatch is only for ATV rides');
    if (b.status !== 'confirmed') fail(409, 'Only confirmed rides can be dispatched');
    const free = (await all('atvs')).filter(x => x.status === 'available').sort((x, y) => Number(x.hours) - Number(y.hours));
    if (free.length < Number(b.participants)) fail(409, `Need ${b.participants} ATVs, only ${free.length} available`);
    const trips = [];
    for (let i = 0; i < Number(b.participants); i++) trips.push(await startTrip(free[i].id, { rider: `${b.guest_name} #${i + 1}`, activity_booking_id: b.id, mode: 'auto', minutes: Number(a.duration_min) }));
    await store.update('activity_bookings', b.id, { status: 'in_progress' });
    return { trips };
  }));
  route('GET', '/admin/atv-trips', 'admin', () => serial(async () => { await autoCloseTrips(); const atvs = await all('atvs'); return (await all('atv_trips')).map(t => ({ ...t, code: atvs.find(a => eq(a.id, t.atv_id))?.code })).sort((a, b) => b.start_at.localeCompare(a.start_at)); }));
  route('POST', '/admin/atvs/:id/start', 'admin', ({ params, body }) => serial(() => startTrip(params.id, { rider: String(body.rider || '').trim() || 'Walk-in rider', activity_booking_id: body.activity_booking_id || null, mode: 'manual', minutes: body.minutes ? Number(body.minutes) : null })));
  route('POST', '/admin/atvs/:id/end', 'admin', ({ params }) => serial(async () => {
    const trip = (await all('atv_trips')).find(t => eq(t.atv_id, params.id) && !t.end_at);
    if (!trip) fail(409, 'This ATV has no open ride');
    await endTrip(trip); return store.get('atvs', params.id);
  }));
  route('POST', '/admin/atvs/:id/service', 'admin', ({ params }) => serial(async () => { const a = await get('atvs', params.id); if (a.status === 'in_use') fail(409, 'End the ride first'); return store.update('atvs', a.id, { status: 'available', service_hours: a.hours, notes: `Serviced ${today()}` }); }));

  // ---------- admin: inventory ----------
  route('POST', '/admin/inventory/:id/move', 'admin', ({ params, body, user }) => serial(async () => {
    if (!ENUMS['inventory_tx.type'].includes(body.type)) fail(400, 'Type must be in, out or adjust');
    if (!String(body.reason || '').trim()) fail(400, 'Please give a reason for the movement');
    return moveStock(params.id, body.type, body.qty, String(body.reason).trim(), body.ref, user.name);
  }));
  route('GET', '/admin/inventory-tx', 'admin', async () => { const items = await all('inventory_items'); return (await all('inventory_tx')).map(t => ({ ...t, item: items.find(i => eq(i.id, t.item_id))?.name, unit: items.find(i => eq(i.id, t.item_id))?.unit })).sort((a, b) => b.created_at.localeCompare(a.created_at)); });

  // ---------- admin: durian ----------
  route('GET', '/admin/durian/sales', 'admin', async () => { const v = await all('durian_varieties'); return (await all('durian_sales')).map(s => ({ ...s, variety: v.find(x => eq(x.id, s.variety_id))?.name })).sort((a, b) => b.created_at.localeCompare(a.created_at)); });
  route('GET', '/admin/durian/quota', 'admin', async ({ query }) => { const d = isDay(query.date) ? query.date : today(); const out = []; for (let i = 0; i < 14; i++) out.push(await durianQuota(addDays(d, i))); return out; });
  route('POST', '/admin/durian/sales', 'admin', ({ body }) => serial(async () => durianMove({ variety_id: body.variety_id, date: body.date || today(), qty: body.qty, type: ['sale', 'reservation', 'complimentary'].includes(body.type) ? body.type : 'sale', customer: body.customer, ref: await nextRef('DM-D', 'durian_sales') })));
  route('POST', '/admin/durian/sales/:id/cancel', 'admin', ({ params }) => serial(async () => {
    const s = await get('durian_sales', params.id); if (s.status === 'cancelled') return s;
    await store.update('durian_sales', s.id, { status: 'cancelled' }); const v = await store.get('durian_varieties', s.variety_id); if (v) await store.update('durian_varieties', v.id, { stock: Number(v.stock) + Number(s.qty) });
    return store.get('durian_sales', s.id);
  }));
  route('POST', '/admin/durian/quota', 'admin', ({ body }) => serial(async () => {
    if (!isDay(body.date)) fail(400, 'Choose a valid date'); const q = Number(body.quota); if (!Number.isInteger(q) || q < 0) fail(400, 'Quota must be 0 or more');
    const used = (await durianQuota(body.date)).used; if (q < used) fail(409, `${used} durians are already allocated for ${body.date}`);
    const ex = (await all('durian_quotas')).find(x => x.date === body.date);
    return ex ? store.update('durian_quotas', ex.id, { quota: q }) : store.insert('durian_quotas', { date: body.date, quota: q });
  }));

  // ---------- admin: staff ----------
  route('POST', '/admin/attendance/clock', 'admin', ({ body }) => serial(async () => {
    const s = await get('staff', body.staff_id); const t = today(); const time = new Date(nowISO()).toTimeString().slice(0, 5);
    const rec = (await all('attendance')).find(a => eq(a.staff_id, s.id) && a.date === t);
    if (!rec) return store.insert('attendance', { staff_id: s.id, date: t, time_in: time, time_out: null, status: time > '08:15' ? 'late' : 'present' });
    if (!rec.time_out) return store.update('attendance', rec.id, { time_out: time });
    fail(409, `${s.name} already clocked out today`);
  }));

  // ---------- admin: finance, reports, notifications, settings ----------
  route('GET', '/owner/finance', 'owner', async ({ query }) => {
    const [s, e] = periodRange(['daily', 'weekly', 'monthly'].includes(query.period) ? query.period : 'monthly', isDay(query.date) ? query.date : today());
    const from = isDay(query.from) ? query.from : s, to = isDay(query.to) ? query.to : e;
    return revenueBetween(from, to);
  });
  route('GET', '/admin/reports', 'admin', async ({ query }) => {
    const period = ['daily', 'weekly', 'monthly'].includes(query.period) ? query.period : 'daily';
    const [from, to] = periodRange(period, isDay(query.date) ? query.date : today());
    const [bk, ab, items, tx, units, acts] = await Promise.all(['bookings', 'activity_bookings', 'inventory_items', 'inventory_tx', 'units', 'activities'].map(all));
    const inR = d => d >= from && d <= to;
    const stays = bk.filter(b => inR(b.check_in) || inR(b.check_out) || (b.check_in < from && b.check_out > to));
    const actsR = ab.filter(b => inR(b.date));
    const moves = tx.filter(t => inR(localDay(t.created_at)));
    return {
      period, from, to,
      bookings: { arrivals: bk.filter(b => inR(b.check_in) && b.status !== 'cancelled').length, departures: bk.filter(b => inR(b.check_out) && b.status !== 'cancelled').length, cancelled: stays.filter(b => b.status === 'cancelled').length, created: bk.filter(b => inR(localDay(b.created_at))).length,
        list: stays.map(b => ({ ref: b.ref, guest: b.guest_name, unit: units.find(u => eq(u.id, b.unit_id))?.name, check_in: b.check_in, check_out: b.check_out, guests: b.guests, status: b.status, total: b.total })) },
      occupancy: await occupancy(from, to),
      activities: { count: actsR.filter(b => b.status !== 'cancelled').length, participants: actsR.filter(b => b.status !== 'cancelled').reduce((a, b) => a + Number(b.participants), 0),
        list: acts.map(a => ({ name: a.name, bookings: actsR.filter(b => eq(b.activity_id, a.id) && b.status !== 'cancelled').length, participants: actsR.filter(b => eq(b.activity_id, a.id) && b.status !== 'cancelled').reduce((s, b) => s + Number(b.participants), 0) })) },
      inventory: { stock_in: moves.filter(t => t.type === 'in').length, stock_out: moves.filter(t => t.type === 'out').length, low: items.filter(i => Number(i.stock) <= Number(i.min_stock)).map(i => ({ name: i.name, stock: i.stock, min: i.min_stock, unit: i.unit })),
        moves: moves.map(t => ({ date: t.created_at.slice(0, 16).replace('T', ' '), item: items.find(i => eq(i.id, t.item_id))?.name, type: t.type, qty: t.qty, balance: t.balance, reason: t.reason })) },
    };
  });
  route('GET', '/admin/notifications', 'admin', () => serial(async () => { await sweep(); return (await all('notifications')).sort((a, b) => b.created_at.localeCompare(a.created_at)); }));
  route('POST', '/admin/notifications/:id/read', 'admin', ({ params }) => serial(async () => { await get('notifications', params.id); return store.update('notifications', params.id, { read: 1 }); }));
  route('POST', '/admin/notifications/read-all', 'admin', () => serial(async () => { for (const n of (await all('notifications')).filter(n => !Number(n.read))) await store.update('notifications', n.id, { read: 1 }); return { ok: true }; }));
  route('DELETE', '/admin/notifications/:id', 'admin', ({ params }) => serial(async () => { await store.remove('notifications', params.id); return { ok: true }; }));
  route('GET', '/admin/settings', 'admin', settings);
  route('PUT', '/admin/settings', 'admin', ({ body }) => serial(async () => {
    const v = validate('settings', body, { partial: true });
    if (v.family_cap_default != null && (v.family_cap_default < 3 || v.family_cap_default > 4)) fail(400, 'Family cap must be 3 or 4');
    const s = (await all('settings'))[0];
    if ((v.durian_season_start || s?.durian_season_start) > (v.durian_season_end || s?.durian_season_end)) fail(400, 'Season end must be after season start');
    return s ? store.update('settings', s.id, v) : store.insert('settings', v);
  }));
  route('GET', '/admin/users', 'admin', async () => (await all('users')).map(publicUser));

  // ---------- buggy (guests) ----------
  const PLACES = ['My unit', 'Main gate / car park', 'Lobby', 'Swimming pool', 'Cafe', 'Clubhouse', 'ATV base', 'Durian orchard', 'River', 'Fishing lake'];
  route('GET', '/buggy/places', null, async () => PLACES);
  route('POST', '/buggy', 'user', ({ body, user }) => serial(async () => {
    const t = today();
    const stay = (await all('bookings')).find(b => eq(b.user_id, user.id) && b.status === 'checked_in' && b.check_in <= t && b.check_out >= t);
    if (!stay) fail(403, 'The buggy service is for checked-in guests. Please check in at the front desk first');
    const pickup = String(body.pickup || '').trim(), dropoff = String(body.dropoff || '').trim(), pax = Number(body.pax);
    if (!pickup || !dropoff) fail(400, 'Choose pickup and drop-off points');
    if (pickup === dropoff) fail(400, 'Pickup and drop-off must be different');
    if (!Number.isInteger(pax) || pax < 1 || pax > 6) fail(400, 'A buggy takes 1 to 6 passengers');
    if ((await all('buggy_requests')).some(r => eq(r.user_id, user.id) && ['requested', 'assigned'].includes(r.status))) fail(409, 'You already have a buggy on the way');
    const room = stay.room_id ? await store.get('rooms', stay.room_id) : null;
    const row = await store.insert('buggy_requests', { user_id: user.id, booking_id: stay.id, guest_name: user.name, pickup: pickup === 'My unit' && room ? `Room ${room.code}` : pickup, dropoff, pax, notes: body.notes ? String(body.notes).slice(0, 300) : null, status: 'requested', staff_id: null, created_at: nowISO(), done_at: null });
    await notify('buggy', 'info', 'Buggy requested', `${user.name}: ${row.pickup} → ${dropoff}, ${pax} pax`);
    return row;
  }));
  route('GET', '/my/buggy', 'user', async ({ user }) => {
    const staff = await all('staff');
    return (await all('buggy_requests')).filter(r => eq(r.user_id, user.id)).map(r => ({ ...r, driver: staff.find(s => eq(s.id, r.staff_id))?.name || null })).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 10);
  });
  route('POST', '/my/buggy/:id/cancel', 'user', ({ params, user }) => serial(async () => {
    const r = await get('buggy_requests', params.id); if (!eq(r.user_id, user.id)) fail(403, 'Not your request');
    if (!['requested', 'assigned'].includes(r.status)) fail(409, 'This trip is already finished');
    return store.update('buggy_requests', r.id, { status: 'cancelled' });
  }));

  // ---------- staff portal ----------
  const SCREENS = { 'Supervisor': ['today', 'rooms', 'frontdesk', 'buggy', 'atv', 'inventory'], 'Front Desk': ['today', 'frontdesk', 'buggy'], 'Housekeeping': ['today', 'rooms'], 'Maintenance / ATV': ['today', 'atv', 'rooms'], 'Security / Buggy': ['today', 'buggy'] };
  async function staffCtx(user, screen) {
    const staff = user.staff_id ? await store.get('staff', user.staff_id) : null;
    if (user.role === 'staff' && (!staff || staff.status === 'inactive')) fail(403, 'This login is not linked to an active staff member');
    const screens = user.role === 'admin' ? SCREENS.Supervisor : (SCREENS[staff.role] || ['today']);
    if (screen && !screens.includes(screen)) fail(403, 'Your role does not have access to this screen');
    return { staff, screens, sup: user.role === 'admin' || staff?.role === 'Supervisor' };
  }
  route('GET', '/staff/me', 'staff', async ({ user }) => {
    const { staff, screens, sup } = await staffCtx(user);
    const t = today();
    const att = staff ? (await all('attendance')).find(a => eq(a.staff_id, staff.id) && a.date === t) || null : null;
    const people = await all('staff');
    const tasks = (await all('tasks')).filter(x => x.status !== 'done' && (sup || eq(x.staff_id, staff?.id))).map(x => ({ ...x, who: people.find(p => eq(p.id, x.staff_id))?.name || 'Unassigned' })).sort((a, b) => `${a.due || '9'} ${a.due_time || '99'}`.localeCompare(`${b.due || '9'} ${b.due_time || '99'}`));
    const team = sup ? people.filter(p => p.status === 'active').map(p => ({ id: p.id, name: p.name, role: p.role })) : [];
    const [rooms, buggy] = await Promise.all([all('rooms'), all('buggy_requests')]);
    return { user: publicUser(user), staff, screens, supervisor: sup, attendance: att, tasks, team,
      counts: { dirty: rooms.filter(r => r.hk_status === 'dirty').length, buggy: buggy.filter(r => r.status === 'requested').length } };
  });
  route('POST', '/staff/clock', 'staff', ({ user }) => serial(async () => {
    const { staff } = await staffCtx(user); if (!staff) fail(400, 'Administrators do not clock in');
    const t = today(); const time = new Date(nowISO()).toTimeString().slice(0, 5);
    const rec = (await all('attendance')).find(a => eq(a.staff_id, staff.id) && a.date === t);
    if (!rec) { const late = time > '08:15'; await award(staff, 'clock', late ? `Clocked in at ${time}` : `Clocked in on time (${time})`, late ? 2 : 5); return store.insert('attendance', { staff_id: staff.id, date: t, time_in: time, time_out: null, status: late ? 'late' : 'present' }); }
    if (!rec.time_out) { await award(staff, 'clock', `Finished shift at ${time}`, 2); return store.update('attendance', rec.id, { time_out: time }); }
    fail(409, 'You have already clocked out today');
  }));
  route('PUT', '/staff/tasks/:id', 'staff', ({ user, params, body }) => serial(async () => {
    const { staff, sup } = await staffCtx(user); const t = await get('tasks', params.id);
    if (!sup && !eq(t.staff_id, staff?.id)) fail(403, 'This task belongs to someone else');
    if (!ENUMS['tasks.status'].includes(body.status)) fail(400, 'Unknown status');
    if (body.status === 'done' && t.status !== 'done') await award(staff, 'task', `Finished: ${t.title}`, t.priority === 'high' ? 15 : t.priority === 'low' ? 5 : 10);
    return store.update('tasks', t.id, { status: body.status, done_at: body.status === 'done' ? nowISO() : null });
  }));
  const BADGES = [
    { id: 'early', name: 'Early bird', hint: 'Clock in by 08:00', test: (a, att) => att?.time_in && att.time_in <= '08:00' },
    { id: 'rooms', name: 'Room hero', hint: 'Clean 3 rooms in a day', test: a => a.filter(x => x.kind === 'room').length >= 3 },
    { id: 'speed', name: 'Speed clean', hint: 'Clean a room in 30 min or less', test: a => a.some(x => x.kind === 'room' && x.points >= 15) },
    { id: 'tasks', name: 'Task crusher', hint: 'Finish 3 tasks in a day', test: a => a.filter(x => x.kind === 'task').length >= 3 },
    { id: 'welcome', name: 'Warm welcome', hint: 'Check in 2 families', test: a => a.filter(x => x.kind === 'checkin').length >= 2 },
    { id: 'road', name: 'Road runner', hint: 'Finish 3 buggy trips', test: a => a.filter(x => x.kind === 'buggy').length >= 3 },
    { id: 'fleet', name: 'Fleet captain', hint: 'Dispatch or service the ATVs 3 times', test: a => a.filter(x => ['atv', 'service'].includes(x.kind)).length >= 3 },
  ];
  route('GET', '/staff/pulse', 'staff', async ({ user }) => {
    const { staff } = await staffCtx(user); const t = today();
    const [acts, people, att] = await Promise.all([all('staff_activity'), all('staff'), all('attendance')]);
    const todays = acts.filter(a => localDay(a.created_at) === t);
    const board = people.filter(p => p.status === 'active').map(p => ({ id: p.id, name: p.name, role: p.role, points: todays.filter(a => eq(a.staff_id, p.id)).reduce((s, a) => s + Number(a.points), 0) })).sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));
    const mine = staff ? todays.filter(a => eq(a.staff_id, staff.id)) : [];
    const myAtt = staff ? att.find(a => eq(a.staff_id, staff.id) && a.date === t) : null;
    let streak = 0;
    if (staff) for (let d = myAtt ? t : addDays(t, -1); ; d = addDays(d, -1)) { const a = att.find(x => eq(x.staff_id, staff.id) && x.date === d); if (a && ['present', 'late'].includes(a.status)) streak++; else break; if (streak > 365) break; }
    return {
      points: mine.reduce((s, a) => s + Number(a.points), 0), goal: 100, streak,
      rank: staff ? board.findIndex(b => eq(b.id, staff.id)) + 1 : null,
      badges: BADGES.map(b => ({ id: b.id, name: b.name, hint: b.hint, earned: !!(staff && b.test(mine, myAtt)) })),
      board: board.slice(0, 10),
      feed: acts.slice().sort((a, b) => b.created_at.localeCompare(a.created_at) || Number(b.id) - Number(a.id)).slice(0, 15).map(a => ({ ...a, who: people.find(p => eq(p.id, a.staff_id))?.name })),
    };
  });
  route('GET', '/owner/summary', 'owner', async () => {
    const t = today(); const m = parseDay(t); const months = [];
    for (let i = 5; i >= 0; i--) { const s0 = ymd(new Date(m.getFullYear(), m.getMonth() - i, 1)); const e0 = ymd(new Date(m.getFullYear(), m.getMonth() - i + 1, 0)); const r = await revenueBetween(s0, e0); months.push({ label: parseDay(s0).toLocaleString('en', { month: 'short' }), stays: r.stays, activities: r.activities, durian: r.durian, expenses: r.expenses, net: r.net }); }
    const [bk, ab, units, ds] = await Promise.all([all('bookings'), all('activity_bookings'), all('units'), all('durian_sales')]);
    const [ms, me] = periodRange('monthly', t);
    const todayIn = bk.filter(b => localDay(b.created_at) === t && b.status !== 'cancelled').reduce((a, b) => a + Number(b.total), 0) + ab.filter(b => localDay(b.created_at) === t && b.status !== 'cancelled').reduce((a, b) => a + Number(b.total), 0) + ds.filter(x => localDay(x.created_at) === t && x.status === 'confirmed').reduce((a, x) => a + Number(x.amount || 0), 0);
    const upcoming = bk.filter(b => ['confirmed', 'pending'].includes(b.status) && b.check_in > t).reduce((a, b) => a + Number(b.total), 0) + ab.filter(b => b.status === 'confirmed' && b.date > t).reduce((a, b) => a + Number(b.total), 0);
    const byUnit = units.map(u => ({ name: u.name, revenue: money(bk.filter(b => eq(b.unit_id, u.id) && REVENUE_STAY.includes(b.status) && b.check_in >= ms && b.check_in <= me).reduce((a, b) => a + Number(b.total), 0)) }));
    return { today: t, months, month: await revenueBetween(ms, me), year: await revenueBetween(`${t.slice(0, 4)}-01-01`, t), collected_today: money(todayIn), upcoming: money(upcoming), byUnit };
  });
  route('GET', '/staff/inventory', 'staff', async ({ user }) => {
    await staffCtx(user, 'inventory');
    const [items, sup, tx] = await Promise.all([all('inventory_items'), all('suppliers'), all('inventory_tx')]);
    return { items: items.map(i => ({ id: i.id, name: i.name, category: i.category, unit: i.unit, stock: i.stock, min_stock: i.min_stock, supplier: sup.find(x => eq(x.id, i.supplier_id))?.name || null })),
      recent: tx.slice().sort((a, b) => b.created_at.localeCompare(a.created_at) || Number(b.id) - Number(a.id)).slice(0, 12).map(x => ({ ...x, item: items.find(i => eq(i.id, x.item_id))?.name, unit: items.find(i => eq(i.id, x.item_id))?.unit })) };
  });
  route('POST', '/staff/inventory/:id/move', 'staff', ({ user, params, body }) => serial(async () => {
    const { staff } = await staffCtx(user, 'inventory');
    if (!['in', 'out'].includes(body.type)) fail(400, 'Choose Used or Received');
    const reason = String(body.reason || '').trim(); if (!reason) fail(400, 'Say what it was for');
    const r = await moveStock(params.id, body.type, body.qty, reason, body.ref || null, staff?.name || user.name);
    await award(staff, 'stock', `${body.type === 'in' ? 'Received' : 'Used'} ${body.qty} ${r.unit} ${r.name}`, 0);
    return r;
  }));
  route('POST', '/staff/tasks', 'staff', ({ user, body }) => serial(async () => {
    const { sup } = await staffCtx(user); if (!sup) fail(403, 'Only a supervisor can assign tasks');
    const v = validate('tasks', { ...body, status: 'todo' }); await checkFks('tasks', v);
    const t = await store.insert('tasks', v);
    const who = v.staff_id ? (await store.get('staff', v.staff_id))?.name : 'unassigned';
    await notify('task', 'info', `New task for ${who}`, `${v.title}${v.due ? ` · ${v.due}${v.due_time ? ' ' + v.due_time : ''}` : ''}`);
    return t;
  }));
  const roomView = async () => {
    const [rooms, units, bk] = await Promise.all([all('rooms'), all('units'), all('bookings')]);
    return rooms.map(r => { const g = bk.find(b => b.status === 'checked_in' && eq(b.room_id, r.id)); return { ...r, unit: units.find(u => eq(u.id, r.unit_id))?.name, guest: g ? { name: g.guest_name, ref: g.ref, check_out: g.check_out, guests: g.guests } : null }; });
  };
  route('GET', '/staff/rooms', 'staff', async ({ user }) => { await staffCtx(user, 'rooms'); return roomView(); });
  route('POST', '/staff/rooms/:id/status', 'staff', ({ user, params, body }) => serial(async () => {
    const { staff } = await staffCtx(user, 'rooms'); const room = await get('rooms', params.id);
    return setRoomStatus(room, body.hk_status, user, staff);
  }));
  route('GET', '/staff/frontdesk', 'staff', async ({ user }) => {
    await staffCtx(user, 'frontdesk'); const t = today();
    const [bk, units, rooms] = await Promise.all([all('bookings'), all('units'), all('rooms')]);
    const v = b => ({ ...b, unit: units.find(u => eq(u.id, b.unit_id))?.name, room: rooms.find(r => eq(r.id, b.room_id))?.code || null });
    return {
      arrivals: bk.filter(b => ['confirmed', 'pending'].includes(b.status) && b.check_in <= t && b.check_out > t).map(v),
      departures: bk.filter(b => b.status === 'checked_in' && b.check_out <= t).map(v),
      inhouse: bk.filter(b => b.status === 'checked_in' && b.check_out > t).map(v),
      tomorrow: bk.filter(b => ['confirmed', 'pending'].includes(b.status) && b.check_in === addDays(t, 1)).map(v),
    };
  });
  route('POST', '/staff/bookings/:id/checkin', 'staff', ({ user, params }) => serial(async () => {
    const { staff } = await staffCtx(user, 'frontdesk'); const b = await get('bookings', params.id);
    if (!['confirmed', 'pending'].includes(b.status)) fail(409, 'This booking cannot be checked in');
    if (b.check_in > today()) fail(409, `Arrival is on ${b.check_in}`);
    const r = await setStayStatus(b, 'checked_in', staff?.name || user.name);
    await award(staff, 'checkin', `Welcomed ${b.guest_name}`, 8);
    return { ...r, room: r.room_id ? (await store.get('rooms', r.room_id))?.code : null };
  }));
  route('POST', '/staff/bookings/:id/checkout', 'staff', ({ user, params }) => serial(async () => {
    const { staff } = await staffCtx(user, 'frontdesk'); const b = await get('bookings', params.id);
    if (b.status !== 'checked_in') fail(409, 'Guest is not checked in');
    await award(staff, 'checkout', `Checked out ${b.guest_name}`, 5);
    return setStayStatus(b, 'checked_out', staff?.name || user.name);
  }));
  route('GET', '/staff/buggy', 'staff', async ({ user }) => {
    await staffCtx(user, 'buggy'); const t = today(); const staff = await all('staff');
    return (await all('buggy_requests')).filter(r => ['requested', 'assigned'].includes(r.status) || localDay(r.created_at) === t).map(r => ({ ...r, driver: staff.find(s => eq(s.id, r.staff_id))?.name || null })).sort((a, b) => a.created_at.localeCompare(b.created_at));
  });
  route('POST', '/staff/buggy/:id/:action', 'staff', ({ user, params }) => serial(async () => {
    const { staff } = await staffCtx(user, 'buggy'); const r = await get('buggy_requests', params.id);
    if (params.action === 'accept') { if (r.status !== 'requested') fail(409, 'Someone has already taken this trip'); return store.update('buggy_requests', r.id, { status: 'assigned', staff_id: staff?.id || null }); }
    if (params.action === 'done') { if (r.status !== 'assigned') fail(409, 'Accept the trip first'); const m = minsSince(r.created_at); await award(staff, 'buggy', `Drove ${r.guest_name}: ${r.pickup} → ${r.dropoff}${m != null ? ` (${m} min)` : ''}`, m != null && m <= 10 ? 12 : 8); return store.update('buggy_requests', r.id, { status: 'done', done_at: nowISO() }); }
    if (params.action === 'cancel') { if (!['requested', 'assigned'].includes(r.status)) fail(409, 'Trip already finished'); return store.update('buggy_requests', r.id, { status: 'cancelled' }); }
    fail(404, 'Unknown action');
  }));
  route('GET', '/staff/atv', 'staff', async ({ user }) => {
    await staffCtx(user, 'atv'); await autoCloseTrips();
    const [atvs, trips, ab, acts] = await Promise.all([all('atvs'), all('atv_trips'), all('activity_bookings'), all('activities')]);
    const atvAct = acts.filter(a => a.category === 'ATV').map(a => String(a.id));
    return { atvs: atvs.map(a => ({ ...a, trip: trips.find(t => eq(t.atv_id, a.id) && !t.end_at) || null })), rides: ab.filter(b => atvAct.includes(String(b.activity_id)) && b.date === today() && b.status !== 'cancelled').sort((a, b) => a.slot.localeCompare(b.slot)) };
  });
  route('POST', '/staff/atv/:id/:action', 'staff', ({ user, params, body }) => serial(async () => {
    const { staff } = await staffCtx(user, 'atv');
    if (params.action === 'start') return startTrip(params.id, { rider: String(body.rider || '').trim() || 'Walk-in rider', mode: 'manual', minutes: body.minutes ? Number(body.minutes) : null });
    if (params.action === 'end') { const trip = (await all('atv_trips')).find(t => eq(t.atv_id, params.id) && !t.end_at); if (!trip) fail(409, 'This ATV has no open ride'); await endTrip(trip); await award(staff, 'atv', `Brought ${(await store.get('atvs', params.id))?.code} back safely`, 3); return store.get('atvs', params.id); }
    if (params.action === 'service') { const a = await get('atvs', params.id); if (a.status === 'in_use') fail(409, 'End the ride first'); await award(staff, 'service', `Serviced ${a.code}`, 6); return store.update('atvs', a.id, { status: 'available', service_hours: a.hours, notes: `Serviced ${today()} by ${staff?.name || user.name}` }); }
    if (params.action === 'dispatch') {
      const b = await get('activity_bookings', params.id); if (b.status !== 'confirmed') fail(409, 'Only confirmed rides can be dispatched');
      const a = await get('activities', b.activity_id);
      const free = (await all('atvs')).filter(x => x.status === 'available').sort((x, y) => Number(x.hours) - Number(y.hours));
      if (free.length < Number(b.participants)) fail(409, `Need ${b.participants} ATVs, only ${free.length} available`);
      for (let i = 0; i < Number(b.participants); i++) await startTrip(free[i].id, { rider: `${b.guest_name} #${i + 1}`, activity_booking_id: b.id, mode: 'auto', minutes: Number(a.duration_min) });
      await award(staff, 'atv', `Sent ${b.participants} ATVs out for ${b.guest_name}`, 6);
      return store.update('activity_bookings', b.id, { status: 'in_progress' });
    }
    fail(404, 'Unknown action');
  }));

  // ---------- admin: rooms, buggy, staff logins ----------
  route('GET', '/admin/rooms-view', 'admin', roomView);
  route('POST', '/admin/rooms/:id/status', 'admin', ({ user, params, body }) => serial(async () => setRoomStatus(await get('rooms', params.id), body.hk_status, user, null)));
  route('GET', '/admin/buggy', 'admin', async () => { const staff = await all('staff'); return (await all('buggy_requests')).map(r => ({ ...r, driver: staff.find(s => eq(s.id, r.staff_id))?.name || null })); });
  route('POST', '/admin/staff/:id/account', 'admin', ({ params, body }) => serial(async () => {
    const s = await get('staff', params.id);
    const email = String(body.email || '').trim().toLowerCase(), password = String(body.password || '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail(400, 'Enter a valid email');
    if (password.length < 8 || !/\d/.test(password) || !/[a-z]/i.test(password)) fail(400, 'Password needs at least 8 characters with letters and a number');
    const users = await all('users');
    const mine = users.find(u => eq(u.staff_id, s.id));
    if (users.some(u => u.email.toLowerCase() === email && !eq(u.id, mine?.id))) fail(409, 'That email is used by another account');
    const hash = await deps.hashPassword(password);
    if (mine) await store.update('users', mine.id, { email, password_hash: hash, name: s.name });
    else await store.insert('users', { name: s.name, email, phone: s.phone, role: 'staff', staff_id: s.id, password_hash: hash, created_at: nowISO() });
    return { ok: true, email };
  }));

  // ---------- dispatcher ----------
  async function handle(method, path, { body = {}, query = {}, token } = {}) {
    try {
      path = path.replace(/\/+$/, '') || '/';
      let hit = null, params = {};
      for (const r of routes) { if (r.m !== method) continue; const m = r.re.exec(path); if (m) { hit = r; r.keys.forEach((k, i) => params[k] = decodeURIComponent(m[i + 1])); break; } }
      if (!hit) return { status: 404, data: { error: 'Not found' } };
      let user = null;
      if (token) { const p = await deps.verifyToken(token); if (p) user = await store.get('users', p.id); }
      if (hit.role && !user) fail(401, 'Please sign in first');
      if (hit.role === 'admin' && user.role !== 'admin') fail(403, 'Administrator access only');
      if (hit.role === 'staff' && !['staff', 'admin'].includes(user.role)) fail(403, 'Staff access only');
      if (hit.role === 'owner' && user.role !== 'owner') fail(403, 'Owner password required');
      const data = await hit.fn({ body: body || {}, query: query || {}, params, user });
      return { status: method === 'POST' && !/\/(login|read|move|cancel|start|end|clock|dispatch|service|quota)/.test(path) ? 201 : 200, data };
    } catch (e) {
      if (e instanceof HttpError) return { status: e.status, data: { error: e.message } };
      console.error(e); return { status: 500, data: { error: 'Something went wrong. Please try again.' } };
    }
  }
  return { handle, routes };
}
