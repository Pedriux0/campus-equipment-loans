"use server";
// Coordinator-only setting: turn the public equipment API on or off.
// Server actions are public POST endpoints, so the role is checked HERE,
// not just on the page that shows the button.
import { revalidatePath } from "next/cache";
import { setApiEnabled } from "@/lib/settings";
import { requireStaff } from "@/lib/staff";

export async function setApiAccess(formData: FormData): Promise<void> {
  await requireStaff("coordinator");

  // Accept only the two exact values; anything else is ignored.
  const value = formData.get("apiEnabled");
  if (value !== "1" && value !== "0") return;

  setApiEnabled(value === "1");
  // The API routes are dynamic (they read the setting on every request), so
  // only the settings page itself needs refreshing.
  revalidatePath("/coordinator/settings");
}
