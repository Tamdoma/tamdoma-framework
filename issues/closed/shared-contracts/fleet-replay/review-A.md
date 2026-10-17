# Review A: fleet-replay

- Base: `eca46b05d`. Reviewed head: `f3b44f420` (test commit `e613a712a` + product commit).
- Debate off: no positions/rebuttals expected.

## Evidence

- `check criterion-1-pin-check: 0` on head (`implementation/check-criterion-1-pin-check-1792152822002-466136.log`): 8/8 pass — missing binary → `WRANGLER_NOT_INSTALLED`, mismatch → `WRANGLER_VERSION_MISMATCH` with only `--version` in the argv log, read-only call gated identically, second runner instance (worktree root) re-checks, wiring scan refuses bare `createWranglerRunner(` outside `fleet-runner.ts`, `recording-missing` on unrecorded argv, verbatim + mutation-isolation proofs.
- `check criterion-2-recorded-answers: 0` on head (`implementation/check-criterion-2-recorded-answers-1792152827745-466251.log`): 263/263 pass on the rewritten replay worlds.
- `verify cheap: 0`, `verify leaf f3b44f420...: green` (`implementation/check-cheap-1792152867629-467757.log`).
- Diff inspection: `fleet-runner.ts` memoizes one `assertWranglerVersion(pin, projectRoot)` promise gating the runner's first call; all nine entrypoint sites plus `deployRunner(worktree)` route through it; `emdashWranglerPin` single-sourced. Fake mirrors the real contract (DeployHalt on nonzero exit with caller's failureCode; placeholder streams on exportToFile). Every respond world answers from recordings with explicit `case:` for ambiguous argv; fault cases are throws or `mutate` injections only. `run-backup.test.ts` shim answers `--version` with the pin — the real child CLI exercises the check end-to-end.
- Docs: `admin-emdash-fleet/SKILL.md`, `kit/`, `.claude/skills/AREA.md` describe no runner/version behavior. No documented behavior changed. No AREA.md in the diff.
- `Test-Change:` trailers present for all nine changed test files plus `run-backup.test.ts` in the product commit, citing stub recordings 2a/4a.

## Criterion check

- C1: proven at the factory boundary with argv-log evidence plus the production-source scan; the worktree case is the second-runner test. Per plan's documented limitation, entrypoints are not spawned individually — accepted, the scan is the uniform tripwire.
- C2: suite green on recorded answers; deliberate break (`recording-missing` on an unrecorded argv) asserted.
- C3: new drill test replays `p3-d1-execute-fk-order` → `EMDASH_RESOURCE_CREATE_FAILED`, all created resources removed and read-back-proven.
- C4: locked delete (exit 0) + surviving get read-back (`delete_refused: false, get_succeeded: true`); absent get decides gone in both setup and drill paths.
- C5: recorded bytes verbatim, injection confined to test-side mutation.

## Findings

- N1 (Nit): `ACCOUNT` in `wrangler-pin.test.ts` is `as unknown as ResolvedCloudflareAccount`. The pin-check path reads no account fields so the fixture is honest today; if `createWranglerRunner`/`createFleetRunner` later reads account fields the cast hides the drift at compile time. Deferred: no realistic source today (the exercised code path never dereferences the account). Promotes to a Fix if a required account field is consumed in a path the test exercises.

## Verdict

`ready`
