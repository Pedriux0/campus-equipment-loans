// Who is performing a staff action. EVERY Coordinator / Depot page AND server
// action calls requireStaff() first, so there is exactly one place where access
// is decided. Guarding only the page isn't enough: server actions are public
// POST endpoints that anyone can call directly.
import "server-only";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import type { Role } from "@/lib/types";
import type { StaffUser } from "@/lib/users";

export type { StaffUser };

/** Where each role works. */
export const HOME_FOR: Record<Role, string> = { coordinator: "/coordinator", depot: "/depot" };

/**
 * Returns the signed-in staff member if they have `role`. Otherwise it never
 * returns: redirect() stops the page or action before it touches any data.
 * - not signed in    -> /login?from=<their area>
 * - signed in, wrong -> /login?denied=<role needed>  (e.g. Depot staff on a Coordinator page)
 */
export async function requireStaff(role: Role): Promise<StaffUser> {
  const session = await auth();
  const user = session?.user;

  if (!user?.role || !user.username) redirect(`/login?from=${encodeURIComponent(HOME_FOR[role])}`);
  if (user.role !== role) redirect(`/login?denied=${role}`);

  return { username: user.username, displayName: user.name ?? user.username, role: user.role };
}

/** The signed-in staff member, or null (for the login page; doesn't redirect). */
export async function currentStaff(): Promise<StaffUser | null> {
  const user = (await auth())?.user;
  if (!user?.role || !user.username) return null;
  return { username: user.username, displayName: user.name ?? user.username, role: user.role };
}
