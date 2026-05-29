# Position

Codex's implementation position is to execute the full synthesized planning decision, but only after the implementation brief is populated from `planning/plan.md`. The current `implementation/plan.md` is still scaffold text, so it is not yet an execution-grade contract; the first implementation-synthesis duty is to rewrite that brief into concrete steps, touched files, fixtures, and verification commands before `tamdoma-implement-issue` runs.

The implementation itself should stay narrow: recalibrate the deterministic `test-content-quality` gate so it accepts framework-authored evidence/content conventions without weakening the gate for genuine defects. `test-content-quality` is the framework's skill-owned content-quality gate after `write-content`, and the validation docs describe deterministic skill-specific verification scripts as part of progression control (`.claude/docs/reference-index.md`, `.claude/docs/validation.md`). The writing principle remains source-backed proper nouns, not fuzzy acceptance or content rewriting (`.claude/skills/_principles/principles-write.md`).

Host-code fit is straightforward:

- `proper-noun-core.ts` already owns `EvidenceRecord`, `recordFromFields`, evidence loading, allowlist generation, candidate extraction, and proper-noun violations. The loader and extractor fixes belong there.
- `paragraph-splitter.ts` is already shared by both paragraph-structure validation and proper-noun extraction. A table marker belongs on the shared `Paragraph` shape so segmentation stays DRY while rule behavior stays rule-local.
- `rule-runner.ts` owns `runParagraphStructure`, so it should be the only consumer that exempts `kind: 'table'` from paragraph length and rhythm limits.
- `render-ready-core.ts` already reads frontmatter `route`, derives the parent slug segment, extracts heading fields, and emits taxonomy-particle violations. Pair-keyed conventional-title exemption logic belongs there, backed by `_shared/constants/render-ready-prohibitions.json`.
- `test-content-quality/test/run-fixtures.ts` is the existing fixture harness for proper-noun, render-ready, paragraph, CLI halt, and advisory coverage. The integration fixture should be wired through that harness instead of creating a parallel runner.

# Recommended Direction

1. Start by migrating `implementation/plan.md` from scaffold to execution brief using the synthesized `planning/plan.md`. The brief should preserve the load-bearing planning decisions: table blocks use `kind?: 'table'`, proper-noun matching runs per sentence plus credential-aware surface normalization, evidence table records are loaded only from `proper_noun_evidence_path`, and conventional-title exemptions are keyed by `(parent route segment, exact title)`.

2. Implement defects 1 and 2 together in `proper-noun-core.ts`. Add focused helpers for frontmatter parsing, markdown-table parsing, field-key normalization, sentence-level candidate matching, and final-surface normalization. Reuse `EvidenceRecord` and `recordFromFields`; do not add a parallel record model. This matches the framework's preference for one skill-local execution surface and explicit validation behavior (`.claude/workflow/skill-shape-contract.md`, `.claude/docs/validation.md`).

3. Pin the evidence shape before hard-coding it. The repo currently has a bullet-style `team/overview.md` fixture, while the planning decision requires support for `business/info.md` frontmatter and `team/overview.md` table rosters. Implementation should either verify real emitted artifacts supplied for this issue or add a framework fixture that encodes the canonical producer shape, then document only those supported keys/columns in `proper-noun-source.md`.

4. Implement table handling in the shared humanizer validator with minimal type expansion: add `kind?: 'table'` to `Paragraph`, emit that marker from `splitParagraphs` for contiguous markdown table blocks, and exempt those paragraphs only inside `runParagraphStructure`. Proper-noun extraction should still scan the table cell text because `test-content-quality` candidate extraction also consumes `splitParagraphs`.

5. Implement the conventional-title policy in `render-ready-core.ts` and `_shared/constants/render-ready-prohibitions.json`. Extend the constants schema with a pair-keyed allowlist, for example route segment plus exact title. A title-only allowlist is too broad because it could bless a heading on the wrong route.

6. Add fixture coverage at both levels: small defect fixtures for precise failures, plus one end-to-end content-quality fixture that combines frontmatter business identity, table-roster evidence, content-page markdown tables, possessives, sentence-boundary names, and conventional titles. Wire all of it through `test:content-quality`; run `hooks:typecheck`, `validators:verify-fixtures`, and `test:content-quality` before declaring the implementation ready.

# Risks

- The largest risk is over-permissive evidence parsing. If table parsing accepts arbitrary content tables as allowlist records, the gate can become a false-negative machine. Keep record creation confined to the evidence path and supported columns.
- The second risk is accidentally suppressing table text for proper-noun extraction. `kind?: 'table'` must mean "paragraph-structure designed block", not "skip all validators".
- The third risk is credential normalization. A blanket trailing-period trim can break `Esq.`; normalization must know when the period belongs to a credential suffix.
- The fourth risk is implementation-plan drift. Because `implementation/plan.md` is still pending scaffold text, code execution before synthesis would make the phase contract weaker than the already-approved planning decision.

# Simpler Alternative

The smaller viable execution path is to implement only the proper-noun loader/extractor fixes first, then leave table and render-ready corrections for a second change. That reduces blast radius, but it does not satisfy the synthesized issue scope or the acceptance criterion that one end-to-end fixture bind all four convention divergences. I do not recommend it except as an internal commit order inside the same implementation.

# Checklist

- [ ] Rewrite `implementation/plan.md` from scaffold into an execution-grade brief before implementation execution.
- [ ] Verify or fixture the canonical `business/info.md` frontmatter key and `team/overview.md` table headers before parser support is documented.
- [ ] Add frontmatter and markdown-table evidence parsing in `proper-noun-core.ts`, reusing `recordFromFields`.
- [ ] Restrict table-roster record creation to `proper_noun_evidence_path`.
- [ ] Change proper-noun extraction to match over each paragraph sentence, not the joined paragraph text.
- [ ] Add credential-aware normalization for sentence-final periods and possessive `'s`.
- [ ] Add `kind?: 'table'` to `Paragraph`, emit it from shared table segmentation, and exempt it only in `runParagraphStructure`.
- [ ] Confirm proper-noun extraction still scans table cell text after the splitter change.
- [ ] Extend `render-ready-prohibitions.json` and `render-ready-core.ts` with pair-keyed conventional-title exemptions.
- [ ] Update `proper-noun-source.md` and the render-ready contract surface to reflect the implemented support.
- [ ] Add targeted fixtures plus one integration fixture under `test-content-quality/test/fixtures/`.
- [ ] Run `bun run hooks:typecheck`, `bun run validators:verify-fixtures`, and `bun run test:content-quality`.

## Rebuttal Addendum

Claude's implementation position is mostly compatible with Codex's position and adds two useful execution constraints that should be carried into synthesis: keep the two table paths physically separate, and preserve pipe delimiters when the shared splitter emits a table paragraph. I agree with both.

The two-table-path point is important because the live code proves the paths do not meet: evidence table parsing lives under `recordsFromMarkdown` in `proper-noun-core.ts`, while content table segmentation lives under shared `splitParagraphs`. Synthesis should make that separation explicit so "table support" does not become one overbroad helper that loads content-page tables into the allowlist or stops candidate scanning.

I also accept Claude's pipe-preservation refinement. The current splitter's `flush()` joins pending lines with spaces, and the proper-noun regexes match across whitespace. If a markdown table is collapsed into a space-joined paragraph, adjacent cells can accidentally become one candidate surface. Emitting a table paragraph with the original pipe separators and `sentences: [text]` fits the merged planning decision: `kind?: 'table'` is a paragraph-structure exemption, not a skip marker, and proper-noun extraction still scans table text.

Where I would tighten Claude's direction is the detection threshold. "Trimmed lines starting with `|`" is a good implementation sketch, but the execution brief should require markdown-table recognition, not merely pipe-leading prose recognition. The smallest safe version is still simple: detect a contiguous pipe table block that includes a separator row, then emit it as `kind: 'table'`. That keeps the rule aligned with the planned "markdown-table block" behavior instead of blessing every pipe-prefixed line as a designed block.

I would also keep the implementation-plan scaffold issue front and center. Claude correctly uses the synthesized planning plan as the real source of truth, but `implementation/plan.md` itself is still pending scaffold text. The next synthesis pass must rewrite it before execution, because Tamdoma's consult workflow treats `implementation/plan.md` as the execution contract for the implementation phase (`.claude/docs/reference-index.md`, `.claude/docs/validation.md`). Until that happens, `tamdoma-implement-issue` would be executing from an under-specified phase brief, even though planning contains enough detail.

One final verification adjustment: Claude suggests `bun run hooks:verify` / `framework:verify` breadth, while my original position named `hooks:typecheck`, `validators:verify-fixtures`, and `test:content-quality`. The synthesized plan should preserve the focused gates as mandatory and may add broader `hooks:verify` when the shared humanizer-validator change lands. Full `framework:verify` is reasonable if runtime cost is acceptable, but the core acceptance signal remains the content-quality fixture harness plus the humanizer-validator fixture sweep. This follows the framework's layered validation posture rather than replacing targeted fixture evidence with one large umbrella command (`.claude/docs/validation.md`).

Net: adopt Claude's two clarifications, with the narrower markdown-table detection threshold and with implementation-plan synthesis still treated as the first required step.

## Addendum Log

- Added Codex's independent implementation position from `implementation/plan.md`, inherited `planning/plan.md`, framework documentation, and live `test-content-quality` / humanizer-validator surfaces.
- Added Codex rebuttal against Claude's independent implementation position; accepted the two-table-path and pipe-preservation refinements, narrowed table detection to real markdown tables, and kept implementation-plan synthesis as the first required step.
