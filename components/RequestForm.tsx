"use client";
// Public loan request form (no login). Client component: it validates in the
// browser for instant feedback, then calls the submitRequest server action,
// which runs the same validation again on the server.
import { useActionState, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { submitRequest, type SubmitState } from "@/app/actions/requests";
import { DEPARTMENTS, LOAN_RULES, type Equipment, type NewLoanRequest } from "@/lib/types";
import { localToday, validateLoanRequest, type FieldErrors, type NewLoanRequestInput } from "@/lib/validation";

type Field = keyof NewLoanRequest;

interface RequestFormProps {
  equipment: Pick<Equipment, "id" | "name" | "totalUnits">[];
}

const EMPTY: NewLoanRequestInput = {
  requesterName: "", requesterEmail: "", department: "", equipmentId: "",
  quantity: "1", purpose: "", startDate: "", endDate: "",
};

export default function RequestForm({ equipment }: RequestFormProps) {
  const [state, formAction, pending] = useActionState<SubmitState, FormData>(submitRequest, { status: "idle" });
  const [values, setValues] = useState<NewLoanRequestInput>(EMPTY);
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [showAll, setShowAll] = useState(false);
  const [editedSinceSubmit, setEditedSinceSubmit] = useState<Partial<Record<Field, boolean>>>({});
  const summaryRef = useRef<HTMLDivElement>(null);
  const today = localToday();

  const selected = equipment.find((e) => String(e.id) === values.equipmentId);
  const check = validateLoanRequest(values, selected?.totalUnits ?? null, today);
  const clientErrors: FieldErrors = check.ok ? {} : check.errors;
  const serverErrors: FieldErrors = state.status === "error" ? state.errors : {};

  /** The message to show under a field, if any. */
  function errorFor(field: Field): string | undefined {
    if (showAll || touched[field]) {
      if (clientErrors[field]) return clientErrors[field];
    }
    if (!editedSinceSubmit[field]) return serverErrors[field];
    return undefined;
  }

  function update(field: Field, value: string) {
    setValues((v) => ({ ...v, [field]: value }));
    setEditedSinceSubmit((e) => ({ ...e, [field]: true }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    setShowAll(true);
    if (!check.ok) {
      event.preventDefault(); // don't call the server action until the form is valid
      summaryRef.current?.focus();
      return;
    }
    setEditedSinceSubmit({}); // the server's answer is about these exact values
  }

  // The success screen comes from the action's state; reloading the page is
  // the simplest way to get a fresh, empty form.
  function startOver() {
    window.location.reload();
  }

  if (state.status === "success") {
    return (
      <div className="confirm" role="status">
        <h2 className="confirm__title">Request sent</h2>
        <p>Your request is waiting for the Equipment Coordinator to review it. Keep this tracking code to check its status:</p>
        <p className="confirm__code">{state.trackingCode}</p>
        <p>
          <Link className="button" href={`/status/${state.trackingCode}`}>
            Check this request&apos;s status
          </Link>
        </p>
        <p>
          <button type="button" className="link-button" onClick={startOver}>
            Request something else
          </button>
        </p>
      </div>
    );
  }

  const visibleErrors = (Object.keys(EMPTY) as Field[]).filter((f) => errorFor(f));
  const showSummary = (showAll && visibleErrors.length > 0) || state.status === "error";

  // Small helper so every field gets the same label / error / aria wiring.
  const describedBy = (field: Field, hint?: boolean) =>
    [hint ? `${field}-hint` : null, errorFor(field) ? `${field}-error` : null].filter(Boolean).join(" ") || undefined;
  const fieldProps = (field: Field, hint?: boolean) => ({
    id: field,
    name: field,
    value: values[field],
    "aria-invalid": errorFor(field) ? true : undefined,
    "aria-describedby": describedBy(field, hint),
    onBlur: () => setTouched((t) => ({ ...t, [field]: true })),
  });
  const errorText = (field: Field) =>
    errorFor(field) ? (
      <p id={`${field}-error`} className="field__error">
        {errorFor(field)}
      </p>
    ) : null;

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate className="form">
      {showSummary && (
        <div ref={summaryRef} tabIndex={-1} className="form__summary" role="alert">
          {visibleErrors.length > 0
            ? `${visibleErrors.length === 1 ? "1 field needs" : `${visibleErrors.length} fields need`} fixing before you can send this request.`
            : state.status === "error" && state.message}
        </div>
      )}

      <fieldset className="form__group">
        <legend>About you</legend>
        <div className="field">
          <label htmlFor="requesterName">Full name</label>
          <input type="text" autoComplete="name" maxLength={80} {...fieldProps("requesterName")}
            onChange={(e) => update("requesterName", e.target.value)} />
          {errorText("requesterName")}
        </div>
        <div className="field">
          <label htmlFor="requesterEmail">Email</label>
          <p id="requesterEmail-hint" className="field__hint">The Coordinator uses this if something changes or the item is overdue. It is never shown publicly.</p>
          <input type="email" autoComplete="email" {...fieldProps("requesterEmail", true)}
            onChange={(e) => update("requesterEmail", e.target.value)} />
          {errorText("requesterEmail")}
        </div>
        <div className="field">
          <label htmlFor="department">Department</label>
          <select {...fieldProps("department")} onChange={(e) => update("department", e.target.value)}>
            <option value="">Choose your department</option>
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
          {errorText("department")}
        </div>
      </fieldset>

      <fieldset className="form__group">
        <legend>What you need</legend>
        <div className="field">
          <label htmlFor="equipmentId">Item</label>
          <select {...fieldProps("equipmentId")} onChange={(e) => update("equipmentId", e.target.value)}>
            <option value="">Choose an item</option>
            {equipment.map((e) => (
              <option key={e.id} value={e.id}>{e.name}</option>
            ))}
          </select>
          {errorText("equipmentId")}
        </div>
        <div className="field field--short">
          <label htmlFor="quantity">How many</label>
          <p id="quantity-hint" className="field__hint">
            {selected ? `The depot owns ${selected.totalUnits}.` : "Choose an item to see how many the depot owns."}
          </p>
          <input type="number" inputMode="numeric" min={1} max={selected?.totalUnits} step={1}
            {...fieldProps("quantity", true)} onChange={(e) => update("quantity", e.target.value)} />
          {errorText("quantity")}
        </div>
        <div className="field">
          <label htmlFor="purpose">What it&apos;s for</label>
          <p id="purpose-hint" className="field__hint">The class, event or meeting, so the Coordinator can plan.</p>
          <textarea rows={3} maxLength={500} {...fieldProps("purpose", true)}
            onChange={(e) => update("purpose", e.target.value)} />
          {errorText("purpose")}
        </div>
      </fieldset>

      <fieldset className="form__group">
        <legend>When</legend>
        <p className="field__hint">Loans can be up to {LOAN_RULES.maxLoanDays} days. Pick up and return at the Equipment Depot.</p>
        <div className="form__row">
          <div className="field">
            <label htmlFor="startDate">Pick up on</label>
            <input type="date" min={today} {...fieldProps("startDate")} onChange={(e) => update("startDate", e.target.value)} />
            {errorText("startDate")}
          </div>
          <div className="field">
            <label htmlFor="endDate">Return by</label>
            <input type="date" min={values.startDate || today} {...fieldProps("endDate")}
              onChange={(e) => update("endDate", e.target.value)} />
            {errorText("endDate")}
          </div>
        </div>
      </fieldset>

      <button type="submit" className="button" disabled={pending}>
        {pending ? "Sending request…" : "Send request"}
      </button>
    </form>
  );
}
