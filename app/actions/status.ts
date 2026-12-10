"use server";
// Public status lookup (no login): tidy up the typed code, then go to its page.
import { redirect } from "next/navigation";
import { getPublicStatus } from "@/lib/requests";
import { normalizeTrackingCode } from "@/lib/tracking";

export type LookupState = { error: string | null; value: string };

export async function lookupStatus(_prev: LookupState, formData: FormData): Promise<LookupState> {
  const typed = String(formData.get("code") ?? "");
  const code = normalizeTrackingCode(typed);

  if (!code) {
    return { error: "Tracking codes look like LN-7K3QX9: LN, then 6 letters and numbers.", value: typed };
  }
  if (!getPublicStatus(code)) {
    return { error: `No request has the code ${code}. Check it against your confirmation and try again.`, value: typed };
  }
  redirect(`/status/${code}`); // throws: nothing after this runs
}
