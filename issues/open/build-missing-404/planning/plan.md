# Planning Brief — build-missing-404

Seed: `issues/open/P-draft-build-missing-404.md`

## User Intent Snapshot

- **Requested change**: Make the dev build phase generate a `404.astro` page so every website-workspace blueprint ships a real `dist/404.html`, placed in whichever development sub-phase actually runs for every blueprint.
- **Outcome sought**: After a normal blueprint build, `dist/404.html` exists, uses the project's `BaseLayout`, is non-indexable, and offers navigation back to the site — so hosting platforms return a real 404 instead of serving the homepage with a 200.
- **Why this matters now**: A real launch shipped without a 404 page; unmatched URLs returned 200 OK with homepage content, and a post-launch SEO crawl indexed phantom homepage duplicates. The gap is structural, not project-specific.
- **Constraints and exclusions**: Smallest net change that genuinely covers every website blueprint. No hosting-config changes, no server-side handling, no 500 pages, no per-blueprint edits. Do not overwrite an existing `src/pages/404.astro`.
- **Decision trigger**: Planning is approved once the placement (which sub-phase/file), the default page contents, the noindex mechanism, and whether a verification gate is included are all locked.

## Scope

- Add a default `404.astro` generation step to `dev-build-astro` so a built site produces `src/pages/404.astro` → `dist/404.html`.
- Placement must be in the development sub-phase that every website blueprint actually dispatches (see Findings — this is `page-assembly`, not the seed's Phase 12 SEO of `whole-skill-default.md`).
- The generated page must: use `BaseLayout`, be excluded from indexing, render a "Page Not Found" message, and provide navigation back to useful pages.
- Skip generation when `src/pages/404.astro` already exists (override-safe).

## Non-Goals

- No hosting-platform configuration (platforms already serve `404.html` correctly when present).
- No server-side / SSR error handling — these are static builds.
- No 500 / other error pages.
- No project-specific 404 content or design — the framework ships a functional default; projects override by providing their own `src/pages/404.astro`.
- No per-blueprint file edits — the shared build skill must cover all three website blueprints.

## Deliverables

- A 404-generation instruction added to the correct `dev-build-astro` subroutine (placement decided in Decision Framing).
- A default `404.astro` shape definition (layout, noindex, body, navigation) that is blueprint-agnostic.
- Override guard so an existing `src/pages/404.astro` is never overwritten.
- Optional (decision-gated): a verification-gate entry that flags a missing `dist/404.html`.

## Inputs Reviewed

- Seed report: `issues/open/P-draft-build-missing-404.md`.
- `dev-build-astro/subroutines/phases/whole-skill-default.md` (monolithic path; Phase 10 Pages, Phase 12 SEO).
- `dev-build-astro/subroutines/phases/page-assembly.md` (the dispatchable page-generation subroutine).
- `dev-build-astro/state-machine.json`, `SKILL.md` (dispatch contract), `verification-gates.json`.
- `dev-build-astro/libraries/seo-structured-data.md`.
- Website blueprints: `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`.

## Findings

1. **Two execution surfaces exist.** `whole-skill-default.md` is the bundled/monolithic path used only when omitted-target local planning selects whole-skill/default. The other surface is hard-pinned subroutine dispatch (`handoff.subroutines` non-empty), which runs listed subroutines in array order with **no fallback** to the whole-skill path (`SKILL.md` dispatch contract).
2. **All three website blueprints use dispatch, and only dispatch three dev-build-astro scopes**: `data-extraction`, `component-build`, `page-assembly`. None dispatch an SEO scope. Confirmed in `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`.
3. **There is no dispatchable `seo` subroutine.** SEO exists only inline in `whole-skill-default.md` Phase 12 and as the reference library `seo-structured-data.md`. The state machine has an `seo` node but no `phases/seo.md` file backs it for dispatch.
4. **Therefore the seed's recommended placement does not run for blueprint builds.** Adding 404 generation only to `whole-skill-default.md` Phase 12 (SEO) would never execute for any website blueprint, so it would not satisfy "every blueprint in the website workspace."
5. **`page-assembly.md` is the page-generation sub-phase common to every blueprint.** It generates `src/pages/*.astro` files. A `404.astro` is architecturally a page. This is the natural, blueprint-covering home for the new step.
6. **`BaseLayout` exposes only `title`/`description` in the skill template** (`whole-skill-default.md` Phase 8). The seed assumed a `noIndex={true}` prop on `BaseLayout`; that prop is not in the skill template, so the noindex mechanism is an open decision (page-level meta vs. extending the layout).
7. **`verification-gates.json` already scans `dist/**/*.html`** (e.g. `h1-meta-content`), so an advisory/blocking "missing `dist/404.html`" gate is mechanically feasible if desired.
8. **`BaseLayout` already renders `Header`/`Footer`**, so a 404 page built on `BaseLayout` automatically inherits site navigation — the default body can stay minimal and still offer navigation that is valid across all blueprints (avoids the seed's blueprint-specific "services index" link, which does not exist for ecommerce/brand).

## Decision Framing

- **Fork A — Placement.** Where does the 404-generation step live? `page-assembly.md` (runs for every blueprint), `whole-skill-default.md` Phase 12 (seed's pick, but never runs for blueprints), or both (full coverage of every path). *(Operator grill: see Addendum Log.)*
- **Fork B — Verification gate.** Include a gate that flags a missing `dist/404.html` (advisory or blocking), or ship the build step alone for the smallest change?
- **Fork C — Default page contents.** Minimal blueprint-agnostic body (heading + homepage link, nav inherited from `BaseLayout`), vs. richer navigation, vs. the seed's homepage + services-index links.
- **Fork D — noindex mechanism.** Page-level `<meta name="robots" content="noindex">` (no layout change), vs. extend `BaseLayout` with a reusable `noIndex` prop.

## Detailed Checklist

### Placement
- [ ] Add the 404-generation step to the subroutine resolved in Fork A.
- [ ] If covering the monolithic path too, mirror the step in `whole-skill-default.md` so both surfaces agree.
- [ ] Keep canonical 404 spec single-sourced (likely `seo-structured-data.md` or page-assembly), referenced from any second surface, to avoid drift.

### Generated page shape
- [ ] Page imports and uses `BaseLayout`.
- [ ] noindex applied via the mechanism resolved in Fork D.
- [ ] Body renders a "404 / Page Not Found" message in the project's existing hero/heading pattern.
- [ ] Navigation back to the homepage (and whatever Fork C resolves); rely on `BaseLayout` Header/Footer for site nav.
- [ ] Title/description set so the page is well-formed.

### Override safety
- [ ] Generation is skipped when `src/pages/404.astro` already exists.

### Verification (Fork B, if accepted)
- [ ] Add a `verification-gates.json` entry that checks for `dist/404.html` (advisory or blocking per Fork B).

### Regression / preservation
- [ ] No change to existing page routes, data files, or composition logic.
- [ ] No new required handoff input.
- [ ] Existing builds without the override still succeed and now additionally emit `dist/404.html`.
- [ ] No per-blueprint edits required.

## Acceptance Criteria

- [ ] A normal build of each website blueprint produces `src/pages/404.astro` and therefore `dist/404.html`.
- [ ] The 404 page uses `BaseLayout` for consistent styling.
- [ ] The 404 page is excluded from search indexing.
- [ ] The 404 page provides navigation back to useful pages valid for every blueprint.
- [ ] An existing `src/pages/404.astro` is not overwritten.
- [ ] All website blueprints benefit with no per-blueprint changes.
- [ ] (If Fork B accepted) the verification gate reports a missing `dist/404.html`.

## Done Means

Every website-workspace blueprint build emits a branded, non-indexable `dist/404.html` by default, produced by the development sub-phase that actually runs for blueprints, with the smallest change that achieves universal coverage and without overwriting project overrides.

## Grounding Anchors

- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`
- `.claude/skills/dev-build-astro/state-machine.json`
- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/skills/dev-build-astro/verification-gates.json`
- `.claude/skills/dev-build-astro/libraries/seo-structured-data.md`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`

## Doc/Code Tensions

- **Seed vs. live dispatch**: The seed states Phase 12 (SEO) of `whole-skill-default.md` produces `robots.txt`/sitemap and is the right home for 404. Live blueprints never dispatch an SEO scope of dev-build-astro (only data-extraction, component-build, page-assembly), and there is no dispatchable `seo` subroutine — so the seed's placement would not execute for any website blueprint. Resolved direction: place in `page-assembly` (the page sub-phase every blueprint runs); whole-skill Phase 12 coverage is a secondary completeness decision (Fork A).
- **Seed `noIndex` prop assumption**: The seed assumes `BaseLayout` accepts `noIndex={true}`; the skill's `BaseLayout` template exposes only `title`/`description`. noindex mechanism is an open decision (Fork D).
- **Seed nav links**: The seed proposes a "services index" link; ecommerce/national-brand blueprints have no services index. Default nav must be blueprint-agnostic (Fork C); `BaseLayout` Header/Footer already supplies valid site nav.

## Addendum Log

- Created from seed `issues/open/P-draft-build-missing-404.md`; grounded against the dev-build-astro skill, state machine, dispatch contract, verification gates, and all three website blueprints.
