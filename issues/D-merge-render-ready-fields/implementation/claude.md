# Position

The synthesized planning decision in `issues/I-draft-render-ready-fields/planning/plan.md` ships nine concrete deliverables across three skill boundaries: contract surfaces in `write-content`, a prep-time halt in `subroutines/prep/extract-unit-specs.md`, and a new rule pack in `test-content-quality`. The execution risk is not in any single change; it is in the integration shape of the validator extension against the existing `content-quality-core.ts` + `humanizer-validator/` infrastructure. The existing validator (`.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/validator-core.ts`) is pattern-and-paragraph oriented: rules are YAML files with `rule_id`, `family`, `severity`, `binds_to_pass`, `threshold`, `patterns` (`.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/rule-loader.ts`). Neither render-ready check fits that mold - `authoring-label-leak` scans a render-eligible *field class* (H1/H2/anchor text), not paragraph prose, and `taxonomy-particle-leak` requires *page-parameterized* matching (each page's own frontmatter `route` drives the parent-slug segment under test). Forcing them through the rule-loader infrastructure would be the wrong shape; cleanly extending `content-quality-core.ts` with a sibling `render-ready-core.ts` is the right shape.

The other significant execution decision is how the unit-subroutine instructions tighten. The current heading templates use bracketed slot syntax like `## What Is [Service]?` and `## Our [Service] Process` (`.claude/skills/write-content/subroutines/units/service-page.md` Step 5, Step 6). The leak occurred not because the slot syntax is wrong but because the binding from `[Service]` to the canonical source field was unwritten: the writer LLM filled `[Service]` with `Services Drain Cleaning` derived from `route`, when it should have been `Drain Cleaning` from `inputs.primary_service`. The fix is a wording tightening at each template - "interpolate verbatim from `inputs.primary_service`; do not derive from `route` or `unit_id`; do not transform" - not a syntax migration to curly-brace substitution. Honors the existing template convention; closes the silence.

The prep-time halt belongs as a peer to the existing Step 2.6b `CANONICAL_SOURCE_VIOLATION` and Step 2.6c canonical-framing emission, placed as a new Step 2.6d so it sits where the prep boundary's source-authority refusals already live (`.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`). The halt code follows the existing naming pattern: `RENDER_READY_SOURCE_VIOLATION` mirrors `CANONICAL_SOURCE_VIOLATION` semantically (a producer-side refusal when an upstream source cannot supply render-ready data).

# Recommended Direction

Execute in twelve ordered steps. Each step has a single concrete file scope.

**Step 1 - Authoring-label prohibition constants (data-owned).**
Create `.claude/skills/_shared/constants/render-ready-prohibitions.json` mirroring the shape of `.claude/skills/_shared/constants/writer-content-attributes.json` and `.claude/skills/_shared/constants/metadata-boundary.json`:

```json
{
  "$schema": "render-ready-prohibitions-v1",
  "authoring_label_prefixes": [
    "Local anchor:",
    "Internal anchor:",
    "Anchor:",
    "TODO:",
    "Note to editor:"
  ]
}
```

This is the single source of truth for the `authoring-label-leak` check. Both the contract documentation in `kit/contracts.md` and the validator in `render-ready-core.ts` consume it. The collapse clause from the planning brief - "if only one consumes it, collapse it back into the validator and skip the constants file" - is honored by writing the contract to reference the file by path, so both surfaces co-own it from day one (`.claude/skills/write-content/kit/contracts.md`).

**Step 2 - Contract section in `kit/contracts.md`.**
Add `## Render-Ready Field Contract` as a top-level section adjacent to `## Unit Artifact Contract` (`.claude/skills/write-content/kit/contracts.md`). Section content:

- Defines the render-eligible field class: H1 hero, H2 section headings, `[text](href)` anchor text inside body content, CTA labels, and any field whose value is interpolated verbatim into a downstream Section F-class component prop.
- Authoring-label prohibition with explicit reference to `.claude/skills/_shared/constants/render-ready-prohibitions.json` as the data source. Names the seed tokens inline so a reader does not have to open the JSON to understand the rule.
- Slug-derivation prohibition: writers must use the explicit display field (`inputs.primary_service`, `inputs.primary_location`, `solution_name`, `industry_name`, `product_name`, `category_name`, etc.) verbatim. Deriving from `route` or `unit_id` is forbidden. Title-casing a slug is forbidden as a derivation strategy for any render-eligible string.
- Cross-references the prep-time halt at `prep/extract-unit-specs.md` Step 2.6d so a reader understands the producer chain.

Also annotate the existing `## Parallel Unit Contract -> #### For unit_type: ...` subsections (`.claude/skills/write-content/kit/contracts.md` Local, National, Ecommerce blocks) to call out `inputs.primary_service`, `inputs.primary_location`, `solution_name`, `industry_name`, `customer_name`, `customer_industry`, `resource_topic`, `product_name`, `product_category`, `category_name`, `guide_topic`, `comparison_category` as render-ready display labels.

**Step 3 - Pointer paragraph in `SKILL.md`.**
Add one short paragraph in `.claude/skills/write-content/SKILL.md` `## Output -> ## Page Format`, immediately below the existing `<!-- METADATA -->` Parser-contract blockquote at line 438. The new paragraph mirrors the two-surface idiom: short prose + cite to the durable contract.

```markdown
> **Render-ready contract:** Visible-copy field values (H1, H2, anchor text, CTA labels) MUST be production-ready strings with no authoring labels and no derived taxonomy particles. See the render-ready field contract in [`kit/contracts.md`](kit/contracts.md#render-ready-field-contract).
```

**Step 4 - Prep Step 3 wording tightening.**
Edit `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` Step 3 (`### Step 3: Generate Unit Specs`). The current template comments on the local spec read:

```yaml
primary_service: "[value]"     # null for non-service pages
primary_location: "[value]"
```

Change to:

```yaml
# Render-ready display labels - source from IA editorial display label, NOT the route slug or unit identifier.
# Writers interpolate these verbatim into H1/H2/anchor labels. No title-casing a slug, no derivation from route or unit_id.
primary_service: "[render-ready display label]"   # null for non-service pages
primary_location: "[render-ready display label]"
```

Apply the same tightening to the National spec template (`solution_name`, `industry_name`, `customer_name`, `customer_industry`, `resource_topic`) and the Ecommerce spec template (`product_name`, `product_category`, `category_name`, `guide_topic`, `comparison_category`). This is a documentation edit at the existing population site - no new prep step, no new field.

**Step 5 - Prep Step 2.6d halt rule.**
Add a new step `### Step 2.6d: Require Render-Ready Display Labels` to `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`, placed as a peer to Step 2.6b and Step 2.6c. Content:

- Scope: any unit whose `unit_type` causes the writer to emit a render-eligible heading or label naming a primary entity. Inventory the unit types from the planning brief: `service-page`, `location-page`, `solution-page`, `industry-page`, `product-page`, `category-page`, `core-pricing`, `buying-guide`, `comparison-page`, `case-study-page`.
- Refusal: before writing the unit spec, verify that the IA source for the primary-entity display field supplies a render-ready editorial display label (not a slug, not a route segment, not a unit identifier). HALT with `RENDER_READY_SOURCE_VIOLATION` when the IA source is slug-only or missing.
- Failure message: the offending unit_id, the missing display field name, the IA source path/section that should supply it, and the path `.claude/skills/arch-create-ia/SKILL.md` so the operator knows where the IA-side contract correction belongs.
- Explicit non-fallback wording: prep does not normalize, does not title-case, does not strip route particles. The halt is the contract; the upstream IA is the place to fix any gap.

Modeled exactly on the existing Step 2.6b `CANONICAL_SOURCE_VIOLATION` refusal pattern shape and tone (`.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`).

**Step 6 - Unit subroutine inspect-then-edit pass.**
Walk the inventory: `units/service-page.md`, `units/location-page.md`, `units/solution-page.md`, `units/industry-page.md`, `units/product-page.md`, `units/category-page.md`, `units/core-pricing.md`, `units/buying-guide.md`, `units/comparison-page.md`, `units/case-study-page.md`. For each, identify Steps that emit render-eligible entity-named surfaces (typically Step 4 Hero Section + Step 5 Intro Section + Step 6 Process or equivalent + Step 9 Internal Links anchor labels). At each such step, add one tightening line directly under the template block:

```markdown
**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.
```

Apply the rule wording at every render-eligible-heading-emitting Step, not just Step 4. Subroutines that do not emit render-eligible entity-named surfaces (`units/core-homepage.md`, `units/core-about.md`, `units/core-contact.md`, `units/legal-page.md`, `units/commerce-functional.md`, `units/resource-page.md`) are *inspected* in this pass and recorded in the implementation addendum as not requiring edits - the inspect-then-edit posture from the planning brief.

**Step 7 - Validator core (`render-ready-core.ts`).**
Create `.claude/skills/test-content-quality/scripts/render-ready-core.ts` as a peer to the existing `content-quality-core.ts` (`.claude/skills/test-content-quality/scripts/content-quality-core.ts`). The new module exports one function:

```ts
export function validateRenderReadyFields(file: string, contentRoot: string): Violation[]
```

Implementation:

1. Read the markdown file.
2. Parse the YAML frontmatter to extract the `route` field. If frontmatter is absent or `route` is missing, return `[]` (the existing humanizer-validator already covers frontmatter shape; do not duplicate).
3. Compute `parent_slug_segment` = first non-empty path component of `route` (e.g., `/services/drain-cleaning/` -> `services`).
4. Compute `parent_slug_title_cased` = title-case of the segment (e.g., `services` -> `Services`).
5. Compute the body region: bytes from after the frontmatter close (`---` on a line by itself) to the first occurrence of `<!-- METADATA -->`. Reuse the same delimiter constant from `.claude/skills/_shared/constants/metadata-boundary.json` to stay symmetric with `humanizer-validator`'s existing body-region resolution (`.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/markdown-body.ts`).
6. Extract render-eligible field instances from the body region:
   - Heading lines: any line starting with `# `, `## `, `### `, `#### `, `##### `, `###### `. Capture the heading text (after stripping leading hashes and one space) and the 1-based line number.
   - Anchor text spans: regex-match `\[([^\]]+)\]\([^)]+\)` across the body region; capture the bracketed text and its 1-based line number.
7. Run check 1 (`authoring-label-leak`): for each captured field value, test whether its leading non-whitespace characters begin with any prefix in `_shared/constants/render-ready-prohibitions.json` `authoring_label_prefixes`. Match -> emit a `Violation` with `rule: 'authoring-label-leak'`, `line` from capture, `paragraph_excerpt` = the offending field value, `evidence` = the matched prefix.
8. Run check 2 (`taxonomy-particle-leak`): for each captured heading field value (anchor-text spans are not scanned for this check; the seed leak class is heading-scoped), tokenize the heading on whitespace, take the leading token, and compare case-sensitively to `parent_slug_title_cased`. Match AND the heading has at least one trailing token (so a heading that is *only* the title-cased segment is not flagged - that case is governed by the prep-side display-label contract, not by this check) -> emit a `Violation` with `rule: 'taxonomy-particle-leak'`, `line` from capture, `paragraph_excerpt` = the offending heading, `evidence` = the matched parent slug segment.
9. Return the violations array. Order: file order (line ascending).

The `Violation` shape is imported from `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/types.ts` so the existing report renderer in `content-quality-core.ts` `renderMarkdownReport()` consumes them without changes.

**Step 8 - Wire `render-ready-core.ts` into `content-quality-core.ts`.**
Edit `.claude/skills/test-content-quality/scripts/content-quality-core.ts` `runContentQuality()`. The current per-file step is:

```ts
const fileReports = markdownFiles.map((file) => validateMarkdownFile(file));
```

Change to:

```ts
const fileReports = markdownFiles.map((file) => {
  const baseReport = validateMarkdownFile(file);
  const renderReadyViolations = validateRenderReadyFields(file, contentRoot);
  return { ...baseReport, violations: [...baseReport.violations, ...renderReadyViolations] };
});
```

This single-line integration preserves the existing `ValidationReport` shape, the existing report renderer (`renderMarkdownReport()`), the existing per-rule grouping (`countByRule()`), and the existing pass/fail derivation (`violations.length === 0 ? 'pass' : 'fail'`). Skip-marker handling, frontmatter handling, and report-location derivation are untouched. Add the import at the top of `content-quality-core.ts`.

**Step 9 - Fixtures + `run-fixtures.ts` wiring.**
Create five fixture folders under `.claude/skills/test-content-quality/test/fixtures/`, following the existing folder shape (`<fixture-name>/content/<page>.md`):

- `render-ready-clean/` - a service page with route `/services/drain-cleaning/`, H2 heading `## Drain Cleaning`, clean anchor text, no authoring labels.
- `render-ready-authoring-label-leak/` - a service page with an H2 reading `## Local anchor: Schedule Service`.
- `render-ready-taxonomy-particle-leak/` - a service page with route `/services/drain-cleaning/` and H2 reading `## Services Drain Cleaning`.
- `render-ready-h1-equals-primary-service/` - a service page with route `/services/drain-cleaning/` and H1 `# Drain Cleaning` (single-token leading word that is *not* the parent slug - confirms the check does not over-fire on clean H1s).
- `render-ready-ambiguous-positive/` - the lock-narrow-scope fixture. A page with route `/services/services-toolkit/` where the legitimate H1 is `## Services Toolkit Overview`. The leading token `Services` matches the parent slug literally, but this is the intentional behavior - the check fires here. The fixture documents the trade-off in a leading comment: catching the seed bug class is worth the rare false positive, which is resolvable by the writer choosing a non-particle-leading H1 or by the IA editorial display label being explicit. **Decision lever for synthesis:** if this trade-off is unacceptable, the alternative is to scope the check to `H2` only (since the seed bug was `H1`/`H2` headings and the false-positive surface is mostly H1 hero copy). Both options are deterministic; the second narrows the safety net.

In `.claude/skills/test-content-quality/test/run-fixtures.ts`, add new `expectRun` cases:

```ts
expectRun('render-ready-clean', 'pass', []),
expectRun('render-ready-authoring-label-leak', 'fail', ['authoring-label-leak']),
expectRun('render-ready-taxonomy-particle-leak', 'fail', ['taxonomy-particle-leak']),
expectRun('render-ready-h1-equals-primary-service', 'pass', []),
expectRun('render-ready-ambiguous-positive', 'fail', ['taxonomy-particle-leak']),
```

The fixture runner already handles each test name as a folder reference (`.claude/skills/test-content-quality/test/run-fixtures.ts` line 17-28); no runner-architecture change.

**Step 10 - Reference-index updates.**
Edit `.claude/docs/reference-index.md`:

- Update the `.claude/skills/test-content-quality/` row Purpose (line 77) to append: "Also validates render-eligible field values for authoring-label and taxonomy-particle leaks (`render-ready-fields` rule pack)."
- Add a new row for `.claude/skills/_shared/constants/render-ready-prohibitions.json` under the constants section of the index, with Purpose: "Authoring-label prefix prohibitions consumed by `write-content` `kit/contracts.md` §Render-Ready Field Contract and by `test-content-quality` `render-ready-core.ts`."

Do not add rows for individual fixture folders; the existing `test-content-quality/` row covers the fixture tree by implication.

**Step 11 - Local-business blueprint walk + verification.**
Run a representative `local-business-website` blueprint walk against a real or fixture-grade IA. Confirm `prep/extract-unit-specs.md` Step 2.6d does not HALT (i.e., every page kind's primary-entity field is sourced from an IA editorial display label, not a slug). If any page kind today sources display copy from a slug, HALT this issue and surface as an `arch-create-ia` contract correction per the planning brief's no-fallback posture.

**Step 12 - Verification commands.**
Run `bun .claude/skills/test-content-quality/test/run-fixtures.ts` (direct fixture validation), `bun run test:content-quality` (per `package.json` line 23 - covers the test-content-quality scripts locally), `bun run hooks:typecheck` (covers `render-ready-core.ts` and the `content-quality-core.ts` splice), and `bun run framework:verify` (per `package.json` line 36 - covers the transitive inclusion). All four must exit 0.

# Risks

- **Validator integration brittleness.** `content-quality-core.ts` `runContentQuality()` is a stable surface; the one-line splice that concatenates render-ready violations into the existing `ValidationReport` must preserve sort order, skip-marker boundaries, and per-rule grouping shape. Mitigation: the integration uses spread syntax to keep the original report intact, and the fixture suite includes the existing `clean-deliverable` and `humanizer-violations` cases unchanged. Any regression in those tests is a clear signal the splice is wrong.
- **Body-region resolution duplication.** `render-ready-core.ts` and `humanizer-validator/markdown-body.ts` both need to resolve the body region between frontmatter and `<!-- METADATA -->`. Calling the existing `markdownBody` helper directly avoids duplication, but creates a cross-skill import from `test-content-quality/scripts/` into `_shared/libraries/humanizer-validator/scripts/lib/`. Mitigation: confirm the helper's exported signature accepts a file path (or refactor minimally to expose one); if exposing it requires invasive change to the humanizer-validator surface, ship a small private helper inside `render-ready-core.ts` that reuses the `metadata-boundary.json` constant rather than the validator's internal parser.
- **Title-casing semantics.** "Title-case of `services`" is unambiguous, but `services-toolkit` -> `Services Toolkit` involves both hyphen-split and per-word capitalization, and `it` or `usa` or `cnc-machining` may break naive title-casing. The taxonomy-particle check only compares the *first* token, so multi-word slug normalization does not matter for the matcher. Mitigation: the check tokenizes the heading on whitespace and the slug on hyphen, takes the leading word from each, title-cases each, and compares. Single-word comparison only.
- **Frontmatter-less fixtures or pages.** Some markdown files (test fixtures, drafts) may lack frontmatter. `render-ready-core.ts` Step 2 returns `[]` in that case, which means the taxonomy-particle check silently does not fire on those files. This is intentional - the producer-side rule applies to fully-prepped page deliverables, not to raw drafts. Mitigation: document this in the rule pack's header comment so future maintainers understand the silence is by design.
- **Existing test-content-quality fixtures regression.** If any existing `test-content-quality/test/fixtures/<existing>/content/*.md` page has a heading whose leading word happens to be a title-cased route parent segment, the new check will newly fail that fixture. Mitigation: before wiring `render-ready-core.ts` into `content-quality-core.ts`, sweep every existing fixture against the new check and adjust fixture content if a false alarm appears. The existing fixtures are small (`clean-deliverable`, `humanizer-violations`, etc.) and unlikely to trip the check, but the sweep is non-optional.
- **IA-side coverage discovery surprise.** The blueprint walk in Step 11 may surface a page kind today sourcing display copy from a slug. The planning brief says this is escalated as an `arch-create-ia` contract correction. Implementation must hold the line and *not* engineer a prep-side normalization to keep the issue moving. Mitigation: record any discovered gap explicitly in the implementation plan's `## Doc/Code Tensions` and surface as a blocker until the upstream IA fix lands.
- **Unit-subroutine wording inconsistency.** Adding the render-ready interpolation rule line to 10+ unit subroutines risks copy-paste drift if the wording is rewritten ad-hoc per file. Mitigation: lock the exact rule wording in the implementation checklist (one canonical sentence) and apply it verbatim across every Step that emits a render-eligible heading.
- **Ambiguous-positive fixture decision.** The recommended fixture set treats `render-ready-ambiguous-positive` as an intentional fail-on-match case (the check fires when the H1 leading word equals the parent slug title-cased, regardless of whether the match is legitimate). The alternative posture would be to scope the check to H2 only and make the H1 lane permissive. The recommendation favors the stricter posture because the seed bug landed in an H1; loosening the check there reopens the leak class. Synthesis can flip this if false-positive blast radius is unacceptable. Mitigation: explicit decision lever called out in Step 9 so the synthesis pass and the operator can choose.

# Simpler Alternative

If the integration shape proves problematic during implementation - for example, if the spread-merge into `ValidationReport` breaks skip-marker assumptions or the `Violation` type is more constrained than it appears - the lower-blast-radius alternative is:

- Keep Steps 1-6 (constants JSON, contract section, SKILL.md pointer, prep Step 3 wording, prep Step 2.6d halt, unit subroutine instructions) exactly as recommended. These are pure documentation/contract changes and close the producer-side source of the bug regardless of validator shape.
- Replace Steps 7-9 with a standalone bun script at `.claude/skills/test-content-quality/scripts/render-ready-fields.ts` that the `test-content-quality` SKILL.md `## Process` invokes after `run-test-content-quality.ts` (so it still runs under `bun run test:content-quality` and `framework:verify`), emits its own JSON report alongside the existing one, and exits non-zero on any violation.
- Fixtures remain under `test/fixtures/render-ready-*` but the runner picks them up through a sibling `test/run-render-ready-fixtures.ts` script.

This trades reporting cohesion (two reports per run instead of one merged report) for module isolation (the new validator does not touch `content-quality-core.ts` at all). Acceptable only if the integration surface in Step 8 proves more invasive than estimated.

The recommended direction is preferred because it produces one merged report per page, one unified pass/fail status, and reuses the existing report renderer - which matches how the gate is consumed downstream and matches the host-codebase pattern of reusing the existing primitive rather than running parallel paths.

# Checklist

Implementation steps to land in order. Each step has a single concrete file scope and a clear verification.

- [ ] **Step 1:** Create `.claude/skills/_shared/constants/render-ready-prohibitions.json` with the seed authoring-label prefix list. Verification: file exists, JSON is valid, `$schema` is `render-ready-prohibitions-v1`.
- [ ] **Step 2:** Add `## Render-Ready Field Contract` section to `.claude/skills/write-content/kit/contracts.md` adjacent to `## Unit Artifact Contract`. Annotate `inputs.primary_service`, `inputs.primary_location`, and unit-type analogues across `#### For unit_type: ...` Local, National, Ecommerce blocks as render-ready display labels. Verification: the new section references `_shared/constants/render-ready-prohibitions.json` by path; the annotations name every primary-entity display field listed in the planning brief.
- [ ] **Step 3:** Add the render-ready pointer paragraph to `.claude/skills/write-content/SKILL.md` `## Output -> ## Page Format`, immediately below the existing `<!-- METADATA -->` Parser-contract blockquote. Verification: the new paragraph cites `kit/contracts.md#render-ready-field-contract` and mirrors the existing two-surface idiom in tone and length.
- [ ] **Step 4:** Tighten Step 3 wording in `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` for the Local, National, and Ecommerce spec templates. Verification: every primary-entity display field comment names the render-ready display label invariant and explicitly forbids derivation from route or unit_id.
- [ ] **Step 5:** Add Step 2.6d `Require Render-Ready Display Labels` to `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` as a peer to Step 2.6b and Step 2.6c, with halt code `RENDER_READY_SOURCE_VIOLATION` modeled on the existing `CANONICAL_SOURCE_VIOLATION` pattern. Verification: the step names the affected unit_types, references `.claude/skills/arch-create-ia/SKILL.md` for the upstream contract location, and explicitly rejects normalization/title-casing/stripping.
- [ ] **Step 6:** Walk the unit-subroutine inventory. For each subroutine that emits render-eligible entity-named headings or labels, add the canonical render-ready interpolation rule wording under the relevant Step(s):
  - [ ] `units/service-page.md` - Steps 4, 5, 6, 7, 9 (Hero, Service Intro, Process, Benefits, Internal Links).
  - [ ] `units/location-page.md` - Steps 4, 5, 6, 7, 8 (Hero, Location Intro, Services Available, Local Trust, Internal Links).
  - [ ] `units/solution-page.md` - Steps emitting solution-named headings or anchor labels.
  - [ ] `units/industry-page.md` - Steps emitting industry-named headings or anchor labels.
  - [ ] `units/product-page.md` - Steps emitting product-named headings or anchor labels.
  - [ ] `units/category-page.md` - Steps emitting category-named headings or anchor labels.
  - [ ] `units/core-pricing.md` - Steps emitting tier-named headings or anchor labels naming a primary entity.
  - [ ] `units/buying-guide.md` - Steps emitting guide-topic-named or product-named headings.
  - [ ] `units/comparison-page.md` - Steps emitting comparison-category-named or product-named headings.
  - [ ] `units/case-study-page.md` - Steps emitting customer-named or industry-named headings.
  - [ ] Record in the implementation addendum which subroutines were inspected but not edited (`units/core-homepage.md`, `units/core-about.md`, `units/core-contact.md`, `units/legal-page.md`, `units/commerce-functional.md`, `units/resource-page.md` - confirm against actual templates).
- [ ] **Step 7:** Create `.claude/skills/test-content-quality/scripts/render-ready-core.ts` with the `validateRenderReadyFields()` function. Verification: imports `Violation` from the existing humanizer-validator types; reads `_shared/constants/render-ready-prohibitions.json`; reads `_shared/constants/metadata-boundary.json` for the body-region delimiter; both checks return violations in the existing shape.
- [ ] **Step 8:** Edit `.claude/skills/test-content-quality/scripts/content-quality-core.ts` `runContentQuality()` to splice render-ready violations into each per-file `ValidationReport`. Verification: existing fixture cases (`clean-deliverable`, `humanizer-violations`, `paragraph-violations`, `mixed-with-safe-skip`, `orphan-skip-marker`, `empty-skip-reason`, `uncalibrated-blocking-rule`, `invalid-handoff-exit`, `report-location`) continue to pass without modification.
- [ ] **Step 9:** Create five fixture folders under `.claude/skills/test-content-quality/test/fixtures/` and wire five new `expectRun` cases into `test/run-fixtures.ts`. Verification: `bun .claude/skills/test-content-quality/test/run-fixtures.ts` exits 0 with all new cases reporting PASS in their expected status (pass/fail) with the expected rule list.
- [ ] **Step 10:** Update `.claude/docs/reference-index.md`: amend `test-content-quality/` row Purpose; add row for `_shared/constants/render-ready-prohibitions.json`. Verification: no broken cross-references in the index.
- [ ] **Step 11:** Run the representative `local-business-website` blueprint walk. Verification: `prep/extract-unit-specs.md` Step 2.6d does not HALT; every page kind's primary-entity field is sourced from an IA editorial display label. If a HALT surfaces, escalate as an `arch-create-ia` contract correction and pause this issue.
- [ ] **Step 12:** Run `bun .claude/skills/test-content-quality/test/run-fixtures.ts`, `bun run test:content-quality`, `bun run hooks:typecheck`, and `bun run framework:verify`. Verification: all four commands exit 0.
- [ ] **Regression preservation:** confirm the document-level `<!-- METADATA -->` boundary, the existing `CANONICAL_SOURCE_VIOLATION` refusal pattern at `prep/extract-unit-specs.md` Step 2.6b, the existing canonical-section framing emission at Step 2.6c, and the existing humanizer-validator rules all continue to pass against the same fixture set after the new pack lands.

## Rebuttal Addendum

Codex and I converge on every consequence-level decision in the planning brief: producer-owned fix, two-surface contract idiom, derivation ban, halt-only at prep, inspect-then-edit blast radius, additive `test-content-quality` rule pack, constants JSON as data-owned source, and reference-index updates scoped to new framework surfaces. There are no real forks on *what* the issue does. What the rebuttal addresses is *where* Codex's position caught a tension my own missed, and *where* my position carries weight Codex's does not.

**1. Codex caught a real workflow-shape gap: `implementation/plan.md` is still placeholder text.** Codex Position paragraph 1 names this explicitly: "the implementation brief should be synthesized before coding because `implementation/plan.md` is still placeholder text while `planning/plan.md` already contains the real implementation contract." My position assumes the synthesis pass will produce the execution brief but does not call out that the executor would otherwise be handed a stale scaffold. Codex is right. The implementation synthesis must hydrate `implementation/plan.md` from the synthesized planning decision before any execution sequencing runs. I concede this and propose the synthesis pass adopt an explicit hydration step ahead of the 12-step execution sequence: rewrite `## Inherited Intent Snapshot`, `## Implementation Scope`, `## Non-Goals`, `## Deliverables`, `## Risks`, `## Ordered Execution Structure`, `## Regression Checklist`, `## Rollout Notes`, and `## Done Means` from the synthesized planning decision, then carry the file-scoped execution sequence forward as the execution contract. Without this step the implementation-phase brief is still a scaffold and the executor would be reading `planning/plan.md` directly while ignoring an empty `implementation/plan.md`.

**2. Codex caught a planning-brief departure I made silently on the reference-index update scope.** The planning brief (line 45 and line 124) names three reference-index update sites: new constants JSON, new fixture tree, and the `test-content-quality` row Purpose annotation. My position elides the fixture-tree row, citing "the existing `test-content-quality/` row covers the fixture tree by implication." Codex hews to the planning brief and recommends a fixture-tree row. The planning brief is the canonical decision and my departure is silent without justification. I concede and propose the synthesis pass adopt Codex's reading: a new row for the fixture tree under the reference-index's test surfaces section, alongside the constants-file row and the `test-content-quality/` row Purpose annotation. The fixture-tree row stays a single index entry naming the directory, not per-fixture rows.

**3. Codex correctly flagged the fixture directory shape tension; my position resolved it silently in the same direction.** Codex Risk 3 names it: "The plan's fixture path does not match the live `test-content-quality` runner shape. This is not a blocker, but the implementation synthesis should resolve the path before coding." The planning brief proposes `test/render-ready-fields/` as a parallel fixture root; the live runner uses `test/fixtures/<case>/content/<page>.md`. My position resolves this by placing the new fixtures under the existing `test/fixtures/` directory with `render-ready-*` prefixes, but I do not call out that this is a deliberate departure from the planning brief's directory name. Codex's posture of naming-the-tension-explicitly is more honest and gives the synthesis pass a clean lever. I propose the synthesis pass record this departure under `## Doc/Code Tensions` in the implementation brief: planning-brief directory `test/render-ready-fields/` is replaced by `test/fixtures/render-ready-*` to match the live runner shape. Same outcome, transparent reasoning, no parallel fixture convention created (`.claude/workflow/orchestrator.md`).

**4. My position carries weight Codex's does not on validator-architecture justification.** Codex says "Do not modify the shared humanizer validator for this issue; the new rules need route/frontmatter context and heading/link awareness that the paragraph validator intentionally does not own." That is correct but underspecified. My position grounds the same conclusion in concrete architectural evidence: the humanizer-validator is YAML-rule-loaded with rules shaped as `rule_id`/`family`/`severity`/`binds_to_pass`/`threshold`/`patterns`; the `authoring-label-leak` check is field-class scoped (not paragraph prose); the `taxonomy-particle-leak` check is page-parameterized (each page's `route` drives the parent-slug under test). Neither check fits the rule-loader mold without breaking it. The sibling `render-ready-core.ts` module is the right shape because the validator's existing primitive does not cover the need - the Standard Review Sequence's "Adding new code... is permitted only when no existing primitive of any kind... covers the need" rule explicitly authorizes a new sibling module here. This justification belongs in the implementation brief's `## Findings` or `## Risks` section so future maintainers understand why a sibling module exists rather than a rule-loader extension, and so the architectural decision is recoverable from the issue artifact rather than only from reading both consultant files.

**5. My position carries weight Codex's does not on body-region helper reuse and verification command coverage.** On body-region helper reuse: `render-ready-core.ts` needs to resolve the body region between frontmatter and `<!-- METADATA -->`, and so does `humanizer-validator/markdown-body.ts`. My position addresses this with a two-option mitigation - import the existing helper if its signature accepts a file path, or ship a small private helper inside `render-ready-core.ts` that reuses the `metadata-boundary.json` constant. Codex's position references `_shared/constants/metadata-boundary.json` for the delimiter but does not address whether the body-region helper itself is reused or duplicated. The executor needs this settled before writing Step 7. On verification commands: Codex's checklist lists `bun run test:content-quality` and `bun run framework:verify` only. My Step 12 also lists `bun run hooks:typecheck`. The new `render-ready-core.ts` is a TypeScript module; `hooks:typecheck` is the project's typecheck primitive per the worktree `CLAUDE.md` (`bun run hooks:typecheck` - Type-check without emitting). Without that command, type errors in the new module would only surface at runtime under `framework:verify` - later, noisier, and uncorrelated to the offending file. The four-command verification matrix is more defensive on the layered-verification surface (`.claude/docs/validation.md`); the synthesis pass should preserve it.

**6. Two minor execution-detail differences are wash-outs.** First, constants-file design: I propose both contract and validator consume `_shared/constants/render-ready-prohibitions.json` from day one (which guarantees the planning brief's collapse-clause never fires); Codex preserves the collapse-clause as a live decision lever during implementation. In steady state both approaches are identical. My approach is opinionated; Codex's is more cautious. Either is acceptable; I do not push the lever - synthesis can adopt either posture without consequence to the contract or the validator. Second, step granularity: my position has 12 ordered file-scoped steps; Codex's position has 7 ordered steps plus a separate work-lane analysis. My granularity is more directly executable; Codex's is more declarative. I would propose synthesis adopt the 12-step file-scoped shape because an execution brief should be file-scoped (`.claude/workflow/orchestrator.md`), but this is a stylistic call rather than a recommendation fork.

**7. The ambiguous-positive fixture decision lever should be elevated, not buried.** My position carries an explicit H1+H2 vs H2-only alternative for the `taxonomy-particle-leak` scope. Codex's position names the fixture in the checklist but does not carry the H2-only alternative. This is a real decision the synthesis pass needs to settle deterministically before the executor writes the validator, because the validator's heading-line capture in `render-ready-core.ts` Step 6 depends on the scope decision. I propose the synthesis pass make the call explicitly: either H1+H2 (the recommended stricter posture because the seed bug landed in an H1) or H2-only (the lower-false-positive posture). My recommendation remains H1+H2; the executor needs one chosen path, not two.

**Net.** Codex caught one real workflow-shape gap (implementation-brief hydration) and one real planning-brief departure (reference-index fixture-tree row) that my position missed. Both concessions belong in synthesis. My position carries deeper justification on validator architecture, body-region helper reuse, verification command coverage, and the ambiguous-positive decision lever - all of which belong in the synthesized execution brief. There is no recommendation reversal; both positions converge on the same producer-owned plus extend-test-content-quality execution plan. The synthesis pass should merge by adopting the 12-step file-scoped execution structure with the two hydration/reference-index concessions integrated and the four execution-detail decision points settled.

## Addendum Log

- (initial) Placeholder file created during real issue creation.
- (implementation rebuttal addendum) Claude wrote rebuttal addendum responding to Codex's initial implementation position. Conceded two points: (1) implementation-brief hydration must precede execution sequencing - Codex caught that `implementation/plan.md` is still placeholder text; (2) reference-index fixture-tree row honors the planning brief (line 45, line 124) that my position silently elided. Held weight-carrying positions on validator-architecture justification, body-region helper reuse, `hooks:typecheck` inclusion in the verification matrix, and ambiguous-positive decision lever elevation. Net: no recommendation reversal; both positions converge on the same producer-owned plus extend-test-content-quality execution plan; synthesis pass should merge by adopting the 12-step file-scoped structure with the two concessions integrated and the four execution-detail decision points settled.
- (initial independent implementation position) Claude wrote first independent implementation position grounded in the synthesized `planning/plan.md` decision plus live host-codebase surfaces: `.claude/skills/write-content/SKILL.md` (`## Output -> ## Page Format` line 438 - target site for the pointer paragraph), `.claude/skills/write-content/kit/contracts.md` (target site for the new `## Render-Ready Field Contract` section), `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (Step 2.6b `CANONICAL_SOURCE_VIOLATION` model and Step 3 wording site), `.claude/skills/write-content/subroutines/units/service-page.md` (representative entity-named heading template), `.claude/skills/write-content/subroutines/units/location-page.md` (representative location-named heading template), `.claude/skills/test-content-quality/SKILL.md` (gate identity), `.claude/skills/test-content-quality/scripts/content-quality-core.ts` (integration site for the render-ready violation splice), `.claude/skills/test-content-quality/scripts/run-test-content-quality.ts` (existing top-level entrypoint - not modified), `.claude/skills/test-content-quality/test/run-fixtures.ts` (existing fixture runner - extended with five new `expectRun` cases), existing fixture folder shape under `.claude/skills/test-content-quality/test/fixtures/`, `.claude/skills/_shared/constants/writer-content-attributes.json` and `.claude/skills/_shared/constants/metadata-boundary.json` (existing shape precedent for `render-ready-prohibitions.json`), `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/validator-core.ts` (existing `ValidationReport` and `Violation` shape), `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/rule-loader.ts` (confirmed mismatch with render-ready check shape - justifying sibling module rather than rule-loader extension), `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/markdown-body.ts` (body-region helper for potential reuse), and `.claude/docs/reference-index.md` (target row format).
