// Business-rule tests. Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp, addDays, ymd } from '../public/shared/core.js';
import { MemoryStore } from '../public/shared/memstore.js';
import { seedDatabase } from '../public/shared/seed.js';

const T = ymd(new Date());
async function setup() {
  const store = new MemoryStore();
  await seedDatabase(store, { hash: async p => 'h:' + p, today: T });
  const app = createApp({ store, hashPassword: async p => 'h:' + p, verifyPassword: async (p, h) => h === 'h:' + p, signToken: u => 't' + u.id, verifyToken: t => /^t\d+$/.test(t) ? { id: Number(t.slice(1)) } : null, today: () => T });
  const call = (m, p, body, token) => app.handle(m, p, { body, token, query: Object.fromEntries(new URLSearchParams(p.split('?')[1] || '')) }).then(r => ({ ...r }));
  const login = async (email, password, portal) => (await call('POST', '/auth/login', { email, password, portal })).data.token;
  return { store, call, admin: await login('admin@duriomira.my', 'Admin1234', 'admin'), guest: await login('guest@duriomira.my', 'Guest1234') };
}

test('guests cannot reach admin routes; wrong passwords fail', async () => {
  const { call, guest } = await setup();
  assert.equal((await call('GET', '/admin/overview', null, guest)).status, 403);
  assert.equal((await call('GET', '/admin/overview')).status, 401);
  assert.equal((await call('POST', '/auth/login', { email: 'admin@duriomira.my', password: 'nope' })).status, 401);
  assert.equal((await call('POST', '/auth/login', { email: 'guest@duriomira.my', password: 'Guest1234', portal: 'admin' })).status, 403);
});

test('privacy cap blocks a unit once 3-4 families are booked', async () => {
  const { call, admin, store } = await setup();
  const unit = (await store.all('units')).find(u => u.name === 'Family Cabin'); // cap 3
  const ci = addDays(T, 60), co = addDays(T, 62);
  for (let i = 0; i < unit.family_cap; i++) {
    const r = await call('POST', '/admin/bookings', { unit_id: unit.id, check_in: ci, check_out: co, guests: 2, guest_name: 'F' + i, email: `f${i}@x.my` }, admin);
    assert.equal(r.status, 201, r.data.error);
  }
  const over = await call('POST', '/admin/bookings', { unit_id: unit.id, check_in: addDays(ci, 1), check_out: addDays(co, 1), guests: 2, guest_name: 'Late', email: 'l@x.my' }, admin);
  assert.equal(over.status, 409); assert.match(over.data.error, /privacy cap/);
});

test('same guest cannot double-book; guests over the unit limit are refused', async () => {
  const { call, guest, store } = await setup();
  const unit = (await store.all('units')).find(u => u.name === 'Standard Cabin');
  const body = { unit_id: unit.id, check_in: addDays(T, 40), check_out: addDays(T, 42), guests: 2 };
  assert.equal((await call('POST', '/bookings', body, guest)).status, 201);
  assert.equal((await call('POST', '/bookings', body, guest)).status, 409);
  assert.equal((await call('POST', '/bookings', { ...body, check_in: addDays(T, 50), check_out: addDays(T, 51), guests: 9 }, guest)).status, 409);
  assert.equal((await call('POST', '/bookings', { ...body, check_in: addDays(T, -3), check_out: addDays(T, -1) }, guest)).status, 400);
});

test('activity slots stop at their participant limit', async () => {
  const { call, guest, store } = await setup();
  const a = (await store.all('activities')).find(x => x.name === 'River Fishing');
  const date = addDays(T, 30);
  assert.equal((await call('POST', '/activity-bookings', { activity_id: a.id, date, slot: '16:00', participants: a.capacity_per_slot }, guest)).status, 201);
  const r = await call('POST', '/activity-bookings', { activity_id: a.id, date, slot: '16:00', participants: 1 }, guest);
  assert.equal(r.status, 409); assert.match(r.data.error, /full/);
});

test('confirmed bookings deduct inventory and cancellations return it', async () => {
  const { call, guest, store } = await setup();
  const atv = (await store.all('activities')).find(x => x.name === 'ATV Ride');
  const fuel = () => store.all('inventory_items').then(i => i.find(x => x.name === 'Petrol RON95').stock);
  const before = await fuel();
  const b = (await call('POST', '/activity-bookings', { activity_id: atv.id, date: addDays(T, 20), slot: '15:00', participants: 4 }, guest)).data;
  assert.equal(await fuel(), before - 6);
  assert.equal((await call('POST', `/my/activity-bookings/${b.id}/cancel`, {}, guest)).status, 200);
  assert.equal(await fuel(), before);
});

test('durian sales update stock and respect the daily quota', async () => {
  const { call, admin, store } = await setup();
  const v = (await store.all('durian_varieties'))[4];
  const date = addDays(T, 10);
  await call('POST', '/admin/durian/quota', { date, quota: 5 }, admin);
  assert.equal((await call('POST', '/admin/durian/sales', { variety_id: v.id, qty: 4, date }, admin)).status, 201);
  assert.equal((await store.get('durian_varieties', v.id)).stock, v.stock - 4);
  const r = await call('POST', '/admin/durian/sales', { variety_id: v.id, qty: 2, date }, admin);
  assert.equal(r.status, 409); assert.match(r.data.error, /quota/);
});

test('ATV auto-dispatch assigns vehicles and ending rides logs hours', async () => {
  const { call, admin, store } = await setup();
  const ab = (await store.all('activity_bookings')).find(b => b.date === T && b.status === 'confirmed' && b.slot === '09:00');
  const d = await call('POST', `/admin/activity-bookings/${ab.id}/dispatch`, {}, admin);
  assert.equal(d.status, 200); assert.equal(d.data.trips.length, ab.participants);
  const atvId = d.data.trips[0].atv_id;
  assert.equal((await store.get('atvs', atvId)).status, 'in_use');
  assert.equal((await call('POST', `/admin/atvs/${atvId}/end`, {}, admin)).status, 200);
  assert.notEqual((await store.get('atvs', atvId)).status, 'in_use');
});

test('validation rejects bad input', async () => {
  const { call, admin } = await setup();
  assert.equal((await call('POST', '/admin/units', { name: 'X', type: 'villa', price: 1, max_guests: 2, family_cap: 4, status: 'active' }, admin)).status, 400);
  assert.equal((await call('POST', '/admin/units', { name: 'X', type: 'cabin', price: 1, max_guests: 2, family_cap: 6, status: 'active' }, admin)).status, 400);
  assert.equal((await call('POST', '/auth/register', { name: 'A', email: 'bad', password: 'x' })).status, 400);
});

test('staff only see the screens of their role', async () => {
  const { call } = await setup();
  const hk = (await call('POST', '/auth/login', { email: 'salmah@duriomira.my', password: 'Staff1234', portal: 'staff' })).data.token;
  const sec = (await call('POST', '/auth/login', { email: 'hamdan@duriomira.my', password: 'Staff1234', portal: 'staff' })).data.token;
  assert.deepEqual((await call('GET', '/staff/me', null, hk)).data.screens, ['today', 'rooms']);
  assert.equal((await call('GET', '/staff/inventory', null, hk)).status, 403);
  assert.equal((await call('GET', '/staff/rooms', null, hk)).status, 200);
  assert.equal((await call('GET', '/staff/frontdesk', null, hk)).status, 403);
  assert.equal((await call('GET', '/staff/rooms', null, sec)).status, 403);
  assert.equal((await call('GET', '/admin/overview', null, hk)).status, 403);
  assert.equal((await call('POST', '/auth/login', { email: 'guest@duriomira.my', password: 'Guest1234', portal: 'staff' })).status, 403);
});

test('check-in assigns a room; check-out makes it dirty and creates a cleaning task', async () => {
  const { call, store } = await setup();
  const fd = (await call('POST', '/auth/login', { email: 'nadia@duriomira.my', password: 'Staff1234', portal: 'staff' })).data.token;
  const hk = (await call('POST', '/auth/login', { email: 'salmah@duriomira.my', password: 'Staff1234', portal: 'staff' })).data.token;
  const arr = (await call('GET', '/staff/frontdesk', null, fd)).data.arrivals[0];
  assert.ok(arr, 'an arrival today');
  const ci = await call('POST', `/staff/bookings/${arr.id}/checkin`, {}, fd);
  assert.equal(ci.data.status, 'checked_in'); assert.ok(ci.data.room);
  const co = await call('POST', `/staff/bookings/${arr.id}/checkout`, {}, fd);
  assert.equal(co.data.status, 'checked_out');
  const room = (await store.all('rooms')).find(r => r.code === ci.data.room);
  assert.equal(room.hk_status, 'dirty');
  assert.ok((await store.all('tasks')).some(t => t.area === `Room ${room.code}` && t.status === 'todo'));
  assert.equal((await call('POST', `/staff/rooms/${room.id}/status`, { hk_status: 'clean' }, hk)).status, 201);
  assert.ok(!(await store.all('tasks')).some(t => t.area === `Room ${room.code}` && t.status !== 'done'));
  assert.equal((await call('POST', `/staff/rooms/${room.id}/status`, { hk_status: 'inspected' }, hk)).status, 403);
});

test('only checked-in guests can call a buggy; drivers accept and finish trips', async () => {
  const { call, guest, store } = await setup();
  const r = await call('POST', '/buggy', { pickup: 'My unit', dropoff: 'Cafe', pax: 2 }, guest);
  assert.equal(r.status, 201, r.data.error);
  assert.equal((await call('POST', '/buggy', { pickup: 'Cafe', dropoff: 'Lobby', pax: 2 }, guest)).status, 409);
  const reg = (await call('POST', '/auth/register', { name: 'New Guest', email: 'new@x.my', password: 'abcd1234' })).data.token;
  assert.equal((await call('POST', '/buggy', { pickup: 'Cafe', dropoff: 'Lobby', pax: 2 }, reg)).status, 403);
  const drv = (await call('POST', '/auth/login', { email: 'hamdan@duriomira.my', password: 'Staff1234', portal: 'staff' })).data.token;
  assert.equal((await call('POST', `/staff/buggy/${r.data.id}/accept`, {}, drv)).data.status, 'assigned');
  assert.equal((await call('POST', `/staff/buggy/${r.data.id}/done`, {}, drv)).data.status, 'done');
  void store;
});

test('staff earn points for their work and appear on the leaderboard', async () => {
  const { call, store } = await setup();
  const hk = (await call('POST', '/auth/login', { email: 'salmah@duriomira.my', password: 'Staff1234', portal: 'staff' })).data.token;
  const before = (await call('GET', '/staff/pulse', null, hk)).data;
  const room = (await store.all('rooms')).find(r => r.hk_status === 'dirty');
  await call('POST', `/staff/rooms/${room.id}/status`, { hk_status: 'cleaning' }, hk);
  await call('POST', `/staff/rooms/${room.id}/status`, { hk_status: 'clean' }, hk);
  const after = (await call('GET', '/staff/pulse', null, hk)).data;
  assert.equal(after.points, before.points + 16); // activity log still records effort internally
  assert.ok(after.board.some(b => b.name === 'Salmah Ismail' && b.points === after.points));
  assert.match(after.feed[0].label, /Cleaned room/);
  assert.ok(after.badges.find(b => b.id === 'speed').earned);
});

test('money is owner-only, and owner login is separate', async () => {
  const { call, admin } = await setup();
  assert.equal((await call('GET', '/owner/summary', null, admin)).status, 403);
  assert.equal((await call('GET', '/owner/finance', null, admin)).status, 403);
  assert.equal((await call('GET', '/admin/overview', null, admin)).data.totals.revenue_month, undefined);
  assert.equal((await call('GET', '/admin/reports?period=monthly', null, admin)).data.revenue, undefined);
  assert.equal((await call('POST', '/auth/login', { email: 'admin@duriomira.my', password: 'Admin1234', portal: 'owner' })).status, 403);
  assert.equal((await call('POST', '/auth/login', { email: 'owner@duriomira.my', password: 'wrong', portal: 'owner' })).status, 401);
  const owner = (await call('POST', '/auth/login', { email: 'owner@duriomira.my', password: 'Owner1234', portal: 'owner' })).data.token;
  const s = await call('GET', '/owner/summary', null, owner);
  assert.equal(s.status, 200); assert.equal(s.data.months.length, 6); assert.ok(s.data.year.income > 0);
});

test('only the supervisor can open stock; supervisors assign timed tasks', async () => {
  const { call, store } = await setup();
  const hk = (await call('POST', '/auth/login', { email: 'salmah@duriomira.my', password: 'Staff1234', portal: 'staff' })).data.token;
  const sup = (await call('POST', '/auth/login', { email: 'farid@duriomira.my', password: 'Staff1234', portal: 'staff' })).data.token;
  const inv = (await call('GET', '/staff/inventory', null, sup)).data;
  const towels = inv.items.find(i => i.name === 'Bath towels');
  assert.equal((await call('POST', `/staff/inventory/${towels.id}/move`, { type: 'out', qty: 3, reason: 'Room GC1' }, hk)).status, 403);
  assert.equal((await call('POST', `/staff/inventory/${towels.id}/move`, { type: 'out', qty: 3, reason: 'Room GC1' }, sup)).data.stock, towels.stock - 3);
  assert.equal((await call('POST', `/staff/inventory/${towels.id}/move`, { type: 'out', qty: 9999, reason: 'x' }, sup)).status, 409);
  assert.equal((await call('POST', `/staff/inventory/${towels.id}/move`, { type: 'adjust', qty: 1, reason: 'x' }, sup)).status, 400);
  const salmah = (await store.all('staff')).find(s => s.name === 'Salmah Ismail');
  assert.equal((await call('POST', '/staff/tasks', { title: 'Fold towels', staff_id: salmah.id, due: '2030-01-01', due_time: '15:30' }, hk)).status, 403);
  assert.equal((await call('POST', '/staff/tasks', { title: 'Fold towels', staff_id: salmah.id, due: '2030-01-01', due_time: '25:00' }, sup)).status, 400);
  const t = await call('POST', '/staff/tasks', { title: 'Fold towels', staff_id: salmah.id, due: '2030-01-01', due_time: '15:30' }, sup);
  assert.equal(t.status, 201); assert.equal(t.data.due_time, '15:30');
});
