"use client";
// Lookup form for /status. Client component only so it can show the server
// action's error message next to the field.
import { useActionState } from "react";
import { lookupStatus, type LookupState } from "@/app/actions/status";

export default function StatusLookupForm() {
  const [state, formAction, pending] = useActionState<LookupState, FormData>(lookupStatus, { error: null, value: "" });

  return (
    <form action={formAction} className="form lookup">
      <div className="field">
        <label htmlFor="code">Tracking code</label>
        <p id="code-hint" className="field__hint">It&apos;s on the confirmation you saw after sending your request.</p>
        <div className="lookup__row">
          <input
            id="code"
            name="code"
            defaultValue={state.value}
            key={state.value} /* keep what they typed after an error */
            placeholder="LN-7K3QX9"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            required
            aria-invalid={state.error ? true : undefined}
            aria-describedby={state.error ? "code-hint code-error" : "code-hint"}
          />
          <button type="submit" className="button" disabled={pending}>
            {pending ? "Checking…" : "Check status"}
          </button>
        </div>
        {state.error && (
          <p id="code-error" className="field__error" role="alert">
            {state.error}
          </p>
        )}
      </div>
    </form>
  );
}
