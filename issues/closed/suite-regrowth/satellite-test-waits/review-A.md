# Review A — satellite-test-waits (initial, blind)

Base: `4884e34cb76ed56c8a84560a7ba3d958ba8fdd50`. Reviewed head: `f07950eb54bb5004c8b6d571eaa77ab0d8af2380` (two commits: `214c46546f` tests, `f07950eb54` seams). Diff reviewed end to end (`git diff 4884e34cb7..HEAD`, 8 files, +141/−76).

## Verification evidence

- `akrogon verify` on the reviewed head: **green** (checks `cheap`), receipt in `implementation/`.
- Criterion logs under `implementation/`: four fault reds (`impl-timeout-fault-red`, `impl-silent-fault-red`, `impl-launch-fail-fault-red`, `impl-dilutor-fault-red2` — the correctly-captured rerun after the first run's pipe masked exit 1), changed-tests green (`impl-changed-tests-green`), defaults green (`impl-defaults-green`), caller grep empty (`impl-caller-grep`), one `fontFixtureSite` call site (`impl-build-count`), file + solo greens (`impl-private-browser-after`, `impl-solo-c3-*`), and before/after timings including both suite solos.

## Criterion walk

- **C1 reds**: each wait-changed test was shown red once against a fault in the guarded behavior on this branch's code, with the behavior each red proves recorded in the report. The faults were real edits to the guarded mechanism (reply misdelivery, pending-resolve-on-retire, skipped `removeBrowserRuntime`, dropped `timeout` retryability), each reverted after the run. Met.
- **C2**: `OP_TIMEOUT_MS`/`LAUNCH_TIMEOUT_MS`/`DILUTOR_TIMEOUT_MS` exported and value-checked (30000/15000/20000); grep shows zero callers outside the two libraries and the three test files; defaults unchanged. Met.
- **C3**: one `fontFixtureSite` call site in `beforeAll`, `afterAll` cleanup; all six tests green file-wide and each green solo. Met.
- **C4**: all four wait-shortened tests lower (34→5.4, 30→3.2, 31→10.0, 41→1.1 s); private-browser file 99.9→82.7 s; font build share ~0.3→0.4% recorded; both suite totals recorded (audit 5m31→3m03, network 5m37→5m48, +3% — recording-only per criterion wording, and the leaf's only file in that suite is itself faster; report's variance explanation is reasonable).

## Doc and contract check

- `dev-render-satellite` SKILL.md:150 and kit/quickref.md:15 claim "runPerSite is called unmodified / never edited". Read in context this is the render path's usage rule — `render-sites.ts:1002` still calls `runPerSite(handoff)` unchanged and the added parameter is optional. The claims remain true for the behavior they describe; no documented behavior changed.
- `check-dilutor-liveness.md` describes "a timeout per attempt" with no value pinned; default behavior unchanged.
- No `AREA.md` in the diff.
- `.d.mts` `bcOk` changed `Promise<void>` → `Promise<string>`: the implementation always returned `r.stdout`; correcting the declaration on the touched line is sound and widens nothing for existing callers (`Promise<string>` is assignable where `Promise<void>` was awaited). `Test-Change:` trailers on the test commit cite source and reason as required.

## Judged and dismissed

- C1 scope for the five private-browser tests: their setup changed (shared fixture), their assertions did not. Any product fault they guard remains reachable through the same assertions, and the sharing fault class (state mutation across tests) is the one the change could introduce — covered by read-only verification plus each test green solo and file-wide. A demand for five product-fault reds would test nothing the share could break. No finding.
- Session bound pinning (`session.opTimeoutMs` set at creation; later calls' `opts` apply only to their own request timer, `opts?.opTimeoutMs ?? session.opTimeoutMs`): with no `opts` callers in production and test runtimes per-`mkdtemp` unique, there is no reachable path where a session pinned at one bound serves a caller expecting another. Documented in code and report.
- `test:satellite-network` +10 s: recording-only; the leaf's contribution (the private-browser file) is faster after.

## Nits

- **N1**: `run-fixtures.ts` failure string `fail('injected probe bound applied')` fires when the bound did *not* apply (elapsed ≥ 15 s) — it already displayed that way in the plan-time unseamed red run. Deferred: only visible on an already-red run; a red outcome is still achieved. Promotes to a Fix if a real regression is misdiagnosed by the wording.
- **N2**: `closeSession` uses `(session.opTimeoutMs ?? OP_TIMEOUT_MS)` where the `??` is unreachable — every session literal sets the field. Deferred: dead fallback with no consequence today. Promotes only if the literal ever loses the field while the fallback survives.

## Verdict

`nits` — no Fix-class findings. Requesting `merge`.
