# Implementation report: verify-false-reds

Base: `73294f72b9915dae27eb89e448225b5b0cc9eb3b` (`origin/main`, `AKROGON_BASE`)
Head: `ffb567b47cc734a6f32bb3ba7701ed4fc21ccbd7`
Mode: inline (serial-solo, no workers)

## Refreshes

- Pass start: fetched `origin`; branch already at `origin/main`, behind 0. No rebase, prior and new base/head unchanged.
- Before the first `akrogon verify`: fetched again; behind 0, ahead 3, `AKROGON_BASE` unchanged. No rebase.

## Commits

1. `c29362999b` test-run-isolation: scrub CLAUDECODE from rerun probe children
2. `aabf92c504` stop-excluded-worker: loop the stillness writer past a late stop start
3. `b4963c3a3f` capture drivers: take AKROGON_EVIDENCE as the default evidence root
4. `ffb567b47c` test-growth: reason file for the verify-false-reds census rise

## Changed files and reasons

- `.claude/hooks/tests/harness/test-run-isolation-helpers.ts`: `runPlainBunTest` deletes `CLAUDECODE` from the merged child env unconditionally, so Bun prints the case titles its callers parse even inside an agent shell.
- `.claude/hooks/tests/stop-excluded-worker.test.ts`: the full-window stillness case now uses a looping writer killed after `runStop` returns and a `--preload` through `runStop`'s `bunArgs` that sleeps 1 s before the stop CLI starts. Same case name, 1500 ms window and `STOP_EXCLUDED_STILL_WRITING` assertion; no longer sleep or wider window.
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts`: new `resolveEvidenceRoot(explicit, mkdtempPrefix)` returning `{evidenceRoot, callerNamed}` with precedence flag, then `AKROGON_EVIDENCE` (created by the capture, counted caller-named), then the driver's mkdtemp.
- The seven drivers (`capture-landing`, `capture-local`, `capture-research`, `capture-review`, `capture-stage-4-pitch`, `capture-verify`, `capture-website`): each resolves its default root only through the helper; no driver-local mkdtemp default remains (grep shows the only `mkdtempSync(path.join(os.tmpdir(), ...))` left is inside the helper). Ownership follows `callerNamed`: `finishEvidenceRun` preserves an env root (verify, review), pitch `ownsRoot` is false for it, and the website rewrite absence check no longer demands it be gone. The `cleanup` cases in verify and review still require `--evidence-root` and ignore the env. Driver header/usage comments state the new precedence.
- `.claude/hooks/tests/capture-failure-mode.test.ts`: deletes `AKROGON_EVIDENCE` from the env spawned drivers inherit, so the outside-run-check default-root proof still proves the mkdtemp default under run-check. No case added.
- `.claude/hooks/tests/pitch-capture-cleanup.test.ts`: deletes `AKROGON_EVIDENCE` around the default-root `parseArgs` case, same reason. No case added.
- `recordings/README.md`, `website/README.md`: evidence-root sentences state the `AKROGON_EVIDENCE` step; website also notes an env root is caller-named for the rewrite absence check.
- `local/README.md`: same one-sentence update. The plan's doc list missed this file; the diff made its sentence stale, so it was updated under the stale-doc rule.
- `.claude/test-growth/verify-false-reds.md`: census reason file (+17 test lines in `.claude/hooks`, named area), required by `check:test-census` after the first verify went red on it.

Every commit touching an existing test-matched file carries per-path `Test-Change:` trailers citing brief criterion 1, 2 or 3, or the plan gap decisions for the two scrubs. No new test file or case was added; each criterion is proven by the recorded runs below, per the plan.

## Proof results

All proofs ran on commit `b4963c3a3f` unless stated; commit `ffb567b47c` after them touches only the census reason file, which is in no proof's rerun-trigger list, so the greens stand on the final head.

Criterion 1 (recorded run, kept log `check c1-isolation: 0 .../implementation/check-c1-isolation-1796927300132-51553.log`):
`akrogon run-check --name c1-isolation -- sh -c 'CLAUDECODE=1 bun test --isolate ./.claude/hooks/tests/test-run-isolation.test.ts ./.claude/hooks/tests/test-run-isolation-git-ceiling.test.ts'`
Result: 11 pass / 0 fail in 17.15 s with `CLAUDECODE=1` set. The unset variant (`c1-isolation-unset`, exit 0, 11 pass / 0 fail, 17.14 s) also passes.

Criterion 2 (recorded run, `check c2-stillness: 0 .../implementation/check-c2-stillness-1796927310369-53492.log`):
`akrogon run-check --name c2-stillness -- bun test --isolate -t "full-window stillness catches off-target writes" ./.claude/hooks/tests/stop-excluded-worker.test.ts`
Result: 1 pass, 2.57 s; the case asserts exit 1 with `STOP_EXCLUDED_STILL_WRITING` while the stop start is preload-delayed 1 s. Run-check reaped the writer bash's lingering `sleep` at scope exit; the loop ends with the bash kill, no process outlived the run.

Criterion 3 (recorded run, `check c3-capture: 1 .../implementation/check-c3-capture-1796927364309-58979.log`; exit 1 is the driver's own failure exit, expected):
`akrogon run-check --name c3-capture -- sh -c 'PATH=<seat TMPDIR>/vfr-claude-stub:$PATH bun ./.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-verify.ts --case record'` with a stub `claude` exiting 1, no `--evidence-root`, on a clean tree. Minutes-sized per the plan (consumer archive and install); exact wall time was not captured.
Decisive lines: `evidence root: /var/tmp/akr-1000/6855/c9d65b29/evidence/c3-capture-f0202adf-248b-4717-9a37-efa5103411f1` (the run's `$AKROGON_EVIDENCE`, outside the run TMPDIR), `failure evidence kept at .../evidence/c3-capture-.../website`, `SessionExitError: session-trace: claude exited 1`. After run-check exited, a check in the seat shell found `<root>/website/error.txt` present and readable at the printed path. Free of charge: the stub `claude` ran no model session.
The other six drivers are proven by the one shared helper (grep above) per the plan; they were not stub-run individually.

Supporting kept tests for the touched existing suites, both under run-check on `b4963c3a3f`:

- `pitch-capture-cleanup`: exit 0, 2 pass. Proves the scrub: under run-check (`AKROGON_EVIDENCE` set) the default-root case still removes its own mkdtemp root.
- `capture-failure-mode`: exit 0, 3 pass in 1.88 s. Proves the outside-run-check behavior unchanged: spawned with the env scrubbed, the default root sits under the private TMPDIR and survives as the failure holder; caller-root variant also passes.

## Verify

- First `akrogon verify` on `b4963c3a3f`: red, `verify cheap: 1`. Sole cause in the diff: `check:test-census` (+17 lines, no reason file). Repaired by `ffb567b47c`; not retried as inconsistent and not known-red, because the cause was in the leaf diff.
- Second `akrogon verify` on `ffb567b47c`: green. `verify setup: 0`, `verify cheap: 0`, `verify leaf ffb567b47c...: green`. Logs under `implementation/check-setup-1796927438304-77038.log` and `implementation/check-cheap-1796927447177-77038.log`.

## Known limitations

- Criterion 3's recorded run exercises `capture-verify.ts` only, by the plan's decision; the other six drivers share the one helper and were verified by grep/read, not by seven stub runs.
- No paid session ran. No known-red was filed; no check outside `checks` went red.
