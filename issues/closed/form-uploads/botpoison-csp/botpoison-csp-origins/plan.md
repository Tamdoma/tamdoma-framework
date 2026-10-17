# Plan: botpoison-csp-origins

Debate off (`debate: no` in state.yaml): this plan is direct synthesis from
brief.md, design.md, and the live worktree. No positions or rebuttals exist.

## Acceptance criteria (from brief, verbatim scope)

1. For a forms.yaml with a Formspark entry using `spam_protection: botpoison`,
   the generated `_headers` policy has `https://unpkg.com` in script-src,
   `https://api.botpoison.com` and not `https://unpkg.com` in connect-src, and
   `'self'` beside the Formspark origin in form-action.
2. The static checker fails a built page whose form has
   `data-botpoison-public-key` when connect-src lacks
   `https://api.botpoison.com`, and fails a page whose `_redirect` or `_error`
   target is not covered by form-action. Both pass once the grants are
   present. Each check is shown failing on the code before the change.
3. In headless Chromium, a form emitted per `forms/formspark` and served from
   a non-production origin, with its Formspark POST answered by a real 302 to
   the rewritten `_redirect` (never a 200 stub), ends on `<that origin>` plus
   the emitted `_redirect` path (`/thank-you/?form=<form_key>` default), with
   zero CSP violations, and its `_redirect` and `_error` fields hold that
   origin before submit.

## Decisions

- D1 — `write-policy.ts` splits `BOTPOISON_ORIGIN` into
  `BOTPOISON_SDK_ORIGIN = 'https://unpkg.com'` (script-src only) and a new
  exported `BOTPOISON_API_ORIGIN = 'https://api.botpoison.com'` (connect-src
  only). The exported constant lives in `write-policy.ts` per the standing
  design line and is imported by `effective-policy.ts` so writer and checker
  share one rule. The "INTAKE F7" comment goes.
- D2 — every forms.yaml entry contributes `form-action 'self'` beside
  `urlOrigin(action)`, unconditionally (not only Botpoison forms). The
  contribution tuple is `{ producer, origin: 'forms.yaml',
  directive: 'form-action', source: 'self', request_kind: 'form',
  applicability: 'production' }`; `compileCsp`'s `renderSource` quotes `self`
  to `'self'` automatically.
- D3 — `effective-policy.ts` `collectHtmlRequests`: inside the existing
  `form` loop, after pushing `action`, when `data-botpoison-public-key` is
  present push `{ kind: 'fetch', raw: BOTPOISON_API_ORIGIN }` (imported from
  `../scripts/write-policy`), and push `{ kind: 'form', raw }` for the `value`
  of each `input[name="_redirect"]` and `input[name="_error"]` inside that
  form, resolved through the existing `documentBase` machinery so absolute
  and relative values both work. Missing inputs push nothing.
- D4 — the document origin the checker uses for `'self'` is the origin of the
  caller's `--base-url` (built and served modes already compute
  `pageOrigin` that way). No change needed; same-origin `_redirect`/`_error`
  targets are then covered by `form-action 'self'`, cross-origin targets are
  not.
- D5 — `source-fields.html` `fillSourceFields` gains an origin-rewrite step
  inside its existing `form[data-source-fields]` loop: for each present
  `input[name="_redirect"]` and `input[name="_error"]`, parse `input.value`
  as a URL and, when it parses, replace its origin with `location.origin`
  preserving pathname + search + hash, written back to `input.value`.
  Guarded per input (`?.` on querySelector) so forms without the fields
  still run, matching the emitted-value contract that `_redirect`/`_error`
  stay absolute `<site_url>` URLs at emit time.
- D6 — the fixture serves the generated policy via `page.route`, not by
  modifying `serve.mjs`: the spec intercepts the new page's document
  request, calls `route.fetch()`, and fulfills with the original body plus a
  `content-security-policy` header carrying a literal copy of the policy
  shape. Rationale: the fixture is deliberately self-contained (its own
  comment forbids a `_shared` import) and `route.fulfill` headers are real
  response headers Chromium enforces. The literal policy is
  `default-src 'self'; script-src 'self' 'unsafe-inline' https://unpkg.com;
  style-src 'self' 'unsafe-inline'; connect-src 'self'
  https://api.botpoison.com; form-action 'self' https://submit-form.com;
  frame-ancestors 'none'; object-src 'none'; base-uri 'self'`. `serve.mjs`
  stays untouched.
- D7 — new fixture page `static-botpoison-origins.html`: a verbatim
  `forms/formspark` Step 3 emission shape — unpkg SDK script tag, form
  `action="https://submit-form.com/<id>"`, `method="post"`,
  `data-botpoison-public-key`, `data-source-fields`, hidden `_redirect` =
  `https://fixture-site.invalid/thank-you/?form=fixture-contact`, hidden
  `_error` = `https://fixture-site.invalid/form-error/`, `_append=false`,
  the seven source fields, and the verbatim `fillSourceFields` script copied
  from `source-fields.html` (same convention `static-botpoison.html` already
  uses). The foreign `fixture-site.invalid` origin is the load-bearing
  detail: the rewrite is provable only if the emitted origin differs from
  the served origin.
- D8 — the submit route answers the POST to `**/submit-form.com/**` with a
  real `302` whose `location` is the posted `_redirect` value verbatim
  (satisfying `_append=false` semantics). The browser navigates to
  `<served origin>/thank-you/?form=fixture-contact`; `/thank-you*` and
  `/form-error*` are stub-routed to a 200 so `waitForLoadState` completes.
- D9 — "zero CSP violations" is observed by two channels: a `page.on`
  listener collecting console messages containing
  `Content Security Policy`/`Refused to` (survives navigation), and a
  `; report-uri /csp-report` suffix appended to the fixture policy with a
  `page.route` counting delivered reports. Assert `page.url()` lands on
  `<origin>/thank-you/?form=fixture-contact`, zero violation console
  messages, zero reports. This is the same CSP3 redirect-chain behavior
  proven live in readiness proof P4; the fixture is the regression-proof,
  not the live evidence.
- D10 — the checks command that runs the suite is
  `bunx playwright test --config .claude/skills/_shared/subroutines/validation/fixtures/formspark/playwright.config.ts --project=chromium`
  run from the repo root (root devDependency `@playwright/test@1.63.0`
  supplies the binary and browser resolution; mise chromium-1243 is
  installed). No package.json script is added. The `.claude/skills/AREA.md`
  line "run ad-hoc via `npx playwright test`" is updated to this command.
- D11 — prerequisite repair (not in brief scope but a hard blocker): the
  fixture suite cannot launch at all today.
  `playwright.config.ts` uses `__dirname` while the fixture
  `package.json` declares `"type": "module"`, so `playwright test` dies
  before listing a single test (`ReferenceError: __dirname is not defined`
  — verified). Fix: replace `__dirname` with
  `path.dirname(fileURLToPath(import.meta.url))` (one line, plus the
  `fileURLToPath` import and the stale "no type:module" comment line),
  matching how `mpa-navigation/playwright.config.ts` resolves its helper.
  Verified working: `bunx playwright test --list` lists all 3 tests.
- D12 — affected fixture verdicts:
  - `dev-cf-workers-deploy/test/fixtures/unchanged-output/09-undeclared-form-entry`
    (and the other `_redirect` hits): unchanged — that fixture family feeds
    the unchanged-output byte/sitemap gate, which does not run the
    effective-policy checker; its form has no `data-source-fields` script.
  - `csp-spine/site/src/pages/contact.astro`: unchanged — its form carries
    `data-botpoison-public-key` and no `_redirect`/`_error`; the new
    connect-src grant in the rebuilt `_headers` covers it, keeping stage 7
    green.
  - `mpa-navigation/src/components/FormsparkForm.astro`: unchanged —
    `http://localhost` values match the fixture's configured site; the
    spec's 302 stub rewrites the origin itself.
  - `mpa-navigation/src/layouts/BaseLayout.astro` and
    `fixtures/formspark/static-botpoison.html`: both copy the canonical
    `fillSourceFields` verbatim — updated in U3 to mirror the new script
    (no behavioral change for forms lacking the fields).
- D13 — doc updates (one line each, all required):
  - `formspark/INDEX.md` rule `control-fields`: load-time rewrite behavior.
  - `formspark/INDEX.md` rule `source-fields`: script also rewrites
    `_redirect`/`_error` origins to `location.origin`.
  - `formspark/INDEX.md` rule `botpoison`: the SDK fetches
    `https://api.botpoison.com` (connect-src grant rationale).
  - `_shared/subroutines/forms/formspark.md` Step 3: fill script now does
    the origin rewrite; emitted values stay `<site_url>` absolute.
  - `_shared/subroutines/validation/form-integration.md` `SOURCE_FIELDS_MISSING`
    paragraph: the fill script's new behavior is part of the surface.
  - `dev-build-astro/libraries/csp-security-guide.md` contribution-model
    bullet: forms.yaml now contributes `form-action 'self'` plus the
    botpoison API connect-src origin (was: "unpkg.com script/connect
    origins").
  - `.claude/skills/AREA.md` formspark-fixture line: name the real
    invocation (D10).
- D14 — existing tests whose pinned expectations go stale (implementation
  updates, one line each): `csp-compiler.test.ts` ("formspark + botpoison…
  unpkg grants" connect-src/form-action assertions and its comment),
  `csp-build-materialization.test.ts` `CSP_VALUE` literal,
  `csp-spine.test.ts` stage-2/3 `https://unpkg.com`-in-connect-src
  assertions. No other fixture changes needed (D12).

## Read-first paths

- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` —
  `formsContributions` (BOTPOISON_ORIGIN line ~48, form-action push ~128).
- `.claude/skills/_shared/libraries/csp/effective-policy.ts` —
  `collectHtmlRequests` form loop (~line 340) and `checkPoliciesForRequests`.
- `.claude/skills/_shared/libraries/csp/compile.ts` + `directive-model.ts` —
  `renderSource` quoting, `CSP_DIRECTIVES` order for the fixture literal.
- `.claude/skills/_shared/libraries/formspark/source-fields.html` and
  `INDEX.md` — canonical markup and rule text.
- `.claude/skills/_shared/subroutines/forms/formspark.md` Step 3 — emission
  contract incl. `encodeURIComponent(form_key)`.
- `.claude/skills/_shared/subroutines/validation/fixtures/formspark/` —
  `serve.mjs`, `fixture-server.mjs`, `botpoison-stub.mjs`,
  `playwright.config.ts`, `static-botpoison.html`, `formspark.spec.ts`.
- `.claude/hooks/tests/csp-compiler.test.ts` and `csp-effective-policy.test.ts`
  — the test homes for criteria 1–2.
- `learnings/LESSONS.md` — no directly applicable lesson; the playwright-shim
  lesson does not apply (root `@playwright/test` resolves from the worktree
  `node_modules`, verified).

## Needed interfaces

- `write-policy.ts`: `export const BOTPOISON_API_ORIGIN =
  'https://api.botpoison.com'`. Module already exports named symbols;
  `import.meta.main` guard keeps CLI side effects out of the import.
- `effective-policy.ts`: `import { BOTPOISON_API_ORIGIN } from
  './scripts/write-policy'`; the collector gains the two pushes in D3.
- Playwright spec: `setupRoutes`-style helpers stay private to the spec; the
  new describe block adds its own `page.route` for the CSP header and
  `/csp-report`.

## Units and waves

- U1 (writer): `write-policy.ts` — D1+D2 constants, contributions, comment
  removal. Owning: `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts`.
  Prerequisite: none. Also updates the stale expectations in
  `csp-compiler.test.ts` and `csp-build-materialization.test.ts`
  (`csp-spine.test.ts` CSP assertions too). Owns those test-file lines.
- U2 (checker): `effective-policy.ts` — D3+D4 collection change plus
  `check-effective-policy.ts` untouched (no changes needed). Owning:
  `.claude/skills/_shared/libraries/csp/effective-policy.ts`.
  Prerequisite: U1 (imports `BOTPOISON_API_ORIGIN`).
- U3 (fill script + docs): `source-fields.html` rewrite step (D5) + the two
  verbatim copies (`BaseLayout.astro`, `static-botpoison.html`) + all docs
  in D13. Owning: those exact files.
- U4 (fixture page + spec + config repair): `static-botpoison-origins.html`
  new file, the new `describe` in `formspark.spec.ts`,
  `playwright.config.ts` D11 repair. Owning: those three fixture files.
  Prerequisite: none for writing the files; its tests only go green after U3
  (rewrite step) and U1/U2 (policy shape) — but the test files are written
  red-first at plan time, so U4's own file work is independent.

Waves (disjoint owned paths, no shared live resource, ≤3 per wave):
- Wave 1: U1, U3, U4 — U1 owns `write-policy.ts` + its test files, U3 owns
  the snippet + copies + docs, U4 owns fixture dir files. The plan-time red
  tests already exist on the branch, so each unit's green signal is local.
- Wave 2: U2 — imports U1's exported constant.
- Note: U4's Playwright proof needs U2+U3 landed before it passes; it is
  listed in wave 1 for file ownership but its green run is the last gate.
  If the implementer prefers strict wave completion, move U4 to wave 2 —
  either ordering lands the same files; the unit list above is authoritative
  for ownership.

## Verification — criterion → observation

Criterion 1 (generated `_headers` shape):
- Observation: `write-policy.ts` CLI output `csp-policy.json`/`_headers`
  line. Boundary: the real CLI on a forms.yaml with
  `spam_protection: botpoison`. Before: connect-src contains
  `https://unpkg.com` and no `api.botpoison.com`; form-action contains only
  the submit-form origin. After: script-src keeps `https://unpkg.com`,
  connect-src is exactly `https://api.botpoison.com` (no unpkg), form-action
  is `'self' https://submit-form.com`. Failure caught: the writer keeps
  granting unpkg connect access and drops the Botpoison API call — the
  exact #246 product bug.
- Test: `csp-compiler.test.ts` — case "formspark + botpoison forms.yaml
  compiles form-action 'self' and the botpoison API grant".
- Command: `akrogon run-check --name csp-compiler -- bun test --timeout=30000
  ./.claude/hooks/tests/csp-compiler.test.ts` (bun, seconds; rerun trigger:
  any write-policy.ts or forms-config change).

Criterion 2 (checker collects botpoison fetch + redirect/error form
requests):
- Observation: `check-effective-policy.ts --built` exit code + findings JSON
  on a synthetic dist whose page carries `data-botpoison-public-key` and
  `_redirect`/`_error` inputs. Before: exit 0 (collector ignores both —
  proven bug). After: exit 1 naming `connect-src` on
  `https://api.botpoison.com` without the grant, exit 1 naming `form-action`
  on a foreign redirect target; exit 0 once `connect-src
  https://api.botpoison.com` / `form-action 'self'` are present.
  Failure caught: a shipped site passing the static check while Chromium
  would refuse the API call or the post-submit redirect.
- Test: `csp-effective-policy.test.ts` — cases "a botpoison-keyed form fails
  --built when connect-src lacks the API origin and passes with it" and "a
  _redirect/_error target outside form-action fails --built and 'self'
  covers same-origin targets".
- Command: `akrogon run-check --name csp-effective -- bun test
  --timeout=30000 ./.claude/hooks/tests/csp-effective-policy.test.ts`
  (bun, seconds; rerun trigger: any effective-policy.ts or review-csp
  contract change).

Criterion 3 (browser end-to-end under the policy):
- Observation: in headless Chromium, a served form-page with the CSP header
  submits through a real 302 to the rewritten `_redirect`; final URL is
  `<served origin>/thank-you/?form=fixture-contact`; before submit the two
  hidden inputs hold the served origin; zero CSP-violation console messages
  and zero `/csp-report` posts. Before: `_redirect`/`_error` keep the
  foreign fixture origin (no rewrite step exists) and Chromium refuses the
  redirect (console violation). After: all green.
- Test: `fixtures/formspark/formspark.spec.ts` — describe
  "static botpoison origins": tests "rewrites _redirect/_error origin to the
  served origin before submit" and "submits through a real 302 under the
  generated CSP with zero violations" over the new
  `static-botpoison-origins.html`.
- Command: `akrogon run-check --name formspark-playwright -- bunx playwright
  test --config .claude/skills/_shared/subroutines/validation/fixtures/formspark/playwright.config.ts
  --project=chromium` (minutes — Chromium launch + 5 tests; rerun trigger:
  any change to `source-fields.html`, the fixture dir, or the policy shape).
- Restart boundary: each `playwright test` invocation is self-contained
  (per-worker `serve.mjs` on an OS-assigned port, killed by the
  browser-owner reaper); rerunning the same command is the full restart.

## Planned tests written red-first

All three cases are appended to existing test files; the commits carry the
required `Test-Change:` trailers. New fixture page is a new file (no
trailer). The `playwright.config.ts` repair rides the same commit because
without it the suite lists zero tests — the criterion has no runner.

Recorded failing output (base revision, before product changes):

1. `csp-compiler.test.ts` — new case fails on the first connect-src
   assertion (policy still grants `https://unpkg.com` there):
   see "Red evidence" below.
2. `csp-effective-policy.test.ts` — both new cases fail with
   `run.status` 0 (collector emits no findings yet).
3. `formspark.spec.ts` — "rewrites _redirect/_error origin" fails on the
   pre-submit origin assertion (values stay `fixture-site.invalid`); the
   302-chain test also fails the final-URL/violation assertions.

## Red evidence

Recorded on the base revision (tests committed as 35b1a5533, before any
product change):

1. `akrogon run-check --name csp-compiler -- bun test --timeout=30000
   ./.claude/hooks/tests/csp-compiler.test.ts` → 17 pass / 1 fail:
   `(fail) formspark + botpoison forms.yaml compiles form-action 'self'
   and the botpoison API grant` — `Expected to contain:
   "connect-src https://api.botpoison.com"; Received:
   "...connect-src https://unpkg.com; form-action https://submit-form.com..."`.
   Exactly criterion 1's shape gap.
2. `akrogon run-check --name csp-effective -- bun test --timeout=30000
   ./.claude/hooks/tests/csp-effective-policy.test.ts` → 38 pass / 2 fail:
   both new `--built` cases exit 0 (no findings) instead of 1 — the
   collector ignores `data-botpoison-public-key` and `_redirect`/`_error`
   today, which is the proven #246 bug.
3. `akrogon run-check --name formspark-playwright -- bunx playwright test
   --config .claude/skills/_shared/subroutines/validation/fixtures/formspark/playwright.config.ts
   --project=chromium` → 3 pass / 2 fail:
   - `rewrites _redirect/_error origin…` fails: received
     `https://fixture-site.invalid/thank-you/?form=fixture-contact`,
     expected `http://127.0.0.1:<port>/thank-you/?form=fixture-contact`
     (no rewrite step exists).
   - `submits through a real 302…` fails on `page.waitForURL`:
     `net::ERR_ABORTED` — the foreign redirect is refused under
     `form-action 'self'`, matching the product failure.

## Limitations preserved

- The Botpoison SDK stub makes no real `api.botpoison.com` request; the
  live-path evidence stays the charting probes (readiness.yaml P4/P5).
- `fixture-site.invalid` is a synthetic "production" stand-in; no live
  deploy, account or credential is used anywhere in this leaf.
- `report-uri` is appended to the fixture's literal policy for
  violation-count evidence only; the real generated policy has no
  report-uri.

## Implementation notes

2026-10-15 (implement A):
- U4's file work already landed at plan time in commit 35b1a5533 (red
  tests + `static-botpoison-origins.html` + `playwright.config.ts`
  repair). Remaining units: U1 (writer), U3 (snippet + mirror copies +
  docs), U2 (checker). Waves: wave 1 = U1 + U3 (disjoint paths), wave 2 =
  U2 (imports U1's exported `BOTPOISON_API_ORIGIN`). U4's green run is
  A's criterion-3 proof at implement end, not a unit.
- Stale expectations the writer change intentionally breaks, repaired by
  A (not the worker — workers edit no tests) in one commit with
  `Test-Change:` trailers after U1 lands, citing the new policy shape:
  `csp-compiler.test.ts` header comment + test title/comment mention
  "unpkg script/connect grants", its `connect-src https://unpkg.com` and
  `form-action https://submit-form.com` assertions (lines ~290-292, 385);
  `csp-spine.test.ts` line ~225 `form-action https://submit-form.com`
  assertion and ~224 comment; `csp-build-materialization.test.ts`
  `CSP_VALUE` literal (line ~75, representative-shape upkeep; the
  assertion it feeds is self-consistent synthetic so nothing forces this,
  done for accuracy per D14).
- `check-effective-policy.ts` needs no change: the collected `fetch`
  request resolves to `https://api.botpoison.com/` through the existing
  URL machinery.
- `_redirect`/`_error` values are collected for every form, declared or
  not: relative values resolve through `documentBase`, absolute ones
  compare against the `--base-url` origin (D4).

## Credentials

None. `akrogon status` `env_names: []`; design states no live deploy,
account or credential is used.

## Notes for review

- The design's "every declared form gets form-action 'self'" (D2) applies
  also to non-Botpoison forms — Taken wording is binding ("every declared
  form"), implemented unconditionally.
- `connect-src` keeps `'self'` where the baseline already implied it via
  the fixture policy literal; the writer only emits what contributions
  declare, so `_headers` connect-src is exactly `https://api.botpoison.com`
  for the forms-only input — matches criterion 1 ("adds api.botpoison.com,
  drops unpkg.com" — no 'self' requirement stated or emitted).
