// Landing page: a hero and the three things a requester can do.
// Rendering: STATIC (no data, built once at build time).
import Link from "next/link";

const ENTRIES = [
  { href: "/equipment", id: "01 / CATALOG", label: "Browse equipment", text: "See what the depot owns and what's available today." },
  { href: "/request", id: "02 / REQUEST FORM", label: "Request equipment", text: "Tell the Coordinator what you need and when." },
  { href: "/status", id: "03 / LOAN TRACKING", label: "Check a request", text: "Use your tracking code to see the latest status." },
] as const;

export default function Home() {
  return (
    <main id="content" className="page page--wide">
      <section className="hero" aria-labelledby="hero-title">
        <p className="eyebrow eyebrow--mint">
          <span className="eyebrow__mark" aria-hidden="true" />
          EQUIPMENT DEPOT <span className="eyebrow__dim">/ 001</span>
        </p>
        <h1 id="hero-title" className="hero__title">
          Gear for <span>what&apos;s next.</span>
        </h1>
        <p className="hero__text">
          Borrow projectors, microphones, cameras, laptop carts and more for your next class, shoot or event. No account
          needed.
        </p>
      </section>

      <nav aria-label="Equipment loan services" className="entries">
        {ENTRIES.map((e) => (
          <Link key={e.href} href={e.href} className="entry">
            <span className="entry__id">{e.id}</span>
            <span className="entry__label">{e.label}</span>
            <span className="entry__text">{e.text}</span>
            <span className="entry__arrow" aria-hidden="true">
              →
            </span>
          </Link>
        ))}
      </nav>

      <p className="page__meta">
        Working at the depot? <Link href="/login">Staff sign in</Link>
      </p>
    </main>
  );
}
