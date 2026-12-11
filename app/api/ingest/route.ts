import { timingSafeEqual } from "node:crypto";
import { addMeeting, upsertTracker } from "../../../lib/data";
import { UserError } from "../../../lib/rules";

// n8n calls this when it finds an md.sec meeting recording or creates a tracker.
// Header: x-mt-key: <INGEST_KEY>
// Body:   {"type":"tracker","name":"…","sheetUrl":"…","owner":"deepak"}
//      or {"type":"meeting","title":"…","date":"2026-11-20","owner":"deepak","driveUrl":"…","notes":"…"}
export async function POST(req: Request) {
  const key = Buffer.from(process.env.INGEST_KEY ?? "");
  const got = Buffer.from(req.headers.get("x-mt-key") ?? "");
  if (!key.length || key.length !== got.length || !timingSafeEqual(key, got)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  try {
    const b = await req.json();
    if (b.type === "tracker") await upsertTracker(b);
    else if (b.type === "meeting") await addMeeting({ ...b, submittedBy: "n8n" });
    else throw new UserError('type must be "tracker" or "meeting"');
    return Response.json({ ok: true });
  } catch (e) {
    if (e instanceof UserError || e instanceof SyntaxError) return Response.json({ error: e.message }, { status: 400 });
    console.error(e);
    return Response.json({ error: "server error" }, { status: 500 });
  }
}
