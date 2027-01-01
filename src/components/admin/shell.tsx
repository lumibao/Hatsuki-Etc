"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ToastProvider, useToast } from "../ui/toast";
import {
  IconAlert,
  IconBell,
  IconBox,
  IconChat,
  IconGrid,
  IconHome,
  IconLogout,
  IconMegaphone,
  IconMenu,
  IconPlus,
  IconPulse,
  IconReceipt,
  IconSettings,
  IconShield,
  IconStar,
  IconUsers,
  IconClose,
} from "../ui/icons";
import { adminRpc } from "./rpc";
import { ServiceWorkerRegister } from "./sw-register";

export interface AdminCounts {
  notifications: number;
  newOrders: number;
  toVerify: number;
  messages: number;
  bugs: number;
  reviews: number;
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  countKey?: keyof AdminCounts;
}

const NAV: NavItem[] = [
  { href: "/admin", label: "Overview", icon: <IconHome size={17} /> },
  { href: "/admin/orders", label: "Orders", icon: <IconReceipt size={17} />, countKey: "newOrders" },
  { href: "/admin/payments", label: "Payment verification", icon: <IconShield size={17} />, countKey: "toVerify" },
  { href: "/admin/messages", label: "Messages", icon: <IconChat size={17} />, countKey: "messages" },
  { href: "/admin/reviews", label: "Reviews", icon: <IconStar size={17} />, countKey: "reviews" },
  { href: "/admin/products", label: "Products & prices", icon: <IconBox size={17} /> },
  { href: "/admin/announcements", label: "Announcements", icon: <IconMegaphone size={17} /> },
  { href: "/admin/content", label: "Website content", icon: <IconGrid size={17} /> },
  { href: "/admin/reports", label: "Problem reports", icon: <IconAlert size={17} />, countKey: "bugs" },
  { href: "/admin/health", label: "Health & errors", icon: <IconPulse size={17} /> },
  { href: "/admin/logs", label: "Activity log", icon: <IconUsers size={17} /> },
  { href: "/admin/security", label: "Security", icon: <IconSettings size={17} /> },
];

const BOTTOM: NavItem[] = [
  { href: "/admin", label: "Overview", icon: <IconHome size={19} /> },
  { href: "/admin/orders", label: "Orders", icon: <IconReceipt size={19} />, countKey: "newOrders" },
  { href: "/admin/payments", label: "Verify", icon: <IconShield size={19} />, countKey: "toVerify" },
  { href: "/admin/messages", label: "Inbox", icon: <IconChat size={19} />, countKey: "messages" },
  { href: "/admin/reports", label: "Reports", icon: <IconAlert size={19} />, countKey: "bugs" },
];

interface NotificationItem {
  id: string;
  kind: string;
  title: string;
  body: string | null;
  link: string | null;
  read_at: number | null;
  created_at: number;
}

export function AdminShell({
  admin,
  counts: initialCounts,
  notifications: initialNotifications,
  children,
}: {
  admin: { name: string; email: string; twoFactorEnabled: boolean };
  counts: AdminCounts;
  notifications: NotificationItem[];
  children: React.ReactNode;
}) {
  return (
    <ToastProvider>
      <ShellInner admin={admin} counts={initialCounts} notifications={initialNotifications}>
        {children}
      </ShellInner>
    </ToastProvider>
  );
}

function ShellInner({
  admin,
  counts: initialCounts,
  notifications: initialNotifications,
  children,
}: {
  admin: { name: string; email: string; twoFactorEnabled: boolean };
  counts: AdminCounts;
  notifications: NotificationItem[];
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname() || "/admin";
  const { push } = useToast();
  const [counts, setCounts] = useState(initialCounts);
  const [notifications, setNotifications] = useState(initialNotifications);
  const [drawer, setDrawer] = useState(false);
  const [bell, setBell] = useState(false);
  const [stream, setStream] = useState<"connecting" | "live" | "retry">("connecting");
  const [installPrompt, setInstallPrompt] = useState<{ prompt: () => Promise<void> } | null>(null);
  const refreshTimer = useRef<number | null>(null);

  useEffect(() => {
    setCounts(initialCounts);
    setNotifications(initialNotifications);
  }, [initialCounts, initialNotifications]);

  const scheduleRefresh = useCallback(() => {
    if (refreshTimer.current) window.clearTimeout(refreshTimer.current);
    refreshTimer.current = window.setTimeout(() => router.refresh(), 700);
  }, [router]);

  /* Real-time stream ------------------------------------------------------- */
  useEffect(() => {
    const source = new EventSource("/api/admin/stream");
    source.addEventListener("ready", () => setStream("live"));
    source.addEventListener("notification", (event) => {
      const data = JSON.parse((event as MessageEvent).data) as NotificationItem;
      setNotifications((prev) => [data, ...prev].slice(0, 30));
      setCounts((prev) => ({ ...prev, notifications: prev.notifications + 1 }));
      push(`🔔 ${data.title}`, "info");
      if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
        try {
          new Notification("HATSUKI – new activity", { body: data.title, icon: "/icons/icon-192.png" });
        } catch {
          /* ignore */
        }
      }
      scheduleRefresh();
    });
    source.addEventListener("counts", (event) => {
      const data = JSON.parse((event as MessageEvent).data) as AdminCounts;
      setCounts(data);
    });
    source.onerror = () => setStream("retry");
    return () => source.close();
  }, [push, scheduleRefresh]);

  /* PWA install ------------------------------------------------------------ */
  useEffect(() => {
    const handler = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as unknown as { prompt: () => Promise<void> });
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const markRead = async () => {
    await adminRpc("notification.read", {}).catch(() => undefined);
    setCounts((prev) => ({ ...prev, notifications: 0 }));
    setNotifications((prev) => prev.map((item) => ({ ...item, read_at: item.read_at ?? Date.now() })));
    router.refresh();
  };

  const logout = async () => {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => undefined);
    router.push("/admin/login");
    router.refresh();
  };

  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  const navList = (items: NavItem[]) =>
    items.map((item) => {
      const count = item.countKey ? counts[item.countKey] : 0;
      return (
        <Link
          key={item.href}
          href={item.href}
          className={`admin-nav-link ${isActive(item.href) ? "admin-nav-link--active" : ""}`}
          onClick={() => setDrawer(false)}
        >
          {item.icon}
          <span>{item.label}</span>
          {count > 0 ? <span className="admin-nav-link__count">{count > 99 ? "99+" : count}</span> : null}
        </Link>
      );
    });

  return (
    <div className="admin-body">
      <header className="admin-topbar">
        <div className="admin-topbar__inner">
          <button type="button" className="icon-btn admin-shell-toggle" aria-label="Open navigation" onClick={() => setDrawer(true)}>
            <IconMenu size={19} />
          </button>
          <Link href="/admin" className="admin-mark">
            <span className="dot" /> HATSUKI <span style={{ color: "var(--muted)", fontWeight: 500, letterSpacing: "0.05em" }}>ADMIN</span>
          </Link>
          <span
            className={`badge badge--dot ${stream === "live" ? "badge--green" : "badge--amber"}`}
            style={{ marginLeft: 4, fontSize: 10 }}
            title={stream === "live" ? "Real-time notifications connected" : "Establishing the real-time stream"}
          >
            {stream === "live" ? "Live" : stream === "retry" ? "Reconnecting" : "Connecting"}
          </span>
          <div className="spacer" />

          {installPrompt ? (
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={async () => {
                await installPrompt.prompt();
                setInstallPrompt(null);
              }}
              title="Install the dashboard on your phone"
            >
              <IconPlus size={14} /> <span className="nav__cta" style={{ display: "inline" }}>Install</span>
            </button>
          ) : null}

          <div style={{ position: "relative" }}>
            <button
              type="button"
              className="icon-btn"
              aria-label={`Notifications${counts.notifications ? ` (${counts.notifications} unread)` : ""}`}
              onClick={() => setBell((value) => !value)}
            >
              <IconBell size={18} />
              {counts.notifications > 0 ? (
                <span
                  style={{
                    position: "absolute",
                    top: -2,
                    right: -2,
                    minWidth: 16,
                    height: 16,
                    borderRadius: 999,
                    background: "#fb7185",
                    color: "#2a0510",
                    fontSize: 9.5,
                    fontWeight: 800,
                    display: "grid",
                    placeItems: "center",
                    paddingInline: 4,
                  }}
                >
                  {counts.notifications > 9 ? "9+" : counts.notifications}
                </span>
              ) : null}
            </button>
          </div>

          <Link href="/admin/security" className="icon-btn" aria-label="Security settings">
            <IconShield size={18} />
          </Link>

          <button type="button" className="icon-btn" aria-label="Sign out" onClick={logout}>
            <IconLogout size={18} />
          </button>
        </div>
      </header>

      {bell ? (
        <div className="admin-notif" role="dialog" aria-label="Notifications">
          <div className="admin-panel__head">
            <span className="admin-panel__title">Notifications</span>
            <div className="row" style={{ gap: 8 }}>
              <button
                type="button"
                className="link-btn tiny"
                onClick={() => {
                  if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "default") {
                    void Notification.requestPermission();
                  }
                }}
              >
                Enable alerts
              </button>
              <button type="button" className="link-btn tiny" onClick={markRead}>
                Mark all read
              </button>
              <button type="button" className="icon-btn" style={{ width: 28, height: 28 }} aria-label="Close" onClick={() => setBell(false)}>
                <IconClose size={14} />
              </button>
            </div>
          </div>
          {notifications.length ? (
            notifications.map((item) => (
              <Link
                key={item.id}
                href={item.link || "/admin"}
                className={`admin-notif__item ${item.read_at ? "admin-notif__item--read" : ""}`}
                onClick={() => setBell(false)}
              >
                <span className="admin-notif__dot" />
                <div>
                  <div className="small strong">{item.title}</div>
                  {item.body ? <div className="tiny muted">{item.body}</div> : null}
                  <div className="tiny" style={{ color: "var(--muted-2)", marginTop: 3 }}>
                    {new Date(item.created_at).toLocaleString("en-PH", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                  </div>
                </div>
              </Link>
            ))
          ) : (
            <div className="admin-panel__body">
              <p className="small muted">No activity yet. New orders, messages and reports appear here instantly.</p>
            </div>
          )}
        </div>
      ) : null}

      {drawer ? (
        <div className="admin-drawer" onClick={(event) => event.target === event.currentTarget && setDrawer(false)}>
          <div className="admin-drawer__panel">
            <div className="row row--between" style={{ marginBottom: 12 }}>
              <div>
                <div className="small strong">{admin.name}</div>
                <div className="tiny muted">{admin.email}</div>
              </div>
              <button type="button" className="icon-btn" aria-label="Close navigation" onClick={() => setDrawer(false)}>
                <IconClose size={16} />
              </button>
            </div>
            {navList(NAV)}
            <div className="divider" style={{ margin: "12px 0" }} />
            <button type="button" className="admin-nav-link" onClick={logout} style={{ width: "100%", textAlign: "left" }}>
              <IconLogout size={17} /> Sign out
            </button>
            <Link href="/" className="admin-nav-link" target="_blank">
              <IconPulse size={17} /> View storefront
            </Link>
          </div>
        </div>
      ) : null}

      <div className="admin-layout">
        <aside className="admin-sidebar">
          <div className="card card--flat" style={{ padding: 12, marginBottom: 12 }}>
            <div className="row" style={{ gap: 9 }}>
              <span className="avatar" style={{ width: 32, height: 32, fontSize: 12 }}>
                {admin.name.slice(0, 1).toUpperCase()}
              </span>
              <div style={{ minWidth: 0 }}>
                <div className="small strong" style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                  {admin.name}
                </div>
                <div className="tiny muted">
                  {admin.twoFactorEnabled ? "2FA enabled" : "2FA off"}
                </div>
              </div>
            </div>
          </div>
          <div className="stack" style={{ gap: 3 }}>
            {navList(NAV)}
          </div>
          <div className="divider" style={{ margin: "12px 0" }} />
          <Link href="/" target="_blank" className="admin-nav-link">
            <IconPulse size={17} /> Storefront
          </Link>
          <button type="button" className="admin-nav-link" onClick={logout} style={{ width: "100%", textAlign: "left" }}>
            <IconLogout size={17} /> Sign out
          </button>
          <p className="tiny muted" style={{ marginTop: 14, lineHeight: 1.6 }}>
            Tip: add this page to your home screen from your phone browser menu to use it like an app.
          </p>
        </aside>

        <main className="admin-main">{children}</main>
      </div>

      <ServiceWorkerRegister />

      <nav className="admin-bottom-nav" aria-label="Dashboard">
        {BOTTOM.map((item) => {
          const count = item.countKey ? counts[item.countKey] : 0;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`admin-bottom-nav__item ${isActive(item.href) ? "admin-bottom-nav__item--active" : ""}`}
            >
              {item.icon}
              <span>{item.label}</span>
              {count > 0 ? <span className="admin-bottom-nav__badge">{count > 9 ? "9+" : count}</span> : null}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
