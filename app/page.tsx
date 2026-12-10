import Link from "next/link";

// Landing page. More actions are added as their pages are built.
export default function Home() {
  return (
    <main id="content" className="page">
      <h1 className="page__title">Borrow equipment from the campus depot</h1>
      <p className="page__lede">
        Projectors, microphones, cameras, laptop carts and more, for your class, event or meeting.
      </p>
      <p className="actions">
        <Link href="/request" className="button">
          Request equipment
        </Link>
        <Link href="/equipment">See what you can borrow</Link>
        <Link href="/status">Check a request</Link>
      </p>
    </main>
  );
}
