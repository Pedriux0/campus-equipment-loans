# Campus AV & Equipment Loans

A Next.js (App Router) + TypeScript + SQLite web app that replaces the manual
spreadsheet process for borrowing AV gear, laptop carts and other equipment.
Mohawk College, Project #2.

- **Requesters** (no account) browse the catalog, send a request and follow it with a tracking code.
- **The Equipment Coordinator** reviews requests, sees conflict and long-loan flags, and approves or denies. The app never decides on its own.
- **Depot Staff** hand out approved equipment and take it back.

The original process is in [`docs/`](docs/): the shared tracking spreadsheet and the one-page procedure.

---

## Setup

**Requires Node.js 22 or newer** (the SQLite driver `better-sqlite3` needs it; developed on Node 26) and npm.

```bash
npm install
cp .env.example .env.local
```

Open `.env.local` and replace `replace-me` with a random secret. Auth.js uses it to sign login cookies:

```bash
openssl rand -base64 32        # or: npx auth secret
```

Then create the database and start the app:

```bash
npm run setup-db               # creates data/loans.db: tables + seed data
npm run dev                    # http://localhost:3000
```

To see the real rendering modes (static / ISR / prerendered pages), use a production build:

```bash
npm run build
npm start                      # http://localhost:3000
```

`npm run setup-db` is safe to run again (no duplicates). To wipe and re-seed:
`npm run setup-db -- --reset`. Seed dates are relative to the day you run it,
so the demo always has something due today and something overdue.

### Test accounts

| Role                  | Username      | Password         | Area                                   |
|-----------------------|---------------|------------------|----------------------------------------|
| Equipment Coordinator | `coordinator` | `coordinator123` | `/coordinator`, `/coordinator/settings` |
| Depot Staff           | `depot`       | `depot123`       | `/depot`                               |

Requesters don't need an account.

---

## Walkthrough: one request from start to finish

1. **Browse** `/equipment`. Each square is one unit: filled = in the depot today, dashed = out.
2. **Request** at `/request`: fill in the form and submit. You get a tracking code such as `LN-7K3QX9`.
   The form checks, in the browser and again on the server:
   - required fields;
   - email format;
   - pickup not in the past;
   - return on or after pickup;
   - loan of 30 days or less;
   - quantity within the units owned;
   - an active item;
   - text lengths.
3. **Check it** at `/status` (enter the code) or `/status/<code>`: *Waiting for review*.
4. **Coordinator**: sign in at `/login` as `coordinator`. The queue at `/coordinator` shows each request with flags:
   - a scheduling conflict;
   - a long loan (over 7 days);
   - a pickup date already passed;
   - other requests competing for the same dates;
   - the department's active loans.

   Click **Approve**, or **Deny** with a reason (required). The status page and catalog update right away.
5. **Depot**: sign out, sign in as `depot`. At `/depot`, click **Mark picked up** (allowed from the pickup date),
   then later **Mark returned**. Overdue loans are flagged in red; late returns get a "late" tag.
6. The status page now shows *Returned*, and the catalog shows the unit back in the depot.

Seeded tracking codes to try:

| Code | State |
|------|-------|
| `LN-K7NV4B` | Pending |
| `LN-J5WH2K` | Pending, and conflicts with an approved booking |
| `LN-S8HQ5N` | Pending long loan |
| `LN-R2KC7T` | Approved, can be picked up today |
| `LN-M9FS3H` | Picked up |
| `LN-J4ZC6P` | Overdue |
| `LN-R8VP3D` | Denied, with a reason |
| `LN-D2FW6K` | Returned late |

The public status page shows only the item, dates, status and the Coordinator's note. It never shows the requester's name, email or internal Depot notes.

---

## Pages and rendering modes

| Route | Who | Rendering | Why |
|-------|-----|-----------|-----|
| `/` | everyone | Static | No data |
| `/equipment` | everyone | **Static + ISR** (`revalidate = 60`), plus on-demand `revalidatePath` | Same for every visitor, so it's cached. It refreshes every minute, and immediately after an approval or return. |
| `/request` | everyone | Static + ISR (60 s) | Hosts the client form; the item list comes from the DB |
| `/status` | everyone | Static | Lookup form |
| `/status/[code]` | anyone with the code | **Dynamic segment + `generateStaticParams`** for the 20 most recent codes (all 12 on a fresh seed); `dynamicParams` stays true; `revalidate = 60` as a fallback | Recent codes are prerendered at build. New codes render on first visit. Every action calls `revalidatePath` for that code. Unknown codes → `notFound()`. |
| `/login` | staff | Dynamic | Reads the session and query string |
| `/coordinator`, `/coordinator/settings` | Coordinator | Dynamic | Live work queue; reads the session |
| `/depot` | Depot Staff | Dynamic | Live work lists; reads the session |
| `/api/equipment`, `/api/equipment/search` | anyone (when enabled) | Dynamic | Must check the on/off switch on every request |

The shared header never reads the session, on purpose. Reading the login cookie there would make every public page dynamic.

## Server actions

All of them live in [`app/actions/`](app/actions/). Every staff action checks the user's role itself (`requireStaff`), because server actions are public POST endpoints.

| Action | Who | Lifecycle step | Revalidates |
|--------|-----|----------------|-------------|
| `submitRequest` | anyone | → `pending` | `/coordinator`, `/status/<code>` |
| `decide` (approve / deny) | Coordinator | `pending` → `approved` / `denied` | `/status/<code>`, `/equipment`, `/coordinator`, `/depot` |
| `markPickedUp` | Depot Staff | `approved` → `picked_up` | same four |
| `markReturned` | Depot Staff | `picked_up` → `returned` | same four |
| `setApiAccess` | Coordinator | API on / off | `/coordinator/settings` |

Illegal steps (e.g. returning something never picked up) are rejected. Every update runs
`UPDATE … WHERE id = ? AND status = '<expected>'`, so a stale tab or a double click can't skip or repeat a step.
"Overdue" and "returned late" are worked out from the dates, never stored.

## Read-only API

The Coordinator can turn this on or off at `/coordinator/settings`. When it's off, **both** routes return
`503` with a JSON error.

```bash
curl http://localhost:3000/api/equipment                             # full collection
curl "http://localhost:3000/api/equipment/search?q=mic"              # filtered by text
curl "http://localhost:3000/api/equipment/search?category=Audio"     # filtered by category
```

Each item has `id`, `name`, `category`, `description`, `totalUnits` and `unitsAvailableToday`, with no request or personal data.
A search with no filter returns `400`; other HTTP methods return `405`.

---

## Data model

Defined once in [`lib/types.ts`](lib/types.ts) (`LoanRequest` and friends) and created by [`scripts/setup-db.mjs`](scripts/setup-db.mjs):

| Table | What it holds |
|-------|---------------|
| `equipment` | name, category, description, `total_units`, `is_active` |
| `loan_requests` | random `tracking_code`, requester details, item, quantity, purpose, dates, `status`, the decision and its note, pickup and return details, internal `depot_note` |
| `users` | staff accounts, bcrypt `password_hash`, `role` |
| `settings` | a single row (`id = 1`) holding `api_enabled` |

Statuses: `pending → approved | denied`, then `approved → picked_up → returned`.

## Security notes

- **Secrets:**
  - `AUTH_SECRET` lives only in `.env.local`, which is gitignored. `.env.example` is the template.
  - The database file is gitignored too.
- **Passwords and login:**
  - Passwords are hashed with bcrypt.
  - A login always shows the same "Invalid username or password", and unknown usernames take as long to check as wrong passwords.
  - The login cookie can't be read by page scripts (HttpOnly) and lasts 8 hours.
  - After login the app only redirects to our own staff pages, which blocks open-redirect tricks.
- **Access checks:** every staff page *and* server action checks the role on the server. A depot user can't call coordinator actions even with a hand-made POST.
- **Tracking codes:** random (`crypto.randomInt`, about 887 million combinations), never the database id.
- **SQL and input:** SQL uses `?` placeholders only. All form and query input is validated again on the server. No `dangerouslySetInnerHTML` anywhere.
- **Server-only code:** `lib/db.ts` and every data module import `server-only`, so they can't end up in browser code.

**Known limitations:**
- No limit on repeated login attempts.
- No email notifications.
- No recurring bookings (out of scope; see spreadsheet row 15).
- The conflict check adds up every overlapping booking, so it can over-flag. It's only a flag; the Coordinator decides.

## Project structure

```
app/                pages, layouts, server actions (app/actions), API routes (app/api)
components/         React components (typed props interfaces)
lib/                types, validation, all SQL (requests, equipment, settings, users), auth helpers
auth.ts             Auth.js config (Credentials provider, role via jwt/session callbacks)
scripts/setup-db.mjs  creates tables + seed data
docs/               the original spreadsheet and procedure document
ai_log.txt          log of AI assistance, one entry per milestone
```

Visual design: generated with Figma Make, then rewritten as plain CSS in `app/globals.css`.

## Submitting

The assignment asks for **`implementation.zip`** (source code, with `.git` and `ai_log.txt`),
plus the video as a separate upload (`video.mp4`, or `video.txt` with an unlisted YouTube link).

From the folder **above** the project, after everything is committed:

```bash
cd Project_2
rm -rf node_modules .next data            # rebuilt by npm install / build / setup-db
cd ..
zip -r implementation.zip Project_2 -x "Project_2/.env.local" "Project_2/*.zip"
```

The zip must **include `.git`** (commit history) and `ai_log.txt`, and **must not include** `.env.local`.
Check with `unzip -l implementation.zip | grep -E "\.git/HEAD|ai_log|env"`. You should see `.git/HEAD`,
`ai_log.txt` and `.env.example`, and no `.env.local`.
