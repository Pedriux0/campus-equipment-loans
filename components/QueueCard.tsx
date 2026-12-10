// One pending request in the Coordinator's queue: the request, the flags that
// help decide, and the Approve / Deny form. Typed props via an interface.
import DecisionForm from "@/components/DecisionForm";
import { formatDay, formatTimestamp } from "@/lib/format";
import type { CoordinatorQueueItem, OverlappingRequest } from "@/lib/types";

interface QueueCardProps {
  item: CoordinatorQueueItem;
}

function describe(o: OverlappingRequest): string {
  const state = o.status === "picked_up" ? "out now" : o.status;
  return `${o.trackingCode} (${o.department}, ${o.quantity} unit${o.quantity > 1 ? "s" : ""}, ${formatDay(o.startDate)} to ${formatDay(o.endDate)}, ${state})`;
}

export default function QueueCard({ item }: QueueCardProps) {
  const r = item.request;
  const flags: { tone: "stop" | "warn" | "info"; text: string }[] = [];

  if (item.hasConflict) {
    flags.push({
      tone: "stop",
      text: `Scheduling conflict: ${item.unitsAlreadyOut} of ${item.totalUnits} unit${item.totalUnits > 1 ? "s are" : " is"} already booked on these dates. Approving would need ${item.unitsAlreadyOut + r.quantity}. Booked by ${item.conflicts.map(describe).join("; ")}.`,
    });
  } else if (item.conflicts.length > 0) {
    flags.push({ tone: "info", text: `Fits: ${item.unitsAlreadyOut} of ${item.totalUnits} units booked on these dates by ${item.conflicts.map(describe).join("; ")}.` });
  }
  if (item.competing.length > 0) {
    flags.push({ tone: "warn", text: `Also requested for overlapping dates by ${item.competing.map(describe).join("; ")}.` });
  }
  if (item.isLongLoan) flags.push({ tone: "warn", text: `Long loan: ${item.loanDays} days.` });
  if (item.startHasPassed) flags.push({ tone: "stop", text: `The pickup date (${formatDay(r.startDate)}) has already passed.` });
  flags.push({
    tone: item.departmentActiveLoans >= 3 ? "warn" : "info",
    text: `${r.department} has ${item.departmentActiveLoans} active loan${item.departmentActiveLoans === 1 ? "" : "s"} right now.`,
  });

  return (
    <li className="queue-card">
      <div className="queue-card__head">
        <h3 className="queue-card__title">
          {r.equipmentName}
          {r.quantity > 1 && ` × ${r.quantity}`}
        </h3>
        <span className="queue-card__code">{r.trackingCode}</span>
      </div>

      <dl className="queue-card__facts">
        <div>
          <dt>When</dt>
          <dd>
            {formatDay(r.startDate)} to {formatDay(r.endDate)} ({item.loanDays} day{item.loanDays > 1 ? "s" : ""})
          </dd>
        </div>
        <div>
          <dt>Who</dt>
          <dd>
            {r.requesterName}, {r.department} (<a href={`mailto:${r.requesterEmail}`}>{r.requesterEmail}</a>)
          </dd>
        </div>
        <div>
          <dt>For</dt>
          <dd>{r.purpose}</dd>
        </div>
        <div>
          <dt>Sent</dt>
          <dd>{formatTimestamp(r.createdAt)}</dd>
        </div>
      </dl>

      <ul className="flags" aria-label="Things to check before deciding">
        {flags.map((f) => (
          <li key={f.text} className={`flag flag--${f.tone}`}>
            {f.text}
          </li>
        ))}
      </ul>

      <DecisionForm requestId={r.id} trackingCode={r.trackingCode} hasConflict={item.hasConflict} />
    </li>
  );
}
