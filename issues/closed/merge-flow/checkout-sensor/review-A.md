# Review A: checkout-sensor

Base: `7100f918cd8bcc3af89b92d063aec9e89bac4ecf` · Reviewed head: `93fb5c6ac` · Verdict: **nits**

## Scope reviewed

6 files, +413/−70: `checkout-guard-shared.ts` (new), `run-with-checkout-guard.ts` (new), `run-with-root-state-guard.ts` (extraction), `run-with-checkout-guard.test.ts` (new), `run-with-root-state-guard.test.ts` (2 harness edits), `package.json` (`hooks:selftest` line).

## Evidence

- All 5 done-criteria have green planned tests at the real boundary (spawned `bun` guard over `bun -e` children in real `git init`ed temp repos, real git binary, no mock): `run-with-checkout-guard.test.ts` 10/10 pass on this head.
- Sentinel guard diff verified line-by-line: `describeChildFailure`/`runGuardedChild`/`sweepGuardLanes`/`snapshotIgnoredEntries` are verbatim moves; sentinel snapshot, `describeViolation`, `--`/`--check-scratch` parsing, all output strings and exit paths byte-identical; suite 35/35 green including the `check-scratch` describe.
- `hooks:selftest` line exactly `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate ./.claude/hooks/tests`; `framework:verify`/`hooks:verify` lines untouched (design exclusion holds).
- New guard reads: porcelain `-z --untracked-files=all` once per snapshot; tracked = sha256 of each changed path (`deleted` on lstat/read failure; `R`/`C` rows consume the second NUL source path correctly — `-z` order is dst then src, and dst is hashed); untracked = `??` rows each path; `.spec` = `withFileTypes` walk of `<repoRoot>/.spec` (dirs and files, git never sees it); ignored = shared `snapshotIgnoredEntries` (carries check-scratch's guarantee into selftest).
- Snapshot timing is after `sweepGuardLanes`, matching design (`:57-59` note).
- Git failure path: `readPorcelain` throws `git status … failed in <root> (exit N): <stderr>`; before-child → exit 1 no spawn; after-child → recorded as a violation entry with the child fact. Non-git fixture test proves it end-to-end.
- Child: `runGuardedChild(command, args, process.cwd(), process.env)` — env passes through verbatim, so a scratch-built child env is caught by the `.spec`/checkout sensors, not by env hygiene (matches design Q2 wording).
- Exit passthrough mirrors the sentinel: spawn error → 1; signal → re-raise; else `child.status`.
- Full selftest under the new guard: 3646/3648 green; the 2 reds are `capture-stage-4-pitch --case accept` ×2 — validated `known-red` via comparison record + base-run `fdc1fea1` (same ENOENT on `issues/chart/...` fixture on base; sparse worktrees materialize no `issues/`). No `[checkout-guard]` violation lines in `selftest-final.log`.
- Test-Change trailers present where required: `18e970d78` (sandboxGuard rewrite), `d3845bc37` (fixture copy), `93fb5c6ac` (`.spec` path via `repo.root` after hermeticity classifier red — cited real output). Planning commit `e00699877` added a new file already in the record — no trailer needed.
- Doc check: no `AREA.md` in diff; `.claude/hooks/AREA.md` names commands not wrapper scripts and stays true; `framework-overview.md`/`architecture.md` contain no guard-script claim — no documented behavior changed.

## Findings

### Nits

- N1 — `.spec` content modification is invisible: the `.spec` sensor records new paths only, so a child that edits an existing `.spec/foo` file (or deletes one) passes. Brief criterion 3 names creation only, so this matches the locked wording; consequence today is bounded by `.spec/` being empty in the framework checkout itself and consumer-owned elsewhere. Promote to a Fix if a real selftest write path mutates existing `.spec` content.
- N2 — modification of a pre-existing untracked file is invisible (creation-only per criterion 2's wording). Same family as N1; deferred for the same reason.
- N3 — `snapshotIgnoredEntries` swallows git errors (returns empty set), so on a broken checkout the ignored sensor silently reports nothing. Already acknowledged in plan.md limitations; the porcelain read throws first, so criterion 5's named-error path is intact. Promote only if a realistic run reaches the ignored snapshot without the porcelain read.
- N4 — `hashCheckoutEntry` does `lstatSync` then `readFileSync` (two syscalls per changed path); a child could delete the file between them and be read as `deleted`, which is already the conservative violation — harmless direction, no fix needed.

### Fixes

None.

## Report check

`implementation/report.md` matches observed evidence: command table, wall times, wave outcomes, M1 repair and the `93fb5c6ac` correction are all consistent with the git log and the logs under `implementation/`. Comparison record `compare-selftest.yaml` validated by the phase move.
