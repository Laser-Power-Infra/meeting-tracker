# Meeting Tracker Portal

First slice of the portal described in `Meeting-Tracker-Portal-Implementation-Guide.md`:
sign-in, per-person access, the trackers links page, the meetings list and the recording submit page.

## Run locally

```bash
npm install
cp .env.example .env         # set DATABASE_URL, NEXTAUTH_SECRET, ADMIN_EMAILS, ADMIN_PASSWORD
npm run db:deploy            # create the tables
npm run db:seed              # load the two owners and the 16 existing trackers
npm run dev                  # http://localhost:4321 (must match NEXTAUTH_URL in .env)
npm test
```

No Postgres on your machine? `npx prisma dev` starts a local one and prints its connection string.

Sign in with email and password: the `ADMIN_EMAILS` people use `ADMIN_PASSWORD`; everyone else uses
the password an admin set for them.

## Pages

| Address | Page |
|---|---|
| `/` | Trackers: every tracker sheet you may open, grouped by person, with search |
| `/meetings` | Meetings and their recording links |
| `/submit` | Submit a recording's Google Drive link |
| `/access` | Admins only: who can sign in and whose meetings they see |
| `/signin` | Sign in |

Company logo: save it as `public/logo.png` and restart; it appears in the top bar and on the sign-in page.
Design notes live in `PRODUCT.md` and `.impeccable/`.

## Who sees what

- Every meeting and tracker belongs to one person (`Owner` table: Deepak Goel, Debesh Goel).
- Emails in `ADMIN_EMAILS`, and people marked Admin on the **Access** page, see everything.
- Everyone else sees only the people ticked for them on the **Access** page.
- Anyone not listed cannot sign in. A forgotten password is reset by an admin on the **Access** page.

To add a third person whose meetings are tracked, add a row to `Owner` (`npx prisma studio`).

## Database

Postgres through Prisma. Tables are defined in `prisma/schema.prisma`; the connection is `lib/db.ts`.

- Change a table: edit `prisma/schema.prisma`, then `npm run db:migrate`. It writes a new folder in
  `prisma/migrations/`; commit it.
- Apply migrations on a server: `npm run db:deploy`.
- Browse or edit the data: `npx prisma studio`.

## Feeding it from n8n

`POST /api/ingest` with header `x-mt-key: <INGEST_KEY>`:

```json
{"type":"meeting","title":"…","date":"2026-11-20","owner":"deepak","driveUrl":"https://drive.google.com/…"}
{"type":"tracker","name":"…","sheetUrl":"https://docs.google.com/spreadsheets/d/…","owner":"debesh"}
```

Add one HTTP Request node after the md.sec recording scan (meeting) and after "Add to Registry" (tracker).
Sending the same recording or tracker again is safe.

## Production

Set `DATABASE_URL`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, `ADMIN_EMAILS`, `ADMIN_PASSWORD`, `INGEST_KEY`.
Run `npm run db:deploy` on every release and `npm run db:seed` once.

## Claude connector (MCP)

`POST /api/mcp` is a read-only MCP server with two tools: `list_trackers` and `list_meetings`.
It needs the header `Authorization: Bearer <MCP_KEY>` (the key is in `.env`) and sees every owner's data.

Claude Code: `claude mcp add --transport http meeting-tracker https://<your-site>/api/mcp --header "Authorization: Bearer <MCP_KEY>"`

claude.ai can only reach it once the portal is on a public https address.
