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

**Decision trigger:** Synthesized `plan.md` is approved and ready for implementation. All planning forks (verifier home, shared library shape, HTML-extraction engine, writer-extraction contract, in-skill census disposition, suppression-marker strictness, blueprint ordering, threshold pinning, `apply-change`-outside-blueprint coverage, verifier output shape) are decided in `## Decision` below.

## Scope

1. **New shared library** at `.claude/skills/_shared/libraries/mockup-paragraph-coverage/`, following the `humanizer-validator` host-codebase precedent: typed Bun modules under `scripts/lib/` (writer extraction, HTML extraction via `node-html-parser`, normalization, matching, pairing, report emission, skip-marker handling); a CLI runner and a fixture runner under `scripts/`; an `INDEX.md` documenting the algorithm and binding contract; a `kit/fixtures/<category>/<test>/sample.md + expected.json` corpus.
2. **New phase-boundary verifier subroutine** at `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md`, written in the existing 4-line stanza shape (`Read:` / `Cross-reference:` / `PASS threshold:` / `FAIL threshold:`) used by `verify/content-writing-coverage` and siblings. The subroutine's `Cross-reference:` line directs the verifier agent at the shared library's CLI runner, which invokes the typed modules.
3. **Writer extraction contract**: read the writer phase's `manifest.yaml`, prefer the `units[]` inventory, resolve each unit's `path`, strip YAML frontmatter, truncate at the `<!-- METADATA -->` boundary (mirroring `humanizer-validator/scripts/lib/markdown-body.ts`), then split into paragraphs. Carry source file + start line + end line per paragraph.
4. **Mockup extraction contract**: parse mockup HTML with `node-html-parser`; strip `<script>`, `<style>`, and HTML comment nodes; collect text from text-bearing elements (`p`, `h1`-`h6`, `li`, `blockquote`, `dt`, `dd`, `td`, `th`, `figcaption`, `button`, anchor text); flatten inline tags before normalization; normalize whitespace and lowercase.
5. **Match contract**: normalized substring containment of writer paragraph against mockup corpus. `MIN_PROSE_CHARS = 12` pinned constant in `match-rules.md` and `scripts/lib/matcher.ts`, fixture-covered. No LLM judgment, no semantic equivalence, no edit-distance, no operator-tunable parameters.
6. **Suppression-marker syntax**: `<!-- mockup-skip: <reason> -->` on its own line immediately above a writer paragraph. Empty-after-trim and whitespace-only reasons → FAIL with `MARKER_EMPTY_REASON`. Own `scripts/lib/skip-marker.ts` module mirroring `humanizer-validator/scripts/lib/skip-marker.ts` strictness without sharing code.
7. **Rebound enforcement surface** in `.claude/skills/design-create-mockup/SKILL.md`: Universal Rules row "Content completeness" lists `test-verify/verify/mockup-content-coverage` as the executable owner; Prohibited Operations row "Dropping source paragraphs to fit a layout" rebinds enforcement owner to the same verifier; Final Verification section names the verifier as the authoritative enforcement surface; a new "Operator Overrides" subsection documents the suppression-marker syntax; the validation contract names the verifier as the post-edit acceptance gate for `targeted/apply-change` runs outside a blueprint phase.
8. **In-skill census wording actively demoted in line** (not appended-to): existing Step 9.5 in `build/variant-builder`, Step 6 in `finalize/variant-assembler`, validation step in `build/page-builder`, Step 5 in `finalize/page-assembler` have their rule statements rewritten — "BLOCKING" replaced with "advisory; authoritative check is `test-verify/verify/mockup-content-coverage`". Refactoring these steps to call the shared library and drop their `data-section` dependency is an explicit follow-up issue.
9. **Blueprint wiring**: every blueprint phase that invokes `design-create-mockup` gains a sibling `test-verify` phase immediately after, using `subroutines: ["verify/mockup-content-coverage"]`. The verifier phase is the FIRST adjacent verification phase, running before any design-audit phase; the checkpoint gate fires after both have run.
10. **`.claude/docs/phase-lifecycle.md`** "Common placements" list adds: "after every `design-create-mockup` phase".
11. **`.claude/docs/reference-index.md`** updated for the new shared library row under `## Shared`, the updated `test-verify` row purpose, and the updated `design-create-mockup` Related Docs column.

## Non-Goals

- Replacing or deleting the existing in-skill paragraph census Steps in this issue. Their authority is removed via in-line wording demotion; their structure stays. Refactoring them to call the shared library and drop their `data-section` dependency is an explicit follow-up issue.
- Reformatting writer deliverables. Only the suppression marker is additive.
- Semantic equivalence detection.
- Edit-distance or fuzzy-match thresholds. Substring containment only.
- Operator-tunable match parameters. `MIN_PROSE_CHARS` is a pinned constant, not a knob.
- Hook-layer enforcement on mockup file writes.
- Replacing the `data-section` attribute convention itself. It stays as an internal helper for content density splitting.
- Factoring `<!-- METADATA -->` boundary handling out of `humanizer-validator` into a cross-library utility. Mirror the contract in the new library; deduplicate later only if both validators prove they need a common base.
- Regex-based HTML extraction. The verifier uses `node-html-parser`. Regex is allowed only inside narrow fixture assertions.
- Tightening `design-create-mockup/SKILL.md` `description` field understatement (a real doc/code tension; see `## Doc/Code Tensions`) is tracked separately.

## Deliverables

1. `.claude/skills/_shared/libraries/mockup-paragraph-coverage/INDEX.md` — algorithm doc, normalization rules, suppression-marker grammar, exit semantics, binding contract, pinned `MIN_PROSE_CHARS = 12` constant.
2. `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/` — typed Bun modules:
   - `writer-extractor.ts` (manifest-driven; reads `units[]`; strips frontmatter; truncates at `<!-- METADATA -->`; splits paragraphs with source line numbers)
   - `mockup-extractor.ts` (uses `node-html-parser`; strips non-content; collects text-bearing elements; flattens inline tags; normalizes)
   - `normalizer.ts` (whitespace, lowercase, leading/trailing punctuation)
   - `matcher.ts` (substring containment; honors `MIN_PROSE_CHARS`)
   - `skip-marker.ts` (parses `<!-- mockup-skip: <reason> -->`; empty-after-trim and whitespace-only → FAIL)
   - `pairing.ts` (variant-fan-out vs per-page-mockup pairing rules driven by handoff dispatch indicator)
   - `report-emitter.ts` (grouped `MATCHED | MISSING | SKIPPED:<reason>` with writer file/line + mockup excerpt citations)
3. `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/run-coverage.ts` — CLI runner consuming `--handoff <path>`; invokes the typed modules; writes report to `handoff.outputs.log_path`; exit 0 on PASS, non-zero on FAIL.
4. `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.ts` — fixture verification driver running under Bun.
5. `.claude/skills/_shared/libraries/mockup-paragraph-coverage/kit/fixtures/<category>/<test>/sample.md + expected.json` corpus covering: known-pass, known-fail (dropped paragraph), safe-skip/valid-skip, safe-skip/empty-reason, safe-skip/whitespace-only-reason, edge/markup-agnostic (no `data-section`), edge/heavy-markup (writer paragraph wrapped in inline tags), edge/metadata-boundary (post-`<!-- METADATA -->` content excluded), edge/apply-change-residue, edge/variant-fan-out (one writer source → N variant HTMLs), edge/per-page-mockup-pair (one HTML per page-type matched via manifest).
6. `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md` — 4-line stanza subroutine pointing at the CLI runner.
7. `.claude/skills/test-verify/SKILL.md` — `## Subroutines` catalog updated with the new entry; `description` field updated to advertise mockup content coverage.
8. `.claude/skills/design-create-mockup/SKILL.md` — Universal Rules row rebound, Prohibited Operations row rebound, Final Verification section updated, new "Operator Overrides" subsection added, validation contract names the verifier as post-edit acceptance gate for `targeted/apply-change` runs outside a blueprint phase.
9. In-line wording demotion of in-skill census steps: `build/variant-builder.md` Step 9.5, `finalize/variant-assembler.md` Step 6, `build/page-builder.md` validation step, `finalize/page-assembler.md` Step 5 — "BLOCKING" replaced with "advisory; authoritative check is `test-verify/verify/mockup-content-coverage`" at the rule statement itself.
10. `.claude/docs/phase-lifecycle.md` — common-placements bullet added.
11. `.claude/docs/reference-index.md` — three rows updated (new shared library row, updated `test-verify` row purpose, updated `design-create-mockup` Related Docs).
12. Blueprint manifest edits — every blueprint that wires `design-create-mockup` gains a sibling `test-verify` phase using `verify/mockup-content-coverage` as the FIRST adjacent verifier before any design-audit phase.
13. `package.json` scripts: `test:mockup-paragraph-coverage` running `verify-fixtures.ts`, chained into `framework:verify`.

## Inputs Reviewed

- Imported seed report: `issues/P-draft-mockup-content-coverage.md` (deleted post-import).
- `.claude/skills/design-create-mockup/SKILL.md` (Universal Rules, Prohibited Operations, Subroutines catalog, Final Verification).
- `.claude/skills/design-create-mockup/subroutines/build/variant-builder.md`, `build/page-builder.md`, `finalize/variant-assembler.md`, `finalize/page-assembler.md`, `phases/whole-skill-homepage-variants.md`, `phases/whole-skill-page-mockups.md`, `targeted/apply-change.md`.
- `.claude/skills/_shared/subroutines/targeted/apply-change.md` (shared focused-change skeleton; no coverage hook).
- `.claude/skills/test-verify/SKILL.md` and `subroutines/verify/*.md` (existing 4-line-stanza pattern: `content-writing-coverage`, `content-extraction-coverage`, `render-coverage`, `component-coverage`, `css-output-coverage`, `remediation-coverage`).
- `.claude/skills/_shared/libraries/humanizer-validator/INDEX.md` (host-codebase shared-validator precedent — typed-Bun-modules layout, `kit/fixtures/<category>/<test>` corpus shape, rule-runner pattern).
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/markdown-body.ts` (existing `<!-- METADATA -->` boundary contract).
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/skip-marker.ts` (existing `pv-skip` strictness precedent for empty-reason FAIL).
- `.claude/skills/_shared/libraries/humanizer-validator/kit/fixtures/safe-skip/` (existing safe-skip fixture patterns to mirror — `valid-skip/`, `empty-reason/`, `whitespace-only-reason/`).
- `.claude/workflow/skill-shape-contract.md` (mode-independent dispatch, omitted-target local planning, Universal-Rule enforcement guidance).
- `.claude/docs/phase-lifecycle.md` (common placements; explicit "test-verify phase right after the work phase" pattern; checkpoint gate semantics).
- `.claude/docs/reference-index.md` (the lookup map for all touched files).
- `.claude/docs/validation.md` (hook-layer interaction expectations; deterministic verification phase doctrine).
- `.claude/docs/architecture.md` (deterministic verification + fixture-backed shared validators as part of `framework:verify`).
- `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md` (vocabulary anchoring).
- Host `package.json` (confirmed `node-html-parser` ^6.1.13 and `parse5` ^7.2.1 dependencies; no new dependency required).

## Findings

1. **The framework already has a phase-boundary verifier home.** `test-verify` is "for deterministic cross-references, not open-ended review" and ships five sibling coverage subroutines using identical input shape (`phase_handoff_path`, optional `previous_phase_handoff_path`, PASS/FAIL with citations). The new verifier slots in here with no new skill scaffold cost.
2. **Phase-lifecycle.md already endorses the pattern.** It explicitly states: "If a blueprint needs semantic or fidelity checks, it inserts a separate `test-verify` phase right after the work phase that produced the risky output." Common placements already include "after content writing" and "after rendered page assembly". Adding "after every `design-create-mockup` phase" is the documented next step.
3. **The existing in-skill census is markup-conditional.** Both `finalize/variant-assembler` Step 6 and `finalize/page-assembler` Step 5 count `<p>` per `data-section` attribute. A mockup HTML without `data-section` attributes yields zero source-sections detected → the census passes vacuously. This is the seed report's "silently bypassable" surface.
4. **Subroutine-owned binding is the structural defect.** The Universal Rule lists `build/variant-builder`, `build/page-builder`, `finalize/variant-assembler` as executable owners. `targeted/apply-change` (advertised in the SKILL.md catalog) carries no census. Any future dispatch mode added to the catalog must also be re-bound — the contract leaks every new owner.
5. **The seed's suppression-marker syntax is sound.** `<!-- mockup-skip: <reason> -->` is a standard HTML comment, lives in the markdown writer file at paragraph boundaries, is parsable with deterministic regex, persists across runs, and is operator-discoverable when grepping the writer file. Empty reason → FAIL is the explicit-logged-decision rule.
6. **Text-similarity matching is tractable without LLM judgment.** Writer markdown → paragraph list driven by `manifest.yaml/units[]` plus `<!-- METADATA -->` truncation. Mockup HTML → normalized text corpus via `node-html-parser` (script/style/comment stripped, inline tags flattened). Match each writer paragraph as a normalized substring of the mockup corpus, gated by `MIN_PROSE_CHARS` floor.
7. **The verifier serves both dispatch modes.** Variant mode produces N variant HTML files from one writer content source; every variant must pass coverage independently. Page-mockup mode produces one HTML per page type, each matched to its page's writer content file. The pairing module accepts a `(writer_dir, mockup_dir)` handoff and the design phase handoff's dispatch indicator, then iterates the produced files using the right pairing rule.
8. **`apply-change` is a real residual gap.** Even with the phase-boundary verifier, an operator-improvised bounded edit can drop a paragraph. The fix is two-pronged: (a) blueprint phases that wire `apply-change` for mockups also wire the verifier after, and (b) the `design-create-mockup/SKILL.md` validation contract names the verifier as the post-edit acceptance gate when `apply-change` runs outside a blueprint phase.
9. **The orchestrator already supports per-paragraph operator override at the checkpoint.** A FAIL emits a per-paragraph report. The operator either adds a `mockup-skip` marker with reason (re-runs the verifier; the marker persists in the writer file as an audit trail) or records a checkpoint-approval-block override. The override is logged, not silent.
10. **The host codebase has a shared-validator precedent.** `.claude/skills/_shared/libraries/humanizer-validator/` ships typed Bun modules under `scripts/lib/` (`markdown-body.ts`, `paragraph-splitter.ts`, `skip-marker.ts`, `report-emitter.ts`, `rule-loader.ts`, `rule-runner.ts`) plus a `kit/fixtures/<category>/<test>/sample.md + expected.json` corpus organized into known-pass/known-fail/edge/safe-skip/drift directories. The new library mirrors this layout to fit the established pattern, not introduce a parallel one.
11. **The host project already has structured HTML parsers.** `node-html-parser` (^6.1.13) and `parse5` (^7.2.1) are declared in `package.json`. There is no dependency cost to switching the verifier's mockup-extraction path from regex to a structured parser. `node-html-parser` is the right pick (lighter than `parse5` for the text-extraction use case).
12. **The `<!-- METADATA -->` boundary contract is already implemented.** `humanizer-validator/scripts/lib/markdown-body.ts` defines the body-end index as the line whose trimmed content equals `<!-- METADATA -->`. The new library mirrors this contract directly in its own writer-extractor; cross-library helper extraction is deferred.
13. **Doc/code tensions exist.** The `design-create-mockup/SKILL.md` `description` advertises only the variant exploration flow ("Creates multiple homepage variants different styles"). It also exposes a page-mockups mode and is reachable via operator-improvised dispatch. The descriptor understatement contributes to operators picking dispatch paths that bypass the rule bindings. (See `## Doc/Code Tensions`.)

## Judge Synthesis

Both consultants converged on the structural decision after one rebuttal round: a `test-verify/verify/mockup-content-coverage` subroutine backed by a `.claude/skills/_shared/libraries/mockup-paragraph-coverage/` library, with the in-skill census stripped of authoritative status. No real fork remains for the user to decide.

Five forks were real and got resolved by the rebuttal round in Codex's favor: (1) library shape — typed Bun modules under `scripts/lib/` following the `humanizer-validator` precedent, not Claude's original prose-doc-plus-fixtures-script framing; (2) HTML extraction — `node-html-parser`, not regex; (3) writer extraction — manifest-driven with `<!-- METADATA -->` truncation, not naive markdown blank-line splitting; (4) blueprint ordering — coverage as the first adjacent verifier before any design-audit phase, not just a sibling after the design phase; (5) in-skill census wording — actively rewritten in line ("BLOCKING" → "advisory; authoritative check is …"), not a tail-note appended below the unchanged rule statement.

Three forks were complementary rather than competing and got merged: (a) the 4-line subroutine doc and the typed-module library coexist — the subroutine is the agent-facing contract pointing at the CLI runner, the typed modules are the executable surface; (b) the suppression-marker module mirrors `humanizer-validator`'s `pv-skip` strictness via fixture cases (`valid-skip/`, `empty-reason/`, `whitespace-only-reason/`) but ships its own typed module without sharing code; (c) Claude's R6 `apply-change`-outside-blueprint mitigation (SKILL.md validation contract names the verifier as the post-edit acceptance gate) is preserved alongside Codex's blueprint-wiring direction.

One Claude refinement got pinned more precisely: `MIN_PROSE_CHARS = 12` is a length-floor below which a writer paragraph is treated as non-prose (CTA copy, anchor text, isolated heading remnant). It is not a similarity tolerance. Synthesis pins it as a documented constant in `match-rules.md` and `scripts/lib/matcher.ts`, fixture-covered, not exposed as an operator-tunable parameter — which honors Codex's anti-drift posture without losing protection against false-positive failures on legitimately short copy.

## Decision

- **Verifier home**: `test-verify/verify/mockup-content-coverage` subroutine (not a new peer test skill).
- **Shared library shape**: `.claude/skills/_shared/libraries/mockup-paragraph-coverage/` mirroring the `humanizer-validator` host-codebase layout: typed Bun modules under `scripts/lib/`; `kit/fixtures/<category>/<test>/sample.md + expected.json` corpus; CLI runner + fixture runner under `scripts/`; `INDEX.md` documenting the algorithm and binding contract.
- **HTML extraction engine**: `node-html-parser`. No regex extractor anywhere except inside narrow fixture assertions.
- **Writer extraction contract**: manifest-driven (`manifest.yaml/units[]/<path>`), frontmatter-stripped, truncated at `<!-- METADATA -->`, mirroring `humanizer-validator/scripts/lib/markdown-body.ts`. Paragraph splitting carries source file + start line + end line.
- **Match algorithm**: normalized substring containment of writer paragraph against mockup corpus. `MIN_PROSE_CHARS = 12` pinned constant; no LLM judgment, no edit-distance, no operator-tunable parameters.
- **Suppression marker**: `<!-- mockup-skip: <reason> -->` on its own line immediately above a writer paragraph. Empty-after-trim and whitespace-only → FAIL with `MARKER_EMPTY_REASON`. Own `scripts/lib/skip-marker.ts` mirroring `pv-skip` strictness without sharing code.
- **In-skill census disposition**: in-line wording demotion ("BLOCKING" → "advisory; authoritative check is `test-verify/verify/mockup-content-coverage`") in `build/variant-builder` Step 9.5, `finalize/variant-assembler` Step 6, `build/page-builder` validation, `finalize/page-assembler` Step 5. Steps are NOT deleted. Refactoring them to call the shared library and drop the `data-section` dependency is an explicit follow-up issue.
- **Blueprint wiring**: `verify/mockup-content-coverage` is the FIRST adjacent verification phase after `design-create-mockup`, running before any design-audit phase, inside the same checkpoint gate.
- **`apply-change`-outside-blueprint coverage**: `design-create-mockup/SKILL.md` validation contract names `test-verify/verify/mockup-content-coverage` as the post-edit acceptance gate when `apply-change` runs without a subsequent blueprint-wired verifier phase.
- **Verifier output shape**: per-paragraph PASS/FAIL with `writer_paragraph → MATCHED | MISSING | SKIPPED:<reason>` grouped by writer file. Output goes to `handoff.outputs.log_path`.
- **Doc/code-tension status**: `design-create-mockup/SKILL.md` `description` understatement (Finding 13, `## Doc/Code Tensions`) is OUT of scope for this issue; tracked separately.

## Detailed Checklist

### A. Shared library — directory + INDEX

- [ ] Create `.claude/skills/_shared/libraries/mockup-paragraph-coverage/` directory.
- [ ] Author `INDEX.md`:
  - algorithm doc (writer extraction → mockup extraction → normalization → match)
  - normalization rules (whitespace, lowercase, leading/trailing punctuation)
  - suppression-marker grammar (regex + empty-after-trim and whitespace-only FAIL behavior)
  - exit semantics (PASS/FAIL aggregation, `MARKER_EMPTY_REASON` error code)
  - binding contract (consumed by `test-verify/verify/mockup-content-coverage`; in a follow-up, by the demoted in-skill census)
  - pinned constant `MIN_PROSE_CHARS = 12` with rationale

### B. Shared library — typed modules under `scripts/lib/`

- [ ] `writer-extractor.ts`:
  - reads `phase_handoff.inputs.content_path/manifest.yaml`
  - iterates `units[]`, resolves each unit's `path`
  - strips YAML frontmatter
  - truncates at `<!-- METADATA -->` (mirroring `humanizer-validator/scripts/lib/markdown-body.ts`)
  - splits body into paragraphs by blank-line boundary; excludes ATX/Setext headings, fenced code blocks, list items below the prose-length threshold
  - emits `{ writer_file, start_line, end_line, raw_text, normalized_text, skip_reason? }`
- [ ] `mockup-extractor.ts`:
  - parses mockup HTML using `node-html-parser`
  - removes `<script>`, `<style>`, and HTML comment nodes
  - walks the DOM collecting text from text-bearing elements (`p`, `h1`-`h6`, `li`, `blockquote`, `dt`, `dd`, `td`, `th`, `figcaption`, `button`, anchor text)
  - flattens inline-tag children into surrounding text-node content
  - emits a normalized text corpus per mockup file
- [ ] `normalizer.ts`:
  - collapse runs of whitespace to single space
  - lowercase
  - strip leading/trailing punctuation
- [ ] `skip-marker.ts`:
  - parses `<!-- mockup-skip: <reason> -->` on its own line immediately above a writer paragraph
  - empty-after-trim reason → FAIL with `MARKER_EMPTY_REASON`
  - whitespace-only reason → FAIL with `MARKER_EMPTY_REASON`
  - mirrors `humanizer-validator/scripts/lib/skip-marker.ts` strictness without sharing code
- [ ] `matcher.ts`:
  - normalized substring containment of writer paragraph against mockup corpus
  - skip writer paragraphs below `MIN_PROSE_CHARS` after normalization (treat as non-prose, do not check)
  - return `MATCHED | MISSING | SKIPPED:<reason>` per writer paragraph
- [ ] `pairing.ts`:
  - reads design phase handoff dispatch indicator
  - variant-fan-out mode: one writer source → N variant HTMLs; every variant must pass independently against the same writer set
  - per-page-mockup mode: pair each `<page-type>.html` with its writer file via `manifest.yaml/units[]`
- [ ] `report-emitter.ts`:
  - groups results by writer file
  - emits per-paragraph citations (writer file, start_line, end_line, normalized excerpt, mockup excerpt or `MISSING`/`SKIPPED:<reason>`)
  - aggregates to `handoff.outputs.log_path`

### C. Shared library — CLI runner + fixture runner

- [ ] `scripts/run-coverage.ts`:
  - CLI accepts `--handoff <path>`
  - loads handoff JSON
  - invokes pairing module + per-pair extractor/matcher pipeline
  - writes report via `report-emitter.ts`
  - exits 0 on PASS, 1 on FAIL
- [ ] `scripts/verify-fixtures.ts`:
  - iterates every `kit/fixtures/<category>/<test>/` directory
  - reads `sample.md` (writer), the colocated mockup HTML, and `expected.json`
  - runs the matcher pipeline
  - asserts the actual report equals `expected.json`
  - exits 0 on all-pass, 1 on any mismatch

### D. Shared library — fixture corpus

- [ ] `kit/fixtures/known-pass/basic/` — writer with N paragraphs, mockup contains all N. Expected: PASS.
- [ ] `kit/fixtures/known-fail/dropped-paragraph/` — mockup missing one writer paragraph. Expected: FAIL with the specific paragraph cited.
- [ ] `kit/fixtures/safe-skip/valid-skip/` — writer has `<!-- mockup-skip: client requested removal -->` above one paragraph. Expected: PASS with the skipped paragraph reported as `SKIPPED:client requested removal`.
- [ ] `kit/fixtures/safe-skip/empty-reason/` — writer has `<!-- mockup-skip: -->`. Expected: FAIL with `MARKER_EMPTY_REASON`.
- [ ] `kit/fixtures/safe-skip/whitespace-only-reason/` — writer has `<!-- mockup-skip:    -->`. Expected: FAIL with `MARKER_EMPTY_REASON`.
- [ ] `kit/fixtures/edge/markup-agnostic/` — mockup HTML has zero `data-section` attributes. Expected: PASS (coverage still detected via text-bearing elements).
- [ ] `kit/fixtures/edge/heavy-markup/` — writer paragraph appears in mockup wrapped in multiple inline tags (`<a>`, `<strong>`, line breaks). Expected: PASS (locks in inline-tag flattening).
- [ ] `kit/fixtures/edge/metadata-boundary/` — writer has body content + `<!-- METADATA -->` + post-boundary content that must NOT be checked. Expected: PASS (post-boundary content excluded from extraction).
- [ ] `kit/fixtures/edge/apply-change-residue/` — mockup edited post-build to drop a paragraph. Expected: FAIL with the dropped paragraph cited.
- [ ] `kit/fixtures/edge/variant-fan-out/` — one writer source, three variant HTMLs; one variant drops a paragraph. Expected: FAIL identifying which variant.
- [ ] `kit/fixtures/edge/per-page-mockup-pair/` — three writer files mapped via manifest to three page HTMLs; one page drops a paragraph. Expected: FAIL identifying which page.

### E. test-verify subroutine

- [ ] Author `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md` in the 4-line stanza shape:
  - `Read:` — `phase_handoff_path` (resolves to deliverable_dir + content_path)
  - `Cross-reference:` — invoke `bun run .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/run-coverage.ts --handoff <phase_handoff_path>`
  - `PASS threshold:` — runner exits 0
  - `FAIL threshold:` — runner exits non-zero
- [ ] Update `.claude/skills/test-verify/SKILL.md` `## Subroutines` catalog: add new row with `id`, `purpose`, `use when`, `multi-fit`, `key inputs`, `key outputs`.
- [ ] Update `.claude/skills/test-verify/SKILL.md` `description` field to include "mockup content coverage" in the advertised list.

### F. design-create-mockup binding

- [ ] Edit `.claude/skills/design-create-mockup/SKILL.md` Universal Rules table row "Content completeness": replace the executable owner column with `test-verify/verify/mockup-content-coverage`.
- [ ] Edit Prohibited Operations table row "Dropping source paragraphs to fit a layout": rebind enforcement owner to `test-verify/verify/mockup-content-coverage`.
- [ ] Update Final Verification section to name the verifier as the authoritative enforcement surface; add: "The phase-boundary content-coverage verifier `test-verify/verify/mockup-content-coverage` is the authoritative enforcement surface for the Content completeness Universal Rule. Build-time paragraph census Steps are advisory."
- [ ] Add "Operator Overrides" subsection documenting:
  - `<!-- mockup-skip: <reason> -->` syntax (on its own line immediately above a writer paragraph)
  - Empty-after-trim reason → FAIL
  - Whitespace-only reason → FAIL
  - Reasons persist across runs and are recorded verbatim in the verifier log
- [ ] Add validation-contract clause: "When `targeted/apply-change` runs outside a blueprint phase (no subsequent verifier phase wired), the operator runs `test-verify/verify/mockup-content-coverage` before accepting the change."
- [ ] **In-line wording demotion** of in-skill census steps (NOT a tail-note):
  - `build/variant-builder.md` Step 9.5 — replace "BLOCKING" framing with "advisory; authoritative check is `test-verify/verify/mockup-content-coverage`"
  - `finalize/variant-assembler.md` Step 6 — same in-line rewrite
  - `build/page-builder.md` validation step — same in-line rewrite
  - `finalize/page-assembler.md` Step 5 — same in-line rewrite
  - Each step's rule statement itself changes; do not append a footer note that leaves the original "BLOCKING" wording intact

### G. Blueprint manifests

- [ ] `grep` `.claude/workspaces/**` for `design-create-mockup` references in blueprint manifests.
- [ ] For every blueprint phase that invokes `design-create-mockup`, insert a sibling `test-verify` phase **immediately after** with:
  - `subroutines: ["verify/mockup-content-coverage"]`
  - `phase_handoff_path` pointing at the design phase's handoff
  - positioned as the FIRST adjacent verification phase, before any design-audit phase
- [ ] Verify the checkpoint posture: existing `checkpoint: true` on the design phase fires after the verifier phase completes; design-audit phases (if present) run after the verifier inside the same checkpoint gate.

### H. Documentation alignment

- [ ] Update `.claude/docs/phase-lifecycle.md` "Common placements" with: "after every `design-create-mockup` phase".
- [ ] Update `.claude/docs/reference-index.md`:
  - Add `.claude/skills/_shared/libraries/mockup-paragraph-coverage/` row under `## Shared`.
  - Update the `test-verify` row purpose to mention mockup content coverage.
  - Update the `design-create-mockup` Related Docs column to include the new shared library path.

### I. Package wiring + regression

- [ ] Add `test:mockup-paragraph-coverage` to `package.json` scripts running `verify-fixtures.ts`.
- [ ] Chain `test:mockup-paragraph-coverage` into `framework:verify`.
- [ ] Run `bun run test:mockup-paragraph-coverage` and confirm all fixtures pass.
- [ ] Run `bun run skills:scan --json` and confirm pass.
- [ ] Run `bun run hooks:typecheck` and confirm pass.
- [ ] Run `bun run framework:verify` and confirm pass.
- [ ] Manual smoke: run a `phases/whole-skill-homepage-variants` fixture-driven equivalent to confirm no regression on existing in-skill paths (advisory wording change should not break their execution).
- [ ] Manual smoke: simulate an `apply-change` follow-up that drops a paragraph; confirm the verifier catches it when wired after `apply-change` in a blueprint phase, and that the SKILL.md validation contract flags the omission outside a blueprint phase.

## Acceptance Criteria

1. **Shared library exists at the canonical path.** `.claude/skills/_shared/libraries/mockup-paragraph-coverage/` ships with `INDEX.md`, `scripts/lib/` typed modules, `scripts/run-coverage.ts` CLI runner, `scripts/verify-fixtures.ts`, and a `kit/fixtures/<category>/<test>/` corpus covering all eleven fixture cases listed in `## Detailed Checklist § D`.
2. **HTML extraction uses `node-html-parser`.** No regex extractor anywhere in `scripts/lib/mockup-extractor.ts`. Regex is allowed only inside narrow fixture assertions.
3. **Writer extraction binds to the manifest contract.** Reads `manifest.yaml/units[]`, resolves `path`, strips frontmatter, truncates at `<!-- METADATA -->`. The `metadata-boundary` fixture proves post-boundary content is excluded.
4. **`MIN_PROSE_CHARS = 12` is a pinned constant.** Documented in `INDEX.md` and `scripts/lib/matcher.ts`, fixture-covered, not exposed as an operator-tunable parameter.
5. **Suppression marker honored with `pv-skip`-equivalent strictness.** `<!-- mockup-skip: <reason> -->` recognized; empty-after-trim and whitespace-only reasons FAIL with `MARKER_EMPTY_REASON`. Both fixture cases pass.
6. **test-verify subroutine exists and is catalog-advertised.** `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md` written in 4-line stanza shape; `test-verify/SKILL.md` `## Subroutines` catalog includes the new row; `description` field updated.
7. **design-create-mockup/SKILL.md rebound.** Universal Rules row "Content completeness" lists the verifier as the executable owner; Prohibited Operations row "Dropping source paragraphs to fit a layout" rebound to the same verifier; Final Verification section names the verifier as authoritative; "Operator Overrides" subsection documents the suppression-marker syntax; validation contract names the verifier as the post-edit acceptance gate for `targeted/apply-change` runs outside a blueprint phase.
8. **In-skill census wording actively demoted in line.** No "BLOCKING" wording survives in `build/variant-builder` Step 9.5, `finalize/variant-assembler` Step 6, `build/page-builder` validation, `finalize/page-assembler` Step 5. Each rule statement itself is rewritten, not appended-to.
9. **Verifier runs at design-phase boundary regardless of dispatch.** Wired in `design-create-mockup/SKILL.md` validation contract; runs for variant mode, page-mockup mode, focused-change follow-up, and operator-improvised dispatch.
10. **Phase blocks on missing coverage.** Orchestrator stops at the design checkpoint when verifier FAILs. Operator decides per-paragraph (add marker, rerun) or in bulk (record override in checkpoint approval block). Override is logged, not silent.
11. **Blueprint ordering: verifier first.** Every blueprint that wires `design-create-mockup` includes `verify/mockup-content-coverage` as the FIRST adjacent verification phase after `design-create-mockup`, before any design-audit phase, inside the same checkpoint gate.
12. **Coverage decoupled from `data-section`.** No production-blocking content-coverage rule depends on the mockup carrying a specific markup attribute. The `markup-agnostic` fixture proves coverage on a no-`data-section` mockup.
13. **Reference index reflects reality.** `.claude/docs/reference-index.md` lists the new shared library row, the updated `test-verify` purpose, and the updated `design-create-mockup` Related Docs.
14. **phase-lifecycle.md updated.** Common-placements list includes "after every `design-create-mockup` phase".
15. **No regression on existing dispatch modes.** `phases/whole-skill-homepage-variants` and `phases/whole-skill-page-mockups` still execute under normal conditions on their existing fixtures.
16. **Framework verification green.** `bun run framework:verify` passes; the new `test:mockup-paragraph-coverage` script is chained in and passes.

## Done Means

- All deliverables (1 through 13 in `## Deliverables`) committed.
- All acceptance criteria (1 through 16) confirmed by `check-issue`.
- `bun run framework:verify` green (includes the new `test:mockup-paragraph-coverage`).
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
- `.claude/skills/_shared/libraries/humanizer-validator/INDEX.md` (layout precedent)
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/markdown-body.ts` (`<!-- METADATA -->` boundary contract)
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/skip-marker.ts` (suppression-marker strictness precedent)
- `.claude/skills/_shared/libraries/humanizer-validator/kit/fixtures/safe-skip/` (safe-skip fixture pattern)
- `.claude/skills/write-content/` (upstream producer of the writer deliverable; manifest contract source)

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

- `package.json` — script wiring for fixture verification (`test:mockup-paragraph-coverage` chained into `framework:verify`); existing `node-html-parser` ^6.1.13 and `parse5` ^7.2.1 dependencies confirmed (no new dependency required).

## Doc/Code Tensions

- `design-create-mockup/SKILL.md` Universal Rules table claims "Content completeness" is bound to `build/variant-builder`, `build/page-builder`, and `finalize/variant-assembler`. Live: when the skill runs through a subroutine path that does not include those owners — operator-improvised flow, `targeted/apply-change` follow-ups, or any future dispatch mode that has not been re-bound to the census — the rule does not execute. The doc reads as if the rule is universal; the binding makes it conditional on dispatch. **Resolved by this issue** via rebinding the executable owner to the phase-boundary verifier.
- `design-create-mockup/subroutines/finalize/variant-assembler.md` and `finalize/page-assembler.md` paragraph census Grep patterns count `<p>` per `data-section`. Mockups built from a source HTML that uses a different sectioning convention pass the census with zero source-sections detected. The doc presents the census as enforceable; the markup-convention dependency makes its enforcement silently conditional on mockup authoring style. **Resolved by this issue** via in-line wording demotion of the census Steps + phase-boundary verifier as authoritative.
- `design-create-mockup/SKILL.md` `description` advertises only the variant-exploration flow ("Creates multiple homepage variants different styles"). The skill also exposes a page-mockups mode and is reachable via operator-improvised dispatch. The doc surface understates the skill's dispatch surface, which contributes to operators choosing paths that bypass the rule bindings above. **NOT resolved by this issue** (out of scope); tracked separately for a follow-up SKILL.md description-tightening pass.
- `design-create-mockup/subroutines/targeted/apply-change.md` does not include a paragraph census or coverage check, despite the parent `SKILL.md` declaring "Content completeness" as a Universal Rule. The shared focused-change skeleton (`_shared/subroutines/targeted/apply-change.md`) does not include a coverage check either; the parent skill is responsible for layering in domain-specific verification, and `design-create-mockup` does not. **Resolved by this issue** via blueprint-wired follow-up verifier phase + SKILL.md validation contract naming the verifier as the post-edit acceptance gate for `apply-change` runs outside a blueprint phase.
- `.claude/docs/phase-lifecycle.md` "Common placements" lists post-content-writing, post-extraction, post-component-build, post-rendered-page-assembly verifier insertions but does not list post-design-mockup. The omission is the procedural surface that lets blueprints ship without a verifier wired in. **Resolved by this issue** via bullet added.

## Addendum Log

- Imported from `issues/P-draft-mockup-content-coverage.md` (seed report). Source artifact deleted after import per workflow convention.
- 2026-05-22: Deferred per `D-merge-phase-contract-coverage` Planning Fork 5 sibling-retirement matrix. Review for absorption or independent runtime owner once the merged coverage surface clarifies where the verifier owner should live. Classification source: the now-removed `D-merge-phase-contract-coverage/implementation/sibling-retirement-matrix.md` (folder removed by main commit `97d0840a`; matrix content preserved in the refresh-sibling-plans umbrella's planning brief `## Scope` prior to its own merge cleanup, and recoverable from main's git history at commit `97d0840a`'s parent).
- 2026-05-23: Both consultants completed independent positions plus owned rebuttal addendums; issue root advanced `P-draft → P-synth`.
- 2026-05-23: Planning synthesis pass — both consultant positions evaluated together with both rebuttal addendums. No real fork remained for user choice after one rebuttal round. `plan.md` rewritten with: typed-module library layout following `humanizer-validator` precedent; `node-html-parser` HTML extraction; manifest-driven writer extraction with `<!-- METADATA -->` truncation; `MIN_PROSE_CHARS = 12` pinned constant; in-line wording demotion (not tail-note) of in-skill census Steps; coverage as first adjacent verifier before any design-audit phase; `apply-change`-outside-blueprint covered via SKILL.md validation contract clause. Synthesis grounded in `.claude/docs/reference-index.md`, `.claude/docs/phase-lifecycle.md`, `.claude/docs/architecture.md`, `.claude/docs/validation.md`, `.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`, and `.claude/workflow/skill-shape-contract.md`.
