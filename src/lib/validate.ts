import { ApiError } from "./api";

export interface FieldOptions {
  min?: number;
  max?: number;
  label?: string;
  required?: boolean;
  pattern?: RegExp;
  patternMessage?: string;
}

export function text(value: unknown, options: FieldOptions = {}): string {
  const label = options.label ?? "Field";
  if (value === null || value === undefined) {
    if (options.required) throw new ApiError(400, `${label} is required.`);
    return "";
  }
  const raw = String(value).trim().replace(/\r\n/g, "\n");
  if (options.required && raw.length === 0) throw new ApiError(400, `${label} is required.`);
  if (raw.length > 0) {
    if (options.min && raw.length < options.min) {
      throw new ApiError(400, `${label} must be at least ${options.min} characters.`);
    }
    if (options.max && raw.length > options.max) {
      throw new ApiError(400, `${label} must be under ${options.max} characters.`);
    }
    if (options.pattern && !options.pattern.test(raw)) {
      throw new ApiError(400, options.patternMessage ?? `${label} is not in a valid format.`);
    }
  }
  return raw;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

export function email(value: unknown, required = true): string {
  const raw = text(value, { label: "Email address", required, max: 200 });
  if (raw && !EMAIL_RE.test(raw)) throw new ApiError(400, "Enter a valid email address.");
  return raw.toLowerCase();
}

export function phPhone(value: unknown, required = false): string {
  const raw = text(value, { label: "Mobile number", required, max: 30 });
  if (!raw) return "";
  const digits = raw.replace(/[\s()-]/g, "");
  if (!/^(\+?63|0)9\d{9}$/.test(digits)) {
    throw new ApiError(400, "Enter a valid PH mobile number, e.g. 0917 123 4567.");
  }
  return raw;
}

export function robloxUsername(value: unknown): string {
  return text(value, {
    label: "Roblox username",
    required: true,
    min: 3,
    max: 20,
    pattern: /^[A-Za-z0-9_]+$/,
    patternMessage: "Roblox usernames can only contain letters, numbers and underscores (3–20 characters).",
  });
}

export function oneOf<T extends string>(value: unknown, allowed: readonly T[], label: string): T {
  const raw = String(value ?? "").toLowerCase();
  if (!allowed.includes(raw as T)) {
    throw new ApiError(400, `${label} must be one of: ${allowed.join(", ")}.`);
  }
  return raw as T;
}

export function intValue(value: unknown, options: { label?: string; min?: number; max?: number; required?: boolean } = {}): number {
  const label = options.label ?? "Value";
  const raw = String(value ?? "").trim();
  if (!raw) {
    if (options.required) throw new ApiError(400, `${label} is required.`);
    return 0;
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) throw new ApiError(400, `${label} must be a number.`);
  const int = Math.round(parsed);
  if (options.min !== undefined && int < options.min) throw new ApiError(400, `${label} must be at least ${options.min}.`);
  if (options.max !== undefined && int > options.max) throw new ApiError(400, `${label} must be at most ${options.max}.`);
  return int;
}

/** Converts a peso input ("45", "45.50", "₱1,299") into integer centavos. */
export function moneyToCentavos(value: unknown, label = "Price"): number {
  const raw = String(value ?? "").replace(/[₱,\s]/g, "");
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) throw new ApiError(400, `${label} must be a valid amount.`);
  if (parsed > 1_000_000) throw new ApiError(400, `${label} is unrealistically high.`);
  return Math.round(parsed * 100);
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function boolean(value: unknown): boolean {
  return value === true || value === "true" || value === 1 || value === "1" || value === "on";
}
