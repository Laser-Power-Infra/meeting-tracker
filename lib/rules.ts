// Pure access + validation rules. Only node built-ins, so `node --test` can load it directly.
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${scryptSync(password, salt, 32).toString("hex")}`;
}

export function verifyPassword(password: string, stored: string | null | undefined): boolean {
  const [salt, hash] = (stored ?? "").split(":");
  if (!salt || !hash) return false;
  const want = Buffer.from(hash, "hex");
  return want.length === 32 && timingSafeEqual(scryptSync(password, Buffer.from(salt, "hex"), 32), want);
}

// An error whose message is safe and useful to show to the person using the form.
export class UserError extends Error {}

// Stable colour slot (0-4) for a person, so their dot looks the same on every page.
export const ownerHue = (id: string) => [...id].reduce((n, c) => n + c.charCodeAt(0), 0) % 5;

export type Access = { email: string; isAdmin: boolean; owners: string[] };

// Admins see every owner. Everyone else sees only the owners granted to them.
// Not an admin and not in app_user = no access at all.
export function resolveAccess(
  email: string,
  envAdmins: string[],
  user: { isAdmin: boolean } | null,
  grants: string[],
  allOwners: string[],
): Access | null {
  email = email.trim().toLowerCase();
  const isAdmin = envAdmins.includes(email) || !!user?.isAdmin;
  if (!isAdmin && !user) return null;
  return { email, isAdmin, owners: isAdmin ? allOwners : grants.filter((o) => allOwners.includes(o)) };
}

// Self sign-up is open only to addresses at the same company domain as an admin.
// shortcut: the address is not verified by email, so anyone who can reach the site can claim
// a company address and pick a team; add admin approval or email verification before going public.
export function canSignUp(email: string, envAdmins: string[]): boolean {
  const domain = (e: string) => e.slice(e.lastIndexOf("@"));
  return /^\S+@\S+\.\S+$/.test(email) && !envAdmins.includes(email) && envAdmins.some((a) => domain(a) === domain(email));
}

function httpsHost(url: string): string | null {
  try {
    const u = new URL(url);
    return u.protocol === "https:" ? u.hostname : null;
  } catch {
    return null;
  }
}

export const isDriveUrl = (url: string) => ["drive.google.com", "docs.google.com"].includes(httpsHost(url) ?? "");

export const isSheetUrl = (url: string) =>
  httpsHost(url) === "docs.google.com" && new URL(url).pathname.startsWith("/spreadsheets/d/");

export const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s));

// What a tracker card shows, worked out from the sheet's "Meeting Updates" tab
// (columns: Meeting Date, Activity ID, Activity, Update, Approve, Approved By, Applied On).
export type TrackerMeta = { lastMeeting: string | null; meetings: number; updates: number; pending: number; summary: string };

const MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");

// "24-Oct-2026" (the trackers' date format) -> "2026-10-24". Anything else is ignored.
function sheetDate(s: string): string | null {
  const m = /^(\d{1,2})[-\s/]([A-Za-z]{3})[A-Za-z]*[-\s/](\d{4})$/.exec(s.trim());
  const month = m ? MONTHS.indexOf(m[2].toLowerCase()) : -1;
  return m && month >= 0 ? `${m[3]}-${String(month + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}` : null;
}

export function summarizeUpdates(rows: string[][]): TrackerMeta {
  const dated = rows
    .map((r) => ({ date: sheetDate(r[0] ?? ""), id: (r[1] ?? "").trim(), update: r[3] ?? "", approved: (r[4] ?? "").toUpperCase() === "TRUE" }))
    .filter((r) => r.date);
  const dates = [...new Set(dated.map((r) => r.date!))].sort();
  const lastMeeting = dates.at(-1) ?? null;
  const last = dated.filter((r) => r.date === lastMeeting);
  const firstLine = (last.find((r) => r.id === "SUMMARY")?.update ?? "").split("\n")[0];
  return {
    lastMeeting,
    meetings: dates.length,
    updates: last.filter((r) => r.id !== "SUMMARY").length,
    pending: dated.filter((r) => !r.approved).length,
    // Drop the bullet and the "(12:44)" recording timestamp.
    summary: firstLine.replace(/^[•\-\s]+/, "").replace(/\s*\(\d{1,2}:\d{2}\)\s*$/, "").slice(0, 300),
  };
}
