// Who is performing a staff action. EVERY Coordinator / Depot server action
// calls requireStaff() first, so there is exactly one place where access is
// decided.
//
// ⚠ TEMPORARY (Milestones 6–8): there is no login yet, so this returns the seeded
// account for the role. Milestone 9 replaces the body with a real check of the
// Auth.js session that throws if the user isn't logged in with this role.
import "server-only";
import { db } from "@/lib/db";
import type { Role } from "@/lib/types";

export interface StaffUser {
  username: string;
  displayName: string;
  role: Role;
}

export async function requireStaff(role: Role): Promise<StaffUser> {
  const row = db
    .prepare("SELECT username, display_name, role FROM users WHERE role = ? ORDER BY id LIMIT 1")
    .get(role) as { username: string; display_name: string; role: Role } | undefined;
  if (!row) throw new Error(`No ${role} account exists. Run "npm run setup-db".`);
  return { username: row.username, displayName: row.display_name, role: row.role };
}
