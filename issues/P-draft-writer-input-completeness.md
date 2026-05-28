# Seeded Framework Issue

## User Intent Snapshot

The operator expected that when the `write-content` skill pipeline runs through the full framework lifecycle — `prep/extract-unit-specs` generating specs, `batch/batch-writer` executing units, `prep/init-manifest` tracking completion, and `test-content-quality` gating downstream phases — the framework would catch content that is structurally complete but substantively thin. Instead, category pages with 100-word editorial copy and literal placeholder text passed through every gate as "complete" and shipped to production.

## Observed Symptom

Four e-commerce category pages written by the `write-content` skill contained 100-200 words of editorial content each. The `category-intro` sections were generic copy that could apply to any supplement or skincare store. The `product-card-grid` section in every category was literal placeholder text: "Product grid displays here -- sorted by physician recommendation." The manifest recorded all four units as `status: complete`. The `test-content-quality` gate passed them. No framework surface flagged the gap until a human noticed on the live site two months later.

## Expected Behavior

The framework should surface a signal when writer input fields critical to content depth are empty or null. At minimum, `prep/extract-unit-specs` should log a structured warning when `category_description_points`, `content_research`, or equivalent page-type-specific depth fields are empty. The `test-content-quality` gate should have a content-depth check that flags pages below a page-type-specific word-count floor.

## Violated Framework Intent

The `prep/extract-unit-specs` subroutine documents a CRITICAL contract: "Every `inputs.*` field must be populated from source data. If data is missing: Log which field is missing, Set field to `null` with a note." In practice, the subroutine emitted `category_description_points: []` (empty array, not `null`) and `content_research: null` without logging either gap. The batch-writer consumed these specs without flagging the missing depth material. The manifest marked the units complete based on section-count presence, not content quality.

The `test-content-quality` skill validates against humanizer-contract rules (pass-1 hard-fail and density-capped rules), paragraph-structure rules, render-ready field leaks, and proper-noun source evidence. None of these checks address content depth. A 100-word page with correct grammar, no AI-tells, and proper nouns sourced from business data passes every gate.

## Why This Is Framework-Owned

The framework owns the entire pipeline that produced, validated, and promoted this content:

1. `prep/extract-unit-specs` created specs with empty depth fields without logging the gap — violating its own documented contract.
2. `batch/batch-writer` consumed empty depth fields and produced proportionally thin output — no guard existed.
3. `prep/init-manifest` tracked the units as complete based on structural completion, not depth.
4. `test-content-quality` validated the output against stylistic and sourcing rules that cannot detect thin content.

The consumer project had no framework surface to detect the quality gap. The operator's only recourse was visual inspection of the live site.

## Broken Systemic Contract

The `write-content` pipeline's quality assurance is style-complete but depth-blind. Two framework contracts are broken:

1. **Input completeness logging**: `prep/extract-unit-specs` promises to log missing fields and set them to `null` with a note. It does neither for empty arrays (`[]`), treating them as populated. The distinction between `null` (no data source) and `[]` (source exists but returned nothing) is not enforced.

2. **Content depth gating**: The framework defines page-type-specific section structures, page-type-specific spec templates with depth fields (`category_description_points`, `content_research`, `target_word_count`), and a content-quality gate that fires after writing. But the gate checks only style and sourcing, never depth. A page with one paragraph per section passes every check.

## Scope Of The Framework Problem

This affects any page type where the IA or business data source does not supply depth fields. The gap is widest for e-commerce pages (`product-page`, `category-page`, `buying-guide`, `comparison-page`) because these page types have the most optional depth fields in the spec template. But the pattern applies to any unit where `content_research` is null and page-type-specific fields are empty — the batch-writer produces structurally correct, substantively thin output that passes all gates.

The problem compounds in large batch runs. When 172 units run in 5 parallel batches, proportional effort allocation means low-depth pages get minimal attention. The manifest tracks section-count completion, not content investment.

## Recommended Direction

1. **Enforce the existing logging contract in `prep/extract-unit-specs`**: When page-type-specific depth fields (`category_description_points`, `product_features`, `product_specifications`, `comparison_criteria`, `solution_fit`, `industry_challenges`, etc.) are empty or null, emit a structured warning to the prep log. Do not halt — the writer can produce valid content without them — but make the gap visible to the operator before batch execution begins.

2. **Add a page-type word-count floor to `test-content-quality`**: Define minimum word counts per page type (e.g., category-page: 250 words, service-page: 400 words, product-page: 200 words). Flag pages below the floor as advisory warnings. The operator can override, but the gap is visible.

3. **Distinguish `null` from `[]` in spec validation**: `null` means "no data source available." `[]` means "source was consulted but returned nothing." The prep subroutine should log both, but with different severity: `null` is expected (optional field), `[]` against a required-or-recommended field is a data gap warning.

## Acceptance Criteria

- [ ] `prep/extract-unit-specs` logs a structured warning when recommended depth fields for the page type are empty or null
- [ ] The warning is visible in the prep execution log before batch-writer dispatch
- [ ] `test-content-quality` includes a page-type-specific word-count floor check (advisory, not blocking)
- [ ] Existing fixture coverage for `test-content-quality` continues to pass
- [ ] The empty-vs-null distinction for spec fields is documented in the spec template comments

## Constraints And Exclusions

- The four category page content expansions in the consumer project are app-local remediation and out of scope
- No changes to the `write-content` unit writer subroutines — they produce what the specs describe
- No changes to the manifest schema — the manifest correctly tracks structural completion
- The word-count floor is advisory (warning), not blocking (halt) — thin content may be intentional for some page types
- Placeholder text in writer output (e.g., "Product grid displays here") is a separate writer-level concern and not in scope for this issue

## Sanitized Evidence Summary

During post-launch review of a consumer project, four e-commerce category pages were found to contain 100-200 words of editorial content each, with placeholder text in one section. The pages were written through the full `write-content` pipeline: `prep/extract-unit-specs` generated specs, `batch/batch-writer` wrote content in a 172-unit batch across 5 parallel agents, `prep/init-manifest` tracked all units as complete, and `test-content-quality` passed the output. The unit specs had `category_description_points: []` and `content_research: null`, providing no depth material for the writer. The prep subroutine did not log the gap despite its documented contract to do so. The content-quality gate validated style and sourcing but has no depth check. The operator discovered the quality gap two months later through visual inspection of the live site.

## Framework Context Anchors

### Skills
- `.claude/skills/write-content/SKILL.md`
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`
- `.claude/skills/write-content/subroutines/prep/init-manifest.md`
- `.claude/skills/write-content/subroutines/batch/batch-writer.md`
- `.claude/skills/write-content/subroutines/targeted/apply-change.md`
- `.claude/skills/test-content-quality/SKILL.md`

### Documentation
- `.claude/docs/framework-overview.md`
- `.claude/docs/architecture.md`
- `.claude/docs/reference-index.md`
- `.claude/docs/validation.md`

### Workflow
- `.claude/workflow/skill-shape-contract.md`

### Principles
- `.claude/skills/_principles/principles-write.md`

### Root Artifacts
(none consulted)

## Doc/Code Tensions

1. **`prep/extract-unit-specs` logging contract vs live behavior**: The subroutine documents "If data is missing: Log which field is missing, Set field to `null` with a note." The live unit specs show `category_description_points: []` (empty array, not `null`) and no log entry for the missing data. The contract is documented but not enforced — no validation step confirms that the logging actually happened, and the empty-vs-null distinction is unaddressed.

2. **`test-content-quality` scope vs framework-overview description**: The reference-index describes `test-content-quality` as running "the deterministic content-quality gate after write-content finishes" and "blocks downstream phases until violations are resolved." The framework-overview positions it as the quality assurance step for writing output. Neither surface documents the scope limitation: the gate validates style, structure, and sourcing but not content depth or completeness. The operator's mental model — "if it passes the content-quality gate, the content is good" — is not supported by the gate's actual check surface.
