# Review B: decline-stop

Date: 2026-11-14. Phase: check.review. Verdict: **ready**.

Base: `5ea2048d4a2170ef7393c92f84f90259ecc8f613`.
Reviewed head: `7201e4c258f17db816ca41ee1a7a4aafb929718e`.

## Findings

No Fixes, Nits or operator actions. Reviewed all four changed files against the brief, locked design, plan and implementation report. No code changes or commits made during review. No peer review read or peer contacted.

## Behavior and criteria

| Criterion | Review evidence |
|---|---|
| 1 | DS1 and changed C4 pass. `settleOutcome` writes `failed` before throwing; membership in `RUN_SCOPED_HALTS` stops the loop and records remaining sites `not_run`. DS1 checks one domain-check and one POST across three sites and the cause/step substrings. |
| 2 | DS2 passes. Reconcile reaches the same `settleOutcome`; site-2 receives neither a domain-check nor a POST. |
| 3 | DS3 and managed CLI DS4 pass. The stale branch records through `failedOutcome` and continues. Sites 2 and 3 register, site-1 receives no request, and CLI output preserves the aggregate code and outcome message. `readFailedCause` scans attempts backwards using the existing parser and returns the last failed read's error, including null. |
| 4 | DS5 and DS6 pass. Null error and absent failed attempt produce the required stale cause text and supersede step without a bracket. Fresh optional cause text omits empty parts. |
| 5 | DS7 and DS8 pass. The non-2xx POST path remains unchanged, with polling deciding pending versus failed. Pending remains site-scoped. |
| 6 | Read both affected route pages and the skill entry point through `docs/reference-index.md` and `.claude/skills/AREA.md`. The report quotes the changed statements. The documented run-scoped set matches the code, including `PURCHASE_CAPS_MISSING` and fresh `CF_REGISTRATION_REJECTED`; stale failed logs remain site-scoped and supersede is manual. |

The only other code mapper producing `CF_REGISTRATION_REJECTED` is called by `adoptExistingZone`, which this command does not call. The catch's two failure paths and the stale branch share `failedOutcome`. The aggregate builds its message and `site_halts` from the same string. Parser, POST classification, log schema and excluded workflow outcomes are unchanged. No `AREA.md` or lesson file changed.

## Verification

Read the cited saved outputs using `akrogon log`; no rerun needed because there is current complete evidence and no code change or unresolved concern.

| Evidence | Result |
|---|---|
| `implementation/check-impl-ds-tests-1794654589127-257633.log` | Exit 0, 9 pass: DS1–DS8 and changed C4. The broader `DS\|workflow failed writes failed` selector includes every planned criterion case under the same isolated runner. |
| `implementation/check-impl-file-full-1794654594623-258257.log` | Exit 0, 46 pass, 0 fail for the whole test file. |
| `implementation/check-impl-skill-suite-1794654596592-258551.log` | Exit 0, fixture checks and 67 tests pass, 0 fail, through planned `bun run test:cf-domain-purchase`. |
| `implementation/check-impl-doc-quote-1794654598241-259051.log` | Exit 0, both criterion-6 statements match the reviewed files. |
| `implementation/check-cheap-1794654621698-259325.log` | Configured cheap check exit 0. Leaf verify receipt `9551f2b4-99c8-43bc-a221-ff629dd76e38` records setup 0 and cheap 0 on the full reviewed head and tree `a84c905d322da9a0b9946cf29a7b659f211bb7d1`. |

Read the planning red logs for DS1/C4, DS2, DS3/DS4, DS5/DS6 and DS8. They fail on the old run halt or missing cause/summary behavior, then pass after implementation. DS7 passes on base, fails when pending is deliberately made run-scoped (`check-plan-red-ds7-tempedit-1794654413824-220988.log`), and passes after that edit is removed. The initial dependency-load failure was followed by setup and a completed behavioral red, so it is not used as bug evidence.

The test file's last commit is `72bf649ef2`; implementation proofs follow the product change and no later test/helper/fixture/config change invalidates them. The targeted proof ended before the docs-only final commit, which does not affect its inputs; the subsequent whole-file and skill-suite runs follow that commit. No planned case was skipped or disabled, and no proof-command correction is needed. No live or paid operations, grants, fixture cleanup obligations or unexplained covered launches exist in this leaf's artifacts or timing records. No reusable Nit requires a lesson entry.

## Test-Change audit

`src/test-files.ts` in the installed akrogon repository matches the existing changed test file. Exactly one trailer appears in base..HEAD, on `72bf649ef2a7c7321c666c6b6856a2a08b5fea2e`:

> Test-Change: .claude/skills/dev-cf-domain-purchase/test/purchase-domains.test.ts adds DS1-DS8 and statusFailedEnvelope; changes the C4 reconcile expectation to CF_REGISTRATION_REJECTED per brief done-criteria 1-2 and design signpost 3a

Accepted. Brief criteria 1–2 and design signpost 3a explicitly require the changed first-run reconcile expectation. The second-run stale-log expectation remains intact. New tests exercise `runPurchase` and the managed CLI rather than mocking the unit under review. No other existing test, assertion or recording is changed or deleted.
