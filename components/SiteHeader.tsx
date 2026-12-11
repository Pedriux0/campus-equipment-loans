import Link from "next/link";

// Site header. Deliberately session-free (see StaffBar for the signed-in strip).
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
            {/* Static link only: the header never reads the session, so public pages stay static. */}
            <Link href="/login">Staff sign in</Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}
