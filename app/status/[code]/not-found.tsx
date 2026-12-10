import Link from "next/link";
import StatusLookupForm from "@/components/StatusLookupForm";

// Shown when a tracking code is malformed or doesn't exist.
export default function StatusNotFound() {
  return (
    <main id="content" className="page">
      <h1 className="page__title">We couldn&apos;t find that request</h1>
      <p className="page__lede">
        Check the code on your confirmation. It looks like LN-7K3QX9. If you just sent your request, use the link on
        the confirmation screen.
      </p>
      <StatusLookupForm />
      <p>
        <Link href="/request">Send a new request</Link>
      </p>
    </main>
  );
}
