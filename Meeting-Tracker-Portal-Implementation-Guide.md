# Meeting Tracker Portal: Implementation Guide

**Owner:** Deepak Goel (MD), Laser Power & Infra Ltd
**Audience:** the developer(s) building the portal; Asmita Mallick (coordination)
**Version:** 1.0, 20 Nov 2026
**Status:** Ready for build. Covers phases 0–4 below.

---

## 0. TL;DR for the developer

We already run a working "meeting → transcript → tracker" process. Today it lives in three places:

1. **n8n Cloud** workflows (`pujagrwal1506.app.n8n.cloud`): transcription, tracker update and apply.
2. **Google Workspace**: the md.sec calendar, Drive recordings, Gmail requests, and the tracker Google Sheets plus the Registry sheet.
3. **Claude chat sessions**: everything glued together by hand, such as reading Gmail requests, fixing access, building tracker sheets, writing PDFs, sharing and emailing.

**The website does not exist yet. It is a greenfield build** (start with §4.1). You will build:

- **A web portal** (one place) that lists every meeting, recording, transcript PDF and tracker, and runs the whole flow from a button or automatically. It takes over the "glue" work Claude currently does by hand.
- **A remote MCP server** inside the portal (`https://<portal-domain>/mcp`). It is added to Claude as a custom connector so anyone can ask Claude questions about any meeting, action item or tracker.

**Keep n8n as the workflow engine.** Don't rewrite the transcription logic. The portal orchestrates n8n through webhooks and stores the results in its own database.

---

## 1. Glossary

| Term | Meaning |
|---|---|
| **md.sec calendar** | `md.sec@laserpowerinfra.com`, the Google Calendar where review meetings are booked and where Meet recordings attach. It is also used as Deepak's to-do and follow-up list. |
| **Recording** | Google Meet MP4 in Drive, or an MP4 shared by Saurabh (EA to Director), e.g. "HTLS Production Planning (2) 19-11-26.mp4". |
| **Tracker** | A Google Sheet with an activity tab (one row per activity/action), a `Meeting Updates` tab, a `How to Use` tab and an `Urgent Messages` tab. |
| **Registry** | Google Sheet `1LgNO8H6n0SlH04WLGz1VtbVzMCjIcaqSWn3E9LWVltw`, tab `Registry` (one row per tracker) plus tab `Processed Recordings` (log). |
| **Meeting Updates row** | `Meeting Date, Activity ID, Activity, Update, Approve (checkbox), Approved By, Applied On`. |
| **Apply** | Copy approved Meeting Updates rows into the tracker's activity tab: status, blocker, next action, due date, last meeting update. `NEW` rows become new activity rows `MTG-<row>`. |
| **Follow-up meeting** | A meeting that continues an earlier one. Its transcript is **appended to the earlier PDF**, and its updates go into the **same tracker**. |
| **Devesh / "Debesh Sir"** | Same person (Director). Saurabh is his EA. Asmita forwards transcription requests to Deepak. |

---

## 2. As-is system (what exists today)

### 2.1 n8n workflows (n8n Cloud, project "puja AGARWAL")

| ID | Name | Trigger | Role |
|---|---|---|---|
| `IF8NgsJPKg4IhllZ` | **Meeting Recording to Tracker Update (Registry)** | Form trigger + schedule `0 10-18/2 * * *` (Asia/Kolkata) | Main pipeline. Recording → ElevenLabs Scribe → Claude translate → Claude extract → Meeting Updates rows (auto-approved) → transcript Google Doc → log in `Processed Recordings` → email to Deepak. If no tracker is linked: Claude matches a Registry tracker or creates a new tracker sheet and adds it to the Registry. |
| `KwzOCm70liYZ11qI` | **Apply Approved Meeting Updates – All Trackers** | Per-tracker Google Sheets triggers (on `Approve` / `Approved By` change) + schedule node | Applies approved rows to each tracker. **See issue I-1:** the schedule cron is currently `0 0 30 2 *` (never fires). |
| `NZfWgdStTAe2ko0y` | Temp Drive Link – Open / Close | Webhook `/temp-drive-link` (inactive) | Opens or closes an "anyone with link – reader" permission for transcription. |
| `iUF0ieEShGdGs3y6` | Voice Recordings – Auto Transcribe to Sheet | Schedule (inactive) | WhatsApp voice notes → Scribe → sheet. |
| `ATLgXoURanr9dgJw` | WhatsApp Voice Notes – Transcribe (Drive IDs) | — (inactive) | Same, by Drive IDs. |
| `XEwjodKyb8b20mjN` | Meet Recording → English Transcript & Action Items (Gemini) | Hourly (inactive) | Older Gemini version. Superseded. |
| `k83hiZUz972odEwe` | TEST – Meeting Recording to Tracker Update (Land Filling) | — | Old test. |
| `s7XeSQwSojRorgMk` | TEMP – Large recording transcribe (archived) | Webhook | One-off from 20 Nov for >2 GB files using `source_url`. Reuse its approach (see §6.3). |

Related workflows you will touch: `5XmjWU5zIJFfjUDJ` (Urgent WhatsApp sent/reply timestamps), `OEcQE6Owq6352UIw` (md.sec calendar attachments → share with Deepak), `IjyVIk7e7NT60wvx` (daily 7 pm summary).

**Credentials in n8n** (reference by name; never copy secrets into code):
- `Deepak@laser` (Google Drive OAuth2): Sheets/Drive read & write
- `mdsec@laser` (Google Drive OAuth2): reads recordings, opens temporary links
- `Google Calendar account`: md.sec calendar
- `deepak@laser` (Gmail OAuth2): completion emails
- `Anthropic account`: Claude (model id currently `claude-sonnet-5-5`)
- ElevenLabs: **currently a hard-coded `xi-api-key` header inside the HTTP node. Rotate it and move it into an n8n credential (issue I-5).**

### 2.2 Pipeline steps inside `IF8NgsJPKg4IhllZ`

```
Trigger (form | 2-hourly md.sec scan)
 → Read Form Input (fileId, title, date, trackerNames, notes, Gemini notes link)
 → Has Tracker?  ──no──► Read Registry → Get Gemini Notes → Match Tracker (Claude)
                         → existing | new (Create Tracker Sheet → Add to Registry)
 → Final Input → Read Registry → Pick Trackers → Read Tracker Tab IDs → Read Tracker Activities
 → Collect Trackers → Check Recording (md.sec) → Prepare Recording (≤1.9 GB check)
 → Open Temporary Link (anyone/reader) → ElevenLabs Scribe (scribe_v1, hin, diarize, word timestamps)
 → Close Temporary Link → Build Speaker Transcript → Split into ~8k-char parts
 → Translate to English (Claude, per part) → Join English Parts
 → Build Update Prompts (per tracker) → Extract Tracker Updates (Claude JSON)
 → Turn Updates into Rows (auto-approve, "Claude (instructed by MD)")
 → Write to Meeting Updates Tab (append) → Add tick boxes/dropdowns
 → Save English Transcript Doc (Drive folder 1ezNbJYduRvV90YYoFTgUtRatIOuSABpe)
 → Mark Recording Processed (Registry › Processed Recordings) → Email Completion
```

### 2.3 Business rules that must be preserved

1. **One row per activity per meeting run.** The Update cell holds short bullets grouped as *Status / Progress / Decisions / Blockers / Next actions*, each ending with the recording time `(mm:ss)`. Plus one SUMMARY row and NEW rows per run.
2. **Auto-approval (from 31 Oct 2026):** `Approve = TRUE`, `Approved By = "Claude (instructed by MD)"`. Unsure matches are approved too and marked "unsure match" in the Activity text (no CHECK rows; from 10 Nov 2026).
3. **Every new tracker goes into the Registry** with a `Meeting Updates` tab and a `Last Meeting Update` column (standing instruction).
4. **If no tracker is linked:** reuse an existing tracker when the topic matches; otherwise create a new one (from 19 Nov 2026). **Exception:** when the MD explicitly asks for a new tracker (as on 20 Nov for Devesh Sir's meetings), always create a new one.
5. **Recording scan:** every 2 hours from 10 am to 7 pm IST.
6. **Sheet Build Standard** (applies to every tracker the system creates or edits):
   - Lock the header row; only Deepak can edit it.
   - Lock every formula column.
   - Leave no editable empty columns to the right of the table.
   - Freeze the header row.
   - Strict validation: valid dates; quantities and rates are numbers ≥ 0; people, status, units and gates come from dropdowns only.
   - Fill linked fields by formula, never by hand.
   - Re-check validation and formulas after any structural change.
   - Lock the How to Use tab.
   - Every tracker has an **Urgent Messages** tab: Person, Mobile (91 + 10 digits, from the Person Master of the Plant To-Do List), Message (no "URGENT" prefix), Send on WhatsApp link, Sent? tick box (auto date), Reply Received? tick box (auto date).
7. **Follow-ups:** the follow-up transcript is appended to the original PDF, the action-item status from the earlier meeting is re-reported, and the same tracker is updated.
8. **Language:** meetings are in Hindi, English and Bengali. Output is always English. Keep numbers, names and quantities exactly as spoken. Mark doubtful words `[unclear]`.
9. **WhatsApp:** never sent directly by the system. Messages go as rows into the "Urgent WhatsApp Message" sheet (`1uVEt7aE5gDffTrxWTvpS2ajA4290rbGCjZ-M_3htZ5w`, tab `Send Message`) and Deepak sends them.

### 2.4 The manual "Claude glue" the portal must automate

This is what happened on 20 Nov 2026 and what typically happens with every external request:

1. Read Asmita's email ("Fwd: Transcription request" from Saurabh). It holds Drive links (often split into parts 1 and 2), an earlier MoM/transcript PDF attachment, and an instruction (e.g. "follow-up of previous meet").
2. Check Drive access per file. Some links were not shared with deepak@, and md.sec had no access.
3. Copy or temporarily open files, and choose a route by size: ≤ 1.9 GB uses the usual workflow; > 2 GB needs the `source_url` route.
4. Create a **new tracker** per meeting (when asked) to the Sheet Build Standard, and register it.
5. For follow-ups: **seed** the tracker with the earlier meeting's action items (parsed from the earlier PDF), then apply the new meeting's updates on top.
6. Run transcription. For multi-part meetings, run each part in order and apply between parts.
7. Build **transcript PDFs** in the house format: title, source line, participants note, key points, "Decisions and action items" table (Who / Action / When / time), then the full English transcript with `[mm:ss] Name:` lines.
8. For a follow-up: produce the follow-up section plus a "Status of the earlier action items" table, and append it to the earlier PDF.
9. Upload the PDFs to Drive, share the PDFs and sheets with Asmita (editor), reply on the email thread with links, and log to `Processed Recordings`.

### 2.5 Known issues found on 20 Nov 2026 (fix during build)

| # | Issue | Fix |
|---|---|---|
| I-1 | Apply workflow schedule is `0 0 30 2 *` (never runs). New trackers only get applied if someone adds a Sheets trigger for them. | The portal calls Apply right after each run (webhook) and runs a nightly safety sweep. Remove the per-tracker trigger sprawl. |
| I-2 | **Append-after-checkbox bug:** pre-filled checkbox validation on empty rows makes `values:append` land after the last checkbox row (e.g. row 1001). | Never pre-fill checkboxes on empty rows. Add validation only to written rows (the workflow already does this). Or write by explicit range found from the last used row in column A. |
| I-3 | `Prepare Recording` rejects files > 1.9 GB, and `cloud_storage_url` is limited to 2 GB. | Use `source_url` (the 20 Nov test transcribed 2.37 GB files fine). Or extract audio to M4A first (see §6.3). |
| I-4 | `mdsec@laser` must be able to share the file. Files shared by others (e.g. Saurabh) fail. | The portal's access step: copy the file to a portal-owned Drive folder, or use the `Deepak@laser` credential when it is a writer. |
| I-5 | ElevenLabs API key is hard-coded in the workflow JSON. | Rotate the key and move it to an n8n credential or env var. |
| I-6 | Temporary "anyone with link" permissions were left open on older files: the 13-Nov HTLS recording (`1c782htbScogr946OaHliemmTYz8VFDhp`, UNLISTED) and the TEMP copies `1MbDrca40FBNTZJOBi-wsSlTs4N0WAvHX`, `1cgIBcDEXYZxQb0CRDAShMC8GytTeiJBk`, `1eq0vPOLvUTyVRbkAyUUD_OfTBVGsyVD_`. | Close them now. The portal must always close the link in a `finally` step and run a nightly audit of any `anyoneWithLink` permission on recording files. |
| I-7 | Drive `capabilities.canEdit` was reported `false` for files where Deepak was actually a `writer`. | Decide access from `permissions.list`, not from `capabilities`. |
| I-8 | Speaker labels are `speaker_0..n`; names are inferred by Claude and are sometimes wrong. | Keep a per-meeting speaker-mapping step in the UI (an editable table) before generating the PDF. |
| I-9 | Transcript PDFs are built ad hoc in chat (Python/ReportLab). | Move PDF rendering into the portal (§6.6) so the format is fixed and repeatable. |

---

## 3. Target architecture

```mermaid
flowchart LR
  subgraph Google["Google Workspace"]
    CAL[md.sec Calendar]
    DRV[Drive: recordings, PDFs]
    SHT[Tracker Sheets + Registry]
    GML[Gmail: deepak@ / asmita@]
    MEET[Meet REST API]
  end

  subgraph Portal["Meeting Tracker Portal (Next.js + Postgres)"]
    UI[Web UI]
    API[REST API / route handlers]
    JOBS[Job runner / queue]
    PDF[PDF renderer]
    DB[(Postgres + pgvector)]
    MCP[Remote MCP server /mcp]
  end

  subgraph N8N["n8n Cloud"]
    W1[Transcribe & Extract]
    W2[Apply Updates]
    W3[Tracker Builder]
  end

  EL[ElevenLabs Scribe]
  CL[Claude API]
  CLAUDE[Claude.ai / Desktop / Code]

  CAL -- push notifications --> API
  GML -- poll / Pub/Sub --> API
  UI --> API --> JOBS
  JOBS -- webhook --> W1
  W1 --> EL
  W1 --> CL
  W1 -- signed callback --> API
  JOBS -- webhook --> W2 --> SHT
  JOBS -- webhook --> W3 --> SHT
  JOBS --> PDF --> DRV
  API <--> DB
  API <--> SHT
  API <--> DRV
  CLAUDE -- custom connector (OAuth) --> MCP --> DB
```

**Principles**

- **n8n does the heavy, already-proven steps** (Scribe, Claude prompts, Sheets writes). The portal owns state, the UI, scheduling, PDFs, distribution and MCP.
- **The database is the source of truth for meetings, transcripts and the search index. Google Sheets stay the source of truth for tracker rows** (people work in them). The portal syncs sheets → DB (read) and writes to sheets only through n8n or one adapter.
- **Every step is idempotent and logged**, keyed by Drive `fileId` plus a step name.

---

## 4. Recommended stack

| Layer | Choice | Why |
|---|---|---|
| Web app | **Next.js (App Router) + TypeScript**, Tailwind, shadcn/ui | One codebase for UI, API and the MCP endpoint. |
| Auth (users) | **Google Workspace SSO** (OpenID Connect), restricted to `@laserpowerinfra.com` | Everyone already has Workspace accounts. |
| DB | **Postgres** (Neon or Supabase) with **pgvector** | Relational state plus semantic search for MCP. |
| Jobs | Inngest / Trigger.dev / a Postgres-backed queue (e.g. `pg-boss`) | Long-running, retryable steps; transcription takes 2–40 min. |
| PDF | Server-side HTML → PDF (Playwright/Chromium) with a fixed template; or ReportLab (Python) as a microservice | Repeatable house format. Fonts: DejaVu Sans or Noto (₹ and Hindi glyphs). |
| Hosting | Google Cloud Run (same Google org) or Vercel | It needs a **public HTTPS** URL for the MCP connector, Google push and ElevenLabs webhooks. |
| MCP | `@modelcontextprotocol/sdk` (TypeScript), Streamable HTTP transport at `/mcp` | Claude custom connectors use remote MCP over HTTPS. |
| Secrets | Cloud Secret Manager / Vercel env | No secrets in n8n node parameters or the repo. |

### 4.1 Greenfield setup: start from zero

**No website, database, domain or hosting exists today. Everything in this section is created new.** The only existing pieces the portal reuses are:
- the n8n Cloud workflows (§2.1)
- the Google Workspace accounts (md.sec@, deepak@)
- the tracker Google Sheets and the Registry sheet

**Step 1: Accounts and access (week 0, mostly admin work)**

| # | Create / get | Who | Notes |
|---|---|---|---|
| 1 | GitHub org/repo `laser-meeting-portal` (private) | Developer + Deepak as owner | All code and exported n8n workflow JSON live here. |
| 2 | Domain or sub-domain, e.g. `meetings.laserpowerinfra.com` | IT (Samrat) | DNS CNAME to the hosting provider. |
| 3 | Google Cloud project `laser-meeting-portal` | Workspace super-admin | Enable APIs: Calendar, Drive, Sheets, Gmail, Google Meet, Pub/Sub, Secret Manager, Cloud Run. |
| 4 | OAuth consent screen (**Internal**) + OAuth client (Web) | Super-admin | For user login (SSO). Redirect `https://<domain>/api/auth/callback/google`. |
| 5 | Service account + **domain-wide delegation** with the §9 scopes | Super-admin (Admin console › Security › API controls) | Lets the portal act as md.sec@ and deepak@ without personal tokens. |
| 6 | Postgres database (Neon or Supabase, Mumbai/Singapore region) with `pgvector` enabled | Developer | Separate `dev` and `prod` branches/databases. |
| 7 | Hosting: Cloud Run (recommended, same Google project) or Vercel | Developer | Must be public HTTPS (MCP connector, Google push, ElevenLabs webhook). |
| 8 | n8n: API key (Settings › n8n API) + a webhook shared secret | Deepak / Puja (n8n owner) | n8n Cloud must be on a plan with API access. |
| 9 | ElevenLabs: **new** API key (rotate the old one) + webhook (event: transcription completed) pointing to `https://<domain>/api/elevenlabs/webhook` | Deepak | Copy the webhook signing secret into Secret Manager. |
| 10 | Anthropic API key (for parsing emails and PDFs; extraction stays in n8n) and an embeddings API key | Deepak | Store in Secret Manager. |
| 11 | MCP auth provider tenant (WorkOS / Auth0 / Stytch / Clerk), federated to Google Workspace | Developer | Or build the OAuth server with the MCP SDK (§8.2). |
| 12 | Drive folder `Meeting Transcripts` owned by deepak@, shared with md.sec@ | Deepak | Its id becomes `PDF_FOLDER_ID`. |

**Step 2: Scaffold the repo (day 1)**

```bash
npx create-next-app@latest laser-meeting-portal --ts --app --tailwind --eslint
cd laser-meeting-portal
npm i drizzle-orm pg @neondatabase/serverless zod googleapis next-auth \
      @modelcontextprotocol/sdk pg-boss pdf-lib playwright
npm i -D drizzle-kit vitest
npx shadcn@latest init
```

```
laser-meeting-portal/
├─ app/
│  ├─ (ui)/dashboard, meetings/[id], trackers/[id], requests, settings, audit
│  ├─ api/auth/[...nextauth]/route.ts      # Google SSO
│  ├─ api/google/calendar/notify/route.ts  # Calendar push receiver
│  ├─ api/elevenlabs/webhook/route.ts      # Scribe async callback (HMAC verify)
│  ├─ api/n8n/callback/route.ts            # n8n step callbacks (HMAC verify)
│  └─ mcp/route.ts                         # Remote MCP server (Streamable HTTP)
├─ lib/
│  ├─ db/schema.ts                         # §5 tables (Drizzle)
│  ├─ google/{drive,sheets,calendar,gmail,meet}.ts
│  ├─ n8n/client.ts                        # calls WF-T1..WF-B1 webhooks
│  ├─ pipeline/{intake,access,transcribe,extract,publish}.ts
│  ├─ pdf/{template.html,render.ts,merge.ts}
│  ├─ search/{embed.ts,query.ts}
│  └─ mcp/{tools.ts,auth.ts}
├─ jobs/worker.ts                          # pg-boss worker (Cloud Run job/service)
├─ n8n/workflows/*.json                    # exported, version-controlled
├─ drizzle/                                # migrations
└─ docs/                                   # this guide
```

**Step 3: Build order (each step usable on its own)**

1. Login with Google (domain-restricted) and the role table.
2. Registry → `tracker` sync job, plus the Trackers page (the links page). Deploy to production here: it is useful from day one.
3. Import history: `Processed Recordings` rows and transcript Docs → `meeting` / `transcript` / `document`.
4. MCP read tools on the imported data. Connect the connector in Claude early: it is useful immediately.
5. n8n refactor into webhook workflows (§6.3), then the portal pipeline: intake → access → transcribe → extract → write → apply.
6. Tracker builder, PDF renderer and merge, share and email reply.
7. Calendar push, Meet API and Gmail requests (automatic intake).
8. Write MCP tools, the audit page and alerts.

**Step 4: Local development**

- `.env.local` uses the dev database, a test Google account and calendar, and test copies of 2–3 tracker sheets (never the live trackers).
- Duplicate the n8n workflows with a `DEV –` prefix and dev webhook paths.
- Test public callbacks locally with a tunnel (`cloudflared` / `ngrok`).

---

## 5. Data model (Postgres)

```sql
-- people & access
create table app_user (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,          -- @laserpowerinfra.com
  name text, role text not null default 'viewer'  -- 'md','admin','editor','viewer'
);

-- trackers mirror the Registry
create table tracker (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,           -- Registry "Tracker"
  sheet_id text unique not null,
  tab text not null,                   -- '*' = person tabs (Plant To-Do)
  header_row int not null default 1,
  id_column text not null, id_column_2 text,
  activity_column text, status_column text, allowed_status text[],
  blocker_column text, next_action_column text, due_column text,
  last_update_column text, glossary text,
  active boolean not null default true,
  owner_email text, created_from_meeting uuid,
  created_at timestamptz default now()
);

create table meeting (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  meeting_date date not null,
  calendar_event_id text,              -- md.sec event id, if any
  series_key text,                     -- groups follow-ups, e.g. 'htls-production-planning-devesh'
  parent_meeting_id uuid references meeting(id), -- set for follow-ups
  requested_by text,                   -- e.g. saurabh@ via asmita@
  request_message_id text,             -- Gmail message id
  chair text,                          -- e.g. 'Devesh'
  status text not null default 'new',  -- new|access_check|queued|transcribing|translating|extracting|review|published|error
  created_at timestamptz default now()
);

create table meeting_tracker (meeting_id uuid references meeting(id), tracker_id uuid references tracker(id), primary key (meeting_id, tracker_id));

create table recording (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid references meeting(id),
  part_no int not null default 1,      -- multi-part meetings
  drive_file_id text unique not null,
  name text, mime text, size_bytes bigint, duration_s int,
  owner_email text, access_ok boolean, access_note text,
  route text,                          -- 'standard' | 'source_url' | 'audio_extract'
  processed_at timestamptz
);

create table transcript (
  id uuid primary key default gen_random_uuid(),
  recording_id uuid references recording(id),
  raw_text text,                       -- speaker-labelled original
  english_text text,                   -- cleaned translation
  language text, words_json jsonb,     -- Scribe word timings (optional, large)
  speaker_map jsonb,                   -- {"speaker_0":"Shiv Agarwal",...}
  elevenlabs_request_id text, cost_usd numeric
);

create table transcript_segment (       -- search unit for MCP
  id bigserial primary key,
  transcript_id uuid references transcript(id),
  t_start int, t_end int, speaker text, text_en text, text_raw text,
  embedding vector(1024)
);

create table action_item (              -- extracted, also mirrored in sheets
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid references meeting(id), tracker_id uuid references tracker(id),
  activity_id text,                    -- e.g. HPP-06, HERO-07, MTG-13
  title text, owner text, status text, due_date date,
  blocker text, next_action text, evidence_ts text,  -- "(P1 07:15)"
  source text                          -- 'extracted'|'seeded_from_pdf'|'manual'
);

create table meeting_update (           -- 1:1 with Meeting Updates rows written
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid references meeting(id), tracker_id uuid references tracker(id),
  sheet_row int, activity_id text, activity text, update_text text,
  approved boolean, approved_by text, applied_on timestamptz
);

create table document (                 -- PDFs, transcript docs
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid references meeting(id),
  kind text,                           -- 'transcript_pdf'|'transcript_doc'|'mom_input'
  drive_file_id text, title text, version int default 1,
  supersedes uuid references document(id),
  shared_with text[]
);

create table run_log (                  -- every step, idempotent key
  id bigserial primary key, meeting_id uuid, step text, idem_key text unique,
  status text, detail jsonb, n8n_execution_id text,
  started_at timestamptz default now(), finished_at timestamptz
);
```

**Registry sync:** the Registry sheet stays readable by the existing n8n flows. The portal (a) reads it into `tracker` every 10 minutes, and (b) writes new trackers to both the DB and the Registry in the same job.

---

## 6. Pipelines (to-be)

### 6.1 Intake: four ways a meeting enters

| Source | Mechanism | Notes |
|---|---|---|
| **md.sec calendar** | Calendar `events.watch` push channel → `/api/google/calendar/notify`; on change, `events.list` with `syncToken` | Google requires a notification channel per watched resource. Channels expire and Google does not renew them, so a cron job must re-create the watch before expiry. Google signs nothing; authenticate with the channel `token` you set (sent back as `X-Goog-Channel-Token`). |
| **Meet REST API** | For ended meetings, `conferenceRecords.recordings.list` | A recording's `driveDestination.file` is the Drive file id of the MP4. More reliable than matching attachment titles containing "recording". |
| **Email requests** (Saurabh → Asmita → Deepak) | Gmail poll (every 5 min) or Gmail `users.watch` + Pub/Sub, filtered on label/subject "Transcri*" | Claude (API) parses the email into: Drive links, part grouping, follow-up flag, attached MoM/PDF, chair and requester. Create a draft meeting for one-click confirmation. |
| **Manual** | UI "New meeting" form: paste Drive links, choose tracker(s) or "new tracker", mark follow-up of an existing meeting, upload previous MoM | Replaces the n8n form trigger for humans. |

### 6.2 Access check (fixes I-4, I-6, I-7)

For each recording:

1. `files.get(fields=id,name,mimeType,size,owners,videoMediaMetadata(durationMillis))`. On 404, mark `access_ok=false` and auto-draft an email to the requester asking them to share with `deepak@` and `md.sec@`.
2. `permissions.list`. If `deepak@` is `writer` or `owner`, the portal can share directly. Otherwise copy the file into the portal Drive folder (`files.copy`, owner md.sec) and use the copy's id.
3. Choose the route: `size ≤ 1.9 GB` → standard; otherwise `source_url` (§6.3).
4. Open a temporary `anyone/reader` link, call ElevenLabs, and **always** delete the permission in a `finally` step. Record the open and close in `run_log`. Nightly audit: list recordings with `anyoneWithLink` and close them.

### 6.3 Transcription (n8n, refactored)

Split `IF8NgsJPKg4IhllZ` into small webhook workflows the portal calls:

| New workflow | Webhook | Input | Output (callback to portal) |
|---|---|---|---|
| `WF-T1 Transcribe` | `POST /webhook/mt/transcribe` | `{runId, fileId, route, languageCode:'hin', diarize:true}` | `{runId, rawTranscript, wordsUrl?, language, durationS, costUsd}` |
| `WF-T2 Translate` | `POST /webhook/mt/translate` | `{runId, rawTranscript, title, date, glossary}` | `{runId, englishTranscript}` |
| `WF-T3 Extract` | `POST /webhook/mt/extract` | `{runId, englishTranscript, trackers:[{name, activities[]}]}` | `{runId, perTracker:[{summary[], activities[], new_points[]}]}` |
| `WF-T4 Write Updates` | `POST /webhook/mt/write-updates` | `{runId, sheetId, rows[]}` | `{runId, updatedRange}` |
| `WF-A1 Apply` | `POST /webhook/mt/apply` | `{runId, trackerName?}` (empty = all) | `{applied:[...]}` |
| `WF-B1 Build Tracker` | `POST /webhook/mt/build-tracker` | `{name, glossary, activities[]?}` | `{sheetId, url}` |

- **Why webhooks:** n8n's public API (v1) has no direct "execute workflow" endpoint, so trigger workflows through their webhook trigger node. Protect each webhook with header auth (`X-MT-Key`), and have n8n call back to `POST /api/n8n/callback` with an HMAC signature.
- **Async ElevenLabs:** don't keep an n8n execution open for 30 minutes. Call Scribe with `webhook=true` and `webhook_metadata={"runId": …}`. ElevenLabs POSTs the result to the callback URL when transcription finishes. Verify the `ElevenLabs-Signature` header (HMAC) on our endpoint.
- **Large files:** ElevenLabs documents a 2 GB limit for `cloud_storage_url`, and that parameter is deprecated in favour of `source_url`. On 20 Nov, 2.37 GB files went through via `source_url` with a Drive download URL. Fallback if that ever fails: a Cloud Run job extracts audio (`ffmpeg -vn -ac 1 -b:a 64k`) to an M4A of about 30–60 MB per hour, then uploads it as `file`.
- **Model:** keep `scribe_v1` until `scribe_v2` is tested on our Hindi/Bengali samples (ElevenLabs' current examples use `scribe_v2`). Make `model_id` configurable.
- **Multi-part meetings:** process parts in order (`part_no`). Prefix timestamps with `P1`/`P2` in outputs. Run Extract on the concatenated English text so one set of updates is produced per meeting (not per part).

### 6.4 Tracker selection and creation

- **Default:** use trackers linked to the calendar event. Else Claude matches Registry trackers (existing logic). Else create a new one.
- **"New tracker" flag** (UI checkbox, or "make new tracker" parsed from the request email) → `WF-B1 Build Tracker` with:
  - Tabs: `How to Use` (locked), `Tracker` (frozen and locked header, Status dropdown `Not Started|In Progress|Blocked|On Hold|Completed`, Target Date `DATE_IS_VALID` with `dd-mmm-yyyy`, column count trimmed to the table), `Meeting Updates` (**no pre-filled checkboxes**, I-2), `Urgent Messages` (formula columns locked).
  - Protected ranges editable only by `deepak@laserpowerinfra.com`.
  - Registry row plus `tracker` DB row.
  - Naming: `<Topic> – <Chair> Sir (<dd-Mon>) – Tracker`, e.g. `HTLS Production Planning – Devesh Sir (19-Nov) – Tracker`; ID prefix per tracker (`HPP-`, `HERO-`).
- **Follow-up seeding:** if the meeting is a follow-up and the new tracker is empty, seed it from the parent meeting's `action_item` rows. If the parent was never in the portal, parse its PDF's "Decisions and action items" table with Claude. Write a SUMMARY row "seeded from <date> PDF".

### 6.5 Review step (optional, default off)

The MD's standing rule is auto-approve. Still provide a **Review** screen: a speaker-mapping table, the extracted rows with tracker matches, and an "Approve all & publish" button. A per-tracker setting `auto_publish` (default `true`) controls whether the run waits here.

### 6.6 Transcript PDF (house format)

Template sections, in order (copy the layout of `Transcript - HTLS Production Planning 13-11-26.pdf`):

1. **H1:** `Transcript – <Meeting title>, <d Mon yyyy>`
2. **Source line (grey):** file names and durations · "Shared by <requester>" · "Transcribed with ElevenLabs Scribe, translated to English"
3. **Note (grey):** languages, participants with roles, "names assigned from context…", and what was removed (noise, unrelated calls)
4. **Key points:** 8–14 bullets with figures
5. **For a follow-up only:** "Status of the <earlier date> action items" table: Who | Action | Status <date> | Update (with timestamps)
6. **Decisions and action items:** Who | Action | When / time in recording
7. **Transcript (English):** `[mm:ss] **Name:** text`, one section per part
8. **Footer:** title left, `Page n` right

**Follow-up handling:** produce the follow-up section as its own PDF and **append** it to the previous PDF (`pypdf` merge, or Chromium-render both sections). Save as `Transcript - <Title> <dd-mm-yy> + follow-up <dd-mm-yy>.pdf` and keep the earlier version as `supersedes`.

**Fonts:** DejaVu Sans or Noto Sans (covers ₹, en-dash and ×). **Size:** body 9.5–10 pt, tables 9 pt.

### 6.7 Publish and distribute

1. Upload the PDF to Drive (`Meeting Transcripts/<yyyy>/<series>/`), owned by `deepak@`.
2. Share the PDF and tracker(s) with the requester chain (Asmita editor, Saurabh viewer: configurable per series).
3. Reply in the original Gmail thread (`threadId`) with links (and attach the PDF if < 20 MB).
4. Log to the Registry `Processed Recordings`, plus `run_log`.
5. Call `WF-A1 Apply` for each tracker touched, then re-sync the tracker rows into the DB.
6. Embed transcript segments and action items for MCP search.

---

## 7. Portal UI

| Page | Contents |
|---|---|
| **Dashboard** | Today's and upcoming md.sec meetings; runs in progress (live status chips); errors needing action (no access, >2 GB, no tracker); overdue tracker items (from synced rows). |
| **Meetings** | Table: date, title, chair, series, trackers, parts, status, PDF link. Filters: chair, tracker, date, status. |
| **Meeting detail** | Recording parts with access state; run timeline (each step from `run_log` with the n8n execution link); speaker map editor; English transcript viewer with timestamp jump; extracted updates; PDF versions; buttons **Re-run step**, **Publish**, **Share**, **Reply on email**. |
| **Trackers** | All Registry trackers with sheet links, active flag, last meeting update and counts by status. This is the "links page" of all sheets. |
| **Tracker detail** | Synced rows (read-only mirror) with RAG/due flags, meeting history and an "Open in Sheets" link. |
| **Requests inbox** | Parsed Gmail transcription requests waiting for confirmation (one-click "Process"). |
| **Settings** | Registry editor, glossaries, sharing defaults per series, schedule (scan window 10:00–19:00 every 2 h), model ids, MCP connector info. |
| **Audit** | Open-link audit, permission changes, who triggered what. |

**Roles:** `md` (all, including settings), `admin` (Asmita: process, publish, share), `editor` (edit speaker maps, re-run), `viewer` (read-only).

---

## 8. MCP server (Claude connector)

### 8.1 Transport and hosting

- Endpoint: `https://<portal-domain>/mcp`, Streamable HTTP, served by the same Next.js app (or a small sidecar).
- Claude connects to remote MCP servers as custom connectors. You add the server URL in Claude's connector settings, and an org Owner can add it once for the whole organization under **Organization settings → Connectors**.
- Remote-connector traffic originates from Anthropic's cloud, so the endpoint must be publicly reachable over HTTPS. If it must stay private, use Anthropic's MCP tunnels option.
- Keep tool calls short. Claude.ai and Claude Desktop use a 300-second (5-minute) timeout. Long jobs return a `runId` immediately, and Claude polls `get_run_status`.
- **Protocol version:** implement **2025-11-25** (session-based Streamable HTTP; current SDK default). The **2026-07-28** revision makes MCP stateless: it removes the initialize handshake and the `Mcp-Session-Id` header, and requires `Mcp-Method` / `Mcp-Name` headers on Streamable HTTP POSTs. Use an SDK version that negotiates both, and avoid server-side per-session state so the upgrade is trivial.

### 8.2 Authentication

- **OAuth 2.1 Authorization Code + PKCE** with Dynamic Client Registration, so Claude can register itself. Upstream identity is **Google Workspace SSO** (restrict `hd=laserpowerinfra.com`). Map users to portal roles; tools enforce the role.
- Publish `/.well-known/oauth-protected-resource` and authorization-server metadata. Validate the token audience (`resource=https://<portal-domain>/mcp`). Short-lived access tokens, rotating refresh tokens.
- Practical options:
  - Use an auth provider that supports MCP OAuth (e.g. WorkOS, Stytch, Auth0, or Clerk), federated to Google.
  - Or the MCP SDK's auth helpers in front of Google OIDC.
- **Avoid static bearer tokens for org-wide use.** Claude also supports request-header auth for admin-added connectors, but OAuth gives per-user auditing.

### 8.3 Tools

Read tools (`readOnlyHint: true`):

| Tool | Input | Returns |
|---|---|---|
| `search_meetings` | `query?, chair?, tracker?, date_from?, date_to?, limit=20` | meetings `[id, title, date, chair, trackers, pdf_url, status]` |
| `get_meeting` | `meeting_id` | metadata, parts, key points, action items, PDF/Doc links, parent/follow-ups |
| `get_transcript` | `meeting_id, part?, from_ts?, to_ts?, max_chars=20000` | English transcript slice with `[Pn mm:ss] Name:` lines |
| `search_transcripts` | `query, meeting_id?, tracker?, date_from?, k=12` | hybrid (pgvector + full-text) hits: snippet, speaker, timestamp, meeting, link |
| `list_trackers` | `active_only=true` | name, sheet URL, last meeting, open counts |
| `get_tracker_items` | `tracker, status?, owner?, overdue_only?` | synced rows (ID, activity, owner, status, due, blocker, next action, last update) |
| `get_action_items` | `owner?, due_before?, status?, tracker?` | cross-tracker action list |
| `get_meeting_history` | `tracker | series_key` | chronological decisions and status changes per activity |
| `get_run_status` | `run_id` | step statuses, errors, n8n execution links |

Write tools (`destructiveHint` set as appropriate; `md`/`admin` roles only; each requires `confirm: true`):

| Tool | Effect |
|---|---|
| `process_recording` | `{drive_links[], title, date, chair?, trackers[] \| new_tracker:true, follow_up_of?}` → starts a run, returns `run_id` |
| `create_tracker` | builds a tracker to the Sheet Build Standard and registers it |
| `publish_meeting` | renders the PDF, shares it, replies on email |
| `add_urgent_message` | appends a row to the Urgent WhatsApp Message sheet (never sends) |

Every tool must include a `title` and the right `readOnlyHint` or `destructiveHint`; Anthropic requires these annotations for directory submission. Even as a private connector, follow it.

**Answer grounding:** each tool result carries `source` objects (`meeting_id`, `ts`, `pdf_url`, `sheet_url`) so Claude can cite "HTLS Production Planning, 19 Nov, 07:39".

### 8.4 Example questions it must answer

- "What did Devesh decide about the steel core supplier in the last HTLS meeting?" → `search_transcripts("steel core Prestress Usha Martin")`, then `get_meeting`.
- "What is pending with Narendra across Hero and HTLS?" → `get_action_items(owner="Narendra", status!=Completed)`
- "When did we first discuss the die profiler, and what's the status now?" → `get_meeting_history("HTLS Production Planning – Devesh Sir")`
- "Process Saurabh's latest request as a new tracker." → `process_recording(...)` (with confirm)

### 8.5 Search index

- Split segments into about 60–90 seconds of speech or about 800 characters, keeping speaker and time.
- Store both `text_en` and `text_raw` (Hindi). Queries in Hindi match the raw text; English queries match the English.
- Embeddings: any 1024-dim multilingual model (e.g. Voyage multilingual or Cohere multilingual v3). Add Postgres `tsvector` full text for hybrid ranking.
- Re-index on every transcript edit (speaker map changes).

---

## 9. Google integration details

| API | Scopes | Used for |
|---|---|---|
| Calendar | `calendar.readonly` (md.sec), `calendar.events` only if the portal writes notes | Event watch/sync, linking trackers to events |
| Meet | `meetings.space.readonly` | Conference records → recording file ids |
| Drive | `drive` (needed for copying and permissions on files not created by the app) | Recordings access, temp links, PDFs |
| Sheets | `spreadsheets` | Tracker build, sync, Registry |
| Gmail | `gmail.readonly` + `gmail.send` (or `gmail.modify` for labels) | Requests inbox, threaded replies |

- **Accounts:** md.sec (calendar and recordings) and deepak@ (sheets owner, outbound mail).
  - Preferred: a **service account with domain-wide delegation** impersonating these two users (Workspace admin approves scopes). This avoids personal OAuth tokens expiring.
  - Otherwise, store OAuth refresh tokens for both accounts in Secret Manager.
- **Calendar watch renewal:** run a cron every 6 hours that recreates channels expiring within 24 hours. Stop old channels with `channels.stop`.
- **Quotas:** batch Sheets reads (`values:batchGet`), back off on 429, cache tracker reads for 60 seconds.

---

## 10. Security and compliance

- Workspace-only login; least-privilege roles; every write logged with user, time and before/after.
- Secrets live only in Secret Manager or env. Rotate the ElevenLabs key (I-5) and any key ever pasted into n8n nodes.
- Temporary public links: max lifetime equals the transcription time. Always close them; nightly audit (I-6).
- Webhooks: header key plus HMAC on every n8n → portal and ElevenLabs → portal call; reject replays older than 5 minutes.
- Data retention:
  - Recordings stay in Drive (not copied to the portal); transcripts are kept in the DB.
  - Consider ElevenLabs zero-retention (`enable_logging=false`). It needs an enterprise plan.
- MCP: per-user OAuth; tools never return secrets or raw Drive tokens; write tools need `confirm:true` and the md/admin role.
- The confidentiality footer of company emails also applies to transcripts: no public sharing of PDFs.

---

## 11. Implementation plan

| Phase | Scope | Deliverables | Est. |
|---|---|---|---|
| **0. Hygiene** (do first) | Fix I-1, I-2, I-5, I-6; export all n8n workflows to Git | Clean baseline, rotated key, closed links | 2–3 days |
| **1. Read-only portal** | SSO, DB, Registry sync, tracker list/detail, meetings imported from `Processed Recordings` + transcript Docs, PDF index | "Links page" of all trackers and transcripts | 1.5 weeks |
| **2. Orchestration** | Intake (manual + calendar push + Meet API), access check, split n8n webhooks, ElevenLabs async with `source_url`, run timeline, Apply after run | Push-button and automatic runs from the portal | 2–3 weeks |
| **3. Glue automation** | Gmail request parser, tracker builder (Sheet Build Standard), follow-up seeding, PDF renderer + merge, share + threaded reply | 20-Nov-style requests done end-to-end | 2 weeks |
| **4. MCP connector** | OAuth, read tools, search index, then write tools | Org connector in Claude; Q&A over all meetings | 1.5–2 weeks |
| **5. Hardening** | Audit page, alerts (email/WhatsApp-sheet row on failures), load test, backup/restore | Production | 1 week |

### Acceptance tests (use real data)

1. **Re-run 20 Nov:** feed Asmita's email "Fwd: Transcription request" (19-Nov meetings). Expected:
   - (a) The portal flags link `1lpfQizcGWDSWCZm0a15Mowc6je3jMyAC` as not shared and drafts the request email.
   - (b) Processes `HTLS Production Planning (2) 19-11-26.mp4` as a follow-up of the 13-Nov PDF.
   - (c) Processes both Hero parts (2.37 GB each) via `source_url`.
   - (d) Creates two new trackers, seeds HTLS from the 13-Nov PDF, writes Meeting Updates **starting at row 2** (no row-1001 bug) and applies them.
   - (e) Produces both PDFs in the house format and replies to Asmita in the same thread.
2. **Calendar path:** a recorded test Meet on md.sec with a tracker attached is processed within 2 hours with no manual step.
3. **MCP:** from Claude, "What is pending with Souvik on the Hero project?" returns HERO-03, 07, 10, 12, 15 and 16 with sheet links and timestamps.
4. **Security:** no `anyoneWithLink` permission remains on any recording 10 minutes after a run.

---

## 12. Environment variables (portal)

```
APP_URL=https://<portal-domain>
DATABASE_URL=postgres://...
GOOGLE_CLIENT_ID= / GOOGLE_CLIENT_SECRET=          # user SSO
GOOGLE_SA_JSON= (secret)  GOOGLE_IMPERSONATE_MDSEC=md.sec@laserpowerinfra.com  GOOGLE_IMPERSONATE_MD=deepak@laserpowerinfra.com
REGISTRY_SHEET_ID=1LgNO8H6n0SlH04WLGz1VtbVzMCjIcaqSWn3E9LWVltw
URGENT_WA_SHEET_ID=1uVEt7aE5gDffTrxWTvpS2ajA4290rbGCjZ-M_3htZ5w
TRANSCRIPT_DOC_FOLDER_ID=1ezNbJYduRvV90YYoFTgUtRatIOuSABpe
PDF_FOLDER_ID=<create "Meeting Transcripts">
N8N_BASE_URL=https://pujagrwal1506.app.n8n.cloud
N8N_WEBHOOK_KEY= (secret)   N8N_CALLBACK_HMAC= (secret)
ELEVENLABS_API_KEY= (secret)  ELEVENLABS_WEBHOOK_SECRET= (secret)  SCRIBE_MODEL=scribe_v1
ANTHROPIC_API_KEY= (secret)  CLAUDE_MODEL=claude-sonnet-5-5
EMBEDDINGS_API_KEY= (secret)
MCP_OAUTH_ISSUER=https://<portal-domain>  MCP_RESOURCE=https://<portal-domain>/mcp
SCAN_CRON="0 10-18/2 * * *"  TZ=Asia/Kolkata
```

---

## 13. Appendix A: current trackers in the Registry (links page)

| Tracker | Sheet | Active |
|---|---|---|
| Land Filling and Landscaping | https://docs.google.com/spreadsheets/d/1U_iSHSeLGB8F7cBdZ1k80p_9jenkPCBv91ea55My64o | Yes |
| HPSEB – ACSS Dog | https://docs.google.com/spreadsheets/d/1_Yt-fLbQe4VyVVuBXeYjcGucjVNSk11zuN44JKTuWGw | Yes |
| Powergrid HTLS Execution | https://docs.google.com/spreadsheets/d/1YTX3nH6QYCe8B2TNm7mxGxPKGaDcfGaolwk0xd9Sxao | Yes |
| Kharagpur Armoring Machine | https://docs.google.com/spreadsheets/d/1Tcydq0w_C35IiLJgd2RyqiGM3kzhx6kGndHno9VRSJA | Yes |
| Kharagpur Drum Storage Cage | https://docs.google.com/spreadsheets/d/1gdGL6EyRxwMEH_vsffEFro1eByzE4yZP82EWYyXzI34 | Yes |
| DT-9 Installation | https://docs.google.com/spreadsheets/d/1BZTdG_k4pyCALkbPxSw44Mewtc8AWwcB8XzXgQHSXu0 | Yes |
| Ageing Oven Foundation | https://docs.google.com/spreadsheets/d/12sJVnXemXspJthe31S_YoatB7hUxEKzYrM6yFiq5O3g | Yes |
| CCV Line Building | https://docs.google.com/spreadsheets/d/1fH7tO6RNUlNsraVkMd5z3sPUEh-LzeY8e6n9QQYLDN8 | Yes |
| Cable Armouring Machine #1 | https://docs.google.com/spreadsheets/d/1pBON_-D0C-dkubvf3u4vy9_xQ8QZk9-Y6ARIXBBhidA | Yes |
| Aluminium Strip Line | https://docs.google.com/spreadsheets/d/1qw7mYuz_i1CH1eeIZ3pZFtwxa6T4rEg1CP5iDMbCLqc | Yes |
| Plant To-Do List | https://docs.google.com/spreadsheets/d/1DLYtBHylfmYzi3ws9DcX1FfYbGUprbJSke7lOYQNRsM | Yes |
| Office To Do | https://docs.google.com/spreadsheets/d/1ppRzR_spdeBDc-PKRAjxWkMuJmLuO_Q1sCkdSp9OOhI | Yes |
| Kharagpur Expansion – Capacity Enhancement | https://docs.google.com/spreadsheets/d/1Z4slaGeYNXHO0glHS5lZZvkIzJuZLKemWgB5myIfvPo | Yes |
| LCC Order – Raw Material & Execution | https://docs.google.com/spreadsheets/d/1NaxcIKF0ICP0hW9a__hm89OjvA5S9L5ym3bmC-XuEVw | Yes |
| HTLS Production Planning – Devesh Sir | https://docs.google.com/spreadsheets/d/1k8Q7cF7crs9I6bF6jKLH4jmU6WO9JCiF7hqn3_AJYCU | Yes |
| Hero Project Purchase – Devesh Sir | https://docs.google.com/spreadsheets/d/1LAzR4l5_wUVvZifqP0nthWEeZPyEIsegVpSKN2hDURw | Yes |
| IPS Project / Shiv Agarwal Emails / GMD Expired BGs / MD To-Do / Scrap Yard Clearance | (see Registry) | No |

Other related sheets:
- Registry: https://docs.google.com/spreadsheets/d/1LgNO8H6n0SlH04WLGz1VtbVzMCjIcaqSWn3E9LWVltw
- Urgent WhatsApp Message: https://docs.google.com/spreadsheets/d/1uVEt7aE5gDffTrxWTvpS2ajA4290rbGCjZ-M_3htZ5w

## 14. Appendix B: sample payloads

**Portal → n8n `WF-T1 Transcribe`**
```json
{ "runId": "run_01JD…", "fileId": "1MjVD5VAbdBwxMVWgdp40BUs75l9SxP2t",
  "route": "source_url", "languageCode": "hin", "diarize": true,
  "callbackUrl": "https://<portal>/api/n8n/callback" }
```

**ElevenLabs request (inside WF-T1)**: `POST https://api.elevenlabs.io/v1/speech-to-text`, multipart:
`model_id=scribe_v1`, `source_url=https://drive.usercontent.google.com/download?id=<fileId>&export=download&confirm=t`, `language_code=hin`, `diarize=true`, `timestamps_granularity=word`, `webhook=true`, `webhook_metadata={"runId":"run_01JD…"}`

**Extract output (per tracker), as used today**
```json
{"activities":[{"activity_id":"HPP-10","match_confidence":"high","match_reason":"Steel wire quotations discussed",
  "status":"In Progress","progress":["Usha Martin quote received (07:51)"],"decisions":["Choose fastest supplier (08:08)"],
  "blockers":[],"next_actions":["Devesh - order from Prestress - 20-Nov-2026 (08:02)"]}],
 "summary":["…"],"new_points":["New activity: Merge old and new trackers (11:26)"]}
```

**Meeting Updates row**
```
["19-Nov-2026","HPP-10","Quotations for 1,850 MPa 3.02 mm steel wire …","Status: In Progress\n\nProgress:\n• …",true,"Claude (instructed by MD)"]
```

## 15. References

- Claude custom connectors (remote MCP): https://claude.com/docs/connectors/custom/remote-mcp ; https://claude.com/docs/connectors/custom/add-unlisted ; MCP tunnels: https://claude.com/docs/connectors/mcp-tunnels/overview
- Connector authentication: https://claude.com/docs/connectors/building/authentication ; Directory submission requirements (tool annotations): https://claude.com/docs/connectors/building/submission ; FAQ (timeouts, traffic origin): https://support.claude.com/en/articles/11596036-anthropic-mcp-directory-faq
- MCP spec 2025-11-25 changelog: https://modelcontextprotocol.io/specification/2025-11-25/changelog ; 2026-07-28 changelog: https://modelcontextprotocol.io/specification/2026-07-28/changelog
- n8n MCP Server Trigger: https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-langchain.mcpTrigger/
- ElevenLabs STT API: https://elevenlabs.io/docs/api-reference/speech-to-text/convert ; async webhooks: https://elevenlabs.io/docs/eleven-api/guides/how-to/speech-to-text/batch/webhooks
- Google Calendar push notifications: https://developers.google.com/workspace/calendar/api/guides/push
- Google Meet API recordings: https://developers.google.com/workspace/meet/api/reference/rest/v2/conferenceRecords.recordings ; artifacts guide: https://developers.google.com/workspace/meet/api/guides/artifacts
