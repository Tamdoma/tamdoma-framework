# Position

The planning synthesis has already resolved the architecture. The remaining implementation question is execution-ordering, fidelity to the `humanizer-validator` precedent the synthesis named, and a handful of execution-only decisions the synthesis left implicit: exit-code discipline, additional module files the precedent requires, a wider fixture corpus that mirrors the precedent's hazard coverage, blueprint-doc surfaces beyond the phase array, and one redundancy in the docs touch list. I lay those out concretely below and propose an ordered nine-pass execution plan that lands each deliverable in a sequence where every pass is independently verifiable.

I am not relitigating planning decisions. The synthesized `planning/plan.md` pins: verifier at `test-verify/verify/mockup-content-coverage`; library at `.claude/skills/_shared/libraries/mockup-paragraph-coverage/` mirroring `humanizer-validator`; `node-html-parser` for HTML extraction; manifest-driven writer extraction with `<!-- METADATA -->` truncation; `MIN_PROSE_CHARS = 12` pinned constant; `<!-- mockup-skip: <reason> -->` syntax with empty-reason-FAIL; in-line wording demotion (not tail-note) of the four in-skill census surfaces; verifier as the first adjacent verifier inside the design checkpoint gate; SKILL.md validation-contract clause covering `apply-change` outside a blueprint. Execution honors all of those.

What this position adds is concrete execution shape: nine ordered passes that map onto the synthesized checklist's nine workstreams (A through I) but interleave them so each commit is testable; named additional modules and fixtures the precedent requires; pinned exit-code semantics; explicit blueprint-doc surfaces the synthesis labelled "manifest edits" but that span Mermaid diagrams, summary tables, and phase-contract tables inside each blueprint file; and one push-back on the `phase-lifecycle.md` "common placements" addition where the existing wording already covers the case.

# Recommended Direction

## Execution Sequence (nine ordered passes)

**Pass 1 — Library scaffold + `types.ts` + `INDEX.md`.** Create `.claude/skills/_shared/libraries/mockup-paragraph-coverage/` with the four canonical subdirectories (`scripts/lib/`, `scripts/`, `kit/fixtures/`, plus root `INDEX.md`). Land `types.ts` first because every other module imports from it (mirrors `humanizer-validator/scripts/lib/types.ts`). Land `INDEX.md` with the full algorithm doc, normalization rules, suppression-marker grammar, exit-code semantics, binding contract, and pinned `MIN_PROSE_CHARS = 12` rationale before any executable module so the contract drives the code rather than the reverse.

**Pass 2 — Typed modules under `scripts/lib/`.** Land all eight modules in one pass so the typed surface stays internally consistent: `types.ts` (Pass 1), `writer-extractor.ts`, `mockup-extractor.ts`, `normalizer.ts`, `skip-marker.ts`, `matcher.ts`, `pairing.ts`, `report-emitter.ts`, plus `coverage-core.ts` (the orchestrator that wires extractor + matcher + emitter into one entry point; mirrors `humanizer-validator/scripts/lib/validator-core.ts`). The synthesized plan enumerated seven domain modules; `types.ts` and `coverage-core.ts` are the additional two that match the precedent layout — they are not new architectural decisions, they are precedent fidelity.

**Pass 3 — Fixture corpus.** Land all `kit/fixtures/<category>/<test>/sample.md + sample-mockup.html + expected.json` cases. The synthesized plan enumerates 11 fixtures; this pass lands those 11 plus 4 additional cases the `humanizer-validator` precedent treats as hazards we must also cover: `safe-skip/no-following-paragraph/` (marker with no paragraph below — FAIL with `MARKER_NO_TARGET`), `safe-skip/blank-line-before-target/` (blank line between marker and paragraph — marker has no target — FAIL), `edge/list-paragraphs/` (list items below `MIN_PROSE_CHARS` are correctly excluded as non-prose), `edge/fenced-code/` (fenced code blocks are correctly excluded from paragraph splitting). Total: 15 fixtures.

**Pass 4 — CLI runner + fixture runner.** Land `scripts/run-coverage.ts` (Bun CLI; `--handoff <path>` argument; loads handoff JSON; invokes `coverage-core.ts`; writes report via `report-emitter.ts` to `handoff.outputs.log_path`; exit 0 PASS / 1 FAIL / 2 HALT) and `scripts/verify-fixtures.ts` (iterates `kit/fixtures/<category>/<test>/` directories; reads `expected.json`; runs the matcher pipeline; asserts the actual report equals expected; mirrors `humanizer-validator/scripts/verify-validator-fixtures.ts` structure). At this point the library is self-contained and `bun run .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.ts` returns all-pass.

**Pass 5 — test-verify subroutine doc + catalog update.** Land `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md` in the 4-line stanza shape used by `verify/content-writing-coverage.md` and the five other siblings. The `Cross-reference:` line names the CLI runner. Update `.claude/skills/test-verify/SKILL.md` `## Subroutines` catalog with a new row matching the existing minimal style (`id`, `purpose` filled in, `multi-fit: yes`, `key inputs: phase_handoff_path`). Update the SKILL.md `description` field to include "mockup content coverage" in the advertised list.

**Pass 6 — design-create-mockup SKILL.md rebinding.** Land all edits to `.claude/skills/design-create-mockup/SKILL.md` in one atomic commit: Universal Rules row "Content completeness" executable owner column changed to `test-verify/verify/mockup-content-coverage`; Prohibited Operations row "Dropping source paragraphs to fit a layout" enforcement owner column rebound to the same verifier; Final Verification section updated with the authoritative-surface statement; new "Operator Overrides" subsection documenting the suppression-marker syntax; validation-contract clause added for `targeted/apply-change` outside a blueprint phase.

**Pass 7 — In-line wording demotion (four census Steps, atomic).** Land all four edits in one commit so they cannot drift: `build/variant-builder.md` Step 9.5 header changed from "Paragraph Census (BLOCKING)" to "Paragraph Census (advisory)" and the rule statement rewritten to "advisory; authoritative check is `test-verify/verify/mockup-content-coverage`"; `finalize/variant-assembler.md` Step 6 validation-table "Paragraph census" row updated to mark it advisory and cite the verifier path; `build/page-builder.md` validation step (need to confirm exact section name during implementation; it is the page-builder equivalent of variant-builder Step 9.5) same in-line rewrite; `finalize/page-assembler.md` Step 5 validation-table "Paragraph census" row updated identically.

**Pass 8 — Blueprint manifest + blueprint-doc edits (all four blueprints, atomic).** Insert `mockups-content-verify` phase between `mockups` and `mockups-impeccable-audit` in every blueprint that wires `design-create-mockup`. Confirmed blueprints (4 total): `landing-pages/blueprints/advertising-landing-page.md`, `website/blueprints/ecommerce-website.md`, `website/blueprints/local-business-website.md`, `website/blueprints/national-brand-website.md`. The new phase shape mirrors the existing `content-writing-verify` phase: `name: mockups-content-verify`, `skill: test-verify`, `checkpoint: false`, `subroutines: [verify/mockup-content-coverage]`. No changes to checkpoint flags on the design phase or the audit phase — the orchestrator's existing "checkpoint_gate after work phase plus adjacent verification phases" rule already handles the grouping (`.claude/docs/phase-lifecycle.md`). **Beyond the phases array, each blueprint file also contains Mermaid phase-flow diagrams, summary tables (phase counts, phase-type breakdowns), and phase-contracts coverage tables that document the phase order; all of those surfaces inside each blueprint must be updated in the same pass so the blueprint file's internal documentation stays consistent.**

**Pass 9 — Docs + package.json wiring + verify.** Update `.claude/docs/reference-index.md` with three edits: add the new shared library row under `## Shared` (alphabetically positioned right after the `humanizer-validator` row); update the existing `test-verify` skill row to mention mockup content coverage; update the existing `design-create-mockup` skill row Related Docs column to include `.claude/skills/_shared/libraries/mockup-paragraph-coverage/`. Add `validators:verify-mockup-coverage-fixtures` to `package.json` scripts (naming mirrors `validators:verify-fixtures` for the humanizer); chain into `framework:verify` immediately after `validators:verify-fixtures`. Run the full verification chain (`bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify`) and confirm all three pass.

## Module Surface Detail (Pass 2)

```
.claude/skills/_shared/libraries/mockup-paragraph-coverage/
├── INDEX.md
├── scripts/
│   ├── lib/
│   │   ├── types.ts                # CoverageReport, WriterParagraph, MockupCorpus, SkipMarker, CoverageHalt
│   │   ├── writer-extractor.ts     # manifest.yaml → units[] → frontmatter strip → METADATA truncate → paragraph split
│   │   ├── mockup-extractor.ts     # node-html-parser; strip script/style/comments; collect text-bearing elements; flatten inline
│   │   ├── normalizer.ts           # whitespace collapse; lowercase; strip leading/trailing punctuation
│   │   ├── skip-marker.ts          # regex /^<!--\s*mockup-skip:\s*(.*?)\s*-->$/; empty/whitespace reason → throw CoverageHalt
│   │   ├── matcher.ts              # substring containment; MIN_PROSE_CHARS = 12 excludes non-prose; per-paragraph verdict
│   │   ├── pairing.ts              # dispatch indicator → variant-fan-out vs per-page-mockup pairing
│   │   ├── report-emitter.ts       # group by writer file; per-paragraph citations; aggregate verdict; JSON or text output
│   │   └── coverage-core.ts        # orchestrator: pairing → extractor → matcher → emitter
│   ├── run-coverage.ts             # CLI; --handoff <path>; writes to handoff.outputs.log_path; exit 0/1/2
│   └── verify-fixtures.ts          # iterates kit/fixtures/<category>/<test>/; compares to expected.json
└── kit/
    └── fixtures/
        ├── known-pass/basic/
        ├── known-fail/dropped-paragraph/
        ├── safe-skip/valid-skip/
        ├── safe-skip/empty-reason/
        ├── safe-skip/whitespace-only-reason/
        ├── safe-skip/no-following-paragraph/        # added vs synthesis
        ├── safe-skip/blank-line-before-target/      # added vs synthesis
        ├── edge/markup-agnostic/
        ├── edge/heavy-markup/
        ├── edge/metadata-boundary/
        ├── edge/apply-change-residue/
        ├── edge/variant-fan-out/
        ├── edge/per-page-mockup-pair/
        ├── edge/list-paragraphs/                    # added vs synthesis
        └── edge/fenced-code/                        # added vs synthesis
```

Total: 11 modules under `scripts/lib/` (counting `types.ts` and `coverage-core.ts`), 2 scripts under `scripts/`, 15 fixtures, plus `INDEX.md`.

## Exit-Code Discipline

Mirror `humanizer-validator`:

- **Exit 0** = PASS. Every writer paragraph either matched in the mockup corpus or was correctly skipped via a well-formed `mockup-skip` marker.
- **Exit 1** = FAIL. At least one writer paragraph was missing from the mockup corpus and was not skipped. Verifier emits per-paragraph citations.
- **Exit 2** = HALT. A `mockup-skip` marker was malformed (empty reason, whitespace-only reason, or marker with no following paragraph target), a required input was missing (`MISSING_INPUT`), the handoff JSON failed schema validation, or `manifest.yaml/units[]` was unreadable.

Halt cases throw a typed `CoverageHalt` exception with a `code` field (mirroring `humanizer-validator`'s `ValidatorHalt`). The CLI catches `CoverageHalt`, writes `<code>: <message>` to stderr, and exits 2. The fixture runner expects `{exit_code: 2, halt_code: "MARKER_EMPTY_REASON"}` for halt-case fixtures.

The synthesized planning plan says "exit 0 on PASS, non-zero on FAIL" — that conflates FAIL and HALT. This refinement does not contradict the synthesis; it pins the precedent's three-state discipline.

## Subroutine Doc Shape (Pass 5)

```markdown
# Mockup Content Coverage

Read:
- `phase_handoff_path`
- the design phase deliverable directory named in `handoff.outputs.deliverable_dir`
- the writer content directory named in `handoff.inputs.content_path`
- `[content_path]/manifest.yaml` for the writer units inventory

Cross-reference:
- Run `bun run .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/run-coverage.ts --handoff [phase_handoff_path]`.
- The runner pairs each writer unit's paragraphs with the appropriate mockup HTML files (variant-fan-out vs per-page-mockup pairing driven by handoff dispatch indicator).
- The runner emits per-paragraph PASS/FAIL with `writer_paragraph → MATCHED | MISSING | SKIPPED:<reason>` citations to `handoff.outputs.log_path`.

PASS threshold:
- PASS only if the runner exits 0 (every writer paragraph either MATCHED in the produced mockup corpus or correctly SKIPPED via a well-formed `mockup-skip` marker).

FAIL threshold:
- FAIL if the runner exits 1 (any writer paragraph MISSING from any produced mockup file without a well-formed `mockup-skip` marker).
- FAIL if the runner exits 2 (any `mockup-skip` marker malformed; or any required input missing).
```

This matches the existing 4-line-stanza pattern for `verify/render-coverage.md`, `verify/content-writing-coverage.md`, and the four other siblings.

## Blueprint Phase Insertion (Pass 8)

For each of the four confirmed blueprints, the phases-array edit is shaped like:

```yaml
- name: mockups
  skill: design-create-mockup
  checkpoint: true
  subroutines:
    - prep/variant-planner
- name: mockups-content-verify   # NEW — inserted as first adjacent verifier
  skill: test-verify
  checkpoint: false
  subroutines:
    - verify/mockup-content-coverage
- name: mockups-impeccable-audit
  skill: test-audit-design-impeccable
  checkpoint: false
  subroutines:
    - validation/anti-ai-design-smell
```

Beyond the phases array, each blueprint file also contains: a Mermaid phase-flow diagram (typically near the top), a per-phase summary table (phase index, phase name, skill, type, checkpoint), a phase-contracts coverage table (`local-business-design-audit-mockups-handoff` and similar handoff rows), a deliverables-surface table, and prose phase walkthroughs (e.g., "**Phase 4e**: design-create-mockup..."). All of those must be updated in the same pass so the blueprint file's internal documentation stays internally consistent. I have grepped the four blueprint files and confirmed they all carry these doc surfaces (`grep -n "design-create-mockup\|mockups\|mockups-impeccable" <blueprint>`); the implementation pass walks each blueprint top to bottom and updates every occurrence.

## SKILL.md Edit Detail (Pass 6)

The synthesized plan enumerates five `design-create-mockup/SKILL.md` edits. Concretely:

- **Universal Rules row** (line ~157): change executable owner column from `build/variant-builder`, `build/page-builder`, `finalize/variant-assembler` to `test-verify/verify/mockup-content-coverage`.
- **Prohibited Operations row** (line ~167): change enforcement owner column from `build/variant-builder`, `build/page-builder` to `test-verify/verify/mockup-content-coverage`.
- **Final Verification section** (line ~172): append the authoritative-surface statement quoted in the synthesized plan deliverable 8.
- **New "Operator Overrides" subsection** placed immediately after Final Verification and before Sources; documents the `<!-- mockup-skip: <reason> -->` syntax with the empty-reason-FAIL and whitespace-only-FAIL rules and the verbatim-reason-logging guarantee.
- **Validation-contract clause** appended to the Final Verification section: "When `targeted/apply-change` runs outside a blueprint phase (no subsequent `test-verify` phase wired), the operator runs `test-verify/verify/mockup-content-coverage` against the touched mockup before accepting the change."

## In-Line Wording Demotion Detail (Pass 7)

`build/variant-builder.md` Step 9.5 (line 174) is a full Step block with a `**BLOCKING**` framing. Demotion rewrites the header from `### Step 9.5: Paragraph Census (BLOCKING)` to `### Step 9.5: Paragraph Census (advisory)`, replaces the `HALT and fix` instruction with `Log the discrepancy as an advisory finding`, and adds a one-line lead-in: "Authoritative content-completeness enforcement is performed by the phase-boundary verifier `test-verify/verify/mockup-content-coverage`. This in-skill census is an early-detection self-check."

`finalize/variant-assembler.md` Step 6 (line 130) is a validation-table row. Demotion rewrites the row's Check column from `Paragraph census` to `Paragraph census (advisory)` and the Pass Criteria column to "Logged for early-detection only; authoritative check is `test-verify/verify/mockup-content-coverage`."

`build/page-builder.md` carries the page-builder equivalent of variant-builder Step 9.5 (the partial read I have confirmed page-builder's Step 4.1 is "Composition Coverage Pre-Check (defense-in-depth)" which is a different defense; the paragraph census Step appears later in the file and the implementation pass must locate and demote it in the same idiom as variant-builder Step 9.5).

`finalize/page-assembler.md` Step 5 (line 96) is a validation-table row with the same shape as variant-assembler Step 6. Same demotion treatment.

# Risks

**R1 — `node-html-parser` text-extraction edge cases.** `node-html-parser` is fast and lightweight but does not fully implement the DOM spec. Specific edge cases the implementation must cover with fixture proof: `<br>` tags inside a paragraph (text on either side must join with a space, not lose the break); HTML entities (`&amp;`, `&nbsp;`, `&#8217;`, etc.) must be decoded before normalization; `<noscript>` content should be stripped (not collected as text); template-tag content (`<template>`) should be stripped. Mitigation: add a small `edge/html-entities/` and `edge/inline-breaks/` fixture pair in the same pass as Pass 3 if implementation reveals these as live hazards in the consumer-project mockups. Residual risk: low after fixtures cover the cases.

**R2 — Manifest-shape drift in `write-content`.** The synthesized plan binds writer extraction to `manifest.yaml/units[]` from `write-content` upstream. If `write-content` ever ships a manifest shape change (different field names, nested `pages[].sections[]` instead of flat `units[]`), the verifier breaks silently for new mockups. Mitigation: the `writer-extractor.ts` module validates the manifest shape at load time and throws `CoverageHalt('MANIFEST_SHAPE_MISMATCH', ...)` with the expected vs found shape. Adding a manifest schema reference is out of scope for this issue; the halt is the safety net. Residual risk: medium — a single coordinated change with `write-content` would be needed if the manifest shape evolves.

**R3 — Blueprint-doc internal drift.** Each blueprint file has 5-7 internal documentation surfaces (Mermaid diagram, summary table, phase-contract table, deliverables-surface table, prose walkthroughs, validation-criteria list, phase counts). Pass 8 must update every one of them in each of the four blueprints. If one surface is missed, the blueprint's internal documentation falsely shows a phase ordering that doesn't match its own phases array. Mitigation: the implementation pass uses a per-blueprint grep checklist (`design-create-mockup`, `mockups`, `mockups-impeccable`, the phase-index numbering) to find every surface, and the regression pass diffs each blueprint top-to-bottom looking for `mockups-content-verify` consistency. Residual risk: medium — fixable via review.

**R4 — Reference-index alphabetical placement collision.** The new `mockup-paragraph-coverage` row goes under `## Shared`. Sorting position depends on whether `_shared/libraries/` rows are kept alphabetical or grouped by purpose. Looking at the existing `## Shared` section, the rows are in a specific order that mixes alphabetical and grouped. Implementation pass: place the new row immediately after `.claude/skills/_shared/libraries/humanizer-validator/` so both validator libraries cluster together. Residual risk: low.

**R5 — Package.json script naming choice.** The synthesized plan proposes `test:mockup-paragraph-coverage`; the humanizer-validator precedent uses `validators:verify-fixtures`. I recommend the precedent: `validators:verify-mockup-coverage-fixtures` (clear it is a validator-library fixture verifier). If implementation chooses the synthesized name to avoid relitigating, the script still works — but later "where do shared-library fixture scripts live" questions get easier with consistent namespacing. Either choice is acceptable; this is a naming preference, not a correctness risk.

**R6 — `phase-lifecycle.md` "common placements" addition is redundant.** Existing wording (line 29): "after every design-prefixed phase". This already covers `design-create-mockup`. Adding "after every `design-create-mockup` phase" as a separate bullet either duplicates the existing rule or implies the existing rule is partial. I recommend NOT adding the bullet; the existing wording is broader and accurate. The fix is purely in the blueprints (which is where the wiring was missing). Mitigation: in Pass 9, instead of adding a bullet, add a one-line note clarifying that the existing "design-prefixed" wording covers mockup placement and reaffirming that blueprints are responsible for wiring. Residual risk: zero — this is a doc-clarity question, not a correctness question.

**R7 — Apply-change residue outside blueprint remains operator-discipline-dependent.** The validation-contract clause in SKILL.md names the verifier as the post-edit acceptance gate, but no executable mechanism forces operators to run it when `targeted/apply-change` is invoked outside a blueprint phase. Mitigation: the clause is in the SKILL.md validation surface, which is the documented contract operators consult. A future hardening could add a posttool-hook check on mockup file edits, but that is explicitly out of scope per the planning constraints. Residual risk: dependent on operator discipline, acknowledged as a design-time tradeoff.

**R8 — Reference-index churn across multiple PRs.** If other issues in flight also touch `.claude/docs/reference-index.md`, this issue's edit may merge-conflict at the `## Shared` section. Mitigation: standard merge resolution; the reference-index is a maintained index, not a contract surface, so resolution is mechanical. Residual risk: low.

**R9 — `framework:verify` chain growth.** Adding `validators:verify-mockup-coverage-fixtures` to the chain increases verify time by the fixture-runner cost (small — file reads + assertions over 15 small fixtures, sub-second). No risk of breaking the chain. Residual risk: negligible.

# Simpler Alternative

**Single-script verifier under the subroutine directory, no `_shared/libraries/` directory.**

Instead of authoring a shared library, place a single TypeScript script at `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage/run.ts` and embed the whole algorithm there (extractor + matcher + emitter inlined). The subroutine doc still exists at `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md` and its `Cross-reference:` line calls the colocated script.

**What this skips.** No `_shared/libraries/mockup-paragraph-coverage/` directory. No 11-module split. No fixture corpus. No `INDEX.md`. No CLI runner / fixture runner split.

**Why I would not choose this.** It violates the host-codebase precedent the synthesized plan explicitly anchored to (`humanizer-validator`). The precedent's structure was deliberately chosen for: (1) reusability — the future in-skill-census refactor (separate follow-up issue) needs to consume the same modules, and a subroutine-local script forces duplication; (2) fixture-corpus discipline — without `kit/fixtures/<category>/<test>/`, the matcher's edge cases stay informal and regressions land silently; (3) typed-module testability — small typed modules are testable in isolation; one big inline script is not. Going subroutine-local is faster to land but accumulates technical debt the framework already learned to avoid.

**Where the simpler alternative is the right call.** If the implementation timeline is severely compressed AND the framework team has explicitly agreed to defer the typed-modules layout to a follow-up issue, the subroutine-local script can ship first. But that decision needs to be explicit, not implicit. The default execution path is the typed-modules library — the precedent is unambiguous.

# Checklist

### A. Pass 1 — Library scaffold + `types.ts` + `INDEX.md`

- [ ] Create directory tree: `.claude/skills/_shared/libraries/mockup-paragraph-coverage/{scripts/lib,scripts,kit/fixtures}/`.
- [ ] Author `types.ts` with: `WriterParagraph`, `MockupCorpus`, `SkipMarker`, `MatchVerdict` ('MATCHED' | 'MISSING' | 'SKIPPED'), `ParagraphReport`, `MockupFileReport`, `CoverageReport`, `CoverageHalt` (extends Error with `code` field). Mirror `humanizer-validator/scripts/lib/types.ts` shape.
- [ ] Author `INDEX.md` with: algorithm doc; normalization rules; suppression-marker grammar; exit-code semantics (0/1/2); binding contract; pinned `MIN_PROSE_CHARS = 12` constant with rationale.

### B. Pass 2 — Typed modules under `scripts/lib/`

- [ ] `writer-extractor.ts`: reads `phase_handoff.inputs.content_path/manifest.yaml`; iterates `units[]`; resolves each unit's `path`; strips YAML frontmatter; truncates at `<!-- METADATA -->` (mirroring `humanizer-validator/scripts/lib/markdown-body.ts`); splits body into paragraphs by blank-line boundary; excludes ATX/Setext headings, fenced code blocks, list items below `MIN_PROSE_CHARS`; emits `WriterParagraph[]` with `{ writer_file, start_line, end_line, raw_text, normalized_text, skip? }`.
- [ ] `mockup-extractor.ts`: parses mockup HTML using `node-html-parser`; strips `<script>`, `<style>`, HTML comment nodes, `<noscript>`, `<template>`; walks the DOM collecting text from text-bearing elements (`p`, `h1`-`h6`, `li`, `blockquote`, `dt`, `dd`, `td`, `th`, `figcaption`, `button`, anchor text, `span`); decodes HTML entities; flattens inline-tag children into surrounding text-node content; emits a normalized text corpus per mockup file.
- [ ] `normalizer.ts`: collapse runs of whitespace to single space; lowercase; strip leading/trailing punctuation (`.,;:!?"'()` characters).
- [ ] `skip-marker.ts`: regex `/^<!--\s*mockup-skip:\s*(.*?)\s*-->$/`; empty-after-trim reason throws `CoverageHalt('MARKER_EMPTY_REASON', ...)`; whitespace-only reason throws same; marker with no following paragraph in `writer-extractor.ts` consumption produces a `MARKER_NO_TARGET` violation; mirrors `humanizer-validator/scripts/lib/skip-marker.ts` strictness without sharing code.
- [ ] `matcher.ts`: normalized substring containment of `WriterParagraph.normalized_text` against `MockupCorpus.normalized_text`; `MIN_PROSE_CHARS = 12` pinned constant excludes non-prose writer paragraphs from the check (treated as SKIPPED with reason `BELOW_MIN_PROSE_CHARS`); returns `ParagraphReport` per writer paragraph.
- [ ] `pairing.ts`: reads design phase handoff dispatch indicator (`phase_handoff.inputs.subroutines` or similar); variant-fan-out mode pairs one writer source set with every `variant-NN-*.html` in the deliverable directory (every variant must pass independently); per-page-mockup mode pairs each `<page-type>.html` with its writer file via `manifest.yaml/units[]` lookup; returns `Array<{ writer_file, mockup_files: string[] }>`.
- [ ] `report-emitter.ts`: groups `ParagraphReport[]` by writer file; emits `MockupFileReport[]` per mockup file; aggregates to `CoverageReport` with overall verdict; writes JSON to `handoff.outputs.log_path`. Mirror `humanizer-validator/scripts/lib/report-emitter.ts` simplicity.
- [ ] `coverage-core.ts`: orchestrator entry point; signature `runCoverage(handoffPath: string): CoverageReport`; calls `pairing` → for each pair calls `writer-extractor` + `mockup-extractor` → `matcher` → `report-emitter`. Mirrors `humanizer-validator/scripts/lib/validator-core.ts`.

### C. Pass 3 — Fixture corpus (15 fixtures)

- [ ] `kit/fixtures/known-pass/basic/` — writer with N paragraphs, mockup contains all N. Expected: `{exit_code: 0, status: "pass", missing_count: 0, skipped_count: 0}`.
- [ ] `kit/fixtures/known-fail/dropped-paragraph/` — mockup missing one writer paragraph. Expected: `{exit_code: 1, status: "fail", missing_paragraphs: ["<excerpt>"]}`.
- [ ] `kit/fixtures/safe-skip/valid-skip/` — writer has `<!-- mockup-skip: client requested removal -->` above one paragraph. Expected: `{exit_code: 0, status: "pass", skipped_count: 1, skipped_reasons: ["client requested removal"]}`.
- [ ] `kit/fixtures/safe-skip/empty-reason/` — writer has `<!-- mockup-skip: -->`. Expected: `{exit_code: 2, halt_code: "MARKER_EMPTY_REASON"}`.
- [ ] `kit/fixtures/safe-skip/whitespace-only-reason/` — writer has `<!-- mockup-skip:    -->`. Expected: `{exit_code: 2, halt_code: "MARKER_EMPTY_REASON"}`.
- [ ] `kit/fixtures/safe-skip/no-following-paragraph/` — writer ends with `<!-- mockup-skip: ... -->` and no paragraph below. Expected: `{exit_code: 2, halt_code: "MARKER_NO_TARGET"}`. **(Added vs synthesis.)**
- [ ] `kit/fixtures/safe-skip/blank-line-before-target/` — `<!-- mockup-skip: ... -->` followed by blank line followed by paragraph. Expected: `{exit_code: 2, halt_code: "MARKER_NO_TARGET"}`. **(Added vs synthesis.)**
- [ ] `kit/fixtures/edge/markup-agnostic/` — mockup HTML has zero `data-section` attributes. Expected: `{exit_code: 0}` (coverage still detected via text-bearing elements).
- [ ] `kit/fixtures/edge/heavy-markup/` — writer paragraph appears in mockup wrapped in `<a>`, `<strong>`, `<em>` with inserted line breaks. Expected: `{exit_code: 0}` (inline-tag flattening proves out).
- [ ] `kit/fixtures/edge/metadata-boundary/` — writer has body + `<!-- METADATA -->` + post-boundary content; post-boundary content is NOT in the mockup. Expected: `{exit_code: 0}` (post-boundary content excluded from extraction).
- [ ] `kit/fixtures/edge/apply-change-residue/` — mockup edited post-build to drop a paragraph. Expected: `{exit_code: 1, missing_paragraphs: ["<excerpt>"]}`.
- [ ] `kit/fixtures/edge/variant-fan-out/` — one writer source, three variant HTMLs (`variant-01-*.html`, `variant-02-*.html`, `variant-03-*.html`); variant-02 drops a paragraph. Expected: `{exit_code: 1, failed_files: ["variant-02-*.html"]}`.
- [ ] `kit/fixtures/edge/per-page-mockup-pair/` — three writer files mapped via manifest to three page HTMLs (`homepage.html`, `about.html`, `service.html`); about page drops a paragraph. Expected: `{exit_code: 1, failed_files: ["about.html"]}`.
- [ ] `kit/fixtures/edge/list-paragraphs/` — writer contains list items below `MIN_PROSE_CHARS` and one prose paragraph above the threshold. Expected: `{exit_code: 0, skipped_count: <list-item-count>, skipped_reasons: ["BELOW_MIN_PROSE_CHARS", ...]}`. **(Added vs synthesis.)**
- [ ] `kit/fixtures/edge/fenced-code/` — writer contains a fenced code block with prose-looking content that must NOT be treated as a paragraph. Expected: `{exit_code: 0}` (fenced code excluded). **(Added vs synthesis.)**

### D. Pass 4 — CLI runner + fixture runner

- [ ] `scripts/run-coverage.ts`: Bun shebang; parses `--handoff <path>` (HALT with `MISSING_INPUT` if absent); loads handoff JSON; calls `runCoverage()`; writes report to `handoff.outputs.log_path`; exits 0 PASS / 1 FAIL / 2 HALT. Catches `CoverageHalt`, writes `<code>: <message>` to stderr, exits 2.
- [ ] `scripts/verify-fixtures.ts`: iterates every `kit/fixtures/<category>/<test>/` directory; reads `expected.json`; runs `runCoverage()` against the fixture inputs; asserts actual report equals expected (status, exit_code, halt_code, violation count, skipped count); exits 0 on all-pass, 1 on any mismatch. Mirror `humanizer-validator/scripts/verify-validator-fixtures.ts` structure.
- [ ] Run `bun run .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.ts` and confirm all 15 fixtures pass.

### E. Pass 5 — test-verify subroutine + catalog update

- [ ] Author `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md` in 4-line stanza shape (Read / Cross-reference / PASS threshold / FAIL threshold) per the doc-shape detail in Recommended Direction.
- [ ] Update `.claude/skills/test-verify/SKILL.md` `## Subroutines` catalog: insert new row `| verify/mockup-content-coverage | Verifies every writer paragraph appears in the produced mockup HTML files. | A design-create-mockup phase has produced variant or page mockup HTML and content completeness must be confirmed against the writer deliverable. | yes | phase_handoff_path | verdict |`. Place alphabetically — between `verify/css-output-coverage` and `verify/remediation-coverage`.
- [ ] Update `.claude/skills/test-verify/SKILL.md` `description` field to add "mockup content coverage" alongside the existing advertised verifiers.

### F. Pass 6 — design-create-mockup SKILL.md rebinding (atomic)

- [ ] Universal Rules row "Content completeness" — change executable owner column to `test-verify/verify/mockup-content-coverage`.
- [ ] Prohibited Operations row "Dropping source paragraphs to fit a layout" — change enforcement owner column to `test-verify/verify/mockup-content-coverage`.
- [ ] Final Verification section — append authoritative-surface statement: "The phase-boundary content-coverage verifier `test-verify/verify/mockup-content-coverage` is the authoritative enforcement surface for the Content completeness Universal Rule. Build-time paragraph census Steps are advisory."
- [ ] Final Verification section — append validation-contract clause: "When `targeted/apply-change` runs outside a blueprint phase (no subsequent `test-verify` phase wired), the operator runs `test-verify/verify/mockup-content-coverage` against the touched mockup before accepting the change."
- [ ] Insert new "Operator Overrides" subsection after Final Verification and before Sources, documenting the `<!-- mockup-skip: <reason> -->` syntax with empty-reason-FAIL, whitespace-only-FAIL, marker-no-target-FAIL rules, and verbatim-reason-logging guarantee.

### G. Pass 7 — In-line wording demotion (atomic across four files)

- [ ] `subroutines/build/variant-builder.md` Step 9.5 (line 174) — rewrite header from "Paragraph Census (BLOCKING)" to "Paragraph Census (advisory)"; rewrite Step body to remove the `HALT and fix` instruction; add lead-in sentence pointing to the verifier as authoritative; replace "Do NOT drop paragraphs to fit a layout" framing with advisory-finding logging.
- [ ] `subroutines/finalize/variant-assembler.md` Step 6 validation-table "Paragraph census" row (line 130) — rewrite Check column to "Paragraph census (advisory)" and Pass Criteria column to "Logged for early-detection only; authoritative check is `test-verify/verify/mockup-content-coverage`."
- [ ] `subroutines/build/page-builder.md` — locate the paragraph-census step (page-builder equivalent of variant-builder Step 9.5; partial read confirmed Step 4.1 is composition-coverage, not paragraph-census); demote with same in-line rewrite idiom.
- [ ] `subroutines/finalize/page-assembler.md` Step 5 validation-table "Paragraph census" row (line 96) — same demotion as variant-assembler.
- [ ] Verify no "BLOCKING" wording survives in any of the four files for content-completeness checks.

### H. Pass 8 — Blueprint manifest + blueprint-doc edits (atomic across four files)

- [ ] `.claude/workspaces/website/blueprints/local-business-website.md` — insert `mockups-content-verify` phase between `mockups` and `mockups-impeccable-audit` in the `phases:` array (per shape in Recommended Direction); update Mermaid phase-flow diagram; update per-phase summary table (insert row at correct phase index, renumber subsequent rows); update phase-contracts coverage table to add `local-business-mockups-content-verify-handoff` row mirroring sibling rows; update deliverables-surface table if needed; update prose phase walkthrough to mention the new verifier phase.
- [ ] `.claude/workspaces/website/blueprints/ecommerce-website.md` — same edits, named `ecommerce-mockups-content-verify`.
- [ ] `.claude/workspaces/website/blueprints/national-brand-website.md` — same edits, named `national-brand-mockups-content-verify`.
- [ ] `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — same edits, named appropriately.
- [ ] Confirm checkpoint flag posture: `mockups` keeps `checkpoint: true`; new `mockups-content-verify` has `checkpoint: false`; `mockups-impeccable-audit` keeps `checkpoint: false`. The orchestrator's adjacent-verifier-grouping behavior fires the checkpoint gate after both verifiers complete.
- [ ] Grep each blueprint top-to-bottom for `design-create-mockup`, `mockups`, `mockups-impeccable` references and confirm every surface is internally consistent with the new phase ordering.

### I. Pass 9 — Docs + package.json wiring + verify

- [ ] `.claude/docs/reference-index.md` — add `.claude/skills/_shared/libraries/mockup-paragraph-coverage/` row under `## Shared` immediately after the `humanizer-validator` row.
- [ ] `.claude/docs/reference-index.md` — update the existing `test-verify` skill row (line ~65) purpose column to add "mockup content coverage" to the verifier list.
- [ ] `.claude/docs/reference-index.md` — update the existing `design-create-mockup` skill row (line ~46) Related Docs column to include `.claude/skills/_shared/libraries/mockup-paragraph-coverage/`.
- [ ] `.claude/docs/phase-lifecycle.md` — do NOT add a new "after every `design-create-mockup` phase" bullet; the existing line 29 "after every design-prefixed phase" already covers it. Optionally add a one-line clarifier near the common-placements list that "design-create-mockup specifically requires `verify/mockup-content-coverage` as the first adjacent verifier" if the reviewer wants explicit guidance. (Flag: R6 — push back recommended.)
- [ ] `package.json` — add `"validators:verify-mockup-coverage-fixtures": "bun .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.ts"` to scripts.
- [ ] `package.json` — chain `validators:verify-mockup-coverage-fixtures` into `framework:verify` immediately after `validators:verify-fixtures`.
- [ ] Run `bun run validators:verify-mockup-coverage-fixtures` and confirm all 15 fixtures pass.
- [ ] Run `bun run skills:scan --json` and confirm pass (the new subroutine doc must conform to skill-shape contract).
- [ ] Run `bun run hooks:typecheck` and confirm pass (typed modules must compile clean).
- [ ] Run `bun run framework:verify` and confirm pass end-to-end.

### Regression Sub-Checklist

- [ ] Existing `humanizer-validator` fixtures still pass (no shared-code coupling; this confirms isolation).
- [ ] Existing four `design-create-mockup` subroutine Steps still execute under normal conditions (the wording demotion does not remove executable behavior, only changes rule framing).
- [ ] Existing blueprints' upstream handoff contracts to `mockups-impeccable-audit` still resolve correctly with the new sibling phase inserted between `mockups` and `mockups-impeccable-audit`.
- [ ] Existing `reference-index.md` row ordering and other rows are not disturbed (additive only).
- [ ] Existing `framework:verify` chain still passes after script addition (no breaking change to chain).
- [ ] Manual smoke: simulate variant-mode dispatch — three variant HTMLs from one writer source, one variant drops a paragraph — verifier FAILs with `failed_files` citing the right variant.
- [ ] Manual smoke: simulate per-page-mockup-mode dispatch — three page HTMLs paired via manifest, one page drops a paragraph — verifier FAILs with `failed_files` citing the right page.
- [ ] Manual smoke: simulate `targeted/apply-change` outside a blueprint phase — drop a paragraph — operator runs the verifier per the SKILL.md validation contract — verifier FAILs.

### Rollout Notes

- This change does NOT alter the writer content file format. The `<!-- mockup-skip: <reason> -->` marker is purely additive.
- Existing mockups without coverage failures will continue to PASS the new verifier.
- Existing mockups with previously-undetected coverage failures (the regression class this issue exists to catch) will now FAIL the new verifier. Operators address each failure per-paragraph by: (a) adding a `mockup-skip` marker with reason in the writer file and re-running the verifier; (b) editing the mockup to include the missing copy; or (c) recording a checkpoint approval-block override.
- For operators who want to test their existing mockups before the change merges, the ad-hoc invocation pattern is `bun run .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/run-coverage.ts --handoff <existing-design-phase-handoff>`.
- The `data-section` attribute convention is preserved; it stays as an internal helper. The in-line wording demotion does not remove the attribute itself, only the rule's authoritative status. The future DRY refactor (separate follow-up issue) is what removes the `data-section` dependency from the in-skill census Steps.
- No new dependency required — `node-html-parser` ^6.1.13 and `parse5` ^7.2.1 are already in `package.json`.

## Rebuttal Addendum

Codex and Claude converge on the structural execution: shared library under `_shared/libraries/mockup-paragraph-coverage/` mirroring `humanizer-validator`, `test-verify/verify/mockup-content-coverage` 4-line stanza subroutine, in-place demotion (not tail-notes) of the four census surfaces, blueprint insertion of a sibling verifier phase between `mockups` and `mockups-impeccable-audit` across all four blueprints, and the rebinding edits in `design-create-mockup/SKILL.md`. The forks are narrower than the planning round had — six concessions where Codex sharpens execution, five refinements where my position needs to stand.

**Concession 1 — Runner log-path contract: the runner consumes the test-verify handoff, not the design phase handoff.** This is the sharpest catch in Codex's position and I missed it in my own. Re-reading `.claude/skills/test-verify/SKILL.md` Step 0 confirms: test-verify loads its own handoff JSON, extracts `handoff.inputs.phase_handoff_path` as the verification target, and writes `handoff.outputs.log_path` per Step 3. If my runner takes the design-phase handoff as `--handoff` and writes to that handoff's `outputs.log_path`, it overwrites `design-create-mockup`'s execution log. The fix is to invert the contract: `run-coverage.ts --handoff <test-verify-handoff>`; the runner reads `inputs.phase_handoff_path` from the test-verify handoff to locate the design phase handoff, then reads `content_path`/`output_path`/`deliverable_dir` from that producer handoff, then writes the coverage report to the test-verify handoff's `outputs.log_path`. I concede this fully and revise the `run-coverage.ts` contract accordingly.

**Concession 2 — Pin `js-yaml` for manifest parsing.** Codex explicitly names `js-yaml` (already in `package.json` deps ^4.1.1) for `manifest.yaml` ingestion. My position said "reads `manifest.yaml/units[]`" without pinning the parser. Concede: `writer-extractor.ts` imports `js-yaml` for manifest deserialization (matches `humanizer-validator/scripts/lib/report-emitter.ts:1` use of the same dependency).

**Concession 3 — Add a halt code for unmatched mockup files in pairing.** Codex's Risk 2 ("fail loudly on ambiguous pairing rather than silently treating unmatched files as out of scope") names a real gap. My `pairing.ts` dispatches on the handoff indicator but doesn't pin a halt for the case where a produced HTML file has no writer-source counterpart (or vice versa). Concede: add halt code `PAIRING_UNMATCHED_FILE` thrown from `pairing.ts` with the unmatched filename and the dispatch-mode that was applied; add fixture `edge/unmatched-file/` to lock it in.

**Concession 4 — Add `contracts:verify` as an explicit regression step.** Codex includes `bun run contracts:verify` in the verification checklist. It runs inside `framework:verify` (per `package.json` line 47 chain), but running it as a separate explicit step shortens the diagnose-fix loop when blueprint phase-contract rows drift (`contracts:verify` checks phase-contract coverage and target names, per `.claude/docs/validation.md`). Concede: insert `bun run contracts:verify` between `bun run skills:scan --json` and `bun run framework:verify` in the Pass 9 verification sequence.

**Concession 5 — Sharpen mockup-extractor traversal: walk text nodes, not container `.text`.** Codex's Risk 4 ("walker grabs full container text and child text separately") names a `node-html-parser` correctness hazard I touched on in R1 but did not pin precisely. The fix is procedural: `mockup-extractor.ts` walks the DOM and collects text from text nodes (`childNodes` of `NodeType.TEXT_NODE`) rather than calling `.text` on container elements, which would double-count text already collected via descendant walking. Concede: pin this in `mockup-extractor.ts` algorithm and add a fixture assertion that confirms no double-counting on nested elements.

**Concession 6 — Add `edge/short-prose-skipped/` fixture.** Codex's Risk 5 (`MIN_PROSE_CHARS = 12` can skip meaningful short button or heading text) is a real edge case. Adding a fixture that proves the documented behavior — a short CTA paragraph below the floor is correctly skipped — makes the trade-off visible in the corpus rather than hidden in `matcher.ts`. Concede: add fixture, total now 16 (15 from my position + 1 new + 1 from Concession 3 = 17). Recount: my 15 + Codex's `edge/unmatched-file/` + `edge/short-prose-skipped/` = 17 total.

**Refinement 1 — Defend `coverage-core.ts` as a separate orchestrator module.** Codex enumerates 8 modules and omits `coverage-core.ts`. The humanizer-validator precedent ships `validator-core.ts` as a separate orchestrator (`.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/validator-core.ts`) that the CLI runner and the fixture runner both import without going through a subprocess. Folding the orchestrator into `run-coverage.ts` makes the fixture runner duplicate the wiring or spawn a CLI subprocess per fixture (which the humanizer fixture runner deliberately avoids by calling `validateMarkdownFile()` directly — see `scripts/verify-validator-fixtures.ts:42`). Hold the 9-module count: `coverage-core.ts` stays as a separate module mirroring the precedent.

**Refinement 2 — Defend phase name `mockups-content-verify` over Codex's `mockups-content-coverage`.** The existing pattern in the live blueprints is `content-writing-verify` (phase) wiring `verify/content-writing-coverage` (subroutine) — phase name ends in `-verify`, subroutine ends in `-coverage`. Codex's `mockups-content-coverage` collapses the two and breaks the established pattern. Hold the phase name: `mockups-content-verify`. (We agree the subroutine name is `verify/mockup-content-coverage`.)

**Refinement 3 — Defend the four additional fixtures.** My position adds `safe-skip/no-following-paragraph/`, `safe-skip/blank-line-before-target/`, `edge/list-paragraphs/`, `edge/fenced-code/`. Each one mirrors a documented hazard in the humanizer-validator fixture corpus (`safe-skip/no-following-paragraph/`, `safe-skip/blank-line-before-target/`, `edge/list-paragraphs/`, `edge/fenced-code/` are all live in `.claude/skills/_shared/libraries/humanizer-validator/kit/fixtures/`). The marker-no-target and blank-line-before-target hazards are real because the skip marker placement contract — "on its own line immediately above a writer paragraph" — is brittle in operator practice. Holding the additions: 17 fixtures total after Concession 3 and Concession 6.

**Refinement 4 — Defend the `phase-lifecycle.md` push-back.** Codex says "Update `.claude/docs/phase-lifecycle.md`" without specifying what to add. The existing wording at line 29 ("after every design-prefixed phase") already covers mockup placement. Adding a `design-create-mockup`-specific bullet is redundant; the fix lives in the blueprints (which is where the wiring was missing). Hold R6: do NOT add a new bullet; optionally add a one-line clarifier near the common-placements list reaffirming that "design-prefixed" includes mockup and that blueprints are responsible for wiring the verifier.

**Refinement 5 — Minor: script name preference.** Codex's `test:mockup-paragraph-coverage` matches the planning plan text; my `validators:verify-mockup-coverage-fixtures` matches the humanizer-validator precedent (`validators:verify-fixtures`). Both work. Marking as defer-to-synthesis; either is acceptable, and synthesis can pin whichever reads cleaner in the eventual `framework:verify` chain.

**Net.** Six concessions sharpen the execution materially — runner log-path contract (Concession 1) is the most impactful and would have been a real bug in implementation if my position had landed unchanged. Five refinements preserve precedent-fidelity (coverage-core, phase naming, fixture count, doc-clarity, script naming). The synthesis input is now: my 9-pass ordered execution plan + Codex's runner-contract correction + js-yaml pinning + three additional fixtures + DOM-walking precision + explicit `contracts:verify` step + the four host-codebase-precedent refinements I'm holding.

## Addendum Log

- 2026-05-23: Initial independent implementation position drafted from `implementation/plan.md` and inherited `planning/plan.md` only, without reading `codex.md`. Grounded in `.claude/skills/_shared/libraries/humanizer-validator/` (full directory: `INDEX.md`, `scripts/lib/{types,skip-marker,paragraph-splitter,report-emitter,validator-core,markdown-body}.ts`, `scripts/run-validator.ts`, `scripts/verify-validator-fixtures.ts`, `kit/fixtures/safe-skip/{valid-skip,empty-reason}/{sample.md,expected.json}`); `.claude/skills/test-verify/SKILL.md` and `.claude/skills/test-verify/subroutines/verify/{render-coverage,content-writing-coverage}.md` (4-line stanza precedent); `.claude/skills/design-create-mockup/SKILL.md` (Universal Rules row, Prohibited Operations row, Final Verification section locations); `.claude/skills/design-create-mockup/subroutines/{build/variant-builder,build/page-builder,finalize/variant-assembler,finalize/page-assembler,targeted/apply-change}.md` (in-skill census Step surfaces and apply-change shape); `.claude/workspaces/{website/blueprints/{local-business,ecommerce,national-brand}-website.md, landing-pages/blueprints/advertising-landing-page.md}` (blueprint phase insertion points and internal-doc surfaces); `.claude/docs/phase-lifecycle.md` (existing common-placements wording — R6); `.claude/docs/reference-index.md` (row ordering and update targets); `package.json` (script naming precedent and `framework:verify` chain composition).
- 2026-05-23: Claude rebuttal addendum written against Codex's independent implementation position only (lines 1-110 of `codex.md`). Codex's `## Rebuttal Addendum` block (line 111+ placeholder at write time) was not engaged with, per workflow rules. Additional grounding this pass: re-read of `.claude/skills/test-verify/SKILL.md` Process Steps 0 and 3 (confirmed the handoff-ownership contract that drove Concession 1 — runner consumes the test-verify handoff and writes to that handoff's `outputs.log_path`); confirmed `js-yaml` ^4.1.1 in `package.json` deps; confirmed `humanizer-validator/scripts/verify-validator-fixtures.ts` calls `validateMarkdownFile()` directly (the precedent grounding for Refinement 1 holding `coverage-core.ts` as a separate orchestrator); confirmed `content-writing-verify` phase + `verify/content-writing-coverage` subroutine naming pattern in `.claude/workspaces/website/blueprints/local-business-website.md` (the precedent grounding for Refinement 2 holding `mockups-content-verify` phase name).
