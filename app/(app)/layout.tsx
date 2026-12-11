import type { ReactNode } from "react";
import { requireUser } from "../../lib/auth";
import { Brand } from "../brand";
import { Nav, SignOut } from "../client";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const me = await requireUser();
  const links: [string, string][] = [
    ["/", "Trackers"],
    ["/meetings", "Meetings"],
  ];
  if (me.isAdmin) links.push(["/access", "Access"]);
  return (
    <>
      <header className="bar">
        <div className="bar-in">
          <Brand />
          <Nav links={links} />
          <div className="account">
            <span title={me.email}>{me.email}</span>
            <SignOut />
          </div>
        </div>
      </header>
      {children}
    </>
  );
}
