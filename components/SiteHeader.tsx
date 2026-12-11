import Link from "next/link";

// Links are added here as each public page is built.
export default function SiteHeader() {
  return (
    <header className="site-header">
      <Link href="/" className="site-header__brand">
        Campus Equipment Depot
      </Link>
      <nav aria-label="Main">
        <ul className="site-header__nav">
          <li>
            <Link href="/equipment">Equipment</Link>
          </li>
          <li>
            <Link href="/request">Request equipment</Link>
          </li>
          <li>
            <Link href="/status">Check a request</Link>
          </li>
          <li>
            <Link href="/coordinator">Coordinator</Link>
          </li>
          <li>
            <Link href="/depot">Depot</Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}
