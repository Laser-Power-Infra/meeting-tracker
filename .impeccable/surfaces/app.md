---
version: 1
slug: "app"
primary_target: "app"
related_targets: []
---

# Meeting Tracker portal: all signed-in pages and sign-in

Scope: sign-in, Trackers (home), Meetings, Submit recording, Access. Visitor mode: Operate.
Audience and job: office staff on laptops; open a tracker sheet first, check meetings second, submit a Drive link third.
Constraints: every existing function and server action stays; forms work without JavaScript; plain CSS; no logo yet (slot reserved).

## Direction contract

THESIS: A links page that behaves like a system settings list: the tracker you want is one glance and one click away. Refuses the admin-template arrangement of sidebar, stat cards and bordered data grid.

OWN-WORLD: Apple's light interface language, pinned by the user. Grey ground (#f5f5f7), white grouped lists with inset hairlines, near-black text, one blue for actions and selection, system type at a fixed scale, soft 12-14px corners, translucent sticky top bar. Each person whose meetings are tracked carries a small colour dot beside their name everywhere.

STORY: I see my trackers grouped by whose they are, type two letters to narrow the list, and open the sheet. Nothing I am not allowed to see is hinted at.

FIRST VIEWPORT: Top bar with wordmark left, four text links, account right. Below: large "Trackers" title, a search field, then grouped white lists, one group per person, each row a full-width link ending in an open-in-Sheets arrow.

FORM: Grouped list with live filter. seed: none (pinned) "improve the ui of the overall website using apple design ... the user experience should be intact and professional and layout should be well designed"

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
