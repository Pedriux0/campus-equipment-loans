import Link from "next/link";
import StatusLookupForm from "@/components/StatusLookupForm";
import PageHeading from "@/components/PageHeading";

// Shown when a tracking code is malformed or doesn't exist.
export default function StatusNotFound() {
  return (
    <main id="content" className="page">
      <PageHeading
        eyebrow="LOAN TRACKING / NOT FOUND"
        title="We couldn't find that request"
        lede="Check the code on your confirmation. It looks like LN-7K3QX9. If you just sent your request, use the link on the confirmation screen."
      />
      <StatusLookupForm />
      <p>
        <Link href="/request">Send a new request</Link>
      </p>
    </main>
  );
}
