# Brief W1U8 — repair F1+F4: preserve the approved tree on rerun, carry noindex to retained storefront pages

## 1. Goal

Repair review-B findings F1 and F4. F1: re-running write-profile after a conversion and a production build must not stage the emdash output over the approved static tree. F4: a noindex retained storefront page must keep its noindex decision through conversion — robots parity in the crawl and exclusion from the sitemap. The reproduction tests are already committed and red; your code turns them green. Plan decisions D3/D9 as refined by the check.fix note in the leaf plan.md.

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-build-emdash/test/write-profile.test.ts` — test "a write-profile rerun with the emdash build in dist preserves the approved static tree" passes. Currently red: the rerun stages `dist` (emdash output) over `dist-static` and `dist-static/about.html` disappears.
2. `.claude/skills/dev-build-emdash/test/static-parity.test.ts` — test "a noindex retained storefront page keeps robots parity and leaves the sitemap" passes. Currently red: crawl exits 1 with `COMPARE_MISMATCH: route "/products/widget-a" aspect "robots": robots null != "noindex, follow"`.
3. All other tests in both files unchanged in outcome.
4. You write and edit no test file. A test red after your correct code is a mismatch returned to A.

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` — the staging block near the end (the `dist` → `dist-static` rename) and the `rewriteStaticRoute` call sites.
- `.claude/skills/dev-build-emdash/scripts/lib/route-families.ts` — `rewriteStaticRoute`, the seo block it emits (`robots: null` today).
- `.claude/skills/dev-build-emdash/scripts/build-seed.ts` — `noindexRoutes` (currently private), the `staticRoutes` computation, the `static-routes.json` write.
- `.claude/skills/dev-build-emdash/scripts/lib/convert-shared.ts` — shared helpers home.
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-sitemap-route.ts` — the runtime sitemap route reading `static-routes.json`.
- `.claude/skills/dev-build-astro/test/emdash-kit/site/src/pages/sitemap.xml.ts` — the mirror copy of the sitemap route in the emdash-kit test fixture.
- `.claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/static-build.json` — example of a mirror fixture file.
- The repro tests: `.claude/skills/dev-build-emdash/test/write-profile.test.ts` (test at "preserves the approved static tree"), `.claude/skills/dev-build-emdash/test/static-parity.test.ts` (test at "noindex retained storefront") — read only, never edit.
- `ponytail.md` in the implement-issue skill folder.
- Leaf plan.md `## Implementation notes — check.fix round 1` F1/F4 bullets. Path: `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-static-parity/static-head-and-urls/static-head-and-urls/plan.md`.

## 4. Change list and needed interfaces

Paths you own:

- `.claude/skills/dev-build-emdash/scripts/write-profile.ts`
- `.claude/skills/dev-build-emdash/scripts/lib/route-families.ts`
- `.claude/skills/dev-build-emdash/scripts/lib/convert-shared.ts`
- `.claude/skills/dev-build-emdash/scripts/build-seed.ts`
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-sitemap-route.ts`
- `.claude/skills/dev-build-astro/test/emdash-kit/site/src/pages/sitemap.xml.ts` (mirror)
- Any other fixture mirror of the sitemap route you find (check `.claude/skills/dev-build-emdash/test/fixtures/` and `test/emdash-kit/` trees for copies of the same file)

Chunks that must land first: none. Creation commit: 0d3fe3910a7896c104981a2b4712bc9688e00ad7

Required changes:

**F1 — write-profile.ts staging.** The block that renames `dist` → `dist-static` runs only when `dist` is the static build output. The test: `dist/.build-origin.json` exists AND `dist/server/` does not exist. The static build emits `.build-origin.json` at its root and never a `server/` directory; the emdash production build leaves `dist/server/` (SSR output). A `dist` failing either check is left untouched — no rm, no rename — and contributes nothing to the `removed` listing either (the listing currently enumerates dist files as removed because they move to dist-static; when nothing moves, nothing was removed). Verify the both-trees test ("write-profile reads the build profile from dist-static when both trees exist") still passes: in that test `dist` is a copy of the static tree including `.build-origin.json` and no `server/`, so it still stages — this is existing intended behavior your change must preserve.

**F4 — noindex carried to retained static routes.**
1. Move `noindexRoutes` from `build-seed.ts` into `convert-shared.ts` as an exported helper (same implementation: walks the static dist, substring `noindex` case-insensitive in robots meta content, slashless route keys). build-seed imports it instead of defining it.
2. `rewriteStaticRoute` in `route-families.ts` gains a parameter carrying whether this route is noindexed; the emitted seo block writes `robots: "noindex"` instead of `robots: null` for those routes. Canonical stays unchanged (the static page's canonical is the parity truth for retained pages — this differs from entries, which drop canonical under noindex). Mind the parameter ordering: `titleForm` was added before you; add the new input in a way that keeps call sites readable (an options object is acceptable if the signature is getting long — judge by ponytail).
3. `write-profile.ts` passes per-route noindex into both `rewriteStaticRoute` call sites (the kept-routes loop and the storefront rest-file loop). It computes the set with the shared `noindexRoutes` helper over the same static dist dir it already resolves. The route key for a rewritten file: derive it the way build-seed's callers do — the page-map/static route the file serves. Look at how the existing code maps file paths to routes (`rewriteStaticRoute` receives the file path; the noindex set is keyed by slashless route like `/products/widget-a`). If the mapping is genuinely ambiguous for some file shapes, prefer the `.page-map.json` route mapping and return a mismatch with evidence rather than guessing.
4. `build-seed.ts` writes `static-routes.json` as `{routes: [...], noindex: [...]}` where noindex is the intersection of the static routes with the shared helper's set, sorted. The `routes` array stays exactly as today.
5. `pattern-emdash-sitemap-route.ts` filters the noindex rows out of the array passed to `buildSitemapUrls` (read `staticRoutesJson.noindex ?? []`). Mirror the identical edit into `.claude/skills/dev-build-astro/test/emdash-kit/site/src/pages/sitemap.xml.ts` and any other copy of the same route you find. `verify-sitemap.js` input validation reads only `routes` — do not touch it (another unit owns that file; the extension is additive).

Do NOT change: `verify-sitemap.js`, `crawl-compare.ts` (another unit owns both), the compare pass, `static-build.json` handling, `kitSeoMeta` or entries' noindex rendering (already correct), the seo fold logic in offer-content.ts.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file — planned tests are locked; a red or wrong test is a mismatch returned to A with evidence. Exception: a revised brief from A authorizing the change.
- Do NOT drop the canonical for noindex retained pages — parity with the static page is the crawl's job and the static page carries its canonical. Exception: evidence that the static kit strips canonical on noindex static pages; then return a mismatch with that evidence.
- Do NOT change entries' noindex handling (build-seed seo fold, kitSeoMeta) — already correct and out of scope. Exception: none.
- Do NOT touch `verify-sitemap.js` or `crawl-compare.ts` — unit U8's sibling owns them in this wave; editing both sides of a contract in one wave invites conflict. Exception: none.
- Standing: never run any `git stash` subcommand — every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behavior on the base use a second worktree of the base instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once. Exception: none.
- Standing: run commands unattended — no command that waits on a human; no poll or sleep loops; run a slow command once in the foreground with the tool timeout set above its expected run time; re-express a harness denial inside the same grant and identity (a simpler single command, the configured runner, your own read or edit tool), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch to A with the denial text verbatim; name no env file path on a command line; a value you need that is not declared is a mismatch, not a formulation to work around. No human answers your commands and you read only this brief, so the rule reaches you only here; there is no exception.
- Never stop a process by command-line pattern (`pkill -f`, `killall`, `pgrep ... | xargs kill`): the pattern matches A's, sibling workers' and other leaves' runs. Stop a run with `akrogon stop-run <run-id>` and return a run you cannot stop that way as stuck in your report.
- The mirror fixture copies of the sitemap route are test files under the path rule: your commit's `Test-Change:` trailers must name each one you touch with the reason (mirror of the product change).

Reasons restated: tests are locked because A owns the proof surface; canonical stays because parity is the point of the crawl; the sibling-file ban prevents half-contract states; the stash ban protects sibling work; the unattended rule exists because no human is present.

## 6. Ordered steps

Advisory size: 5-7 files, under 28 turns.

1. Read the leaf plan notes (check.fix round 1, F1/F4 bullets) and both repro tests.
2. write-profile.ts staging gate. Run the F1 repro test by pattern; expect green. Run the whole write-profile lane; everything passes.
3. Move `noindexRoutes` to convert-shared; rewire build-seed.
4. route-families + write-profile: per-route noindex into the seo block.
5. build-seed `noindex` rows; sitemap route + mirrors filter.
6. Run the F4 repro test by pattern: expect green (this one is minutes-sized — production build inside; use a 900s tool timeout).
7. Run the full targeted commands in section 7. Commit exactly one commit with `Test-Change:` trailers for each mirror file touched.

## 7. Commands

Run through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>:` lines:

```
akrogon run-check --name u8-write-profile-lane -- bash -c 'cd <worktree> && timeout 600 bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts'
akrogon run-check --name u8-f4-repro -- bash -c 'cd <worktree> && timeout 900 bun test ./.claude/skills/dev-build-emdash/test/static-parity.test.ts --test-name-pattern "noindex retained storefront"'
akrogon run-check --name u8-build-seed-lane -- bash -c 'cd <worktree> && timeout 300 bun test ./.claude/skills/dev-build-emdash/test/build-seed.test.ts'
akrogon run-check --name u8-sitemap-builder-lane -- bash -c 'cd <worktree> && timeout 300 bun test ./.claude/skills/dev-build-astro/test/emdash-kit/sitemap-builder.test.ts'
akrogon run-check --name u8-emdash-kit-lane -- bash -c 'cd <worktree> && timeout 600 bun test ./.claude/skills/dev-build-astro/test/emdash-kit/ --isolate'
```

Skip a lane only if it does not exist; say so in the report. Do NOT run `static-parity.test.ts` whole — A runs it as the criterion proof after the wave.

## 8. Done-when, evidence and report

Every command green, the two reproduction tests passing, all pre-existing tests unchanged. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
