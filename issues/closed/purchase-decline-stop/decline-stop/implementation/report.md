# Implementation report: decline-stop

Base `5ea2048d4a`, head `7201e4c258` (branch `decline-stop`, 3 commits over base).

## Commits

- `72bf649ef2` plan criterion tests DS1–DS8 + `statusFailedEnvelope`, C4 reconcile expectation → `CF_REGISTRATION_REJECTED` (plan pass, `Test-Change:` trailer).
- `d39ddf17b1` U1 `scripts/purchase-domains.ts`: `CF_REGISTRATION_REJECTED` joins `RUN_SCOPED_HALTS`; `settleOutcome` fresh message carries domain, verbatim code/message, not-run clause, superseded step; `readFailedCause` + `failedOutcome` added; stale `failed` branch records a site-scoped outcome and continues; `site_halts` prints ` (error_code)` only for a non-empty code.
- `7201e4c258` U2 `subroutines/phases/per-site.md` step 3 + `per-network.md` `## Halts` rewritten to the new behavior.

Delegation: wave 1 ran U1 (worker `sa-1`, worktree `decline-stop-u1`, commit `f0001200ea`, cherry-picked clean as `d39ddf17b1`) and U2 (worker `sa-2`, worktree `decline-stop-u2`, commit `81603b054c`, cherry-picked clean as `7201e4c258`); both worker worktrees removed.

## Refresh

`git fetch origin` + `git rebase origin/main`: branch already current at base `5ea2048d4a`; no move, `AKROGON_BASE` unchanged.

## Proofs (all on head `7201e4c258` unless noted)

- Criterion 1 — `bun test --isolate -t "DS|workflow failed writes failed"`: DS1 + C4 pass. `check impl-ds-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/purchase-decline-stop/decline-stop/implementation/check-impl-ds-tests-1794654589127-257633.log`
- Criterion 2 — same command, DS2 pass (same log).
- Criterion 3 — same command, DS3 + DS4 pass (same log).
- Criterion 4 — same command, DS5 + DS6 pass (same log).
- Criterion 5 — same command, DS7 + DS8 pass (same log).
- Regression — `bun test --isolate` whole file: 46 pass / 0 fail. `check impl-file-full: 0 .../check-impl-file-full-1794654594623-258257.log`
- Skill suite — `bun run test:cf-domain-purchase`: fixtures + 67 pass / 0 fail. `check impl-skill-suite: 0 .../check-impl-skill-suite-1794654596592-258551.log`
- Criterion 6 — doc text quoted (`check impl-doc-quote: 0 .../check-impl-doc-quote-1794654598241-259051.log`):
  - `per-site.md` step 3: "A `failed` log for this site halts that site `CF_REGISTRATION_REJECTED` naming its `_purchase_run_id` and the recorded cause; the run continues to the next site. The log stays until the operator moves it to `08-domain/superseded-<domain>-<utc>.json`; the command performs no automatic supersede."
  - `per-network.md` Halts: "Site-scoped halts (availability, caps, log conflicts, workflow outcomes that are not a fresh `failed`) … A `failed` log from an earlier run is site-scoped. Run-scoped halts (`PURCHASE_LEGACY_CONTRACT`, `PURCHASE_APPROVAL_MISSING`, `PURCHASE_APPROVAL_STALE`, `PURCHASE_LOCK_HELD`, `PURCHASE_LOG_INVALID`, `PURCHASE_LOG_MISSING`, `PURCHASE_LOG_OCCUPIED`, `PURCHASE_COST_UNKNOWN`, `CF_BILLING_CURRENCY_MISMATCH`, `NETWORK_TOTAL_SPEND_CAP_EXCEEDED`, `SATELLITE_ILLEGAL_SITE_TRANSITION`, `PURCHASE_CAPS_MISSING`, `CF_REGISTRATION_REJECTED` when the run reads a workflow `failed`) stop the run; rerun after the named fix. A declined charge reports `CF_REGISTRATION_REJECTED` with Cloudflare's error code."
- `akrogon verify` on `7201e4c258`: green (receipt `verify leaf 7201e4c258…: green`).
- Worker-side: `bun run hooks:typecheck` clean (`check typecheck: 0 .../check-typecheck-1794654563165-254073.log`, U1 worktree, same file content).

## Commands, kept output

All runs through `akrogon run-check`; logs under `<leaf>/implementation/` as cited above. No slow runs; every command ran in seconds.

## Known limitations

- A POST-level decline with no workflow (no recorded reply has that shape) stays `CF_REGISTRATION_PENDING` and the run continues — named unproven in the design; DS7 pins the pending path, DS8 the failed-read stop.
- The `error` fragment shape (`billing_auth_failed` / "Failed to charge your payment method") is quoted from #628 intake, unverified against a live envelope; the recorded succeeded envelope and existing parser accept it (readiness proof).

## Unverified criteria

None — all six done-criteria carry passing proof above.
