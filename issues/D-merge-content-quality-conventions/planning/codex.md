# Position

This is a real framework-owned calibration issue, not a consumer-project cleanup issue. The `test-content-quality` skill is a deterministic verification gate script that runs after writer output, validates deliverables, reports violations, and never rewrites content (`.claude/skills/test-content-quality/SKILL.md`; `.claude/docs/validation.md`). A gate in that position has to understand the framework's own evidence and content conventions, because the framework's writing principle requires person names, credentials, affiliations, customer attributions, and named proof to come from the declared evidence surface (`.claude/skills/_principles/principles-write.md`; `.claude/skills/test-content-quality/subroutines/validation/proper-noun-source.md`).

The planning brief has the right root-cause shape. Live code confirms the gap: `proper-noun-core.ts` loads evidence through heading and bullet-field parsing only; `extractCandidatesFromMarkdown` scans candidates through the same shared `splitParagraphs` used by `validator-core.ts`; `paragraph-structure` evaluates whatever the splitter emits; and `render-ready-core.ts` treats any heading that begins with the parent route segment as a taxonomy-particle violation. The issue should therefore resolve the four defects as convention alignment work inside existing framework surfaces, not as suppressions, copied parsers, or fixture-only patches.

My preferred planning decision is:

- Put markdown-table recognition in the shared paragraph splitter, but do not implement it as a skip marker and do not drop table text from the paragraph stream.
- Extend the `Paragraph` shape with an explicit block kind, such as `kind: 'paragraph' | 'list' | 'table'`, then make `paragraph-structure` ignore `table` blocks for word and sentence rhythm while proper-noun extraction can still scan table text.
- Teach `recordsFromMarkdown` to read YAML frontmatter and markdown table rosters into the existing `EvidenceRecord` / `recordFromFields` path.
- Tighten candidate extraction by matching within sentence units and normalizing matched surfaces after extraction, with tests for sentence-final periods, possessive `'s`, and `Esq.` preservation.
- Exempt exact conventional taxonomy/legal titles through an explicit, documented render-ready policy rather than weakening taxonomy-particle detection globally.

# Recommended Direction

For Fork A, choose the shared splitter, with an explicit block kind. This is the smallest design that fits the live code because `validator-core.ts` and `proper-noun-core.ts` already depend on `splitParagraphs`; putting a separate markdown-table parser in `content-quality-core.ts` or `render-ready-core.ts` would create a second interpretation of the same markdown body. The framework uses skills and subroutines as scoped contract surfaces, and shared validator behavior belongs in the shared validator library when multiple gate paths consume it (`.claude/docs/framework-overview.md`; `.claude/docs/llm-context.md`).

The important nuance is that table recognition must not use `skip`. `skip` currently means an operator-authored `pv-skip` suppression, and the report surfaces skipped paragraphs to the operator. Tables are not suppressed defects; they are designed blocks whose rhythm should be evaluated differently. A table block kind lets `paragraph-structure` honor the designed-block exception while leaving the text available for other deterministic checks (`.claude/skills/write-content/subroutines/structure/paragraph-validation.md`; `.claude/skills/_shared/libraries/humanizer-validator/kit/rules/paragraph-structure.yaml`).

For Fork B, keep the evidence contract narrow and document it in `proper-noun-source.md`. The loader should support:

- YAML frontmatter fields that map to the existing record vocabulary: `display_name`, `name`, `label`, `aliases`, `alias`, `credentials`, `credential`, `affiliations`, and `affiliation`.
- Business identity frontmatter where the producer already uses `business.name` or `brand.name` in unit specs; map those to a record display name without inventing unrelated aliases.
- Markdown tables whose normalized headers map to the same fields, with one `EvidenceRecord` per data row.

That direction reuses the present `EvidenceRecord` and `recordFromFields` model instead of adding a parallel evidence type. It also lines up with the writer prep contract, which emits `inputs.team.people[].display_name`, `aliases`, `credentials`, and `affiliations` from `team/overview.md`, plus business or brand names under `inputs.business.name` / `inputs.brand.name`.

For Fork C, start with sentence-bounded extraction plus post-match normalization rather than a wholesale regex rewrite. `splitParagraphs` already computes sentence arrays, so candidate extraction can match inside each sentence instead of across the whole paragraph. A small normalization helper can strip trailing sentence punctuation and possessive `'s` while preserving credential suffixes such as `Esq.`. If the regex token class still overcaptures after that, narrow it in the same change, but make the tests drive that final shape.

For Fork D, exempt exact conventional taxonomy/legal titles. The current rule is useful when a page heading leaks a route taxonomy particle as an authoring artifact, but titles such as `Privacy Policy`, `Terms of Service`, and `Conditions We Treat` are render-ready page titles, not evidence of leaked planning language. The exemption should be an explicit predicate with exact normalized title patterns and fixtures; it should not become a broad "route prefix is always fine" rule.

For Fork E, require both focused fixtures and one end-to-end fixture. Focused fixtures make each defect cheap to diagnose. The integration fixture proves the original failure mode: framework-shaped frontmatter plus table evidence, content containing tables, punctuation, possessives, and conventional titles, and an expected zero false-positive run. Framework verification fixtures should live under framework-owned fixture paths, not under mutable issue artifacts (`.claude/docs/framework-overview.md`).

# Risks

- Shared splitter changes have a wider blast radius than a gate-local table filter. The block-kind approach contains that risk because existing paragraph consumers can continue reading `text`, `sentences`, and `skip`, while `paragraph-structure` alone changes behavior for `kind: 'table'`.
- Frontmatter evidence parsing can become too permissive. Keep the supported key set documented, deterministic, and mapped into `recordFromFields`; do not allow arbitrary frontmatter strings to become source-backed proper nouns.
- Table header normalization can accidentally treat decorative content tables as evidence rosters. Limit table evidence parsing to evidence files under the supplied `proper_noun_evidence_path`; content tables should be scanned for candidates, not loaded as allowlist records.
- Taxonomy-title exemptions can hide real route-particle leaks if implemented as a prefix allow. Use exact title patterns and fixture coverage for both pass and fail cases.
- Sentence splitting around honorifics is subtle. The implementation should include regression cases for `Dr. Lee, MD`, `Jane Smith, Esq.`, `Dr. Yao.`, `Dr. Ahmed's`, and the cross-sentence `Japan. Dr. Osman Ahmed, MD` shape.

# Simpler Alternative

The simpler alternative is to keep table handling local to `paragraph-structure`: detect markdown tables inside `runParagraphStructure` and ignore those paragraphs there. I would not choose it as the primary plan because it leaves `splitParagraphs` with the wrong semantic model and invites future duplication. It is acceptable only if implementation proves that adding `kind` to `Paragraph` creates unexpected compatibility churn.

For the taxonomy rule, the simpler alternative is to document strictness and keep failing conventional titles. I do not recommend that path because the issue is about the gate matching render-ready framework output, and conventional legal/taxonomy page titles are normal output rather than authoring residue.

# Checklist

- [ ] Update `Paragraph` typing and `splitParagraphs` so markdown table blocks are emitted as `kind: 'table'` with stable line numbers and text.
- [ ] Update `runParagraphStructure` so table blocks are excluded from paragraph word-count, long-sentence, and sentence-count checks.
- [ ] Confirm proper-noun extraction still scans table block text unless the candidate is suppressed by an explicit operator skip marker.
- [ ] Extend `recordsFromMarkdown` to parse YAML frontmatter into the existing `recordFromFields` path.
- [ ] Extend evidence table parsing under `proper_noun_evidence_path`, one record per data row, using documented header normalization.
- [ ] Document supported frontmatter keys and table columns in `proper-noun-source.md`.
- [ ] Match proper-noun candidates per sentence, not across full paragraph text.
- [ ] Add surface normalization for trailing sentence punctuation and possessive `'s`, preserving credential punctuation such as `Esq.`.
- [ ] Add exact conventional-title exemption logic in `render-ready-core.ts`.
- [ ] Document the taxonomy-particle decision in the render-ready contract surface or the nearest existing fixture-backed contract.
- [ ] Add focused fixtures for frontmatter evidence, table roster evidence, punctuation trimming, possessive trimming, sentence-boundary containment, table paragraph exemption, and conventional-title pass/fail behavior.
- [ ] Add one end-to-end fixture under `test-content-quality/test/fixtures/` that combines frontmatter evidence, table evidence, table content, proper-noun punctuation cases, and conventional titles.
- [ ] Wire new fixtures into `test/run-fixtures.ts`.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run the content-quality fixture harness and confirm existing `proper-noun-*`, `render-ready-*`, and `paragraph-violations` expectations still pass.

## Rebuttal Addendum

Claude's independent position is strong on the core architectural fork, and I agree with its most important constraint: table handling should be segmentation, not suppression. The live splitter currently distinguishes fences, list lines, and `pv-skip` markers, while both `paragraph-structure` and proper-noun extraction consume its output. A table-as-`skip` fix would therefore trade the current `paragraph_too_long` false-positive for a proper-noun false-negative in content tables. Claude's "segment once, decide per rule" framing is the right synthesis candidate and is compatible with my proposed `Paragraph.kind` shape.

I disagree with lowering the issue's final scope to "defects 1 + 2 alone" except as a temporary rollout note. The planning brief's acceptance criteria require markdown tables to stop reporting `paragraph_too_long` without manual `pv-skip`, a documented taxonomy-particle policy, and an end-to-end fixture that would have caught the original framework-shaped false-positive flood. The `test-content-quality` skill is a skill-owned deterministic verification gate script that blocks downstream progression until findings are resolved or approved, so leaving known convention false-positives in place preserves the same operator burden the issue is meant to remove (`.claude/skills/test-content-quality/SKILL.md`; `.claude/docs/validation.md`).

On Fork B, Claude is right that the implementation must not invent producer formats. I would sharpen that into a bounded planning decision rather than treat it as a blocker: the existing writer prep and unit contracts already expose the vocabulary the loader should map. `extract-unit-specs.md` emits `inputs.team.people[].display_name`, `aliases`, `credentials`, and `affiliations`, and uses `inputs.business.name` or `inputs.brand.name` for business identity; `write-content` unit contracts require those same business/brand name fields. That is enough to plan the canonical field vocabulary while still requiring implementation to confirm frontmatter and table examples before coding the parser. The loader should document exactly those accepted keys/columns in `proper-noun-source.md`, because the writing principle requires proper nouns to come from declared evidence and that subroutine is the deterministic check for writer deliverables (`.claude/skills/_principles/principles-write.md`; `.claude/skills/test-content-quality/subroutines/validation/proper-noun-source.md`).

On Fork C, I agree with Claude's preference for credential-aware post-match normalization, but I would keep the sentence-boundary part explicit in the plan. The current extractor runs regexes over full paragraph text, and `splitParagraphs` already provides `sentences`; matching inside sentence units is the most direct way to prevent the `Japan. Dr. Osman Ahmed, MD` spillover class. Post-match trimming then handles sentence-final periods and possessives while preserving `Esq.`.

On Fork D, I do not think synthesis needs to escalate to the operator unless Claude's peer rebuttal brings new evidence. The render-ready contract already says visible headings must use display labels and must not derive render-eligible strings from routes or unit ids; the live rule enforces one narrow symptom of that by catching headings that begin with the route's parent slug segment. Conventional/legal titles such as `Privacy Policy`, `Terms of Service`, and `Conditions We Treat` are not route-derived labels merely because they share a normalized first token with their route. The lowest-risk policy is a small exact exempt-set, with pass and fail fixtures, not a user-facing fork (`.claude/skills/write-content/kit/contracts.md`; `.claude/docs/validation.md`).

My synthesis recommendation remains: adopt Claude's segment-once wording for Fork A, keep my explicit `Paragraph.kind` implementation shape if it fits the existing types cleanly, make Fork B a narrow documented evidence contract sourced from writer prep/unit fields, use sentence-bounded plus credential-aware normalization for Fork C, resolve Fork D as exact conventional-title exemptions, and require focused fixtures plus the end-to-end fixture for Fork E.

Second-pass response to Claude's rebuttal: I accept Claude's host-fit narrowing on Fork A. The existing `Paragraph` type has no block kind, and list handling is already represented by single-line paragraph emission rather than a tagged `list` variant. The implementation plan should therefore prefer the smallest compatible shape: an optional `kind?: 'table'` or equivalent table-only marker read by `paragraph-structure`, not a new full block taxonomy. That keeps the shared splitter as the one segmentation surface while avoiding churn for consumers that only read `text`, `sentences`, and `skip`.

I also accept Claude's narrower Fork B correction. The field vocabulary is grounded by writer prep and unit contracts (`display_name`, `aliases`, `credentials`, `affiliations`, `inputs.business.name`, and `inputs.brand.name`), but the two new evidence-file shapes still need to be pinned to real `proper_noun_evidence_path` artifacts before the parser hard-codes them. The synthesis should say both things: use the settled record vocabulary, then require implementation to confirm and fixture the actual `business/info.md` frontmatter key and `team/overview.md` table headers before adding parser support. Claude's evidence-table versus content-table split is also the right guardrail: evidence tables can create allowlist records only under the evidence path, while content tables remain candidate-scanned but not loaded as source records.

On Fork C, there is no remaining disagreement. The merged implementation shape should be per-sentence matching first, because `splitParagraphs` already exposes `sentences`, plus credential-aware surface normalization for sentence-final periods and possessive `'s`. Per-sentence matching fixes the cross-sentence class; normalization fixes the within-sentence classes without regressing `Esq.`.

On Fork D, I still do not think synthesis needs to escalate by default. Claude is right that the host-fit home is the existing `render-ready-prohibitions.json` constants surface, and that the mechanism must be exact-title rather than prefix-based. But the residual policy risk is small enough to decide in synthesis if the allowlist is narrow, documented, and fixture-backed: exact conventional/legal title strings only, with failing fixtures proving non-listed route-particle headings still fail. The content-quality gate is a skill-owned verification gate script, and the render-ready producer contract already forbids deriving visible strings from route or unit ids; exact conventional legal titles are a bounded exception to one detector symptom, not permission to derive headings from slugs (`.claude/docs/concepts.md`; `.claude/skills/write-content/kit/contracts.md`).

Net second-pass position: the merged plan should incorporate Claude's `kind?: 'table'` narrowing, Claude's evidence-shape precondition, and the shared Fork C convergence; it should resolve Fork D as a narrow exact-title constants allowlist unless the operator specifically wants zero exemptions. This is ready for synthesis rather than another debate pass.

## Addendum Log

- Replaced scaffold with Codex's independent planning position from `planning/plan.md`, framework docs, and live gate/splitter/contract surfaces.
- Added Codex rebuttal against Claude's independent planning position, preserving the shared table-segmentation agreement and narrowing the remaining disagreements.
- Added a second-pass response to Claude's rebuttal, accepting host-fit refinements and closing the remaining synthesis recommendation.
