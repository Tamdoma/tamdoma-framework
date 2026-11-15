# Design: block-changes

## Binding decisions (forks/blocks.md Taken, verbatim; operator approval of W1–W4 2026-11-14T08:38:23Z, forks/signposts.md `## Needs`)

- W1 (Q1 a, depth only; A,C,D): test-audit-deliverable `libraries/rules/architecture.md` URL Depth becomes "URL depth follows the URL Rule in arch-create-ia `kit/contracts.md`: count the non-empty path segments of each route, at most 2. Routes the IA's decisions keep as existing live URLs are exempt."; check: count non-empty segments per route, skip kept routes; severity High unchanged; the combo exception and the slash count go; no prefix or shape check. The auditor accepts any clear IA decision that keeps a URL and cites it; the URL Rule shows one way to write it as an example, never a required spelling. Standing dissent (B): audit the whole URL Rule including shapes.
- W2 (Q3; A,B,C): `family-membership.ts` `resolveFamilies` groups writer-manifest routes for `DUPLICATE_ROUTE` after stripping trailing slashes (bare `/` stays root), naming both raw routes. No case folding, `.html` or `/index` stripping.
- W3 (Q3; B,C,D, A changed to yes): `reserve-offer.ts` `routeInBuiltSite` also answers true when the route matches a `.page-map.json` route after stripping trailing slashes from both; same `OFFER_ROUTE_COLLISION`; an absent page map adds nothing.
- W4 (Q3; C with B's owner qualifier, D): `kit/pattern-page-map-writer.cjs` `writePageMap` throws its existing `PAGE_MAP_BINDINGS_INVALID` when two bindings share a route after stripping trailing slashes and are different owners, naming both routes, sources and data files; one owner means the same `sources` and the same `data_file` (both null counts as same), so a status page override bound by batch and finalize passes and two members of one family file do not. The build exits non-zero at `astro:build:done` instead of shipping a site missing a page.
- W2, W3 and W4 share one trailing-slash helper so they cannot drift.

## Corrections at leaf drafting (A, 2026-11-14; for the leaf review)

- [C] Helper: `pattern-page-map-writer.cjs` is copied into each client site and loaded there as `require('./page-map-writer.cjs')` (`kit/pattern-astro-config-template.mjs:33`), so it cannot import a framework module. W2 and W3 import one exported function from `_shared/scripts/` (both files already import `_shared/scripts/offer-routes`). The writer carries the same rule inline. One test runs the function and the writer over the same cases: `/a` vs `/a/`, `/` vs `//`, `/A` vs `/a`, `/a.html` vs `/a`. No new kit file to copy.
- [C] W4 timing (probe 2026-11-14): Astro writes `dist/` before `astro:build:done`. A throw there makes `astro build` exit 1 with `dist/` already present. The promise is the non-zero exit, which stops the build pipeline's next step. It is not an absent `dist/`.
- The machinery this leaf points to is on main: the URL Rule section (`kit/contracts.md:68`, leaf url-rule, closed) and root rest route files with `.page-map.json` bindings at IA routes (leaf build-routes, closed). No blocked-by.

## Corrections after leaf review (A, 2026-11-14; slots/leaf2-review-{B,C,D}.md)

- [C] LR2-1 W4 owner (B F2, D B-1): the producers write different `sources` and `data_file` for one status page. The batch writes the route file, data file and template with the page data JSON (`page-assembly.md:206`). Finalize Step 11 writes the project page file plus any `STATUS_PAGE_REPAIR` note, with `data_file` often null and `unit_id: null` (`page-assembly-finalize.md:315-325`). "Same `sources` and same `data_file`" would fail a correct build. One owner is now "the same `src/pages` file in `sources` and at most one non-null `unit_id`". That keeps W4's intent: the status page passes, and two family members fail. The rejected producer change (finalize adds no binding for a route a batch bound) is stricter than the approved W4 and needs an operator approval.
- LR2-2 (B F4, C F7, D B-2): criterion 5 states the agreement as a result. The parity test is a proof form below.
- LR2-3 (D B-3): limit for criterion 3. `.page-map.json` is written at the end of a static build, so offer reservation sees the routes of the last static build only. Pages added in the CMS since then are not seen.

## Standing design

- Proof forms: one test runs the `_shared/scripts/` function and the kit writer over the criterion-5 cases. Own tests for criteria 2, 3 and 5 next to the existing cases (`family-resolver.test.ts` `duplicate-route` fixture, `dev-build-astro/test/offer-reservation/` fixtures run by `test:sb-offer-reservation`, writer tests that load the kit writer). Criterion 4 adds a real `astro build` of a small fixture, the one form that observes the exit status. Criterion 1 is a rule-text change read in diff review: test-audit-deliverable is a model-run audit and no code reads the rule.
- Writer copies: `dev-build-astro/test/mpa-navigation/page-map-writer.cjs` and the two `dev-build-emdash` test fixture copies are test fixtures and stay as they are unless a test that loads them breaks.

## Owned surfaces

- `.claude/skills/test-audit-deliverable/libraries/rules/architecture.md` URL Depth rule
- `.claude/skills/_shared/scripts/family-membership.ts` and the new exported trailing-slash function in `_shared/scripts/`
- `.claude/skills/dev-build-astro/scripts/reserve-offer.ts` and its offer-reservation fixtures
- `.claude/skills/dev-build-astro/kit/pattern-page-map-writer.cjs`
- Tests for the above

## Exclusions

- Auditing the URL Rule's route shapes or the `/services/` prefix (B's standing dissent). That needs a new operator approval.
- A new IA refusal for uniqueness (blocks Q2, delivered as prose by leaf url-rule).
- `_shared/libraries/page-map/index.ts` `normalizeRoute`, which also lowercases and strips `.html` and `index`. It is not used for these checks.
- Already built or converted sites (signpost 6a).
