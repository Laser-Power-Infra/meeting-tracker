// Reads tracker details from Google Sheets with a Google service account.
// Each tracker sheet must be shared (Viewer) with GOOGLE_CLIENT_EMAIL.
import { createSign } from "node:crypto";
import { summarizeUpdates, type TrackerMeta } from "./rules";

const b64 = (s: string) => Buffer.from(s).toString("base64url");
let token: { value: string; expires: number } | undefined;

async function accessToken(): Promise<string | null> {
  const email = process.env.GOOGLE_CLIENT_EMAIL;
  const key = process.env.GOOGLE_PRIVATE_KEY?.replace(/\n/g, "\n");
  if (!email || !key) return null;
  if (token && token.expires > Date.now()) return token.value;
  const now = Math.floor(Date.now() / 1000);
  const claim = { iss: email, scope: "https://www.googleapis.com/auth/spreadsheets.readonly", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 };
  const unsigned = `${b64(JSON.stringify({ alg: "RS256", typ: "JWT" }))}.${b64(JSON.stringify(claim))}`;
  const jwt = `${unsigned}.${createSign("RSA-SHA256").update(unsigned).sign(key, "base64url")}`;
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: jwt }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Google sign-in failed: ${res.status}`);
  const body = (await res.json()) as { access_token: string; expires_in: number };
  token = { value: body.access_token, expires: Date.now() + (body.expires_in - 60) * 1000 };
  return token.value;
}

// shortcut: cache lives in this server's memory for 10 minutes, so cards can lag the sheet by
// that long and each server keeps its own copy; move to a shared cache if that ever matters.
const TTL = 10 * 60 * 1000;
const cache = new Map<string, { at: number; meta: TrackerMeta | null }>();

// null = no details available (Google not set up, sheet not shared, or no Meeting Updates tab).
export async function trackerMeta(sheetUrl: string): Promise<TrackerMeta | null> {
  const id = /\/spreadsheets\/d\/([\w-]+)/.exec(sheetUrl)?.[1];
  if (!id) return null;
  const hit = cache.get(id);
  if (hit && Date.now() - hit.at < TTL) return hit.meta;
  let meta: TrackerMeta | null = null;
  try {
    const t = await accessToken();
    if (!t) return null;
    const res = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${id}/values/${encodeURIComponent("Meeting Updates!A2:G")}`,
      { headers: { authorization: `Bearer ${t}` }, signal: AbortSignal.timeout(8000) },
    );
    if (res.ok) meta = summarizeUpdates(((await res.json()) as { values?: string[][] }).values ?? []);
    else console.error(`Sheets ${res.status} for tracker sheet ${id}`);
  } catch (e) {
    console.error(e);
  }
  cache.set(id, { at: Date.now(), meta });
  return meta;
}
