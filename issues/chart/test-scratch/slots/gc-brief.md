# GC brief: keep the system clean without breaking anything (B, C, D independent)

Write your answer to `issues/chart/test-scratch/slots/gc-<your slot letter>.md`. Do not read the other slots' files. Do not change code, state, processes or files outside your answer file. Read-only commands are fine. Do not delete anything, even a leftover.

## Operator (verbatim)

"6a - can we garbage collect that too without breaking anything? Analyze all garbage collection with all slot consultants. I don't want anything to break,but I want to keep the system clean at all times."

2026-10-13 operator: "don't put any caps, it must not be the solution."

## What 6a changes

Chart `issues/chart/test-scratch/` (read CHART.md and forks/socket-location.md, forks/chrome-temp.md, forks/scratch-guard.md). Leaf L1 (browser-socket-runtime) will make page-measure (`.claude/skills/_shared/libraries/page-measure.mjs`, `launchBrowser` :307, `makeRuntimeDir` :370-376, `launchIsolatedBrowser` :378, `closeBrowser` :400-404) do this:
- A short dir `$XDG_RUNTIME_DIR/pm-XXXXXX` (tmpfs, `/run/user/1000`) holds `BLEPSIS_RUNTIME_DIR` (socket, pages.json, owner.json, browser-pin.json, DevToolsActivePort) and Chrome's `TMPDIR` (SingletonSocket dir, `chromium_chrome_url_fetcher_*`). Measured 16 KB.
- The profile goes on disk in the run TMPDIR (`/var/tmp/akr-1000/<4hex>/<8hex>/run-XXXXXX/...`) via `--user-data-dir` and `CDP_PROFILE_DIR`. Measured 3.0 MB.
- After Chrome exits, the short dir still holds the singleton dir and blepsis files until something removes it.
Leaf L2 (scratch-lifetime) fixes the known test scratch leaks listed in forks/scratch-guard.md.

## Cleanup paths known to A (verify, correct, add missing ones)

1. `closeBrowser` and `launchIsolatedBrowser`'s `fail()` remove runtimeDir on the normal and launch-failure paths.
2. browser-owner reaper (`.claude/skills/_shared/libraries/browser-owner/reaper.mjs`): after the owner pid dies it kills tagged browsers, then removes recorded dirs only when `underTmp(dir)` (:26-30, :171), meaning under `os.tmpdir()` or `/tmp`. A `$XDG_RUNTIME_DIR/pm-*` dir is not under either, so as written the reaper would skip it. Its registry is `tmpdir()/tamdoma-browser-dirs/<owner>.dirs` (index.mjs:69-81), which lives inside the run root.
3. akrogon run-check: `rmSync(runRoot)` in `finally` (akrogon `src/run-check.ts:199-201`). Path: `/home/ivan/Work/infra/akrogon`.
4. akrogon reconcile: removes dead-owner `run-*` dirs (`src/reconcile.ts:405-447`).
5. `~/.local/bin/tmp-sweep` (every 15 min): deletes entries untouched for 120 min under `/var/tmp/akr-$uid/*/*/*`, `/tmp/akr-$uid/*/*/*`, `/tmp/page-measure-*` (skips `run-*`, `akrogon-io-*`), plus other /tmp and /var/tmp rules. It does not cover `/run/user/1000/pm-*`.
6. Logout clears `/run/user/1000`. The operator rarely logs out.
7. Fixed anchors that are never removed: `harness/spec-sandbox-preload.ts:6` `tamdoma-hooks-spec-`, `spec-sandbox-paths.test.ts:98,114` `tamdoma-spec-setter-` (canary at scratch-writer-isolation.test.ts:168-173 requires it kept), other blepsis users with fixed /tmp roots (spine.test.ts:12, route-fidelity.test.ts:100, simple-banner.test.ts:31, mpa-navigation/run.js:225, page-measure-runtime.test.ts:8, scratch-writer-isolation.test.ts:75).

## Questions

1. List every place test or browser temp can be created in framework tests, page-measure, motion-probe, playback-probe and akrogon checks, and for each say what removes it on: normal exit, thrown error, test timeout, SIGTERM, SIGKILL of the test process, SIGKILL of the whole run scope, and host crash. Mark gaps.
2. For `$XDG_RUNTIME_DIR/pm-*` after 6a: what is the safest way to remove leftovers so a live browser or run is never hit? Weigh at least: (a) widen the reaper's `underTmp` to include the short root, (b) record the short dir somewhere inside the run root so run-check or reconcile can remove it, (c) a tmp-sweep rule with a liveness check (owner.json pid, open socket, `fuser`/`/proc/*/fd`, mtime), (d) name the short dir after the run (owner key) so any owner-aware cleaner can match it. Say which fails under which kill, and which can delete a live dir.
3. Are any current cleaners able to break a live run today (for example tmp-sweep's 120 min rule deleting a quiet but live entry, or the reaper's 60 s rm loop)? Cite evidence.
4. What is the smallest set of changes that makes every path in Q1 clean up without a cap, without deleting anything live, and that a year from now is still obvious? Say which leaf (L1, L2) or which outside owner (akrogon, tmp-sweep) owns each change.

## Output format

Sections Q1-Q4. Each claim cites file:line or a command and its output. Mark low-confidence claims. End with what you disagree with in the "known to A" list.
