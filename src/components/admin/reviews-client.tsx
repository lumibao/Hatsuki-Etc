"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ReviewRow } from "@/lib/types";
import { formatDateTime } from "@/lib/format";
import { useAdminAction } from "./rpc";
import { useToast } from "../ui/toast";
import { Modal } from "../ui/modal";
import { IconCheck, IconPlus, IconStar, IconTrash, IconUpload } from "../ui/icons";

export function ReviewsClient({ reviews, sampleCount }: { reviews: ReviewRow[]; sampleCount: number }) {
  const { push } = useToast();
  const { run, busy } = useAdminAction((message) => push(message, "success"));
  const [tab, setTab] = useState<"pending" | "published" | "hidden">("pending");
  const [replyFor, setReplyFor] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [draft, setDraft] = useState({ customerName: "", rating: 5, body: "", productName: "", orderRef: "" });
  const router = useRouter();
  const [uploadingFor, setUploadingFor] = useState<string | null>(null);

  const uploadProof = async (reviewId: string, file: File) => {
    setUploadingFor(reviewId);
    try {
      const form = new FormData();
      form.set("reviewId", reviewId);
      form.set("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: form });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) throw new Error(json.error || "Upload failed");
      push("Transaction proof attached — visible on the storefront", "success");
      router.refresh();
    } catch (error) {
      push(error instanceof Error ? error.message : "Upload failed", "error");
    } finally {
      setUploadingFor(null);
    }
  };

  const list = reviews.filter((review) => review.status === tab);

  return (
    <>
      <div className="row row--between row--wrap" style={{ gap: 10 }}>
        <div className="admin-tabs">
          {(["pending", "published", "hidden"] as const).map((key) => (
            <button key={key} type="button" className={`admin-tab ${tab === key ? "admin-tab--active" : ""}`} onClick={() => setTab(key)}>
              {key} ({reviews.filter((review) => review.status === key).length})
            </button>
          ))}
        </div>
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => setAddOpen(true)}>
          <IconPlus size={14} /> Add review manually
        </button>
      </div>

      {sampleCount > 0 ? (
        <div className="alert alert--warn">
          <IconStar size={16} />
          <div className="row row--between row--wrap" style={{ gap: 10, width: "100%" }}>
            <span className="small">
              <strong>{sampleCount} sample review{sampleCount === 1 ? "" : "s"} are live.</strong> They are placeholders
              shipped with the store so the page is not empty on day one. Replace them with real customer reviews before
              launching publicly.
            </span>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              disabled={busy !== null}
              onClick={() => void run("sample.purge", {}, "Sample reviews removed")}
            >
              Remove sample reviews
            </button>
          </div>
        </div>
      ) : null}

      {list.length ? (
        <div className="stack" style={{ gap: 10 }}>
          {list.map((review) => (
            <section key={review.id} className="admin-panel">
              <div className="admin-panel__head">
                <div>
                  <div className="admin-row__title">
                    {review.customer_name}
                    <span className="stars" aria-label={`${review.rating} stars`}>
                      {[1, 2, 3, 4, 5].map((value) => (
                        <IconStar key={value} size={12} style={{ opacity: value <= review.rating ? 1 : 0.2 }} />
                      ))}
                    </span>
                    {review.verified ? <span className="badge badge--green">verified</span> : null}
                    {review.order_ref === "SAMPLE" ? <span className="badge badge--amber">sample</span> : null}
                  </div>
                  <div className="admin-row__meta">
                    {review.product_name ? <span>{review.product_name}</span> : <span>—</span>}
                    {review.order_ref ? (
                      <>
                        <span>·</span>
                        <span className="mono">{review.order_ref}</span>
                      </>
                    ) : null}
                    <span>·</span>
                    <span>{formatDateTime(review.created_at)}</span>
                  </div>
                </div>
                <span className={`badge ${review.status === "published" ? "badge--green" : review.status === "pending" ? "badge--amber" : ""}`}>
                  {review.status}
                </span>
              </div>
              <div className="admin-panel__body" style={{ display: "grid", gap: 10 }}>
                <p className="small" style={{ lineHeight: 1.7 }}>
                  “{review.body}”
                </p>
                {review.admin_reply ? (
                  <div className="alert alert--info">
                    <div className="small">
                      <strong>Your reply:</strong> {review.admin_reply}
                    </div>
                  </div>
                ) : null}
                <div className="row row--wrap" style={{ gap: 6 }}>
                  {review.status !== "published" ? (
                    <button
                      type="button"
                      className="btn btn--sm"
                      disabled={busy !== null}
                      onClick={() => void run("review.update", { id: review.id, status: "published" }, "Review published")}
                    >
                      <IconCheck size={14} /> Publish
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      disabled={busy !== null}
                      onClick={() => void run("review.update", { id: review.id, status: "hidden" }, "Review hidden")}
                    >
                      Hide
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    disabled={busy !== null}
                    onClick={() => void run("review.update", { id: review.id, verified: !review.verified }, "Verification updated")}
                  >
                    {review.verified ? "Remove verified badge" : "Mark verified"}
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={() => {
                      setReplyFor(review.id);
                      setReplyText(review.admin_reply ?? "");
                    }}
                  >
                    Reply
                  </button>
                  {review.proof_file_id ? (
                    <a className="btn btn--ghost btn--sm" href={`/api/proofs/${review.proof_file_id}`} target="_blank" rel="noreferrer">
                      <IconCheck size={14} /> Proof attached
                    </a>
                  ) : (
                    <label className="btn btn--ghost btn--sm" style={{ cursor: "pointer" }}>
                      {uploadingFor === review.id ? <span className="spinner spinner--light" /> : <IconUpload size={14} />}
                      Attach proof
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="sr-only"
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (file) void uploadProof(review.id, file);
                          event.target.value = "";
                        }}
                      />
                    </label>
                  )}
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    disabled={busy !== null}
                    onClick={() => void run("review.delete", { id: review.id }, "Review deleted")}
                  >
                    <IconTrash size={14} /> Delete
                  </button>
                </div>
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="admin-panel">
          <div className="admin-panel__body">
            <div className="empty-state">
              <IconStar size={22} />
              <strong>No {tab} reviews</strong>
              <p className="small">Customer reviews arrive here for moderation before they appear on the storefront.</p>
            </div>
          </div>
        </div>
      )}

      <Modal open={replyFor !== null} onClose={() => setReplyFor(null)} title="Reply to review" subtitle="Shown publicly under the review.">
        <div className="stack" style={{ gap: 12 }}>
          <textarea className="textarea" value={replyText} onChange={(event) => setReplyText(event.target.value)} maxLength={500} placeholder="Thanks for the feedback! …" />
          <button
            type="button"
            className="btn btn--block"
            disabled={busy !== null}
            onClick={async () => {
              if (!replyFor) return;
              const result = await run("review.update", { id: replyFor, adminReply: replyText, status: "published" }, "Reply saved & published");
              if (result) setReplyFor(null);
            }}
          >
            Save reply
          </button>
        </div>
      </Modal>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add a review manually" subtitle="Use this only for reviews you received outside the site (e.g. Messenger) — mark them honestly.">
        <div className="stack" style={{ gap: 12 }}>
          <input className="input" placeholder="Customer display name" value={draft.customerName} onChange={(event) => setDraft({ ...draft, customerName: event.target.value })} />
          <div className="row" style={{ gap: 6 }}>
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                className="icon-btn"
                style={{ color: value <= draft.rating ? "#fbbf24" : "var(--muted)", width: 36, height: 36 }}
                onClick={() => setDraft({ ...draft, rating: value })}
                aria-label={`${value} stars`}
              >
                <IconStar size={16} />
              </button>
            ))}
          </div>
          <textarea className="textarea" placeholder="Review text" value={draft.body} onChange={(event) => setDraft({ ...draft, body: event.target.value })} />
          <input className="input" placeholder="Package (optional)" value={draft.productName} onChange={(event) => setDraft({ ...draft, productName: event.target.value })} />
          <input className="input mono" placeholder="Order reference (optional, for verification)" value={draft.orderRef} onChange={(event) => setDraft({ ...draft, orderRef: event.target.value.toUpperCase() })} />
          <button
            type="button"
            className="btn btn--block"
            disabled={busy !== null || draft.body.trim().length < 10 || draft.customerName.trim().length < 2}
            onClick={async () => {
              const result = await run("review.create", { ...draft, verified: Boolean(draft.orderRef) }, "Review added");
              if (result) {
                setAddOpen(false);
                setDraft({ customerName: "", rating: 5, body: "", productName: "", orderRef: "" });
              }
            }}
          >
            Publish review
          </button>
        </div>
      </Modal>
    </>
  );
}
