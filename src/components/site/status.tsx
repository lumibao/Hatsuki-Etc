"use client";

import type { OrderStatus } from "@/lib/types";
import { ORDER_STATUS_META } from "@/lib/types";
import { formatDateTime } from "@/lib/format";
import { IconCheck } from "../ui/icons";

const TONE_CLASS: Record<string, string> = {
  warn: "badge--amber",
  info: "badge--blue",
  progress: "badge--violet",
  success: "badge--green",
  danger: "badge--red",
  neutral: "badge--neutral",
};

export function StatusBadge({ status, size }: { status: OrderStatus; size?: "sm" | "lg" }) {
  const meta = ORDER_STATUS_META[status];
  return (
    <span
      className={`badge badge--dot ${TONE_CLASS[meta.tone]}`}
      style={size === "lg" ? { fontSize: 12.5, padding: "6px 13px" } : undefined}
    >
      {meta.label}
    </span>
  );
}

const FLOW: OrderStatus[] = ["pending_payment", "payment_verification", "processing", "completed"];

/** Customer-facing progress + audit trail. Completed is never implied. */
export function OrderTimeline({
  status,
  events,
}: {
  status: OrderStatus;
  events: { status: OrderStatus; note: string | null; created_at: number; actor: string }[];
}) {
  const currentIndex = FLOW.indexOf(status);
  const isTerminalFailure = status === "cancelled" || status === "refunded";

  return (
    <div className="timeline">
      {FLOW.map((step, index) => {
        const meta = ORDER_STATUS_META[step];
        const done = currentIndex > index || status === "completed";
        const active = currentIndex === index && !isTerminalFailure;
        const event = [...events].reverse().find((e) => e.status === step);
        return (
          <div key={step} className="timeline__item">
            <div className={`timeline__dot ${done ? "timeline__dot--done" : ""} ${active ? "timeline__dot--active" : ""}`}>
              {done ? <IconCheck size={13} /> : index + 1}
            </div>
            <div>
              <div className="timeline__title" style={{ color: active ? "#6cf0ff" : undefined }}>
                {meta.label}
              </div>
              <div className="timeline__meta">
                {event ? `${formatDateTime(event.created_at)} · ${event.note ?? meta.help}` : meta.help}
              </div>
            </div>
          </div>
        );
      })}

      {status === "refund_requested" || isTerminalFailure ? (
        <div className="timeline__item">
          <div className="timeline__dot timeline__dot--active">
            <IconCheck size={13} />
          </div>
          <div>
            <div className="timeline__title">{ORDER_STATUS_META[status].label}</div>
            <div className="timeline__meta">
              {[...events].reverse().find((e) => e.status === status)?.note ?? ORDER_STATUS_META[status].help}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
