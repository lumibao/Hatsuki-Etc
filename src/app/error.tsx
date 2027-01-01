"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function GlobalRouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const [reported, setReported] = useState(false);

  useEffect(() => {
    void fetch("/api/public/errors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: error.message || "Route error",
        stack: error.stack,
        url: typeof window !== "undefined" ? window.location.href : "",
        severity: "fatal",
        context: { digest: error.digest, boundary: "route" },
      }),
    }).catch(() => undefined);
  }, [error]);

  return (
    <div className="container" style={{ paddingBlock: 80, maxWidth: 620 }}>
      <div className="card" style={{ textAlign: "center" }}>
        <span className="eyebrow" style={{ justifyContent: "center" }}>Something broke</span>
        <h1 className="h2" style={{ marginTop: 12 }}>This page hit an unexpected error</h1>
        <p className="small muted" style={{ marginTop: 10 }}>
          The error was logged for the store owner. You can retry, go back to the storefront, or report the problem with
          a screenshot so it can be fixed faster.
        </p>
        <div className="row" style={{ gap: 10, justifyContent: "center", marginTop: 18, flexWrap: "wrap" }}>
          <button type="button" className="btn" onClick={reset}>Try again</button>
          <Link href="/" className="btn btn--ghost">Back to store</Link>
          <button type="button" className="btn btn--outline" onClick={() => setReported(true)}>
            {reported ? "Report sent — thank you" : "Report this problem"}
          </button>
        </div>
        {error.digest ? <p className="tiny muted" style={{ marginTop: 14 }}>Reference: {error.digest}</p> : null}
      </div>
    </div>
  );
}
