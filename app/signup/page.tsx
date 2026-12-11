import Link from "next/link";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions, getAccess, isEnvAdmin, maySignUp } from "../../lib/auth";
import { db } from "../../lib/db";
import { finish, Notice, type Search } from "../../lib/form";
import { hashPassword, ownerHue, UserError } from "../../lib/rules";
import { Brand } from "../brand";

export const metadata = { title: "Create account · Meeting Tracker" };

async function signUp(form: FormData) {
  "use server";
  await finish("/signup", async () => {
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    if (isEnvAdmin(email)) throw new UserError("This email is already an admin. Sign in with the admin password.");
    if (!maySignUp(email)) throw new UserError("Use your company email address. For any other address, ask an admin to add you.");
    const password = String(form.get("password") ?? "");
    if (password.length < 8) throw new UserError("The password must be at least 8 characters.");
    const team = String(form.get("team") ?? "");
    if (!(await db.owner.findUnique({ where: { id: team } }))) throw new UserError("Choose which team you are in.");
    // Create only, never update: signing up must not be a way to reset someone else's password.
    if (await db.appUser.findUnique({ where: { email } }))
      throw new UserError("That email already has an account. Sign in, or ask an admin to reset the password.");
    await db.appUser.create({
      data: {
        email,
        name: String(form.get("name") ?? "").trim().slice(0, 100) || null,
        passwordHash: hashPassword(password),
        owners: { connect: { id: team } },
      },
    });
    return "Account created. Sign in with your email and password.";
  }, { okPath: "/signin", echo: { form, fields: ["email", "name", "team"] } });
}

export default async function SignUp({ searchParams }: { searchParams: Search }) {
  const session = await getServerSession(authOptions);
  if (await getAccess(session?.user?.email)) redirect("/");
  const was = await searchParams;
  const owners = await db.owner.findMany({ orderBy: { name: "asc" } });
  return (
    <main className="signin">
      <div className="signin-box">
        <Brand />
        <div className="card">
          <h1>Create account</h1>
          <p className="sub">Use your company email and choose your team.</p>
          <Notice searchParams={searchParams} />
          <form action={signUp} className="stack">
            <label className="field">
              <span>Email</span>
              <input name="email" type="email" autoComplete="username" required defaultValue={was.email} />
            </label>
            <label className="field">
              <span>Name</span>
              <input name="name" autoComplete="name" required maxLength={100} defaultValue={was.name} />
            </label>
            <label className="field">
              <span>Password</span>
              <input name="password" type="password" minLength={8} autoComplete="new-password" required />
              <small>At least 8 characters.</small>
            </label>
            <fieldset>
              <legend>Your team</legend>
              {owners.map((o) => (
                <label key={o.id} className="check">
                  <input type="radio" name="team" value={o.id} required defaultChecked={was.team === o.id} />
                  <span className={`who hue-${ownerHue(o.id)}`}><i className="dot" />{o.name}&apos;s team</span>
                </label>
              ))}
              <small>You will see this team&apos;s trackers and meetings. An admin can change it later.</small>
            </fieldset>
            <button className="btn wide">Create account</button>
          </form>
        </div>
        <p className="foot">Already have an account? <Link href="/signin">Sign in</Link></p>
      </div>
    </main>
  );
}
