# Implementation report: convert-route-families

Base: `251f9e4e9` (origin/main, unchanged through the pass; refresh up to date).
Committed head: `f28d3db54` on `convert-route-families`.
Mode: delegated (2 waves). Worker worktrees all removed.

## What changed and why

- `.claude/skills/dev-build-emdash/scripts/lib/route-families.ts` (new, U1 `8cd88e426` + A repair `8986f8e01`): single route-family classification — `scanRouteFamilies`, `canRewriteStaticRoute`, moved `rewriteStaticRoute`, `existingRouteIsSsr`, `STATIC_FAMILIES`, the six findings, `converterWrites`/`skipDataImports`/`adaptedRoutes`. A added the `readPageMap` try/catch so a malformed `.page-map.json` maps no route instead of throwing through the read-only collector.
- `scripts/lib/convert-fit.ts` (U2 `f0ad5da12`): one scan call, findings appended after `importFindings`, `importFindings` skips `scan.skipDataImports`.
- `scripts/lib/convert-shared.ts` (U2 `f0ad5da12`): `predictedWritePaths` and `STATIC_FAMILIES` deleted (their only users moved).
- `scripts/write-profile.ts` (U2 `f0ad5da12`): family loop, root `[slug]`, dropAbout, storefront rewrite loop and `adaptedRoutes` all driven by the scan; `put` throws `SSR_WRITE_REFUSED` over existing `src/pages/**` SSR files at staging.
- `scripts/build-seed.ts` (U3 `aa54901c3`): collection slugs + storefront slugs from the scan drive template iteration and `static-routes.json`.
- `scripts/fill-local.ts` (U3): `slugToId` (seed collections) replaces `STATIC_FAMILIES` in the page-map loop.
- `scripts/export.ts` (U3): `computeWrittenPaths` derives the family set from `seed/seed.json` collection slugs; absent seed keeps dirs but gates `[slug]` on `existingRouteIsSsr` — deviation from the brief's "all-dirs" fallback, correct because criterion 1 forbids listing a kept SSR route.
- `subroutines/convert.md` (U4 `d7d61cda7`): classification paragraph, six finding rows, `SSR_WRITE_REFUSED` sentence.
- Test-side repairs by A (`f28d3db54`): preload self-recursion fix; T1 record assertion → direct `scanRouteFamilies` verdict; blog test fixture gains `src/pages/blog/[slug].astro` (new classification requires a matching route); `--composition-maps` restored to stale write-profile calls in export.test.ts and fill-local.test.ts (pre-existing defect from convert-fit-check, same as the build-seed helper fixed at planning).

## Worker returns

- U1 `e49ba744` (cherry-picked as `8cd88e426`): module + typecheck + smoke (zero findings on fixture, kept_ssr/TEMPLATE_NO_ROUTE/kept-route/offer probes green, rewriteStaticRoute parity 36/36 byte-identical). Limitation noted: static family without template is recorded `kept_ssr` (no `kept_static` kind) — unreachable post-refusal, accepted.
- U4 `449109a` (as `d7d61cda7`): doc only, all codes present.
- U2 `cd04943f3` (as `f0ad5da12`): wiring green; returned two mismatches that were test-side (T1 record assertion, preload recursion) — repaired by A.
- U3 `4c07f1d94` (as `aa54901c3`): green with A/B proofs vs base; one brief deviation (SSR gate on absent-seed fallback, kept) and one mismatch that was test-side (needs U2's write-profile) — resolved on the lane.

## Proofs

| Command | Commit | Result |
|---|---|---|
| `akrogon run-check --name wp-route-families -- bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts -t 'route-families'` | f28d3db54 | `check wp-route-families: 0` — 9/9 pass (criteria 1–9 write-profile halves), `implementation/check-wp-route-families-1792144441535-3647171.log`, ~9s |
| `akrogon run-check --name bs-route-families -- bun test ./.claude/skills/dev-build-emdash/test/build-seed.test.ts -t 'route-families\|blog collection'` | f28d3db54 | `check bs-route-families: 0` — criterion-1 seed half + blog collection, `implementation/check-bs-route-families-1792144451121-3651331.log`, ~8s |
| `akrogon run-check --name export-test -- bun test ./.claude/skills/dev-build-emdash/test/export.test.ts` | f28d3db54 | `check export-test: 0` — receipt written_paths complete incl. new record behaviour, `implementation/check-export-test-1792144480774-3653049.log`, ~30s |
| `akrogon run-check --name wp-full -- bun test write-profile.test.ts` | f28d3db54 | `check wp-full: 0` — 42/42, `implementation/check-wp-full-1792144533433-3655877.log`, ~50s |
| `akrogon run-check --name bs-full -- bun test build-seed.test.ts` | f28d3db54 | `check bs-full: 0` — 16/16, `implementation/check-bs-full-1792144590931-3661371.log`, ~56s |
| `akrogon run-check --name fl-cf-full -- bun test fill-local.test.ts convert-fit.test.ts` | f28d3db54 | `check fl-cf-full: 0` — 5/5 incl. converted-fixture rerun zero findings, `implementation/check-fl-cf-full-1792144674562-3666171.log`, ~82s |
| `akrogon verify` | f28d3db54 | green — `verify cheap: 0`, `implementation/check-cheap-1792144713231-3685940.log`, minutes |

Criterion 1 base-side: demonstrated at planning on `251f9e4e9` — base write-profile prints `wrote: src/pages/shop/[slug].astro` and replaces the SSR route with the kit entry route (recorded in plan.md); leaf head keeps it byte-unchanged per `wp-route-families` T1.

## Criteria coverage

1. byte-unchanged SSR shop route, no collection/seed/route-rule/export entry — T1 + bs-route-families + export-test. Proven base-first.
2. templated SSR family refused with family/route/template plus sibling findings — T2.
3. static no-template family + template without route, separate fixtures — T3.
4. SSR root `[slug]` and offer-slug collisions refused at write-profile — T4, T5.
5. locations collection output equals the kit transform (exact string equality in T1) + happy-path unchanged — covered.
6. products/categories adapted, no collection — happy-path assertions + storefront kind.
7. kept static route adapts when rewritable + in `.page-map.json` sources; finding otherwise — T6, T7.
8. broken classification → `SSR_WRITE_REFUSED` naming the file, nothing written — T8 via committed preload.
9. convert.md documents classification + each finding fix — T9.

## Known limitations

- A kept SSR route can still import the replaced `BaseLayout`/chrome files: it stays byte-unchanged per criterion 1 but renders against the new layout contract. Documented in plan.md and convert.md; not a finding (locked scope is static-only).
- Static family with no template is recorded `kept_ssr` internally (unreachable once its finding refuses the conversion).
- `write-profile.ts` carries 4 pre-existing strict-typecheck errors (`astro-baseline.mjs` decl, node-html-parser types) identical on base.

## Unverified criteria

None.


## 2026-10-16 slot B check.repair handoff

Repaired head: `ee398f4634a0702b9a6e48fd0900190313c1fd10`; initial reviewed head: `f28d3db54195b47fd8b9086e1fd69a608fe63458`. Base remains `251f9e4e9411278f1e5c9fdd49d32fa866ed7277`. No branch refresh or rebase was performed.

- B-F1 / A Fix 1: offer rerun reproduction `76c07e985`, fix `583008c69`.
- A Fix 2: adapted-route rerun reproduction `9f5cf7698`, fix `3ddfc5f9c`. Preserves ownership across later reruns as well as the injected-import exemption.
- B-F2: dropped root/family component reproduction `a805293e2`, fix `ee398f463`. Reuses the existing replaced-file checker and composition scan.
- B-F3 is handed to A because it corrects an existing test expectation. Remove/correct the prose-token test and record manual documentation review for criterion 9. B changed no existing test expectations.

Red-before/green-after logs and commands are recorded in review-B.md's dated check.repair section. The final full runtime suites total 67 pass and akrogon verify is green on the repaired head. No operator action is open.


### Validation on repaired head ee398f4634a0702b9a6e48fd0900190313c1fd10

All changed-input proofs were rerun after the final product and test changes. The four commands below each ran configured dependency setup under the install lock before their test command. Existing planned proofs written by A pass on B's repaired head, independently of B's new reproduction tests.

| Command | Kept result |
| --- | --- |
| `bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts` | `check repair-b-wp-full: 0 implementation/check-repair-b-wp-full-1792145211828-3885717.log` — 45 pass, including all original route-family cases and three new regressions |
| `bun test ./.claude/skills/dev-build-emdash/test/build-seed.test.ts` | `check repair-b-bs-full: 0 implementation/check-repair-b-bs-full-1792145212828-3885718.log` — 16 pass |
| `bun test ./.claude/skills/dev-build-emdash/test/fill-local.test.ts ./.claude/skills/dev-build-emdash/test/convert-fit.test.ts` | `check repair-b-fl-cf-full: 0 implementation/check-repair-b-fl-cf-full-1792145239424-3885716.log` — 5 pass |
| `bun test ./.claude/skills/dev-build-emdash/test/export.test.ts` | `check repair-b-export-full: 0 implementation/check-repair-b-export-full-1792145183717-3885719.log` — 1 pass |
| `akrogon verify` | `verify cheap: 0 implementation/check-cheap-1792145208264-3890155.log`; `verify leaf ee398f4634a0702b9a6e48fd0900190313c1fd10: green` |

All cited test/check logs were read back with `akrogon log`. Total conversion tests: 67 pass. The full check set ran only through `akrogon verify`; no merge checks ran. `check repair-b-final-diff: 0 implementation/check-repair-b-final-diff-1792145179189-3890302.log` confirms separate commits/trailers, a clean worktree and no whitespace errors. `check repair-b-saved-state: 0 implementation/check-repair-b-saved-state-1792145255204-3902081.log` confirms the final committed head and clean worktree.

Remaining work is B-F3 only, assigned to A under the test-expectation exception. Product repairs and planned runtime proofs are complete.

## 2026-10-16 slot A check.fix (round 1)

Repaired head: `9a683dcc010270dba18cf4584492c503283609f2`. B's repaired head `ee398f463` was untouched; A's change is the single handed item.

- **B-F3**: deleted the prose-token doc test (`write-profile.test.ts`, commit `9a683dcc0`, `Test-Change` trailer cites the finding). Criterion 9 is now covered by agent inspection, recorded below.
- Suite after deletion: `check wp-full-after-f3: 0` — 44/44 (`implementation/check-wp-full-after-f3-1792145360209-3904776.log`). `akrogon verify` green on `9a683dcc0` (`check-cheap-1792145399823-3909779.log`).

### Criterion 9 agent inspection (replaces the deleted test)

`subroutines/convert.md` (head `9a683dcc0`) read in full. The classification paragraph describes exactly what `scanRouteFamilies` implements: SSR (`export const prerender = false` or unreadable frontmatter) ⇒ kept untouched; static `[slug]` family + matching `templates/<family>.json` ⇒ collection; `products`/`categories` ⇒ storefront; the classification feeds the fit check, route cache rules and export inventory. All seven codes named in the leaf (`SSR_FAMILY_TEMPLATED`, `STATIC_FAMILY_NO_TEMPLATE`, `TEMPLATE_NO_ROUTE`, `ROUTE_OVERWRITES_SSR`, `OFFER_URL_TAKEN`, `KEPT_ROUTE_IMPORT_DROPPED`, `SSR_WRITE_REFUSED`) have table rows whose trigger and fix match the strings emitted by `route-families.ts`/`write-profile.ts`. The `SSR_WRITE_REFUSED` backstop is described accurately (staging refuses writes over existing `src/pages/**` with `prerender = false` or unreadable). The doc was updated again by B-F2's repair? No — B-F2 reused the existing `REPLACED_FILE_EXTRA` code, which convert.md's fit table already documents under the pre-existing rows; no doc gap introduced. Judged complete and accurate.
