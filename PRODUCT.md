# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Office staff at Laser Power & Infra Ltd, working at a desk on laptops: the MD's office (Deepak Goel, Asmita
Mallick), EAs, and the team around Director Debesh Goel. Phone use is occasional. They are not technical;
they come in between other work to find a tracker sheet or check on a meeting.

## Product Purpose

One place that lists every review meeting, its recording link and every tracker Google Sheet, so nobody has
to ask for links or dig through Drive and email. The most frequent job is opening a tracker sheet. Second is
checking recent meetings; third is submitting a recording's Drive link for Debesh sir's meetings.

## Positioning

Access is per person whose meetings are tracked: Deepak sir and admins see everything; Debesh sir's group
sees only his meetings and trackers.

## Operating Context

Trackers live in Google Sheets and stay there; the portal links to them. Recordings live in Google Drive;
only the link is stored. Deepak sir's meetings arrive from n8n (md.sec calendar scan); Debesh sir's group
submits Drive links by hand. Admins add people and set their passwords on the Access page.

## Capabilities and Constraints

- Pages: sign-in, Meetings, Trackers, Submit recording, Access (admins only).
- Next.js App Router, server components and server actions; forms work without JavaScript.
- Plain CSS in `app/globals.css`; no UI library.
- Terms: "tracker" (a Google Sheet), "meeting of" (the person a meeting belongs to), "admin".
- Undecided: transcription status flow, PDFs and the Claude connector (later phases of the guide).

## Brand Commitments

Product name "Meeting Tracker". The company logo and brand colour will be supplied by the user later; the
header and sign-in page reserve a place for it. Requested look: Apple-inspired, professional, restrained.

## Evidence on Hand

16 real trackers with sheet links (seeded). No logo file yet; do not invent one.

## Product Principles

1. The sheet link is the destination: get people to it in one glance and one click.
2. Show only what the signed-in person is allowed to see, and never hint at the rest.
3. Familiar over clever: standard tables, forms and navigation that office staff already know.
4. Say plainly what went wrong and what to do next.
