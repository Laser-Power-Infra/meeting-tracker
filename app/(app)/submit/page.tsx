import { requireUser } from "../../../lib/auth";
import { addMeeting } from "../../../lib/data";
import { db } from "../../../lib/db";
import { finish, Notice, type Search } from "../../../lib/form";
import { isDriveUrl, UserError } from "../../../lib/rules";

async function submit(form: FormData) {
  "use server";
  const me = await requireUser();
  await finish("/submit", async () => {
    const owner = String(form.get("owner"));
    if (!me.owners.includes(owner)) throw new UserError("You can't add meetings for this person.");
    await addMeeting({
      title: String(form.get("title")),
      date: String(form.get("date")),
      owner,
      driveUrl: String(form.get("driveUrl")),
      notes: String(form.get("notes") ?? ""),
      submittedBy: me.email,
    });
    return "Recording submitted. It is now listed under Meetings.";
  }, { okPath: "/meetings", echo: { form, fields: ["owner", "title", "date", "driveUrl", "notes"] } });
}

export default async function Submit({ searchParams }: { searchParams: Search }) {
  const me = await requireUser();
  const was = await searchParams;
  const owners = await db.owner.findMany({ where: { id: { in: me.owners } }, orderBy: { name: "asc" } });
  // Only a real Drive link becomes a button, so a typo in .env can't send people elsewhere.
  const uploadFolder = isDriveUrl(process.env.UPLOAD_FOLDER_URL ?? "") && process.env.UPLOAD_FOLDER_URL;
  return (
    <main className="narrow">
      <div className="head">
        <div>
          <h1>Submit a recording</h1>
          <p className="sub">Paste the Google Drive link to the meeting video. The video stays in Drive; only its link is saved here.</p>
        </div>
      </div>
      <Notice searchParams={searchParams} />

      {owners.length === 0 ? (
        <div className="empty">
          <h2>You can&apos;t submit recordings yet</h2>
          <p>Ask an admin to give you access to a person&apos;s meetings.</p>
        </div>
      ) : (
        <div className="card">
          {uploadFolder && (
            <div className="step">
              <h2>1. Upload the video</h2>
              <p className="sub">Skip this if the video is already in Google Drive. Large files are fine; keep the Drive tab open until the upload finishes.</p>
              <a className="btn quiet" href={uploadFolder} target="_blank" rel="noreferrer">Upload video to Drive</a>
              <h2>2. Paste its link here</h2>
            </div>
          )}
          <form action={submit} className="stack">
            <label className="field">
              <span>Meeting of</span>
              <select name="owner" defaultValue={was.owner}>{owners.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>
            </label>
            <div className="two">
              <label className="field">
                <span>Meeting title</span>
                <input name="title" required defaultValue={was.title} />
              </label>
              <label className="field">
                <span>Meeting date</span>
                <input name="date" type="date" required defaultValue={was.date} />
              </label>
            </div>
            <label className="field">
              <span>Google Drive link</span>
              <input name="driveUrl" type="url" required defaultValue={was.driveUrl} placeholder="https://drive.google.com/file/d/…"
                pattern="https://(drive|docs)\.google\.com/.+" title="A Google Drive link, starting with https://drive.google.com/" />
              <small>In Drive, open the video, choose Share, then Copy link.</small>
            </label>
            <label className="field">
              <span>Notes (optional)</span>
              <textarea name="notes" rows={3} defaultValue={was.notes} />
            </label>
            <button className="btn">Submit recording</button>
          </form>
        </div>
      )}
    </main>
  );
}
