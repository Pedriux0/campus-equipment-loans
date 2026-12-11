// All SQL for loan requests lives here.
import "server-only";
import { randomInt } from "node:crypto";
import { db } from "@/lib/db";
import { CODE_ALPHABET } from "@/lib/tracking";
import { daysBetween } from "@/lib/validation";
import { LOAN_RULES } from "@/lib/types";
import type {
  CoordinatorQueueItem, DepotItem, Department, LoanRequest, LoanStatus, NewLoanRequest, OverlappingRequest, PublicLoanStatus,
} from "@/lib/types";

/**
 * A random public tracking code like "LN-7K3QX9".
 * crypto.randomInt is cryptographically secure, so codes can't be predicted.
 * 31^6 ≈ 887 million combinations: guessing a real one is impractical.
 */
export function newTrackingCode(): string {
  let code = "LN-";
  for (let i = 0; i < 6; i++) code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return code;
}

/** Saves a validated request as "pending" and returns its tracking code. */
export function createRequest(req: NewLoanRequest): string {
  const insert = db.prepare(`
    INSERT INTO loan_requests
      (tracking_code, requester_name, requester_email, department, equipment_id, quantity, purpose, start_date, end_date, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
  `);

  // A collision is astronomically unlikely, but the UNIQUE constraint would
  // reject it, so retry with a fresh code instead of failing the request.
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = newTrackingCode();
    try {
      insert.run(code, req.requesterName, req.requesterEmail, req.department, req.equipmentId, req.quantity, req.purpose, req.startDate, req.endDate);
      return code;
    } catch (err) {
      if ((err as { code?: string }).code !== "SQLITE_CONSTRAINT_UNIQUE") throw err;
    }
  }
  throw new Error("Could not generate a unique tracking code.");
}

/**
 * What the public status page may show for one request, or null if the code
 * doesn't exist. Deliberately leaves out the requester's name, email and
 * internal notes: anyone with the code can see this page.
 */
export function getPublicStatus(trackingCode: string): PublicLoanStatus | null {
  const row = db
    .prepare(
      `SELECT r.tracking_code, e.name AS equipment_name, r.quantity, r.start_date, r.end_date, r.status,
              r.decision_note, r.created_at, r.decided_at, r.picked_up_at, r.returned_at
         FROM loan_requests r
         JOIN equipment e ON e.id = r.equipment_id
        WHERE r.tracking_code = ?`
    )
    .get(trackingCode) as Record<string, string | number | null> | undefined;
  if (!row) return null;
  return {
    trackingCode: row.tracking_code as string,
    equipmentName: row.equipment_name as string,
    quantity: row.quantity as number,
    startDate: row.start_date as string,
    endDate: row.end_date as string,
    status: row.status as PublicLoanStatus["status"],
    decisionNote: row.decision_note as string | null,
    createdAt: row.created_at as string,
    decidedAt: row.decided_at as string | null,
    pickedUpAt: row.picked_up_at as string | null,
    returnedAt: row.returned_at as string | null,
  };
}

/** Tracking codes of the most recent requests, for generateStaticParams. */
export function getRecentTrackingCodes(limit: number): string[] {
  const rows = db
    .prepare("SELECT tracking_code FROM loan_requests ORDER BY created_at DESC, id DESC LIMIT ?")
    .all(limit) as { tracking_code: string }[];
  return rows.map((r) => r.tracking_code);
}

// ---------- Staff views ----------

type RequestRow = {
  id: number; tracking_code: string; requester_name: string; requester_email: string; department: string;
  equipment_id: number; equipment_name: string; quantity: number; purpose: string; start_date: string;
  end_date: string; status: string; decision_note: string | null; decided_by: string | null; decided_at: string | null;
  picked_up_by: string | null; picked_up_at: string | null; returned_by: string | null; returned_at: string | null;
  depot_note: string | null; created_at: string;
};

const SELECT_REQUEST = `
  SELECT r.*, e.name AS equipment_name
    FROM loan_requests r
    JOIN equipment e ON e.id = r.equipment_id`;

/** Database row (snake_case) -> the app's LoanRequest type (camelCase). */
function toLoanRequest(r: RequestRow): LoanRequest {
  return {
    id: r.id, trackingCode: r.tracking_code, requesterName: r.requester_name, requesterEmail: r.requester_email,
    department: r.department as Department, equipmentId: r.equipment_id, equipmentName: r.equipment_name,
    quantity: r.quantity, purpose: r.purpose, startDate: r.start_date, endDate: r.end_date,
    status: r.status as LoanStatus, decisionNote: r.decision_note, decidedBy: r.decided_by, decidedAt: r.decided_at,
    pickedUpBy: r.picked_up_by, pickedUpAt: r.picked_up_at, returnedBy: r.returned_by, returnedAt: r.returned_at,
    depotNote: r.depot_note, createdAt: r.created_at,
  };
}

/**
 * Other requests for the same item whose dates overlap [start, end].
 * An overdue item that is still picked up keeps holding its unit until it's
 * returned, so for those the end date counts as "today".
 */
function overlapping(req: LoanRequest, statuses: LoanStatus[], today: string): OverlappingRequest[] {
  const placeholders = statuses.map(() => "?").join(", ");
  const rows = db
    .prepare(
      `SELECT tracking_code, status, quantity, department, start_date, end_date
         FROM loan_requests
        WHERE equipment_id = ? AND id <> ? AND status IN (${placeholders})
          AND start_date <= ?
          AND (CASE WHEN status = 'picked_up' AND end_date < ? THEN ? ELSE end_date END) >= ?
        ORDER BY start_date`
    )
    .all(req.equipmentId, req.id, ...statuses, req.endDate, today, today, req.startDate) as {
      tracking_code: string; status: string; quantity: number; department: string; start_date: string; end_date: string;
    }[];
  return rows.map((r) => ({
    trackingCode: r.tracking_code, status: r.status as LoanStatus, quantity: r.quantity,
    department: r.department as Department, startDate: r.start_date, endDate: r.end_date,
  }));
}

/** Pending requests, soonest pickup first, each with the facts the Coordinator needs. */
export function getCoordinatorQueue(today: string): CoordinatorQueueItem[] {
  const pending = (db.prepare(`${SELECT_REQUEST} WHERE r.status = 'pending' ORDER BY r.start_date, r.created_at`).all() as RequestRow[])
    .map(toLoanRequest);
  const unitsOf = db.prepare("SELECT total_units FROM equipment WHERE id = ?");
  const activeByDept = db.prepare("SELECT COUNT(*) AS n FROM loan_requests WHERE department = ? AND status IN ('approved', 'picked_up')");

  return pending.map((request) => {
    const totalUnits = (unitsOf.get(request.equipmentId) as { total_units: number }).total_units;
    const conflicts = overlapping(request, ["approved", "picked_up"], today);
    // Simple and cautious: adds up every overlapping booking, even if they don't
    // overlap each other, so it may flag a conflict that isn't real. It's a flag
    // for a human, so erring on the side of "take a look" is the safe choice.
    const unitsAlreadyOut = conflicts.reduce((sum, c) => sum + c.quantity, 0);
    const loanDays = daysBetween(request.startDate, request.endDate) + 1;
    return {
      request,
      totalUnits,
      unitsAlreadyOut,
      hasConflict: unitsAlreadyOut + request.quantity > totalUnits,
      conflicts,
      competing: overlapping(request, ["pending"], today),
      loanDays,
      isLongLoan: loanDays > LOAN_RULES.longLoanDays,
      departmentActiveLoans: (activeByDept.get(request.department) as { n: number }).n,
      startHasPassed: request.startDate < today,
    };
  });
}

/** The most recent approve / deny decisions, newest first. */
export function getRecentDecisions(limit: number): LoanRequest[] {
  return (db.prepare(`${SELECT_REQUEST} WHERE r.decided_at IS NOT NULL ORDER BY r.decided_at DESC LIMIT ?`).all(limit) as RequestRow[])
    .map(toLoanRequest);
}

/**
 * Records the Coordinator's decision. Only a request that is still "pending"
 * can be decided: the WHERE clause makes a double click or two people
 * deciding at once harmless. Returns the tracking code, or null if nothing changed.
 */
export function decideRequest(id: number, decision: "approved" | "denied", note: string | null, username: string): string | null {
  const result = db
    .prepare(
      `UPDATE loan_requests
          SET status = ?, decision_note = ?, decided_by = ?, decided_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
        WHERE id = ? AND status = 'pending'`
    )
    .run(decision, note, username, id);
  if (result.changes !== 1) return null;
  return (db.prepare("SELECT tracking_code FROM loan_requests WHERE id = ?").get(id) as { tracking_code: string }).tracking_code;
}

// ---------- Depot ----------

/**
 * The Depot's two work lists, with lateness worked out from today's date:
 * - readyForPickup: approved requests, soonest pickup first
 * - outOnLoan: picked-up requests, soonest (or most overdue) return first
 */
export function getDepotLists(today: string): { readyForPickup: DepotItem[]; outOnLoan: DepotItem[] } {
  const byStatus = (status: LoanStatus, orderBy: string) =>
    (db.prepare(`${SELECT_REQUEST} WHERE r.status = ? ORDER BY ${orderBy}`).all(status) as RequestRow[]).map(toLoanRequest);

  const readyForPickup = byStatus("approved", "r.start_date, r.id").map((request) => ({
    request,
    canPickUpToday: request.startDate <= today,
    daysLate: Math.max(0, daysBetween(request.startDate, today)),
  }));
  const outOnLoan = byStatus("picked_up", "r.end_date, r.id").map((request) => ({
    request,
    canPickUpToday: false,
    daysLate: Math.max(0, daysBetween(request.endDate, today)),
  }));
  return { readyForPickup, outOnLoan };
}

/** The most recent returns, newest first. */
export function getRecentReturns(limit: number): LoanRequest[] {
  return (db.prepare(`${SELECT_REQUEST} WHERE r.status = 'returned' ORDER BY r.returned_at DESC LIMIT ?`).all(limit) as RequestRow[])
    .map(toLoanRequest);
}

/** Looks up one request (used by the Depot actions to give a precise error). */
export function getRequestById(id: number): LoanRequest | null {
  const row = db.prepare(`${SELECT_REQUEST} WHERE r.id = ?`).get(id) as RequestRow | undefined;
  return row ? toLoanRequest(row) : null;
}

/**
 * approved -> picked_up. The WHERE clause is the real guard: the row only
 * changes if it is STILL approved, so a double click, a stale tab or a forged
 * POST can't skip or repeat a step. Returns true if the row changed.
 * An optional note is added to the internal depot_note (never shown publicly).
 */
export function markRequestPickedUp(id: number, username: string, note: string | null): boolean {
  const result = db
    .prepare(
      `UPDATE loan_requests
          SET status = 'picked_up', picked_up_by = ?, picked_up_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
              depot_note = CASE WHEN ? IS NULL THEN depot_note ELSE COALESCE(depot_note || char(10), '') || ? END
        WHERE id = ? AND status = 'approved'`
    )
    .run(username, note, note ? `Pickup: ${note}` : null, id);
  return result.changes === 1;
}

/** picked_up -> returned. Same guard: only a picked-up request can be returned. */
export function markRequestReturned(id: number, username: string, note: string | null): boolean {
  const result = db
    .prepare(
      `UPDATE loan_requests
          SET status = 'returned', returned_by = ?, returned_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
              depot_note = CASE WHEN ? IS NULL THEN depot_note ELSE COALESCE(depot_note || char(10), '') || ? END
        WHERE id = ? AND status = 'picked_up'`
    )
    .run(username, note, note ? `Return: ${note}` : null, id);
  return result.changes === 1;
}
