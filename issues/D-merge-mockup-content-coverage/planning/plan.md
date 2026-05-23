# Planning Plan: Mockup Content Coverage

## User Intent Snapshot

**Requested change:** Convert `design-create-mockup`'s Universal Rule "Content completeness" from a subroutine-owned, `data-section`-bound paragraph census into a markup-agnostic phase-boundary verifier that runs regardless of which dispatch path the skill executes.

**Outcome sought:** When the design phase completes, every writer paragraph appears in the produced mockup (variant HTML files or page mockup HTML files), with the only exception being paragraphs marked for skip by an explicit suppression marker in the writer file. Losses cannot ship silently; the orchestrator blocks at the design-phase checkpoint when coverage fails.

**Why this matters now:** A consumer-project run produced a homepage mockup with nine writer passages absent. Per-phase logs reported success. The losses were caught only by a manual operator-initiated writer→mockup diff at the checkpoint gate. The existing rule (`SKILL.md` Universal Rules row "Content completeness" plus paragraph census steps in `build/variant-builder` Step 9.5, `finalize/variant-assembler` Step 6, `build/page-builder` Step 6, and `finalize/page-assembler` Step 5) is bound to specific subroutine owners and depends on the `data-section` markup convention. Any dispatch path that skips those owners, or any mockup HTML that uses different sectioning, bypasses the rule.

**Constraints and exclusions:**
- No LLM-judgment-based content equivalence; text-similarity / substring matching only.
- No posttool hook firing on every mockup `Write`/`Edit`. Rejected as too rigid for iterative design work.
- No changes to writer content file format beyond the additive suppression marker.
- `data-section` remains as an internal helper but stops being load-bearing for coverage.
- Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Decision trigger:** Synthesized `plan.md` is approved and ready for implementation when both consultants converge on (or the synthesis arbitrates) the verifier home (peer skill vs `test-verify` subroutine), the markup-agnostic extraction algorithm, the suppression-marker syntax shape, and the blueprint-wiring approach.

## Scope

1. New shared library at `.claude/skills/_shared/libraries/mockup-paragraph-coverage/` (or equivalent) housing the deterministic writer-paragraph-extraction algorithm, mockup-text-extraction algorithm, suppression-marker grammar, and match rules. Fixture-tested.
2. New phase-boundary verifier subroutine in `test-verify` (`subroutines/verify/mockup-content-coverage.md`) or new peer test skill, advertised by `test-verify/SKILL.md` if hosted there. The verifier reads a writer content directory and a mockup deliverable directory, runs the coverage check pair-by-pair, and emits PASS/FAIL with grouped, line-numbered findings.
3. Rebound enforcement surface in `.claude/skills/design-create-mockup/SKILL.md`: Universal Rules row "Content completeness" no longer lists `build/variant-builder`, `build/page-builder`, and `finalize/variant-assembler` as the executable owners. The Final Verification section names the verifier path.
4. Suppression-marker syntax: `<!-- mockup-skip: <reason> -->` on its own line immediately above a writer paragraph. Empty reason fails the verifier.
5. Blueprint phase manifests that wire `design-create-mockup` insert a sibling `test-verify` phase immediately after, with `subroutines: ["verify/mockup-content-coverage"]`.
6. `.claude/docs/phase-lifecycle.md` "Common placements" list adds: "after every `design-create-mockup` phase".
7. `.claude/docs/reference-index.md` updated for the new shared library row, the updated `test-verify` row, and any `design-create-mockup/SKILL.md` Related Docs change.

## Non-Goals

- Replacing the existing in-skill paragraph census Steps. They may be repositioned as build-time self-checks (advisory) but the verifier is the authoritative phase-boundary enforcement; deciding whether to keep, simplify, or delete the in-skill steps is decided during synthesis.
- Reformatting writer deliverables. Only the suppression marker is additive.
- Semantic equivalence detection.
- Hook-layer enforcement on mockup file writes.
- Replacing the `data-section` attribute convention itself. It stays as an internal helper for content density splitting.

## Deliverables

1. `.claude/skills/_shared/libraries/mockup-paragraph-coverage/INDEX.md` — algorithm doc, normalization rules, suppression-marker grammar.
2. `.claude/skills/_shared/libraries/mockup-paragraph-coverage/fixtures/` — known-pass, known-fail, suppression-honored, empty-reason-fail, and markup-agnostic (no `data-section`) cases.
3. `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.ts` (or equivalent) — fixture verification script wired into a framework `package.json` script.
4. `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md` — new verifier subroutine following the existing 4-line stanza shape used by `verify/content-writing-coverage` and `verify/render-coverage`.
5. `.claude/skills/test-verify/SKILL.md` — `## Subroutines` table updated with the new entry; description string updated.
6. `.claude/skills/design-create-mockup/SKILL.md` — Universal Rules row rebound, Final Verification section references the verifier, suppression-marker syntax documented at the contract surface.
7. `.claude/docs/phase-lifecycle.md` — common-placements bullet added.
8. `.claude/docs/reference-index.md` — three rows updated (new shared library row, updated `test-verify` row purpose, updated `design-create-mockup` Related Docs).
9. Blueprint phase manifest edits — every blueprint that wires `design-create-mockup` gains a sibling `test-verify` phase using `verify/mockup-content-coverage`.

## Inputs Reviewed

- Imported seed report: `issues/P-draft-mockup-content-coverage.md`.
- `.claude/skills/design-create-mockup/SKILL.md` (Universal Rules, Prohibited Operations, Subroutines catalog, Final Verification).
- `.claude/skills/design-create-mockup/subroutines/build/variant-builder.md` (Step 8 `data-section` naming, Step 9.5 paragraph census).
- `.claude/skills/design-create-mockup/subroutines/build/page-builder.md` (Step 6 step 15 `data-section` requirement, validation paragraph census).
- `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md` (Step 6 census grep using `data-section`).
- `.claude/skills/design-create-mockup/subroutines/finalize/page-assembler.md` (Step 5 census grep using `data-section`).
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-homepage-variants.md` (paragraph census listed in validation checklist).
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-page-mockups.md` (Step 8 "writer content represented without dropped paragraphs" — currently unenforced beyond skill log).
- `.claude/skills/design-create-mockup/subroutines/targeted/apply-change.md` (no census at all; relies on parent skill principles).
- `.claude/skills/_shared/subroutines/targeted/apply-change.md` (shared focused-change skeleton; no coverage hook).
- `.claude/skills/test-verify/SKILL.md` and `subroutines/verify/*.md` (existing coverage-subroutine pattern: `content-writing-coverage`, `content-extraction-coverage`, `render-coverage`, `component-coverage`, `css-output-coverage`, `remediation-coverage`).
- `.claude/workflow/skill-shape-contract.md` (mode-independent dispatch, omitted-target local planning, Universal-Rule enforcement guidance).
- `.claude/docs/phase-lifecycle.md` (common placements; explicit "test-verify phase right after the work phase" pattern).
- `.claude/docs/reference-index.md` (the lookup map for all touched files).
- `.claude/docs/validation.md` (referenced for hook-layer interaction expectations).

## Findings

1. **The framework already has a phase-boundary verifier home.** `test-verify` is "for deterministic cross-references, not open-ended review" and currently ships five sibling coverage subroutines using identical input shape (`phase_handoff_path`, optional `previous_phase_handoff_path`, PASS/FAIL with citations). The new verifier slots in here with no new skill scaffold cost.
2. **Phase-lifecycle.md already endorses the pattern.** It explicitly states: "If a blueprint needs semantic or fidelity checks, it inserts a separate `test-verify` phase right after the work phase that produced the risky output." Common placements already include "after content writing" and "after rendered page assembly". Adding "after every `design-create-mockup` phase" is the documented next step.
3. **The existing in-skill census is markup-conditional.** Both `finalize/variant-assembler` Step 6 and `finalize/page-assembler` Step 5 count `<p>` per `data-section` attribute. A mockup HTML without `data-section` attributes yields zero source-sections detected → the census passes vacuously. This is the seed report's "silently bypassable" surface.
4. **Subroutine-owned binding is the structural defect.** The Universal Rule lists `build/variant-builder`, `build/page-builder`, `finalize/variant-assembler` as executable owners. `targeted/apply-change` (advertised in the SKILL.md catalog) carries no census. Any future dispatch mode added to the catalog must also be re-bound — the contract leaks every new owner.
5. **The seed's suppression-marker syntax is sound.** `<!-- mockup-skip: <reason> -->` is a standard HTML comment, lives in the markdown writer file at paragraph boundaries, is parsable with deterministic regex, persists across runs, and is operator-discoverable when grepping the writer file. Empty reason → FAIL is the explicit-logged-decision rule.
6. **Text-similarity matching is tractable without LLM judgment.** Writer markdown → paragraph list by splitting on blank lines, skipping front matter, headings, code blocks, list items without prose. Mockup HTML → normalized text corpus by stripping `<script>`, `<style>`, comments, then collecting text content from text-bearing elements (`p`, `h1`-`h6`, `li`, `blockquote`, `dt`, `dd`, `td`, `th`, `figcaption`, `button`, anchor text). Normalization: collapse whitespace, lowercase, strip leading/trailing punctuation. Match each writer paragraph as a normalized substring of the mockup corpus.
7. **The verifier serves both dispatch modes.** Variant mode produces N variant HTML files from one writer content directory; every variant must pass coverage independently. Page-mockup mode produces one HTML per page type, each matched to its page's writer content file. The verifier accepts a `(writer_dir, mockup_dir)` handoff and iterates the produced files.
8. **`apply-change` is a real residual gap.** Even with the phase-boundary verifier, an operator-improvised bounded edit can drop a paragraph. The fix is two-pronged: (a) blueprint phases that wire `apply-change` for mockups also wire the verifier after, and (b) the `design-create-mockup/SKILL.md` validation contract names the verifier as the post-edit acceptance gate when used outside a blueprint phase.
9. **The orchestrator already supports per-paragraph operator override at the checkpoint.** A FAIL emits a per-paragraph report. The operator either adds a `mockup-skip` marker with reason (re-runs the verifier; the marker persists in the writer file as an audit trail) or records a checkpoint-approval-block override. The override is logged, not silent.
10. **Doc/code tensions exist.** The SKILL.md `description` advertises only the variant exploration flow ("Creates multiple homepage variants different styles"). It also exposes a page-mockups mode and is reachable via operator-improvised dispatch. The descriptor understatement contributes to operators picking dispatch paths that bypass the rule bindings.

## Decision Framing

**Decision 1: Verifier home.**

- Option A — New `test-verify` subroutine `verify/mockup-content-coverage`.
- Option B — New peer test skill (e.g., `test-mockup-content-coverage`).
- Recommendation: A, on three grounds: `test-verify`'s purpose statement, common-placements doctrine in `phase-lifecycle.md`, and the existing 4-line-stanza pattern that the new check fits without modification.

**Decision 2: Shared library placement.**

- Option A — `.claude/skills/_shared/libraries/mockup-paragraph-coverage/`.
- Option B — Skill-local under `test-verify/libraries/`.
- Recommendation: A. The library will be consumed by the verifier today and may be consumed by `design-create-mockup` itself tomorrow if the in-skill census is unified to use the same algorithm. Shared placement avoids a future move.

**Decision 3: Status of the existing in-skill census.**

- Option A — Delete in-skill census Steps (variant-builder 9.5, variant-assembler 6, page-builder validation, page-assembler 5).
- Option B — Keep as build-time advisory; verifier is the enforcement surface.
- Option C — Refactor in-skill steps to call the shared library, dropping their `data-section` dependency.
- Recommendation: B for the first pass (lowest blast radius). C is a follow-up DRY pass once the verifier ships. Both consultants should test their position here.

**Decision 4: Suppression-marker enforcement strictness.**

- Empty reason → FAIL is mandatory per the seed.
- Open question: does the verifier impose a minimum reason length / require non-trivial text? Seed report does not require this. Recommendation: keep the rule as "non-empty after trim" only. Trivial reasons are auditable in the checkpoint log; bar against gaming raises false-positive risk and adds judgment.

**Decision 5: Verifier output shape.**

- The verifier must return PASS or FAIL with citations per the existing `test-verify` contract. Findings should be grouped as `writer_paragraph → matched_mockup_excerpt | MISSING | SKIPPED:<reason>`. Recommendation: extend the existing 4-line-stanza pattern; output goes to `handoff.outputs.log_path`.

## Detailed Checklist

### A. Shared library

- [ ] Create `.claude/skills/_shared/libraries/mockup-paragraph-coverage/` directory.
- [ ] Author `INDEX.md` documenting the algorithm, normalization rules, suppression-marker grammar, exit semantics, and binding contract.
- [ ] Author `extract-writer-paragraphs.md` — canonical markdown→paragraph-list algorithm (skip front matter, headings, fenced code blocks, list items without prose; preserve order; carry source line numbers; honor `mockup-skip` markers; fail-fast on empty reason).
- [ ] Author `extract-mockup-text.md` — canonical HTML→normalized-text algorithm (strip `<script>`, `<style>`, HTML comments; collect text from text-bearing elements; collapse whitespace; lowercase).
- [ ] Author `match-rules.md` — match rules and normalization contract (substring match against the normalized mockup corpus; document false-positive/false-negative risks; document the punctuation-stripping rule and minimum paragraph length below which a writer paragraph is treated as non-prose and excluded).
- [ ] Author fixtures under `fixtures/`:
  - [ ] `known-pass/` — writer with N paragraphs, mockup contains all N.
  - [ ] `known-fail/` — mockup missing one writer paragraph; expected FAIL with the specific paragraph.
  - [ ] `suppression-honored/` — writer has `mockup-skip: keep-out` marker; verifier passes with the skipped paragraph reported.
  - [ ] `empty-reason-fail/` — writer has `mockup-skip:` with no reason; verifier FAILs at marker validation.
  - [ ] `markup-agnostic/` — mockup contains no `data-section` attributes; verifier still detects coverage correctly.
  - [ ] `apply-change-residue/` — mockup HTML edited by `apply-change` is missing a paragraph; verifier catches it.
- [ ] Author `scripts/verify-fixtures.ts` — fixture verification script invokable via Bun.
- [ ] Wire `package.json` scripts: add `test:mockup-paragraph-coverage` running the verify-fixtures script; chain into `framework:verify`.

### B. test-verify subroutine

- [ ] Author `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md` in the existing 4-line-stanza style. Inputs: `phase_handoff_path` (resolves to mockup deliverable directory + content directory); reads writer files from `phase_handoff.inputs.content_path` and mockup files from `phase_handoff.outputs.deliverable_dir`. Cross-reference: iterate each (writer_file, mockup_file) pair using the shared library; aggregate PASS/FAIL with per-paragraph citations.
- [ ] Update `.claude/skills/test-verify/SKILL.md` `## Subroutines` catalog with the new entry (id, purpose, use-when, multi-fit, key inputs, key outputs).
- [ ] Update the SKILL.md `description` field to mention mockup content coverage in the list of advertised cross-references.

### C. design-create-mockup binding

- [ ] Rebind the Universal Rules row "Content completeness" in `.claude/skills/design-create-mockup/SKILL.md`. Replace the executable owner column from `build/variant-builder`, `build/page-builder`, `finalize/variant-assembler` to `test-verify/verify/mockup-content-coverage` (or both, with the verifier listed first as the authoritative enforcement).
- [ ] Update the Final Verification section to reference `test-verify/verify/mockup-content-coverage` as the phase-boundary enforcement surface.
- [ ] Document the suppression-marker syntax (`<!-- mockup-skip: <reason> -->`) in `SKILL.md` under Universal Rules or a new "Operator Overrides" note.
- [ ] Decide and document the status of the existing in-skill census Steps. Recommended: leave as build-time advisory with a one-line note that the authoritative check is the phase-boundary verifier. (Decision 3.)

### D. Blueprint manifests

- [ ] Grep `.claude/workspaces/**/blueprints/**/*.yaml` (and equivalent paths) for `design-create-mockup`.
- [ ] For every blueprint phase that invokes `design-create-mockup`, insert a sibling `test-verify` phase immediately after, with `subroutines: ["verify/mockup-content-coverage"]` and a `phase_handoff_path` that points at the design phase's handoff.
- [ ] Ensure the checkpoint posture of the design phase carries through (the verifier phase should not bypass the existing checkpoint gate; instead, the gate gates on the merged design+verifier outcome).

### E. Documentation

- [ ] Update `.claude/docs/phase-lifecycle.md` "Common placements" with: "after every `design-create-mockup` phase".
- [ ] Update `.claude/docs/reference-index.md`:
  - [ ] Add the new shared library row under `## Shared`.
  - [ ] Update the `test-verify` row purpose to include the new subroutine.
  - [ ] Update the `design-create-mockup` row Related Docs to include the new shared library path.
- [ ] Update `.claude/skills/design-create-mockup/SKILL.md` `description` field if its understatement of dispatch surfaces is judged in scope. (Decision flagged but not mandatory for this issue — synthesize.)

### F. Regression and verification

- [ ] Run `bun run skills:scan --json` and confirm pass.
- [ ] Run `bun run hooks:typecheck` and confirm pass.
- [ ] Run `bun run framework:verify` and confirm pass.
- [ ] Manual verification: run a known-pass and known-fail fixture through the new verifier and inspect the log output for shape conformance.
- [ ] Manual verification: run a `phases/whole-skill-homepage-variants` smoke (or fixture-driven equivalent) and confirm no regression on the existing in-skill paths.
- [ ] Manual verification: simulate an `apply-change` follow-up that drops a paragraph; confirm the verifier catches it when wired after `apply-change` in a blueprint phase, and that the SKILL.md validation contract flags the omission outside a blueprint phase.

## Acceptance Criteria

1. **Markup-agnostic verifier exists.** Stable path under `_shared/libraries/mockup-paragraph-coverage/` plus a `test-verify/verify/mockup-content-coverage` subroutine. Structured output with writer file/line + paragraph excerpts + per-paragraph result. PASS/FAIL log conforms to the existing `test-verify` shape. Fixture tests cover known-pass, known-fail, suppression-honored, empty-reason-fail, markup-agnostic, and apply-change-residue cases.
2. **Verifier runs at design-phase boundary.** Wired in `design-create-mockup/SKILL.md` validation contract; runs regardless of which subroutine path the skill executed (whole-skill variant, whole-skill page-mockup, focused-change follow-up, or operator-improvised dispatch).
3. **Suppression marker honored.** Verifier recognizes `<!-- mockup-skip: <reason> -->` immediately above a writer paragraph. Empty reason after trim → FAIL.
4. **Phase blocks on missing coverage.** Orchestrator stops at the design checkpoint. Operator decides per-paragraph (add marker, rerun) or in bulk (record override in checkpoint approval block). Override is logged, not silent.
5. **No regression on existing dispatch modes.** Both `phases/whole-skill-homepage-variants` and `phases/whole-skill-page-mockups` still pass under normal conditions on their existing fixtures.
6. **SKILL.md binding.** `design-create-mockup/SKILL.md` Universal Rules row "Content completeness" lists the verifier as the executable owner. Final Verification names the verifier path. Suppression-marker syntax documented.
7. **Census decoupled from `data-section`.** No production-blocking content-coverage rule depends on the mockup carrying a specific markup attribute. Existing `data-section`-bound census Steps either repositioned as build-time advisory or refactored to use the shared library.
8. **Blueprints with a design phase updated.** Every blueprint that wires `design-create-mockup` includes the verifier immediately after the design phase.
9. **Reference index reflects reality.** `.claude/docs/reference-index.md` lists the new shared library, the updated `test-verify` purpose, and the updated `design-create-mockup` Related Docs.
10. **Framework verification green.** `bun run framework:verify` passes after the change.

## Done Means

- All deliverables (A through E) committed.
- All acceptance criteria (1 through 10) confirmed by check-issue.
- `bun run framework:verify` green.
- Reference index pre-merge audit confirms no doc drift.

## Framework Anchors

### Skills

- `.claude/skills/design-create-mockup/SKILL.md`
- `.claude/skills/design-create-mockup/subroutines/build/variant-builder.md`
- `.claude/skills/design-create-mockup/subroutines/build/page-builder.md`
- `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md`
- `.claude/skills/design-create-mockup/subroutines/finalize/page-assembler.md`
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-homepage-variants.md`
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-page-mockups.md`
- `.claude/skills/design-create-mockup/subroutines/targeted/apply-change.md`
- `.claude/skills/_shared/subroutines/targeted/apply-change.md`
- `.claude/skills/test-verify/SKILL.md`
- `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md`
- `.claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md`
- `.claude/skills/test-verify/subroutines/verify/render-coverage.md`
- `.claude/skills/write-content/` (upstream producer of the writer deliverable)

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/phase-lifecycle.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/architecture.md`
- `.claude/docs/validation.md`
- `.claude/docs/llm-context.md`

### Workflow

- `.claude/workflow/skill-shape-contract.md`
- `.claude/workflow/orchestrator.md`

### Principles

- None consulted this pass.

### Root Artifacts

- `package.json` — script wiring for fixture verification.

## Doc/Code Tensions

- `design-create-mockup/SKILL.md` Universal Rules table claims "Content completeness" is bound to `build/variant-builder`, `build/page-builder`, and `finalize/variant-assembler`. Live: when the skill runs through a subroutine path that does not include those owners — operator-improvised flow, `targeted/apply-change` follow-ups, or any future dispatch mode that has not been re-bound to the census — the rule does not execute. The doc reads as if the rule is universal; the binding makes it conditional on dispatch.
- `design-create-mockup/subroutines/finalize/variant-assembler.md` and `finalize/page-assembler.md` paragraph census Grep patterns count `<p>` per `data-section`. Mockups built from a source HTML that uses a different sectioning convention pass the census with zero source-sections detected. The doc presents the census as enforceable; the markup-convention dependency makes its enforcement silently conditional on mockup authoring style.
- `design-create-mockup/SKILL.md` `description` advertises only the variant-exploration flow ("Creates multiple homepage variants different styles"). The skill also exposes a page-mockups mode and is reachable via operator-improvised dispatch. The doc surface understates the skill's dispatch surface, which contributes to operators choosing paths that bypass the rule bindings above.
- `design-create-mockup/subroutines/targeted/apply-change.md` does not include a paragraph census or coverage check, despite the parent `SKILL.md` declaring "Content completeness" as a Universal Rule. The shared focused-change skeleton (`_shared/subroutines/targeted/apply-change.md`) does not include a coverage check either; the parent skill is responsible for layering in domain-specific verification, and `design-create-mockup` does not.
- `.claude/docs/phase-lifecycle.md` "Common placements" lists post-content-writing, post-extraction, post-component-build, post-rendered-page-assembly verifier insertions but does not list post-design-mockup. The omission is the procedural surface that lets blueprints ship without a verifier wired in.

## Addendum Log

- Imported from `issues/P-draft-mockup-content-coverage.md` (seed report). Source artifact deleted after import per workflow convention.
- 2026-05-22: Deferred per `D-merge-phase-contract-coverage` Planning Fork 5 sibling-retirement matrix. Review for absorption or independent runtime owner once the merged coverage surface clarifies where the verifier owner should live. Classification source: the now-removed `D-merge-phase-contract-coverage/implementation/sibling-retirement-matrix.md` (folder removed by main commit `97d0840a`; matrix content preserved in the refresh-sibling-plans umbrella's planning brief `## Scope` prior to its own merge cleanup, and recoverable from main's git history at commit `97d0840a`'s parent).
