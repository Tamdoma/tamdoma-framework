# Review A — launch-recovery

Base: `b996684fc` · Reviewed head: `34d6b2228` · `git diff b996684fc..HEAD` inspected in full (13 files, +2283/−125).

## Verification evidence

- `check test-launch-recovery-green2: 0` — 19 pass.
- `check test-launch-sequence-green2: 0` — 33 pass.
- `check test-placeholder-worker-green2: 0` — 1 pass.
- `check test-route-cli-rebased: 1` — 19 pass, 1 red: `route-cli launch writes launch.json on stubbed success`. Same test red on the clean base (stash-verified in implement, same failing name `LIVENESS_HTTP_ERROR`); no cause in this diff — known-red, accepted.
- `check cheap` via `akrogon verify` on 34d6b2228: green.
- Live: `check live-launch-recovery: 1` — the single grant-bounded run (probe-20261018-launch-recovery-1) forced the wound state and the recovery correctly refused the unsafe close; it also exposed the scriptName defect repaired in 34d6b2228. C5/C6 live proof absent, accepted by operator O1 (recorded in `implementation/report.md`).
- Note: running the four test files in one `bun test` process cross-contaminates (`Bun.spawn` monkey-patch in launch-sequence); per-file runs are the evidence shape.

## Doc/index check

`gate-close-recovery.md` rewritten to the new contract; its steps match the implemented order (placeholder → serving read → probes → triggers → builds → re-read → close → config drop). `SKILL.md` row updates match. No `AREA.md` files in the diff. Live script's cleanup order matches `readiness.yaml`.

## Findings

### F1 (Fix) — probes fetch the re-read config URL, not the gate's guarded URL

`recoverGateClose` sets `siteUrl = config.worker.workers_dev_url` (launch-core.ts ~1057) and `assertRecoveryProbesInert` probes it. The surface the open gate actually guards is `record.plan.baseUrl` — the value frozen at `openGate` and the same field `proveGate` used.

- Realistic source: an operator edits `deploy.yaml` between a crashed launch and running `--recover-gate-close` (the normal debugging loop this feature serves). Any other writer of `workers_dev_url` also diverges it.
- Consequence today: recovery probes a surface the gate does not guard. If that surface answers inert while the still-gated site does not, the chain closes the gate having never probed the guarded site — an unsafe close that reports success. Diverged the other way it fails closed, which is safe but still wrong behavior.
- Criterion hit: C3/C5 — the close is only proven safe for the URL the gate actually guards. `record.plan.baseUrl` is in scope on worker-kind plans (`workerGatePlan` writes it).
- Repair: probe `record.plan.baseUrl` instead of `config.worker.workers_dev_url`; the record is the authority for what the gate guards, and it removes a second config read from the proof path.

### N1 — unproven API steps surface as DeployHalt codes, not LAUNCH_RECOVERY_UNSAFE

`listWorkerTriggers`/`listWorkerBuilds`/`deleteBuildTrigger` and `listDeployments` (inside `assertPlaceholderServing` the read is wrapped, but the trigger/build reads are not) halt with their own codes on API errors. Still fail-closed; the "any unproven step throws LAUNCH_RECOVERY_UNSAFE" contract is only approximate. Deferred: behavior is safe today; promoting would need a wrapper asserting the code.

### N2 — unused `launchData` binding

`recoverGateClose` line ~1032 reads `launch.json` into `launchData` and never uses it (the bringup-state check was removed when the chain became unconditional). Harmless dead read.

### N3 — defaultDeployPlaceholder re-reads config+registry

`cliMain` builds the dep with `deployConfigPath`/`registryPath`, then `defaultDeployPlaceholder` re-reads and re-validates both files the caller already parsed. One extra file pair per recovery; trivial cost, noted for DRY.

## Test-Change trailers

`git log b996684fc..HEAD` carries trailers for `launch-recovery.test.ts` (fixture artifact_authority — schema requires it), `launch-sequence.test.ts` (paths-kind rewrite — worker records now always prove), `route-cli.test.ts` (stub models real post-deploy list), `access-gate.test.ts`/`emdash-profile.test.ts` (new CfRestClient stub methods). Each cites a real source; no expectation weakened. (A-slot note: B also lists these; recorded for completeness.)

## Verdict

**fix** — F1 only; N1–N3 ride along as deferred.
