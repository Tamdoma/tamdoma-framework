# Design: href-gate

## Binding decisions, verbatim
Source chart: issues/chart/storefront-build-quality (CHART.md, INTAKE.md, GitHub Tamdoma/tamdoma-framework#201 to #204). Each binding that applies to this leaf follows verbatim. Line numbers inside the verbatim text are from 2026-10-16 at 4eb9edec6, and the plan locates each place by function or heading.

Exclusions for this leaf: First screen, Remote images and Card link bind the storefront-review issue (remote-image-pattern, storefront-capture, storefront-judgments) and are not copied. Check retirement item 1.3 is copied because this leaf adds a blocking check. The rest of check retirement belongs to agent-latitude's leaves. File shapes 1.6 is cited inside the Href gate answer for its rule (expected items, found none, fails); its satellite paths do not bind this leaf.

### Fork: Href gate (issues/chart/storefront-build-quality/forks/href-gate.md)

#### Taken
2026-10-16, operator: "1a | 2a | 3a" (after asking cost, determinism and speed: answered deterministic script, no model calls, no network, an estimated few seconds per build, unmeasured)

1. 1a: one check after the build reads every `<a href>` in every built page (breadcrumbs, body, cards, header, footer, noindex pages) and blocks the build when a same-site target is proven missing. Reason: a link to a missing page has no valid variation, and report-only let #201 live for months. Foreclosed: 1b report-only.
   - Binding: valid variations accepted and stated beside the check: relative and same-site absolute links, the base and trailing-slash forms the build serves, files such as PDFs, redirects whose final target exists (B,C). The check names its defect and these variations where it lives ([agent-latitude check retirement](../../agent-latitude/forks/check-retirement.md) Taken 1.3).
   - Binding: the URL form comes from the module the sitemap finalizer uses, so a directory route is never a false failure (C).
   - Binding: deterministic, with no model calls and no network; external links are never fetched (A,B,C).
   - Binding: zero built pages when pages were expected fails, a page with zero links passes, and missing input fails rather than exiting 0 (A,B,C; file-shapes 1.6).
   - Binding: no hand-kept exemption list (A,B,C).
   - Binding: the leaf records the check's measured wall time on a real built site.
2. 2a: resolution order is built file, then `_redirects` with its final target, then server-route pattern. A target whose only evidence is a `prerender = false` pattern is not proven: reported once per route pattern with a count and examples to the agent checking the build, never passed silently and never blocking on its own. Prerendered `getStaticPaths` families resolve as files. Reason: a pattern match proves no particular page exists, and EmDash returns 404 for unknown slugs (`emdash-runtime-guide.md:27-29`). Foreclosed: 2b pattern match counts as resolved.
3. 3a: the new check replaces nav-closure's dead-link part (`NAV_CLOSURE_DANGLING_TARGET`) once the `dangling-target` fixture case passes against it, a valid nav redirect to a built page passes and a missing terminal fails; nav-closure keeps its orphan-page and intent-manifest checks. Every place nav-closure's dead-link part runs today (dev-build-astro post-build gates, `dev-build-emdash/verification-gates.json:83-98`) runs the new check. Reason: one owner per question, since the old check accepts built files only and would contradict the new one on redirects. Foreclosed: 3b both checks side by side.

### Fork: Check retirement (issues/chart/agent-latitude/forks/check-retirement.md), item 1.3 only

#### Taken
2026-10-16, operator: "1a | 2a | 3a |" (after one plain re-explanation).
   3. Each blocking check states, where it already lives (rule file, gate entry, coverage kind table, test name), the concrete outcome it prevents and one valid variation it must accept. No registry, no comment grammar, no presence check: a missing or empty statement is a review finding. Reason: this chart adds no blocking check without a recorded defect, and "prevents problems" passes a presence check (A,B).

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf:
- No live run and no model call. Every criterion except 7 is proven by the check's own tests on small built dists in the repo's existing test runner. Hand-written negative and edge inputs are allowed: a missing page, a redirect chain to a missing target, a pattern-only route, zero pages, missing input, a page with no links. A test reads its fixture dist and never keeps a hand-copied list of another file's hrefs.
- Criterion 7 is a recorded measurement on one real build, not a time cap.
- One rule for the URL form: the check takes it from the sitemap finalizer's module, never a second copy. If the plan finds a kept second copy unavoidable, the copy says why and has an agreement test.
- The `dangling-target` expectation moves: nav-closure's self-test case is deleted only after the new check's case catches the same `/missing` target (criterion 5), so the same defect stays caught. That fixture's built page has no anchor today (`scripts/fixtures/nav-closure/dangling-target/project/dist/index.html`), and `/missing` lives only in its `_navigation-spec.json`. The fixture's dist gains the emitted `<a href="/missing">`, with the real source cited: the typed navigation renderer renders every spec item (`dev-build-astro/libraries/typed-nav-rendering.md`). The new check never reads navigation declarations to pass this case (A,B).
- The gate descriptions state the defect and accepted variations where they live (check retirement 1.3). No presence check for them is added.

## Leaf architecture
Existing (4eb9edec6, door Explore 2026-10-16, spot-checked):
- `.claude/skills/dev-build-astro/scripts/verify-nav-closure.js`: emits `NAV_CLOSURE_DANGLING_TARGET:<href>` when a navigation-spec href is not a built route, using `extractMetaSlice` (`_shared/libraries/meta-slice`) and `./sitemap-slice` (`normalizePathname`, `expectedRoutes`). It exits 0 when `_navigation-spec.json` is absent. Its self-test cases include `['dangling-target', 1, 'NAV_CLOSURE_DANGLING_TARGET:/missing']` on `scripts/fixtures/nav-closure/dangling-target/` (nav href `/missing`, routes `["/"]`), run by `test:nav-closure` in the root `package.json`.
- Gate entries: `dev-build-astro/verification-gates.json` id `nav-closure` (routes default, build-verify, page-assembly-finalize; args project path, composition maps, intent path, dist root) and `dev-build-emdash/verification-gates.json` id `nav-closure` (phase development, the same script through `../dev-build-astro/scripts/verify-nav-closure.js`, where a built route is a crawled route). Both descriptions claim the dead-link defect today and change with this leaf.
- Docs naming the dead-link part: `dev-build-astro/subroutines/phases/post-build-gate.md` (nav-closure) and `.claude/docs/validation.md` (`NAV_CLOSURE_DANGLING_TARGET`).
- Sitemap finalizer kit: `dev-build-astro/kit/pattern-sitemap-finalizer.cjs` holds internal `routeForHtml` and `normalizePathname`, exports `finalizeSitemapOutput` with `readBuiltRouteIndexability` as a property, and consumer copies are compared byte for byte by `scripts/lib/architecture/sitemap-finalizer-check.js`. `dev-build-astro/scripts/sitemap-slice.js` has its own `normalizePathname`.
- `_redirects`: the only reader today is `test-verify/scripts/verify-redirect-continuity.ts`.

Owned surfaces: a new post-build check script under `dev-build-astro/scripts/` (name set by the plan), its tests and fixture dists, its entries in both gate files, the removal of nav-closure's dead-link part and its self-test case, both nav-closure descriptions, and the two docs above.

Interface: input is the dist root, plus the project path where route patterns are read. Output is a non-zero exit with one line per missing target naming the page and the href, and a not-proven section grouped by route pattern with a count and examples. Exit 0 otherwise. Code names are set by the plan.

Consumers of the changed state:
- Every route and phase that runs nav-closure now also runs the new check, so a site that passed with a dead body or breadcrumb link now fails. This is the intended change (#201).
- Agents and docs that read `NAV_CLOSURE_DANGLING_TARGET` see it gone. The two docs above change in this leaf. Open for the plan: any other reader of that code found by grep.

Open for the plan:
- Which module supplies the URL form without a second copy: an export from the kit finalizer (touches every consumer copy and the byte-drift check) or `scripts/sitemap-slice.js`, after checking that the two agree on directory routes, trailing slash, base path and `index.html`.
- How `prerender = false` route patterns are read: Astro from `src/pages` route files, EmDash from its routes or crawl output, and what a built page means for an EmDash crawl, where `dist_root` holds crawled pages.
- How integration-injected server routes are read as patterns (EmDash's `/_emdash/` routes, including media downloads under `/_emdash/api/media/file/`, and Astro's `/_image`), preferably from the integration's own route list rather than a hand-kept prefix list (A,C).
- Reuse or share the `_redirects` parse in `verify-redirect-continuity.ts`, and how a redirect loop is reported.
- Which hrefs are not page targets and are skipped: `#fragment` only, `mailto:`, `tel:`, `javascript:` and other schemes.
- Which real built site supplies criterion 7's wall time (for example the mpa-navigation fixture build).

Exclusions: no external link is fetched, nav-closure's orphan and intent checks stay unchanged, and the sitemap finalizer's behavior stays unchanged.

Held disagreement (C, `issues/chart/storefront-build-quality/slots/leaf-drafts-C.md` D1): C holds that a navigation-spec href no template emits is caught only by nav-closure's dead-link part today, so the new check should also read the spec's hrefs, or nav-closure should keep that code. A and B hold the draft: such a link sends no visitor to a 404, which is the defect the check names; spec-to-render drift is owned by `NAV_COVERAGE_FAILED` and `NAV_PARITY_DRIFT` (`typed-nav-rendering.md`); Href gate 1a sets built pages as the input; and keeping both checks is 3b, foreclosed. If the plan finds a spec href that renders nowhere and neither of those gates catches it, the report names it for the operator, and this leaf does not widen its input.
