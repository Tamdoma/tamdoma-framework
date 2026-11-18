# Review A: schema-route-identity

Initial review, slot A. Base `def6a2465a`, reviewed head `204a40182b` (commits `011e41ce16` test, `b058d29bd7` fix, `204a40182b` test-change citations).

## Verification evidence

- `check criterion-selftest: 0` — `node verify-schema-conformance.js --self-test`, all 23 fixture rows green on reviewed head (`implementation/check-criterion-selftest-*.log`).
- `check red-planned-*: 1` — test commit red against pre-rewrite verifier; `check probe-wrong-default: 1` and `check probe-c6-fragment: 1` show the condition violations each fixture catches (discarded temp edits).
- `akrogon verify` green on head `204a40182b` (receipt in report).
- `.build-published.json` == `dist/.build-origin.json` in every fixture (spot-checked all 4 former field-missing records: `noindex-planned`, `planned-content-missing`, `no-marker`, `planned-route-missing` — diff empty, format/trailing_slash present).
- Live surface traced: `fileUrl`/`readUrlPolicy` reused unmodified; `routeTokensFor` mirrors injector order `{...globals, ...routeFacts, ...binding.tokens}` with canonicalized keys; `canonicalRouteKey`/`emittedRouteKey` project both sides through the policy; `bindingsByKey` + `seenRoutes` on canonical keys; missing-route reports authored key (deferred-gates `/faq/` mutation preserved); unbound mode skips policy and keeps `fileRoute` shape keys; `SCHEMA_UNPROVEN_SKIP` prints to stderr, counted via `skipped.length` in summary; exit bound only to `findings`.
- Consumers: `gate-repairs.ts`/`test-verify` map findings from structured records, not stderr prefixes — the new skip line cannot be misread as a repair finding. `deferred-gates-enable` (dir/always record) and `schema-spine` (real build, no-slash `#organization` emissions) stay consistent with the new keying; readiness baselines at the same base cover them.

## Criterion-by-criterion

- C1: flat `x.html` + `/x/` plan keys + file/never records pass (local/national/ecommerce); planned content checked on every bound route. Red before shown.
- C2: `national` unbound `site-url` → `new URL('/', record.site).href`; index slash-form + platform no-slash-form both pass via `new URL().href` compare.
- C3: override passes; record-origin emission fails `SCHEMA_MISSING_ID:/:https://override.example/#organization`.
- C4: `[current-url]` unbound → `SCHEMA_UNPROVEN_SKIP:current-url:1`, summary counts it, exit 0; id and relationship-endpoint paths both route to skips.
- C5: `missing-entity`, `planned-content-missing`, `missing-id`, `wrong-scope`, `dangling-id` keep named findings; `wildcard-id` passes (wildcard branch runs before URL compare).
- C6: `site-no-slash` fails `SCHEMA_MISSING_ID` on the concat-bug emission.
- C7: every fixture record's `site`/`format`/`trailing_slash` matches its dist; named verdicts preserved; `origin-missing` emits `SITEMAP_ORIGIN_MISSING:`.

## Findings

None. Nits noted, non-blocking:

- N1: `origin-missing` carries no `dist/.build-origin.json` by construction, so criterion 7's "site matches its record" is vacuous for it; the fixture exists to prove the missing-record path. Deferred: reading the criterion against design C's "rebuilt so record, plan tokens and emitted ids agree" covers it.
- N2: `routeFromFile` import dropped from meta-slice usage in bound mode; unbound mode still uses `fileRoute` shape keys, which is intentional per D2 (no policy without a plan).

## Verdict

ready
