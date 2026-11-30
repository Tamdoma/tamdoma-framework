# gate-token-proof implement report

Implement slot A, one pass. Mode: delegated workers in two waves (wave 1: U1 alone as the prerequisite; wave 2: U2 + U3 in parallel).

Base at refresh: `141061cc2e0209c6e3736220cd2e8ef2651976f1` (fetch + rebase before wave 1; prior base `a1eaa34974` at pass start, test-only commit re-created by rebase as `8a87d4c4bf`).

Committed head: `1d53c72ec3e9094aff5fe77b354966dc0df15f4c` (branch `gate-token-proof`).

## Changed files and reasons

Product changes in three worker commits, cherry-picked onto the lane and rebased:

- `1005c39443` (U1, brief-1) token lifetime, probe verdicts, prove record write:
  - `.claude/skills/dev-cf-workers-deploy/scripts/libraries/access-gate.ts` — D1: `TOKEN_DURATION = "8760h"` passed to `createAccessServiceToken`, app inputs keep `SESSION_DURATION` `"24h"`; D2: `satisfied` requires `check.status < 400` for authed passed expectations; D3: authed probe for allow path exactly `/_emdash/api` requests `/_emdash/api/health`; D4: `proveGate(record, credentials, recordPath, deps?)` writes the record through `writeGateRecord` before returning, halt writes nothing.
  - `.claude/skills/dev-cf-workers-deploy/scripts/run-access-gate.ts` — D5: passes `recordPath` to `proveGate`, redundant post-prove `writeGateRecord` and import deleted.
- `2d88eefac3` (U2, brief-2) recovery requires `--registry`:
  - `.claude/skills/dev-build-emdash/scripts/launch-core.ts` — D5: `LaunchDeps.proveGate` gains `recordPath`, `runLaunch` passes it; D6: `parseArgs` refuses `--recover-gate-close` without `--registry` (USAGE, exit 2), `discoverSiblingRegistry` and `REGISTRY_SIBLING_NAMES` deleted, `defaultDeployPlaceholder` input requires `registryPath`, both fallbacks deleted.
  - `.claude/skills/dev-build-emdash/scripts/spine.ts` — replay stub accepts the `recordPath` parameter, behavior unchanged.
  - `.claude/skills/dev-build-emdash/subroutines/launch/gate-close-recovery.md` — D7: `registry_path` required input, `--registry <registry_path>` in the command.
- `1d53c72ec3` (U3, brief-3) upgrade prove passes its gate record path:
  - `.claude/skills/dev-build-emdash/scripts/run-upgrade.ts` — D5: `UpgradeDeps.proveGate` gains `recordPath`, the prove call passes `ctx.gateRecordPath`.

No test files changed during implement (planned tests are from the plan-time commit `8a87d4c4bf`); no `Test-Change:` trailers owed. Docs: only the plan-named `gate-close-recovery.md`; the plan's audit found no other consumer of the changed surfaces, and no `AREA.md` references `proveGate` or the recovery flags.

## Commands run and results

Criterion proofs after the final refresh, on head `1d53c72ec3`:

- `akrogon run-check --name final-criteria-proofs -- bun test --isolate --timeout=60000 ./.claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts ./.claude/skills/dev-build-emdash/test/route-cli.test.ts ./.claude/skills/dev-build-emdash/test/upgrade.test.ts ./.claude/skills/dev-build-emdash/test/launch-recovery.test.ts ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts ./.claude/skills/dev-build-emdash/test/launch-preflight.test.ts` → 159 pass, 0 fail (15.89 s). `check final-criteria-proofs: 0 implementation/check-final-criteria-proofs-1795889612682-3737834.log`. This covers crit1-token-duration, crit2-probe-verdicts, crit3-prove-record (access-gate.test.ts, 34 tests) and crit4-recovery-registry (route-cli.test.ts, 23 tests) in one run.
- Per-unit lane verifies during cherry-picks: `check u1-lane-verify: 0 implementation/check-u1-lane-verify-1795888795033-3147212.log` (access-gate 34 pass), `check u2-lane-verify: 0 implementation/check-u2-lane-verify-1795889162712-3279264.log` (route-cli 23 pass), `check u3-lane-verify: 0 implementation/check-u3-lane-verify-1795889577701-3687416.log` (upgrade 31 pass). Worker-local runs: `check u1-access-gate: 0 implementation/check-u1-access-gate-1795888760272-3141990.log`, `check u2-route-cli: 0 implementation/check-u2-route-cli-1795889090083-3253191.log`, `check u2-launch-suites: 0 implementation/check-u2-launch-suites-1795889095391-3266385.log`, `check u3-upgrade: 0 implementation/check-u3-upgrade-1795888947742-3208935.log`.
- `akrogon verify` in the leaf worktree on committed head `1d53c72ec3`: setup 0, cheap 0, receipt `verify leaf 1d53c72ec3e9094aff5fe77b354966dc0df15f4c: green`; logs `implementation/check-setup-1795890026850-3856766.log`, `implementation/check-cheap-1795890047184-3856766.log`. Wall time ~2.4 min (setup + cheap lane).

No paid sessions used (no paid need; all proofs are stubbed local tests). No known-red commands: nothing red remains inside the leaf's surfaces.

## Pre-existing red found and filed

`bun test --isolate ./.claude/skills/dev-build-emdash/test/spine.test.ts` (run voluntarily to sanity-check the spine.ts stub signature) fails in the conversion stage's crawl-compare step, before any gate code runs, with `COMPARE_MISMATCH` on headings. Retried once: same failure (`check spine-retry: 1 implementation/check-spine-retry-1795889697719-3751544.log`); reproduced identically on the merge-base commit `141061cc2e` in a detached worktree (`check spine-base-probe: 1 implementation/check-spine-base-probe-1795889743481-3770678.log`), proving no cause in the leaf's diff. Filed as https://github.com/Tamdoma/tamdoma-framework/issues/941. It is outside the leaf's `checks` (the cheap lane is green) and blocks nothing in this leaf. No prior covering issue was found.

## Refresh record

- Pass start: branch rebased from base `a1eaa34974` onto `origin/main` `51cdfabfa5` (test commit became `2e89ae62bf`).
- Implement end: branch rebased onto `origin/main` `141061cc2e` (prior head pre-rebase: `c5ad4158aa`+cherry-picks; new head `1d53c72ec3`). No conflicts. All criterion proofs and `akrogon verify` ran after this refresh on the final head, so no earlier green was carried over.

## Worker wave record

Wave 1: U1 in worktree `gate-token-proof-u1` (brief-1.md), commit `ac6796f5` cherry-picked, worktree removed. One transient hiccup: the first `u3-lane-verify` run-check produced no `check` line because the invoking shell command hit the 300 s tool timeout while the system was under load (parallel worker spawns); inspection of `/tmp/akr-run` and the leaf folder showed no capture pair and no partial state (the run never started its test phase), the same command was rerun successfully and printed its line, so no cleanup discovery applied and the re-run is the evidence.

Wave 2: U2 in `gate-token-proof-u2` (brief-2.md), commit `71b580b4` cherry-picked; U3 in `gate-token-proof-u3` (brief-3.md), commit `47c7e7dc` cherry-picked; both worktrees removed after their lane verifies went green. No conflicts on any cherry-pick; no mismatch returns from any worker.

## Lesson application

Active lesson from #904 (parent-session sequential-key reads) is part of this leaf's input: its mechanism is in the route-cli helpers this leaf deletes, but the lesson's named mechanism (the discover-candidates loop) is a different surface (the herdr reader), so no in-diff application is claimed; the active line stays. No new reusable lesson found.

## Done-criteria evidence map

1. Token duration 8760h / app sessions 24h — `openGate worker plan creates the token then one worker app` in access-gate.test.ts, green.
2. Authed probes fail proof on 401/403/404 and on the Access 302 — the four named tests in access-gate.test.ts, green (D2 + unchanged Access-redirect detection).
3. `/admin` and `/api/health` probed authed, no `/api` authed — `proveGate paths plan checks allow gated, bypass and public pass, authed pass`, green.
4. prove writes the record with proofs.prove and no close — `proveGate writes the record file with proofs.prove and no close before returning`, green; halt-writes-nothing covered by the existing ACCESS_PROOF_FAILED tests.
5. prove run again has no leftover record write — the existing `check full run` suite in access-gate.test.ts (runCheck no longer writes) plus upgrade tests green.
6. Recovery refusal without --registry exit 2 naming it — route-cli subprocess test green.
7. Recovery read is exactly the --registry registry — `route-cli recover-gate-close placeholder deploy reads the --registry registry` with wrangler-env-capture assertions, green.

## Known limitations

- Existing open gates and leftover tokens on consumer state are untouched by design (accepted residue).
- An authed non-Access 3xx still counts as passed under the locked authed rule (design-accepted).
- The upgrade flow passes its prove write through `ctx.gateRecordPath`; when an upgrade plan carries no gate hook the prove call is not exercised (unchanged behavior).
- spine.test.ts is red on the base for an unrelated conversion defect (filed #941); spine.ts's replay-stub signature change is covered by compile-time use in launch flows but the spine end-to-end suite cannot currently prove the full flow (pre-existing).

## Unverified criteria

None.
