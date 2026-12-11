// One loan on the Depot's lists: who collects it, what, when, any lateness flag,
// and the button for the next step. Typed props via an interface.
import DepotActionForm from "@/components/DepotActionForm";
import { formatDay, formatTimestamp } from "@/lib/format";
import type { DepotItem } from "@/lib/types";

interface DepotCardProps {
  item: DepotItem;
  step: "pickup" | "return";
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export default function DepotCard({ item, step }: DepotCardProps) {
  const r = item.request;

  // Lateness is worked out from the dates on every load, never stored.
  let flag: { tone: "warn" | "stop"; text: string } | null = null;
  if (step === "pickup" && item.daysLate > 0) {
    flag = { tone: "warn", text: `Pickup was due ${plural(item.daysLate, "day")} ago (${formatDay(r.startDate)}).` };
  }
  if (step === "return" && item.daysLate > 0) {
    flag = { tone: "stop", text: `Overdue by ${plural(item.daysLate, "day")}: was due back ${formatDay(r.endDate)}. The Coordinator follows up.` };
  }

  return (
    <li className={`queue-card${step === "return" && item.daysLate > 0 ? " queue-card--overdue" : ""}`}>
      <div className="queue-card__head">
        <h3 className="queue-card__title">
          {r.equipmentName}
          {r.quantity > 1 && ` × ${r.quantity}`}
        </h3>
        <span className="queue-card__code">{r.trackingCode}</span>
      </div>

      {/* "Confirm the item and requester" (procedure doc, Step 3) */}
      <dl className="queue-card__facts">
        <div>
          <dt>Who</dt>
          <dd>
            {r.requesterName}, {r.department}
          </dd>
        </div>
        <div>
          <dt>Dates</dt>
          <dd>
            {formatDay(r.startDate)} to {formatDay(r.endDate)}
          </dd>
        </div>
        {step === "return" && (
          <div>
            <dt>Out since</dt>
            <dd>
              {formatTimestamp(r.pickedUpAt)} (by {r.pickedUpBy})
            </dd>
          </div>
        )}
        {r.depotNote && (
          <div>
            <dt>Notes</dt>
            <dd className="depot-note">{r.depotNote}</dd>
          </div>
        )}
      </dl>

      {flag && (
        <p className={`flag flag--${flag.tone}`} role="note">
          {flag.text}
        </p>
      )}

      <DepotActionForm
        requestId={r.id}
        trackingCode={r.trackingCode}
        step={step}
        disabledReason={step === "pickup" && !item.canPickUpToday ? `Can be handed out from ${formatDay(r.startDate)}.` : undefined}
      />
    </li>
  );
}
