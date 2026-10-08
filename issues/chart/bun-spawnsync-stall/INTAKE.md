# Intake: bun-spawnsync-stall

## Scope
Destination: framework's blocking test runs (`hooks:selftest` and every nested `bun` script under `framework:verify`) stop stalling on Bun 1.4.2's spawnSync defect. One issue, one leaf, single destination (registered repo `framework`).

## Provenance
- Operator: 2026-10-08 session message, "Yes, chart that one into akrogon. Make it as detailed report as it can be."

## Source: operator 2026-10-08
Single slot. Operator note: chart a fix leaf for the base `framework:verify` stall. Nested `bun test --isolate` (hooks:selftest) stalls on a defunct bun child, making main's framework:verify red. It has caused 17 merge->check.fix bounces overnight and failed declared-surfaces-contrast at check.fix twice (reproduced 3x incl. detached base worktree on e077b26b8). Existing note: learnings/history/2026-10-08-bun-test-isolate-zombie-stall.md. Operator wants the report as detailed as possible.

## Agent findings

### F1 · Symptom, as recorded in this repo
- `bun test --isolate ./.claude/hooks/tests` prints `killed 1 dangling process`, then no output, ~87% CPU, a `Z` (defunct) `bun` child never reaped, never exits. Evidence: `/tmp/dsc-base-stall-evidence.txt` (pids 509449 runner / 537991 zombie, `PPid: 509449`, wchan 0).
- The stall is not tied to one test file: base run stalled in `check-batch-lane-trace.test.ts` (`/tmp/dsc-framework-verify-base.log`), leaf run 4 stalled at the start of `slot-render.test.ts` (`/tmp/dsc-framework-verify-4.log:1788`), log-facts-reader stalled after `verify-aliases` tests (`issues/open/log-contract/log-facts-reader/review-B.md:267`).
- Across 19 local logs containing `hooks:selftest`, the 2 runs that printed `killed 1 dangling process` both stalled; the clean run (`/tmp/dsc-framework-verify-3.log`) printed none.
- It is old and repeated: `issues/closed/skill-rewrite-tooling/spec-mutation-anchors/implementation/report.md:42` (17-min defunct child on base `852bf22ef`), `issues/closed/business-data-writes/strategy-output-relocation/implementation/selftest-hang.md` (parent 85–95% CPU, hook children zombies, durations at subprocess-timeout multiples, "intermittent stall in Bun's synchronous subprocess completion/reaping path", low-moderate confidence), `issues/closed/skill-contradiction-fixes/design-system-contradictions/review-B.md:99-104` and `issues/closed/emdash-cms/emdash-operations/emdash-fleet-backup/review-B.md:349-358` (spawnSync tests timing out right after `killed 1 dangling process`).
- Standalone `bun run hooks:selftest` usually passes; the stall shows under load and nested inside `framework:verify` (LESSONS.md:176).

### F2 · Root cause: Bun 1.4.2 spawnSync defect, fixed upstream, not released
- Upstream issue oven-sh/bun#34069 "spawnSync never returns: child exit lost (child stays zombie), wait loop busy-spins at 100% CPU", closed 2026-10-05 by PR oven-sh/bun#44581 "spawnSync: stop pointing the VM at the loop it waits on", merged 2026-10-05T18:08:09Z, merge commit `13a98b0dbd136bcc5c98a8adfb53c909aa3183cc`. (Read 2026-10-08 via `gh`.)
- Mechanism from the PR body: during `Bun.spawnSync` the VM's loop handle points at spawnSync's private loop. A GC finalizer that releases a `FilePoll`/`KeepAlive`, such as "an earlier test file's `process.stderr`" under `--isolate`, decrements that private loop's poll count. The loop is reused for the life of the process, so a later spawnSync sees zero polls, never polls, misses the child's exit (child stays zombie) and "spins at 100% CPU until its `timeout`, or forever without one". This matches F1 exactly: `--isolate` discards per-file globals (their stderr writers), and the stall moves between files.
- Practitioners hitting the same defect: WillBooster/shared#1425 (switched to `--no-isolate`, "until a stable Bun release contains the fix"), Lazurio/LazurioPlatform#247 (converted test children to async `Bun.spawn`; notes "new tests calling `Bun.spawnSync` reintroduce the hang"), WillBooster/shared#1433 (removed spawnSync from tools). All read 2026-10-08.
- Releases: latest stable is `bun-v1.4.2` (2026-09-05); no 1.4.3 yet. `/usr/bin/bun` is pacman package `bun 1.4.2-3`. npm dist-tags: `latest 1.4.2`, `canary 1.4.2-canary.20261007.1`.

### F3 · Exposure in this repo
- `.claude/hooks/tests`: 154 files, 147 sync spawn calls (`spawnSync`/`execSync`/`execFileSync`) across 57 files. 21 non-test hook/workflow source files also spawn synchronously and run in-process under tests (e.g. `.claude/hooks/infrastructure/git-ops.ts`, `.claude/hooks/scripts/run-with-root-state-guard.ts`).
- `package.json:8` `hooks:selftest` = `bun test --isolate ./.claude/hooks/tests`; `issues/config.yaml` blocking check `selftest: bun run hooks:selftest`; merge check `verify: bun run framework:verify` (`package.json:152-153`) runs it nested.
- LESSONS.md:85 (2026-09-26): without isolation, file order changes results (`batch-scripts.test.ts` before `write-lane-reachability.test.ts` fails via a module-cache leak), so `--isolate` is the authoritative signal.

### F4 · Probes run by the door (2026-10-08)
See [forks/runtime-fix.md](forks/runtime-fix.md) for commands and outputs: canary contains the fix; a repo-local devDependency makes nested `bun` resolve to it; the upstream deterministic repro spins on 1.4.2 and passes on the canary.
