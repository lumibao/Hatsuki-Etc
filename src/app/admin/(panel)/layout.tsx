import { AdminShell } from "@/components/admin/shell";
import { countsSnapshot, listNotifications } from "@/lib/notify";
import { requireServerAdmin } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "HATSUKI Admin",
  robots: { index: false, follow: false },
  manifest: "/admin.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "HATSUKI Admin" },
};

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const session = await requireServerAdmin();
  const counts = countsSnapshot();
  const notifications = listNotifications(24).map((row) => {
    const item = row as Record<string, unknown>;
    return {
      id: String(item.id),
      kind: String(item.kind),
      title: String(item.title),
      body: item.body ? String(item.body) : null,
      link: item.link ? String(item.link) : null,
      read_at: item.read_at ? Number(item.read_at) : null,
      created_at: Number(item.created_at),
    };
  });

  return (
    <AdminShell
      admin={{
        name: session.admin.name,
        email: session.admin.email,
        twoFactorEnabled: Boolean(session.admin.totp_enabled),
      }}
      counts={counts}
      notifications={notifications}
    >
      {children}
    </AdminShell>
  );
}
