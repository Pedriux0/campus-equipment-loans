// Site-wide 404 page (any unknown URL). Rendering: STATIC.
import Link from "next/link";
import PageHeading from "@/components/PageHeading";

export default function NotFound() {
  return (
    <main id="content" className="page">
      <PageHeading
        eyebrow="EQUIPMENT DEPOT / 404"
        title="Page not found"
        lede="That page doesn't exist or has moved."
      />
      <p className="actions">
        <Link href="/" className="button button--primary">
          Back to the depot
        </Link>
        <Link href="/status">Check a request</Link>
      </p>
    </main>
  );
}
