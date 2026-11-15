# review-A — emdash-routes

Base: c511720e62c873c68df02e115b58bdf96640d002
Reviewed head: f071ef6c12 test(emdash-routes): citations for fixture and guard changes in the product commit
Diff scope: 8457799a1e (tests red), c3dce0c40 (citations), 8d6bfcef8 (product), f071ef6c1 (citations) — full leaf diff reviewed.

## Verification evidence

- `akrogon verify` green on 8d6bfcef (receipt); f071ef6c1 is an empty trailer-only commit on the same tree.
- run-check logs under `implementation/`: route-buckets 5/5 (check-route-buckets-1794649250047-2203189.log), write-profile suite 55/55 (check-route-findings-1794649318490-2203977.log), baseline 9/9 (check-emdash-kit-baseline-1794649320224-2208328.log), served-rest 8/8 live dev-server (check-served-rest-1794649350655-2208410.log), build-seed 17/17, convert-fit 8/8, neighbors 12/12, sitemap-builder 15/15, emdash-kit 141/141, fixture-structure 9/9, hooks:verify exit 0.
- Byte-equal check run in review: kit `pattern-emdash-sitemap-route.ts` == fixture `site/src/pages/sitemap.xml.ts`; kit `sitemap-builder.ts` == fixture copy.
- No AREA.md files named by the diff.

## What was reviewed

- `route-families.ts` rewrite: dual-mode scan. Legacy path traced line-for-line against the prior behavior (classifyFamilies, templateWithoutRouteFindings, readKeptRoutes, ssrOverwriteFindings, offerUrlFindings unchanged call sites). Rule-built path traced for the four negative fixtures: ROOT_SSR_FAMILY_TEMPLATED (bound SSR dynamic file + template → SSR_FAMILY_TEMPLATED), ROOT_SSR_REST_CONFLICT (bound SSR storefront rest → restConflictFinding), ROOT_STATIC_FAMILY_NO_TEMPLATE (unbound static rest → staticFamilyNoTemplateFinding), ROOT_TEMPLATE_NO_ROUTE (template with no page-map member → TEMPLATE_NO_ROUTE). All four fire at conversion-time before writes.
- write-profile.ts: handler write + per-parent routeRules in the ruleBuilt branch; ensurePrerender before rewriteStaticRoute on adaptedRoutes; converterWrites removal loop (skips written paths — legacy `[slug].astro` family routes land in `writes`, so the loop is a no-op there except the about.astro case already handled).
- build-seed.ts: bucket-driven collections, per-bucket content entries, offer bucket appended after the scan's (test 1's `["pages","service"]` order and test 2's `["pages","service","spring_sale"]` record order both hold), `_approved/` dataFamily fix, record writer with `""` first then sorted parents, `pages` first per parent.
- fill-local.ts: `resolveRecord` walks `parents[parent]` candidates against `seedDataByKey`, falls back to the old src/data mapping (storefront entries still `continue`), `_approved/` family fix, duplicate-route guard on the offer record.
- pattern-emdash-rest-route.astro: mirrors entry-route chrome/seo; recursive `tryEntry` keeps `getEmDashEntry` out of loops (FETCH_IN_LOOP); home-entry 404; 404 on no candidate hit.
- sitemap pattern: `entryPattern` over `route-collections.json`, no `/{collection}/{slug}` fallback, no `url_pattern` select.
- export.ts `computeWrittenPaths` adds the record + handler path.
- Docs: convert.md findings table + classification paragraph rewritten for both modes; kit README/quickref/runtime-guide name the handler and the record. No other docs page names the sitemap or entry routes — one line: no documented behavior changed elsewhere.

## Findings

### Nits (non-blocking)

- N1 — `pages` collection presence when a site has no `src/data/pages` and no bound pages member: the old `familyPlans`/`content["pages"]=[]` path always shipped a `pages` collection; bucket-driven seeding now omits it. No reachable consequence today (fill-local failure modes identical, sitemap drops empty collections either way, home entry absent in both worlds), and the fixture matrix never exercises it. Evidence to promote: a project with zero pages members whose seed import or `entryIds.home` behavior regresses.
- N2 — `planForType` in build-seed.ts keeps a `toLowerCase()` fallback lookup and route-families.ts keeps a matching `templates.get(type.toLowerCase())`: bucket `templateType` values are exact templateTypes, so the fallbacks are unreachable defensive code (repo tolerant style). Evidence to promote: a composition carrying mixed-case templateType that the fallback would resolve differently than the exact map.
- N3 — `readMembership` assigns a unit claimed by two templates' `pages[]` to the alphabetically first templateType silently. Needs handcrafted multi-claim input; a real composition emitting one unit under two templateTypes is the missing realistic source.
- N4 — `fill-local` `resolveRecord("/")` keys the home rule on the literal collection name "pages"; matches the record contract (pages first at root) but is a string coupling rather than a `templateType === "pages"` check. Deferred: the record shape is itself the contract.

### Fixes

None found. Every done-criterion has a green proof on the reviewed head (see report.md's criterion mapping: C1 route-buckets t1, C2 route-buckets t2 + served-rest t2–t7, C3 route-buckets t1/t3/t4, C4 baseline sitemap + served-rest t7/t8, C5 route-buckets t5 + write-profile 55/55, C6 baseline doc test + doc edits).

## Verdict

nits — request `merge`.
