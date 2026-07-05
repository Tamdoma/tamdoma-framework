# Implementation Plan

Status: Approved; execution is next.

## Inherited Intent Snapshot

- Requested change: implement the approved planning decision — one new `phases/whole-skill-mockup-refine` subroutine in `design-create-mockup` that turns the chosen variant plus the pulled Lens annotations snapshot into the canonical `final.html`, a homepage-scoped content write-back, and an appended `_applied-annotations.json` round block.
- Execution outcome sought: an operator hands the skill a chosen variant and a pulled snapshot and gets back `final.html` at the blueprints' existing `chosen_variant_path`, consistent content deliverables, and a manifest of exactly what was applied — repeatably across loop rounds, with the contract deterministically verified by a fixture runner in the repo gate chain.
- Why this implementation matters now: blueprints already consume `chosen_variant_path .../final.html` but nothing produces it, and leaf 04's batch resolve depends on the manifest contract this leaf defines.
- Constraints and exclusions: see `planning/plan.md` `## Constraints And Exclusions` — never regenerate variants, preserve layout identity, input is the lens pull artifact shape, no Lens API work, no blueprint edits (leaf 05).
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Concretely: one new subroutine file, four bounded SKILL.md edits, one fixture runner reusing the existing coverage library — no new skill, no helper runtime library for the subroutine, no prep/batch/finalize split.
- Execution trigger: operator approves this synthesized plan; leaf advances to I-ready.

## Implementation Scope

- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md` (new — the refine procedure as an LLM-executed prose contract).
- `.claude/skills/design-create-mockup/SKILL.md` (bounded registration edits only).
- `.claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts` (new — deterministic artifact-contract runner; the skill's `scripts/` folder exists and is empty).
- `.claude/skills/design-create-mockup/test/refine-fixtures/` (new fixture corpus).
- `package.json` (`test:mockup-refine` script + `framework:verify` chain append).

## Non-Goals

Inherited from `planning/plan.md`: no Lens API interaction, no variant-set regeneration, no non-homepage content changes, no blueprint edits, no auto-resolution of ambiguity, no general content rewriting. Implementation-added: no helper TypeScript library for the subroutine itself (the procedure stays prose); no golden-file byte comparison of `final.html` in the fixture runner; no rewording of existing SKILL.md rules-table rows or routing branches.

## Deliverables

1. `subroutines/phases/whole-skill-mockup-refine.md` mirroring the `whole-skill-page-mockups.md` skeleton (`.claude/skills/design-create-mockup/subroutines/phases/whole-skill-page-mockups.md`).
2. SKILL.md registration: dispatch-table row; local-planning third branch (`chosen_variant_path` + `annotations_path` present, `composition_maps_path` absent — the current `NEEDS_CLARIFICATION` gap); `annotations_path` optional input with the round-N `chosen_variant_path = final.html` re-entry note; version `3.0.0` → `3.1.0`; one Universal Rules row (one-shared-string parity, owner `phases/whole-skill-mockup-refine`) and one Prohibited Operations row (layout redesign under refine).
3. Pinned fingerprint recipe, stated in the subroutine contract and implemented in the fixture runner: SHA-256 over canonical JSON (sorted keys, no insignificant whitespace) of `{comment, targetType, target}`, excluding volatile fields (`status`, `updatedAt`, `resolvedAt`, `pageTitle`) (`integrations/lens/shared.ts`; `C:/Code/tamdoma-lens/packages/shared/src/types.ts`). `replacement_image(s)` live inside `target`, so image swaps are covered without a special case.
4. Fixture corpus + `scripts/verify-refine-fixtures.ts` runner, wired as `test:mockup-refine` in `package.json` and appended to the `framework:verify` chain, matching the existing `validators:verify-mockup-coverage-fixtures` registration pattern (`package.json`).
5. `meta-update-skill-subroutines` Phase Contracts impact gate run against both blueprint families' hard-pinned `design-create-mockup` phases, with the expected no-blueprint-change outcome recorded.

## Risks

- **False determinism in the fixture story (highest).** If assertions stay prose, acceptance criteria 3/4/7 are unverifiable — the only existing verifier (`verify/mockup-content-coverage`) guards writer→HTML only and cannot see manifest schema, append semantics, re-entry routing, or the HTML→content parity direction (`.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md`). Mitigation: the runner is a required deliverable, not a contingency.
- **Parity-normalization drift.** A hand-rolled second matcher would eventually disagree with the coverage library. Mitigation: the runner imports `_shared/libraries/mockup-paragraph-coverage/scripts/lib/` (normalizer + matcher); if the lib surface is not cleanly importable, extend the lib — never fork the logic.
- **Fingerprint recipe divergence.** The subroutine prose and the runner must state/implement the identical recipe; the runner is the recipe's executable owner and validates the manifest's recorded fingerprints — it does not become a parallel refine engine.
- **Corrupted deliverable folder on re-entry.** `final.html` present with no `_applied-annotations.json` beside it must HALT (manually produced or half-written folder); silently starting round 1 against an already-refined base would mis-route every subsequent fingerprint diff.
- **Blueprint drift.** Both blueprint families already consume `chosen_variant_path .../final.html`; refine must produce that existing file, never a parallel output path (`.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`).
- **SKILL.md regression.** Non-empty `handoff.subroutines` must still execute exactly the listed targets in order, with no substitution (`.claude/workflow/skill-shape-contract.md`); existing Universal Rules, Prohibitions, and routing branches stay byte-identical.
- **Gate-chain cost.** `framework:verify` is already a long chain; the runner must stay fast — pure file assertions, no browser, no network.

## Ordered Execution Structure

Practical order (no heavy dependency ceremony): author the subroutine, register it, add fixtures + runner, then verify narrow → broad.

### A. Author `subroutines/phases/whole-skill-mockup-refine.md`

Mirror the `whole-skill-page-mockups.md` skeleton exactly: frontmatter (name, parent_skill, version "1.0.0", inputs/outputs), Purpose with the leaf-static declaration, Bundled Phase Order, numbered Process, Return block (`DONE\nLog: [...]`).

- [x] Step 0 (BLOCKING): handoff load, `handoff-v1` validation, extract `log_path` and deliverable dir — verbatim pattern from the sibling (`HALT: MISSING_INPUT` / `HALT: INVALID_HANDOFF`).
- [x] Step 1 (BLOCKING): input validation with HALT codes — chosen variant exists among produced variants, or is `final.html` on re-entry **only when a prior `_applied-annotations.json` exists beside it** (`final.html` without manifest → HALT, corrupted folder); annotations artifact parses (`HALT: INVALID_ANNOTATIONS_ARTIFACT`); `content_path` writer manifest resolves; design tokens resolve. Required inputs: `chosen_variant_path`, `annotations_path`, `content_path`, `output_path`, `design_system_path`. `pages` is not a required input — page identity is fixed by `chosen_variant_path` and the writer manifest; accept it as optional advisory only.
- [x] Step 2: load annotations; normalize both target shapes (framework element/text/page union; live `kind`-discriminated text `exact`/`prefix`/`suffix` and element `css_selector`/`xpath`/`attrs`/`old_content`) into one internal record — id, pageUrl, requested-edit kind, resolved locator, replacement images, comment; later steps consume only that record. Load all prior manifest round blocks; compute fingerprints per the pinned recipe.
- [x] Step 3: page-scope filter — map each annotation's `pageUrl` to the chosen base; non-matching → `out_of_scope`, recorded, never applied, never silently dropped.
- [x] Step 4: re-entry diff — known id + identical fingerprint → `already_applied`; known id + changed fingerprint → `needs_operator` with both fingerprints recorded; never re-apply.
- [x] Step 5: classification — `design` (including `replacement_image(s)`: media swap via hosted URL) / `content` / `ambiguous` → `needs_operator`; out-of-contract requests (new sections, reordering) → `needs_operator`; non-resolving locators → `needs_operator` with the locator quoted.
- [x] Step 6: apply design edits to a copy of the base HTML; layout identity (same section inventory, same order) stated as a prohibition.
- [x] Step 7: content edits — resolve the paired deliverable from the writer manifest per-unit `path`; derive one accepted replacement string per edit; write it into the HTML copy and into the deliverable's content region before `<!-- METADATA -->` in the same step, preserving frontmatter, `<!-- section: {id} -->` markers, heading hierarchy, and section order (`.claude/skills/write-content/kit/contracts.md`). Prohibition: no pass rewrites either surface afterward without re-syncing both.
- [x] Step 8: write `final.html` at `chosen_variant_path`; append the round block to `_applied-annotations.json` (round number, base file, snapshot timestamp, filter results, ids, fingerprints, snake_case dispositions, touched files, section ids); create the file on round 1.
- [x] Step 9: render the operator checkpoint list from the just-written manifest's `needs_operator` entries — one source of truth, two surfaces.
- [x] Step 10: run `test-verify/verify/mockup-content-coverage` against the refined pairing; failure is a HALT, not a warning.
- [x] Final: execution log to `handoff.outputs.log_path` (Summary / Deliverables / Decisions / Handoff Notes).
- [x] Prohibition-level rules stated in the contract: layout identity; one-shared-string parity; never re-apply on changed fingerprint; never silently drop an annotation.
- [x] Pin the fingerprint recipe verbatim in the contract, citing the runner as its executable owner.

### B. Register in SKILL.md

- [x] Dispatch-table row for `phases/whole-skill-mockup-refine`.
- [x] Local-planning third branch: refine when `chosen_variant_path` + `annotations_path` present and `composition_maps_path` absent; the two existing branches untouched.
- [x] `annotations_path` optional input with the round-N `final.html` re-entry note; reuse `content_path` — no parallel input vocabulary.
- [x] Version `3.0.0` → `3.1.0` (additive route).
- [x] One Universal Rules row (shared-string parity) and one Prohibited Operations row (layout redesign under refine); existing rows byte-identical.
- [x] Preserve explicit dispatch: non-empty `handoff.subroutines` still executes exactly the listed targets in order.
- [x] Run the `meta-update-skill-subroutines` Phase Contracts impact gate against both blueprint families; record the no-blueprint-change outcome.

### C. Fixtures + deterministic runner

- [x] Fixture corpus at `test/refine-fixtures/`: a fixture chosen variant; a fixture writer manifest + one homepage content file; a round-1 snapshot covering design, content, ambiguous, out-of-scope, replacement-image, and non-resolving cases; a round-2 snapshot with one unchanged known id and one changed-fingerprint known id; the patched-content fixture.
- [x] `scripts/verify-refine-fixtures.ts`: asserts manifest round-block schema, snake_case disposition enum, append-per-round semantics, fingerprint recipe (validating recorded fingerprints), re-entry routing, unchanged variant sources, and shared-string parity via the mockup-paragraph-coverage lib. Contract-outcome assertions only — no golden-file byte comparison of `final.html`, no simulation of the LLM's visual edit judgment.
- [x] `package.json`: add `test:mockup-refine`, append to the `framework:verify` chain.

### D. Verification and regression

- [x] `bun run skills:scan --json` passes post-registration.
- [x] Scoped `git diff` proof: variant-generation subroutines and existing SKILL.md dispatch rows/rules rows byte-identical.
- [x] `bun run test:mockup-refine` passes.
- [x] `bun run hooks:typecheck` passes.
- [x] `bun run framework:verify` passes as the closing broad gate.

## Review Addendum

### Review - Claude

- Last review date: 2026-07-05
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Implementation on `worktree-mockup-refine-mode` (13 files, all in the plan's deliverable set) satisfies every A/B/C/D contract item and the regression checklist; gates re-run independently (test:mockup-refine, skills:scan, hooks:typecheck) all green and scoped diffs confirm sibling subroutines, the coverage lib, `verify/mockup-content-coverage`, and both blueprint families byte-identical. No findings.

#### Fix Checklist

None — no required fixes. Residual risk (accepted, non-blocking): the runner cannot assert LLM-executed clauses (Step 1 HALTs, Step 10 coverage invocation, layout identity of `final.html`), and an empty fixture directory would pass silently, matching the existing coverage-runner pattern.

## Regression Checklist

- [x] Existing variant-generation subroutines (`whole-skill-homepage-variants`, `whole-skill-page-mockups`) byte-identical.
- [x] Existing SKILL.md routing branches, Universal Rules rows, and Prohibited Operations rows byte-identical; only additions in the diff.
- [x] Explicit `handoff.subroutines` dispatch behavior unchanged (non-empty list → exactly those targets, in order).
- [x] `verify/mockup-content-coverage` contract untouched (invocation, not modification).
- [x] `validators:verify-mockup-coverage-fixtures` and every existing `framework:verify` gate still pass after the chain append.
- [x] No blueprint file changes (leaf 05 owns wiring); impact-gate outcome recorded instead.

## Rollout Notes

Additive, repo-internal change: a new route in an existing skill plus a new repo gate. No live-project deliverables are touched by shipping this leaf; behavior activates only when a handoff supplies `annotations_path`. The `framework:verify` chain grows by one fast file-assertion gate. If the fixture runner proves unstable, narrow its assertion set before weakening the subroutine contract — the contract is the product; the runner guards it.

## Done Means

`whole-skill-mockup-refine` is authored and registered, `skills:scan` and `framework:verify` pass with the new `test:mockup-refine` gate green, fixtures prove the manifest/re-entry/parity contracts across two rounds, and existing variant behavior is byte-identical — leaving the leaf ready for C-ready checking.

## Grounding Anchors

- `.claude/skills/design-create-mockup/SKILL.md`
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-page-mockups.md`
- `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md`
- `.claude/skills/write-content/kit/contracts.md`
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/` (lib, `verify-fixtures.ts`)
- `.claude/skills/_shared/subroutines/targeted/apply-change.md`
- `.claude/workflow/skill-shape-contract.md`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `integrations/lens/shared.ts`
- `C:/Code/tamdoma-lens/packages/shared/src/types.ts` (live Lens product source, operator-provided parallel checkout)
- `package.json`

## Doc/Code Tensions

- Inherited from planning (still live): blueprints consume `chosen_variant_path .../final.html` with no producer — this leaf closes that gap; the blueprint Phase 3b flat content path vs the `write-content` File Naming Contract is resolved by manifest/handoff resolution, never a hardcoded string; the framework `LensAnnotation` union vs the live `kind`-discriminated product shape is resolved by the Step 2 normalize-once rule, and the framework summary-formatter mismatch stays flagged for the series, outside this leaf.
- Implementation grounding pass: SKILL.md `version: "3.0.0"` confirmed live, so the plan's `3.1.0` bump is accurate; the `package.json` fixture-runner registration pattern (`validators:verify-mockup-coverage-fixtures` → `framework:verify` chain) confirmed live. No new tension observed.

## Addendum Log

- 2026-07-02: Scaffold created during wire-lens-review series materialization.
- 2026-07-05: Implementation synthesis: merged both independent positions and both rebuttal addendums into this execution brief; all deltas resolved (mandatory fixture runner, pinned fingerprint recipe, `final.html`-without-manifest HALT, `pages` demoted to optional advisory, explicit-dispatch and blueprint-drift regression items adopted); no user choice required.
- 2026-07-05: Operator approved the synthesized plan; leaf transitioned I-synth → I-ready.
- 2026-07-05: Implementation completed in worktree `mockup-refine-mode` with QA reviewer pass (no blocking findings). All A/B/C/D checklists and the regression checklist verified; `framework:verify` green with the new `test:mockup-refine` gate as its closing link. Impact gate: both blueprint families' pins untouched — no blueprint change. QA noted (non-blocking): runner cannot assert LLM-executed clauses (Step 1 HALTs, Step 10 invocation, layout identity of final.html); zero-fixture silent pass matches the existing coverage-runner pattern; two reference-index rows added as a required consequence of the `docs:audit-drift` gate.
- 2026-07-05: Contract review by agent Claude (Checker LLM: Claude Fable 5, claude-fable-5): no findings. Independently re-ran `test:mockup-refine`, `skills:scan --json`, and `hooks:typecheck` in the worktree (all green); verified via `git diff main...HEAD` that the branch touches only the 13 planned files and that sibling variant subroutines, the mockup-paragraph-coverage lib, `verify/mockup-content-coverage`, and both blueprint workspaces are byte-identical; confirmed the fingerprint recipe in the subroutine prose matches `annotationFingerprint` in the runner exactly. Verdict: merge-ready, awaiting operator approval; phase held at C-ready (no transition). Worktree issue-folder copy of this plan remains an inert pre-approval snapshot per the control-root artifact convention.
