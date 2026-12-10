// The one SQLite connection for the app. Server-only: importing this file from
// a client component fails the build, so the database can never leak to the browser.
import "server-only";
import Database from "better-sqlite3";
import path from "node:path";

export const DB_PATH = path.join(process.cwd(), "data", "loans.db");

function open(): Database.Database {
  try {
    // fileMustExist: fail loudly instead of silently creating an empty database.
    const db = new Database(DB_PATH, { fileMustExist: true });
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");
    return db;
  } catch (err) {
    throw new Error(`Could not open ${DB_PATH}. Run "npm run setup-db" first. (${(err as Error).message})`);
  }
}

// In development Next.js reloads modules on every edit; keep one connection on
// globalThis so we don't open a new one each time.
const globalForDb = globalThis as unknown as { loansDb?: Database.Database };

export const db = globalForDb.loansDb ?? open();
if (process.env.NODE_ENV !== "production") globalForDb.loansDb = db;
