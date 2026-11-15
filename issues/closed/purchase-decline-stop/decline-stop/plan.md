# Plan: decline-stop

Slot A plan.synthesis. Brief and design are locked; where they overlap the design wins.

## Read-first paths

- `.claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts` — `settleOutcome`, `runPurchase` (RUN_SCOPED_HALTS set, stale `failed` branch, catch block, NETWORK_INCOMPLETE aggregate), managed CLI block.
- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` — `DomainPurchaseHalt`, `SiteOutcome`, `parseRegistrationStatus`, `ParsedRegistrationStatus.error`, `LivePurchaseLog.registration_response.attempts[]`.
- `.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts` — `siteDomainReady`, `DOMAIN_READY_STATES`, `DOMAIN_READY_STATUSES`.
- `.claude/skills/dev-cf-domain-purchase/test/purchase-domains.test.ts` — `registrarStub`, `makeNetwork`, `purchaseLog`, `run`/`runHalt`/`runSiteHalt`/`siteHalts`/`registrationPosts`, `statusWith`, `statusSucceededFor`, F11 CLI fixture shape.
- `.claude/skills/dev-cf-domain-purchase/test/fixtures/recorded/registration-status-succeeded.json` — recorded envelope the negative replies are built from.
- `.claude/skills/dev-cf-domain-purchase/subroutines/phases/per-site.md` step 3, `subroutines/phases/per-network.md` `## Halts`.
- `learnings/LESSONS.md` — no active lesson matches this leaf's mechanism (checked 2026-11-14: no purchase/registrar/halt lesson in the active list).

## Decisions

- **D1.** `CF_REGISTRATION_REJECTED` joins `RUN_SCOPED_HALTS` in `runPurchase`. Membership in that set stays the single rule for what stops a run; no `fresh_failure` flag, no second code. Inside the loop `settleOutcome` is then the only `CF_REGISTRATION_REJECTED` thrower (see D7 trace); the stale `failed` branch stops throwing and records instead.
- **D2.** The fresh halt message from `settleOutcome` names `log.domain`, prints Cloudflare's `error.code` and `error.message` verbatim when each is a non-empty string, states that any remaining sites of this run were not run, and names the step: review the cause, move `08-domain/purchase_log.json` to `08-domain/superseded-<domain>-<utc>.json`, rerun. With `error: null` or empty parts the absent clauses are omitted, so no empty bracket or blank clause appears. `context.error_code` stays `error?.code ?? ""` as today.
- **D3.** The stale `failed` branch reads the cause back from the log's last `registration_response.attempts[]` entry whose `raw_reply` parses through `parseRegistrationStatus` to state `failed` (any `kind`, matching the binding text). It prints whichever of `code`/`message` is a non-empty string, or `cause not recorded in this log` when no attempt parses to `failed` or the parsed error has neither part; then the same superseded step. A new function `readFailedCause(log)` owns the read-back; no new log field.
- **D4.** One function `failedOutcome(siteId, halt)` builds the `failed` `SiteOutcome` `{ site_id, result: 'failed', code, message, context }`. The catch block's two pushes and the stale branch all use it. The stale branch builds a `DomainPurchaseHalt('CF_REGISTRATION_REJECTED', <read-back message>, { site_id, domain, error_code: <read-back code or ''>, _purchase_run_id })` locally, pushes `failedOutcome(site.site_id, halt)`, and continues — it never throws, so the run stays site-scoped for a stale log.
- **D5.** The `NETWORK_INCOMPLETE` `site_halts` line and its embedded summary text are one builder (they are the same string today): `failedHaltLine(outcome)` produces `<site>: <code> (<error_code>)` when `outcome.context.error_code` is a non-empty string, `<site>: <code>` otherwise. The stale outcome's context carries the read-back `error_code`, so one field feeds one bracket rule.
- **D6.** `per-site.md` step 3 is rewritten to say what the command does: a `failed` log halts that site `CF_REGISTRATION_REJECTED` naming its `_purchase_run_id` and the recorded cause, the run continues to the next site, and the log stays until the operator moves it to `08-domain/superseded-<domain>-<utc>.json`; the command performs no automatic supersede. `per-network.md` `## Halts` is rewritten: the run-scoped list gains `PURCHASE_CAPS_MISSING` (already in the code's set, missing from the doc) and `CF_REGISTRATION_REJECTED` qualified as run-scoped when the run reads a workflow `failed`; the site-scoped parenthetical drops the unqualified `workflow failures`; a sentence states a `failed` log from an earlier run is site-scoped and that a declined charge reports as `CF_REGISTRATION_REJECTED` with Cloudflare's code.
- **D7.** Design-open answer 1: confirmed at 5ea2048d4a — after D1, `settleOutcome` is the only `CF_REGISTRATION_REJECTED` throw reachable inside `runPurchase`'s loop. `cloudflareErrorToHaltCode` can return the code but its only caller is `adoptExistingZone`, which `purchase-domains.ts` never calls; `purchase-domains.ts` imports neither.
- **D8.** Design-open answer 2: `site_halts` text and the `NETWORK_INCOMPLETE` message share one builder (D5); the two are the same string today and stay one expression.
- **D9.** A non-2xx registration POST keeps lock C2's path unchanged: the attempt is recorded, the poll runs, and only a workflow `failed` read there stops the run. `classifyCloudflareError`, `cloudflareErrorToHaltCode`, `cfApiRequest`, the log schema and `TerminalPurchaseLog` are untouched.

## Checked conditions (decision → condition → case or traced reason)

Recorded per criterion below. Temp-edit reds are shown against a deliberate violation of the decision, discarded before the test commit.

## Acceptance criteria → tests

All tests live in `.claude/skills/dev-cf-domain-purchase/test/purchase-domains.test.ts` (in-process `registrarStub` boundary; the DS4 clause uses the F11 managed-CLI spawn shape). Negative replies are hand-written from `test/fixtures/recorded/registration-status-succeeded.json` with `state: failed`, `completed: true` and the quoted #628 `error` fragment — labelled quoted, never a recording. Assertions are substrings only.

New helper in the test file: `statusFailedEnvelope(name, error)` — recorded succeeded envelope with `result.state: 'failed'`, `completed: true`, `context.domain_name: name`, `error` as given (`{code, message}` or `null`).

| Criterion | Test (name in file) | Proof command | Observation (boundary, before → after, catches) | Size / rerun trigger |
|---|---|---|---|---|
| 1 | `DS1:` + edited `C4: workflow failed writes failed and reruns halt until superseded` (first `runSiteHalt` → `runHalt 'CF_REGISTRATION_REJECTED'`) | `bun test --isolate -t "DS1:|workflow failed writes failed" ./.claude/skills/dev-cf-domain-purchase/test/purchase-domains.test.ts` | In-process run over 3 pending sites, site-1 poll returns failed envelope after its POST. Before: run ends `NETWORK_INCOMPLETE`, 3 domain-checks, 3 POSTs. After: `CF_REGISTRATION_REJECTED` thrown, `site_outcomes` `failed/not_run/not_run`, 1 domain-check, 1 POST, site-1 log `failed`, message has code+message+`08-domain/superseded-`. Catches: a decline silently continuing to the same card; message losing cause or step. | seconds; rerun when settle/catch membership or message build changes |
| 2 | `DS2:` | `bun test --isolate -t "DS2:" ...test.ts` | Site-1 `registering` log + site-2 pending; reconcile's first status read is `failed`. Before: `NETWORK_INCOMPLETE`, site-2 bought. After: `CF_REGISTRATION_REJECTED`, outcomes `failed/not_run`, 0 POSTs, 0 domain-checks. Catches: a stale registering resume that keeps spending after the observed failure. | seconds; rerun when reconcile or run-scope changes |
| 3 | `DS3:` + `DS4:` (CLI clause) | `bun test --isolate -t "DS3:|DS4:" ...test.ts` | Rerun over site-1's `failed` log with a failed-parsing attempt, sites 2+3 pending. Before: outcome message lacks all three substrings, `site_halts` has no bracket. After: `NETWORK_INCOMPLETE`, `site_halts` contains `site-1: CF_REGISTRATION_REJECTED (billing_auth_failed)`, site-1 message has code+message+`08-domain/superseded-`, 2 POSTs, sites 2+3 `registered`/`purchased`, zero calls naming site-1's domain. DS4 drives the managed CLI (F11 shape, no fetch) on the failed-log-only surface: log body `summary` contains the same `site_halts` string and `site_outcomes[0].message` the three substrings. Catches: stale-log path throwing instead of recording, cause read-back loss, CLI summary drift. | seconds; rerun when stale branch, read-back, or aggregate changes |
| 4 | `DS5:` + `DS6:` | `bun test --isolate -t "DS5:|DS6:" ...test.ts` | DS5: fresh `error: null` failed reply stops run; message has `08-domain/superseded-`, no `()`, no `null`; rerun over the written log gives `site_halts` `site-1: CF_REGISTRATION_REJECTED` with no bracket and message `cause not recorded` + step. DS6: `failed` log with no attempt parsing to `failed` gives the same outcome shape with no POST/calls. Before: stale message is the bare 'not superseded' sentence, no cause text. Catches: empty brackets/blank clauses, missing cause fallback. | seconds; rerun when message builders or bracket rule changes |
| 5 | `DS7:` + `DS8:` | `bun test --isolate -t "DS7:|DS8:" ...test.ts` | DS7: POST → 402 body mentioning payment (hand-written, labelled; unproven shape), poll stays `in_progress` → site-1 `CF_REGISTRATION_PENDING`, log `registering`, site-2 `registered`, run `NETWORK_INCOMPLETE`. DS8: same POST then workflow `failed` → `CF_REGISTRATION_REJECTED`, site-1 log `failed`, site-2 `not_run`, 1 POST. DS7 holds at HEAD; its red is shown by temp edit adding `CF_REGISTRATION_PENDING` to `RUN_SCOPED_HALTS` (violates the "pending stays site-scoped" condition of D9), run red, reverted. DS8 is naturally red at HEAD. | seconds; rerun when POST failure path or run-scope set changes |
| 6 | none (doc statement, per standing design) | `grep -n "Halts" -A6 .claude/skills/dev-cf-domain-purchase/subroutines/phases/per-network.md` and step 3 of `per-site.md`, quoted in `implementation/report.md` | The two files' text; catches doc drift against `RUN_SCOPED_HALTS` and the stale-log behavior. No test keeps a hand-copied halt list (standing design). | seconds; rerun at implement end for the report quote |

### Condition checks

| Condition | Decision | Case / traced reason | Red evidence |
|---|---|---|---|
| Remaining sites get no domain-check and no POST after a fresh `failed` read | D1 | DS1 asserts 1 domain-check + 1 POST over 3 sites; DS2 asserts 0/0 on reconcile entry | red at HEAD: run continues (below) |
| Fresh `failed` read ends the run `CF_REGISTRATION_REJECTED` | D1 | DS1/DS2/edited C4 assert the thrown code | red at HEAD: run ends `NETWORK_INCOMPLETE` (below) |
| Stale `failed` log stays site-scoped, run continues and ends `NETWORK_INCOMPLETE` | D4 | DS3 asserts 2 POSTs + aggregate; DS6 asserts it over a cause-less log | red at HEAD: stale branch throws (message/bracket assertions fail below) |
| Stale message carries verbatim code+message or `cause not recorded`, plus step | D3 | DS3 (both parts), DS5 rerun (`null` error → cause-not-recorded), DS6 (no failed parse → cause-not-recorded) | red at HEAD: message is the bare sentence (below) |
| `site_halts` bracket only for non-empty `error_code` | D5 | DS3 asserts ` (billing_auth_failed)`; DS5/DS6 assert no bracket | red at HEAD via DS3's missing bracket (below) |
| Fresh `failed` writes log `failed` before stopping | D1 | DS1/DS2/DS8 assert `log.status === 'failed'`; the write precedes the throw inside `settleOutcome` — no planned decision can skip it, so the traced reason is that the ordering is unchanged code | not the red driver; assert present |
| Non-2xx POST keeps the pending path; `CF_REGISTRATION_PENDING` stays site-scoped | D9 | DS7 holds at HEAD; temp edit adds `CF_REGISTRATION_PENDING` to `RUN_SCOPED_HALTS` and DS7 goes red (below); reverted | temp-edit red (below) |

## Units and waves

Wave 1 (2 units, disjoint owned paths, no shared test resource, no dependency between them):

- **U1** `.claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts` — D1, D2, D3, D4, D5, D9. Runs the planned criterion tests plus `bun run test:cf-domain-purchase` at the end.
- **U2** `.claude/skills/dev-cf-domain-purchase/subroutines/phases/per-site.md` + `.claude/skills/dev-cf-domain-purchase/subroutines/phases/per-network.md` — D6. No code dependency; the criterion-6 proof is a doc quote.

Affected docs checklist: `per-site.md` step 3, `per-network.md` `## Halts` (both owned by U2). No other agent or human doc is affected.

## Commit plan

1. Test commit (this pass, before product code): adds DS1–DS8 and the `statusFailedEnvelope` helper, edits the C4 test's first expectation. `Test-Change: .claude/skills/dev-cf-domain-purchase/test/purchase-domains.test.ts adds DS1–DS8 and statusFailedEnvelope; changes the C4 reconcile expectation to CF_REGISTRATION_REJECTED per brief criterion 1 / signpost 3a`.
2. U1 commit: purchase-domains.ts changes.
3. U2 commit: doc changes.

## Red evidence at plan time

Each line cites `check <label>: <exit> <path>`; logs read back with `akrogon log <path>`.

- `check plan-red-ds1-c4: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/purchase-decline-stop/decline-stop/implementation/check-plan-red-ds1-c4-1794654398154-217693.log` — DS1 and edited C4 both fail `Expected: "CF_REGISTRATION_REJECTED" Received: "NETWORK_INCOMPLETE"`: at HEAD a fresh failed read is site-scoped, sites 2+3 keep buying.
- `check plan-red-ds2: 1 .../check-plan-red-ds2-1794654400112-218344.log` — same red on the reconcile entry (criterion 2).
- `check plan-red-ds3-ds4: 1 .../check-plan-red-ds3-ds4-1794654401949-218783.log` — DS3 fails on `site-1: CF_REGISTRATION_REJECTED` (no bracket, no read-back); DS4 fails on `summary` "NETWORK_INCOMPLETE: Purchase finished with sites lacking a ready domain (site-1: CF_REGISTRATION_REJECTED)."
- `check plan-red-ds5-ds6: 1 .../check-plan-red-ds5-ds6-1794654405988-219516.log` — DS5 fails on the fresh code (NETWORK_INCOMPLETE); DS6 fails: message is "The last recorded registration run for site-1.fixture-2026.com failed and the log was not superseded." with no `cause not recorded` text.
- `check plan-red-ds8: 1 .../check-plan-red-ds8-1794654407508-219850.log` — non-2xx POST then failed poll ends NETWORK_INCOMPLETE at HEAD (criterion 5 second half).
- `check plan-green-ds7: 0 .../check-plan-green-ds7-1794654409907-220298.log` — DS7 (pending stays site-scoped) passes at HEAD; holds at base.
- `check plan-red-ds7-tempedit: 1 .../check-plan-red-ds7-tempedit-1794654413824-220988.log` — temp edit adding `CF_REGISTRATION_PENDING` to `RUN_SCOPED_HALTS` turns DS7 red (`Expected: "NETWORK_INCOMPLETE" Received: "CF_REGISTRATION_PENDING"`); edit reverted, `git diff` on the script is clean.

## Env / grants / blockers

`akrogon status decline-stop` shows no `Missing:` env lines and `env_names: []`; no credential, grant, paid op or live action is needed. No operator blocker.
