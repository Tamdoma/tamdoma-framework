# Implementation report: preflight-before-spend

Base `42c14b81ff` → head `b49b86a1df` (rebased onto `origin/main` 42c14b81 at pass start; no conflict). Mode: subagents, one wave, two workers (disjoint owned paths).

## Changed files and reasons

- `scripts/purchase-domains.ts` (U1, `c4494712`): `RunPurchaseOptions.earlyCheck` seam defaulting to `(input) => checkEarlyDomains(input, { fetcher, expectedCurrency: approval.currency })`; preflight block inside the lock `try` before the site loop — pending-`new` predicate over `workSet`, `PURCHASE_CAPS_MISSING` → seam call → `EARLY_CHECK_FAILED` (problems joined via `earlyCheckProblemLines(..., 'manual')`) → verified→`PurchaseTotalSelection[]` via `accountFor` (`PURCHASE_ACCOUNT_UNASSIGNED` on a missing entry) → `assertPurchaseTotalsWithinCaps(selections, sumPriorSpend(networkRoot, ledgerSiteIds, approval.currency), caps)`; every `DomainPurchaseHalt` in the block fills `site_outcomes` `not_run` for the whole work set. `EARLY_CHECK_FAILED` not in `RUN_SCOPED_HALTS`. Site loop untouched (D5).
- `libraries/domain-purchase-core.ts` (U1): `MULTI_ACCOUNT_PREFLIGHT_PARTIAL_FAILURE` removed from `HALT_CODES`.
- `test/run-fixtures.ts` (U1): same code removed from the expected list.
- Deleted (U2, `988f86f0`): `subroutines/validation/preflight.md`, `data/empirical-verification-decisions.json`, `data/empirical-verification-decisions.schema.json`.
- `SKILL.md`, `kit/quickref.md`, `subroutines/phases/per-network.md`, `subroutines/connectors/cf-zone-resolve.md` (U2): catalog row, checklist line and empirical-startup sentence removed; Step 1 / Approval-And-Spend / purchase-command list now name the code step; Halts paragraph notes `EARLY_CHECK_FAILED` thrown before the loop with `site_outcomes` filled.
- `.claude/hooks/tests/validate-handoff-schema.test.ts` (U2): `LEAF_DECLARED_INPUTS` row removed (Test-Change trailer).
- `test/purchase-domains.test.ts` (`3a47d82f` planning + `b49b86a1` corrections): PB1–PB4 tests and seam plumbing committed at planning; A-side corrections at implement — see below.

## Worker returns folded

- U1 (`preflight-before-spend-u1`, commit `3bab7c26` → cherry-picked `c4494712`): code + two file edits; returned 3 mismatches on committed tests, all resolved by A below. Checks cited: `check pb-suite: 1` (49/3), `check run-fixtures: 0`, `check skills-typecheck: 0`.
- U2 (`preflight-before-spend-u2`, commit `f7e9ce9b` → `988f86f0`): deletions + prose; `check u2-validate-handoff: 0` (305 pass), `check u2-grep-preflight: 1` (clean), `check u2-grep-strings: 0` (two hits were U1-owned files, gone after merge).

## A-side test corrections (exception: wrong expectations in committed tests)

`b49b86a1` with `Test-Change:` trailer, three edits:

1. PB2a expected 1 domain-check call; `checkEarlyDomains` POSTs once per assigned account and the fixture assigns the two sites to two accounts → corrected to 2 (real source: `checkEarlyDomains`'s per-account batching in `early-check.ts`).
2. C4 `domain_ready`-ahead fixture log carried no `approval.registration_cost`; production's `writeLivePurchaseLog` always writes it on the fresh path and `spendFromPurchaseLogRecord` exempts only `domain_ready`+`zone.branch: 'adopted'` — corrected fixture to the producible shape. Same for C5's `registered`/`registering` occupied logs. Without it `sumPriorSpend` correctly halts `PURCHASE_COST_UNKNOWN` before `PURCHASE_LOG_OCCUPIED`, which is the leaf's deliberate ordering shift.

## Proof results (command — head — result)

- Criterion 1 (PB1): `bun test --isolate purchase-domains.test.ts` — `b49b86a1` — PASS (`check pb-suite-fix1: 0`, 52/52). Red at planning: `check pb1-red: 1` (`expected halt EARLY_CHECK_FAILED`).
- Criterion 2 (PB2a/PB2b): same file — PASS. Red at planning: `check pb2a-red: 1` (total_cost 91.17 not 102.34), `check pb2b-red: 1` (no halt).
- Criterion 3 (PB3): same — PASS. Red at planning: `check pb3-red2: 1` (first call was reconcile GET).
- Criterion 4 (PB4): same — PASS. Red at planning: `check pb4-red: 1` via temporary unconditional-seam edit (counter read 1), reverted.
- Criterion 5: `check pb-greps: 0` — both greps empty (`MULTI_ACCOUNT_PREFLIGHT_PARTIAL_FAILURE`, `empirical-verification-decisions`, `validation/preflight` under the skill); `check u2-validate-handoff: 0` (305 pass) at `988f86f0`.
- `test:cf-domain-purchase` constituents: purchase-domains.test.ts 52/52 (`check pb-suite-fix1: 0`), run-fixtures.ts 26/26 (`check run-fixtures-final: 0`), other files unaffected.
- `akrogon verify` — run `1288c842-45b6-4bf9-b429-7eb3a0a1d7ed`, head `b49b86a1df`, scope leaf — `cheap` (`bun run framework:verify:cheap`) exit 0, wall 22.5 s (`check-cheap-1795515889041-2978873.log`).

## Commands kept

`check pb-suite-after-u1: 1` (49/3 — the three mismatches, pre-correction), `check pb-suite-fix1: 0` (52/52), `check run-fixtures-final: 0`, `check pb-greps: 0`, `check pb-red-suite: 1` (48/4 red at planning), `check pb1-red/pb2a-red/pb2b-red/pb3-red2/pb4-red: 1` (recorded at planning). Earlier ad-hoc `bun test` runs in this session were not wrapped before the rule was applied; all equivalent evidence exists in the cited kept logs. Wall times: every command under a minute except `akrogon verify` (22.5 s).

## Refresh

`git fetch origin` → rebased `42827a6b`… onto `origin/main 42c14b81` cleanly (1 commit replayed); `AKROGON_BASE: 42c14b81ff450f05d54aa2380710c246b172c46c`.

## Known limitations / unverified criteria

- Reconcile-runs read prior spend + totals upfront: a `PURCHASE_COST_UNKNOWN`/`CF_BILLING_CURRENCY_MISMATCH` log or a prior-spend breach now halts the run before loop processing, with all sites `not_run` — deliberate per the leaf's ordering (two fixture corrections above land on this).
- `EMPIRICAL_VERIFICATION_ACCOUNT_MISMATCH` kept (D9): not the banned string, not named by brief/design.
- No unverified criteria; no paid runs; no env names required (`akrogon status` showed no `Missing:` lines).

## Review-cycle repairs (check.fix, slot A)

review-B verdict `fix`: F2 was repaired by B (`c29bbb5232`, SKILL.md lock boundary); F1 was handed to A.

- F1 — `rebuildPurchaseIndex` in `finally` masked an in-flight halt: `45360ea7f1` added reproduction test PB5 at the managed CLI (`check pb5-red: 1`, `site_outcomes: []`), `0edd40faa1`→amended `2f6dfb803` captures the rebuild error and rethrows it after the try/finally only when no in-flight error exists (worker unit U3, brief-3; A amended to satisfy `lint/correctness/noUnsafeFinally` — a `throw` inside `finally` was rejected). `check pb5-green: 0` (53/53).
- `akrogon verify` — run `6b69deea-31e8-4f34-854c-f4ff3243e51f`, head `2f6dfb803`, scope leaf — `cheap` exit 0 (previously red on `0edd40faa1` due to that lint error).
- B's nits on A's N1/N2 stand as deferred doc polish; F2 boundary text verified against `purchase-domains.ts:304-313,351`.

## Review-cycle repairs round 2 (check.fix, slot A)

review-B re-check verdict `fix` with one new finding, F3: the F1 catch also swallowed a distinct index-rebuild failure (e.g. `EACCES` on `09-network/`) when an in-flight halt existed, leaving a stale index with no report.

- F3 — `2d24f9af9` added reproduction test PB6 (site-1 buys, site-2 `CF_REGISTRATION_REJECTED`, read-only `09-network`); red: `check pb6-red: 1` (only the registration halt surfaced). `aafcb66eb` merges the rebuild error into the in-flight error: into `context.purchase_index_error` + appended message on a `DomainPurchaseHalt`, into `.cause` on other `Error`s, and rethrown after the try/finally when no error is in flight. Green: `check pb6-green: 0` (54/54), `check f3-suite: 0` (26 fixtures + 89 tests), lint clean.
- `akrogon verify` — head `aafcb66eb`, scope leaf — `cheap` exit 0.
