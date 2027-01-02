"use client";

import { useState } from "react";
import { formatDateTime, timeAgo } from "@/lib/format";
import { useAdminAction } from "./rpc";
import { useToast } from "../ui/toast";
import { IconCheck, IconDevice, IconLock, IconShield } from "../ui/icons";

interface SessionRow {
  id: string;
  ip: string | null;
  user_agent: string | null;
  created_at: number;
  last_seen_at: number;
  expires_at: number;
  device_id: string | null;
}

interface DeviceRow {
  id: string;
  label: string | null;
  user_agent: string | null;
  first_seen_at: number;
  last_seen_at: number;
  trusted: number;
  revoked_at: number | null;
}

export function SecurityClient({
  email,
  twoFactorEnabled,
  sessions,
  devices,
  currentSessionId,
}: {
  email: string;
  twoFactorEnabled: boolean;
  sessions: SessionRow[];
  devices: DeviceRow[];
  currentSessionId: string;
}) {
  const { push } = useToast();
  const { run, busy, error } = useAdminAction((message) => push(message, "success"));

  const [pass, setPass] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [passError, setPassError] = useState<string | null>(null);

  const [enroll, setEnroll] = useState<{ qr: string; secret: string } | null>(null);
  const [code, setCode] = useState("");
  const [recovery, setRecovery] = useState<string[] | null>(null);
  const [disablePass, setDisablePass] = useState("");

  const changePassword = async () => {
    setPassError(null);
    if (pass.newPassword !== pass.confirm) {
      setPassError("The new passwords do not match.");
      return;
    }
    const result = await run(
      "settings.password",
      { currentPassword: pass.currentPassword, newPassword: pass.newPassword },
      "Password changed — other sessions signed out",
    );
    if (result) setPass({ currentPassword: "", newPassword: "", confirm: "" });
  };

  return (
    <div className="stack" style={{ gap: 14 }}>
      <section className="admin-panel">
        <div className="admin-panel__head">
          <span className="admin-panel__title">
            <IconShield size={15} /> Two-factor authentication
          </span>
          <span className={`badge ${twoFactorEnabled ? "badge--green" : "badge--amber"}`}>{twoFactorEnabled ? "Enabled" : "Disabled"}</span>
        </div>
        <div className="admin-panel__body" style={{ display: "grid", gap: 12 }}>
          <p className="small muted">
            Adds a 6-digit authenticator code (Google Authenticator, Authy, 1Password) on top of your password. Strongly
            recommended — your dashboard holds customer payment proofs.
          </p>

          {twoFactorEnabled ? (
            <>
              <div className="alert alert--success">
                <IconCheck size={16} />
                <div className="small">2FA is protecting <strong>{email}</strong>. Recovery codes were shown when you enabled it.</div>
              </div>
              <div className="field">
                <label className="label" htmlFor="disable-pass">
                  To disable 2FA, confirm your password
                </label>
                <input
                  id="disable-pass"
                  className="input"
                  type="password"
                  value={disablePass}
                  onChange={(event) => setDisablePass(event.target.value)}
                  autoComplete="current-password"
                />
              </div>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                disabled={busy !== null || disablePass.length < 6}
                onClick={async () => {
                  const result = await run("settings.2fa.disable", { password: disablePass }, "Two-factor disabled");
                  if (result) setDisablePass("");
                }}
              >
                Disable 2FA
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn btn--sm"
                disabled={busy !== null}
                onClick={async () => {
                  const result = await run("settings.2fa.start", {}, "Scan the QR code");
                  if (result) setEnroll(result as { qr: string; secret: string });
                }}
              >
                <IconLock size={15} /> Generate QR code
              </button>

              {enroll ? (
                <div className="stack" style={{ gap: 10 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={enroll.qr} alt="Authenticator QR code" style={{ width: 200, height: 200, borderRadius: 12, background: "#fff", padding: 8 }} />
                  <div className="copy-row">
                    <span>
                      <span className="tiny muted" style={{ display: "block" }}>Manual entry key</span>
                      {enroll.secret}
                    </span>
                  </div>
                  <div className="field">
                    <label className="label">Enter the 6-digit code from your app</label>
                    <input className="input mono" inputMode="numeric" value={code} onChange={(event) => setCode(event.target.value)} placeholder="123456" />
                  </div>
                  <button
                    type="button"
                    className="btn btn--sm"
                    disabled={busy !== null || code.replace(/\D/g, "").length !== 6}
                    onClick={async () => {
                      const result = (await run("settings.2fa.enable", { code }, "2FA enabled")) as { recoveryCodes?: string[] } | null;
                      if (result?.recoveryCodes) setRecovery(result.recoveryCodes);
                      setEnroll(null);
                      setCode("");
                    }}
                  >
                    Confirm & enable
                  </button>
                </div>
              ) : null}

              {recovery ? (
                <div className="alert alert--warn">
                  <div className="small">
                    <strong>Save these recovery codes now</strong> — each works once if you lose your phone.
                    <div className="mono" style={{ marginTop: 8, lineHeight: 1.9 }}>
                      {recovery.map((item) => (
                        <div key={item}>{item}</div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : null}
            </>
          )}
        </div>
      </section>

      <section className="admin-panel">
        <div className="admin-panel__head">
          <span className="admin-panel__title">Change password</span>
        </div>
        <div className="admin-panel__body" style={{ display: "grid", gap: 10 }}>
          <input className="input" type="password" placeholder="Current password" value={pass.currentPassword} onChange={(event) => setPass({ ...pass, currentPassword: event.target.value })} autoComplete="current-password" />
          <input className="input" type="password" placeholder="New password (10+ chars, letters & numbers)" value={pass.newPassword} onChange={(event) => setPass({ ...pass, newPassword: event.target.value })} autoComplete="new-password" />
          <input className="input" type="password" placeholder="Confirm new password" value={pass.confirm} onChange={(event) => setPass({ ...pass, confirm: event.target.value })} autoComplete="new-password" />
          {passError ? <div className="alert alert--error">{passError}</div> : null}
          {error ? <div className="alert alert--error">{error}</div> : null}
          <button type="button" className="btn btn--sm" disabled={busy !== null || !pass.currentPassword || !pass.newPassword} onClick={changePassword}>
            Update password
          </button>
          <p className="hint">Changing your password signs out every other device.</p>
        </div>
      </section>

      <section className="admin-panel">
        <div className="admin-panel__head">
          <span className="admin-panel__title">Active sessions</span>
          <button type="button" className="link-btn tiny" disabled={busy !== null} onClick={() => void run("settings.sessions", { op: "revokeAll" }, "All sessions signed out")}>
            Sign out everywhere
          </button>
        </div>
        <div className="admin-list">
          {sessions.map((session) => (
            <div key={session.id} className="admin-row">
              <div className="admin-row__main">
                <div className="admin-row__title">
                  <IconDevice size={14} />
                  <span className="small">{session.user_agent?.slice(0, 60) || "Unknown device"}</span>
                  {session.id === currentSessionId ? <span className="badge badge--green">this device</span> : null}
                </div>
                <div className="admin-row__meta">
                  <span>{session.ip || "no ip"}</span>
                  <span>·</span>
                  <span>active {timeAgo(session.last_seen_at)}</span>
                  <span>·</span>
                  <span>expires {formatDateTime(session.expires_at)}</span>
                </div>
              </div>
              <div className="admin-row__actions">
                {session.id !== currentSessionId ? (
                  <button type="button" className="btn btn--ghost btn--sm" disabled={busy !== null} onClick={() => void run("settings.sessions", { op: "revoke", sessionId: session.id }, "Session revoked")}>
                    Revoke
                  </button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="admin-panel">
        <div className="admin-panel__head">
          <span className="admin-panel__title">Known devices</span>
          <span className="tiny muted">New device sign-ins trigger a notification</span>
        </div>
        <div className="admin-list">
          {devices.map((device) => (
            <div key={device.id} className="admin-row">
              <div className="admin-row__main">
                <div className="admin-row__title">
                  <span className="small">{device.label || device.user_agent?.slice(0, 50) || "Registered device"}</span>
                  {device.revoked_at ? <span className="badge badge--red">revoked</span> : <span className="badge badge--green">trusted</span>}
                </div>
                <div className="admin-row__meta">
                  <span>first seen {formatDateTime(device.first_seen_at)}</span>
                  <span>·</span>
                  <span>last {timeAgo(device.last_seen_at)}</span>
                </div>
              </div>
              <div className="admin-row__actions">
                {!device.revoked_at ? (
                  <button type="button" className="btn btn--ghost btn--sm" disabled={busy !== null} onClick={() => void run("settings.device.revoke", { deviceId: device.id }, "Device revoked")}>
                    Revoke
                  </button>
                ) : null}
              </div>
            </div>
          ))}
          {!devices.length ? (
            <div className="admin-panel__body">
              <p className="small muted">No devices registered yet.</p>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
