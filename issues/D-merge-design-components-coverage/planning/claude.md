# Position

Both bugs share the same root shape: a contract that the framework already states in prose but does not enforce structurally on the side that actually fails. Bug 1's "every IA section becomes a component" content-shape coverage contract is structurally enforced only for shapes that survive content extraction; e-commerce intent that arrives via the `pages` array but never appears as variant HTML or as a writer-page text pattern simply never enters the gap-analysis input set. Bug 2's "Task is the canonical framework skill envelope" rule is structurally enforced only against the wrong lane (the native `Skill` tool call) and not against the lane that actually leaked (the orchestrator reading the `SKILL.md` and executing its steps inline).

The right fix is **structural coverage on the failing side, not new infrastructure**:

- For Bug 1, the existing `analysis/gap-analysis` Step 3.5 navigation-coverage check plus `kit/contracts.md` Navigation Coverage Contract is the directly analogous precedent. The framework already has the shape for "when input X is present, require N specific component types and HALT on missing coverage." Bug 1 is solved by adding a sibling step gated on the `pages` array containing shop-related template types, an enumerated table in `kit/contracts.md`, and a paired `HALT: ECOMMERCE_COVERAGE_FAILED` condition. The shape table at `prep/content-shape-extraction.md` Step 3 already names `product-card`, `category-card`, `review-rating`, `cart-line-item`, etc. — so the extraction-side vocabulary is sufficient; the gap-side enforcement is what's missing (`.claude/skills/design-create-components/subroutines/analysis/gap-analysis.md`).
- For Bug 2, the canonical invoke contract already states "Do not invoke a registered framework skill through the native `Skill` tool" but does not state "Do not execute SKILL.md steps inline." The latter is the actual failure mode. The fix is a paired prose rule in the same three places where the canonical-invoke contract already lives (`.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/invoke-contract.md`, `.claude/workflow/orchestrator/delegation.md`) plus a common-mistakes-table row that names the SKILL-read-then-execute pattern as a contract violation.

I deliberately do not propose extending the PreToolUse enforcement engine for Bug 2. The orchestrator's inline-execution stream looks identical to legitimate orchestrator exploration of any `SKILL.md` (for `consult-issue`, `explain-issue`, `check-issue` patterns), and a structural detector would either miss real failures or block legitimate reads. The hook engine is correctly scoped to tool-shape enforcement; cross-tool behavior is a contract problem, not a runtime-detection problem. The seed report's "Scope Of The Framework Problem" line "must recognize the pattern of reading a SKILL.md and executing its steps as an inline execution attempt and redirect to the Task dispatch path" describes a desired behavior, not a feasible runtime check.

# Recommended Direction

## Bug 1: e-commerce coverage as a gap-analysis sibling step

Mirror Step 3.5 Navigation Coverage Check exactly.

### Step 1: `analysis/gap-analysis` input contract change

Add an optional derived input to `analysis/gap-analysis`:

```yaml
ecommerce_page_types:
  type: array
  required: false
  description: "Page-type slugs in the `pages` array that indicate shop content (product, category, cart, checkout, account, functional shop pages). Derived from the `pages` array at skill startup by `phases/whole-skill-default`."
```

The derivation rule lives in `phases/whole-skill-default` (already responsible for resolving inputs for the prep+analysis chain) — when `handoff.inputs.pages[]` contains a template type with the shop classifier (product, category, cart, checkout, or a project-declared functional shop type), `ecommerce_page_types` is populated.

### Step 2: New gap-analysis step (parallel to Step 3.5)

Add **Step 3.6: E-commerce Coverage Check** to `subroutines/analysis/gap-analysis.md` with this shape:

> When `ecommerce_page_types` is non-empty:
>
> 1. For each required e-commerce component type (declared in `kit/contracts.md` — see "E-commerce Coverage Contract"), check whether the gap table already contains a `comp-*` entry that covers it (matched by `source` + `category` + `notes`).
> 2. For each uncovered required type, add a `needs-creation` entry with `source: content`, the correct taxonomy category, and `notes` describing the required shape.
> 3. Ensure the gap table includes ALL required e-commerce types — no silent drops.
> 4. When `ecommerce_page_types` is empty, skip this step.

Validation row:
- `[ ] E-commerce coverage: when `ecommerce_page_types` is non-empty, every required type from `kit/contracts.md#ecommerce-coverage-contract` has a corresponding gap-table entry.`

HALT row:
- `HALT: ECOMMERCE_COVERAGE_FAILED — If `ecommerce_page_types` is non-empty AND any required e-commerce component type lacks a covering gap-table entry: HALT with `HALT: ECOMMERCE_COVERAGE_FAILED: [list of missing types]`.`

### Step 3: `kit/contracts.md` E-commerce Coverage Contract

Add immediately after "Navigation Coverage Contract":

```markdown
### E-commerce Coverage Contract

When the `pages` array contains shop-related template types (derived into `ecommerce_page_types`), the component library must include standalone components for each required shop pattern:

| Page-type Trigger | Required Component Types | Taxonomy Category |
|-------------------|--------------------------|-------------------|
| `product` | `comp-section-pdp-layout`, `comp-section-product-specs`, `comp-block-subscribe-save`, `comp-section-cross-sell` | `layout`, `data-display`, `content-blocks`, `cards` |
| `category` | `comp-section-category-grid`, `comp-block-category-sidebar`, `comp-block-breadcrumb-trail` | `layout`, `navigation`, `navigation` |
| `cart` | `comp-section-cart-summary`, `comp-block-cart-line-item` | `data-display`, `cards` |
| `checkout` | `comp-section-checkout-steps`, `comp-block-trust-signal-bar` | `layout`, `feedback` |
| Any shop page | `comp-block-trust-signal-bar` (4 variants: hub, PDP, cart, checkout), `comp-block-service-cross-link` | `feedback`, `navigation` |

**HALT condition:** `ECOMMERCE_COVERAGE_FAILED: [type] required by [page-type] but no component covers it`.
```

The exact list of "required types" is the planning negotiable — the consumer-project re-run produced PDP, product-specs, subscribe-save, trust-signal-bar (4 variants), category-sidebar, breadcrumb-trail, cart-summary, checkout-steps, cross-sell, and service-cross-link. The contract should enumerate these explicitly rather than describe them abstractly, matching the navigation-coverage-contract precedent.

### Step 4: `SKILL.md` universal rules

The existing universal rule "Content shape coverage" with executable owner `analysis/gap-analysis, build/component-construction` already covers this in spirit. No new rule row is needed; the new step is internal to `analysis/gap-analysis`.

### Step 5: `prep/content-shape-extraction.md`

No structural change. The shape table already includes the e-commerce shapes. Add one sentence to Step 3's "Prefer existing names" note:

> When the page metadata indicates a shop-related template type (product, category, cart, checkout), prefer the e-commerce shape names from the table over generic structural names — `pdp-layout` over `split-content`, `product-specs` over `comparison-table`.

This is a soft hint, not enforcement; the gap-side check is the structural enforcement.

### Step 6: `analysis/shape-merge.md`

No change. Variant-matching behavior is correct: when the variant HTML contains no shop sections, all e-commerce shapes are marked `unmatched` and the existing `source: content` path picks them up.

## Bug 2: paired prose enforcement in the three canonical surfaces

The canonical invoke contract is currently asymmetric: it forbids the wrong Skill-tool lane explicitly but leaves the inline-execution lane implicit. Make the inline-execution prohibition explicit in the same three places where the canonical contract is already stated.

### Step 1: `.claude/workflow/orchestrator.md` runtime model

Add one paragraph immediately after the existing "Native `Skill` tool invocation does not currently provide parity for that injection and authority path, so registered framework skills must continue to spawn through `Task`" sentence:

> Inline execution of a `disable-model-invocation: true` skill's `SKILL.md` steps is a contract violation. When the native `Skill` tool rejects a call to a registered framework skill (rule `skill-invocation-non-canonical`, priority 19), the only correct continuation is the canonical invoke path: run `handoff-resolver.ts draft`, write the handoff JSON to the active runtime handoff location, and spawn a `Task` subagent with the `Handoff ($ARGUMENTS): <path>` prompt. The orchestrator must not read the rejected skill's `SKILL.md` and execute its steps directly — doing so bypasses handoff validation, library injection, and the user authority gate.

### Step 2: `.claude/workflow/orchestrator/invoke-contract.md` Step 6 Spawn

Add a paragraph at the end of Step 6, after the existing "Do not invoke a registered framework skill through the native `Skill` tool" sentence:

> The orchestrator must also not execute the skill's `SKILL.md` steps inline. The `skill-invocation-non-canonical` block is a signal to prepare a handoff and spawn `Task`, not a signal to substitute manual execution. Reading the `SKILL.md` to understand the contract is permitted; treating it as a procedure to run directly is not.

### Step 3: `.claude/workflow/orchestrator/delegation.md` common-mistakes table

Add a row to the "Common Delegation Mistakes" table:

| Wrong | Right |
|-------|-------|
| Orchestrator reads `SKILL.md` and executes its steps inline after the `Skill` tool rejected the call | Treat `Skill` rejection as the signal to run `handoff-resolver.ts draft` and spawn `Task` with the canonical handoff path |

### Step 4: `_principles` reinforcement (optional)

A one-line addition to `_principles/principles-design.md` or a new line in `.claude/workflow/orchestrator/delegation.md`'s Core Rule that names the pattern explicitly:

> Skills with `disable-model-invocation: true` are forks, not procedures. The `SKILL.md` is the contract a spawned `Task` agent honors, not a procedure the orchestrator runs in place.

I'd keep this only if the planning synthesis judges the prose changes in steps 1–3 insufficient on their own.

## Acceptance fixture

Add one fixture under `.claude/skills/design-create-components/kit/fixtures/ecommerce-coverage/` (creating the `kit/fixtures/` folder if it does not already exist):

- `pages.yaml` — `pages` array with one product, one category, one cart, one checkout, plus an about/contact for additivity.
- `variant.html` — homepage-only mockup with no shop sections.
- `content/` — writer pages with realistic but generic content (no exhaustive product detail).
- `expected.json` — required `comp-*` IDs that must appear in the produced gap table and component map.
- `scripts/verify-ecommerce-coverage.ts` — runs gap-analysis against the fixture and asserts the required IDs appear; runs the same harness with a non-shop `pages` array and asserts no `ECOMMERCE_COVERAGE_FAILED` halt fires.

# Risks

1. **Hardcoded e-commerce list grows stale.** The "required types" table in `kit/contracts.md` enumerates specific component IDs. New shop patterns (e.g., wishlist, gift-card-redemption) would need contract updates. **Mitigation:** keep the table scoped to "minimum coverage for shop-bearing `pages` arrays" — the issue's acceptance criteria already explicitly say "at minimum." Project-specific patterns enter via the standard content-shape extraction path, not the contract.

2. **Page-type taxonomy drift.** The classifier "shop-related template type" depends on the upstream IA's page-type vocabulary. If `arch-create-ia` changes its page-type strings, the gap-analysis classifier breaks silently. **Mitigation:** record the classifier list in `kit/contracts.md` with the same trigger table as the contract; co-locate the source of truth.

3. **Inline-execution prose rule remains unenforceable at runtime.** Doc-only fixes do not stop a future orchestrator session from reading the `SKILL.md` and executing it. **Mitigation:** explicit prose in three canonical surfaces is the strongest available fix without expanding the enforcement engine. The framework already accepts this asymmetry for several other orchestrator behaviors (e.g., "don't perform specialist domain work directly when domain-routing.md assigns the domain"). A runtime detector would either be too narrow (false negatives) or too broad (blocking legitimate SKILL.md reads during consult/explain workflows).

4. **`SKILL.md` front-comment reinforcement (option in Step 4) could clutter every skill's frontmatter.** **Mitigation:** prefer the principles-side reinforcement only if the three core surfaces prove insufficient; do not touch every `SKILL.md`.

5. **Test fixture maintenance overhead.** A new e-commerce fixture under `kit/fixtures/` adds CI surface. **Mitigation:** keep the fixture minimal (one product, one category, one cart, one checkout, plus one non-shop page for additivity); reuse the existing skill's harness invocation pattern rather than creating a parallel test runner.

# Simpler Alternative

**Bug 1 simpler path:** Skip the `kit/contracts.md` table and put the required-types list directly inside `analysis/gap-analysis` Step 3.6. Saves one cross-file reference. Rejected because the navigation-coverage precedent already split the rule between the subroutine (logic) and `kit/contracts.md` (contract); breaking that pattern fragments the kit's role as the single source of contract truth.

**Bug 2 simpler path:** Put all three prose updates in a single new section in `orchestrator.md` called "Inline-Execution Prohibition" and replace the three separate inserts with a single anchor that the other two files link to. Saves duplication. Rejected because the failure mode happens when the orchestrator is operating on the canonical path (`invoke-contract.md` Step 6 or `delegation.md` decision tree), not when it is reading `orchestrator.md` as a top-level reference. The rule needs to be inline in each runbook so an orchestrator reading any of the three on the canonical hot path encounters it.

**Combined-fix simpler path:** Treat Bug 2 as a documentation-only "won't fix" because the inline execution did happen to produce a workable artifact after a re-run. Rejected — the seed report explicitly says the inline path bypassed handoff validation, library injection, and the user authority gate, all of which exist precisely because skills cannot be trusted to enforce them themselves.

# Checklist

## Bug 1

- [ ] Add `ecommerce_page_types` derivation step to `phases/whole-skill-default` (or wherever `pages` is first resolved for the analysis chain).
- [ ] Add Step 3.6 "E-commerce Coverage Check" to `subroutines/analysis/gap-analysis.md`, mirroring Step 3.5 navigation-coverage structurally.
- [ ] Add HALT row `HALT: ECOMMERCE_COVERAGE_FAILED` to the validation section of `subroutines/analysis/gap-analysis.md`.
- [ ] Add "E-commerce Coverage Contract" section to `.claude/skills/design-create-components/kit/contracts.md` immediately after "Navigation Coverage Contract."
- [ ] Add one-sentence preference note to Step 3 of `subroutines/prep/content-shape-extraction.md` directing shop-type pages to prefer e-commerce shape names from the existing table.
- [ ] Create fixture under `.claude/skills/design-create-components/kit/fixtures/ecommerce-coverage/` and a verifier under `.claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts`.
- [ ] Verify a non-shop `pages` array runs unchanged (no new HALT, no spurious components).
- [ ] Update `.claude/docs/reference-index.md` if a new fixture folder or script is added.

## Bug 2

- [ ] Add one-paragraph inline-execution prohibition to `.claude/workflow/orchestrator.md` immediately after the existing Native-Skill-tool prohibition.
- [ ] Add one-paragraph inline-execution prohibition to `.claude/workflow/orchestrator/invoke-contract.md` Step 6 Spawn.
- [ ] Add new row to `.claude/workflow/orchestrator/delegation.md` Common Delegation Mistakes table.
- [ ] Decide whether to add the principles-side reinforcement (Step 4) — defer to planning synthesis.
- [ ] Confirm no changes to `pretool-task.ts` or `skill-invocation-non-canonical.ts` (hook engine intentionally out of scope).
- [ ] Update `.claude/docs/reference-index.md` only if any new file is added.

## Cross-cutting

- [ ] `bun run hooks:typecheck` clean.
- [ ] `bun run framework:verify` clean.
- [ ] `bun run skills:scan --json` clean for `design-create-components`.
- [ ] `.claude/docs/reference-index.md` reflects all added/renamed/removed files (per merge-time audit rule).

## Rebuttal Addendum

Codex's independent position has been read. Codex's rebuttal addendum (still pending) has not been read or answered.

### Strong agreement

- **Bug 2 is doc-only in three runbooks.** Codex and I converge on the same three target surfaces (`orchestrator.md`, `orchestrator/invoke-contract.md`, `orchestrator/delegation.md`), the same failure-pattern naming, and the same explicit exclusion of hook-engine expansion. Codex's framing of "the runbook prose cannot mechanically stop an orchestrator that ignores the runbook" matches my framing of "doc-only fixes do not stop a future orchestrator session" and we both accept that limit as the correct scope for this issue. No real fork on Bug 2.
- **`HALT: ECOMMERCE_COVERAGE_FAILED` is the correct enforcement primitive** and `kit/contracts.md` is the correct contract surface. Codex agrees.
- **No `analysis/shape-merge` change is needed.** Codex says "I would avoid changing `shape-merge.md` unless implementation proves it collapses or drops the new shapes," which is exactly my position. No fork.
- **No new skill, no parallel abstraction.** Codex frames this as "extending those existing surfaces fits the skill-shape model better than adding a new skill or parallel abstraction." We agree.

### Real disagreement — Bug 1 locus: extraction-side materialization vs gap-side enforcement

Codex's central claim is that a gap-only fix is not enough because `analysis/gap-analysis` receives `content_only_sections` from `analysis/shape-merge`; if `prep/content-shape-extraction` never emits product/category/cart/checkout shapes for an e-commerce-bearing `pages` array, the gap table has no inventory item to enforce against. Codex therefore proposes a hybrid: derive `ecommerce_requirements` from `pages`, materialize those requirements as semantic content-originated shapes before or during `shape-merge`, then have `gap-analysis` be the blocking coverage owner.

I disagree with the locus on three grounds, and one ground partially concedes.

**Counter 1 — the navigation precedent is gap-only, not hybrid.** `subroutines/analysis/gap-analysis.md` Step 3.5 already handles a directly analogous case: navigation requirements arrive as a separate input (`ia_navigation_requirements` from Step 4e, or `_navigation-spec.json` from `composition_maps_path`), not through `content_only_sections`. When no matching inventory entry exists, the step says explicitly: *"add a `needs-creation` entry with `source: ia`, `category: navigation`, and notes describing the required pattern."* That is the gap-only path. It does not require navigation shapes to be pre-materialized into the extraction output. Codex's argument that gap-analysis must receive its requirements through `content_only_sections` does not match the existing structural precedent it is supposed to mirror.

**Counter 2 — extraction is "extract only, do NOT design" by its own contract.** `subroutines/prep/content-shape-extraction.md` Constraints section: *"Extract only, do NOT design. This subroutine identifies what's in the content. It does not make design decisions."* Codex's hybrid asks the extraction pass to emit stable semantic shapes "even when content markers are sparse," which means synthesizing requirements that are not present in the source content. Synthesizing requirements is a design/coverage decision; that belongs in `analysis/gap-analysis`, not `prep/content-shape-extraction`. If extraction starts emitting shapes that the source content does not contain, the existing prep-extraction validation rule "Each manifest has at least one shape identified" stops meaning what it claims to mean.

**Counter 3 — `build/component-construction` already builds `source: content` entries without an extracted sample.** `kit/contracts.md` Source Values: *"`content`: Component originated from content shape / IA specification with no variant equivalent — the content shape provides structural intent, the variant provides aesthetic language."* When a gap-table entry has `source: content` and no variant-matched section, construction synthesizes the HTML from the shape name + `notes` + the variant's aesthetic. Codex's risk #2 ("creating required components directly in `gap-analysis` without adding them to the shape inventory would leave shape-merge, component notes, and downstream construction without a clear structural sample") presumes a construction pipeline that needs writer content as anchor input. The current construction pipeline does not — it already handles `source: ia` entries the same way and produces standalone navigation components from `notes` alone. The e-commerce path uses the same mechanism.

**Partial concession — page-type taxonomy needs to be explicit.** Codex's risk #1 ("under-specifying what counts as an e-commerce-bearing page") is right and lands cleanly against a real gap in my plan. My recommended direction says "shop-related template types (product, category, cart, checkout, or a project-declared functional shop type)" without naming the exact field on each `pages[]` entry that the classifier reads, the exact token list, or the IA upstream that produces those tokens. The implementation plan should record: (a) the `pages[]` entry field that holds the template token (likely `page_type` or `template`), (b) the canonical accepted token list (`product`, `category`, `cart`, `checkout`, `account`, `subscribe-save`, plus a documented `functional` extensibility token), (c) where that list is co-located so `arch-create-ia` drift cannot break the classifier silently. I accept this point in full and would carry it into the implementation phase.

### Real disagreement — shape vs component naming layer

Codex names the e-commerce shapes as bare semantic names (`product-detail-panel`, `product-specs-table`, `subscribe-save-panel`, `category-product-grid`, `cart-summary`, `checkout-steps`, `cross-sell-grid`). My contract table names them as fully-prefixed component IDs (`comp-section-pdp-layout`, `comp-block-subscribe-save`, etc.). These look like the same disagreement but they're at different pipeline layers: Codex is naming shape types (the extraction/shape-merge layer), I'm naming component IDs (the gap-analysis/build layer). Both are needed.

The reconciliation: `kit/contracts.md` should enumerate **both** — the shape-type column (the `type:` value that may appear in `_section-inventory.yaml` if extraction does pick it up) and the component-ID column (the `comp-*` ID that must appear in the gap table). This avoids forcing shape-merge to dedupe against generic shape names when an e-commerce trigger is in `pages` — if extraction does produce `product-card` content for some page, the gap-analysis Step 3.6 can see that entry in the gap table and avoid duplicating it under a new `comp-section-pdp-layout` row. The contract becomes the single source of truth for both layers.

### Bug 1 — Codex risk #3 (aesthetic drift)

Codex flags that e-commerce shapes which do not exist in the selected variant must still inherit the variant's typography, rhythm, color, and interaction tier, and that the plan should reuse the existing `source: content` construction path rather than creating a separate "shop component" lane. I agree fully — my recommended direction already routes everything through the existing `source: content` pipeline, and `kit/contracts.md` already states that the variant provides aesthetic language for content-originated components. No separate lane is proposed in either plan. This is a shared invariant, not a fork.

### Bug 2 — minor agreement point worth recording

Codex names `handoff-resolver.ts draft -> handoff write -> Task spawn` as the only valid continuation after `skill-invocation-non-canonical` blocks. My recommended direction names the same sequence with the same scripts. We also both reject a runtime detector for the "read SKILL.md then act like the skill" pattern on the same grounds (the pattern is too broad to distinguish from legitimate exploration without an explicit runtime signal). I'd record this in the synthesized `plan.md` as the canonical continuation sequence, citing both runbook surfaces inline.

### Net effect on Claude's recommended direction

- **Bug 1:** I keep the gap-only enforcement locus. The navigation precedent supports it, the extraction's own constraint forbids the hybrid path, and the construction pipeline already handles content-originated components without extracted samples.
- **Bug 1 (concession):** Add a page-type-classifier table to `kit/contracts.md` with the exact `pages[]` field, the canonical token list, and co-location guidance to prevent IA-vocabulary drift. This responds to Codex's risk #1.
- **Bug 1 (reconciliation):** Extend the `kit/contracts.md` table to enumerate both shape-type names and component-IDs side-by-side, so the gap-analysis dedupe against any extracted shapes is unambiguous.
- **Bug 1 (extraction):** Keep the soft preference hint sentence in `prep/content-shape-extraction.md` Step 3. Do not force extraction to materialize shapes that aren't in the source content.
- **Bug 2:** No change from my recommended direction. Strong convergence with Codex.

## Addendum Log

- 2026-05-11: Initial independent Claude planning position written. No peer position read.
- 2026-05-11: Rebuttal addendum written after reading Codex's independent planning position at `planning/codex.md`. Codex's rebuttal addendum is still pending and was not read.
