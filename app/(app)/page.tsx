import { revalidatePath } from "next/cache";
import { requireAdmin, requireUser } from "../../lib/auth";
import { upsertTracker } from "../../lib/data";
import { db } from "../../lib/db";
import { finish, Notice, type Search } from "../../lib/form";
import { ownerHue } from "../../lib/rules";
import { trackerMeta } from "../../lib/sheets";
import { TrackerList } from "../client";

async function addTracker(form: FormData) {
  "use server";
  await requireAdmin();
  await finish("/", async () => {
    const name = String(form.get("name"));
    await upsertTracker({ name, sheetUrl: String(form.get("sheetUrl")), owner: String(form.get("owner")) });
    revalidatePath("/");
    return `“${name.trim()}” is now in the list.`;
  }, { echo: { form, fields: ["name", "sheetUrl", "owner"] } });
}

export default async function Trackers({ searchParams }: { searchParams: Search }) {
  const me = await requireUser();
  const was = await searchParams;
  const owners = await db.owner.findMany({
    where: { id: { in: me.owners } },
    orderBy: { name: "asc" },
    include: { trackers: { select: { id: true, name: true, sheetUrl: true } } },
  });
  // A-Z ignoring capitals, so "Cable" comes before "CCV".
  for (const o of owners) o.trackers.sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
  const groups = await Promise.all(
    owners.filter((o) => o.trackers.length).map(async (o) => ({
      ...o,
      hue: ownerHue(o.id),
      trackers: await Promise.all(o.trackers.map(async (t) => ({ ...t, meta: await trackerMeta(t.sheetUrl) }))),
    })),
  );
  const total = groups.reduce((n, g) => n + g.trackers.length, 0);

  return (
    <main>
      <div className="head">
        <div>
          <h1>Trackers</h1>
          <p className="sub">
            {total === 0 ? "Tracker sheets you can open will be listed here." : `${total} tracker sheets. Each card opens its sheet in Google Sheets.`}
          </p>
        </div>
      </div>
      <Notice searchParams={searchParams} />

      {total === 0 ? (
        <div className="empty">
          <h2>No trackers yet</h2>
          <p>{me.isAdmin ? "Add the first one below with its Google Sheets link." : "Ask an admin to give you access to a person's trackers."}</p>
        </div>
      ) : (
        <TrackerList groups={groups} />
      )}

      {me.isAdmin && (
        <details className="add" open={total === 0 || !!was.error}>
          <summary><span className="btn quiet">Add a tracker</span></summary>
          <div className="card">
            <h2>Add a tracker</h2>
            <p className="sub">Using a name that already exists updates that tracker&apos;s link.</p>
            <form action={addTracker} className="stack">
              <label className="field">
                <span>Name</span>
                <input name="name" required defaultValue={was.name} />
              </label>
              <label className="field">
                <span>Google Sheets link</span>
                <input name="sheetUrl" type="url" required defaultValue={was.sheetUrl} placeholder="https://docs.google.com/spreadsheets/d/…" />
              </label>
              <label className="field">
                <span>Belongs to</span>
                <select name="owner" defaultValue={was.owner}>{owners.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>
              </label>
              <button className="btn">Add tracker</button>
            </form>
          </div>
        </details>
      )}
    </main>
  );
}
