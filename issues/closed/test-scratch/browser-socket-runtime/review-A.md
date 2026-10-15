# Review A — browser-socket-runtime

Base: `176e96f2d` (origin/main at leaf fork). Reviewed head: `69af6896be0b785ace377a187a9bdb4f1ac58615`. Debate off; no positions/rebuttal artifacts (expected).

## Evidence

- `akrogon verify` green on the reviewed head: `verify cheap: 0` → `verify leaf 69af6896b… green` (receipt recorded; log `implementation/check-cheap-1792059024714-523466.log`).
- `implementation/report.md` runs every planned proof command on the reviewed head: `page-measure-runtime.test.ts` 5/5 (run-check `bsr-runtime-green`), `page-measure.test.ts` two new cases 2/2 (`bsr-crit5-green2`), `page-measure-lifecycle.test.ts` 2/2 (`bsr-lifecycle`), `test:browser-owner` 5/5, `test:mpa-navigation` all gates, `simple-banner`/`scratch-writer-isolation` green with no `/tmp` anchors left.
- Diff read file-by-file against plan D1–D6: index.mjs/index.d.mts (mint/remove/stop helpers), reaper.mjs (shared stop import), page-measure.mjs (pair mint, `CDP_PROFILE_DIR` on every op incl. pin via `bcTransient`→`bc`, dead-link resolve-non-zero, `finally` removal, `realDir`), page-measure.d.mts, the four anchor sites, both consumer test files, all criterion tests.
- Live contract checks I ran myself: `mintBrowserRuntime` + `launchIsolatedBrowser` + `closeBrowser` round-trip mints `/run/user/1000/pm-*` → real dir under run TMPDIR and removes both; `stopBrowsersByProfiles` killed two leaked browsers by exact `--user-data-dir=` token and nothing else; `browserEnvTags` self-ensures the owner tag so `mpa-navigation/run.js`'s `gateEnv` is complete.
- `run-meta.test.mjs` forwards `TAMDOMA_BROWSER_HELPER` (:44) — the copied run.js path resolves the helper it needs.
- AREA.md: none touched by the diff; no such file in the leaf.
- Docs: no file names the `/tmp` runtime layout (`docs/`, SKILL.md, workflow greps empty); runtime layout is library-internal per D7. One line: no documented behavior changed.
- `Test-Change:` trailers present on every commit that edits an existing test file; test files edited only under test commits.

## Findings

Fixes: none.

N1 (Nit): `existsSync(link)` assertions in `page-measure-runtime.test.ts` (criterion-2 cases) and `page-measure-lifecycle.test.ts` follow symlinks — a broken leftover link reports `false` whether or not the entry remains, so those specific assertions are vacuous for the link side. Deferred because the defect class is still caught by sibling checks in the same tests (`readdirSync(xdg)` listing in the sweep case, `pm-*` empty check in criterion 1, `/tmp` `page-measure-*` before/after in criteria 2/4, `existsSync(real)` on the target). Promotion evidence: a pm- link leak that survives all the listing-based assertions — none today. A `lstatSync`/`readdirSync` check on the link path would tighten this.

N2 (Nit): `attempted !== null` guard means a throw inside `launchBrowser` after spawn (a `readFileSync` I/O error, essentially unreachable) leaves the chrome child until the owner reaper kills it. Deferred: reaper coverage exists (env tags + registry), the diff is strictly better than the base (which leaked the dir too), and the criterion-2 proofs pass. Promotion evidence: a reproducible in-loop throw leaking a live browser past the reaper.

## Verdict

`nits` — all six done-criteria have green proofs on `69af6896b`, `akrogon verify` green, plan decisions all honored, exclusions kept (no blepsis/run-check/tmp-sweep changes; reaper `underTmp` untouched; no link-removal-on-kill assertion).

Notes for the record: the `pid: 0` group-kill defect found during implement (`kill(0, SIGKILL)` killed whole run lanes) was fixed on the lane at `69af6896b` before this review and is recorded as a lesson (`learnings/history/2026-10-15-kill-zero-sends-signal-to-own-process-group.md`, LESSONS.md line appended — left for the operator to commit).
