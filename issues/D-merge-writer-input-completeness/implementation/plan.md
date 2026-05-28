# Implementation Brief — Writer Input Completeness

> Synthesized execution brief. Both implementation consultant positions plus both owned rebuttals were judged into this single plan. Awaiting operator approval before `I-synth -> I-ready`.

## Inherited Intent Snapshot

- **Requested change**: Land the approved planning decision — (A) a pre-batch DATA GAPS warning in `prep/extract-unit-specs`, and (B) an advisory content-depth check in `test-content-quality` — as an additive, advisory-only change.
- **Execution outcome sought**: A thin-but-structurally-complete page produces a visible signal twice (before batch dispatch, and again at the quality gate) without ever flipping the gate to FAIL.
- **Why this implementation matters now**: Four e-commerce category pages shipped with 100–200 words of generic copy and literal placeholder text; every gate marked them complete. The blind spot is framework-systemic, not app-local.
- **Constraints and exclusions**: Advisory only — never blocking/halt for the depth signal. No `write-content` unit-writer subroutine edits. No manifest schema change. No spec-value mutation. No placeholder-text detection. No app-local content remediation.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse the existing `*-core.ts` pure-module pattern, the all-optional handoff-inputs shape, and the `target_word_count` primitive instead of layering parallel paths.
- **Execution trigger**: Operator approves this synthesized brief; issue advances to `I-ready`; then run `implement-issue`.

## Implementation Scope

1. **Workstream A — prep (`write-content`)**: documentation/procedure edit only. Add a depth-gap scan over incident-set fields before the Step 7 Return Summary in `extract-unit-specs.md`; append a structured `DATA GAPS` block; document the `null`-vs-empty distinction in the three spec-template comment blocks.
2. **Workstream B — gate (`test-content-quality`)**: a new pure `content-depth-core.ts` composed into the existing per-file loop in `content-quality-core.ts`, emitting a separate `advisories` collection; an optional `unit_specs_path?` handoff input; a typed skill-local page-type floor table; and new report/log surfaces for advisories.

Both surfaces ship for "done." Prep-only (Workstream A alone) is recorded below strictly as an emergency de-scope contingency, not a complete version of the issue.

## Non-Goals

- No blocking/halting for the depth signal itself — advisory only. (A supplied-but-broken `unit_specs_path` HALT is an *input-contract* failure, not the depth signal; see Ordered Execution B-2.)
- No edits to `write-content` unit-writer subroutines (`subroutines/units/*`).
- No manifest schema changes; `prep/init-manifest` is unchanged.
- No mutation of spec field values (no rewriting `[]` to `null`) — warn and document only.
- No writer-emitted placeholder-text detection inside page bodies.
- No change to `Violation`, the humanizer-validator contract, or the binary PASS/FAIL/HALT semantics for real violations.

## Deliverables

- `extract-unit-specs.md`: depth-gap scan step + `DATA GAPS` Step 7 return block + documented `null`-vs-empty distinction.
- `content-depth-core.ts` (new, pure) under `.claude/skills/test-content-quality/scripts/`: spec index builder + per-file depth validator + `Advisory`/`UnitSpec` types + the typed floor-table constant.
- `content-quality-core.ts` edits: optional `unit_specs_path?` input, build-once spec index, per-file composition, `advisories` on `run`/`file_report`, new `report.md` render branch, `advisory_count` in the log.
- Fixtures: unit-level `content-depth-core` cases + integration cases + one CLI-spawn exit-0 case.
- `.claude/docs/reference-index.md` rows for the new/changed framework files.

## Risks

- **A depth finding leaking into `violations[]`.** This is the one regression that re-breaks the gate: `content-quality-core.ts:68,72` derives `status` from `violations.length` and `run-test-content-quality.ts:12` exits 1 on non-`pass`, so any depth finding in `violations[]` flips the gate to FAIL (`.claude/docs/validation.md`). Mitigated structurally: `Advisory` is a distinct type with no place in `violations[]`, and assertions read `run.advisories`, never `run.violations`.
- **Type ripple under-counted.** Widening each file report to `ValidationReport & { advisories: Advisory[] }` and adding `advisories` to `ContentQualityRun` touches the `fileReports.map` return (`content-quality-core.ts:62-70`), the `run` object literal (`:75`), `renderMarkdownReport` (`:129`), and the log object (`:78`). Bounded to those four sites; `bun run hooks:typecheck` catches any miss.
- **Over-broad fallback at the spec boundary.** Treating a *supplied* unreadable/invalid `unit_specs_path` as silent degradation would swallow a real input-contract failure. Resolved by the HALT-vs-degrade split (B-2): typed absence degrades; a supplied path that fails to parse HALTs with context.
- **Mapping drift hidden as a clean constant.** If `output_relpath` and the on-disk relpath diverge, a file silently takes the constant floor. Mitigated by `floor_fallback_reason: 'no_spec_match'` plus surfacing the unmatched relpath in the report.
- **Fixture turns advisory into a blocker.** A new fixture that asserts `run.status === 'fail'` on a depth-only run would re-couple depth to blocking. Mitigated by the dedicated CLI exit-0 fixture and by asserting advisories off `run.advisories`.
- **Word-count definition drift.** Counting frontmatter as words would mis-flag. Mitigated by counting `extractMarkdownBody(source)` tokens only and documenting the rule in fixture comments.

## Ordered Execution Structure

Risk-bearing, regression-heavy Workstream B lands first **under test**; the trivially reversible doc-only Workstream A lands last. (Sequencing decision: Claude's B-first ordering is adopted over Codex's A-first; Codex's rebuttal agreed the core-before-wiring slice keeps the riskiest code isolated and that the end state — both surfaces shipping — is identical.)

### B-1 — Pure module + types + floor table (no wiring yet)

- [x] Add a content-quality-local `Advisory` type in `content-depth-core.ts` (file-level, deliberately **not** mirroring `Violation` — no `line`, no `paragraph_excerpt`, because depth is a whole-page finding): `{ file; rule: 'content-depth'; severity: 'advisory'; actual_word_count: number; effective_floor: number; floor_source: 'target_word_count' | 'page_type_constant'; floor_fallback_reason: 'n/a' | 'no_unit_specs_path' | 'no_spec_match' | 'null_target_word_count'; unit_id: string | null; unit_type: string | null; evidence: string }`. `unit_id`/`unit_type` are nullable because the degraded paths have no matched spec to read them from.
- [x] Add a `UnitSpec` type for the parsed spec shape.
- [x] Add the floor table as a **typed skill-local exported constant** — `CONTENT_DEPTH_FLOORS: Record<string, number>` keyed by `unit_type`, declared as its own named export separate from the validator function (so policy data stays visually distinct from algorithm). Synthesis chose the typed constant over a `kit/` JSON file: planning resolution 1 left the format to the implementer provided it is fixture-backed and reference-indexed, the host's only file-based constant (`render-ready-prohibitions.json`) is file-based because two skills share it (not the case here, single consumer), and a typed constant is type-checked by `bun run hooks:typecheck` with no `readFileSync`/parse/path-resolution boilerplate — the lowest-net-complexity option (`.claude/workflow/skill-shape-contract.md`). Codex's isolation requirement is honored by exporting it as its own constant; it still gets a reference-index row.
- [x] `buildSpecIndex(unitSpecsPath): Map<string /*output_relpath*/, UnitSpec>` — parse one-per-file `[unit_id].yaml` (`extract-unit-specs.md:44,597`) with `js-yaml`'s `load` (already imported by `render-ready-core.ts:4`), index by normalized `output_relpath`.
- [x] `validateContentDepth(filePath, contentRoot, specIndex, unitSpecsPath): Advisory[]` — body word count via `extractMarkdownBody(source)` (frontmatter excluded), whitespace-token count; map the file by `relative(contentRoot, filePath)` normalized to `/` (same normalization as `proper-noun-core.ts:266`, `content-quality-core.ts:84`).
- [x] Effective floor: matched spec with numeric `target_word_count` → `ceil(BELOW_TARGET_FRACTION * target_word_count)`, `floor_source: 'target_word_count'`, `floor_fallback_reason: 'n/a'`; otherwise the page-type constant keyed by `unit_type`, with `floor_fallback_reason` set to the precise cause. `BELOW_TARGET_FRACTION = 0.6`, one named constant.
- [x] **Emit an advisory only when `actual_word_count < effective_floor`.** A page at/over its floor produces nothing. If `unit_type` has no entry in the floor table (intentionally out-of-scope page type) and no calibrated target, emit no advisory rather than manufacture a floor.
- [x] Unit-level fixtures for the pure module: below-calibrated-floor; below-constant-floor; above-floor no-emit; each `floor_fallback_reason` (`no_unit_specs_path`, `no_spec_match`, `null_target_word_count`); out-of-scope page type no-emit.

### B-2 — HALT-vs-degrade boundary rule (settled)

Two states must split cleanly (Codex's independent position; Claude conceded in rebuttal after grounding every supplied-path failure in the live runner against `ValidatorHalt`):

- [x] **Authorized degrade → constant floor** (no throw): `unit_specs_path` omitted (`no_unit_specs_path`); a matched spec whose `target_word_count` is `null` (`null_target_word_count`); a deliverable with no spec match (`no_spec_match`). These are the only fallback paths the planning decision authorized (resolutions 2, 5).
- [x] **HALT with path + parse context** (`ValidatorHalt`): a *supplied* `unit_specs_path` that is unreadable or non-parseable YAML. This mirrors the runner's existing boundary discipline — `readHandoff` throws `ValidatorHalt('INVALID_HANDOFF', …)` (`content-quality-core.ts:38-41`), `resolveContentRoot` throws `ValidatorHalt('MISSING_INPUT', 'Content root not found: …')` (`:49`), `resolveProperNounEvidencePath` throws `ValidatorHalt` (`:93`) — graceful degradation in this runner is reserved for *typed absence*, never for a supplied path that fails at the boundary (`.claude/docs/validation.md`). Do **not** cast YAML and treat a malformed/unreadable spec collection as ordinary constant-floor fallback; only a matched-spec `null` target degrades.

### B-3 — Wire into `content-quality-core.ts`

- [x] Add optional `unit_specs_path?: string` to `ContentQualityHandoff.inputs`, matching the existing all-optional shape (`content_root?`, `output_path?`, `proper_noun_evidence_path?`) at `content-quality-core.ts:8-21`; absent input means every file takes the constant floor with `floor_fallback_reason: 'no_unit_specs_path'`. Keeps Direct Mode and every existing handoff/fixture valid with zero edits (`.claude/workflow/skill-shape-contract.md`).
- [x] Build the spec index **once** in `runContentQuality` (mirroring `buildProperNounAllowlist` at `proper-noun-core.ts:101`), then call `validateContentDepth` **per file** inside the `fileReports.map` loop alongside `validateRenderReadyFields` / `validateProperNounSources` (`proper-noun-core.ts:115`; `content-quality-core.ts:61-65`).
- [x] Widen each file report to `ValidationReport & { advisories: Advisory[] }`; add `advisories: Advisory[]` to `ContentQualityRun`. Route depth output into `advisories`, **never** `violations[]`.
- [x] `report.json`: carried automatically once `advisories` is on `run` and each `file_report` (`JSON.stringify(run)` at `:76`).
- [x] `report.md`: a **new** render branch — a run-level `- Total advisories: N` summary line plus a per-file `#### Advisories (N)` block mirroring the existing `#### Skipped paragraphs (N)` block (`content-quality-core.ts:160-166`). Surface the unmatched `output_relpath` for `no_spec_match`. Do **not** alter the existing `## Summary` / `Violations by rule` / `## Files` / `Methodology:` strings — the fixture harness asserts on them (`run-fixtures.ts:41-44`).
- [x] Log: add `advisory_count: advisories.length` alongside `violation_count` (`:78`).
- [x] Keep `status` and CLI exit driven **solely** by `violations.length` (`:68,72`).

### B-4 — Integration + regression fixtures

- [x] Integration fixtures via `run-fixtures.ts`: advisory-bearing run still `status: pass`; missing/unmatched-spec fallback surfaces the unmatched `output_relpath`; intentionally-thin page type does not flag.
- [x] One **CLI-spawn** fixture asserting `result.exitCode === 0` on an advisory-bearing run (mirror `expectCliInvalidHandoffExit`); the in-process `expectRun` checks only `run.status`, not `process.exit`.
- [x] All existing `test-content-quality` fixtures pass unchanged.
- [x] `bun run hooks:typecheck` and the relevant `framework:verify` lane pass.

> **Optional commit boundary inside B (sequencing aid, not a scope cut):** commit 1 = constant-floor-only (`content-depth-core.ts`, floor table, `advisories` collection, report/log surfaces, fixtures) with no `unit_specs_path`/loader; commit 2 = add the optional input, the loader, the HALT rule, and the calibrated `ceil(0.6 * target)` path. Both commits ship for "done." This only doubles as the emergency de-scope lever if commit 2's plumbing proves heavier than expected — and constant-floor-only is **not** an acceptable end state because it contradicts the operator's resolved Hybrid decision.

### A-1 — Prep doc edit (`extract-unit-specs.md`)

- [x] Add a depth-gap scan step after unit specs are generated and before the Step 7 Return Summary (`extract-unit-specs.md:613`), keyed by `unit_type` over the incident-set fields: `category_description_points`; `product_features` / `product_specifications`; `comparison_criteria`; `solution_fit`; `industry_challenges`; `content_research`.
- [x] Classify each field: `null` → `info` ("no data source available"); `[]` / empty collection / blank string → `warning` ("source consulted, returned no depth material"). Append a structured `DATA GAPS` block to the existing Step 7 return summary. No HALT, no new persisted artifact, no spec-value mutation.
- [x] Document the `null`-vs-empty distinction inline in all three spec-template comment blocks (`extract-unit-specs.md:269,359,468`).
- [x] Confirm no writer-subroutine edits.

### X — Cross-cutting

- [x] Add `.claude/docs/reference-index.md` rows for `content-depth-core.ts`, the floor-table constant, the new fixtures, and the changed skill/subroutine docs.

## Review Addendum

- Last review date: 2026-05-28
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: D-merge-writer-input-completeness
- Summary: Contract review is clean. The repair satisfies the implementation plan, resolves the prior Claude findings, keeps content-depth advisory-only, preserves reference-index grounding, and passes full `framework:verify`.

### Fix Checklist
- [x] No required fixes. Reviewed the implementation surface against the brief, prior findings F1/F2/F3, framework anchors, reference-index drift expectations, and verification checklist.
## Regression Checklist

- [x] Binary PASS/FAIL/HALT semantics for real violations unchanged; `status`/exit still driven solely by `violations.length`.
- [x] No depth finding ever appears in `violations[]`; advisory assertions read `run.advisories`.
- [x] Existing `test-content-quality` fixtures pass unchanged (proves the advisory lane recategorized no blocking failure).
- [x] Existing `## Summary` / `Violations by rule` / `## Files` / `Methodology:` report strings unchanged (harness asserts on them).
- [x] Direct Mode and every existing handoff/fixture remain valid with `unit_specs_path` absent.
- [x] Manifest schema and `init-manifest` behavior unchanged.
- [x] `write-content` unit-writer subroutines unchanged.
- [x] `bun run hooks:typecheck` clean; relevant `framework:verify` lane green.

## Rollout Notes

- Additive and backward-compatible: the new handoff input is optional, omitted specs use constant-floor content-depth advisories for in-scope page types, and the advisory lane never changes exit codes.
- The only new HALT path is a *supplied* unreadable/invalid `unit_specs_path` (an explicit input-contract failure), consistent with the runner's existing `ValidatorHalt` boundary behavior.

## Done Means

The pipeline emits a pre-batch DATA GAPS signal (Workstream A) and a post-write advisory depth signal (Workstream B), both visible to the operator, with no blocking behavior, no writer-subroutine changes, and no manifest schema change. Depth advisories live in a separate `advisories` collection (run + per-file); advisory-only runs exit 0. New fixtures cover the calibrated, constant, each-fallback-reason, out-of-scope, and CLI-exit-0 paths, and all prior fixtures still pass.

## Framework Anchors

### Skills

- `.claude/skills/test-content-quality/scripts/content-quality-core.ts` (live runner — advisory/violations/exit contract, all-optional handoff inputs, `ValidatorHalt` boundary pattern, report/log render sites)
- `.claude/skills/test-content-quality/scripts/proper-noun-core.ts` (build-once / validate-per-file pattern; relpath normalization)
- `.claude/skills/test-content-quality/scripts/render-ready-core.ts` (`js-yaml` `load` import; spec-cast precedent)
- `.claude/skills/test-content-quality/scripts/run-test-content-quality.ts` (`process.exit` exit-code contract)
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/types.ts` (`Violation` shape — no `severity` field)
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (spec templates, logging contract, Step 7 return)
- `.claude/skills/test-content-quality/subroutines/validation/run-content-quality.md` (PASS/FAIL/HALT contract)

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/validation.md`

### Workflow

- `.claude/workflow/skill-shape-contract.md`

### Principles

- None consulted this pass.

### Root Artifacts

- `issues/P-draft-writer-input-completeness.md` — imported seed report.

## Doc/Code Tensions

`core-pricing` output paths are described as `pricing-pages/` in `write-content` prep/contracts while the live unit writer still writes `core-pages/pricing.md`; the content-depth inference accepts both paths for repair compatibility without changing writer output behavior in this issue. The earlier implementation-level tension surfaced by the consultant pass — whether to mirror `render-ready-core.ts`'s untyped `as` cast when reading external YAML — is resolved by the HALT-on-supplied-bad-path boundary rule (B-2): supplied unreadable/invalid specs HALT with context rather than being cast-and-degraded, so the runner validates the supplied input at the boundary instead of swallowing a failed input contract.

## Addendum Log

- 2026-05-28 — Scaffold created during seed import.
- 2026-05-28 — Implementation synthesis. Read `implementation/plan.md` (scaffold), `implementation/claude.md`, `implementation/codex.md` (both independent positions plus both owned rebuttals), and the inherited `planning/plan.md`. No unresolved operator fork: the one real fork (HALT vs degrade on a supplied-bad `unit_specs_path`) was already conceded by Claude to Codex in rebuttal; the only synthesis-author knob (floor-table format) was resolved to a typed skill-local exported constant, folding in Codex's policy-isolation requirement. Adopted Claude's B-first-under-test ordering. Rewrote the scaffold into this execution brief. Issue stays at `I-synth` pending operator approval. Grounding: none (judgment over already-grounded consultant positions and the approved `planning/plan.md`; framework-contract citations carry forward from the implementation position/rebuttal passes).
- 2026-05-28 — Contract review by Codex using GPT-5 Codex. No findings; verified `bun run test:content-quality`, targeted TypeScript check for touched skill files, `bun run hooks:typecheck`, and `bun run docs:audit-drift`. Issue advanced to `D-merge-writer-input-completeness`.
- 2026-05-28 — Independent contract review by Claude (Opus 4.7), invoked as "check codex implementation" — a second opinion on Codex's implementation, which Codex's own concurrent pass had advanced to `D-merge`. Read `implementation/plan.md` and the full changed surface (`content-depth-core.ts`, `content-quality-core.ts`, `run-content-quality.md`, `run-fixtures.ts`, `extract-unit-specs.md`, `reference-index.md`) plus the live runner/types. Independently re-ran `bun run hooks:typecheck` (exit 0) and the fixture suite (33/33). Confirmed depth advisories never enter `violations[]` and exit stays violation-driven. Filed F1 (medium: extrapolated/untested directory->`unit_type` inference), F2 (operator decision: advisory default-on vs Rollout Notes), F3 (low: empty-specs-dir HALT). Operator chose to rewind; issue moved `D-merge -> C-fix` in both checkouts. Grounding: `.claude/docs/reference-index.md`, `.claude/docs/validation.md`.
- 2026-05-28 — Repair pass by Codex using GPT-5 Codex. Fixed F1 by documenting the output directory convention next to the IA Page Type table, aligning content-depth degraded-path inference with that convention, and adding production-directory fixture coverage including the `blog-*` resource case. Resolved F2 by keeping active-by-default advisories and correcting Rollout Notes. Accepted F3 as-is. Grounding: `.claude/docs/reference-index.md`, `.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`, `.claude/docs/validation.md`, `.claude/workflow/skill-shape-contract.md`.
- 2026-05-28 - Repair QA reviewer pass by Codex using GPT-5 Codex. No findings. Re-ran `bun run test:content-quality`, targeted TypeScript check for touched content-quality files, `bun run hooks:typecheck`, and `bun run docs:audit-drift`; all passed. Active and primary checkouts each had one live `C-fix-writer-input-completeness` root before rename; C-fix -> C-ready transition was justified. Grounding: `.claude/docs/reference-index.md`, `.claude/docs/validation.md`, `.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`, `.claude/workflow/skill-shape-contract.md`, `.claude/skills/_principles/principles-test.md`, `.claude/skills/_principles/principles-write.md`.
- 2026-05-28 - Repair pass completed by Codex using GPT-5 Codex. Issue root moved `C-fix-writer-input-completeness` -> `C-ready-writer-input-completeness` in the active worktree and primary checkout for independent check handoff.
- 2026-05-28 - Contract review by Codex using GPT-5 Codex. No findings. Reviewed the plan, changed implementation surfaces, framework anchors, reference-index rows, active/primary issue-root state, and prior F1/F2/F3 repairs. Re-ran `bun run test:content-quality`, targeted TypeScript check for touched content-quality files, `bun run hooks:typecheck`, `bun run docs:audit-drift`, and full `bun run framework:verify`; all passed. Issue advanced to `D-merge-writer-input-completeness`. Grounding: `.claude/docs/reference-index.md`, `.claude/docs/validation.md`, `.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`, `.claude/docs/naming-convention.md`, `.claude/workflow/skill-shape-contract.md`, `.claude/skills/_principles/principles-test.md`, `.claude/skills/_principles/principles-write.md`.
- 2026-05-28 — Independent re-check by Claude (Opus 4.8), invoked as "check codex implementation," concurring with Codex's clean review above; the single active Review Addendum is left as-is rather than duplicated. Verified against live surfaces (not the Addendum Log): the output-directory convention is documented at `extract-unit-specs.md:596` (confirmed in-diff) and `OUTPUT_DIRECTORY_UNIT_TYPES`/`inferCoreUnitType` match it 1:1 across all 16 unit types; `blog-*` routes correctly through `resource-pages/` (no `blog-pages/` directory exists in the convention); the registered, passing `content-depth-directory-inference` fixture (`run-fixtures.ts:183-216,364`) asserts the degraded `no_unit_specs_path` inference and exact constant floor for every canonical directory including the blog and legal-no-emit cases; F2 Rollout Notes reconciled to active-by-default; F3 empty-dir HALT accepted. Independently re-ran `bun run hooks:typecheck` (clean) and the full fixture suite (all pass, exit 0, including the new directory-inference case); reconfirmed depth advisories never enter `violations[]` and exit stays violation-driven. No findings. `C-ready -> D-merge` had already been applied in both checkouts by Codex's concurrent pass; this re-check concurs with that state. Grounding: `.claude/docs/reference-index.md`.
