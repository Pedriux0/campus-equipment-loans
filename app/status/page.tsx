// Public lookup page: enter a tracking code (no login).
// Rendering: STATIC (nothing here depends on data); the form uses a server action.
import type { Metadata } from "next";
import StatusLookupForm from "@/components/StatusLookupForm";

export const metadata: Metadata = { title: "Check a request | Campus AV & Equipment Loans" };

export default function StatusLookupPage() {
  return (
    <main id="content" className="page">
      <h1 className="page__title">Check a request</h1>
      <p className="page__lede">
        Enter the tracking code from your confirmation to see whether your request is approved, ready for pickup or
        returned. No account needed.
      </p>
      <StatusLookupForm />
    </main>
  );
}
