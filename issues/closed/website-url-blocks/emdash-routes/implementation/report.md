# emdash-routes — implement report

Run mode: serial-solo (waves {U1}, {U2}, {U4} — every wave one unit, so A
implemented directly; no sub-briefs, no worker worktrees).

Refresh: branch rebased onto new main 5ea2048d4a during check.fix
(prior base c511720e62c, prior head f071ef6c12; post-rebase head
05098e17022a501bcb12a2b3db5337905f4a1beb before A's corrections).

Base: 5ea2048d4a2170ef7393c92f84f90259ecc8f613
Head: 8a0ad0d5e8 docs(emdash-routes): dedicated custom pages follow the kept-route flow

check.fix pass (review-B Fixes):
- B repaired F1 (841b0f7dc3 preserve dedicated custom page routes, after red
  repro f67e6dab68→061587da12) and F3 (05098e17022 record joined offers, after
  red repro 116385b71b→631c95c1a3).
- A corrections: 00d7d15e6f (F4 spring_sale urlPattern /spring-sale, F5 120s
  budget on the mapped-route HTTP proof, F3 companion commit-file list),
  4ecdc10c7c (F2: orphans reverted; new test:emdash-routes wired into
  framework:verify:rest-a covering route-buckets, served-rest-routes and
  add-offer-sitemap), 8a0ad0d5e8 (F1 doc claim corrected in convert.md).

check.fix proofs on head 8a0ad0d5e8:
- route-buckets 5/5 (check-route-buckets-1794653490556-4022697.log)
- served-rest 9/9 incl. B's F1 reproduction (check-served-rest-1794653524974-4026800.log)
- add-offer-publish 23/23 (check-add-offer-suite-1794653576892-4033963.log)
- add-offer-sitemap 1/1 (check-add-offer-sitemap-1794653615470-4047820.log)
- verify-aliases 30/30 — the wired files resolve with no orphans
- test:emdash-conversion full net 658/0 on the corrected head
  (check-conversion-suite-1794655536611-4051719.log), resolving B's F4 red
  run (review-b-conversion 3 fail: offer assertion — corrected; two
  hook/request timeouts — one was F5's budget, the other a write-profile
  beforeEach timeout B retried green = inconsistent)

Commits:
- 8457799a1e test(emdash-routes): bucket classification, record, rest-handler and served-run tests (committed red at plan.synthesis)
- c3dce0c401 test(emdash-routes): per-file citations for the criterion test commit (trailer-only)
- 8d6bfcef87 feat(emdash-routes): product code

## Changed files (product commit)

- `.claude/skills/dev-build-emdash/scripts/lib/route-families.ts` — rewritten: dual-mode scan (legacy dir-family unchanged + rule-built root `[...param].astro` mode via `.page-map.json` source bindings and template `pages[]` membership), `RouteBucket`/`BoundRoute` types, `scan.buckets`, `ensurePrerender`, new findings `SSR_REST_ROUTE_CONFLICT`, `STATIC_FAMILY_NO_TEMPLATE` and new-condition `TEMPLATE_NO_ROUTE`.
- `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts` — `entryComponents` lookup keyed by `family.templateType ?? family.slug` (I4).
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` — rule-built branch writes `[...route].astro` + one routeRule per bucket parent, `ensurePrerender` before `rewriteStaticRoute` on adapted routes, converterWrites removal loop.
- `.claude/skills/dev-build-emdash/scripts/build-seed.ts` — bucket-driven collections/seed urlPatterns, per-bucket content entries, `dataFamily` `_approved/` fix, offer bucket appended by build-seed (not the scan), `route-collections.json` written under `src/emdash/`.
- `.claude/skills/dev-build-emdash/scripts/fill-local.ts` — record-based route resolution (parent → candidates, `collection/slug` keys against the fill seed), `src/data` fallbacks kept, `_approved/` family fix, duplicate-route guard on the offer map record.
- `.claude/skills/dev-build-emdash/scripts/export.ts` — `computeWrittenPaths` adds `src/emdash/route-collections.json` and `src/pages/[...route].astro`.
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-rest-route.astro` — new kit file: SSR rest handler walking `route-collections.json` parent candidates via a recursive `tryEntry` (FETCH_IN_LOOP-safe), home-entry 404, entry-route chrome/seo.
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-sitemap-route.ts` — paths resolve from `route-collections.json`; `url_pattern` select and `/{collection}/{slug}` fallback removed.
- `.claude/skills/dev-build-astro/kit/emdash/sitemap-builder.ts` — `RouteCollectionsRecord` + `entryPattern`.
- `.claude/skills/dev-build-astro/test/emdash-kit/site/src/{pages/sitemap.xml.ts,emdash/sitemap-builder.ts}` — byte-equal fixture re-sync (I5).
- `.claude/hooks/tests/verify-aliases.test.ts` — `allowedOrphans` gains the two new conversion test files: `test:emdash-conversion` is reached by no framework:verify step, so new files under it must be named (D16).
- Docs: `kit/README.md`, `kit/quickref.md`, `libraries/emdash-runtime-guide.md` (handler + record lines, sitemap usage), `subroutines/convert.md` (findings table + classification paragraph).

## Proofs

| Check | Command | Head | Result | Log |
|---|---|---|---|---|
| route-buckets | `bun test ./.claude/skills/dev-build-emdash/test/route-buckets.test.ts` | 8d6bfcef | 5/5 pass | check-route-buckets-1794649250047-2203189.log |
| route-findings (write-profile suite) | `bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts` | 8d6bfcef | 55/55 pass | check-route-findings-1794649318490-2203977.log |
| emdash-kit-baseline | `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/baseline.test.ts` | 8d6bfcef | 9/9 pass | check-emdash-kit-baseline-1794649320224-2208328.log |
| served-rest | `bun test ./.claude/skills/dev-build-emdash/test/served-rest-routes.test.ts` | 8d6bfcef | 8/8 pass, dev-server run | check-served-rest-1794649350655-2208410.log |
| build-seed-suite | `bun test ./.claude/skills/dev-build-emdash/test/build-seed.test.ts` | 8d6bfcef | 17/17 pass | check-build-seed-suite-1794649530792-2216941.log |
| convert-fit-suite | `bun test ./.claude/skills/dev-build-emdash/test/convert-fit.test.ts` | 8d6bfcef | 8/8 pass | check-convert-fit-suite-1794649536910-2223490.log |
| conversion-neighbors | fill-local + export + crawl-compare | 8d6bfcef | 12/12 pass | check-conversion-neighbors-1794649828812-2223744.log |
| sitemap-builder-suite | `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/sitemap-builder.test.ts` | 8d6bfcef | 15/15 pass | check-sitemap-builder-suite-1794649868759-2246219.log |
| fixture-structure | `bun test ./.claude/skills/dev-build-emdash/test/fixture-structure.test.ts` | 8d6bfcef | 9/9 pass | check-fixture-structure-1794649953550-2253789.log |
| emdash-kit dir | `bun test --isolate ./.claude/skills/dev-build-astro/test/emdash-kit/` | 8d6bfcef | 141/141 pass | (terminal) |
| hooks:verify | `bun run hooks:verify` | 8d6bfcef | exit 0 | (terminal) |
| hooks:typecheck | `tsc --noEmit -p tsconfig.hooks.json` | 8d6bfcef | exit 0 | (terminal) |
| `akrogon verify` | fresh-checkout cheap lane | 8d6bfcef | green | (receipt) |

Criterion mapping: C1 (bucket plan) route-buckets t1; C2 (conversion writes handler/record/routeRules, removes rest files, prerenders storefront) route-buckets t2 + served-rest t2–t7; C3 (seed naming/clash) route-buckets t1,t3,t4; C4 (sitemap record) emdash-kit-baseline sitemap test + served-rest t7,t8; C5 (legacy byte-parity) route-buckets t5 + write-profile 55/55; C6 (docs) baseline doc test + convert.md/README/quickref/runtime-guide edits.

## In-flight decisions

- Offer bucket is appended by build-seed (not the scan): route-buckets t1 asserts `scan.buckets` has no offer row; the record written at conversion still carries `spring_sale` at `/{slug}` while the seed keeps the offer's literal `/spring-sale` urlPattern (legacy test pinned it).
- `verify-aliases` `allowedOrphans` rather than wiring: `test:emdash-conversion` reaches no verify lane; adding the lane was out of scope and the orphan set is the documented mechanism (comment cites D16).
- `fill-local` offer record deduped by route when the page-map row already resolves through the record.

## Known limitations

- `served-rest-routes` is the live dev-server proof; the unit/e2e playwright lanes (`test:e2e:emdash-conversion`) were not run.
- No unverified done-criteria.
