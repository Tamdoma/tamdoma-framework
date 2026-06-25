# Position

The planning decision is implementation-ready in intent, but the implementation brief itself is still a stale scaffold: it says "Pending planning approval" while the lifecycle is already `I-draft` and the planning brief is synthesized. Treat the planning brief as the inherited decision for this position, and require implementation synthesis to rewrite `implementation/plan.md` into a real execution contract before the issue can move to `I-ready`. `issues/open/build-missing-404/planning/plan.md`; `issues/open/build-missing-404/implementation/plan.md`

Against the live `dev-build-astro` surfaces, the smallest implementation should sharpen three parts of the plan.

1. The single-writer step should be a `finalize/page-assembly-finalize` subroutine, not a new prep-style partition. The skill already has a `finalize/` partition and `finalize/content-extraction-finalize` is explicitly the single-writer-after-batches model for shared artifacts. `.claude/skills/dev-build-astro/SKILL.md`; `.claude/skills/dev-build-astro/subroutines/finalize/content-extraction-finalize.md`

2. Registration has to cover both advertisement and deterministic local planning. Website blueprints call `dev-build-astro` with `scope: page-assembly` and no explicit `subroutines` array, while `dev-build-astro` executes an explicit `handoff.subroutines` array without substitution only when one is present. `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/skills/dev-build-astro/SKILL.md` That means the fix must update the page-assembly local-plan path so `prep/compute-batch-assignments` runs, then the parallel `batch/page-assembly-batch` agents run, then `finalize/page-assembly-finalize` runs exactly once. `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md`; `.claude/skills/dev-build-astro/subroutines/batch/page-assembly-batch.md`

3. The BaseLayout head-slot change in the planning brief should not be applied blindly. The short `whole-skill-default.md` example lacks a robots prop and head slot, but the same surface says to load `kit/pattern-layout-template.astro`; that kit template already exposes `noIndex?: boolean`, emits the robots directive in `<head>`, and already contains `<slot name="head" />`. `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`; `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` The implementation should first confirm the dispatch path emits that kit template; if it does, use the existing `noIndex` prop or existing head slot and do not add a duplicate layout seam.

# Recommended Direction

Implement this as a focused framework change with five ordered workstreams.

**Workstream 1 - Replace the stale implementation brief during synthesis.** The implementation plan must stop saying planning is pending and must carry the actual target surfaces: `subroutines/finalize/page-assembly-finalize.md`, `.claude/skills/dev-build-astro/SKILL.md`, `verification-gates.json`, `scripts/verify-404.js`, and any fixture paths. `issues/open/build-missing-404/implementation/plan.md`

**Workstream 2 - Add `finalize/page-assembly-finalize`.** Model it after `finalize/content-extraction-finalize`: verify all page batches are complete, run in one single-writer context, skip if `src/pages/404.astro` already exists, and write one default `src/pages/404.astro` otherwise. `.claude/skills/dev-build-astro/subroutines/finalize/content-extraction-finalize.md`; `.claude/skills/dev-build-astro/subroutines/batch/page-assembly-batch.md`

The generated page should use `BaseLayout`, a friendly one-H1 "Page Not Found" shape, a homepage link, and inherited site navigation. If the kit template is the live layout source, prefer `<BaseLayout title="Page Not Found" description="..." noIndex={true}>` because it lands the robots directive in `<head>` through an existing typed prop; using the existing `<slot name="head" />` is also acceptable if synthesis wants the tag text in the page file. `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`

**Workstream 3 - Wire page-assembly local planning.** Add the new subroutine to the `## Subroutines` table and make the local plan for `scope: page-assembly` append the finalize step after all bounded page-assembly batches. `.claude/skills/dev-build-astro/SKILL.md` Do not edit the three website blueprints for dispatch unless verification proves their Phase Contracts require a new row for the new gate. `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`

**Workstream 4 - Keep affordances evidence-bound.** The finalize step may read the full pages list, navigation spec, `component_map`, existing shared route-family files, and real generated page routes. It must never branch on blueprint identity and must never request a canonical projection outside `county-grouped-cities`, `service-family-routes`, and `location-family-routes`, because unknown production projections halt. `.claude/docs/canonical-data-sources.md`; `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`; `.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md`

**Workstream 5 - Add a blocking verification gate.** Add `scripts/verify-404.js` following the CommonJS CLI/self-test style used by existing gates such as `verify-markdown-leak.js`. `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js` It should fail when `dist/404.html` is missing and fail when the file is a refresh-redirect stub rather than a real 404 page. Register it in `verification-gates.json` as a development-phase blocking gate and add fixtures under `scripts/fixtures/verify-404/`. `.claude/skills/dev-build-astro/verification-gates.json`; `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`

# Risks

- **Implementation plan staleness.** `implementation/plan.md` is not yet an execution contract. If synthesis copies it forward unchanged, implement-issue will be under-specified even though the planning plan is solid. `issues/open/build-missing-404/implementation/plan.md`

- **Duplicate BaseLayout seam.** The planning brief asks to add a head slot, but the canonical kit template already has both a head slot and `noIndex`. Adding the same seam again would be churn and could mislead future agents about which layout source is authoritative. `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`

- **Unregistered local-plan step.** Adding `subroutines/finalize/page-assembly-finalize.md` without adding it to the subroutine table and the page-assembly scope plan would leave the file inert. `.claude/skills/dev-build-astro/SKILL.md`

- **Gate coverage ambiguity.** The hook-enforced registry reads `verification-gates.json`, but the website blueprints also carry Phase Contract rows for several script gates. `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`; `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md` Implementation synthesis should require `bun run framework:verify` after adding the gate; if it fails only because a contract row is required, the synthesis should explicitly approve the narrow blueprint-row edits as gate registration plumbing rather than per-blueprint behavior logic.

- **Affordance overreach.** Ecommerce category/product links and search must come from real pages, nav entries, or components. There is no production product/category canonical projection, and unknown projection names halt. `.claude/docs/canonical-data-sources.md`

# Simpler Alternative

Ship the universal floor first inside `finalize/page-assembly-finalize`: `BaseLayout`, `noIndex`, one H1, friendly copy, homepage link, override skip, and the blocking gate. `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`; `.claude/skills/dev-build-astro/verification-gates.json`

This is the smallest change that closes the original SEO phantom-page failure. I would still leave the affordance hooks in the subroutine wording as evidence-bound optional enhancements, but I would not let absent ecommerce search/category signals block the default 404.

# Checklist

### Implementation brief cleanup
- [ ] Rewrite `implementation/plan.md` during implementation synthesis so it no longer says planning is pending.
- [ ] Carry forward the implementation-time Doc/Code Tensions: existing finalize partition, existing kit layout head/noIndex surface, and gate contract ambiguity.

### Single-writer finalize subroutine
- [ ] Add `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`.
- [ ] Use the existing finalize frontmatter/document shape.
- [ ] Verify all page batches have completed before writing the shared 404.
- [ ] Skip when `src/pages/404.astro` already exists.
- [ ] Write one `src/pages/404.astro` and never write from inside `batch/page-assembly-batch`.

### Page shape
- [ ] Use `BaseLayout`.
- [ ] Prefer existing `noIndex={true}` if the dispatch path emits `kit/pattern-layout-template.astro`.
- [ ] Otherwise use the existing or newly confirmed named head slot so robots metadata lands in `<head>`.
- [ ] Include exactly one visible H1 with "Page Not Found" or equivalent.
- [ ] Include a homepage link in all cases.
- [ ] Add only signal-backed links or controls from real nav, page, route-family, component, or built-route evidence.

### Registration
- [ ] Add `finalize/page-assembly-finalize` to the `dev-build-astro` subroutine table.
- [ ] Update the page-assembly local-plan path so the finalize step runs once after bounded page batches.
- [ ] Do not modify website blueprint phase dispatch unless `framework:verify` proves a Phase Contract row is required for the new gate.

### Verification
- [ ] Add `.claude/skills/dev-build-astro/scripts/verify-404.js`.
- [ ] Implement `verifyDist(projectPath)` with explicit failure messages for missing `dist/404.html` and refresh-redirect stub content.
- [ ] Add `--self-test`.
- [ ] Add fixtures for pass, missing, and refresh-stub cases.
- [ ] Register the gate in `.claude/skills/dev-build-astro/verification-gates.json` with `"phases": ["development"]` and `"blocking": true`.

### Regression
- [ ] Run the new `verify-404.js --self-test`.
- [ ] Run the existing relevant fixture scripts if touched: markdown leak, H1 meta content, and route source fixtures.
- [ ] Run `bun run framework:verify`.
- [ ] Confirm no blueprint behavior changes beyond shared page-assembly coverage.

## Rebuttal Addendum

Claude's implementation position is directionally correct and improves the execution contract in two places: it independently identifies the existing `finalize/` partition as the right single-writer home, and it correctly treats the planning brief's BaseLayout change as conditional rather than automatic. `.claude/skills/dev-build-astro/SKILL.md`; `.claude/skills/dev-build-astro/subroutines/finalize/content-extraction-finalize.md`; `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`

I would carry three Claude points straight into synthesis.

1. **Use `finalize/page-assembly-finalize`.** This is not just a naming preference. The live `finalize/content-extraction-finalize` subroutine says it runs after batches in a single-writer context, and `batch/page-assembly-batch` forbids cross-batch coordination. `.claude/skills/dev-build-astro/subroutines/finalize/content-extraction-finalize.md`; `.claude/skills/dev-build-astro/subroutines/batch/page-assembly-batch.md` A sibling finalize leaf is a better host-codebase fit than a prep-style once-per-build page writer.

2. **Treat page-assembly scope wiring as the implementation lever.** All three website blueprints dispatch `dev-build-astro` with `scope: page-assembly`, and `SKILL.md` says explicit `handoff.subroutines` arrays run only when present; omitted arrays local-plan from the objective and inputs. `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/skills/dev-build-astro/SKILL.md` Synthesis should require the page-assembly local plan to append finalize after prep plus batches, and should not rely on per-blueprint subroutine enumeration.

3. **Do not add a duplicate BaseLayout seam if the kit template is the generated source.** The canonical kit layout already has `<slot name="head" />` and a `noIndex?: boolean` prop that writes a robots directive in `<head>`. `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` That means the planning brief's "add a head slot" instruction should become "confirm the generated layout source; use the existing head surface when present."

My one material correction to Claude is the robots mechanism. Claude treats `<BaseLayout noIndex={true}>` and `<meta name="robots" content="noindex" slot="head">` as equivalent. They are not exact equivalents in the live kit: `noIndex={true}` emits `content="noindex, nofollow"`, while the issue's acceptance criterion asks for `noindex` in the document head. `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`; `issues/open/build-missing-404/planning/plan.md` Unless synthesis explicitly accepts `nofollow` as intended, the safer implementation is to use the existing named head slot from `404.astro` with `content="noindex"` and leave `noIndex={true}` as a fallback only if the synthesized execution plan broadens the robots directive on purpose.

I would also tighten Claude's "no blueprint file changes" language. The live `verification-gates.json` and `phases/verification-gates.md` show hook-enforced skill gates, but the website blueprints also carry Phase Contract rows for existing script gates such as `markdown-leak-dist`, `verify-astro-architecture`, and `verify-composition-coverage`. `.claude/skills/dev-build-astro/verification-gates.json`; `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`; `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md` So the default should remain no blueprint behavior edits, but the implementation plan must authorize narrow Phase Contract rows if `bun run framework:verify` proves they are required for gate coverage.

Net: synthesis should mostly merge the two positions. The only adjustment I want preserved is exact robots semantics: prefer the existing head slot with `noindex` over the existing `noIndex` prop unless the final plan intentionally wants `nofollow` too.

## Addendum Log

- Scaffold created during issue import from seed `issues/open/P-draft-build-missing-404.md`.
- Codex independent implementation position added from `implementation/plan.md`, inherited `planning/plan.md`, and live dev-build-astro grounding. The position preserves the planning decision while surfacing implementation-time corrections for the existing finalize partition, the existing kit layout `noIndex`/head-slot surface, stale implementation-brief wording, and verification gate registration ambiguity.
- Codex implementation rebuttal added against Claude's independent implementation position. It accepts Claude's finalize/page-assembly-finalize direction and BaseLayout-dispatch confirmation step, then narrows the robots mechanism to the existing head slot because the kit `noIndex` prop emits `noindex, nofollow` rather than the plan's exact `noindex` acceptance text.
