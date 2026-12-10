// Public status page for one request: /status/LN-7K3QX9 (no login).
// Rendering: dynamic route segment, STATICALLY generated.
//  - generateStaticParams prerenders the 20 most recent requests at build time.
//  - dynamicParams = true: a code created after the build is rendered on its
//    first visit, then cached like the others.
//  - revalidate = 60 is the safety net; server actions also call
//    revalidatePath(`/status/${code}`) so a decision shows up immediately.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import StatusTimeline, { formatTimestamp } from "@/components/StatusTimeline";
import { getPublicStatus, getRecentTrackingCodes } from "@/lib/requests";
import { normalizeTrackingCode } from "@/lib/tracking";
import { localToday } from "@/lib/validation";
import type { LoanStatus, PublicLoanStatus } from "@/lib/types";

export const revalidate = 60;
export const dynamicParams = true;

export function generateStaticParams() {
  return getRecentTrackingCodes(20).map((code) => ({ code }));
}

export const metadata: Metadata = {
  title: "Request status | Campus AV & Equipment Loans",
  robots: { index: false }, // status pages are personal: keep them out of search engines
};

const HEADLINE: Record<LoanStatus, string> = {
  pending: "Waiting for review",
  approved: "Approved: ready for pickup",
  denied: "Not approved",
  picked_up: "Picked up",
  returned: "Returned",
};

/** YYYY-MM-DD -> "Fri, Dec 11, 2026" (parsed as UTC so it never shifts a day). */
function formatDay(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString("en-CA", {
    timeZone: "UTC", weekday: "short", month: "short", day: "numeric", year: "numeric",
  });
}

/** Overdue and "returned late" are worked out from the dates, never stored. */
function lateness(r: PublicLoanStatus, today: string): string | null {
  if (r.status === "picked_up" && r.endDate < today) {
    return `Overdue: this was due back on ${formatDay(r.endDate)}. Please return it to the Equipment Depot.`;
  }
  if (r.status === "returned" && r.returnedAt) {
    const returnedDay = new Date(r.returnedAt).toLocaleDateString("en-CA", { timeZone: "America/Toronto" });
    if (returnedDay > r.endDate) return `Returned after the agreed date (${formatDay(r.endDate)}).`;
  }
  return null;
}

export default async function StatusPage(props: PageProps<"/status/[code]">) {
  const { code: raw } = await props.params;
  const code = normalizeTrackingCode(decodeURIComponent(raw));
  if (!code) notFound();
  if (code !== raw) redirect(`/status/${code}`); // one canonical URL per request (e.g. lowercase typed)

  const request = getPublicStatus(code);
  if (!request) notFound();

  const late = lateness(request, localToday());

  return (
    <main id="content" className="page">
      <p className="status__code">{request.trackingCode}</p>
      <h1 className="page__title">{HEADLINE[request.status]}</h1>

      <dl className="facts">
        <div>
          <dt>Item</dt>
          <dd>
            {request.equipmentName}
            {request.quantity > 1 && ` (${request.quantity})`}
          </dd>
        </div>
        <div>
          <dt>Pick up on</dt>
          <dd>{formatDay(request.startDate)}</dd>
        </div>
        <div>
          <dt>Return by</dt>
          <dd>{formatDay(request.endDate)}</dd>
        </div>
      </dl>

      {late && (
        <p className="notice notice--stop" role="status">
          {late}
        </p>
      )}

      {request.decisionNote && (
        <div className="notice">
          <p className="notice__title">{request.status === "denied" ? "Reason from the Coordinator" : "Note from the Coordinator"}</p>
          <p>{request.decisionNote}</p>
        </div>
      )}

      <h2 className="section-title">Progress</h2>
      <StatusTimeline request={request} />

      <p className="page__meta">
        Status as of {formatTimestamp(new Date().toISOString())}. This page updates on its own when the depot
        changes your request.{" "}
        <Link href="/status">Look up a different code</Link>
      </p>
    </main>
  );
}
