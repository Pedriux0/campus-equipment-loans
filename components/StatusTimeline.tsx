// The request lifecycle as numbered steps (it IS a sequence):
// Submitted -> Decision -> Picked up -> Returned. Typed props via an interface.
import type { PublicLoanStatus } from "@/lib/types";

interface StatusTimelineProps {
  request: PublicLoanStatus;
}

type Step = { label: string; detail: string | null; state: "done" | "current" | "todo" | "stopped" };

/** ISO timestamp -> "Dec 10, 2026, 3:28 p.m." in campus time. */
export function formatTimestamp(iso: string | null): string | null {
  if (!iso) return null;
  return new Date(iso).toLocaleString("en-CA", { timeZone: "America/Toronto", dateStyle: "medium", timeStyle: "short" });
}

function steps(r: PublicLoanStatus): Step[] {
  const submitted: Step = { label: "Request sent", detail: formatTimestamp(r.createdAt), state: "done" };

  if (r.status === "denied") {
    return [submitted, { label: "Not approved", detail: formatTimestamp(r.decidedAt), state: "stopped" }];
  }

  // Index of the current status in the lifecycle: 0 pending, 1 approved, 2 picked up, 3 returned.
  const order = ["pending", "approved", "picked_up", "returned"] as const;
  const reached = order.indexOf(r.status as (typeof order)[number]);
  // Step k (1 = decision, 2 = pickup, 3 = return) is done once the status reaches k,
  // and is the current step when the status is one before it.
  const stateOf = (k: number): Step["state"] => (reached >= k ? "done" : reached === k - 1 ? "current" : "todo");

  return [
    submitted,
    {
      label: reached >= 1 ? "Approved by the Coordinator" : "Waiting for the Coordinator to review",
      detail: formatTimestamp(r.decidedAt),
      state: stateOf(1),
    },
    { label: "Picked up from the depot", detail: formatTimestamp(r.pickedUpAt), state: stateOf(2) },
    { label: "Returned to the depot", detail: formatTimestamp(r.returnedAt), state: stateOf(3) },
  ];
}

export default function StatusTimeline({ request }: StatusTimelineProps) {
  return (
    <ol className="timeline">
      {steps(request).map((s) => (
        <li key={s.label} className={`timeline__step timeline__step--${s.state}`} aria-current={s.state === "current" ? "step" : undefined}>
          <span className="timeline__label">{s.label}</span>
          {s.detail && <span className="timeline__detail">{s.detail}</span>}
        </li>
      ))}
    </ol>
  );
}
