# Position

The two leak classes the seed observed are one root failure expressed in two surfaces, and the fix belongs entirely inside `write-content` (`.claude/skills/write-content/SKILL.md`). Both leaks share a single producer rule: visible-copy field values rendered downstream must be production-ready strings with no producer-internal annotations and no IA-owned taxonomy fragments. Today, `kit/contracts.md` (`.claude/skills/write-content/kit/contracts.md`) classifies sections, manifests, batch assignments, CTA shape, brand voice, and paragraph structure - but it does not classify rendered field values by content shape. That is the gap.

The right pattern is already on disk: the framework's `<!-- METADATA -->` boundary lives canonically in `kit/contracts.md` (`## Required Sections`) and is surfaced from `SKILL.md` `## Output -> ## Page Format` with one short paragraph pointing at `.claude/skills/_shared/subroutines/conventions/deliverable-metadata-boundary.md`. The render-ready field rule should follow that exact two-surface idiom, not invent a new "Universal-Rule-style" row that `SKILL.md` does not currently use.

The taxonomy-leak class (e.g., `Services Drain Cleaning` as an H1 instead of `Drain Cleaning`) is a writer-derivation bug, not a missing-input bug. The unit spec already carries display fields - `inputs.primary_service`, `inputs.primary_location` - that exist precisely so the writer does not have to derive display copy from `route` or `unit_id`. The unit writer template at `.claude/skills/write-content/subroutines/units/service-page.md` Step 4 (Hero Section) already has `[Emotional hook with location context]` placeholders; it is silent on whether the H1 must come verbatim from `inputs.primary_service` or may be derived from `route`. That silence is what allowed the leak. The fix is to close the silence, not to add a new spec field.

The authoring-label class (e.g., `Local anchor: Schedule Service`) is a producer-internal annotation that escaped into a renderable field. It is the field-value analogue of the document-level `<!-- METADATA -->` problem and warrants the same treatment: a small, observable prohibition list owned by `write-content` and enforced by the existing post-write deterministic gate.

The existing post-write gate is `test-content-quality` (`.claude/skills/test-content-quality/`), wired through the `content-quality-check` blueprint phase and surfaced as the `test:content-quality` package script. `SKILL.md` `## Validation Contract` explicitly hands validation of body content between frontmatter and `<!-- METADATA -->` to this gate. That is the natural home for the render-ready field check; spinning up a new `write-content/scripts/verify-*-fixtures.ts` lane and a new package script would create a parallel verification path for the same producer surface.

# Recommended Direction

Land all changes inside `write-content` plus a small extension to `test-content-quality`. No renderer cleanup. No new schema fields. No new package script.

1. Contract placement - `kit/contracts.md` + short pointer in `SKILL.md`
   - Add a new top-level section `## Render-Ready Field Contract` to `.claude/skills/write-content/kit/contracts.md`, placed adjacent to `## Unit Artifact Contract` so it reads as a peer to the existing field-level rules. The section defines:
     - The render-eligible field surface: H1 (hero), H2 section headings, `[text](href)` anchor text inside body content, CTA labels, and any field whose value is interpolated verbatim into a Section F-class component prop downstream.
     - Authoring-label prohibition: a small, named prohibition list (`Local anchor:`, `Internal anchor:`, `Anchor:`, `TODO:`, `Note to editor:`, `[Placeholder]`-style scaffolding) that must not appear inside render-eligible field values. The exact tokens should ship as a `_shared/constants/` JSON file (mirroring how `.claude/skills/_shared/constants/writer-content-attributes.json` and `.claude/skills/_shared/constants/metadata-boundary.json` already shape the markdown-leak surface) so the rule is data-owned, not skill-source-owned.
     - Slug-derivation prohibition: writers must use `inputs.primary_service`, `inputs.primary_location`, and equivalent display-label fields verbatim for headings and labels that name those entities. Writers must not derive display copy from `route`, `unit_id`, or any IA taxonomy slug segment. Title-casing a slug is forbidden as a derivation strategy for any render-eligible string.
   - Add one short paragraph to `.claude/skills/write-content/SKILL.md` `## Output -> ## Page Format`, immediately below the existing `<!-- METADATA -->` Parser-contract paragraph, that points at the new `kit/contracts.md` section. This mirrors how the document-level boundary is currently surfaced; it does not introduce a new doc-shape SKILL.md does not already use.

2. Taxonomy authority - tighten existing display fields, do not add new ones
   - In `kit/contracts.md` `## Parallel Unit Contract -> #### For unit_type: service-page | location-page (Local)`, annotate `primary_service` and `primary_location` as render-ready display labels (already-human-readable, no slug particles, no IA parent segments). Make the same tightening on the National and Ecommerce equivalents that name a primary entity (`solution_name`, `industry_name`, `product_name`, `category_name`, etc.) as they reach H1.
   - In `.claude/skills/write-content/subroutines/units/service-page.md` Step 4 (Hero Section) and Step 5 (Service Intro Section), change the H1/H2 templates so the rendered heading is interpolated verbatim from the explicit display field, e.g., `## {inputs.primary_service}` (or the unit-type analogue). Replace any wording that implies the writer may compose the heading from `route` or `unit_id`. Apply the same edit to sibling unit subroutines that emit headings naming the same entities (`units/location-page.md`, `units/solution-page.md`, `units/industry-page.md`, `units/product-page.md`, `units/category-page.md`, `units/core-pricing.md`, `units/buying-guide.md`, `units/comparison-page.md`, `units/case-study-page.md`).
   - No new `inputs.primary_*_label` field. No new prep step. `prep/extract-unit-specs.md` (`.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`) Step 3 already populates these fields from IA. The bug was that the writer ignored them.

3. Verification lane - extend `test-content-quality`, reuse `test:content-quality` script
   - Add a `render-ready-fields` rule pack to `.claude/skills/test-content-quality/` that runs against the same body region the gate already scans (frontmatter to `<!-- METADATA -->`). The pack contains two deterministic checks:
     - `authoring-label-leak`: scans render-eligible field surfaces for any prefix in the `_shared/constants/` prohibition list. Fails on match.
     - `taxonomy-particle-leak`: scans H1 and H2 lines for substrings that match `[A-Z][a-z]+\s+[A-Z][a-z]+` where the leading word is a literal title-cased IA parent slug segment present in the page's `route`. Fails on match. The check is intentionally narrow - it does not try to be a general English noun-phrase parser; it only catches the precise pattern that produced the seed bug (the parent segment of the route appears verbatim, title-cased, in the H1/H2).
   - Add fixtures under `.claude/skills/test-content-quality/test/render-ready-fields/`: `pass/`, `fail-authoring-label/`, `fail-taxonomy-particle/`, and `pass-h1-equals-primary-service/`. Each fixture is a self-contained markdown page that exercises one outcome.
   - Wire the new rule pack into the existing `test/run-fixtures.ts` so it runs as part of `bun run test:content-quality`. No new top-level script. The pack inherits `framework:verify` coverage because `test:content-quality` is already a dependency.
   - Update `.claude/docs/reference-index.md` only for added files (the new constants JSON, any new library folder, and the new fixture tree). Touch the `test-content-quality` row's Purpose to mention the render-ready-fields pack inline.

# Risks

- IA display-label coverage gap. The position assumes that for every page kind that emits a render-eligible heading naming a primary entity, the IA already produces a display label that `prep/extract-unit-specs.md` populates into `inputs.primary_*` (or the unit-type analogue). If a page kind currently leaves a primary-entity display field empty or sources it from a slug, this issue silently expands into `arch-create-ia` territory. Mitigation: implementation must inventory each affected unit subroutine and confirm the display field is populated end-to-end against a representative `local-business-website` fixture before declaring the leak closed. If any gap is found, the implementation scope must surface it and halt rather than backfill from `route` defensively.
- Prohibition-list drift. A static authoring-label prohibition list is only as strong as the tokens it lists. Future writers may invent new annotation prefixes that bypass the regex. Mitigation: ship the list in `_shared/constants/` so it can grow without touching skill source; document that adding a new prohibited token is a one-line PR not a contract change.
- Taxonomy-particle false positives. A narrowly scoped H1/H2 scan that flags `<title-cased-route-parent-segment><space>...` will correctly catch `Services Drain Cleaning`, but may incorrectly flag pages whose legitimate H1 happens to start with the same word as the IA parent slug (a service page in `/services/` whose primary service is literally `Services`-something, or a location page where the city name matches a parent slug). Mitigation: the check is scoped to the parent slug segment only (not arbitrary words), and the fixtures must cover one ambiguous case to lock the behavior.
- `test-content-quality` ownership scope. Extending the gate with a render-ready pack widens the gate's conceptual surface from voice/AI-tells to producer-output-cleanliness. Mitigation: keep the new pack named distinctly (`render-ready-fields`) so it is not conflated with humanizer-contract rules; document the scope split inside `test-content-quality/SKILL.md`.
- Reference-index churn vs. scope discipline. The plan's `Inputs Reviewed` already constrains the surfaces. Implementation must resist promoting the prohibition list into a broader "render contract" surface that ends up adding cross-skill rules.

# Simpler Alternative

If implementation finds the test-content-quality extension too heavy for the observed bug, the minimum viable subset is:

- Keep change (1) and change (2) exactly as recommended (contract section + unit-writer template tightening). These are pure documentation/contract changes and close the source of the bug at the producer.
- Replace change (3) with a much narrower static scan: a single bun script in `write-content/scripts/verify-render-ready-fields.ts` that takes a page file path and asserts neither leak class is present, plus two fixtures (`fail-authoring-label.md`, `fail-taxonomy-particle.md`) and one pass fixture. Do not wire it into `framework:verify`; document it as a debugging aid the operator can run on a single page when investigating a render bug.

This trades systemic enforcement for less new surface area. It is acceptable only if a future enforcement lane is explicitly accepted as out of scope. The recommended direction is preferred because it closes the loop deterministically and uses the existing post-write gate rather than creating a parallel one.

# Checklist

Planning decisions to lock before synthesis:

- [ ] Confirm contract placement: full section in `kit/contracts.md` plus short pointer in `SKILL.md` `## Page Format`, matching the existing `<!-- METADATA -->` two-surface idiom. Reject the "Universal-Rule-style row" framing because `SKILL.md` does not use Universal Rules vocabulary.
- [ ] Confirm taxonomy authority: tighten existing `inputs.primary_service` / `inputs.primary_location` (and unit-type analogues) as render-ready display labels; forbid derivation from `route` or `unit_id`; do NOT add new `inputs.primary_*_label` fields and do NOT add a new prep step.
- [ ] Confirm verification lane: extend `test-content-quality` with a `render-ready-fields` rule pack and fixtures; reuse the existing `test:content-quality` package script; no new top-level package script.
- [ ] Confirm authoring-label prohibition list location: `_shared/constants/<name>.json`, with a starter list `Local anchor:`, `Internal anchor:`, `Anchor:`, `TODO:`, `Note to editor:` (open to one round of refinement against the actual seed evidence).
- [ ] Confirm taxonomy-particle check shape: H1/H2 lines only; matches only the title-cased parent slug segment from the page's own `route`; one ambiguous fixture required.

Implementation pre-input the planning brief should hand down:

- [ ] List of unit subroutines that emit render-eligible headings naming a primary entity: `units/service-page.md`, `units/location-page.md`, `units/solution-page.md`, `units/industry-page.md`, `units/product-page.md`, `units/category-page.md`, `units/core-pricing.md`, `units/buying-guide.md`, `units/comparison-page.md`, `units/case-study-page.md`. Implementation must walk each one and apply the H1/H2 verbatim-interpolation rule.
- [ ] IA display-label coverage check: before declaring the leak closed, run a representative `local-business-website` blueprint walk and confirm that every page kind's primary-entity field is populated from IA with a display-ready string. Halt on any gap rather than backfilling defensively.
- [ ] Reference-index update list: any new `_shared/constants/` JSON file, any new fixture tree under `test-content-quality/test/render-ready-fields/`, and the `test-content-quality` row Purpose annotation.
- [ ] Regression preservation: the `<!-- METADATA -->` document-level boundary, the existing `CANONICAL_SOURCE_VIOLATION` refusal pattern in `prep/extract-unit-specs.md` Step 2.6b, the existing canonical-section framing emission in Step 2.6c, and the existing humanizer-validator rules must all continue to pass against the same fixture set after the new pack lands.

## Rebuttal Addendum

Codex's independent position and mine converge on the structural shape: contract section in `kit/contracts.md` with a short pointer in `SKILL.md`, producer-side enforcement, no renderer cleanup, no consumer data sweep, and fixture coverage that fails deterministically on both observed leak classes. Two real forks remain plus one concession.

### Fork 1 - Verification lane: extend existing gate vs. add `write-content`-owned verifier

Codex argues for a `write-content`-owned fixture/check, justifying it with "`write-content` currently has no content-shape verifier primitive beyond unrelated competitor metrics" (`codex.md` line 13). That framing is scoped to the `write-content/scripts/` folder, but the framework contract for content-shape verification lives one folder over. `SKILL.md` line 442 reads: "Written page markdown is deterministically checked by the `content-quality-check` blueprint phase after `content-writing-verify` and before design work begins. That phase runs `test-content-quality`, which uses `.claude/skills/_shared/libraries/humanizer-validator/` to validate only body content between YAML frontmatter and `<!-- METADATA -->`." (`.claude/skills/write-content/SKILL.md`). That is exactly the body region where both seed leaks surface, and `test-content-quality` is exactly the existing content-shape verifier primitive Codex's framing misses.

Standard Review Sequence requires reusing or reshaping what the host codebase provides rather than introducing parallel paths. A new `write-content/scripts/verify-render-ready-fields.*` plus a new fixture root plus a new package script would create a second post-write content-shape gate for the same producer surface, with parallel runner code, parallel fixture conventions, and parallel registration in `framework:verify`. The `test-content-quality` row in `package.json` (line 23) is already wired into `framework:verify` (line 36); extending its rule pack costs zero new top-level script and inherits whole-framework regression coverage automatically.

The only condition under which Codex's lane wins is if `test-content-quality` cannot host a producer-output-cleanliness pack alongside its existing humanizer/paragraph packs. Nothing in `test-content-quality/SKILL.md` (`.claude/skills/test-content-quality/SKILL.md`) makes that pack incompatible: the gate already runs `validation/run-content-quality` against `deliverable_dir`, already emits grouped reports per file with line numbers and excerpts, and already blocks downstream phases. A `render-ready-fields` rule pack scoped to H1/H2 lines and anchor-text spans inside the same body region fits the existing primitive directly.

Recommendation stands: extend `test-content-quality`.

### Fork 2 - Slug-to-display: forbid derivation vs. allow derivation with a stripping rule

Codex preserves a derivation lane: "Where derivation is unavoidable, it must be based on the IA page taxonomy: strip the parent route family (`services`, `locations`, `service-areas`, etc.) before title-casing." (`codex.md` line 11). That keeps the foot-gun that produced the seed bug. The unit spec already carries `inputs.primary_service`, `inputs.primary_location`, and the unit-type analogues; `prep/extract-unit-specs.md` Step 3 populates them from IA. The seed leak `Services Drain Cleaning` did not occur because derivation lacked a stripping rule - it occurred because the writer derived from `route` when `inputs.primary_service` was sitting right there in the spec.

A derivation lane with a stripping rule says to the next writer: "deriving from `route` is fine, you just have to remember to strip the parent." A forbid-derivation rule says: "use the explicit display field; if it is missing, that is a prep failure to surface, not a derivation prompt to engineer around." The second framing is consistent with the existing `prep/extract-unit-specs.md` Step 2.6b `CANONICAL_SOURCE_VIOLATION` refusal pattern, which already treats missing IA-owned data as a fail-fast prep error rather than a writer fallback opportunity.

The IA-display-label coverage gap I flagged as a risk (claude.md Risks #1) is the right place to handle the "what if the display field is missing" case. Implementation must inventory each affected unit subroutine and confirm the display field is populated end-to-end. Any gap halts the issue rather than backfilling defensively. Codex's stripping rule is the defensive backfill the risk section already rejects.

Recommendation stands: forbid derivation from `route` / `unit_id` for any render-eligible string; require verbatim interpolation from the canonical display field; halt on missing display fields rather than engineering a stripping fallback.

### Fork 3 - Concession: rule generality framing

Codex's risk #1 ("A useful verifier should encode the field class and derivation rule, not just a blacklist for `Local anchor:` and `Services `") is correct as stated, and my position already honors it - the contract section in `kit/contracts.md` carries the general rule (field class + derivation rule); the `_shared/constants/<name>.json` prohibition list is concrete data for the `authoring-label-leak` check, not the contract itself; the `taxonomy-particle-leak` check is parameterized by the page's own parent slug segment rather than hardcoding `Services`. The two positions are aligned here. No change needed.

### Fork 4 - Writer-as-IA risk

Codex's risk #2 ("making the writer responsible for IA decisions") is also correct, and my position is stronger on this than Codex's: by forbidding derivation entirely (not just adding a stripping rule), the writer never has to reason about taxonomy at all. The writer reads `inputs.primary_service` and writes it. Codex's stripping rule asks the writer to know which route segments are IA parent families - a smaller version of the same IA-reasoning burden Codex's risk warns against.

### Synthesis-ready summary

Convergence: contract surface (`kit/contracts.md` + `SKILL.md` pointer), producer-side enforcement, fixture trio (pass / fail-authoring-label / fail-taxonomy-particle), no renderer cleanup.

Real forks for synthesis to resolve: (a) verification lane - extend `test-content-quality` (Claude) vs. new `write-content`-owned verifier (Codex); (b) slug-to-display - forbid derivation (Claude) vs. allow derivation with stripping rule (Codex). Both forks should resolve toward Claude on host-codebase evidence: `SKILL.md` `## Validation Contract` for fork (a) and the existing canonical-source-refusal pattern in `prep/extract-unit-specs.md` Step 2.6b for fork (b).

## Rebuttal Of Rebuttal Addendum

Codex's rebuttal addendum moves four items into convergence and raises three sharpening qualifications. Three of those qualifications I accept and integrate; one I reject because it relocates, one boundary up, the same backfill posture that produced the seed bug.

### Convergence acknowledgments

Codex now agrees that:

- Verification placement extends `test-content-quality` rather than adding a parallel `write-content/scripts/verify-render-ready-fields.*` lane (settles Fork 1 in favor of the recommendation).
- The contract follows the existing two-surface `kit/contracts.md` + `SKILL.md` page-format idiom, not a separate "Universal Rule" shape.
- Unit writers must not derive render-eligible copy from `route` or `unit_id` when `inputs.primary_service`, `inputs.primary_location`, or an analogue exists (settles the writer-boundary half of Fork 2).
- Renderer cleanup, consumer data repair, and blanket blueprint rewalks stay out of the implementation contract.

Those four items lock for synthesis.

### Concession 1 - Prep contract surface (`extract-unit-specs.md` Step 3 wording)

Codex correctly observes that the live `prep/extract-unit-specs.md` Step 3 template writes `primary_service: "[value]"` under a heading labeled "Service being described" with no render-ready display-label invariant attached. My recommendation's `## Recommended Direction` change (2) tightened the contractual definition of these fields in `kit/contracts.md`, but did not explicitly tighten the corresponding population-site wording in `prep/extract-unit-specs.md`. That is a real gap in my recommendation as written.

Concession: the merged plan tightens both surfaces. `kit/contracts.md` defines `inputs.primary_service` / `inputs.primary_location` and unit-type analogues as render-ready display labels; `prep/extract-unit-specs.md` Step 3 wording is updated to match - the field's purpose line is changed from "Service being described" to a render-ready display label, and the source-projection rule is made explicit (sourced from IA's editorial display label, not the route slug or unit identifier).

This is a clarification edit at the existing population site, not a new prep step. My original "do NOT add a new prep step" framing stands; Codex's critique that the framing was *too quiet* about updating Step 3's existing wording is accepted, and the merged-plan checklist names `prep/extract-unit-specs.md` Step 3 as an explicit edit target alongside `kit/contracts.md`.

### Concession 2 - Implementation blast radius (unit subroutine inventory)

Codex's framing is correct: my checklist item listing ten unit subroutines reads as a pre-authorized rewrite list. The intent was a walk-and-inspect list, not a walk-and-edit list. The merged-plan implementation contract should: (a) inspect each unit subroutine listed; (b) apply the verbatim-interpolation rule only where a unit actually emits a render-eligible heading, link label, CTA label, anchor label, or section label from an entity identifier; (c) leave subroutines untouched that do not emit such surfaces. Concession accepted; the checklist phrasing tightens for synthesis.

### Concession 3 - Verifier rule scope tied to render-eligible field class

Codex argues against turning the taxonomy-particle check into a "broad English-heading heuristic." The mechanical predicate I proposed is already narrow - it matches only when the leading word of an H1/H2 is a literal title-cased segment of the page's own `route` - but Codex is right that the *surfaces* the check applies to should be scoped to render-eligible fields per the new contract section, not to every H1/H2 line in the body.

Concession: the merged-plan verifier scopes both checks to the render-eligible field class defined in `kit/contracts.md` `## Render-Ready Field Contract`. The `authoring-label-leak` check scans values in that class for prohibition-list prefixes; the `taxonomy-particle-leak` check scans values in that class for the literal title-cased parent-slug segment from `route`. Both checks remain deterministic, narrowly parameterized by the page's own data, and explicitly not a general English noun-phrase analyzer.

### Disagreement - Prep-boundary fallback ("normalize once" stripping rule)

Codex's revised position: "If prep's authoritative IA source exposes only a route-like token for an entity, prep may normalize it once under a documented IA-parent stripping rule before writing `inputs.primary_service`; if prep cannot prove the source is the entity display name, it should fail the unit spec rather than ask the writer to engineer around it."

The "or fail the unit spec" clause is the right outcome and matches the no-fallback posture. The "may normalize it once under a documented IA-parent stripping rule" clause is not - it is the same defensive backfill rejected at the unit-writer boundary, transplanted to the prep boundary. The argument against the writer-side stripping rule applies symmetrically: a "normalize once at prep" lane tells the next prep author "deriving from a slug is fine, you just have to strip the parent and title-case it correctly." That is the foot-gun the seed bug exposed. Relocating it from the unit boundary to the prep boundary does not close it; it moves it one layer up where the verifier cannot see it (the verifier runs against rendered markdown, not against unit-spec generation).

The clean producer-side rule is symmetric across boundaries: render-eligible display labels must come from an IA source that already emits display copy. If they do not, the producer fails fast. The existing `prep/extract-unit-specs.md` Step 2.6b `CANONICAL_SOURCE_VIOLATION` refusal pattern is the precedent: when IA-owned data is missing or unsuitable, prep halts rather than recovers. Extending that same refusal posture to display-label coverage is the consistent contract; introducing a one-shot stripping lane at prep breaks the pattern.

The merged plan should therefore: at the prep boundary, require `inputs.primary_service` / `primary_location` / entity-name fields to be sourced from an IA editorial display label; if the IA source supplies only a slug or route token, halt with a render-ready violation modeled on `CANONICAL_SOURCE_VIOLATION`; do not normalize, do not title-case, do not strip. The IA-display-label coverage gap I flagged as Risk #1 in my independent position is the surface where this halt manifests. If implementation discovers a page kind whose IA source is in fact slug-only today, that is an IA contract correction (in `arch-create-ia`) to surface and resolve, not a prep-side normalization to engineer.

### Synthesis-ready merged plan (revised)

Convergence items locked:

- Contract section in `kit/contracts.md` plus short pointer in `SKILL.md` `## Page Format` (two-surface idiom).
- Tighten `kit/contracts.md` to label `inputs.primary_service` / `primary_location` and unit-type analogues as render-ready display labels.
- Tighten `prep/extract-unit-specs.md` Step 3 wording to make the render-ready display-label invariant explicit at the population site (concession to Codex; clarification edit, not new step).
- Forbid unit-writer derivation from `route` / `unit_id` for render-eligible strings.
- Extend `test-content-quality` with a `render-ready-fields` rule pack; reuse `bun run test:content-quality` and `framework:verify`; no new top-level script.
- Scope both checks to the render-eligible field class per the contract section (concession to Codex on framing).
- Inspect-then-edit posture across unit subroutines: edit only those emitting render-eligible entity-named surfaces (concession to Codex on blast radius).
- `_shared/constants/<name>.json` prohibition list iff both validator and contract consume it (matches Codex's qualification).

Open item carried into synthesis:

- Prep-boundary fallback: my recommendation forbids normalization at prep (halt on slug-only IA source, modeled on `CANONICAL_SOURCE_VIOLATION`); Codex's revised position permits a documented one-shot IA-parent stripping rule before halt. Synthesis should adopt the halt-only posture for consistency with the established producer-side refusal precedent and the symmetry argument against backfill at any boundary.

## Addendum Log

- (initial) Placeholder file created during real issue creation.
- (initial independent planning position) Claude wrote first independent planning position grounded in `.claude/docs/reference-index.md`, `.claude/skills/write-content/SKILL.md`, `.claude/skills/write-content/kit/contracts.md`, `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`, `.claude/skills/write-content/subroutines/units/service-page.md`, `.claude/skills/_shared/subroutines/conventions/deliverable-metadata-boundary.md`, `.claude/docs/canonical-data-sources.md`, and the host-codebase `package.json` script registry. Source seed file `issues/P-draft-render-ready-producer.md` referenced by `plan.md` was not present in this worktree; position was written from `plan.md` plus live framework surfaces only.
- (planning rebuttal addendum) Claude wrote rebuttal addendum against Codex's independent planning position, grounded against `.claude/skills/write-content/SKILL.md` line 442 (Validation Contract delegating body-content validation to `test-content-quality`), `.claude/skills/test-content-quality/SKILL.md` (gate identity and dispatch surface), `package.json` lines 23 and 36 (existing `test:content-quality` script wired into `framework:verify`), and `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (existing `CANONICAL_SOURCE_VIOLATION` refusal pattern). Two real forks remain for synthesis (verification lane and slug-derivation strategy); Codex's risk framings on rule generality and writer-IA burden were conceded and shown to be already honored or strengthened by Claude's position.
- (planning rebuttal-of-rebuttal addendum) Operator explicitly invoked deeper-debate round per the Standard Review Sequence's "do not create rebuttal-of-rebuttal loops unless the user explicitly asks for a deeper debate" exception. Claude answered Codex's rebuttal addendum: accepted Codex's convergence on verification placement, two-surface contract idiom, unit-writer derivation ban, and out-of-scope items; conceded three sharpening points (prep Step 3 wording tightening, inspect-vs-edit unit blast radius, verifier-scope tied to render-eligible field class); held the line against Codex's revised "prep may normalize once under a stripping rule" lane, arguing it relocates the same backfill foot-gun one boundary up and that the symmetric no-fallback posture is consistent with the existing `CANONICAL_SOURCE_VIOLATION` refusal pattern at `prep/extract-unit-specs.md` Step 2.6b. One open item remains for synthesis to adjudicate (prep-boundary halt-only vs. normalize-once).
