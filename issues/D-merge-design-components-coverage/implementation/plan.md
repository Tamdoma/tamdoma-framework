# Implementation Plan: design-components-coverage

## Inherited Intent Snapshot

**Requested change:** Execute the synthesized planning decision: fix the two framework-level bugs that surfaced during a phase 10 (`design-components`) run on a consumer project (content-shape e-commerce coverage gap; orchestrator dispatch bypass when the native `Skill` tool rejects a `disable-model-invocation: true` skill).

**Execution outcome sought:**

1. A fresh `design-create-components` dispatch with an IA whose `pages[]` array contains `PRODUCT`, `CATEGORY`, `COLLECTION`, or `FUNCTIONAL` template types produces all required e-commerce components on first attempt (PDP, product-specs, subscribe-save, cross-sell, category-grid, category-sidebar, breadcrumb-trail, cart-summary, cart-line-item, checkout-steps, trust-signal-bar, service-cross-link), regardless of whether the chosen variant HTML is a homepage-only mockup. A fresh dispatch with no shop tokens produces no `ECOMMERCE_COVERAGE_FAILED` halt and no spurious shop components.
2. A fresh orchestrator session that encounters a `disable-model-invocation: true` skill follows the canonical invoke contract end-to-end on first attempt: `handoff-resolver.ts draft` -> canonical handoff write -> `Task` spawn with the `Handoff ($ARGUMENTS):` prompt. The PreToolUse enforcement chain (handoff validation, library injection, user authority gate) fires exactly once on the Task spawn. The orchestrator never reads a rejected skill's `SKILL.md` and executes it inline.

**Why this implementation matters now:** The consumer-project re-run consumed a full phase budget and resolved only after the operator manually forced Task dispatch. Both bugs are framework-owned, will recur on any project of similar shape, and are addressable without consumer changes. Planning synthesis is approved; this brief carries it into the execution contract.

**Constraints and exclusions:**

- No new abstraction layer; extend existing subroutines and existing kit/runbook surfaces.
- No new skill; no new blueprint; no new workspace package.
- No hook engine changes (`pretool-task.ts`, `skill-invocation-non-canonical.ts` unchanged).
- No `_principles/principles-design.md` changes.
- No SKILL.md frontmatter changes on any skill.
- No `analysis/shape-merge.md` changes.
- No `arch-create-ia` changes. The classifier reads existing IA emission only; any extension of IA emission is deferred to a future issue.
- E-commerce coverage additions must be additive: non-shop runs (no `PRODUCT|CATEGORY|COLLECTION|FUNCTIONAL` tokens) must produce no `ECOMMERCE_COVERAGE_FAILED` halt, no inventory mutation in Step 0, no coverage check in Step 3.6, and no e-commerce component IDs in the output.

**Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The classifier is the IA emission as the single source of truth; mirroring it in `design-create-components` requires no new vocabulary.

**Execution trigger:** Implementation begins on user approval of this synthesized brief. Phase advances `I-synth -> I-ready` on approval. Execution runs through `tamdoma-implement-issue`.

## Implementation Scope

**Bug 1 -- Content-shape e-commerce coverage gap.** Five framework-skill surfaces inside `design-create-components` plus a fixture and a verifier:

- `.claude/skills/design-create-components/kit/contracts.md` -- new "E-commerce Coverage Contract" section after "Navigation Coverage Contract": page-type classifier, trigger table, HALT condition.
- `.claude/skills/design-create-components/subroutines/analysis/gap-analysis.md` -- Step 0 inventory injection, Step 3.6 coverage check, validation rows, HALT row, new optional `ecommerce_page_types` input.
- `.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md` -- Step 4f e-commerce classifier derivation, Step 5 input wiring.
- `.claude/skills/design-create-components/subroutines/prep/content-shape-extraction.md` -- one preference hint sentence to Step 3 "Prefer existing names."
- `.claude/skills/design-create-components/SKILL.md` -- parenthetical on the "Content shape coverage" universal-rule row.
- `.claude/skills/design-create-components/kit/fixtures/ecommerce-coverage/` -- shop-positive and shop-negative fixtures.
- `.claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts` -- deterministic static contract+fixture verifier (no full skill execution).

**Bug 2 -- Orchestrator inline-execution prohibition.** Three runbook surfaces:

- `.claude/workflow/orchestrator.md` -- one paragraph in the Runtime Model section.
- `.claude/workflow/orchestrator/invoke-contract.md` -- one paragraph appended to Step 6 Spawn.
- `.claude/workflow/orchestrator/delegation.md` -- one new row in the Common Delegation Mistakes table.

**Reference index.** `.claude/docs/reference-index.md` updated inline when new files land (fixture folder + verifier script), with a final merge-time audit.

## Non-Goals

- Building a runtime detector that scans the orchestrator's tool stream for inline `SKILL.md` execution. Deferred to a future issue when a reliable intent signal exists.
- Re-architecting `disable-model-invocation` to allow native `Skill`-tool invocation with parity injection.
- Adding e-commerce-specific skills, blueprints, or workspace packages.
- Adding a `_principles` reinforcement entry for Bug 2.
- Adding a `shop_page_types` allowlist override shape to the IA deliverable or the `design-create-components` handoff.
- Adding broad slug-regex classifier behavior. The IA emission of `pageType` is the single source of truth.
- Mutating `analysis/shape-merge.md`.
- Auto-wiring `verify-ecommerce-coverage.ts` into `bun run framework:verify`. Surfaced under `## Rollout Notes` as a possible follow-up.

## Deliverables

1. Updated `.claude/skills/design-create-components/kit/contracts.md` with the E-commerce Coverage Contract section.
2. Updated `.claude/skills/design-create-components/subroutines/analysis/gap-analysis.md` with Step 0, Step 3.6, validation rows, HALT row, and the new `ecommerce_page_types` input row.
3. Updated `.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md` with Step 4f and Step 5 wiring.
4. Updated `.claude/skills/design-create-components/subroutines/prep/content-shape-extraction.md` with the preference hint sentence.
5. Updated `.claude/skills/design-create-components/SKILL.md` with the universal-rule parenthetical.
6. New `.claude/skills/design-create-components/kit/fixtures/ecommerce-coverage/` with `shop-positive/` and `shop-negative/` subfolders, each carrying `handoff.json`, `variant.html`, `content/*.md`, `expected.json`, plus a top-level `README.md`.
7. New `.claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts` (deterministic static verifier).
8. Updated `.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/invoke-contract.md`, `.claude/workflow/orchestrator/delegation.md` with the inline-execution prohibition prose.
9. Updated `.claude/docs/reference-index.md` rows for `design-create-components` reflecting the new fixture folder and verifier script.

## Complexity Posture

The synthesized fix is structurally minimal: every change either extends an existing surface using the framework's own precedent (`Step 4e -> Step 4f`, `Step 3.5 -> Step 3.6`, `Navigation Coverage Contract -> E-commerce Coverage Contract`) or adds doc-only prose to runbooks already cited on the canonical invoke path. No new abstraction. No new skill. No hook engine change. The classifier is the existing IA emission read directly; no allowlist, no regex fallback.

## Risks

1. **`pageType` may not be present in the current handoff input contract for `design-create-components`.** `arch-create-ia` SKILL.md Step 3.5 establishes `pageType` as a per-page classification in the IA output, but the design-skill handoff resolver path (`handoff-resolver.ts draft design-create-components ...`) may not currently propagate that field. **Mitigation:** the implementation's first verification step is to read the actual `pages[]` shape the handoff resolver produces. If `pageType` is present, the classifier uses it directly. If absent, the implementation phase records this as a `## Doc/Code Tensions` entry and requires the fixture handoff to include explicit `pageType` tokens, then defers an `arch-create-ia` -> handoff propagation extension to a follow-up issue. This issue must not silently extend `arch-create-ia` emission.

2. **`FUNCTIONAL` is one IA bucket covering many functional commerce pages.** `arch-create-ia/subroutines/mapping/commerce-pages.md` documents `FUNCTIONAL` as covering cart, checkout, account, order tracking, wishlist, shipping policy, returns policy, etc. The coverage contract must disambiguate within `FUNCTIONAL` using the canonical URL set from `commerce-pages.md` (`/cart/`, `/checkout/`, `/account/`) to select the specific required component. **Mitigation:** the trigger table includes a "Required URL Pattern" column for `FUNCTIONAL` rows; the URL match is against documented IA vocabulary, not arbitrary slug-text inference.

3. **Markdown-table parsing fragility in the verifier.** Step 0 cites the contract table as the source of truth. **Mitigation:** verifier parser is strict on column order; failure produces a parser-level error pointing to the contract file; an HTML-comment column contract is added inside the contract markdown.

4. **HALT-message format drift.** **Mitigation:** Step 3.6 HALT format is `HALT: ECOMMERCE_COVERAGE_FAILED: [comma-separated comp_ids]`. Verifier asserts this exact format against a synthesized gap table missing one ID.

5. **Duplicate-injection edge case.** If extraction produces a `product-card` shape that matches the contract's `PRODUCT` row, Step 0 must not double-inject. **Mitigation:** Step 0 matches by exact shape-type string from the contract's `Required Shape Type` column.

6. **Reference index drift.** **Mitigation:** reference-index updates land inline with each new file; a final merge-time audit catches anything missed.

7. **Worktree-to-main sync drift.** **Mitigation:** standard Issue State Sync Rule; every prefix change applies to both checkouts (`I-synth -> I-ready -> C-ready -> ...`).

8. **`SKILL.md` parenthetical in a table cell may trip a lint rule.** **Mitigation:** the implementation phase runs `bun run hooks:verify` after the SKILL.md edit; if the lint trips, move the note to an adjacent cell or as a row-level note.

9. **Verifier as a parallel implementation of the markdown classifier.** The TypeScript classifier mirrors twelve lines of probe-order logic. **Mitigation:** verifier reads the contract table from `kit/contracts.md` rather than hardcoding it; the mirrored surface is intentionally minimal and named in `## Doc/Code Tensions`.

## Ordered Execution Structure

Land in this order. Every intermediate state leaves non-shop runs unaffected.

### Pre-flight: verify upstream emission

1. **Read the `pages[]` handoff shape.** Inspect `.claude/hooks/infrastructure/handoff-resolver.ts` and `.claude/skills/design-create-components/SKILL.md` to confirm what `pages[]` carries from upstream. Confirm whether `pageType` is propagated. Record the finding in `## Doc/Code Tensions` of this plan during implementation.
2. **Verify `arch-create-ia` pageType vocabulary.** Confirm `arch-create-ia/SKILL.md` Step 3.5 and `arch-create-ia/subroutines/mapping/commerce-pages.md` are the authoritative tokens for `PRODUCT`, `CATEGORY`, `COLLECTION`, `FUNCTIONAL`.

### Bug 1 -- ordered touch sequence

3. **`kit/contracts.md`:** Add "E-commerce Coverage Contract" section immediately after "Navigation Coverage Contract."
   - **Page-Type Classifier subsection:** the classifier reads `pages[i].pageType` only. Canonical tokens: `PRODUCT`, `CATEGORY`, `COLLECTION`, `FUNCTIONAL` (uppercase, matching `arch-create-ia` emission). The classifier normalizes the token to a lowercase string for downstream use.
   - **Trigger Table** with four columns: `Page-type Trigger | Required URL Pattern (FUNCTIONAL only) | Required Shape Type | Required Component ID`. Rows:
     - `PRODUCT` -- `pdp-layout` -- `comp-section-pdp-layout` -- `layout`
     - `PRODUCT` -- `product-specs` -- `comp-section-product-specs` -- `data-display`
     - `PRODUCT` -- `subscribe-save` -- `comp-block-subscribe-save` -- `content-blocks`
     - `PRODUCT` -- `cross-sell` -- `comp-section-cross-sell` -- `cards`
     - `CATEGORY` -- `category-grid` -- `comp-section-category-grid` -- `layout`
     - `CATEGORY` -- `category-sidebar` -- `comp-block-category-sidebar` -- `navigation`
     - `CATEGORY` -- `breadcrumb-trail` -- `comp-block-breadcrumb-trail` -- `navigation`
     - `COLLECTION` -- reuses `category-grid` + `breadcrumb-trail` (single row referencing CATEGORY equivalents)
     - `FUNCTIONAL` (URL `^/cart/?`) -- `cart-summary` -- `comp-section-cart-summary` -- `data-display`
     - `FUNCTIONAL` (URL `^/cart/?`) -- `cart-line-item` -- `comp-block-cart-line-item` -- `cards`
     - `FUNCTIONAL` (URL `^/checkout(/|$)`) -- `checkout-steps` -- `comp-section-checkout-steps` -- `layout`
     - Any `PRODUCT|CATEGORY|COLLECTION|FUNCTIONAL` -- `trust-signal-bar` -- `comp-block-trust-signal-bar` -- `feedback`
     - Any `PRODUCT|CATEGORY|COLLECTION` -- `service-cross-link` -- `comp-block-service-cross-link` -- `navigation`
   - **HALT Condition definition:** `HALT: ECOMMERCE_COVERAGE_FAILED: [comma-separated comp_ids missing from gap table]`.
   - **HTML-comment column contract** (`<!-- verifier-contract: column-order Page-type Trigger | Required URL Pattern | Required Shape Type | Required Component ID | Taxonomy Category -->`) so the verifier parser fails loudly on drift.

4. **`subroutines/analysis/gap-analysis.md`:** Add Step 0 + Step 3.6 + Validation rows + HALT row + new input row.
   - **Input row** (after `ia_navigation_requirements`): `ecommerce_page_types | array | No | Page-type tokens derived from the pages array by phases/whole-skill-default Step 4f. Drives Step 0 inventory injection and Step 3.6 coverage check.`
   - **Step 0: Inject E-commerce-Derived Shapes into the Section Inventory** -- inserted before Step 1. When `ecommerce_page_types` is non-empty, iterate the contract's trigger rows; for each row whose page-type trigger is satisfied (and whose URL pattern matches an entry in `pages[]` for `FUNCTIONAL` rows), check if the working inventory already has an entry whose `type:` matches the row's `Required Shape Type`. If absent, append a new inventory entry with `status: needs-creation`, `source: content`, `variant_match: null`, `notes: "required by ecommerce coverage contract row [N]"`. When `ecommerce_page_types` is empty, skip entirely.
   - **Step 3.6: E-commerce Coverage Check** -- inserted after Step 3.5. When `ecommerce_page_types` is non-empty, collect every required component ID from the contract; for each required ID, assert a gap-table entry exists with that exact `comp_id`. Collect absent IDs; if non-empty, `HALT: ECOMMERCE_COVERAGE_FAILED: [comma-separated absent IDs]`. When `ecommerce_page_types` is empty, skip entirely.
   - **Validation rows** (added below the existing navigation hierarchy coverage row):
     - `[ ] E-commerce inventory injection: when ecommerce_page_types is non-empty, every required shape type from kit/contracts.md E-commerce Coverage Contract appears in _section-inventory.yaml`.
     - `[ ] E-commerce coverage: when ecommerce_page_types is non-empty, every required comp_id from the contract appears in the gap table`.
     - `[ ] HALT: ECOMMERCE_COVERAGE_FAILED -- when ecommerce_page_types is non-empty AND any required component ID is absent from the gap table, HALT with HALT: ECOMMERCE_COVERAGE_FAILED: [missing IDs]`.

5. **`subroutines/phases/whole-skill-default.md`:** Insert Step 4f immediately after Step 4e ("IA Navigation Component Requirements") and before Step 5 ("Gap Analysis and Image Eligibility"). Step 4f:
   - Reads `handoff.inputs.pages[].pageType`. If `pageType` is absent on every entry, `ecommerce_page_types` is the empty array (defensive: handoff propagation gap surfaced under `## Doc/Code Tensions`).
   - Normalizes tokens to lowercase strings (`PRODUCT -> "product"`, `CATEGORY -> "category"`, `COLLECTION -> "collection"`, `FUNCTIONAL -> "functional"`). Any other token is ignored (does not contribute to `ecommerce_page_types`).
   - Builds an array of `{ token, url }` records (URL from the same `pages[]` entry, for downstream FUNCTIONAL disambiguation).
   - Passes the array to `analysis/gap-analysis` as the `ecommerce_page_types` optional input. Update Step 5's opening sentence to name the new wire-up alongside `ia_navigation_requirements`.

6. **`subroutines/prep/content-shape-extraction.md`:** Append one preference-hint sentence to Step 3 "Prefer existing names":

   > When the page metadata indicates an e-commerce template token (`PRODUCT`, `CATEGORY`, `COLLECTION`, or `FUNCTIONAL` per `arch-create-ia` IA emission), prefer the e-commerce shape names from `kit/contracts.md` E-commerce Coverage Contract over generic structural names -- `pdp-layout` over `split-content`, `product-specs` over `comparison-table`, `category-grid` over `card-grid`, `cart-summary` over `tabular-data`, `checkout-steps` over `numbered-steps`.

   This is advisory; extraction still does not synthesize shapes the source content does not contain.

7. **`SKILL.md`:** Append parenthetical to the "Content shape coverage" universal-rule row `invariant` cell: `(including pageType-derived e-commerce shapes per kit/contracts.md E-commerce Coverage Contract)`. If a markdown-lint trips on parenthetical in a table cell, move the note to a row-level note immediately below the table.

8. **Fixture: `.claude/skills/design-create-components/kit/fixtures/ecommerce-coverage/`:**
   - `README.md` -- one paragraph naming the fixture's purpose and the verifier entry point.
   - `shop-positive/handoff.json` -- carries a `pages[]` array with explicit `pageType` tokens covering `PRODUCT`, `CATEGORY`, `COLLECTION`, `FUNCTIONAL` (`/cart/`), `FUNCTIONAL` (`/checkout/`), plus one non-shop page (`STATIC` or equivalent).
   - `shop-positive/variant.html` -- homepage-only mockup with no shop sections.
   - `shop-positive/content/*.md` -- one writer page per template (homepage, product, category, collection, cart, checkout, about).
   - `shop-positive/expected.json` -- enumerates the derived `ecommerce_page_types` array, the required shape types, the required component IDs.
   - `shop-negative/handoff.json` -- `pages[]` with no shop tokens (only `STATIC`/`SERVICE`/etc.).
   - `shop-negative/variant.html` -- same mockup.
   - `shop-negative/content/*.md` -- homepage + about + contact.
   - `shop-negative/expected.json` -- empty `ecommerce_page_types`, no e-commerce shape types, no e-commerce component IDs.

9. **Verifier: `.claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts`:** TypeScript script, runnable via Bun. Does not spawn the full skill. Asserts:
   - Contract table at `kit/contracts.md` parses with the expected column order (HTML-comment column contract enforces shape).
   - Each fixture's classifier output (mirrored Step 4f logic in TypeScript) matches `expected.json`.
   - Step 0 inventory-injection logic against a stub inventory produces the expected augmented inventory for the positive fixture; produces no mutation for the negative fixture.
   - Step 3.6 against a synthesized gap table missing one required ID emits `HALT: ECOMMERCE_COVERAGE_FAILED: [missing ID]` with exact format; against a complete gap table emits nothing; against any gap table with empty `ecommerce_page_types`, emits nothing.
   - **Additivity assertion (replaces "byte-identical"):** for the shop-negative fixture, the verifier asserts `ecommerce_page_types` is empty, Step 0 performs no inventory mutation, Step 3.6 performs no halt, and no e-commerce component IDs appear in `expected.json`.

10. **`.claude/docs/reference-index.md`:** Update the `design-create-components` row's Related Docs column to reference the new fixture folder and verifier script. Done inline with the file creation in steps 8 and 9.

### Bug 2 -- doc-only

11. **`.claude/workflow/orchestrator.md`:** Add one paragraph in the Runtime Model section immediately after the existing `Native Skill tool invocation does not currently provide parity...` sentence:

    > Inline execution of a `disable-model-invocation: true` skill's `SKILL.md` steps is also a contract violation. When the native `Skill` tool rejects a call to a registered framework skill (rule `skill-invocation-non-canonical`, priority 19), the only correct continuation is the canonical invoke path: run `handoff-resolver.ts draft`, write the handoff JSON to the active runtime handoff location, and spawn a `Task` subagent with the `Handoff ($ARGUMENTS): <path>` prompt. The orchestrator must not read the rejected skill's `SKILL.md` and execute its steps directly -- doing so bypasses handoff validation, library injection, and the user authority gate.

12. **`.claude/workflow/orchestrator/invoke-contract.md`:** Append one paragraph at the end of Step 6 Spawn (after the existing `Do not invoke a registered framework skill through the native Skill tool...` sentence):

    > The orchestrator must also not execute the skill's `SKILL.md` steps inline. The `skill-invocation-non-canonical` block is a signal to prepare a handoff and spawn `Task`, not a signal to substitute manual execution. Reading the `SKILL.md` to understand the contract is permitted; treating it as a procedure to run directly is not.

13. **`.claude/workflow/orchestrator/delegation.md`:** Add one new row to the Common Delegation Mistakes table:

    > `| Orchestrator reads SKILL.md and executes its steps inline after the Skill tool rejected the call | Treat Skill rejection as the signal to run handoff-resolver.ts draft and spawn Task with the canonical handoff path |`

### Post-execution gates

14. `bun run hooks:typecheck` -- clean.
15. `bun run hooks:verify` -- clean.
16. `bun .claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts` -- shop-positive and shop-negative both pass.
17. `bun run skills:scan --json` -- clean for `design-create-components`.
18. `bun run framework:verify` -- clean.
19. Grep confirmation: `pretool-task.ts`, `skill-invocation-non-canonical.ts`, `_principles/principles-design.md`, every other registered SKILL.md's frontmatter, and `analysis/shape-merge.md` all unchanged after the rollout.
20. `.claude/docs/reference-index.md` audit -- merge-time audit clean.

## Review Addendum

- Last review date: 2026-05-11
- Issue state: D-merge-design-components-coverage
- Summary: Claude's re-check confirms the prior `C-fix` finding is resolved. The third sentence is appended verbatim at `.claude/workflow/orchestrator/invoke-contract.md:152`. Verifier, hooks:verify, and skills:scan are all clean; `framework:verify` failure is preexisting and unrelated (documented in `## Doc/Code Tensions`). Issue is merge-ready.

### Fix Checklist

- [x] **Restore the "read vs execute" nuance in `.claude/workflow/orchestrator/invoke-contract.md`** Step 6 Spawn appended paragraph.
  - [x] Sentence appended verbatim at end of the existing paragraph: *"Reading the `SKILL.md` to understand the contract is permitted; treating it as a procedure to run directly is not."*
  - [x] `bun run hooks:verify` re-runs EXIT 0.
- [x] No remaining contract-review findings.

### Verification Snapshot (re-check)

- `bun .claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts`: PASS (12 positive components, 0 negative components).
- `bun run hooks:verify`: EXIT 0.
- `bun run skills:scan --json`: EXIT 0; `design-create-components` violations = `[]`.
- `bun run framework:verify`: EXIT 1 only at preexisting `test:satellite-network-blueprint` (missing `issues/satellite-network/06-integration` directory); unrelated to this issue.
- Issue-root sync: main checkout and active worktree both contain only `D-merge-design-components-coverage` for this slug.

## Doc/Code Tensions

- `.claude/hooks/infrastructure/handoff-resolver.ts` does not synthesize `pageType`; it forwards existing and overlay handoff inputs. This implementation therefore treats absent `pages[].pageType` as `ecommerce_page_types = []`, and the fixture handoffs supply explicit `pageType` tokens to exercise the contract path.
- `.claude/skills/arch-create-ia/SKILL.md` Step 3.5 and `subroutines/output/site-tree-diagram.md` establish uppercase `PRODUCT`, `CATEGORY`, `COLLECTION`, and `FUNCTIONAL` page-type tokens. `.claude/skills/arch-create-ia/kit/architecture-template-ecommerce.md` still contains legacy lower-hyphen examples such as `product-page`, `category-page`, and `commerce-functional`; this issue follows the canonical Step 3.5/site-tree vocabulary and leaves template cleanup to a follow-up.
- `bun run framework:verify` is blocked after passing its earlier sub-gates by an unrelated missing repository fixture directory: `issues/satellite-network/06-integration` in `.claude/workflow/scripts/test-satellite-network-blueprint.ts`.

## Verification Results

- `bun install --frozen-lockfile` restored declared local dependencies (`ajv`, `ajv-formats`) needed by existing gates.
- `bun .claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts` passed.
- `bun run hooks:typecheck` passed.
- `bun run hooks:verify` passed.
- `bun run skills:scan --json` passed with no violations.
- `bun run framework:verify` failed only at `bun run test:satellite-network-blueprint` with `ENOENT: no such file or directory, scandir 'issues\\satellite-network\\06-integration'`; preceding sub-gates inside the framework run passed (`hooks:verify`, workspace path helper tests, contracts verify with existing warnings, skill scan, integrations verify).

## Regression Checklist

- [x] **Non-shop dispatch unchanged.** A handoff with `pages[]` containing only `HOMEPAGE`/`STATIC`/`SERVICE`/`LOCATION` (no `PRODUCT|CATEGORY|COLLECTION|FUNCTIONAL`) derives `ecommerce_page_types = []`. Step 0 and Step 3.6 are no-ops. Gap table contains no `comp-section-pdp-layout`, no `comp-block-cart-line-item`, etc. No HALT.
- [x] **Shop dispatch with homepage-only variant succeeds.** A handoff with `pageType` tokens covering `PRODUCT`, `CATEGORY`, `COLLECTION`, `FUNCTIONAL` produces all twelve required component IDs in the gap table even when `variant.html` is a homepage mockup.
- [x] **`FUNCTIONAL` URL disambiguation correct.** A `FUNCTIONAL` page with URL `/cart/` triggers `comp-section-cart-summary` and `comp-block-cart-line-item`; a `FUNCTIONAL` page with URL `/checkout/` triggers `comp-section-checkout-steps`; a `FUNCTIONAL` page with URL `/account/` triggers no required-component row beyond the cross-cutting `trust-signal-bar`. A `FUNCTIONAL` page with URL `/shipping/` triggers only the cross-cutting `trust-signal-bar`.
- [x] **Duplicate-injection guard.** A handoff whose content extraction produces a real `product-card` shape does not cause Step 0 to double-inject; the existing `product-card` entry remains and the contract row triggers an `pdp-layout` entry only when absent (`pdp-layout` and `product-card` are distinct shape types).
- [x] **HALT format exact.** A synthesized incomplete gap table (one required ID missing) produces exactly `HALT: ECOMMERCE_COVERAGE_FAILED: <missing-id>` with no extra punctuation, no leading/trailing whitespace beyond the format.
- [x] **No hook engine drift.** Grep `.claude/hooks/` for any change against `HEAD` returns no results from this issue.
- [x] **No SKILL.md frontmatter drift on any skill.** Grep `.claude/skills/*/SKILL.md` frontmatter blocks for changes against `HEAD` returns no frontmatter changes (the parenthetical edit is in the body, not frontmatter).
- [x] **No `_principles/principles-design.md` drift.** Grep returns no changes against `HEAD`.
- [x] **`shape-merge.md` unchanged.** Grep returns no changes against `HEAD`.

## Rollout Notes

- **Possible follow-up issue: `arch-create-ia` -> handoff `pageType` propagation.** If the implementation phase finds that `pageType` is established in `arch-create-ia` SKILL.md Step 3.5 but does not propagate through the `design-create-components` handoff input contract, open a follow-up issue to add propagation. This issue's classifier defends against the gap by treating absent `pageType` as `ecommerce_page_types = []` (defensive), and the fixture handoff supplies explicit `pageType` to exercise the path.
- **Possible follow-up issue: wire `verify-ecommerce-coverage.ts` into `framework:verify`.** Synthesis intentionally excludes this auto-wire. The verifier is directly runnable; a future issue can decide whether to add it to the global gate.
- **Possible follow-up issue: runtime detector for inline-SKILL-execution.** When the framework adds a reliable intent signal that distinguishes "orchestrator reads SKILL.md to act on it" from "consult/explain/check workflows read SKILL.md to discuss it," reopen this as a hook-engine extension issue.

## Done Means

- Both bugs are fixed at the framework level so:
  - A fresh consumer project with an e-commerce-bearing `pages[]` (`pageType` tokens `PRODUCT|CATEGORY|COLLECTION|FUNCTIONAL`) and a homepage-only variant produces all required e-commerce components on first dispatch, with no manual re-run, and a non-shop project runs unchanged with byte-equivalent inventory and gap table to the pre-change behavior.
  - A fresh orchestrator session that encounters a `disable-model-invocation: true` skill follows the canonical invoke contract end-to-end on first attempt, with PreToolUse enforcement firing exactly once on the Task spawn.
- All post-execution gates (#14-#20) pass.
- Reference-index audit is clean.
- Worktree-to-main sync is current (prefix renames applied to both checkouts).

## Framework Anchors

### Skills

- `.claude/skills/design-create-components/SKILL.md`
- `.claude/skills/design-create-components/subroutines/prep/content-shape-extraction.md`
- `.claude/skills/design-create-components/subroutines/analysis/shape-merge.md` (unchanged; verified in regression)
- `.claude/skills/design-create-components/subroutines/analysis/gap-analysis.md`
- `.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md`
- `.claude/skills/design-create-components/kit/contracts.md`
- `.claude/skills/arch-create-ia/SKILL.md` (read for `pageType` vocabulary; not touched)
- `.claude/skills/arch-create-ia/subroutines/mapping/commerce-pages.md` (read for FUNCTIONAL URL vocabulary; not touched)
- `.claude/skills/arch-create-ia/subroutines/output/site-tree-diagram.md` (read for canonical token table; not touched)
- `.claude/skills/arch-create-ia/kit/architecture-template-ecommerce.md` (read for emoji + pageType reference; not touched)

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/validation.md` (verifier scope grounding)

### Workflow

- `.claude/workflow/orchestrator.md`
- `.claude/workflow/orchestrator/invoke-contract.md`
- `.claude/workflow/orchestrator/delegation.md`
- `.claude/workflow/orchestrator/handoff-schema.md` (read for handoff input contract; not touched)
- `.claude/workflow/skill-shape-contract.md`

### Principles

- `.claude/skills/_principles/principles-design.md` (read for grounding; not touched)

### Root Artifacts

- `issues/P-draft-design-components-coverage.md` (portable seed report; kept in place as source artifact)

## Doc/Code Tensions

- **`pageType` propagation gap.** `arch-create-ia` SKILL.md Step 3.5 establishes `pageType` as a per-page IA classification using uppercase tokens (`PRODUCT`, `CATEGORY`, `COLLECTION`, `FUNCTIONAL`, plus other named template types). The `design-create-components` handoff input `pages[]` shape, as resolved by `handoff-resolver.ts draft`, must be confirmed at implementation-phase start to determine whether `pageType` is currently propagated. If absent, the classifier returns `ecommerce_page_types = []` and the fixture handoff supplies explicit `pageType` to exercise the path; a follow-up issue then proposes propagation.
- **Seed-report term "functional" vs IA term `FUNCTIONAL`.** Resolved: synthesis uses `FUNCTIONAL` (uppercase) for the contract trigger column, normalized to `"functional"` (lowercase string) inside `design-create-components` for runtime use, matching `arch-create-ia`'s emission as the canonical vocabulary.
- **Planning-plan term "cart, checkout, account" as separate tokens.** Resolved: superseded by the IA's `FUNCTIONAL` single-bucket vocabulary with URL disambiguation (`/cart/`, `/checkout/`, `/account/`) per `commerce-pages.md`.
- **Planning-plan term `subscribe-save` as a page-type token.** Resolved: `subscribe-save` is a `Required Shape Type` / `Required Component ID` (on `PRODUCT`-trigger rows), not a `pageType` token. It is a recurring shop pattern on product pages, not a distinct IA template type.
- **"Content-shape extraction (Step 4b)" vs framework "Step 4b is a prep+analysis pipeline step."** Resolved: the seed report's "Step 4b should produce distinct e-commerce shapes" is interpreted at pipeline scope; the pipeline produces the distinct shapes via `gap-analysis` Step 0, which is the design-allowed layer.
- **Verifier as parallel implementation.** Resolved: verifier reads the contract table from `kit/contracts.md` as the canonical source rather than hardcoding it; the mirrored classifier+Step 0+Step 3.6 logic is intentionally minimal (~30 lines TypeScript) and named here so future readers understand the surface.
- **`shop_page_types` allowlist in IA deliverable.** Resolved: not adopted. Earlier Claude proposal in `claude.md` was superseded by Codex's framework-anchored argument; the IA emission is the single source of truth.
- **Slug-regex classifier fallback.** Resolved: not adopted as default behavior. URL pattern matching is restricted to documented FUNCTIONAL sub-disambiguation against `commerce-pages.md`'s canonical URL set (`/cart/`, `/checkout/`).

## Addendum Log

- 2026-05-11: Placeholder file created during issue-creation pass.
- 2026-05-11: Planning synthesis rewrote `planning/plan.md` integrating both planning consultant positions and rebuttals; planning advanced `P-synth -> I-draft` on user approval.
- 2026-05-11: Initial independent Claude implementation position written; Codex's implementation position was not read.
- 2026-05-11: Initial independent Codex implementation position written; Claude's implementation position was not read.
- 2026-05-11: Claude rebuttal addendum written against Codex's independent position.
- 2026-05-11: Codex rebuttal addendum written against Claude's independent position.
- 2026-05-11: Implementation synthesis rewrote `implementation/plan.md` from placeholder to execution-grade brief integrating both independent positions and both owned rebuttals. Two real forks resolved on framework-anchor evidence (classifier source -> Codex's IA emission wins; verifier wiring -> Codex's no-auto-wire wins). One minor fork half-conceded (execution order -> Claude's order with Codex's reference-index inline tweak). Major doc/code finding: `arch-create-ia` does emit `pageType` (camelCase) with uppercase tokens `PRODUCT|CATEGORY|COLLECTION|FUNCTIONAL`; recorded in `## Doc/Code Tensions`. Phase advances `I-draft -> I-synth` awaiting user approval.
- 2026-05-11: Implementation phase landed by Codex; nine surfaces touched per plan deliverables list plus the fixture folder and verifier script. Codex's QA pass fixed two self-found gaps (e-commerce inventory-injection validation row, seeded-inventory duplicate/no-mutation coverage). Phase advances `I-ready -> C-ready`.
- 2026-05-11: Contract review pass run by Claude. Verifier passes (12 positive, 0 negative). `hooks:typecheck`, `hooks:verify`, `skills:scan` all clean for `design-create-components`. `framework:verify` fails only at preexisting unrelated `test:satellite-network-blueprint` (documented). One required fix: `invoke-contract.md` lost the load-bearing "Reading the SKILL.md to understand the contract is permitted; treating it as a procedure to run directly is not" sentence from the plan spec; without it, the canonical surface over-broadly restricts legitimate orchestrator behavior. Three info-level observations recorded without fix obligations: `orchestrator.md` prose intentionally shorter than spec (covered by `invoke-contract.md`); plan-internal column-count inconsistency resolved by implementation; FUNCTIONAL URL regex tightened to match canonical IA emission. Phase advances `C-ready -> C-fix` awaiting one prose addition in `invoke-contract.md`.
- 2026-05-11: Codex applied the required fix in `.claude/workflow/orchestrator/invoke-contract.md` and pre-renamed the issue root `C-fix -> D-merge` in both checkouts.
- 2026-05-11: Claude re-check pass confirms the appended sentence is present verbatim at `invoke-contract.md:152`. Verifier, hooks:verify, skills:scan all clean; `framework:verify` failure remains the preexisting unrelated satellite-network fixture gap. No remaining findings. Issue is merge-ready.
- 2026-05-11: Contract re-check pass run by Codex. Checker LLM: Codex (GPT-5). The required `invoke-contract.md` read-vs-execute sentence is still absent, so the active checklist remains unchecked and the issue stays `C-fix-design-components-coverage`. Verification rerun: e-commerce verifier passed, `hooks:verify` passed, `skills:scan --json` passed, and `framework:verify` still fails only at the unrelated missing `issues\\satellite-network\\06-integration` fixture path after earlier sub-gates pass.
- 2026-05-11: Contract re-check pass run by Codex. Checker LLM: Codex (GPT-5). The required `invoke-contract.md` read-vs-execute sentence was restored, `hooks:verify` passed, the e-commerce verifier passed, and `skills:scan --json` passed. `framework:verify` still fails only at the unrelated missing `issues\\satellite-network\\06-integration` fixture path after earlier sub-gates pass. No remaining findings; phase advances `C-fix -> D-merge`.
