import { listDevices, listSessions } from "@/lib/auth";
import { requireServerAdmin } from "@/lib/server-auth";
import { SecurityClient } from "@/components/admin/security-client";

export const dynamic = "force-dynamic";

export default async function SecurityPage() {
  const session = await requireServerAdmin();
  const sessions = listSessions(session.admin.id);
  const devices = listDevices(session.admin.id);

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1 className="admin-page-title">Security</h1>
          <p className="admin-page-sub">Password, two-factor authentication, sessions and trusted devices.</p>
        </div>
      </div>
      <SecurityClient
        email={session.admin.email}
        twoFactorEnabled={Boolean(session.admin.totp_enabled)}
        sessions={sessions.map((row) => ({ ...row }))}
        devices={devices.map((row) => ({ ...row }))}
        currentSessionId={session.sessionId}
      />
    </>
  );
}
