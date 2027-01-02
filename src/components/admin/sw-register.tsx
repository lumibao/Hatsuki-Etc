"use client";

import { useEffect, useState } from "react";

/** Registers the admin service worker + asks for notification permission. */
export function ServiceWorkerRegister() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    const register = () => {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .then(() => setReady(true))
        .catch(() => undefined);
    };
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }, []);

  return (
    <span className="tiny muted" data-sw-ready={ready ? "true" : "false"}>
      {ready ? "app installed · offline shell ready" : ""}
    </span>
  );
}
