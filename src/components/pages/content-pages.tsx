"use client";

import Link from "next/link";
import { useStore } from "../site/store";
import {
  AnnouncementsSection,
  ContactSection,
  FaqSection,
  ReviewsSection,
  SectionHead,
} from "../site/sections";
import { IconArrowRight, IconCheck, IconShield } from "../ui/icons";

function PageHero({
  crumb,
  eyebrow,
  title,
  subtitle,
}: {
  crumb: string;
  eyebrow: string;
  title: string;
  subtitle: string;
}) {
  const href = useStore().href;
  return (
    <div className="page-hero">
      <div className="breadcrumb">
        <Link href={href("/")}>Home</Link>
        <span>/</span>
        <span>{crumb}</span>
      </div>
      <SectionHead eyebrow={eyebrow} title={title} subtitle={subtitle} />
    </div>
  );
}

export function FaqPage() {
  return (
    <>
      <div className="container">
        <PageHero
          crumb="FAQ"
          eyebrow="Frequently asked"
          title="Everything about ordering, payment and delivery"
          subtitle="Twelve answers to the questions customers ask most. If yours is missing, message the owner — the reply usually lands within a few hours."
        />
      </div>
      <FaqSection />
      <ContactSection />
    </>
  );
}

export function ReviewsPage() {
  const { data } = useStore();
  return (
    <>
      <div className="container">
        <PageHero
          crumb="Reviews"
          eyebrow="Customer reviews"
          title="Verified purchases from real orders"
          subtitle="Reviews tied to completed order references are marked as verified. The store owner publishes every review manually — nothing is auto-posted."
        />
        <div className="grid grid-4">
          <div className="card card--flat">
            <div className="footer__col-title">Average rating</div>
            <div className="product-card__price">
              {data.stats.averageRating ? data.stats.averageRating.toFixed(1) : "—"}★
            </div>
          </div>
          <div className="card card--flat">
            <div className="footer__col-title">Published reviews</div>
            <div className="product-card__price">{data.stats.reviewsCount}</div>
          </div>
          <div className="card card--flat">
            <div className="footer__col-title">Orders delivered</div>
            <div className="product-card__price">{data.stats.ordersDelivered}</div>
          </div>
          <div className="card card--flat">
            <div className="footer__col-title">Robux delivered</div>
            <div className="product-card__price" style={{ fontSize: 21 }}>
              {data.stats.robuxDelivered.toLocaleString("en-PH")}
            </div>
          </div>
        </div>
      </div>
      <ReviewsSection reviews={data.reviews} />
      <ContactSection />
    </>
  );
}

export function AnnouncementsPage() {
  return (
    <>
      <div className="container">
        <PageHero
          crumb="Announcements"
          eyebrow="Store updates"
          title="Announcements & service notices"
          subtitle="Delivery windows, policy changes and new features — published directly from the owner's dashboard."
        />
      </div>
      <AnnouncementsSection />
      <ContactSection />
    </>
  );
}

export function ContactPage() {
  return (
    <>
      <div className="container">
        <PageHero
          crumb="Contact"
          eyebrow="Support"
          title="Contact HATSUKI"
          subtitle="Order questions, payment follow-ups or a broken page — pick the channel that suits you. Include your reference number when you have one."
        />
      </div>
      <ContactSection />
      <FaqSection limit={5} />
    </>
  );
}

const LEGAL: Record<string, { title: string; eyebrow: string; intro: string; sections: { heading: string; body: string }[] }> = {
  terms: {
    title: "Terms of Service",
    eyebrow: "Legal",
    intro:
      "These terms explain the rules for buying Robux codes from HATSUKI. By placing an order you accept them. If anything is unclear, contact support before paying.",
    sections: [
      {
        heading: "1. About the store",
        body: "HATSUKI – Instant Codes is an independent digital reseller of Roblox Robux codes operating in the Philippines. HATSUKI is not affiliated with, endorsed by or sponsored by Roblox Corporation. Roblox and Robux are trademarks of Roblox Corporation.",
      },
      {
        heading: "2. Orders and references",
        body: "Submitting an order creates a reference number (HTK-YYYY-XXXXX) and an obligation to pay the exact amount shown. Orders are only fulfilled once payment is verified by the store owner. Submitting an order does not guarantee stock; if a package becomes unavailable you will be offered an alternative or a full refund.",
      },
      {
        heading: "3. Your responsibilities",
        body: "You must supply an accurate Roblox username and contact email. You must not share your Roblox password, OTP, 2FA code or GCash/Maya PIN with anyone, including HATSUKI — we never ask for them. You are responsible for redeeming codes promptly and for keeping your reference number.",
      },
      {
        heading: "4. Pricing and payment",
        body: "All prices are in Philippine pesos and may change without notice; the price locked into your order reference applies to that order. Payments are accepted via GCash and Maya only. Bank fees, cash-in fees and wallet charges are the customer's responsibility.",
      },
      {
        heading: "5. Delivery",
        body: "Typical delivery is 1–5 minutes after payment verification during support hours. Peak periods may extend this to 30 minutes or, in rare cases, the next business day. Codes are delivered on the order status page and/or your registered email.",
      },
      {
        heading: "6. Refunds",
        body: "See the Refund Policy. In short: undelivered or invalid codes are refunded in full. Once a valid code has been delivered and redeemed, the sale is final.",
      },
      {
        heading: "7. Fraud and abuse",
        body: "Fake receipts, chargebacks, disputed transfers after delivery, or attempts to access the administrator dashboard will be reported, the order cancelled, and the customer banned from future purchases.",
      },
      {
        heading: "8. Liability",
        body: "HATSUKI's liability is limited to the amount paid for the affected order. We are not responsible for Roblox account restrictions, game bans, or actions taken by Roblox Corporation against your account.",
      },
      {
        heading: "9. Changes",
        body: "These terms may be updated. Material changes are announced on the Announcements page with the effective date.",
      },
    ],
  },
  privacy: {
    title: "Privacy Policy",
    eyebrow: "Legal",
    intro:
      "This policy explains what HATSUKI collects, why, and how long it is kept. The short version: we collect only what is needed to fulfil an order and support you afterwards.",
    sections: [
      {
        heading: "What we collect",
        body: "Order details: name, Roblox username, email address, optional mobile number, package ordered, payment method, payment reference and any proof-of-payment screenshot you upload. Support data: messages, reviews and problem reports you submit, including an optional screenshot and the page/device where a problem occurred.",
      },
      {
        heading: "Technical data",
        body: "Like any website we log limited technical information: IP address, browser user-agent, timestamps, and errors generated while using the site. This is used for security (rate limiting, fraud prevention) and reliability (error monitoring).",
      },
      {
        heading: "Payment information",
        body: "We never collect or store your GCash/Maya PIN, OTP, full card number or wallet balance. Uploaded receipts may show your name and reference number — they are stored privately and are only visible to the store owner.",
      },
      {
        heading: "Who can see your data",
        body: "Only the store owner, through a password (and optionally 2FA) protected dashboard. Payment proofs are not public. Public reviews show only the display name you choose.",
      },
      {
        heading: "Retention",
        body: "Order records are kept for accounting and dispute resolution. Payment screenshots and problem reports can be deleted once resolved. You may request deletion of your personal data by contacting support, except where we must keep transaction records.",
      },
      {
        heading: "Security",
        body: "Administrator sessions are server-side, HTTP-only and expire automatically. Sensitive actions are rate limited and audited. Uploads are validated by file type and size. No secret keys are shipped to the browser.",
      },
      {
        heading: "Your rights",
        body: "You can request access to, correction of, or deletion of your personal data under the Philippine Data Privacy Act (RA 10173). Contact the support email listed on this site.",
      },
      {
        heading: "Children",
        body: "The store is intended for users aged 13 and above. Minors should order with the knowledge of a parent or guardian.",
      },
    ],
  },
  refunds: {
    title: "Refund Policy",
    eyebrow: "Legal",
    intro:
      "Clear rules so there is no argument later. Refunds are processed through the same GCash/Maya account used to pay.",
    sections: [
      {
        heading: "Full refunds",
        body: "You receive a full refund if: the code is not delivered within 24 hours of verified payment, the delivered code is invalid or already redeemed, or the order is cancelled by the store before delivery.",
      },
      {
        heading: "Partial refunds",
        body: "If you overpaid, the difference is refunded. If a package was substituted with a smaller amount at your request, the difference is refunded.",
      },
      {
        heading: "No refunds",
        body: "Once a valid code has been delivered and successfully redeemed, the sale is final. Refunds are also refused for orders where the customer provided an incorrect Roblox username, or where the customer's account is restricted by Roblox.",
      },
      {
        heading: "How to request",
        body: "Open your order page and tap Refund Requested, or message support with your reference number and the reason. You will see the request tracked on the order status page.",
      },
      {
        heading: "Timeline",
        body: "Refund requests are reviewed within 24 hours. Approved refunds are sent back to your GCash/Maya account within 24 hours of approval. Your bank or wallet may take additional time to reflect the amount.",
      },
      {
        heading: "Disputes",
        body: "If you believe a decision was wrong, reply to the order thread with additional evidence (receipt, screenshot). The store owner's decision after review is final, and unresolved concerns can be raised with the payment provider.",
      },
    ],
  },
};

export function LegalPage({ slug }: { slug: "terms" | "privacy" | "refunds" }) {
  const href = useStore().href;
  const page = LEGAL[slug];
  return (
    <div className="container">
      <PageHero crumb={page.title} eyebrow={page.eyebrow} title={page.title} subtitle={page.intro} />
      <div className="grid" style={{ gridTemplateColumns: "minmax(0,1fr)", gap: 16 }}>
        {page.sections.map((section, index) => (
          <article key={section.heading} className="card card--flat reveal" style={{ animationDelay: `${index * 30}ms` }}>
            <h3 className="h3" style={{ fontSize: 17 }}>
              {section.heading}
            </h3>
            <p className="small muted" style={{ marginTop: 8, lineHeight: 1.75 }}>
              {section.body}
            </p>
          </article>
        ))}
      </div>
      <div className="card" style={{ marginTop: 22 }}>
        <div className="row row--wrap row--between" style={{ gap: 12 }}>
          <div className="row" style={{ gap: 8 }}>
            <IconShield size={16} />
            <span className="small">Questions about this policy? Message support with your reference number.</span>
          </div>
          <div className="row" style={{ gap: 10, flexWrap: "wrap" }}>
            <Link href={href("/contact")} className="btn btn--ghost btn--sm">
              Contact support
            </Link>
            <Link href={href("/faq")} className="btn btn--ghost btn--sm">
              Read the FAQ <IconArrowRight size={14} />
            </Link>
          </div>
        </div>
        <p className="tiny muted" style={{ marginTop: 12 }}>
          <IconCheck size={13} /> Last updated {new Date().toLocaleDateString("en-PH", { month: "long", year: "numeric" })}.
        </p>
      </div>
    </div>
  );
}
