"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { IconAlert, IconCheck, IconLock, IconShield } from "../ui/icons";

interface StatusResponse {
  hasAdmin: boolean;
  needsSetup: boolean;
  setupTokenRequired: boolean;
  authenticated: boolean;
  twoFactorEnabled: boolean | null;
}

export function LoginClient({ hasAdmin: initialHasAdmin }: { hasAdmin: boolean }) {
  const router = useRouter();
  const [status, setStatus] = useState<StatusResponse>({
    hasAdmin: initialHasAdmin,
    needsSetup: !initialHasAdmin,
    setupTokenRequired: false,
    authenticated: false,
    twoFactorEnabled: null,
  });
  const [mode, setMode] = useState<"login" | "setup">(initialHasAdmin ? "login" : "setup");
  const [form, setForm] = useState({ email: "", password: "", name: "", confirm: "", token: "" });
  const [twoFactor, setTwoFactor] = useState<{ required: boolean; code: string }>({ required: false, code: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch("/api/admin/status", { cache: "no-store" });
        const json = (await res.json()) as { data?: StatusResponse };
        if (json.data) {
          setStatus(json.data);
          setMode(json.data.needsSetup ? "setup" : "login");
          if (json.data.authenticated) router.replace("/admin");
        }
      } catch {
        /* offline — keep the server-provided defaults */
      }
    })();
  }, [router]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === "setup") {
        if (form.password !== form.confirm) throw new Error("The two passwords do not match.");
        const res = await fetch("/api/admin/setup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: form.name,
            email: form.email,
            password: form.password,
            setupToken: form.token,
          }),
        });
        const json = (await res.json()) as { ok?: boolean; error?: string };
        if (!res.ok || !json.ok) throw new Error(json.error || "Setup failed.");
        router.replace("/admin");
        router.refresh();
        return;
      }

      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.email, password: form.password, code: twoFactor.code }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string; data?: { twoFactorRequired?: boolean } };
      if (json.data?.twoFactorRequired) {
        setTwoFactor({ required: true, code: "" });
        setBusy(false);
        return;
      }
      if (!res.ok || !json.ok) throw new Error(json.error || "Sign-in failed.");
      router.replace("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setBusy(false);
    }
  };

  return (
    <div className="admin-login">
      <div className="admin-login__card">
        <div className="row" style={{ gap: 12, marginBottom: 18 }}>
          <span className="brand__mark" style={{ width: 46, height: 46 }}>
            <Image src="/brand/hatsuki-logo.jpg" alt="" width={46} height={46} style={{ width: "100%", height: "100%", objectFit: "cover" }} priority />
          </span>
          <div>
            <div className="brand__name" style={{ fontSize: 16 }}>
              HATSUKI
            </div>
            <div className="tiny muted">Administrator access · private</div>
          </div>
        </div>

        <h1 className="admin-page-title" style={{ fontSize: "1.4rem" }}>
          {mode === "setup" ? "Create your owner account" : "Sign in to the dashboard"}
        </h1>
        <p className="admin-page-sub" style={{ marginBottom: 18 }}>
          {mode === "setup"
            ? "This is a one-time setup. Use the email address you want for order notifications, and a password you do not use anywhere else."
            : "Enter your administrator credentials. Sessions are server-side and expire automatically."}
        </p>

        <form onSubmit={submit} className="stack" style={{ gap: 13 }}>
          {mode === "setup" ? (
            <div className="field">
              <label className="label" htmlFor="su-name">
                Your name
              </label>
              <input
                id="su-name"
                className="input"
                required
                minLength={2}
                maxLength={60}
                autoComplete="name"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="Store owner name"
              />
            </div>
          ) : null}

          <div className="field">
            <label className="label" htmlFor="ad-email">
              Admin email
            </label>
            <input
              id="ad-email"
              className="input"
              type="email"
              required
              autoComplete="email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              placeholder="owner@your-domain.com"
            />
          </div>

          <div className="field">
            <label className="label" htmlFor="ad-password">
              Password
            </label>
            <input
              id="ad-password"
              className="input"
              type="password"
              required
              minLength={mode === "setup" ? 10 : undefined}
              autoComplete={mode === "setup" ? "new-password" : "current-password"}
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
              placeholder={mode === "setup" ? "At least 10 characters, letters + numbers" : "Your password"}
            />
          </div>

          {mode === "setup" ? (
            <>
              <div className="field">
                <label className="label" htmlFor="su-confirm">
                  Confirm password
                </label>
                <input
                  id="su-confirm"
                  className="input"
                  type="password"
                  required
                  minLength={10}
                  autoComplete="new-password"
                  value={form.confirm}
                  onChange={(event) => setForm({ ...form, confirm: event.target.value })}
                />
              </div>
              {status.setupTokenRequired ? (
                <div className="field">
                  <label className="label" htmlFor="su-token">
                    Setup token (from server env ADMIN_SETUP_TOKEN)
                  </label>
                  <input
                    id="su-token"
                    className="input mono"
                    required
                    value={form.token}
                    onChange={(event) => setForm({ ...form, token: event.target.value })}
                  />
                </div>
              ) : null}
            </>
          ) : null}

          {twoFactor.required ? (
            <div className="field">
              <label className="label" htmlFor="ad-code">
                Authenticator code (or recovery code)
              </label>
              <input
                id="ad-code"
                className="input mono"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                value={twoFactor.code}
                onChange={(event) => setTwoFactor({ ...twoFactor, code: event.target.value })}
                placeholder="123456"
              />
              <span className="hint">Open your authenticator app and enter the 6-digit code for HATSUKI Admin.</span>
            </div>
          ) : null}

          {error ? (
            <div className="alert alert--error">
              <IconAlert size={16} /> {error}
            </div>
          ) : null}

          <button type="submit" className="btn btn--block btn--lg" disabled={busy}>
            {busy ? <span className="spinner" /> : <IconLock size={16} />}
            {busy ? "Checking…" : mode === "setup" ? "Create account & sign in" : "Sign in"}
          </button>
        </form>

        <div className="divider" style={{ margin: "18px 0" }} />

        <div className="stack" style={{ gap: 8 }}>
          <div className="row small" style={{ gap: 8, alignItems: "flex-start" }}>
            <span style={{ color: "#6ee7b7", marginTop: 2 }}>
              <IconCheck size={14} />
            </span>
            <span className="muted">Server-side sessions · rate-limited sign-in · optional 2FA</span>
          </div>
          <div className="row small" style={{ gap: 8, alignItems: "flex-start" }}>
            <span style={{ color: "#6ee7b7", marginTop: 2 }}>
              <IconShield size={14} />
            </span>
            <span className="muted">No public link to this page is shown on the storefront.</span>
          </div>
        </div>

        <p className="tiny muted" style={{ marginTop: 18 }}>
          Not the store owner?{" "}
          <Link href="/" className="link-btn">
            Return to the store
          </Link>{" "}
          ·{" "}
          <Link href="/demo" className="link-btn">
            Try the demo instead
          </Link>
        </p>
      </div>
    </div>
  );
}
