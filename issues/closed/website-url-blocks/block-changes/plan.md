# Plan: block-changes

Slot A, phase plan.synthesis, 2026-11-14. Plans from brief.md and design.md
(W1–W4 operator-approved, corrections LR2-1/2/3 incorporated). Brief and
design agree; no conflicts. No credentials named; `akrogon status` prints no
`Missing:` lines. No grants, no paid or live launches this pass.

## Read-first paths

- `.claude/skills/arch-create-ia/kit/contracts.md` `## URL Rule` (:68) — the rule W1 points to.
- `.claude/skills/test-audit-deliverable/libraries/rules/architecture.md` `### URL Depth` (:39) — the rule text W1 rewrites.
- `.claude/skills/_shared/scripts/family-membership.ts` `resolveFamilies` (:94-105) — raw-string route grouping today.
- `.claude/skills/dev-build-astro/scripts/reserve-offer.ts` `routeInBuiltSite` (:90-96) — src/pages-file check only.
- `.claude/skills/dev-build-astro/kit/pattern-page-map-writer.cjs` `readBindings`/`writePageMap` (:52-72) — shape checks only; copied byte-identical into client sites (`kit/pattern-astro-config-template.mjs:33`).
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` :206,:260 and `finalize/page-assembly-finalize.md` :315-325 — the producers' binding shape (the LR2-1 owner evidence).
- `.claude/hooks/tests/family-resolver.test.ts` + `fixtures/composition-spine/` — the resolver test harness and fixture pack.
- `.claude/skills/dev-build-astro/test/offer-reservation/run-fixtures.ts` — fixture runner; seeds `"project/<rel>"` files under a tmp project root.
- `.claude/hooks/tests/build-routes.test.ts` — the scratch-project real-`astro build` pattern this plan reuses.
- `learnings/LESSONS.md` — read; no lesson matches this leaf's mechanism.

## Decisions

- D1 (W1): `architecture.md` `### URL Depth` becomes: Rule — "URL depth follows
  the URL Rule in arch-create-ia `kit/contracts.md`: count the non-empty path
  segments of each route, at most 2. Routes the IA's decisions keep as
  existing live URLs are exempt." Check — "Count non-empty path segments per
  route, skip routes kept as existing live URLs." Severity line unchanged
  (High). No combo exception, slash count, prefix or shape check in the block.
- D2 (criterion 5): new `.claude/skills/_shared/scripts/route-key.ts` exports
  `routeKey(route: string): string` = strip trailing `/`s, empty → `'/'`.
  `//` → `/`. No case fold, `.html` or `/index` handling. The kit writer
  carries the same two-line function inline and exposes it as
  `writePageMap.routeKey` for the parity test; it cannot import `_shared`
  (copied into client sites, design correction C).
- D3 (W2): `resolveFamilies` groups `byRoute` on `routeKey(u.route)`.
  `DUPLICATE_ROUTE` detail names both raw routes: `'routes ' + sortedUniqueRawRoutes.join(' ') + ' are written by ' + sortedIds.join(' ')`. One error object per unit, unchanged shape.
- D4 (W3): `routeInBuiltSite` also returns true when
  `<projectRoot>/.page-map.json` exists and any entry's `routeKey` equals
  `routeKey(route)`. Absent map → today's src/pages result only. Malformed
  map propagates the parse error (no fallback). Same
  `OFFER_ROUTE_COLLISION ... built site` refusal, `kind: 'route'`,
  `owner: 'built-site'`.
- D5 (W4): `writePageMap` groups bindings by `routeKey`; two bindings sharing
  a key are one owner when their `src/pages/` entries in `sources` form the
  same non-empty set AND at most one of them has a non-null `unit_id`;
  otherwise throw `PAGE_MAP_BINDINGS_INVALID` naming both raw routes, both
  `sources`, both `data_file`s. Throws before writing `.page-map.json`;
  at `astro:build:done` the throw makes `astro build` exit non-zero
  (readiness proof: exit 1, dist/ already written).
- D6 (docs): `dev-build-astro/subroutines/prep/offer-reservation.md` step 3
  and the `OFFER_ROUTE_COLLISION` row also name `.page-map.json` routes;
  `finalize/page-assembly-finalize.md` gets one line: the writer throws
  `PAGE_MAP_BINDINGS_INVALID` when two bindings share a route for different
  owners.

## Interfaces

- `routeKey(route: string): string` — `_shared/scripts/route-key.ts`; used by
  `family-membership.ts`, `reserve-offer.ts`; mirrored inline in the kit writer.
- `writePageMap.routeKey` — writer-attached export for the parity test.
- Binding shape (unchanged): `{route, unit_id, data_file, template, sources}`.

## Units and waves

- U1: `route-key.ts` (new), `family-membership.ts` D3, `architecture.md` D1.
- U2: `reserve-offer.ts` D4 + `offer-reservation.md` D6. Needs U1 landed (imports `routeKey`).
- U3: `pattern-page-map-writer.cjs` D5/D2 inline + `page-assembly-finalize.md` D6. Needs U1 landed for the parity test's shared import.

Waves: wave 1 = {U1} (its two docs/code paths share `route-key.ts` ownership
with no other unit), wave 2 = {U2, U3} (disjoint owned paths, no shared test
resource, both only need U1). Max 3 per wave honored.

## Checklist (file → criterion)

- [ ] `_shared/scripts/route-key.ts` — C5
- [ ] `_shared/scripts/family-membership.ts` — C2
- [ ] `test-audit-deliverable/libraries/rules/architecture.md` — C1
- [ ] `dev-build-astro/scripts/reserve-offer.ts` — C3
- [ ] `dev-build-astro/kit/pattern-page-map-writer.cjs` — C4, C5
- [ ] `dev-build-astro/subroutines/prep/offer-reservation.md` — doc
- [ ] `dev-build-astro/subroutines/finalize/page-assembly-finalize.md` — doc

Agent and human docs affected (one line each):
- `.claude/skills/test-audit-deliverable/libraries/rules/architecture.md` — URL Depth rewrite (the deliverable itself).
- `.claude/skills/dev-build-astro/subroutines/prep/offer-reservation.md` — collision source now includes `.page-map.json`.
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` — writer duplicate-route refusal noted.
- No other agent or human doc is affected: `composition-validator.md` DUPLICATE_ROUTE row is an error-name table (unchanged), `compute-content-batch-assignments.md` names the error only, `post-build-gate.md` covers post-build checks (the new refusal fires mid-build), kit template docs name the writer file not its checks.

## Criterion proofs (committed tests below)

| # | Boundary | Before | After | Product failure it catches | Proof command | Size | Rerun trigger |
|---|----------|--------|-------|-----------------------------|----------------|------|---------------|
| 1 | rule text | combo exception, slash count | URL-Rule count + kept-URL exempt, High | audit enforces a superseded rule | `bun test --isolate ./.claude/hooks/tests/architecture-url-depth.test.ts` | seconds | architecture.md URL Depth block or the URL Rule changes |
| 2 | resolveFamilies | raw-string group; `/dup` vs `/dup/` passes | folds trailing slash only; both raw routes named | two writers claim one served route | `bun test --isolate ./.claude/hooks/tests/family-resolver.test.ts` | seconds | family-membership.ts or the composition-spine fixtures |
| 3 | reserveOffer | map never read | map route match (stripped both) refuses; absent map stands | offer route lands on an existing rest-route member | `bun run test:sb-offer-reservation` | seconds | reserve-offer.ts or offer-reservation fixtures |
| 4 | writePageMap | no duplicate check | different-owner same-route throws `PAGE_MAP_BINDINGS_INVALID`; real `astro build` exits non-zero | silent page drop ships a site missing a page | `bun test --isolate ./.claude/hooks/tests/page-map-bindings.test.ts` | minutes (one real astro build) | pattern-page-map-writer.cjs or the binding shape |
| 5 | both implementations | no shared rule | shared `routeKey` ≡ writer inline on the case set | the two rules drift apart on a real route | `bun test --isolate ./.claude/hooks/tests/page-map-bindings.test.ts` (same file, parity test) | seconds | either implementation |

## Condition checks (beside the criterion they guard)

- C2: fold trailing slash — `negative/duplicate-route-trailing` (`/dup`+`/dup/`, `/`+`//`) fails naturally today: `negative duplicate-route-trailing fails ... Expected: 1 Received: 0` (check c2-family-resolver-2). Names-both-raw-routes — same run, `expect(r.code).toBe(1) Received: 0`. Not folded (case/.html//index) — `route-forms-distinct` green today, shown red under temp edit folding `.toLowerCase()+.html+/index` before grouping: `(fail) route forms that differ only in case, .html or /index are not folded`, DUPLICATE_ROUTE on page-a-*/page-a-html/page-a-index (check c2-fold-violation). Edit reverted.
- C3: map match stripped — `page-map-collision` fails naturally: `[FAIL] page-map-collision: expected collision, got reserved` (check c3-offer-reservation). Present non-matching map reserves — `page-map-no-collision` PASS in the same run. Absent map stands — `clean-reservation` PASS in the same run and shown red under temp edit returning collision on absent map: `[FAIL] clean-reservation: expected reservation, got {"ok":false,...OFFER_ROUTE_COLLISION...}` (check c3-absent-map-violation). Edit reverted.
- C4: different-owner throw and members pair — fail naturally: `writePageMap must throw` and `expect(...).toThrow` (check c4-c5-page-map-bindings); real `astro build` exits 0 today with the priority warning (`1 page(s) built`, `Expected: not 0`, same run). Same-owner pass — green today, shown red under temp edit throwing on any shared key: `PAGE_MAP_BINDINGS_INVALID: routes /thank-you and /thank-you/ share a route` failing `one owner: same src/pages file and at most one non-null unit_id passes` (check c4-owner-skip-violation). Edit reverted.
- C5: parity — fails naturally today (`Cannot find module '../../skills/_shared/scripts/route-key'`, check c4-c5-page-map-bindings); drift detection shown under temp `route-key.ts` that lowercases plus correct writer inline key: `error: shared routeKey on /A vs /a Expected: false Received: true` (check c5-drift-violation). Both temp artifacts reverted.
- C1: block content — 3 of 4 tests fail naturally today (check c1-url-depth: `Expected to not contain: "combo"`); `severity stays High` green today, shown red under temp severity-line deletion: `Expected: true Received: false` (check c1-severity-drop-violation). Edit reverted.

## Tests committed this pass (before product code)

- `.claude/hooks/tests/architecture-url-depth.test.ts` (new) — C1.
- `.claude/hooks/tests/page-map-bindings.test.ts` (new) — C4 + C5.
- `.claude/hooks/tests/family-resolver.test.ts` (extended, `Test-Change` trailer) — C2 cases.
- `fixtures/composition-spine/negative/duplicate-route-trailing/`, `route-forms-distinct/` — C2.
- `test/offer-reservation/page-map-collision/`, `page-map-no-collision/` — C3.

## Open limitation (preserved, design LR2-3)

`.page-map.json` is written at the end of a static build, so criterion 3's
refusal sees the routes of the last static build only; pages added in the CMS
since then are not seen.

## Notes for review

- B's standing dissent (audit URL shapes/prefixes) stays excluded; needs new
  operator approval.
- `_shared/libraries/page-map/index.ts` `normalizeRoute` is excluded by the
  design (it also lowercases and strips `.html`/`index` — not this rule).
- The two `dev-build-emdash` and `mpa-navigation` writer fixture copies stay
  as they are (design: test fixtures; the mpa-navigation copy runs its own
  fixture site, and this leaf does not change its behavior under test).
