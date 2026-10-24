---
name: phases/rendered-satellite-review
parent_skill: test-audit-design-impeccable
version: "1.0.0"
description: |
  Rendered review of one satellite site when it arrives as a batch unit.
  Judges P1 functional per captured page (rendered-variant-review fields plus
  impeccable rules with binds_to_pass == 1) and P2 distinctness per like page
  kind per region against the site's peers, then writes site-review.json
  through the satellite-review-records module.
inputs:
  required:
    - key: spec_path
      type: path
      description: "The site's capture manifest at <site_root>/08-review/capture/manifest.json."
  optional:
    - key: path
      type: path
      description: "Review units only: the previous site-review.json, read for context and overwritten."
outputs:
  - key: site_review
    type: path
    description: "<site_root>/08-review/site-review.json written through satellite-review-records."
---

# Subroutine: phases/rendered-satellite-review

## Purpose

Judge one rendered satellite site from its captured pages. The unit's `spec_path` is the capture manifest the prep route wrote; its `path` is the review file this subroutine writes. P1 measures whether each captured page functions; P2 measures whether this site is distinct from its peers. The review never edits an assignment, a page, or a dist.

## Inputs Resolved From the Unit

| Input | Resolution |
|---|---|
| `site_root` | `spec_path` with the `08-review/capture/manifest.json` tail removed. |
| `network_id` | The directory two levels above `site_root`. |
| peer manifests | Every sibling `*/08-review/capture/manifest.json` under the network root except this site's. Peers are read-only comparison inputs. |

## Process

### Step 1: Load the manifest plus bindings

Read the unit's capture manifest. Derive:

- `capture_manifest_hash` = sha256 of the manifest file bytes.
- `build_record_hash` = sha256 of `<site_root>/07-build/build-record.json` bytes.
- `dist_tree_hash` = treeHash of `<site_root>/07-build/dist`.

Compute all three with one Bash call:

```bash
bun -e 'import { createHash } from "node:crypto"; import { readFileSync } from "node:fs"; import { treeHash } from "./.claude/skills/_shared/libraries/tree-hash.ts"; const r = process.argv.at(-1); console.log(JSON.stringify({ capture: createHash("sha256").update(readFileSync(r + "/08-review/capture/manifest.json")).digest("hex"), build: createHash("sha256").update(readFileSync(r + "/07-build/build-record.json")).digest("hex"), dist: await treeHash(r + "/07-build/dist", []) }))' <site_root>
```

Read every peer manifest and compute each peer's `capture_manifest_hash` the same way (manifest bytes only; a peer's dist is never hashed or judged).

### Step 2: Judge P1 (functional, per captured page)

Each manifest `pages[]` entry holds one `captures[]` entry per width (`width` one of 360, 390, 1024, 1440) and state (`state` one of `default`, `menu-open`, `scrolled`, `anchor`, `header`) naming a PNG and a measured JSON under the manifest's directory. Every capture gets its own P1 entry. For every `default` capture, read the measured JSON and look at the PNG. P1 fails that page at that width on any of:

- `overflow_x_px` greater than 0 (unreadable layout).
- `console_errors` non-empty, or `failed_requests` non-empty (assets not loaded).
- `fonts_rendered` entries stuck non-loaded.
- `contrast_pairs` entries whose `ratio` fails readable contrast for the text they carry.
- Text over photos: text sitting over a `hero-background` photo passes the contrast check when the PNG shows an opaque surface fully covering the text and the emitted markup carries the stamped `surface_foreground` pair for that surface (the opaque `bg-surface-card` wrapper plus that surface's foreground roles as stamped in tokens `semantic.colors.<scheme>.surface_foreground`). Hero-background text also passes on the renderer's `.hero-scrim` with its black `rgba(0,0,0,.65)` backing and white foreground, and this scrim pass alone additionally requires the PNG to show all text clearly readable. Any other translucent scrim or non-pair surface fails the page at that width. Text sitting over a `section-background` photo passes only under the opaque `bg-surface-card` pair under the first clause's conditions.
- `focus_order` empty or not reaching the page's controls (keyboard/touch broken).
- `js_off_visibility.text_chars_delta` showing content lost with JS off.
- `reduced_motion_visibility.newly_hidden` showing content hidden under reduced motion.
- `root_absolute_refs` is ignored: satellites serve at their own domain root (the build record `site_url`), where root-absolute refs are the correct form. The Lens-prefix rule from rendered-variant-review does not apply here.
- Rules from the already-loaded impeccable-design-contract INDEX where `binds_to_pass == 1`, applied to the rendered page: an unwaived `hard-fail` match fails the page; `density-capped` and `advisory` findings are reported in the note only, never a fail.

State captures carry their own measured fields and fail their P1 entry on:

- `menu-open` (home at 390x844, measured `menu_open`): `open` false, `controls` 0, or `last_link_visible` false; `closes.tap.closed` false or `closes.tap.focus_on_toggle` false (the open menu's own toggle did not close it or dropped focus); or `js_off.opens` false or `js_off.closes` false (the same toggle could not open and close the menu with JavaScript off). The open menu must present its controls, the last link must stay reachable, and its own toggle must close it.
- `scrolled` (the longest page at 1440, measured `scrolled`): `pinned_visible` false on a pinned/pinned-bar site (static sites have no pinned surface, so they expect `pinned_visible` false).
- `anchor` (the anchor arrival at 1440, measured `anchor`): `target_visible` false or `covered_by_pinned` true.
- `header` (home at 360 and 390 measured `header_fit` in the phone shape, and at 1024 and 1440 in the desktop shape): at 360/390 `brand_clipped` true (the brand text clips against `clip_ancestors`), `overflow_x_px` over 0, or `toggle_visible` false (the menu toggle off screen or painted over); at 1024/1440 `rows` over 1 or `overflow_px` over 0.

A missing required measured field fails that entry with the field named — the verify gate halts on unjudged measured failures and on missing fields, so reviewer and checker run one rule.

Cover rules apply with the menu closed: no anchor target or focused control may intersect a pinned header. An open menu may cover page content; that overlap never fails a state entry.

The 404 capture (`page_kind: not_found`) is judged for P1 like every other page; it never enters P2.

### Step 3: Judge P2 (distinctness across peers)

For every `page_kind` this site's manifest shares with at least one peer manifest (excluding `not_found`), compare the captured page at 1440 (PNG plus measured JSON, and the 360 PNG when layout shape is unclear) against every peer's capture of that kind, separately for the `chrome` region (header, nav, footer) and the `main` region (everything else). Fail the kind-region pair only when the overlap is concrete enough to name.

For `main` the concrete overlap is the slot pair: a site pair fails only when it shares both hero and columns with the same peer, visible in the captures as the same hero composition and the same main column structure on the compared kind. The item's `pinned_modules` field — the site's pinned `renderer_version` plus its `header_nav`, `hero`, `columns`, and `footer` id lists — names the site's own compositions for the region and is the only source for the ids the reviewer names and proposes. A pair sharing exactly one of hero and columns passes `main`, and section order or styling overlap on its own never fails `main`. The in-branch assignment spread already prevents in-branch both-shared pairs; a `main` fail means the spread's guarantee broke or a hand-written assignment bypassed it.

For `chrome` the concrete overlap is the slot pair: a site pair fails only when it shares both header_nav and footer modules with the same peer, visible in the captures as the same header/nav composition (including the menu-open presentation) and the same footer layout on the compared kind. `pinned_modules` names the site's own header_nav and footer ids the same way and stays the only source for proposals. A pair sharing exactly one of header_nav and footer passes `chrome`, and styling or copy overlap on its own never fails `chrome`. The in-branch assignment spread already prevents in-branch both-shared pairs; a `chrome` fail means the spread's guarantee broke or a hand-written assignment bypassed it.

A pair may also fail on the look-alike ground: when the compared rendered pages look like the same site, the pair fails that kind-region even when the recorded profile and module ids differ — matching ids are not required when the renders themselves match. The reviewer names the peer, the page kind, the region, and both capture paths. The finding binds as `assignment` with `slots: {}` (no module proposal — the spreader picks the replacement) and `profile: { peer, page_kind, region, capture_path, peer_capture_path }`. `design_profile` in the measured JSON is compare context the judge may read while judging likeness; it is never a fail ground.

A fail without named capture evidence is never emitted: no named evidence means no P2 fail.

Photos: `06-images/photos.json` still enters the review so placed entries can be judged. Placement guidance is to choose each placement by page fit and vary placements across sites where the pages allow, with no required mix or rule to cover every placement type. A photo failure is per entry, judged during P1 on the entry's page PNG: emit a `photo` finding and fail that P1 entry only on a concrete defect visible in one placed entry, such as an `alt` derived from the filename, a photo marked decorative that clearly carries content, or a photo visibly broken on the rendered page. Two sites choosing the same placement-type set, mix or count is never a failure: no P2 pair fails and no `photo` finding names placement-type sameness.

Menu state: home also carries a `menu-open` capture at 390 on every site. For the `chrome` region of the shared home kind, compare the open-menu presentations across peers the same way as the closed chrome; when the menu-open capture grounds the fail, cite its PNG (for example `home-390-menu-open.png`) in `evidence`.

Every P2 result lists every compared peer in `compared_with` with that peer's current `capture_manifest_hash`; pairs the review omits from `compared_with` fail the gate's coverage check.

### Step 4: Findings and write

Findings map:

| verdict | finding kind | fields |
|---|---|---|
| P2 fail | `assignment` | `slots`: the proposed module ids for the divergent slots on this site, each taken from the item's `pinned_modules` list; `failure` names the peer, kind, region, and evidence |
| P2 fail where the pages look like the same site though recorded profile and module ids differ | `assignment` | `slots`: `{}` (no module proposal — the spreader picks the replacement); `profile`: `{ peer, page_kind, region, capture_path, peer_capture_path }`; `failure` names the peer, kind, region, and both capture paths |
| P2 chrome-region fail where the evidence is a near-repeated `04-content/chrome.json` string | `chrome` | `field`: the field in `04-content/chrome.json` (`nav_labels:<route>`, `menu_label`, `not_found.heading`, `not_found.body`, `not_found.return_link`, `footer_line`, `strapline`); `failure` names the peer, kind, region, and evidence |
| P1 fail caused by one variant module | `module_defect` | `slot`, `module`, `url_path`, `failure` |
| P1 fail: concrete defect in one photo entry | `photo` | `photos_path` (repo-rooted `06-images/photos.json`), `entry_index` (index into `entries[]` of the defective entry), `failure` (names the capture or photos.json evidence) |
| any other P1 fail | `page_content` | `url_path`, `failure` |

When no entry on the item's `pinned_modules` list resolves the defect, the reviewer proposes the module it would need: the verify gate halts `REVIEW_MODULE_NOT_PINNED` on an off-list proposal and routes the site to `renderer_upgrade`.

`result` is `fail` when any P1 or P2 entry fails. Write the review through the records module (the writer validates the schema and writes atomically). Write the review JSON to a scratch file under the capture directory (for example `08-review/capture/.site-review.pending.json`), then:

```bash
bun -e 'import { readFileSync } from "node:fs"; import { writeSiteReview } from "./.claude/skills/_shared/libraries/satellite-review-records.ts"; const [root, file] = process.argv.slice(-2); await writeSiteReview(root, JSON.parse(readFileSync(file, "utf8")))' <site_root> <scratch-file>
```

A non-zero exit means the review violated the record schema: fix the record and retry; never hand-edit `site-review.json` directly. Delete the scratch file afterward. The review object is:

```json
{
  "_schema_version": "1.0.0",
  "site_id": "<unit_id>",
  "build_record_hash": "...",
  "dist_tree_hash": "...",
  "capture_manifest_hash": "...",
  "review_session_id": "<handoff.id>/<unit_id>",
  "p1": [{ "url_path": "/", "width": 360, "state": "default", "result": "pass|fail", "evidence": [] }],
  "p2": [{ "page_kind": "<kind>", "region": "chrome|main", "result": "pass|fail", "compared_with": [{ "site_id": "<peer>", "capture_manifest_hash": "..." }], "evidence": [] }],
  "result": "pass|fail",
  "findings": []
}
```

Every `fail` entry carries one or more `evidence` items: `{ "capture_path": "<repo-rooted png or measured json>", "selector": "<css selector or null>", "note": "<what the capture shows>" }`. `review_session_id` is the running handoff `id` joined to the `unit_id`. A review unit (one carrying `review_only: true` or a `path` that already holds a review) runs the identical judgment and overwrites the file; the old verdict is never reused.
