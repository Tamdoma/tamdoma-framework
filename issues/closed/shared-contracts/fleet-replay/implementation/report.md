# Report: fleet-replay (implement, slot A, serial-solo)

## Base and head

- Base: `eca46b05d` (origin/main; branch already current, refresh rebase a no-op).
- Test commit: `e613a712a` (amended plan.synthesis commit, all `Test-Change:` trailers).
- Product head: `f3b44f420`.

## Changed files and reasons

- `.claude/skills/admin-emdash-fleet/scripts/libraries/fleet-runner.ts` (new): `createFleetRunner` wraps `createWranglerRunner`; one memoized `assertWranglerVersion(emdashWranglerPin(), projectRoot)` promise gates the runner's first call, per D1.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts`: `emdashWranglerPin` exported (D2).
- Nine entrypoints (`run-setup`, `run-register`, `backup-site` ×2, `run-restore-drill` `runner` + `deployRunner`, `health-site`, `run-watch-install`, `run-alert-test`, `write-heartbeat`, `write-health-heartbeat`): `createWranglerRunner(` → `createFleetRunner(`.
- `.claude/skills/admin-emdash-fleet/test/run-backup.test.ts`: fixture wrangler shim answers `--version` with the pinned 4.143.1 — the real child CLI now runs the pin check against it. `Test-Change:` trailer in the product commit.

## Commands run and proof results

- `akrogon run-check --name criterion-1-pin-check -- bun test ./.claude/skills/admin-emdash-fleet/test/wrangler-pin.test.ts` on `f3b44f420`: `check criterion-1-pin-check: 0` — 8/8 pass. Covers C1 (missing binary → `WRANGLER_NOT_INSTALLED`, mismatch → `WRANGLER_VERSION_MISMATCH`, read-only gated, second root re-checks = worktree case, only `--version` in argv log), the D7 wiring scan (deliberate-break tripwire), the C2 recording-missing break and the C5 verbatim/mutation proofs. Log: `implementation/check-criterion-1-pin-check-1792152822002-466136.log`.
- `akrogon run-check --name criterion-2-recorded-answers -- bun test ./.claude/skills/admin-emdash-fleet/test/` on `f3b44f420`: `check criterion-2-recorded-answers: 0` — 263/263 pass. Covers C2 (every argv answered from `emdash/` recordings in every fleet test), C3 (new FK-order test inside `restore-drill.test.ts`: recorded exit-1 "no such table: main.media_folders" → `EMDASH_RESOURCE_CREATE_FAILED` + full cleanup), C4 (locked delete get read-back, absent-get absent). Log: `implementation/check-criterion-2-recorded-answers-1792152827745-466251.log`.
- `akrogon verify` on `f3b44f420`: `verify leaf f3b44f420e75557ca0d4c1f631d2f49ad13c6aa8: green` (`verify cheap: 0`, log `implementation/check-cheap-1792152867629-467757.log`). Wall time: minutes.

## During-implementation findings

- The run-backup static-rollback tests spawn the real `backup-site.ts` child; the pin check runs there for real and failed `WRANGLER_NOT_INSTALLED`→mismatch until the fixture shim answered `--version`. Fixed by the shim addition (Test-Change-cited). This also exercised C1 end-to-end: a real child process now halts on the pin before any r2 argv.

## Criterion coverage

- C1: proven by `wrangler-pin.test.ts` (shim argv log proves no argv precedes the check; worktree = second runner instance) plus the D7 scan refusing bare `createWranglerRunner` in `scripts/`.
- C2: proven by the rewritten suite green; unrecorded argv fails `recording-missing` (asserted).
- C3: proven by the new restore-drill test on `p3-d1-execute-fk-order`.
- C4: proven by setup/backup-store/restore-drill recorded-answer cases.
- C5: proven by verbatim and mutation-isolation assertions in `wrangler-pin.test.ts`.

## Known limitations

- C1 is proven at the factory + argv-log boundary plus the D7 production-source scan, not by spawning each entrypoint (entrypoints need real registry/config); documented in plan.md.
- `p3-d1-execute-fk-order-escalated`, `p3-d1-export-fts5`, `p3-kv-create-denied`, `p3-deploy-missing-session*` and `p3-secret-put` have no fleet caller and are unused by the fleet worlds.
