import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { authOptions, getAccess } from "../../lib/auth";
import { Notice, type Search } from "../../lib/form";
import { Brand } from "../brand";
import { SignInForm } from "../client";

export const metadata = { title: "Sign in · Meeting Tracker" };

export default async function SignIn({ searchParams }: { searchParams: Search }) {
  const session = await getServerSession(authOptions);
  if (await getAccess(session?.user?.email)) redirect("/");
  return (
    <main className="signin">
      <div className="signin-box">
        <Brand />
        <div className="card">
          <h1>Sign in</h1>
          <p className="sub">Use your email and password.</p>
          <Notice searchParams={searchParams} />
          <SignInForm />
        </div>
        <p className="foot">No account? <Link href="/signup">Create one</Link></p>
      </div>
    </main>
  );
}
