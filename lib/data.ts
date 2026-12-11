import { db } from "./db";
import { isDate, isDriveUrl, isSheetUrl, UserError } from "./rules";

// Shared by the web forms and the n8n ingest endpoint, so both get the same checks.
// Callers decide WHO may write; these decide WHAT is valid.

async function checkOwner(owner: string) {
  if (!owner || !(await db.owner.findUnique({ where: { id: owner } }))) throw new UserError(`Unknown owner "${owner}"`);
}

export async function upsertTracker(t: { name: string; sheetUrl: string; owner: string }) {
  const name = t.name?.trim();
  if (!name) throw new UserError("Give the tracker a name.");
  if (!isSheetUrl(t.sheetUrl ?? "")) throw new UserError("That isn't a Google Sheets link. Copy the link from the sheet's address bar.");
  await checkOwner(t.owner);
  const data = { sheetUrl: t.sheetUrl, ownerId: t.owner };
  await db.tracker.upsert({ where: { name }, create: { name, ...data }, update: data });
}

export async function addMeeting(m: {
  title: string; date: string; owner: string; driveUrl?: string; notes?: string; submittedBy: string;
}) {
  const title = m.title?.trim();
  if (!title) throw new UserError("Give the meeting a title.");
  if (!isDate(m.date ?? "")) throw new UserError("Choose the meeting date.");
  if (m.driveUrl && !isDriveUrl(m.driveUrl)) throw new UserError("That isn't a Google Drive link. In Drive, choose Share, then Copy link.");
  await checkOwner(m.owner);
  const data = {
    title, meetingDate: new Date(m.date), ownerId: m.owner,
    driveUrl: m.driveUrl || null, notes: m.notes?.trim() || null, submittedBy: m.submittedBy,
  };
  // Same recording sent twice (n8n rescans every 2 hours) is kept once.
  if (data.driveUrl) await db.meeting.upsert({ where: { driveUrl: data.driveUrl }, create: data, update: {} });
  else await db.meeting.create({ data });
}
