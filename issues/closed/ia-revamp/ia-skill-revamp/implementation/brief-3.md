# Brief 3: docs outside the IA skill (U3)

Worktree: `/home/ivan/.akrogon/worktrees/framework/ia-skill-revamp-u3`. Wave 1. Needs nothing landed first. No shared test resource. U2 rewrites `arch-create-ia` in parallel. Do not touch it.

## 1. Goal

Bring every doc outside `arch-create-ia` in line with the revamped IA (plan D10, D14, D15, D16, D18, D19):
- the IA stop content in three blueprints
- one output file name
- the page plan in the audit rules
- no names of the four removed subroutines
- the geo page case in write-content Step 5b

## 2. Acceptance criteria

1. `[ia-c8]`, your share: none of your owned files contains `detection/business-scope`, `detection/business-type`, `mapping/plb-locations` or `mapping/sab-service-areas`. Check with `grep -rnE "detection/business-scope|detection/business-type|mapping/plb-locations|mapping/sab-service-areas" <owned paths>`. Use a kept subroutine as the example instead (for example `detection/business-model`, `mapping/local-pages`, `structure/url-design`).
2. `[ia-c10]`, blueprint part: in each of the three blueprints, the first line under `## User Checkpoints` that matches `/\bIA\b|information architecture/i` must match all six of `/keyword group/i`, `/page list/i`, `/merge/i`, `/title suggestion/i`, `/geo page/i`, `/no (area )?fact/i`. Today that line is "2. **After Phase 2 (IA):** ...". Rewrite it, for example: "2. **After Phase 2 (IA):** Approve on one screen: keyword groups, page list, every merge with its reason, title suggestions, geo pages with their office and fact count, and areas with no fact (no page yet)." The national and e-commerce blueprints keep their own focus words and can say geo pages are none outside local. The stop is the existing `checkpoint: true` on `information-architecture`. Add no stop before the reads.
3. `[ia-c15]`, doc part: `extract-unit-specs.md` matches `/geo page[^.\n]*(its own area|own area)/i`. Step 5b item 2 gains the bullet "A geo page covers its own area, named as its page-plan entry's `area`." Line 251's pointer to the deleted plb/sab files points to `.claude/skills/arch-create-ia/subroutines/mapping/local-pages.md` instead.
4. `bun test --isolate ./.claude/hooks/tests/architecture-url-depth.test.ts` passes (D19):
   - The URL Depth block keeps "non-empty path segments", "at most 2", "existing live URL" and "exempt".
   - It gains: geo area pages under an office location page (`/locations/<location-slug>/<area-slug>/`) are exempt.
   - The block must not contain the words "combo", "slash", "prefix" or "shape".
5. `bun run contracts:verify` exits 0, or fails only on `skill-dependencies.yaml` sync for `arch-create-ia`. U2 regenerates that file. Report which.

You write and edit no test.

## 3. Read first

- The blueprints' IA phase blocks:
  - `.claude/workspaces/website/blueprints/local-business-website.md` around lines 360-370, 815-835, 1450-1490, 1696-1710.
  - the matching sections of `national-brand-website.md` and `ecommerce-website.md` (whose Phase 2 block at about line 793-800 lists `detection/business-scope`).
- `.claude/skills/test-audit-deliverable/libraries/rules/architecture.md`.
- `.claude/hooks/tests/architecture-url-depth.test.ts`, `.claude/hooks/tests/ia-spine.test.ts:2692-2737` (c8, c10), `:2609-2625` (c15).
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:251` and Step 5b (`:725-740`).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owned paths:
- `.claude/workspaces/website/blueprints/{local-business-website,national-brand-website,ecommerce-website}.md`
- `.claude/skills/test-audit-deliverable/libraries/rules/architecture.md`
- `.claude/docs/{creating-components.md,llm-context.md,framework-overview.md}`
- `.claude/skills/meta-create-blueprint/{libraries/blueprint-quickref.md,subroutines/detection/subroutine-scanning.md}`
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`

The IA skill after U2 (facts to write against):
- Routes:
  - `default` = detection/competitors, mapping/title-suggestions, mapping/local-pages, structure/url-design, output/site-tree-diagram.
  - `national-brand` = detection/competitors, mapping/title-suggestions, detection/business-model, mapping/solution-hierarchy, mapping/industry-verticals, mapping/content-hub, structure/url-design, output/site-tree-diagram.
  - `ecommerce` = detection/competitors, mapping/title-suggestions, detection/ecommerce-model, mapping/product-catalog, mapping/commerce-pages, mapping/buying-guides, structure/url-design, output/site-tree-diagram.
  - `targeted` = targeted/apply-change.
- Outputs in `/.spec/workspaces/[workspace]/deliverables/architecture/ia/`:
  - `[project].md` (the tree deliverable, produces `ia_path`)
  - `navigation.md` (`navigation_path`)
  - `page-plan.yaml` (`page_plan_path`)
  - `competitors.yaml` (`competitor_marks_path`)
  - `suggestions.yaml`
- One name everywhere (D15): blueprint `[project]-navigation.md` becomes `navigation.md`. Blueprint and audit prose that says "architecture.md" names `ia/[project].md`.
- Inputs: `phrases_path` (keywords `phrases.yaml`), `competition_report_path` (competition `report.yaml`), `business_data_path`. Scope comes from the route. Office type per office comes from `facts/gbp-profiles.yaml`. The model comes from `facts/market.yaml`.
- Tree: five columns, `[emoji] Name | /url | TYPE | pageType | "keyword"`, under `## Page Hierarchy` (the IA's `kit/contracts.md` holds the format).
- Page plan `{routes: [{route, page_role, pages?, services?, reads?, offices?, locks?, office?, area?, parent?}]}`, checked by `bun .claude/skills/arch-create-ia/scripts/check-page-plan.ts` (exit 0 clean, exit 1 one `<CODE> <detail>` per problem).

Blueprint edits:
- Phase 2 IA deliverable lists name the five outputs.
- The ecommerce Phase 2 subroutine sequence follows the route above.
- Wireframing and later input lists name `ia/[project].md` and `navigation.md`.
- The stop line follows criterion 2.
- No other phase changes.

Audit rule edits (`architecture.md`, the `arch-create-ia` section only):
- Tree Diagram Format matches the five columns.
- Navigation Files: `[project].md`, `navigation.md` and `page-plan.yaml` must all exist (Critical if any is missing).
- Add a Page Plan rule: `page-plan.yaml` exists and `check-page-plan.ts` exits 0 (Critical).
- URL Depth gets the geo exception (criterion 4).
- Replace "architecture.md" with `[project].md`.
- The audit run in a later unit must fail an IA without `page-plan.yaml` with a finding naming the page plan.

Docs and meta-create-blueprint: swap the removed example names for kept ones. In `subroutine-scanning.md` the arch-create-ia example tables list the current `default` route subroutines.

## 5. Do-not, reasons and exceptions

- Do not edit `.claude/skills/arch-create-ia/**`, tests, fixtures or the regenerated `skill-dependencies.yaml` / `context-loading-coverage.md`. U2 owns them and tests are locked. Return a mismatch if a change there is needed.
- Do not reword unrelated blueprint phases or add a checkpoint. Scope is the IA surfaces only.
- Do not use "combo", "slash", "prefix" or "shape" in the URL Depth block. The url-depth test refuses them.

Reasons restated: owned paths keep the parallel units disjoint. Locked tests protect criteria. Minimal blueprint edits avoid widening scope. The test bans those words. A revised brief from A is the only exception.

## 6. Ordered steps

1. Install deps: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Blueprints (criteria 1, 2).
3. Audit rule (criterion 4).
4. Docs, meta-create-blueprint, extract-unit-specs (criteria 1, 3).
5. Run the commands. Commit once with a plain message (no co-author line).

Advisory size: 9 files, under 40 turns.

## 7. Commands

- `akrogon run-check --name u3-url -- bun test --isolate ./.claude/hooks/tests/architecture-url-depth.test.ts`
- `akrogon run-check --name u3-c10 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts --test-name-pattern '\[ia-c10\]'`. Expected: the blueprint assertions pass and the test then fails reading the Buffalo recording (missing until a later unit).
- `akrogon run-check --name u3-c8 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts --test-name-pattern '\[ia-c8\]'`. Expected: the remaining hits are only under `.claude/skills/arch-create-ia` or `context-loading-coverage.md` (U2's).
- `akrogon run-check --name u3-contracts -- bun run contracts:verify`

## 8. Done-when and report

Done when criteria 1-5 hold as stated. Cite each `check <label>: <exit> <path>` line. Return the commit id.

Changed files and reasons:
Tests run:
Known limitations:
Unverified criteria:
