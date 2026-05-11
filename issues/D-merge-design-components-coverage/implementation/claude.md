# Position

The planning synthesis settled the structural decisions. Implementation now resolves the execution-phase concerns the planning plan deliberately deferred: exact insertion points, intermediate-state safety during the rollout, cross-skill contract gaps the synthesized plan assumed without verifying, the HALT message format, the fixture and verifier shape, and the regression surface.

Three execution-phase facts dominate the brief and shape every decision below:

1. **`phases/whole-skill-default.md` lives at `.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md`.** Confirmed against the live worktree. The planning plan's open path question is closed (`.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md`).
2. **Step 4e is the structural precedent for the `ecommerce_page_types` derivation, not Step 1 or Step 5.** Step 4e already derives a typed requirements array (`ia_navigation_requirements`) from upstream inputs and hands it to `gap-analysis` Step 3.5. The mirror is a new **Step 4f: E-commerce Page-Type Classification** that derives `ecommerce_page_types` from `handoff.inputs.pages[]` and hands it to a new gap-analysis Step 0 (`.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md`).
3. **`arch-create-ia` does not currently emit a `page_type` field per `pages[]` entry.** A grep across `.claude/skills/arch-create-ia/` for `page_type|page-type|template_type` returned no hits. The synthesized plan assumed the classifier reads a `pages[].page_type` token sourced from `arch-create-ia`, but that contract is not in force yet. Implementation must either extend the upstream emission, fall back to a stable per-page token that does exist (`template`, `slug`), or require the project to declare the per-page classification explicitly. This is the single largest open risk and is addressed below.

The implementation therefore touches eight surfaces in a precise order that keeps intermediate commits runnable on existing non-shop projects. No new abstraction. No new skill. No hook engine changes. The principle is: every change leaves the existing non-shop path byte-identical; shop projects gain a new enforced path that the contract enumerates.

# Recommended Direction

## Cross-skill contract resolution — `pages[].page_type`

The classifier must read a stable token. Three options exist:

- **Option A — Extend `arch-create-ia` to emit `page_type`.** Cleanest long-term, but expands the issue scope to a second skill and introduces a synchronization step (IA must run with the new emission before `design-create-components` can rely on it).
- **Option B — Heuristic on existing `pages[]` fields.** Read `pages[i].template`, `pages[i].slug`, `pages[i].route`, or any `arch-create-ia` field that already carries a stable token. Match against a regex table co-located in `kit/contracts.md`. Fragile; drifts silently when IA renames fields.
- **Option C — Project-declared allowlist + heuristic fallback.** The IA deliverable may include a per-project `shop_page_types` map (`{slug -> token}`) that overrides the heuristic; absent that, the heuristic runs against `template` and `slug`. A missing classification with a shop-related slug is a soft warning, not a HALT (so non-shop projects never see the warning).

**Recommendation: C with a small, additive emission tweak to `arch-create-ia` deferred to a follow-up issue.** This keeps the entire fix inside `design-create-components` plus the three orchestrator runbooks for this issue and avoids a multi-skill change. Option A is the right long-term direction and should be the first item in `## Rollout Notes` for the next IA-touching change.

The classifier lives in `kit/contracts.md` co-located with the E-commerce Coverage Contract:

- **Field probe order:** `pages[i].page_type` (forward-compat with Option A) -> `pages[i].template` -> `pages[i].slug`.
- **Canonical token list:** `product`, `category`, `cart`, `checkout`, `account`, `subscribe-save`. `functional` is reserved as the extensibility token; projects using it must supply an explicit `shop_page_types` allowlist in their IA deliverable.
- **Slug heuristic table** (regex -> token), used when neither `page_type` nor `template` is set:
  - `^(products?|pdp|product-detail)(/|$)` -> `product`
  - `^(category|categories|shop|collection)(/|$)` -> `category`
  - `^cart$|^(checkout/)?cart$` -> `cart`
  - `^checkout(/|$)` -> `checkout`
  - `^(account|my-account|orders)(/|$)` -> `account`
  - `^(subscribe(-save)?|subscription)(/|$)` -> `subscribe-save`
- **Allowlist precedence:** project allowlist (when present) overrides both `page_type` and the heuristic; this lets atypical sites (e.g. spa-with-product-page) classify correctly.

## Bug 1 — Eight changes in a strict order

The order matters because Step 0 in `gap-analysis` cites the contract; Step 4f in `whole-skill-default` cites Step 0; the prep hint cites the contract; the fixture exercises all of them. Land them in this sequence:

### Step 1: `kit/contracts.md` — E-commerce Coverage Contract

Insert immediately after the "Navigation Coverage Contract" section (`.claude/skills/design-create-components/kit/contracts.md`). Structurally mirrors the Navigation Coverage Contract:

```markdown
### E-commerce Coverage Contract

When the `pages` array contains shop-related template types (derived into
`ecommerce_page_types` by `phases/whole-skill-default` Step 4f), the component
library must include standalone components for each required shop pattern. The
variant provides aesthetic language for these components; the structural intent
is content-originated.

#### Page-Type Classifier

The `ecommerce_page_types` array is derived from each `pages[]` entry by the
following probe order:

1. `pages[i].page_type` -- when present, used directly (forward-compatible with
   future `arch-create-ia` emission).
2. `pages[i].template` -- fallback.
3. `pages[i].slug` -- final fallback, matched against the slug heuristic table
   below.

The project's IA deliverable may include a top-level `shop_page_types` map
(`{slug: token}`) that overrides every probe step.

Canonical tokens: `product`, `category`, `cart`, `checkout`, `account`,
`subscribe-save`. Reserved extensibility token: `functional` (requires explicit
`shop_page_types` mapping).

| Slug regex | Token |
|---|---|
| `^(products?|pdp|product-detail)(/|$)` | `product` |
| `^(category|categories|shop|collection)(/|$)` | `category` |
| `^cart$|^(checkout/)?cart$` | `cart` |
| `^checkout(/|$)` | `checkout` |
| `^(account|my-account|orders)(/|$)` | `account` |
| `^(subscribe(-save)?|subscription)(/|$)` | `subscribe-save` |

#### Coverage Trigger Table

| Page-type Trigger | Required Shape Type | Required Component ID | Taxonomy Category |
|---|---|---|---|
| `product` | `pdp-layout` | `comp-section-pdp-layout` | `layout` |
| `product` | `product-specs` | `comp-section-product-specs` | `data-display` |
| `product` | `subscribe-save` | `comp-block-subscribe-save` | `content-blocks` |
| `product` | `cross-sell` | `comp-section-cross-sell` | `cards` |
| `category` | `category-grid` | `comp-section-category-grid` | `layout` |
| `category` | `category-sidebar` | `comp-block-category-sidebar` | `navigation` |
| `category` | `breadcrumb-trail` | `comp-block-breadcrumb-trail` | `navigation` |
| `cart` | `cart-summary` | `comp-section-cart-summary` | `data-display` |
| `cart` | `cart-line-item` | `comp-block-cart-line-item` | `cards` |
| `checkout` | `checkout-steps` | `comp-section-checkout-steps` | `layout` |
| any shop page | `trust-signal-bar` | `comp-block-trust-signal-bar` | `feedback` |
| any shop page | `service-cross-link` | `comp-block-service-cross-link` | `navigation` |

The shape-type column matches `type:` strings used by `_section-inventory.yaml`.
The component-ID column matches IDs used in the gap table and
`_component-map.json`. When extraction does produce a matching shape-type entry
from real content, `gap-analysis` Step 0 detects it and does not duplicate.

#### HALT Condition

`HALT: ECOMMERCE_COVERAGE_FAILED: [comma-separated component IDs that are
required but absent from the gap table]` -- emitted by `gap-analysis` Step 3.6
when `ecommerce_page_types` is non-empty and any required component ID has no
gap-table entry covering it.
```

### Step 2: `subroutines/analysis/gap-analysis.md` — Step 0 + Step 3.6 + Validation row

Add Step 0 immediately after "## Process" and before "### Step 1: Map Sections to Pages":

```markdown
### Step 0: Inject E-commerce-Derived Shapes into the Section Inventory

When `ecommerce_page_types` is non-empty (provided by `phases/whole-skill-default`
Step 4f):

1. For each row in `kit/contracts.md` E-commerce Coverage Contract whose
   `Page-type Trigger` is satisfied by the `ecommerce_page_types` array:
   - Check whether `content_only_sections` already contains an entry whose
     `type:` matches the row's `Required Shape Type` value (extraction may have
     produced one organically).
   - When no matching entry exists, append a new entry to the working inventory
     with: `type:` set to the contract's shape type, `status: needs-creation`,
     `source: content`, `variant_match: null`, and `notes:` set to
     `"required by ecommerce coverage contract"`.
2. The injected entries flow through Steps 1-4 as ordinary content-originated
   shapes. The `source: content` semantics in `kit/contracts.md` cover them.
3. When `ecommerce_page_types` is empty or absent, skip this step entirely. No
   inventory mutation.
```

Add Step 3.6 immediately after Step 3.5:

```markdown
### Step 3.6: E-commerce Coverage Check

When `ecommerce_page_types` is non-empty:

1. For each required component ID in `kit/contracts.md` E-commerce Coverage
   Contract whose `Page-type Trigger` is satisfied:
   - Check whether the gap table includes an entry with that exact `comp_id`.
   - When absent, the coverage is failed. The Step 0 inventory injection
     should have prevented this; an absence at this stage indicates a downstream
     drop in Steps 1-4 or a contract row that Step 0 silently skipped.
2. Collect every absent required component ID.
3. When the collected list is non-empty: `HALT: ECOMMERCE_COVERAGE_FAILED:
   [comma-separated absent IDs]`.
4. When `ecommerce_page_types` is empty: skip this step.
```

Add input row immediately after `ia_navigation_requirements` in the Input table:

```markdown
| `ecommerce_page_types` | array | No | Page-type tokens derived from the `pages` array by `phases/whole-skill-default` Step 4f. Drives Step 0 inventory injection and Step 3.6 coverage check |
```

Add Validation entries below the `Navigation hierarchy coverage` row:

```markdown
- [ ] E-commerce inventory injection: when `ecommerce_page_types` is non-empty, every required shape type from `kit/contracts.md` E-commerce Coverage Contract appears in `_section-inventory.yaml`
- [ ] E-commerce coverage: when `ecommerce_page_types` is non-empty, every required `comp_id` from the contract appears in the gap table
- [ ] **HALT: ECOMMERCE_COVERAGE_FAILED** -- when `ecommerce_page_types` is non-empty AND any required component ID is absent from the gap table, HALT with `HALT: ECOMMERCE_COVERAGE_FAILED: [missing IDs]`
```

### Step 3: `subroutines/phases/whole-skill-default.md` — Step 4f + Step 5 input

Insert **Step 4f: E-commerce Page-Type Classification** immediately after Step 4e and before Step 5 (this preserves the existing pipeline order: variant extraction -> content shape extraction -> shape merge -> IA navigation -> e-commerce classification -> gap analysis):

```markdown
### Step 4f: E-commerce Page-Type Classification

Derive `ecommerce_page_types` from `handoff.inputs.pages` using the page-type
classifier in `kit/contracts.md` E-commerce Coverage Contract. Probe order
per `pages[]` entry:

1. Project allowlist: when the IA deliverable contains a top-level
   `shop_page_types` map, look up the entry's slug there first.
2. `pages[i].page_type` -- when present, use directly.
3. `pages[i].template` -- fallback.
4. `pages[i].slug` -- final fallback, matched against the slug heuristic table
   in `kit/contracts.md`.

Reject any token outside the canonical list (`product`, `category`, `cart`,
`checkout`, `account`, `subscribe-save`) with one exception: when the IA
allowlist explicitly maps a slug to a `functional` extensibility marker, treat
that page as triggering the "any shop page" rows in the trigger table.

When no `pages[]` entry resolves to any token, `ecommerce_page_types` is the
empty array. The downstream `gap-analysis` Step 0 and Step 3.6 are no-ops in
that case.

Pass the resulting array to `analysis/gap-analysis` as the
`ecommerce_page_types` input.
```

Update Step 5's first sentence to read `Cross-reference section inventory against all pages in pages array. Pass ecommerce_page_types from Step 4f and ia_navigation_requirements from Step 4e to analysis/gap-analysis as optional inputs.`

### Step 4: `subroutines/prep/content-shape-extraction.md` — preference hint

Add one sentence to Step 3 "Prefer existing names" (text only, no structural change):

> When the page metadata indicates a shop-related template token (per `kit/contracts.md` E-commerce Coverage Contract page-type classifier), prefer the e-commerce shape names from the table over generic structural names -- `pdp-layout` over `split-content`, `product-specs` over `comparison-table`, `category-grid` over `card-grid`, `cart-summary` over `tabular-data`, `checkout-steps` over `numbered-steps`.

This hint is purely advisory and does not synthesize shapes that are not in the source content. It exists so that real e-commerce content extracts under the canonical names so the Step 0 dedupe in gap-analysis works cleanly.

### Step 5: `SKILL.md` — universal-rule parenthetical

Locate the "Content shape coverage" universal-rule row in `.claude/skills/design-create-components/SKILL.md`. In the `invariant` cell, append the parenthetical from Decision 5 of the planning synthesis:

> Every semantic content shape becomes a component or causes a blocking halt (including page-type-derived e-commerce shapes per `kit/contracts.md` E-commerce Coverage Contract).

### Step 6: Fixture

Create `.claude/skills/design-create-components/kit/fixtures/ecommerce-coverage/`:

```text
ecommerce-coverage/
|-- README.md
|-- shop-positive/
|   |-- handoff.json            # pages array includes product, category, cart, checkout, plus about
|   |-- variant.html            # homepage-only mockup, no shop sections
|   |-- content/                # one writer page per template
|   |   |-- homepage.md
|   |   |-- product.md
|   |   |-- category.md
|   |   |-- cart.md
|   |   |-- checkout.md
|   |   \-- about.md
|   \-- expected.json           # required comp_id list, required shape-type list, no HALT
|-- shop-negative/
|   |-- handoff.json            # pages array with only about/contact, no shop tokens
|   |-- variant.html            # same homepage mockup
|   |-- content/
|   |   |-- homepage.md
|   |   |-- about.md
|   |   \-- contact.md
|   \-- expected.json           # empty ecommerce_page_types, no shop comp_ids, no HALT
```

Each `handoff.json` carries a fully-formed `handoff.inputs.pages` array shaped exactly as `whole-skill-default` Step 1 expects.

### Step 7: Verifier

Create `.claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts`. The verifier does NOT spawn the full skill -- that would require a real workspace, a real handoff write, and a Task subagent. It tests the contract in isolation by:

1. Loading the contract table from `kit/contracts.md` (parse markdown table; reject if structure drifts).
2. Loading each fixture's `handoff.json` and constructing a stub `pages` array.
3. Running the classifier logic (mirrored from Step 4f) against each fixture's pages, asserting the derived `ecommerce_page_types` matches `expected.json`.
4. Running the Step 0 injection logic against a stub inventory, asserting the augmented inventory contains exactly the expected shape types.
5. Running the Step 3.6 check against a synthesized gap table (one with all required IDs present; one with one ID missing), asserting the HALT fires only in the missing case and the HALT message format is `HALT: ECOMMERCE_COVERAGE_FAILED: [comma-separated IDs]`.
6. Asserting that the `shop-negative` fixture produces an empty `ecommerce_page_types` array AND that Step 0 and Step 3.6 are pure no-ops on the inventory and gap table.

The verifier is a TypeScript script run via Bun (`bun run .claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts`) consistent with the existing pattern in the repo. Wire it into `package.json` under `scripts` as `design-components:verify-ecommerce` and surface it from `bun run framework:verify` if that already runs skill-level checks; otherwise leave it as a manual script (`bun run hooks:typecheck` already covers typecheck).

### Step 8: `reference-index.md`

Update `.claude/docs/reference-index.md` rows for `design-create-components` to add the new fixture folder and the verifier script in the Related Docs column. Per the merge-time audit rule, the row is required when a new file is added.

## Bug 2 — Three runbook surfaces, exact prose

### Step 1: `.claude/workflow/orchestrator.md` runtime model

Insert after the existing sentence `Native Skill tool invocation does not currently provide parity for that injection and authority path, so registered framework skills must continue to spawn through Task.`:

> Inline execution of a `disable-model-invocation: true` skill's `SKILL.md` steps is also a contract violation. When the native `Skill` tool rejects a call to a registered framework skill (rule `skill-invocation-non-canonical`, priority 19), the only correct continuation is the canonical invoke path: run `handoff-resolver.ts draft`, write the handoff JSON to the active runtime handoff location, and spawn a `Task` subagent with the `Handoff ($ARGUMENTS): <path>` prompt. The orchestrator must not read the rejected skill's `SKILL.md` and execute its steps directly -- doing so bypasses handoff validation, library injection, and the user authority gate.

### Step 2: `.claude/workflow/orchestrator/invoke-contract.md` Step 6 Spawn

Append to the end of Step 6 immediately after the line `Do not invoke a registered framework skill through the native Skill tool. The skill-invocation-non-canonical rule refuses that lane before handoff-schema, because native Skill calls do not currently prove the same injected prompt and spawn-authority contract as the Task path.`:

> The orchestrator must also not execute the skill's `SKILL.md` steps inline. The `skill-invocation-non-canonical` block is a signal to prepare a handoff and spawn `Task`, not a signal to substitute manual execution. Reading the `SKILL.md` to understand the contract is permitted; treating it as a procedure to run directly is not.

### Step 3: `.claude/workflow/orchestrator/delegation.md` Common Delegation Mistakes table

Add a new row to the Common Delegation Mistakes table (between the existing rows; alphabetical order on the Wrong column places it after the existing "Orchestrator runs specialist test work directly" row):

```markdown
| Orchestrator reads `SKILL.md` and executes its steps inline after the `Skill` tool rejected the call | Treat `Skill` rejection as the signal to run `handoff-resolver.ts draft` and spawn `Task` with the canonical handoff path |
```

### Step 4: No hook engine, no `SKILL.md` frontmatter, no `_principles` changes

Confirm via grep that `pretool-task.ts`, `skill-invocation-non-canonical.ts`, every registered skill's `SKILL.md` frontmatter, and `_principles/principles-design.md` are unchanged after the rollout. Record the confirmation in the execution log.

## Execution Order (strict)

1. `kit/contracts.md` -- E-commerce Coverage Contract.
2. `subroutines/analysis/gap-analysis.md` -- Step 0 + Step 3.6 + Validation rows + new input row.
3. `subroutines/phases/whole-skill-default.md` -- Step 4f + Step 5 input wiring.
4. `subroutines/prep/content-shape-extraction.md` -- preference hint.
5. `SKILL.md` -- universal-rule parenthetical.
6. Fixture: `kit/fixtures/ecommerce-coverage/` (both positive and negative).
7. Verifier: `scripts/verify-ecommerce-coverage.ts` + `package.json` script wire-up.
8. `.claude/docs/reference-index.md` -- row updates.
9. `.claude/workflow/orchestrator.md` -- inline-execution paragraph.
10. `.claude/workflow/orchestrator/invoke-contract.md` -- Step 6 paragraph.
11. `.claude/workflow/orchestrator/delegation.md` -- table row.

After step 8, run `bun run hooks:typecheck` and the new verifier; both must pass before continuing to steps 9-11. Steps 9-11 are doc-only and do not affect the verifier.

# Risks

1. **`arch-create-ia` does not currently emit `page_type`.** A grep across `.claude/skills/arch-create-ia/` returned no hits for `page_type|page-type|template_type`. The synthesized plan assumed this field exists; it does not. **Mitigation:** the Recommended Direction uses Option C (probe order plus per-project allowlist), which works against today's IA output via the `slug` heuristic. Surface this as the top item in `## Rollout Notes` so a future IA-touching issue can add a forward-compatible `page_type` emission.

2. **Slug-heuristic false positives on non-e-commerce sites.** A wellness site with `subscribe` as a newsletter page slug would trigger `subscribe-save`. **Mitigation:** the heuristic regexes are anchored (`^subscribe(-save)?(/|$)`); a single `subscribe` slug only matches when no other shop-token slug exists OR when the IA deliverable opts in via `shop_page_types`. As a backstop, the fixture verifier includes a content-only/about-only negative case that must not produce any e-commerce inventory injection.

3. **Markdown-table parsing fragility in the verifier.** Step 0 cites the contract table as the source of truth. If a developer reflows the table whitespace or rewrites it as a list, the verifier breaks. **Mitigation:** make the verifier's parser strict on the column order (`Page-type Trigger | Required Shape Type | Required Component ID | Taxonomy Category`) and fail loudly with a parser-level error message that points to the contract file. Document the column contract inside the contract markdown via an HTML comment so it's visible in the file but not rendered.

4. **HALT-message format drift.** If Step 3.6's HALT message format diverges from the contract's HALT condition wording, downstream tooling that pattern-matches halts will not catch this one. **Mitigation:** the verifier's Step 3.6 assertion is the regression guard. Format is locked to `HALT: ECOMMERCE_COVERAGE_FAILED: <comma-separated comp_ids>` and reproduced verbatim in both the contract and the gap-analysis HALT row.

5. **Duplicate-injection edge case.** If extraction produces a `product-card` shape that matches the contract's `product` row, Step 0 must NOT add a second `pdp-layout` entry; instead it must recognize the existing entry. **Mitigation:** Step 0's match key is the exact shape-type string in the contract's `Required Shape Type` column. A `product-card` entry does not match `pdp-layout` and so Step 0 correctly adds the `pdp-layout` row; the variant-extracted `product-card` simply remains a distinct shape with its own component. This is correct: the variant's `product-card` block and the IA-required `pdp-layout` section are not the same component (block vs section).

6. **Reference index drift.** Forgetting to update `.claude/docs/reference-index.md` triggers the merge-time audit failure. **Mitigation:** step 8 of the execution order is the explicit update; the merge-time audit is the second gate.

7. **`SKILL.md` parenthetical sites in markdown lint trips.** Some lint configs warn on parentheticals in table cells. **Mitigation:** check `bun run hooks:verify` and the existing SKILL.md row already to confirm the cell tolerates the addition; if not, place the note in a `notes:` adjacent field instead.

8. **Worktree-to-main rename drift.** Standard worktree sync risk; every prefix change must apply to both checkouts. **Mitigation:** the consult-issue workflow's Issue State Sync Rule already covers this; the implementation should follow the same `git mv` pattern when the issue advances to `I-synth`, `I-ready`, `C-ready`, etc.

9. **Pre-merge `reference-index.md` audit gate.** The Tamdoma `tamdoma-merge-issue` skill performs a mandatory reference-index audit. Missing rows fail merge. **Mitigation:** step 8 of execution order.

10. **Test fixture maintenance burden.** A new fixture under `kit/fixtures/` adds CI surface. **Mitigation:** keep both fixture variants minimal -- one page per template plus one non-shop -- and rely on the verifier as the regression gate rather than a full skill spawn.

# Simpler Alternative

**Skip Step 0 inventory injection; do all the work in Step 3.6.** Step 3.6 would mark missing required component IDs as `needs-creation` entries with `source: content` directly in the gap table, instead of seeding the inventory upstream. Saves one subroutine step.

Rejected. The planning synthesis chose Step 0 specifically because injecting into the inventory makes the resulting entries flow through Steps 1-4 as ordinary content-originated shapes, picking up taxonomy categorization, status assignment, and prioritization from the same code path that handles `content_only_sections`. Direct insertion into the gap table at Step 3.6 bypasses that pipeline and would either require duplicating Steps 1-4's logic inside Step 3.6 or accepting that e-commerce entries skip categorization/prioritization. The synthesis is the lower-complexity end state.

**Skip the verifier; rely on a manual smoke test per project run.** Saves one TypeScript script and a package.json wire-up.

Rejected. The synthesis names the verifier as a deliverable, and without it the regression surface is "next time someone touches the contract table, hope they remember." The verifier costs ~150 lines of TypeScript and pays back on every future change.

**Collapse the three orchestrator runbook updates into a single section in `orchestrator.md` with cross-references from the other two.** Saves duplicate prose.

Rejected. The inline-execution failure happens when the orchestrator is operating on the canonical hot path (reading `invoke-contract.md` Step 6 or `delegation.md` decision tree). The rule needs to be inline in each runbook so an orchestrator reading any of the three encounters it without a cross-reference jump. The planning rebuttal already settled this.

**Defer Bug 2 entirely as won't-fix because the inline path produced a workable artifact.** Saves three doc edits.

Rejected. The seed report explicitly states the inline path bypassed handoff validation, library injection, and the user authority gate -- all of which exist precisely because skills cannot be trusted to enforce them themselves. The doc-only fix is the smallest viable change.

# Checklist

## Bug 1 -- Contract and pipeline

- [ ] `.claude/skills/design-create-components/kit/contracts.md` -- add "E-commerce Coverage Contract" section after "Navigation Coverage Contract": page-type classifier sub-section, slug heuristic table, coverage trigger table (three data columns), HALT condition definition.
- [ ] `.claude/skills/design-create-components/subroutines/analysis/gap-analysis.md` -- add Step 0 (inventory injection), Step 3.6 (coverage check), validation rows, HALT row, new input row for `ecommerce_page_types`.
- [ ] `.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md` -- add Step 4f (classifier derivation), update Step 5's gap-analysis input wiring.
- [ ] `.claude/skills/design-create-components/subroutines/prep/content-shape-extraction.md` -- append one preference hint sentence to Step 3 "Prefer existing names."
- [ ] `.claude/skills/design-create-components/SKILL.md` -- append parenthetical to "Content shape coverage" universal-rule row.

## Bug 1 -- Test surface

- [ ] `.claude/skills/design-create-components/kit/fixtures/ecommerce-coverage/shop-positive/` -- `handoff.json`, `variant.html`, `content/*.md` (homepage, product, category, cart, checkout, about), `expected.json`.
- [ ] `.claude/skills/design-create-components/kit/fixtures/ecommerce-coverage/shop-negative/` -- same shape, no shop tokens.
- [ ] `.claude/skills/design-create-components/kit/fixtures/ecommerce-coverage/README.md` -- one paragraph naming the fixture's purpose and the verifier entry point.
- [ ] `.claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts` -- contract-table parser, classifier reproduction, Step 0 inventory assertion, Step 3.6 HALT assertion, negative-case no-op assertion.
- [ ] `package.json` -- add `design-components:verify-ecommerce` script entry; wire into `framework:verify` if appropriate.
- [ ] `.claude/docs/reference-index.md` -- add rows for the fixture folder and the verifier script in the `design-create-components` row's Related Docs column.

## Bug 2 -- Runbooks

- [ ] `.claude/workflow/orchestrator.md` -- one inline-execution-prohibition paragraph immediately after the existing Native-Skill-tool paragraph.
- [ ] `.claude/workflow/orchestrator/invoke-contract.md` Step 6 Spawn -- one paragraph at end of Step 6.
- [ ] `.claude/workflow/orchestrator/delegation.md` -- one new row in the Common Delegation Mistakes table.

## Verification (post-implementation)

- [ ] `bun run hooks:typecheck` -- clean.
- [ ] `bun run hooks:verify` -- clean.
- [ ] `bun run design-components:verify-ecommerce` -- both shop-positive and shop-negative fixtures pass.
- [ ] `bun .claude/hooks/infrastructure/skill-registry.ts manifest design-create-components` -- selftest clean.
- [ ] Grep confirmation: `pretool-task.ts`, `skill-invocation-non-canonical.ts`, `_principles/principles-design.md` unchanged.
- [ ] `.claude/docs/reference-index.md` audit -- all touched files have rows.
- [ ] Shop-negative fixture: section inventory and gap table are byte-identical to the equivalent run without the new code path (regression guard).

## Worktree-to-main sync

- [ ] All file changes land in the active worktree (`.claude/worktrees/design-components-coverage/`).
- [ ] When the issue advances to `I-synth`, `I-ready`, `C-ready`, etc., apply each prefix rename in both the worktree and the primary `main` checkout, following the Issue State Sync Rule.

## Rebuttal Addendum

Codex's independent implementation position has been read. Codex's rebuttal addendum (still pending) has not been read or answered.

### Strong agreement

The two positions converge on the core structure. We agree on:

- **The same eight target files** (`kit/contracts.md`, `subroutines/analysis/gap-analysis.md`, `subroutines/phases/whole-skill-default.md`, `subroutines/prep/content-shape-extraction.md`, `SKILL.md`, plus the three orchestrator runbooks).
- **The same non-goals** (`shape-merge.md` unchanged, `_principles/principles-design.md` unchanged, hook engine unchanged, SKILL.md frontmatter unchanged).
- **The same HALT primitive** (`HALT: ECOMMERCE_COVERAGE_FAILED` in gap-analysis Step 3.6).
- **The same Bug 2 doc-only scope across three runbooks** with no runtime detector.
- **The same fixture shape** (shop-positive + shop-negative both required) and the same SKILL.md universal-rule parenthetical.
- **The same locus rationale for Bug 1** — gap-analysis owns the requirement-to-gap-table enforcement, prep stays extract-only, shape-merge stays unchanged.

This is a high-convergence implementation phase. The remaining differences are about execution sequencing and verifier framing, not about what to build.

### Workflow observation, not a fork — Codex's "synthesize the implementation brief first" precondition

Codex opens with "the implementation synthesis must first replace the placeholder `implementation/plan.md` sections with an execution-grade contract inherited from `planning/plan.md`." This is true and I agree. It is also a description of what the consult-issue synthesis pass already does by definition: `plan.md` is the phase judge file, and synthesis rewrites it from the consultant positions plus the inherited planning plan (`.claude/skills/tamdoma-consult-issue` Standard Review Sequence step 5). The `implementation/plan.md` currently containing placeholders is the expected state during `I-draft`; it will be rewritten during synthesis from the two consultant positions plus the inherited `planning/plan.md`. No fork on this point; synthesis handles it mechanically.

### Real disagreement — cross-skill `page_type` emission gap

Codex's risk #3 ("Classifier ambiguity can reintroduce the original bug") names the failure mode but stops short of the concrete contract gap that creates it. My grep across `.claude/skills/arch-create-ia/` for `page_type|page-type|template_type` returned zero hits. The synthesized planning plan and Codex's implementation position both write as if the classifier reads a `pages[].page_type` token sourced from `arch-create-ia`; that token is not currently emitted.

Without an explicit fallback, the implementation lands in one of three failure modes:

1. **The classifier reads `pages[].page_type` and finds it undefined on every entry.** `ecommerce_page_types` is always empty. Step 0 is a no-op. Step 3.6 is a no-op. Bug 1 remains live in production for any current consumer project.
2. **The implementation silently extends `arch-create-ia` to emit `page_type`.** Now the issue scope spans two skills and a synchronization step (IA must run with the new emission before `design-create-components` can consume it). The synthesized non-goals exclude this expansion.
3. **The implementation papers over the gap with a vague "shop-related" classifier in markdown prose.** Same failure mode as the original bug — ambiguous classification, undefined edge cases, no regression guard.

The probe-order classifier in my recommended direction resolves this without extending `arch-create-ia` and without leaving the classifier ambiguous: read `pages[i].page_type` first (forward-compat with a future Option A change), fall back to `pages[i].template`, fall back to the slug regex table in `kit/contracts.md`, with a per-project `shop_page_types` allowlist as the override. Today's projects (no `page_type` emission) classify on slug; tomorrow's projects (Option A landed) classify on `page_type` without any contract change.

Codex's checklist item "Include exact trigger tokens, required shape types, required component IDs, taxonomy categories, and halt wording in that contract" implies the classifier should be explicit but does not name the field-probe mechanism. The implementation phase must commit to one mechanism for the gap case or accept that the classifier silently fails on today's IA output. I would carry the probe order into the synthesized brief verbatim.

### Real disagreement — verifier scope framing

Codex argues the verifier "should not pretend it can execute the whole skill pipeline" and "should be a contract fixture verifier: parse or inspect the fixture, expected contract rows, gap-analysis instructions, and whole-skill derivation instructions to prove the required shop-present and shop-absent cases are represented." Codex cites `.claude/docs/validation.md` for the distinction between deterministic verification scripts and skill-level checklists.

I agree fully with the framing. My verifier does not execute the whole skill pipeline — it does not spawn a Task subagent, write a handoff, run the prep batch, or generate `_component-library.html`. What it does do is execute the smallest mirrorable unit of logic in TypeScript:

1. Parse the contract table from `kit/contracts.md` as the canonical source of truth (Codex's "contract rows" check).
2. Apply the probe-order classifier to each fixture's `handoff.inputs.pages[]` array and assert `ecommerce_page_types` matches `expected.json`.
3. Apply the Step 0 injection rule to a stub inventory and assert the augmented inventory contains the expected shape-type entries.
4. Apply the Step 3.6 coverage rule to two synthesized gap tables (one complete, one with a missing required ID) and assert the HALT fires only on the incomplete one with the correct format.

The risk Codex implicitly flags — parallel-implementation drift between the TypeScript classifier and the markdown classifier in Step 4f — is real but bounded. The mitigation: the TypeScript reads the contract table from `kit/contracts.md` rather than hardcoding the table. The probe order is twelve lines of mirrored logic. If the markdown classifier diverges from the TypeScript classifier, the verifier fails; if the markdown contract table changes structure, the parser fails loudly. The mirrored surface is small enough that drift is detectable.

If I had to choose between Codex's "static contract verifier" and a verifier that mirrors the classifier+Step 0+Step 3.6, I would still choose the latter because the seed-report bug class is precisely a regression in those three pieces of logic. A static fixture-representation verifier would have passed cleanly the day before the consumer-project failure, because the fixture is allowed to be valid while the skill silently misclassifies. The mirrored verifier is the regression guard for the bug that triggered this issue.

Net: accept Codex's "not full skill execution" framing in full. Keep the mirrored classifier/Step 0/Step 3.6 assertions because they are the smallest regression-catching scope. The verifier's promise stays honest: it tests the contract and the three smallest pieces of logic against fixture inputs; it does not test the full prep+analysis+build pipeline.

### Minor disagreement — execution order: gap-analysis before vs after whole-skill-default

Codex's order: `kit/contracts.md` -> `phases/whole-skill-default` -> `analysis/gap-analysis` -> prep hint.
My order: `kit/contracts.md` -> `analysis/gap-analysis` -> `phases/whole-skill-default` -> prep hint.

We diverge on whether the producer (whole-skill-default Step 4f, which derives `ecommerce_page_types`) lands before or after the consumer (gap-analysis Step 0, which consumes it). Both orders converge on the same final state and both leave the contract source-of-truth landed first.

Codex's argument (producer-first): once Step 4f exists and passes the input, the gap-analysis change is the immediate next change, and any intermediate commit that runs the skill produces no e-commerce coverage but at least passes the input without error.

My argument (consumer-first): if gap-analysis Step 0 lands first, intermediate commits leave gap-analysis ready to consume the input but Step 4f hasn't been wired yet — the input is optional, the no-op fallthrough is well-defined, and there is never a state where Step 4f passes a populated `ecommerce_page_types` array to a gap-analysis that doesn't know what to do with it.

The two states are symmetric and equally safe in practice (the input is declared optional in both my recommended-direction draft and Codex's). I will concede half the point: in synthesis, present both orders as acceptable, with a slight preference for consumer-first because the gap-analysis side carries the validation rows and HALT row, which makes the failure-mode contract land first. Implementer preference can decide.

### Minor disagreement — verbosity of the consultant brief

My implementation position contains literal markdown for the new contract section, the Step 0 and Step 3.6 prose, the Step 4f prose, and the three orchestrator paragraphs. Codex's position describes the intent without dictating the exact wording. This is a stylistic preference, not a structural fork. Synthesis will weigh both: where my wording is over-specified, Codex's broader principles will inform a generalization; where Codex's principles are abstract, my wording provides the concrete starting point. Either outcome produces a correct execution brief.

### Net effect on Claude's recommended direction

- **Cross-skill `page_type` emission gap:** I keep the probe-order classifier + per-project allowlist + slug regex fallback. The grep evidence stands. The probe order is forward-compatible with a future `arch-create-ia` Option A change.
- **Verifier scope:** I accept Codex's "not full skill execution" framing verbatim, keep the mirrored classifier/Step 0/Step 3.6 assertions, and add explicit clarification in the brief that the verifier reads the contract table rather than hardcoding it.
- **Execution order:** I concede half. Present synthesis with both orders as acceptable; prefer consumer-first (gap-analysis first) on the basis that landing the HALT row first makes the regression-protection contract visible earliest. The implementer can swap if producer-first is preferred during execution.
- **Implementation-brief synthesis precondition:** Agree fully. This is what synthesis does anyway.
- **Bug 2:** No change. Strong convergence with Codex.

## Addendum Log

- 2026-05-11: Initial independent Claude implementation position written after planning synthesis approval (`P-synth -> I-draft`). Inherited the synthesized planning decisions (Decisions 1-5) and resolved the planning plan's deferred execution-phase questions: `phases/whole-skill-default.md` path confirmed at `subroutines/phases/whole-skill-default.md`; insertion point for the classifier derivation pinned to a new Step 4f parallel to Step 4e; `arch-create-ia` `page_type` emission gap surfaced and addressed via probe-order classifier with project allowlist override and slug-regex heuristic fallback; HALT message format locked to `HALT: ECOMMERCE_COVERAGE_FAILED: [comma-separated comp_ids]`; verifier scoped to contract-table parsing + classifier/Step 0/Step 3.6 isolated assertions rather than full skill spawn; execution order ordered so every intermediate commit leaves non-shop runs unaffected.
- 2026-05-11: Rebuttal addendum written after reading Codex's independent implementation position at `implementation/codex.md`. Codex's rebuttal addendum is still pending and was not read. Strong convergence across the eight target files, non-goals, HALT primitive, fixture shape, and Bug 2 scope. Real disagreement on the cross-skill `page_type` emission gap (Codex names the classifier-ambiguity risk but does not address the missing upstream emission; I keep the probe-order classifier + allowlist + slug-regex fallback as the resolution). Real disagreement on verifier framing (accept Codex's "not full skill execution" framing in full; keep the mirrored classifier/Step 0/Step 3.6 assertions as the smallest regression-catching scope). Minor disagreement on producer-vs-consumer execution order (half concession; both orders are correct).
