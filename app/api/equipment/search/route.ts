// GET /api/equipment/search?q=mic&category=Audio — equipment filtered by query parameters (read-only).
// Rendering: DYNAMIC (depends on the query string and the on/off setting).
import type { NextRequest } from "next/server";
import { apiDisabledResponse, equipmentResponse } from "@/lib/api";
import { searchCatalog } from "@/lib/equipment";

export const dynamic = "force-dynamic";

const MAX_PARAM = 100;

export async function GET(request: NextRequest) {
  const disabled = apiDisabledResponse(); // checked FIRST, before reading any data
  if (disabled) return disabled;

  const params = request.nextUrl.searchParams;
  const q = params.get("q");
  const category = params.get("category");

  // Validate the query string like any other untrusted input.
  if (!q?.trim() && !category?.trim()) {
    return Response.json(
      { error: "Add a filter: ?q=<text> and/or ?category=<name>. For everything use /api/equipment." },
      { status: 400 }
    );
  }
  if ((q?.length ?? 0) > MAX_PARAM || (category?.length ?? 0) > MAX_PARAM) {
    return Response.json({ error: `Filters must be ${MAX_PARAM} characters or fewer.` }, { status: 400 });
  }

  return equipmentResponse(searchCatalog(q, category), { query: { q, category } });
}
