// All SQL for the users table lives here.
import "server-only";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import type { Role } from "@/lib/types";

export interface StaffUser {
  username: string;
  displayName: string;
  role: Role;
}

// A real bcrypt hash of a random throwaway string. When the username doesn't
// exist we still run bcrypt.compare against it, so a wrong username takes as
// long as a wrong password: response time can't reveal which usernames exist.
const DUMMY_HASH = "$2b$10$zwtAgb/izlDXvm4zUSjas.fPVD8i18P6wiok48qau.32u.OVEplFu";

/** The staff member for these credentials, or null. Never says WHICH part was wrong. */
export async function verifyCredentials(username: string, password: string): Promise<StaffUser | null> {
  const row = db
    .prepare("SELECT username, display_name, password_hash, role FROM users WHERE username = ?")
    .get(username) as { username: string; display_name: string; password_hash: string; role: Role } | undefined;

  const passwordOk = await bcrypt.compare(password, row?.password_hash ?? DUMMY_HASH);
  if (!row || !passwordOk) return null;
  return { username: row.username, displayName: row.display_name, role: row.role };
}
