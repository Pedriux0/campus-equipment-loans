// All SQL for the equipment table lives here.
import "server-only";
import { db } from "@/lib/db";
import type { EquipmentAvailability } from "@/lib/types";

/** Today as YYYY-MM-DD in the server's local time zone (matches how dates are stored). */
export function todayLocal(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** One active (lendable) item, or null. Used by the submit action to re-check the form. */
export function getActiveEquipment(id: number): { id: number; name: string; totalUnits: number } | null {
  const row = db
    .prepare("SELECT id, name, total_units FROM equipment WHERE id = ? AND is_active = 1")
    .get(id) as { id: number; name: string; total_units: number } | undefined;
  return row ? { id: row.id, name: row.name, totalUnits: row.total_units } : null;
}

type EquipmentRow = {
  id: number;
  name: string;
  category: string;
  description: string;
  total_units: number;
  is_active: number;
  units_out: number;
};

/**
 * Active equipment with how many units are out today.
 * A unit is "out" if its request is picked_up (even if overdue), or approved
 * for a date range that includes today (booked for pickup today).
 */
export function getCatalog(): EquipmentAvailability[] {
  const rows = db
    .prepare(
      `SELECT e.id, e.name, e.category, e.description, e.total_units, e.is_active,
              COALESCE(SUM(
                CASE
                  WHEN r.status = 'picked_up' THEN r.quantity
                  WHEN r.status = 'approved' AND r.start_date <= ? AND r.end_date >= ? THEN r.quantity
                  ELSE 0
                END), 0) AS units_out
         FROM equipment e
         LEFT JOIN loan_requests r ON r.equipment_id = e.id
        WHERE e.is_active = 1
        GROUP BY e.id
        ORDER BY e.category, e.name`
    )
    .all(todayLocal(), todayLocal()) as EquipmentRow[];

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    category: r.category,
    description: r.description,
    totalUnits: r.total_units,
    isActive: r.is_active === 1,
    unitsOut: r.units_out,
    unitsAvailable: Math.max(0, r.total_units - r.units_out),
  }));
}

/**
 * Catalog filtered for the search API. Filtering the already-loaded list in
 * TypeScript keeps the user's text out of SQL entirely.
 * - q: matches name, category or description (case-insensitive)
 * - category: exact category name (case-insensitive)
 */
export function searchCatalog(q: string | null, category: string | null): EquipmentAvailability[] {
  const text = q?.trim().toLowerCase() ?? "";
  const cat = category?.trim().toLowerCase() ?? "";
  return getCatalog().filter((item) => {
    const matchesText =
      text === "" || [item.name, item.category, item.description].some((field) => field.toLowerCase().includes(text));
    const matchesCategory = cat === "" || item.category.toLowerCase() === cat;
    return matchesText && matchesCategory;
  });
}
