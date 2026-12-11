import { timingSafeEqual } from "node:crypto";
import { db } from "../../../lib/db";
import { trackerMeta } from "../../../lib/sheets";

// Read-only MCP server so Claude can look up trackers and meetings.
// Header: Authorization: Bearer <MCP_KEY>
// shortcut: one shared key that sees every owner's data, like an admin; switch to per-person
// sign-in (OAuth) before giving the connector to anyone who should not see everything.

const tools = [
  {
    name: "list_trackers",
    description: "List tracker sheets with owner, Google Sheets link, last meeting date, meeting count, updates in the last meeting, rows awaiting approval and the last meeting's summary line.",
    inputSchema: { type: "object", properties: { owner: { type: "string", description: 'Optional owner id, e.g. "deepak" or "debesh".' } } },
  },
  {
    name: "list_meetings",
    description: "List recorded meetings, newest first, with date, title, owner, status and Google Drive recording link.",
    inputSchema: {
      type: "object",
      properties: {
        owner: { type: "string", description: 'Optional owner id, e.g. "deepak" or "debesh".' },
        limit: { type: "integer", description: "How many to return (default 20, most 100)." },
      },
    },
  },
];

async function call(name: string, args: { owner?: unknown; limit?: unknown }) {
  const ownerId = typeof args.owner === "string" && args.owner ? args.owner.toLowerCase() : undefined;
  if (name === "list_trackers") {
    const rows = await db.tracker.findMany({ where: { ownerId }, include: { owner: true }, orderBy: { name: "asc" } });
    return Promise.all(rows.map(async (t) => ({ name: t.name, owner: t.owner.name, sheetUrl: t.sheetUrl, ...(await trackerMeta(t.sheetUrl)) })));
  }
  if (name === "list_meetings") {
    const take = Math.min(Math.max(Number(args.limit) || 20, 1), 100);
    const rows = await db.meeting.findMany({ where: { ownerId }, include: { owner: true }, orderBy: [{ meetingDate: "desc" }, { id: "desc" }], take });
    return rows.map((m) => ({
      date: m.meetingDate.toISOString().slice(0, 10), title: m.title, owner: m.owner.name, status: m.status, recording: m.driveUrl, notes: m.notes,
    }));
  }
  return null;
}

export async function POST(req: Request) {
  const key = Buffer.from(`Bearer ${process.env.MCP_KEY ?? ""}`);
  const got = Buffer.from(req.headers.get("authorization") ?? "");
  if (!process.env.MCP_KEY || key.length !== got.length || !timingSafeEqual(key, got)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  let msg: { id?: unknown; method?: string; params?: { name?: string; arguments?: object; protocolVersion?: string } };
  try {
    msg = await req.json();
  } catch {
    return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, { status: 400 });
  }
  // Notifications (no id) need no answer.
  if (msg.id === undefined || msg.id === null) return new Response(null, { status: 202 });
  const reply = (result: object) => Response.json({ jsonrpc: "2.0", id: msg.id, result });
  const fail = (code: number, message: string) => Response.json({ jsonrpc: "2.0", id: msg.id, error: { code, message } });

  if (msg.method === "initialize") {
    return reply({
      protocolVersion: msg.params?.protocolVersion ?? "2025-06-18",
      capabilities: { tools: {} },
      serverInfo: { name: "meeting-tracker", version: "1.0.0" },
    });
  }
  if (msg.method === "ping") return reply({});
  if (msg.method === "tools/list") return reply({ tools });
  if (msg.method === "tools/call") {
    try {
      const data = await call(msg.params?.name ?? "", msg.params?.arguments ?? {});
      if (data === null) return fail(-32602, `Unknown tool: ${msg.params?.name}`);
      return reply({ content: [{ type: "text", text: JSON.stringify(data, null, 2) }] });
    } catch (e) {
      console.error(e);
      return reply({ content: [{ type: "text", text: "The portal could not read its data. Try again." }], isError: true });
    }
  }
  return fail(-32601, `Method not found: ${msg.method}`);
}

// No server-to-client stream; clients that try GET are told so.
export const GET = () => new Response(null, { status: 405, headers: { allow: "POST" } });
