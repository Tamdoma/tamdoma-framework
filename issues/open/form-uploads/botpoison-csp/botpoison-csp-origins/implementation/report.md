# Implementation report: botpoison-csp-origins

## Base / head

- Prior base: `28d1f011c` — refresh rebased onto `efb654cb7` (clean
  replay, all 6 leaf commits replayed).
- Committed head: `b6c7bfa29`.

## Changed files and reasons

Worker U1 (commit `58fef5a8d`, cherry-picked from `-u1` lane `7ef2d8a1`):
- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` —
  `BOTPOISON_ORIGIN` split into `BOTPOISON_SDK_ORIGIN` (unpkg,
  script-src) and `export const BOTPOISON_API_ORIGIN`
  (api.botpoison.com, connect-src); every form entry also pushes
  `form-action 'self'`; INTAKE-F7 comment removed (D1+D2).

Worker U3 (commit `a7d4dc219`, cherry-picked from `-u2` lane `90bbd15e`):
- `.claude/skills/_shared/libraries/formspark/source-fields.html` —
  `fillSourceFields` rewrites `_redirect`/`_error` origins to
  `location.origin`, preserving path/query/hash, skipping
  absent/unparseable (D5).
- `dev-build-astro/test/mpa-navigation/src/layouts/BaseLayout.astro`,
  `fixtures/formspark/static-botpoison.html` — verbatim mirrors (D12).
- `formspark/INDEX.md` (control-fields/source-fields/botpoison),
  `subroutines/forms/formspark.md` Step 3,
  `form-integration.md` SOURCE_FIELDS_MISSING,
  `dev-build-astro/libraries/csp-security-guide.md`,
  `.claude/skills/AREA.md` — doc updates (D13).

Worker U2 (commit `4b99acaa0`, cherry-picked from `-u3` lane `9f406e24`):
- `.claude/skills/_shared/libraries/csp/effective-policy.ts` —
  `collectHtmlRequests` pushes a `fetch` to `BOTPOISON_API_ORIGIN` when
  `data-botpoison-public-key` is present and `form` requests for
  `_redirect`/`_error` input values (D3).

A's own commits:
- `eaa27e636` — updated stale CSP-shape expectations in
  `csp-compiler.test.ts`, `csp-spine.test.ts`,
  `csp-build-materialization.test.ts` to the new emitted policy
  (Test-Change trailers).
- `4deb9e938` — corrected the criterion-2a plan-time test whose
  assertion named `connect-src` while its policy omitted it (CSP3
  fallback names `default-src`); policy now mirrors the real broken
  shape `connect-src 'self' https://unpkg.com` (Test-Change trailer,
  cites real CLI output per the A-correction rule; worker returned it
  as a mismatch).
- `b6c7bfa29` — mirrored the canonical rewrite into the plan-time page
  `static-botpoison-origins.html` (a verbatim copy that U3's mirror
  list missed); criterion-3 tests went green (Test-Change trailer).
- `024177036` (plan pass) — red criterion tests + new fixture page +
  `playwright.config.ts` ESM-dirname repair (D11), with Test-Change
  trailers.

## Criterion proofs (rerun on rebased head `b6c7bfa29`)

1. `akrogon run-check --name csp-compiler -- bun test --timeout=30000
   ./.claude/hooks/tests/csp-compiler.test.ts` — 18 pass / 0 fail.
   Boundary: the real write-policy CLI emits `script-src …
   https://unpkg.com`, `connect-src https://api.botpoison.com`,
   `form-action 'self' https://submit-form.com` (criterion 1). Was red at
   plan time on `connect-src`/`form-action`; green now.
2. `akrogon run-check --name csp-effective -- bun test --timeout=30000
   ./.claude/hooks/tests/csp-effective-policy.test.ts` — 40 pass /
   0 fail. The two collector cases (botpoison-keyed fetch → connect-src
   finding; foreign `_redirect`/`_error` → form-action findings; both
   pass with grants) green; the whole file including --served and
   csp-spine-relevant paths unaffected (criterion 2). Both were red on
   the base revision.
3. `akrogon run-check --name formspark-playwright -- bunx playwright test
   --config .claude/skills/_shared/subroutines/validation/fixtures/formspark/playwright.config.ts
   --project=chromium` — 5 pass / 0 fail in ~1.3s suite time (wall ≈ 20 s
   including Chromium boot; `implementation/check-formspark-playwright-1792098457578-3587101.log`).
   The two new tests land on
   `http://127.0.0.1:<port>/thank-you/?form=fixture-contact` through a
   real 302 under the generated-policy header, `_redirect`/`_error` hold
   the served origin before submit, zero CSP-violation console messages
   and zero `/csp-report` posts (criterion 3). Were red on base: no
   rewrite step, refused foreign-origin redirect.

## Checks

- `akrogon verify` on `b6c7bfa29` — `verify cheap: 0` (exit 0), all
  `checks` commands green on the fresh detached checkout
  (`implementation/check-cheap-1792098496418-3620679.log`). Includes
  `test:sb-offer-forms` (doc-contract greps) — green.
- Worker-side evidence (rerun locally after cherry-pick as well):
  `skills:typecheck` exit 0, `skills:scan`/`sections:scan` COMPLIANT,
  `offer-forms` fixtures all PASS, `csp-spine` 20/20, `csp-compiler`
  18/18, `csp-effective-policy` 40/40.

## Known limitations

- The Botpoison SDK stub issues no real `api.botpoison.com` request;
  live-path evidence stays the charting probes P4/P5 (readiness.yaml).
- `fixture-site.invalid` is a synthetic production stand-in; no live
  deploy, account or credential used.
- `report-uri` exists only in the fixture's literal policy for
  violation counting; the real generated policy has none.
- `unchanged-output` deploy-diff fixtures intentionally unchanged — that
  gate does not run the effective-policy checker (plan D12).

## Unverified criteria

- None. All three done-criteria proven by the commands above on the
  committed head.

## check.fix repair — A-F1 (2026-10-15)

- Reviewed head before repair: `b6c7bfa29`; prior base `efb654cb7`.
  Pass refreshed onto `53a93507b` (replays all leaf commits;
  `b6c7bfa29` → `52525a8e1`). Repair head: `449ffcc45`.
- Finding: `mpa-navigation/e2e/form-archetype.spec.ts` pinned literal
  `http://localhost/...` `_redirect`/`_error` values; the shipped
  rewrite replaces their origin with the served origin
  (`http://127.0.0.1:<port>` at the fixture's static server). B handed
  it to A as an expectation correction.
- Repair commit `449ffcc45`: `REDIRECT_VALUE`/`ERROR_VALUE` literals
  removed; the wiring test derives the expected values from
  `new URL(page.url()).origin`, keeping the emitted localhost fixture
  values and asserting the rewritten, same-origin paths
  (Test-Change trailer).
- Repair proof: `akrogon run-check --name mpa-navigation -- node
  .claude/skills/dev-build-astro/test/mpa-navigation/run.js` — exit 0,
  all gates pass, Playwright 10/10 including the corrected wiring test
  (`implementation/check-mpa-navigation-1792098739323-800149.log`,
  ~1.5 min wall).
- Post-repair criterion proofs on `449ffcc45` (unchanged inputs,
  spec-only repair; rerun anyway):
  - `check csp-compiler: 0` 18/18
    (`check-csp-compiler-1792098755474-941546.log`).
  - `check csp-effective: 0` 40/40
    (`check-csp-effective-1792098756377-942466.log`).
  - `check formspark-playwright: 0` 5/5
    (`check-formspark-playwright-1792098756689-941550.log`).
- `akrogon verify` on `449ffcc45` — `verify cheap: 0`
  (`check-cheap-1792098789070-952746.log`).
