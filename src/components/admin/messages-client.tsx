"use client";

import { useState } from "react";
import type { MessageRow } from "@/lib/types";
import { formatDateTime, timeAgo } from "@/lib/format";
import { useAdminAction } from "./rpc";
import { useToast } from "../ui/toast";
import { IconChat, IconCheck, IconMail, IconTrash } from "../ui/icons";

export function MessagesClient({ messages }: { messages: MessageRow[] }) {
  const { push } = useToast();
  const { run, busy } = useAdminAction((message) => push(message, "success"));
  const [filter, setFilter] = useState<"all" | "unread" | "replied">("all");
  const [openId, setOpenId] = useState<string | null>(messages[0]?.id ?? null);
  const [reply, setReply] = useState<Record<string, string>>({});

  const list = messages.filter((message) => {
    if (filter === "unread") return !message.read_at;
    if (filter === "replied") return Boolean(message.replied_at);
    return true;
  });

  return (
    <>
      <div className="admin-tabs">
        {(["all", "unread", "replied"] as const).map((key) => (
          <button key={key} type="button" className={`admin-tab ${filter === key ? "admin-tab--active" : ""}`} onClick={() => setFilter(key)}>
            {key === "all" ? `All (${messages.length})` : key === "unread" ? `Unread (${messages.filter((m) => !m.read_at).length})` : `Replied (${messages.filter((m) => m.replied_at).length})`}
          </button>
        ))}
      </div>

      {list.length ? (
        <div className="stack" style={{ gap: 10 }}>
          {list.map((message) => {
            const open = openId === message.id;
            return (
              <section key={message.id} className="admin-panel">
                <button
                  type="button"
                  className="admin-panel__head"
                  style={{ width: "100%", background: "none", border: 0, cursor: "pointer", textAlign: "left" }}
                  onClick={() => {
                    setOpenId(open ? null : message.id);
                    if (!message.read_at) void run("message.read", { id: message.id }, "Marked as read");
                  }}
                >
                  <div>
                    <div className="admin-row__title">
                      {message.subject}
                      {!message.read_at ? <span className="badge badge--amber">New</span> : null}
                      {message.replied_at ? <span className="badge badge--green">Replied</span> : null}
                      {message.is_demo ? <span className="badge">demo</span> : null}
                    </div>
                    <div className="admin-row__meta">
                      <span>{message.name}</span>
                      <span>·</span>
                      <span>{message.email}</span>
                      {message.order_ref ? (
                        <>
                          <span>·</span>
                          <span className="mono">{message.order_ref}</span>
                        </>
                      ) : null}
                      <span>·</span>
                      <span>{timeAgo(message.created_at)}</span>
                    </div>
                  </div>
                  <span className="tiny muted">{open ? "Close" : "Open"}</span>
                </button>

                {open ? (
                  <div className="admin-panel__body" style={{ display: "grid", gap: 12 }}>
                    <p className="small" style={{ whiteSpace: "pre-wrap", lineHeight: 1.7 }}>
                      {message.body}
                    </p>
                    <div className="tiny muted">Received {formatDateTime(message.created_at)}</div>

                    {message.reply_body ? (
                      <div className="alert alert--success">
                        <div className="small">
                          <strong>Your reply ({formatDateTime(message.replied_at)}):</strong>
                          <div style={{ whiteSpace: "pre-wrap" }}>{message.reply_body}</div>
                        </div>
                      </div>
                    ) : null}

                    <div className="field">
                      <label className="label" htmlFor={`reply-${message.id}`}>
                        Reply (saved to the dashboard — send it via email or Messenger)
                      </label>
                      <textarea
                        id={`reply-${message.id}`}
                        className="textarea"
                        style={{ minHeight: 90 }}
                        value={reply[message.id] ?? ""}
                        onChange={(event) => setReply({ ...reply, [message.id]: event.target.value })}
                        placeholder={`Hi ${message.name.split(" ")[0]}, thanks for reaching out…`}
                      />
                    </div>
                    <div className="row row--wrap" style={{ gap: 8 }}>
                      <button
                        type="button"
                        className="btn btn--sm"
                        disabled={busy !== null || !(reply[message.id] ?? "").trim()}
                        onClick={async () => {
                          const result = await run("message.update", { id: message.id, replyBody: reply[message.id] }, "Reply saved");
                          if (result) setReply({ ...reply, [message.id]: "" });
                        }}
                      >
                        <IconCheck size={14} /> Save reply
                      </button>
                      <a
                        className="btn btn--ghost btn--sm"
                        href={`mailto:${message.email}?subject=${encodeURIComponent(`Re: ${message.subject} (HATSUKI)`)}&body=${encodeURIComponent(reply[message.id] ?? "")}`}
                      >
                        <IconMail size={14} /> Open in mail app
                      </a>
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        disabled={busy !== null}
                        onClick={() => void run("message.delete", { id: message.id }, "Message deleted")}
                      >
                        <IconTrash size={14} /> Delete
                      </button>
                    </div>
                  </div>
                ) : null}
              </section>
            );
          })}
        </div>
      ) : (
        <div className="admin-panel">
          <div className="admin-panel__body">
            <div className="empty-state">
              <IconChat size={22} />
              <strong>No messages in this view</strong>
              <p className="small">Customer messages from the contact form land here in real time.</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
