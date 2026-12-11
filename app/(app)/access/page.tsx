import { revalidatePath } from "next/cache";
import { requireAdmin } from "../../../lib/auth";
import { db } from "../../../lib/db";
import { finish, Notice, type Search } from "../../../lib/form";
import { hashPassword, ownerHue, UserError } from "../../../lib/rules";

async function saveUser(form: FormData) {
  "use server";
  await requireAdmin();
  await finish("/access", async () => {
    const email = String(form.get("email")).trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) throw new UserError("Enter a valid email address.");
    const password = String(form.get("password") ?? "");
    const exists = !!(await db.appUser.findUnique({ where: { email } }));
    if (!password && !exists) throw new UserError("Set a password for a new person (at least 8 characters).");
    if (password && password.length < 8) throw new UserError("The password must be at least 8 characters.");
    const data = {
      name: String(form.get("name") ?? "").trim() || null,
      isAdmin: form.get("isAdmin") === "on",
      // A blank password on an existing person keeps their current one.
      ...(password && { passwordHash: hashPassword(password) }),
    };
    const owners = form.getAll("owners").map((id) => ({ id: String(id) }));
    await db.appUser.upsert({
      where: { email },
      create: { email, ...data, owners: { connect: owners } },
      update: { ...data, owners: { set: owners } },
    });
    revalidatePath("/access");
    return exists ? `${email} was updated.` : `${email} can now sign in.`;
  }, { echo: { form, fields: ["email", "name"] } });
}

async function removeUser(form: FormData) {
  "use server";
  await requireAdmin();
  await finish("/access", async () => {
    const email = String(form.get("email"));
    await db.appUser.deleteMany({ where: { email } });
    revalidatePath("/access");
    return `${email} can no longer sign in.`;
  });
}

export default async function AccessPage({ searchParams }: { searchParams: Search }) {
  await requireAdmin();
  const was = await searchParams;
  const [users, owners] = await Promise.all([
    db.appUser.findMany({ include: { owners: { orderBy: { name: "asc" } } }, orderBy: { email: "asc" } }),
    db.owner.findMany({ orderBy: { name: "asc" } }),
  ]);
  return (
    <main>
      <div className="head">
        <div>
          <h1>Access</h1>
          <p className="sub">
            Only the people listed here can sign in. Admins set in the server settings always have full access and are not shown.
          </p>
        </div>
      </div>
      <Notice searchParams={searchParams} />

      <div className="split">
        {users.length === 0 ? (
          <div className="empty">
            <h2>Nobody added yet</h2>
            <p>Add a person with the form to let them sign in.</p>
          </div>
        ) : (
          <div className="table">
            <table>
              <thead>
                <tr><th>Person</th><th>Sees meetings of</th><th className="end"><span className="vh">Actions</span></th></tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.email}>
                    <td>
                      {u.name || u.email}
                      {u.name && <span className="small muted">{u.email}</span>}
                    </td>
                    <td>
                      {u.isAdmin ? (
                        <span className="pill">Everyone · admin</span>
                      ) : u.owners.length ? (
                        u.owners.map((o) => (
                          <span key={o.id} className={`who hue-${ownerHue(o.id)}`} style={{ marginRight: 16 }}>
                            <i className="dot" />{o.name}
                          </span>
                        ))
                      ) : (
                        <span className="muted">Nobody</span>
                      )}
                    </td>
                    <td className="end">
                      <details className="confirm">
                        <summary className="linkbtn danger" aria-label={`Remove ${u.email}`}>Remove</summary>
                        <form action={removeUser}>
                          <input type="hidden" name="email" value={u.email} />
                          <p className="small">They will no longer be able to sign in.</p>
                          <button className="btn danger">Remove {u.name || u.email}</button>
                        </form>
                      </details>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <aside className="card">
          <h2>Add or update a person</h2>
          <p className="sub">Entering an email already in the list updates that person.</p>
          <form action={saveUser} className="stack">
            <label className="field">
              <span>Email</span>
              <input name="email" type="email" required defaultValue={was.email} />
            </label>
            <label className="field">
              <span>Name (optional)</span>
              <input name="name" defaultValue={was.name} />
            </label>
            <label className="field">
              <span>Password</span>
              <input name="password" type="password" minLength={8} autoComplete="new-password" />
              <small>At least 8 characters. Leave blank to keep an existing person&apos;s password.</small>
            </label>
            <fieldset>
              <legend>Can see meetings of</legend>
              {owners.map((o) => (
                <label key={o.id} className="check">
                  <input type="checkbox" name="owners" value={o.id} />
                  <span className={`who hue-${ownerHue(o.id)}`}><i className="dot" />{o.name}</span>
                </label>
              ))}
            </fieldset>
            <label className="check">
              <input type="checkbox" name="isAdmin" /> Admin: sees everyone and manages access
            </label>
            <button className="btn">Save person</button>
          </form>
        </aside>
      </div>
    </main>
  );
}
