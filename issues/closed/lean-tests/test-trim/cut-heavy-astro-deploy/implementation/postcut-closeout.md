# Postcut closeout — cut-heavy-astro-deploy

Recorded at head `f59f9ecc02` after the F7 consent-boundary repair. Every
number is recorded evidence; no deleted heavy test was rerun.

## 1. Postcut heavy-call scan (the empty-set proof)

Patterns scanned across `.claude/skills/dev-build-astro/test/` and
`.claude/skills/dev-cf-workers-deploy/test/` (fixture trees excluded from
execution analysis): astro build/dev/preview, wrangler, workerd, miniflare,
playwright/chromium/CDP/browser-owner, dev/preview server creation.

Raw matches: 28 after comment filtering. Every match is one of:

- a **test double**: the wrangler-replay spawn dispatcher
  (`wrangler-replay.ts` answers recorded argv, never spawns wrangler),
  `emdash-profile.test.ts` importing the same replay, the fake `astro` bin
  in deploy-core fixtures (`#!/usr/bin/env bun` + Bun.build stub),
  `fixture.test.ts`'s fake bunx stand-in for the local-dev start;
- a **static string**: `"tsc && astro build"` inside a fixture project's
  package.json (input to buildCommandParts probing, never executed),
  `vite` imports inside fixture astro configs (fixture source text),
  version pins (`wrangler-emdash-version.txt` reads);
- a **name collision**: `emit-site-chrome` / `site-chrome.json` (site
  chrome = header/footer chrome, no browser), `@tailwindcss/vite` pins;
- `test/live/` probe scripts (operator-invoked, not wired into lanes).

Real heavy executions remaining in the owned test areas: **zero**. The one
nomination miss the review caught (`scripts/motion-runtime-fixtures.js`,
outside the test directories) is deleted in the F1 repair and recorded as
nomination entry 92 in heavy-cases.json.

Final executable proof inventory for the owned areas: bun test files under
`test/` wired through `test:emdash-kit`, `test:cf-workers-deploy`,
`test:consent-ad-signals`, `test:version-migration` (and the kept spine
files), plus the node self-test runners `test:script-execution-gate` and
the motion-coverage self-tests. No dispatcher, daemon or proof-runner was
added by this leaf: the consent proof drives the production
`lib/consent-verification.js` boundary through the existing bun runner.

## 2. Deletion totals

- Owned paths deleted: **366** (base `efd22dd76c`..`f59f9ecc02`)
- Non-fixture test files deleted whole: **26** (incl. thin-build.test.ts,
  the three local-dev boots, the browser e2e specs, emdash-build-site,
  media-range, upload-review-rejection)
- Deleted test cases: **~134** `test()` invocations
- Lane scripts emptied to `true` (script retained so missingNames holds):
  `test:e2e:emdash-kit`, `test:lighthouse-floor`, `test:sb-hero-first-paint`,
  and others per the step-1 report
- Additional in-file heavy case removals: the deploy-core captureSite
  browser block (~924 lines), the consent browser suite, the
  committed-site-env-migration boot case

## 3. Time totals

Nomination-recorded runner seconds for lanes carrying owned heavy files:
**1026.7 s** across 38 measured runners (land-log first-leg evidence). The
attribution caveat from the nomination stands: lane time is recorded per
lane, so lanes shared with other areas are not wholly owned here.

Measured on head (`f59f9ecc02`), same machine:

| lane | nomination (before) | head (after) |
|---|---|---|
| test:emdash-kit | 232.8 s | ~8.5 s |
| test:cf-workers-deploy | 54.5 s | ~14.6 s (first-run compile included) |
| test:consent-ad-signals | part of browser lane, ~43 s | ~0.03 s |
| test:e2e:emdash-kit | 49.5 s | gone (`true`) |
| test:lighthouse-floor | 42.7 s | gone (`true`) |
| test:sb-hero-first-paint | 179.6 s | gone (`true`) |
| motion-coverage self-test | browser stage | ~120 ms per self-test |

## 4. Replacement proofs (all green on head, red under plant)

- consent boundary: `check-plant-ads-on-consent-red2` (exit 1, every
  ordered-case test red with `adsOnConsent` forced false in
  lib/consent-verification.js); 16/16 pass in ~25 ms on head
- worker-response immutable headers, media-range foreign-etag,
  upload-review 304 strip, buildEmdashProject classification, build env
  inheritance and override plants: recorded in implementation/check-plant-*.log
- gate no-drift: `test:script-execution-gate` self-test 19/19 pass after
  the consent-walk extraction, exact ops order and failure tokens preserved

## 5. Known limits (unchanged from implementation/report.md)

- Deleted captureSite browser behaviors have no fast replacement (per the
  door order, untranslatable cases are dropped)
- `test:version-migration` runs 0 bun tests (pre-existing node-probe shape)
- `emdash-profile` and `wrangler-replay` untouched: already replay-driven
