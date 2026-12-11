"use client";
// Approve / Deny buttons for one pending request. The decision only happens
// when the Coordinator clicks one of these buttons.
import { useActionState } from "react";
import { decide, type DecisionState } from "@/app/actions/coordinator";

interface DecisionFormProps {
  requestId: number;
  trackingCode: string;
  hasConflict: boolean;
}

export default function DecisionForm({ requestId, trackingCode, hasConflict }: DecisionFormProps) {
  const [state, formAction, pending] = useActionState<DecisionState, FormData>(decide, { error: null });
  const noteId = `note-${trackingCode}`;
  const errorId = `decision-error-${trackingCode}`;

  return (
    <form action={formAction} className="decision">
      <input type="hidden" name="requestId" value={requestId} />
      <label htmlFor={noteId} className="decision__label">
        Note to the requester <span className="decision__optional">(required to deny, shown on their status page)</span>
      </label>
      <textarea
        id={noteId}
        name="note"
        rows={2}
        maxLength={500}
        aria-invalid={state.error ? true : undefined}
        aria-describedby={state.error ? errorId : undefined}
      />
      {state.error && (
        <p id={errorId} className="field__error" role="alert">
          {state.error}
        </p>
      )}
      <div className="decision__buttons">
        <button
          type="submit"
          name="decision"
          value="approve"
          className={hasConflict ? "button button--warn" : "button"}
          disabled={pending}
        >
          {hasConflict ? "Approve anyway" : "Approve"}
        </button>
        <button type="submit" name="decision" value="deny" className="button button--stop" disabled={pending}>
          Deny
        </button>
      </div>
    </form>
  );
}
