// Shared pieces of the two read-only equipment API routes.
import "server-only";
import { getSettings } from "@/lib/settings";
import type { EquipmentAvailability } from "@/lib/types";

// Never let a browser or proxy cache an answer: the Coordinator can switch the
// API off at any moment and the very next request must see that.
const NO_STORE = { "Cache-Control": "no-store" };

/** Returns a 503 response if the Coordinator turned the API off, otherwise null. */
export function apiDisabledResponse(): Response | null {
  if (getSettings().apiEnabled) return null;
  return Response.json(
    { error: "The equipment API is currently disabled by the Equipment Coordinator." },
    { status: 503, headers: NO_STORE }
  );
}

/** What the API exposes per item: public catalog data only (no loan or requester data). */
function toApiItem(item: EquipmentAvailability) {
  return {
    id: item.id,
    name: item.name,
    category: item.category,
    description: item.description,
    totalUnits: item.totalUnits,
    unitsAvailableToday: item.unitsAvailable,
  };
}

/** A 200 JSON response with a list of items. */
export function equipmentResponse(items: EquipmentAvailability[], extra: Record<string, unknown> = {}): Response {
  return Response.json(
    { ...extra, count: items.length, generatedAt: new Date().toISOString(), equipment: items.map(toApiItem) },
    { headers: NO_STORE }
  );
}
