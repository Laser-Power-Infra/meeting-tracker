"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signIn, signOut } from "next-auth/react";

export function Nav({ links }: { links: [href: string, label: string][] }) {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="Main">
      {links.map(([href, label]) => (
        <Link key={href} href={href} aria-current={path === href || (href === "/meetings" && path === "/submit") ? "page" : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function SignOut() {
  return (
    <a
      className="linkbtn"
      href="/api/auth/signout"
      onClick={(e) => {
        e.preventDefault();
        signOut({ callbackUrl: "/signin" });
      }}
    >
      Sign out
    </a>
  );
}

export function SignInForm() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    const res = await signIn("credentials", { email: f.get("email"), password: f.get("password"), redirect: false });
    if (res?.ok) return window.location.assign("/");
    setBusy(false);
    setError(
      res?.error === "CredentialsSignin"
        ? "That email and password don't match. Check the email for typing mistakes."
        : "Couldn't sign in right now. Try again in a moment.",
    );
  }

  return (
    <form className="stack" method="post" onSubmit={submit}>
      {error && <p className="notice error" role="alert" style={{ margin: 0 }}>{error}</p>}
      <label className="field">
        <span>Email</span>
        <input name="email" type="email" autoComplete="username" required autoFocus />
      </label>
      <label className="field">
        <span>Password</span>
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      <button className="btn wide" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}

type Meta = { lastMeeting: string | null; meetings: number; updates: number; pending: number; summary: string };
type Group = { id: string; name: string; hue: number; trackers: { id: number; name: string; sheetUrl: string; meta: Meta | null }[] };

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

export function TrackerList({ groups }: { groups: Group[] }) {
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const shown = groups
    .map((g) => ({ ...g, trackers: g.trackers.filter((t) => t.name.toLowerCase().includes(needle)) }))
    .filter((g) => g.trackers.length);

  return (
    <>
      <label className="search">
        <span className="vh">Search trackers</span>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
          <circle cx="7" cy="7" r="4.5" />
          <path d="M10.5 10.5 14 14" />
        </svg>
        <input type="search" placeholder="Search trackers" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>

      {shown.length === 0 && (
        <div className="empty" role="status">
          <h2>No tracker matches “{q.trim()}”</h2>
          <p>Check the spelling, or clear the search to see every tracker.</p>
          <button className="btn quiet" onClick={() => setQ("")}>Clear search</button>
        </div>
      )}

      {shown.map((g) => (
        <section className="group" key={g.id} aria-labelledby={`g-${g.id}`}>
          <div className="group-head">
            <h2 id={`g-${g.id}`} className={`who hue-${g.hue}`}><i className="dot" />{g.name}</h2>
            <span className="count">{g.trackers.length}</span>
          </div>
          <ul className="cards">
            {g.trackers.map((t) => (
              <li key={t.id}>
                <a className="tcard" href={t.sheetUrl} target="_blank" rel="noreferrer">
                  <span className="name">{t.name}</span>
                  {t.meta?.lastMeeting ? (
                    <>
                      <span className="when">Last meeting {day.format(new Date(t.meta.lastMeeting))}</span>
                      {t.meta.summary && <span className="sum">{t.meta.summary}</span>}
                      <span className="facts">
                        <span className="pill">{count(t.meta.meetings, "meeting")}</span>
                        <span className="pill">{count(t.meta.updates, "update")} last time</span>
                        {t.meta.pending > 0 && <span className="pill due">{t.meta.pending} awaiting approval</span>}
                      </span>
                    </>
                  ) : (
                    <span className="when muted">{t.meta ? "No meetings recorded yet" : "Meeting details not available"}</span>
                  )}
                  <span className="go">
                    <span>Open in Sheets</span>
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M3 9 9 3M4 3h5v5" />
                    </svg>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
