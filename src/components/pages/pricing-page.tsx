"use client";

import Link from "next/link";
import { useStore } from "../site/store";
import { PaymentsSection, PriceTable, SectionHead, TrustBar } from "../site/sections";
import { formatPeso } from "@/lib/format";
import { IconArrowRight, IconCheck, IconShield } from "../ui/icons";

export function PricingPage() {
  const { data, href } = useStore();
  const bestRate = data.products.length
    ? [...data.products].sort((a, b) => a.price / a.robux - b.price / b.robux)[0]
    : null;

  return (
    <>
      <div className="container">
        <div className="page-hero">
          <div className="breadcrumb">
            <Link href={href("/")}>Home</Link>
            <span>/</span>
            <span>Pricing</span>
          </div>
          <SectionHead
            eyebrow="Price list"
            title="Robux prices in Philippine pesos"
            subtitle="Fixed, published pricing. The amount you see here is the amount you send — no service fees are added after checkout."
          />
          <TrustBar />
        </div>

        <PriceTable products={data.products} />

        <div className="grid grid-3" style={{ marginTop: 22 }}>
          <div className="card card--flat">
            <div className="footer__col-title">Starting price</div>
            <div className="product-card__price">{data.products.length ? formatPeso(data.products[0].price) : "₱45"}</div>
            <p className="small muted">Smallest package, ideal for testing the store.</p>
          </div>
          <div className="card card--flat">
            <div className="footer__col-title">Best rate per Robux</div>
            <div className="product-card__price">{bestRate ? bestRate.name : "1,000 Robux"}</div>
            <p className="small muted">
              {bestRate
                ? `≈ ${formatPeso(Math.round((bestRate.price / bestRate.robux) * 100))} per 100 Robux`
                : "Lowest price per Robux in the catalogue."}
            </p>
          </div>
          <div className="card card--flat">
            <div className="footer__col-title">Payment methods</div>
            <div className="product-card__price" style={{ fontSize: 20 }}>
              GCash · Maya
            </div>
            <p className="small muted">Manual verification, then instant code delivery.</p>
          </div>
        </div>

        <div className="card" style={{ marginTop: 22 }}>
          <h3 className="h3">What the price includes</h3>
          <ul className="stack" style={{ gap: 10, marginTop: 14 }}>
            {[
              "The full Robux amount listed — no deductions.",
              "Delivery of your code (or game-pass delivery for larger packages).",
              "A tracked order reference and status page.",
              "Replacement or full refund if a code fails to redeem.",
              "Human support from the store owner, not a bot.",
            ].map((item) => (
              <li key={item} className="row" style={{ gap: 10, alignItems: "flex-start" }}>
                <span style={{ color: "#6ee7b7", marginTop: 2 }}>
                  <IconCheck size={15} />
                </span>
                <span className="small">{item}</span>
              </li>
            ))}
          </ul>
          <div className="alert alert--warn" style={{ marginTop: 18 }}>
            <IconShield size={18} />
            <div className="small">
              <strong>Price changes.</strong> Prices can change with supplier rates. The price locked into your order
              reference is the price you pay, even if the catalogue updates later.
            </div>
          </div>
          <div className="row" style={{ gap: 12, marginTop: 18, flexWrap: "wrap" }}>
            <Link href={href("/products")} className="btn">
              Browse catalogue <IconArrowRight size={15} />
            </Link>
            <Link href={href("/refunds")} className="btn btn--ghost">
              Refund policy
            </Link>
          </div>
        </div>
      </div>

      <PaymentsSection />
    </>
  );
}
