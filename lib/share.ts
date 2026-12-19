import type { Status } from "./rules";

/** The ONLY data a caregiver link carries: status + checklist wording + time. No health details, no place. */
export interface SharePayload {
  s: Status;
  c: string[];
  t: string; // local ISO hour, e.g. 2026-12-18T14:00
}

const STATUSES: Status[] = ["GO", "CAUTION", "STAY IN"];

export function encodeShare(p: SharePayload): string {
  const json = JSON.stringify(p);
  const b64 = btoa(unescape(encodeURIComponent(json)));
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeShare(token: string): SharePayload | null {
  try {
    const b64 = token.replace(/-/g, "+").replace(/_/g, "/");
    const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
    const p = JSON.parse(decodeURIComponent(escape(atob(padded))));
    if (!STATUSES.includes(p.s)) return null;
    if (!Array.isArray(p.c) || p.c.length > 8) return null;
    if (!p.c.every((x: unknown) => typeof x === "string" && x.length <= 240)) return null;
    if (typeof p.t !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(p.t)) return null;
    return { s: p.s, c: p.c, t: p.t };
  } catch {
    return null;
  }
}

export function formatShareTime(t: string): string {
  const [date, time] = t.split("T");
  const h = Number(time.slice(0, 2));
  return `${date}, ${h % 12 === 0 ? 12 : h % 12}:00 ${h < 12 ? "am" : "pm"} (their local time)`;
}

/** Build the caregiver URL. Query string (not #fragment) so redirects and chat apps keep it. */
export function shareUrl(origin: string, p: SharePayload): string {
  return `${origin}/share?d=${encodeShare(p)}`;
}

/** Read a token from ?d=... (current) or #... (links made by earlier versions). */
export function tokenFromLocation(search: string, hash: string): string {
  const q = new URLSearchParams(search).get("d");
  if (q) return q;
  return hash.replace(/^#/, "");
}
