# Position A: model-run-harness

## Recommendation

Build `run-skill-model.ts` as a new CLI that drives the existing trusted consumer pipeline, not a new launcher family. Reuse `createAcceptanceConsumer` (new `revision` + `scratchAssets` options), `buildArgv` (new `maxBudgetUsd`), GNU `timeout -k` for the time cap, a shared pid lock helper beside the consumer, and a record/cap/cache layer that is the leaf's own new code. The live proof run targets the cheapest eligible skill from the conservation 5a scripted-judge set.

Concrete run loop per invocation: parse flags, resolve claude version once, acquire the lock (refuse `consumer-lock-held`), check the cache key, then per needed run: rebuild consumer at `--rev`, copy `--input` contents into consumer root, baseline-commit, launch via `timeout -k 5 <s> claude ...`, parse the JSON envelope, copy run output to `--out`, run `--judge`, write `record.json`. Stop scheduling when `recorded spend + --max-usd-run > --max-usd-total` and print the stop.

## Concrete changes

1. `session-trace.ts` `SkillLaunch` + `buildArgv`: add optional `maxBudgetUsd: number`; when set emit `['claude','-p','--output-format','json','--model',m,'--effort',e, prompt, '--max-budget-usd', String(b)]` then `'--allowedTools','Skill'` (skipPermissions false). Existing callers unchanged; prompt stays first positional per proof P2.
2. `context-acceptance-consumer.ts`: `AcceptanceConsumerOptions` gains `revision?: string` (archive `<rev>` instead of `HEAD`; dirty-worktree check still applies to the source worktree) and `scratchAssets?: boolean` default true (skips `materializeScratchAssets` + the scratch-hook fixture read for the harness). No caller changes needed beyond the option.
3. New `lib/consumer-lock.ts`: `acquireConsumerLock(lockPath)` via `fs.openSync(lockPath,'wx')` recording `{pid, startTime}`; if EEXIST, read the file and refuse named `consumer-lock-held` when the recorded pid is live (`kill(pid,0)`), else treat the dead-pid lock as free, unlink and retry once. `releaseConsumerLock` unlinks only when the recorded pid matches. Lock path: `dirname(CONSUMER_ROOT)/consumer.lock` (`.temp/proof-34b/consumer.lock`), outside the deleted folder, shared by every worktree.
4. `run-context-acceptance.ts`: acquire the same lock before `createAcceptanceConsumer` and release in `finally`; named refusal propagates. (design, B,C)
5. New `run-skill-model.ts` with the brief's flag set. Record fields per criterion 3: `revision, skill, model, effort, claude_version, exit, subtype, cost_usd|null, duration_s, judge_command, judge_exit, judge_output_path, cache_key, killed`. Killed run: `exit 124`, `subtype 'killed'`, `cost_usd null`, and counts as `--max-usd-run` toward the total (design).
6. Time cap: `timeout -k 5 <timeout-s> claude -p ...` — proof P4 confirmed it kills the whole child tree with exit 124 and empty JSON. Launch runs `claude` (or a PATH stand-in in tests) with cwd=consumer.
7. Input copy: contents of `--input` copied into consumer root so frozen relative paths resolve as captured. Baseline `git add -A && git commit -q` inside the consumer (it already `git init`s) after input copy; run output = `git status --porcelain` file list copied under `--out/run-<i>/files/`. This also keeps copied inputs out of the output diff.
8. Cache key (criterion 6): sha256 over `[git rev-parse <rev>:.claude/ tree hash, sha256(prompt file bytes), sorted (relpath, file sha256) manifest of --input, judge command string, model, effort, claude_version]`. Reuse only prior `record.json` entries under `--out` with the same key AND `exit` recorded AND `judge_exit` recorded (launch+judge both finished). Killed or judge-unreached records never reuse. Reuse is `--out`-local by design; record a named note for review.
9. `--rev` resolves against the framework repo root (script `__dirname`), not the caller cwd.
10. Judge: spawned via `Bun.spawnSync(['bash','-c', judgeCommand])` cwd=consumer after output copy; stdout+stderr written to `--out/run-<i>/judge.log`; `judge_exit` recorded.

## Criterion 7 skill pick

Eligible = scripted judge exists (conservation 5a): `write-content`, `write-batch` (`run-test-content-quality.ts`), `write-satellite-content`, `write-satellite-batch` (`verify-network.ts`), `dev-build-astro` (`verify-*.js`). `arch-create-ia` is ineligible here: its checker is skill-model-rewrite work.

Order candidates by cheapest freezable input:
- `write-content` — smallest likely. One page's frozen prep output (content-map/batch item) feeds `run-test-content-quality.ts <handoff>`; run-batch-lane-trace already proves its prep path.
- `write-satellite-content` — needs a satellite network fixture; heavier prep.
- `dev-build-astro` — heaviest (real Astro emit before `verify-*.js`).

Plan: freeze one `write-content` prep output once under the leaf's run evidence, then the live run launches the write skill on it. Fallback `write-satellite-content` if write-content's input cannot freeze cleanly (needs live prep state). Final pick confirmed at plan time from input size; name the skill, run dir, revision, cost and judge exit in the implementation report.

## Risks

R1. `timeout`'s exit-124 conflation: a `claude` that itself exits 124 is indistinguishable from a kill. Accept and record as killed, or disambiguate by comparing wall time to `--timeout-s` (killed iff duration >= timeout). Cheap fix, name it.
R2. Lock pid reuse: a recycled dead pid could falsely refuse. Mitigate with `startTime` + optional `/proc/<pid>` start-time comparison; named refusal is the safe direction, report as limitation.
R3. `git commit` baseline inside consumer: consumer `git init` exists; a commit needs `user.name/email`. Use `-c user.name=harness -c user.email=harness@local` on the commit command, no global config touch.
R4. `--max-budget-usd` one-turn overshoot (P3): recorded cost can exceed the run cap. Total-cap check uses recorded spend, so one turn's overshoot is already accounted; state this in the record.
R5. Rebuild-per-run is required by criterion 5 even under cache hits for the first needed run; 3+3 runs mean 6 `bun install`s. Accept (serial by design); do not optimize away — the delete/rebuild is the revision switch.
R6. `run-context-acceptance.ts` lock acquisition while context-acceptance's branch may still be in repair: the lock helper is new code added to that file; coordinate by editing only at its entry/finally per design.
R7. Stand-in `claude` for tests must preserve argv order and emit the JSON envelope shape (`session_id`, `total_cost_usd`, `subtype`, `is_error`); pin the envelope fields the parser reads in a test.

## Simpler alternative considered

Build the harness on `runSession`/`launchSkillSession` from session-trace and skip `timeout`. Rejected: `runSession` has a fixed 30-min internal cap and no process-group kill; the harness needs a per-run numeric cap with group kill. Also rejected: keep `createAcceptanceConsumer` HEAD-only and pass `--rev` by checking out the worktree first — that mutates the live tree the leaf is developing in. Archiving `<rev>` directly is the design-locked path.

## Acceptance evidence

- C1: argv unit test (extend `session-trace-argv.test.ts` shape; new tests file per design under `.claude/hooks/tests/`): stand-in `claude` echoes argv; assert prompt index < `--allowedTools`, no skip flag, `--max-budget-usd` value = `--max-usd-run`.
- C2: stand-in `claude` spawns a sleep child; assert exit 124, no child alive after, record `killed` with `cost_usd null`.
- C3: record.json schema test — every named field present; subtype parsed from envelope.
- C4: three scripted spends (0.4, 0.4, 0.4) with total cap 1.0: third run never launches; stop printed; stand-in launch count = 2.
- C5: stand-in + scratch repo with `--rev` = non-HEAD commit: consumer contents match that rev; dead-pid lock file frees; live-pid lock refuses named error; untrusted `claudeJsonPath` fixture → `ConsumerTrustError`.
- C6: fixture `record.json` with matching key and finished launch+judge → rerun count 0; mismatched input hash or killed record → rerun. Distinct-input keys counted separately.
- C7: one live run per the pick above under the readiness grant; report names skill, run dir, `--rev`, recorded cost, judge exit; run valid at leaf's final commit.
- Checks: `bun run hooks:selftest` covers the new tests; `bun run hooks:parity` + `bun run contracts:verify` per `checks`.
