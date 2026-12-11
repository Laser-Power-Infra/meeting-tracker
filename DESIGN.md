---
name: Meeting Tracker
description: A quiet, light portal that puts every tracker sheet one glance and one click away.
colors:
  bg: "#f5f5f7"
  surface: "#ffffff"
  text: "#1d1d1f"
  text-2: "#6e6e73"
  line: "#86868b"
  line-soft: "#e8e8ed"
  fill: "#f0f0f3"
  accent: "#0071e3"
  accent-hover: "#0068d1"
  accent-active: "#005fc0"
  link: "#0066cc"
  danger: "#c4001a"
  danger-bg: "#fff1f2"
  danger-text: "#8a0012"
  ok: "#1d7a33"
  ok-bg: "#eefaf0"
  ok-text: "#14561f"
  hue-0: "#8944ab"
  hue-1: "#6e56cf"
  hue-2: "#d30f45"
  hue-3: "#0c817b"
  hue-4: "#c2410c"
typography:
  headline:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI Variable Text', 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "2rem"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.022em"
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI Variable Text', 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI Variable Text', 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.47
  body-small:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI Variable Text', 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.47
  label:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI Variable Text', 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1.47
  caption:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI Variable Text', 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.47
rounded:
  nav: "8px"
  control: "10px"
  notice: "12px"
  group: "14px"
  pill: "999px"
spacing:
  field-gap: "6px"
  row-pad: "16px"
  form-gap: "18px"
  gutter: "24px"
  group-gap: "32px"
  page-top: "40px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.surface}"
    rounded: "{rounded.control}"
    padding: "8px 18px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
  button-primary-active:
    backgroundColor: "{colors.accent-active}"
  button-quiet:
    backgroundColor: "rgba(0, 113, 227, 0.1)"
    textColor: "{colors.link}"
    rounded: "{rounded.control}"
    padding: "8px 18px"
    height: "40px"
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.surface}"
    rounded: "{rounded.control}"
    padding: "8px 18px"
    height: "40px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: "8px 12px"
    height: "40px"
  search:
    backgroundColor: "{colors.line-soft}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: "8px 12px 8px 36px"
    height: "40px"
    width: "420px"
  nav-link:
    textColor: "{colors.text-2}"
    typography: "{typography.body-small}"
    rounded: "{rounded.nav}"
    padding: "6px 12px"
  nav-link-current:
    backgroundColor: "rgba(0, 0, 0, 0.07)"
    textColor: "{colors.text}"
  list-row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    padding: "10px 16px"
    height: "48px"
  list-row-hover:
    backgroundColor: "{colors.fill}"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.group}"
    padding: "24px"
  pill:
    backgroundColor: "{colors.fill}"
    textColor: "#48484d"
    typography: "{typography.caption}"
    rounded: "{rounded.pill}"
    padding: "2px 10px"
  notice-error:
    backgroundColor: "{colors.danger-bg}"
    textColor: "{colors.danger-text}"
    typography: "{typography.body-small}"
    rounded: "{rounded.notice}"
    padding: "12px 16px"
  notice-ok:
    backgroundColor: "{colors.ok-bg}"
    textColor: "{colors.ok-text}"
    typography: "{typography.body-small}"
    rounded: "{rounded.notice}"
    padding: "12px 16px"
  person-dot:
    rounded: "{rounded.pill}"
    size: "8px"
---

# Design System: Meeting Tracker

## Overview

**Creative North Star: "The Settings List"**

Meeting Tracker reads like a system settings pane in Apple's light interface language: a grey ground, white grouped lists with inset hairlines, near-black system type at a fixed scale, and one blue reserved for things you can act on. The page is a list of destinations, so every surface is built to be scanned top to bottom and left with one click.

Density is comfortable rather than tight: 48px rows, 40px controls, a single 1080px column. Nothing decorates. The only colour beyond blue and the two status tints is a small dot that identifies whose meetings a thing belongs to. The system is light only, by decision: it is used at a desk in a daylit office. It does not take the admin-template arrangement of sidebar, stat cards and bordered data grid.

**Key Characteristics:**
- Grey ground, white surfaces, one soft shadow.
- One blue for actions and focus; grey for where you are.
- System type, fixed sizes, weight 400 to 600 only.
- A person is a colour dot plus their name, everywhere.
- Light theme only.

## Colors

A neutral grey-and-white field with a single blue, two status tints, and five identity hues that never leave the dot.

### Primary
- **Action Blue** (`accent`, with `accent-hover` and `accent-active`): filled buttons, focus ring and focus border, text caret, checkbox tick. At 10% and 16% alpha it fills the quiet button; at 18% it is the input focus halo; at 20% the text selection.
- **Link Blue** (`link`): text links, "Open in Sheets", link buttons, quiet-button label. Slightly deeper than Action Blue so it holds contrast as text.

### Secondary
- **Remove Red** (`danger`, `danger-bg`, `danger-text`): the destructive link, its confirming button, and error notices.
- **Done Green** (`ok-bg`, `ok-text`): success notices. `ok` is defined in the stylesheet but not yet used.

### Tertiary
- **Person hues** (`hue-0` to `hue-4`: plum, indigo, crimson, teal, burnt orange): assigned per tracked person by `ownerHue()` in `lib/rules.ts` and shown only as the person dot.

### Neutral
- **Ground Grey** (`bg`): the page.
- **Surface White** (`surface`): lists, tables, cards, inputs; at 80% alpha, the top bar.
- **Ink** (`text`): all primary text.
- **Secondary Ink** (`text-2`): sub-lines, counts, table headers, resting nav links, hovered input border.
- **Control Line** (`line`): the 1px border of inputs, selects and textareas.
- **Hairline** (`line-soft`): row separators, table rules, the bar's bottom edge; also the search field's fill and a row's pressed state.
- **Fill** (`fill`): row hover and the pill.

### Named Rules
**The One Blue Rule.** Blue means "you can act here" or "focus is here". The current page in the nav is a grey fill, never blue.

**The Dot Is The Person Rule.** Person hues appear only as an 8px dot beside that person's name. They are never text, fills, borders or status.

## Typography

**Display Font:** none; one family throughout.
**Body Font:** the platform system sans (San Francisco on Apple devices, Segoe UI Variable on Windows, then Roboto, Helvetica Neue, Arial).

**Character:** Native and unremarkable on purpose. Hierarchy comes from size and a 400/500/600 weight step, with slight negative tracking on the two heading sizes.

### Hierarchy
- **Headline** (600, 2rem, 1.15, -0.022em; 1.75rem at 640px and below; 1.5rem on sign-in): one page title per screen, balanced wrapping.
- **Title** (600, 1.0625rem, 1.3, -0.01em): group names, card headings, empty-state headings.
- **Body** (400, 0.9375rem, 1.47): rows, table cells, inputs, button labels (500). Sub-lines cap at 68ch.
- **Body small** (400, 0.875rem): nav links (500 when current), notices, card sub-lines.
- **Label** (500, 0.8125rem): field labels and legends. The same size at 400 in Secondary Ink carries hints, counts, the account email and "Open in Sheets".
- **Caption** (500, 0.75rem): table headers and the pill.

### Named Rules
**The Fixed Scale Rule.** Sizes are fixed rem steps, not fluid. The only responsive change is the page title. No uppercase, no letter-spaced labels; numbers in tables and counts are tabular.

## Layout

One centred column, 1080px wide with 24px gutters (640px for narrow form pages, 380px for the sign-in box, centred in the viewport). The top bar is sticky, 52px tall, and holds wordmark, text nav and account in a single row. Each page opens with a head block (title plus one sub-line, 24px below it) at 40px from the bar and ends with 96px of ground.

Rhythm is a short set of steps: 6px label to field, 18px between fields, 24px inside cards and under the page head, 32px between groups. Rows and cells pad 16px horizontally, which is also the group heading's indent, so heading, row text and hairline all share one left edge.

Two-up layouts are a content column plus a 360px sticky side card (32px gap), or two equal form columns (18px gap).

Responsive behaviour:
- **900px and below:** the side card drops under the content; the account email hides.
- **640px and below:** gutters become 16px, the nav wraps to its own scrollable line, two-column forms stack, cards pad 20px 16px, "Open in Sheets" reduces to its arrow, and tables become stacked rows with the header visually hidden.

## Elevation & Depth

Depth is tonal first: white surfaces on a grey ground. Every white surface carries the same single soft shadow; there is no second level. The top bar is the only translucent layer (80% white, `saturate(180%) blur(20px)`) and sits on a hairline, not a shadow.

### Shadow Vocabulary
- **Surface lift** (`box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04), 0 8px 24px -12px rgba(0, 0, 0, 0.12)`): lists, tables, cards, empty states.
- **Focus halo** (`box-shadow: 0 0 0 4px rgba(0, 113, 227, 0.18)`): a focused input, with its border turned Action Blue.

### Named Rules
**The One Lift Rule.** A surface is either on the ground with the surface lift or it is the ground. Surfaces do not nest and shadows do not change on hover.

## Shapes

Soft, consistent corners in three sizes: 14px for grouped surfaces (lists, tables, cards, empty states), 10px for controls (buttons, inputs, skeleton rows), 8px for nav links. Notices use 12px; the pill and the person dot are fully round. Lists clip their rows to the group radius.

Lines are hairlines only: 1px separators that start at the 16px text edge and run to the right edge of a list, 1px rules under table rows, and a 1px Control Line around inputs. The focus ring is a 3px Action Blue outline, offset 2px (inset 3px on list rows).

**The Inset Hairline Rule.** List separators begin where the text begins. Grouped surfaces have no outer border; the shadow and the ground define their edge.

## Components

Controls are calm and predictable: 40px tall, 10px corners, colour changes over 0.18s on `cubic-bezier(0.16, 1, 0.3, 1)`. All motion is removed under `prefers-reduced-motion`.

### Buttons
- **Shape:** 10px corners, 40px minimum height, 8px 18px padding, weight 500, left-aligned in forms unless `wide` (full width, sign-in only).
- **Primary:** Action Blue fill, white label. One per form.
- **Hover / Active:** darkens through `accent-hover` to `accent-active`; pressed scales to 0.98. Disabled is a pale blue (#9ac3f0) with no press.
- **Quiet:** 10% blue tint with a Link Blue label, 16% on hover. Used for secondary entry points ("Add a tracker", "Clear search").
- **Danger:** Remove Red fill, darker (#a80016) on hover. Appears only inside a confirmation.
- **Link button:** bare Link Blue text at 0.8125rem, underlined on hover ("Sign out"); red for "Remove".

### Chips
- **Pill:** Fill background, dark grey text, caption type, fully round, 2px 10px. A static label for a role or status; not interactive.

### Cards / Containers
- **Corner Style:** 14px.
- **Background:** Surface White on Ground Grey.
- **Shadow Strategy:** the surface lift, always.
- **Border:** none.
- **Internal Padding:** 24px for cards (32px 28px on sign-in), 48px 24px centred for empty states, none for lists and tables (rows carry the padding).

### Inputs / Fields
- **Style:** white, 1px Control Line, 10px corners, 40px tall, 8px 12px. Label above in label type; optional hint below in Secondary Ink. Textareas start at 88px and resize vertically.
- **Hover:** border darkens to Secondary Ink.
- **Focus:** border turns Action Blue with the 4px focus halo; no outline.
- **Search:** borderless Hairline-grey fill with a 16px magnifier at the left, up to 420px wide; turns white with a blue border on focus.
- **Checkbox:** native, 18px, Action Blue, in a 32px-tall row with its label.
- **Error / Success:** reported by a notice above the content, not per field.

### Navigation
- **Top bar:** sticky, translucent white, hairline below. Wordmark at weight 600 on the left (a 24px-tall logo sits before it when `public/logo.png` exists), text links in the middle, account email and "Sign out" on the right.
- **Links:** body small in Secondary Ink, 6px 12px, 8px corners. Hover: Ink text on a 4% black fill. Current page: Ink, weight 500, 7% black fill.
- **Mobile:** links wrap to a second, horizontally scrollable line.

### Grouped list (signature)
A group is a heading (person dot, name, count) over a white list. Each row is one full-width link, at least 48px tall: name on the left, "Open in Sheets" and a 12px up-right arrow on the right in Link Blue. Hover fills the row with Fill and nudges the arrow 2px up and right; pressed is one step darker. Groups sit 32px apart.

### Person dot (signature)
An 8px round dot, 8px before the person's name, coloured by that person's hue. It travels with the name in group headings, table cells and checkbox labels.

### Table
A white surface with caption-type headers in Secondary Ink, 12px 16px cells, hairline rules, a faint row hover (#fafafc) and tabular numbers. Secondary detail sits under the main value in small muted text. Destructive actions are a red link that opens an inline confirmation with one sentence and a danger button.

### Notice
A full-width tinted bar (12px corners, 12px 16px, body small) above the content: red tint for errors, green tint for confirmations. Text only.

### Loading
Skeleton blocks (48px tall, 10px corners) with a slow grey shimmer, standing in for the title and rows.

## Do's and Don'ts

### Do:
- **Do** put content on white surfaces with the surface lift over the grey ground, at 14px corners.
- **Do** keep one filled blue button per form and use the quiet button or a text link for everything secondary.
- **Do** show a tracked person as dot plus name wherever they appear, using the hue from `ownerHue()`.
- **Do** align group headings, row text and hairlines to the same 16px inset.
- **Do** keep controls at 40px and rows at 48px or taller, with a visible 3px blue focus ring.
- **Do** report results in a notice above the content, in plain words.
- **Do** keep forms working without JavaScript: disclosure and confirmation use native `details`.

### Don't:
- **Don't** add a dark theme; the system is light only by decision.
- **Don't** use blue for the current nav item, for decoration or for status.
- **Don't** use person hues for anything but the dot.
- **Don't** add a second shadow level, nest surfaces, or put an outer border on a grouped surface.
- **Don't** blur or tint anything except the top bar.
- **Don't** set uppercase or letter-spaced labels, or scale type fluidly.
- **Don't** draw or invent a logo; the wordmark stands alone until `public/logo.png` is supplied.
- **Don't** rebuild pages as a sidebar, stat cards and a bordered data grid.
