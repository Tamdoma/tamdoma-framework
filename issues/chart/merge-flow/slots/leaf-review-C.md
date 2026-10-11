# Leaf review C, 2026-10-11

Read all 8 drafts as an implementer. Disagreements only. Lines verified against the checkout today (T3) unless marked T2.

## checkout-sensor
- F1 Criterion 2 misses the motivating defect. `.spec/` is gitignored (.gitignore:4), so `git status --porcelain --untracked-files=normal` (design, Leaf architecture) never lists a `.spec` write. Only the one sentinel (run-with-root-state-guard.ts:55) would see it, and only `.spec/orchestrator/state.md`. Add a criterion: a child that creates any file under `.spec/` in the checkout fails, and the design snapshot must cover ignored paths (`--ignored` or an fs walk of `.spec`).
- F2 Ownership vs scope. The guard script is one file already wrapping framework:verify (package.json:167) and hooks:verify (:178). "Scoped to hooks:selftest first" and "Excluded: framework:verify and hooks:verify scope" cannot both hold by editing that script alone. The seat must choose a flag or a second entry point. Also hooks:selftest runs inside framework:verify:fast (:168) under the already guarded framework:verify (:167), so wrapping :8 nests two guards. Say which form.
- F3 Criterion 5 is the merge check itself (hooks:selftest). Flag.
- Pitfall: the guard sweeps abandoned lanes before spawning (:57-59), a write inside the repo tree under `.temp`. Snapshot after the sweep.

## motion-probe-lane
- F4 Missing blocked-by rejects-assert. The brief's Why says rest-a sets the wall only once cf drops, and core-speed Taken 3a sequences "after 1a and 2a". With cf still the pole (6 of 8 logged runs), criterion 2 "after is shorter" is decided by noise: the 8 logged core walls span 295.7-363.0 s (T1).
- F5 Criterion 2, cleaner form. The wall equals the longest lane plus noise bigger than the expected gain (rest-a 327 s to rest-b 293 s in lane, about 34 s, not the 41-57 s of motion-probe). Proof form: record per-lane times bun prints, three core runs each side, compare the median longest lane. State the otherwise branch as parallel-selftest does: not shorter means revert and close with the measurement.
- F6 Standing design line "optional dependency install is a write, owned path checked" points at nothing. run.js installs into a fresh tmpdir asserted outside the git repo (test/motion-probe/run.js:19, fixture-install/index.mjs:29-31). No checkout write exists to race. Drop the line or the seat hunts for it.

## parallel-selftest
- F7 Criterion 2 misquotes gate-speed Taken Q1 1a: it measures hooks:selftest wall, the decision says "kept only if full framework:verify gets faster". The brief's What says framework:verify, the criterion does not. Align the criterion, as report evidence.
- Pitfall: hooks:selftest already carries `--isolate` (package.json:8) and `--parallel` implies it. `--timings=<file>` is a JSON file of per-file durations written by `--update-timings`; bare `--timings` followed by the test dir fails with EISDIR (T2). "One --timings run" means one run with `--timings=<file> --update-timings`, then the N run reads the file.

## playback-to-core
- F8 Wrong path form. page-measure.mjs is `.claude/skills/_shared/libraries/page-measure.mjs` (:349, :355 confirmed process.exit(3)). The brief gives no directory next to a kit/scripts/lib path. Binary override for criterion 3 is CDP_BROWSER_BINARY or CHROME_PATH (:242).
- F9 Criterion 4 names framework:verify:cheap as proof. Flag. It is also not met inside ownership: tsconfig.hooks.json:16 excludes `.claude/**/tests/**`, no tsconfig sets allowJs, page-measure has page-measure.d.mts but playback-probe.mjs has none. A typecheck home needs a declaration beside playback-probe.mjs, which this design excludes ("probe logic (probe-waits)"). Name the owner.
- Pitfall: "callers that relied on exit code 3": grep over ts/mjs/js outside worktrees finds only test importers of page-measure.mjs. State that no production caller exists, or name one.

## prereq-fails
- Pitfall: test:cf-pages-deploy is `bun test ./.claude/skills/dev-cf-pages-deploy/test/` (package.json:50), a directory. Leaving the smoke file out means listing the other paths or moving the file. Say which, since the reason line must sit beside the file.

## probe-waits
- F10 Wrong lines for "pre-click wait". :401 is `await sleep(SETTLE_MS)` before the initial snapshot (:402), and :97-102 is the 1200 ms scroll settle inside SCROLLED_SNAP_EXPR. The click is clickCenter at :499, followed by `sleep(900)` at :500. A "bounded wait for playing or play rejection" replaces :500. The Taken carries the same lines, so record the correction rather than requote.
- F11 Ownership vs criteria 2-3. playback-probe.test.ts has two cases (:15-16) and one assertion (:29). No missing-video case exists there, and reason fields are not asserted. Criteria 2 and 3 need new cases and assertions, but the design owns the test for "assertion message only". Widen the ownership line or move criteria 2-3 to the probe's own record check.
- F12 Criterion 6 is test:variant-review passing (a core member, package.json:164). Flag.
- Pitfall: site counts. Pattern counts today: playback-probe.mjs setTimeout 14, sleep( 4; motion-probe.mjs setTimeout 6, sleep( 0. The 12 and 5 in the Taken come from another rule. Have the seat list sites by line in the report instead of matching a count.

## rejects-assert
- No disagreement. Pitfall: bun prints per-test durations only on a TTY. Criterion 1 is timed with `time bun test -t '<name>' <file>`. Each test still builds a worktree fixture under `.temp` with `bun install --frozen-lockfile` (unchanged-output.ts:949-956), so the leaf checkout needs node_modules.

## spec-restore
- Pitfall for criterion 3: `.spec/` is gitignored (.gitignore:4), so `git status` cannot prove it. Use `test -e .spec`. A fresh clone also needs `bun install` before hooks:selftest.
- Pitfall: hooks tests also drop the variable inline with their own save and restore: unit-outcome-spine.test.ts:128, step-commit.test.ts:117, batch-scripts.test.ts:733. Out of scope and safe because they pin CLAUDE_PROJECT_DIR to a temp root, but the seat should know they exist when grepping for criterion 1.

ISSUE.md: no disagreement.
