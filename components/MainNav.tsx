"use client";
// Main navigation links. Client component only so usePathname() can mark the
// current page (aria-current="page" + highlighted style).
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/equipment", label: "Equipment" },
  { href: "/request", label: "Request equipment" },
  { href: "/status", label: "Check a request" },
  { href: "/login", label: "Staff sign in" },
] as const;

export default function MainNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main">
      <ul className="site-header__nav">
        {LINKS.map((l) => {
          const current = pathname === l.href || pathname.startsWith(`${l.href}/`);
          return (
            <li key={l.href}>
              <Link href={l.href} aria-current={current ? "page" : undefined}>
                {l.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
