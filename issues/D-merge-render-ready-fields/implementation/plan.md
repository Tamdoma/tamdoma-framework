# Implementation Plan - render-ready-fields

## Inherited Intent Snapshot

- Requested change: Make `write-content` emit visible-copy field values (H1 hero, H2 section headings, anchor text, CTA labels) that are already safe to render, with no authoring labels and no IA taxonomy slug particles leaking into rendered strings. Producer-side contract change plus a deterministic verification lane.
- Execution outcome sought: After this issue lands, every render-eligible field value emitted by `write-content` follows a published render-ready contract; `test-content-quality` deterministically catches the two observed leak classes; the producer chain refuses to fabricate display labels when the IA source is slug-only.
- Why this implementation matters now: A `local-business-website` blueprint walk shipped H2 `## Local anchor: Schedule Service` and H1 `# Services Drain Cleaning` into production-visible Astro components. The producer contract has no rule classifying those strings as render-ready, so the failure rendered downstream. Adjacent structural contracts have been tightened recently; the field-value contract is the remaining gap.
- Constraints and exclusions: No renderer cleanup, no consumer-app data sweep, no broad content-schema hardening, no fallback behavior at prep, no normalization or title-casing at prep, no new top-level package script, no new `inputs.primary_*_label` fields, no new prep step beyond a peer to the existing Step 2.6b refusal, no general English noun-phrase heuristic.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Concretely: extend the existing `test-content-quality` gate rather than spinning up a parallel verifier; use the existing `_shared/constants/` data-owned pattern; follow the existing two-surface contract idiom; reuse the humanizer-validator's exported body-region helper rather than duplicating the metadata-boundary parse.
- Execution trigger: Implementation synthesis approved by the operator. Execution begins with Step 1 in the ordered execution structure below.

## Implementation Scope

- `.claude/skills/write-content/SKILL.md` `## Output -> ## Page Format` - add one short render-ready pointer paragraph following the existing two-surface idiom.
- `.claude/skills/write-content/kit/contracts.md` - add `## Render-Ready Field Contract` as a top-level section; annotate `inputs.primary_service`, `inputs.primary_location`, and unit-type analogues in `## Parallel Unit Contract` as render-ready display labels.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` - tighten Step 3 wording at the spec-population site; add Step 2.6d `RENDER_READY_SOURCE_VIOLATION` halt as peer to the existing Step 2.6b `CANONICAL_SOURCE_VIOLATION` refusal pattern.
- `.claude/skills/write-content/subroutines/units/*.md` - inspect-then-edit pass. For each subroutine that emits a render-eligible entity-named heading or anchor label, add one canonical render-ready interpolation rule line at each render-eligible-emission Step. Record inspected-but-unchanged subroutines in this brief's `## Review Addendum`.
- `.claude/skills/_shared/constants/render-ready-prohibitions.json` - new data-owned authoring-label prefix list. Consumed from day one by both the contract section in `kit/contracts.md` (cited by path) and the validator in `render-ready-core.ts` (read at runtime via `readFileSync` + `JSON.parse`). The planning-brief collapse-clause never fires because both surfaces co-own it.
- `.claude/skills/test-content-quality/scripts/render-ready-core.ts` - new sibling module to `content-quality-core.ts`. Exports `validateRenderReadyFields(filePath, contentRoot)`. Reuses `extractMarkdownBody()` from `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/markdown-body.ts` to resolve the frontmatter-to-`<!-- METADATA -->` body region.
- `.claude/skills/test-content-quality/scripts/content-quality-core.ts` - splice render-ready violations into each per-file `ValidationReport` with a contract-preserving merge: recompute `status`, append `checked_rules` with the new rule ids, sort combined violations by `line` then `rule`.
- `.claude/skills/test-content-quality/test/fixtures/render-ready-*` - five fixture folders following the existing `<case>/content/<page>.md` convention.
- `.claude/skills/test-content-quality/test/run-fixtures.ts` - add five new `expectRun` cases.
- `.claude/docs/reference-index.md` - amend the `test-content-quality/` row Purpose; add one row for the new constants JSON; add one row for the render-ready fixture surface.

## Non-Goals

- Renderer-side stripping helpers, tolerant schemas, or any work in `dev-build-astro`.
- Consumer Astro content data sweep or repair.
- Content-collection Zod shape changes intended to catch producer-side string mistakes.
- A new top-level `write-content` package script, a parallel verification entrypoint, or a new fixture runner.
- A new `inputs.primary_*_label` field; a new prep step beyond the Step 2.6d halt; any prep-side normalization, title-casing, or particle-stripping.
- A general English noun-phrase heuristic in the validator. The taxonomy-particle check is narrowly parameterized by each page's own frontmatter `route`.
- Migrating the unit-subroutine template syntax (bracketed slots like `[Service]`, `[Location]` are preserved; only the binding rule is tightened).
- Extending the validator's executable scope to CTA labels or downstream component props beyond what is parseable from the markdown body. The producer contract binds those classes; the deterministic check covers headings and markdown anchor text.

## Deliverables

1. Render-ready contract published at two surfaces (durable in `kit/contracts.md`, discoverable from `SKILL.md`).
2. Annotated render-ready display labels at both the contract site (`kit/contracts.md` `## Parallel Unit Contract`) and the spec population site (`prep/extract-unit-specs.md` Step 3).
3. Producer-side halt `RENDER_READY_SOURCE_VIOLATION` at `prep/extract-unit-specs.md` Step 2.6d.
4. Tightened unit-subroutine templates at every render-eligible-emission Step in subroutines that emit primary-entity-named headings or labels; inspected-but-unchanged subroutines recorded in `## Review Addendum`.
5. Authoring-label prohibition data file at `_shared/constants/render-ready-prohibitions.json`.
6. `validateRenderReadyFields()` validator at `test-content-quality/scripts/render-ready-core.ts`.
7. `runContentQuality()` splice that produces one merged `ValidationReport` per file with correct `status`, `checked_rules`, and sorted `violations`.
8. Five fixture folders under `test-content-quality/test/fixtures/` and five new `expectRun` cases.
9. Reference-index updates for the three new framework surfaces.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

- **Report-contract merge correctness.** The render-ready splice into `runContentQuality()` must preserve the full `ValidationReport` shape - `status`, `checked_rules`, and sorted `violations` - not only concatenate the violations array. A naive spread merge can leave `status: 'pass'` while violations exist, or leave `checked_rules` missing the new rule ids, breaking the downstream report renderer and per-rule grouping (`countByRule()`). Mitigation: the merge step recomputes `status` from `violations.length === 0 ? 'pass' : 'fail'`, appends `'authoring-label-leak'` and `'taxonomy-particle-leak'` to `checked_rules`, and sorts combined violations by `line` ascending then `rule` ascending. Regression coverage: all existing fixture cases (`clean-deliverable`, `humanizer-violations`, `paragraph-violations`, `mixed-with-safe-skip`, `orphan-skip-marker`, `empty-skip-reason`, `uncalibrated-blocking-rule`, `invalid-handoff-exit`, `report-location`) must continue to pass unchanged.
- **Body-region helper signature.** `render-ready-core.ts` reuses `extractMarkdownBody()` from `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/markdown-body.ts`. The helper currently accepts a source string. The validator reads the file first via `readFileSync` and passes the string. No invasive change to the humanizer-validator surface, no duplicate body-region parser. If the helper signature is found to take a different shape during Step 7, ship a thin path-accepting wrapper inside `render-ready-core.ts` that delegates to the existing helper rather than duplicating the metadata-boundary logic.
- **`resolveJsonModule` not enabled in `tsconfig.skills.json`.** The skill TypeScript surface does not enable `resolveJsonModule`; TypeScript JSON imports inside `render-ready-core.ts` would fail to typecheck. Mitigation: consume `render-ready-prohibitions.json` via runtime `readFileSync` + `JSON.parse`, not via `import prohibitions from './render-ready-prohibitions.json'`. Do not modify `tsconfig.skills.json` to enable `resolveJsonModule` - that is a broader configuration change outside this issue's scope.
- **Skill TypeScript not covered by `hooks:typecheck`.** `bun run hooks:typecheck` typechecks the hooks surface (`tsconfig.hooks.json`), not the skills surface (`tsconfig.skills.json`). The new `render-ready-core.ts` and the edited `content-quality-core.ts` are skill files. Mitigation: the verification matrix runs `tsc --noEmit -p tsconfig.skills.json` to typecheck the skill changes directly, in addition to `bun .claude/skills/test-content-quality/test/run-fixtures.ts`, `bun run test:content-quality`, and `bun run framework:verify`.
- **Validator executable scope honesty.** The producer-side contract binds the broader render-eligible field class (H1, H2, anchor text, CTA labels, section labels, any field interpolated verbatim into a downstream component prop). The deterministic validator's executable scope is narrower: markdown headings and markdown anchor text inside the body region (between frontmatter close and `<!-- METADATA -->`). CTA labels and component props are covered by the producer contract, the prep halt, and the unit-subroutine wording when those values are emitted into the markdown body in a parseable form. The validator does not prove every future component-prop string is render-ready unless a prop/frontmatter extraction surface is added. Mitigation: this scope distinction is stated in this brief's `## Done Means` and reflected in the contract section's wording so future maintainers do not over-promise the validator.
- **Ambiguous-positive trade-off.** The `taxonomy-particle-leak` check fires on H1+H2 when the leading whitespace-separated token matches the title-cased parent route segment and the heading has at least one trailing token. A legitimate heading like `## Services Toolkit Overview` on `/services/services-toolkit/` will fire the check. This is the intentional posture because the seed bug landed in an H1 and loosening the H1 lane reopens the leak class. The trade-off is documented inline in the `render-ready-ambiguous-positive` fixture's leading comment so the executor does not "fix" the fixture later, and the alternative (H2-only scope) is noted as a future configuration knob if false-positive blast radius becomes unacceptable in practice.
- **IA-side coverage discovery surprise.** The Step 11 blueprint walk may surface a page kind whose IA source today is slug-only. The planning brief and this brief halt on that case and escalate as an `arch-create-ia` contract correction. Mitigation: do not engineer a prep-side workaround. Record the gap in `## Doc/Code Tensions` and pause the issue until the upstream IA fix lands.
- **Unit-subroutine wording drift.** The render-ready interpolation rule must be the same canonical sentence across every Step in every touched subroutine. Mitigation: the canonical wording is locked in the Step 6 execution detail below and applied verbatim everywhere.
- **Existing-fixture false alarm.** If an existing `test-content-quality/test/fixtures/<case>/content/*.md` page happens to have a heading whose leading token matches a title-cased route segment, the new check will newly fail that fixture. Mitigation: Step 11 includes a pre-wire fixture sweep against the new check before the `content-quality-core.ts` splice lands; any incidental match is fixed at the fixture content level, not by loosening the check.

## Ordered Execution Structure

Twelve ordered steps. Each step has a single concrete file scope, the exact target lines/sections where knowable, and a verification rule.

### Step 1 - Authoring-label prohibition constants (data-owned).

Create `.claude/skills/_shared/constants/render-ready-prohibitions.json`. Mirrors the shape of `.claude/skills/_shared/constants/writer-content-attributes.json` and `.claude/skills/_shared/constants/metadata-boundary.json`:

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

Single source of truth for the `authoring-label-leak` check. Cited by path from the contract section in `kit/contracts.md` and consumed at runtime by `render-ready-core.ts` via `readFileSync` + `JSON.parse` (the skill TypeScript surface does not enable `resolveJsonModule`).

Verification: file exists, JSON parses, `$schema` is `render-ready-prohibitions-v1`, all five seed prefixes present.

### Step 2 - Contract section in `kit/contracts.md`.

Add `## Render-Ready Field Contract` as a top-level section adjacent to `## Unit Artifact Contract` in `.claude/skills/write-content/kit/contracts.md`. Section content:

- Defines the render-eligible field class: H1 hero, H2 section headings, `[text](href)` anchor text inside body content, CTA labels, section labels, and any field whose value is interpolated verbatim into a downstream component prop.
- Authoring-label prohibition with explicit reference to `.claude/skills/_shared/constants/render-ready-prohibitions.json` as the data source; names the seed tokens inline so a reader does not have to open the JSON to understand the rule.
- Slug-derivation prohibition: writers must use the explicit display field (`inputs.primary_service`, `inputs.primary_location`, `solution_name`, `industry_name`, `customer_name`, `customer_industry`, `resource_topic`, `product_name`, `product_category`, `category_name`, `guide_topic`, `comparison_category`) verbatim. Deriving from `route` or `unit_id` is forbidden. Title-casing a slug is forbidden as a derivation strategy for any render-eligible string.
- Cross-references the prep-time halt at `prep/extract-unit-specs.md` Step 2.6d so a reader understands the producer chain.
- States the executable-scope distinction honestly: the producer contract binds the full render-eligible field class; the deterministic validator at `test-content-quality` covers markdown headings and markdown anchor text inside the body region. CTA labels and downstream component props are covered by the producer contract, the prep halt, and the unit-subroutine wording.

Also annotate the existing `## Parallel Unit Contract -> #### For unit_type: ...` subsections (Local, National, Ecommerce blocks) to call out `inputs.primary_service`, `inputs.primary_location`, `solution_name`, `industry_name`, `customer_name`, `customer_industry`, `resource_topic`, `product_name`, `product_category`, `category_name`, `guide_topic`, `comparison_category` as render-ready display labels.

Verification: the new section references `_shared/constants/render-ready-prohibitions.json` by path; the executable-scope distinction is stated; the annotations name every primary-entity display field listed in the planning brief.

### Step 3 - Pointer paragraph in `SKILL.md`.

Add one short paragraph in `.claude/skills/write-content/SKILL.md` `## Output -> ## Page Format`, immediately below the existing `<!-- METADATA -->` Parser-contract blockquote at line 438. The new paragraph mirrors the two-surface idiom: short prose + cite to the durable contract.

```markdown
> **Render-ready contract:** Visible-copy field values (H1, H2, anchor text, CTA labels) MUST be production-ready strings with no authoring labels and no derived taxonomy particles. See the render-ready field contract in [`kit/contracts.md`](kit/contracts.md#render-ready-field-contract).
```

Verification: the new paragraph cites `kit/contracts.md#render-ready-field-contract` and mirrors the existing two-surface idiom in tone and length.

### Step 4 - Prep Step 3 wording tightening.

Edit `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` Step 3 (`### Step 3: Generate Unit Specs`). The current template comments on the Local, National, and Ecommerce spec read like:

```yaml
primary_service: "[value]"     # null for non-service pages
primary_location: "[value]"
```

Change each render-eligible display field's comment to:

```yaml
# Render-ready display label - source from IA editorial display label, NOT the route slug or unit identifier.
# Writers interpolate this verbatim into H1/H2/anchor labels. No title-casing a slug, no derivation from route or unit_id.
primary_service: "[render-ready display label]"   # null for non-service pages
primary_location: "[render-ready display label]"
```

Apply to the Local spec template (`primary_service`, `primary_location`), the National spec template (`solution_name`, `industry_name`, `customer_name`, `customer_industry`, `resource_topic`), and the Ecommerce spec template (`product_name`, `product_category`, `category_name`, `guide_topic`, `comparison_category`). Documentation edit at the existing population site - no new prep step, no new field.

Verification: every primary-entity display field comment names the render-ready display label invariant and explicitly forbids derivation from route or unit_id.

### Step 5 - Prep Step 2.6d halt rule.

Add a new step `### Step 2.6d: Require Render-Ready Display Labels` to `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`, placed as a peer to Step 2.6b and Step 2.6c. Content:

- Scope: any unit whose `unit_type` causes the writer to emit a render-eligible heading or label naming a primary entity. Affected unit types from the planning brief: `service-page`, `location-page`, `solution-page`, `industry-page`, `product-page`, `category-page`, `core-pricing`, `buying-guide`, `comparison-page`, `case-study-page`.
- Refusal: before writing the unit spec, verify that the IA source for the primary-entity display field supplies a render-ready editorial display label (not a slug, not a route segment, not a unit identifier). HALT with `RENDER_READY_SOURCE_VIOLATION` when the IA source is slug-only or missing.
- Failure message: the offending `unit_id`, the missing display field name, the IA source path/section that should supply it, and the path `.claude/skills/arch-create-ia/SKILL.md` so the operator knows where the IA-side contract correction belongs.
- Explicit non-fallback wording: prep does not normalize, does not title-case, does not strip route particles. The halt is the contract; the upstream IA is the place to fix any gap.

Modeled exactly on the existing Step 2.6b `CANONICAL_SOURCE_VIOLATION` refusal pattern shape and tone.

Verification: the new step names the affected unit_types, references `.claude/skills/arch-create-ia/SKILL.md` for the upstream contract location, explicitly rejects normalization/title-casing/stripping, and uses the `RENDER_READY_SOURCE_VIOLATION` code symmetrical with the existing `CANONICAL_SOURCE_VIOLATION`.

### Step 6 - Unit subroutine inspect-then-edit pass.

Walk the inventory: `units/service-page.md`, `units/location-page.md`, `units/solution-page.md`, `units/industry-page.md`, `units/product-page.md`, `units/category-page.md`, `units/core-pricing.md`, `units/buying-guide.md`, `units/comparison-page.md`, `units/case-study-page.md`. For each, identify Steps that emit render-eligible entity-named surfaces (typically Hero, Intro, Process, Benefits, Internal Links). At each such step, add the **canonical render-ready interpolation rule** directly under the template block. Lock the exact wording so it is identical across every site:

```markdown
**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.
```

Bracketed slot syntax (`[Service]`, `[Location]`, `[Product Name]`) is preserved; only the binding rule is tightened. No syntax migration to curly-brace substitution.

Subroutines that do not emit render-eligible entity-named surfaces (`units/core-homepage.md`, `units/core-about.md`, `units/core-contact.md`, `units/legal-page.md`, `units/commerce-functional.md`, `units/resource-page.md`) are *inspected* in this pass and recorded in this brief's `## Review Addendum` as not requiring edits. No new artifact for the inspected-but-unchanged list.

Verification: every touched subroutine carries the identical canonical wording at every render-eligible-emission Step; the `## Review Addendum` lists every subroutine inspected, with each marked either `edited` or `inspected; no render-eligible emission found`.

### Step 7 - Validator core (`render-ready-core.ts`).

Create `.claude/skills/test-content-quality/scripts/render-ready-core.ts` as a peer to the existing `content-quality-core.ts`. The new module exports one function:

```ts
export function validateRenderReadyFields(filePath: string, contentRoot: string): Violation[]
```

Implementation:

1. Read the markdown file via `readFileSync(filePath, 'utf8')`.
2. Parse the YAML frontmatter to extract the `route` field. If frontmatter is absent or `route` is missing, return `[]`. The existing humanizer-validator already covers frontmatter shape; this validator does not re-validate it.
3. Compute `parent_slug_segment` = first non-empty path component of `route` (e.g., `/services/drain-cleaning/` -> `services`).
4. Compute `parent_slug_title_cased` = title-case of the segment (e.g., `services` -> `Services`).
5. Compute the body region by calling the exported `extractMarkdownBody(source)` helper from `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/markdown-body.ts`, passing the file contents string. The helper resolves the frontmatter close to `<!-- METADATA -->` body region using the shared `metadata-boundary.json` constant. Do not duplicate the body-region parse.
6. Extract render-eligible field instances from the body region:
   - Heading lines: any line starting with `# `, `## `, `### `, `#### `, `##### `, `###### `. Capture the heading text (after stripping leading hashes and one space) and the 1-based line number relative to the file.
   - Anchor text spans: regex-match `\[([^\]]+)\]\([^)]+\)` across the body region; capture the bracketed text and its 1-based line number.
7. Run check 1 (`authoring-label-leak`): for each captured field value, test whether its leading non-whitespace characters begin with any prefix in `_shared/constants/render-ready-prohibitions.json` `authoring_label_prefixes`. Match -> emit a `Violation` with `rule: 'authoring-label-leak'`, `line` from capture, `paragraph_excerpt` = the offending field value, `evidence` = the matched prefix.
8. Run check 2 (`taxonomy-particle-leak`): for each captured heading field value (anchor-text spans are not scanned for this check; the seed leak class is heading-scoped), tokenize the heading on whitespace, take the leading token, and compare case-sensitively to `parent_slug_title_cased`. Match AND the heading has at least one trailing token (so a heading that is *only* the title-cased segment is not flagged - that case is governed by the prep-side display-label contract, not by this check) -> emit a `Violation` with `rule: 'taxonomy-particle-leak'`, `line` from capture, `paragraph_excerpt` = the offending heading, `evidence` = the matched parent slug segment. Scope: H1 + H2 + lower heading levels (intentionally stricter than H2-only; the seed bug landed in an H1).
9. Return the violations array sorted by `line` ascending, then `rule` ascending.

The `Violation` shape is imported from `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/types.ts` so the existing report renderer in `content-quality-core.ts` `renderMarkdownReport()` consumes them without changes. The constants JSON is read at runtime via `readFileSync` + `JSON.parse`; no TypeScript JSON import.

Verification: imports `Violation` from the humanizer-validator types; imports `extractMarkdownBody` from `markdown-body.ts`; reads `_shared/constants/render-ready-prohibitions.json` at runtime; both checks return violations in the existing `Violation` shape; returns violations sorted by line then rule.

### Step 8 - Wire `render-ready-core.ts` into `content-quality-core.ts`.

Edit `.claude/skills/test-content-quality/scripts/content-quality-core.ts` `runContentQuality()`. Replace the current per-file step:

```ts
const fileReports = markdownFiles.map((file) => validateMarkdownFile(file));
```

with a contract-preserving merge:

```ts
const fileReports = markdownFiles.map((file) => {
  const baseReport = validateMarkdownFile(file);
  const renderReadyViolations = validateRenderReadyFields(file, contentRoot);
  const violations = [...baseReport.violations, ...renderReadyViolations].sort(
    (a, b) => a.line - b.line || a.rule.localeCompare(b.rule)
  );
  const checked_rules = [
    ...baseReport.checked_rules,
    'authoring-label-leak',
    'taxonomy-particle-leak',
  ];
  const status = violations.length === 0 ? 'pass' : 'fail';
  return { ...baseReport, violations, checked_rules, status };
});
```

The merge preserves the full `ValidationReport` shape - `status`, `checked_rules`, sorted `violations` - so the existing report renderer (`renderMarkdownReport()`), per-rule grouping (`countByRule()`), and downstream pass/fail consumers see one coherent report per file. Skip-marker handling, frontmatter handling, and report-location derivation are untouched. Add the import at the top of the file.

Verification: existing fixture cases (`clean-deliverable`, `humanizer-violations`, `paragraph-violations`, `mixed-with-safe-skip`, `orphan-skip-marker`, `empty-skip-reason`, `uncalibrated-blocking-rule`, `invalid-handoff-exit`, `report-location`) continue to pass without modification. Report renderer output for a known-violating fixture includes both `authoring-label-leak` and `taxonomy-particle-leak` in `checked_rules`. Combined violations are line-sorted.

### Step 9 - Fixtures + `run-fixtures.ts` wiring.

Create five fixture folders under `.claude/skills/test-content-quality/test/fixtures/`, each with the existing `<case>/content/<page>.md` shape:

- `render-ready-clean/` - a service page with route `/services/drain-cleaning/`, H2 `## Drain Cleaning`, clean anchor text, no authoring labels. Expected status: `pass`.
- `render-ready-authoring-label-leak/` - a service page with route `/services/drain-cleaning/` and H2 reading `## Local anchor: Schedule Service`. Expected status: `fail`, rules: `['authoring-label-leak']`.
- `render-ready-taxonomy-particle-leak/` - a service page with route `/services/drain-cleaning/` and H1 reading `# Services Drain Cleaning`. Expected status: `fail`, rules: `['taxonomy-particle-leak']`.
- `render-ready-h1-equals-primary-service/` - a service page with route `/services/drain-cleaning/` and H1 `# Drain Cleaning`. Confirms the taxonomy-particle check does not over-fire on a single-token leading word that is not the parent slug, and confirms `authoring-label-leak` does not over-fire on clean copy. Expected status: `pass`.
- `render-ready-ambiguous-positive/` - the trade-off-documenting fixture. A page with route `/services/services-toolkit/` where the H1 is `## Services Toolkit Overview`. The leading token `Services` matches the parent slug title-cased and the heading has trailing tokens - the check fires intentionally. The fixture's leading markdown comment documents the trade-off so the executor does not "fix" it later. Expected status: `fail`, rules: `['taxonomy-particle-leak']`.

In `.claude/skills/test-content-quality/test/run-fixtures.ts`, add five new `expectRun` cases adjacent to the existing ones:

```ts
expectRun('render-ready-clean', 'pass', []),
expectRun('render-ready-authoring-label-leak', 'fail', ['authoring-label-leak']),
expectRun('render-ready-taxonomy-particle-leak', 'fail', ['taxonomy-particle-leak']),
expectRun('render-ready-h1-equals-primary-service', 'pass', []),
expectRun('render-ready-ambiguous-positive', 'fail', ['taxonomy-particle-leak']),
```

The runner already handles each test name as a fixture-folder reference; no runner-architecture change.

Verification: `bun .claude/skills/test-content-quality/test/run-fixtures.ts` exits 0 with all five new cases reporting PASS in their expected status (pass/fail) and the expected rule list.

### Step 10 - Reference-index updates.

Edit `.claude/docs/reference-index.md`:

- Update the `.claude/skills/test-content-quality/` row Purpose (around line 77) to append: "Also validates render-eligible field values for authoring-label and taxonomy-particle leaks (`render-ready-fields` rule pack)."
- Add a new row for `.claude/skills/_shared/constants/render-ready-prohibitions.json` under the constants section. Purpose: "Authoring-label prefix prohibitions consumed by `write-content` `kit/contracts.md` §Render-Ready Field Contract and by `test-content-quality` `render-ready-core.ts`."
- Add a new row for `.claude/skills/test-content-quality/test/fixtures/render-ready-*/` under the test surfaces section. Purpose: "Fixtures exercising the render-ready field contract: pass, authoring-label leak, taxonomy-particle leak, H1-equals-primary-service pass, ambiguous-positive intentional fail." This row honors the planning brief's call for an explicit fixture-tree reference (planning `plan.md` line 45 and line 124).

Verification: no broken cross-references in the index; the three new/amended rows are present and accurate.

### Step 11 - Local-business blueprint walk + pre-wire fixture sweep.

Two pre-wire checks before the validator splice in Step 8 ships to `framework:verify`:

1. **Pre-wire fixture sweep.** Before merging the `content-quality-core.ts` splice into the verification matrix, run `validateRenderReadyFields()` against every existing `test-content-quality/test/fixtures/<case>/content/*.md` page in isolation. Any incidental match (a heading whose leading token happens to be a title-cased route parent segment, or an authoring-label-style prefix appearing in a humanizer-test fixture) must be fixed at the fixture content level, not by loosening the check.
2. **Local-business blueprint walk.** Run a representative `local-business-website` blueprint walk against a real or fixture-grade IA. Confirm `prep/extract-unit-specs.md` Step 2.6d does not HALT (i.e., every page kind's primary-entity field is sourced from an IA editorial display label, not a slug). If any page kind today sources display copy from a slug, HALT this issue and surface the gap under `## Doc/Code Tensions` plus an `arch-create-ia` contract-correction follow-up. Do not engineer a prep-side normalization to keep the issue moving.

Verification: pre-wire sweep produces zero unexpected violations against existing fixtures; blueprint walk produces zero `RENDER_READY_SOURCE_VIOLATION` halts (or a halt is recorded in `## Doc/Code Tensions` and the issue is paused).

### Step 12 - Verification commands.

Run the full verification matrix. All four must exit 0:

- `bun .claude/skills/test-content-quality/test/run-fixtures.ts` - direct fixture validation, exercises every fixture case including the five new render-ready cases.
- `bun run test:content-quality` - per `package.json` line 23. Covers the `test-content-quality` scripts locally.
- `tsc --noEmit -p tsconfig.skills.json` - typechecks the skill TypeScript surface. Covers `render-ready-core.ts` and the `content-quality-core.ts` splice. `bun run hooks:typecheck` is not used here because that command typechecks the hooks surface (`tsconfig.hooks.json`), not skills.
- `bun run framework:verify` - per `package.json` line 36. Transitively covers the test-content-quality gate plus all other framework verification.

Verification: all four commands exit 0; report output for the new render-ready fixtures contains both rule ids in `checked_rules` and the expected violations in the expected order.

## Review Addendum

- Last review date: 2026-05-25
- Checked by agent: Codex
- Checker LLM: GPT-5
- Addendum authored by: Codex
- Issue state: D-merge-render-ready-fields
- Summary: Codex re-checked the repaired implementation against the plan, framework anchors, live validator behavior, fixtures, and reference-index updates. No blocking findings remain; the issue is merge-ready.

### Fix Checklist

- [x] No required fixes from this review pass.
  - [x] Confirmed the multi-word parent route repair catches `# Case Studies Acme Plumbing` on `/case-studies/acme/`.
  - [x] Re-ran `bun .claude/skills/test-content-quality/test/run-fixtures.ts`, `bun run test:content-quality`, the scoped changed-file TypeScript compile, `git --no-pager diff --check`, and `bun run framework:verify`.
  - [x] Re-ran full `tsc --noEmit -p tsconfig.skills.json`; remaining failures are confined to unrelated pre-existing skill packages outside the render-ready implementation surfaces.

### Unit Subroutine Disposition

The Step 6 unit-subroutine walk records each inspected subroutine here. Two columns:

- **Subroutine** - file path under `.claude/skills/write-content/subroutines/units/`.
- **Disposition** - either `edited (Steps N, N, ...)` or `inspected; no render-eligible emission found`.

| Subroutine | Disposition |
|---|---|
| `.claude/skills/write-content/subroutines/units/service-page.md` | edited (Steps 4, 5, 6, 7, 8) |
| `.claude/skills/write-content/subroutines/units/location-page.md` | edited (Steps 4, 5, 6, 7) |
| `.claude/skills/write-content/subroutines/units/solution-page.md` | edited (Steps 4, 5, 7, 10, 11) |
| `.claude/skills/write-content/subroutines/units/industry-page.md` | edited (Steps 4, 5, 6, 7, 8, 9, 10) |
| `.claude/skills/write-content/subroutines/units/product-page.md` | edited (Steps 4, 5, 8) |
| `.claude/skills/write-content/subroutines/units/category-page.md` | edited (Steps 4, 5, 6, 7) |
| `.claude/skills/write-content/subroutines/units/core-pricing.md` | edited (Steps 4, 5, 8) |
| `.claude/skills/write-content/subroutines/units/buying-guide.md` | edited (Steps 4, 5, 6, 7, 8, 9) |
| `.claude/skills/write-content/subroutines/units/comparison-page.md` | edited (Steps 4, 5, 6, 7, 8, 9, 10) |
| `.claude/skills/write-content/subroutines/units/case-study-page.md` | edited (Steps 4, 8, 9, 10) |
| `.claude/skills/write-content/subroutines/units/core-homepage.md` | inspected; no render-eligible emission found |
| `.claude/skills/write-content/subroutines/units/core-about.md` | inspected; no render-eligible emission found |
| `.claude/skills/write-content/subroutines/units/core-contact.md` | inspected; no render-eligible emission found |
| `.claude/skills/write-content/subroutines/units/legal-page.md` | inspected; no render-eligible emission found |
| `.claude/skills/write-content/subroutines/units/commerce-functional.md` | inspected; no render-eligible emission found |
| `.claude/skills/write-content/subroutines/units/resource-page.md` | inspected; no render-eligible emission found |

## Regression Checklist

- [x] Existing `test-content-quality` fixture cases (`clean-deliverable`, `humanizer-violations`, `paragraph-violations`, `mixed-with-safe-skip`, `orphan-skip-marker`, `empty-skip-reason`, `uncalibrated-blocking-rule`, `invalid-handoff-exit`, `report-location`) continue to pass after the `content-quality-core.ts` splice lands.
- [x] Document-level `<!-- METADATA -->` boundary contract in `kit/contracts.md` and its parser-contract paragraph in `SKILL.md` are unchanged.
- [x] Existing `CANONICAL_SOURCE_VIOLATION` refusal at `prep/extract-unit-specs.md` Step 2.6b and the existing canonical-section framing emission at Step 2.6c remain in place and continue to behave correctly. Step 2.6d is a peer addition, not a replacement.
- [x] Existing humanizer-validator rules continue to produce identical violation reports against unchanged fixture content.
- [x] `validateMarkdownFile()` signature and behavior are unchanged; the splice composes around it.
- [x] `renderMarkdownReport()` rendering of `status`, `checked_rules`, and `violations` is unchanged for any fixture that produces only humanizer-validator violations.
- [x] `countByRule()` per-rule grouping continues to bucket existing rule ids correctly and now also buckets `authoring-label-leak` and `taxonomy-particle-leak` correctly.
- [x] Bracketed-slot syntax in unit-subroutine templates (`[Service]`, `[Location]`, `[Product Name]`, etc.) is preserved; only the binding rule wording is added.
- [x] No new top-level `package.json` script is added. No new fixture runner is added. No `tsconfig.skills.json` change.

## Rollout Notes

- Stage-by-stage commit shape recommended: (1) Steps 1-3 contract surfaces; (2) Steps 4-5 prep edits; (3) Step 6 unit-subroutine walk with the canonical wording locked; (4) Step 7 validator core; (5) Step 8 splice plus Step 9 fixtures together so the splice is exercised by fixtures in the same commit; (6) Step 10 reference-index updates; (7) Step 11 pre-wire fixture sweep and blueprint walk; (8) Step 12 final verification matrix.
- The Step 8 splice is the moment the new check goes live across all existing fixtures. Run the Step 11 pre-wire fixture sweep before Step 8 lands so any incidental match is fixed at the fixture content level before `framework:verify` picks it up.
- If the Step 11 blueprint walk produces a `RENDER_READY_SOURCE_VIOLATION` halt, pause the issue and surface as an `arch-create-ia` follow-up. Do not engineer a prep-side workaround.
- The `render-ready-ambiguous-positive` fixture is intentionally an expected-fail case. Its leading markdown comment documents the trade-off so future readers understand it is not a bug to "fix".

## Done Means

Implementation is done when:

1. The render-ready contract is published at both surfaces (`kit/contracts.md` §Render-Ready Field Contract and the `SKILL.md` pointer paragraph).
2. `inputs.primary_service`, `inputs.primary_location`, and unit-type analogues are annotated as render-ready display labels at both the contract site (`kit/contracts.md` `## Parallel Unit Contract`) and the population site (`prep/extract-unit-specs.md` Step 3).
3. `prep/extract-unit-specs.md` Step 2.6d halts with `RENDER_READY_SOURCE_VIOLATION` when the IA source is slug-only or missing.
4. Every unit subroutine that emits a render-eligible entity-named heading or anchor label carries the canonical render-ready interpolation rule at every emission Step; inspected-but-unchanged subroutines are recorded in `## Review Addendum`.
5. `_shared/constants/render-ready-prohibitions.json` exists and is consumed by both the contract section (by path citation) and `render-ready-core.ts` (at runtime via `readFileSync` + `JSON.parse`).
6. `validateRenderReadyFields()` is implemented in `render-ready-core.ts` and reuses `extractMarkdownBody()` from the humanizer-validator's `markdown-body.ts`.
7. `runContentQuality()` produces one merged `ValidationReport` per file with correct `status`, `checked_rules` (including both new rule ids), and `violations` sorted by line then rule.
8. Five new fixtures and five new `expectRun` cases are wired into `run-fixtures.ts`.
9. `.claude/docs/reference-index.md` carries the amended `test-content-quality/` row Purpose, the new constants JSON row, and the new fixture-tree row.
10. The full verification matrix (`bun .claude/skills/test-content-quality/test/run-fixtures.ts`, `bun run test:content-quality`, `tsc --noEmit -p tsconfig.skills.json`, `bun run framework:verify`) exits 0.
11. The pre-wire fixture sweep produced zero unexpected matches against existing fixtures; the blueprint walk produced zero unaddressed `RENDER_READY_SOURCE_VIOLATION` halts.

The validator's executable scope is markdown headings and markdown anchor text inside the body region; CTA labels and downstream component props are covered by the producer contract, the prep halt, and the unit-subroutine wording. This scope distinction is stated honestly in the contract section so future maintainers do not over-promise the deterministic check.

## Framework Anchors

### Skills

- `.claude/skills/write-content/SKILL.md` - top-level skill contract; `## Output -> ## Page Format` (line 438 area) hosts the new pointer paragraph; `## Validation Contract` (line 442) confirms `test-content-quality` ownership of body-content validation.
- `.claude/skills/write-content/kit/contracts.md` - durable content-shape contract surface; target for the new `## Render-Ready Field Contract` section adjacent to `## Unit Artifact Contract`; `## Parallel Unit Contract` Local/National/Ecommerce subsections host the display-label annotations.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` - Step 2.6b `CANONICAL_SOURCE_VIOLATION` model for the new Step 2.6d `RENDER_READY_SOURCE_VIOLATION`; Step 3 population site for the display-label wording tightening.
- `.claude/skills/write-content/subroutines/units/service-page.md` and siblings - render-eligible-emission Step sites for the canonical interpolation rule wording.
- `.claude/skills/_shared/subroutines/conventions/deliverable-metadata-boundary.md` - existing two-surface-idiom precedent.
- `.claude/skills/_shared/constants/writer-content-attributes.json`, `.claude/skills/_shared/constants/metadata-boundary.json` - shape precedent for `render-ready-prohibitions.json`.
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/markdown-body.ts` - `extractMarkdownBody()` body-region helper reused by `render-ready-core.ts`.
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/types.ts` - `Violation` shape consumed by `render-ready-core.ts` and the merged report.
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/validator-core.ts`, `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/rule-loader.ts` - confirms the rule-loader infrastructure is YAML-rule/paragraph-shaped and does not fit the field-class/page-parameterized render-ready checks; justifies the sibling-module decision.
- `.claude/skills/test-content-quality/SKILL.md` - existing post-write deterministic gate identity; the new rule pack extends this gate rather than spawning a parallel one.
- `.claude/skills/test-content-quality/scripts/content-quality-core.ts` - splice site for the contract-preserving merge.
- `.claude/skills/test-content-quality/scripts/run-test-content-quality.ts` - existing top-level entrypoint; not modified.
- `.claude/skills/test-content-quality/test/run-fixtures.ts` - existing fixture runner; extended with five new `expectRun` cases.
- `.claude/skills/arch-create-ia/SKILL.md` - escalation target named by Step 2.6d's failure message when the IA source is slug-only.

### Documentation

- `.claude/docs/reference-index.md` - framework lookup map; target for the three new/amended rows.
- `.claude/docs/llm-context.md` - framework vocabulary anchor.
- `.claude/docs/framework-overview.md` - lifecycle and verification vocabulary anchor.
- `.claude/docs/canonical-data-sources.md` - adjacent producer-owned source-of-truth pattern.
- `.claude/docs/validation.md` - layered deterministic verification surface; grounds the choice to extend `test-content-quality` rather than spawn a parallel gate.

### Workflow

- `.claude/workflow/orchestrator.md` - activation marker and lifecycle context.
- `.claude/workflow/skill-shape-contract.md` - skill-shape contract grounding the two-surface idiom and the producer-owned deliverable class.

### Principles

- `.claude/skills/_principles/principles-test.md` - testing principle that findings be specific and verifiable; grounds the contract-preserving merge requirement (the report must claim the new rules were actually checked, not silently fail).

### Root Artifacts

- `issues/P-draft-render-ready-producer.md` - source seed report.
- `issues/I-draft-render-ready-fields/planning/plan.md` - synthesized planning decision plan; inherited as decision context.

## Doc/Code Tensions

- Planning brief proposes fixture root `test/render-ready-fields/`; the live `test-content-quality` runner uses `test/fixtures/<case>/content/<page>.md`. Resolved: the new fixtures use `test/fixtures/render-ready-*` to match the live runner shape. No parallel fixture convention created. Planning-brief wording is preserved at the deliverable level but the directory name is adapted to host-code reality.
- Planning brief verification command list does not name a typecheck primitive. `bun run hooks:typecheck` typechecks the hooks surface, not skills. Resolved: the verification matrix uses `tsc --noEmit -p tsconfig.skills.json` to cover `render-ready-core.ts` and the `content-quality-core.ts` splice directly.
- Render-ready contract claims a broader render-eligible field class (CTA labels, downstream component props) than the deterministic validator can prove from the markdown body. Resolved: the contract claims the broader class as the producer's binding contract; the contract section also states the validator's narrower executable scope honestly. CTA labels and component props are covered by the producer contract, the prep halt, and the unit-subroutine wording when those values are emitted into the markdown body in a parseable form.
- Pending IA-side coverage discovery: if Step 11's blueprint walk surfaces a page kind whose IA source is slug-only today, this section will record the gap and pause the issue until an `arch-create-ia` contract correction lands. Recorded as a forward-looking tension; not closed pre-implementation.
- QA verification caveat: direct `tsc --noEmit -p tsconfig.skills.json` currently fails on unrelated pre-existing skill-package errors outside the render-ready implementation surfaces. The changed-file skill TypeScript compile, content-quality fixtures, `bun run test:content-quality`, and `bun run framework:verify` pass; the full skill typecheck gate should not be claimed clean until the unrelated repo-wide errors are cleared.

## Addendum Log

- (initial) Placeholder implementation plan created during real issue creation.
- (initial independent implementation position) Claude wrote first independent implementation position grounded in the synthesized planning decision plus live host-codebase surfaces.
- (initial independent implementation position) Codex wrote first independent implementation position grounded in the synthesized planning decision, recommending contract-first edits, prep-boundary halt-only validation, inspect-then-edit unit wording, and additive `test-content-quality` rule integration.
- (implementation rebuttal addendum) Codex responded to Claude's initial implementation position, accepting the sibling `render-ready-core.ts` validator shape and existing fixture-root convention while tightening report merging, body extraction reuse, skill TypeScript verification, executable validator scope, ambiguous-positive fixture policy, and reference-index handling.
- (implementation rebuttal addendum) Claude responded to Codex's initial implementation position, conceding implementation-brief hydration must precede execution sequencing and the reference-index fixture-tree row honors the planning brief; held weight-carrying positions on validator-architecture justification, body-region helper reuse, skill TypeScript verification command coverage, and ambiguous-positive decision lever elevation.
- (implementation synthesis) Synthesized this `plan.md` integrating both consultants' positions plus both rebuttal addendums. Twelve convergence items locked: 12-step file-scoped execution structure; sibling `render-ready-core.ts` module; existing `test/fixtures/<case>/content/` fixture root with `render-ready-*` names; `extractMarkdownBody()` reuse; contract-preserving merge into `runContentQuality()` (`status` recomputed, `checked_rules` appended, violations sorted); `tsc --noEmit -p tsconfig.skills.json` for skill TypeScript typecheck instead of `hooks:typecheck`; runtime JSON read/parse for `render-ready-prohibitions.json`; contract claims broader render-eligible class while validator scope is honest about its executable surface; H1+H2 strict scope with the ambiguous-positive trade-off documented inline; reference-index fixture-tree row added; inspected-but-unchanged subroutines recorded in `## Review Addendum`; constants JSON consumed by both contract and validator from day one. No user choice required - all decision points resolved on host-code evidence or planning-brief inheritance.
- (QA reviewer pass - 2026-05-25) Codex found no blocking implementation issues. Regression checklist items were marked complete where supported by fixture, report-shape, diff, and rule-count evidence; direct full `tsc --noEmit -p tsconfig.skills.json` remains caveated by unrelated pre-existing errors outside the changed files.
- (check pass - 2026-05-25) Claude ran contract review against the 12-step plan. Inspected every modified surface (constants JSON, contract section, SKILL.md pointer, prep Step 3 wording, prep Step 2.6d halt, 10 edited unit subroutines, `render-ready-core.ts`, `content-quality-core.ts` splice, 5 new fixtures + 5 new `expectRun` cases, reference-index rows) and confirmed each matches the locked execution detail. Verified the body-region helper signature (`{ body, line_offset }`) matches the validator's destructure, the heading-line regex covers `#`-through-`######`, `taxonomy-particle-leak` filters to `kind === 'heading'` and requires `tokens.length > 1`, and existing fixtures have no frontmatter so the new check returns `[]` for them. Verification matrix re-run: `run-fixtures.ts` 14/14 PASS, `bun run test:content-quality` PASS, `bun run framework:verify` EXIT 0; `tsc --noEmit -p tsconfig.skills.json` errors are confined to unrelated packages (`dev-cf-pages-deploy`, `test-audit-pbn-network`, `write-network-link-plan`, `write-pbn-content`, `write-pbn-drip-cadence`) and match the documented Doc/Code Tension. No blocking findings; issue advances to `D-merge-render-ready-fields`.
- (check finding - 2026-05-25) Codex (checker LLM: GPT-5; addendum authored by: Codex) found one blocking coverage gap: `taxonomy-particle-leak` compares `tokens[0]` to the full title-cased parent route segment, so `/case-studies/acme/` with `# Case Studies Acme Plumbing` returns `[]` instead of a violation. Verification re-run: `bun run test:content-quality` PASS, scoped changed-file TypeScript compile PASS, `bun run framework:verify` PASS, `git --no-pager diff --check` EXIT 0 with line-ending warnings only, and full `tsc --noEmit -p tsconfig.skills.json` still fails on unrelated pre-existing skill-package errors. Issue routed to `C-fix-render-ready-fields`.
- (QA reviewer pass - 2026-05-25) Codex verified the C-fix repair for the Codex check finding. `taxonomy-particle-leak` now compares the full leading token sequence for the title-cased parent route segment, preserving the single-word `/services/...` case while catching `/case-studies/acme/` with `# Case Studies Acme Plumbing`. New fixture `render-ready-taxonomy-particle-leak-multi-word` is wired into `run-fixtures.ts`; direct validator probe returned line 6, rule `taxonomy-particle-leak`, evidence `Case Studies`; `bun .claude/skills/test-content-quality/test/run-fixtures.ts`, `bun run test:content-quality`, scoped changed-file TypeScript compile, `git --no-pager diff --check`, and `bun run framework:verify` pass. Full `tsc --noEmit -p tsconfig.skills.json` caveat remains as a repo-wide unrelated-error note from the prior implementation pass.
- (implementation completion - 2026-05-25) Codex moved the repaired issue from `C-fix-render-ready-fields` to `C-ready-render-ready-fields` after the mandatory QA reviewer pass found no blocking findings.
- (check pass - 2026-05-25) Codex (checker LLM: GPT-5; addendum authored by: Codex) re-checked the repaired implementation against the 12-step plan, framework anchors, live validator behavior, fixture coverage, and reference-index rows. No blocking findings remain. Verification: direct multi-word validator probe PASS, `bun .claude/skills/test-content-quality/test/run-fixtures.ts` PASS 15/15, `bun run test:content-quality` PASS, scoped changed-file TypeScript compile PASS, `git --no-pager diff --check` EXIT 0 with line-ending warnings only, and `bun run framework:verify` PASS. Full `tsc --noEmit -p tsconfig.skills.json` still fails only on unrelated pre-existing skill-package errors outside the render-ready implementation surfaces. Issue advances to `D-merge-render-ready-fields`.
