// Depot area: hand out approved equipment and take it back in.
// Rendering: DYNAMIC (force-dynamic). It's a live work list, and it reads
// the signed-in user's session on every request.
import type { Metadata } from "next";
import Link from "next/link";
import DepotCard from "@/components/DepotCard";
import StaffBar from "@/components/StaffBar";
import { campusDayOf, formatDay, formatTimestamp } from "@/lib/format";
import { getDepotLists, getRecentReturns } from "@/lib/requests";
import { requireStaff } from "@/lib/staff";
import { localToday } from "@/lib/validation";
import PageHeading from "@/components/PageHeading";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Depot | Campus AV & Equipment Loans" };

export default async function DepotPage() {
  const staff = await requireStaff("depot"); // redirects to /login unless signed in as Depot Staff
  const today = localToday();
  const { readyForPickup, outOnLoan } = getDepotLists(today);
  const recent = getRecentReturns(8);
  const overdue = outOnLoan.filter((i) => i.daysLate > 0).length;
  const dueToday = readyForPickup.filter((i) => i.canPickUpToday).length;

  return (
    <main id="content" className="page page--wide">
      <StaffBar staff={staff} />
      <PageHeading
        eyebrow="DEPOT STAFF / 01"
        title="Pickups and returns"
        lede={`${dueToday} ready to hand out today, ${outOnLoan.length} out on loan${overdue > 0 ? `, ${overdue} overdue` : ""}. Approving and denying stays with the Coordinator.`}
      />

      <h2 className="section-title" id="pickup">
        Ready for pickup ({readyForPickup.length})
      </h2>
      {readyForPickup.length === 0 ? (
        <p className="empty">Nothing approved is waiting to be collected.</p>
      ) : (
        <ol className="queue" aria-labelledby="pickup">
          {readyForPickup.map((item) => (
            <DepotCard key={item.request.id} item={item} step="pickup" />
          ))}
        </ol>
      )}

      <h2 className="section-title" id="out">
        Out on loan ({outOnLoan.length})
      </h2>
      {outOnLoan.length === 0 ? (
        <p className="empty">No equipment is out right now.</p>
      ) : (
        <ol className="queue" aria-labelledby="out">
          {outOnLoan.map((item) => (
            <DepotCard key={item.request.id} item={item} step="return" />
          ))}
        </ol>
      )}

      <h2 className="section-title">Recently returned</h2>
      {recent.length === 0 ? (
        <p className="empty">No returns yet.</p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Code</th>
              <th scope="col">Item</th>
              <th scope="col">Requester</th>
              <th scope="col">Due</th>
              <th scope="col">Returned</th>
            </tr>
          </thead>
          <tbody>
            {recent.map((r) => {
              // "Returned late" is derived: returned on a day after the end date.
              const late = r.returnedAt !== null && campusDayOf(r.returnedAt) > r.endDate;
              return (
                <tr key={r.id}>
                  <td>
                    <Link href={`/status/${r.trackingCode}`}>{r.trackingCode}</Link>
                  </td>
                  <td>{r.equipmentName}</td>
                  <td>{r.requesterName}</td>
                  <td>{formatDay(r.endDate)}</td>
                  <td>
                    {formatTimestamp(r.returnedAt)}
                    {late && <strong className="late-tag"> late</strong>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </main>
  );
}
