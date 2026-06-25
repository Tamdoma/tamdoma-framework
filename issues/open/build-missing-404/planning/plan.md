# Planning Brief — build-missing-404

Seed: `issues/open/P-draft-build-missing-404.md`

## User Intent Snapshot

- **Requested change**: Make the dev build phase generate a default `404.astro` so every website-workspace blueprint ships a real `dist/404.html`, placed in the page-assembly development sub-phase that actually runs for every blueprint.
- **Outcome sought**: After a normal blueprint build, `dist/404.html` exists, uses the project's `BaseLayout`, is non-indexable (robots `noindex` in the document `<head>`), and surfaces the best-practice navigation the build genuinely exposes — so hosting platforms return a real 404 instead of serving the homepage with a 200.
- **Why this matters now**: A real launch shipped without a 404 page; unmatched URLs returned 200 OK with homepage content, and a post-launch SEO crawl indexed phantom homepage duplicates. The gap is structural, not project-specific.
- **Constraints and exclusions**: Smallest net change that genuinely covers every website blueprint. No hosting-config changes, no server-side handling, no 500 pages, no per-blueprint file edits, no new required handoff input. Do not overwrite an existing `src/pages/404.astro`.
- **Decision trigger**: Planning is synthesized; all four forks are resolved (see Decision). Two locked forks were refined with explicit operator approval during synthesis: Fork D's "BaseLayout not modified" is relaxed to "BaseLayout gains one neutral head slot"; Fork A's "page-assembly.md only" is realized as a dedicated single-writer subroutine at the page-assembly phase boundary; Fork C's content bar is reframed from "by business type" to "surface the build's real affordances."

## Scope

- Add a dedicated **single-writer** 404-generation step to the `dev-build-astro` page-assembly phase (a new prep-style subroutine that runs once per build, outside the parallel page batches), producing `src/pages/404.astro` → `dist/404.html`.
- The generated page must: use `BaseLayout`, carry `<meta name="robots" content="noindex">` in the document `<head>`, render a friendly "Page Not Found" message in the project's heading/hero pattern, and surface the navigation/inventory affordances the build actually exposes (with a homepage link as the universal floor).
- Add a one-line `<slot name="head" />` to the generated `BaseLayout` so a page can inject head content; the 404 uses it for the robots tag. No other `BaseLayout` change.
- Skip generation when `src/pages/404.astro` already exists (override-safe).
- Add a **blocking** verification gate, backed by a dedicated script plus fixtures, that fails the build when `dist/404.html` is absent or is a catch-all overwrite (refresh-redirect stub rather than real content).

## Non-Goals

- No hosting-platform configuration (platforms already serve `404.html` correctly when present).
- No server-side / SSR error handling — these are static builds.
- No 500 / other error pages.
- No per-blueprint file edits — the shared page-assembly single-writer step covers all three website blueprints.
- No new required handoff input — the step uses signals already flowing into page assembly.
- No business-type branching — the 404 reads no blueprint identity and requests no canonical projection that does not exist.
- No change to the monolithic `whole-skill-default.md` page/SEO path in this issue (operator scoped to "every blueprint in the website workspace"; blueprints do not run that path). Recorded as a known residual in Doc/Code Tensions.

## Deliverables

- A new dedicated single-writer subroutine under `dev-build-astro/subroutines/` that generates the default 404 once per build at the page-assembly phase boundary, registered/dispatched like the existing prep subroutine.
- A default `404.astro` shape: `BaseLayout` + `<meta name="robots" content="noindex" slot="head">` + friendly message + affordance-driven links, reusing the site's existing `Header`/`Footer` (inherited via `BaseLayout`) and existing components rather than inventing new chrome.
- A one-line additive `<slot name="head" />` in the generated `BaseLayout` template.
- Override guard so an existing `src/pages/404.astro` is never overwritten.
- A blocking verification gate: `scripts/verify-404.js` (presence + real-content/anti-stub check) registered as a `blocking:true` entry in `verification-gates.json`, with fixture coverage for the missing-file and refresh-redirect-stub cases.

## Inputs Reviewed

- Seed report: `issues/open/P-draft-build-missing-404.md`.
- `dev-build-astro/subroutines/phases/whole-skill-default.md` (monolithic path; BaseLayout template; Phase 10 Pages, Phase 12 SEO).
- `dev-build-astro/subroutines/phases/page-assembly.md` (the dispatchable page-generation subroutine; inputs and pageType strategy).
- `dev-build-astro/subroutines/batch/page-assembly-batch.md` (page-assembly logic executed inline per page batch; cross-batch coordination forbidden).
- `dev-build-astro/subroutines/prep/compute-batch-assignments.md` (existing once-per-build sequential prep step that holds the full pages list).
- `dev-build-astro/state-machine.json`, `SKILL.md` (dispatch contract), `verification-gates.json`.
- `dev-build-astro/libraries/seo-structured-data.md`, `libraries/typed-nav-rendering.md`.
- `.claude/docs/canonical-data-sources.md` (production route projections and HALT behavior for unknown projections).
- Website blueprints: `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`.
- Web research (June 2026): Astro 404 static-build behavior and noindex best practice; per-business-type 404 best practices. See Findings 9–11.
- Both consultant files (`planning/claude.md`, `planning/codex.md`), both independent positions and both rebuttal addendums, plus the operator-requested rebuttal-of-rebuttal round.

## Findings

1. **Two execution surfaces exist.** `whole-skill-default.md` is the bundled/monolithic path used only when omitted-target local planning selects whole-skill/default. The other surface is hard-pinned subroutine dispatch (`handoff.subroutines` non-empty), which runs listed subroutines in array order with **no fallback** to the whole-skill path (`SKILL.md` dispatch contract).
2. **All three website blueprints use dispatch, and only dispatch three dev-build-astro scopes**: `data-extraction`, `component-build`, `page-assembly`. None dispatch an SEO scope. Confirmed in `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`.
3. **There is no dispatchable `seo` subroutine.** SEO exists only inline in `whole-skill-default.md` Phase 12 and as the reference library `seo-structured-data.md`.
4. **The seed's recommended placement does not run for blueprint builds.** Adding 404 generation only to `whole-skill-default.md` Phase 12 (SEO) would never execute for any website blueprint. → Placement is the page-assembly phase (Fork A).
5. **`page-assembly.md` is the page-generation sub-phase common to every blueprint**, and a `404.astro` is architecturally a page. **But its logic runs inline once per parallel page batch** via `page-assembly-batch.md`, which forbids cross-batch coordination and continues-on-failure per page. A 404 step placed in its per-page process would run N times and race on the single shared file. → The 404 must be a single-writer step at the **phase boundary**, not in the per-page logic.
6. **No existing primitive owns "once-per-build shared page output."** The only once-per-build sequential step is `compute-batch-assignments`, which is purpose-bound to partitioning pages into batches and holds the full pages list. Overloading it would break single-purpose. → A new dedicated single-writer subroutine is the absence-of-primitive answer; it can mirror the existing prep subroutine's once-per-build placement and naturally has the full pages list available.
7. **`BaseLayout` exposes only `title`/`description` and owns `<head>`** (`whole-skill-default.md`): `<head>` holds charset, viewport, `{title}`, optional `{description}`, `<ViewTransitions />`; page content renders via the default `<slot />` inside `<main>`. There is no head slot and no robots prop. Astro does not hoist body `<meta>` into `<head>`. → A page-level robots tag cannot reach `<head>` without a head-injection seam (Fork D resolution).
8. **`BaseLayout` already renders `Header`/`Footer`**, so a 404 built on `BaseLayout` inherits each blueprint's real site navigation for free — the universal floor for affordance-driven content.
9. **Astro 404 + noindex best practice (research).** Put `src/pages/404.astro`; it builds to `dist/404.html`; hosting auto-serves it. SEO best practice is a page-level `<meta name="robots" content="noindex">` in the document head.
10. **Catch-all overwrite gotcha (research).** When a project has a catch-all route (`[...slug].astro`), Astro's static build can silently overwrite `dist/404.html` with a `<meta http-equiv=refresh>` redirect stub — and the build reports no error. This justifies a blocking gate that checks the file is present **and** real content.
11. **Per-business-type 404 best practices (research).** Local business: friendly message; homepage, services, contact links; visible contact; CTA. National brand: brand-consistent; prominent primary navigation; CTA; optional search. Ecommerce: prominent search; top category links; optional popular products; homepage link; a true 404 status (not soft-200).
12. **Type-specific content has no business-type signal and no backing projection for commerce.** page-assembly receives no blueprint identity; the only production route projections are `county-grouped-cities`, `service-family-routes`, `location-family-routes`, and requesting an unknown projection HALTs with `UNKNOWN_CANONICAL_PROJECTION` (`.claude/docs/canonical-data-sources.md`). There is no product/category projection. → Type-appropriate content must be derived from signals already present (pageType distribution including `PRODUCT`/`SERVICE`/`LOCATION`, `component_map`, route-family data, the navigation spec) and from real built pages, never from a blueprint label or a nonexistent projection.

## Decision Framing

All four forks originate operator-locked from the planning grill. Synthesis resolved the open mechanism in each, and the operator approved two refinements where a locked literal collided with the live surface.

- **Fork A — Placement.** LOCKED → page-assembly phase. Resolved mechanism: a **dedicated single-writer subroutine at the phase boundary** (once per build, outside the parallel batches), because page-assembly's per-page logic runs inline per batch and would race (Findings 5–6).
- **Fork B — Verification.** LOCKED → blocking gate. Resolved mechanism: a **dedicated `scripts/verify-404.js`** plus a `blocking:true` registration and fixture coverage, failing on missing `dist/404.html` or a refresh-redirect stub. A gate failure does not auto-write; per the skill's gate contract it fails the build and returns flow to the responsible step to produce a real `404.html`, then re-runs build + verification.
- **Fork C — Default content.** LOCKED → best-practice default, **reframed (operator-approved) from "by business type" to "surface the build's real affordances."** The 404 surfaces every primary navigation/inventory affordance the build actually exposes; floor for all types is friendly message + homepage link + inherited Header/Footer nav. Type-appropriate enhancements (service/location family links, product/category page links, a search box) render only when the backing pages/components/nav entries exist in the build. No blueprint identity is read; no nonexistent projection is requested; no link is invented.
- **Fork D — noindex.** LOCKED → page-level meta tag, **refined (operator-approved) from "BaseLayout not modified" to "BaseLayout gains one neutral head slot."** Add a one-line `<slot name="head" />` to `BaseLayout`'s `<head>`; the 404 emits `<meta name="robots" content="noindex" slot="head">`. The robots tag stays inside `404.astro`; `BaseLayout` learns nothing page-specific and gains only a content-agnostic head seam, inert for every existing page.

## Judge Synthesis

Both consultants converged on substance: place the 404 in the page-assembly phase; derive type-awareness from existing build data with no new handoff input; make the verifier a real script, not just a JSON row; and give the 404 a single deterministic owner. The rebuttal round and the operator-requested rebuttal-of-rebuttal narrowed the remaining gaps to three concrete decisions, all now resolved:

1. **Single-writer ownership.** Claude's initial "HOME-batch owns the 404" idea was conceded as fragile (batches forbid cross-batch coordination and continue-on-failure). Both sides landed on a single-writer step outside the parallel page writes. Synthesis fixes the exact location: a dedicated phase-boundary subroutine, since no existing primitive owns once-per-build shared page output and the partitioner is single-purpose.
2. **noindex reaching `<head>`.** Both flagged that a body `<meta>` is ignored by crawlers and that `BaseLayout` owns `<head>` with no injection seam — defeating the issue's own SEO purpose. This was a genuine collision among locked decisions, so it went to the operator, who chose the neutral one-line head slot (keeps the tag in `404.astro`, keeps `BaseLayout` content-agnostic, inert for existing pages).
3. **Ecommerce extras vs. available data.** Claude's original "product/category route family in `src/data/shared/*`" signal was build-breaking: that projection does not exist and probing an unknown name HALTs. Both sides agreed extras must come from real navigation/route/component evidence. Synthesis adopts the affordance-driven reframing (operator-approved): define the content bar as "surface the affordances the build actually has," which makes the requirement and the mechanism the same shape — best-effort enhancement *is* best-practice, and the build never fails for absent extras nor invents links.

Through the six planning lenses: **QA** — the blocking gate plus anti-stub check closes the original silent-miss regression and the catch-all overwrite gotcha. **Systems** — the single-writer phase-boundary subroutine fits the skill's existing prep/phase/batch subroutine shape and avoids the per-batch race. **Security** — none material; static output. **Scale** — one write per build, no per-batch fan-out on the shared file. **Intent** — every blueprint gets a real, non-indexable, navigable 404 with the smallest change that reaches all blueprints. **DRY** — the 404 reuses `BaseLayout`, the site's own nav, and existing components; the head slot is a single reusable seam rather than per-page document duplication.

## Decision

Implement a default 404 as a **dedicated single-writer subroutine** in the `dev-build-astro` page-assembly phase that, once per build and outside the parallel page batches:

1. skips when `src/pages/404.astro` already exists;
2. writes `src/pages/404.astro` using `BaseLayout`, with `<meta name="robots" content="noindex" slot="head">`, a friendly "Page Not Found" message, and a homepage link;
3. enhances the body with affordance-driven links derived only from present signals — pageType distribution (`PRODUCT`/`SERVICE`/`LOCATION`), `component_map` (e.g. a search component), route-family data (`service-family-routes`/`location-family-routes`), the navigation spec, and the real built pages the single-writer can see — degrading honestly to the floor when a signal is absent;
4. relies on the inherited `Header`/`Footer` for each blueprint's primary navigation.

Add a one-line `<slot name="head" />` to the generated `BaseLayout`. Add a `blocking:true` verification gate backed by `scripts/verify-404.js` (presence + anti-stub) with fixture coverage. No blueprint identity, no new handoff input, no nonexistent projection, no invented links, no per-blueprint edits.

This brief is synthesized and **awaiting operator approval to begin implementation planning**.

## Dependencies

- The single-writer 404 step must run after navigation and component data are available (i.e., after `component-build`) so its affordance detection sees the real nav spec, `component_map`, and route-family data; it reads the full pages list (as `compute-batch-assignments` does) and must run outside the parallel page batches.
- The `BaseLayout` head slot must exist before the 404 emits `slot="head"` content (same skill template generation pass).

## Detailed Checklist

### Placement (single-writer subroutine)
- [ ] Add a new dedicated single-writer subroutine under `dev-build-astro/subroutines/` that generates the default 404 once per build at the page-assembly phase boundary, registered/dispatched following the existing prep subroutine pattern.
- [ ] Ensure it runs outside the parallel page batches and after component/nav data is available; it must not live in `page-assembly.md`'s per-page logic or in `page-assembly-batch.md`.
- [ ] Do not overload `compute-batch-assignments` (keep partitioning single-purpose).
- [ ] Do not modify `whole-skill-default.md`'s page/SEO path in this issue (out of scope; tracked as residual).
- [ ] Keep the default 404 spec single-sourced within the new subroutine (or a referenced library) to avoid drift.

### Generated page shape
- [ ] Page imports and uses `BaseLayout`.
- [ ] `<meta name="robots" content="noindex" slot="head">` emitted by `404.astro` (lands in `<head>` via the BaseLayout head slot).
- [ ] Friendly "Page Not Found" message in the project's heading/hero pattern (avoid bare "Error 404").
- [ ] Homepage link always present; primary nav inherited from `BaseLayout` Header/Footer.
- [ ] Title/description set so the page is well-formed.

### BaseLayout head slot (Fork D)
- [ ] Add a single `<slot name="head" />` inside `BaseLayout`'s `<head>` in the skill's BaseLayout template.
- [ ] Confirm existing pages that pass no `slot="head"` render unchanged (behavior-neutral, additive).

### Affordance-driven content (Fork C)
- [ ] Derive type-appropriate links only from present signals: pageType distribution (`PRODUCT`/`SERVICE`/`LOCATION`), `component_map`, route-family data (`service-family-routes`/`location-family-routes`), the navigation spec, and real built pages.
- [ ] Render a search affordance only when a search component/route is actually present.
- [ ] Render service/location/product/category links only when the corresponding pages, nav entries, or route-family data exist.
- [ ] Never read a blueprint label; never request a canonical projection that does not exist (would HALT); never invent links.
- [ ] Degrade gracefully to the floor (message + homepage link + inherited nav) when a signal is absent.

### Override safety
- [ ] Generation is skipped when `src/pages/404.astro` already exists.

### Verification (blocking gate)
- [ ] Author `scripts/verify-404.js` mirroring existing `scripts/verify-*.js` gates: fail when `dist/404.html` is absent, and fail when it is a `<meta http-equiv=refresh>` redirect stub (catch-all overwrite) rather than real content.
- [ ] Register one `blocking:true` entry in `verification-gates.json` pointing at the script (phase: development), scanning `dist/**/*.html` consistently with existing gates.
- [ ] Add fixture coverage for the missing-file and refresh-redirect-stub cases so framework verification does not drift.
- [ ] On failure, the flow returns to the responsible step to produce a real 404, then re-runs build + verification.

### Regression / preservation
- [ ] No change to existing page routes, data files, or composition logic.
- [ ] No new required handoff input.
- [ ] Existing builds without an override still succeed and now additionally emit `dist/404.html`.
- [ ] No per-blueprint edits required.
- [ ] `BaseLayout`'s only change is the additive head slot; no other layout behavior changes.
- [ ] Confirm exactly one `dist/404.html` is produced per blueprint build with no duplicate/empty writes from parallel batches.
- [ ] Confirm the 404 page does not trip `h1-meta-content` or other existing `dist`-scanning gates (single hero h1, well-formed meta).

## Acceptance Criteria

- [ ] A normal build of each website blueprint produces `src/pages/404.astro` and therefore a real `dist/404.html`.
- [ ] The 404 page uses `BaseLayout` for consistent styling.
- [ ] The 404 page carries `<meta name="robots" content="noindex">` in the document `<head>`.
- [ ] The 404 surfaces the primary navigation and inventory affordances the build actually exposes: inherited Header/Footer nav plus type-appropriate links (service/location families, product/category pages, search) whenever the corresponding pages/components/nav entries exist; a friendly message and homepage link are present in all cases.
- [ ] No link or affordance on the 404 is invented — each corresponds to a real built page, nav entry, or component.
- [ ] An existing `src/pages/404.astro` is not overwritten.
- [ ] All website blueprints benefit with no per-blueprint changes and no new required handoff input.
- [ ] The blocking gate fails the build when `dist/404.html` is missing or is a catch-all overwrite stub, with fixture coverage for both cases.
- [ ] `BaseLayout`'s only change is the additive `<slot name="head" />`; existing pages render unchanged.

## Done Means

Every website-workspace blueprint build emits a branded, non-indexable, affordance-appropriate `dist/404.html` by default — written once per build by a dedicated single-writer subroutine in the page-assembly phase, with its robots tag reaching `<head>` through a single neutral BaseLayout head slot, guarded by a blocking gate against silent absence or catch-all overwrite, with the smallest change that achieves universal coverage and without overwriting project overrides, inventing links, or adding a new handoff input.

## Grounding Anchors

- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`
- `.claude/skills/dev-build-astro/subroutines/batch/page-assembly-batch.md`
- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md`
- `.claude/skills/dev-build-astro/state-machine.json`
- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/skills/dev-build-astro/verification-gates.json`
- `.claude/skills/dev-build-astro/libraries/seo-structured-data.md`
- `.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md`
- `.claude/docs/canonical-data-sources.md`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`

## Doc/Code Tensions

- **Seed vs. live dispatch (resolved)**: The seed states Phase 12 (SEO) of `whole-skill-default.md` is the right home. Live blueprints never dispatch an SEO scope and there is no dispatchable `seo` subroutine, so that placement would not execute for any website blueprint. Resolved: page-assembly phase (Fork A).
- **Seed `noIndex` prop assumption (resolved)**: The seed assumed `BaseLayout` accepts `noIndex={true}`; the template exposes only `title`/`description`. Resolved: page-level `<meta name="robots" content="noindex" slot="head">` via a new additive `BaseLayout` head slot (Fork D, operator-approved refinement).
- **Seed nav links (resolved)**: The seed proposed a "services index" link; ecommerce/national-brand have no services index. Resolved: affordance-driven navigation (Fork C) — surface whatever real nav/inventory the build exposes; homepage link as the universal floor.
- **noindex head-placement (resolved)**: `BaseLayout` owns `<head>` and Astro will not hoist a body `<meta>` into it, so a robots tag emitted as ordinary page markup would be ignored by crawlers. The live template (`whole-skill-default.md`) confirms no head slot and no robots prop. Resolved by operator decision: add one neutral `<slot name="head" />` to `BaseLayout`; the 404 passes the robots tag through it. This refines the locked "BaseLayout not modified" to "BaseLayout gains one neutral head slot; no other change."
- **Ecommerce route-family signal (resolved)**: The production canonical route projections are only `county-grouped-cities`, `service-family-routes`, `location-family-routes`; there is no product/category projection and requesting an unknown name HALTs with `UNKNOWN_CANONICAL_PROJECTION` (`.claude/docs/canonical-data-sources.md`). Resolved: derive type-appropriate content from present signals (pageType distribution, `component_map`, route-family data, navigation spec, real built pages), never from a nonexistent projection; the affordance-driven bar makes absent extras a graceful degradation, not a build failure.
- **Residual — monolithic path not covered**: This issue intentionally does not add 404 generation to `whole-skill-default.md`'s page/SEO path. A non-blueprint whole-skill build would still ship without a 404. Out of scope per operator framing ("every blueprint in the website workspace"); flagged for a future follow-up if the monolithic path needs parity.

## Addendum Log

- Created from seed `issues/open/P-draft-build-missing-404.md`; grounded against the dev-build-astro skill, state machine, dispatch contract, verification gates, and all three website blueprints.
- Planning grill round 1 (operator-answered): locked placement = page-assembly phase; verification = blocking gate (presence + real-content); content = per-business-type best-practice default with homepage-link floor; noindex = page-level meta tag. Added research Findings 9–11 and the monolithic-path residual.
- Planning consultant round: both independent positions and both rebuttal addendums written; convergence on page-assembly placement, no-new-handoff-input type derivation, script-backed blocking gate, and single-writer ownership.
- Operator-requested rebuttal-of-rebuttal (Claude): grounded in `.claude/docs/canonical-data-sources.md`; established that the ecommerce product/category projection does not exist (unknown names HALT) and that floor-only is graceful degradation, not a silent downgrade.
- Planning synthesis: resolved all four forks. Operator-approved refinements — Fork D head slot on `BaseLayout` (Option A), Fork A dedicated single-writer subroutine at the page-assembly phase boundary, Fork C content bar reframed from "by business type" to "surface the build's real affordances." Verifier confirmed as a dedicated script plus fixtures. State remains `P-synth` pending approval to begin implementation planning.
