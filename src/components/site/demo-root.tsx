"use client";

import Link from "next/link";
import { useMemo } from "react";
import { SiteShell } from "./site-shell";
import { StoreProvider, demoData } from "./store";
import { createDemoAdapter } from "./demo-store";
import { HomePage } from "../pages/home-page";
import { ProductsPage } from "../pages/products-page";
import { PricingPage } from "../pages/pricing-page";
import { HowToOrderPage } from "../pages/how-to-order-page";
import { PaymentsPage } from "../pages/payments-page";
import { TrackPage } from "../pages/track-page";
import { CheckoutPage } from "../pages/checkout-page";
import { ReceiptPage } from "../pages/receipt-page";
import {
  AnnouncementsPage,
  ContactPage,
  FaqPage,
  LegalPage,
  ReviewsPage,
} from "../pages/content-pages";

/**
 * Demo mode: the complete customer experience with sample data.
 * The adapter never calls the API, so no real order, message or report exists,
 * and the administrator dashboard is not reachable from here.
 */
export function DemoRoot({ segments }: { segments: string[] }) {
  const adapter = useMemo(() => createDemoAdapter(), []);
  const data = useMemo(() => demoData(), []);
  const path = segments.map((segment) => decodeURIComponent(segment));

  const render = () => {
    const [first, second] = path;
    if (!first) return <HomePage />;
    if (first === "products") return <ProductsPage />;
    if (first === "pricing") return <PricingPage />;
    if (first === "how-to-order") return <HowToOrderPage />;
    if (first === "payments") return <PaymentsPage />;
    if (first === "faq") return <FaqPage />;
    if (first === "reviews") return <ReviewsPage />;
    if (first === "announcements") return <AnnouncementsPage />;
    if (first === "contact") return <ContactPage />;
    if (first === "track") return <TrackPage />;
    if (first === "terms") return <LegalPage slug="terms" />;
    if (first === "privacy") return <LegalPage slug="privacy" />;
    if (first === "refunds") return <LegalPage slug="refunds" />;
    if (first === "order" && second) return <CheckoutPage slug={second} />;
    if (first === "receipt" && second) return <ReceiptPage reference={second.toUpperCase()} />;
    return (
      <div className="container" style={{ paddingBlock: 70 }}>
        <div className="empty-state">
          <strong>That demo page does not exist</strong>
          <p className="small">Try the catalogue, pricing or tracking pages.</p>
          <Link href="/demo" className="btn btn--sm" style={{ marginTop: 8 }}>
            Back to demo home
          </Link>
        </div>
      </div>
    );
  };

  return (
    <StoreProvider mode="demo" data={data} adapter={adapter} base="/demo">
      <SiteShell>{render()}</SiteShell>
    </StoreProvider>
  );
}
