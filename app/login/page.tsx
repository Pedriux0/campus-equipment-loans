// Staff sign-in. Requesters never need an account.
// Rendering: DYNAMIC (it reads the session cookie and the query string).
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import LoginForm from "@/components/LoginForm";
import StaffBar from "@/components/StaffBar";
import { currentStaff, HOME_FOR } from "@/lib/staff";
import type { Role } from "@/lib/types";

export const metadata: Metadata = { title: "Staff sign in | Campus AV & Equipment Loans" };

const AREA = { coordinator: "the Equipment Coordinator", depot: "Depot Staff" } as const;
const isRole = (v: unknown): v is Role => v === "coordinator" || v === "depot";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const denied = isRole(params.denied) ? params.denied : null;
  const from = typeof params.from === "string" ? params.from : "";
  const staff = await currentStaff();

  // Already signed in and not bounced here for the wrong role: go to your own area.
  if (staff && !denied) redirect(HOME_FOR[staff.role]);

  // Signed in, but tried a page for the other role.
  if (staff && denied) {
    return (
      <main id="content" className="page">
        <StaffBar staff={staff} />
        <h1 className="page__title">Not your area</h1>
        <p className="notice notice--stop" role="alert">
          That page is only for {AREA[denied]}. You can&apos;t open it or use its actions with your account.
        </p>
        <p>
          <Link className="button" href={HOME_FOR[staff.role]}>
            Go to your area
          </Link>
        </p>
      </main>
    );
  }

  return (
    <main id="content" className="page">
      <h1 className="page__title">Staff sign in</h1>
      {params.signedOut === "1" && (
        <p className="notice" role="status">
          You&apos;re signed out.
        </p>
      )}
      {from && params.signedOut !== "1" && (
        <p className="notice" role="status">
          Please sign in to continue.
        </p>
      )}
      <p className="page__lede">
        For the Equipment Coordinator and Depot Staff. Borrowing something? You don&apos;t need an account:{" "}
        <Link href="/request">request equipment</Link> or <Link href="/status">check a request</Link>.
      </p>
      <LoginForm from={from} />
    </main>
  );
}
