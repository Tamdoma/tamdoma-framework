# Implementation report: motion-probe-scroll

## Summary

Serial-solo run (plan D6). The probe's three positioning expressions now scroll with `behavior: "instant"`, so a page's `scroll-behavior: smooth` can no longer leave a mid-scroll snapshot to the effect judgment (#272). The bounded settles for the control's own effect are unchanged.

Base: `bfa6c4fbb` (AKROGON_BASE; see Refresh). Head: `80e6ca590`.

check.fix repair (2026-10-17, review-B F1 `Handed to A`): the prior `setScroll` assigned `scrollTop`, which animates under the page's `scroll-behavior:smooth` — B's diagnostic showed `scrollY:0` before the click, so the 800px starting position never existed. Repaired in `80e6ca590`: `settleScroll` issues `scrollTo({top:y})` (the page's own smooth scroll, which is part of the scenario) and `expect.poll`s until `scrollTop === y` before the control measurement; the nested case now also runs container offsets 0 and 800. This was a test-expectation repair under the `Handed to A` split, not a product change.

## Changed files

| File | Commit | Change |
|------|--------|--------|
| `test/motion-probe/motion-probe.spec.ts` | `eabfe088` (plan pass) + `178428cc` + `80e6ca590` | New `motion-probe smooth-scroll positioning` block: recorded-variant details case + labelled-synthetic root-smooth, nested-scroller, inert, js-off sync, async-reach cases and the expression-source guard; recorded bytes served via route fulfill, no copy; `80e6ca590` establishes/asserts the requested starting offsets (F1 repair) |
| `test/motion-probe/playwright.config.ts` | `eabfe088` | `trace: 'on'` for the spec (design requirement) |
| `kit/scripts/lib/motion-probe.mjs` | `2affe15e` | `behavior: "instant"` on the three `scrollIntoView` calls; `reachSnapExpr`, `clickSnapExpr`, `reachSnapExprSync`, `effectExpr` exported |

One defect found and repaired inside this pass: the recorded-page path broke under run.js's copied fixture root (`check motion-probe` ENOENT); fixed by realpathing the `kit` symlink run.js installs (`178428cc`).

## Refresh

- Implement pass: fetched `origin`, rebased onto `origin/main`. Prior base `916a0e59` → new base `96edc7a12`; prior head `b0312da10` → new head `eabfe088d` (rebase, content unchanged).
- check.fix pass: fetched `origin`, rebased onto `origin/main`. Prior base `96edc7a12` → new base `bfa6c4fbb`; prior head `178428cc0` → new head `d41d051fd` pre-repair, then `80e6ca590` with the repair commit. Reviewed base `96edc7a12`, reviewed head `178428cc0`; handed-off base `bfa6c4fbb`, handed-off head `80e6ca590`.

## Proof results

| Criterion | Command (via akrogon run-check / verify) | Commit | Result | Log |
|-----------|-------------------------------------------|--------|--------|-----|
| 1,2,3 + guards | `bunx playwright test --project=chromium --grep smooth` in `test/motion-probe` | `2affe15e`, rerun `178428cc`; final spec revision rerun `80e6ca590` | 7/7 pass | `check-motion-probe-smooth-1792270134037-166772.log` |
| 1 red-first evidence | same command, export-only tree (plan pass) | uncommitted export-only state | discriminating cases red: root-smooth `effect:false`, nested `effect:false`, js-off `visible:false`, source guard missing `behavior:"instant"` | `check-motion-probe-smooth-red-1792269747390-4088952.log` and siblings |
| 4 | `bun run test:motion-probe` (existing spec + real blepsis probe + Playwright↔record comparison on the 4 non-smooth fixtures) | `178428cc`; final spec revision rerun `80e6ca590` | pass — 11/11 spec tests, probe records match observations on 4 pages | `check-motion-probe-1792270197580-207153.log` |
| checks | `akrogon verify` (fresh checkout, every `checks` command incl. `test:motion-probe` in `framework:verify:core`) | `178428cc`; repair head `80e6ca590` | `verify leaf 80e6ca590b3c919e3bbb382a5927915d3a73c836: green` | `check-cheap-1792270244910-385741.log` et al. |

First `check motion-probe` run failed (exit 1) with the fixture-root ENOENT above; that was a defect in the new spec, repaired by `178428cc` — not the leaf-diff-free retry rule.

## Criterion mapping

1. Smooth root + nested scroller, offscreen working FAQ reports its effect at either starting position: covered by `[synthetic] root-smooth FAQ` (startY 0 and 800) and `[synthetic] nested smooth scroller FAQ`, plus the recorded real case on actual variant bytes. Was red pre-fix (`effect:false`), green post-fix.
2. Inert button still reports `control_no_effect`: `[synthetic] inert button` asserts `effect:false` (the `control_no_effect` channel) — guard verdict, unchanged by the fix.
3. Synchronous no-JS path positions instantly: `[synthetic] js-off sync path` under `javaScriptEnabled:false` asserts `reachSnapExprSync` returns `visible:true`; was red pre-fix (`visible:false` — snap read pre-scroll geometry).
4. Non-smooth pages give today's verdicts: `run.js` end-to-end comparison over the unmodified fixtures stays green.

## Known limitations

- The recorded variant's `<details>` lives in a sticky header, so its case cannot discriminate the smooth-scroll defect (pre-fix it also passes); the discriminating behavioral cases are the labelled-synthetic offscreen targets, as the design prescribes.
- `verify` ran the full `checks` set; `merge_checks` is reserved for merge per the brief.

## Docs

None affected (plan: no doc describes probe scroll behavior).
