import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container" style={{ paddingBlock: 90, maxWidth: 620 }}>
      <div className="card" style={{ textAlign: "center" }}>
        <span className="eyebrow" style={{ justifyContent: "center" }}>404</span>
        <h1 className="h2" style={{ marginTop: 12 }}>Page not found</h1>
        <p className="small muted" style={{ marginTop: 10 }}>
          The link you followed may be broken, or the package may have been renamed.
        </p>
        <div className="row" style={{ gap: 10, justifyContent: "center", marginTop: 18, flexWrap: "wrap" }}>
          <Link href="/" className="btn">Back to store</Link>
          <Link href="/products" className="btn btn--ghost">Browse Robux packages</Link>
          <Link href="/track" className="btn btn--ghost">Track an order</Link>
        </div>
      </div>
    </div>
  );
}
