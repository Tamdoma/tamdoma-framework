# Brief U1: decline-stop run halt in purchase-domains.ts

Worktree: `/home/ivan/.akrogon/worktrees/framework/decline-stop-u1` (detached HEAD `72bf649ef2`).

## 1. Goal

A fresh Cloudflare registration workflow `failed` stops the purchase run (plan D1, D2); a `failed` log from an earlier run is recorded site-scoped with its cause read back (D3, D4); `site_halts` carries the code bracket only for a non-empty `error_code` (D5, D8). Plan decisions D7 and D9 are confirmations, no extra mechanism.

## 2. Numbered acceptance criteria

Planned tests already exist in `test/purchase-domains.test.ts` on this HEAD (commit `72bf649ef2`); run them, write and edit no test:

1. `DS1:` passes — fresh failed read after POST ends `CF_REGISTRATION_REJECTED`, outcomes `failed/not_run/not_run`, 1 domain-check + 1 POST over 3 sites, site-1 log `failed`, message contains `billing_auth_failed`, `Failed to charge your payment method`, `08-domain/superseded-`.
2. `DS2:` passes — reconcile read `failed` ends `CF_REGISTRATION_REJECTED`, `failed/not_run`, 0 POSTs, 0 checks.
3. `DS3:` passes — rerun over a `failed` log with a failed-parsing attempt ends `NETWORK_INCOMPLETE`, `site_halts` contains `site-1: CF_REGISTRATION_REJECTED (billing_auth_failed)`, site-1 message has code+message+`08-domain/superseded-`, sites 2+3 register, no request names site-1's domain.
4. `DS4:` passes — managed CLI log `summary` contains the same `site_halts` string and `site_outcomes[0].message` the three substrings.
5. `DS5:` passes — fresh `error: null` reply stops run, message has `08-domain/superseded-`, no `()`, no `null`; rerun gives `site_halts` `site-1: CF_REGISTRATION_REJECTED` without bracket and message `cause not recorded` + step.
6. `DS6:` passes — `failed` log with no failed-parsing attempt: message `cause not recorded` + step, no bracket, zero calls.
7. `DS7:` keeps passing — `CF_REGISTRATION_PENDING` stays site-scoped (do not add it to `RUN_SCOPED_HALTS`).
8. `DS8:` passes — non-2xx POST then failed poll ends `CF_REGISTRATION_REJECTED`.
9. Edited `C4: workflow failed writes failed and reruns halt until superseded` passes.
10. No other test in `test/purchase-domains.test.ts` regresses.

## 3. Read-first list

- `.claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts` — the only file you edit: `settleOutcome`, `runPurchase` (`RUN_SCOPED_HALTS`, stale `failed` branch at ~line 371, catch block, `NETWORK_INCOMPLETE` aggregate), managed CLI block.
- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` — `DomainPurchaseHalt`, `SiteOutcome`, `parseRegistrationStatus`, `ParsedRegistrationStatus.error`, `LivePurchaseLog.registration_response.attempts[]`.
- `.claude/skills/dev-cf-domain-purchase/test/purchase-domains.test.ts` — read DS1–DS8 + edited C4 to derive exact expectations; `statusFailedEnvelope` and `DECLINE_ERROR` shapes.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Owned path: `.claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts` only. Nothing must land first; no shared test resource.

- `CF_REGISTRATION_REJECTED` joins the `RUN_SCOPED_HALTS` set literal.
- `settleOutcome` failed branch: rewrite the thrown message to name `log.domain`, print `error.code` and `error.message` verbatim when each is a non-empty string, state that any remaining sites of this run were not run, and name the step (review the cause, move `08-domain/purchase_log.json` to `08-domain/superseded-<domain>-<utc>.json`, rerun). Keep `context` as today (`error_code: error?.code ?? ""`); a `null`/empty `error` prints no bracket, no blank clause, and never the literal string `null`.
- New function `readFailedCause(log: LivePurchaseLog): { code: string; message: string }`-ish (name/signature yours): scans `log.registration_response?.attempts` last-to-first, returns the `error` of the first attempt whose `raw_reply` parses through `parseRegistrationStatus` to `state === 'failed'`; `parseRegistrationStatus` errors are skipped (not thrown).
- New function `failedOutcome(siteId: string, halt: DomainPurchaseHalt): SiteOutcome` building `{ site_id, result: 'failed', code: halt.code, message: halt.message, context: halt.context }`.
- Stale `failed` branch in `runPurchase` (~line 371): replace the throw with a locally built `DomainPurchaseHalt('CF_REGISTRATION_REJECTED', <message>, { site_id, domain, error_code, _purchase_run_id })` then `siteOutcomes.push(failedOutcome(site.site_id, halt))` and continue (fall through, not `continue` the loop early beyond the site). Message: `The last recorded registration run for <domain> failed and the log was not superseded. <code + message, whichever non-empty, or 'cause not recorded in this log'>. Next: review the cause, move 08-domain/purchase_log.json to 08-domain/superseded-<domain>-<utc>.json, rerun.` — tests assert substrings only (`billing_auth_failed`, `Failed to charge your payment method`, `cause not recorded`, `08-domain/superseded-`), but it must be a real sentence with no empty bracket.
- Catch block: both `siteOutcomes.push({ site_id, result: 'failed', ... })` sites go through `failedOutcome`.
- `NETWORK_INCOMPLETE` aggregate: one builder for the `site_halts` line and its embedding in `halt.message` — `<site>: <code> (<error_code>)` when `outcome.context.error_code` is a non-empty string, `<site>: <code>` otherwise.
- Do not touch `classifyCloudflareError`, `cloudflareErrorToHaltCode`, `cfApiRequest`, the log schema, or any other file (D9).

## 5. Do-not, reasons and exceptions

- Do not add `CF_REGISTRATION_PENDING`, `CF_REGISTRATION_ACTION_REQUIRED` or any other code to `RUN_SCOPED_HALTS`: they stay site-scoped (lock C2, plan D9). No exception.
- Do not write or edit tests: a planned test that is wrong or stays red returns a mismatch with the failing output, never a test fix.
- Do not add retry/fallback for a POST-level decline: unproven shape, named exclusion (decline-report Q2).
- Do not widen `SiteOutcome`/`LivePurchaseLog` types or add log fields.
- Do not touch `test/`, `libraries/`, `subroutines/` or files outside the owned path: unit U2 owns the two subroutine docs in parallel.
- Mismatch return is the exception to every exclusion above: name the conflicting requirement, evidence, smallest brief correction.

## 6. Ordered steps

1. Install deps in the worktree: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Read `settleOutcome`, the catch block, the aggregate and DS tests; edit `purchase-domains.ts` per section 4 (criteria 1–9).
3. Run section 7 commands; iterate until green (criteria 1–10).
4. Commit on the detached HEAD, message `decline-stop U1: fresh workflow failed stops the run, stale failed log reports its cause`. No test file is touched, so no `Test-Change:` trailer.

Advisory size: 1 file, under ~15 turns.

## 7. Commands

Targeted (run from the worktree root):

- `bun test --isolate -t "DS|workflow failed writes failed" ./.claude/skills/dev-cf-domain-purchase/test/purchase-domains.test.ts`
- `bun test --isolate ./.claude/skills/dev-cf-domain-purchase/test/purchase-domains.test.ts` (regression: whole file, all must pass except none)
- `bun run test:cf-domain-purchase` (fixtures + all three test files)

## 8. Done-when, evidence and report

All DS tests, the edited C4 and the rest of the file green; `bun run test:cf-domain-purchase` green; commit id returned. Keep output through `akrogon run-check --name <label> -- <cmd>` and cite `check <label>: <exit> <path>` lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
