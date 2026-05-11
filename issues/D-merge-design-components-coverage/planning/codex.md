# Position

The issue should be planned as two framework-contract repairs, not as a consumer-project workaround. The first repair belongs inside the existing `design-create-components` pipeline: e-commerce page intent must enter the component inventory before `analysis/gap-analysis`, and `gap-analysis` must then enforce that every required e-commerce shape reaches the gap table. The second repair belongs in the orchestrator runbooks: registered framework skills with `disable-model-invocation: true` must only run inside the canonical handoff plus `Task` envelope, never by the orchestrator reading `SKILL.md` and executing the skill steps itself (`.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/invoke-contract.md`).

For Bug 1, I do not think a pure gap-analysis-only fix is enough. `analysis/gap-analysis` can halt on missing coverage, but it receives `content_only_sections` from `analysis/shape-merge`; if `prep/content-shape-extraction` never emits product/category/cart/checkout shapes for an e-commerce-bearing `pages` array, the gap table has no durable inventory item to enforce. The smallest reliable plan is therefore a hybrid: add a deterministic e-commerce requirement derivation from `pages`, materialize those requirements as semantic content-originated shapes before or during `shape-merge`, and make `gap-analysis` the blocking coverage owner.

The existing surfaces already support this direction. `design-create-components/SKILL.md` requires `pages`, advertises `prep/content-shape-extraction`, `analysis/shape-merge`, and `analysis/gap-analysis`, and names content shape coverage as a universal rule owned by `gap-analysis` plus `build/component-construction`. `content-shape-extraction.md` already lists e-commerce-like shapes (`product-card`, `category-card`, `review-rating`, `cart-line-item`), `shape-merge.md` already deduplicates by exact semantic `type`, and `gap-analysis.md` already has the navigation coverage precedent with a blocking HALT. Extending those existing surfaces fits the skill-shape model better than adding a new skill or parallel abstraction, because `SKILL.md` owns universal invariants while subroutines own specific execution procedures (`.claude/workflow/skill-shape-contract.md`).

For Bug 2, the code confirms that the native `Skill` tool is blocked only when that tool is called. The PreToolUse `Task` hook is where enforcement, prompt mutation, library injection, and authority checks can run. If the orchestrator reads a registered skill file and performs its steps directly through ordinary tools, the framework has no comparable enforcement event. The runbooks already say registered framework skills use `Task`, but they should explicitly name the inline-execution-after-Skill-rejection path as a violation and identify `handoff-resolver.ts draft -> handoff write -> Task spawn` as the only valid continuation (`.claude/workflow/orchestrator/invoke-contract.md`, `.claude/workflow/orchestrator/handoff-schema.md`).

# Recommended Direction

Plan Bug 1 around an explicit `ecommerce_requirements` concept derived from `pages`, with the executable enforcement still concentrated in the current component pipeline.

1. Extend `prep/content-shape-extraction.md` so the prep pass has a page-type-aware e-commerce requirement step. When `pages` contains product, category, cart, checkout, account, subscribe-save, or equivalent functional shop template types, it must emit stable semantic shapes even if the chosen homepage variant has no shop section and even if the written markdown lacks an obvious table/card marker.
2. Keep the shape names specific and reusable. I would use a required set such as `product-detail-panel`, `product-specs-table`, `subscribe-save-panel`, `trust-signal-bar`, `category-product-grid`, `cart-line-item`, `cart-summary`, `checkout-steps`, and `cross-sell-grid`, with `review-rating` and `breadcrumb-trail` required when page evidence calls for them.
3. Update `analysis/shape-merge.md` only enough to preserve these synthesized or page-type-derived shapes as first-class semantic types. It should not collapse them into generic `card-grid`, `comparison-table`, or `cta-block` entries, because its current dedupe model treats the exact `type` string as the semantic identity.
4. Update `analysis/gap-analysis.md` with `ecommerce_requirements` alongside the existing `ia_navigation_requirements` pattern. The coverage step should add or verify gap-table entries for every required shop component, mark their `source` as `content` unless a better source value is introduced in the contract, and halt with `HALT: ECOMMERCE_COVERAGE_FAILED: [missing types]` if any required e-commerce type is absent.
5. Update `kit/contracts.md` with an e-commerce coverage contract parallel to the navigation coverage contract. This should enumerate required component types per shop template kind, define the halt code, and clarify that a homepage-only variant is aesthetic input, not permission to skip shop components.
6. Update `build/component-construction.md` only if needed to name e-commerce-originated components as ordinary content-originated components that synthesize structure from the shape and aesthetics from the variant. The design principle should remain fidelity to the upstream aesthetic while still serving the page's communication need (`.claude/skills/_principles/principles-design.md`).

Plan Bug 2 as documentation and runbook hardening, with hook-engine expansion explicitly out of scope for this issue.

1. Update `.claude/workflow/orchestrator.md` Runtime Model to state that inline execution of a registered framework skill is forbidden, including the concrete failure pattern: native `Skill` call rejected, orchestrator reads `SKILL.md`, then performs the skill's steps directly.
2. Update `.claude/workflow/orchestrator/invoke-contract.md` Step 6 to say that when `skill-invocation-non-canonical` blocks a native `Skill` call, the orchestrator must continue with handoff resolution and `Task` spawn. It must not treat the block as permission to manually execute the skill.
3. Update `.claude/workflow/orchestrator/delegation.md` common mistakes with the same failure mode. This is where the orchestrator looks when deciding whether manual work is allowed, so the prohibited manual path should be visible there.
4. Do not add a new hook that tries to detect "read SKILL.md then act like the skill." That pattern is too broad to distinguish from legitimate exploration without a more explicit runtime signal, and the issue's constraints exclude hook-engine expansion.

# Risks

The main Bug 1 risk is under-specifying what counts as an e-commerce-bearing page. If the plan only says "product/category/functional" without a concrete template list or normalization rule, implementers may catch PDP and category pages but miss cart, checkout, subscribe-save, account, comparison, or bundle pages. The implementation plan should name the accepted page fields and template tokens it reads from `pages`.

The second Bug 1 risk is creating required components directly in `gap-analysis` without adding them to the shape inventory. That would satisfy a narrow halt check but leave `shape-merge`, component notes, and downstream construction without a clear structural sample. The safer route is to let page-type-derived shapes become inventory entries first, then let `gap-analysis` enforce coverage.

The third Bug 1 risk is aesthetic drift. E-commerce shapes that do not exist in the selected variant must still inherit the variant's typography, rhythm, color, and interaction tier. The current component-construction rules already cover content-originated components, so the plan should reuse that path instead of creating a separate "shop component" construction lane.

The Bug 2 residual risk is that runbook prose cannot mechanically stop an orchestrator that ignores the runbook. That limitation is acceptable for this issue because the available hook surfaces only see tool calls, and the framework already blocks the native `Skill` tool path. A runtime detector should be a separate issue if the team wants a new explicit signal for "I am about to execute a registered skill inline."

# Simpler Alternative

The simplest acceptable version is:

- Add the e-commerce requirement table and halt code to `kit/contracts.md`.
- Add one page-type-derived requirement pass to `prep/content-shape-extraction.md`.
- Add one `ECOMMERCE_COVERAGE_FAILED` enforcement step to `analysis/gap-analysis.md`.
- Add the inline-execution prohibition to the three orchestrator runbooks.
- Add a small worked fixture or fixture-like acceptance artifact proving an e-commerce `pages` array plus a homepage-only variant still yields the required shop components.

I would avoid changing `shape-merge.md` unless implementation proves it collapses or drops the new shapes. Its current exact-type dedupe rule is already the behavior we want.

# Checklist

- [ ] Confirm the exact `pages` fields and template tokens that identify product, category, cart, checkout, subscribe-save, and other functional e-commerce pages.
- [ ] Define `ecommerce_requirements` as a deterministic structure derived from `pages`, not from chosen variant HTML.
- [ ] Extend `prep/content-shape-extraction.md` so e-commerce-bearing `pages` produce stable semantic shapes even when content markers are sparse.
- [ ] Keep `analysis/shape-merge.md` unchanged unless testing shows the new shapes are not preserved as exact semantic types.
- [ ] Extend `analysis/gap-analysis.md` with an e-commerce coverage check parallel to Step 3.5 navigation coverage.
- [ ] Define `HALT: ECOMMERCE_COVERAGE_FAILED: [missing types]` and the required component matrix in `kit/contracts.md`.
- [ ] Add the e-commerce coverage invariant to `design-create-components/SKILL.md` without broadening the skill's scope.
- [ ] Verify non-e-commerce `pages` arrays do not trigger e-commerce requirements or new halts.
- [ ] Add or identify an existing fixture location for the homepage-only variant plus e-commerce `pages` acceptance case.
- [ ] Update `.claude/workflow/orchestrator.md` to forbid inline execution of registered framework skills.
- [ ] Update `.claude/workflow/orchestrator/invoke-contract.md` Step 6 so a `skill-invocation-non-canonical` block points only to handoff resolution and `Task` spawn.
- [ ] Update `.claude/workflow/orchestrator/delegation.md` common mistakes with the native-Skill-rejected-then-inline-executed failure mode.
- [ ] Leave hook-engine expansion out of this issue unless synthesis explicitly changes scope.
- [ ] Run `bun run hooks:typecheck`, `bun run skills:scan --json`, and `bun run framework:verify` after implementation.

## Rebuttal Addendum

Claude and I agree on the broad shape: use the existing `design-create-components` pipeline, keep `gap-analysis` as the blocking enforcement point, avoid a new e-commerce skill or parallel abstraction, and fix the orchestrator bypass in the existing runtime runbooks rather than expanding the hook engine. That shared posture fits the framework's skill and subroutine ownership model: `SKILL.md` carries universal invariants, while subroutines carry executable procedures (`.claude/workflow/skill-shape-contract.md`).

The main place I disagree is Claude's claim that extraction-side vocabulary is sufficient and that Bug 1 can be solved mostly by a `gap-analysis` sibling step. That is close, but it does not fully meet the issue's acceptance criteria. The planning brief requires content-shape extraction to produce distinct e-commerce shapes even when the variant HTML has no shop-specific sections. A gap-analysis step that directly adds required `comp-*` entries from `pages` may create components, but it does not prove those e-commerce shapes entered the content-shape inventory, received representative structural samples, survived `shape-merge`, or became normal `source: content` inputs to component construction. The current framework pipeline treats content-originated components as shape-derived inventory that flows through extraction, merge, gap analysis, and construction, so the safest plan should preserve that flow rather than let `gap-analysis` manufacture the first durable record of the missing shop surface (`.claude/skills/design-create-components/subroutines/analysis/shape-merge.md`, `.claude/skills/design-create-components/subroutines/analysis/gap-analysis.md`).

I would synthesize Claude's approach with one strengthening: keep Claude's `ecommerce_page_types` or `ecommerce_requirements` derivation, but require it to materialize page-type-derived semantic shapes before the coverage halt runs. That materialization can live in `prep/content-shape-extraction.md`, in `phases/whole-skill-default.md` before `shape-merge`, or as a tiny pre-gap inventory normalization step if synthesis prefers fewer prep edits. The key invariant is that required shop shapes become part of `_section-inventory.yaml` before `gap-analysis` verifies coverage. `gap-analysis` should still add/adapt gap-table rows and own `HALT: ECOMMERCE_COVERAGE_FAILED`; it just should not be the first place the framework remembers that PDP/specs/cart/checkout shapes exist.

Claude's proposed one-sentence prep hint is useful but too soft for the reported failure. The bug happened because homepage-only variant HTML plus sparse or generic written content allowed the skill to complete without dedicated shop components. A "prefer e-commerce names" note depends on the extractor already seeing recognizable shop content. The issue asks for deterministic behavior from the `pages` input itself. Therefore the implementation contract should require a page-type-aware e-commerce shape derivation, not merely a naming preference.

On Bug 2, I agree with Claude's doc/runbook-only recommendation. The live hook surfaces support that conclusion: `skill-invocation-non-canonical` can block the native `Skill` tool, and `pretool-task.ts` can run enforcement on `Task`, but ordinary Read/Write/Bash execution has no single hook event that proves "the orchestrator is now running a registered skill inline." Trying to detect that stream would either miss the failure or block legitimate orchestrator exploration. The correct planning decision is to make the inline-execution prohibition explicit in `orchestrator.md`, `invoke-contract.md`, and `delegation.md`, and to leave runtime detection as a separate future issue if the framework later adds a reliable intent signal (`.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/invoke-contract.md`, `.claude/workflow/orchestrator/delegation.md`).

I also agree with Claude that `SKILL.md` does not need a new universal rule row if the existing "Content shape coverage" invariant remains the umbrella. The synthesis should, however, name e-commerce coverage inside that rule or its executable owner notes so future readers do not treat it as only generic IA-section coverage. The framework vocabulary surfaces describe skills as single-outcome workers and subroutines as techniques inside them, so this should remain a refinement of `design-create-components`, not a new skill boundary (`.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`).

## Addendum Log

- 2026-05-11: Placeholder file created during issue-creation pass.
- 2026-05-11: Replaced placeholder with Codex's independent planning position after reading the planning brief, framework vocabulary docs, relevant `design-create-components` subroutines, orchestrator invoke/delegation runbooks, hook guard surfaces, and design principles. Claude's consultant file was not read.
- 2026-05-11: Added Codex rebuttal addendum after reading Claude's independent planning position only; Claude's rebuttal addendum was not read or answered.
