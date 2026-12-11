import { redirect } from "next/navigation";
import { UserError } from "./rules";

export type Search = Promise<Record<string, string | undefined>>;

// Runs a form's work, then returns to `path` with a success or error message in the URL,
// so forms report problems on the page (and still work without JavaScript). Success can land on `okPath`.
// On an error, the fields named in `echo` go back too, so nothing has to be retyped. Never echo a password.
// Do permission checks BEFORE calling this: redirects thrown inside `work` would be swallowed.
export async function finish(
  path: string,
  work: () => Promise<string>,
  { okPath = path, echo }: { okPath?: string; echo?: { form: FormData; fields: string[] } } = {},
): Promise<never> {
  const q = new URLSearchParams();
  let to = okPath;
  try {
    q.set("ok", await work());
  } catch (e) {
    if (!(e instanceof UserError)) console.error(e);
    to = path;
    q.set("error", e instanceof UserError ? e.message : "Something went wrong. Try again.");
    for (const f of echo?.fields ?? []) {
      const v = echo!.form.get(f);
      if (typeof v === "string" && v) q.set(f, v.slice(0, 500));
    }
  }
  redirect(`${to}?${q}`);
}

export async function Notice({ searchParams }: { searchParams: Search }) {
  const { ok, error } = await searchParams;
  if (error) return <p className="notice error" role="alert">{error}</p>;
  if (ok) return <p className="notice ok" role="status">{ok}</p>;
  return null;
}
