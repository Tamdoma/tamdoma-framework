# Implementation Plan: Mockup Content Coverage

## Inherited Intent Snapshot

**Requested change:** Execute the planning decision — build a markup-agnostic phase-boundary content-coverage verifier for `design-create-mockup` hosted as `test-verify/verify/mockup-content-coverage`, backed by a shared algorithm library at `.claude/skills/_shared/libraries/mockup-paragraph-coverage/`, wired into every blueprint that consumes `design-create-mockup`, and bound as the Universal Rule executable owner in `design-create-mockup/SKILL.md`.

**Execution outcome sought:** After implementation, no writer paragraph can ship dropped from a `design-create-mockup` deliverable without an explicit, logged operator decision (either a `mockup-skip` marker in the writer file with a non-empty reason, or a checkpoint approval-block override). The verifier runs at the design-phase boundary regardless of which dispatch path the skill executed.

**Why this implementation matters now:** Carried from planning. A consumer-project regression confirmed the existing rule binding is bypassable; the seed report identifies the surfaces and the framework's existing patterns (`test-verify`, `phase-lifecycle.md`) make the fix structural and small.

**Constraints and exclusions:** Carried from planning. No LLM judgment, no posttool hooks, no writer-file reformatting, no replacement of the `data-section` convention. Execution-specific additions: no new host dependencies (`node-html-parser`, `parse5`, `js-yaml` already in `package.json`); one script-naming choice used everywhere; verifier writes only to the test-verify handoff's `outputs.log_path` and never to the producer handoff's log path.

**Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Execution trigger:** Implementation synthesis approved; issue root moves to `I-ready-mockup-content-coverage` after user approval.

## Implementation Scope

Nine ordered execution passes (A through I) that map onto the planning checklist's nine workstreams and interleave them so each pass is independently verifiable before the next begins:

1. **Pass 1** — Library scaffold + `types.ts` + `INDEX.md` (sets the contract before code).
2. **Pass 2** — Nine typed modules under `scripts/lib/` (the executable surface).
3. **Pass 3** — Eighteen-fixture corpus under `kit/fixtures/<category>/<test>/` plus two QA regression fixtures (locks the behavior).
4. **Pass 4** — CLI runner + fixture runner (library is self-contained and verifiable).
5. **Pass 5** — `test-verify` subroutine doc + `test-verify/SKILL.md` catalog update.
6. **Pass 6** — `design-create-mockup/SKILL.md` rebinding (atomic single commit).
7. **Pass 7** — In-line wording demotion of four in-skill census surfaces (atomic single commit).
8. **Pass 8** — Blueprint manifest + blueprint-doc edits across all four blueprints (atomic single commit per blueprint).
9. **Pass 9** — Docs + `package.json` script wiring + full `framework:verify` run.

Pass dependencies: Pass 2 depends on Pass 1's `types.ts`. Pass 4 depends on Passes 1–3 (library is self-contained at end of Pass 4). Pass 5 depends on Pass 4 (subroutine doc points at the CLI runner). Pass 6 can run in parallel with Pass 5 after Pass 4. Passes 7 and 8 depend on Pass 6 (SKILL.md is rebound before census surfaces are demoted and blueprints are wired). Pass 9 depends on Passes 1–8 (docs reflect final state; framework:verify validates the whole stack).

## Non-Goals

Carried from planning `plan.md` (`## Non-Goals` section): no replacement or deletion of in-skill census Steps in this issue; no writer-deliverable reformatting; no semantic equivalence detection; no edit-distance or fuzzy-match thresholds; no operator-tunable match parameters; no hook-layer enforcement on mockup file writes; no replacement of the `data-section` attribute convention; no factoring of the `<!-- METADATA -->` boundary handling into a cross-library utility; no regex-based HTML extraction (`node-html-parser` is the engine); no tightening of `design-create-mockup/SKILL.md` `description` field understatement.

Execution-phase additions to the non-goals list:

- No new host dependencies. `node-html-parser` ^6.1.13, `parse5` ^7.2.1, and `js-yaml` ^4.1.1 are already in `package.json`.
- No subroutine-local script as a fallback path. The typed-modules library under `_shared/libraries/` is the only home for the algorithm.
- No two script-naming conventions in `package.json`. The chosen name (`validators:verify-mockup-coverage-fixtures`) is used everywhere — in `package.json`, in the `INDEX.md`, in the implementation log, and in the synthesis walkthrough.
- No producer-handoff-to-log-path coupling. The runner reads from the test-verify handoff only; the producer handoff's `outputs.log_path` belongs to `design-create-mockup` and must not be overwritten.

## Deliverables

Concrete artifact list (mirrors planning Deliverables 1–13 with execution-phase specificity layered in):

1. **`.claude/skills/_shared/libraries/mockup-paragraph-coverage/INDEX.md`** — algorithm doc; normalization rules; suppression-marker grammar; exit-code semantics (0/1/2); binding contract; pinned `MIN_PROSE_CHARS = 12` constant with rationale.

2. **Nine typed modules under `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/`**:
   - `types.ts` — `WriterParagraph`, `MockupCorpus`, `SkipMarker`, `MatchVerdict`, `ParagraphReport`, `MockupFileReport`, `CoverageReport`, `CoverageHalt` (extends Error with `code` field, mirrors `humanizer-validator/scripts/lib/types.ts` `ValidatorHalt`).
   - `writer-extractor.ts` — uses `js-yaml` to parse `[content_path]/manifest.yaml`; iterates `units[]`; resolves each unit's `path`; strips YAML frontmatter; truncates at `<!-- METADATA -->` (mirroring `humanizer-validator/scripts/lib/markdown-body.ts`); splits body into paragraphs by blank-line boundary; excludes ATX/Setext headings, fenced code blocks, list items whose normalized text is below `MIN_PROSE_CHARS`; emits `WriterParagraph[]` with source line numbers.
   - `mockup-extractor.ts` — uses `node-html-parser`; strips `<script>`, `<style>`, HTML comment nodes, `<noscript>`, `<template>`; walks the DOM as a text-bearing-container walker (never a leaf walker on the same subtree); decodes HTML entities; flattens inline-tag children into surrounding text-node content; emits a normalized text corpus per mockup file.
   - `normalizer.ts` — collapse runs of whitespace to single space; lowercase; strip leading/trailing punctuation.
   - `skip-marker.ts` — regex `/^<!--\s*mockup-skip:\s*(.*?)\s*-->$/`; empty-after-trim and whitespace-only reasons throw `CoverageHalt('MARKER_EMPTY_REASON', ...)`; markers with no following paragraph throw `CoverageHalt('MARKER_NO_TARGET', ...)`; mirrors `humanizer-validator/scripts/lib/skip-marker.ts` strictness without sharing code.
   - `matcher.ts` — normalized substring containment; `MIN_PROSE_CHARS = 12` pinned constant excludes writer paragraphs below the floor as non-prose (reported as `SKIPPED:BELOW_MIN_PROSE_CHARS`); returns per-paragraph `ParagraphReport`.
   - `pairing.ts` — reads design phase handoff dispatch indicator; variant-fan-out mode pairs one writer source set with every `variant-NN-*.html`; per-page-mockup mode pairs each `<page-type>.html` with its writer file via `manifest.yaml/units[]`; throws `CoverageHalt('PAIRING_UNMATCHED_FILE', ...)` when a produced HTML file has no writer counterpart (or vice versa) under the active dispatch mode.
   - `report-emitter.ts` — groups `ParagraphReport[]` by writer file; emits `MockupFileReport[]` per mockup file; aggregates to `CoverageReport`; writes JSON or YAML output mirroring `humanizer-validator/scripts/lib/report-emitter.ts`.
   - `coverage-core.ts` — orchestrator entry point; signature `runCoverage(testVerifyHandoffPath: string): CoverageReport`; calls `pairing` → for each pair calls `writer-extractor` + `mockup-extractor` → `matcher` → `report-emitter`. Mirrors `humanizer-validator/scripts/lib/validator-core.ts`.

3. **`.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/run-coverage.ts`** — Bun CLI; argument shape `--handoff <test-verify-handoff-path>`; reads the test-verify handoff's `inputs.phase_handoff_path` to locate the design-phase handoff; reads `content_path`/`output_path`/`deliverable_dir` from the producer handoff; writes the coverage report to the **test-verify handoff's `outputs.log_path`** (not the producer handoff's log path); exits 0 PASS / 1 FAIL / 2 HALT. Catches `CoverageHalt`, writes `<code>: <message>` to stderr, exits 2.

4. **`.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.ts`** — Bun fixture runner; iterates every `kit/fixtures/<category>/<test>/` directory; reads `expected.json`; calls `runCoverage()` directly (no subprocess) against the fixture inputs; asserts actual report matches expected; exits 0 on all-pass, 1 on any mismatch. Mirrors `humanizer-validator/scripts/verify-validator-fixtures.ts` structure.

5. **Eighteen-fixture corpus under `.claude/skills/_shared/libraries/mockup-paragraph-coverage/kit/fixtures/<category>/<test>/`** with `sample.md` (writer), `sample-mockup.html` (or per-fixture variant/page HTML files), `expected.json`:
   - `known-pass/basic/` — writer with N paragraphs, mockup contains all N. Expected: PASS.
   - `known-fail/dropped-paragraph/` — mockup missing one writer paragraph. Expected: FAIL with the specific paragraph cited.
   - `safe-skip/valid-skip/` — well-formed `mockup-skip` marker with reason. Expected: PASS with skipped reason logged.
   - `safe-skip/empty-reason/` — empty marker reason. Expected: HALT `MARKER_EMPTY_REASON`.
   - `safe-skip/whitespace-only-reason/` — whitespace-only marker reason. Expected: HALT `MARKER_EMPTY_REASON`.
   - `safe-skip/no-following-paragraph/` — marker at end of file with no paragraph below. Expected: HALT `MARKER_NO_TARGET`.
   - `safe-skip/blank-line-before-target/` — marker separated from paragraph by blank line. Expected: HALT `MARKER_NO_TARGET`.
   - `edge/markup-agnostic/` — mockup has zero `data-section` attributes. Expected: PASS.
   - `edge/heavy-markup/` — writer paragraph wrapped in multiple inline tags + line breaks in mockup. Expected: PASS (inline-tag flattening proves out).
   - `edge/metadata-boundary/` — writer has post-`<!-- METADATA -->` content NOT in mockup. Expected: PASS (post-boundary excluded).
   - `edge/apply-change-residue/` — mockup edited post-build, paragraph dropped. Expected: FAIL.
   - `edge/variant-fan-out/` — one writer source, three variant HTMLs; variant-02 drops a paragraph. Expected: FAIL with `failed_files: ["variant-02-*.html"]`.
   - `edge/per-page-mockup-pair/` — three writer files mapped via manifest to three page HTMLs; about page drops a paragraph. Expected: FAIL with `failed_files: ["about.html"]`.
   - `edge/list-paragraphs/` — writer has both a below-`MIN_PROSE_CHARS` list item (correctly skipped) AND an above-floor list item (correctly checked, matched in mockup). Expected: PASS with the short item reported as `SKIPPED:BELOW_MIN_PROSE_CHARS` and the long item reported as `MATCHED`.
   - `edge/fenced-code/` — writer has fenced code block with prose-looking content (correctly excluded from paragraph splitting). Expected: PASS.
   - `edge/unmatched-file/` — produced HTML file has no writer counterpart under the active dispatch mode. Expected: HALT `PAIRING_UNMATCHED_FILE`.
   - `edge/short-prose-skipped/` — writer has a CTA-length paragraph below `MIN_PROSE_CHARS`. Expected: PASS with paragraph reported as `SKIPPED:BELOW_MIN_PROSE_CHARS` (locks the documented floor behavior visibly in the corpus).
   - `edge/no-duplicate-text/` — mockup has a `<p>` containing a `<span>` containing text; the text-bearing-container walker must NOT double-count the span text into the corpus. Expected: PASS with corpus containing the text exactly once (locks the no-duplicate-collection rule).

6. **`.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md`** — 4-line stanza subroutine doc in the existing pattern (`Read:` / `Cross-reference:` / `PASS threshold:` / `FAIL threshold:`); `Cross-reference:` invokes `bun run .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/run-coverage.ts --handoff [test_verify_handoff_path]`.

7. **`.claude/skills/test-verify/SKILL.md`** — `## Subroutines` catalog gets a new alphabetically-positioned row for `verify/mockup-content-coverage`; `description` field updated to include "mockup content coverage" in the advertised list.

8. **`.claude/skills/design-create-mockup/SKILL.md`** — Universal Rules row "Content completeness" executable owner changed to `test-verify/verify/mockup-content-coverage`; Prohibited Operations row "Dropping source paragraphs to fit a layout" enforcement owner rebound to the same verifier; Final Verification section gets authoritative-surface statement + apply-change validation clause; new "Operator Overrides" subsection added.

9. **Four in-skill census surfaces actively demoted in line** (no surviving "BLOCKING" wording):
   - `subroutines/build/variant-builder.md` Step 9.5 — header rewritten to "Paragraph Census (advisory)"; `HALT and fix` instruction removed; lead-in sentence cites the verifier as authoritative.
   - `subroutines/finalize/variant-assembler.md` Step 6 validation-table "Paragraph census" row — Check column updated to "Paragraph census (advisory)"; Pass Criteria column cites the verifier.
   - `subroutines/build/page-builder.md` — page-builder paragraph-census Step (located during implementation pass) demoted with same idiom as variant-builder Step 9.5.
   - `subroutines/finalize/page-assembler.md` Step 5 validation-table "Paragraph census" row — same demotion as variant-assembler.

10. **`.claude/docs/phase-lifecycle.md`** — narrow clarifier added under the existing "after every design-prefixed phase" common-placements bullet: "`design-create-mockup` uses `test-verify/verify/mockup-content-coverage` as the first adjacent verifier." (No redundant top-level bullet; the existing wording already covers the broader rule.)

11. **`.claude/docs/reference-index.md`** — three row edits: new shared library row under `## Shared` immediately after `humanizer-validator`; updated `test-verify` skill row purpose; updated `design-create-mockup` skill row Related Docs.

12. **Blueprint manifest edits across all four blueprints + internal blueprint-doc edits**:
   - `.claude/workspaces/website/blueprints/local-business-website.md`
   - `.claude/workspaces/website/blueprints/ecommerce-website.md`
   - `.claude/workspaces/website/blueprints/national-brand-website.md`
   - `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
   
   In each blueprint: insert a `mockups-content-verify` phase (`skill: test-verify`, `checkpoint: false`, `subroutines: [verify/mockup-content-coverage]`) between `mockups` and `mockups-impeccable-audit` in the `phases:` array; update Mermaid phase-flow diagram; update per-phase summary table (insert row, renumber subsequent rows); update phase-contracts coverage table to add a corresponding handoff-validation row; update narrative phase-walkthrough prose to mention the new verifier phase.

13. **`package.json` script wiring**:
   - Add `"validators:verify-mockup-coverage-fixtures": "bun .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.ts"` to `scripts`.
   - Chain `validators:verify-mockup-coverage-fixtures` into `framework:verify` immediately after `validators:verify-fixtures` (clusters the two validator-library fixture verifiers together).

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

Inherited from planning, extended with execution-specific risks identified across both consultant positions and the rebuttal round.

**R1 — Substring-match false positives.** Carried from planning. Mitigation: whole-paragraph substring containment + `MIN_PROSE_CHARS = 12` floor + fixture coverage. Residual: low.

**R2 — Substring-match false negatives from heavy markup.** Carried from planning. Mitigation: inline-tag flattening in `mockup-extractor.ts` + `edge/heavy-markup/` fixture. Residual: low after fixture lock.

**R3 — Suppression-marker bypass risk.** Carried from planning. Mitigation: marker recorded verbatim in the verifier log; auditing is operator-discretionary at the checkpoint. Residual: design-time tradeoff, accepted.

**R4 — Blueprint sprawl.** Carried from planning. Mitigation: four confirmed blueprint files, atomic per-blueprint commits, post-edit grep audit. Residual: low.

**R5 — `node-html-parser` text-extraction edge cases.** Edge cases the implementation must cover: `<br>` tags inside a paragraph; HTML entities (`&amp;`, `&nbsp;`, `&#8217;`, etc.); `<noscript>` and `<template>` content stripped; **walker must be text-bearing-container only (never both container and descendant on the same subtree)** to avoid double-counting text into the corpus, which would silently inflate matches and hide missing copy. Mitigation: pin the walker rule in `mockup-extractor.ts`; lock with `edge/no-duplicate-text/` fixture. Residual: low after fixture lock.

**R6 — Manifest-shape drift in `write-content`.** If `write-content` changes its `manifest.yaml/units[]` schema, the verifier breaks silently for new mockups. Mitigation: `writer-extractor.ts` validates shape at load time and throws `CoverageHalt('MANIFEST_SHAPE_MISMATCH', ...)` with expected vs found shape. Residual: medium — coordinated change with `write-content` needed if the schema evolves.

**R7 — Blueprint-doc internal drift.** Each blueprint file has 5–7 internal documentation surfaces (Mermaid diagram, summary tables, phase-contract table, prose walkthroughs). Missing one surface in any blueprint leaves the file internally inconsistent. Mitigation: per-blueprint grep checklist (`design-create-mockup`, `mockups`, `mockups-impeccable`, phase-index numbering) covers every surface; Pass 8 regression-diffs each blueprint top-to-bottom. Residual: medium — fixable via review; `contracts:verify` catches phase-contract row mismatches.

**R8 — Runner log-path misdirection.** If the runner consumes the producer handoff as `--handoff` and writes to that handoff's `outputs.log_path`, it overwrites `design-create-mockup`'s execution log. Mitigation: runner consumes the **test-verify handoff** only; reads `inputs.phase_handoff_path` to locate the producer handoff; writes coverage report to the **test-verify handoff's `outputs.log_path`**. Locked in the run-coverage CLI argument shape, the subroutine doc's `Cross-reference:` line, and the implementation INDEX.md binding contract. Residual: zero after the contract is pinned and the subroutine doc is consistent.

**R9 — Pairing silently swallowing unmatched files.** If a produced mockup HTML file has no writer counterpart (e.g., a stale variant-04 left in the output directory after the assignment was reduced to three variants), silent skip-as-out-of-scope hides a real coverage gap. Mitigation: `pairing.ts` throws `CoverageHalt('PAIRING_UNMATCHED_FILE', ...)` with the unmatched filename and active dispatch mode; locked with `edge/unmatched-file/` fixture. Residual: low after fixture lock.

**R10 — Reference-index alphabetical placement collision.** New `mockup-paragraph-coverage` row under `## Shared` could land in a non-canonical spot. Mitigation: place immediately after `humanizer-validator` row so both validator libraries cluster. Residual: low.

**R11 — `framework:verify` chain growth.** Adding `validators:verify-mockup-coverage-fixtures` adds sub-second runtime over 20 small fixtures. No risk of breaking the chain. Residual: negligible.

**R12 — Apply-change residue outside blueprint remains operator-discipline-dependent.** Carried from planning R6. Mitigation: SKILL.md validation-contract clause names the verifier as post-edit acceptance gate; no executable enforcement (out of scope per planning constraints). Residual: design-time tradeoff, acknowledged.

## Ordered Execution Structure

### Pass 1 — Library scaffold + `types.ts` + `INDEX.md`

- [x] Create directory tree: `.claude/skills/_shared/libraries/mockup-paragraph-coverage/{scripts/lib,scripts,kit/fixtures}/`.
- [x] Author `scripts/lib/types.ts` with the eight type exports + `CoverageHalt` exception class (mirrors `humanizer-validator/scripts/lib/types.ts`).
- [x] Author `INDEX.md` with: algorithm doc; normalization rules; suppression-marker grammar; exit-code semantics (0 PASS / 1 FAIL / 2 HALT with `MARKER_EMPTY_REASON`, `MARKER_NO_TARGET`, `PAIRING_UNMATCHED_FILE`, `MANIFEST_SHAPE_MISMATCH`, `MISSING_INPUT` halt codes); binding contract (consumed by `test-verify/verify/mockup-content-coverage`); pinned `MIN_PROSE_CHARS = 12` rationale; **runner handoff-ownership contract** stating the runner consumes the test-verify handoff and writes to that handoff's `outputs.log_path`.

### Pass 2 — Nine typed modules under `scripts/lib/`

- [x] `writer-extractor.ts` per Deliverable 2 spec.
- [x] `mockup-extractor.ts` per Deliverable 2 spec, with the text-bearing-container walker rule explicitly enforced (no leaf-walker descent into already-visited subtrees).
- [x] `normalizer.ts` per Deliverable 2 spec.
- [x] `skip-marker.ts` per Deliverable 2 spec.
- [x] `matcher.ts` per Deliverable 2 spec.
- [x] `pairing.ts` per Deliverable 2 spec (with `PAIRING_UNMATCHED_FILE` halt).
- [x] `report-emitter.ts` per Deliverable 2 spec.
- [x] `coverage-core.ts` per Deliverable 2 spec (orchestrator; signature accepts test-verify handoff path, returns `CoverageReport`).

### Pass 3 — Eighteen-fixture corpus plus QA regression fixtures

- [x] Land all 18 fixtures per Deliverable 5 enumeration plus two QA regression fixtures. Each fixture has `sample.md` (writer) + per-fixture mockup HTML(s) + `expected.json`.

### Pass 4 — CLI runner + fixture runner

- [x] `scripts/run-coverage.ts` per Deliverable 3 spec (test-verify-handoff-as-input contract).
- [x] `scripts/verify-fixtures.ts` per Deliverable 4 spec (direct `runCoverage()` call, no subprocess).
- [x] Run `bun run .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.ts` and confirm all fixtures pass.

### Pass 5 — test-verify subroutine + catalog update

- [x] Author `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md` in 4-line stanza shape. `Cross-reference:` line says: `Run bun run .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/run-coverage.ts --handoff [phase_handoff_path]` where `[phase_handoff_path]` refers to the **test-verify subroutine's own handoff** (not the producer's).
- [x] Update `.claude/skills/test-verify/SKILL.md` `## Subroutines` catalog: insert new row `| verify/mockup-content-coverage | Verifies every writer paragraph appears in the produced mockup HTML files. | A design-create-mockup phase has produced variant or page mockup HTML and content completeness must be confirmed against the writer deliverable. | yes | phase_handoff_path | verdict |` alphabetically between `verify/css-output-coverage` and `verify/remediation-coverage`.
- [x] Update `.claude/skills/test-verify/SKILL.md` `description` field to include "mockup content coverage" alongside the existing advertised verifiers.

### Pass 6 — design-create-mockup SKILL.md rebinding (atomic)

- [x] Universal Rules row "Content completeness" — change executable owner column to `test-verify/verify/mockup-content-coverage`.
- [x] Prohibited Operations row "Dropping source paragraphs to fit a layout" — change enforcement owner column to `test-verify/verify/mockup-content-coverage`.
- [x] Final Verification section — append authoritative-surface statement.
- [x] Final Verification section — append validation-contract clause: "When `targeted/apply-change` runs outside a blueprint phase (no subsequent `test-verify` phase wired), the operator runs `test-verify/verify/mockup-content-coverage` against the touched mockup before accepting the change."
- [x] Insert new "Operator Overrides" subsection after Final Verification and before Sources, documenting `<!-- mockup-skip: <reason> -->` syntax with empty-reason-FAIL, whitespace-only-FAIL, marker-no-target-FAIL rules, and verbatim-reason-logging guarantee.

### Pass 7 — In-line wording demotion (atomic across four files)

- [x] `subroutines/build/variant-builder.md` Step 9.5 — rewrite per Deliverable 9 spec.
- [x] `subroutines/finalize/variant-assembler.md` Step 6 row — rewrite per Deliverable 9 spec.
- [x] `subroutines/build/page-builder.md` — locate and demote the page-builder paragraph-census Step (page-builder equivalent of variant-builder Step 9.5).
- [x] `subroutines/finalize/page-assembler.md` Step 5 row — rewrite per Deliverable 9 spec.
- [x] Verify no "BLOCKING" wording survives in any of the four files for content-completeness checks.

### Pass 8 — Blueprint manifest + blueprint-doc edits (atomic per blueprint)

For each of the four blueprints listed in Deliverable 12:

- [x] Insert `mockups-content-verify` phase between `mockups` and `mockups-impeccable-audit` in the `phases:` array (shape per Deliverable 12).
- [x] Update Mermaid phase-flow diagram.
- [x] Update per-phase summary table (insert row, renumber subsequent rows).
- [x] Update `## Phase Contracts` coverage table to add a corresponding handoff-validation row (`<blueprint>-mockups-content-verify-handoff` per the naming pattern in each blueprint).
- [x] Update narrative phase-walkthrough prose to mention the new verifier phase.
- [x] Grep the blueprint top-to-bottom for `design-create-mockup`, `mockups`, `mockups-impeccable` references and confirm every surface is internally consistent.
- [x] Confirm checkpoint flag posture: `mockups` keeps `checkpoint: true`; new `mockups-content-verify` has `checkpoint: false`; `mockups-impeccable-audit` keeps `checkpoint: false`. Orchestrator's adjacent-verifier grouping handles the gate (`.claude/docs/phase-lifecycle.md`).

### Pass 9 — Docs + package.json wiring + verify

- [x] `.claude/docs/reference-index.md` — add new shared library row under `## Shared` immediately after `humanizer-validator` row.
- [x] `.claude/docs/reference-index.md` — update existing `test-verify` skill row purpose column.
- [x] `.claude/docs/reference-index.md` — update existing `design-create-mockup` skill row Related Docs column.
- [x] `.claude/docs/phase-lifecycle.md` — add the narrow clarifier under the existing "after every design-prefixed phase" common-placements bullet: "`design-create-mockup` uses `test-verify/verify/mockup-content-coverage` as the first adjacent verifier." Do NOT add a redundant top-level bullet.
- [x] `package.json` — add `"validators:verify-mockup-coverage-fixtures"` script entry.
- [x] `package.json` — chain `validators:verify-mockup-coverage-fixtures` into `framework:verify` immediately after `validators:verify-fixtures`.
- [x] Run `bun run validators:verify-mockup-coverage-fixtures` and confirm all fixtures pass.
- [x] Run `bun run skills:scan --json` and confirm pass.
- [x] Run `bun run hooks:typecheck` and confirm pass.
- [x] Run `bun run contracts:verify` and confirm pass (catches blueprint phase-contract row mismatches).
- [x] Run `bun run framework:verify` and confirm pass end-to-end.

## Judge Synthesis

Both consultants converged on the structural execution after one rebuttal round. The 9-pass execution sequence from Claude's position is preserved verbatim; Codex's rebuttal contributes six material sharpenings that the synthesis adopts.

**The single most impactful sharpening from the rebuttal round** is the runner handoff-ownership contract (R8). Claude's original position said `run-coverage.ts --handoff <design-handoff>` writing to `handoff.outputs.log_path`. That would have overwritten `design-create-mockup`'s execution log because `test-verify` (per `.claude/skills/test-verify/SKILL.md` Step 0 and Step 3) owns its own handoff and writes to that handoff's log path. Codex caught this in the independent position; Claude conceded in the rebuttal; both now align on: runner consumes the test-verify handoff, reads `inputs.phase_handoff_path` to locate the producer handoff, writes the coverage report to the test-verify handoff's `outputs.log_path`. This is a real bug that would have shipped if the synthesis had not pinned the contract.

The other five Codex sharpenings adopted by synthesis: (1) `js-yaml` pinned as the manifest parser (already in deps); (2) `PAIRING_UNMATCHED_FILE` halt code added with `edge/unmatched-file/` fixture; (3) `contracts:verify` added as an explicit regression step (catches phase-contract row mismatches even though it runs inside `framework:verify`); (4) `mockup-extractor.ts` walker pinned as text-bearing-container only with `edge/no-duplicate-text/` fixture; (5) `edge/short-prose-skipped/` fixture added to lock the `MIN_PROSE_CHARS = 12` documented behavior visibly in the corpus.

Three Claude refinements held against Codex's independent position via Claude's rebuttal: (1) `coverage-core.ts` as a separate orchestrator module — precedent-fidelity to `humanizer-validator/scripts/lib/validator-core.ts`, which the fixture runner imports directly without a subprocess; (2) phase name `mockups-content-verify` mirrors the existing `content-writing-verify` precedent in live blueprints (Codex agreed via rebuttal); (3) script naming `validators:verify-mockup-coverage-fixtures` mirrors `validators:verify-fixtures` precedent (Codex agreed via rebuttal).

One synthesis-time refinement of both consultants' positions: `phase-lifecycle.md` handling. Claude's position said "do NOT add a bullet" (existing wording covers it). Codex's rebuttal proposed a middle ground: add a narrow clarifier under the existing design-prefixed placement that names the verifier specifically, without creating a competing top-level bullet. Synthesis adopts Codex's middle ground — it satisfies the planning acceptance criterion ("Common-placements list includes 'after every `design-create-mockup` phase'", AC 14) without implying the broader design-prefixed rule was incomplete.

One factual correction: Claude's position incorrectly claimed "11 modules under `scripts/lib/`" while listing 9 (types, writer-extractor, mockup-extractor, normalizer, skip-marker, matcher, pairing, report-emitter, coverage-core). Codex caught the miscount. Synthesis pins the file list, not the count.

The list-item handling needs a clarification both consultants partly addressed: list items are NOT blanket-excluded. Only normalized text below `MIN_PROSE_CHARS = 12` is excluded as non-prose; substantive list items at or above the floor are checked normally. The `edge/list-paragraphs/` fixture exercises both cases — a below-floor item (skipped) and an above-floor item (matched).

## Decision

- **Runner handoff contract**: `run-coverage.ts --handoff <test-verify-handoff-path>`. Runner reads `inputs.phase_handoff_path` to open the producer handoff; writes coverage report to the test-verify handoff's `outputs.log_path`. No producer-handoff overwrite.
- **Module count**: 9 typed modules under `scripts/lib/` named explicitly in Deliverable 2.
- **Fixture count**: 20 fixtures under `kit/fixtures/`: the 18 named in Deliverable 5 plus `edge/unmatched-variant-html/` and `edge/setext-heading/` from the QA fix pass.
- **Exit codes**: 0 PASS, 1 FAIL, 2 HALT. HALT carries a cited `<code>: <message>` to stderr.
- **Mockup-extractor walker**: text-bearing-container only (never both container and descendant in the same subtree). `<span>` text is captured via parent flattening, not as a separate target.
- **List-item handling**: `MIN_PROSE_CHARS = 12` floor applies uniformly. Substantive list items at or above the floor are checked normally; below-floor items are reported `SKIPPED:BELOW_MIN_PROSE_CHARS`.
- **Phase name**: `mockups-content-verify` (matches `content-writing-verify` precedent).
- **Script name**: `validators:verify-mockup-coverage-fixtures` (matches `validators:verify-fixtures` precedent).
- **YAML parser**: `js-yaml` ^4.1.1 (already in `package.json` deps).
- **`phase-lifecycle.md`**: add narrow clarifier under existing "after every design-prefixed phase" bullet; do NOT add a redundant top-level bullet.
- **Verification chain**: explicit `bun run contracts:verify` step in Pass 9 in addition to `framework:verify`.

No real forks remain for the user to decide. Implementation can begin after approval.

## Regression Checklist

- [x] Existing `humanizer-validator` fixtures still pass (no shared-code coupling — confirms library isolation).
- [x] Existing four `design-create-mockup` subroutine Steps still execute under normal conditions (wording demotion does not remove executable behavior, only changes rule framing).
- [x] Existing blueprints' upstream handoff contracts to `mockups-impeccable-audit` still resolve correctly with the new sibling phase inserted between `mockups` and `mockups-impeccable-audit`.
- [x] Existing `reference-index.md` row ordering and other rows are not disturbed (additive only).
- [x] Existing `framework:verify` chain still passes after `validators:verify-mockup-coverage-fixtures` is chained in.
- [x] `bun run contracts:verify` passes (every new blueprint phase-contract row resolves correctly).
- [x] `bun run skills:scan --json` passes (new subroutine doc conforms to skill-shape contract).
- [x] `bun run hooks:typecheck` passes (typed modules compile clean).
- [x] Manual smoke: variant-mode dispatch — three variant HTMLs from one writer source, one variant drops a paragraph — verifier FAILs with `failed_files` citing the right variant.
- [x] Manual smoke: per-page-mockup-mode dispatch — three page HTMLs paired via manifest, one page drops a paragraph — verifier FAILs with `failed_files` citing the right page.
- [x] Manual smoke: valid `mockup-skip` marker — verifier PASSes and logs the reason verbatim.
- [x] Manual smoke: no `data-section` HTML still PASSes when all writer text is present.
- [x] Manual smoke: `targeted/apply-change` outside a blueprint phase — operator drops a paragraph — operator runs the verifier per the SKILL.md validation contract — verifier FAILs.
- [x] Producer handoff's `outputs.log_path` is NOT overwritten by the verifier run (smoke-checked by diffing the design-create-mockup log file before and after the verifier executes).

## Rollout Notes

- This change does NOT alter the writer content file format. The `<!-- mockup-skip: <reason> -->` marker is purely additive.
- Existing mockups without coverage failures will continue to PASS the new verifier.
- Existing mockups with previously-undetected coverage failures (the regression class this issue exists to catch) will now FAIL the new verifier. Operators address each failure per-paragraph by: (a) adding a `mockup-skip` marker with reason in the writer file and re-running the verifier; (b) editing the mockup to include the missing copy; or (c) recording a checkpoint approval-block override.
- Ad-hoc operator invocation for testing existing mockups before merge: construct a minimal test-verify handoff JSON pointing at the existing design-phase handoff and run `bun run .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/run-coverage.ts --handoff <test-verify-handoff>`.
- The `data-section` attribute convention is preserved as an internal helper. The in-line wording demotion does not remove the attribute itself, only the rule's authoritative status. A future DRY refactor (separate follow-up issue) is what removes the `data-section` dependency from the in-skill census Steps.
- No new dependency required — `node-html-parser`, `parse5`, `js-yaml` are already in `package.json`.

## Done Means

- All 13 deliverables committed.
- All 16 planning acceptance criteria (from `planning/plan.md` `## Acceptance Criteria`) confirmed by `check-issue`.
- `bun run validators:verify-mockup-coverage-fixtures` green (20 fixtures pass: the original 18 plus QA regression fixtures for variant unmatched HTML and Setext headings).
- `bun run skills:scan --json` green.
- `bun run hooks:typecheck` green.
- `bun run contracts:verify` green.
- `bun run framework:verify` green end-to-end.
- Reference index pre-merge audit confirms no doc drift.
- Producer-handoff log-path overwrite smoke check passes (R8 mitigation verified live).

## Review Addendum

- Last review date: 2026-05-23
- Checked by agent: Codex
- Checker LLM: GPT-5-based Codex session
- Addendum authored by: Codex
- Issue state: D-merge-mockup-content-coverage
- Summary: Clean Codex re-check. No findings; the implementation satisfies the contract, the canonical `handoff.subroutines` repair is live, and the full verification chain is green.

### Fix Checklist

- [x] No required fixes from this review pass.

### Prior QA Pass (resolved before second-pass review)

2026-05-23 QA reviewer pass found six issues before closeout:

- High: variant fan-out mode silently ignored produced non-variant HTML and could return PASS with zero checked pairs. Fixed in `pairing.ts` by HALTing with `PAIRING_UNMATCHED_FILE` for every produced HTML file that does not match active variant dispatch, and locked with `edge/unmatched-variant-html/`.
- Medium: fixture runner compared only coarse report fields. Fixed by adding exact paragraph expectations, skip-reason checks, no-duplicate corpus occurrence checks, and regression expectations for the cited fixtures.
- Medium: blueprint internal docs still skipped the inserted verifier in selected handoff and assignment surfaces. Fixed across the four mockup-consuming blueprints; reran `contracts:verify`.
- Medium: Setext headings were treated as body paragraphs. Fixed in `writer-extractor.ts` and locked with `edge/setext-heading/`.
- Low: `test-verify/verify/mockup-content-coverage` described HALT cases as FAIL cases. Fixed the stanza to distinguish missing-copy FAIL from malformed-pairing/marker HALT.
- Low: `dev-build-astro` legacy snapshot drift was included because the full framework verifier required the refreshed canonical projection output; retained with full `framework:verify` green.

Final verification after fixes:

- `bun run validators:verify-mockup-coverage-fixtures` passed with 20 fixtures.
- Direct strict compile of the new mockup coverage TypeScript files passed.
- `bun run contracts:verify` passed with existing backlink-portfolio warnings only.
- `bun .claude/skills/test-audit-design-impeccable/test/run-fixtures.ts` passed.
- `bun run framework:verify` passed end-to-end.

## Framework Anchors

### Skills

Carried from planning `plan.md`. Implementation-pass-specific additions:

- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/types.ts` (CoverageHalt exception-class precedent)
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/validator-core.ts` (coverage-core orchestrator precedent)
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/verify-validator-fixtures.ts` (verify-fixtures direct-call precedent)
- `.claude/skills/_shared/libraries/humanizer-validator/kit/fixtures/edge/metadata-boundary/` (METADATA-boundary fixture shape precedent)
- `.claude/skills/test-verify/SKILL.md` Step 0 and Step 3 (handoff-ownership contract — R8 grounding)

### Documentation

Carried from planning `plan.md`. Review-pass additions: `.claude/docs/reference-index.md`, `.claude/docs/validation.md`, `.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`, `.claude/docs/concepts.md`, `.claude/docs/naming-convention.md`.

### Workflow

Carried from planning `plan.md`. Review-pass additions: `.claude/workflow/skill-shape-contract.md`.

### Principles

- `.claude/skills/_principles/principles-design.md`
- `.claude/skills/_principles/principles-test.md`
- `.claude/skills/_principles/principles-write.md`

### Root Artifacts

- `package.json` — confirmed `node-html-parser` ^6.1.13, `parse5` ^7.2.1, `js-yaml` ^4.1.1 deps; confirmed `framework:verify` chain composition and `validators:verify-fixtures` script-naming precedent.

## Doc/Code Tensions

Carried from planning `plan.md` with resolution annotations:

- `design-create-mockup/SKILL.md` Universal Rules table claims "Content completeness" is universally bound. **Resolved by Pass 6** via rebinding the executable owner to the phase-boundary verifier.
- `design-create-mockup/subroutines/finalize/{variant,page}-assembler.md` paragraph census Grep patterns depend on `data-section` markup. **Resolved by Pass 7** via in-line wording demotion + Pass 5 phase-boundary verifier as authoritative.
- `design-create-mockup/SKILL.md` `description` advertises only the variant-exploration flow. **NOT resolved by this issue** (out of scope); tracked separately.
- `design-create-mockup/subroutines/targeted/apply-change.md` lacks coverage check. **Resolved by Pass 6** via SKILL.md validation-contract clause + Pass 8 blueprint-wired follow-up verifier phase.
- `.claude/docs/phase-lifecycle.md` "Common placements" omits post-design-mockup explicitly. **Resolved by Pass 9** via narrow clarifier under the existing design-prefixed placement bullet (not a redundant top-level bullet).

Implementation-pass tensions surfaced and resolved:

- `test-verify` skill handoff-ownership contract was easy to misread from the planning Deliverable 3 wording (the original phrasing implied the runner consumes the producer handoff). **Resolved by this synthesis** via R8 + Decision section + Pass 5 subroutine-doc precise wording — runner consumes the test-verify handoff and writes to that handoff's `outputs.log_path`.

Review-pass tension surfaced and resolved:

- `design-create-mockup/kit/contracts.md` remains the canonical checklist source for `build/variant-builder`, `build/page-builder`, and `finalize/variant-assembler`. **Resolved by C-fix repair** — paragraph census rows now use advisory early-detection wording and name `test-verify/verify/mockup-content-coverage` as the authoritative content-completeness verifier.
- `.claude/workflow/orchestrator/handoff-schema.md` defines the selected-target field as top-level `handoff.subroutines`, but the mockup coverage verifier previously read and fixtures wrote `inputs.subroutines`. **Resolved by C-fix repair** — the verifier type, mode detector, schema guard, and generated fixture handoffs now use top-level `subroutines`, with fixture coverage and focused reproduction confirming canonical per-page detection.

## Addendum Log

- Placeholder file created during issue import.
- 2026-05-23: Both implementation consultants completed independent positions plus owned rebuttal addendums. Synthesis pass adopted Claude's 9-pass execution sequence with Codex's six material sharpenings layered in: runner handoff-ownership contract (R8); `js-yaml` pinned as manifest parser; `PAIRING_UNMATCHED_FILE` halt + fixture; explicit `contracts:verify` regression step; text-bearing-container walker rule + `edge/no-duplicate-text/` fixture; `edge/short-prose-skipped/` fixture. Synthesis-time refinements: `phase-lifecycle.md` narrow clarifier (Codex middle ground over Claude's "no bullet at all"); module count corrected from "11" to 9 named modules; list-item handling clarified as MIN_PROSE_CHARS-driven uniformly. No real fork remained for user choice after one rebuttal round.
- 2026-05-23: Second-pass check review (Claude). Codex implementation pass clean against the 13-deliverable contract. Advance to `D-merge` deferred — operator scoped this turn to "check codex implementation"; advancing workflow state requires explicit authorization. Verification surfaces all green: 20/20 mockup coverage fixtures, hooks typecheck, skills shape scanner (59 compliant), contracts verifier (only pre-existing unrelated test-audit-backlink-portfolio warnings), full framework:verify chain. Grounding: `.claude/docs/validation.md`, `.claude/workflow/skill-shape-contract.md`, `.claude/docs/naming-convention.md`.
- 2026-05-23: Contract review (Codex, GPT-5-based Codex session). Routed to `C-fix` because `writer-extractor.ts` recognizes only backtick fences and treats valid `~~~` fenced code as a writer paragraph; reviewer reproduced a false FAIL with a temp handoff. Verification run during review: 20/20 mockup coverage fixtures passed, `contracts:verify` passed with pre-existing backlink-portfolio warnings, `skills:scan --json` passed, and the impeccable-audit fixture smoke passed.
- 2026-05-23: Mandatory QA reviewer pass (Codex, GPT-5-based Codex session). Verified the C-fix repair with no findings: `writer-extractor.ts` now excludes matching backtick and tilde fenced code blocks; `edge/fenced-code` includes visible mockup copy plus prose-looking text inside both fence styles; targeted extractor smoke returned only the visible paragraph; `bun run validators:verify-mockup-coverage-fixtures` passed 20/20. Marked the active Review Addendum Fix Checklist complete.
- 2026-05-23: Contract review (Codex, GPT-5-based Codex session). Routed back to `C-fix` because the live design-create-mockup contract file still makes the old `data-section` paragraph census a HALTing canonical checklist item for builder/assembler validation, contradicting the new authoritative phase-boundary verifier. Verification run during review: `bun run validators:verify-mockup-coverage-fixtures` passed 20/20 and `bun run skills:scan --json` passed.
- 2026-05-23: Third-pass re-check (Claude). Confirmed the prior Codex C-fix finding still stands at `kit/contracts.md:71` (Per-Variant) and `:106` (Page Mockup) — both still spell out HALTing `CONTENT_CENSUS_FAILED` paragraph census in canonical checklists. Concretized the "any remaining phase checklist wording" sub-item by naming `subroutines/phases/whole-skill-homepage-variants.md:259` as a specific drifted surface that still says "Paragraph census passed" as a hard pass requirement with no advisory framing or verifier citation (sibling `whole-skill-page-mockups.md` is clean). Reconciled main-checkout drift: both checkouts now at `C-fix-mockup-content-coverage/`. Verification chain re-run during review: 20/20 mockup coverage fixtures, `hooks:typecheck` clean, `skills:scan` 59 COMPLIANT (0 failures), `contracts:verify` ok (only pre-existing unrelated test-audit-backlink-portfolio warnings), `framework:verify` end-to-end green. Grounding: `.claude/docs/validation.md`, `.claude/workflow/skill-shape-contract.md`, `.claude/docs/naming-convention.md`, `.claude/docs/framework-overview.md`.
- 2026-05-23: Mandatory QA reviewer pass (Codex, GPT-5-based Codex session). Verified the C-fix contract wording repair with no findings: `kit/contracts.md` Per-Variant and Page Mockup paragraph census rows are advisory and cite `test-verify/verify/mockup-content-coverage` as authoritative; `whole-skill-homepage-variants.md` now uses the same advisory framing. Targeted paragraph-census grep found only intentional advisory wording. `bun run validators:verify-mockup-coverage-fixtures` passed 20/20 and `bun run skills:scan --json` passed with no violations, findings, regressions, or scanner errors. Marked the active Review Addendum Fix Checklist complete.
- 2026-05-23: Contract review (Codex, GPT-5-based Codex session). Routed back to `C-fix` because the verifier's mode detector reads `inputs.subroutines` while the framework handoff schema and skill-shape contract define selected targets as top-level `handoff.subroutines`; fixture generation mirrors the wrong shape, so the current green fixture run does not lock the canonical handoff contract. Focused reproduction returned `variant-fan-out` for a canonical top-level `subroutines: ["prep/page-planner"]` handoff. Verification during review: `bun run validators:verify-mockup-coverage-fixtures` passed 20/20 and `bun run skills:scan --json` passed clean.
- 2026-05-23: Fourth-pass re-check (Claude) — concurs with the prior Codex C-fix routing on the `handoff.subroutines` shape mismatch. Independently confirmed the violation against `.claude/workflow/orchestrator/handoff-schema.md:122` (defines `subroutines` as a top-level handoff field) and `:130` ("The canonical selected-target field is `handoff.subroutines`. Runtime readers consume the plural array through the centralized subroutine registry helper."). Reproduced across four code surfaces: `pairing.ts:6` (`handoff.inputs.subroutines`), `types.ts:75-87` (`DesignMockupHandoff.inputs.subroutines?`), `coverage-core.ts:76` (schema validator checks `candidate.inputs` for the field), `verify-fixtures.ts:60-72` (fixture generator writes `inputs.subroutines` on producer handoffs). Concretized the active Fix Checklist with line citations for each surface and added a discrete sub-item for the `coverage-core.ts:76` validator (previously implicit under the type-change sub-item). Earlier C-fix wording repairs to `kit/contracts.md` and `subroutines/phases/whole-skill-homepage-variants.md` remain landed and confirmed clean by paragraph-census grep. Verification chain re-run during review: 20/20 mockup coverage fixtures, `hooks:typecheck` clean, `skills:scan` 0 violations / 0 findings / 0 regressions / 0 orphans / 0 errors, `contracts:verify` ok (only pre-existing unrelated `test-audit-backlink-portfolio` warnings). State stays at `C-fix-mockup-content-coverage` in both checkouts (already in sync from concurrent rename). Grounding: `.claude/docs/validation.md`, `.claude/workflow/skill-shape-contract.md`, `.claude/workflow/orchestrator/handoff-schema.md`, `.claude/docs/framework-overview.md`.
- 2026-05-23: Mandatory QA reviewer pass (Codex, GPT-5-based Codex session). Verified the C-fix `handoff.subroutines` repair with no findings: `DesignMockupHandoff` has top-level `subroutines`, `detectMockupMode()` reads `handoff.subroutines`, `coverage-core.ts` validates the top-level field, and `verify-fixtures.ts` writes top-level producer `subroutines` without `chosen_variant_path` or `composition_maps_path` fixture fallback. Focused reproduction returned `per-page-mockup` for canonical `subroutines: ["prep/page-planner"]`; `bun run validators:verify-mockup-coverage-fixtures` passed 20/20; `bun run skills:scan --json` passed with no violations, findings, regressions, or scanner errors; `bun run hooks:typecheck` passed. Marked the active Review Addendum Fix Checklist complete.
- 2026-05-23: Fourth-pass check review (Claude). Clean — no findings. Independently re-verified all four code surfaces of the `handoff.subroutines` repair against `.claude/workflow/orchestrator/handoff-schema.md:122,130`: `types.ts:75-87` carries `subroutines?: string[]` at the handoff top level; `pairing.ts:6` reads `handoff.subroutines`; `coverage-core.ts:74` validates via `hasOptionalStringArrayField(candidate, 'subroutines')` against the top-level candidate; `verify-fixtures.ts:60-70` writes producer handoffs with `subroutines` at top level and no `chosen_variant_path`/`composition_maps_path` fallback, so the `edge/per-page-mockup-pair` fixture proves the canonical top-level field drives detection. Earlier C-fix wording repairs (`kit/contracts.md` advisory wording, `subroutines/phases/whole-skill-homepage-variants.md` advisory framing) remain landed. Verification chain green: 20/20 mockup coverage fixtures, `hooks:typecheck` clean, `skills:scan` 0 violations / 0 findings / 0 regressions / 0 orphans / 0 errors, `contracts:verify` ok (only pre-existing unrelated `test-audit-backlink-portfolio` malformed-outputs warnings). Advancing `C-ready → D-merge` per the check-issue contract; rename applied in both the worktree and the main checkout. Grounding: `.claude/docs/validation.md`, `.claude/workflow/skill-shape-contract.md`, `.claude/workflow/orchestrator/handoff-schema.md`, `.claude/docs/framework-overview.md`.
- 2026-05-23: Contract review (Codex, GPT-5-based Codex session). No findings. Confirmed the 13-deliverable implementation contract, top-level `handoff.subroutines` mode detection, advisory paragraph-census wording, reference-index row, and blueprint verification-phase wiring. Verification run during review: focused canonical handoff smoke returned `per-page-mockup`; `bun run validators:verify-mockup-coverage-fixtures` passed 20/20; `bun run skills:scan --json` passed clean; `bun run hooks:typecheck` passed; `bun run contracts:verify` passed with only pre-existing `test-audit-backlink-portfolio` warnings; `bun .claude/skills/test-audit-design-impeccable/test/run-fixtures.ts` passed; `bun run framework:verify` passed end-to-end. State remains `D-merge-mockup-content-coverage` in both checkouts.
