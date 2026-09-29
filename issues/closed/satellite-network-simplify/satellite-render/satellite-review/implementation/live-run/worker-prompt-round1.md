## Handoff

{
  "$schema": "handoff-v1",
  "id": "rendered-review-r1-b1",
  "mode": "blueprint",
  "skill": "test-rendered-satellite-batch",
  "objective": "# Rendered review: live-review-2026-09\n\nJudge each assigned site against the injected rendered-satellite-review subroutine:\nP1 functional verdicts per captured page and P2 distinctness per shared page kind\nagainst the peer sites, then write site-review.json through the records module.\n\nSites under review (4): site-5, site-6, site-7, site-8\n",
  "blueprint": "satellite-network-v2",
  "phase": "network-rendered-review",
  "inputs": {
    "batch_id": 1,
    "manifest_path": "/seo/satellite-network/live-review-2026-09/08-review/review-manifest.yaml",
    "batch_assignments_path": "/seo/satellite-network/live-review-2026-09/08-review/_batch-assignments.yaml",
    "output_path": "/seo/satellite-network/live-review-2026-09/"
  },
  "verified_inputs": [
    "manifest_path",
    "batch_assignments_path",
    "output_path"
  ],
  "outputs": {
    "deliverable_dir": "/seo/satellite-network/live-review-2026-09/",
    "log_path": "/.spec/testing/logs/test-rendered-satellite-batch/2026-09-27-rendered-review-r1-b1.md"
  },
  "work": {
    "batchId": "b1",
    "parallel_max": 5,
    "items": [
      {
        "unit_id": "site-5",
        "unit_type": "site",
        "path": "/seo/satellite-network/live-review-2026-09/site-5/08-review/site-review.json",
        "spec_path": "seo/satellite-network/live-review-2026-09/site-5/08-review/capture/manifest.json",
        "output_path": "/seo/satellite-network/live-review-2026-09/site-5/08-review/site-review.json"
      },
      {
        "unit_id": "site-6",
        "unit_type": "site",
        "path": "/seo/satellite-network/live-review-2026-09/site-6/08-review/site-review.json",
        "spec_path": "seo/satellite-network/live-review-2026-09/site-6/08-review/capture/manifest.json",
        "output_path": "/seo/satellite-network/live-review-2026-09/site-6/08-review/site-review.json"
      },
      {
        "unit_id": "site-7",
        "unit_type": "site",
        "path": "/seo/satellite-network/live-review-2026-09/site-7/08-review/site-review.json",
        "spec_path": "seo/satellite-network/live-review-2026-09/site-7/08-review/capture/manifest.json",
        "output_path": "/seo/satellite-network/live-review-2026-09/site-7/08-review/site-review.json"
      },
      {
        "unit_id": "site-8",
        "unit_type": "site",
        "path": "/seo/satellite-network/live-review-2026-09/site-8/08-review/site-review.json",
        "spec_path": "seo/satellite-network/live-review-2026-09/site-8/08-review/capture/manifest.json",
        "output_path": "/seo/satellite-network/live-review-2026-09/site-8/08-review/site-review.json"
      }
    ]
  }
}

---

## Principles

# Testing Domain Principles

These principles guide all testing skills (code review, quality assurance).

## Bugs Are Cheaper Early
A bug found during review costs 10x less than one found in production. Testing exists to catch problems when they're cheap. Time spent reviewing is investment, not overhead.

## Specificity Over Vagueness
"This could be improved" is useless feedback. "Line 47 has an off-by-one error because the loop should use < instead of <=" is actionable. Every finding must be specific and verifiable.

## Severity Drives Priority
Not all issues are equal. Security vulnerabilities trump style inconsistencies. Categorize findings so developers fix what matters first. Unranked feedback becomes ignored feedback.

## Reproduce Before Report
Never report an issue you can't demonstrate. If you can't show it failing, it might not be a bug. Evidence-based findings build trust; speculation erodes it.

## Standards Serve Humans
Coding standards exist to reduce cognitive load for future readers. When enforcing standards, remember the WHY. Consistent code is readable code; readable code is maintainable code.

---

## Deliverable QA Principles

These additional principles apply specifically to deliverable quality assurance.

### Validate Against Specification
The skill definition is the source of truth. Compare deliverables against the skill's Output section, Validation Checklist, and Quality Criteria. Don't invent requirements.

### Check Dependencies First
Before judging a deliverable's quality, verify its input dependencies exist and are valid. A bad output may be caused by missing inputs, not poor execution.

### Category Context Matters
Always read the relevant principles file (e.g., _principles/principles-arch.md) before validating. Domain expertise informs what "good" looks like. Architecture principles differ from writing principles.

### Report, Don't Fix
QA skills identify and classify issues; they don't auto-fix them. Provide actionable remediation but leave the fix decision to the skill owner or orchestrator.

---

## Quick reference

# Quickref: test-audit-design-impeccable

## Always Load

- `.claude/skills/_shared/libraries/impeccable-design-contract/INDEX.md`

## Runtime Contract

- Input source is `phase_handoff_path`; resolve artifact paths from that handoff.
- Output root is `outputs.deliverable_dir`; mint the run directory as `<deliverable_dir>/<phase>-<YYYY-MM-DD>-<attempt>/` before writing audit artifacts.
- Pass 1 is deterministic.
- Halt codes use `anti-ai-design-smell`, not the shared library name.

## Artifacts

- `impeccable-audit.json`
- `impeccable-audit.md`

## Browser Policy

Use `connectors/browser-automation` for captures. Reference `browser_packs:` only when an existing registered pack already matches the exact capture recipe.

---

## Library: ../_shared/libraries/impeccable-design-contract/INDEX.md

# Impeccable Design Contract Index

## Source And License

This contract adapts the deterministic anti-pattern vocabulary from `pbakaus/impeccable` at commit `aee6ce9352b842217b3f57c78296a7a4fa35a7f3` under Apache-2.0. The upstream license blob is `bb3f6d23b1f8025514a62a12b51b47d73e3c9aa9`, and `upstream-provenance.json` records the vendored file inventory. Tamdoma stores provenance on every active rule so framework-authored extensions cannot be mistaken for vendored Impeccable rules.

## Rules

| rule_id | category | severity | pass | upstream_band | file |
|---|---|---|---|---|---|
| side-tab | slop-border | advisory | 1 | P0 | rules/side-tab.md |
| gradient-text | slop-color | advisory | 1 | P0 | rules/gradient-text.md |
| ai-color-palette | slop-color | advisory | 1 | P1 | rules/ai-color-palette.md |
| overused-font | slop-typography | advisory | 1 | P1 | rules/overused-font.md |
| gray-on-color | quality-color | advisory | 1 | P1 | rules/gray-on-color.md |
| nested-cards | slop-layout | density-capped | 1 | P1 | rules/nested-cards.md |
| monotonous-spacing | slop-layout | density-capped | 1 | P2 | rules/monotonous-spacing.md |
| icon-tile-stack | slop-component | density-capped | 1 | P2 | rules/icon-tile-stack.md |

```yaml
resolver: impeccable_design_contract
source:
  upstream_repository: https://github.com/pbakaus/impeccable
  upstream_commit: aee6ce9352b842217b3f57c78296a7a4fa35a7f3
  upstream_license: Apache-2.0
  license_sha: bb3f6d23b1f8025514a62a12b51b47d73e3c9aa9
  retrieved_at: 2026-08-08
  local_contract: .claude/skills/_shared/libraries/impeccable-design-contract/
rules:
  - rule_id: side-tab
    category: slop-border
    severity: advisory
    upstream_band: P0
    provenance: pbakaus/impeccable
    binds_to_pass: 1
    file: rules/side-tab.md
    threshold:
      state: not_applicable
    failure_output:
      blocks_phase: false
  - rule_id: gradient-text
    category: slop-color
    severity: advisory
    upstream_band: P0
    provenance: pbakaus/impeccable
    binds_to_pass: 1
    file: rules/gradient-text.md
    threshold:
      state: not_applicable
    failure_output:
      blocks_phase: false
  - rule_id: ai-color-palette
    category: slop-color
    severity: advisory
    upstream_band: P1
    provenance: pbakaus/impeccable
    binds_to_pass: 1
    file: rules/ai-color-palette.md
    threshold:
      state: not_applicable
    failure_output:
      blocks_phase: false
  - rule_id: overused-font
    category: slop-typography
    severity: advisory
    upstream_band: P1
    provenance: pbakaus/impeccable
    binds_to_pass: 1
    file: rules/overused-font.md
    threshold:
      state: not_applicable
    failure_output:
      blocks_phase: false
  - rule_id: gray-on-color
    category: quality-color
    severity: advisory
    upstream_band: P1
    provenance: pbakaus/impeccable
    binds_to_pass: 1
    file: rules/gray-on-color.md
    threshold:
      state: not_applicable
    failure_output:
      blocks_phase: false
  - rule_id: nested-cards
    category: slop-layout
    severity: density-capped
    upstream_band: P1
    provenance: pbakaus/impeccable
    binds_to_pass: 1
    file: rules/nested-cards.md
    threshold:
      state: requires-calibration
    failure_output:
      blocks_phase: false
      calibration_finding: true
  - rule_id: monotonous-spacing
    category: slop-layout
    severity: density-capped
    upstream_band: P2
    provenance: pbakaus/impeccable
    binds_to_pass: 1
    file: rules/monotonous-spacing.md
    threshold:
      state: requires-calibration
    failure_output:
      blocks_phase: false
      calibration_finding: true
  - rule_id: icon-tile-stack
    category: slop-component
    severity: density-capped
    upstream_band: P2
    provenance: pbakaus/impeccable
    binds_to_pass: 1
    file: rules/icon-tile-stack.md
    threshold:
      state: requires-calibration
    failure_output:
      blocks_phase: false
      calibration_finding: true
```

## Severity Contract

`hard-fail` rules block pass 1 on any unwaived match. They use `threshold.state: not_applicable` and require no calibration values.

`advisory` rules are loaded and reported in pass 1 and never block. They are named-avoid hints with `failure_output.blocks_phase: false`.

`density-capped` rules emit calibration findings while `threshold.state: requires-calibration`. They do not block phase advancement until a later calibration issue replaces `requires-calibration` with a calibrated threshold state.

## Pass Contract

The contract runs a single deterministic pass: source-artifact checks against rules where `binds_to_pass == 1`.

## Cumulative-Signals Caveat

The density-capped rules are not proof of AI generation by themselves. They are calibration signals. The validator must surface them, but `requires-calibration` findings stay non-blocking until framework-owned evidence establishes thresholds.

---

## Subroutine: phases/rendered-satellite-review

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

Each manifest `pages[]` entry holds one `captures[]` entry per width (360 and 1440) naming a PNG and a measured JSON under the manifest's directory. For every page at every width, read the measured JSON and look at the PNG. P1 fails that page at that width on any of:

- `overflow_x_px` greater than 0 (unreadable layout).
- `console_errors` non-empty, or `failed_requests` non-empty (assets not loaded).
- `fonts_rendered` entries stuck non-loaded.
- `contrast_pairs` entries whose `ratio` fails readable contrast for the text they carry.
- `focus_order` empty or not reaching the page's controls (keyboard/touch broken).
- `js_off_visibility.text_chars_delta` showing content lost with JS off.
- `reduced_motion_visibility.newly_hidden` showing content hidden under reduced motion.
- `root_absolute_refs` non-empty (paths that break under a mount prefix).
- Rules from the already-loaded impeccable-design-contract INDEX where `binds_to_pass == 1`, applied to the rendered page: an unwaived `hard-fail` match fails the page; `density-capped` and `advisory` findings are reported in the note only, never a fail.

The 404 capture (`page_kind: not_found`) is judged for P1 like every other page; it never enters P2.

### Step 3: Judge P2 (distinctness across peers)

For every `page_kind` this site's manifest shares with at least one peer manifest (excluding `not_found`), compare the captured page at 1440 (PNG plus measured JSON, and the 360 PNG when layout shape is unclear) against every peer's capture of that kind, separately for the `chrome` region (header, nav, footer) and the `main` region (everything else). Fail the kind-region pair only when the overlap is concrete enough to name: identical section order, identical header/nav/footer layout and styling, identical grid or column structure in main, or near-identical visual composition. A fail without named capture evidence is never emitted: no named evidence means no P2 fail.

Every P2 result lists every compared peer in `compared_with` with that peer's current `capture_manifest_hash`; pairs the review omits from `compared_with` fail the gate's coverage check.

### Step 4: Findings and write

Findings map:

| verdict | finding kind | fields |
|---|---|---|
| P2 fail | `assignment` | `slots`: the proposed module ids for the divergent slots on this site; `failure` names the peer, kind, region, and evidence |
| P1 fail caused by one variant module | `module_defect` | `slot`, `module`, `url_path`, `failure` |
| any other P1 fail | `page_content` | `url_path`, `failure` |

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
  "p1": [{ "url_path": "/", "width": 360, "result": "pass|fail", "evidence": [] }],
  "p2": [{ "page_kind": "<kind>", "region": "chrome|main", "result": "pass|fail", "compared_with": [{ "site_id": "<peer>", "capture_manifest_hash": "..." }], "evidence": [] }],
  "result": "pass|fail",
  "findings": []
}
```

Every `fail` entry carries one or more `evidence` items: `{ "capture_path": "<repo-rooted png or measured json>", "selector": "<css selector or null>", "note": "<what the capture shows>" }`. `review_session_id` is the running handoff `id` joined to the `unit_id`. A review unit (one carrying `review_only: true` or a `path` that already holds a review) runs the identical judgment and overwrites the file; the old verdict is never reused.
