"use client";

import Link from "next/link";
import { useStore } from "../site/store";
import { ContactSection, FaqSection, PaymentsSection, SectionHead, StepsSection } from "../site/sections";
import { IconAlert, IconArrowRight, IconCheck, IconShield } from "../ui/icons";

export function HowToOrderPage() {
  const { data, href } = useStore();
  return (
    <>
      <div className="container">
        <div className="page-hero">
          <div className="breadcrumb">
            <Link href={href("/")}>Home</Link>
            <span>/</span>
            <span>How to order</span>
          </div>
          <SectionHead
            eyebrow="How to order"
            title="From GCash payment to Robux code"
            subtitle="Everything happens on one order page. Follow the four steps below and keep your reference number handy."
          />
        </div>

        <div className="grid grid-2" style={{ alignItems: "start" }}>
          <div className="card">
            <h3 className="h3" style={{ marginBottom: 12 }}>
              Before you start
            </h3>
            <ul className="stack" style={{ gap: 10 }}>
              {[
                "Your exact Roblox username (not your display name).",
                "A working email address for the order reference.",
                "GCash or Maya with at least the package amount + ₱0 fees.",
                "A screenshot of the transfer receipt (recommended).",
              ].map((item) => (
                <li key={item} className="row" style={{ gap: 10, alignItems: "flex-start" }}>
                  <span style={{ color: "#6cf0ff", marginTop: 2 }}>
                    <IconCheck size={15} />
                  </span>
                  <span className="small">{item}</span>
                </li>
              ))}
            </ul>
            <div className="alert alert--info" style={{ marginTop: 16 }}>
              <IconShield size={18} />
              <div className="small">
                We never ask for your Roblox password, OTP, 2FA code or GCash PIN. Only your <strong>username</strong> is
                needed for delivery.
              </div>
            </div>
          </div>

          <div className="card">
            <h3 className="h3" style={{ marginBottom: 12 }}>
              Payment accounts
            </h3>
            <div className="stack" style={{ gap: 10 }}>
              <div className="copy-row">
                <span>
                  <span className="tiny muted" style={{ display: "block" }}>
                    GCash · {data.content.gcash_name}
                  </span>
                  {data.content.gcash_number}
                </span>
              </div>
              <div className="copy-row">
                <span>
                  <span className="tiny muted" style={{ display: "block" }}>
                    Maya · {data.content.maya_name}
                  </span>
                  {data.content.maya_number}
                </span>
              </div>
            </div>
            <p className="small muted" style={{ marginTop: 12 }}>
              {data.content.payment_note}
            </p>
            <div className="alert alert--warn" style={{ marginTop: 14 }}>
              <IconAlert size={18} />
              <div className="small">
                Your order page always shows the live payment details from the store. If a number differs from what you
                see there, stop and message support.
              </div>
            </div>
          </div>
        </div>
      </div>

      <StepsSection />

      <div className="container">
        <div className="card">
          <h3 className="h3">What happens after you upload proof</h3>
          <div className="grid grid-3" style={{ marginTop: 16 }}>
            {[
              {
                title: "Payment Verification",
                body: "Your order leaves Pending Payment. The owner opens your receipt and matches the amount, sender name and reference against the GCash/Maya transaction.",
              },
              {
                title: "Processing",
                body: "Once the transfer is confirmed, the owner prepares your code or game-pass delivery. This is when most orders complete within a minute or two.",
              },
              {
                title: "Completed",
                body: "The owner marks the order Completed and your code appears on the order page. Only the owner can do this — the store never auto-completes an order.",
              },
            ].map((step) => (
              <div key={step.title} className="step-card">
                <h4 className="step-card__title" style={{ marginTop: 0, fontSize: 15 }}>
                  {step.title}
                </h4>
                <p className="step-card__body">{step.body}</p>
              </div>
            ))}
          </div>
          <div className="row" style={{ gap: 12, marginTop: 18, flexWrap: "wrap" }}>
            <Link href={href("/products")} className="btn">
              Order a package <IconArrowRight size={15} />
            </Link>
            <Link href={href("/track")} className="btn btn--ghost">
              Track an existing order
            </Link>
          </div>
        </div>
      </div>

      <PaymentsSection showNote={false} />
      <FaqSection limit={6} />
      <ContactSection />
    </>
  );
}
