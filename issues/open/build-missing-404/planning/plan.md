# Planning Brief — build-missing-404

Seed: `issues/open/P-draft-build-missing-404.md`

## User Intent Snapshot

- **Requested change**: Make the dev build phase generate a default `404.astro` so every website-workspace blueprint ships a real `dist/404.html`, placed in `page-assembly` — the development sub-phase that actually runs for every blueprint.
- **Outcome sought**: After a normal blueprint build, `dist/404.html` exists, uses the project's `BaseLayout`, is non-indexable, and offers best-practice navigation appropriate to the blueprint type — so hosting platforms return a real 404 instead of serving the homepage with a 200.
- **Why this matters now**: A real launch shipped without a 404 page; unmatched URLs returned 200 OK with homepage content, and a post-launch SEO crawl indexed phantom homepage duplicates. The gap is structural, not project-specific.
- **Constraints and exclusions**: Smallest net change that genuinely covers every website blueprint. No hosting-config changes, no server-side handling, no 500 pages, no per-blueprint file edits. Do not overwrite an existing `src/pages/404.astro`. Within those limits, the default 404 follows researched per-business-type best practices.
- **Decision trigger**: Planning is approved. The four material forks are locked (see Decision Framing): placement = `page-assembly.md`; verification = blocking gate; content = per-business-type best-practice default; noindex = page-level meta tag.

## Scope

- Add one default `404.astro` generation step to `dev-build-astro`'s `page-assembly.md` subroutine (the page sub-phase dispatched by every website blueprint), producing `src/pages/404.astro` → `dist/404.html`.
- The generated page must: use `BaseLayout`, carry `<meta name="robots" content="noindex">`, render a friendly "Page Not Found" message in the project's heading/hero pattern, and provide best-practice navigation for the blueprint type that built it.
- Skip generation when `src/pages/404.astro` already exists (override-safe).
- Add a **blocking** `verification-gates.json` gate that fails the build when `dist/404.html` is absent or is a catch-all overwrite (refresh-redirect stub rather than real content).

## Non-Goals

- No hosting-platform configuration (platforms already serve `404.html` correctly when present).
- No server-side / SSR error handling — these are static builds.
- No 500 / other error pages.
- No per-blueprint file edits — the shared `page-assembly.md` step covers all three website blueprints.
- No change to the monolithic `whole-skill-default.md` path in this issue (operator scoped to "every blueprint in the website workspace"; blueprints do not run that path). Recorded as a known residual in Doc/Code Tensions.

## Deliverables

- A 404-generation step added to `dev-build-astro/subroutines/phases/page-assembly.md`.
- A default `404.astro` shape: `BaseLayout` + noindex meta + friendly message + per-type best-practice navigation, reusing the site's existing `Header`/`Footer` (inherited via `BaseLayout`) and existing components rather than inventing new chrome.
- Override guard so an existing `src/pages/404.astro` is never overwritten.
- A blocking verification-gate entry checking `dist/404.html` presence and real content (guards the catch-all-overwrite gotcha).

## Inputs Reviewed

- Seed report: `issues/open/P-draft-build-missing-404.md`.
- `dev-build-astro/subroutines/phases/whole-skill-default.md` (monolithic path; Phase 10 Pages, Phase 12 SEO).
- `dev-build-astro/subroutines/phases/page-assembly.md` (the dispatchable page-generation subroutine — chosen home).
- `dev-build-astro/state-machine.json`, `SKILL.md` (dispatch contract), `verification-gates.json`.
- `dev-build-astro/libraries/seo-structured-data.md`.
- Website blueprints: `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`.
- Web research (June 2026): Astro 404 static-build behavior and noindex best practice; per-business-type 404 best practices (local business, ecommerce). See Findings 9–11.

## Findings

1. **Two execution surfaces exist.** `whole-skill-default.md` is the bundled/monolithic path used only when omitted-target local planning selects whole-skill/default. The other surface is hard-pinned subroutine dispatch (`handoff.subroutines` non-empty), which runs listed subroutines in array order with **no fallback** to the whole-skill path (`SKILL.md` dispatch contract).
2. **All three website blueprints use dispatch, and only dispatch three dev-build-astro scopes**: `data-extraction`, `component-build`, `page-assembly`. None dispatch an SEO scope. Confirmed in `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`.
3. **There is no dispatchable `seo` subroutine.** SEO exists only inline in `whole-skill-default.md` Phase 12 and as the reference library `seo-structured-data.md`. The state machine has an `seo` node but no `phases/seo.md` file backs it for dispatch.
4. **The seed's recommended placement does not run for blueprint builds.** Adding 404 generation only to `whole-skill-default.md` Phase 12 (SEO) would never execute for any website blueprint. → Placement moved to `page-assembly.md` (Fork A, locked).
5. **`page-assembly.md` is the page-generation sub-phase common to every blueprint.** It generates `src/pages/*.astro` files. A `404.astro` is architecturally a page. This is the blueprint-covering home for the new step.
6. **`BaseLayout` exposes only `title`/`description` in the skill template** (`whole-skill-default.md` Phase 8). The seed assumed a `noIndex={true}` prop; that prop does not exist. → noindex via page-level meta (Fork D, locked), so `BaseLayout` is not modified.
7. **`verification-gates.json` already scans `dist/**/*.html`** (e.g. `h1-meta-content`) with `blocking:true` gates, so a blocking "404 present and real" gate fits the existing pattern.
8. **`BaseLayout` already renders `Header`/`Footer`**, so a 404 page built on `BaseLayout` inherits valid site navigation across all blueprints, avoiding the seed's blueprint-specific "services index" link (which does not exist for ecommerce/brand).
9. **Astro 404 + noindex best practice (research).** Put `src/pages/404.astro`; it builds to `dist/404.html`; hosting auto-serves it. The established SEO best practice is a page-level `<meta name="robots" content="noindex">` (commonly `noindex, nofollow`). No layout-level change required.
10. **Catch-all overwrite gotcha (research).** When a project has a catch-all route (`[...slug].astro` / `[...index].astro`), Astro's static build can silently overwrite `dist/404.html` with a `<meta http-equiv=refresh>` redirect stub — and the build reports no error. This is the concrete justification for a blocking gate that checks the file is present **and** real content, not just present.
11. **Per-business-type 404 best practices (research).**
    - *Local business* (`local-business-website`): friendly message; links to homepage, services, and contact; visible contact (phone/email); consistent branding; a clear CTA; mobile-friendly.
    - *National brand* (`national-brand-website`): brand-consistent design and tone; prominent primary navigation to key sections; a brand-appropriate CTA; optional search.
    - *Ecommerce* (`ecommerce-website`): a prominent search bar as the focal element; links to top product categories; optionally popular/best-selling products; homepage link; conversion-oriented (offer/newsletter optional). Returning a true 404 status (not soft-200) is essential.

## Decision Framing

All four forks are operator-locked from the planning grill.

- **Fork A — Placement: LOCKED → `page-assembly.md` only.** It is the page sub-phase every website blueprint dispatches; it is where pages are generated; it is the smallest change that actually reaches all blueprints. The monolithic `whole-skill-default.md` path is intentionally out of scope for this issue.
- **Fork B — Verification: LOCKED → blocking gate.** Add a `verification-gates.json` entry (`blocking:true`) that fails the build when `dist/404.html` is missing or is a catch-all refresh-redirect stub. Semantics: a blocking gate failure does not auto-write the page; per the skill's gate contract it fails the build and returns the flow to the responsible phase (`page-assembly`/build) to produce a real `404.html`, then re-runs build + verification. This permanently prevents the original silent-miss regression.
- **Fork C — Default content: LOCKED → per-business-type best-practice default.** The default 404 follows the researched best practices for the blueprint type that built it (Finding 11), reusing existing layout/components. Because `page-assembly.md` is shared across blueprints, *how* the step selects type-appropriate content (blueprint signal, available route families/data such as a services index, product categories, or search availability) is the one open design item handed to the consultant positions — to be resolved at the lowest net complexity. Floor for every type: `BaseLayout`, friendly message, and a valid homepage link.
- **Fork D — noindex: LOCKED → page-level meta tag.** `<meta name="robots" content="noindex">` inside `404.astro`. `BaseLayout` is not modified.

## Detailed Checklist

### Placement
- [ ] Add the 404-generation step to `dev-build-astro/subroutines/phases/page-assembly.md`.
- [ ] Do not modify `whole-skill-default.md` in this issue (out of scope; tracked as residual).
- [ ] Keep the default 404 spec single-sourced within page-assembly (or a referenced library) to avoid drift.

### Generated page shape
- [ ] Page imports and uses `BaseLayout`.
- [ ] `<meta name="robots" content="noindex">` present in `404.astro`.
- [ ] Friendly "Page Not Found" message in the project's heading/hero pattern (avoid bare "Error 404").
- [ ] Homepage link always present; nav inherited from `BaseLayout` Header/Footer.
- [ ] Blueprint-type best-practice navigation per Finding 11 (services+contact / primary nav / search+categories).
- [ ] Title/description set so the page is well-formed.

### Type-aware content (open design item for consultants)
- [ ] Determine the lowest-complexity way `page-assembly.md` selects type-appropriate content (blueprint signal vs. presence of route families/data vs. reuse of existing nav). 
- [ ] Confirm feasibility of ecommerce extras (search, categories, popular products) against data actually available at page-assembly time; degrade gracefully to the floor when unavailable.

### Override safety
- [ ] Generation is skipped when `src/pages/404.astro` already exists.

### Verification (blocking gate)
- [ ] Add a `verification-gates.json` entry, `blocking:true`, that fails when `dist/404.html` is absent.
- [ ] Gate also fails when `dist/404.html` is a refresh-redirect stub (catch-all overwrite), not real content.
- [ ] On failure, the flow returns to page-assembly/build to produce a real 404, then re-runs build + verification.

### Regression / preservation
- [ ] No change to existing page routes, data files, or composition logic.
- [ ] No new required handoff input.
- [ ] Existing builds without an override still succeed and now additionally emit `dist/404.html`.
- [ ] No per-blueprint edits required.
- [ ] `BaseLayout` is not modified.

## Acceptance Criteria

- [ ] A normal build of each website blueprint produces `src/pages/404.astro` and therefore a real `dist/404.html`.
- [ ] The 404 page uses `BaseLayout` for consistent styling.
- [ ] The 404 page carries `<meta name="robots" content="noindex">`.
- [ ] The 404 page provides best-practice navigation appropriate to the blueprint type (Finding 11), with a valid homepage link as the floor for all types.
- [ ] An existing `src/pages/404.astro` is not overwritten.
- [ ] All website blueprints benefit with no per-blueprint changes.
- [ ] The blocking gate fails the build when `dist/404.html` is missing or is a catch-all overwrite stub.

## Done Means

Every website-workspace blueprint build emits a branded, non-indexable, best-practice `dist/404.html` by default — produced by `page-assembly`, guarded by a blocking gate against silent absence or catch-all overwrite, with the smallest change that achieves universal coverage and without overwriting project overrides.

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

- **Seed vs. live dispatch (resolved)**: The seed states Phase 12 (SEO) of `whole-skill-default.md` is the right home and produces `robots.txt`/sitemap. Live blueprints never dispatch an SEO scope of dev-build-astro (only data-extraction, component-build, page-assembly), and there is no dispatchable `seo` subroutine — so the seed's placement would not execute for any website blueprint. Resolved: place in `page-assembly.md` (Fork A).
- **Seed `noIndex` prop assumption (resolved)**: The seed assumed `BaseLayout` accepts `noIndex={true}`; the skill `BaseLayout` template exposes only `title`/`description`. Resolved: page-level `<meta name="robots" content="noindex">` (Fork D); `BaseLayout` unchanged.
- **Seed nav links (resolved)**: The seed proposed a "services index" link; ecommerce/national-brand have no services index. Resolved: per-business-type best-practice navigation (Fork C, Finding 11), homepage link as the universal floor.
- **Residual — monolithic path not covered**: This issue intentionally does not add 404 generation to `whole-skill-default.md` Phase 10/12. A non-blueprint whole-skill build would still ship without a 404. Out of scope per operator framing ("every blueprint in the website workspace"); flagged here for a future follow-up if the monolithic path needs parity.

## Addendum Log

- Created from seed `issues/open/P-draft-build-missing-404.md`; grounded against the dev-build-astro skill, state machine, dispatch contract, verification gates, and all three website blueprints.
- Planning grill round 1 (operator-answered): locked placement = `page-assembly.md`; verification = blocking gate (presence + real-content); content = per-business-type best-practice default with homepage-link floor; noindex = page-level meta tag. Added research Findings 9–11 (Astro static-build/noindex, catch-all overwrite gotcha, per-type best practices) and the monolithic-path residual.
