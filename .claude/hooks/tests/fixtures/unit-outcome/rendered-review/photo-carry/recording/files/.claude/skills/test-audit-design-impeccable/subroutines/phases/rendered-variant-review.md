---
name: phases/rendered-variant-review
parent_skill: test-audit-design-impeccable
version: "1.0.0"
description: |
  Rendered review of the homepage variant set when the resolved route is
  `rendered-variants`. Runs kit/scripts/review-variants.mjs for measured
  evidence, judges P1 functional and P2 distinctness, and writes repairs,
  revised briefs, and summary.json under [output_path]/_variant-review/.
inputs:
  required:
    - key: phase_handoff_path
      type: path
      description: "Current phase handoff JSON whose declared outputs identify the variants directory and the variant assignments plan."
  optional:
    - key: previous_phase_handoff_path
      type: path
      description: "Previous phase handoff JSON, required only when upstream comparison is needed."
outputs:
  - key: variant_review
    type: path
    description: "[output_path]/_variant-review/ evidence, findings.json, repairs.json, and summary.json"
  - key: execution_log
    type: path
    description: "Execution log written to handoff.outputs.log_path"
---

# Subroutine: phases/rendered-variant-review

## Purpose

Review the rendered homepage variants instead of source greps. The kit script measures each variant at 360px and 1440px in a real browser; this phase judges the measured evidence, compares the active set for distinctness, and writes the verdict artifacts. It blocks only on P1 functional failures and P2 convergence; taste rules are advisory.

## Startup Contract

1. Read the handoff JSON from `$ARGUMENTS`.
2. Validate `$schema: handoff-v1`.
3. Resolve `handoff.inputs.phase_handoff_path` and optional `handoff.inputs.previous_phase_handoff_path`.
4. Resolve `handoff.outputs.deliverable_dir`, `handoff.outputs.log_path`, and top-level `handoff.phase`.
5. HALT `MISSING_INPUT: <key>` when a required input is absent (a null/absent top-level `phase` halts `MISSING_INPUT: phase`).
6. Run `bun .claude/skills/test-audit-design-impeccable/scripts/allocate-run-dir.ts <deliverable_dir> <phase>` to mint the run directory before writing audit artifacts.

## Inputs Resolved From the Phase Handoff

| Input | Resolution |
|---|---|
| `variants_dir` | The mockups phase's declared variants output directory holding `variant-*.html` and `assets/`. |
| `assignments_path` | `_variant-assignments.yaml` in the unit-specs directory declared by the mockups phase handoff. |
| `output_path` | `variants_dir`; review artifacts write to `[output_path]/_variant-review/`. |
| `briefs_dir` | The unit-specs directory holding `variant-NN-brief.md` beside `_variant-assignments.yaml`. |

HALT `MISSING_INPUT: variants_dir` or `MISSING_INPUT: assignments_path` when the phase handoff does not identify them.

## Process

### Step 1: Measure

Run:

```bash
bun .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs --variants-dir <variants_dir> --plan <assignments_path> --out [output_path]/_variant-review/
```

The script reviews the active set — the declared plan's variants, or only the recorded selection when workspace state holds one (`--state`, default `.spec/orchestrator/state.md`). It writes `variant-NN.json` plus `variant-NN-360.png` and `variant-NN-1440.png` per measured artifact, and a `missing_output: true` JSON for an artifact the set declares but the directory lacks. The JSON holds measured fields only; this phase owns every verdict.

When the script exits non-zero with `BROWSER_UNAVAILABLE`, end `HALT: VALIDATION_BLOCKED: anti-ai-design-smell: BROWSER_UNAVAILABLE` with no findings.json, no emit, and no repairs file written. Missing browser evidence is never a pass.

### Step 1.5: Probe

The measure step covers what the page does on its own; the probe covers what the page must do in response to the user. Before judging, author one probe map per artifact in the active set at `[output_path]/_variant-review/probe-map-variant-NN.json` (schema `motion-probe-map-v1`):

```json
{
  "schema": "motion-probe-map-v1",
  "artifact": { "path": "variant-NN-<slug>.html", "sha256": "<sha256 of the artifact file bytes>" },
  "items": [
    {
      "id": "short-id",
      "source": "section_id:<id> | <hard_requirement id> | <verbatim content quote>",
      "target": "<CSS selector of the element that must become visible>",
      "state": "initial | scrolled | controlled",
      "controls": [{ "selector": "<button/link selector>", "kind": "toggle | modal", "close": "<optional close selector>" }]
    },
    { "id": "short-id", "source": "...", "unmapped": true, "next_action": "what an operator must do" }
  ]
}
```

Inventory comes from the variant's own markup plus the plan's `section_ids`, `hard_requirements`, and content requirements: every element that is hidden until a scroll, click, or other interaction is a probe item. `initial` = visible on load; `scrolled` = visible only after scrolling; `controlled` = visible only after a mapped control runs (toggle for accordions/drawers/menus, modal for dialogs). If a required motion target cannot be expressed as a selector, map it as `unmapped: true` with a concrete `next_action`; unmapped items record `unknown` and never count as pass evidence.

Then rerun the Step 1 command — it reruns measure plus probe in one pass — and read `variant-NN-probe.json` beside `variant-NN.json`. A single-artifact review without a probe map leaves the motion requirement unevidenced: treat that like `PLAN_REQUIREMENTS_MISSING`, never a vacuous pass. The probe records statuses only (`visible | not_visible | control_no_effect | unknown`); judgment stays here. Probe coverage is declared reveals and mapped widgets only — undeclared motion the agent did not map is not probed.

### Step 1.6: Playback probe

The playback probe covers `<video>` behavior per the playback markup contract (data-video-role rules: background autoplays muted inline only when on screen and motion is allowed, a visitor pause persists across scroll, reduced motion never binds the source so no video request fires and the poster shows, autoplay denial keeps poster plus a play control; content never autoplays, plays with sound on user start, pauses through its native control with playback time stopped, seeks, and exposes caption cues). When rendered markup carries `data-video-role`, author one playback map per artifact in the active set at `[output_path]/_variant-review/playback-probe-map-variant-NN.json` (schema `playback-probe-map-v1`):

```json
{
  "schema": "playback-probe-map-v1",
  "artifact": { "path": "variant-NN-<slug>.html", "sha256": "<sha256 of the artifact file bytes>" },
  "items": [
    {
      "id": "short-id",
      "use_id": "<the element's data-use-id>",
      "role": "background | content",
      "selector": "<CSS selector of the <video> element>"
    },
    { "id": "short-id", "use_id": "...", "unmapped": true, "next_action": "what an operator must do" }
  ]
}
```

Inventory is every `<video data-use-id>` element in the artifact: one item each, `role` from its `data-video-role` (`uncertain` markup renders as `content`, so map it `content`), `use_id` from `data-use-id`, `selector` a stable selector for the element. A `<video data-use-id>` element with no map item leaves that use unevidenced: treat that like `PLAN_REQUIREMENTS_MISSING`, never a vacuous pass. If a video use cannot be expressed as a selector, map it `unmapped: true` with a concrete `next_action`; unmapped items record `unknown` and never count as pass evidence.

Then rerun the Step 1 command — it reruns measure plus both probes in one pass — and read `variant-NN-playback.json` beside `variant-NN.json`. The record holds `playback-probe-v1` items with status `measured` or `unknown` and per-check fields that are booleans or `unknown` (never fabricated pass). Items also carry `wait_ms` (the item's total bounded-wait time) and a `<field>_reason` sibling naming the measuring branch whenever a field records `unknown`. This is a separate map file and a separate record from the motion probe; do not mix them.

### Step 2: Judge P1 (functional, per variant)

Judge each variant from its `variant-NN.json` at both viewports. Inspect the screenshots and the variant HTML source when the measured fields are not enough for a judgment.

P1 fails a variant on any of:

- `missing_output: true` in the evidence JSON (the active set declares an artifact that was never written).

- `viewports.360.overflow_x_px` or `viewports.1440.overflow_x_px` greater than 0 (unreadable layout).
- `console_errors` non-empty.
- `failed_requests` non-empty (assets not loaded).
- `fonts_rendered` entries stuck non-loaded, or `disallowed_files` non-empty.
- `contrast_pairs` entries whose `ratio` fails readable contrast for the text they carry.
- `focus_order` empty or not reaching the CTAs (keyboard/touch broken).
- `js_off_visibility.text_chars_delta` showing content lost with JS off.
- `reduced_motion_visibility.newly_hidden` showing content hidden under reduced motion.
- `root_absolute_refs` non-empty (paths that break under the Lens prefix).
- `structure_signature.section_order` missing a `section_ids` entry the plan requires, or a `hard_requirements` entry visibly unmet in the rendered page.
- `motion_observed` empty when the variant's brief promises signature motion.
- A `probe`-recorded item that must be visible in its reachable state (`scrolled`, `controlled`, or `initial` as the map declares) but records `not_visible` — for example a scroll reveal that never appears or a drawer that stays hidden after its control runs.
- A probe item recording `control_no_effect` or `unknown`. These are judged, never silently passed; name them in the variant's findings items (an `unmapped` item with an actionable `next_action` is a coverage gap to record, not an automatic P1 fail; a `control_no_effect` on a required control is a P1 fail). An `unknown` with `status_reason: 'document_hidden'` (or a `loads` `unknown` with a `document_hidden` reason) means the probe's document stayed hidden while it measured — a harness coverage gap, never a P1, never a design repair, and never pass evidence. Name it in findings with a `next_action` to re-measure under a visible tab.
- A `playback_probe`-recorded item whose required role state is measured `false`: for `background` — `reduced_motion.video_requests > 0` or `reduced_motion.poster_visible` false, `autoplayed_on_screen` false when the contract requires autoplay on screen, `paused_persists` false, or `attrs` contradicting the contract markup (`muted`/`playsinline`/`loop`/`preload` absent); for `content` — `no_autoplay` false, `controls_present` false, `plays` false, `paused_after_start` false, `muted_false` false, `seeked` false, or `caption_cues.cue_count` 0 / `active_cue_seen` false when the staged group declares captions.
- A playback item recording `decode_failure: true` (broken media bytes) or `autoplay_denied: true` without the contract's fallback (poster plus controls). These are named distinctly — decode failure is a media fix, autoplay denial is a markup/policy judgment — never silently passed.
- A content item recording `paused_after_start: unknown` leaves pause unevidenced. Name the gap and resolve it before passing the required content pause state.
- A background item recording `paused_persists: unknown` leaves visitor-pause persistence unevidenced — the probe uses real browser input on the element's visible, enabled, uncovered `[data-video-toggle]` button and verifies pause before an actual scroll exit and re-entry. An unreachable control or ineffective click records false. Unknown means no resolvable toggle, no running video to pause, or no measurable scroll exit and re-entry. Name the gap and resolve it before passing the required background pause state.
- A playback item recording `status: unknown` (unmapped, or no video element matched the selector). Judged and named in findings like motion `unknown` items: a coverage gap to record when `next_action` is actionable, a P1 fail when a contract-required use is unevidenced.

### Step 2b: Judge landing (only when the plan has `meta.landing: true`)

When the loaded plan has `meta.landing: true`, each `variant-NN.json` also carries `first_screen` (per viewport: visible `text` snippets and `controls`) and `conversion_actions` (distinct destinations with element counts). Judge from these measured fields:

- The first screen at 360 and at 1440 shows the offer, the audience, and a conversion action (`first_screen.360` and `first_screen.1440` text and controls).
- Exactly one distinct conversion destination exists (`conversion_actions` has one entry).
- The form works at 360: its fields and submit control appear in `first_screen.360.controls` without scrolling.
- Approved navigation (nav links to page sections) is not a failure by itself; nav links are already excluded from `conversion_actions`.

Any landing failure becomes a `functional` repair entry in Step 7.

### Step 3: Judge P2 (distinctness across the active set)

Compare the rendered pages in the active set and their briefs on structure, type, color use, imagery, and motion. Name concrete overlaps (for example: identical `section_order`, same hero layout shape, same type pairing, same motion pattern). When the active set holds one artifact, record `p2: not_applicable` and skip the cross-variant comparison; `accepted` still requires `p1: pass`.

Never a repair target: shared `hard_requirements`, `industry_frame` conventions, client colors, client fonts, and re-skin structure. A variant is `p2: converged` only when an overlap outside that shared set is concrete enough to name in `items`.

### Step 4: Report taste rules (advisory only)

Report the contract's five hard-fail rules (`side-tab`, `gradient-text`, `ai-color-palette`, `overused-font`, `gray-on-color`) as advisory findings in the execution log. They never block on this route and produce no repairs entries.

### Step 5: Recheck after repair

When the phase handoff follows a repair round, rerun the Step 1 script over the variants directory (it rewrites evidence for every variant), judge P1 only on the repaired variant, and re-judge P2 across the active set. Record both in `summary.recheck`: `repaired` names the repaired variant id, `p1` holds its new P1 verdict, `p2` holds the cross-variant verdicts. Set the variant's `repair: repaired` before Step 6 writes the summary.

A variant that still converges after `repair: repaired` ends `HALT: VARIANTS_CONVERGED` for the operator: write and validate the summary first in Step 6 with its `repair: halted`, then stop. No findings.json, no emit, and no repairs file on this outcome; a second repair is never run.

### Step 6: Write and validate summary.json

Write `[output_path]/_variant-review/summary.json`:

```json
{
  "schema": "variant-review-summary-v1",
  "accepted": false,
  "variants": [
    {
      "id": "variant-NN",
      "file": "variant-NN-<slug>.html",
      "files": [{ "path": "...", "sha256": "..." }],
      "p1": "pass|fail",
      "p2": "distinct|converged|not_applicable",
      "repair": "none|pending|repaired|halted",
      "evidence": "[output_path]/_variant-review/variant-NN.json",
      "probe": "variant-NN-probe.json | null",
      "playback_probe": "variant-NN-playback.json | null"
    }
  ],
  "recheck": { "repaired": null, "p1": [], "p2": [] }
}
```

`files` copies the variant's measured `files[]` verbatim so publish can hash-check the exact reviewed bytes. `probe` is the probe record filename from the variant's `motion_probe` evidence field, or `null` when no probe map was authored; `playback_probe` likewise copies `playback_probe` from the evidence, or `null`. `accepted` is true only when every variant has `p1: pass` and `p2` is not `converged` (`distinct` on a multi-artifact set, `not_applicable` on a single-artifact set). A variant awaiting repair is `repair: pending`.

Validate the written summary with `bun .claude/skills/test-audit-design-impeccable/kit/scripts/check-review-summary.ts --summary [output_path]/_variant-review/summary.json`; a non-zero exit means the summary violates the state rules and must be corrected before the verdict stands.

### Step 7: Findings, revised briefs, and repairs emit

Only a validated summary reaches this step. Findings and repairs emit only for artifacts in the active set — never for stray files or unselected variants. Findings derive from the summary verdicts, one entry per variant:

| summary verdict | finding kind | items | spec_path |
|---|---|---|---|
| `p1: fail` | `functional` | the concrete P1 failures | `<repo-relative variant-NN-brief.md>` |
| `p2: converged` with `repair: pending` | `distinctness` | the named overlap and the required divergence | `<repo-relative variant-NN-brief-r1.md>`, the revised brief written below |

A variant failing both produces one entry of kind `functional` whose `items` carry the P1 failures plus the P2 overlap. For every `distinctness` entry, write a revised brief `variant-NN-brief-r1.md` beside the original in the unit-specs directory naming the concrete overlap and the required divergence; the revised brief is that entry's `spec_path` and must exist before emit runs.

Write `[output_path]/_variant-review/findings.json`:

```json
{
  "gate_handoff_id": "<handoff.id of this gate run>",
  "blueprint": "<handoff.blueprint>",
  "route": "<handoff.phase>",
  "output_dir": "/<repo-absolute variants_dir>",
  "units_per_batch": 1,
  "verdict": "pass | fail",
  "findings": []
}
```

`verdict` is `fail` when any variant has `p1: fail` or `p2: converged` with `repair: pending`, else `pass`. On `pass`, `findings` is `[]`. On `fail`, each entry carries `unit_id`, `kind`, `items`, and `path` (`variant-NN-<slug>.html`, relative to `output_dir`) plus the envelope passthrough keys resolved from the plan's `shared_context`: `spec_path`, `tokens_path`, `content_files` (from `shared_context.content_path`), `ia_path`, `asset_paths` (the variant's local assets), and `reference_path` (`shared_context.reference_mockup`).

Then run the adapter:

```bash
bun .claude/skills/_shared/scripts/gate-repairs.ts emit [output_path]/_variant-review/findings.json [output_path]/_variant-review/repairs.json
```

Exit 0 prints `WRITTEN <path> <unit-count>` and writes the repairs envelope (`repairs: []` on pass). Exit 1 prints `UNMAPPABLE_FINDING:<route>:<code>:<unit>` or a `gate-repairs:` schema error: the FAIL verdict stands, no `repairs.json` is written, and the emit error is recorded in the log. Exit 2 is usage. A `halt` outcome (`BROWSER_UNAVAILABLE`, second convergence) never reaches this step: no findings.json, no emit, and any prior repairs file stays untouched.

### Step 8: Verdict and log

- `VALIDATION_OK: anti-ai-design-smell` when `accepted` is true.
- `VALIDATION_FAIL: anti-ai-design-smell` when any variant has a P1 failure or P2 convergence with a pending repair. A completed review with findings is a fail verdict, not a HALT: the log records done execution status and complete coverage beside the findings and repairs paths, and the repairs lane runs against the emitted `repairs.json`.
- `HALT: VALIDATION_BLOCKED: anti-ai-design-smell: BROWSER_UNAVAILABLE` when the script cannot launch a browser.
- `HALT: VARIANTS_CONVERGED` on a second convergence.

Write the execution log at `handoff.outputs.log_path` with frontmatter facts per `/.claude/skills/_shared/log-facts-contract.md`; the body records a `Run directory: <path>` line, the P1/P2 verdicts per variant, the advisory taste findings, and the paths of `findings.json`, `repairs.json`, revised briefs, and `summary.json`.

Return only:

```text
DONE
Log: [handoff.outputs.log_path]
Run directory: [run_dir]
```

## HALT Conditions

- `HALT: MISSING_INPUT: <key>`
- `HALT: VALIDATION_BLOCKED: anti-ai-design-smell: BROWSER_UNAVAILABLE`
- `HALT: VALIDATION_BLOCKED: anti-ai-design-smell: <reason>`
- `HALT: VARIANTS_CONVERGED`
- `VALIDATION_FAIL: anti-ai-design-smell`
- `VALIDATION_OK: anti-ai-design-smell`
