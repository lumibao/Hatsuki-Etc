"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatDateTime } from "@/lib/format";
import { useAdminAction } from "./rpc";
import { useToast } from "../ui/toast";
import { IconDevice, IconDownload, IconExternal, IconShield, IconUpload } from "../ui/icons";

interface Backup {
  name: string;
  size: number;
  createdAt: number;
}

export function SettingsClient({
  dataDirLabel,
  alertEmail,
  supportEmail,
  emailConfigured,
}: {
  dataDirLabel: string;
  alertEmail: string;
  supportEmail: string;
  emailConfigured: boolean;
}) {
  const { push } = useToast();
  const { run, busy } = useAdminAction((message) => push(message, "success"));
  const [backups, setBackups] = useState<Backup[]>([]);
  const [installEvent, setInstallEvent] = useState<{ prompt: () => Promise<void> } | null>(null);

  const loadBackups = async () => {
    try {
      const res = await fetch("/api/admin/backup", { cache: "no-store" });
      const json = (await res.json()) as { data?: { backups?: Backup[] } };
      setBackups(json.data?.backups ?? []);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    void loadBackups();
    const handler = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as unknown as { prompt: () => Promise<void> });
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  return (
    <div className="stack" style={{ gap: 14 }}>
      <section className="admin-panel">
        <div className="admin-panel__head">
          <span className="admin-panel__title">Email roles</span>
          <span className={`badge ${emailConfigured ? "badge--green" : "badge--amber"}`}>
            {emailConfigured ? "SMTP connected" : "Dashboard alerts only"}
          </span>
        </div>
        <div className="admin-panel__body" style={{ display: "grid", gap: 10 }}>
          <div className="admin-row" style={{ padding: 0, border: 0 }}>
            <div className="admin-row__main">
              <div className="admin-row__title small">Alert inbox (orders, proofs, messages, refunds, reports)</div>
              <div className="admin-row__meta"><span className="mono">{alertEmail}</span></div>
            </div>
          </div>
          <div className="admin-row" style={{ padding: 0, border: 0 }}>
            <div className="admin-row__main">
              <div className="admin-row__title small">Customer-facing support address</div>
              <div className="admin-row__meta"><span className="mono">{supportEmail}</span> · editable in Website content</div>
            </div>
          </div>
          <p className="small muted">
            {emailConfigured
              ? "Alerts are emailed and also stored in the notification centre."
              : "Alerts currently appear in the dashboard in real time only. Add SMTP_HOST / SMTP_USER / SMTP_PASSWORD to your environment to also receive them by email."}
          </p>
          <Link href="/admin/content" className="btn btn--ghost btn--sm" style={{ justifySelf: "start" }}>
            Change support address
          </Link>
          <p className="tiny muted">Owner login: use your personal email at /admin/security to change the password, 2FA and devices.</p>
        </div>
      </section>

      <section className="admin-panel">
        <div className="admin-panel__head">
          <span className="admin-panel__title">Install on your phone (PWA)</span>
          <span className="badge badge--violet">Recommended</span>
        </div>
        <div className="admin-panel__body" style={{ display: "grid", gap: 10 }}>
          <p className="small muted">
            Add the dashboard to your Android home screen so it opens full-screen like an app — no app store needed.
          </p>
          <ol className="small muted" style={{ paddingLeft: 18, lineHeight: 1.9 }}>
            <li>Open <span className="mono">/admin</span> in Chrome on your phone.</li>
            <li>Tap the ⋮ menu → “Add to Home screen” → Install.</li>
            <li>Launch it from the home screen icon; your session is remembered for 7 days.</li>
          </ol>
          <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
            {installEvent ? (
              <button
                type="button"
                className="btn btn--sm"
                onClick={async () => {
                  await installEvent.prompt();
                  setInstallEvent(null);
                }}
              >
                <IconDevice size={15} /> Install now
              </button>
            ) : (
              <span className="badge">Use your browser menu to install</span>
            )}
            <Link href="/admin/security" className="btn btn--ghost btn--sm">
              <IconShield size={14} /> Enable 2FA
            </Link>
          </div>
        </div>
      </section>

      <section className="admin-panel">
        <div className="admin-panel__head">
          <span className="admin-panel__title">Backups</span>
          <span className="tiny muted">Stored on the server in {dataDirLabel}/backups</span>
        </div>
        <div className="admin-panel__body" style={{ display: "grid", gap: 10 }}>
          <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn--sm"
              disabled={busy !== null}
              onClick={async () => {
                const result = await run("backup.create", {}, "Backup created");
                if (result) void loadBackups();
              }}
            >
              <IconUpload size={15} /> Create backup now
            </button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => void loadBackups()}>
              Refresh list
            </button>
          </div>
          <p className="small muted">
            A backup is a JSON snapshot of products, orders, messages, reviews, announcements, reports, notifications and
            settings. Download one regularly and keep it outside the server.
          </p>
          <div className="admin-list">
            {backups.length ? (
              backups.map((backup) => (
                <div key={backup.name} className="admin-row">
                  <div className="admin-row__main">
                    <div className="admin-row__title mono small">{backup.name}</div>
                    <div className="admin-row__meta">
                      <span>{(backup.size / 1024).toFixed(1)} KB</span>
                      <span>·</span>
                      <span>{formatDateTime(backup.createdAt)}</span>
                    </div>
                  </div>
                  <div className="admin-row__actions">
                    <a className="btn btn--ghost btn--sm" href={`/api/admin/backup?file=${encodeURIComponent(backup.name)}`}>
                      <IconDownload size={14} /> Download
                    </a>
                  </div>
                </div>
              ))
            ) : (
              <div className="admin-panel__body">
                <p className="small muted">No backups yet. Create one before making large changes.</p>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="admin-panel">
        <div className="admin-panel__head">
          <span className="admin-panel__title">Store tools</span>
        </div>
        <div className="admin-panel__body" style={{ display: "grid", gap: 10 }}>
          <Link href="/demo" target="_blank" className="btn btn--ghost btn--sm" style={{ justifyContent: "space-between" }}>
            Open customer demo mode <IconExternal size={14} />
          </Link>
          <Link href="/" target="_blank" className="btn btn--ghost btn--sm" style={{ justifyContent: "space-between" }}>
            Open live storefront <IconExternal size={14} />
          </Link>
          <Link href="/api/health" target="_blank" className="btn btn--ghost btn--sm" style={{ justifyContent: "space-between" }}>
            Health endpoint (for uptime monitors) <IconExternal size={14} />
          </Link>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            disabled={busy !== null}
            onClick={() => {
              if (window.confirm("Delete the sample reviews that shipped with the store? Real reviews are untouched.")) {
                void run("sample.purge", {}, "Sample reviews removed");
              }
            }}
          >
            Remove sample reviews
          </button>
        </div>
      </section>
    </div>
  );
}
