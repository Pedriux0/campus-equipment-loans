// All SQL for loan requests lives here.
import "server-only";
import { randomInt } from "node:crypto";
import { db } from "@/lib/db";
import type { NewLoanRequest } from "@/lib/types";

// No 0/O or 1/I/L, so a code read aloud or copied by hand can't be mistyped.
const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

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
