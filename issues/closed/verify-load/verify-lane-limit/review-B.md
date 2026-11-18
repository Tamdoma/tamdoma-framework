# Review B: verify-lane-limit

Date: 2026-11-18. Phase: check.review. Verdict: **fix**.

Base: `d96cde15e4dd56df4be5aad6db93b954631658f8`.
Reviewed head: `1c379a51b780f24c77210592db5bcbb9cf2c8f63`.
Worktree was clean before and after review. No code edits or commits. Peer review was not read.

## Fixes

### F1: Limit makes direct-command stages require a manifest

Location: `.claude/hooks/scripts/run-verify-stages.ts:144`.

Real source: an operator runs `TAMDOMA_VERIFY_JOBS=2 bun run framework:verify`. The unchanged package scripts reach `framework:verify:core` → `hooks:selftest` → `run-with-root-state-guard.test.ts`. Its existing `a stage child killed alone prints its signal line and exits non-zero` case invokes the runner with `bun -e ...` from a temporary directory without a manifest (lines 523–538), inheriting the operator's setting.

The new unconditional `readManifestScripts(process.cwd())` runs whenever the setting is present, before deciding whether any stage is a `bun run <script>` stage. That direct-command invocation now throws ENOENT for `verify-stages-child-kill-*/package.json` before starting its child. The actual hook suite goes red under the setting introduced by this leaf. This breaks plan D3's single-child contract for non-runner argv and the brief's usable limited public verification run.

Evidence: `check review-b-jobs2: 1 implementation/check-review-b-jobs2-1794998182701-1789527.log`, read with `akrogon log`. The existing child-signal case fails with the ENOENT stack at runner line 144; it passes in the saved unset run. Read the manifest only for stages that need script expansion. Keep the direct-command behavior and existing signal assertion.

### F2: The new unset test inherits the operator's lane limit

Location: `.claude/hooks/tests/run-with-root-state-guard.test.ts:658` and helper line 608.

Real source: the same supported public verify invocation reaches this newly added test through `hooks:selftest`. `runStageRunner(root, {}, ...)` merges `process.env` into the child environment, so the test named `without TAMDOMA_VERIFY_JOBS every parallel lane starts without waiting` actually runs with `TAMDOMA_VERIFY_JOBS=2`.

The scheduler correctly limits three fixture lanes to two, but the test expects a peak of three and fails. Thus setting the new variable makes the product's own verification suite fail. It also means the purported criterion-1 unset proof does not establish its precondition when run from a configured environment.

Evidence: the same kept run reports `Expected: 3`, `Received: 2` at line 661. Explicitly remove the variable from the unset case's child environment, preserving its expectation. Re-run both suites with the variable set as well as their planned unset proof.

## Verification

- Reviewed brief, design, plan, report, standing design, the entire three-file diff, package stage/lane wiring and both guard scripts. No test runner, filtering or configuration change skips a planned case.
- Saved `check plan-tests-red3: 1 implementation/check-plan-tests-red3-1794997880692-1535236.log` shows the intended six failures before implementation, including peak 4 against limit 2. Read back with `akrogon log`.
- Saved `check final-verify: 0 implementation/check-final-verify-1794998013311-1582304.log` proves the final test contents without the operator setting: 77 pass, 0 fail. The post-commit run follows the latest changes to both tests and their runner/helper inputs. Read back with `akrogon log`.
- Saved `check c3-sequential: 0 implementation/check-c3-sequential-1794997972830-1553343.log` reports 77 pass, 0 fail on the reported sequential scratch copy. Coverage and wrapper assertions remain. No proof-command correction was recorded or needed.
- Saved `check impl-typecheck: 0 implementation/check-impl-typecheck-1794997934283-1549202.log` is green. Read back with `akrogon log`.
- Existing verify receipt `d1fb13a9-6b9a-4d36-8990-8d809c82dd36` records the reviewed SHA, configured cheap command and completed status 0. Its `implementation/check-cheap-1794998092397-1641629.log` was read with `akrogon log`. No unchanged full check rerun was needed.
- Reviewer concern run: `akrogon run-check --name review-b-jobs2 -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && TAMDOMA_VERIFY_JOBS=2 bun test --isolate ./.claude/hooks/tests/run-with-root-state-guard.test.ts ./.claude/hooks/tests/verify-aliases.test.ts'`. Completed run `c4fc7d26-ea36-4f10-a8bb-d38cc64f3422`: **75 pass, 2 fail**, exit 1. `issues/timings.jsonl` records its completed check and exact log path. Both failures have direct causes in this leaf, so unrelated-red retry/known-red handling does not apply.
- No live or paid operations, grants or count lines. No abandoned reviewer capture, no operator action and no held Nit.

## Test-Change trailers

Commit `8e9a11e2902624716db7295d09d5d0565a5a320b` contains both required trailers for old test paths matched by `src/test-files.ts`:

1. `.claude/hooks/tests/run-with-root-state-guard.test.ts`: cites brief criteria 1–2 and design lock 4a for the property rewrites and added lane-limit cases. The cited sources permit those changes. F2 concerns the new proof's environment, not its expected behavior.
2. `.claude/hooks/tests/verify-aliases.test.ts`: cites design lock 4a for replacing the wrapper literal and dropping the cheap parallel flag pin. Membership and coverage assertions remain, matching the cited source.

The product commit changes no old test file and requires no trailer.

## Documentation

Opened `docs/reference-index.md`, `.claude/hooks/AREA.md`, `.claude/hooks/README.md`, and the validation/framework-overview references listed by the plan. No existing documented behavior changed. No AREA.md is in the diff and no documentation/index pointer was changed. No lesson removal is in the diff.

## Disposition

Request `check.repair` for F1 and F2. No operator actions.

## check.repair — 2026-11-18

Repaired head: `470f7dc4c6407fc6fb1231a3510a7b398f7c8f0d`. Starting head: `1c379a51b780f24c77210592db5bcbb9cf2c8f63`. Read both initial reviews. All three Fixes are repaired in separate commits. No design change, operator action, proof-command correction or item handed to A.

### B F1 — direct-command manifest lookup

- Reproduction commit `14059207f1c9e9ce3293c0164a76fb4155ccaef0` makes the existing direct-command signal case explicitly inherit limit 2. All original assertions remain.
- `check repair-b-f1-red: 1 implementation/check-repair-b-f1-red-1794998331600-1856701.log` reproduces ENOENT before the direct command starts.
- Fix commit `4bc5be78fcd76bf250a276771941fff32fb186c4` moves the manifest read after the stage argv classification, inside lane-plan lookup. Skipped stages and direct commands need no manifest. A reached script stage reads the actual manifest without a cache or fallback.
- `check repair-b-f1-green: 0 implementation/check-repair-b-f1-green-1794998347021-1860223.log` passes the same case.

### A F1 — signals delivered to the runner PID

- Reproduction commit `949ece14538ad34ec8cb12332e7ab0df1ed5fb0d` adds PID delivery to the existing SIGTERM/SIGINT fixture, retaining group delivery and its assertions.
- `check repair-a-f1-red: 1 implementation/check-repair-a-f1-red-1794998389190-1869258.log` shows each signal case's running lane finishes after a runner-only signal, creating the forbidden completion marker. Each case takes about 8 seconds before repair.
- Fix commit `bbc60e9dc442f7bdb8a809cc26462af8ef755469` forwards each trapped signal to every tracked child on both execution paths, while existing launch gates prevent queued work. This repairs the process-group-only assumption in plan D4 without changing the design's signal contract.
- `check repair-a-f1-green: 0 implementation/check-repair-a-f1-green-1794998405997-1874257.log` passes both PID cases in about 30 ms each, with no queued-start or running-completion marker. The final whole-suite run also keeps the original group cases green.

### B F2 / A N3 — unset-case environment

- The existing committed unset test is the reproduction. `check repair-b-f2-red: 1 implementation/check-repair-b-f2-red-1794998376144-1869213.log` runs it with the operator setting 2 and reproduces peak 2 against expected 3.
- Fix commit `470f7dc4c6407fc6fb1231a3510a7b398f7c8f0d` explicitly removes `TAMDOMA_VERIFY_JOBS` from that child environment. It corrects the case's precondition, changing no expectation, assertion, runner command or case selection.
- `check repair-b-f2-green: 0 implementation/check-repair-b-f2-green-1794998420396-1876273.log` passes the same command with the parent setting still 2.

Every repair commit touching the existing test file has a `Test-Change:` trailer citing its review finding and real public verify source. No duplicate test was added for an already committed reproduction.

### Final proof on the repaired head

All cited logs were read back with `akrogon log`. Each dependency-using proof ran the configured locked setup first. Narrow red/green commands selected only their named reproduction; the final planned commands run both entire suites without filtering.

- `check repair-proof-head: 0 implementation/check-repair-proof-head-1794998455258-1887647.log`: `env -u TAMDOMA_VERIFY_JOBS bun test --isolate ./.claude/hooks/tests/run-with-root-state-guard.test.ts ./.claude/hooks/tests/verify-aliases.test.ts`, **79 pass, 0 fail**, followed by successful `bun run hooks:typecheck`. This reruns criteria 1–3, including the original implementation seat's planned proofs and assertions.
- `check repair-proof-jobs2: 0 implementation/check-repair-proof-jobs2-1794998451326-1887642.log`: the same whole-suite command with `TAMDOMA_VERIFY_JOBS=2`, **79 pass, 0 fail**. Both original review failures are gone under the actual inherited setting.
- `check repair-proof-sequential: 0 implementation/check-repair-proof-sequential-1794998491203-1902876.log`: detached scratch worktree of the repaired head, only the core runner flag changed to sequential, same whole-suite command with the setting unset, **79 pass, 0 fail**. The log records the full resulting core command and successful worktree removal. The scratch lived under the run's TMPDIR and is absent from `git worktree list` after cleanup.
- `akrogon verify` completed on committed head `470f7dc4c6407fc6fb1231a3510a7b398f7c8f0d`: **green**, receipt `e7361dbf-587f-4faf-9315-e9cfc5d2cb20`, status 0. Its configured check is kept at `implementation/check-cheap-1794998545017-1905556.log`, read with `akrogon log`. Only configured leaf checks ran; no merge checks were launched.

No further code changes followed these proofs. The worktree is clean and the repair diff passes `git diff --check`. No operator actions, abandoned captures or live/paid operations. No additional reusable Nit held by B. A's N1/N2 remain nonblocking observations with no newly demonstrated consumer consequence.

The first merge move refused the frozen runner file's missing citation. Added empty commit `6fcb8a7ba3efb669820e4ad99063ce2de9e27d94` with a `Test-Change:` trailer citing A F1, B F1, criterion 2 and plan D3. Final head is that commit; its tree is identical to the proven product head (`0231677ec7f2c079d183eb82697d68f2c90ccdc5`). `akrogon verify` reused green receipt `e7361dbf-587f-4faf-9315-e9cfc5d2cb20`, so no test input or proof changed.

Disposition: request merge.
