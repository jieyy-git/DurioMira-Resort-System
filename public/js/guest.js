// Guest website: home, stays, activities, durian season, gallery, info, account.
import { html, useState, useEffect, useMemo, IMG, RM, todayStr, addDays, fmtDate, Modal, Field, Pill, toast, ask, useApi, Lightbox, Logo, label } from './ui.js';
import { api } from './api.js';
import { playEffect } from './sound.js';

const GALLERY = [
  ['waterfall', 'Stone cascade above the lake'], ['cabins', 'Cabin walk'], ['pool', 'Pool pavilion'], ['orchard-view', 'Orchard and hills from the deck'],
  ['cascade', 'Terraced waterfall'], ['cafe', 'Open-air cafe'], ['garden-path', 'Flower-lined path'], ['river', 'Forest stream'],
  ['fishing-pond', 'Fishing lake'], ['cabin-slope', 'Hillside units'], ['flowers', 'Gardens'], ['porch', 'Cabin porch'], ['atv', 'ATV fleet'],
];

export function GuestNav({ route, user, onLogin, onLogout, go }) {
  const [solid, setSolid] = useState(false); const [open, setOpen] = useState(false);
  useEffect(() => { const f = () => setSolid(scrollY > 60 || route !== 'home'); f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f); }, [route]);
  const links = [['home', 'Home'], ['stay', 'Stay'], ['activities', 'Activities'], ['durian', 'Durian season'], ['gallery', 'Gallery'], ['info', 'Contact & FAQ']];
  return html`<header class=${'nav' + (solid ? ' solid' : '')}>
    <button class="burger" aria-label="Menu" aria-expanded=${open} onClick=${() => setOpen(o => !o)}><svg width="24" height="24" viewBox="0 0 24 24"><path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" stroke-width="2"/></svg></button>
    <a class="logo" href="#home"><${Logo} /> DurioMira</a>
    <nav class=${open ? 'open' : ''} onClick=${() => setOpen(false)}>${links.map(([k, l]) => html`<a href=${'#' + k} class=${route === k ? 'on' : ''}>${l}</a>`)}</nav>
    <div class="right">
      ${user ? html`<a class="btn sm light hide-m" style=${solid ? 'color:var(--forest);border-color:var(--forest)' : ''} href=${user.role === 'admin' ? '#admin' : '#account'}>${user.role === 'admin' ? 'Dashboard' : 'My bookings'}</a><button class="btn sm ghost hide-m" style=${solid ? '' : 'color:#fff;border-color:#fff'} onClick=${onLogout}>Sign out</button>`
             : html`<button class="btn sm light hide-m" style=${solid ? 'color:var(--forest);border-color:var(--forest)' : ''} onClick=${onLogin}>Sign in</button>`}
      <button class="btn sm gold" onClick=${() => go('stay')}>Book a stay</button>
    </div>
  </header>`;
}

function UnitCard({ u, onBook }) {
  const a = u.availability || { remaining: u.family_cap };
  const cls = a.remaining === 0 ? 'full' : a.remaining === 1 ? 'low' : '';
  return html`<article class="card">
    <div class="ph"><img src=${IMG(u.image)} alt=${u.name} loading="lazy" /><span class="tag">${label(u.type)}</span><span class="price">${RM(u.price)} / night</span></div>
    <div class="bd"><h3>${u.name}</h3><p>${u.description}</p>
      <div class="meta"><span>Up to <b>${u.max_guests}</b> guests</span><span>Privacy cap <b>${u.family_cap}</b> families</span></div>
      <div class="meta small">${(u.amenities || '').split(',').map(x => html`<span>· ${x.trim()}</span>`)}</div>
      <div class="foot"><span class=${'avail ' + cls}>${a.remaining === 0 ? 'Full on these dates' : `${a.remaining} of ${u.family_cap} family spots free`}</span>
        <button class="btn sm" disabled=${a.remaining === 0} onClick=${() => onBook(u)}>Book now</button></div>
    </div></article>`;
}

function ActivityCard({ a, onBook }) {
  const full = a.remaining === 0;
  return html`<article class="card" onMouseEnter=${() => {}}>
    <div class="ph"><img src=${IMG(a.image)} alt=${a.name} loading="lazy" /><span class="tag">${a.category}</span><span class="price">${RM(a.price)} / person</span></div>
    <div class="bd"><h3>${a.name}</h3><p>${a.description}</p>
      <div class="meta"><span>Duration <b>${a.duration_min >= 120 ? (a.duration_min / 60) + ' h' : a.duration_min + ' min'}</b></span><span>Slots <b>${a.slots.split(',').join(' · ')}</b></span></div>
      <div class="foot"><span class=${'avail ' + (full ? 'full' : a.remaining < 6 ? 'low' : '')}>${full ? 'Fully booked today' : `${a.remaining} places left today`}</span>
        <button class="btn sm" onClick=${() => { playEffect(a.sound); onBook(a); }}>Book now</button></div>
    </div></article>`;
}

// ---------- booking flows ----------
function needLogin(user, onLogin, then) { if (user) return then(); onLogin(then); }

export function StayBooking({ unit: u0, units: all, user, onClose, dates }) {
  const [unitId, setUnitId] = useState(String(u0?.id || all?.[0]?.id || ''));
  const [ci, setCi] = useState(dates?.ci || addDays(todayStr(), 1)); const [co, setCo] = useState(dates?.co || addDays(todayStr(), 3));
  const [guests, setGuests] = useState(dates?.guests || 2); const [f, setF] = useState({ guest_name: user.name, email: user.email, phone: user.phone || '', requests: '' });
  const [avail, setAvail] = useState(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [done, setDone] = useState(null);
  const unit = (avail || all || []).find(x => String(x.id) === unitId);
  const nights = ci && co ? Math.round((new Date(co) - new Date(ci)) / 864e5) : 0;
  useEffect(() => { if (ci && co && co > ci) api('GET', `/units?check_in=${ci}&check_out=${co}`).then(setAvail).catch(() => {}); }, [ci, co, done]);
  const submit = async () => {
    setErr('');
    if (!ci || !co || co <= ci) return setErr('Check-out must be after check-in');
    if (ci < todayStr()) return setErr('Check-in cannot be in the past');
    if (unit && guests > unit.max_guests) return setErr(`${unit.name} takes up to ${unit.max_guests} guests`);
    setBusy(true);
    try { const b = await api('POST', '/bookings', { unit_id: unitId, check_in: ci, check_out: co, guests: Number(guests), ...f }); setDone(b); playEffect('chime'); toast('Your stay is confirmed'); }
    catch (e) { setErr(e.message); toast(e.message, 'error'); } finally { setBusy(false); }
  };
  if (done) return html`<${Modal} title="Booking confirmed" onClose=${onClose} footer=${html`<a class="btn ghost" href="#account" onClick=${onClose}>View my bookings</a><button class="btn" onClick=${onClose}>Done</button>`}>
    <div class="confirm-ok"><div class="big">${done.ref}</div><p class="muted">A confirmation is shown in My bookings.</p></div>
    <div class="summary"><div><span>Unit</span><b>${unit?.name}</b></div><div><span>Dates</span><b>${fmtDate(done.check_in)} → ${fmtDate(done.check_out)}</b></div><div><span>Guests</span><b>${done.guests}</b></div><div><span>Status</span><${Pill} s=${done.status} /></div><div class="tot"><span>Total paid (100% upfront)</span><span>${RM(done.total)}</span></div></div>
  </${Modal}>`;
  const a = unit?.availability;
  return html`<${Modal} title="Book your stay" image=${unit && IMG(unit.image)} onClose=${onClose} footer=${html`<button class="btn ghost" onClick=${onClose}>Cancel</button><button class="btn gold" disabled=${busy || a?.remaining === 0} onClick=${submit}>${busy ? 'Booking…' : `Confirm and pay ${RM(nights * (unit?.price || 0))}`}</button>`}>
    <div class="grid2">
      <${Field} label="Unit"><select id="sb-unit" value=${unitId} onChange=${e => setUnitId(e.target.value)}>${(avail || all || []).map(x => html`<option value=${x.id} disabled=${x.availability?.remaining === 0}>${x.name} · ${RM(x.price)}${x.availability?.remaining === 0 ? ' (full)' : ''}</option>`)}</select></${Field}>
      <${Field} label="Guests (one family)"><input id="sb-guests" type="number" min="1" max=${unit?.max_guests || 5} value=${guests} onInput=${e => setGuests(e.target.value)} /></${Field}>
      <${Field} label="Check-in"><input id="sb-ci" type="date" min=${todayStr()} value=${ci} onInput=${e => { setCi(e.target.value); if (co <= e.target.value) setCo(addDays(e.target.value, 1)); }} /></${Field}>
      <${Field} label="Check-out"><input id="sb-co" type="date" min=${addDays(ci || todayStr(), 1)} value=${co} onInput=${e => setCo(e.target.value)} /></${Field}>
      <${Field} label="Full name"><input id="sb-name" value=${f.guest_name} onInput=${e => setF({ ...f, guest_name: e.target.value })} /></${Field}>
      <${Field} label="Email"><input id="sb-email" type="email" value=${f.email} onInput=${e => setF({ ...f, email: e.target.value })} /></${Field}>
      <${Field} label="Phone"><input id="sb-phone" type="tel" value=${f.phone} onInput=${e => setF({ ...f, phone: e.target.value })} /></${Field}>
    </div>
    <${Field} label="Special requests"><textarea id="sb-req" placeholder="Late arrival, baby cot, buggy pickup…" value=${f.requests} onInput=${e => setF({ ...f, requests: e.target.value })} /></${Field}>
    ${a && html`<div class=${a.remaining === 0 ? 'err' : 'okbox'}>${a.remaining === 0 ? `${unit.name} has reached its privacy cap of ${unit.family_cap} families on these dates. Try other dates or another unit.` : `${a.remaining} of ${unit.family_cap} family spots free for these dates. We cap every unit at ${unit.family_cap} families for privacy.`}</div>`}
    <div class="summary"><div><span>${nights > 0 ? nights : 0} night${nights === 1 ? '' : 's'} × ${RM(unit?.price)}</span><span>${RM(Math.max(0, nights) * (unit?.price || 0))}</span></div><div class="muted small"><span>In durian season each stay gets 3 complimentary durians.</span></div><div class="tot"><span>Total</span><span>${RM(Math.max(0, nights) * (unit?.price || 0))}</span></div></div>
    ${err && html`<div class="err" role="alert">${err}</div>`}
  </${Modal}>`;
}

export function ActivityBooking({ activity, activities, user, onClose }) {
  const [actId, setActId] = useState(String(activity?.id || activities?.[0]?.id));
  const [date, setDate] = useState(todayStr()); const [slot, setSlot] = useState(''); const [p, setP] = useState(2);
  const [req, setReq] = useState(''); const [list, setList] = useState(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [done, setDone] = useState(null);
  useEffect(() => { setList(null); api('GET', `/activities?date=${date}`).then(setList).catch(e => setErr(e.message)); }, [date, done]);
  const a = (list || activities || []).find(x => String(x.id) === actId);
  const slots = a?.slots_detail || [];
  useEffect(() => { const s = slots.find(s => s.slot === slot && s.remaining > 0) || slots.find(s => s.remaining > 0); setSlot(s ? s.slot : ''); }, [actId, list]);
  const chosen = slots.find(s => s.slot === slot);
  const submit = async () => {
    setErr('');
    if (!slot) return setErr('Please choose a time slot');
    if (chosen && p > chosen.remaining) return setErr(`Only ${chosen.remaining} places left at ${slot}`);
    setBusy(true);
    try { const b = await api('POST', '/activity-bookings', { activity_id: actId, date, slot, participants: Number(p), requests: req }); setDone(b); playEffect(a.sound); toast('Activity booked'); }
    catch (e) { setErr(e.message); toast(e.message, 'error'); } finally { setBusy(false); }
  };
  if (done) return html`<${Modal} title="Activity booked" image=${IMG(a.image)} onClose=${onClose} footer=${html`<a class="btn ghost" href="#account" onClick=${onClose}>My bookings</a><button class="btn" onClick=${onClose}>Done</button>`}>
    <div class="confirm-ok"><div class="big">${done.ref}</div></div>
    <div class="summary"><div><span>Activity</span><b>${a.name}</b></div><div><span>When</span><b>${fmtDate(done.date)} at ${done.slot}</b></div><div><span>Participants</span><b>${done.participants}</b></div><div><span>Status</span><${Pill} s=${done.status} /></div><div class="tot"><span>Total</span><span>${RM(done.total)}</span></div></div>
  </${Modal}>`;
  return html`<${Modal} title="Book an activity" image=${a && IMG(a.image)} onClose=${onClose} footer=${html`<button class="btn ghost" onClick=${onClose}>Cancel</button><button class="btn gold" disabled=${busy || !slot} onClick=${submit}>${busy ? 'Booking…' : `Confirm ${RM((a?.price || 0) * p)}`}</button>`}>
    <div class="grid2">
      <${Field} label="Activity"><select id="ab-act" value=${actId} onChange=${e => { setActId(e.target.value); const x = (list || activities).find(y => String(y.id) === e.target.value); x && playEffect(x.sound); }}>${(list || activities || []).map(x => html`<option value=${x.id}>${x.name} · ${RM(x.price)}</option>`)}</select></${Field}>
      <${Field} label="Date"><input id="ab-date" type="date" min=${todayStr()} max=${addDays(todayStr(), 180)} value=${date} onInput=${e => setDate(e.target.value)} /></${Field}>
      <${Field} label="Participants"><input id="ab-p" type="number" min="1" max=${chosen?.remaining || 40} value=${p} onInput=${e => setP(Math.max(1, Number(e.target.value) || 1))} /></${Field}>
    </div>
    <div><div class="field" style="margin-bottom:6px"><span>Time slot</span></div>
      <div class="slotpick">${list ? slots.map(s => html`<button type="button" class=${s.slot === slot ? 'on' : ''} disabled=${s.remaining === 0} onClick=${() => setSlot(s.slot)}><b>${s.slot}</b><small>${s.remaining === 0 ? 'Full' : `${s.remaining} of ${s.capacity} left`}</small></button>`) : html`<span class="muted">Checking availability…</span>`}</div></div>
    <${Field} label="Additional requests"><textarea id="ab-req" placeholder="Children's ages, dietary needs, pickup by buggy…" value=${req} onInput=${e => setReq(e.target.value)} /></${Field}>
    <div class="summary"><div><span>${p} × ${RM(a?.price)}</span><span>${RM((a?.price || 0) * p)}</span></div><div class="tot"><span>Total</span><span>${RM((a?.price || 0) * p)}</span></div></div>
    ${err && html`<div class="err" role="alert">${err}</div>`}
  </${Modal}>`;
}

// ---------- sections ----------
function Hero({ onSearch, go }) {
  const [ci, setCi] = useState(addDays(todayStr(), 1)); const [co, setCo] = useState(addDays(todayStr(), 3)); const [g, setG] = useState(2);
  return html`<section class="hero" id="top">
    <img src=${IMG('waterfall')} alt="Stone waterfall flowing into the lake at DurioMira" fetchpriority="high" />
    <div class="in">
      <span class="eyebrow" style="color:var(--gold2)">Hulu Langat, Selangor</span>
      <h1>Wake up to the waterfall, stay for the durians</h1>
      <p class="lead">An 8-acre eco-resort and durian orchard in the Hulu Langat hills. Fourteen cabins and glamping tents, never more than a few families at a time.</p>
      <div class="cta"><button class="btn gold" onClick=${() => go('stay')}>Book a stay</button><button class="btn light" onClick=${() => go('activities')}>Explore activities</button></div>
      <form class="quick" onSubmit=${e => { e.preventDefault(); if (co <= ci) return toast('Check-out must be after check-in', 'error'); onSearch({ ci, co, guests: g }); }}>
        <${Field} label="Check-in"><input id="q-ci" type="date" min=${todayStr()} value=${ci} onInput=${e => { setCi(e.target.value); if (co <= e.target.value) setCo(addDays(e.target.value, 1)); }} /></${Field}>
        <${Field} label="Check-out"><input id="q-co" type="date" min=${addDays(ci, 1)} value=${co} onInput=${e => setCo(e.target.value)} /></${Field}>
        <${Field} label="Guests"><input id="q-g" type="number" min="1" max="5" value=${g} onInput=${e => setG(e.target.value)} /></${Field}>
        <${Field} label="Stay type"><select id="q-type"><option>Any</option><option>Glamping</option><option>Cabin</option></select></${Field}>
        <button class="btn" type="submit" style="align-self:end">Check availability</button>
      </form>
    </div>
  </section>`;
}

function Intro() {
  return html`<section class="sec"><div class="wrap intro">
    <div><span class="eyebrow">Welcome to DurioMira Farm Resort</span><h2>A private orchard retreat an hour from Kuala Lumpur</h2>
      <p>Wander between Musang King trees, swim beside the brick pavilion, ride ATVs up the hillside trails and fall asleep to the sound of the stream. Our privacy policy keeps each unit to three or four families at once, so the grounds always feel like your own.</p>
      <div class="facts"><div><b>8 acres</b><span class="muted">of orchard and gardens</span></div><div><b>14</b><span class="muted">cabins and glamping units</span></div><div><b>12 ATVs</b><span class="muted">on hillside trails</span></div></div>
    </div>
    <div class="photos"><img src=${IMG('garden-path')} alt="Flower-lined path between cabins" loading="lazy" /><img src=${IMG('orchard-view')} alt="View over the orchard lake and hills" loading="lazy" /></div>
  </div></section>`;
}

function Facilities() {
  const f = [['Swimming pools', 'Two pools beside the open-air pavilion with ceiling fans.'], ['Open-air cafe', 'Timber-deck cafe under a steel roof facing the trees.'], ['Waterfall and lake', 'Terraced cascade, lake bridge and gazebo.'], ['Forest stream', 'Shallow river for wading, fishing and cooling off.'], ['Clubhouse', 'Karaoke, events and Family Days for up to 50 guests.'], ['Buggy service', 'Call a buggy from your unit to any corner of the resort.']];
  return html`<section class="sec dark"><div class="wrap"><div class="head"><div><span class="eyebrow">Resort facilities</span><h2>Everything is a short walk away</h2></div><p>Mobile coverage is Celcom and Maxis 4G only, so this is a good place to slow down.</p></div>
    <div class="facil">${f.map(([t, d]) => html`<div><b>${t}</b>${d}</div>`)}</div></div></section>`;
}

function GalleryStrip({ onOpen }) {
  const go = dir => { const g = document.getElementById('gstrip'); g?.scrollBy({ left: dir * g.clientWidth * 0.8, behavior: 'smooth' }); };
  return html`<section class="sec beige"><div class="wrap"><div class="head"><div><span class="eyebrow">Photo gallery</span><h2>Around the resort</h2></div><div class="gnav"><button class="btn sm ghost" aria-label="Previous photos" onClick=${() => go(-1)}>←</button><button class="btn sm ghost" aria-label="Next photos" onClick=${() => go(1)}>→</button><a class="btn sm" href="#gallery">Full gallery</a></div></div>
    <div class="gallery" id="gstrip" tabindex="0" onKeyDown=${e => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); }}>${GALLERY.map(([n, c]) => html`<figure><img src=${IMG(n)} alt=${c} loading="lazy" onClick=${() => onOpen(IMG(n))} /><figcaption>${c}</figcaption></figure>`)}</div>
    <p class="small muted mt">Photos from the official DurioMira Farm Resort website.</p></div></section>`;
}

export function DurianSection({ user, onLogin, compact }) {
  const [d, reload] = useApi('/durian');
  const [v, setV] = useState(''); const [date, setDate] = useState(todayStr()); const [qty, setQty] = useState(2); const [err, setErr] = useState(''); const [ok, setOk] = useState(null);
  useEffect(() => { if (d && !v) setV(String(d.varieties.find(x => x.available)?.id || '')); }, [d]);
  const reserve = () => needLogin(user, onLogin, async () => {
    setErr(''); setOk(null);
    try { const r = await api('POST', '/durian/reserve', { variety_id: v, date, qty: Number(qty) }); setOk(r); reload(); playEffect('birds'); toast('Durians reserved'); } catch (e) { setErr(e.message); }
  });
  if (!d) return null;
  const q = d.quota;
  return html`<section class="sec" id="durian-sec"><div class="wrap durian">
    <div><span class="eyebrow">Durian season ${d.season_start ? `· ${fmtDate(d.season_start)} to ${fmtDate(d.season_end)}` : ''}</span><h2>Straight from our orchard</h2>
      <p class="muted">Every stay in season comes with ${d.free_per_stay} complimentary durians. To keep the orchard healthy we release a fixed number of fruits each day, and the counter below updates with every sale and reservation.</p>
      <div class="summary" style="margin-bottom:14px"><div><span>Today's quota</span><b>${q.in_season ? `${q.remaining} of ${q.quota} left` : 'Out of season'}</b></div><div class="meter"><i style=${`width:${q.quota ? (q.used / q.quota * 100) : 0}%`}></i></div></div>
      <div class="vlist">${d.varieties.map(x => html`<div class="vrow"><div><b>${x.name}</b><div class="small muted">${x.grade} · ${x.notes}</div></div><div class="right"><b>${RM(x.price)}</b><div class="small">${x.available ? `${x.stock} in stock` : 'Sold out'}</div></div></div>`)}</div>
    </div>
    ${!compact && html`<div class="panel" style="padding:22px"><h3>Reserve durians for pickup</h3>
      <div class="grid2"><${Field} label="Variety"><select id="dr-v" value=${v} onChange=${e => setV(e.target.value)}>${d.varieties.map(x => html`<option value=${x.id} disabled=${!x.available}>${x.name} (${RM(x.price)})</option>`)}</select></${Field}>
      <${Field} label="Pickup date"><input id="dr-date" type="date" min=${todayStr()} value=${date} onInput=${e => setDate(e.target.value)} /></${Field}>
      <${Field} label="Number of fruits"><input id="dr-qty" type="number" min="1" max="20" value=${qty} onInput=${e => setQty(e.target.value)} /></${Field}></div>
      <div class="summary mt"><div class="tot"><span>Total</span><span>${RM((d.varieties.find(x => String(x.id) === v)?.price || 0) * qty)}</span></div></div>
      ${err && html`<div class="err mt" role="alert">${err}</div>`}${ok && html`<div class="okbox mt">Reserved ${ok.qty} fruits for ${fmtDate(ok.date)}. Reference ${ok.ref}.</div>`}
      <button class="btn gold mt" onClick=${reserve}>Reserve</button></div>`}
    ${compact && html`<div class="photos" style="display:grid"><img src=${IMG('orchard-view')} alt="Orchard trees by the lake" style="border-radius:18px;aspect-ratio:4/3;object-fit:cover" loading="lazy" /><a class="btn gold mt" href="#durian">Reserve durians</a></div>`}
  </div></section>`;
}

export function InfoSection() {
  const [f, setF] = useState({ name: '', email: '', message: '' }); const [err, setErr] = useState(''); const [sent, setSent] = useState(false);
  const send = async e => { e.preventDefault(); setErr(''); try { await api('POST', '/contact', f); setSent(true); setF({ name: '', email: '', message: '' }); toast('Message sent to the front desk'); } catch (x) { setErr(x.message); } };
  const faqs = [
    ['How do I pay?', 'Stays are paid 100% upfront when you book, through the same booking engine the resort uses (Exely).'],
    ['Why is there a cap on families?', 'DurioMira is a high-privacy resort. Each unit hosts 3 to 4 families at once at most, and the booking system blocks further bookings once that cap is reached.'],
    ['Do I get durians with my stay?', 'In durian season every stay receives 3 complimentary durians. A paid durian buffet and pickup reservations are also available while the daily quota lasts.'],
    ['How much is an ATV ride?', 'ATV rides are RM80 per rider for an hour on the hillside trails. The fleet has 12 ATVs, and helmets are provided.'],
    ['Can we hold a Family Day or private event?', 'Yes. The clubhouse and grounds host Family Days and buyouts for up to 50 guests. Contact us for a quote.'],
    ['Is there Wi-Fi?', 'There is no fibre internet on site. Celcom and Maxis 4G work across the resort.'],
  ];
  return html`<section class="sec"><div class="wrap info">
    <div><span class="eyebrow">Contact and location</span><h2>Find us in the Hulu Langat hills</h2>
      <div class="map"><svg viewBox="0 0 400 300" width="100%" height="100%" role="img" aria-label="Map sketch: Kuala Lumpur to the west, Kajang to the south, DurioMira in the Hulu Langat hills">
        <rect width="400" height="300" fill="#dfe8d9"/><path d="M0 220 C80 200 120 240 200 210 S330 150 400 170" stroke="#8fa98a" stroke-width="40" fill="none" opacity=".5"/>
        <path d="M40 60 L150 140 L250 150 L320 120" stroke="#fff" stroke-width="6" fill="none"/><path d="M150 140 L170 260" stroke="#fff" stroke-width="5" fill="none"/>
        <path d="M250 150 C270 140 300 160 330 150" stroke="#6aa0c0" stroke-width="3" fill="none"/>
        <circle cx="40" cy="60" r="6" fill="#6b4f35"/><text x="52" y="56" font-size="14" fill="#1d2a21">Kuala Lumpur</text>
        <circle cx="170" cy="260" r="6" fill="#6b4f35"/><text x="182" y="264" font-size="14" fill="#1d2a21">Kajang</text>
        <circle cx="320" cy="120" r="11" fill="#b8924a" stroke="#1f3d2b" stroke-width="3"/><text x="248" y="98" font-size="15" font-weight="700" fill="#1f3d2b">DurioMira</text>
        <text x="225" y="190" font-size="12" fill="#5d6b60">Hulu Langat</text></svg></div>
      <div class="summary mt"><div><span>Address</span><b>Hulu Langat, Selangor</b></div><div><span>Phone and WhatsApp</span><b>+60 19-321 4239</b></div><div><span>Email</span><b>reservations@duriomira.my</b></div><div><span>Operator</span><b>Intralink Properties Sdn. Bhd.</b></div></div>
      <p class="mt"><a href="https://www.google.com/maps/search/DurioMira+Farm+Resort+Hulu+Langat" target="_blank" rel="noopener">Open in Google Maps</a> · <a href="https://duriomira.my" target="_blank" rel="noopener">Official website</a></p>
    </div>
    <div><h3>Send us a message</h3>
      <form onSubmit=${send} class="grid2" style="grid-template-columns:1fr">
        <${Field} label="Name"><input id="c-name" value=${f.name} onInput=${e => setF({ ...f, name: e.target.value })} required /></${Field}>
        <${Field} label="Email"><input id="c-email" type="email" value=${f.email} onInput=${e => setF({ ...f, email: e.target.value })} required /></${Field}>
        <${Field} label="Message"><textarea id="c-msg" value=${f.message} onInput=${e => setF({ ...f, message: e.target.value })} required /></${Field}>
        ${err && html`<div class="err">${err}</div>`}${sent && html`<div class="okbox">Thank you. The front desk has your message.</div>`}
        <button class="btn">Send message</button></form>
      <h3 class="mt" style="margin-top:34px">Frequently asked questions</h3>
      <div class="faq">${faqs.map(([q, a]) => html`<details><summary>${q}</summary><p class="mt">${a}</p></details>`)}</div>
    </div>
  </div></section>`;
}

export function Footer() {
  return html`<footer class="foot-site"><div class="wrap">
    <div><a class="logo" href="#home" style="color:#fff"><${Logo} /> DurioMira Farm Resort</a><p class="mt">An eco-resort and durian orchard in Hulu Langat, Selangor. Operated by Intralink Properties Sdn. Bhd.</p></div>
    <div><b>Explore</b><p><a href="#stay">Stay</a><br/><a href="#activities">Activities</a><br/><a href="#durian">Durian season</a><br/><a href="#gallery">Gallery</a></p></div>
    <div><b>Staff</b><p><a href="#admin">Admin dashboard</a><br/><a href="#staff">Staff app</a><br/><a href="#owner">Owner finance</a><br/><a href="#info">Contact and FAQ</a></p><p class="small">ISP640 Group 4 · CDCS2595A</p></div>
  </div></footer>`;
}

// ---------- pages ----------
export function GuestSite({ route, user, onLogin, go }) {
  const [units, reloadUnits] = useApi('/units');
  const [acts, reloadActs] = useApi(`/activities?date=${todayStr()}`);
  const [modal, setModal] = useState(null); const [lb, setLb] = useState(null); const [cat, setCat] = useState('All');
  const [search, setSearch] = useState(null);
  const [searched] = useApi(search ? `/units?check_in=${search.ci}&check_out=${search.co}` : null, [search]);
  const close = () => { setModal(null); reloadUnits(); reloadActs(); };
  const bookStay = (u, dates) => needLogin(user, onLogin, () => setModal({ kind: 'stay', u, dates }));
  const bookAct = a => needLogin(user, onLogin, () => setModal({ kind: 'act', a }));
  useEffect(() => { if (route !== 'home') scrollTo(0, 0); }, [route]);
  const cats = ['All', ...new Set((acts || []).map(a => a.category))];
  const unitList = searched || units;

  const StaySec = html`<section class=${'sec' + (route === 'stay' ? ' page-top' : ' beige')} id="stay-sec"><div class="wrap">
    <div class="head"><div><span class="eyebrow">Accommodation</span><h2>Cabins and glamping tents</h2></div><p>${search ? `Availability for ${fmtDate(search.ci)} to ${fmtDate(search.co)}.` : 'Availability shown for tonight. Pick your dates to check them.'} Prices are per unit per night (sample rates).</p></div>
    ${route === 'stay' && html`<${StaySearch} onSearch=${setSearch} />`}
    <div class="cards">${unitList ? unitList.map(u => html`<${UnitCard} u=${u} onBook=${u => bookStay(u, search)} />`) : html`<p>Loading…</p>`}</div></div></section>`;
  const ActSec = html`<section class=${'sec' + (route === 'activities' ? ' page-top' : '')} id="act-sec"><div class="wrap">
    <div class="head"><div><span class="eyebrow">Activities</span><h2>Days full of trails, water and fruit</h2></div><p>Book online and your place is held immediately. Each card shows what is left for today.</p></div>
    <div class="chips" role="tablist">${cats.map(c => html`<button class=${'chip' + (cat === c ? ' on' : '')} role="tab" aria-selected=${cat === c} onClick=${() => setCat(c)}>${c}</button>`)}</div>
    <div class="cards">${acts ? acts.filter(a => cat === 'All' || a.category === cat).slice(0, route === 'home' ? 6 : 99).map(a => html`<${ActivityCard} a=${a} onBook=${bookAct} />`) : html`<p>Loading…</p>`}</div>
    ${route === 'home' && html`<p class="mt"><a class="btn ghost" href="#activities">See all activities</a></p>`}</div></section>`;

  return html`<main>
    ${route === 'home' && html`<${Hero} go=${go} onSearch=${s => { setSearch(s); bookStay(null, s); }} /><${Intro} />${StaySec}${ActSec}<${Facilities} /><${DurianSection} user=${user} onLogin=${onLogin} compact /><${GalleryStrip} onOpen=${setLb} />`}
    ${route === 'stay' && StaySec}
    ${route === 'activities' && ActSec}
    ${route === 'durian' && html`<div class="page-top"><${DurianSection} user=${user} onLogin=${onLogin} /></div>`}
    ${route === 'gallery' && html`<section class="sec page-top"><div class="wrap"><div class="head"><div><span class="eyebrow">Gallery</span><h2>Facilities and grounds</h2></div><p>Photos from the official DurioMira Farm Resort website. Select a photo to enlarge it.</p></div>
      <div class="mosaic">${GALLERY.map(([n, c], i) => html`<img class=${i % 5 === 0 ? 'w t' : i % 3 === 0 ? 'w' : ''} src=${IMG(n)} alt=${c} loading="lazy" onClick=${() => setLb(IMG(n))} />`)}</div></div></section>`}
    ${route === 'info' && html`<div class="page-top"><${InfoSection} /></div>`}
    ${route === 'home' && html`<${InfoSection} />`}
    ${modal?.kind === 'stay' && html`<${StayBooking} unit=${modal.u} units=${unitList || units} dates=${modal.dates} user=${user} onClose=${close} />`}
    ${modal?.kind === 'act' && html`<${ActivityBooking} activity=${modal.a} activities=${acts} user=${user} onClose=${close} />`}
    ${lb && html`<${Lightbox} src=${lb} onClose=${() => setLb(null)} />`}
  </main>`;
}

function StaySearch({ onSearch }) {
  const [ci, setCi] = useState(addDays(todayStr(), 1)); const [co, setCo] = useState(addDays(todayStr(), 3));
  return html`<form class="tools" onSubmit=${e => { e.preventDefault(); if (co <= ci) return toast('Check-out must be after check-in', 'error'); onSearch({ ci, co }); }}>
    <${Field} label="Check-in"><input id="ss-ci" type="date" min=${todayStr()} value=${ci} onInput=${e => { setCi(e.target.value); if (co <= e.target.value) setCo(addDays(e.target.value, 1)); }} /></${Field}>
    <${Field} label="Check-out"><input id="ss-co" type="date" min=${addDays(ci, 1)} value=${co} onInput=${e => setCo(e.target.value)} /></${Field}>
    <button class="btn">Check availability</button></form>`;
}

export function Account({ user, onLogin }) {
  const [d, reload, err] = useApi(user ? '/my/bookings' : null, [user?.id]);
  useEffect(() => { if (!user) onLogin(); scrollTo(0, 0); }, [user]);
  if (!user) return html`<section class="sec page-top"><div class="wrap"><h2>Please sign in to see your bookings</h2><button class="btn" onClick=${() => onLogin()}>Sign in</button></div></section>`;
  const cancel = async (kind, b) => {
    if (!(await ask(`Cancel ${b.ref}? Your place will be released to other guests.`, { ok: 'Cancel booking', danger: true }))) return;
    try { await api('POST', kind === 'stay' ? `/my/bookings/${b.id}/cancel` : `/my/activity-bookings/${b.id}/cancel`); toast('Booking cancelled'); reload(); } catch (e) { toast(e.message, 'error'); }
  };
  return html`<section class="sec page-top"><div class="wrap">
    <div class="head"><div><span class="eyebrow">Signed in as ${user.email}</span><h2>My bookings</h2></div><a class="btn gold" href="#stay">Book another stay</a></div>
    ${err && html`<div class="err">${err}</div>`}
    ${d && d.stays.some(b => b.status === 'checked_in') && html`<${BuggyPanel} />`}
    ${!d ? html`<p>Loading…</p>` : html`<div class="panels">
      <div class="panel"><h3>Stays</h3><div class="list">${d.stays.length ? d.stays.map(b => html`<div class="li"><div><b>${b.unit}</b><small>${b.ref} · ${fmtDate(b.check_in)} → ${fmtDate(b.check_out)} · ${b.guests} guests · ${RM(b.total)}</small></div><div style="display:grid;gap:6px;justify-items:end"><${Pill} s=${b.status} />${['confirmed', 'pending'].includes(b.status) && b.check_in > todayStr() && html`<button class="btn link" onClick=${() => cancel('stay', b)}>Cancel</button>`}</div></div>`) : html`<p class="muted">No stays yet.</p>`}</div></div>
      <div class="panel"><h3>Activities</h3><div class="list">${d.activities.length ? d.activities.map(b => html`<div class="li"><div><b>${b.activity}</b><small>${b.ref} · ${fmtDate(b.date)} ${b.slot} · ${b.participants} pax · ${RM(b.total)}</small></div><div style="display:grid;gap:6px;justify-items:end"><${Pill} s=${b.status} />${b.status === 'confirmed' && html`<button class="btn link" onClick=${() => cancel('act', b)}>Cancel</button>`}</div></div>`) : html`<p class="muted">No activities yet.</p>`}</div></div>
      <div class="panel"><h3>Durian reservations</h3><div class="list">${d.durians.length ? d.durians.map(s => html`<div class="li"><div><b>${s.variety}</b><small>${s.ref} · ${fmtDate(s.date)} · ${s.qty} fruits · ${RM(s.amount)}</small></div><${Pill} s=${s.status} /></div>`) : html`<p class="muted">No durian reservations.</p>`}</div></div>
    </div>`}
  </div></section>`;
}

function BuggyPanel() {
  const [places] = useApi('/buggy/places'); const [mine, reload] = useApi('/my/buggy');
  const [f, setF] = useState({ pickup: 'My unit', dropoff: 'Swimming pool', pax: 2, notes: '' }); const [err, setErr] = useState('');
  useEffect(() => { const t = setInterval(reload, 15000); return () => clearInterval(t); }, []);
  const active = (mine || []).find(r => ['requested', 'assigned'].includes(r.status));
  const send = async () => { setErr(''); try { await api('POST', '/buggy', { ...f, pax: Number(f.pax) }); playEffect('chime'); toast('Buggy requested. A driver will accept it shortly.'); reload(); } catch (e) { setErr(e.message); } };
  return html`<div class="panel" style="margin-bottom:16px"><h3>Buggy service <span class="small muted">for checked-in guests</span></h3>
    ${active ? html`<div class="okbox"><b>${active.status === 'requested' ? 'Waiting for a driver' : `${active.driver || 'A driver'} is on the way`}</b><br/>${active.pickup} → ${active.dropoff} · ${active.pax} pax <button class="btn link" onClick=${async () => { await api('POST', `/my/buggy/${active.id}/cancel`).catch(e => toast(e.message, 'error')); reload(); }}>Cancel</button></div>`
    : html`<div class="grid2">
      <${Field} label="Pick me up at"><select id="bg-from" value=${f.pickup} onChange=${e => setF({ ...f, pickup: e.target.value })}>${(places || []).map(p => html`<option>${p}</option>`)}</select></${Field}>
      <${Field} label="Take me to"><select id="bg-to" value=${f.dropoff} onChange=${e => setF({ ...f, dropoff: e.target.value })}>${(places || []).filter(p => p !== 'My unit').map(p => html`<option>${p}</option>`)}</select></${Field}>
      <${Field} label="Passengers"><input id="bg-pax" type="number" min="1" max="6" value=${f.pax} onInput=${e => setF({ ...f, pax: e.target.value })} /></${Field}>
      <${Field} label="Note"><input id="bg-note" placeholder="Luggage, stroller…" value=${f.notes} onInput=${e => setF({ ...f, notes: e.target.value })} /></${Field}></div>
      ${err && html`<div class="err mt">${err}</div>`}<button class="btn gold mt" onClick=${send}>Call a buggy</button>`}
    ${(mine || []).filter(r => r !== active).slice(0, 3).map(r => html`<div class="li mt"><span>${r.pickup} → ${r.dropoff}</span><${Pill} s=${r.status === 'done' ? 'completed' : r.status} /></div>`)}
  </div>`;
}

export function LoginModal({ onClose, onDone, portal }) {
  const [mode, setMode] = useState('login'); const [f, setF] = useState({ name: '', email: '', password: '', phone: '' }); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async e => {
    e?.preventDefault(); setErr(''); setBusy(true);
    try { const r = await api('POST', mode === 'login' ? '/auth/login' : '/auth/register', mode === 'login' ? { email: f.email, password: f.password, portal } : f); onDone(r); }
    catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return html`<${Modal} title=${mode === 'login' ? 'Sign in' : 'Create a guest account'} onClose=${onClose} footer=${html`<button class="btn" disabled=${busy} onClick=${submit}>${busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</button>`}>
    <form onSubmit=${submit} class="grid2" style="grid-template-columns:1fr">
      ${mode === 'register' && html`<${Field} label="Full name"><input id="lg-name" autocomplete="name" value=${f.name} onInput=${e => setF({ ...f, name: e.target.value })} /></${Field}>`}
      <${Field} label="Email"><input id="lg-email" type="email" autocomplete="email" value=${f.email} onInput=${e => setF({ ...f, email: e.target.value })} /></${Field}>
      ${mode === 'register' && html`<${Field} label="Phone"><input id="lg-phone" type="tel" value=${f.phone} onInput=${e => setF({ ...f, phone: e.target.value })} /></${Field}>`}
      <${Field} label="Password" hint=${mode === 'register' ? 'At least 8 characters with letters and a number' : ''}><input type="password" autocomplete=${mode === 'login' ? 'current-password' : 'new-password'} value=${f.password} onInput=${e => setF({ ...f, password: e.target.value })} /></${Field}>
      <button type="submit" hidden></button></form>
    ${err && html`<div class="err" role="alert">${err}</div>`}
    <p class="small muted">Demo guest: guest@duriomira.my / Guest1234</p>
    <p class="small">${mode === 'login' ? html`New here? <button class="btn link" onClick=${() => setMode('register')}>Create an account</button>` : html`Have an account? <button class="btn link" onClick=${() => setMode('login')}>Sign in</button>`}</p>
  </${Modal}>`;
}
