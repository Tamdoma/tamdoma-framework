# Planning Brief — Content-Quality Convention Calibration

Imported from portable seed: `issues/P-draft-content-quality-conventions.md`

## User Intent Snapshot

- **Requested change:** Recalibrate the `test-content-quality` deterministic gate so its content rules match the conventions the framework itself uses to author evidence and content, instead of false-positiving against the framework's own correct output.
- **Outcome sought:** A `content-quality-check` run over real framework-authored business evidence and content produces zero findings that are artifacts of the gate's own narrower assumptions — only genuine content defects surface.
- **Why this matters now:** A single ~100-page `content-quality-check` run produced ~450 `proper-noun-source` false-positives plus extractor and `paragraph_too_long` artifacts against legitimate, source-backed content. The gate is currently unusable on real blueprint output without manual per-block suppression and a hand-authored parallel evidence file.
- **Constraints and exclusions:** Detection corrections only — never rewrite content; never encode consumer-project specifics; do not fold in the separately-seeded path-resolution crash (`P-draft-skill-path-resolution`); do not adopt the consumer-side workarounds as the framework fix.
- **Decision trigger:** The planning phase is decided when both consultants agree on (a) where each of the four fixes lives, (b) how the table-detection fix interacts with proper-noun candidate extraction (shared `splitParagraphs`), (c) the canonical evidence-format contract the loader will read, and (d) the taxonomy-particle conventional-title policy.

## Scope

In scope (all framework-owned):

1. **Proper-noun evidence loader format coverage** — `test-content-quality/scripts/proper-noun-core.ts` must read the framework's canonical business-evidence shapes: YAML frontmatter fields and markdown-table rosters, not only `- key: value` bullets and credential/honorific headings.
2. **Proper-noun candidate-extraction robustness** — trailing sentence punctuation, possessive `'s`, and cross-sentence spillover must be excluded from the matched surface form.
3. **Paragraph-structure designed-block (table) detection** — the shared paragraph splitter / `paragraph-structure` rule must honor the documented designed-block exception for tables without manual `pv-skip` markers.
4. **Render-ready taxonomy-particle policy on conventional titles** — decide whether conventional/legal titles that begin with their route's slug segment are exempt; record the decision in the rule contract either way.
5. **Gate-level integration coverage** — a fixture that drives the gate against real framework-authored business evidence (frontmatter + tables) and content end-to-end, that would have caught the original false-positive flood.

## Non-Goals

- The leading-slash path-resolution crash and cross-skill resolver discipline — owned by `P-draft-skill-path-resolution`.
- Any consumer-project remediation (hand-authored parallel proper-noun evidence file, manual `pv-skip` table markers, copy edits).
- Authoring/content rewriting behavior — the gate stays deterministic and never rewrites content.
- Broad refactors of the shared humanizer-validator beyond what the four corrections require.

## Deliverables

- Loader changes in `proper-noun-core.ts` for frontmatter + table-roster evidence, reusing the existing `EvidenceRecord` / `recordFromFields` shape.
- Extractor changes in `proper-noun-core.ts` so matched surfaces stop at sentence/possessive boundaries.
- Table-block detection in the shared paragraph splitter (or the `paragraph-structure` rule) so designed tables are not flagged `paragraph_too_long`.
- A recorded decision for the taxonomy-particle rule on conventional titles, written into its contract surface.
- An end-to-end integration fixture under `test-content-quality/test/fixtures/` plus harness coverage in `test/run-fixtures.ts`.

## Inputs Reviewed

- Portable seed report: `issues/P-draft-content-quality-conventions.md`.
- Live gate code: `test-content-quality/scripts/{proper-noun-core,render-ready-core,content-quality-core,content-depth-core}.ts`, `scripts/run-test-content-quality.ts`.
- Shared validator internals: `_shared/libraries/humanizer-validator/scripts/lib/{paragraph-splitter,skip-marker,markdown-body}.ts`, `kit/rules/paragraph-structure.yaml`.
- Contracts: `test-content-quality/subroutines/validation/proper-noun-source.md`; `write-content/subroutines/structure/paragraph-validation.md`.
- Evidence convention: `_shared/business-data-discovery.md`; live fixture `test-content-quality/test/fixtures/proper-noun-pass/business-data/team/overview.md`.

## Inherited Agreements

None — this is a fresh issue imported from a seed report.

## Findings

Each seed claim was verified against live code:

1. **Loader format gap (confirmed).** `recordsFromMarkdown` → `markdownSections` (split on `#` headings) → `fieldBlocks`/`markdownField` only matches `^[-*]\s+([A-Za-z_ -]+):\s*(.+)$` bullets, plus credential/honorific heading inference via `isEvidenceHeading`. There is no `---` frontmatter parse and no `| table |` row parse. Business name in frontmatter and roster rows in tables are therefore invisible to the allowlist. The current convention the loader *does* read is the hand-authored `# Heading` + `- display_name:`/`- credentials:`/`- affiliations:` block (see `proper-noun-pass/business-data/team/overview.md`).
2. **Extractor punctuation capture (confirmed).** In `TITLE_PATTERN`/`CREDENTIAL_PATTERN` the name token class `[A-Za-z.'-]+` includes `.` and `'`. A token like `Yao.` absorbs the sentence-final period; `Ahmed's` keeps the possessive; and because a token may contain an internal `.`, a match can chain across a sentence boundary (`Japan. Dr. Osman Ahmed, MD`). These surfaces never resolve against the allowlist and become residual false-positives.
3. **Table-as-paragraph (confirmed).** `splitParagraphs` special-cases only fenced code (`inFence`), list lines (`isListLine` = `^([-*]|\d+\.)\s+`), and `<!-- pv-skip: -->` markers. A `|`-delimited table row is none of these, so consecutive rows accumulate into `pendingLines` and join into one giant paragraph that exceeds the 45-word `paragraph-structure` limit → `paragraph_too_long`. The documented exception lives in `write-content/subroutines/structure/paragraph-validation.md` Step 4, but it names "cards/callouts/accordions" — **tables are not named in the exception text**, so honoring "the documented exception for tables" also requires reconciling the contract wording.
4. **Taxonomy-particle on conventional titles (refined).** `taxonomyParticleViolations` fires only when `tokens.length > parentTokens.length` AND the H1's leading tokens equal the route's first slug segment title-cased. An H1 that *exactly equals* its slug already passes; the rule fires when the H1 *begins with* the slug segment and adds trailing words (e.g. "Conditions We Treat" on `/conditions`, "Privacy Policy" on `/privacy`). This is a genuine policy question, not an obvious bug.

### Cross-rule interaction (new, not in the seed)

`proper-noun-core.ts` (line 86) extracts candidates through the **same** shared `splitParagraphs`. If table detection is added to the shared splitter as a skip/exemption, proper-noun candidates inside content-page tables stop being extracted as a side effect. The defects are otherwise file-disjoint, but defect 3's fix placement (shared splitter vs gate-local paragraph-structure handling) directly couples to defect 1/2's candidate extraction. This is the single most consequential planning fork.

## Judge Synthesis

Both consultants completed independent positions, one rebuttal round each, and an operator-requested rebuttal-of-rebuttal. The positions converged. Each fork is resolved below on host-codebase evidence, not authorship; no fork requires an operator choice.

**Fork A — table detection (Merged).** Add markdown-table block detection in the shared `paragraph-splitter.ts`, not in a gate-local parser, because both `paragraph-structure` and proper-noun extraction already consume `splitParagraphs` — one segmentation surface (DRY). Represent a table as a designed block via an optional `kind?: 'table'` field — *not* a `skip` (which means operator-authored `pv-skip` suppression and is surfaced to the operator) and *not* a full `'paragraph' | 'list' | 'table'` taxonomy (list lines already work untagged as single-sentence units, so tagging them is gratuitous churn against a minimal-diff posture). Only `runParagraphStructure` reads `kind`; every other consumer that reads `text`/`sentences`/`skip` is untouched. `paragraph-structure` exempts `kind: 'table'` from word/sentence-rhythm limits; proper-noun extraction keeps scanning the table's cell text, so there is no coverage regression. Segment once, decide per rule.

**Fork B — evidence-format contract (Merged, bounded decision).** The record *vocabulary* is settled in planning: `display_name`/`name`/`label`, `aliases`/`alias`, `credentials`/`credential`, `affiliations`/`affiliation`, plus business identity from `inputs.business.name` / `inputs.brand.name` — verified against `extract-unit-specs.md` and the existing `recordFromFields` mapping. Two shapes the loader must newly learn are *not* yet demonstrated by a real artifact: the business-identity frontmatter key in `business/info.md`, and the table-roster header labels in `team/overview.md`. These are confirmed at a named implementation-entry checkpoint against those specific artifacts before the parser hard-codes them — a bounded decision, not a phase blocker. Load-bearing guard: the loader must never claim support for a shape no producer emits, because an over-permissive loader over-generates allowed surface forms and admits fabricated proper nouns (a false-negative against `principles-write`). Supported keys/columns are documented in `proper-noun-source.md`. Table-roster record creation is confined to the evidence path (`proper_noun_evidence_path`); content-page tables are candidate-scanned but never loaded as allowlist records.

**Fork C — extractor tightening (Merged).** Two complementary fixes, not competing: (1) match candidates per sentence using the `sentences` array `splitParagraphs` already computes, instead of against the whole joined `paragraph.text` — this structurally eliminates the cross-sentence chain (`Japan. Dr. Osman Ahmed, MD`) for free; (2) credential-aware post-match normalization that strips a trailing sentence-final `.` and possessive `'s` from the matched surface, never when the token is a credential suffix — `CREDENTIAL_SUFFIXES` includes `Esq.`, so a blanket trim would regress `proper-noun-esq-pass`. Per-sentence matching fixes the cross-sentence class; normalization fixes the within-sentence classes (`Dr. Yao.`, `Ahmed's`).

**Fork D — taxonomy-particle policy (Merged; no operator escalation).** Resolved on the new evidence the deeper-debate round surfaced: `validateRenderReadyFields` extracts the frontmatter `route`, derives and title-cases the parent slug segment, and passes it into `taxonomyParticleViolations` (`render-ready-core.ts:27-38,94-95`), so the fire point holds *both* the route segment and the heading. The exemption is therefore an exact-title allowlist keyed on the **(parent-route-segment, exact-title) pair**, not the title alone. Pair-keying is the load-bearing decision: it closes the leak hole a title-only allowlist would open — blessing `Privacy Policy` for `/privacy` cannot exempt the same string on a route where it would be a real taxonomy-particle leak — while still satisfying the requirement that non-listed route-particle headings keep failing. Home: extend `_shared/constants/render-ready-prohibitions.json` (already consumed for `authoring_label_prefixes`). The decision and the pair-keyed shape are recorded in the render-ready rule contract surface per the acceptance criteria. A title-only allowlist re-opens the hole and would re-trigger an operator call, so the pair-keyed shape is required, not optional.

**Fork E — fixture shape (Merged).** Both focused per-defect fixtures (cheap per-defect diagnosis) and one end-to-end integration fixture (frontmatter business identity + table-roster evidence, with content carrying a comparison table, a possessive, a sentence-boundary name, and a conventional title), all under framework-owned `test-content-quality/test/fixtures/`, wired through `test/run-fixtures.ts` with `expected.json` asserting zero false-positives. This is the acceptance gate that would have caught the original flood.

**Scope (convergence).** Final scope is all four defects plus the end-to-end fixture. Shipping defects 1+2 first is permitted **rollout sequencing only** — explicitly not descoping. The end-to-end acceptance criterion binds the full four-defect scope regardless of ship order.

## Decision

Adopt the merged path across all five forks; no operator choice remains. Implementation entry order:

1. **Defects 1+2** in `proper-noun-core.ts` — loader frontmatter + table-roster parsing on the evidence path; per-sentence matching + credential-aware normalization. Highest impact (≈ the entire ~450-finding flood), lowest blast radius, richest existing fixture coverage.
2. **Defect 3** in `_shared/libraries/humanizer-validator/scripts/lib/paragraph-splitter.ts` (`kind?: 'table'`) plus the `runParagraphStructure` exemption; reconcile `paragraph-validation.md` Step 4 to name tables explicitly; regression-test all humanizer-validator consumers, not just the gate.
3. **Defect 4** in `render-ready-core.ts` — pair-keyed conventional-title exemption — plus `render-ready-prohibitions.json` and the contract record.
4. **Integration fixture** plus `run-fixtures.ts` wiring as the binding acceptance gate.

Two load-bearing decisions implementation must honor: the (route-segment, exact-title) pair-keyed taxonomy exemption, and the named implementation-entry checkpoint that pins the `business/info.md` frontmatter key and `team/overview.md` table headers against real artifacts before the loader claims support. Planning phase is decided and awaiting approval to advance to implementation.

## Detailed Checklist

### Workstream 1 — Evidence loader (defect 1)
- [ ] Implementation-entry checkpoint (Fork B): confirm the `business/info.md` frontmatter business-identity key and the `team/overview.md` table-roster header labels against the real artifacts before hard-coding the parser; do not claim support for an undemonstrated shape.
- [ ] Parse YAML frontmatter in `recordsFromMarkdown` and map the canonical business-identity key into a record.
- [ ] Parse markdown-table rosters: map header columns → `display_name`/`credentials`/`affiliations`/`aliases` field keys, one record per data row.
- [ ] Confine table-roster record creation to the evidence path (`proper_noun_evidence_path`); do not load content-page tables as allowlist records.
- [ ] Reuse `recordFromFields` and the `EvidenceRecord` shape; do not add a parallel record type.
- [ ] Document the supported frontmatter keys and table columns in `proper-noun-source.md`.
- [ ] Preserve existing bullet-block + credential-heading parsing (no regression to fixtures under `proper-noun-*`).

### Workstream 2 — Extractor robustness (defect 2)
- [ ] Match candidates per sentence using the `sentences` array, not against the whole joined `paragraph.text` (eliminates the cross-sentence chain).
- [ ] Credential-aware post-match normalization: strip trailing sentence period and possessive `'s` from the matched surface, never when the token is a credential suffix.
- [ ] Keep legitimate honorific+credential surfaces intact (`Dr. Hyun Joon Lee, MD`, `Esq.`).
- [ ] Re-confirm existing `proper-noun-esq-pass` / `-ambiguous-positive` fixtures still pass.

### Workstream 3 — Designed-block table exception (defect 3)
- [ ] Detect a contiguous markdown-table block in `paragraph-splitter.ts` and emit it as `kind?: 'table'` (Fork A resolved: shared splitter, optional table-only field, not a `skip`).
- [ ] Make `runParagraphStructure` exempt `kind: 'table'` from word/sentence-rhythm limits; leave every other consumer (reading `text`/`sentences`/`skip`) untouched.
- [ ] Confirm proper-noun extraction still scans table cell text after segmentation (no candidate-coverage regression).
- [ ] Reconcile `paragraph-validation.md` Step 4 wording so tables are explicitly covered by the designed-block exception.
- [ ] Regression-test all humanizer-validator consumers of `splitParagraphs`, not just `test-content-quality`.

### Workstream 4 — Taxonomy-particle policy (defect 4)
- [ ] Implement the (parent-route-segment, exact-title) pair-keyed exemption in `render-ready-core.ts` (Fork D resolved: pair-keyed, not title-only, not strict-no-exemption).
- [ ] Extend `_shared/constants/render-ready-prohibitions.json` with the pair-keyed conventional-title allowlist.
- [ ] Add pass fixtures (blessed title on its own route) and fail fixtures (same title on a wrong route, and non-listed route-particle headings).
- [ ] Record the pair-keyed decision in the render-ready rule contract surface.

### Workstream 5 — Integration coverage (acceptance gate)
- [ ] Add a synthetic fixture with frontmatter business name + table roster evidence and content containing the exact false-positive shapes (table comparison block, possessive, sentence-boundary name).
- [ ] Wire it into `test/run-fixtures.ts` with an `expected.json` that asserts zero false-positives and would have caught the original flood.
- [ ] Run `bun run hooks:typecheck` and the content-quality fixture harness.

## Acceptance Criteria

- Proper nouns source-backed in the framework's native evidence formats (frontmatter + tables) resolve without a parallel hand-authored evidence file.
- Sentence-final punctuation, possessives, and cross-sentence spillover no longer produce `proper-noun-source` findings.
- Markdown tables are not reported as `paragraph_too_long` without a manual `pv-skip` marker.
- A documented decision exists for the taxonomy-particle rule on conventional titles.
- An end-to-end fixture exercises the rules against real framework-authored evidence and content and would have caught the original false-positive flood.
- Existing `proper-noun-*`, `render-ready-*`, and `paragraph-violations` fixtures still pass (no regression).

## Done Means

The `content-quality-check` gate validates the framework's own deliverables using the same conventions the framework uses to produce them, the four convention divergences are corrected at their root, the decision points are recorded in the relevant contracts, and an integration fixture binds the rules to real framework-authored evidence so the divergence cannot silently regress.

## Framework Anchors

### Skills
- `.claude/skills/test-content-quality/SKILL.md`
- `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`
- `.claude/skills/test-content-quality/scripts/render-ready-core.ts`
- `.claude/skills/test-content-quality/scripts/content-quality-core.ts`
- `.claude/skills/test-content-quality/subroutines/validation/proper-noun-source.md`
- `.claude/skills/write-content/subroutines/structure/paragraph-validation.md`
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/paragraph-splitter.ts`
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/skip-marker.ts`
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/markdown-body.ts`
- `.claude/skills/_shared/libraries/humanizer-validator/kit/rules/paragraph-structure.yaml`
- `.claude/skills/_shared/business-data-discovery.md`

### Documentation
- `.claude/docs/reference-index.md`

### Workflow
- None consulted this turn.

### Principles
- `.claude/skills/_principles/principles-write.md` (source-backed proper nouns; referenced via reference-index, not re-read this turn)

### Root Artifacts
- `.claude/workspaces/website/blueprints/local-business-website.md` (Verification Strategy + `content-quality-check` checkpoint phase; cited from the seed, not re-read this turn)

## Doc/Code Tensions

- **Designed-block exception names cards/callouts/accordions, not tables.** `write-content/subroutines/structure/paragraph-validation.md` Step 4 exempts "cards/callouts/accordions"; the seed and acceptance criteria treat tables as designed blocks. The live `paragraph-structure` rule (`paragraph-structure.yaml`, `contract_source` pointing at that subroutine) has no table detection at all. The doc both under-specifies tables and is unenforced for the blocks it does name.
- **Source-backed proper-noun intent vs loader capability.** `principles-write.md` requires proper nouns to be source-backed, but `proper-noun-core.ts` cannot read the framework's frontmatter/table evidence, so genuinely source-backed nouns fail — the principle is unenforceable against the framework's own authored evidence.
- **Reference-index drift (new).** `.claude/docs/reference-index.md` lists `content-depth-core.ts` and `proper-noun-core.ts` under `test-content-quality` but not `render-ready-core.ts`, `content-quality-core.ts`, or `run-test-content-quality.ts`. Flagged for the merge-time index audit, not part of this fix's scope.
- **Vocabulary: "deterministic verification gate" resolved term (recorded during the explain grounding pass).** The seed/brief call `test-content-quality` a "deterministic verification gate." `.claude/docs/concepts.md` reserves **Deterministic verification** for *hook-owned* existence/placeholder checks and **Verification phase** for the `test-verify` skill; this gate is neither. The precise framework term is a **verification gate script** — a *skill-owned* post-skill script that blocks progression on contract violations (`concepts.md`) — that happens to be deterministic (`disable-model-invocation: true`; rule-based, no model calls). Resolved term going forward: **deterministic verification gate script (skill-owned)**. The seed's "Violated Framework Intent" wording that attributes the behavior to "verification phases" is the divergence point.

## Addendum Log

- Imported from `issues/P-draft-content-quality-conventions.md`; seeded canonical planning brief and verified all four defect claims against live code during the planning grounding pass.
- Planning synthesis: judged both independent positions plus both rebuttal addendums (including the operator-requested rebuttal-of-rebuttal). All five forks resolved as Merged; no operator escalation. Replaced the open `Decision Framing` forks with `## Judge Synthesis` + `## Decision` and updated the checklist to the resolved decisions. Load-bearing decisions recorded: the (route-segment, exact-title) pair-keyed taxonomy exemption, and a named implementation-entry checkpoint pinning the `business/info.md` frontmatter key and `team/overview.md` table headers against real artifacts. Issue stays at `P-synth` pending approval to advance to implementation.
