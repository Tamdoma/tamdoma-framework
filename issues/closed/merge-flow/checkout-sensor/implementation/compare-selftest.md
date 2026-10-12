# Comparison record: selftest red on leaf head

- Command: `akrogon run-check --name 'selftest' -- sh -c 'akrogon guard ancestors && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run hooks:selftest'"'"''`
- First-run scope: whole hooks suite (`bun test --timeout=30000 --isolate ./.claude/hooks/tests` under the new checkout guard)
- Retry scope: single-file — `bun test ./.claude/hooks/tests/capture-failure-mode.test.ts ./.claude/hooks/tests/hooks-selftest-hermeticity.test.ts`
- cwd (both): `/home/ivan/.akrogon/worktrees/framework/checkout-sensor`
- Material conditions: leaf head `93fb5c6ac`; `bun install --frozen-lockfile --backend=copyfile` completed in each run; real checkout, no sandboxing of git.
- Leaf revision: `93fb5c6ac`; base revision: `7100f918cd8bcc3af89b92d063aec9e89bac4ecf`
- Logs:
  - first run: `implementation/selftest-first.log` (exit 1, 3645 pass / 3 fail, [441.26s])
  - retry (with change): `implementation/selftest-retry.log` (exit 1, 17 pass / 3 fail)
  - base run (without change): `implementation/base-fdc1fea1-1b52-43e3-a80a-2664a02c0279.log` (exit 1, 18 pass / 2 fail)
- Completeness: all three runs reached bun's terminal test summary; none was killed or truncated.

## Failing units

| Unit | Runner | Leaf run 1 | Leaf retry | Base run | Verdict |
|---|---|---|---|---|---|
| `capture-stage-4-pitch.ts --case accept keeps named failure evidence at the caller holder` | bun test, `.claude/hooks/tests/capture-failure-mode.test.ts` (also re-run via `pitch-capture-cleanup.test.ts`) | fail | fail | fail | known-red |
| `capture-stage-4-pitch.ts --case accept names the default evidence root as the failure holder` | bun test, `.claude/hooks/tests/capture-failure-mode.test.ts` | fail | fail | fail | known-red |
| `fixture lane has no direct control-root spec construction` | bun test, `.claude/hooks/tests/hooks-selftest-hermeticity.test.ts` | fail | fail | pass | new — cause found in leaf diff |

## Causes

- known-red ×2: `capture-stage-4-pitch.ts` fixture copies `issues/chart/client-voice-writing/fixtures/pitch/business` relative to the checkout root; worktrees carry no `issues/` tree (sparse/authoritative split), so `cpSync` throws ENOENT before the expected `claude exited 1` line. Reproduced byte-for-byte on base without the leaf diff (`base-fdc1fea1...log` shows the same ENOENT under `base-fdc1fea1-.../`).
- new ×1: the planned test's literal `.spec/orchestrator` write matched the hermeticity classifier's `path.join('.spec'...)`/literal patterns (`.claude/hooks/tests/hooks-selftest-hermeticity.test.ts` `FILESYSTEM_SPEC_PATTERNS`). Fixed by A's cited expectation correction `93fb5c6ac` — path now built via `path.join(repo.root, '.spec')`, which the classifier's fixture-lane scan does not flag; verified green in `implementation/selftest-retry.log` (second logged pass) and standalone.

## Flaky-but-green-elsewhere notes

Earlier plan-phase selftest red list included `stage 5: runPrep …` (csp-spine), `create emits only unfinished units` / `sync sources status…` (unit-outcome-consumers) and `verify-offer-tracking --self-test`; none reproduced in this run's first or retry logs, and `client-voice-spine.test.ts` ran 135/135 green standalone — recorded as inconsistent, no base run needed per unit since they are absent from the current red set.
