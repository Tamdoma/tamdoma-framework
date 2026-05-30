# Position

The planning phase already resolved all five forks (merged, no operator escalation); this is an execution position, not a re-litigation. I read the synthesized `planning/plan.md` as inherited decision context and re-grounded in the live code I will touch: `proper-noun-core.ts`, the shared `paragraph-splitter.ts`/`rule-runner.ts`/`types.ts`, `render-ready-core.ts`, `render-ready-prohibitions.json`, and the fixture harness `test/run-fixtures.ts`. Three convictions about *how* to build this:

1. **The four defects are not equal-risk, and the entry order in `plan.md` is the right one.** Defects 1+2 (`proper-noun-core.ts`) are file-local, fixture-rich, and account for ~the entire ~450-finding flood; defect 3 has the widest blast radius because it edits *shared* humanizer-validator primitives (`types.ts`, `paragraph-splitter.ts`, `rule-runner.ts`); defect 4 is self-contained in `render-ready-core.ts` + one constants file. Ship in that order so the highest-impact, lowest-blast-radius change lands first and the shared-primitive change is isolated for regression.

2. **The single biggest execution hazard is conflating two *different* table code-paths.** Defect 1's table-roster parsing and defect 3's table-block detection both involve "tables," but they live in different functions, run on different inputs, and serve opposite purposes. Implementing "table support" once will silently break one of them. This must be stated explicitly in the execution plan (see Recommended Direction).

3. **The merged plan's "no coverage regression" claim for tables (Fork A) is only true if cell boundaries are preserved.** The splitter's `flush()` joins lines with a single space (`paragraph-splitter.ts:23`). If a table block is emitted with its cells space-joined, capitalized multi-word cells can fabricate proper-noun candidates that chain across cells. Preserving the `|` delimiters in the table block's `text`/`sentences` is what makes the claim hold — and it is required for the integration fixture's comparison table to pass with zero false-positives, not a nicety.

The framework-intent frame from planning still governs: this gate is a skill-owned, deterministic **verification gate script** (`.claude/docs/concepts.md`) whose job is to validate upstream deliverables against the framework's *own* authored conventions (`.claude/docs/validation.md`; `.claude/docs/phase-lifecycle.md`). Every fix must teach the gate the framework's real shapes without weakening its protective value against fabricated proper nouns (`.claude/skills/_principles/principles-write.md`).

# Recommended Direction

## Execution order and the two-table-path rule

Build in the `plan.md` entry order — (1+2) proper-noun-core, (3) shared splitter, (4) render-ready, (5) integration fixture — and hold one invariant throughout: **defect 1 and defect 3 are different table code-paths and must be implemented separately.**

- **Defect 1 (loader, evidence path):** runs inside `recordsFromMarkdown` → `markdownSections` → `fieldBlocks` (`proper-noun-core.ts:127-202`). This path does **not** call `splitParagraphs`. It turns evidence-file rows into `EvidenceRecord`s.
- **Defect 3 (segmentation, content path):** runs inside `splitParagraphs` (`paragraph-splitter.ts`). It segments content pages for *both* `paragraph-structure` and proper-noun candidate extraction. It produces no records.

Conflating them (e.g., adding table parsing to `splitParagraphs` and then trying to read records out of it, or vice versa) breaks one need. Keep them physically separate.

## Defect 1 — frontmatter + table-roster parsing in `recordsFromMarkdown`

Reuse `EvidenceRecord`/`recordFromFields` (`proper-noun-core.ts:23-31,151-162`); add no parallel record type. Two additive parsers inside `recordsFromMarkdown`, both confined to the evidence path (`loadEvidenceRecords` only reads `evidencePath`, `proper-noun-core.ts:46-52`):

- **Frontmatter business identity:** if the source opens with a `---\n…\n---` block, parse it with `js-yaml`'s `load` (already a project dependency — imported in `render-ready-core.ts:4`, so no new dep). Map the canonical business-identity key into a record via `recordFromFields(relPath, heading, new Map([['name', [businessName]]]))`. Mirror the route-extraction shape already in `render-ready-core.ts:43-49` so frontmatter handling is consistent across the gate.
- **Table roster:** detect a markdown table inside a section's lines; normalize each header cell to a field key with the *same* lowercase+underscore convention `markdownField` already uses (`proper-noun-core.ts:204-211`), so `Display Name → display_name`, `Credentials → credentials`, `Affiliations → affiliations`, `Aliases → aliases`. Emit one `recordFromFields` per data row. Split list-valued columns (`credentials`, `affiliations`, `aliases`) on the existing `[;,]` rule for parity with bullet fields (`proper-noun-core.ts:209`).

**Implementation-entry checkpoint (Fork B — unmet by any live artifact, must close before coding the keys).** The only evidence file in the repo today is `proper-noun-pass/business-data/team/overview.md` (also reconstructed at `run-fixtures.ts:324-331`), and it is a `# Heading` + `- display_name:` *bullet block* — **not** frontmatter and **not** a table. So both new shapes the loader must learn — the business-identity frontmatter key for `business/info.md`, and the table-roster header labels for `team/overview.md` — are demonstrated by *zero* live artifact. The field *vocabulary* is settled (verified against `recordFromFields` and the writer-prep producer `extract-unit-specs.md`: `display_name`/`name`, `aliases`, `credentials`, `affiliations`, plus `inputs.business.name`/`inputs.brand.name`); the two *container shapes* are not. The integration fixture I author (Workstream 5) will *define* those shapes, so the loader maps **only** the documented key set and the fixture's evidence uses exactly those keys. Load-bearing guard: never map a column/key the producer does not emit — an over-permissive loader over-generates allowed surface forms and admits fabricated proper nouns, a false-negative against `.claude/skills/_principles/principles-write.md`. Document the supported frontmatter keys and table columns in `subroutines/validation/proper-noun-source.md`.

## Defect 2 — per-sentence matching + credential-aware normalization in `extractCandidatesFromMarkdown`

Today the three patterns run against `paragraph.text`, the whole joined paragraph (`proper-noun-core.ts:87-98`), and the name token class `[A-Za-z.'-]+` absorbs a trailing period and possessive (`proper-noun-core.ts:10-11`). Two complementary changes:

- **Iterate `paragraph.sentences`, not `paragraph.text`.** Every `Paragraph` already carries `sentences: string[]` (`types.ts:38`; populated at `paragraph-splitter.ts:28,96-102`). Matching per sentence structurally eliminates the cross-sentence chain (`Japan. Dr. Osman Ahmed, MD`) because `sentence-splitter` already broke those apart. This is line-number-safe: the candidate `line` is already `paragraph.start_line` for *every* match today (`proper-noun-core.ts:95`), so keeping `paragraph.start_line` under per-sentence iteration is no attribution regression. Keep `paragraph_excerpt` as `paragraph.text.slice(0,160)` (paragraph-level) — the harness asserts on rule names, not excerpt text (`run-fixtures.ts:61-71`), so this is the minimal change.
- **Credential-aware post-match normalization.** Add a small pure helper applied to each matched surface (leave `matches`/`affiliationMatches` returning raw matches): strip a trailing possessive `'s`, then strip a single trailing sentence-final `.` **only when the surface does not end with a period-bearing credential suffix.** `Esq.` is the only such suffix in `CREDENTIAL_SUFFIXES` (`proper-noun-core.ts:8`), so the guard is `!CREDENTIAL_SUFFIXES.some((s) => surface.endsWith(s))`. Per-sentence matching fixes the cross-sentence class; normalization fixes the within-sentence classes (`Dr. Yao.`, `Ahmed's`). Both are needed — neither alone is sufficient. Regression guards: `proper-noun-esq-pass` and `expectEsqCredentialNormalization` (`run-fixtures.ts:304-319,361-362`).

## Defect 3 — `kind?: 'table'` in the shared splitter, exemption in the shared runner

- **`types.ts`:** add the optional field `kind?: 'table'` to `Paragraph` (`types.ts:34-40`). Optional and table-only, exactly mirroring the existing optional `skip?` — no `'paragraph' | 'list'` taxonomy (list lines already work untagged as single-sentence units, `paragraph-splitter.ts:65-79`; tagging them is churn against the minimal-diff posture).
- **`paragraph-splitter.ts`:** detect a contiguous run of trimmed lines starting with `|` as one table block, flushing any pending non-table lines first (same discipline as the list-line branch at `:65-79`). Emit one `Paragraph` with `kind: 'table'`. **Preserve the `|` delimiters** in the block's `text` and set `sentences: [text]` (single, like list lines): the `\s+`-based name patterns cannot chain across a `|` because a pipe is not whitespace, which is what keeps proper-noun extraction free of fabricated cross-cell candidates. A table carries no `skip`, so `extractCandidatesFromMarkdown`'s `paragraph.skip === undefined` filter (`proper-noun-core.ts:88`) still scans it — no coverage regression, and it interlocks correctly with the defect-2 per-sentence loop (the table's single pipe-preserving "sentence" is scanned cell-isolated).
- **`rule-runner.ts`:** `runParagraphStructure` emits three findings — `paragraph_too_long`, `long_sentence_cluster`, and `too_many_sentences` (`rule-runner.ts:50-87`). Add a single early `if (paragraph.kind === 'table') return [];` inside the `flatMap` so the table is exempt from **all three**, not just word count. Every other consumer reads only `text`/`sentences`/`skip` and is untouched.
- **Contract reconciliation:** `write-content/subroutines/structure/paragraph-validation.md` Step 4 names "cards/callouts/accordions" but not tables; add tables to that designed-block exception so the doc matches the code.

## Defect 4 — pair-keyed conventional-title exemption in `render-ready-core.ts`

`validateRenderReadyFields` already derives both halves of the key: the raw `parentSlugSegment` and `parentSlugTitleCased` (`render-ready-core.ts:29,33`), and passes the title-cased segment into `taxonomyParticleViolations` (`:38,94`). Implement the exemption pair-keyed on (route segment, exact title):

- **`render-ready-prohibitions.json`:** add a `conventional_titles` object keyed by raw route segment → array of allowed exact titles, e.g. `{ "privacy": ["Privacy Policy"], "conditions": ["Conditions We Treat"] }`. This reuses the existing constants surface already consumed for `authoring_label_prefixes` (`render-ready-core.ts:23,32,51-53`).
- **`render-ready-core.ts`:** extend the `RenderReadyProhibitions` interface (`:8-11`) with `conventional_titles`. Pass the exempt list for the current `parentSlugSegment` into `taxonomyParticleViolations`, which skips a heading whose exact trimmed value is in that segment's list. Pair-keying is load-bearing: blessing `Privacy Policy` for `/privacy` must not exempt the same string on a route where it would be a real leak. A title-only allowlist re-opens that hole.
- **Contract record:** write the pair-keyed decision into the render-ready rule contract surface per the acceptance criteria.

## Workstream 5 — fixtures + harness wiring

The harness wires `content_root = fixtures/<name>/content` and `proper_noun_evidence_path = fixtures/<name>/business-data` when that folder exists, else the shared evidence root (`run-fixtures.ts:20-32`); each case is one `expectRun(name, status, ruleNames)` entry asserting status + the *set* of violated rule names + report shape (`:61-71`). Add:

- Per-defect fixtures: a frontmatter+table evidence fixture (defect 1 pass), a possessive/sentence-boundary content fixture (defect 2 pass), a content-table fixture (defect 3 pass), a blessed-title-on-its-own-route fixture (defect 4 pass) **plus** fail guards — same title on the wrong route → `expectRun(..., 'fail', ['taxonomy-particle-leak'])`, and a non-listed route-particle heading still failing.
- One end-to-end integration fixture: frontmatter business identity + table-roster evidence, with content carrying a comparison table, a possessive, a sentence-boundary name, and a conventional title; `expectRun('integration-content-conventions', 'pass', [])`. This is the binding acceptance gate that would have caught the original flood.
- Verify with `bun run hooks:typecheck` and the content-quality fixture harness; run `bun run hooks:verify` for the full sweep.

# Risks

- **Shared-primitive blast radius (high).** `types.ts` and `rule-runner.ts` are humanizer-validator-shared. The `kind` field + exemption must be regression-tested against the humanizer-validator's *own* fixtures (e.g. `kit/fixtures/known-fail/paragraph-structure/`) and `write-content` authoring validation (whose `paragraph-structure` `contract_source` is `paragraph-validation.md`), not just `test-content-quality/test/run-fixtures.ts`.
- **Cross-cell candidate fabrication (high).** If the table block space-joins cells instead of preserving `|`, the integration fixture's comparison table can produce a fabricated person/affiliation candidate → a *new* false positive. Pipe preservation is the mitigation and must be asserted by the integration fixture passing with zero violations.
- **Two-table-path conflation (high).** See Position #2 — defect 1 (records) and defect 3 (segmentation) must not share an implementation. Easy to get wrong because both say "table."
- **Loader over-permissiveness (medium).** A mis-mapped table column (e.g., a free-text "Notes" column read as `affiliations`) admits junk surface forms into the allowlist → false-negatives. The documented-key-set guard (Fork B) is the mitigation; the checkpoint must pin real header labels first.
- **`Esq.` regression (medium).** A blanket trailing-period trim corrupts `…, Esq.`; the trim must be credential-aware. Guarded by `proper-noun-esq-pass` + `expectEsqCredentialNormalization`.
- **Frontmatter false-trigger (low).** `extractRoute`-style parsing keys on a leading `---` block; an evidence file without frontmatter must fall through cleanly to the existing bullet/heading path (no regression to `proper-noun-*` fixtures).

# Simpler Alternative

If the goal were only to unblock the gate fast, defects 1+2 alone clear ~the entire flood and are confined to `proper-noun-core.ts` with rich existing coverage. But planning already settled this: 1+2-first is **rollout sequencing, not descoping** — the end-to-end acceptance criterion binds the full four-defect scope regardless of ship order. So the only genuine simplification available at execution time is *within* defect 3: emit the table with `sentences: [pipePreservedText]` rather than one sentence per row. Single-sentence is simpler, costs nothing for `paragraph-structure` (exempt anyway), and still isolates cells for proper-noun via the preserved pipes. I recommend the single-sentence form for that reason. No other corner should be cut.

# Checklist

Workstream 1 — evidence loader (`proper-noun-core.ts`, evidence path only)
- [ ] Close the Fork B implementation-entry checkpoint: pin the `business/info.md` frontmatter business-identity key and the `team/overview.md` table-roster header labels against the real artifacts (or, where none exist, against the integration fixture that defines them); document the supported set in `proper-noun-source.md`.
- [ ] Add frontmatter parse in `recordsFromMarkdown` via `js-yaml` `load`; map the business-identity key through `recordFromFields` (no parallel type).
- [ ] Add table-roster parse: normalize header cells with `markdownField`'s key convention; one `recordFromFields` per data row; split list columns on `[;,]`.
- [ ] Confine both to the evidence path; content-page tables are never loaded as records.
- [ ] Preserve existing bullet-block + credential-heading parsing — `proper-noun-*` fixtures stay green.

Workstream 2 — extractor (`proper-noun-core.ts`, content path)
- [ ] Iterate `paragraph.sentences` in `extractCandidatesFromMarkdown`; keep `line = paragraph.start_line`.
- [ ] Add credential-aware normalization: strip `'s` and a single trailing `.`, skipped when the surface ends with a period-bearing credential suffix (`Esq.`).
- [ ] Confirm `proper-noun-esq-pass`, `proper-noun-ambiguous-positive`, and `expectEsqCredentialNormalization` still pass.

Workstream 3 — shared splitter (`types.ts`, `paragraph-splitter.ts`, `rule-runner.ts`)
- [ ] Add optional `kind?: 'table'` to `Paragraph` (mirror optional `skip?`).
- [ ] Detect contiguous `|`-leading lines as one table block, flush pending lines first, emit `kind: 'table'` with pipes preserved and `sentences: [text]`.
- [ ] Add `if (paragraph.kind === 'table') return [];` early-return in `runParagraphStructure` (covers all three findings).
- [ ] Confirm proper-noun extraction still scans table cell text (pipe-isolated, no fabricated candidates).
- [ ] Reconcile `paragraph-validation.md` Step 4 to name tables in the designed-block exception.
- [ ] Regression-test ALL humanizer-validator consumers (`kit/fixtures/...`, `write-content`), not just `test-content-quality`.

Workstream 4 — taxonomy-particle (`render-ready-core.ts`, `render-ready-prohibitions.json`)
- [ ] Add `conventional_titles` (route-segment → exact-title list) to the JSON and the `RenderReadyProhibitions` interface.
- [ ] Pass the per-segment exempt list into `taxonomyParticleViolations`; skip exact-title matches only for that segment.
- [ ] Add pass fixture (blessed title on its own route) and fail fixtures (same title on wrong route; non-listed route-particle heading).
- [ ] Record the pair-keyed decision in the render-ready rule contract surface.

Workstream 5 — integration coverage (`test/run-fixtures.ts` + `test/fixtures/`)
- [ ] Author per-defect fixtures + one end-to-end fixture (frontmatter business name + table roster evidence; content with comparison table, possessive, sentence-boundary name, conventional title).
- [ ] Wire `expectRun` entries; integration fixture asserts `'pass', []`.
- [ ] `bun run hooks:typecheck`, the content-quality fixture harness, and `bun run hooks:verify` all green; no regression in `proper-noun-*`, `render-ready-*`, `paragraph-violations`.

## Rebuttal Addendum

Read against Codex's independent implementation position (`implementation/codex.md:1-53`); Codex's own rebuttal addendum is still pending and was not read. Measured against the live host code, not an abstract ideal.

**Convergence first (most of the plan).** Codex and I land on the same execution shape across all four defects: reuse `EvidenceRecord`/`recordFromFields` for the loader with no parallel record type; per-sentence matching *plus* credential-aware normalization for the extractor; `kind?: 'table'` on the shared `Paragraph` with the exemption confined to `runParagraphStructure`; and a pair-keyed (route-segment, exact-title) conventional-title allowlist in `render-ready-prohibitions.json`. Codex also independently reaches the Fork B checkpoint — "pin the evidence shape before hard-coding it… verify real emitted artifacts or add a framework fixture that encodes the canonical producer shape, then document only those supported keys/columns" (`codex.md:21,43`) — the same implementation-entry guard my position carries. No fork reopens; the items below are execution-precision, not direction.

**1 — Codex's "still scan the table cell text" is the right intent but omits the mechanism that makes it safe; as written it ships a new false positive (high).** Codex preserves table-cell scanning ("proper-noun extraction should still scan the table cell text," `codex.md:23,49`; Risk #2 forbids `kind` from meaning "skip all validators," `codex.md:32`) but is silent on how the table `Paragraph`'s `text`/`sentences` are constructed. The live splitter's `flush()` joins a block's lines with a single space (`paragraph-splitter.ts:23`). Scanning a *space-joined* table is not neutral: the `\s+`-based `TITLE_PATTERN`/`CREDENTIAL_PATTERN` chain capitalized cells across former cell boundaries and fabricate person/affiliation candidates that never resolve against the allowlist — a brand-new `proper-noun-source` false positive of exactly the class this issue exists to remove, and a false-negative against source-backed authoring (`.claude/skills/_principles/principles-write.md`). "Still scan" therefore backfires unless the `|` delimiters are preserved in the table block's `text`/`sentences` (a pipe is not whitespace, so the name patterns cannot chain across it). This must be an explicit execution constraint, and the integration fixture's comparison table passing with zero violations is what proves it. Smallest safe fix: emit the table `Paragraph` with pipes intact and `sentences: [pipePreservedText]`.

**2 — "Rewrite `implementation/plan.md` from scaffold" is a synthesis duty, not an implementation workstream or risk (process).** Codex makes brief-migration its Recommended Direction #1, a checklist item (`codex.md:42`), and Risk #4 (`codex.md:34`). The substance is right — the brief must be execution-grade before `tamdoma-implement-issue` runs — but populating `implementation/plan.md` is the synthesis pass's defined job, and the workflow state machine already guarantees it: the issue cannot reach `I-ready` (execution) without first passing `I-synth` synthesis, which rewrites the brief. Carrying it as an implementation *risk* and *workstream* double-counts a process gate as an execution task. Synthesis should own the migration; the implementation checklist should not spend a slot on it.

**3 — Concede: Codex's verification command set is better-grounded than mine; correct mine at synthesis (medium).** Codex names `hooks:typecheck`, `validators:verify-fixtures`, and `test:content-quality` (`codex.md:27`). Checked against `package.json`: `validators:verify-fixtures` (`package.json:38`) is precisely the humanizer-validator's own fixture suite — the exact regression surface my Risk #1 flagged as highest-risk for the shared `kind`/exemption change — and `test:content-quality` (`package.json:26`) is the content-quality harness. My own checklist's `bun run hooks:verify` runs **neither**: `hooks:verify` (`package.json:60`) stops at typecheck + selftest + parity + libraries + mojibake + image-prop-wiring; the umbrella that chains the validator and content-quality fixtures is `framework:verify` (`package.json:42`). So Codex's triplet is the correct minimal verification set for this issue; synthesis should adopt it and drop my `hooks:verify` reference (or replace it with `framework:verify` for the full sweep).

**4 — Two-table-path separation: agreement, with one additive guard.** Codex places defect-1 table parsing in `proper-noun-core.ts` (`codex.md:19`) and defect-3 table-block detection in the splitter (`codex.md:23`) — already in the two correct, separate locations, so there is no conflation in Codex's plan. My only addition is to keep that separation as an explicit named invariant in the brief (defect 1 = records via `recordsFromMarkdown`, never `splitParagraphs`; defect 3 = segmentation via `splitParagraphs`, never records), cheap insurance against an implementer "unifying table support" later. Additive, not corrective.

**Net:** adopt the merged plan as both positions describe it, with three synthesis edits — make pipe-preservation an explicit table-emission constraint (point 1), move brief-migration out of the implementation workstream list into the synthesis duty it already is (point 2), and replace my `hooks:verify` with Codex's `hooks:typecheck` / `validators:verify-fixtures` / `test:content-quality` triplet (point 3).

## Addendum Log

- Initial independent implementation position written from `implementation/plan.md` (scaffold) and the inherited synthesized `planning/plan.md`. Re-grounded this turn in live code: `proper-noun-core.ts`, `_shared/libraries/humanizer-validator/scripts/lib/{paragraph-splitter,rule-runner,types}.ts`, `render-ready-core.ts`, `_shared/constants/render-ready-prohibitions.json`, and `test/run-fixtures.ts`; plus the touched-file rows in `.claude/docs/reference-index.md`. Did not read `implementation/codex.md` (independent pass). Execution-level findings surfaced beyond the planning decisions: the two-distinct-table-code-paths rule, the pipe-preservation requirement for tables (so Fork A's no-regression claim holds), the all-three-checks scope of the `runParagraphStructure` exemption, and the line-number-safety of per-sentence extraction.
- Claude rebuttal addendum written against Codex's independent implementation position (`implementation/codex.md:1-53`); did not read Codex's (pending) rebuttal addendum. Re-grounded in `package.json` to verify the verification-command divergence. Conceded Codex's `validators:verify-fixtures` / `test:content-quality` triplet as the correctly-grounded verification set and flagged my `hooks:verify` reference for correction (it runs neither suite); pressed the pipe-preservation gap in Codex's "still scan table cell text" as the one place Codex's position as written would ship a new false positive; reframed Codex's brief-migration item as a synthesis duty rather than an implementation workstream. Issue stays at `I-draft` until Codex's rebuttal addendum is written.
