// Public equipment catalog.
// Rendering: STATIC with time-based revalidation (ISR). The HTML is generated at
// build time from SQLite, served as a static file, and regenerated in the
// background at most once every 60 seconds. Server actions in later milestones
// also call revalidatePath("/equipment") so changes appear immediately.
import type { Metadata } from "next";
import Link from "next/link";
import { getCatalog } from "@/lib/equipment";
import EquipmentLabel from "@/components/EquipmentLabel";
import type { EquipmentAvailability } from "@/lib/types";
import PageHeading from "@/components/PageHeading";

export const revalidate = 60;

export const metadata: Metadata = { title: "Equipment | Campus AV & Equipment Loans" };

function groupByCategory(items: EquipmentAvailability[]): [string, EquipmentAvailability[]][] {
  const groups = new Map<string, EquipmentAvailability[]>();
  for (const item of items) {
    groups.set(item.category, [...(groups.get(item.category) ?? []), item]);
  }
  return [...groups.entries()];
}

/** "Projection & Display" -> "projection-display" (ids can't contain spaces). */
function slug(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export default function EquipmentPage() {
  const items = getCatalog();
  const groups = groupByCategory(items);
  // Shows when this static page was generated, which makes revalidation visible.
  const generatedAt = new Date().toLocaleString("en-CA", {
    timeZone: "America/Toronto",
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <main id="content" className="page">
      <PageHeading
        eyebrow="EQUIPMENT DEPOT / CATALOG"
        title="Equipment you can borrow"
        lede="Everything the campus depot lends to staff and faculty. Each square is one unit: filled squares are in the depot today, hollow ones are out on loan."
      />

      {groups.length === 0 ? (
        <p className="empty">No equipment is available to borrow right now. Check back later.</p>
      ) : (
        groups.map(([category, list]) => (
          <section key={category} className="shelf" aria-labelledby={`cat-${slug(category)}`}>
            <h2 id={`cat-${slug(category)}`} className="shelf__title">
              {category}
            </h2>
            <ul className="shelf__list">
              {list.map((item) => (
                <EquipmentLabel key={item.id} item={item} />
              ))}
            </ul>
          </section>
        ))
      )}

      <p>
        <Link href="/request" className="button">
          Request equipment
        </Link>
      </p>

      <p className="page__meta">Availability as of {generatedAt}. This page refreshes at least once a minute.</p>
    </main>
  );
}
