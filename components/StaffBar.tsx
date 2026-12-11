// "Signed in as … · Sign out" strip shown at the top of staff pages only.
// It lives inside staff pages (not the shared header) on purpose: reading the
// session cookie in the layout would make EVERY page dynamic, including the
// static catalog and the prerendered status pages.
import Link from "next/link";
import { logout } from "@/app/actions/auth";
import type { StaffUser } from "@/lib/users";

interface StaffBarProps {
  staff: StaffUser;
}

const ROLE_LABEL = { coordinator: "Equipment Coordinator", depot: "Depot Staff" } as const;

export default function StaffBar({ staff }: StaffBarProps) {
  return (
    <div className="staff-bar">
      <p className="staff-bar__who">
        Signed in as <strong>{staff.displayName}</strong> ({ROLE_LABEL[staff.role]})
      </p>
      <nav aria-label="Staff">
        {staff.role === "coordinator" ? (
          <>
            <Link href="/coordinator">Review queue</Link>
            <Link href="/coordinator/settings">Settings</Link>
          </>
        ) : (
          <Link href="/depot">Pickups and returns</Link>
        )}
      </nav>
      <form action={logout}>
        <button type="submit" className="link-button">
          Sign out
        </button>
      </form>
    </div>
  );
}
