# Implementation Brief — build-missing-404

Seed: `issues/open/P-draft-build-missing-404.md`
Planning brief: `planning/plan.md`

## Inherited Intent Snapshot

- **Requested change**: Generate a default `404.astro` in the dev build so every website-workspace blueprint ships a real `dist/404.html`, placed in the page-assembly development sub-phase that runs for every blueprint.
- **Execution outcome sought**: A single-writer step at the page-assembly phase boundary emits a `BaseLayout`-based, non-indexable 404 page (`<meta name="robots" content="noindex">` in `<head>`) with a friendly message, a homepage-link floor, and evidence-bound affordances — without overwriting project overrides and without per-blueprint edits.
- **Why this implementation matters now**: A live launch shipped without a 404; unmatched URLs returned 200 with homepage content and caused SEO phantom-page indexing. The gap is structural, not project-specific.
- **Constraints and exclusions**: Smallest net change covering all three website blueprints; no hosting config, no SSR, no 500 pages, no per-blueprint file edits, no new required handoff input, no overwrite of an existing `src/pages/404.astro`, no blueprint-identity branching, no request for a nonexistent canonical projection.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger**: Begins once the operator approves this synthesized brief and the issue reaches `I-ready`.

## Implementation Scope

Implement the planning decision against the live `dev-build-astro` surfaces, sharpened by implementation grounding into a precise execution contract:

- Add a dedicated **single-writer finalize leaf** `subroutines/finalize/page-assembly-finalize.md`, modeled on the existing `finalize/content-extraction-finalize.md` single-writer-after-batches pattern. It runs once per build at the page-assembly phase boundary, after all `batch/page-assembly-batch` runs complete, and never inside per-page or per-batch logic.
- Register the finalize leaf in the `dev-build-astro` `SKILL.md` subroutine table and wire it as the finalization step of the `page-assembly` **scope** local plan (after `prep/compute-batch-assignments` and the parallel `batch/page-assembly-batch` runs). All three website blueprints dispatch `dev-build-astro` with `scope: page-assembly` and **no** enumerated `subroutines` array, so this single scope-plan edit reaches every blueprint with **zero per-blueprint edits**.
- Generate `src/pages/404.astro` using `BaseLayout`, with the robots tag emitted through the layout's existing `<slot name="head" />` as `<meta name="robots" content="noindex" slot="head">`, a one-H1 "Page Not Found" message in the project's heading/hero pattern, and a homepage link as the universal floor; affordance-driven links added only from signals already present in page-assembly inputs.
- Add a blocking verification gate `scripts/verify-404.js` (presence + anti-stub) with `--self-test`, fixtures under `scripts/fixtures/verify-404/`, registered as one `"blocking": true`, `"phases": ["development"]` entry in `verification-gates.json`.

## Non-Goals

Inherits all planning non-goals. Specifically: no hosting-platform config; no SSR/500 pages; no per-blueprint file edits; no new required handoff input; no business-type branching; no change to `whole-skill-default.md`'s monolithic page/SEO path (tracked residual); no overwrite of an existing `src/pages/404.astro`.

## Deliverables

1. `subroutines/finalize/page-assembly-finalize.md` — new single-writer finalize leaf (frontmatter + process), mirroring `finalize/content-extraction-finalize.md`.
2. `SKILL.md` — one new subroutine-table row for `finalize/page-assembly-finalize`, plus the `scope: page-assembly` local-plan wiring that appends the finalize step after prep + batches.
3. `scripts/verify-404.js` — CommonJS gate with `verifyDist(projectPath)` (or equivalent) plus a `--self-test` path, mirroring `scripts/verify-markdown-leak.js`.
4. `scripts/fixtures/verify-404/` — fixtures for the pass, missing-file, and refresh-redirect-stub cases.
5. `verification-gates.json` — one new `"blocking": true`, `"phases": ["development"]` gate row pointing at `scripts/verify-404.js`.
6. (Conditional, Step 0) `kit/pattern-layout-template.astro` — **only if** Step 0 proves the dispatch path emits a reduced layout lacking `<slot name="head" />`; otherwise no BaseLayout change at all.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The synthesized shape is strictly smaller than the planning brief's literal wording in two places: it reuses the existing `finalize/` partition instead of inventing a "prep-style" primitive, and it reuses the kit template's existing head slot instead of adding a BaseLayout seam.

## Risks

- **BaseLayout-source on the dispatch path is unverified (must gate execution).** No dispatch-reachable subroutine is confirmed to *emit* `BaseLayout` (there is no `config-foundation` subroutine and `component-build` does not write it). If the build instantiates a reduced layout lacking `<slot name="head" />`, a `slot="head"` robots tag silently fails to land in `<head>` with no build error — defeating the SEO purpose. Resolved by the Step 0 blocking pre-check below. `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`; `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`
- **Robots directive exactness.** The kit `noIndex?: boolean` prop emits `content="noindex, nofollow"`, which does **not** match the acceptance criterion `content="noindex"`. The implementation must use the existing head slot with the exact `content="noindex"` text, not the `noIndex` prop, unless the operator later opts into `nofollow`. `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`; `issues/open/build-missing-404/planning/plan.md`
- **Unregistered local-plan step.** Adding `finalize/page-assembly-finalize.md` without adding it to the subroutine table and the page-assembly scope plan would leave the file inert. `.claude/skills/dev-build-astro/SKILL.md`
- **Parallel-write race.** The finalize step must run once after all batches; it must not be placed in `page-assembly.md` per-page logic or `batch/page-assembly-batch.md` (cross-batch coordination is forbidden there). `.claude/skills/dev-build-astro/subroutines/batch/page-assembly-batch.md`
- **Affordance overreach.** Links must come from real pages, nav entries, route-family data, or components. There is no product/category canonical projection, and requesting an unknown projection HALTs with `UNKNOWN_CANONICAL_PROJECTION`. `.claude/docs/canonical-data-sources.md`
- **Anti-stub breadth.** A presence-only verifier misses the catch-all overwrite; the gate must reject a `<meta http-equiv=refresh>` redirect stub while not false-failing a legitimately minimal real 404. `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`

## Ordered Execution Structure

### Step 0 — Blocking wiring pre-checks (cheap, prevent a wrong build)

- [x] Confirm where the `page-assembly` **scope** resolves its local plan and that `prep/compute-batch-assignments` + the parallel `batch/page-assembly-batch` runs are sequenced there; the finalize leaf is appended at that same surface. `.claude/skills/dev-build-astro/SKILL.md`
- [x] Confirm which dispatch-reachable subroutine writes `src/layouts/BaseLayout.astro` and whether it instantiates `kit/pattern-layout-template.astro`. If it emits the kit template (which already carries `<slot name="head" />`), **no BaseLayout change is made**. If it emits a reduced layout lacking the slot, the additive one-line `<slot name="head" />` from planning Fork D is applied to whatever it emits. `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`
- [x] Gate coverage is already resolved (see Doc/Code Tensions): `framework:verify` requires per-phase classification, not a row per skill gate, and does not read `verification-gates.json`. No blueprint Phase Contract row is required for the new gate. Confirm post-implementation only by running `bun run framework:verify`.

### Step 1 — Add the `finalize/page-assembly-finalize` single-writer leaf

- [x] Create `subroutines/finalize/page-assembly-finalize.md` with the standard subroutine frontmatter (name, parent_skill, version, description, inputs, outputs), following the shape of `finalize/content-extraction-finalize.md` and `prep/compute-batch-assignments.md`. `.claude/skills/dev-build-astro/subroutines/finalize/content-extraction-finalize.md`; `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md`
- [x] Process: verify all page batches are complete; run in one single-writer context; **skip when `src/pages/404.astro` already exists** (override-safe); otherwise write exactly one `src/pages/404.astro`.
- [x] Never write the 404 from inside `batch/page-assembly-batch`. `.claude/skills/dev-build-astro/subroutines/batch/page-assembly-batch.md`

### Step 2 — Author the generated `404.astro` shape

- [x] Import and use `BaseLayout`.
- [x] Emit the robots tag through the existing head slot: `<meta name="robots" content="noindex" slot="head">` (exact `content="noindex"`, lands in `<head>`). `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`
- [x] One visible H1 with "Page Not Found" (or equivalent) in the project's heading/hero pattern; not bare "Error 404".
- [x] Homepage link always present; primary nav inherited via `BaseLayout` Header/Footer.
- [x] Well-formed `title`/`description`.
- [x] Affordance-driven links added only from present signals — the full pages list / pageType distribution (`PRODUCT`/`SERVICE`/`LOCATION`), `component_map` (e.g. a search component), `service-family-routes`/`location-family-routes` shared projections, the navigation spec, and real built pages — degrading to the floor when a signal is absent. Never branch on blueprint identity; never request a projection that does not exist; never invent a link. `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`; `.claude/docs/canonical-data-sources.md`

### Step 3 — Register the finalize leaf

- [x] Add the `finalize/page-assembly-finalize` row to the `SKILL.md` subroutine table.
- [x] Wire the `scope: page-assembly` local plan so the finalize step runs once after bounded page batches. `.claude/skills/dev-build-astro/SKILL.md`
- [x] Make **no** website-blueprint dispatch edits.

### Step 4 — Add the blocking verification gate

- [x] Author `scripts/verify-404.js` mirroring `scripts/verify-markdown-leak.js`: fail when `dist/404.html` is absent; fail when it is a `<meta http-equiv=refresh>` redirect stub rather than real content. `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`
- [x] Add a `--self-test` path over pass / missing / refresh-stub fixtures.
- [x] Add fixtures under `scripts/fixtures/verify-404/` for the pass, missing-file, and refresh-redirect-stub cases.
- [x] Register one `"blocking": true`, `"phases": ["development"]` entry in `verification-gates.json` pointing at the script. `.claude/skills/dev-build-astro/verification-gates.json`
- [x] On failure, the hook-enforced flow returns to the finalize step to produce a real 404, then re-runs build + verification. `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`

### Step 5 — Conditional BaseLayout seam (only if Step 0 requires it)

- [x] If, and only if, Step 0 proved the dispatch path emits a reduced layout lacking the slot: add a single additive `<slot name="head" />` inside that layout's `<head>`, behavior-neutral for existing pages. Otherwise this step is a no-op.

## Review Addendum

Pending implementation review (populated during the check phase).

## Regression Checklist

- [x] Run `bun run dev-build-astro/scripts/verify-404.js --self-test` (or the wired self-test entry) — passes.
- [x] Run `bun run framework:verify` — passes (confirms no unclassified/overclassified phase, no stale skill-dependencies, no coverage findings introduced).
- [ ] Confirm exactly one `dist/404.html` per blueprint build; no duplicate/empty writes from parallel batches.
- [x] Confirm the 404 does not trip `h1-meta-content` (single hero H1, well-formed meta) or other `dist`-scanning gates.
- [x] Confirm existing page routes, data files, and composition logic are unchanged; no new required handoff input.
- [x] Confirm an existing `src/pages/404.astro` is left untouched (override-safe).
- [x] Confirm no website-blueprint file was edited.
- [x] If Step 5 fired: confirm existing pages that pass no `slot="head"` render unchanged.

## Rollout Notes

The change is additive and framework-internal (skill subroutine + scope plan + gate). No data migration. The gate is blocking from first registration, so the finalize leaf and the gate land in the same change to avoid a window where the gate fails every build. The conditional BaseLayout seam (Step 5) is the only edit to a generated-output template and is behavior-neutral; it ships only if Step 0 requires it.

## Done Means

Every website-workspace blueprint build emits a branded, non-indexable, affordance-appropriate `dist/404.html` by default — written once per build by `finalize/page-assembly-finalize` at the page-assembly phase boundary, with its `content="noindex"` robots tag reaching `<head>` through the kit template's existing head slot, guarded by a blocking gate against silent absence and catch-all overwrite, with zero per-blueprint edits and no new handoff input, and without overwriting project overrides or inventing links.

## Grounding Anchors

- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/skills/dev-build-astro/subroutines/finalize/content-extraction-finalize.md`
- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md`
- `.claude/skills/dev-build-astro/subroutines/batch/page-assembly-batch.md`
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`
- `.claude/skills/dev-build-astro/verification-gates.json`
- `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`
- `.claude/docs/canonical-data-sources.md`
- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/hooks/infrastructure/phase-contracts-coverage.ts`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`

## Doc/Code Tensions

- **Stale implementation scaffold vs. lifecycle state (resolved by this synthesis)**: The prior brief said "Pending planning approval" while the lifecycle was already `I-synth` and planning was synthesized. This synthesis rewrites the brief into a real execution contract.
- **Planning "prep-style subroutine" vs. existing finalize partition (resolved)**: Planning Finding 6 said no primitive owns once-per-build shared page output and proposed a prep-style subroutine. Live `dev-build-astro` already has a `finalize/` partition whose `finalize/content-extraction-finalize` is the single-writer-after-batches model. The missing primitive is specifically a `finalize/page-assembly-finalize` leaf, not a new partition concept. Resolved: model the new leaf on the existing finalize subroutine. `.claude/skills/dev-build-astro/subroutines/finalize/content-extraction-finalize.md`
- **Planning Fork D "add a head slot to BaseLayout" vs. kit template (resolved)**: Planning resolved Fork D by adding a one-line head slot, grounded on the stripped `whole-skill-default.md` snippet (which exposes only `title`/`description`). The live kit template `kit/pattern-layout-template.astro` already contains `<slot name="head" />` (and a `noIndex?: boolean` prop). Resolved: if the dispatch path emits the kit template, no BaseLayout change is needed; the planning Fork D edit becomes a conditional fallback (Step 5) for the reduced-layout case only. `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`
- **Robots prop semantics vs. acceptance text (resolved)**: The kit `noIndex={true}` prop emits `content="noindex, nofollow"`; the acceptance criterion requires `content="noindex"`. Resolved: emit the tag through the existing head slot with exact `content="noindex"` rather than the `noIndex` prop, unless the operator opts into `nofollow`. `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`; `issues/open/build-missing-404/planning/plan.md`
- **Gate registration vs. blueprint Phase Contracts (resolved this turn)**: `framework:verify` runs `contracts:verify`, whose coverage check (`runPhaseContractsCoverageChecks`) only requires each declared blueprint **phase** to be classified exactly once (blocking/advisory/no-blocking); it does **not** require a Phase Contract row per skill-gate script, and it never reads `verification-gates.json`. The development phases are already classified in all three blueprints. Therefore registering `verify-404.js` requires **no** blueprint edit for either execution (hook reads the registry by phase match) or `framework:verify`. The planning brief's "if rows are required, treat as plumbing" contingency does not fire. `.claude/workflow/scripts/contracts-verify.ts`; `.claude/hooks/infrastructure/phase-contracts-coverage.ts`; `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`
- **BaseLayout-creation owner on the dispatch path (resolved by implementation inspection)**: No `page-assembly` dispatch-reachable subroutine writes `src/layouts/BaseLayout.astro`; the only explicit kit-template creation wording remains in `phases/whole-skill-default.md`, while `phases/page-assembly.md` already imports `BaseLayout` for normal page generation. The 404 finalizer therefore does not add a new layout dependency and Step 5 is a no-op; no layout template edit is available or needed on the `page-assembly` scoped path. `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`; `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`; `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`
- **Residual — monolithic path not covered (carried)**: This issue intentionally does not add 404 generation to `whole-skill-default.md`'s page/SEO path; a non-blueprint whole-skill build still ships without a 404. Out of scope per operator framing; flagged for a future follow-up.

## Addendum Log

- Scaffold created during issue import from seed `issues/open/P-draft-build-missing-404.md`.
- Implementation synthesis: rewrote the stale scaffold into an execution contract. Merged the two independent implementation positions and both rebuttal addendums (strong independent convergence on the finalize leaf, scope-plan registration with no per-blueprint dispatch edits, the `verify-404.js` blocking gate, evidence-bound affordances, and override-skip). Resolved the one real divergence (robots mechanism) in favor of the existing head slot with exact `content="noindex"`, grounded on the kit template (`noIndex` prop emits `noindex, nofollow`) and the acceptance text. Adopted Claude's blocking Step 0 BaseLayout-source pre-check. Closed the gate-coverage fork decisively by reading `contracts-verify.ts` + `phase-contracts-coverage.ts`: per-phase classification, not per-gate rows, so zero blueprint edits are required. State remains `I-synth` pending operator approval to execute.
- Implementation execution: added the `finalize/page-assembly-finalize` leaf, wired the `page-assembly` scope plan, registered the blocking `default-404` gate with fixtures, updated the reference index, and left blueprints plus layout templates untouched. QA found no blocking implementation defects; remaining real blueprint-build output checks stay explicit in the regression checklist because no seeded full website build fixture exists in this issue.
