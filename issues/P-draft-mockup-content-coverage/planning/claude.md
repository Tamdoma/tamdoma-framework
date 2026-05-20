# Position

The seed report correctly diagnoses a structural defect: `design-create-mockup`'s Universal Rule "Content completeness" is documented in `SKILL.md` as universal but bound at execution to specific subroutine owners (`build/variant-builder`, `build/page-builder`, `finalize/variant-assembler`), and the binding's enforcement mechanism (paragraph census Grep) depends on the mockup carrying `data-section` attributes (`.claude/skills/design-create-mockup/SKILL.md`). Together these turn a stated invariant into a silently bypassable check whenever (a) the skill runs through a dispatch path that omits those owners (e.g., `targeted/apply-change`, operator-improvised flows, or any future dispatch mode) or (b) the mockup is authored without `data-section` attributes (e.g., a mockup built from a user-supplied source HTML).

The fix is structural, not procedural. The framework already encodes the right pattern for this exact shape of problem: `phase-lifecycle.md` states "If a blueprint needs semantic or fidelity checks, it inserts a separate `test-verify` phase right after the work phase that produced the risky output" and already lists common placements after content writing, content extraction, component build, and rendered page assembly (`.claude/docs/phase-lifecycle.md`). `test-verify` itself is purpose-built for "deterministic cross-references, not open-ended review" and ships five sibling coverage subroutines using identical input shape — `verify/content-writing-coverage`, `verify/content-extraction-coverage`, `verify/render-coverage`, `verify/component-coverage`, `verify/remediation-coverage` (`.claude/skills/test-verify/SKILL.md`). The proposed new check is the same shape as `verify/render-coverage`: read upstream specification, read transformed output, cross-reference required strings, return PASS or FAIL with citations.

The verifier home is `test-verify`, not a new peer skill. The verifier's algorithm lives in a shared library under `_shared/libraries/mockup-paragraph-coverage/` so the subroutine remains a thin 4-line-stanza wrapper that matches the existing siblings, and the algorithm is available for any other consumer (including, eventually, a refactored in-skill census that drops its `data-section` dependency). The `design-create-mockup/SKILL.md` Universal Rules row "Content completeness" rebinds its executable owner column to the verifier path. Blueprints that wire `design-create-mockup` insert the verifier as a sibling `test-verify` phase immediately after, matching the existing pattern (`.claude/docs/phase-lifecycle.md`). The orchestrator's existing checkpoint discipline (`.claude/docs/phase-lifecycle.md`) handles the operator-decision-at-checkpoint flow: when the verifier FAILs, the checkpoint gate stops; the operator either adds a `mockup-skip` marker with reason to the writer file and reruns, or records an override in the checkpoint approval block — the override is logged, not silent.

I deliberately recommend leaving the existing in-skill paragraph census Steps in place (Step 9.5 in `build/variant-builder`, Step 6 census Grep in `finalize/variant-assembler`, equivalent rows in `build/page-builder` and `finalize/page-assembler`) for the first implementation pass, repositioned as build-time advisory checks rather than the enforcement surface. This preserves their useful side effect (catching content-drop early during HTML composition, before the variant ships to the finalize agent) while removing their authority. Refactoring them to consume the new shared library and drop the `data-section` dependency is a DRY follow-up issue, not a blocker for this fix.

# Recommended Direction

**A. Markup-agnostic algorithm in a shared library.**

Path: `.claude/skills/_shared/libraries/mockup-paragraph-coverage/`. Contents: `INDEX.md` documenting the algorithm and binding contract; `extract-writer-paragraphs.md`, `extract-mockup-text.md`, `match-rules.md` documenting each algorithm step; `fixtures/` with six canonical cases (known-pass, known-fail, suppression-honored, empty-reason-fail, markup-agnostic, apply-change-residue); `scripts/verify-fixtures.ts` running under Bun.

Writer extraction: split the writer markdown file on blank lines into paragraphs; skip YAML/TOML front matter; skip ATX and Setext headings; skip fenced code blocks; skip list items unless they carry prose (length-thresholded). Preserve paragraph source line numbers. Read `<!-- mockup-skip: <reason> -->` comments immediately above a paragraph as suppression markers; empty reason after trim → FAIL the verifier with `MARKER_EMPTY_REASON`.

Mockup extraction: read the mockup HTML; strip `<script>`, `<style>`, and HTML comment nodes; collect text from text-bearing elements (`p`, `h1`–`h6`, `li`, `blockquote`, `dt`, `dd`, `td`, `th`, `figcaption`, `button`, anchor text); flatten inline-tag content into the surrounding text node; normalize whitespace (collapse runs of whitespace to single space, strip leading/trailing whitespace); lowercase. The result is one normalized text corpus per mockup file.

Match: for each writer paragraph, normalize identically (whitespace + lowercase + strip leading/trailing punctuation), then test whether the normalized paragraph is a substring of the normalized mockup corpus. Below a configurable minimum paragraph length (e.g., 12 characters after normalization), treat the writer paragraph as non-prose and exclude — short headings and CTAs are not the target of this check and will produce false positives. Document the threshold in `match-rules.md`.

**B. `test-verify` subroutine wrapping the algorithm.**

Path: `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md`. Shape: the existing 4-line stanza (Read / Cross-reference / PASS threshold / FAIL threshold) used by `verify/content-writing-coverage` (`.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md`). Inputs resolved through `phase_handoff_path` (the design-create-mockup phase handoff) — read the deliverable directory from `phase_handoff.outputs.deliverable_dir` and the writer content directory from `phase_handoff.inputs.content_path`. For variant mode, iterate every `variant-NN-*.html` file in the deliverable directory and run the homepage writer file against each (each variant must pass independently). For page-mockup mode, iterate every `[page-type].html` file and match each to the page's content file via `content_path/manifest.yaml`. Aggregate findings; emit PASS only if every variant or page passes; FAIL if any single artifact misses any non-suppressed writer paragraph or any suppression marker is malformed.

Update `.claude/skills/test-verify/SKILL.md` `## Subroutines` catalog with the new entry. Update the SKILL.md `description` field to include "mockup content coverage" in the advertised list.

**C. Universal Rule rebinding in `design-create-mockup/SKILL.md`.**

Edit the Universal Rules table row "Content completeness" in `.claude/skills/design-create-mockup/SKILL.md`: replace the executable owner column from `build/variant-builder`, `build/page-builder`, `finalize/variant-assembler` to `test-verify/verify/mockup-content-coverage` (the phase-boundary verifier is the authoritative enforcement surface). The Prohibited Operations row "Dropping source paragraphs to fit a layout" remains as-is; its enforcement-owner column moves to the same verifier.

Edit the Final Verification section to add: "The phase-boundary content-coverage verifier `test-verify/verify/mockup-content-coverage` is the authoritative enforcement surface for the Content completeness Universal Rule. Build-time paragraph census Steps are advisory."

Add a new "Operator Overrides" subsection (or a normative note inline with Universal Rules) documenting the suppression-marker syntax: `<!-- mockup-skip: <reason> -->` immediately above a writer paragraph on its own line. Empty reason after trim → FAIL. Reasons persist across runs and are recorded verbatim in the verifier log.

**D. Blueprint wiring.**

Grep `.claude/workspaces/**/blueprints/**/*.yaml` (and any other blueprint-manifest locations the repo uses) for `design-create-mockup`. For every blueprint phase that invokes the skill, insert a sibling `test-verify` phase immediately after, with `subroutines: ["verify/mockup-content-coverage"]`. The `phase_handoff_path` passed into the verifier phase is the upstream design phase's handoff. Ensure the existing checkpoint posture is preserved: the checkpoint gate fires after both the design phase and the verifier phase have run, not just the design phase. The framework's existing convention (`.claude/docs/phase-lifecycle.md` "Checkpoints") already supports this — the orchestrator sets `checkpoint_gate` after the work phase and any adjacent verification phases that belong before user review.

**E. Documentation alignment.**

`.claude/docs/phase-lifecycle.md` — add a bullet under "Common placements": "after every `design-create-mockup` phase".

`.claude/docs/reference-index.md` — three rows updated. Add the new shared library under `## Shared`. Update the `test-verify` row purpose to mention mockup content coverage. Update the `design-create-mockup` row Related Docs column to include the new shared library path.

**F. Status of in-skill census Steps.**

Leave the existing Step 9.5 in `build/variant-builder` and the equivalent rows in `build/page-builder`, `finalize/variant-assembler`, and `finalize/page-assembler` in place for this issue, repositioned as build-time advisory. Add a one-line note in each: "Authoritative enforcement of Content completeness is performed by the phase-boundary verifier `test-verify/verify/mockup-content-coverage`. This in-skill census is an early-detection self-check that uses the mockup's `data-section` markup convention when available." The downstream DRY pass that refactors them to consume the shared library and drop the `data-section` dependency is a follow-up issue.

# Risks

**R1. Substring-match false positives.** A writer paragraph fragment may appear verbatim elsewhere in the mockup (e.g., a footer quote that happens to repeat a hero subhead). Mitigation: the match is whole-paragraph (not n-gram), so the entire normalized paragraph must appear contiguously in the normalized mockup corpus. The shorter the paragraph, the higher the false-positive risk — handled by the minimum-length threshold documented in `match-rules.md`. Residual risk: low.

**R2. Substring-match false negatives from heavy markup.** A writer paragraph wrapped in many inline tags, especially anchors with hrefs containing spaces or line breaks introduced by HTML formatters, may break the normalized substring even after whitespace collapsing. Mitigation: the mockup text extractor flattens inline tags before normalization. The fixture corpus includes a "heavy-markup" case to lock in the behavior. Residual risk: medium until fixtures cover the realistic shape of variant HTML.

**R3. Writer-paragraph splitting ambiguity.** Markdown allows multi-line paragraphs and various list/code-block shapes. The extractor needs to be unambiguous and stable. Mitigation: the algorithm doc pins paragraph as "text content separated by one or more blank lines, excluding front matter, fenced code, ATX/Setext headings, and list items unless prose-thresholded". Fixtures lock the behavior on known markdown idioms.

**R4. Suppression-marker bypass risk.** An operator who is intent on shipping a dropped paragraph can add `<!-- mockup-skip: cosmetic -->` and bypass the check. Mitigation: this is the design — the rule is "explicit and logged," not "uncircumventable". The marker is in the writer file as an audit trail; the verifier log records the reason; check-issue or seed-issue passes can spot trivial reasons.

**R5. Blueprint sprawl.** If many blueprints wire `design-create-mockup` (directly or indirectly through nested blueprint includes), the manifest churn is wider than the seed report acknowledges. Mitigation: grep all blueprint yaml under `.claude/workspaces/` during implementation; if the count is large, group the changes into one commit and verify via `framework:verify` that no blueprint is missed.

**R6. `apply-change` residue outside a blueprint phase.** When `design-create-mockup/subroutines/targeted/apply-change` runs in operator-improvised dispatch (no blueprint phase, no subsequent verifier), a dropped paragraph still ships silently. Mitigation: the `design-create-mockup/SKILL.md` validation contract names the verifier path as the post-edit acceptance gate; the SKILL.md update explicitly states "When `apply-change` runs outside a blueprint phase, the operator runs the verifier subroutine before accepting the change." Residual risk: dependent on operator discipline. A future hardening pass could mandate a domain-specific override but it is out of scope for this issue.

**R7. Performance.** Each verifier run reads N writer files and M mockup files (N small, M = variant count, typically 3). The cost is dominated by HTML parsing of M files. Mitigation: HTML parsing in TypeScript via lightweight regex-based text extraction (no full DOM parse needed — text extraction is the only requirement). Residual risk: low.

**R8. Reference-index churn discipline.** The new shared library, the new subroutine, and the updated Related Docs columns must all land in `.claude/docs/reference-index.md` in the same edit pass. Mitigation: `tamdoma-implement-issue` mandates this; `tamdoma-merge-issue` audits it pre-merge. Residual risk: low under the existing workflow.

# Simpler Alternative

**Single SKILL.md tightening pass, no new subroutine.**

Edit each existing in-skill paragraph census Step to:
1. Use the mockup's full text content as the fallback corpus when no `data-section` attribute is present in the mockup (markup-agnostic mode).
2. Apply the same logic to `targeted/apply-change.md` by adding a Step "Paragraph Census" that reads the parent skill's content path and the touched mockup file.
3. Document a suppression-marker syntax in `design-create-mockup/SKILL.md` and have each in-skill census step honor it.

Skip the new `test-verify` subroutine, skip the shared library, skip blueprint manifest edits, skip `phase-lifecycle.md` update.

**Why I would not choose this.** It repeats the original mistake at smaller scale: the enforcement remains owned by individual subroutines rather than a phase boundary. The moment a future dispatch mode is added to the `design-create-mockup` catalog, the same regression recurs unless the new mode also gets the census bolted in. The recommended direction binds the rule at the phase boundary once, where it survives any future dispatch shape; it costs slightly more files but only one place to maintain. The framework's existing `test-verify` doctrine (`.claude/docs/phase-lifecycle.md`) was built precisely for this category of problem.

**Where the simpler alternative is the right call.** If planning synthesis decides the in-skill census also needs to survive standalone (e.g., for `apply-change` operator-improvised flows that won't have a verifier wired in), then the simpler alternative is a complementary improvement, not a replacement. Both can coexist: the verifier as the authoritative phase-boundary enforcement, the in-skill census as build-time advisory using the shared library.

# Checklist

### A. Shared library

- [ ] Create `.claude/skills/_shared/libraries/mockup-paragraph-coverage/INDEX.md` documenting the algorithm, normalization rules, suppression-marker grammar, exit semantics, and binding contract.
- [ ] Author `extract-writer-paragraphs.md` — markdown→paragraph-list algorithm with line-number tracking and `mockup-skip` marker handling.
- [ ] Author `extract-mockup-text.md` — HTML→normalized-text algorithm covering script/style/comment stripping and inline-tag flattening.
- [ ] Author `match-rules.md` — substring match contract, normalization rules, minimum-paragraph-length threshold.
- [ ] Build `fixtures/known-pass/` — writer with N paragraphs, mockup contains all N; verifier returns PASS.
- [ ] Build `fixtures/known-fail/` — mockup missing one writer paragraph; verifier returns FAIL with the specific paragraph cited.
- [ ] Build `fixtures/suppression-honored/` — writer has `<!-- mockup-skip: client requested removal -->` above one paragraph; verifier returns PASS with the skipped paragraph reported as `SKIPPED:<reason>`.
- [ ] Build `fixtures/empty-reason-fail/` — writer has `<!-- mockup-skip: -->` with no reason; verifier returns FAIL with `MARKER_EMPTY_REASON`.
- [ ] Build `fixtures/markup-agnostic/` — mockup HTML has zero `data-section` attributes; verifier still detects coverage correctly.
- [ ] Build `fixtures/apply-change-residue/` — mockup edited (paragraph removed) post-build; verifier catches the omission.
- [ ] Build `fixtures/heavy-markup/` — writer paragraph appears in mockup wrapped in multiple inline tags; verifier still matches it (locks in flatten-inline behavior).
- [ ] Author `scripts/verify-fixtures.ts` — fixture verification driver running under Bun.
- [ ] Add `test:mockup-paragraph-coverage` to `package.json` scripts; chain into `framework:verify`.

### B. test-verify subroutine

- [ ] Author `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md` in the existing 4-line-stanza style. Reads `phase_handoff_path` (resolves to deliverable_dir and content_path). Iterates each (writer_file, mockup_file) pair. Returns PASS/FAIL with per-paragraph citations.
- [ ] Update `.claude/skills/test-verify/SKILL.md` `## Subroutines` catalog: add the new row with `id`, `purpose`, `use when`, `multi-fit`, `key inputs`, `key outputs`.
- [ ] Update the SKILL.md `description` field's enumeration to include "mockup content coverage".

### C. design-create-mockup binding

- [ ] Edit `.claude/skills/design-create-mockup/SKILL.md` Universal Rules table row "Content completeness": replace executable owner column with `test-verify/verify/mockup-content-coverage`.
- [ ] Edit the Prohibited Operations table row "Dropping source paragraphs to fit a layout": rebind enforcement owner to `test-verify/verify/mockup-content-coverage`.
- [ ] Update the Final Verification section to name the verifier as the authoritative enforcement surface.
- [ ] Add an "Operator Overrides" subsection (or a normative inline note) documenting `<!-- mockup-skip: <reason> -->` syntax with the empty-reason-FAIL rule.
- [ ] Add a one-line note in each in-skill census Step (`build/variant-builder` Step 9.5, `build/page-builder` validation, `finalize/variant-assembler` Step 6, `finalize/page-assembler` Step 5) stating that the authoritative check is the phase-boundary verifier and the in-skill step is advisory.

### D. Blueprint manifests

- [ ] Grep `.claude/workspaces/**` for `design-create-mockup` in blueprint manifests.
- [ ] For every blueprint phase that invokes `design-create-mockup`, insert a sibling `test-verify` phase immediately after with `subroutines: ["verify/mockup-content-coverage"]` and a `phase_handoff_path` pointing at the design phase's handoff.
- [ ] Confirm the checkpoint posture: existing `checkpoint: true` on the design phase still fires after the verifier completes.

### E. Documentation alignment

- [ ] Update `.claude/docs/phase-lifecycle.md` "Common placements" with a new bullet: "after every `design-create-mockup` phase".
- [ ] Update `.claude/docs/reference-index.md`:
  - Add the new shared library row under `## Shared`.
  - Update the `test-verify` row purpose to mention mockup content coverage.
  - Update the `design-create-mockup` row Related Docs column to include `.claude/skills/_shared/libraries/mockup-paragraph-coverage/`.

### F. Regression and verification

- [ ] `bun run skills:scan --json` passes.
- [ ] `bun run hooks:typecheck` passes.
- [ ] `bun run framework:verify` passes.
- [ ] Manual smoke: run the verifier against the fixture corpus end-to-end.
- [ ] Manual smoke: run a `phases/whole-skill-homepage-variants` fixture (where one exists) to confirm no regression on the existing in-skill paths.

## Rebuttal Addendum

Pending. Will be written after Codex's independent planning position lands in `codex.md`. Per workflow rules, this rebuttal must respond to Codex's independent position only; it must not read or answer any subsequent rebuttal Codex writes against this position.

## Addendum Log

- 2026-05-20: Initial independent planning position drafted from `planning/plan.md` only. Grounded in `.claude/docs/reference-index.md`, `.claude/docs/phase-lifecycle.md`, `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`, `.claude/workflow/skill-shape-contract.md`, `.claude/skills/design-create-mockup/SKILL.md`, all subroutines under `.claude/skills/design-create-mockup/subroutines/`, `.claude/skills/test-verify/SKILL.md`, and `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md`, `verify/content-extraction-coverage.md`, `verify/render-coverage.md`.
