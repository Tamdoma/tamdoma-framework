# Sub-brief 1: run-skill-model runner (argv, records, budget, cache, kill, flow)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/model-run-harness-u1

## 1. Goal

Build the model-run harness driver per plan.md D1, D2, D3, D4, D5, D8, D9, D10, D11 covering done-criteria 1, 2, 3, 4, 6 and the flow half of 5.

## 2. Acceptance criteria

1. `bun .claude/workflow/scripts/run-skill-model.ts --rev <sha> --skill <s> --input <dir> --prompt <file> --model <m> --effort <e> --runs <n> --max-usd-run <usd> --max-usd-total <usd> --timeout-s <s> --judge <cmd> --out <dir>` launches `claude -p --output-format json --model <m> --effort <e> <prompt> --max-budget-usd <usd> --allowedTools Skill` with cwd = consumer. Never `--dangerously-skip-permissions`. Prompt precedes `--allowedTools`.
2. A run exceeding `--timeout-s` kills the whole process group (SIGTERM, SIGKILL after 5 s, plus a post-leader sweep of the group). Recorded as `timed_out: true`, `killed`, `cost_usd: null`. No descendant remains.
3. Each run record: `id, revision, skill, model, effort, claude_version, argv, started_at, finished_at, duration_s, timed_out, exit, signal, subtype, cost_usd, judge_command, judge_exit, judge_output, cache_key, run_state` (`attempted|launched|killed|judged`).
4. Before each launch refuse when `recorded spend + --max-usd-run > --max-usd-total` (equality allowed); killed runs charge `--max-usd-run`; completed runs charge actual `total_cost_usd`. The stop is printed. Attempts persist to `<out>/runs/<id>.record.json` BEFORE spawn.
5. `--judge` runs via `bash -c` with cwd = consumer, stdout+stderr to `<out>/runs/<id>/judge.log`, exit recorded verbatim.
6. Cache key = sha256 of canonical JSON `[git rev-parse <rev>:.claude tree hash, sha256(prompt bytes), input manifest (sorted relpath,mode,sha256 incl empty dirs; symlink escaping input dir = named refusal), judge command, model, effort, claude_version]`. Reuse counts only `<out>` records with matching key AND `skill == --skill` AND `run_state == "judged"` AND existing `files/` dir, distinct ids only. `--runs N` = N distinct completed attempts; finished judge failures count finished, not retried.
7. Hidden test flags for hermetic tests: `--claude-path <bin>` (default `claude`), `--consumer-root <dir>` (default CONSUMER_ROOT), `--lock-path <file>` (default sibling consumer.lock), `--claude-json <file>` (trust store for the builder), `--source-root <dir>` (repo for rev-parse/archive; default framework root from the module). Refuse `--input`/`--prompt`/`--out` inside consumer root.
8. Consumer integration: calls `createAcceptanceConsumer({root: sourceRoot, revision: rev, scratchAssets: false, claudeJsonPath, consumerRoot})` per run AFTER acquiring the lock via `acquireConsumerLock(lockPath)` from `./lib/consumer-lock`; holds the lock for the whole invocation; releases in finally. These two interfaces exist in peer worker code landing in parallel — code against these signatures exactly. If the peer interface differs when integrated, that is A's problem, not yours; do not invent a different one.
9. Output capture is a filesystem snapshot diff (NOT git status — `.spec`/`.temp` are gitignored): snapshot `(relpath,mtime,size,sha256)` of the consumer after input copy, diff after run+judge, excluding `.git`, `node_modules`, `.env*`; copy added/changed to `<out>/runs/<id>/files/`, record deletions.
10. Input copy: contents of `--input` into consumer root after build.

## 3. Read-first

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-rewrite-tooling/model-run-harness/plan.md` (decisions D1-D11 verbatim).
- `.claude/workflow/scripts/lib/session-trace.ts` (edit `SkillLaunch`+`buildArgv`; `runSession` spawn/env pattern to reuse shape, do not wrap `launchSkillSession`).
- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` (exports consumed).
- `.claude/workflow/scripts/session-trace-argv.test.ts` (argv test shape).
- `issues/chart/skill-rewrite-tooling/forks/run-harness-proof.md` (argv order, P3 overshoot, envelope fields).
- This skill folder's `ponytail.md`.
- Lessons to honor: executable shims need chmod 0755 (Bun.spawn throws EACCES otherwise); scratch dirs via `fs.mkdtempSync(os.tmpdir() + '/')` never inside a git repo; run tests with `./` prefixed paths.

## 4. Change list and interfaces

Owns:
- `.claude/workflow/scripts/run-skill-model.ts` (new; usage header like siblings; pure functions exported for tests)
- `.claude/workflow/scripts/lib/session-trace.ts` (add `maxBudgetUsd?: number` to `SkillLaunch`; `buildArgv` appends `['--max-budget-usd', String(b)]` after prompt, before the permissions tail; unchanged argv when absent)
- `.claude/hooks/tests/run-skill-model-argv.test.ts` (new)
- `.claude/hooks/tests/run-skill-model-records.test.ts` (new)
- `.claude/hooks/tests/run-skill-model-flow.test.ts` (new)
- `.claude/hooks/tests/fixtures/run-skill-model/` (new; `claude` shim + judge scripts + tiny git-repo fixture builder or an in-test repo builder)
- Does NOT touch `lib/context-acceptance-consumer.ts`, `lib/consumer-lock.ts` (peer workers), `run-context-acceptance.ts` (A lands).

Shim contract for tests: an executable `claude` that writes received argv to `$CLAUDE_ARGV_OUT`, emits a JSON envelope `{session_id, subtype, is_error, total_cost_usd}` derived from env knobs (e.g. `CLAUDE_FAKE_COST`, `CLAUDE_FAKE_SUBTYPE`), and supports a `CLAUDE_FAKE_SLEEP <s>` mode spawning a `sleep` child so the kill path has a live group. A `--claude-path` arg lets every flow test be hermetic; the live run later uses real `claude`.

## 5. Do-not, reasons and exceptions

- Do NOT use `launchSkillSession`/`runSession` wrappers for the launch — they throw on nonzero exit, drop cost, kill only the leader. Reuse `buildArgv` only. (Locked design; exception: none, a mismatch returns evidence.)
- Do NOT use GNU `timeout` — verified to orphan group children when the leader dies first. Use `Bun.spawn` `detached: true` + `process.kill(-pgid, sig)`; Bun supports `detached`. Timeout state is an explicit flag, not inferred from exit code.
- Do NOT baseline-commit or `git status` the consumer — `.spec/` and `.temp/` are gitignored; use the filesystem snapshot diff.
- Do NOT touch `.env`, `~/.claude.json`, or run real `claude` — stand-ins only; criterion 7 is a later unit.
- Do NOT auto-retry failures; `--runs` counts distinct completed attempts, finished judge failures are finished.
- A requirement that cannot be met by these owned paths or conflicts with the plan is a mismatch: return evidence, do not change scope.

## 6. Ordered steps

1. Extend `SkillLaunch`/`buildArgv`; write `run-skill-model-argv.test.ts` (prompt order, no skip flag, budget flag position, existing-callers-unchanged regression). Deliberate break check: put prompt after `--allowedTools` → red.
2. Fixture shim + tiny git-repo builder (init, two commits, `.claude/` dir, minimal `package.json`/`bun.lock` generated by real `bun install` once at fixture setup).
3. `run-skill-model.ts`: arg parse/validation, rev resolve (`git rev-parse <rev>` + `<rev>:.claude` tree), version probe, lock acquire, per-run: consumer build → input copy → snapshot → spawn+time-cap → capture → judge → record; spend admission; cache scan/reuse.
4. `run-skill-model-records.test.ts`: record fields; admission boundary (equality allowed, overshoot charged, killed=reserved); cache cases (reuse 2-of-3, wrong-skill no reuse, unfinished no reuse, missing files dir no reuse, per-component key changes).
5. `run-skill-model-flow.test.ts`: shim end-to-end (argv→envelope→judge→record→files copied); kill cases (TERM-ignoring grandchild, leader-exits-first with live child, timed_out flag set, no survivor pids); rev non-HEAD build proves `.claude/` contents differ; live-pid lock refusal surfaces the named error; untrusted claude-json → ConsumerTrustError; `--out` inside consumer refused.
6. Run the changed-test command; keep red/green evidence.

Advisory size: ~5 files, under 80 turns.

## 7. Commands

`AKROGON_BASE=e79e424daec082fc27a9aa2ea42dae0e704064d5 bun run test_changed` (resolves to `: "$AKROGON_BASE" && bun run hooks:parity && bun run contracts:verify`) plus targeted `bun test ./.claude/hooks/tests/run-skill-model-argv.test.ts ./.claude/hooks/tests/run-skill-model-records.test.ts ./.claude/hooks/tests/run-skill-model-flow.test.ts`.

## 8. Done-when, evidence and report

All criteria proven by the tests above with pasted results; every test file passes; deliberate-break evidence for the argv order test. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit: <sha>
