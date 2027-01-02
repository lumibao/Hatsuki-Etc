"use client";

import { useState } from "react";
import type { AnnouncementRow } from "@/lib/types";
import { formatDateTime } from "@/lib/format";
import { useAdminAction } from "./rpc";
import { useToast } from "../ui/toast";
import { Modal } from "../ui/modal";
import { IconEdit, IconPlus, IconTrash } from "../ui/icons";

interface Draft {
  id?: string;
  title: string;
  body: string;
  kind: string;
  pinned: boolean;
  published: boolean;
}

const EMPTY: Draft = { title: "", body: "", kind: "update", pinned: false, published: true };

const KINDS = ["update", "safety", "feature", "promo", "maintenance"];

export function AnnouncementsClient({ announcements }: { announcements: AnnouncementRow[] }) {
  const { push } = useToast();
  const { run, busy, error } = useAdminAction((message) => push(message, "success"));
  const [draft, setDraft] = useState<Draft | null>(null);

  const save = async () => {
    if (!draft) return;
    const payload = { title: draft.title, body: draft.body, kind: draft.kind, pinned: draft.pinned, published: draft.published };
    const result = draft.id
      ? await run("announcement.update", { id: draft.id, ...payload }, "Announcement updated")
      : await run("announcement.create", payload, "Announcement published");
    if (result) setDraft(null);
  };

  return (
    <>
      <div className="row row--between row--wrap" style={{ gap: 10 }}>
        <p className="small muted">Published announcements appear on the home page and the announcements page instantly.</p>
        <button type="button" className="btn btn--sm" onClick={() => setDraft({ ...EMPTY })}>
          <IconPlus size={15} /> New announcement
        </button>
      </div>

      <div className="stack" style={{ gap: 10 }}>
        {announcements.map((item) => (
          <section key={item.id} className="admin-panel">
            <div className="admin-panel__body" style={{ display: "grid", gap: 8 }}>
              <div className="admin-row__title">
                {item.title}
                <span className="badge badge--cyan">{item.kind}</span>
                {item.pinned ? <span className="badge badge--violet">pinned</span> : null}
                {!item.published ? <span className="badge badge--red">draft</span> : null}
              </div>
              <p className="small muted" style={{ whiteSpace: "pre-wrap", lineHeight: 1.6 }}>
                {item.body}
              </p>
              <div className="row row--between row--wrap" style={{ gap: 8 }}>
                <span className="tiny muted">{formatDateTime(item.published_at ?? item.created_at)}</span>
                <div className="row" style={{ gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={() =>
                      setDraft({
                        id: item.id,
                        title: item.title,
                        body: item.body,
                        kind: item.kind,
                        pinned: Boolean(item.pinned),
                        published: Boolean(item.published),
                      })
                    }
                  >
                    <IconEdit size={14} /> Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    disabled={busy !== null}
                    onClick={() => void run("announcement.update", { id: item.id, published: !item.published }, item.published ? "Unpublished" : "Published")}
                  >
                    {item.published ? "Unpublish" : "Publish"}
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    disabled={busy !== null}
                    onClick={() => {
                      if (window.confirm("Delete this announcement?")) void run("announcement.delete", { id: item.id }, "Announcement deleted");
                    }}
                  >
                    <IconTrash size={14} />
                  </button>
                </div>
              </div>
            </div>
          </section>
        ))}
        {!announcements.length ? (
          <div className="admin-panel">
            <div className="admin-panel__body">
              <p className="small muted">No announcements yet. Publish one to show a store update on the home page.</p>
            </div>
          </div>
        ) : null}
      </div>

      <Modal open={draft !== null} onClose={() => setDraft(null)} title={draft?.id ? "Edit announcement" : "New announcement"}>
        {draft ? (
          <div className="stack" style={{ gap: 12 }}>
            <div className="field">
              <label className="label">Title</label>
              <input className="input" value={draft.title} maxLength={120} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
            </div>
            <div className="field">
              <label className="label">Body</label>
              <textarea className="textarea" style={{ minHeight: 110 }} maxLength={2000} value={draft.body} onChange={(event) => setDraft({ ...draft, body: event.target.value })} />
            </div>
            <div className="field">
              <label className="label">Type</label>
              <select className="select" value={draft.kind} onChange={(event) => setDraft({ ...draft, kind: event.target.value })}>
                {KINDS.map((kind) => (
                  <option key={kind} value={kind}>
                    {kind}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-2" style={{ gap: 10 }}>
              <label className="choice">
                <input type="checkbox" checked={draft.pinned} onChange={(event) => setDraft({ ...draft, pinned: event.target.checked })} />
                Pin to top
              </label>
              <label className="choice">
                <input type="checkbox" checked={draft.published} onChange={(event) => setDraft({ ...draft, published: event.target.checked })} />
                Published
              </label>
            </div>
            {error ? <div className="alert alert--error">{error}</div> : null}
            <button type="button" className="btn btn--block" disabled={busy !== null} onClick={save}>
              {busy ? <span className="spinner" /> : null} Save
            </button>
          </div>
        ) : null}
      </Modal>
    </>
  );
}
