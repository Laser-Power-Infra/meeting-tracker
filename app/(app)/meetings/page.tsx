import Link from "next/link";
import { requireUser } from "../../../lib/auth";
import { db } from "../../../lib/db";
import { Notice, type Search } from "../../../lib/form";
import { ownerHue } from "../../../lib/rules";

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export default async function Meetings({ searchParams }: { searchParams: Search }) {
  const me = await requireUser();
  const rows = await db.meeting.findMany({
    where: { ownerId: { in: me.owners } },
    include: { owner: true },
    orderBy: [{ meetingDate: "desc" }, { id: "desc" }],
  });
  return (
    <main>
      <div className="head">
        <div>
          <h1>Meetings</h1>
          <p className="sub">Every meeting on record, newest first, with the link to its recording.</p>
        </div>
        <Link href="/submit" className="btn">Submit recording</Link>
      </div>
      <Notice searchParams={searchParams} />

      {rows.length === 0 ? (
        <div className="empty">
          <h2>No meetings yet</h2>
          <p>Meetings appear here once a recording link is submitted.</p>
        </div>
      ) : (
        <div className="table">
          <table>
            <thead>
              <tr>
                <th>Date</th><th>Meeting</th><th>Of</th><th>Status</th><th className="end">Recording</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => (
                <tr key={m.id}>
                  <td className="nowrap">{day.format(m.meetingDate)}</td>
                  <td>
                    {m.title}
                    {m.submittedBy && <span className="small muted">Added by {m.submittedBy}</span>}
                  </td>
                  <td><span className={`who hue-${ownerHue(m.ownerId)}`}><i className="dot" />{m.owner.name}</span></td>
                  <td><span className="pill">{m.status}</span></td>
                  <td className="end nowrap">
                    {m.driveUrl ? <a href={m.driveUrl} target="_blank" rel="noreferrer">Open in Drive</a> : <span className="muted">No recording</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
