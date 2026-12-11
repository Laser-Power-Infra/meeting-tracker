import { existsSync } from "node:fs";
import Link from "next/link";

// Drop the company logo at public/logo.png and it appears here and on the sign-in page.
const hasLogo = existsSync("public/logo.png");

export function Brand() {
  return (
    <Link href="/" className="brand">
      {hasLogo && <img src="/logo.png" alt="" />}
      Meeting Tracker
    </Link>
  );
}
