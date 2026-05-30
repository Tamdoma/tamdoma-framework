# Implementation Brief — Content-Quality Convention Calibration

Synthesized from `implementation/claude.md` + `implementation/codex.md` (both independent positions + both rebuttal addendums) against the inherited `planning/plan.md` decision. Both positions converged on direction across all four defects; the synthesis resolved four execution-precision points and migrated this brief from scaffold to execution-grade. Operator-approved; the issue advanced `I-synth → I-ready` and execution is next via `tamdoma-implement-issue`.

## Inherited Intent Snapshot

- **Requested change:** Recalibrate the `test-content-quality` deterministic verification gate script so its content rules match the conventions the framework itself uses to author evidence and content, instead of false-positiving against the framework's own correct output. (Inherited from `planning/plan.md`.)
- **Execution outcome sought:** The four convention divergences are corrected at their root in framework-owned code, and one end-to-end integration fixture binds the gate to real framework-authored evidence + content. A `content-quality-check` run over framework-authored output produces zero findings that are artifacts of the gate's own narrower assumptions, while genuine content defects still surface.
- **Why this implementation matters now:** A single ~100-page run produced ~450 `proper-noun-source` false-positives plus extractor and `paragraph_too_long` artifacts against legitimate source-backed content, making the gate unusable on real blueprint output without manual per-block suppression and a hand-authored parallel evidence file.
- **Constraints and exclusions:** Detection corrections only — never rewrite content; never encode consumer-project specifics; do not fold in the separately-seeded path-resolution crash (`P-draft-skill-path-resolution`); do not adopt consumer-side workarounds as the framework fix; no broad humanizer-validator refactor beyond what the four corrections require.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Operator approved this synthesized brief; the issue is at `I-ready`. `tamdoma-implement-issue` executes the ordered structure below.

## Implementation Scope

Four root-cause detection corrections plus integration coverage, all in framework-owned code:

1. **Evidence loader format coverage (defect 1)** — `test-content-quality/scripts/proper-noun-core.ts`, evidence path only. Read YAML frontmatter business identity and markdown-table rosters, not only `- key: value` bullets and credential/honorific headings.
2. **Extractor robustness (defect 2)** — `proper-noun-core.ts`, content path. Stop matched surfaces at sentence/possessive boundaries; eliminate cross-sentence spillover.
3. **Designed-block table exception (defect 3)** — shared humanizer-validator: `types.ts`, `paragraph-splitter.ts`, `rule-runner.ts`. Tag markdown-table blocks and exempt them from `paragraph-structure` limits without losing proper-noun coverage.
4. **Taxonomy-particle conventional-title policy (defect 4)** — `render-ready-core.ts` + `_shared/constants/render-ready-prohibitions.json`. Pair-keyed (route-segment, exact-title) conventional-title exemption.
5. **Integration coverage** — per-defect fixtures plus one end-to-end fixture under `test-content-quality/test/fixtures/`, wired through `test/run-fixtures.ts`.

## Non-Goals

- The leading-slash path-resolution crash and cross-skill resolver discipline — owned by `P-draft-skill-path-resolution`.
- Any consumer-project remediation (hand-authored parallel evidence file, manual `pv-skip` table markers, copy edits).
- Authoring/content-rewriting behavior — the gate stays deterministic and never rewrites content.
- Broad refactors of the shared humanizer-validator beyond the four corrections.
- A `'paragraph' | 'list' | 'table'` paragraph taxonomy — list lines already work untagged; only the optional table-only marker is added.

## Deliverables

- Loader changes in `proper-noun-core.ts` for frontmatter + table-roster evidence, reusing `EvidenceRecord` / `recordFromFields` (no parallel record type).
- Extractor changes in `proper-noun-core.ts`: per-sentence matching + credential-aware surface normalization.
- `kind?: 'table'` on the shared `Paragraph` (`types.ts`), markdown-table block detection in `paragraph-splitter.ts` with pipe-delimiters preserved, and a single `runParagraphStructure` exemption in `rule-runner.ts`.
- Pair-keyed `conventional_titles` allowlist in `render-ready-prohibitions.json` + the `RenderReadyProhibitions` interface and exemption logic in `render-ready-core.ts`.
- Contract reconciliations: tables named in `write-content/subroutines/structure/paragraph-validation.md` Step 4; supported evidence keys/columns documented in `test-content-quality/subroutines/validation/proper-noun-source.md`; the pair-keyed taxonomy decision recorded in the render-ready rule contract surface.
- Per-defect fixtures + one end-to-end integration fixture under `test/fixtures/`, wired into `test/run-fixtures.ts`.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Within defect 3, emit the table as a single pipe-preserving "sentence" (`sentences: [pipePreservedText]`) rather than one sentence per row — it is exempt from `paragraph-structure` anyway and still isolates cells for proper-noun scanning. No other corner is cut: defects 1+2-first is rollout sequencing, not descoping.

## Risks

- **Shared-primitive blast radius (high).** `types.ts` and `rule-runner.ts` are humanizer-validator-shared. The `kind` field + exemption must be regression-tested against the humanizer-validator's *own* fixtures (`kit/fixtures/known-fail/paragraph-structure/`) and `write-content` authoring validation (whose `paragraph-structure` `contract_source` is `paragraph-validation.md`), not just `test-content-quality/test/run-fixtures.ts`. This is exactly why `validators:verify-fixtures` is a mandatory gate (see Rollout Notes).
- **Cross-cell candidate fabrication (high).** If the table block space-joins cells instead of preserving `|`, the live `flush()` space-join (`paragraph-splitter.ts:23`) lets the `\s+`-based name patterns chain capitalized cells across former cell boundaries → a *new* `proper-noun-source` false positive of exactly the class this issue removes. Pipe-preservation is the mitigation; the integration fixture's comparison table passing with zero violations is the proof.
- **Two-table-path conflation (high).** Defect 1 (records via `recordsFromMarkdown`) and defect 3 (segmentation via `splitParagraphs`) both say "table" but are different functions on different inputs serving opposite purposes. Implementing "table support" once silently breaks one. They must stay physically separate (named invariant below).
- **Loader over-permissiveness (medium).** A mis-mapped table column (e.g., a free-text "Notes" column read as `affiliations`) admits junk surface forms into the allowlist → false-negatives. The documented-key-set guard (Fork B checkpoint) is the mitigation; pin real header labels first.
- **`Esq.` regression (medium).** A blanket trailing-period trim corrupts `…, Esq.`; the trim must be credential-aware. Guarded by `proper-noun-esq-pass` + `expectEsqCredentialNormalization`.
- **Over-broad table detection (medium).** Recognizing every `|`-leading line as a designed block would bless pipe-prefixed *prose* as table-exempt. Detection must require a real markdown table — a contiguous pipe block that includes a separator (`|---|`) row — not merely pipe-leading lines.
- **Frontmatter false-trigger (low).** Frontmatter parsing keys on a leading `---` block; an evidence file without frontmatter must fall through cleanly to the existing bullet/heading path (no regression to `proper-noun-*` fixtures).

## Ordered Execution Structure

**Load-bearing invariant held throughout — the two-table-path rule.** Defect 1 and defect 3 are different table code-paths and must be implemented separately:

- **Defect 1 (loader, evidence path):** runs inside `recordsFromMarkdown` → `markdownSections` → `fieldBlocks` (`proper-noun-core.ts:127-202`). Does **not** call `splitParagraphs`. Turns evidence-file rows into `EvidenceRecord`s. Confined to `proper_noun_evidence_path` (`loadEvidenceRecords` reads only `evidencePath`, `proper-noun-core.ts:46-52`).
- **Defect 3 (segmentation, content path):** runs inside `splitParagraphs` (`paragraph-splitter.ts`). Segments content pages for *both* `paragraph-structure` and proper-noun candidate extraction. Produces no records.

Never unify them: adding table parsing to `splitParagraphs` to read records out of it (or vice versa) breaks one need.

### Step 1 — Defects 1+2 in `proper-noun-core.ts` (highest impact, lowest blast radius, richest existing coverage)

Defect 1 — frontmatter + table-roster parsing in `recordsFromMarkdown`, reusing `EvidenceRecord`/`recordFromFields` (`proper-noun-core.ts:23-31,151-162`); no parallel record type:

- **Implementation-entry checkpoint (Fork B) — close before hard-coding keys.** The only evidence file in the repo today is `proper-noun-pass/business-data/team/overview.md` (reconstructed at `run-fixtures.ts:324-331`), a `# Heading` + `- display_name:` *bullet block* — neither frontmatter nor a table. The two new container shapes the loader must learn (the `business/info.md` frontmatter business-identity key; the `team/overview.md` table-roster header labels) are demonstrated by *zero* live artifact. The field *vocabulary* is settled (`display_name`/`name`, `aliases`, `credentials`, `affiliations`, plus `inputs.business.name`/`inputs.brand.name` — verified against `recordFromFields` and the writer-prep producer `extract-unit-specs.md`); the *container shapes* are not. The Step 5 integration fixture *defines* those shapes; the loader maps **only** the documented key set and the fixture's evidence uses exactly those keys.
- **Frontmatter business identity:** if the source opens with a `---\n…\n---` block, parse it with `js-yaml`'s `load` (already a project dependency, imported at `render-ready-core.ts:4` — no new dep). Map the canonical business-identity key into a record via `recordFromFields(relPath, heading, new Map([['name', [businessName]]]))`. Mirror the route-extraction shape at `render-ready-core.ts:43-49` for consistency.
- **Table roster:** detect a markdown table inside a section's lines; normalize each header cell with the *same* lowercase+underscore convention `markdownField` uses (`proper-noun-core.ts:204-211`) — `Display Name → display_name`, `Credentials → credentials`, `Affiliations → affiliations`, `Aliases → aliases`. Emit one `recordFromFields` per data row. Split list-valued columns (`credentials`, `affiliations`, `aliases`) on the existing `[;,]` rule (`proper-noun-core.ts:209`).
- **Load-bearing guard:** never map a column/key the producer does not emit — an over-permissive loader over-generates allowed surface forms and admits fabricated proper nouns (false-negative against `principles-write`). Document the supported frontmatter keys and table columns in `subroutines/validation/proper-noun-source.md`.

Defect 2 — per-sentence matching + credential-aware normalization in `extractCandidatesFromMarkdown` (two complementary fixes; neither alone is sufficient):

- **Iterate `paragraph.sentences`, not `paragraph.text`.** Every `Paragraph` carries `sentences: string[]` (`types.ts:38`; populated at `paragraph-splitter.ts:28,96-102`). Per-sentence matching structurally eliminates the cross-sentence chain (`Japan. Dr. Osman Ahmed, MD`) because `sentence-splitter` already broke those apart. Line-number-safe: candidate `line` is already `paragraph.start_line` for every match (`proper-noun-core.ts:95`), so attribution is unchanged. Keep `paragraph_excerpt` as `paragraph.text.slice(0,160)` — the harness asserts on rule names, not excerpt text (`run-fixtures.ts:61-71`).
- **Credential-aware post-match normalization.** A small pure helper applied to each matched surface (leave `matches`/`affiliationMatches` returning raw matches): strip a trailing possessive `'s`, then strip a single trailing sentence-final `.` **only when** the surface does not end with a period-bearing credential suffix. `Esq.` is the only such suffix in `CREDENTIAL_SUFFIXES` (`proper-noun-core.ts:8`); guard with `!CREDENTIAL_SUFFIXES.some((s) => surface.endsWith(s))`. Fixes the within-sentence classes (`Dr. Yao.`, `Ahmed's`).

### Step 2 — Defect 3 in the shared splitter + runner

- **`types.ts`:** add optional `kind?: 'table'` to `Paragraph` (`types.ts:34-40`), mirroring the existing optional `skip?`. No `'paragraph' | 'list'` taxonomy.
- **`paragraph-splitter.ts`:** detect a contiguous markdown-table block — a run of trimmed `|`-leading lines that **includes a separator (`|---|`) row** (markdown-table recognition, not mere pipe-leading-prose recognition) — flushing any pending non-table lines first (same discipline as the list-line branch at `:65-79`). Emit one `Paragraph` with `kind: 'table'`. **Preserve the `|` delimiters** in the block's `text` and set `sentences: [text]` (single, like list lines): a pipe is not whitespace, so the `\s+`-based name patterns cannot chain across cells. A table carries no `skip`, so `extractCandidatesFromMarkdown`'s `paragraph.skip === undefined` filter (`proper-noun-core.ts:88`) still scans it — no coverage regression, and it interlocks with the defect-2 per-sentence loop (the table's single pipe-preserving "sentence" is scanned cell-isolated).
- **`rule-runner.ts`:** `runParagraphStructure` emits three findings — `paragraph_too_long`, `long_sentence_cluster`, `too_many_sentences` (`rule-runner.ts:50-87`). Add a single early `if (paragraph.kind === 'table') return [];` inside the `flatMap` so the table is exempt from **all three**. Every other consumer reads only `text`/`sentences`/`skip` and is untouched.
- **Contract reconciliation:** `write-content/subroutines/structure/paragraph-validation.md` Step 4 names "cards/callouts/accordions" but not tables; add tables to the designed-block exception so the doc matches the code.

### Step 3 — Defect 4 in `render-ready-core.ts` + constants

`validateRenderReadyFields` already derives both halves of the key — raw `parentSlugSegment` and `parentSlugTitleCased` (`render-ready-core.ts:29,33`) — and passes the title-cased segment into `taxonomyParticleViolations` (`:38,94`):

- **`render-ready-prohibitions.json`:** add a `conventional_titles` object keyed by raw route segment → array of allowed exact titles, e.g. `{ "privacy": ["Privacy Policy"], "conditions": ["Conditions We Treat"] }`. Reuses the constants surface already consumed for `authoring_label_prefixes` (`render-ready-core.ts:23,32,51-53`).
- **`render-ready-core.ts`:** extend the `RenderReadyProhibitions` interface (`:8-11`) with `conventional_titles`; pass the exempt list for the current `parentSlugSegment` into `taxonomyParticleViolations`, which skips a heading whose exact trimmed value is in that segment's list.
- **Pair-keying is load-bearing:** blessing `Privacy Policy` for `/privacy` must not exempt the same string on a route where it would be a real taxonomy-particle leak. A title-only allowlist re-opens that hole.
- **Contract record:** write the pair-keyed decision into the render-ready rule contract surface.

### Step 4 — Integration coverage in `test/run-fixtures.ts` + `test/fixtures/`

The harness wires `content_root = fixtures/<name>/content` and `proper_noun_evidence_path = fixtures/<name>/business-data` when that folder exists, else the shared evidence root (`run-fixtures.ts:20-32`); each case is one `expectRun(name, status, ruleNames)` entry asserting status + the *set* of violated rule names + report shape (`:61-71`). Add:

- **Per-defect fixtures:** frontmatter+table evidence (defect 1 pass); possessive/sentence-boundary content (defect 2 pass); content-table (defect 3 pass); blessed-title-on-its-own-route (defect 4 pass) **plus fail guards** — same title on the wrong route → `expectRun(..., 'fail', ['taxonomy-particle-leak'])`, and a non-listed route-particle heading still failing.
- **One end-to-end integration fixture:** frontmatter business identity + table-roster evidence, with content carrying a comparison table, a possessive, a sentence-boundary name, and a conventional title; `expectRun('integration-content-conventions', 'pass', [])`. This is the binding acceptance gate that would have caught the original flood (and the artifact that *defines* the Fork B container shapes).

## Review Addendum

- Last review date: 2026-05-29
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex (session label from system)
- Addendum authored by: Codex
- Issue state: D-merge-content-quality-conventions
- Summary: Contract review found no blocking findings. The implementation satisfies the four convention corrections, fixture coverage, contract reconciliation, and mandatory verification gates.

### Fix Checklist
- [x] No required fixes from this review pass.
- [x] Verified `bun run test:content-quality`.
- [x] Verified `bun run validators:verify-fixtures`.
- [x] Verified `bun run hooks:typecheck`.
- [x] Verified `git --no-pager diff --check`.

## Regression Checklist

- [x] `proper-noun-*` fixtures stay green — existing bullet-block + credential-heading parsing preserved; `proper-noun-esq-pass`, `proper-noun-ambiguous-positive`, and `expectEsqCredentialNormalization` (`run-fixtures.ts:304-319,361-362`) still pass.
- [x] `render-ready-*` fixtures stay green; new fail guards (wrong-route title, non-listed route-particle heading) fail as asserted.
- [x] `paragraph-violations` fixtures stay green; the table exemption does not leak into non-table paragraphs.
- [x] Humanizer-validator's *own* fixtures (`kit/fixtures/known-fail/paragraph-structure/`) and `write-content` authoring validation pass after the shared `types.ts`/`rule-runner.ts` change — verified via `validators:verify-fixtures`, not just the gate harness.
- [x] Frontmatter-less evidence files fall through cleanly to the existing bullet/heading path.
- [x] Proper-noun extraction still scans table cell text (pipe-isolated, no fabricated cross-cell candidates) — asserted by the integration fixture passing with zero violations.

## Rollout Notes

Mandatory verification gates (run all three before declaring the implementation ready):

- `bun run hooks:typecheck` — `tsc --noEmit -p tsconfig.hooks.json` (`package.json:55`).
- `bun run validators:verify-fixtures` — the humanizer-validator's own fixture suite (`package.json:38`); the highest-risk regression surface for the shared `kind`/exemption change.
- `bun run test:content-quality` — the content-quality fixture harness (`package.json:26`).

Optional full sweep: `bun run framework:verify` (`package.json:42`) chains the validator and content-quality suites under one umbrella; run it when the shared humanizer-validator change lands if runtime cost is acceptable. Note `bun run hooks:verify` (`package.json:60`) runs *neither* the validator nor content-quality fixtures, so it is not sufficient as the acceptance signal for this issue.

## Done Means

The `content-quality-check` gate validates the framework's own deliverables using the same conventions the framework uses to produce them; the four convention divergences are corrected at their root; the decision points are recorded in the relevant contracts (`proper-noun-source.md`, `paragraph-validation.md`, the render-ready rule contract); and an integration fixture binds the rules to real framework-authored evidence so the divergence cannot silently regress. All three mandatory verification gates pass with no regression in `proper-noun-*`, `render-ready-*`, or `paragraph-violations`.

## Framework Anchors

### Skills
- `.claude/skills/test-content-quality/scripts/proper-noun-core.ts` (defects 1+2)
- `.claude/skills/test-content-quality/scripts/render-ready-core.ts` (defect 4)
- `.claude/skills/test-content-quality/subroutines/validation/proper-noun-source.md` (loader contract surface)
- `.claude/skills/test-content-quality/test/run-fixtures.ts` (fixture harness)
- `.claude/skills/write-content/subroutines/structure/paragraph-validation.md` (designed-block contract — tables to be named)
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/paragraph-splitter.ts` (defect 3 segmentation)
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/rule-runner.ts` (defect 3 exemption)
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/types.ts` (`Paragraph` shape)
- `.claude/skills/_shared/constants/render-ready-prohibitions.json` (defect 4 allowlist home)

### Documentation
- `.claude/docs/reference-index.md` (touched-file rows; carried from the consultant grounding, not re-read this turn)
- `.claude/docs/concepts.md` / `.claude/docs/validation.md` (verification-gate-script framing; carried, not re-read this turn)

### Workflow
- None consulted this turn.

### Principles
- `.claude/skills/_principles/principles-write.md` (source-backed proper nouns — the protective value the loader guard preserves; carried, not re-read this turn)

### Root Artifacts
- `package.json` (verification-command grounding for Rollout Notes — host config, not a framework doc)

## Doc/Code Tensions

- **Designed-block exception names cards/callouts/accordions, not tables.** `write-content/subroutines/structure/paragraph-validation.md` Step 4 exempts "cards/callouts/accordions"; the acceptance criteria treat tables as designed blocks, and the live `paragraph-structure` rule has no table detection. Reconciled by this implementation (Step 2 contract reconciliation).
- **Source-backed proper-noun intent vs loader capability.** `principles-write.md` requires source-backed proper nouns, but `proper-noun-core.ts` cannot read the framework's frontmatter/table evidence, so genuinely source-backed nouns fail. Resolved by defect 1.
- **Reference-index drift (carried from planning).** `.claude/docs/reference-index.md` omits `render-ready-core.ts`, `content-quality-core.ts`, and `run-test-content-quality.ts` under `test-content-quality`. Flagged for the merge-time index audit, not part of this fix's scope.

## Addendum Log

- Scaffold created during issue import; remained pending until planning synthesis was approved and both implementation consultant files were complete.
- Implementation synthesis: judged both independent positions plus both rebuttal addendums through the six implementation lenses and host-codebase fit; both converged on direction across all four defects. Migrated this brief from scaffold to execution-grade. Resolved four execution-precision points — pipe-preservation as a required table-emission constraint (both converged), separator-row markdown-table detection (toward Codex), brief-migration as a synthesis duty rather than an implementation workstream/risk (toward Claude, performed here), and Codex's mandatory verification triplet with `framework:verify` as the optional full sweep (toward Codex; Claude conceded, `hooks:verify` dropped). Issue root renamed `I-draft → I-synth` in both checkouts; stayed at `I-synth` pending operator approval.
- Operator approved the synthesized brief; issue root renamed `I-synth → I-ready` in both the worktree and the main checkout (synced; Duplicate-State Guard clean — one canonical root in each). Brief intro and Execution trigger updated to the current `I-ready` state. Next action: `tamdoma-implement-issue` executes the ordered structure.
- QA reviewer pass: inspected the implementation surfaces and new fixtures against the execution contract; found no blocking contract, regression, duplication, naming, or placement issues. Reran `bun run test:content-quality`, `bun run validators:verify-fixtures`, and `bun run hooks:typecheck` successfully, then marked the regression checklist complete. Issue is ready for `C-ready` rename.
- 2026-05-29 check review: Codex / GPT-5 Codex (session label from system) reviewed the implementation against the plan, framework anchors, live code, reference-index coverage, and mandatory verification gates. No findings; issue advanced `C-ready → D-merge`.
- 2026-05-29 independent confirming check (Claude / Opus 4.8): re-reviewed the full implementation surface — `proper-noun-core.ts` (defects 1+2), the shared `paragraph-splitter.ts`/`rule-runner.ts`/`types.ts` (defect 3), `render-ready-core.ts` + `render-ready-prohibitions.json` (defect 4), the three contract reconciliations, the reference-index rows, and all seven new fixtures — and independently re-ran `bun run hooks:typecheck`, `bun run validators:verify-fixtures`, and `bun run test:content-quality`, all green. Verdict matches the prior Codex check: no blocking findings; the two-table-path invariant, the Fork B documented-key-set guard, and pipe-preservation all hold. Two non-blocking notes for merge: (1) residual — `normalizeCandidateSurface` strips a trailing period before the affiliation kind-check tests `endsWith('Inc.')`, so an `Inc.`-suffixed affiliation surface would misclassify as `person`; near-unreachable because `AFFILIATION_PATTERN`'s trailing `\b` does not match a sentence-final `Inc.` and no fixture triggers it; smallest safe fix is to classify `kind` from the raw match and normalize only the emitted `surface`. (2) Duplicate-State — a stray `issues/P-draft-content-quality-conventions.md` seed report coexists with the `D-merge-content-quality-conventions/` folder in both checkouts (same slug, two prefixes); pre-existing and committed in `main` HEAD, to be reconciled in the merge-issue pre-merge audit. No issue-state change applied (already `D-merge`); no competing Review Addendum created.
