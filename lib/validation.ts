// Validation rules for a new loan request, shared by the client form AND the
// server action, so both sides always apply exactly the same checks.
// No server code here: safe to import from a client component.
import { DEPARTMENTS, LOAN_RULES, type NewLoanRequest } from "@/lib/types";

/** One error message per field (only fields with a problem are present). */
export type FieldErrors = Partial<Record<keyof NewLoanRequest, string>>;

/** Raw form values: everything arrives as a string from a form. */
export type NewLoanRequestInput = Record<keyof NewLoanRequest, string>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Whole days from a to b (both YYYY-MM-DD). Uses UTC so DST never adds/loses a day. */
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

/** Today as YYYY-MM-DD in the local time zone of whoever runs this (browser or server). */
export function localToday(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * Checks a request. `maxUnits` is how many units the chosen item has
 * (the client knows it from the item list; the server reads it from the DB).
 * Returns the cleaned request, or the errors to show.
 */
export function validateLoanRequest(
  input: NewLoanRequestInput,
  maxUnits: number | null,
  today: string
): { ok: true; value: NewLoanRequest } | { ok: false; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const name = input.requesterName.trim();
  const email = input.requesterEmail.trim();
  const purpose = input.purpose.trim();
  const quantity = Number(input.quantity);
  const equipmentId = Number(input.equipmentId);
  const { startDate, endDate } = input;

  // 1. Name
  if (name.length < 2 || name.length > 80) errors.requesterName = "Enter your full name (2 to 80 characters).";

  // 2. Email format
  if (!EMAIL.test(email)) errors.requesterEmail = "Enter a valid email address, like name@mohawkcollege.ca.";

  // 3. Department from the fixed list
  if (!(DEPARTMENTS as readonly string[]).includes(input.department)) errors.department = "Choose your department.";

  // 4. Item chosen (the server also checks it exists and is lendable)
  if (!Number.isInteger(equipmentId) || equipmentId <= 0) errors.equipmentId = "Choose the item you want to borrow.";

  // 5. Quantity: whole number from 1 to the units the depot owns
  if (!Number.isInteger(quantity) || quantity < 1) {
    errors.quantity = "Enter how many you need (1 or more).";
  } else if (maxUnits !== null && quantity > maxUnits) {
    errors.quantity = `The depot owns ${maxUnits} of this item. Ask for ${maxUnits} or fewer.`;
  }

  // 6. Purpose
  if (purpose.length < 10 || purpose.length > 500) {
    errors.purpose = "Describe the class, event or meeting (10 to 500 characters).";
  }

  // 7. Start date: a real date, not in the past
  if (!ISO_DATE.test(startDate) || Number.isNaN(Date.parse(startDate))) {
    errors.startDate = "Choose the date you need it from.";
  } else if (startDate < today) {
    errors.startDate = "The start date has already passed. Choose today or a later date.";
  }

  // 8. End date on or after start  +  9. maximum loan length
  if (!ISO_DATE.test(endDate) || Number.isNaN(Date.parse(endDate))) {
    errors.endDate = "Choose the date you'll return it.";
  } else if (!errors.startDate && endDate < startDate) {
    errors.endDate = "The return date must be on or after the start date.";
  } else if (!errors.startDate && daysBetween(startDate, endDate) + 1 > LOAN_RULES.maxLoanDays) {
    errors.endDate = `Loans can be at most ${LOAN_RULES.maxLoanDays} days. Shorten the dates or make a second request later.`;
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      requesterName: name,
      requesterEmail: email.toLowerCase(),
      department: input.department as NewLoanRequest["department"],
      equipmentId,
      quantity,
      purpose,
      startDate,
      endDate,
    },
  };
}
