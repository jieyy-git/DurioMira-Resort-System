# Integrated DurioMira Resort Operational & Inventory Management System

ISP640 · Group 4 · CDCS2595A

A full-stack web application for **DurioMira Farm Resort, Hulu Langat**. It has two parts that share one database:

- **Guest website**: a luxury glamping booking site with real resort photos, ambient waterfall and forest sound, stay and activity booking, durian reservations, a gallery, contact form and FAQ.
- **Staff app** (`/#staff`): a phone-first portal for the 10 resort staff. Each role sees only its own screens.
- **Admin dashboard**: overview charts, accommodation, activities and ATV tracking, inventory, durian stock and seasonal quota, staff, finance, reports and notifications.

Photos come from the official site, [duriomira.my](https://duriomira.my). Prices, guests, stock levels and staff names are **sample data for demonstration**.

## Live demo (GitHub Pages)

Every push to `main` publishes `public/` to GitHub Pages using `.github/workflows/pages.yml`. Without the Node server, the app runs the same rules from `shared/core.js` in the browser and saves the demo data in the visitor's browser. Press **Reset demo** in the yellow bar to start over. For real multi-user use with a shared database and server-side security, run the Node server below.

- Guest site: `https://<user>.github.io/DurioMira-Resort-System/`
- Admin: `…/#admin` · Staff app: `…/#staff` · Owner finance: `…/#owner`

## Run it

You need **Node.js 22.5 or newer** (it uses the built-in `node:sqlite`).

```bash
npm install
npm start            # http://localhost:3000
```

On the first run the server creates `data/duriomira.db` and loads sample data.

| Portal | URL | Email | Password |
|---|---|---|---|
| Admin dashboard | `/#admin` | admin@gmail.my | Admin1234 |
| Guest | `/` (Sign in) | guest@gmail.my | Guest1234 |
| Owner finance | `/#owner`, or Finance in the dashboard | owner@gmail.my | Owner1234 |
| Staff app (10 staff) | `/#staff` | farid@ (Supervisor); nadia@, kevin@ (Front Desk); salmah@, mary@, aziz@ (Housekeeping); ravi@, faizal@ (Maintenance / ATV); hamdan@, ahseng@ (Security / Buggy), all @gmail.my | Staff1234 |

Other commands:

```bash
npm test             # business-rule tests (capacity, quotas, stock, auth)
npm run seed         # wipe the database and reload sample data
npm run dev          # restart on file changes
```

Set `JWT_SECRET` and `PORT` in production. Without `JWT_SECRET` a random secret is generated and saved in `data/.jwt-secret`.

## Architecture

```
public/                 Frontend (Preact + htm, no build step)
  index.html
  css/styles.css        Forest green, sage, beige, cream, brown and gold theme
  js/app.js             Hash routing, auth state, sound control
  js/guest.js           Guest website pages and booking flows
  js/admin.js           Admin dashboard modules
  js/staff.js           Staff app (mobile) and room QR codes
  js/ui.js              Reusable components: DataTable, FormModal, Modal, charts, toasts
  js/sound.js           Web Audio ambience and activity sound effects
  js/api.js             Transport: REST to the server, or in-browser for the hosted demo
  shared/core.js        Schema, validation, business rules and every API route
  shared/seed.js        Sample data, created through the real rules
  img/                  Photos from duriomira.my
server/
  server.js             Express API, JWT auth, bcrypt passwords, one transaction per request
  db.js                 SQLite tables with foreign keys and indexes
tests/core.test.js      node:test suite
```

The business rules live in `public/shared/core.js` and run on the server. The hosted demo on claude.ai runs the same module in the browser against the page's own database, so both behave the same way.

### Database tables

`users`, `units`, `rooms`, `bookings`, `buggy_requests`, `activities`, `activity_bookings`, `atvs`, `atv_trips`, `inventory_items`, `inventory_tx`, `suppliers`, `usage_rules`, `durian_varieties`, `durian_quotas`, `durian_sales`, `staff`, `tasks`, `attendance`, `expenses`, `notifications`, `settings`. Foreign keys link bookings to units and users, trips to ATVs and bookings, items to suppliers, and so on.

## Business rules

- **Privacy cap**: each unit takes at most 3 or 4 families on any night (`family_cap`). When the cap is reached, new bookings for those nights are refused, on both the guest site and the dashboard.
- **No double bookings**: the same guest cannot hold two overlapping bookings for the same unit. Guest counts are checked against the unit's limit. Past dates are refused.
- **Activity slots**: each slot has a participant limit. ATV slots are also limited by the number of ATVs not in maintenance.
- **Automatic stock deduction**: confirming an activity deducts its consumables (fuel per ATV rider, bait per angler, firewood and marshmallows for camping, popcorn for movie night). Check-in deducts the welcome kit, water and breakfast sets. Cancelling returns the stock. Every movement is logged.
- **Durian stock and quota**: sales, reservations, orchard-tour tastings and the 3 complimentary durians per stay in season all reduce variety stock and the day's quota. Sales outside the season or over the quota are refused.
- **ATV tracking**: *automatic*: dispatching an ATV booking assigns the least-used free ATVs and opens trips that close themselves when the ride time ends. *Manual*: start and end rides per ATV. Engine hours are logged, and an ATV past its service interval moves to maintenance automatically.
- **Notifications**: low stock, full activity slots, units reaching their cap, arrivals today and tomorrow, ATV maintenance, durian quota used up, new bookings and guest enquiries.
- **Manual control**: admins can create, edit, move, cancel and delete reservations, adjust stock balances, record durian sales, set daily quotas, and manage units, activities, suppliers, staff, tasks, attendance and expenses.

## Staff app

The proposal's problem was that daily work ran on WhatsApp, printed logs and a separate housekeeping app, and the supervisor re-typed room status after every check. The staff app replaces that:

| Role | Screens | What they do |
|---|---|---|
| Supervisor (Farid) | Today, Rooms, Front desk, Buggy, ATVs, Stock | Everything below, plus marking rooms *inspected*, assigning timed tasks, seeing all open tasks, and the **Stock** screen (supervisor only) |
| Front Desk | Today, Front desk, Buggy | Check guests in (a ready room is assigned automatically) and out |
| Housekeeping | Today, Rooms | Scan the QR on a door (or type the code), then Start cleaning, Mark clean, or Report out of order |
| Maintenance / ATV | Today, ATVs, Rooms | Dispatch ATV bookings, start and end rides, mark ATVs serviced |
| Security / Buggy | Today, Buggy | Accept guest buggy requests and finish trips. This replaces WhatsApp dispatch |

Every role also has **Today**: clock in and out, and a list of their own tasks with Start and Done buttons.

**Making it easy to use.**
- **Slide-to-confirm** for clock in/out, check-in, starting and finishing cleaning, accepting buggy trips and dispatching ATVs, so nothing is triggered by accident. **Swipe** a task right to finish it, or left to start it.
- **Every task has a due date and time.** Tasks are sorted by when they're due and show "in 25 min" or a red "overdue 40 min". Supervisors assign tasks with a time straight from their phone.
- **Stock screen** for the **Supervisor only**: search and filter items, see the level against the minimum, and record **Used** or **Received** with a quantity stepper and a reason. The office inventory updates at once, and low stock raises an alert.
- A **shift progress ring**, **live cleaning timers** against a 30-minute target, ride timers on each ATV, an **animated resort map** for buggy trips, **badges**, a **team activity feed**, and a key-card style welcome screen after check-in.

How it connects:
- **Check-out → housekeeping:** the room is marked dirty and a cleaning task goes to the housekeeper with the fewest open tasks. Marking the room clean closes the task.
- **Buggy:** only checked-in guests see "Call a buggy" in My bookings. The driver's screen updates every 10 seconds and chimes on a new request.
- **Admin:** Accommodation → Rooms shows live housekeeping status and printable QR codes for every door. Staff → Team creates or resets each person's app login.
- **Access control:** the server checks the role on every staff request. A housekeeper calling the front-desk API gets 403.

## Owner-only finance

Revenue, expenses, profit and the expense ledger are locked to the **owner** role. The admin dashboard shows guest counts instead of money, and its Finance page is a vault that asks for the owner's password. A correct password gives a separate owner token that lasts **30 minutes** and is kept in memory only, so reloading the page, pressing *Lock now* or waiting 30 minutes locks it again. The same vault is available on its own at `/#owner`. The server refuses `/api/owner/*` for every other role, admins included.

## Sound

Ambient waterfall and forest sound is generated with the Web Audio API, so there are no audio files. Nothing plays until the visitor clicks or presses a key. A sound button and volume slider sit in the bottom-right corner. Each activity has its own short effect (ATV engine, flowing water, birdsong, chime). A new effect fades out the previous one so effects never overlap.

## Security notes

- Passwords are hashed with bcrypt. Sessions use signed JWTs that expire after 12 hours.
- Guest and admin access are separate: admin routes return 403 for guest tokens, and the dashboard login only accepts admin accounts.
- All input is validated on the server. Login attempts are rate-limited.
- The hosted claude.ai demo runs the rules in the browser, so its sign-in only switches between the guest and admin views. Use the Node server for real access control.
