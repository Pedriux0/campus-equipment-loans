// Coordinator area: the queue of pending requests and recent decisions.
// Rendering: DYNAMIC (force-dynamic). A staff work queue must always show live
// data, and from Milestone 9 it reads the logged-in user's session per request.
import type { Metadata } from "next";
import Link from "next/link";
import QueueCard from "@/components/QueueCard";
import { formatTimestamp } from "@/lib/format";
import { getCoordinatorQueue, getRecentDecisions } from "@/lib/requests";
import { requireStaff } from "@/lib/staff";
import { localToday } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Coordinator | Campus AV & Equipment Loans" };

export default async function CoordinatorPage() {
  const staff = await requireStaff("coordinator"); // Milestone 9: redirects to login if not a Coordinator
  const queue = getCoordinatorQueue(localToday());
  const recent = getRecentDecisions(8);
  const conflicts = queue.filter((q) => q.hasConflict).length;

  return (
    <main id="content" className="page page--wide">
      <div className="page__head">
        <h1 className="page__title">Requests to review</h1>
        <Link href="/coordinator/settings">Settings (API access)</Link>
      </div>
      <p className="page__lede">
        Signed in as {staff.displayName}.{" "}
        {queue.length === 0
          ? "Nothing is waiting for a decision."
          : `${queue.length} waiting for a decision${conflicts ? `, ${conflicts} with a scheduling conflict` : ""}. The flags are there to help; the decision is yours.`}
      </p>

      {queue.length === 0 ? (
        <p className="empty">New requests appear here as soon as they&apos;re sent.</p>
      ) : (
        <ol className="queue">
          {queue.map((item) => (
            <QueueCard key={item.request.id} item={item} />
          ))}
        </ol>
      )}

      <h2 className="section-title">Recent decisions</h2>
      {recent.length === 0 ? (
        <p className="empty">No decisions yet.</p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Code</th>
              <th scope="col">Item</th>
              <th scope="col">Department</th>
              <th scope="col">Decision</th>
              <th scope="col">Note</th>
              <th scope="col">When</th>
            </tr>
          </thead>
          <tbody>
            {recent.map((r) => (
              <tr key={r.id}>
                <td>
                  <Link href={`/status/${r.trackingCode}`}>{r.trackingCode}</Link>
                </td>
                <td>{r.equipmentName}</td>
                <td>{r.department}</td>
                <td>{r.status === "denied" ? "Denied" : "Approved"}</td>
                <td>{r.decisionNote ?? ""}</td>
                <td>{formatTimestamp(r.decidedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
