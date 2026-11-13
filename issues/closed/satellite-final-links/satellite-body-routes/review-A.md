# review-A.md — satellite-body-routes, initial check.review (slot A)

Base: `b0af6392815c5a48566cdb238d8aacf0ceddc851` (origin/main)
Reviewed head: `6bd5c9cb7785d1e5faeadf22235dc7d8f7c31ea2`
Verify receipt: `1b35a834-8555-4d2c-99ad-4ddba3b98492`, tree `357fe18f` — head's tree is identical (head commit is trailer-only).

## Diff summary reviewed

- `content-weaver-contract.ts` — `linkRouteFindings(ownRoute, routes, body)`: schemeless target → resolved against `https://x.invalid` + normalized ownRoute; member iff `hostname === 'x.invalid'` and `pathname ∈ routes ∪ {ownRoute}` byte-for-byte; `URL.canParse` failure → refused with no suggestion; fold (lowercase, non-root trailing `/`, `/index.html`, `.html`, both sides identical) names exactly-one route else null. Comment fix in `assertPageLinks`.
- `assemble-page.ts` — `loadSitemap` when `03-ia/sitemap.json` exists; check emits `link_target_not_route` before the judgments barrier; `finalParas` hoisted, no behavior change.
- `verify-network.ts` — same call in `checkPage` beside hub-child check, outside `staleGen`; ownRoute prefers the sitemap row then frontmatter.
- `finding-records.ts` — `link_target_not_route` → kind `links`, remedy cites `routes` copy-exact or link removal.
- `page-brief.ts` + schema — optional `routes` `{slug,title,url_path}` in sitemap order on every brief; `dilutor_choice` included via `dilutorChoiceFields` → `pageBrief`.
- `link-payload-core.ts` — raw `reached` set; fold retained on sitemap rows, `htmlByRoute` keys and BFS dequeue lookups, so a `/contact/` link still traverses `/contact`'s page (children stay reached) while `/contact` itself is unreached. Verified the dequeue lookup folds (`htmlByRoute.get(normalizedRoutePath(route))`).
- 17 subroutine files — identical rule line in each link-duty block.
- Tests: criterion matrix added across four files; forecast expectation corrected to the whole-site emit (routes carries title); two baselines re-recorded; run-fixtures `/contact/` corrected to `/contact`.

## Criterion-by-criterion

1. `check criterion-1-2-3: 0` — `/contact/` → `link_target_not_route: /contact/ -> /contact`; `/contact` → `ASSEMBLY_OK`. ✓
2. Same log — `/pricing`, `/404` refused without suggestion; `//other.example/contact` refused with `-> /contact`; `/Contact`, `/contact.html`, `/contact/index.html` refused with suggestion; query/fragment/`#section`/`mailto:`/`tel:`/own-route/`#section` on slashed `url_path` pass. ✓
3. Same log — routes-less brief validates (schema keeps `routes` optional, not in `required`) and the bad link still refuses. ✓
4. `check criterion-4-5-repair: 0` — verify emits the links repair naming both forms; repair brief carries `routes`. ✓
5. `check criterion-5-prep: 0` — every prepared brief's `routes` deep-equals the sitemap rows; baselines re-recorded with the cited source (the leaf's own `routes` outcome). ✓
6. `check criterion-6: 0` + `check suite-audit-network: 0` + `check audit-fixture-script: 0` — `/contact/` and `/contact/index.html` unreached, `/contact` reached; fixture suite green. ✓
7. `check criterion-7-context: 0` — all 17 files carry the literal rule; article batch carries it, dilutor batch does not; base-context byte-compare green. ✓
Suite proofs: `check suite-satellite-content: 0` (914 pass), `check suite-audit-network: 0` (128 pass). `akrogon verify`: green.

## Docs and index check

The diff's own comment/subroutine lines are the doc updates the plan named. `test-audit-satellite-network/SKILL.md` and `validation/check-reachability.md` describe reachability purpose (indexable routes reachable from homepage), not fold mechanics — still true. No `AREA.md` in the diff. No documented behavior claims contradicted.

## Test-Change citations

Per-file citations cover every changed `test`-matched path: the six criterion test files (frozen_cited at the plan.synthesis→implement move), the forecast expectation correction citing the leaf's own output (`f1b7808858`), and the 23 re-recorded fixture files cited individually (`6bd5c9cb7`). Citations judged: run-fixtures `/contact/` edit correctly names the removed fold as the defect; baselines correctly name criterion 5's routes field as the source.

## Worker-count audit

Four launches recorded in `implementation/report.md` (U1, U3, U4, U2), one each, matching the leaf's `check-u*.log` files and worker commits (`5db0008fc`, `46476ff11`, `26ee38eb8`, `4c887160a` on the lane). No grants configured; no unexplained paid activity.

## Findings

### Fix

None.

### Nit

- **N1 — `//x.invalid/contact` would pass.** The function's fake origin `x.invalid` is also the schemeless base, so a protocol-relative link to that literal host resolves as "own origin" and can pass membership. Realistic source: only a writer typing the literal string `x.invalid` into a body — not attacker-reachable, self-correcting (the link goes nowhere real), and no sitemap or host can own that name. Promotion evidence: a real page or writer behavior producing an `x.invalid` target.
- **N2 — `rawPath === ''` branches in both call sites are dead.** `url_path` has `minLength: 1` in the brief schema and sitemap schema, so the empty-string guard can't fire; it is one line, harmless, and documents intent.

## Verdict

`nits` — every done-criterion has a green own-test proof on the reviewed head, `cheap` is green through `akrogon verify`, the doc surface holds, and the two Nits have no concrete consequence today.

`akrogon phase satellite-body-routes merge --slot A --verdict nits` requested.
