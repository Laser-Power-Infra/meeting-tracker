import { createHash, timingSafeEqual } from "node:crypto";
import { getServerSession, type NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { redirect } from "next/navigation";
import { db } from "./db";
import { canSignUp, resolveAccess, verifyPassword, type Access } from "./rules";

const envAdmins = (process.env.ADMIN_EMAILS ?? "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export const isEnvAdmin = (email: string) => envAdmins.includes(email);

export const maySignUp = (email: string) => canSignUp(email, envAdmins);

export async function getAccess(email?: string | null): Promise<Access | null> {
  if (!email) return null;
  const e = email.trim().toLowerCase();
  const [user, owners] = await Promise.all([
    db.appUser.findUnique({ where: { email: e }, select: { isAdmin: true, owners: { select: { id: true } } } }),
    db.owner.findMany({ select: { id: true }, orderBy: { id: "asc" } }),
  ]);
  return resolveAccess(e, envAdmins, user, user?.owners.map((o) => o.id) ?? [], owners.map((o) => o.id));
}

const same = (x: string, y: string) =>
  timingSafeEqual(createHash("sha256").update(x).digest(), createHash("sha256").update(y).digest());

// shortcut: no lockout after repeated wrong passwords; add rate limiting before this is on the public internet.
async function checkPassword(email: string, password: string): Promise<boolean> {
  if (isEnvAdmin(email)) {
    const adminPassword = process.env.ADMIN_PASSWORD ?? "";
    return adminPassword.length >= 8 && same(password, adminPassword);
  }
  const user = await db.appUser.findUnique({ where: { email }, select: { passwordHash: true } });
  return verifyPassword(password, user?.passwordHash);
}

export const authOptions: NextAuthOptions = {
  pages: { signIn: "/signin" },
  providers: [
    CredentialsProvider({
      name: "email and password",
      credentials: { email: { label: "Email", type: "email" }, password: { label: "Password", type: "password" } },
      async authorize(c) {
        const email = c?.email?.trim().toLowerCase();
        if (!email || !c?.password || !(await checkPassword(email, c.password))) return null;
        return { id: email, email };
      },
    }),
  ],
  callbacks: {
    // Belt and braces: a correct password is useless once an admin has removed the person.
    signIn: async ({ user }) => !!(await getAccess(user.email)),
  },
};

// Call at the top of every page and server action. Access is re-read from the
// database each time, so removing someone takes effect on their next click.
export async function requireUser(): Promise<Access> {
  const session = await getServerSession(authOptions);
  const access = await getAccess(session?.user?.email);
  if (!access) redirect("/signin");
  return access;
}

export async function requireAdmin(): Promise<Access> {
  const access = await requireUser();
  if (!access.isAdmin) redirect("/");
  return access;
}
