"use client";

import Image from "next/image";
import Link from "next/link";
import { useStore } from "../site/store";
import { ProductCard } from "../site/product-card";
import {
  AnnouncementsSection,
  ContactSection,
  FaqSection,
  PaymentsSection,
  PriceTable,
  ReviewsSection,
  SectionHead,
  StepsSection,
  TrustBar,
} from "../site/sections";
import { IconArrowRight, IconBolt, IconCheck, IconClock, IconReceipt, IconShield, IconTrend } from "../ui/icons";
import { formatNumber, formatPeso } from "@/lib/format";

export function HomePage() {
  const { data, href, mode } = useStore();
  const featured = data.products.filter((product) => product.featured).slice(0, 3);
  const showcase = featured.length ? featured : data.products.slice(0, 3);
  const cheapest = data.products[0];

  return (
    <>
      <section className="hero">
        <div className="container">
          <div className="hero__grid">
            <div>
              <span className="hero__badge reveal">
                <span className="dot-live" aria-hidden="true" />
                {data.content.hero_badge}
              </span>
              <h1 className="h1 hero__title reveal reveal-2">
                {data.content.hero_title.split("—")[0]}
                <em>{data.content.hero_title.includes("—") ? `—${data.content.hero_title.split("—").slice(1).join("—")}` : ""}</em>
              </h1>
              <p className="lead hero__sub reveal reveal-3">{data.content.hero_subtitle}</p>

              <div className="hero__actions reveal reveal-4">
                <Link href={href("/products")} className="btn btn--lg">
                  <IconBolt size={18} />
                  Order Robux now
                </Link>
                <Link href={href("/track")} className="btn btn--ghost btn--lg">
                  <IconReceipt size={17} />
                  Track my order
                </Link>
              </div>

              <div className="hero__metrics">
                <div className="metric">
                  <div className="metric__value">{cheapest ? formatPeso(cheapest.price) : "₱45"}</div>
                  <div className="metric__label">Starting price</div>
                </div>
                <div className="metric">
                  <div className="metric__value">1–5 min</div>
                  <div className="metric__label">Avg. delivery</div>
                </div>
                <div className="metric">
                  <div className="metric__value">
                    {data.stats.averageRating ? data.stats.averageRating.toFixed(1) : "5.0"}★
                  </div>
                  <div className="metric__label">
                    {data.stats.reviewsCount ? `${formatNumber(data.stats.reviewsCount)} reviews` : "Verified store"}
                  </div>
                </div>
              </div>
            </div>

            <div className="hero__visual reveal reveal-2">
              <div className="hero__visual-inner">
                <span className="hero__float">
                  <span className="dot-live" aria-hidden="true" /> Store online
                </span>
                <Image
                  src="/brand/hatsuki-logo.jpg"
                  alt="HATSUKI – Instant Codes logo"
                  width={340}
                  height={340}
                  priority
                  className="hero__logo-img"
                  style={{ width: "clamp(120px, 34vw, 168px)", height: "auto" }}
                />
                <div className="hero__order-preview">
                  <div className="row row--between" style={{ marginBottom: 8 }}>
                    <strong className="small">Live order sample</strong>
                    {mode === "demo" ? <span className="demo-chip">Demo</span> : <span className="badge badge--green">Verified</span>}
                  </div>
                  <div className="hero__order-row">
                    <span>Order reference</span>
                    <span className="mono" style={{ color: "#6cf0ff" }}>
                      HTK-2027-K3D9X
                    </span>
                  </div>
                  <div className="hero__order-row">
                    <span>Package</span>
                    <span>800 Robux</span>
                  </div>
                  <div className="hero__order-row">
                    <span>Paid via</span>
                    <span>GCash · ₱650</span>
                  </div>
                  <div className="hero__order-row">
                    <span>Status</span>
                    <span style={{ color: "#6ee7b7" }}>Completed · code sent</span>
                  </div>
                  <div className="divider" style={{ margin: "10px 0" }} />
                  <div className="row" style={{ gap: 8, color: "#8f9fc4", fontSize: 12 }}>
                    <IconShield size={14} /> Payments verified manually before release
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div style={{ marginTop: "clamp(26px, 4vw, 40px)" }}>
            <TrustBar />
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container">
          <SectionHead
            eyebrow="Robux catalogue"
            title="Choose your Robux package"
            subtitle="Fixed prices in Philippine pesos. Every package is delivered as an instant code after payment verification."
            action={
              <Link href={href("/products")} className="btn btn--ghost btn--sm">
                View all packages <IconArrowRight size={15} />
              </Link>
            }
          />
          <div className="grid grid-3">
            {showcase.map((product, index) => (
              <div key={product.id} className="reveal" style={{ animationDelay: `${index * 60}ms` }}>
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--tight" id="pricing">
        <div className="container">
          <SectionHead
            eyebrow="Price list"
            title="Transparent pricing, no hidden fees"
            subtitle="What you see is what you pay. Prices include the delivery of your Robux code — no add-ons at checkout."
            action={
              <Link href={href("/pricing")} className="btn btn--ghost btn--sm">
                Full price list <IconArrowRight size={15} />
              </Link>
            }
          />
          <PriceTable products={data.products} />
          <p className="hint" style={{ marginTop: 12 }}>
            Prices updated {new Date().toLocaleDateString("en-PH", { month: "long", day: "numeric", year: "numeric" })} · All
            amounts in PHP.
          </p>
        </div>
      </section>

      <StepsSection />

      <section className="section" id="delivery">
        <div className="container">
          <SectionHead
            eyebrow="Instant code delivery"
            title="How delivery actually works"
            subtitle="No guessing. Your order page shows exactly where your code is, and the owner confirms every step by hand."
          />
          <div className="grid grid-3">
            {[
              {
                icon: <IconClock size={20} />,
                title: "1–5 minute average",
                body: data.content.delivery_note,
              },
              {
                icon: <IconShield size={20} />,
                title: "Manual verification",
                body: "The owner matches your GCash/Maya transfer against the order amount before anything is released. That is how chargeback fraud and fake receipts are stopped.",
              },
              {
                icon: <IconReceipt size={20} />,
                title: "Tracked reference numbers",
                body: "Every order is issued a reference like HTK-2027-K3D9X. Check its status any time — no account, no login.",
              },
              {
                icon: <IconCheck size={20} />,
                title: "Never auto-completed",
                body: "Orders only become Completed when the owner confirms delivery. If something fails, the order moves to Refund Requested instead of silently closing.",
              },
              {
                icon: <IconTrend size={20} />,
                title: "Peak-hour transparency",
                body: "During busy hours (6PM–11PM PHT) verification can take up to 30 minutes. You always see the live status on your order page.",
              },
              {
                icon: <IconBolt size={20} />,
                title: "Replacement guarantee",
                body: data.content.refund_policy_summary,
              },
            ].map((item, index) => (
              <article key={item.title} className="card card--hover reveal" style={{ animationDelay: `${index * 45}ms` }}>
                <div className="row" style={{ gap: 10, marginBottom: 10 }}>
                  <span className="product-card__icon" style={{ width: 38, height: 38, borderRadius: 11 }}>
                    {item.icon}
                  </span>
                  <h3 className="h3" style={{ fontSize: 16 }}>
                    {item.title}
                  </h3>
                </div>
                <p className="small muted" style={{ lineHeight: 1.65 }}>
                  {item.body}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <PaymentsSection />
      <ReviewsSection reviews={data.reviews} limit={6} />
      <AnnouncementsSection limit={3} />
      <FaqSection limit={6} />
      <ContactSection />

      <section className="section section--tight">
        <div className="container">
          <div className="glow-frame reveal">
            <div
              style={{
                padding: "clamp(26px, 5vw, 46px)",
                background: "linear-gradient(150deg, rgba(16,24,58,0.95), rgba(7,10,26,0.98))",
                borderRadius: "inherit",
                textAlign: "center",
              }}
            >
              <span className="eyebrow" style={{ justifyContent: "center" }}>
                Ready when you are
              </span>
              <h2 className="h2" style={{ marginTop: 14 }}>
                Your Robux is <span className="gradient-text">one order away</span>
              </h2>
              <p className="lead" style={{ maxWidth: 560, margin: "14px auto 0" }}>
                Pick a package, pay with GCash or Maya, and we will handle the rest. Every order comes with a reference
                number and a manual payment check.
              </p>
              <div className="row" style={{ gap: 12, justifyContent: "center", marginTop: 22, flexWrap: "wrap" }}>
                <Link href={href("/products")} className="btn btn--lg">
                  <IconBolt size={18} /> Start an order
                </Link>
                <Link href={href("/how-to-order")} className="btn btn--ghost btn--lg">
                  See how it works
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
