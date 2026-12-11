// All SQL for the single-row settings table lives here.
// The table's CHECK (id = 1) guarantees there is only ever one row.
import "server-only";
import { db } from "@/lib/db";
import type { Settings } from "@/lib/types";

export function getSettings(): Settings {
  const row = db.prepare("SELECT api_enabled FROM settings WHERE id = 1").get() as { api_enabled: number } | undefined;
  // No row means the setup script wasn't run: fail closed (API off) rather than open.
  return { apiEnabled: row?.api_enabled === 1 };
}

export function setApiEnabled(enabled: boolean): void {
  db.prepare("UPDATE settings SET api_enabled = ? WHERE id = 1").run(enabled ? 1 : 0);
}
