// Creates the SQLite database (data/loans.db), its tables, and seed data.
//
//   npm run setup-db            safe to run any number of times (no duplicates)
//   npm run setup-db -- --reset  drop everything and start fresh
//
// Plain JavaScript (not TypeScript) so it runs with `node` on any machine
// without a build step.
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import fs from "node:fs";
import path from "node:path";

const DB_PATH = path.join(process.cwd(), "data", "loans.db");
const reset = process.argv.includes("--reset");

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

if (reset) {
  db.exec(`
    DROP TABLE IF EXISTS loan_requests;
    DROP TABLE IF EXISTS equipment;
    DROP TABLE IF EXISTS users;
    DROP TABLE IF EXISTS settings;
  `);
  console.log("Reset: dropped all tables.");
}

// ---------- Schema ----------
// CHECK constraints are a last line of defence: even buggy app code can't
// store a status that isn't one of the five lifecycle values.
db.exec(`
  CREATE TABLE IF NOT EXISTS equipment (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    name         TEXT    NOT NULL UNIQUE,
    category     TEXT    NOT NULL,
    description  TEXT    NOT NULL DEFAULT '',
    total_units  INTEGER NOT NULL CHECK (total_units >= 1),
    is_active    INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))
  );

  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    username      TEXT NOT NULL UNIQUE,
    display_name  TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL CHECK (role IN ('coordinator', 'depot'))
  );

  CREATE TABLE IF NOT EXISTS loan_requests (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    tracking_code   TEXT    NOT NULL UNIQUE,
    requester_name  TEXT    NOT NULL,
    requester_email TEXT    NOT NULL,
    department      TEXT    NOT NULL,
    equipment_id    INTEGER NOT NULL REFERENCES equipment(id),
    quantity        INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 1),
    purpose         TEXT    NOT NULL,
    start_date      TEXT    NOT NULL,             -- YYYY-MM-DD
    end_date        TEXT    NOT NULL,             -- YYYY-MM-DD
    status          TEXT    NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'approved', 'denied', 'picked_up', 'returned')),
    decision_note   TEXT,
    decided_by      TEXT,
    decided_at      TEXT,
    picked_up_by    TEXT,
    picked_up_at    TEXT,
    returned_by     TEXT,
    returned_at     TEXT,
    depot_note      TEXT,
    created_at      TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    CHECK (end_date >= start_date)
  );

  CREATE INDEX IF NOT EXISTS idx_requests_status ON loan_requests(status);
  CREATE INDEX IF NOT EXISTS idx_requests_equipment_dates ON loan_requests(equipment_id, start_date, end_date);

  -- Single-row settings table: the CHECK makes a second row impossible.
  CREATE TABLE IF NOT EXISTS settings (
    id          INTEGER PRIMARY KEY CHECK (id = 1),
    api_enabled INTEGER NOT NULL DEFAULT 1 CHECK (api_enabled IN (0, 1))
  );
`);

// ---------- Seed: settings ----------
db.prepare("INSERT OR IGNORE INTO settings (id, api_enabled) VALUES (1, 1)").run();

// ---------- Seed: staff accounts (test credentials, listed in README) ----------
const users = [
  { username: "coordinator", displayName: "Denise (Coordinator)", password: "coordinator123", role: "coordinator" },
  { username: "depot", displayName: "Sam (Depot Staff)", password: "depot123", role: "depot" },
];
const insertUser = db.prepare(
  "INSERT OR IGNORE INTO users (username, display_name, password_hash, role) VALUES (?, ?, ?, ?)"
);
for (const u of users) {
  insertUser.run(u.username, u.displayName, bcrypt.hashSync(u.password, 10), u.role);
}

// ---------- Seed: equipment (the items that appear in the spreadsheet) ----------
const equipment = [
  ["HDMI Projector", "Projection & Display", "Portable projector with HDMI and VGA inputs, remote and carry bag.", 3],
  ["Wireless Microphone Set", "Audio", "Two handheld wireless mics with one receiver.", 2],
  ["Tripod + DSLR Camera Kit", "Camera & Video", "DSLR body, 18-55mm lens, two batteries, SD card and full-size tripod.", 2],
  ["Laptop Cart", "Computing", "Locking charging cart with 10 Windows laptops.", 2],
  ["Portable PA Speaker", "Audio", "Battery-powered PA speaker with one wired mic. Good for rooms up to ~150 people.", 1],
  ["Zoom Conference Kit", "Computing", "Webcam, conference speakerphone and laptop set up for Zoom/Teams calls.", 1],
  ["Whiteboard on Wheels", "Furniture", "Double-sided mobile whiteboard with markers and eraser.", 2],
  ["Extension Cord Pack", "Power", "Four 25 ft heavy-duty extension cords and a power bar.", 3],
];
const insertEquipment = db.prepare(
  "INSERT OR IGNORE INTO equipment (name, category, description, total_units) VALUES (?, ?, ?, ?)"
);
for (const e of equipment) insertEquipment.run(...e);

const equipmentId = (name) => db.prepare("SELECT id FROM equipment WHERE name = ?").get(name).id;

// ---------- Seed: loan requests ----------
// Dates relative to today, so the demo always has upcoming, current and overdue loans.
function day(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  // Local date, not toISOString() (which is UTC and is "tomorrow" in Ontario evenings).
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
const ts = (offset) => `${day(offset)}T15:00:00.000Z`;

// Fixed tracking codes so re-running the script doesn't create duplicates.
const requests = [
  // --- Past requests: real spreadsheet rows, dates normalized to YYYY-MM-DD ---
  { code: "LN-T9KQ2M", name: "Tunde Okafor", email: "tunde.okafor@mohawkcollege.ca", dept: "Business", item: "HDMI Projector", qty: 1,
    purpose: "Guest lecture", start: "2026-01-14", end: "2026-01-14", status: "returned", created: "2026-01-12T14:00:00.000Z",
    decidedAt: "2026-01-12T16:00:00.000Z", pickedUpAt: "2026-01-14T13:00:00.000Z", returnedAt: "2026-01-14T21:00:00.000Z" },
  { code: "LN-M4CH7R", name: "Marcus Chen", email: "marcus.chen@mohawkcollege.ca", dept: "Media Studies", item: "Tripod + DSLR Camera Kit", qty: 1,
    purpose: "Student film project", start: "2026-01-16", end: "2026-02-01", status: "returned", created: "2026-01-15T14:00:00.000Z",
    decidedAt: "2026-01-15T16:00:00.000Z", pickedUpAt: "2026-01-16T13:00:00.000Z", returnedAt: "2026-02-03T14:00:00.000Z",
    depotNote: "Returned 2 days late, no issue." },
  { code: "LN-R8VP3D", name: "Ravi Patel", email: "ravi.patel@mohawkcollege.ca", dept: "Engineering Technology", item: "Laptop Cart", qty: 2,
    purpose: "New hire onboarding week", start: "2026-01-19", end: "2026-01-23", status: "denied", created: "2026-01-16T14:00:00.000Z",
    decidedAt: "2026-01-16T17:00:00.000Z", decisionNote: "All laptop carts are already out that week." },
  { code: "LN-D2FW6K", name: "Delphine Fontaine", email: "delphine.fontaine@mohawkcollege.ca", dept: "Liberal Arts", item: "Whiteboard on Wheels", qty: 1,
    purpose: "Workshop series pt 1", start: "2026-02-09", end: "2026-02-13", status: "returned", created: "2026-02-06T14:00:00.000Z",
    decidedAt: "2026-02-06T16:00:00.000Z", pickedUpAt: "2026-02-09T13:00:00.000Z", returnedAt: "2026-02-16T14:00:00.000Z",
    depotNote: "3 days late, reminder email sent twice." },

  // --- Current requests: exercise every part of the workflow ---
  // Pending, no conflict.
  { code: "LN-K7NV4B", name: "Katarina Novak", email: "katarina.novak@mohawkcollege.ca", dept: "Business", item: "Wireless Microphone Set", qty: 1,
    purpose: "Panel discussion", start: day(3), end: day(3), status: "pending", created: ts(-1) },
  // Pending, no conflict (recurring guest lecture from the sheet).
  { code: "LN-T3GH8X", name: "Tunde Okafor", email: "tunde.okafor@mohawkcollege.ca", dept: "Business", item: "HDMI Projector", qty: 1,
    purpose: "Third guest lecture", start: day(5), end: day(5), status: "pending", created: ts(-1) },
  // Approved, PA speaker (only 1 unit) booked day +3 to +4 ...
  { code: "LN-A6BW9C", name: "Amara Beaulieu", email: "amara.beaulieu@mohawkcollege.ca", dept: "Student Services", item: "Portable PA Speaker", qty: 1,
    purpose: "Winter carnival", start: day(3), end: day(4), status: "approved", created: ts(-4), decidedAt: ts(-3) },
  // ... so this pending request for the same speaker on day +4 is a CONFLICT for the Coordinator to see.
  { code: "LN-J5WH2K", name: "Jordan Whitmore", email: "jordan.whitmore@mohawkcollege.ca", dept: "Athletics", item: "Portable PA Speaker", qty: 1,
    purpose: "Recruiting open house", start: day(4), end: day(4), status: "pending", created: ts(-1) },
  // Pending LONG loan (14 days > 7-day soft limit): flagged, Coordinator decides.
  { code: "LN-S8HQ5N", name: "Sofia Lindqvist", email: "sofia.lindqvist@mohawkcollege.ca", dept: "Nursing", item: "Tripod + DSLR Camera Kit", qty: 1,
    purpose: "Recording skills demo for accreditation", start: day(2), end: day(16), status: "pending", created: ts(-2) },
  // Approved, starts TODAY: the Depot can hand it out right away.
  { code: "LN-R2KC7T", name: "Ravi Patel", email: "ravi.patel@mohawkcollege.ca", dept: "Engineering Technology", item: "Laptop Cart", qty: 1,
    purpose: "New hire onboarding week 2", start: day(0), end: day(5), status: "approved", created: ts(-5), decidedAt: ts(-4),
    decisionNote: "Approved. Please return the cart fully charged." },
  // Picked up, not due yet.
  { code: "LN-M9FS3H", name: "Marcus Chen", email: "marcus.chen@mohawkcollege.ca", dept: "Media Studies", item: "Tripod + DSLR Camera Kit", qty: 1,
    purpose: "Follow-up shoot", start: day(-2), end: day(5), status: "picked_up", created: ts(-6), decidedAt: ts(-5), pickedUpAt: ts(-2) },
  // Picked up and OVERDUE (end date already passed).
  { code: "LN-J4ZC6P", name: "Jordan Whitmore", email: "jordan.whitmore@mohawkcollege.ca", dept: "Athletics", item: "Zoom Conference Kit", qty: 1,
    purpose: "Recruiting call with transfer student", start: day(-5), end: day(-2), status: "picked_up", created: ts(-7), decidedAt: ts(-6), pickedUpAt: ts(-5) },
];

// Seed codes must follow the same rule as real ones (lib/tracking.ts): no 0, O, 1, I or L.
const CODE_PATTERN = /^LN-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/;
for (const r of requests) {
  if (!CODE_PATTERN.test(r.code)) throw new Error(`Seed tracking code ${r.code} breaks the code format`);
}

const insertRequest = db.prepare(`
  INSERT OR IGNORE INTO loan_requests
    (tracking_code, requester_name, requester_email, department, equipment_id, quantity, purpose,
     start_date, end_date, status, decision_note, decided_by, decided_at,
     picked_up_by, picked_up_at, returned_by, returned_at, depot_note, created_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const seedRequests = db.transaction(() => {
  for (const r of requests) {
    insertRequest.run(
      r.code, r.name, r.email, r.dept, equipmentId(r.item), r.qty, r.purpose,
      r.start, r.end, r.status, r.decisionNote ?? null,
      r.decidedAt ? "coordinator" : null, r.decidedAt ?? null,
      r.pickedUpAt ? "depot" : null, r.pickedUpAt ?? null,
      r.returnedAt ? "depot" : null, r.returnedAt ?? null,
      r.depotNote ?? null, r.created
    );
  }
});
seedRequests();

// ---------- Summary ----------
const count = (table) => db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n; // table names are hard-coded above
console.log(`Database ready at ${DB_PATH}`);
console.log(`  equipment: ${count("equipment")}, users: ${count("users")}, loan_requests: ${count("loan_requests")}, settings: ${count("settings")}`);
console.log("  Test logins: coordinator / coordinator123, depot / depot123");
db.close();
