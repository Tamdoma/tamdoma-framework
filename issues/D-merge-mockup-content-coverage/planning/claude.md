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

Codex and Claude converge on the structural decision: a `test-verify/verify/mockup-content-coverage` subroutine backed by a `.claude/skills/_shared/libraries/mockup-paragraph-coverage/` library, with the in-skill census stripped of authoritative status. Where Codex's independent position sharpens this plan against the actual host codebase, I concede. Where Codex's plan still needs refinement, I push back.

**Concession 1 — Library shape: follow the `humanizer-validator` precedent, not a prose-doc library.** Codex correctly observes that my Recommended Direction A under-frames the shared library as `INDEX.md` plus three algorithm-description markdown files plus a `verify-fixtures.ts` script. That understates the established host-codebase pattern. `.claude/skills/_shared/libraries/humanizer-validator/` ships typed Bun modules under `scripts/lib/` (`markdown-body.ts`, `paragraph-splitter.ts`, `skip-marker.ts`, `report-emitter.ts`, `rule-loader.ts`, `rule-runner.ts`) plus `kit/fixtures/<category>/<test>/sample.md + expected.json`. The mockup library should mirror that layout. My algorithm-description markdown files remain useful as `INDEX.md` content, but the executable surface should be typed modules invoked by a CLI runner and a fixture runner, not paragraph extraction performed inline by the verifier agent (`.claude/docs/architecture.md`; `.claude/docs/validation.md`).

**Concession 2 — HTML parsing: structured parser, not regex.** My R7 said "lightweight regex-based text extraction (no full DOM parse needed)" was sufficient. Codex's counter is correct on three grounds. First, the issue exists because a markup convention (`data-section`) made the old check silently conditional — regex risks recreating the same failure mode under new markup assumptions. Second, `node-html-parser` (^6.1.13) and `parse5` (^7.2.1) are already declared in the host project `package.json`, so there is no dependency cost. Third, regex-driven inline-tag flattening is exactly where false-negative coverage failures will originate. I concede: the production extractor should use `node-html-parser` (lighter than `parse5` for the text-extraction use case). Regex stays acceptable only inside narrow fixture-driven assertions, never as the core extraction engine.

**Concession 3 — Writer extraction binds to the manifest contract, not naive markdown splitting.** Codex is right that my "split the writer markdown file on blank lines" is too loose against the live upstream contract. The verifier should read the writer phase's `manifest.yaml`, prefer the `units[]` inventory, resolve each unit's `path`, strip YAML frontmatter, truncate at the `<!-- METADATA -->` boundary, then split into paragraphs. The METADATA boundary contract is already implemented in `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/markdown-body.ts` (the body-end index is the line whose trimmed content equals `<!-- METADATA -->`). The mockup library should mirror that contract directly. Codex's caution against premature DRY refactoring is sound for this issue; whether to factor the METADATA helper into a cross-library utility is a follow-up.

**Concession 4 — Blueprint ordering precision.** Codex's "content coverage should run before or as the first adjacent verifier after `design-create-mockup`, before any design-audit phase is treated as sufficient checkpoint evidence" is sharper than my Recommended Direction D. Missing-content is a validity failure; design-audit is a quality failure. Coverage fails fast; design-audit is slower. The merged blueprint wiring should explicitly insert `verify/mockup-content-coverage` as the first verifier phase after `design-create-mockup`, with any design-audit phase coming after it inside the same checkpoint gate (`.claude/docs/phase-lifecycle.md`).

**Concession 5 — In-skill census wording must be actively demoted, not just annotated.** My Recommended Direction F left the existing in-skill census Steps in place with a one-line tail-note added. Codex correctly notes that as long as the existing wording reads "BLOCKING" or "authoritative," appending a footer note will not stop future operators from treating the local check as equivalent to the verifier. The rewrite should actively change the census steps' framing in line — replace "BLOCKING" with "advisory; authoritative check is `test-verify/verify/mockup-content-coverage`" at the rule statement itself, not as a tail-note. The shared-library refactor (have the census actually call the new typed modules) remains a follow-up issue, but the wording demotion happens in this issue.

**Refinement 1 — The 4-line subroutine doc and Codex's typed-module library are complementary, not competing.** My Recommended Direction B (4-line stanza subroutine) and Codex's Recommended Direction 6 (typed-module library with CLI runner) look like they pick different artifacts but they coexist. The existing `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md` is literally a 4-line stanza (`Read:` / `Cross-reference:` / `PASS threshold:` / `FAIL threshold:`) in the live repo. That subroutine doc tells the verifier agent what to invoke. With Codex's typed-module library in place, the subroutine doc's `Cross-reference:` line directs the agent at the CLI runner (e.g., `bun run .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/run-coverage.ts --handoff <path>`), and the runner invokes the typed modules. Synthesis should record both: the 4-line subroutine doc shape (matching siblings) and the CLI-runner-backed typed-module implementation underneath.

**Refinement 2 — Codex's checklist underspecifies variant-mode vs page-mockup-mode pairing.** Codex's item "Use `write-content` manifest `units[]` as the current writer inventory contract" is the right starting point, but it does not address the asymmetric pairing the issue actually has: variant mode produces N mockup HTMLs from one writer source (every variant must pass independently against the same writer set); page-mockup mode produces one mockup HTML per page type (each pairs with its own writer file). The shared library's pairing module needs both rule modes, driven by the design phase handoff's dispatch indicator. The fixture corpus must cover variant-fan-out and per-page-mockup-pair cases explicitly, not just generic known-pass/known-fail.

**Refinement 3 — Threshold semantics: length-floor is not similarity-tolerance.** Codex's independent position says "do not add LLM judgment, semantic equivalence, or edit-distance thresholds unless later fixtures prove substring matching is too brittle and the threshold is explicitly documented." Agreed. My "configurable minimum paragraph length" is a different artifact: a length-floor below which a writer paragraph is treated as non-prose (CTA copy, anchor text, isolated heading remnant). It is not a similarity tolerance. Synthesis should pin it as a documented constant in `match-rules.md` (e.g., `MIN_PROSE_CHARS = 12`), backed by a fixture, not exposed as an operator-tunable parameter. That keeps Codex's anti-drift posture without losing protection against false-positive failures on legitimately short copy.

**Refinement 4 — Suppression marker mirrors `pv-skip` strictness but stays library-local.** Codex's Recommended Direction 5 says "mirroring the existing `pv-skip` strictness without refactoring unrelated humanizer code." Agreed — the new `mockup-skip` marker should match the empty-reason-FAIL rule that humanizer-validator's `kit/fixtures/safe-skip/empty-reason/` and `kit/fixtures/safe-skip/whitespace-only-reason/` lock in for `pv-skip`, and it should have its own typed module under `scripts/lib/skip-marker.ts` inside the new library. No shared code with humanizer-validator's `skip-marker.ts` for this issue.

**Refinement 5 — `apply-change` residue outside a blueprint remains an open gap.** Codex's independent position does not explicitly address the `design-create-mockup/subroutines/targeted/apply-change` operator-improvised dispatch path that my R6 raised. The phase-boundary verifier covers blueprint-wired flows. For `apply-change` run outside a blueprint phase (no subsequent verifier phase wired), the `design-create-mockup/SKILL.md` validation contract still needs to name the verifier subroutine as the post-edit acceptance gate. Synthesis should keep my R6 mitigation language alongside Codex's blueprint-wiring direction.

Net: Codex's independent position is the stronger version of the shared concept on library shape, HTML parsing, manifest binding, blueprint ordering, and in-skill wording demotion. The remaining work for synthesis is to (a) merge those Codex sharpenings into the plan structure, (b) record the 4-line subroutine doc and the typed-module library as two complementary surfaces, (c) pin the length-floor constant, and (d) preserve the apply-change-outside-blueprint guidance.

## Addendum Log

- 2026-05-20: Initial independent planning position drafted from `planning/plan.md` only. Grounded in `.claude/docs/reference-index.md`, `.claude/docs/phase-lifecycle.md`, `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`, `.claude/workflow/skill-shape-contract.md`, `.claude/skills/design-create-mockup/SKILL.md`, all subroutines under `.claude/skills/design-create-mockup/subroutines/`, `.claude/skills/test-verify/SKILL.md`, and `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md`, `verify/content-extraction-coverage.md`, `verify/render-coverage.md`.
- 2026-05-23: Claude rebuttal addendum written against Codex's independent planning position only (lines 1-69 of `codex.md`). Codex's `## Rebuttal Addendum` was not engaged with, per workflow rules. Additional grounding this pass: `.claude/skills/_shared/libraries/humanizer-validator/INDEX.md`, `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/markdown-body.ts`, `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md` (confirmed 4-line stanza shape), and the host `package.json` (confirmed `node-html-parser` ^6.1.13 and `parse5` ^7.2.1 dependencies).
