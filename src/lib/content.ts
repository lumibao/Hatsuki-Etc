import { all, now, run } from "./db";
import type { SiteContent } from "./types";
import { DEFAULT_CONTENT as DEFAULTS } from "./brand";

/**
 * Editable website copy. Everything here can be changed from
 * /admin/content without touching code, and falls back to these defaults.
 */
export { DEFAULT_CONTENT } from "./brand";

export function getContent(): SiteContent {
  const rows = all<{ key: string; value: string }>("SELECT key, value FROM content");
  const merged: SiteContent = { ...DEFAULTS };
  for (const row of rows) {
    if (row.value === "__NULL__") continue;
    if (row.key === "announcement_active") {
      merged.announcement_active = row.value === "true";
      continue;
    }
    if (row.key in merged) merged[row.key] = row.value;
  }
  return merged;
}

export function setContent(key: string, value: string): void {
  run(
    `INSERT INTO content (key, value, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    key,
    value,
    now(),
  );
}
