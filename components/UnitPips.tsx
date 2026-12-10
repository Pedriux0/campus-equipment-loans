// One square per unit the depot owns: filled = in the depot, hollow = out on loan.
// Typed props via an interface (assignment requirement).
// Decorative for screen readers: the text next to it says the same thing.

interface UnitPipsProps {
  total: number;
  available: number;
}

export default function UnitPips({ total, available }: UnitPipsProps) {
  return (
    <span className="pips" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={i < available ? "pip pip--in" : "pip pip--out"} />
      ))}
    </span>
  );
}
