// Site header: brand mark + main navigation.
// Deliberately session-free (see StaffBar for the signed-in strip), so public
// pages stay static. The nav is a tiny client component only to highlight the
// current page; that doesn't make pages dynamic.
import Link from "next/link";
import MainNav from "@/components/MainNav";

/** The depot's logo mark (from the Figma design). Decorative. */
function BrandMark() {
  return (
    <svg className="brand__mark" viewBox="0 0 44 44" aria-hidden="true">
      <path fill="currentColor" d="M0 0h34l10 10v34H10L0 34Z" />
      <path
        fill="#0c1516"
        d="m22 7 14 8v14l-14 8-14-8V15l14-8Zm0 4.6-9.9 5.7 9.9 5.8 9.9-5.8-9.9-5.7Zm-10 9.1v6l8 4.6v-6l-8-4.6Zm20 0-8 4.6v6l8-4.6v-6Z"
      />
      <path fill="#0c1516" d="m18.6 17.1 3.4-2 3.4 2-3.4 2Z" />
    </svg>
  );
}

export default function SiteHeader() {
  return (
    <header className="site-header">
      <Link href="/" className="brand" aria-label="Campus Equipment Depot home">
        <BrandMark />
        <span className="brand__copy">
          <strong>CAMPUS</strong>
          <small>EQUIPMENT DEPOT</small>
        </span>
      </Link>
      <MainNav />
    </header>
  );
}
