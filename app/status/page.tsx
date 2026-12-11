// Public lookup page: enter a tracking code (no login).
// Rendering: STATIC (nothing here depends on data); the form uses a server action.
import type { Metadata } from "next";
import StatusLookupForm from "@/components/StatusLookupForm";
import PageHeading from "@/components/PageHeading";

export const metadata: Metadata = { title: "Check a request | Campus AV & Equipment Loans" };

export default function StatusLookupPage() {
  return (
    <main id="content" className="page">
      <PageHeading
        eyebrow="LOAN TRACKING / 01"
        title="Check a request"
        lede="Enter the tracking code from your confirmation to see whether your request is approved, ready for pickup or returned. No account needed."
      />
      <StatusLookupForm />
    </main>
  );
}
