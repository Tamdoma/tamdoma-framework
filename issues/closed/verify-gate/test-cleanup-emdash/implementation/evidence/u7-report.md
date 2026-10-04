## Report — unit `routes-content`, brief-7

Commit `6779e1d2bf8a972454972c9685e0e285e9d0692a` (detached HEAD). `bun install` ran first (599 pkgs).

### Verdict table `| file | check | verdict | evidence | proof |`

| file | check | verdict | evidence | proof |
|---|---|---|---|---|
| overlap-deploy-core.test.ts | deploy-core overlap is the one export line only | delete | Hash-pin vs upstream `deploy-core.ts`; never matched on base or HEAD (pin `dc80b3b…`, actual `a2c58240…`; verified it matched only at scaffold commit `bf933ef44`). #115 change-detector, no named consumer; API-surface drift is caught by typed consumers (`launch-core` imports `runPrep`/`runBringUp`, `write-profile` imports `loadAnalyticsHeaders`) | M1 red: unexport `runPrep` → route-cli SyntaxError 0 pass/1 fail; green post-revert |
| verify-emdash-compare.test.ts | passes on empty report / fails on route issues / fails on missing report | keep ×3 | `verification-gates.json:248` makes this script a blocking gate (`emdash-compare`, `blocking: true`); test guards exit codes + codes (`COMPARE_ISSUE`, `COMPARE_REPORT_MISSING`) for a gate the fidelity test only exercises green | file green: 3 pass |
| served-page-proof.test.ts | prove passes / fails on cache-bust-only / fails after 10s | keep ×3 | Guards `proveServedPage` canonical-URL polling — the receipt's served-page proof for a paid content path | file green: 3 pass |
| content-update.test.ts | exports match frozen signatures | delete | Echo check; signature drift is a module-resolution error in every consumer | M2 red: unexport `planContentFixes` → SyntaxError; green post-revert |
| content-update.test.ts | token comes only from env and never leaks | keep | Token/secret guarantee (missing env → `MISSING_ENV`, env restored, log redacted) | baseline green |
| content-update.test.ts | plan records collection entry key path rev old new | keep | Plan is the operator-facing approval artifact; read-only (GET only) proven via requestLog | baseline green |
| content-update.test.ts | apply PUTs recorded rev publishes returned rev then compare false | keep | Core paid-update behavior: rev protocol, PUT body shape `["_rev","data"]`, publish order | baseline green |
| content-update.test.ts | — assertion `libSource.contains("X-EmDash-Request")` inside above | delete | Source-grep. EmDash auth middleware requires the header only for non-token auth; content-update always uses Bearer | M3: header deleted → file stays 14 pass/0 fail (guarded nothing live) |
| content-update.test.ts | compare true at plan time yields pending draft with no writes | keep | Pending-draft return semantics, zero writes; drafts path verified live | baseline green |
| content-update.test.ts | seo writes with one PUT shows on page with no publish | keep | Seo PUT shape `["_rev","seo"]`, no publish, served-page proof | baseline green |
| content-update.test.ts | stale rev yields conflict with no further gets or puts | keep | Conflict stops writes — data-integrity guarantee | baseline green |
| content-update.test.ts | logged bodies and scripts carry no forbidden key | delete | Source/log grep for `overrideLock`; the real guarantee (locked entry stays unchanged) is behavioral in content-update-lock | M4 red: `overrideLock:true` in PUT body → lock test fails on read-back; green post-revert |
| content-update.test.ts | unmapped path stays code and is never written | keep | Routing guarantee: code-owned fixes make zero REST calls | baseline green |
| content-update.test.ts | menu and setting mismatch returns then match succeeds | keep | value_changed guard + write round-trip for menu/settings | baseline green |
| content-update.test.ts | media alt round trips | keep | Same contract for media alt | baseline green |
| content-update.test.ts | seo overrides finds canonical and noindex entries | keep | `listSeoOverrides` behavior vs live fixture | baseline green |
| content-update.test.ts | non-2xx throws coded with method path status body redacted | keep | Error contract with token redaction | baseline green |
| content-update.test.ts | served proof polls canonical every 2s | keep | Poll cadence + pass/fail semantics, parsed fields not exact text | baseline green |
| content-update.test.ts | r2b hero top-level heading plans applies and proves | keep | Top-level (non-block) data fix path incl. snake_case guard rejects | baseline green |
| content-update.test.ts | r2b non-home canonical pointing at home is listed | keep | canonical_differs detection | baseline green |
| content-update-lock.test.ts | editor-held lock returns items with locked, entry unchanged | keep | Live WebAuthn+lock flow; guards data integrity on a paid path | baseline green + M4 red/green |
| content-update-lock.test.ts | 5xx error carries method path status body with token redacted | keep | Coded error contract vs stub | baseline green |
| content-fix-flow.test.ts | plan then apply CLIs fix one pages block end to end | keep | CLI receipt shape, verifier acceptance, second apply → conflict | baseline green |
| content-fix-flow.test.ts | failed served-page proof exits non-zero, receipt rejected | keep | `FIX_APPLY_FAILED` + `RECEIPT_PROOF_FAILED` fail-closed path | baseline green |
| content-fix-flow.test.ts | two-section same-field plan keeps distinct fieldPath identity | keep | fieldPath identity across plan→receipt | baseline green |
| route-cli.test.ts | all 20 tests (usage exits, evidence writes, mid-run propagation, parser rejects) | keep | Operator-visible routing of six CLIs; exit codes + evidence files + error codes; asserts parsed fields | file green: 20 pass |
| route-fidelity.test.ts | documented convert and import routes forward gate inputs and land evidence | keep | Doc-fidelity e2e; repaired brittle wiring per keep clause: `BROWSER_CORE_RUNTIME_DIR=/tmp/bc-rf` (107-char socket limit → `daemon_start_failed`), retry covers `daemon_start_failed` — shape copied from simple-banner | file green: 1 pass [105s] |

### Mapping table `| old check | new proof | proof lands | old removed |`

| old check | new proof | proof lands | old removed |
|---|---|---|---|
| overlap-deploy-core hash-pin | typed consumers + route-cli/route-fidelity imports (M1) | existing kept tests | this commit (`D` in diff) |
| exports match frozen signatures | module-resolution + consumers (M2) | existing kept tests | this commit |
| `X-EmDash-Request` source-grep | none needed — guarded dead behavior on token-auth path (M3) | n/a | this commit |
| forbidden-key grep (`overrideLock`) | lock test read-back assertion (M4) | existing kept test | this commit |

### Section-8 fields

**Changed files and reasons**
- `.claude/skills/dev-build-emdash/test/overlap-deploy-core.test.ts` — deleted (#115 red-forever change-detector).
- `.claude/skills/dev-build-emdash/test/content-update.test.ts` — deleted echo-check, header source-grep, forbidden-key grep; dropped now-unused `path` import.
- `.claude/skills/dev-build-emdash/test/route-fidelity.test.ts` — short `BROWSER_CORE_RUNTIME_DIR` (`/tmp/bc-rf`, socket-path limit) + retry `daemon_start_failed` (copied from simple-banner's repair).
- `.temp/u7-seeded-breaks.md` — seeded-break red/green evidence.
- `.temp/u7-baseline-routes.log`, `.temp/u7-baseline-content.log`, `.temp/u7-content-fixes-final.log` — suite logs.

**Tests run** (all at commit `6779e1d2b` or the diff it contains)
- `bun test route-cli.test.ts` — 20 pass / 0 fail
- `bun test route-fidelity.test.ts` — 1 pass / 0 fail (105s)
- `bun test verify-emdash-compare.test.ts` — 3 pass / 0 fail
- `bun test served-page-proof.test.ts` — 3 pass / 0 fail
- `bun run test:emdash-content-fixes` — 22 pass / 0 fail + `verify-content-fix-receipt self-test: ok`, `EXIT:0`
- `AKROGON_BASE=23fe386… bun run hooks:parity` — 17 pass / 0 fail; `bun run contracts:verify` — ok; `bun run hooks:typecheck` — clean
- Seeded breaks M1–M4 above: red, revert, green (M3 green-under-mutation proves the deleted assertion guarded nothing)

**package.json changes needed** — none. `test:emdash-content-fixes` and `test:emdash-conversion` (dir glob) reference no deleted file.

**Known limitations** — `BROWSER_CORE_RUNTIME_DIR: /tmp/bc-rf` is shared if route-fidelity ever runs two instances concurrently (same constraint as simple-banner's fix); `daemon_start_failed` is a 107-char socket limit workaround, not a browser-core fix.

**Unverified criteria** — none.