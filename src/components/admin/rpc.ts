"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

export async function adminRpc<T = unknown>(action: string, payload: Record<string, unknown> = {}): Promise<T> {
  const res = await fetch("/api/admin/rpc", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, payload }),
  });
  const json = (await res.json().catch(() => ({}))) as { ok?: boolean; data?: T; error?: string };
  if (!res.ok || json.ok === false) {
    throw new Error(json.error || "That action could not be completed.");
  }
  return json.data as T;
}

/** Runs an admin action, then refreshes the server-rendered data. */
export function useAdminAction(onDone?: (message: string) => void) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(
    async (action: string, payload: Record<string, unknown> = {}, successMessage = "Saved") => {
      setBusy(action);
      setError(null);
      try {
        const result = await adminRpc(action, payload);
        router.refresh();
        onDone?.(successMessage);
        return result;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Action failed";
        setError(message);
        return null;
      } finally {
        setBusy(null);
      }
    },
    [router, onDone],
  );

  return { run, busy, error, setError };
}
