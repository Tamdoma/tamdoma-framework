# Seeded Framework Issue

**Slug:** `P-draft-mockup-content-coverage`
**Source:** `design-create-mockup`; design-phase boundary
**Severity:** major (production-shippable mockups can ship with silently dropped writer content under all-green logs)
**Ownership:** framework-owned

## User Intent Snapshot

A consumer ran the design phase that consumes an upstream writer deliverable and expected every paragraph from the writer's content file to appear in the produced HTML mockup. The mockup advanced to the post-phase operator checkpoint with multiple writer passages absent. The loss was caught only by an operator-initiated writer→mockup diff at the checkpoint gate. Operator intent: when the design phase completes, the produced mockup must contain every paragraph from the writer's deliverable, with no silent drops, regardless of which dispatch path the skill ran.

## Observed Symptom

The skill produced a homepage mockup that was missing nine distinct writer passages, including two facility-type specifics, two trust-prose paragraphs, one voice line, one rhetorical opener, one switcher pain-point, one geographic-specificity passage flagged in the writer's metadata as an SEO anchor, and one CTA phrasing.

Per-phase logs did not raise a content-loss signal. The post-phase checkpoint surfaced no coverage gap. The drops were observable only on manual writer→mockup diff initiated by the operator at the checkpoint gate.

## Expected Behavior

The design phase that produces a mockup HTML from a writer deliverable must enforce paragraph-level content coverage at the phase boundary, independent of which subroutine path the skill executed:

1. Coverage check compares writer's content file paragraphs against mockup rendered text.
2. Comparison does not depend on the mockup carrying a specific markup convention (e.g., `data-section` attributes). A mockup built from a user-supplied source HTML, or any improvised template, must still be censusable.
3. Phase blocks at the checkpoint when any writer paragraph is missing from the mockup.
4. Operator receives a paragraph-grouped report (writer paragraph → matched mockup substring OR `MISSING`).
5. The check runs whether the skill executed an advertised whole-skill phase, a focused-change follow-up, or an operator-improvised dispatch.
6. Operator can suppress a writer paragraph from coverage requirements only via an explicit suppression marker in the writer file; empty reasons fail.

## Violated Framework Intent

- `design-create-mockup/SKILL.md` declares "Content completeness — Use real content verbatim and pass paragraph census before completion" as a Universal Rule, and "Dropping source paragraphs to fit a layout" as a Prohibited Operation.
- `design-create-mockup/subroutines/build/variant-builder.md` (Step 9.5 "Paragraph Census (BLOCKING)") and `design-create-mockup/subroutines/finalize/variant-assembler.md` define a paragraph census that counts `<p>` per `data-section` attribute against source paragraph count.
- `design-create-mockup/subroutines/build/page-builder.md` and `design-create-mockup/subroutines/finalize/page-assembler.md` define the same census in page-mockups mode.
- `design-create-mockup/subroutines/phases/whole-skill-homepage-variants.md` lists "Paragraph census passed … If layout cannot fit all paragraphs, adjust layout — never drop content" as a phase deliverable criterion.

Result: framework documents the contract and binds it to specific build/finalize subroutines. When the skill runs a subroutine path that does not include those owners — operator-improvised flow, `targeted/apply-change` follow-ups, or any future dispatch mode not re-bound to the census — the contract silently bypasses. The mockup ships, the orchestrator advances, and the per-phase log reports success.

## Why This Is Framework-Owned

Fix lives in framework files:

- `.claude/skills/design-create-mockup/SKILL.md` — validation contract surface; bind coverage enforcement to the phase boundary instead of subroutine ownership.
- `.claude/skills/design-create-mockup/subroutines/finalize/` — or a new shared verifier path; markup-agnostic census that does not require `data-section`.
- `.claude/skills/test-verify/` — or a new peer test skill — to own the design-phase boundary content-coverage check.
- `.claude/workflow/skill-shape-contract.md` — clarify that Universal-Rule enforcement must survive operator-improvised dispatch.
- Blueprint phase manifests for any blueprint that wires `design-create-mockup` — insert the content-coverage verifier between the design phase and the next downstream phase.

A consumer project can patch the symptom by manually diffing files at checkpoint time, but that is operator-discretionary and only catches losses the operator notices.

## Broken Systemic Contract

| Contract clause | Status |
|---|---|
| Content completeness documented as Universal Rule | ✓ Listed in SKILL.md |
| Paragraph census mechanism exists | ✓ Documented in build/* and finalize/* subroutines |
| Census runs in every dispatch path | ✗ Bound to specific subroutine owners; bypassed when those subroutines do not run |
| Census mechanism is markup-agnostic | ✗ Depends on `data-section` attribute convention; silent zero-result when mockup uses different markup |
| Coverage is checked at phase boundary independent of skill internals | ✗ No external verifier; orchestrator trusts the skill log |
| Operator override of a per-paragraph drop is explicit and logged | ✗ Drops are silent; no suppression-marker syntax |

## Scope Of The Framework Problem

In scope:

1. **Markup-agnostic paragraph coverage check** at the design-phase boundary. Compares writer content paragraphs against mockup rendered text by text-similarity (paragraph hash, normalized substring, or equivalent), not by a markup-convention attribute.
2. **Phase-boundary verifier** that runs after `design-create-mockup` completes, before the orchestrator advances. Runs regardless of which subroutine path the skill executed.
3. **Suppression-marker syntax** in the writer content file (e.g., `<!-- mockup-skip: <reason> -->` immediately above a paragraph) so the operator can mark intentional non-inclusion. Empty reasons fail. Markers persist across runs.
4. **Operator-facing coverage report** — writer paragraph → matched mockup substring OR `MISSING`. File-grouped, line-numbered, sorted by writer file path and line. Summary block at top.
5. **Phase blocks on missing coverage.** Orchestrator stops at the design-phase checkpoint. Operator decides per-paragraph or in bulk. Operator override is itself a logged decision in the checkpoint approval block.
6. **`design-create-mockup/SKILL.md` validation contract update** — bind the new verifier path, marker syntax, and exit-code semantics as the enforcement surface, replacing the implicit subroutine-owned binding.

Out of scope:

- LLM-judgment-based content equivalence detection. The check is text-similarity / substring matching, not semantic interpretation.
- Changes to writer content file format beyond the suppression marker.
- Changes to the existing `data-section` attribute convention. It remains as an internal helper but stops being load-bearing for coverage.
- Mockup aesthetic, layout, or component decisions.
- Posttool hook firing on every mockup `Write`/`Edit`. Rejected as too rigid for iterative design work.

## Recommended Direction

Diagnosis, not planning. `consult-issue` refines.

**A. Markup-agnostic content-coverage script under `_shared/`.**

- Input: writer markdown file path, mockup HTML file path. Optional suppression-marker syntax recognized in the writer file.
- Behavior: extracts paragraphs from writer file body. For each, performs a substring or fuzzy match against text content extracted from the mockup HTML. Honors suppression markers.
- Output: `{ result, writer_file, mockup_file, missing: [{ writer_line, paragraph_excerpt }], skipped: [{ writer_line, reason }] }`.
- Exit code: 0 PASS, non-zero FAIL.

**B. Verifier wired at the design-phase boundary.**

- New peer skill (or extension of `test-verify`) that wraps the script.
- Runs after `design-create-mockup`, before the next downstream phase.
- Produces an operator checkpoint with the coverage report.

**C. Suppression-marker syntax.**

- `<!-- mockup-skip: <reason> -->` directly above a writer paragraph, on its own line. Validator skips that paragraph and records the reason. Empty reason fails. Markers persist across runs.

**D. SKILL.md validation contract update.**

- `design-create-mockup/SKILL.md` validation contract references the new verifier path and suppression-marker syntax.
- Universal Rule "Content completeness" is rebound to phase-boundary enforcement, not to subroutine ownership inside the skill.

**E. Blueprint phase manifests updated.**

- Every blueprint that wires `design-create-mockup` adds the new content-coverage verifier between the design phase and the next downstream phase.

## Acceptance Criteria

1. **Markup-agnostic verifier exists.** Stable framework path. Structured output with writer file/line + paragraph excerpts + per-paragraph result. Exit code reflects PASS/FAIL. Fixture tests cover known-pass and known-fail cases.
2. **Verifier runs at design-phase boundary.** Wired in `design-create-mockup` validation contract; runs regardless of which subroutine path the skill executed (whole-skill variant, whole-skill page-mockup, focused-change follow-up, or operator-improvised dispatch).
3. **Suppression marker honored.** Verifier recognizes the writer-file marker syntax. Empty reasons fail.
4. **Phase blocks on missing coverage.** Orchestrator stops at the checkpoint. Operator decides per-paragraph or in bulk. Operator override is logged in the checkpoint approval block, not silent.
5. **No regression on existing dispatch modes.** Both `phases/whole-skill-homepage-variants` and `phases/whole-skill-page-mockups` still pass under normal conditions on their existing fixtures.
6. **SKILL.md binding.** `design-create-mockup/SKILL.md` validation contract references the verifier path, marker syntax, and exit-code semantics.
7. **Census decoupled from `data-section`.** No production-blocking content-coverage rule depends on the mockup carrying a specific markup attribute.
8. **Blueprints with a design phase updated.** Every blueprint that wires `design-create-mockup` includes the verifier immediately after the design phase.

## Constraints And Exclusions

- **Don't introduce LLM-judgment as enforcement.** Text-similarity and substring matching only.
- **Don't break iterative design work.** No posttool hook on mockup file writes.
- **Don't reformat the writer deliverable.** Verifier reads paragraphs from the existing writer content shape; only the suppression-marker syntax is additive.
- **Don't replace the existing `data-section` mechanism.** It remains an internal helper. It just stops being the load-bearing surface for content coverage.
- **Portable across blueprints.** Any blueprint that pairs `write-content` with `design-create-mockup` inherits the verifier.
- **Operator always has a per-paragraph override.** The suppression marker is the explicit escape.

## Framework Context Anchors

### Skills

- `.claude/skills/design-create-mockup/SKILL.md`
- `.claude/skills/design-create-mockup/subroutines/build/variant-builder.md`
- `.claude/skills/design-create-mockup/subroutines/build/page-builder.md`
- `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md`
- `.claude/skills/design-create-mockup/subroutines/finalize/page-assembler.md`
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-homepage-variants.md`
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-page-mockups.md`
- `.claude/skills/design-create-mockup/subroutines/targeted/apply-change.md`
- `.claude/skills/test-verify/` (candidate host for the new verifier)
- `.claude/skills/write-content/` (upstream producer of the writer deliverable consumed by the design phase)

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/architecture.md`

### Workflow

- `.claude/workflow/orchestrator.md` (activation-check presence confirmed)
- `.claude/workflow/skill-shape-contract.md` (referenced in `design-create-mockup/SKILL.md` Dispatch and Local Planning section)

### Principles

- None consulted this pass.

### Root Artifacts

- None consulted this pass.

## Doc/Code Tensions

- `design-create-mockup/SKILL.md` Universal Rules table claims "Content completeness" is bound to `build/variant-builder`, `build/page-builder`, and `finalize/variant-assembler`. Live: when the skill runs through a subroutine path that does not include those owners — operator-improvised flow, `targeted/apply-change` follow-ups, or any future dispatch mode that has not been re-bound to the census — the rule does not execute. The doc reads as if the rule is universal; the binding makes it conditional on dispatch.
- `design-create-mockup/subroutines/finalize/variant-assembler.md` paragraph census counts `<p>` per `data-section`. Mockups built from a source HTML that uses a different sectioning convention pass the census with zero source-sections detected. The doc presents the census as enforceable; the markup-convention dependency makes its enforcement silently conditional on mockup authoring style.
- `design-create-mockup/SKILL.md` `description` advertises only the variant-exploration flow ("Creates multiple homepage variants different styles"). The skill also exposes a page-mockups mode and is reachable via operator-improvised dispatch. The doc surface understates the skill's dispatch surface, which contributes to operators choosing paths that bypass the rule bindings above.

## Sanitized Evidence Summary

A consumer project ran a design phase that consumed an upstream writer deliverable and produced an HTML mockup. Nine distinct writer passages were absent from the mockup at the post-phase operator checkpoint. The skill's per-phase logs reported success. The losses were caught only by an operator-initiated writer→mockup diff at the checkpoint gate.

The framework already documents a Universal Rule ("Content completeness") and a paragraph-census mechanism intended to enforce it. The rule binding is conditional on specific build/finalize subroutines running, and the census mechanism depends on a markup-attribute convention the mockup may not carry. Together, these turn a documented contract into a silently bypassable one whenever the skill runs in any dispatch mode other than the two advertised whole-skill phases on a mockup that follows the framework's preferred sectioning convention.

The fix is to convert content-coverage into a markup-agnostic phase-boundary verifier with its own operator checkpoint, decoupled from the skill's internal subroutine ownership, and to bind that verifier as the enforcement surface in `design-create-mockup/SKILL.md`. The existing `data-section` mechanism remains as an internal helper but stops being load-bearing.
