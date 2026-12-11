// GET /api/equipment — the full equipment collection as JSON (read-only).
// An extra for a hypothetical kiosk: no page of ours depends on it.
// Rendering: DYNAMIC. It must re-check the on/off setting on every request,
// so it can never be served from a cache.
import { apiDisabledResponse, equipmentResponse } from "@/lib/api";
import { getCatalog } from "@/lib/equipment";

export const dynamic = "force-dynamic";

// Only GET is exported, so POST / PUT / DELETE get "405 Method Not Allowed".
export async function GET() {
  const disabled = apiDisabledResponse(); // checked FIRST, before reading any data
  if (disabled) return disabled;
  return equipmentResponse(getCatalog());
}
