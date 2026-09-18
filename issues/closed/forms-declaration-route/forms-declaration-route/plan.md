# Plan: forms-declaration-route

Debate off (`debate: "no"`); synthesized directly from brief + locked design. No brief/design conflicts on contract shape. One divergence from the intake issue (Tamdoma/tamdoma-framework#14), resolved per locked design and noted for review: the issue proposed `inputs.form_entries` as an inline array and route key `forms-declaration`; the design locks `inputs.form_entries_log` (a path to the page-assembly-finalize log) and route key `finalize/forms-declaration`. The log-path input keeps the handoff JSON small and makes the finalize log the single provenance artifact.

## Decisions

- **D1 — New subroutine `finalize/forms-declaration` is the single `forms.yaml` writer.** New file `.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md`. Frontmatter: `inputs.required` = `workspace` (string; substitutes `[workspace]` in `outputs_written` via `substituteTemplateSegments`, `subroutine-registry.ts:67`) and `form_entries_log` (path; the page-assembly-finalize log, existence-validated by `validatePathInput`). `outputs_written` = one entry `/.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml` — satisfied by the handoff's `outputs.deliverable_dir: /.spec/workspaces/[workspace]/deliverables/development/forms/` under the parity check (`validate-handoff-schema.ts:292-316`). `outputs` = `log_path` only, matching the sibling finalize shape. Body: read `form_entries` from the log at `form_entries_log`; empty or absent → write nothing; otherwise read existing `forms.yaml` or start `$schema: forms-config-v1`, merge keyed by (`action`, `source`) — replace on match, append otherwise, never drop entries from outside this run — update `generated`, write once. Return `DONE\nLog: [handoff.outputs.log_path]`.
- **D2 — `page-assembly-finalize` collects and logs `form_entries`, stops writing `forms.yaml`.** Step 9 becomes collection only: gather the `forms-config-v1` entries the page batches returned and emit them into the execution log as a fenced YAML block keyed `form_entries:` (the parse contract `forms-declaration` reads). Remove `forms.yaml` from the Step 11 return block, the Output section, and the validation-checklist line; add `form_entries` (type `array`) to the frontmatter `outputs:` list. `outputs_written` stays unchanged — it already matches what the subroutine writes, which is the root cause this leaf fixes.
- **D3 — `dev-build-astro/SKILL.md` gains the route.** `routes:` gains `finalize/forms-declaration: [finalize/forms-declaration]` (the blueprint step's `route:` resolves through `resolveRouteEntries` and is asserted by `blueprint-phase-split.test.ts` (c)). `context_loading.targets.subroutines` gains `finalize/forms-declaration` with `libraries: []` — the merge needs no library, only the schema doc it cites. The `## Subroutines` catalog table gains one row.
- **D4 — Five blueprints gain `development-forms-declaration` between finalize and render-verify.** Step shape: `skill: dev-build-astro`, `checkpoint: false`, `scope: forms-declaration`, `route: finalize/forms-declaration`. In each blueprint: insert the step in frontmatter `phases`, add the Phase Index row per that file's local convention, retarget the `*-page-render-handoff` contract row's `produced_by` to `development-forms-declaration` (handoff-schema rows name adjacent spawn boundaries), and add a `*-assembly-forms-handoff` row `development-page-assembly-finalize → development-forms-declaration` (`handoff-schema`/`hook`/`validate-handoff-schema`) with the next free PCC code: LBW `PCC-LBW-030`, NBW `PCC-NBW-041`, ECOM `PCC-ECOM-041`, LAND `PCC-LAND-030`. The new phase is classified `blocking` by both rows, satisfying `checkUnclassifiedPhases`. `image-slot-coverage`, `consent-lifecycle-closure`, and other non-adjacent artifact rows keep their endpoints — the artifacts still flow from page-assembly-finalize to render-verify. `_template.md` gains the step in its example `phases:` block only (its contract table is placeholders).
- **D5 — The orchestrator-write BLOCK lists live windows and asserts no owning route.** Add `listDeclaredOutputWindowHandoffPaths(now?)` to `hook-state-tracking.ts` (live `handoff_path` values; expired entries pruned, same discipline as `matchDeclaredOutputWindow`), re-export through `hook-state.ts`. `formatBlockMessage` (`validate-orchestrator-work.ts:246-256`) emits meta `declared_output_windows: string[]` plus `owning_route: 'none'` and appends both to the message. `owning_route=none` is a constant here — the function only runs after `matchDeclaredOutputWindow` returned false. Update the verbatim assertion in `declared-output-window.test.ts:407` and add a case: open a window, block a different path, assert the message names the open handoff path and `owning_route=none`.
- **D6 — `forms-config.md` names the new writer.** The Single-Writer Rule (`forms-config.md:79-82`) cites `finalize/forms-declaration` instead of `finalize/page-assembly-finalize`; merge semantics text unchanged.
- **D7 — Checksums regenerate last.** `.claude/hooks/checksums.json` is regenerated after all hook-tree edits (lesson 2026-09-13: checksum regeneration must be the last write).
- **D8 — Exclusions.** No multi-root handoffs; no `outputs`/`deliverable_dir` schema change; no change to page batch contracts — `phases/page-assembly.md` and `dev-assemble-batch/SKILL.md` are untouched (the batch still hands entries to the finalize collector); no blueprint edits beyond the five files listed.

## Implementation notes

2026-09-18 — constraints fixed at implementation time, refining (not changing) locked decisions:

- **N1 — BLOCK message shape.** `formatBlockMessage` emits meta `{path, type, declared_output_windows: string[], owning_route: 'none'}` and returns `[tamdoma][BLOCK][orchestrator-write] Cannot write to skill output path; use Skill tool path=<p> type=<t> windows=<comma-joined|none> owning_route=none`. This replaces `declared_output_window: 'none-matched'`; nothing else reads that meta key.
- **N2 — `form_entries` log block format.** `page-assembly-finalize` Step 9 emits a fenced ` ```yaml ` block in the execution log whose top-level key is `form_entries:` holding the collected `forms-config-v1` entries. `forms-declaration` parses that block from `form_entries_log`; absent or empty list means no write. This is the parse contract between the two subroutines.
- **N3 — `_template.md` step carries `checkpoint: false`.** The template's finalize step shows `true`, but all four real blueprints use `false` for both neighbors; the new step matches the real blueprints.
- **N4 — `listDeclaredOutputWindowHandoffPaths` returns sorted paths** for deterministic messages; expired windows are pruned first, matching `matchDeclaredOutputWindow` discipline.
- **N5 — New subroutine frontmatter mirrors the sibling finalize shape** (`name`, `parent_skill`, `version: "1.0.0"`, `description`, `inputs.required`, `outputs_written`, `outputs`); its `outputs:` lists `log_path` only, matching `content-extraction-finalize`.
- **N6 — `page-assembly-finalize` frontmatter `outputs:` gains `form_entries` (type `array`)** — a log-returned key like `page_files`, not a written artifact.
- **N7 — PCC codes:** LBW `PCC-LBW-030`, NBW `PCC-NBW-041`, ECOM `PCC-ECOM-041`, LAND `PCC-LAND-030` — next free sequential code in each file's low range.

## Open limitation

The batch-to-finalize `form_entries` channel is pre-existing and unspecified: `dev-assemble-batch`'s fixed log format has no `form_entries` field, and `page-assembly-finalize` Step 9 says only "collect the entries returned by the page batches." This leaf moves the write, not the collection mechanism — finalize keeps collecting however it does today and now logs the result. If no batch surfaces entries, `forms-declaration` correctly writes nothing.

## Read-first

- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` — Step 9 merge semantics being moved; `outputs`/`outputs_written` frontmatter shape.
- `.claude/skills/dev-build-astro/subroutines/finalize/content-extraction-finalize.md` — sibling finalize frontmatter/body conventions.
- `.claude/skills/dev-build-astro/SKILL.md` — `routes:` map (:338-360), `context_loading.targets.subroutines` (:179-300), `## Subroutines` catalog (:383-406).
- `.claude/skills/_shared/schemas/forms-config.md` — entry shape, canonical path, Single-Writer Rule (:77-82).
- `.claude/hooks/validation/validate-orchestrator-work.ts` — `formatBlockMessage` (:246-256), `validateWritePath` window check (:296-315).
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `DeclaredOutputWindow` lifecycle, `matchDeclaredOutputWindow` (:64-90).
- `.claude/hooks/infrastructure/hook-state.ts` — facade re-export list.
- `.claude/hooks/validation/validate-handoff-schema.ts` — output parity (:250-320), route resolution (:1320-1340).
- `.claude/hooks/infrastructure/subroutine-registry.ts` — `substituteTemplateSegments` (:67), `resolveRouteEntries` (:155).
- `.claude/hooks/infrastructure/phase-contracts-coverage.ts` — `checkUnclassifiedPhases` (:396-434).
- `.claude/hooks/tests/declared-output-window.test.ts` — verbatim block-message assertion (:407) and window fixtures.
- `.claude/hooks/tests/blueprint-phase-split.test.ts` — route-must-resolve check (c).
- `.claude/workspaces/{website/blueprints/local-business-website.md,website/blueprints/national-brand-website.md,website/blueprints/ecommerce-website.md,landing-pages/blueprints/advertising-landing-page.md,global/blueprints/_template.md}` — step insertion points and contract tables.
- `learnings/LESSONS.md` — routed-subroutine manifest replacement (inputs live on the subroutine), checksum-last, `bun test ./` prefix, leaf artifacts in the registered checkout.

## Interfaces

```ts
// .claude/hooks/infrastructure/hook-state-tracking.ts
export function listDeclaredOutputWindowHandoffPaths(now?: number): string[];
// live windows' handoff_path values; expired entries pruned via pruneExpiredDeclaredOutputWindows

// finalize/forms-declaration handoff contract (design-verbatim)
inputs:  { workspace: string; form_entries_log: "<page-assembly-finalize outputs.log_path>" }
outputs: { log_path: path; deliverable_dir: "/.spec/workspaces/[workspace]/deliverables/development/forms/" }
outputs_written: "/.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml"

// blueprint step (all five files)
{ name: development-forms-declaration, skill: dev-build-astro, checkpoint: false,
  scope: forms-declaration, route: finalize/forms-declaration }

// page-assembly-finalize log addition (parse contract for forms-declaration)
// fenced yaml block: form_entries: [{provider, form_id, name, owner, action, mode, source, source_ref, spam_protection?}]
```

## Ordered checklist

| # | File | Change | Criterion |
|---|------|--------|-----------|
| 1 | `.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md` (new) | Subroutine per D1 | 1 |
| 2 | `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` | Step 9 → collect + log `form_entries`; drop `forms.yaml` from return block, Output, checklist; `outputs` += `form_entries` | 2 |
| 3 | `.claude/skills/dev-build-astro/SKILL.md` | `routes` entry, `context_loading` entry, catalog row | 1, 3 |
| 4 | `.claude/skills/_shared/schemas/forms-config.md` | Single-Writer Rule names `finalize/forms-declaration` | 1 |
| 5 | `.claude/workspaces/website/blueprints/local-business-website.md` | Step, index row, retarget `local-business-page-render-handoff`, add `local-business-assembly-forms-handoff` PCC-LBW-030 | 3 |
| 6 | `.claude/workspaces/website/blueprints/national-brand-website.md` | Same; PCC-NBW-041 | 3 |
| 7 | `.claude/workspaces/website/blueprints/ecommerce-website.md` | Same; PCC-ECOM-041 | 3 |
| 8 | `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` | Same; PCC-LAND-030 | 3 |
| 9 | `.claude/workspaces/global/blueprints/_template.md` | Step in example `phases:` block | 3 |
| 10 | `.claude/hooks/infrastructure/hook-state-tracking.ts` | `listDeclaredOutputWindowHandoffPaths` | 4 |
| 11 | `.claude/hooks/infrastructure/hook-state.ts` | Re-export | 4 |
| 12 | `.claude/hooks/validation/validate-orchestrator-work.ts` | `formatBlockMessage` lists windows + `owning_route=none` | 4 |
| 13 | `.claude/hooks/tests/declared-output-window.test.ts` | Update verbatim assertion; add windows-listing case | 4 |
| 14 | `.claude/hooks/checksums.json` | Regenerate last | — |

## Acceptance criteria

1. `finalize/forms-declaration.md` exists with `outputs` = `log_path` + one `deliverable_dir` covering `/.spec/workspaces/[workspace]/deliverables/development/forms/`, inputs `workspace` + `form_entries_log`, and merge semantics per `forms-config.md:79-82` (never drop other batches' entries; no file when no entries).
2. `page-assembly-finalize.md` no longer names `forms.yaml` in its outputs and returns `form_entries` in its log.
3. All five blueprints carry `development-forms-declaration` routed to `finalize/forms-declaration` between page-assembly finalize and render verify, with contract tables updated and every phase classified.
4. The orchestrator-write BLOCK message lists active declared-output windows' handoff paths and asserts `owning_route=none`.
5. A `forms-declaration` handoff passes `validate-handoff-schema` (parity satisfied), its declared-output window covers `forms.yaml`, and the merge semantics hold: no-entry input writes nothing, an existing file survives an empty run unchanged, a later run replaces matching (`action`, `source`) entries and retains unrelated ones.
6. `bun run hooks:parity && bun run contracts:verify` pass; blueprint validation passes for all five blueprints.

## Verification

- `bun run hooks:parity` — enforcement fixtures green.
- `bun run contracts:verify` — phase-contract coverage green on all five blueprints (new phase classified, no unknown-phase findings).
- `bun test ./.claude/hooks/tests/declared-output-window.test.ts` — `./` prefix required (lesson: bare path is a name filter); covers the new block message.
- `bun run hooks:selftest` — picks up `blueprint-phase-split` route resolution, `phase-decomposition-rules`, `blueprint-checkpoint-cadence`, and `contracts-verify` tests across the edited blueprints.
- `bun run hooks:typecheck` — hook edits type-clean.
- Handoff exercise: write a `development-forms-declaration` handoff JSON (`route: finalize/forms-declaration`, `deliverable_dir` = forms dir, `inputs.workspace` + `inputs.form_entries_log`) and run `validate-handoff-schema` — passes with no `output-parity-mismatch`; confirm `buildDeclaredOutputAuthority` yields `directory_roots` covering `forms.yaml`. Consumer-run evidence (form-bearing blueprint produces `forms.yaml`, empty run writes nothing, re-run merges per key) is the design's named verification and is reported against a consumer checkout, matching how the intake fix was proven.
