# Review A: account-access

Base `a050863d7`, reviewed head `bd6e56806` (commits `f4e86a3af` tests, `bd6e56806` product code).

## Evidence

- `git diff a050863d7...HEAD` read in full: `preflight/index.ts`, `shutdown-core.ts`, `preflight.md`, `shutdown.md`, `site-fixture.ts`, `deploy-core.test.ts`, `network-deploy.test.ts`, `shutdown-core.test.ts`, `package.json`.
- Kept check logs cited in `implementation/report.md` spot-verified: `check impl-shutdown: 0`, `check impl-deploy-full-2: 0` (46 pass), `check impl-network: 0` (8 pass, calls.jsonl shows zero whoami argv), `verify leaf bd6e5680...: green`.
- Live contract check: no `whoami` reference remains outside `test/` fakes and `data/recordings/` (design exclusion: pages-replay owns fake removal).
- `writeJsonAtomic` mkdirs its parent, so `deploy_error.json` lands under `09-deploy/` for the pre-preflight drift halt. In code the receipt compare precedes both `assertWranglerVersion` (the only wrangler spawn before upload) and the API read; the drift test proves `scriptsFetchCount === 0` plus `wrangler_invocations: []`, jointly covering "before the scripts read and before any wrangler call".
- Quota math byte-compared: `assertProjectQuota` body unchanged (projection, thresholds, `CF_ACCOUNT_PROJECT_LIMIT_PROJECTED`, return shape), now sync over a supplied list — matches plan D3.
- Envelope branch order verified: non-ok keeps quota-exhausted → `CF_ACCOUNT_QUOTA_EXHAUSTED`, else `WRANGLER_PROJECT_FAILED` + `{status}`; ok requires `success === true && Array.isArray(result)` — matches plan D2 and criteria 2–3.
- `Test-Change` trailers present on both commits touching existing test files; deleted fingerprint test is correctly justified (no second account source on the deploy path remains, per plan D7).
- `package.json` runner line adds `shutdown-core.test.ts`; the file's greens were run after the latest helper change (`bd6e56806` head), so no stale-proof gap.
- Docs: `preflight.md` and `shutdown.md` claims match the diffed behavior (access read, envelope semantics, dry_run semantics, receipt compare runs regardless). `quickref.md` and halt-code schema untouched — correct, no new code added.

## Findings

None at Fix bar. One observation, Nit-level:

- N1 — `plan.md` Interfaces listed `wrangler` in `runShutdownPreflight`'s input; the shipped signature drops it since no code path consumes it. The plan's wave description already said "D5" flexible call-site work, so this is a plan-text drift with no behavioral consequence. No action.

## Verdict

ready — all five done-criteria have green proof on the reviewed head, the diff matches plan D1–D7, and no Fix-grade defect found.
