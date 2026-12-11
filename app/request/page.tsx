// Public "request equipment" page (no login).
// Rendering: STATIC with time-based revalidation, like the catalog. The server
// part only supplies the list of lendable items; the form itself is a client
// component that sends the request through a server action.
import type { Metadata } from "next";
import { getCatalog } from "@/lib/equipment";
import RequestForm from "@/components/RequestForm";
import PageHeading from "@/components/PageHeading";

export const revalidate = 60;

export const metadata: Metadata = { title: "Request equipment | Campus AV & Equipment Loans" };

export default function RequestPage() {
  // Only what the form needs goes to the browser.
  const equipment = getCatalog().map(({ id, name, totalUnits }) => ({ id, name, totalUnits }));

  return (
    <main id="content" className="page">
      <PageHeading
        eyebrow="EQUIPMENT DEPOT / REQUEST FORM"
        title="Request equipment"
        lede="Tell the Equipment Coordinator what you need and when. You'll get a tracking code to check whether it's approved. No account needed."
      />
      <RequestForm equipment={equipment} />
    </main>
  );
}
