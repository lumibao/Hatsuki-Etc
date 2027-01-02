"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useStore } from "./store";
import { resetDemoState } from "./demo-store";
import { ReportProblemButton } from "./report-problem";
import { ToastProvider } from "../ui/toast";
import {
  IconAlert,
  IconArrowRight,
  IconBolt,
  IconChat,
  IconClose,
  IconMenu,
  IconShield,
} from "../ui/icons";

const NAV = [
  { label: "Home", path: "/" },
  { label: "Products", path: "/products" },
  { label: "Pricing", path: "/pricing" },
  { label: "How to Order", path: "/how-to-order" },
  { label: "Payments", path: "/payments" },
  { label: "Reviews", path: "/reviews" },
  { label: "FAQ", path: "/faq" },
  { label: "Contact", path: "/contact" },
];

const SECONDARY = [
  { label: "Track Order", path: "/track" },
  { label: "Announcements", path: "/announcements" },
  { label: "Terms of Service", path: "/terms" },
  { label: "Privacy Policy", path: "/privacy" },
  { label: "Refund Policy", path: "/refunds" },
];

export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <ShellInner>{children}</ShellInner>
    </ToastProvider>
  );
}

function ShellInner({ children }: { children: React.ReactNode }) {
  const { data, href, mode } = useStore();
  const pathname = usePathname() || "/";
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const base = mode === "demo" ? "/demo" : "";
  const current = base ? pathname.replace(base, "") || "/" : pathname;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const isActive = (path: string) => (path === "/" ? current === "/" : current.startsWith(path));

  return (
    <>
      {mode === "demo" ? <DemoBanner /> : null}
      <a href="#main" className="skip-link">
        Skip to content
      </a>

      {data.content.announcement_active ? (
        <div className="announce">
          <div className="container announce__inner marquee-mask">
            <span className="dot-live" aria-hidden="true" />
            <div className="announce__track">
              {[0, 1].map((copy) => (
                <span key={copy} className="announce__item">
                  <span>{data.content.announcement_bar}</span>
                  <span className="sep">◆</span>
                  <span>Support: {data.content.support_email}</span>
                  <span className="sep">◆</span>
                  <span>{data.content.hours}</span>
                  <span className="sep">◆</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      <header className={`site-header ${scrolled ? "site-header--scrolled" : ""}`}>
        <div className="container nav">
          <Link href={href("/")} className="brand" aria-label={`${data.content.brand_name} home`}>
            <span className="brand__mark">
              <Image
                src="/brand/hatsuki-logo.png"
                alt=""
                width={40}
                height={40}
                priority
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            </span>
            <span className="brand__text">
              <span className="brand__name">{data.content.brand_name}</span>
              <span className="brand__tag">{data.content.tagline}</span>
            </span>
          </Link>

          <nav className="nav__links" aria-label="Primary">
            {NAV.map((item, index) => (
              <Link
                key={item.path}
                href={href(item.path)}
                className={`nav__link ${index >= 6 ? "nav__link--optional" : ""} ${isActive(item.path) ? "nav__link--active" : ""}`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="nav__actions">
            <Link href={href("/track")} className="btn btn--ghost btn--sm nav__cta">
              Track Order
            </Link>
            <Link href={href("/products")} className="btn btn--sm nav__cta">
              <IconBolt size={15} />
              Order Now
            </Link>
            <button
              type="button"
              className="icon-btn"
              aria-label="Open menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
              style={{ display: "inline-flex" }}
            >
              <IconMenu size={20} />
            </button>
          </div>
        </div>
        <style>{`@media (min-width: 900px) { .nav .icon-btn { display: none !important; } }`}</style>
      </header>

      {menuOpen ? (
        <div className="mobile-sheet" role="dialog" aria-modal="true" aria-label="Menu" onClick={(e) => e.target === e.currentTarget && setMenuOpen(false)}>
          <div className="mobile-sheet__panel">
            <div className="row row--between" style={{ marginBottom: 10 }}>
              <span className="brand__name" style={{ fontSize: 16 }}>
                MENU
              </span>
              <button type="button" className="icon-btn" aria-label="Close menu" onClick={() => setMenuOpen(false)}>
                <IconClose size={18} />
              </button>
            </div>
            {NAV.map((item) => (
              <Link
                key={item.path}
                href={href(item.path)}
                className="mobile-sheet__link"
                style={isActive(item.path) ? { color: "var(--cyan-300)" } : undefined}
              >
                {item.label}
                <IconArrowRight size={15} />
              </Link>
            ))}
            <div className="divider" style={{ margin: "14px 0" }} />
            {SECONDARY.map((item) => (
              <Link key={item.path} href={href(item.path)} className="mobile-sheet__link">
                {item.label}
                <IconArrowRight size={15} />
              </Link>
            ))}
            <div className="stack" style={{ gap: 10, marginTop: 18 }}>
              <Link href={href("/products")} className="btn btn--block">
                <IconBolt size={16} /> Order Robux
              </Link>
              <Link href={href("/track")} className="btn btn--ghost btn--block">
                Track my order
              </Link>
            </div>
            <p className="hint" style={{ marginTop: 18 }}>
              <IconShield size={14} /> {data.content.trust_note}
            </p>
          </div>
        </div>
      ) : null}

      <main id="main">{children}</main>

      <footer className="site-footer">
        <div className="container">
          <div className="footer__grid">
            <div>
              <Link href={href("/")} className="brand">
                <span className="brand__mark">
                  <Image src="/brand/hatsuki-logo.png" alt="" width={40} height={40} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                </span>
                <span className="brand__text">
                  <span className="brand__name">{data.content.brand_name}</span>
                  <span className="brand__tag">{data.content.tagline}</span>
                </span>
              </Link>
              <p className="small muted" style={{ marginTop: 14, maxWidth: 300 }}>
                {data.content.trust_note} Paid transfers are verified manually before every code is released.
              </p>
              <div className="row row--wrap" style={{ marginTop: 14, gap: 8 }}>
                <span className="badge badge--cyan">GCash</span>
                <span className="badge badge--violet">Maya</span>
                <span className="badge badge--green">Verified orders</span>
              </div>
            </div>

            <div>
              <div className="footer__col-title">Shop</div>
              <Link className="footer__link" href={href("/products")}>Robux catalogue</Link>
              <Link className="footer__link" href={href("/pricing")}>Price list</Link>
              <Link className="footer__link" href={href("/how-to-order")}>How to order</Link>
              <Link className="footer__link" href={href("/payments")}>Payment methods</Link>
              <Link className="footer__link" href={href("/track")}>Track order</Link>
            </div>

            <div>
              <div className="footer__col-title">Store</div>
              <Link className="footer__link" href={href("/reviews")}>Customer reviews</Link>
              <Link className="footer__link" href={href("/announcements")}>Announcements</Link>
              <Link className="footer__link" href={href("/faq")}>FAQ</Link>
              <Link className="footer__link" href={href("/contact")}>Contact support</Link>
            </div>

            <div>
              <div className="footer__col-title">Policies</div>
              <Link className="footer__link" href={href("/terms")}>Terms of service</Link>
              <Link className="footer__link" href={href("/privacy")}>Privacy policy</Link>
              <Link className="footer__link" href={href("/refunds")}>Refund policy</Link>
              <div className="footer__col-title" style={{ marginTop: 18 }}>Support hours</div>
              <p className="small muted">{data.content.hours}</p>
            </div>
          </div>

          <div className="footer__bottom">
            <span>
              © {new Date().getFullYear()} {data.content.brand_name} — {data.content.tagline}. All rights reserved.
            </span>
            <span className="row" style={{ gap: 8 }}>
              <IconChat size={14} /> {data.content.support_email}
            </span>
          </div>
          <p className="tiny muted" style={{ marginTop: 12, lineHeight: 1.6 }}>
            HATSUKI is an independent digital reseller and is not affiliated with, endorsed by or sponsored by Roblox
            Corporation. All trademarks belong to their respective owners.
          </p>
        </div>
      </footer>

      <div className="floating-actions">
        <ReportProblemButton />
      </div>

      <ErrorBeacon />
    </>
  );
}

function DemoBanner() {
  const { href } = useStore();
  return (
    <div className="demo-banner">
      <span className="demo-chip">
        <IconAlert size={12} /> Demo mode
      </span>
      <span>
        Sample catalogue · demo orders stay in this browser · no payments, no messages, no admin access
      </span>
      <span className="row" style={{ gap: 8 }}>
        <button
          type="button"
          className="link-btn"
          onClick={() => {
            resetDemoState();
            window.location.reload();
          }}
        >
          Reset demo data
        </button>
        <Link href="/" className="link-btn">
          Exit demo
        </Link>
      </span>
    </div>
  );
}

/**
 * Client error monitoring: uncaught errors and rejected promises are sent to
 * the server, where they appear in Admin → Health.
 */
function ErrorBeacon() {
  const { mode } = useStore();
  useEffect(() => {
    if (mode !== "live") return;
    const seen = new Set<string>();
    const send = (message: string, stack?: string, severity: string = "error") => {
      const key = message.slice(0, 160);
      if (seen.has(key)) return;
      seen.add(key);
      void fetch("/api/public/errors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          stack,
          severity,
          url: window.location.href,
          context: { viewport: `${window.innerWidth}x${window.innerHeight}` },
        }),
        keepalive: true,
      }).catch(() => undefined);
    };
    const onError = (event: ErrorEvent) => send(event.message || "Script error", event.error?.stack);
    const onRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      send(reason?.message ? String(reason.message) : String(reason ?? "Unhandled rejection"), reason?.stack);
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, [mode]);
  return null;
}
