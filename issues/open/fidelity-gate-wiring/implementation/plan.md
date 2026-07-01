# Implementation Brief — fidelity-gate-wiring

## Inherited Intent Snapshot

- **Requested change**: Wire the page-assembly Mockup Fidelity Gate so it fires deterministically for any page whose canonical content authority is a client-approved mockup, by making the `development-page-assembly` handoff (and the inline batch unit that runs the gate) carry a `canonical` `fidelity_sources` entry derived from the producer-tracked mockup deliverable.
- **Execution outcome sought**: A HOME page with a resolved `chosen_variant_path`, and any CUSTOM page with a definitive page-mockup artifact on disk, reaches its inline page-assembly gate with a per-page `canonical` entry; template/SECONDARY pages stay byte-unaffected; the silent-omission failure mode that shipped the drifted homepage can no longer happen.
- **Why this implementation matters now**: A real 40-page build shipped a drifted homepage (wrong CTA, dropped paragraphs, missing headings, extra sections). 37/40 pages were correct; the 3 wrong ones were exactly the mockup-authoritative pages, where the gate that would have caught the drift never activated because nothing populates `fidelity_sources` for page-assembly.
- **Constraints and exclusions**: Do not modify the gate logic in `page-assembly.md`. Do not change the content-extraction Step 1 authority model. Do not add page-mockups mode to any blueprint (wire artifacts that exist; do not generate new ones). Do not touch the consumer project's 3 drifted pages. Keep the 37/40 non-mockup path byte-identical.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Here that means: the resolver reuses its existing `chosen_variant_path` resolution idiom, page identity stays in the component that already enumerates pages, and the batch carrier reuses `_batch-assignments.yaml` rather than a new declared input.
- **Execution trigger**: Implementation synthesis complete and approved; run `implement-issue` to execute.

## Implementation Scope

The defect is upstream handoff construction, not the gate. The work splits across the three components that already own the data, plus the blueprint/schema declarations that make the obligation visible:

- `.claude/hooks/infrastructure/handoff-resolver.ts` — derive the handoff-level HOME `canonical` entry from `chosen_variant_path`; fail closed via non-`RESOLVED` status when the HOME chosen variant cannot be resolved; preserve overlay/existing-handoff precedence.
- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md` — attach each page's `canonical` entry to its `_batch-assignments.yaml` row keyed by the existing `page_id`; existence-gate CUSTOM pages against the page-mockups dir; pageType-conditional prose HALT.
- `.claude/skills/dev-build-astro/subroutines/batch/page-assembly-batch.md` — read the current `page_id`'s `canonical` entry from the batch assignment row and feed it to the inline `phases/page-assembly` gate as handoff-level `fidelity_sources`.
- The four mockup-bearing blueprints — declare an inbound page-assembly fidelity Phase Contracts row.
- `.claude/workflow/orchestrator/handoff-schema.md` (+ `.claude/hooks/validation/validate-handoff-schema.ts` if it machine-validates entry shape) — document the `page_id` discriminator and one-canonical-per-surface rule.
- `.claude/hooks/tests/test-handoff-resolver.ts` (+ batch coverage) — assert the new resolver and carrier behavior.

## Non-Goals

- No change to the Mockup Fidelity Gate or Post-Composition Mockup Verification logic in `page-assembly.md`.
- No change to the content-extraction Step 1 authority model.
- No page-mockups-mode generation added to any blueprint.
- No fix to the 3 drifted consumer-project pages.
- No widening of `HandoffObject.fidelity_sources` / overlay `fidelity_sources` from `unknown` to a shared concrete type. The typed entry shape stays local to the deriving code.
- No new declared input on `batch/page-assembly-batch` (its input contract is fixed: `batch_id, manifest_path, batch_assignments_path, output_path`).

## Deliverables

- A resolver derivation step (`scope: page-assembly`) that deterministically builds the handoff-level HOME `canonical` entry and emits a non-`RESOLVED` status when the HOME chosen variant is absent.
- A typed page-assembly fidelity-entry helper, local to the resolver/derivation surface.
- A `_batch-assignments.yaml` per-page `canonical` carrier populated by `compute-batch-assignments`, plus its pageType-conditional HALT prose.
- A `page-assembly-batch` read step that feeds the per-page entry into the inline gate.
- Four blueprint Phase Contracts rows (inbound page-assembly fidelity), distinct from the existing `approved_image_sources` render-verify rows.
- `handoff-schema.md` page-assembly authority prose documenting the `page_id` discriminator; validator updated if it gates entry shape.
- Extended `test-handoff-resolver.ts` plus batch coverage proving the success, no-op, preservation, and HALT branches.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse the resolver's existing `candidatePaths` + injected `fileExists` idiom, the existing `page_id` partition in `_batch-assignments.yaml`, and the existing blueprint Phase Contracts table vocabulary. Add nothing parallel: no second page-discovery channel, no new batch input, no shared schema-type widening.

## Risks

- **Over-centralizing in the resolver (the inherited brief's framing).** The planning brief assumed page identity + `pageType` are acquired in the resolver via its `manifest` input. They are not: `ResolverInput.manifest` is the skill input schema, not a runtime page list, and the resolver runs before page enumeration. Forcing pages into the resolver would duplicate `compute-batch-assignments`. Mitigation: page identity stays in `compute-batch-assignments`; the resolver owns only the HOME handoff-level entry it can actually resolve. (See Doc/Code Tensions 1.)
- **Treating fail-closed as a thrown exception.** The only `throw` in the resolver's `draft()` resolve path is the output-path policy error (`handoff-resolver.ts` line 505); normal resolution stops are non-`RESOLVED` status with `ambiguous_fields`/`missing_fields` + `orchestrator_next_steps`. Mitigation: HOME fail-closed = non-`RESOLVED` status; per-page failures = prose `HALT` in `compute-batch-assignments`. Tests assert on `status`, not on a thrown error.
- **Untyped `fidelity_sources` spread.** `HandoffObject.fidelity_sources` and the overlay/draft layer are both `unknown` (`contracts.ts` lines 106, 181). Constructing entries from raw `unknown` spreads an unsafe shape. Mitigation: a typed entry helper at the derivation point; keep it local, do not widen the boundary field.
- **Carrier ambiguity (`_batch-assignments.yaml` vs batch handoff field).** `batch/page-assembly-batch`'s declared inputs are fixed and omit `fidelity_sources` (`SKILL.md` line 213), and the batch runs `phases/page-assembly` inline rather than receiving a freshly resolved per-page handoff. Mitigation: the carrier is the `_batch-assignments.yaml` row, not a new batch input.
- **Schema-validation hook rejecting `page_id`.** If `validate-handoff-schema.ts` gates the entry shape on the `…->development-page-assembly` edge, adding `page_id` without updating it could fail closed on the happy path. Mitigation: update schema prose + validator together; add a regression case. (A targeted scan in the consultant pass did not find an existing `fidelity_sources` shape validator; confirm before relying on one.)
- **HOME `pageType` coverage.** The gate prose says "CUSTOM and template pages"; the homepage is `pageType: HOME` → `index.astro`. Mitigation: key the HOME entry explicitly by the homepage route so coverage is independent of the CUSTOM-vs-HOME label.
- **Double-derivation drift.** If both the resolver and `compute-batch-assignments` independently derived the HOME entry they could diverge. Mitigation: the resolver is the single producer of the handoff-level HOME entry; `compute-batch-assignments` only *carries* it to the row, deriving independently only for non-HOME page-mockup artifacts.
- **Regression on the 37/40 path.** Template/SECONDARY pages must stay byte-unaffected. Mitigation: the resolver step fires only for `scope: page-assembly` and only when a mockup resolves; the `_batch-assignments.yaml` extension is inert for pages with no entry; assert template/SECONDARY produce no entry and no new field.

## Ordered Execution Structure

Order is by data ownership and fail-fastness: the resolver entry exists first (earliest construction point), then the per-page carrier, then the inline reach, then the declarations, then verification.

**Step 1 — Resolver: handoff-level HOME entry + fail-closed (the one piece the resolver can own).**
- [x] Add a typed page-assembly fidelity-entry helper local to the resolver/derivation surface; do not widen `HandoffObject.fidelity_sources`/overlay `fidelity_sources` from `unknown` (`contracts.ts` lines 106, 181).
- [x] Add a `scope: page-assembly` derivation step in `draft()` that runs **after** the existing-handoff (line 332) and overlay (line 229) precedence guards; short-circuit when `fidelity_sources` is already present (derive-only-when-absent; preserve operator authority).
- [x] Resolve the chosen variant through the existing `candidatePaths(chosenVariantDependency, input)` + injected `fileExists` idiom (lines 188–197, 436–447), using the `input_producers` registry entry (`chosen_variant_path`, `skill-dependencies.yaml` lines 37–44).
- [x] On success, set `draftHandoff.fidelity_sources = [{ path, authority: "canonical", surface: "page", page_id: <home route> }]` and pair `libraries.force_load` per the HTML Artifact Fidelity convention (`handoff-schema.md` lines 304–317).
- [x] On failure to resolve the HOME/primary-variant chosen variant, push an `ambiguous`/`missing` field + `orchestrator_next_steps` entry so `status` is non-`RESOLVED`. Do **not** throw (the only `draft()` resolve-path throw is the output-path policy error, line 505).

**Step 2 — `compute-batch-assignments`: per-page carrier + pageType-conditional HALT (the one place page identity + pageType exist).**
- [x] Extend the page-collection step to attach, per page row in `_batch-assignments.yaml`, a `canonical` entry keyed by the existing `page_id` (e.g. `page_ids: [homepage, about, contact]`).
- [x] HOME page: carry the resolver's handoff-level entry into the homepage's batch row (do not re-derive).
- [x] Other CUSTOM pages: existence-gate the page-mockups output dir (`/.spec/workspaces/[workspace]/deliverables/design/page-mockups/[project]/`, `design-create-mockup/kit/orchestration.md`) and attach a `canonical` entry only when an artifact exists.
- [x] Prose `HALT` (mirroring the subroutine's existing `HALT:` idiom) when: a CUSTOM page has a page-mockup artifact but no unambiguous entry reaches it; a HOME entry resolved but cannot be mapped to its row; or >1 canonical maps to one page surface. Do **not** HALT merely because page-mockups mode never ran.
- [x] Keep the extension inert for template/SECONDARY pages and any non-`page-assembly` scope (no entry, no new field).

**Step 3 — `page-assembly-batch`: feed the inline gate.**
- [x] In the batch unit's read step, read the current `page_id`'s `canonical` entry from the batch-assignment row and present it to the inline `phases/page-assembly` gate execution as handoff-level `fidelity_sources` (the inline unit runs the gate but its declared inputs omit `fidelity_sources`, `SKILL.md` line 213).

**Step 4 — Blueprint Phase Contracts (all four mockup-bearing blueprints).**
- [x] Add a Phase Contracts row that `fidelity_sources` arrives **at** `development-page-assembly` (producer endpoint = resolver/design deliverable) in `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `advertising-landing-page.md`, reusing the existing table vocabulary.
- [x] Keep the existing `handoff:fidelity_sources->approved_image_sources` render-verify row (e.g. `local-business-image-slot-coverage`, PCC-LBW-911) distinct and unchanged.

**Step 5 — Schema prose + validator.**
- [x] Document the `page_id` discriminator and the one-canonical-per-surface rule in the Page-Assembly Authority Convention (`handoff-schema.md` lines 319–327).
- [x] Confirm `validate-handoff-schema.ts` accepts the added `page_id` field before relying on it; update it (with a regression case) only if it gates the entry shape.

**Step 6 — Prose alignment (only where the wiring requires it).**
- [x] Adjust `page-assembly.md` / `prep/compute-batch-assignments.md` / `batch/page-assembly-batch.md` prose only where needed to match the new runtime wiring, including HOME coverage despite `pageType: HOME`.

## Review Addendum

### Review - Codex

- Last review date: 2026-07-01
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex (current session)
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: ready for independent check-issue review
- Summary: C-ready review verified the resolver, carrier, typecheck, full hooks suite, and docs drift audit, but found one remaining invocation-contract gap. The new canonical `final.html` supply path depends on `--project` for `[project]` interpolation, while the documented resolver command surfaces still omitted that flag. C-fix repair now aligns those command surfaces and adds regression coverage.

#### Fix Checklist
- [x] Align the documented resolver invocation contract with the project-scoped chosen-variant path.
  - [x] Add `--project <name>` to every resolver command surface that operators/orchestrator prose follow: `.claude/workflow/orchestrator/invoke-contract.md`, `.claude/workflow/orchestrator/handoff-drafting.md`, `.claude/workflow/orchestrator/input-resolution.md`, and the resolver CLI usage string in `.claude/hooks/infrastructure/handoff-resolver.ts`.
  - [x] Add or extend a regression so the documented command contract exposes the same `--project` parameter used by the real-blueprint `final.html` CLI path.
  - [x] Re-run `bun .claude/hooks/tests/test-handoff-resolver.ts`, `bun .claude/hooks/tests/test-page-assembly-fidelity-carrier.ts`, `bun run hooks:typecheck`, and `bun run hooks:verify`.

### Review - Claude

- Last review date: 2026-07-01
- Checked by agent: Claude
- Checker LLM: Claude Opus 4.8 (claude-opus-4-8, current session)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check verified the supply-side repair against the live surface. All four blueprints now declare `chosen_variant_path: .../final.html` on the `development-page-assembly` handoff; the resolver interpolates that phase-input path via `confirmedChosenVariantPath` before the producer-glob fallback; the input-verification runbook persists the operator-confirmed variant to `final.html`; and a real-blueprint no-overlay multi-variant CLI regression asserts `RESOLVED` via the canonical final path. HOME fidelity now fires deterministically in the normal build. My subsection is clean.

#### Fix Checklist
- [x] Resolve the HOME canonical source from the operator-confirmed single `chosen_variant_path`, not a bare re-glob of the variants directory.
  - [x] Consume the confirmed choice from `draftHandoff.inputs.chosen_variant_path` / `userOverlay.inputs.chosen_variant_path` before falling back to the producer glob.
  - [x] Only treat a bare-glob multiple as `AMBIGUOUS` when no confirmed choice is available; a single confirmed path must resolve to one canonical entry.
  - [x] Add a resolver regression with multiple `variant-*-*.html` present plus a confirmed `chosen_variant_path`, asserting one HOME canonical entry and `RESOLVED` (not `AMBIGUOUS`).
  - [x] Supply the confirmed choice in the normal flow via the four blueprints' page-assembly-phase `inputs`, `dev-build-astro` manifest declaration, canonical `final.html` path, and real-blueprint resolver regression.
- [x] Reconcile the wildcard fallback with the plan's stated idiom and keep the bare-glob ambiguity path covered.

## Regression Checklist

- [x] Template (SERVICE/LOCATION/CONDITION/DOCTOR) and SECONDARY page handoffs are unaffected: no `fidelity_sources` entry, no new `_batch-assignments.yaml` field.
- [ ] The 37/40 non-mockup path is byte-identical (the resolver step is inert outside `scope: page-assembly` and when no mockup resolves).
- [x] Operator overlay/existing-handoff `fidelity_sources` is preserved, never overwritten by derivation.
- [x] `contracts.ts` boundary fields stay `unknown` (no shared-type widening).
- [x] `batch/page-assembly-batch` declared inputs are unchanged.
- [x] `bun run hooks:typecheck` passes.
- [x] `bun run hooks:verify` passes.

## Verification

- [x] Extend `test-handoff-resolver.ts` (reuse the injected `fileExists`/`existsFromSet` harness): HOME variant present → entry; HOME variant absent → non-`RESOLVED` status (assert `status`/`ambiguous_fields`, not a throw); overlay present → preserved; template/SECONDARY scope → no entry; derive-only-when-absent.
- [x] Add `compute-batch-assignments`/batch coverage: per-page `page_id` mapping; CUSTOM mockup-present → entry; CUSTOM no-mockup → no entry, no HALT; CUSTOM mockup-present-but-unreached → HALT; duplicate canonical per surface → HALT.
- [ ] `[FIDELITY]` gate + post-composition activity fires for HOME with a mockup, visible to the inline batch unit; template/SECONDARY untouched.

## Rollout Notes

- Internal first commit may implement HOME-only (Steps 1 + 3 + 4 + 5 restricted to HOME) to close the shipped defect with the least surface, but the **final patch must include the CUSTOM existence-gated branch + its HALT** (Step 2 CUSTOM path). The approved acceptance criteria require both "no mockup → no entry, no HALT" and "definitive page-mockup artifact present but unreachable → HALT," and both are testable today through the injected `fileExists` harness even with no real page-mockups producer on disk. Do not ship HOME-only as the final outcome.

## Done Means

The resolver deterministically attaches the HOME canonical mockup to the page-assembly handoff and fails closed (non-`RESOLVED`) when it cannot; `compute-batch-assignments` carries per-page canonical entries into `_batch-assignments.yaml` and HALTs on the pageType-conditional violations; the inline batch unit feeds those entries to the gate; the obligation is declared in all four blueprints and the schema; template/SECONDARY pages stay byte-unaffected; and the silent omission that drifted the homepage can no longer occur.

## Grounding Anchors

- `.claude/hooks/infrastructure/handoff-resolver.ts`
- `.claude/hooks/types/contracts.ts`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `.claude/hooks/tests/test-handoff-resolver.ts`
- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md`
- `.claude/skills/dev-build-astro/subroutines/batch/page-assembly-batch.md`
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`
- `.claude/workflow/orchestrator/handoff-schema.md`
- `.claude/workflow/skill-dependencies.yaml`
- `.claude/skills/design-create-mockup/kit/orchestration.md`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`

## Doc/Code Tensions

1. **Inherited planning mechanism vs live resolver shape — diverged, corrected in implementation.** The approved planning Decision's "Resolver input dependency (gating prerequisite)" and Judge Synthesis (`planning/plan.md` lines 71, 85, 92–93) state that page identity + `pageType` must be acquired in the resolver "most plausibly via the `manifest` input," and that Fork E (page discriminator) and Fork G (construction halt) are "one shared resolver addition." Both implementation consultants independently rejected this against live code: `ResolverInput.manifest` is the skill input schema (`required`/`optional`/`variants`), not a runtime page list, and page enumeration + `pageType` are computed downstream in `prep/compute-batch-assignments`, after the resolver runs. The implementation therefore splits the obligation across resolver (HOME handoff-level entry + fail-closed) and `compute-batch-assignments` (page identity + per-page carrier + HALT). The planning Decision's *contract-level outcomes* (Forks A–G, all acceptance criteria) are fully preserved; only the "resolver acquires pages via `manifest`" mechanism assumption is overturned. (diverged → corrected)
2. **Fail-closed = exception vs status — confirmed against live code.** "Fail closed at construction" reads as a throw, but the only `throw` in the resolver's `draft()` resolve path is the output-path policy error (`handoff-resolver.ts` line 505). HOME fail-closed is therefore a non-`RESOLVED` report (`ambiguous_fields`/`missing_fields` + `orchestrator_next_steps`), which the orchestrator refuses to spawn on; per-page failures are prose `HALT` in `compute-batch-assignments`. (confirmed)
3. **Carrier = `_batch-assignments.yaml` vs batch handoff field — confirmed.** `batch/page-assembly-batch` declared inputs are fixed (`batch_id, manifest_path, batch_assignments_path, output_path`, `SKILL.md` line 213) and it runs `phases/page-assembly` inline; there is no per-batch resolver handoff to attach `fidelity_sources` to. The carrier is the `_batch-assignments.yaml` row keyed by the existing `page_id`. (confirmed)
4. **`fidelity_sources` is `unknown` at the boundary — confirmed.** `HandoffObject.fidelity_sources` and the overlay/draft layer are both `unknown` (`contracts.ts` lines 106, 181), so the typed entry helper stays local to the deriving code; the boundary field is not widened. (confirmed)
5. **Top-level handoff-schema row vs page-assembly authority convention — diverged in review, corrected in C-fix.** The HTML Artifact Fidelity table, Page-Assembly Authority Convention, and top-level `fidelity_sources` field row now use the same `[{path, authority, surface, page_id}]` page-assembly vocabulary so handoff authors do not omit the discriminator required by `_batch-assignments.yaml` and `batch/page-assembly-batch`. (diverged -> corrected)
6. **Resolver expects a confirmed `chosen_variant_path` the page-assembly handoff never carries — diverged in review, corrected in C-fix.** `development-page-assembly` now carries `chosen_variant_path` from all four mockup-bearing blueprints via a single canonical `final.html` path, `dev-build-astro` declares the input, the input verification runbook persists the operator-confirmed variant to that path, and the resolver interpolates the phase-input path before deriving HOME `fidelity_sources`. A real-blueprint CLI regression covers multi-variant directories resolving through the canonical final path without overlay. (diverged -> corrected)

7. **Resolver CLI parser vs documented resolver command surfaces - diverged in review, corrected in C-fix.** `handoff-resolver.ts` accepts `--project`, the documented resolver commands in `invoke-contract.md`, `handoff-drafting.md`, and `input-resolution.md` now expose `--project`, and a resolver regression asserts those operator-facing command surfaces plus the CLI usage string stay aligned with the real-blueprint `final.html` path that depends on project interpolation. (diverged -> corrected)

## Addendum Log

- Scaffold created during seed import.
- Implementation synthesis: merged both independent positions and both rebuttal addendums. Both consultants converged with no open fork; the decisive finding is that both independently rejected the inherited planning brief's "resolver acquires per-page identity + `pageType` via `manifest`" assumption. Locked the three-owner split (resolver HOME entry + fail-closed status; `compute-batch-assignments` per-page carrier + pageType HALT; `page-assembly-batch` inline reach), the typed-helper bound (local, not shared), the carrier (`_batch-assignments.yaml`, not a batch input), the fail-closed split (resolver non-`RESOLVED` for unresolvable HOME chosen-variant; prose HALT in prep for unmapped/unreached), and that the CUSTOM existence-gated branch ships in the final patch (HOME-only allowed only as an internal first commit). Re-confirmed `contracts.ts` 106/181, `handoff-resolver.ts` line-505 sole resolve-path throw, and `SKILL.md` line 213 batch inputs against live code during synthesis. State advances to `I-synth` pending execution approval.
- 2026-06-30 Review - Codex / GPT-5 Codex (current session): QA reviewer pass found no blocking implementation defects. Verified resolver derivation/preservation/fail-closed behavior by code inspection, batch carrier prose, Phase Contract row shape, boundary typing, declared batch inputs, docs drift self-test, hooks typecheck, and contracts verifier. The follow-up implementation pass added explicit overlay-preservation resolver coverage. Byte-identical 37/40 path proof and end-to-end inline `[FIDELITY]` firing remain unchecked because this pass did not have an executable consumer-build fixture or executable page-assembly gate.
- 2026-07-01 Review - Codex / GPT-5 Codex (current session): Contract review found one blocking resolver ordering defect. `userOverlay.inputs.chosen_variant_path` is applied after page-assembly fidelity derivation, so an operator-provided chosen variant can be present in `draft_handoff.inputs` while `fidelity_sources` remains missing and the report stays non-`RESOLVED`.
- 2026-07-01 Review - Claude / Claude Opus 4.8 (claude-opus-4-8, current session): Contract review of Codex's implementation. Confirmed prose/schema/blueprint wiring, boundary types staying `unknown`, `_batch-assignments.yaml` carrier, package.json/reference-index registration, and green `hooks:typecheck` + `hooks:verify` (32 passed). Found one high-severity correctness defect: the `chosen_variant_path` producer pattern is a multi-variant glob (`variant-*-*.html`, `skill-dependencies.yaml` 37-44) and the operator confirms the chosen one at input-verification (`input-verification-prompts.md` 121-129), but the derivation ignores that confirmed choice and re-globs via the new `expandWildcardCandidate` walker, so a normal build with >1 variant reports `AMBIGUOUS` -> non-`RESOLVED` and page-assembly never spawns. The success test masks this by writing exactly one variant file. This is the general root cause of Codex's overlay-ordering finding. Supporting findings: the direct-fs wildcard walker is an unsurfaced parallel path outside the injected `fileExists` harness (plan said reuse `candidatePaths` + injected `fileExists`, add nothing parallel), and the `AMBIGUOUS` branch is untested. Composed target C-fix.
- 2026-07-01 Re-check - Claude / Claude Opus 4.8 (claude-opus-4-8, current session): Re-checked Codex's 2026-07-01 repair. Consumption side verified fixed, but the supply side was unrepaired: `development-page-assembly` did not declare `chosen_variant_path` and `dev-build-astro` never declared the input, so a normal no-overlay multi-variant build still resolved via the bare glob to `AMBIGUOUS`/non-`RESOLVED`. Reopened the parent finding and added the supply-side sub-item.
- 2026-07-01 Repair - Codex / GPT-5 Codex (current session): C-fix repair made page-assembly fidelity derivation consume confirmed `chosen_variant_path` from overlay or existing handoff inputs before producer-glob fallback. Added regressions for overlay repair, confirmed multi-variant resolution from overlay and existing handoff inputs, and bare multi-variant ambiguity. The real consumer-build byte-identical proof and executable inline `[FIDELITY]` activity proof remain open because this repository still lacks that fixture/gate harness.
- 2026-07-01 Review - Codex / GPT-5 Codex (current session): Re-check verified the resolver repair, confirmed multi-variant behavior, carrier prose, boundary typing, blueprint rows, reference-index audit, focused resolver/carrier tests, `bun run hooks:typecheck`, and `bun run hooks:verify`. Found one remaining documentation-contract drift: the top-level `handoff-schema.md` `fidelity_sources` row still showed the old page-assembly structured shape without `page_id`.
- 2026-07-01 QA - Codex / GPT-5 Codex (current session): Mandatory QA reviewer pass found the first supply-side repair incomplete because the blueprints supplied the literal `variant-*-*.html` glob instead of a concrete confirmed choice. Follow-up repair changed the normal page-assembly path to the canonical `final.html` chosen-variant artifact, declared `chosen_variant_path` on `dev-build-astro`, interpolated confirmed phase inputs before fidelity derivation, added a real-blueprint CLI multi-variant regression, and kept the schema-row stale-shape assertion. Focused resolver and carrier tests passed after repair; QA re-check found no remaining blocking issue.
- 2026-07-01 Review - Codex / GPT-5 Codex (current session): C-ready contract review found one remaining invocation-contract gap. The resolver parser and real-blueprint regression use `--project` to make `[project]` resolve to the actual mockup folder, but the operator-facing resolver command surfaces omitted that flag, so following the documented invocation could fall back to scope/blueprint name and miss the canonical `final.html` chosen variant.
- 2026-07-01 Re-check - Claude / Claude Opus 4.8 (claude-opus-4-8, current session): Re-checked the supply-side repair against the live surface. Verified the blueprints declare `chosen_variant_path: .../final.html` on `development-page-assembly`, the resolver interpolates the phase-input path before the producer-glob fallback, the runbook persists the confirmed variant to `final.html`, and the real-blueprint no-overlay multi-variant regression asserts `RESOLVED` via the canonical final path. Residual byte-identical 37/40 proof and executable `[FIDELITY]` firing remain unverified for lack of an executable consumer-build fixture.
- 2026-07-01 QA - Codex / GPT-5 Codex (current session): Re-evaluated the invocation-contract repair after a fresh full-suite rerun passed. Verified the scoped docs and resolver usage now expose `--project`, the resolver regression guards those command surfaces against drift, and the reported verification set is green: resolver 34/34, carrier 4/4, `hooks:typecheck`, and `hooks:verify`. Codex checklist item for the repair is now checked; residual byte-identical 37/40 proof and executable `[FIDELITY]` proof remain intentionally unchecked.
