"use server";
// Server actions for the request lifecycle. Each one is a public POST endpoint,
// so every input is validated here again, never trusted from the browser.
import { revalidatePath } from "next/cache";
import { getActiveEquipment } from "@/lib/equipment";
import { createRequest } from "@/lib/requests";
import { localToday, validateLoanRequest, type FieldErrors, type NewLoanRequestInput } from "@/lib/validation";

export type SubmitState =
  | { status: "idle" }
  | { status: "error"; errors: FieldErrors; message: string }
  | { status: "success"; trackingCode: string };

const FIELDS: (keyof NewLoanRequestInput)[] = [
  "requesterName", "requesterEmail", "department", "equipmentId", "quantity", "purpose", "startDate", "endDate",
];

/** Requester submits a new loan request (no login). Used with useActionState. */
export async function submitRequest(_prev: SubmitState, formData: FormData): Promise<SubmitState> {
  // Read every field as a string; a missing field becomes "" and fails validation.
  const input = Object.fromEntries(
    FIELDS.map((f) => [f, String(formData.get(f) ?? "")])
  ) as NewLoanRequestInput;

  // Server-only checks: the item must exist and be lendable right now.
  const item = getActiveEquipment(Number(input.equipmentId));
  const result = validateLoanRequest(input, item?.totalUnits ?? null, localToday());
  if (!result.ok || !item) {
    const errors = result.ok ? {} : result.errors;
    if (!item && !errors.equipmentId) errors.equipmentId = "That item can't be borrowed right now. Choose another.";
    return { status: "error", errors, message: "Fix the highlighted fields and send the request again." };
  }

  const trackingCode = createRequest(result.value);

  // On-demand revalidation: refresh pages built from request data now,
  // instead of waiting for their time-based revalidation.
  revalidatePath("/coordinator"); // the Coordinator's queue (Milestone 6)
  revalidatePath("/status/[code]", "page"); // public status pages (Milestone 5)

  return { status: "success", trackingCode };
}
