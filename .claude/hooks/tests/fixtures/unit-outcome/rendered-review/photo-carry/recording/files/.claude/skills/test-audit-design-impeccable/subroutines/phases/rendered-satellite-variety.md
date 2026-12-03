---
name: phases/rendered-satellite-variety
parent_skill: test-audit-design-impeccable
version: "1.1.0"
description: |
  Kind/state variety judgment for one satellite network when it arrives as a
  batch unit. Judges the pair positions assigned for this round and makes a
  fresh home-photo call for the network, then writes variety-findings.json
  through the satellite-review-records module.
inputs:
  required:
    - key: spec_path
      type: path
      description: "The network's variety spec at <network_root>/08-review/variety-spec.json."
  optional:
    - key: carry_path
      type: path
      description: "<network_root>/08-review/variety-carry.json, the carried pair verdicts and the lattice positions to judge; absent only on networks mid-round when the carry mechanism landed, where every position is judged."
outputs:
  - key: variety_findings
    type: path
    description: "<network_root>/08-review/variety-findings.json written through satellite-review-records."
---

# Subroutine: phases/rendered-satellite-variety

## Purpose

Compare the rendered pages of every site in one satellite network. The unit's `spec_path` is the variety spec the prep route wrote; the unit writes one `variety-findings.json` for the whole network. The unit names kind/state pairs and makes one network call on whether the sites' home photos converge on one subject: it emits no repair requests and no per-site verdicts — verify writes design-review requests for same-design pairs with an in-scope member holding the allowance; pairs with no holding member or wholly outside the walk's scope stay in `variety-findings.json` and appear in the pre-gate STATUS. A converged home-photo group routes to photo repair. A pair that looks like the same site fails on the renders alone; no recorded ids decide likeness. The review never edits an assignment, a page, or a dist.

## Inputs Resolved From the Unit

| Input | Resolution |
|---|---|
| `network_root` | `spec_path` with the `08-review/variety-spec.json` tail removed. |
| `sites` | The spec's `sites` list: one entry per compared site, `{ site_id, capture_manifest_path, page_kinds }` — the manifest path is network-relative, `<site>/08-review/capture/manifest.json`, and `page_kinds` lists the site's sitemap kinds minus `not_found`. |

## Process

### Step 1: Load the spec, the carry file plus manifests

Read the unit's `variety-spec.json`. Read the unit's `carry_path` when it is present: its `judge` list is the lattice positions you judge — carried verdicts (`carried`) were judged on unchanged design inputs and stand, so write no verdict for a position not listed in `judge` (the writer merges the carried verdicts itself), and never rewrite a carried verdict. When the unit carries no `carry_path` or the file is missing, every lattice position is yours to judge. Either way, `homepage_photos` is always yours: it is never carried.

For every `sites[]` entry, read the capture manifest its `capture_manifest_path` names and compute its `capture_manifest_hash` = sha256 of the manifest file bytes. Compute all hashes with one Bash call:

```bash
bun -e 'import { createHash } from "node:crypto"; import { readFileSync } from "node:fs"; import { basename, dirname } from "node:path"; const out = {}; for (const m of process.argv.slice(1)) out[basename(dirname(dirname(dirname(m))))] = createHash("sha256").update(readFileSync(m)).digest("hex"); console.log(JSON.stringify(out))' <each site's manifest path>
```

### Step 2: View the rendered pages

Each manifest's `pages[]` entries carry a `page_kind` and one `captures[]` entry per width (`width` one of 360, 390, 1024, 1440) and state, each naming a PNG under the manifest's directory. For each position assigned in Step 1, view the captures it needs for both sites:

- `default` state, one per shared page kind: the kind's captured page at 1440 carries the desktop composition and at 360 the phone shape (read the 390 PNG when the shape is unclear).
- `desktop-chrome` state: the home `header` captures at 1024 and 1440 — the desktop shell presentation. The measured `header_fit` records the rendered nav `form`, whether the bar `wrapped`, `broken_labels` and `overflow_px` counts, and the `links` count; compare what the PNGs show, not the numbers.
- `phone-menu-open` state: the home `menu-open` capture at 390 — the phone shell with the menu open.
- Brand artwork: view the logo in the page/header captures and read each site’s rendered favicon at `<site_root>/07-build/dist/favicon.png`. Derive `site_root` by removing `08-review/capture/manifest.json` from that site’s manifest path. The favicon is separate image evidence because page screenshots do not show the browser tab. Its bytes are covered by the manifest’s `dist_tree_hash`.

The `not_found` page and the `scrolled` and `anchor` state captures are not variety evidence.

### Step 3: Judge every listed pair per kind/state

For every lattice position the carry file's `judge` list names (every unordered pair of `sites` when there is no carry file), emit one pair entry per judged kind/state:

- One `state: 'default'` entry per listed page kind, naming it in `page_kind`: decide whether the two rendered pages of that kind read as the same design.
- One `state: 'desktop-chrome'` entry (no `page_kind`): compare the desktop shells, visible logos and rendered favicons. Name each site's rendered desktop nav treatment (inline bar, side rail, collapsed toggle, or a grouped menu such as a dropdown, mega panel or rail flyout) in the `composition` reason. Set `same_design` to true when the shells, logos or favicons read alike, even when the page layouts differ. Name the matching or differing artwork in the `imagery` reason.
- One `state: 'phone-menu-open'` entry (no `page_kind`): decide whether the two open phone menus read as the same design.

You judge only the listed positions; a position whose verdict is already judged and carried is skipped.

Record `same_design` plus a non-empty reason for each aspect:

- `composition`: the section stack and layout structure of the page.
- `type`: the type pairing and text treatment.
- `colour`: the palette and how colour is distributed.
- `imagery`: how photos are framed and placed (crop, shape, size, position) plus the site's own artwork (logo, mark). Photo subject, colour and tone are not part of it; subject keeps its Step 4 route.

A reason names what the captures show on both `same_design: true` and `same_design: false`. Same-look is decided on the renders: when the compared pages read as the same design, `same_design` is true regardless of what either site's records claim. When `sites` holds one member, `pairs` is `[]`.

### Step 4: Make the network home-photo call

View every site's home captures and list, per site, what each photo visible on the home page shows. A site whose home page shows no photo lists `[]`.

Then make one call for the whole set: `converged` when two or more sites' home pages show the same subject, `not_converged` otherwise. The reason names what the captures show. When the call is `converged`, name each group of two or more sites that share a subject, with that subject. Make the call even when fewer than two sites carry home photos. It is your judgment from the captures: no count, score or similarity threshold decides it.

### Step 5: Write the findings

Write the findings JSON to a scratch file under the network's review directory (for example `08-review/.variety-findings.pending.json`), then:

```bash
bun -e 'import { readFileSync } from "node:fs"; import { writeVarietyFindings } from "./.claude/skills/_shared/libraries/satellite-review-records.ts"; const [root, file] = process.argv.slice(-2); await writeVarietyFindings(root, JSON.parse(readFileSync(file, "utf8")))' <network_root> <scratch-file>
```

`writeVarietyFindings` runs `parseVarietyFindings` before replacing the recorded file. If the write rejects the findings, correct the scratch file and retry with the same command. Delete the scratch file after a successful write. This example assumes two sites whose only shared page kind is `home`.

```json
{
  "_schema_version": "1.2.0",
  "review_session_id": "<handoff.id>/<unit_id>",
  "sites": ["<a>", "<b>"],
  "capture_manifest_hashes": {
    "<a>": "<sha256 of site a's capture manifest>",
    "<b>": "<sha256 of site b's capture manifest>"
  },
  "pairs": [
    {
      "sites": ["<a>", "<b>"],
      "state": "default",
      "page_kind": "home",
      "same_design": true,
      "reasons": { "composition": "...", "type": "...", "colour": "...", "imagery": "..." }
    },
    {
      "sites": ["<a>", "<b>"],
      "state": "desktop-chrome",
      "same_design": false,
      "reasons": { "composition": "...", "type": "...", "colour": "...", "imagery": "..." }
    },
    {
      "sites": ["<a>", "<b>"],
      "state": "phone-menu-open",
      "same_design": false,
      "reasons": { "composition": "...", "type": "...", "colour": "...", "imagery": "..." }
    }
  ],
  "homepage_photos": {
    "sites": [
      { "site": "<a>", "photos": ["A consultation at a desk"] },
      { "site": "<b>", "photos": ["A consultation in a treatment room"] }
    ],
    "call": "converged",
    "reason": "Both home photos show a consultation.",
    "groups": [{ "sites": ["<a>", "<b>"], "subject": "Consultation" }]
  }
}
```

Rules the record must satisfy:

- `pairs` covers exactly the positions the carry file's `judge` list names — with no carry file, for every unordered pair of `sites`, every shared page kind at `state: 'default'` plus exactly one `desktop-chrome` and one `phone-menu-open` entry. Missing pairs, extra pairs, and duplicates all fail the gate's coverage check; the writer merges the carried verdicts into the full lattice and replaces any verdict written for a carried position.
- Write at most one verdict per position: the writer refuses duplicate verdicts for a judged position (the same pair in reverse order counts), so contradictory repeats never reach the record.
- The `capture_manifest_hashes` you write bind the judgments to the capture you read. The writer stamps the current manifest hashes over them only when they still match the live manifests; when a site's capture moved since you hashed it (a peer recaptured mid-round), the write refuses as stale — re-read the current capture manifests, re-judge what the new evidence changes and write again.
- `page_kind` is required when `state` is `default` and absent otherwise.
- Every pair carries `same_design` plus a non-empty reason for each of `composition`, `type`, `colour`, `imagery`.
- `capture_manifest_hashes` values are the lowercase sha256 hex of each listed site's capture manifest, keyed only by listed sites.
- When `sites` has one member, `pairs` is `[]`.
- `review_session_id` is the running handoff `id` joined to the `unit_id`.
- `homepage_photos.sites` holds one entry per listed site, and `photos` is `[]` when that home page shows no photo.
- `homepage_photos.call` is `converged` or `not_converged`, and `reason` is non-blank.
- A `converged` call carries at least one group. A `not_converged` call carries `groups: []`.
- Each group names two or more distinct listed sites and a non-blank `subject`.
- The parser refuses any other shape, and it refuses a `1.0.0` file.
