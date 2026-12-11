"use client";
// The single button (plus optional internal note) that moves a loan one step:
// "Mark picked up" or "Mark returned". Typed props via an interface.
import { useActionState } from "react";
import { markPickedUp, markReturned, type DepotState } from "@/app/actions/depot";

interface DepotActionFormProps {
  requestId: number;
  trackingCode: string;
  step: "pickup" | "return";
  disabledReason?: string; // e.g. "Pickup starts Fri, Dec 12" — shows why the button is off
}

export default function DepotActionForm({ requestId, trackingCode, step, disabledReason }: DepotActionFormProps) {
  const action = step === "pickup" ? markPickedUp : markReturned;
  const [state, formAction, pending] = useActionState<DepotState, FormData>(action, { error: null });
  const noteId = `depot-note-${step}-${trackingCode}`;
  const errorId = `depot-error-${step}-${trackingCode}`;
  const hintId = `depot-hint-${step}-${trackingCode}`;

  return (
    <form action={formAction} className="depot-action">
      <input type="hidden" name="requestId" value={requestId} />
      <label htmlFor={noteId} className="depot-action__label">
        Internal note <span className="decision__optional">(optional, staff only)</span>
      </label>
      <input
        id={noteId}
        name="note"
        type="text"
        maxLength={300}
        placeholder={step === "pickup" ? "e.g. checked ID, cables included" : "e.g. returned with scratched lens cap"}
        aria-invalid={state.error ? true : undefined}
        aria-describedby={state.error ? errorId : undefined}
      />
      <button
        type="submit"
        className="button"
        disabled={pending || Boolean(disabledReason)}
        aria-describedby={disabledReason ? hintId : undefined}
      >
        {pending ? "Saving…" : step === "pickup" ? "Mark picked up" : "Mark returned"}
      </button>
      {disabledReason && (
        <p id={hintId} className="depot-action__hint">
          {disabledReason}
        </p>
      )}
      {state.error && (
        <p id={errorId} className="field__error" role="alert">
          {state.error}
        </p>
      )}
    </form>
  );
}
