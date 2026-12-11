"use server";
// Depot Staff server actions. Like every staff action these are public POST
// endpoints, so each one checks the caller's role (requireStaff) and
// re-validates its input. Depot Staff never approve or deny: that's the
// Coordinator's job (procedure doc: "Do not make approval decisions").
import { revalidatePath } from "next/cache";
import { getRequestById, markRequestPickedUp, markRequestReturned } from "@/lib/requests";
import { requireStaff } from "@/lib/staff";
import { formatDay } from "@/lib/format";
import { localToday } from "@/lib/validation";
import type { LoanStatus } from "@/lib/types";

export type DepotState = { error: string | null };

const MAX_NOTE = 300;

/** Reads and checks the fields both actions share. */
function readForm(formData: FormData): { id: number; note: string | null } | { error: string } {
  const id = Number(formData.get("requestId"));
  const note = String(formData.get("note") ?? "").trim();
  if (!Number.isInteger(id) || id <= 0) return { error: "That request couldn't be found. Reload the page." };
  if (note.length > MAX_NOTE) return { error: `Keep the note under ${MAX_NOTE} characters.` };
  return { id, note: note || null };
}

/** A clear message for a step that the lifecycle doesn't allow. */
function wrongStatus(status: LoanStatus | undefined, step: string): string {
  if (!status) return "That request couldn't be found. Reload the page.";
  const readable = status.replace("_", " ");
  return `Can't ${step}: this request is "${readable}". Reload to see its current state.`;
}

/** Every page that shows this request, refreshed on demand. */
function refreshPages(trackingCode: string) {
  revalidatePath(`/status/${trackingCode}`); // requester's public status page
  revalidatePath("/equipment"); // units out / available changes
  revalidatePath("/depot");
  revalidatePath("/coordinator"); // conflict flags count picked-up units
}

/** approved -> picked_up */
export async function markPickedUp(_prev: DepotState, formData: FormData): Promise<DepotState> {
  const staff = await requireStaff("depot");
  const input = readForm(formData);
  if ("error" in input) return input;

  const request = getRequestById(input.id);
  if (!request || request.status !== "approved") return { error: wrongStatus(request?.status, "mark it picked up") };
  // The unit may still be out with someone else before the booked dates.
  if (request.startDate > localToday()) {
    return { error: `Too early: this loan starts on ${formatDay(request.startDate)}. Hand it out on or after that day.` };
  }

  // The UPDATE re-checks the status, so two clicks at once can't both succeed.
  if (!markRequestPickedUp(input.id, staff.username, input.note)) {
    return { error: "This request changed in the meantime. Reload to see its current state." };
  }
  refreshPages(request.trackingCode);
  return { error: null };
}

/** picked_up -> returned */
export async function markReturned(_prev: DepotState, formData: FormData): Promise<DepotState> {
  const staff = await requireStaff("depot");
  const input = readForm(formData);
  if ("error" in input) return input;

  const request = getRequestById(input.id);
  if (!request || request.status !== "picked_up") return { error: wrongStatus(request?.status, "mark it returned") };

  if (!markRequestReturned(input.id, staff.username, input.note)) {
    return { error: "This request changed in the meantime. Reload to see its current state." };
  }
  refreshPages(request.trackingCode);
  return { error: null };
}
