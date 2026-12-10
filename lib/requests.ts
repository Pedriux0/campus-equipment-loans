// All SQL for loan requests lives here.
import "server-only";
import { randomInt } from "node:crypto";
import { db } from "@/lib/db";
import { CODE_ALPHABET } from "@/lib/tracking";
import type { NewLoanRequest, PublicLoanStatus } from "@/lib/types";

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
