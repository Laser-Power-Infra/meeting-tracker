import test from "node:test";
import assert from "node:assert/strict";
import { canSignUp, summarizeUpdates, ownerHue, hashPassword, verifyPassword, resolveAccess, isDriveUrl, isSheetUrl, isDate } from "../lib/rules.ts";

const owners = ["deepak", "debesh"];

test("admins see every owner", () => {
  assert.deepEqual(resolveAccess("MD@x.com", ["md@x.com"], null, [], owners)?.owners, owners);
  assert.deepEqual(resolveAccess("a@x.com", [], { isAdmin: true }, [], owners)?.owners, owners);
});

test("a group member sees only granted owners", () => {
  const a = resolveAccess("s@x.com", [], { isAdmin: false }, ["debesh", "gone"], owners);
  assert.deepEqual(a, { email: "s@x.com", isAdmin: false, owners: ["debesh"] });
});

test("unknown email gets nothing", () => {
  assert.equal(resolveAccess("who@x.com", ["md@x.com"], null, ["deepak"], owners), null);
});

test("passwords", () => {
  const h = hashPassword("correct horse");
  assert.ok(verifyPassword("correct horse", h));
  assert.ok(!verifyPassword("wrong horse", h));
  assert.ok(!verifyPassword("", null));
  assert.ok(!verifyPassword("x", "garbage"));
  assert.notEqual(h, hashPassword("correct horse"));
});

test("the two current people get different colours", () => {
  assert.notEqual(ownerHue("deepak"), ownerHue("debesh"));
});

test("url and date checks", () => {
  assert.ok(isDriveUrl("https://drive.google.com/file/d/abc/view"));
  assert.ok(!isDriveUrl("http://drive.google.com/file/d/abc"));
  assert.ok(!isDriveUrl("https://drive.google.com.evil.io/x"));
  assert.ok(!isDriveUrl("javascript:alert(1)"));
  assert.ok(isSheetUrl("https://docs.google.com/spreadsheets/d/abc"));
  assert.ok(!isSheetUrl("https://docs.google.com/document/d/abc"));
  assert.ok(isDate("2026-11-20"));
  assert.ok(!isDate("20-11-2026"));
});

test("self sign-up is limited to the admins' email domain", () => {
  const admins = ["boss@corp.example"];
  assert.equal(canSignUp("staff@corp.example", admins), true);
  assert.equal(canSignUp("boss@corp.example", admins), false);
  assert.equal(canSignUp("staff@evil.example", admins), false);
  assert.equal(canSignUp("staff@notcorp.example", admins), false);
  assert.equal(canSignUp("corp.example", admins), false);
});

test("tracker card details from Meeting Updates rows", () => {
  const m = summarizeUpdates([
    ["20-Oct-2026", "SUMMARY", "Meeting summary", "• Old summary (01:00)", "TRUE"],
    ["20-Oct-2026", "LF01", "a", "x", "TRUE"],
    ["24-Oct-2026", "SUMMARY", "Meeting summary", "• Fly ash unloading continues. (12:44)\n• Second line", "TRUE"],
    ["24-Oct-2026", "LF02", "b", "y", "FALSE"],
    ["24-Oct-2026", "LF03", "c", "z"],
    ["", "", "", ""],
    ["not a date", "LF04"],
  ]);
  assert.deepEqual(m, { lastMeeting: "2026-10-24", meetings: 2, updates: 2, pending: 2, summary: "Fly ash unloading continues." });
  // 2-Nov must sort after 24-Oct (date order, not text order).
  assert.equal(summarizeUpdates([["24-Oct-2026", "A"], ["2-Nov-2026", "B"]]).lastMeeting, "2026-11-02");
  assert.deepEqual(summarizeUpdates([]), { lastMeeting: null, meetings: 0, updates: 0, pending: 0, summary: "" });
});
