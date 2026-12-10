import Link from "next/link";

// Landing page. More actions are added as their pages are built.
export default function Home() {
  return (
    <main id="content" className="page">
      <h1 className="page__title">Borrow equipment from the campus depot</h1>
      <p className="page__lede">
        Projectors, microphones, cameras, laptop carts and more, for your class, event or meeting.
      </p>
      <p>
        <Link href="/equipment" className="button">
          See what you can borrow
        </Link>
      </p>
    </main>
  );
}
