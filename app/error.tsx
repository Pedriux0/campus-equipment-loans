"use client";
// Shown if a page throws while rendering (e.g. the database file is missing).
// Error boundaries must be client components. It never shows the error's
// details to the visitor: those stay in the server log.
import Link from "next/link";
import PageHeading from "@/components/PageHeading";

interface ErrorPageProps {
  retry: () => void; // re-fetches and re-renders the page (Next 16.3+; replaces reset)
}

export default function ErrorPage({ retry }: ErrorPageProps) {
  return (
    <main id="content" className="page">
      <PageHeading
        eyebrow="EQUIPMENT DEPOT / ERROR"
        title="Something went wrong"
        lede="The page couldn't load. Try again in a moment."
      />
      <p className="actions">
        <button type="button" className="button button--primary" onClick={retry}>
          Try again
        </button>
        <Link href="/">Back to the depot</Link>
      </p>
    </main>
  );
}
