---
name: phases/rendered-satellite-review
parent_skill: test-audit-design-impeccable
version: "1.1.0"
description: |
  Rendered review of one satellite site when it arrives as a batch unit.
  Judges P1 functional per captured page and state (every manifest page_kind,
  not just /) under the impeccable rules with binds_to_pass == 1, then writes
  site-review.json through the satellite-review-records module.
inputs:
  required:
    - key: spec_path
      type: path
      description: "The site's capture manifest at <site_root>/08-review/capture/manifest.json."
  optional:
    - key: path
      type: path
      description: "Review units only: the previous site-review.json, read for context and overwritten."
    - key: carry_path
      type: path
      description: "Review units only: names the unit's photo carry file, or null when it has none. The carry file holds the carried photo verdicts and the entries to judge."
outputs:
  - key: site_review
    type: path
    description: "<site_root>/08-review/site-review.json written through satellite-review-records."
---

# Subroutine: phases/rendered-satellite-review

## Purpose

Judge one rendered satellite site from its captured pages. The unit's `spec_path` is the capture manifest the prep route wrote; its `path` is the review file this subroutine writes. P1 measures whether each captured page functions at every captured width and state. Same-design comparison across sites is the variety unit's job; this subroutine judges one site only. The review never edits an assignment, a page, or a dist.

## Inputs Resolved From the Unit

| Input | Resolution |
|---|---|
| `site_root` | `spec_path` with the `08-review/capture/manifest.json` tail removed. |

## Process

### Step 1: Load the manifest

Read the unit's capture manifest. Derive:

- `capture_manifest_hash` = sha256 of the manifest file bytes.
- `build_record_hash` = sha256 of `<site_root>/07-build/build-record.json` bytes.
- `dist_tree_hash` = treeHash of `<site_root>/07-build/dist`.

Compute all three with one Bash call:

```bash
bun -e 'import { createHash } from "node:crypto"; import { readFileSync } from "node:fs"; import { treeHash } from "./.claude/skills/_shared/libraries/tree-hash.ts"; const r = process.argv.at(-1); console.log(JSON.stringify({ capture: createHash("sha256").update(readFileSync(r + "/08-review/capture/manifest.json")).digest("hex"), build: createHash("sha256").update(readFileSync(r + "/07-build/build-record.json")).digest("hex"), dist: await treeHash(r + "/07-build/dist", []) }))' <site_root>
```

### Step 2: Judge P1 (functional, per captured page)

Every manifest `pages[]` entry is judged — each captured `page_kind` (home plus one page per sitemap kind, the first depth-2 page, and the `not_found` 404), never just `/`. Each `pages[]` entry holds one `captures[]` entry per width (`width` one of 360, 390, 1024, 1440) and state (`state` one of `default`, `menu-open`, `scrolled`, `anchor`, `header`, `nav-groups`) naming a PNG and a measured JSON under the manifest's directory. Every capture gets its own P1 entry. For every `default` capture, read the measured JSON and look at the PNG. P1 fails that page at that width on any of:

- `overflow_x_px` greater than 0 (unreadable layout).
- `console_errors` non-empty, or `failed_requests` non-empty (assets not loaded).
- `fonts_rendered` entries stuck non-loaded.
- `contrast_pairs` entries whose `ratio` fails readable contrast for the text they carry.
- Text over photos: text sitting over a `hero-background` photo passes the contrast check when the PNG shows an opaque surface fully covering the text and the emitted markup carries the stamped `surface_foreground` pair for that surface (the opaque `bg-surface-card` wrapper plus that surface's foreground roles as stamped in tokens `semantic.colors.<scheme>.surface_foreground`). Hero-background text also passes on the renderer's `.hero-scrim` with its black `rgba(0,0,0,.65)` backing and white foreground, and this scrim pass alone additionally requires the PNG to show all text clearly readable. Any other translucent scrim or non-pair surface fails the page at that width. Text sitting over a `section-background` photo passes only under the opaque `bg-surface-card` pair under the first clause's conditions.
- `focus_order` empty or not reaching the page's controls (keyboard/touch broken).
- `js_off_visibility.text_chars_delta` showing content lost with JS off.
- `reduced_motion_visibility.newly_hidden` showing content hidden under reduced motion.
- `root_absolute_refs` is ignored: satellites serve at their own domain root (the build record `site_url`), where root-absolute refs are the correct form. The Lens-prefix rule from rendered-variant-review does not apply here.
- A P1 failure whose evidence names the package file or selector that causes it — a template partial such as `chrome.html` leaking into the render, or `site.css` styling the element wrong: this is a `kind: 'design'` finding routing to the design repair lane, never a content halt. Wrong words stay `page_content` or `chrome`; a defective photo entry stays `photo`; a defect owned by anything else (the renderer menu script, a measurement) or with no identified owner stays `page_content`, the operator stop. Fail the P1 entry and emit the `design` finding per Step 3.
- Rules from the already-loaded impeccable-design-contract INDEX where `binds_to_pass == 1`, applied to the rendered page: an unwaived `hard-fail` match fails the page; `density-capped` and `advisory` findings are reported in the note only, never a fail.

State captures carry their own measured fields and fail their P1 entry on:

- `menu-open` (home at 390x844, measured `menu_open`): `open` false, `controls` 0, or `last_link_visible` false; `closes.tap.closed` false or `closes.tap.focus_on_toggle` false (the open menu's own toggle did not close it or dropped focus); or `js_off.opens` false or `js_off.closes` false (the same toggle could not open and close the menu with JavaScript off). The open menu must present its controls, the last link must stay reachable, and its own toggle must close it.
- `scrolled` (the longest page at 1440, measured `scrolled`): `pinned_visible` false on a pinned/pinned-bar site (static sites have no pinned surface, so they expect `pinned_visible` false). `pinned_visible` follows the menu inside the pinned header: when the pinned header holds a top-level menu item or the closed menu button, that menu element must still be on the screen after scrolling (any part of it on screen counts; a menu that scrolled out of the pinned header fails even while the pinned box itself is still on screen); a pinned header holding no menu item or button is judged by its own box, as before.
- `anchor` (the anchor arrival at 1440, measured `anchor`): `target_visible` false or `covered_by_pinned` true.
- `header` (home at 360 and 390 measured `header_fit` in the phone shape, and at 1024 and 1440 in the desktop shape): at 360/390 `brand_clipped` true (the brand text clips against `clip_ancestors`), `overflow_x_px` over 0, `toggle_visible` false (the menu toggle off screen or painted over), or `broken_labels` over 0; at 1024/1440 `form` `none` or `both` (no rendered nav, two distinct visible nav lists, or a visible toggle with a list outside its disclosure — `inline` and `collapsed` are the pass forms), `wrapped` true (the bar's links spill to a second row), `broken_labels` over 0, or `overflow_px` over 0 (the nav extends past its row, or the menu as shown — links or the closed menu button — is not fully on the first screen at 1024 or 1440, 800 high: the top and bottom screen edges count with 1px of slack, sideways stays exact, so a side menu taller than 800px fails). At all four widths `broken_labels` counts each shown header text, the brand included, whose word splits across lines or straddles the viewport edge; a soft hyphen, `<wbr>` or `hyphens: auto` split counts, a between-word wrap is not a split, and a logo-only brand has no text to split. The brand inherits `overflow-wrap: anywhere` from its text role and the package's own header CSS resets it, so a brand split is a package defect routed as a `design` finding like other package-caused evidence. `links` counts top-level items and `rows` rides along as a diagnostic; both are measured fields, neither is judged on its own. At all four widths `label_lines` lists each measured control (nav item, header CTA, menu toggle) whose label takes more than one line, with its text and line count; it is a measured field, not judged on its own. An inline-bar or CTA label listed in `label_lines` fails the entry when the PNG shows it broken against the site's design direction, with a `design` finding whose `failure` names each such label. A side-rail label wrapping between words passes.
- `nav-groups` (home at 1024 and 1440, measured `nav_groups`): `overflow_px` over 0 (a group panel extends past the viewport) or `hidden_links` over 0 (a group panel link is not rendered visible) fails the entry. `groups` counts the rendered nav groups and is a measured field, not judged on its own.

A missing required measured field fails that entry with the field named — the verify gate halts on unjudged measured failures and on missing fields. The measured fields are the checker's floor, not the whole rule: the `header` `label_lines` condition above is judged from the PNG.

Cover rules apply with the menu closed: no anchor target or focused control may intersect a pinned header. An open menu may cover page content; that overlap never fails a state entry.

The 404 capture (`page_kind: not_found`) is judged for P1 like every other page.

### Step 3: Findings and write

Findings map:

| verdict | finding kind | fields |
|---|---|---|
| P1 fail: the evidence names the package file or selector that causes it | `design` | `url_path`, `failure` (failure names the package file or selector plus the page kind, state, and capture evidence) |
| P1 fail: a photo visibly broken on the rendered page (missing, distorted, covering text) | `photo` | `photos_path` (repo-rooted `06-images/photos.json`), `entry_index` (index into `entries[]` of the broken entry), `failure` names the page kind, state, and capture evidence; that page's P1 entry fails |
| P1 fail whose defect lands in a `04-content/chrome.json` field | `chrome` | `field`: the field in `04-content/chrome.json` (`nav_labels:<route>`, `menu_label`, `not_found.heading`, `not_found.body`, `not_found.return_link`, `footer_line`, `strapline`); `failure` names the page kind, state, and capture evidence |
| any other P1 fail | `page_content` | `url_path`, `failure` (names the page kind, state, and capture evidence) |

Photos: `06-images/photos.json` enters the review per entry — every current `entries[]` item gets exactly one verdict in the review's `photos` array, `{ entry_index, url_path, asset_href, rule_version, result, shows }` where `entry_index` is the entry's index, `url_path` its sitemap url, `asset_href` the emitted asset the page references, `rule_version` the relevance rule version `1.4.0`, `result` `pass` or `fail`, `shows` a one-line account of what the image bytes present naming the limb count and each visible hand's and foot's side and digit count, and on a `fail` verdict `failure` naming the failed clause of the rule against what the bytes show. The judged inputs are the built page at the entry's `url_path` (`<site_root>/07-build/dist/<url_path>/index.html`, `404.html` for `/404`) and the dist asset that page references whose bytes match `06-images/pages/<slug>/<file>` — the href form is `/assets/<slug>.<sha256-of-source[0:16]>.<ext>`. Read the unit's `carry_path` first: its `carried` verdicts were judged on unchanged inputs and stand, so write no verdict for a carried entry (the writer adds them), and judge every entry listed in `judge`. A `fail` verdict carries its `failure` and emits no finding; a `photo` finding is only for a photo visibly broken on the rendered page, and that page's P1 entry fails. P1 is judged for every captured page whatever the carry file says. Judge the bytes against this rule, version `1.4.0`: A photo on a treatment or service page shows that treatment, its equipment, setting or result, and a generic wellness association fails; a setting or location photo passes only inside an identified setting or location section. A home page shows a credible spa or business setting and never presents stock as the actual clinic or staff. A location or landmark page shows the named place, its identity supported by what is visible plus page and provenance context. A different treatment, or an implied medical result the page does not claim, fails. Visible anatomy (hands, feet, digits, limbs, faces) and visible objects (stairs, furniture, equipment) are physically possible, and every object is shown as it really works: a malformed, missing, extra or merged body part, an object that could not exist, or a real object in a state, orientation, fit or use it cannot have in the scene shown, fails, while a real, physically possible condition within the site's subject, such as a bunion, wound, deformity or amputation, is not a defect. A visible hand or foot on the wrong side of the body fails. Before a pass, look at the whole image to count each person's limbs and find each hand's and foot's side from the limb it joins, then view each visible hand, foot and face in a crop of the image at its own pixels or larger and count the digits of each hand and foot there. Judge from the image bytes: alt text, file names and generation prompts are never evidence of content.

The crop the rule requires is mechanical and cheap: for every photo entry you judge, view the photo file once whole, count each person's limbs and find each hand's and foot's side from the limb it joins on the whole image, then for each visible hand, foot or face write a cropped region at native pixel scale with sharp — `bun -e 'import sharp from "sharp"; await sharp("<path>").extract({ left: <x>, top: <y>, width: <w>, height: <h> }).toFile("<repo root>/.temp/photo-crops/<site_id>/entry-<index>.png")'` using either the dist asset or the byte-identical `06-images/pages` source file — read the crop at its own pixels or larger, count the digits of each hand and foot there, then delete it after the verdict so nothing stale survives the round.

`result` is `fail` when any P1 entry fails or any `photos[]` verdict fails. Write the review through the records module (the writer validates the schema and writes atomically). Write the review JSON to a scratch file under the capture directory (for example `08-review/capture/.site-review.pending.json`), then:

```bash
bun -e 'import { readFileSync } from "node:fs"; import { writeSiteReview } from "./.claude/skills/_shared/libraries/satellite-review-records.ts"; const [root, file] = process.argv.slice(-2); await writeSiteReview(root, JSON.parse(readFileSync(file, "utf8")))' <site_root> <scratch-file>
```

A non-zero exit means the writer refused the review (a schema violation, or a `photo` finding on a page whose P1 entries all pass): fix the record as the message says and retry; never hand-edit `site-review.json` directly. A missing or invalid carry file is not the reviewer's to fix: report `HALT` with the writer's message. Delete the scratch file afterward. The review object is:

```json
{
  "_schema_version": "1.0.0",
  "site_id": "<unit_id>",
  "build_record_hash": "...",
  "dist_tree_hash": "...",
  "capture_manifest_hash": "...",
  "review_session_id": "<handoff.id>/<unit_id>",
  "p1": [{ "url_path": "/", "width": 360, "state": "default", "result": "pass|fail", "evidence": [] }],
  "result": "pass|fail",
  "findings": [],
  "photos": [{ "entry_index": 0, "url_path": "/laser", "asset_href": "/assets/laser.a1b2c3d4e5f60718.webp", "rule_version": "1.4.0", "result": "pass", "shows": "2 arms visible; a gloved right hand with 5 fingers holding a handheld laser, no feet visible" }, { "entry_index": 1, "url_path": "/facial", "asset_href": "/assets/facial.0f1e2d3c4b5a6978.webp", "rule_version": "1.4.0", "result": "fail", "shows": "a runner on a beach", "failure": "a treatment page photo shows a generic wellness association, not the facial" }]
}
```

Every `fail` entry carries one or more `evidence` items: `{ "capture_path": "<repo-rooted png or measured json>", "selector": "<css selector or null>", "note": "<what the capture shows>" }`. `review_session_id` is the running handoff `id` joined to the `unit_id`. A review unit (one carrying `review_only: true` or a `path` that already holds a review) runs the identical judgment and overwrites the file; only the photo verdicts its carry file lists are kept, and the writer stamps each judged verdict's `input_key`.
