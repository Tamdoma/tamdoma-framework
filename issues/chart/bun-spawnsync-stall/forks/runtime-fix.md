# How the stall is removed

## Question

Q1. How do we stop Bun 1.4.2's spawnSync defect from stalling `hooks:selftest` and nested `framework:verify` runs?
- 1a (recommended) Pin a repo-local Bun that contains the upstream fix: devDependency `bun` at exact `1.4.2-canary.20261007.1` (reports `1.4.3-canary.1+bd599f5af`), so every `bun` started by `bun run` scripts resolves to `node_modules/.bin/bun`; move the pin to exact stable `1.4.3` when it ships.
- 1b Convert every synchronous spawn reachable from tests (147 test calls, 21 source files) to async `Bun.spawn`.
- 1c Run `hooks:selftest` with `--no-isolate`.
- 1d Change nothing in the repo; wait for pacman `bun 1.4.3`.

Q2. Should `hooks:selftest` also get a hard whole-run deadline that fails red when exceeded?
- 2a (recommended) No. The pin removes the cause; the leaf's own regression test proves it.
- 2b Yes, a deadline that fails red (no retry) and prints zombie children of the runner.

### Carries
- LESSONS.md:85 `--isolate` is the authoritative selftest signal.
- LESSONS.md:176 and learnings/history/2026-10-08-bun-test-isolate-zombie-stall.md (called the stall "environmental/transient"; F2 replaces that with a named runtime defect).
- Operator coding rules: no fallbacks, fix root causes, fewest moving parts.

## Findings

Research:
- better-than-training · oven-sh/bun#44581 body and files, read 2026-10-08 · names the exact mechanism (finalizer of an earlier test file's `process.stderr` releases a poll on spawnSync's private loop; later spawnSync misses the child exit and spins forever without a timeout) · made 1a a real option instead of "wait".
- practitioner · WillBooster/shared#1425 (chose `--no-isolate` until a fixed stable Bun is pinned), Lazurio/LazurioPlatform#247 (async children; notes new spawnSync calls bring it back), read 2026-10-08 · both are stopgaps for the same defect · 1c is foreclosed here by LESSONS.md:85, 1b by size and regression risk.
- better-than-training · npm dist-tags and `pacman -Qo /usr/bin/bun`, 2026-10-08 · global Bun is a pacman package at 1.4.2-3, so a machine-wide canary would fight the package manager; a repo-local devDependency does not.

Probe P1 · canary contains the fix
- Command: `npm install --no-save bun@1.4.2-canary.20261007.1` in scratch; `node_modules/.bin/bun --revision`; `gh api repos/oven-sh/bun/compare/13a98b0dbd136bcc5c98a8adfb53c909aa3183cc...bd599f5af`
- Identity: operator's local npm and gh (no secrets). Version: canary `1.4.3-canary.1+bd599f5af`. Date: 2026-10-08.
- Result: revision `1.4.3-canary.1+bd599f5af`; compare `ahead ahead=3 behind=0` (fix commit is an ancestor).
- Cleanup: scratch dir only, no repo change. Limits: does not prove the canary has no other regressions in this repo's suites.

Probe P2 · nested `bun` resolves to the repo-local pin
- Command: scratch `package.json` with scripts `rev: "bun --revision"`, `nested: "bun run --sequential rev"` and the canary in `node_modules`; `/usr/bin/bun run nested`.
- Result: `rev | 1.4.3-canary.1+bd599f5af` while the outer runner is `/usr/bin/bun` 1.4.2. Date 2026-10-08.
- Cleanup: scratch only. Limits: proves PATH resolution for `bun run` scripts; a direct `bun test` typed by an agent still uses `/usr/bin/bun`.

Probe P3 · deterministic repro of the defect (upstream test "what is finalized during spawnSync is released on the thread's loop", `test/js/bun/spawn/spawnsync-isolated-event-loop.test.ts` at `13a98b0`)
- Command: `BUN_JSC_slowPathAllocsBetweenGCs=3 <bun> probe.js`, where probe.js is the test's child script (three `Bun.stderr.writer()`s made unreachable while a first `spawnSync` runs a forced GC, then a second `spawnSync` of `sh -c "sleep 0.1; echo polled"` with `timeout: 2000`).
- Results 2026-10-08:
  - `1.4.2+744846f84`: 2044 ms, `{"collectedDuringCall":3,"stdout":"","exitedDueToTimeout":true}` (child exit missed, spun to timeout; without `timeout` this is the observed permanent stall)
  - `1.4.3-canary.1+bd599f5af`: 148 ms, `{"collectedDuringCall":3,"stdout":"polled\n","exitedDueToTimeout":false}`
- Cleanup: scratch only. Limits: proves the defect and its fix in isolation; does not prove all 2370 selftests pass on the canary (the leaf proves that).

Pitfalls over the work's lifetime:
- A canary may carry unrelated regressions: the leaf runs the blocking checks and `framework:verify` on the pin before merge.
- The pin can silently drift if written as a range: exact version, lockfile committed.
- The pin outlives its reason: the leaf design names stable `1.4.3` as the replacement target; bumping is a later one-line leaf.
- Agents invoking `bun test` directly (not through `bun run`) still get 1.4.2: blocking checks all go through `bun run`, so merge results are protected; ad-hoc runs are not.
- Hooks executed by harnesses (`bun .claude/hooks/...`) keep using `/usr/bin/bun`; they run as short separate processes without `--isolate` discard, so they are outside this defect's trigger.

## Taken
Operator, 2026-10-08: "1a | 2a"

- Q1 → 1a: pin a repo-local `bun` devDependency at exact `1.4.2-canary.20261007.1` (reports `1.4.3-canary.1+bd599f5af`, contains oven-sh/bun#44581), and move it to exact stable `1.4.3` when that ships. Reason: it removes the defect itself with a one-line change, proven by P1-P3. Foreclosed: 1b (147 test calls plus 21 source files, and every new spawnSync brings the bug back), 1c (contradicts LESSONS.md:85, isolation is the authoritative selftest signal), 1d (no release date, so merges keep stalling).
- Q2 → 2a: no whole-run deadline on `hooks:selftest`. Reason: the pin removes the cause, and the leaf's own regression test proves it. Foreclosed: 2b (a guard against a cause 1a removes).
