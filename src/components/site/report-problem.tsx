"use client";

import { useState } from "react";
import { Modal } from "../ui/modal";
import { useToast } from "../ui/toast";
import { useStore } from "./store";
import { IconAlert, IconUpload } from "../ui/icons";

/** Floating "Report a Problem" entry point available on every public page. */
export function ReportProblemButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="report-btn" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <IconAlert size={16} />
        Report a Problem
      </button>
      <ReportProblemModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}

export function ReportProblemModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { adapter, mode } = useStore();
  const { push } = useToast();
  const [description, setDescription] = useState("");
  const [page, setPage] = useState("");
  const [deviceType, setDeviceType] = useState<string>("android");
  const [contact, setContact] = useState("");
  const [severity, setSeverity] = useState("normal");
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const detectedPage = () => {
    if (typeof window === "undefined") return "";
    return page || `${window.location.pathname}${window.location.search}`;
  };

  const detectDevice = () => {
    if (deviceType) return deviceType;
    if (typeof navigator === "undefined") return "other";
    const ua = navigator.userAgent.toLowerCase();
    if (/iphone|ipod/.test(ua)) return "iphone";
    if (/ipad|tablet/.test(ua)) return "tablet";
    if (/android/.test(ua)) return "android";
    return "desktop";
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (description.trim().length < 10) {
      setError("Please describe the problem in at least 10 characters so we can investigate.");
      return;
    }
    setSubmitting(true);
    try {
      const result = await adapter.reportBug({
        description: description.trim(),
        page: detectedPage(),
        deviceType: detectDevice(),
        contact: contact.trim(),
        severity,
        screenshot,
      });
      setDone(result.ref);
      push(
        mode === "demo" ? "Demo report captured locally — nothing was sent." : "Problem report sent to the store owner.",
        "success",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the report.");
    } finally {
      setSubmitting(false);
    }
  };

  const close = () => {
    onClose();
    setDone(null);
    setError(null);
    setDescription("");
    setScreenshot(null);
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={done ? "Report received" : "Report a Problem"}
      subtitle={
        done
          ? undefined
          : mode === "demo"
            ? "Demo mode: this report stays in your browser and is never sent."
            : "Tell us what broke. Reports go straight to the store owner's dashboard."
      }
    >
      {done ? (
        <div className="stack" style={{ gap: 16 }}>
          <div className="alert alert--success">
            <IconAlert size={18} />
            <div>
              <strong>Reference {done}</strong>
              <div className="small">
                {mode === "demo"
                  ? "This is a demo reference. In the live store the owner sees your report within seconds."
                  : "The owner has been notified. We usually reply within a few hours."}
              </div>
            </div>
          </div>
          <button type="button" className="btn btn--block" onClick={close}>
            Done
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="stack" style={{ gap: 14 }}>
          <div className="field">
            <label className="label" htmlFor="bug-desc">
              What went wrong? <span aria-hidden="true">*</span>
            </label>
            <textarea
              id="bug-desc"
              className="textarea"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Example: tapping Order Now on the 800 Robux card shows a blank page on my phone."
              maxLength={2000}
              required
            />
            <span className="hint">{description.length}/2000</span>
          </div>

          <div className="grid grid-2" style={{ gap: 12 }}>
            <div className="field">
              <label className="label" htmlFor="bug-page">
                Page (auto-filled)
              </label>
              <input
                id="bug-page"
                className="input"
                value={page}
                onChange={(event) => setPage(event.target.value)}
                placeholder="Leave blank to attach the current page"
              />
            </div>
            <div className="field">
              <label className="label" htmlFor="bug-device">
                Device type
              </label>
              <select id="bug-device" className="select" value={deviceType} onChange={(event) => setDeviceType(event.target.value)}>
                <option value="android">Android phone</option>
                <option value="iphone">iPhone</option>
                <option value="tablet">Tablet</option>
                <option value="desktop">Desktop / laptop</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <div className="field">
            <span className="label">How serious is it?</span>
            <div className="choice-grid">
              {[
                { value: "low", label: "Minor" },
                { value: "normal", label: "Normal" },
                { value: "high", label: "Blocking" },
              ].map((option) => (
                <label key={option.value} className={`choice ${severity === option.value ? "choice--active" : ""}`}>
                  <input
                    type="radio"
                    name="severity"
                    value={option.value}
                    checked={severity === option.value}
                    onChange={() => setSeverity(option.value)}
                  />
                  {option.label}
                </label>
              ))}
            </div>
          </div>

          <div className="field">
            <label className="label" htmlFor="bug-contact">
              Contact info (optional)
            </label>
            <input
              id="bug-contact"
              className="input"
              value={contact}
              onChange={(event) => setContact(event.target.value)}
              placeholder="Email or mobile number so we can follow up"
            />
          </div>

          <div className="field">
            <label className="label" htmlFor="bug-shot">
              Screenshot (optional, max 5 MB)
            </label>
            <label className="choice" htmlFor="bug-shot" style={{ cursor: "pointer" }}>
              <IconUpload size={17} />
              <span className="small">{screenshot ? screenshot.name : "Attach an image"}</span>
              <input
                id="bug-shot"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(event) => setScreenshot(event.target.files?.[0] ?? null)}
              />
            </label>
          </div>

          {error ? <div className="alert alert--error">{error}</div> : null}

          <button type="submit" className="btn btn--block" disabled={submitting}>
            {submitting ? <span className="spinner" /> : null}
            {submitting ? "Sending…" : "Send report"}
          </button>
          <p className="hint center">
            In a hurry? Message us on Messenger instead — but include the page where the problem happened.
          </p>
        </form>
      )}
    </Modal>
  );
}
