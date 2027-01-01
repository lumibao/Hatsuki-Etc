"use client";

import { useState } from "react";
import { useAdminAction } from "./rpc";
import { useToast } from "../ui/toast";
import { IconPulse, IconRefresh } from "../ui/icons";

export function HealthClient() {
  const { push } = useToast();
  const { run, busy } = useAdminAction((message) => push(message, "success"));
  const [check, setCheck] = useState<{ status: string; latencyMs: number; timestamp: string } | null>(null);
  const [checking, setChecking] = useState(false);

  const runCheck = async () => {
    setChecking(true);
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      const json = (await res.json()) as { status: string; latencyMs: number; timestamp: string };
      setCheck(json);
      push(`Health check: ${json.status} (${json.latencyMs}ms)`, json.status === "ok" ? "success" : "error");
    } catch (error) {
      push("Health check failed — the server did not respond.", "error");
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
      <button type="button" className="btn btn--sm" onClick={runCheck} disabled={checking}>
        {checking ? <span className="spinner" /> : <IconPulse size={15} />} Run health check
      </button>
      <button type="button" className="btn btn--ghost btn--sm" disabled={busy !== null} onClick={() => void run("errors.clear", {}, "Resolved logs cleared")}>
        <IconRefresh size={14} /> Clear resolved logs
      </button>
      {check ? (
        <span className={`badge ${check.status === "ok" ? "badge--green" : "badge--red"}`}>
          {check.status} · {check.latencyMs}ms
        </span>
      ) : null}
    </div>
  );
}

export function ResolveErrorButton({ id }: { id: string }) {
  const { push } = useToast();
  const { run, busy } = useAdminAction((message) => push(message, "success"));
  return (
    <button type="button" className="btn btn--ghost btn--sm" disabled={busy !== null} onClick={() => void run("error.resolve", { id }, "Marked resolved")}>
      Resolve
    </button>
  );
}
