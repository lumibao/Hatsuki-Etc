"use client";

import Link from "next/link";
import { useStore } from "../site/store";
import { ContactSection, FaqSection, PaymentsSection, SectionHead } from "../site/sections";
import { CopyRow } from "../site/sections";
import { IconAlert, IconCheck, IconClock, IconShield, IconWallet } from "../ui/icons";

export function PaymentsPage() {
  const { data, href } = useStore();
  return (
    <>
      <div className="container">
        <div className="page-hero">
          <div className="breadcrumb">
            <Link href={href("/")}>Home</Link>
            <span>/</span>
            <span>Payments</span>
          </div>
          <SectionHead
            eyebrow="Payment methods"
            title="Pay with GCash or Maya"
            subtitle="Two channels, one rule: every transfer is verified by a human before a code leaves the store."
          />
        </div>

        <div className="grid grid-2">
          <div className="card">
            <div className="row row--between" style={{ marginBottom: 12 }}>
              <div className="pay-card__logo pay-card__logo--gcash">GCash</div>
              <span className="badge badge--green">Accepted</span>
            </div>
            <div className="stack" style={{ gap: 10 }}>
              <CopyRow label="Account name" value={data.content.gcash_name} />
              <CopyRow label="GCash number" value={data.content.gcash_number} />
            </div>
            <p className="small muted" style={{ marginTop: 12 }}>
              Send the exact order amount. Do not tick “save as contact” using the number only — always confirm the
              account name reads <strong>{data.content.gcash_name}</strong>.
            </p>
          </div>

          <div className="card">
            <div className="row row--between" style={{ marginBottom: 12 }}>
              <div className="pay-card__logo pay-card__logo--maya">Maya</div>
              <span className="badge badge--green">Accepted</span>
            </div>
            <div className="stack" style={{ gap: 10 }}>
              <CopyRow label="Account name" value={data.content.maya_name} />
              <CopyRow label="Maya number" value={data.content.maya_number} />
            </div>
            <p className="small muted" style={{ marginTop: 12 }}>
              Available for both Maya Wallet and Maya Bank transfers. Keep the reference number from the receipt — you
              will paste it on your order page.
            </p>
          </div>
        </div>

        <div className="grid grid-3" style={{ marginTop: 22 }}>
          {[
            {
              icon: <IconWallet size={18} />,
              title: "Accepted",
              body: "GCash, GCash Jr, Maya Wallet, Maya Bank. Cash-in fees from your own wallet are not covered by the store.",
            },
            {
              icon: <IconAlert size={18} />,
              title: "Not accepted",
              body: "Crypto, bank transfer, PayPal, gift cards, Roblox gift cards, load, and “send to another number” requests.",
            },
            {
              icon: <IconClock size={18} />,
              title: "Verification window",
              body: data.content.delivery_note,
            },
          ].map((item) => (
            <div key={item.title} className="card card--flat">
              <div className="row" style={{ gap: 9, marginBottom: 8 }}>
                <span style={{ color: "#6cf0ff" }}>{item.icon}</span>
                <strong className="small">{item.title}</strong>
              </div>
              <p className="small muted">{item.body}</p>
            </div>
          ))}
        </div>

        <div className="card" style={{ marginTop: 22 }}>
          <h3 className="h3">How verification protects you</h3>
          <ul className="stack" style={{ gap: 10, marginTop: 12 }}>
            {[
              "Screenshots are uploaded privately and are only visible to the store owner — never published.",
              "The owner matches the amount, sender and reference before releasing a code.",
              "If the transfer does not match, the order returns to Pending Payment with a note instead of being silently cancelled.",
              "Overpayments are refunded for the difference through the same channel.",
              "Refund requests are tracked on the order page so nothing gets lost in chat.",
            ].map((item) => (
              <li key={item} className="row" style={{ gap: 10, alignItems: "flex-start" }}>
                <span style={{ color: "#6ee7b7", marginTop: 2 }}>
                  <IconCheck size={15} />
                </span>
                <span className="small">{item}</span>
              </li>
            ))}
          </ul>
          <div className="alert alert--warn" style={{ marginTop: 16 }}>
            <IconShield size={18} />
            <div className="small">{data.content.payment_note}</div>
          </div>
          <div className="row" style={{ gap: 12, marginTop: 18, flexWrap: "wrap" }}>
            <Link href={href("/products")} className="btn">
              Order with GCash / Maya
            </Link>
            <Link href={href("/track")} className="btn btn--ghost">
              Track order
            </Link>
          </div>
        </div>
      </div>

      <PaymentsSection showNote={false} />
      <FaqSection limit={5} />
      <ContactSection />
    </>
  );
}
