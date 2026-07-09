---
phase: implementation
slug: report-path-contract
---

# Implementation Brief — Report Path Contract

Parent seed: `issues/open/diffusion-curve-capability.md`
Series: `issues/open/diffusion-curve-capability/`
Issue root: `issues/open/diffusion-curve-capability/03-report-contract/03s-report-path-contract/`

## Inherited Intent Snapshot

- **Requested change:** Single-source the report deliverable path: `outputs_written[]` is the design-time authority, the handoff must satisfy it, downstream validators resolve through the handoff chain, and `validate-handoff-schema` enforces parity at dispatch.
- **Execution outcome sought:** A drift-authored handoff is rejected at dispatch with a structured error naming both sides; no downstream HALT can contradict a handoff-compliant artifact; the promoted tamdoma run's `report/report.md` layout is the sole named grandfathered exception, promote-side only.
- **Why this implementation matters now:** The live run resolved the same path mismatch by judgment twice; leaf 04 authors new phase contracts under the rule this leaf establishes and is dependency-barriered behind it.
- **Constraints and exclusions:** No new hook, no schema version bump, no bespoke path-resolution layer (blueprint Constraint 4); completed run artifacts stay where they are; shared-promotion behavior identical after extraction; enforcement explicit-target-only; one placeholder dialect (`[key]`).
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. This implementation is a relocation of existing primitives, one new validator function inside the existing hook, and markdown contract edits — no new module, no new hook, no new schema field.
- **Execution trigger:** This brief approved and the leaf marked `I-ready`.

## Implementation Scope

- `.claude/hooks/infrastructure/subroutine-registry.ts` — destination for the extracted parity primitives.
- `.claude/hooks/infrastructure/shared-promotion.ts` — source of the primitives; re-imports them; behavior identical.
- `.claude/hooks/validation/validate-handoff-schema.ts` — gains `validateSubroutineOutputParity`.
- `.claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md` — authority surface aligned to root `report.md` with `[client_slug]`.
- `.claude/skills/test-audit-journey-strategy/subroutines/finalize/promote-deliverable.md` — restated in contract terms; gains required `report_path` input with `source: deliverable`.
- `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md` — report-build and promote rows gain explicit `subroutines:` targets.
- `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` — five new parity cases.
- Fixtures under `.claude/hooks/tests/` touched by the blueprint rows and the new required input.
- The `test-audit-journey-strategy` subroutine catalog (full sweep) and the backlink skill's finalize pair (bounded record-only audit).

## Non-Goals

- No retroactive artifact moves; the completed run's `report/report.md` and its tension log entries are evidence, not scope.
- No scope-dispatch parity inference; explicit `subroutines:` targets only.
- No general template language; the square-bracket `[key]` substituter is the single dialect.
- No changes to report content contracts, verify/review/promote phase semantics, or shared-promotion promotion semantics (fallback tails stay).
- Not this leaf: leaf 04's new phase contracts.

## Deliverables

1. `subroutine-registry.ts` exports the parity primitives; `shared-promotion.ts` re-imports them with byte-identical promotion behavior.
2. `validate-handoff-schema.ts` parity check rejecting drifted handoffs at dispatch with structured errors.
3. Three design-time surfaces aligned to root `report.md` with `[client_slug]` placeholders.
4. `promote-deliverable.md` validating via the handoff-declared path through a required `report_path` input (`source: deliverable`), HALT restated, grandfather clause named.
5. Blueprint rows carrying explicit `subroutines:` targets with `scope:` preserved.
6. Five parity hook tests; catalog sweep results; bounded backlink audit recorded.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Judge Synthesis

Both consultants converged after one rebuttal round on every structural decision: extraction into `subroutine-registry.ts` with a strict validation-facing boundary, explicit-target-only enforcement gated on registered skills, union comparison across multi-entry dispatches, hard failure on unresolved placeholders, five test cases in `test-handoff-schema-subroutine-contracts.ts`, and the same regression battery. Four substantive deltas were resolved:

- **Parse failure is not an empty contract (Codex correction, adopted by both).** `loadSubroutineOutputsWritten` returns `[]` on file-missing, frontmatter-unparseable, and read-exception alike (`shared-promotion.ts:75-91`), so a naive "empty union → pass through" would convert an unreadable manifest into a clean pass. The validator-facing lane distinguishes three states: file-missing stays under the existing selected-target error (`formatSubroutineFileNotFound`, `validate-handoff-schema.ts:103`, gated at `:126`); unparseable frontmatter is a new structured dispatch error; genuinely-absent `outputs_written[]` is the only state earning pass-through. Promotion keeps the permissive reader behavior it has today.
- **Promote runtime input is `report_path` with `source: deliverable` (Claude mechanism, accepted by Codex in rebuttal).** Restating promote's step 3 as "the path declared by the report-build handoff" without a named mechanism would re-create the original interpretive gap. The manifest validator already recognizes `source: 'deliverable'` (`validate-handoff-schema.ts:209`); `report_path` becomes a required chain-fed input alongside `run_path`/`approval_path`.
- **Shape-aware comparison, not a generic predicate (Codex rebuttal correction, adopted).** A bare equal-or-prefix helper is too easy to reuse incorrectly. The extracted comparison takes the declared entry's shape explicitly: file-shaped authority requires normalized equality; directory-shaped authority permits equality or containment. `deliverable_dir` never satisfies a file-only authority by sharing a prefix. Shape is detected on the raw declared path (trailing `/`) **before** normalization, because the normalizer strips trailing slashes (`shared-promotion.ts:99`, `:105`).
- **Pass ordering: extraction-first (Claude's sequence, accepted by Codex in rebuttal).** Extraction lands with `test-shared-promotion-automation.ts` green before placeholder normalization activates the previously dormant template matching in promotion, giving the normalization a fresh regression baseline. The dependency direction is already established — `shared-promotion.ts` imports from the registry (`shared-promotion.ts:17`).

Held additions from Claude's position, uncontested: the fixture sweep before landing the blueprint rows and the breaking `report_path` input; the registered-skill gate mirroring `validate-handoff-schema.ts:126` so unregistered-skill fixtures keep passing.

## Risks

1. **Placeholder normalization activates dormant template matching in promotion.** Today `<client-slug>` never substitutes, so promote's ownership resolves via the sole-entry fallback (`shared-promotion.ts:113`); after normalization the template matches directly. Resolved ownership is `shared` either way; `test-shared-promotion-automation.ts` must confirm promoted-root derivation for the existing tamdoma layout is unchanged. Highest-value regression check in the leaf.
2. **Blueprint rows make subroutine omission a hard error** (`phase-subroutines-not-carried`, `validate-handoff-schema.ts:157-158`) and **`report_path` is a breaking required-input change** for stored promote handoffs. Both demand the fixture sweep in Step 4 before landing.
3. **Directory-shape detection is convention-bound** on the trailing `/`. The Step 5 sweep confirms every directory-shaped `outputs_written[]` entry in the catalog carries it.
4. **Union semantics can over-accept** across multi-entry dispatches (a drifted path inside a different selected subroutine's directory-shaped declaration passes). Accepted by planning; the boundary is documented in the multi-entry test case so the behavior is deliberate.

## Ordered Execution Structure

Each step leaves the tree green before the next starts.

**Step 1 — Extract primitives into `subroutine-registry.ts`.**
- Move `substituteTemplateSegments` (`shared-promotion.ts:67`) and `loadSubroutineOutputsWritten` (`shared-promotion.ts:75`) as exported functions; the moved reader reuses the registry's `resolveSubroutinePath` (`subroutine-registry.ts:13`) instead of its own `resolveInClaude` call. The `OutputsWrittenEntry` type moves with the reader.
- The validator-facing read path must distinguish file-missing / frontmatter-unparseable / `outputs_written` genuinely absent (three states); the promotion-facing behavior (all three → `[]`) is preserved for `shared-promotion.ts`. Implement as an extracted three-state reader with a thin permissive wrapper for promotion, or equivalent.
- Extract the comparison from `matchSubroutineOwnership` (`shared-promotion.ts:99-108`) as a shape-aware exported helper: caller passes declared shape (file vs directory, detected pre-normalization); file requires normalized equality, directory permits equality-or-containment.
- `shared-promotion.ts` re-imports all pieces; `matchSubroutineOwnership` keeps its sole-entry and distinct-ownership fallback tails (`shared-promotion.ts:113-123`), behavior byte-identical.
- Verify: `bun run hooks:typecheck`; `bun .claude/hooks/tests/test-shared-promotion-automation.ts`.

**Step 2 — Parity check in `validate-handoff-schema.ts`.**
- New `validateSubroutineOutputParity(h, entries, errors)` invoked immediately after `validateBlueprintContinuity` (~`validate-handoff-schema.ts:960`), where `canonicalSubroutines.entries` is in hand.
- Skip when `entries.length === 0` (explicit-target-only) or `h.skill` is not a registered skill (mirror the gate at `:126`).
- Per selected target: file-missing → covered by existing selected-target error, parity does not double-report; frontmatter-unparseable → structured dispatch error naming the subroutine; `outputs_written[]` genuinely absent → contributes nothing to the union.
- If the union of declared entries across all resolvable targets is empty (all genuinely absent), pass through.
- Detect each declared entry's shape from the raw path's trailing `/` before any normalization; substitute via `substituteTemplateSegments` against `h.inputs`; any surviving `[...]` segment is a structured error naming the subroutine, entry path, and unresolved key — never a skip.
- The handoff's declared output (`deliverable_path` XOR `deliverable_dir`, guaranteed at `:902-912`) must satisfy at least one union member via the shape-aware comparison. `deliverable_dir` against a file-shaped-only union is a mismatch.
- Mismatch error names the selected subroutine(s), the handoff field and value, and every substituted candidate, both sides normalized.
- Verify: `bun .claude/hooks/tests/test-validate-handoff-schema-invariants.ts` (tests for the new behavior land in Step 5).

**Step 3 — Design-time surface alignment.**
- `build-report.md`: frontmatter `outputs_written[].path` → `.spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/report.md`; body step 6 names the root-file shape explicitly ("Write `report.md` at the root of `run_path`" — no bare "under"); verification item aligned.
- `promote-deliverable.md`: frontmatter placeholder → `[client_slug]/` (trailing slash preserved); procedure step 3 validates the report at the path declared by the report-build handoff via the new `report_path` input; `HALT: REPORT_MISSING` restated against the resolved declared path; grandfather clause names the promoted tamdoma run's `report/report.md` layout as the sole promote-side exception, with the dispatch parity check not weakened for it; `report_path` added to required inputs with `source: deliverable`.
- Sweep both files for residual angle-bracket placeholders.

**Step 4 — Blueprint rows and fixture sweep.**
- `journey-strategy-audit.md`: `subroutines: ["report/build-report"]` on the report-build row, `subroutines: ["finalize/promote-deliverable"]` on the promote row; `scope: report` / `scope: promote` untouched.
- Sweep fixtures under `.claude/hooks/tests/` for report/promote-phase handoffs affected by `phase-subroutines-not-carried` and the new required `report_path` input; update touched fixtures only.
- Verify: `bun run contracts:verify`; `bun .claude/hooks/tests/test-handoff-schema-blueprint-variant.ts`.

**Step 5 — Tests, sweep, regression.**
- Add five parity cases to `test-handoff-schema-subroutine-contracts.ts`: compliant pass; drifted-subdirectory fail (`deliverable_dir: .../[client_slug]/report/` vs root-file authority); directory-shaped authority pass; unresolved-placeholder fail; multi-entry union case (documenting the accepted over-acceptance boundary). Add the unparseable-frontmatter dispatch-error case alongside.
- Full catalog sweep of `test-audit-journey-strategy/subroutines/` for downstream literals re-declaring upstream outputs: convert or record compliant; confirm the trailing-slash convention on every directory-shaped entry.
- Bounded backlink-skill finalize-pair pattern audit; findings recorded only.
- Full regression battery (below).

## Review Addendum

QA reviewer pass completed 2026-07-08.

Findings:

- No blocking contract, regression, duplication, or convention-drift findings in the reviewed worktree diff.
- Bounded backlink audit recorded: `bun run contracts:verify` still warns on `test-audit-backlink-portfolio` `outputs_written` rows lacking the expected path + description shape. This issue records those backlink warnings but does not repair backlink surfaces.
- Ambiguous checklist item left open: "All 20 existing PCC-JSA transitions still validate" does not map to a named transition validator in the inspected plan, package scripts, or test names. The narrower claims around that item were checked: no new hook was introduced, no schema version bump was visible, and the blueprint/contract/hook verification passed.

Verified:

- [x] Contract compliance for extracted registry helpers, shape-aware parity comparison, registered-skill gate, explicit-target-only parity, and promotion fallback preservation.
- [x] Design surfaces align to `[client_slug]`, root `report.md`, promote `report_path` with `source: deliverable`, and explicit report/promote blueprint `subroutines:` rows.
- [x] Regression commands completed: subroutine contract tests, handoff invariant tests, shared-promotion automation, blueprint variant test, `contracts:verify`, `hooks:typecheck`, and `hooks:verify`.
- [x] Catalog sweep confirms no residual `<client-slug>` under the Journey Strategy skill/blueprint surfaces and only promote's `outputs_written` row is directory-shaped.
- [x] Git status after verification shows no `.spec` run artifact changes and no extra files outside the implementation diff set.

Resolved during C-fix repair:

- [x] Exact "All 20 existing PCC-JSA transitions still validate" claim narrowed to the verifiable repo contract: `journey-strategy-audit.md` carries PCC-JSA-001 through PCC-JSA-020, every row remains `enforced_by: handoff-schema` / `validate-handoff-schema`, the touched report-build/promote rows are exercised by the parity and blueprint tests, no new hook was introduced, and no schema version file changed.

### Review - Codex

- Last review date: 2026-07-08
- Checked by agent: Codex
- Checker LLM: Codex (GPT-5)
- Addendum authored by: Codex
- Issue state: C-fix
- Merge readiness: not yet merge-ready
- Summary: Hook behavior and targeted regression tests are green. The C-fix repair resolved the open PCC-JSA evidence item and refreshed the stale grounding/index records; the issue is ready for independent re-check.

#### Fix Checklist
- [x] Resolve the open PCC-JSA transition validation item.
  - [x] Narrowed the item to the verifiable repo contract and recorded evidence from PCC-JSA-001 through PCC-JSA-020, the handoff-schema enforcement rows, the parity/blueprint tests, and the unchanged hook/schema surface.
- [x] Refresh implementation grounding artifacts against the post-extraction code.
  - [x] Updated `## Grounding Anchors` so helper ownership points at `subroutine-registry.ts` for `substituteTemplateSegments`, `loadSubroutineOutputsWritten`, the three-state reader, and shape-aware comparison, while `shared-promotion.ts` is described as the importer/promotion fallback surface.
  - [x] Updated `## Doc/Code Tensions` entries whose live-surface locations still cited pre-extraction `shared-promotion.ts` ownership.
- [x] Repair the stale grounding-index row for `.claude/skills/test-audit-journey-strategy/`.
  - [x] Changed the row's deliverable placeholder from `<client-slug>` to `[client_slug]` so the configured index matches the live Journey Strategy skill and blueprint vocabulary.

### Review - Claude

- Last review date: 2026-07-08
- Checked by agent: Claude
- Checker LLM: claude-fable-5
- Addendum authored by: Claude
- Issue state: C-fix
- Merge readiness: not yet merge-ready
- Summary: Implementation matches the execution brief on every step - extraction with three-state reader and shape-aware comparison, parity validator semantics, design surfaces, blueprint rows, and all six test cases verified against the live diff, with the full regression battery independently re-run green this pass. One required fix (shared with Codex's item 3): the grounding index row for the Journey Strategy skill still carries the retired `<client-slug>` dialect.

#### Fix Checklist
- [x] `.claude/docs/reference-index.md` row for `.claude/skills/test-audit-journey-strategy/` still describes the run path as `.../journey-strategy/<client-slug>/`; the leaf's single-dialect constraint retired angle brackets from these surfaces. Update the row to `[client_slug]` (same repair as Codex's index-row item).
  - [x] Re-run `bun run contracts:verify` after the edit (docs-only change; expect unchanged output).

Non-blocking observations (no fix required):
- The open "All 20 existing PCC-JSA transitions still validate" item resolves by composition: the 20 PCC-JSA rows in `journey-strategy-audit.md` are all `enforced_by: handoff-schema` at hook level and no per-transition fixture suite exists in the repo; only the report-build (PCC-JSA-018 side) and promote rows changed, and both are now exercised through real `validateHandoffSchema` runs by the new parity tests; the untouched rows ride unchanged validator lanes covered by the 51-case contract suite and 16-case invariants suite, re-run green this pass. This satisfies the evidence branch of Codex's PCC-JSA fix item - the repair pass should narrow the checklist wording to this verifiable contract and cite this analysis.
- Promotion's `matchSubroutineOwnership` now uses the shape-aware comparison, so a file-shaped `outputs_written` entry no longer matches nested targets by prefix. This is what the brief's Step 1 directed ("re-imports all pieces"), the fallback tails are byte-identical, and `test-shared-promotion-automation.ts` passes; recorded as residual strictness, not a defect.

## Regression Checklist

- [x] `bun .claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` — including the five new parity cases.
- [x] `bun .claude/hooks/tests/test-validate-handoff-schema-invariants.ts` — hook ownership/schema-version invariants unchanged.
- [x] `bun .claude/hooks/tests/test-shared-promotion-automation.ts` — promoted-root derivation for the tamdoma layout unchanged after extraction AND after placeholder normalization.
- [x] `bun .claude/hooks/tests/test-handoff-schema-blueprint-variant.ts` — blueprint rows parse and carry.
- [x] `bun run contracts:verify` — blueprint phase rows changed. Passed with recorded pre-existing backlink `outputs_written` warnings.
- [x] `bun run hooks:typecheck` and `bun run hooks:verify` after TypeScript edits.
- [x] All 20 existing PCC-JSA transitions remain routed to `validate-handoff-schema`; no new hook; no schema version bump.
- [x] Completed run artifacts unmoved; no retroactive HALT against the promoted layout.
- [x] Unregistered-skill fixtures still pass plural-subroutine structure without manifests (registered-skill gate honored).

## Rollout Notes

- The blueprint `subroutines:` rows and the required `report_path` input are breaking for any stored/replayed handoff authored before this leaf; the Step 4 fixture sweep is the containment. The completed tamdoma run is grandfathered by name and is not re-dispatched.
- Placeholder normalization changes live promotion matching behavior at the moment Step 3 lands (template match replaces sole-entry fallback); Step 1's fresh `test-shared-promotion-automation.ts` baseline is the guard. Land steps in order; do not reorder Step 3 before Step 1.

## Done Means

The report path has one authority at the run root, a drifted handoff fails dispatch with a structured error naming both normalized sides, promote validates through the handoff-declared `report_path`, and the full regression battery is green.

## Grounding Anchors

- .claude/hooks/infrastructure/subroutine-registry.ts — `resolveSubroutinePath`, `loadSubroutineInputs`, `substituteTemplateSegments`, `outputPathSatisfiesDeclaredPath`, `loadSubroutineOutputsWrittenResult`, and permissive `loadSubroutineOutputsWritten` confirmed live this pass as the helper ownership surface.
- .claude/hooks/infrastructure/shared-promotion.ts — imports the registry helpers and preserves `matchSubroutineOwnership` ownership resolution plus sole-entry/distinct-ownership fallback tails for promotion.
- .claude/hooks/validation/validate-handoff-schema.ts — `formatSubroutineFileNotFound` + registered-skill gate (`:126`), `validateBlueprintContinuity` / `phase-subroutines-not-carried` (`:153-175`), `source: 'deliverable'` manifest rule (`:209`) confirmed live this pass; XOR rules and parity insertion point per planning anchors.
- .claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md — authority surface (planning-confirmed).
- .claude/skills/test-audit-journey-strategy/subroutines/finalize/promote-deliverable.md — downstream restatement surface (planning-confirmed).
- .claude/workspaces/strategy/blueprints/journey-strategy-audit.md — `scope:`-only rows (planning-confirmed).
- .claude/workflow/orchestrator/handoff-schema.md — `deliverable_path`/`deliverable_dir` field contract (planning-confirmed).

## Doc/Code Tensions

- `loadSubroutineOutputsWritten` in `subroutine-registry.ts` intentionally collapses file-missing, unparseable-frontmatter, and genuinely-absent into `[]` for promotion; `loadSubroutineOutputsWrittenResult` preserves those states for the validator lane.
- `outputPathSatisfiesDeclaredPath` in `subroutine-registry.ts` takes declared-entry shape explicitly because normalized paths cannot recover trailing-slash directory intent after normalization.
- Review-discovered index drift repaired: `.claude/docs/reference-index.md` now summarizes `.claude/skills/test-audit-journey-strategy/` output paths with `[client_slug]`, matching the live Journey Strategy skill and blueprint vocabulary.
- Inherited from planning, still live: angle-bracket placeholders invisible to the `[key]` substituter; promote's independently-typed `REPORT_MISSING` literal; `scope:`-only blueprint rows.

## Addendum Log

- 2026-07-07 — Scaffold created during series materialization.
- 2026-07-08 — Implementation synthesis: merged both independent positions and both rebuttal addendums into this execution brief. Adopted Codex's parse-failure-is-not-empty-contract correction and shape-aware comparison; adopted Claude's `report_path` `source: deliverable` mechanism, extraction-first ordering, pre-normalization shape detection, and fixture-sweep requirement. No fork required operator escalation.
- 2026-07-08 — Operator approved the execution brief; leaf transitioned to `I-ready`.
- 2026-07-08 — QA reviewer pass recorded no blocking implementation findings, checked verified regression items, recorded bounded backlink `outputs_written` warnings as out of scope, and left the ambiguous PCC-JSA transition-count item unchecked pending a concrete validator.
- 2026-07-08 — Codex review (Codex (GPT-5)) routed the issue to `C-fix`: targeted regression tests and contract verification passed, but the PCC-JSA transition checklist item remains unresolved and grounding/index records need refresh against the live implementation.
- 2026-07-08 — Claude review (claude-fable-5) confirmed full contract compliance across all five execution steps with the regression battery independently re-run green; one required fix (grounding-index `<client-slug>` row, shared with Codex), PCC-JSA ambiguity resolved by composition as repair evidence. Composed target: `C-fix`.
- 2026-07-09 — C-fix repair updated the Journey Strategy reference-index row to `[client_slug]`, refreshed grounding anchors/doc-code tensions against the post-extraction helper ownership in `subroutine-registry.ts`, and narrowed the PCC-JSA checklist item to the verifiable 20-row `validate-handoff-schema` contract with no hook or schema-version bump.
