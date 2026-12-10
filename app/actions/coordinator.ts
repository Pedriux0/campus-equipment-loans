"use server";
// Coordinator server actions. Each one is a public POST endpoint, so it checks
// who is calling (requireStaff) and re-validates its input itself.
import { revalidatePath } from "next/cache";
import { decideRequest } from "@/lib/requests";
import { requireStaff } from "@/lib/staff";

export type DecisionState = { error: string | null };

const MAX_NOTE = 500;

/**
 * Approve or deny ONE request. This is always a deliberate click by the
 * Coordinator: nothing in the app approves or denies automatically.
 */
export async function decide(_prev: DecisionState, formData: FormData): Promise<DecisionState> {
  const staff = await requireStaff("coordinator");

  const id = Number(formData.get("requestId"));
  const decision = formData.get("decision");
  const note = String(formData.get("note") ?? "").trim();

  if (!Number.isInteger(id) || id <= 0) return { error: "That request couldn't be found. Reload the page." };
  if (decision !== "approve" && decision !== "deny") return { error: "Choose Approve or Deny." };
  if (decision === "deny" && note.length < 5) {
    return { error: "Write a short reason before denying. The requester sees it on their status page." };
  }
  if (note.length > MAX_NOTE) return { error: `Keep the note under ${MAX_NOTE} characters.` };

  const trackingCode = decideRequest(id, decision === "approve" ? "approved" : "denied", note || null, staff.username);
  if (!trackingCode) {
    return { error: "This request was already decided (maybe in another tab). Reload to see its current status." };
  }

  // On-demand revalidation: every page that shows this request updates now.
  revalidatePath(`/status/${trackingCode}`); // the requester's public status page
  revalidatePath("/equipment"); // an approval can change today's availability
  revalidatePath("/coordinator");
  revalidatePath("/depot"); // approved requests appear in the Depot's pickup list (Milestone 7)
  return { error: null };
}
