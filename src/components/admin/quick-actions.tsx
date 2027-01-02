"use client";

import { useState } from "react";
import type { OrderStatus } from "@/lib/types";
import { ORDER_STATUS_META } from "@/lib/types";
import { useAdminAction } from "./rpc";
import { useToast } from "../ui/toast";
import { Modal } from "../ui/modal";

interface Option {
  status: OrderStatus;
  label: string;
  variant?: "primary" | "ghost" | "danger";
  noteLabel?: string;
  requireNote?: boolean;
}

export function StatusButtons({ orderId, ref_, options }: { orderId: string; ref_?: string; options: Option[] }) {
  const { push } = useToast();
  const { run, busy, error } = useAdminAction((message) => push(message, "success"));
  const [active, setActive] = useState<Option | null>(null);
  const [note, setNote] = useState("");

  return (
    <>
      <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
        {options.map((option) => (
          <button
            key={option.status}
            type="button"
            className={`btn btn--sm ${
              option.variant === "primary" ? "" : option.variant === "danger" ? "btn--danger" : "btn--ghost"
            }`}
            onClick={() => {
              setActive(option);
              setNote("");
            }}
          >
            {option.label}
          </button>
        ))}
      </div>

      <Modal
        open={active !== null}
        onClose={() => setActive(null)}
        title={active ? active.label : ""}
        subtitle={active ? `${ref_ ? `${ref_} · ` : ""}${ORDER_STATUS_META[active.status].help}` : undefined}
      >
        {active ? (
          <div className="stack" style={{ gap: 12 }}>
            <div className="field">
              <label className="label" htmlFor="quick-note">
                {active.noteLabel ?? "Note for the customer timeline (optional)"}
              </label>
              <textarea
                id="quick-note"
                className="textarea"
                style={{ minHeight: 74 }}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                maxLength={500}
                placeholder={active.requireNote ? "Required — explain what is missing." : "Optional message shown to the customer."}
              />
            </div>
            {error ? <div className="alert alert--error">{error}</div> : null}
            <button
              type="button"
              className={`btn btn--block ${active.variant === "danger" ? "btn--danger" : ""}`}
              disabled={busy !== null || (active.requireNote && note.trim().length < 5)}
              onClick={async () => {
                const result = await run("order.status", { orderId, status: active.status, note }, `${ORDER_STATUS_META[active.status].label} saved`);
                if (result) setActive(null);
              }}
            >
              {busy ? <span className="spinner" /> : null} Confirm
            </button>
          </div>
        ) : null}
      </Modal>
    </>
  );
}
