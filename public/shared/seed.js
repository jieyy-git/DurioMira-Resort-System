// Sample DurioMira data for demonstration. Bookings and sales are created
// through the real API rules, so stock, quotas and capacity stay consistent.
import { createApp, addDays } from './core.js';

export const DEMO_ACCOUNTS = [
  { name: 'Resort Admin', email: 'admin@gmail.my', password: 'Admin1234', role: 'admin', phone: '60193214239' },
  { name: 'Aina Rahman', email: 'guest@gmail.my', password: 'Guest1234', role: 'guest', phone: '0123456789' },
  { name: "Dato' Haji Razali", email: 'owner@gmail.my', password: 'Owner1234', role: 'owner', phone: null },
];
// 10 staff, each with a staff-app login (password Staff1234), all @gmail.my: farid (Supervisor); nadia, kevin (Front Desk); salmah, mary, aziz (Housekeeping); ravi, faizal (Maintenance / ATV); hamdan, ahseng (Security / Buggy)

export async function seedDatabase(store, { hash, today }) {
  const T = today;
  const d = n => addDays(T, n);
  const ins = (t, rows) => Promise.all(rows.map(r => store.insert(t, r)));
  const users = [];
  for (const a of DEMO_ACCOUNTS) users.push(await store.insert('users', { name: a.name, email: a.email, role: a.role, phone: a.phone, password_hash: await hash(a.password), created_at: new Date().toISOString() }));
  const extraGuests = [['Hafiz Kamal', 'hafiz@example.com'], ['Mei Ling Tan', 'meiling@example.com'], ['Siti Nurhaliza Ali', 'siti.ali@example.com'], ['Rajesh Kumar', 'rajesh@example.com'], ['Farah Idris', 'farah@example.com'], ['Daniel Wong', 'daniel@example.com'], ['Nurul Huda', 'nurul@example.com'], ['Amir Hamzah', 'amir@example.com']];

  await store.insert('settings', { family_cap_default: 4, durian_season_start: d(-20), durian_season_end: d(45), durian_daily_quota: 40, free_durians_per_stay: 3, atv_service_hours: 50 });

  const units = [];
  for (const u of [
    { name: 'Glamping Couple', type: 'glamping', description: 'Cozy glamping tent with a comfortable double bed, air-conditioning and forest views. Shared outdoor bathrooms.', price: 260, max_guests: 3, family_cap: 4, image: 'glamping-couple', amenities: 'Double bed, Air-cond, Fan, Shared bathroom' },
    { name: 'Glamping Family', type: 'glamping', description: 'Spacious family tent with two queen beds, a cozy living area and shared outdoor bathroom and toilet.', price: 380, max_guests: 5, family_cap: 3, image: 'cabin-slope', amenities: '2 Queen beds, Air-cond, Living area, Shared bathroom' },
    { name: 'Standard Cabin', type: 'cabin', description: 'Cozy cabin with a comfortable bed, private bathroom and a peaceful garden outlook.', price: 300, max_guests: 3, family_cap: 4, image: 'standard-cabin', amenities: 'Queen bed, Private bathroom, Mini fridge, Kettle' },
    { name: 'Family Cabin', type: 'cabin', description: 'Spacious family cabin with comfortable beds, private bathroom, living space and a balcony over the gardens.', price: 450, max_guests: 5, family_cap: 3, image: 'cabin-exterior', amenities: 'Balcony, Private bathroom, Living space, Smart TV' },
    { name: 'Honeymoon Cabin', type: 'cabin', description: 'A romantic cabin for couples with a charming interior, private porch and quiet corner of the orchard.', price: 350, max_guests: 2, family_cap: 3, image: 'porch', amenities: 'King bed, Private porch, Rain shower, Smart lock' },
  ]) units.push(await store.insert('units', { ...u, status: 'active' }));

  const PREFIX = { 'Glamping Couple': 'GC', 'Glamping Family': 'GF', 'Standard Cabin': 'SC', 'Family Cabin': 'FC', 'Honeymoon Cabin': 'HC' };
  for (const u of units) for (let i = 1; i <= u.family_cap; i++) await store.insert('rooms', { unit_id: u.id, code: `${PREFIX[u.name]}${i}`, hk_status: 'inspected', note: null, updated_by: 'system', updated_at: new Date().toISOString() });

  const acts = [];
  for (const a of [
    { name: 'ATV Ride', category: 'ATV', description: 'Ride our fleet of 12 ATVs along orchard and hillside trails with a guide. Helmets and briefing included.', duration_min: 60, price: 80, capacity_per_slot: 12, slots: '09:00,11:00,15:00,17:00', sound: 'atv', image: 'atv' },
    { name: 'Durian Orchard Tour', category: 'Durian', description: 'Walk the orchard with our planter, learn Musang King from D24, and taste one fresh durian each.', duration_min: 90, price: 45, capacity_per_slot: 15, slots: '08:30,16:00', sound: 'birds', image: 'orchard-view' },
    { name: 'Swimming Pool', category: 'Water', description: 'Two pools beside the open-air pavilion, perfect for families after a hot afternoon.', duration_min: 120, price: 15, capacity_per_slot: 25, slots: '10:00,14:00,16:30', sound: 'water', image: 'pool' },
    { name: 'River Fishing', category: 'Water', description: 'Fish the pond and river with rods and bait provided. Catch and release.', duration_min: 120, price: 30, capacity_per_slot: 10, slots: '08:00,16:00', sound: 'water', image: 'fishing-pond' },
    { name: 'Nature Walk to the Cascade', category: 'Nature', description: 'An easy guided walk through the gardens to the stone cascade and lake bridge.', duration_min: 60, price: 20, capacity_per_slot: 15, slots: '07:30,17:30', sound: 'birds', image: 'cascade' },
    { name: 'River Dip', category: 'Water', description: 'Cool off in the shallow forest stream that runs through the resort.', duration_min: 90, price: 10, capacity_per_slot: 20, slots: '10:00,15:00', sound: 'water', image: 'river' },
    { name: 'Outdoor Camping Night', category: 'Camping', description: 'Pitch up on the lawn with a campfire, firewood and marshmallows supplied, under the hill sky.', duration_min: 720, price: 60, capacity_per_slot: 20, slots: '18:00', sound: 'birds', image: 'garden-path' },
    { name: 'Karaoke at the Clubhouse', category: 'Leisure', description: 'Private karaoke session at the clubhouse for your family or group.', duration_min: 60, price: 50, capacity_per_slot: 15, slots: '20:00,21:30', sound: 'chime', image: 'cafe' },
    { name: 'Wayang Pacak Movie Night', category: 'Leisure', description: 'Open-air movie on the lawn with a big screen, beanbags and popcorn.', duration_min: 150, price: 15, capacity_per_slot: 40, slots: '20:30', sound: 'chime', image: 'flowers' },
  ]) acts.push(await store.insert('activities', { ...a, active: 1 }));

  for (let i = 1; i <= 12; i++) await store.insert('atvs', { code: `ATV-${String(i).padStart(2, '0')}`, model: i <= 8 ? 'Linhai 300' : 'CFMoto CForce 400', status: i === 12 ? 'maintenance' : 'available', hours: 20 + i * 3.5, service_hours: i === 12 ? 0 : 10 + i * 3, notes: i === 12 ? 'Rear brake pads worn' : null });

  const sup = await ins('suppliers', [
    { name: 'Hulu Langat Fresh Mart', contact: 'Encik Zul', phone: '03-9021 1100', email: 'orders@hlfresh.example', supplies: 'Food, beverages' },
    { name: 'Kajang CleanPro', contact: 'Ms. Priya', phone: '03-8736 2210', email: 'sales@cleanpro.example', supplies: 'Cleaning supplies' },
    { name: 'Batu 14 Hardware', contact: 'Mr. Lim', phone: '03-9021 4455', email: 'lim@b14hw.example', supplies: 'Maintenance materials' },
    { name: 'Petron Batu 9', contact: 'Station manager', phone: '03-9076 3300', email: 'b9@petron.example', supplies: 'Fuel' },
    { name: 'Outdoor Gear MY', contact: 'Aiman', phone: '012-338 7788', email: 'hello@outdoorgear.example', supplies: 'Activity equipment' },
  ]);
  const S = n => sup[n].id;
  const items = await ins('inventory_items', [
    { name: 'Rice (10 kg bag)', category: 'Food', unit: 'bags', stock: 14, min_stock: 5, supplier_id: S(0), cost: 38 },
    { name: 'Breakfast set ingredients', category: 'Food', unit: 'sets', stock: 60, min_stock: 25, supplier_id: S(0), cost: 12 },
    { name: 'Popcorn kernels', category: 'Food', unit: 'kg', stock: 6, min_stock: 4, supplier_id: S(0), cost: 9 },
    { name: 'Marshmallow pack', category: 'Food', unit: 'packs', stock: 30, min_stock: 15, supplier_id: S(0), cost: 4.5 },
    { name: 'Bottled water 500ml', category: 'Beverages', unit: 'bottles', stock: 240, min_stock: 80, supplier_id: S(0), cost: 0.8 },
    { name: 'Teh tarik 3-in-1 sachets', category: 'Beverages', unit: 'sachets', stock: 150, min_stock: 60, supplier_id: S(0), cost: 0.6 },
    { name: 'Floor cleaner 5L', category: 'Cleaning', unit: 'bottles', stock: 4, min_stock: 4, supplier_id: S(1), cost: 22 },
    { name: 'Toilet paper rolls', category: 'Cleaning', unit: 'rolls', stock: 96, min_stock: 40, supplier_id: S(1), cost: 1.2 },
    { name: 'Garbage bags (roll)', category: 'Cleaning', unit: 'rolls', stock: 18, min_stock: 6, supplier_id: S(1), cost: 6 },
    { name: 'Welcome amenity kit', category: 'Guest amenities', unit: 'kits', stock: 70, min_stock: 25, supplier_id: S(1), cost: 7.5 },
    { name: 'Bath towels', category: 'Guest amenities', unit: 'pcs', stock: 90, min_stock: 40, supplier_id: S(1), cost: 18 },
    { name: 'LED bulbs', category: 'Maintenance', unit: 'pcs', stock: 12, min_stock: 6, supplier_id: S(2), cost: 8 },
    { name: 'Pool chlorine tablets', category: 'Maintenance', unit: 'kg', stock: 3, min_stock: 5, supplier_id: S(2), cost: 25 },
    { name: 'Air-cond filters', category: 'Maintenance', unit: 'pcs', stock: 10, min_stock: 4, supplier_id: S(2), cost: 15 },
    { name: 'Petrol RON95', category: 'Fuel', unit: 'litres', stock: 160, min_stock: 50, supplier_id: S(3), cost: 2.05 },
    { name: 'Fishing bait pack', category: 'Activity equipment', unit: 'packs', stock: 40, min_stock: 15, supplier_id: S(4), cost: 3 },
    { name: 'Firewood bundle', category: 'Activity equipment', unit: 'bundles', stock: 12, min_stock: 6, supplier_id: S(4), cost: 10 },
    { name: 'ATV helmets', category: 'Activity equipment', unit: 'pcs', stock: 16, min_stock: 12, supplier_id: S(4), cost: 120 },
    { name: 'Life jackets', category: 'Activity equipment', unit: 'pcs', stock: 20, min_stock: 10, supplier_id: S(4), cost: 65 },
    { name: 'Fishing rods', category: 'Activity equipment', unit: 'pcs', stock: 14, min_stock: 8, supplier_id: S(4), cost: 45 },
  ]);
  const I = name => items.find(i => i.name === name).id, A = name => acts.find(a => a.name === name).id;
  await ins('usage_rules', [
    { trigger: 'activity', ref_id: A('ATV Ride'), item_id: I('Petrol RON95'), qty: 1.5, per: 'participant' },
    { trigger: 'activity', ref_id: A('River Fishing'), item_id: I('Fishing bait pack'), qty: 1, per: 'participant' },
    { trigger: 'activity', ref_id: A('Outdoor Camping Night'), item_id: I('Firewood bundle'), qty: 1, per: 'booking' },
    { trigger: 'activity', ref_id: A('Outdoor Camping Night'), item_id: I('Marshmallow pack'), qty: 1, per: 'participant' },
    { trigger: 'activity', ref_id: A('Wayang Pacak Movie Night'), item_id: I('Popcorn kernels'), qty: 0.1, per: 'participant' },
    { trigger: 'stay', ref_id: null, item_id: I('Welcome amenity kit'), qty: 1, per: 'booking' },
    { trigger: 'stay', ref_id: null, item_id: I('Bottled water 500ml'), qty: 2, per: 'night' },
    { trigger: 'stay', ref_id: null, item_id: I('Breakfast set ingredients'), qty: 1, per: 'night' },
  ]);

  await ins('durian_varieties', [
    { name: 'Musang King (D197)', grade: 'Premium', stock: 120, price: 55, notes: 'Bittersweet, golden flesh' },
    { name: 'Black Thorn (D200)', grade: 'Premium', stock: 45, price: 70, notes: 'Creamy, orange-red flesh' },
    { name: 'D101', grade: 'Mid', stock: 90, price: 30, notes: 'Sweet and buttery' },
    { name: 'D24 Sultan', grade: 'Mid', stock: 80, price: 28, notes: 'Classic, slightly bitter' },
    { name: 'Durian Kampung', grade: 'Local', stock: 150, price: 15, notes: 'Orchard village durian' },
  ]);

  const staff = await ins('staff', [
    { name: 'Farid Hassan', role: 'Supervisor', phone: '012-111 2233', email: 'farid@gmail.my', shift: 'Day 08:00-17:00', status: 'active' },
    { name: 'Nadia Yusof', role: 'Front Desk', phone: '012-222 3344', email: 'nadia@gmail.my', shift: 'Day 08:00-17:00', status: 'active' },
    { name: 'Kevin Lee', role: 'Front Desk', phone: '012-333 4455', email: 'kevin@gmail.my', shift: 'Evening 14:00-23:00', status: 'active' },
    { name: 'Salmah Ismail', role: 'Housekeeping', phone: '013-444 5566', email: 'salmah@gmail.my', shift: 'Day 08:00-17:00', status: 'active' },
    { name: 'Mary Joseph', role: 'Housekeeping', phone: '013-555 6677', email: 'mary@gmail.my', shift: 'Day 08:00-17:00', status: 'active' },
    { name: 'Aziz Hamid', role: 'Housekeeping', phone: '013-666 7788', email: 'aziz@gmail.my', shift: 'Day 08:00-17:00', status: 'on_leave' },
    { name: 'Ravi Shankar', role: 'Maintenance / ATV', phone: '014-777 8899', email: 'ravi@gmail.my', shift: 'Day 08:00-17:00', status: 'active' },
    { name: 'Faizal Omar', role: 'Maintenance / ATV', phone: '014-888 9900', email: 'faizal@gmail.my', shift: 'Day 08:00-17:00', status: 'active' },
    { name: 'Hamdan Said', role: 'Security / Buggy', phone: '016-999 0011', email: 'hamdan@gmail.my', shift: 'Night 19:00-07:00', status: 'active' },
    { name: 'Ah Seng Tan', role: 'Security / Buggy', phone: '016-000 1122', email: 'ahseng@gmail.my', shift: 'Day 07:00-19:00', status: 'active' },
  ]);
  const st = i => staff[i].id;
  const staffPw = await hash('Staff1234');
  for (const i of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]) users.push(await store.insert('users', { name: staff[i].name, email: staff[i].email, role: 'staff', staff_id: staff[i].id, phone: staff[i].phone, password_hash: staffPw, created_at: new Date().toISOString() }));
  await ins('tasks', [
    { staff_id: st(3), title: 'Prepare Family Cabin for arrival', area: 'Housekeeping', due: d(0), due_time: '14:00', priority: 'high', status: 'in_progress' },
    { staff_id: st(4), title: 'Deep clean shared glamping bathrooms', area: 'Housekeeping', due: d(0), due_time: '11:30', priority: 'normal', status: 'todo' },
    { staff_id: st(6), title: 'Replace ATV-12 rear brake pads', area: 'ATV fleet', due: d(1), due_time: '09:00', priority: 'high', status: 'todo' },
    { staff_id: st(7), title: 'Pool chlorine check and top-up', area: 'Pool', due: d(0), due_time: '08:30', priority: 'normal', status: 'todo' },
    { staff_id: st(1), title: 'Confirm Family Day quote (50 pax)', area: 'Front desk', due: d(0), due_time: '16:00', priority: 'normal', status: 'todo' },
    { staff_id: st(8), title: 'Night patrol and gate log', area: 'Security', due: d(0), due_time: '22:00', priority: 'normal', status: 'todo' },
    { staff_id: st(0), title: 'Weekly durian harvest count', area: 'Orchard', due: d(0), due_time: '17:00', priority: 'normal', status: 'todo' },
    { staff_id: st(9), title: 'Buggy battery charging schedule', area: 'Buggy', due: d(-1), priority: 'low', status: 'done' },
  ]);
  for (let k = -3; k <= -1; k++) for (const [i, s] of staff.entries()) {
    if (s.status === 'on_leave') { await store.insert('attendance', { staff_id: s.id, date: d(k), time_in: null, time_out: null, status: 'leave' }); continue; }
    const late = (i + k) % 5 === 0;
    await store.insert('attendance', { staff_id: s.id, date: d(k), time_in: late ? '08:24' : '07:52', time_out: '17:05', status: late ? 'late' : 'present' });
  }

  for (let m = 0; m < 6; m++) {
    const base = addDays(T, -m * 30);
    await ins('expenses', [
      { date: base, category: 'Utilities', description: 'TNB electricity and water', amount: 1450 + m * 40 },
      { date: addDays(base, -6), category: 'Supplies', description: 'Food, amenities and cleaning restock', amount: 1900 - m * 80 },
      { date: addDays(base, -10), category: 'Maintenance', description: 'ATV servicing and repairs', amount: 450 + (m % 3) * 200 },
      { date: addDays(base, -14), category: 'Marketing', description: 'Exely channel fees and social ads', amount: 600 },
    ]);
  }

  // Bookings created through the real rules
  const admin = users[0], guest = users[1];
  const app = createApp({ store, hashPassword: hash, verifyPassword: async () => false, signToken: () => 'seed', verifyToken: async () => ({ id: admin.id }), today: () => T });
  const call = async (m, p, body) => { const r = await app.handle(m, p, { body, token: 'seed' }); if (r.status >= 400) throw new Error(`${p}: ${r.data.error}`); return r.data; };
  const G = i => extraGuests[i % extraGuests.length];
  const stays = [
    [-120, 2, 3, 0, 4], [-95, 3, 1, 1, 2], [-70, 2, 0, 2, 2], [-50, 1, 2, 3, 3], [-38, 2, 4, 4, 2], [-25, 2, 1, 5, 4], [-12, 3, 3, 6, 4], [-6, 2, 0, 7, 2],
    [-2, 4, 3, 0, 5], [-1, 3, 2, 1, 3], [0, 2, 4, 2, 2], [0, 3, 1, 3, 4], [1, 2, 0, 4, 2], [2, 2, 3, 5, 5], [4, 3, 2, 6, 3], [6, 2, 1, 7, 4], [9, 2, 4, 0, 2], [14, 3, 3, 1, 4],
  ];
  for (const [off, n, ui, gi, g] of stays) {
    const [name, email] = G(gi);
    const b = await call('POST', '/admin/bookings', { unit_id: units[ui].id, check_in: d(off), check_out: d(off + n), guests: g, guest_name: name, email, phone: '01' + (2000000 + gi * 7919) });
    const status = off + n <= 0 ? 'checked_out' : off <= 0 ? 'checked_in' : null;
    if (status === 'checked_out') { await call('PUT', `/admin/bookings/${b.id}`, { status: 'checked_in' }); await call('PUT', `/admin/bookings/${b.id}`, { status: 'checked_out' }); }
    else if (status) await call('PUT', `/admin/bookings/${b.id}`, { status });
  }
  await call('POST', '/admin/inventory/' + I('Petrol RON95') + '/move', { type: 'in', qty: 150, reason: 'Fuel deliveries (sample history)' });
  await call('POST', '/admin/inventory/' + I('Welcome amenity kit') + '/move', { type: 'in', qty: 60, reason: 'Restock from Kajang CleanPro' });
  await call('POST', '/admin/inventory/' + I('Bottled water 500ml') + '/move', { type: 'in', qty: 240, reason: 'Restock from Hulu Langat Fresh Mart' });
  await call('POST', '/admin/inventory/' + I('Breakfast set ingredients') + '/move', { type: 'in', qty: 120, reason: 'Restock from Hulu Langat Fresh Mart' });
  await call('POST', '/admin/inventory/' + I('Fishing bait pack') + '/move', { type: 'in', qty: 30, reason: 'Restock' });
  await call('POST', '/admin/inventory/' + I('Marshmallow pack') + '/move', { type: 'in', qty: 40, reason: 'Restock' });
  await call('POST', '/admin/inventory/' + I('Firewood bundle') + '/move', { type: 'in', qty: 12, reason: 'Restock' });
  const off_ = acts.filter(a => a.category !== 'Durian');
  for (let off = -170, k = 0; off < -3; off += 3, k++) {
    const [name, email] = G(k + 3); const u = units[k % 5];
    const b = await call('POST', '/admin/bookings', { unit_id: u.id, check_in: d(off), check_out: d(off + 2 + (k % 2)), guests: Math.min(u.max_guests, 2 + (k % 3)), guest_name: name, email });
    await call('PUT', `/admin/bookings/${b.id}`, { status: k % 11 === 5 ? 'cancelled' : 'checked_in' });
    if (k % 11 !== 5) await call('PUT', `/admin/bookings/${b.id}`, { status: 'checked_out' });
    const ab = await call('POST', '/admin/activity-bookings', { activity_id: off_[k % off_.length].id, date: d(off + 1), slot: off_[k % off_.length].slots.split(',')[0], participants: 2 + (k % 4), guest_name: name, email });
    await call('PUT', `/admin/activity-bookings/${ab.id}`, { status: 'completed' });
  }
  const ains = await call('POST', '/admin/bookings', { unit_id: units[0].id, check_in: d(-1), check_out: d(2), guests: 2, guest_name: guest.name, email: guest.email, user_id: guest.id });
  await call('PUT', `/admin/bookings/${ains.id}`, { status: 'checked_in' });
  await call('POST', '/admin/bookings', { unit_id: units[2].id, check_in: d(0), check_out: d(2), guests: 3, guest_name: 'Daniel Wong', email: 'daniel@example.com', phone: '0167781234', requests: 'Arriving around 3pm' });
  await call('POST', '/admin/bookings', { unit_id: units[3].id, check_in: d(0), check_out: d(1), guests: 5, guest_name: 'Farah Idris', email: 'farah@example.com', phone: '0198812345' });
  const gb = await call('POST', '/admin/bookings', { unit_id: units[4].id, check_in: d(7), check_out: d(9), guests: 2, guest_name: guest.name, email: guest.email, user_id: guest.id });
  void gb;

  const acts2 = [
    [-100, 'ATV Ride', '15:00', 4, 0], [-80, 'River Fishing', '08:00', 3, 1], [-60, 'Swimming Pool', '10:00', 5, 2], [-45, 'ATV Ride', '11:00', 6, 3], [-30, 'Karaoke at the Clubhouse', '20:00', 8, 4],
    [-20, 'Durian Orchard Tour', '08:30', 4, 5], [-11, 'Outdoor Camping Night', '18:00', 5, 6], [-5, 'ATV Ride', '17:00', 3, 7], [-3, 'Nature Walk to the Cascade', '07:30', 4, 0], [-1, 'Durian Orchard Tour', '16:00', 6, 1],
    [0, 'ATV Ride', '09:00', 4, 2], [0, 'ATV Ride', '15:00', 6, 3], [0, 'Swimming Pool', '14:00', 7, 4], [0, 'Durian Orchard Tour', '16:00', 5, 5], [0, 'Wayang Pacak Movie Night', '20:30', 12, 6],
    [1, 'River Fishing', '08:00', 4, 7], [1, 'ATV Ride', '11:00', 8, 0], [2, 'Durian Orchard Tour', '08:30', 10, 1], [2, 'Outdoor Camping Night', '18:00', 6, 2], [3, 'River Dip', '10:00', 5, 3], [5, 'ATV Ride', '09:00', 10, 4],
  ];
  for (const [off, name, slot, p, gi] of acts2) {
    const [gname, email] = G(gi);
    const b = await call('POST', '/admin/activity-bookings', { activity_id: A(name), date: d(off), slot, participants: p, guest_name: gname, email });
    if (off < 0) await call('PUT', `/admin/activity-bookings/${b.id}`, { status: 'completed' });
  }
  await call('POST', '/admin/activity-bookings', { activity_id: A('Swimming Pool'), date: d(8), slot: '10:00', participants: 2, guest_name: guest.name, email: guest.email, user_id: guest.id });

  const vars = await store.all('durian_varieties');
  for (const [off, vi, q, c] of [[-15, 0, 6, 'Walk-in buyer'], [-9, 1, 3, 'Hafiz Kamal'], [-4, 2, 10, 'Family Day group'], [-1, 0, 8, 'Walk-in buyer'], [0, 3, 6, 'Walk-in buyer'], [0, 0, 4, 'Mei Ling Tan']])
    await call('POST', '/admin/durian/sales', { variety_id: vars[vi].id, date: d(off), qty: q, type: 'sale', customer: c });

  await call('POST', '/admin/inventory/' + I('Petrol RON95') + '/move', { type: 'in', qty: 60, reason: 'Weekly fuel delivery', ref: 'PO-2291' });
  await call('POST', '/admin/inventory/' + I('Bath towels') + '/move', { type: 'out', qty: 4, reason: 'Damaged, written off' });

  // Backdate history so reports reflect when things happened
  const bk = await store.all('bookings'), ab = await store.all('activity_bookings');
  const when = {}; for (const b of bk) when[b.ref] = b.check_in; for (const b of ab) when[b.ref] = b.date;
  const stamp = (day, h) => `${day < T ? day : T}T${h}:00:00.000Z`;
  for (const b of bk) await store.update('bookings', b.id, { created_at: stamp(addDays(b.check_in, -10), '03') });
  for (const b of ab) await store.update('activity_bookings', b.id, { created_at: stamp(addDays(b.date, -2), '04') });
  for (const x of await store.all('durian_sales')) await store.update('durian_sales', x.id, { created_at: stamp(x.date, '05') });
  let k = 0;
  for (const t of await store.all('inventory_tx')) await store.update('inventory_tx', t.id, { created_at: stamp(when[t.ref] || addDays(T, -(k++ % 20) - 1), '02') });
  // Housekeeping: occupied rooms stay as they are, a few rooms waiting to be cleaned, the rest ready
  for (const t of (await store.all('tasks')).filter(t => /^Room /.test(t.area || ''))) await store.remove('tasks', t.id);
  const inRoom = new Set((await store.all('bookings')).filter(b => b.status === 'checked_in' && b.room_id).map(b => String(b.room_id)));
  for (const r of (await store.all('rooms')).filter(r => inRoom.has(String(r.id)))) await store.update('rooms', r.id, { hk_status: 'clean' });
  const free = (await store.all('rooms')).filter(r => !inRoom.has(String(r.id)));
  for (const [i, r] of free.entries()) {
    const hk_status = i === 0 || i === 3 ? 'dirty' : i === 5 ? 'cleaning' : i % 4 === 1 ? 'clean' : 'inspected';
    await store.update('rooms', r.id, { hk_status, updated_by: hk_status === 'dirty' ? 'Front desk check-out' : 'Salmah Ismail', updated_at: new Date().toISOString() });
    if (['dirty', 'cleaning'].includes(hk_status)) await store.insert('tasks', { staff_id: i === 3 ? st(4) : st(3), title: `Clean room ${r.code} after check-out`, area: `Room ${r.code}`, due: T, due_time: i === 3 ? '13:00' : '12:00', priority: 'high', status: hk_status === 'cleaning' ? 'in_progress' : 'todo' });
  }
  const inhouse = (await store.all('bookings')).filter(b => b.status === 'checked_in');
  const rm = id => free.concat([]).find(r => String(r.id) === String(id)) || null;
  if (inhouse[0]) await store.insert('buggy_requests', { user_id: null, booking_id: inhouse[0].id, guest_name: inhouse[0].guest_name, pickup: 'Swimming pool', dropoff: 'Cafe', pax: 3, notes: null, status: 'requested', staff_id: null, created_at: new Date().toISOString(), done_at: null });
  if (inhouse[1]) await store.insert('buggy_requests', { user_id: null, booking_id: inhouse[1].id, guest_name: inhouse[1].guest_name, pickup: 'Main gate / car park', dropoff: 'Lobby', pax: 4, notes: 'Two large bags', status: 'done', staff_id: st(8), created_at: new Date(Date.now() - 3 * 3600e3).toISOString(), done_at: new Date(Date.now() - 2.8 * 3600e3).toISOString() });
  void rm;
  // Today's shift so far: attendance and points for the staff leaderboard
  const midnight = new Date(); midnight.setHours(0, 1, 0, 0);
  const ago = m => new Date(Math.max(midnight.getTime(), Date.now() - m * 60000)).toISOString();
  for (const [i, tin] of [[0, '07:48'], [3, '07:55'], [6, '07:58'], [9, '06:58'], [4, '08:05']]) await store.insert('attendance', { staff_id: st(i), date: T, time_in: tin, time_out: null, status: tin > '08:15' ? 'late' : 'present' });
  const rooms2 = await store.all('rooms');
  const done1 = rooms2.find(r => r.hk_status === 'inspected'), done2 = rooms2.filter(r => r.hk_status === 'clean')[0];
  for (const [i, kind, label, pts, m] of [
    [9, 'clock', 'Clocked in on time (06:58)', 5, 150], [0, 'clock', 'Clocked in on time (07:48)', 5, 140], [3, 'clock', 'Clocked in on time (07:55)', 5, 135], [6, 'clock', 'Clocked in on time (07:58)', 5, 132], [4, 'clock', 'Clocked in at 08:05', 5, 125],
    [3, 'room', `Cleaned room ${done1?.code || 'SC2'} in 24 min`, 15, 95], [6, 'service', 'Serviced ATV-07', 6, 90], [3, 'task', 'Finished: Restock glamping toiletries', 10, 80],
    [4, 'room', `Cleaned room ${done2?.code || 'GC3'} in 41 min`, 10, 70], [0, 'inspect', `Inspected room ${done1?.code || 'SC2'}`, 5, 60], [8, 'buggy', 'Drove guests: Main gate / car park → Lobby (9 min)', 12, 175],
    [6, 'atv', 'Sent 4 ATVs out for Siti Nurhaliza Ali', 6, 40], [9, 'task', 'Finished: Buggy battery check', 5, 30], [3, 'room_start', 'Started cleaning room SC1', 1, 20],
  ]) await store.insert('staff_activity', { staff_id: st(i), kind, label, points: pts, created_at: ago(m) });
  const sc1 = rooms2.find(r => r.hk_status === 'cleaning'); if (sc1) await store.update('rooms', sc1.id, { updated_at: ago(20), updated_by: 'Salmah Ismail' });

  for (const n of await store.all('notifications')) await store.remove('notifications', n.id);
  const now = new Date().toISOString();
  await ins('notifications', [
    { type: 'low_stock', level: 'warning', title: 'Low stock: Pool chlorine tablets', message: '3 kg left (minimum 5). Reorder from Batu 14 Hardware.', read: 0, key: null, created_at: now },
    { type: 'low_stock', level: 'warning', title: 'Low stock: Floor cleaner 5L', message: '4 bottles left (minimum 4).', read: 0, key: null, created_at: now },
    { type: 'maintenance', level: 'warning', title: 'ATV-12 in maintenance', message: 'Rear brake pads worn. Task assigned to Ravi.', read: 0, key: null, created_at: now },
    { type: 'booking', level: 'success', title: 'Booking synced', message: 'Sample data loaded for demonstration.', read: 1, key: null, created_at: now },
  ]);
}
