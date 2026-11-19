# U3: verify-consent-lifecycle.js page-level check + ad_signals guard

Worktree: `/home/ivan/.akrogon/worktrees/framework/consent-ad-signals-u3` (created at leaf HEAD `c3028100d2`, detached).

## 1. Goal

Plan decision D7 (criterion 4): replace the in-callback literal pin with a page-level check — an executable script calls `gtag('consent','update',...)` and some executable script references the fixed `analytics_consent` key — and add the `mode: none` + `ad_signals: true` fail.

## 2. Acceptance criteria

1. `verify-consent-lifecycle.js`: `hasSimpleBannerAcceptWiring` (with `BANNER_ACCEPT_LISTENER_PATTERN` and `blockHasConsentPersistence`) is replaced by page-level predicates over executable script bodies (`scriptBodies`/`allScriptBodies` + babel AST): (a) some script contains a `CallExpression` `gtag('consent','update',...)` — `callee.name === 'gtag'`, first arg string `'consent'`, second arg string `'update'`; (b) some script body contains the `analytics_consent` string (an AST `StringLiteral` scan or equivalent AST-based check — use the existing babel parse, not a regex on raw text).
2. `mode === 'simple_banner'` branch: keeps `defaultState !== 'denied'` and the `hasConsentAcceptMarker` review finding; the `CONSENT_LIFECYCLE_OPEN: simple_banner lacks consent update and persistence wiring` finding now fires when (a) or (b) is absent.
3. New blocking finding when `mode === 'none'` and `consent.ad_signals === true`: `CONSENT_AD_SIGNALS_MODE_NONE: <path>: mode: none cannot carry ad_signals: true`.
4. Self-test (cases list is already committed): `simple_banner-shared-helper-pass` exits 0, `simple_banner-no-storage-key-fail` exits 1, `mode-none-ad-signals-fail` exits 1, `simple_banner-denied-fail`/`simple_banner-marker-review-pass` and all external_cmp/none cases unchanged. `bun run test:sb-consent-lifecycle` green.
5. `bun test --isolate ./.claude/hooks/tests/deferred-gates-enable.test.ts` green — the fixture's accept listener carries the update call; `breakConsent` removes it, so the consent-lifecycle gate still pends `CONSENT_LIFECYCLE_OPEN`.
6. `hasCmpBridge` and `findConsentDefaultBlocks` behavior unchanged.

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js` (whole file; the AST helpers `hasAnalyticsOperations`, `hasListenerBlock`, `allScriptBodies`, `scriptBodies`)
- `.claude/skills/dev-build-astro/scripts/fixtures/consent-lifecycle/simple_banner-shared-helper-pass/` (the case the new check must pass: update call in a named helper + `analytics_consent` referenced in the listener)
- `.claude/skills/dev-build-astro/scripts/fixtures/consent-lifecycle/simple_banner-no-storage-key-fail/` (update call present, no `analytics_consent` anywhere → fail)
- `.claude/skills/dev-build-astro/scripts/fixtures/consent-lifecycle/mode-none-ad-signals-fail/` (`mode: none` + `ad_signals: true`)
- `.claude/hooks/tests/deferred-gates-enable.test.ts` (`breakConsent` mutation)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (this unit only):
- `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js`

Wave: 1. Landed-first chunks: none. Shared test resources: `bun run test:sb-consent-lifecycle`, `deferred-gates-enable.test.ts` (yours alone). Fixture dirs under `scripts/fixtures/consent-lifecycle/` are committed test data — do not touch them.

Existing AST surface: `babelParser.parse(body, {sourceType:'unambiguous', sourceFilename:filePath})` + `traverse` with `CallExpression`/`StringLiteral` visitors (see `hasAnalyticsOperations`). Reuse it — add a `hasConsentUpdateCall` traversal and an `referencesAnalyticsConsent` traversal over `allScriptBodies(htmlFiles)`; delete `hasSimpleBannerAcceptWiring`, `BANNER_ACCEPT_LISTENER_PATTERN`, `blockHasConsentPersistence`, and `hasListenerBlock` only if it ends up unused (`hasCmpBridge` still uses it — keep it).

## 5. Do-not, reasons and exceptions

- Do not edit any file under `scripts/fixtures/` or any test file — committed tests; a test you believe is wrong returns a mismatch, never an edit.
- Do not edit `verify-script-execution.js` or anything outside your one owned path.
- Do not write or edit tests.
- Do not run `git stash` (any subcommand) — one stash per repo. To set work aside: WIP commit, then before returning `git reset --soft c3028100d2` and one returned commit.
- Do not widen the `mode: none` check — it fires only on `ad_signals === true` exactly as written; a `consent.ad_signals` truthy-but-not-true edge returns a mismatch, not a guess.
- Do not change scope or interfaces — return a mismatch with evidence; the exception is a revised brief from A.
- If your edit changes a file matched by the test-file path rule (`src/test-files.ts`), the commit needs a `Test-Change: <exact path> <source and reason>` trailer in the final trailer block — `verify-consent-lifecycle.js` is a verifier script, but check whether it matches before committing.

Restated: one owned file; committed fixtures stay untouched; scope changes return a mismatch.

## 6. Ordered steps

1. Read the three new fixtures and `deferred-gates-enable.test.ts` `breakConsent`.
2. Edit `verify-consent-lifecycle.js`: add the two page-level AST predicates; rewire the simple_banner branch; add the `CONSENT_AD_SIGNALS_MODE_NONE` finding; remove dead helpers (`hasSimpleBannerAcceptWiring`, its constants — keep `hasListenerBlock` if `hasCmpBridge` still calls it).
3. `bun run test:sb-consent-lifecycle` → green.
4. `bun test --isolate ./.claude/hooks/tests/deferred-gates-enable.test.ts` → green (slow, ~2min).
5. Commit once on the detached HEAD.

Advisory: 1 file + fixtures review, under 30 turns.

## 7. Commands

Keep output via `akrogon run-check --name <label> -- <cmd>` from the worktree (deps are installed):
- `akrogon run-check --name u3-sb-consent -- bun run test:sb-consent-lifecycle`
- `akrogon run-check --name u3-deferred-gates -- bun test --isolate ./.claude/hooks/tests/deferred-gates-enable.test.ts`

## 8. Done-when, evidence and report

Both commands green. One commit on HEAD. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
