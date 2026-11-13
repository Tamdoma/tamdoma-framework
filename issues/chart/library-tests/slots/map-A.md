# Map A: library-tests

Written blind, 2026-11-13, before reading map-B/C/D.

## Evidence

- Reachability (scratch script over package.json scripts, every chain from `framework:verify`): 11 of 16 `*.test.ts` directly under `.claude/skills/_shared/libraries/` are reached by no script: tree-hash, page-measure, page-measure-runtime, page-measure-full-id, page-measure-lifecycle, homepage-design, static-http, build-record, satellite-site-capture, chrome-copy, satellite-review-records. Reached: landing-census (`test:landing-census`), ranked-window and provider-ranking (`test:satellite-content`), site-design and site-design-constraint (`test:homepage-design`). Grep for each unreached file name in `.ts/.json/.md/.mjs/.yaml` outside `issues/` finds no runner either (only page-measure.test.ts naming page-measure-full-id in a comment, and design-prep.test.ts naming homepage-design).
- issues/config.yaml: `checks: cheap: bun run framework:verify:cheap` (per leaf), `merge_checks: verify: bun run framework:verify` (at merge). `framework:verify:core` runs its 16 scripts with `bun run --parallel`, so `test:audit-satellite-network` runs at the same moment as `test:render-satellite`, `test:variant-review`, `test:playback-probe` and others.
- Each file run alone with `bun test --isolate <file>`, all 11 started together on 2026-11-13 (A): tree-hash, static-http, build-record, chrome-copy, homepage-design, satellite-review-records pass in about 1 s each; page-measure-full-id 3 s; page-measure-lifecycle 7 s; satellite-site-capture 19 s; page-measure-runtime 4 pass 1 fail in 37 s; page-measure.test.ts (2375 lines, launches browsers) still running past 5 minutes under load. An in-flight leaf (label-lines, worktree ~/.akrogon/worktrees/framework/label-lines) runs page-measure.test.ts with `--timeout=240000` as its own proof.
- page-measure-runtime fail: `expect(tmpPmEntries()).toEqual(before)` where `tmpPmEntries` reads the machine-wide `/tmp` for `page-measure-*` entries (page-measure-runtime.test.ts, `tmpPmEntries` and the long-TMPDIR test). Any other page-measure run on the machine at the same time adds an entry, so this assertion fails whenever another browser-measuring test runs in parallel, which `framework:verify:core --parallel` guarantees.
- learnings/LESSONS.md 2026-11-12: a sibling test no configured check runs stayed red unseen.
- Repo-wide: about 108 of 758 `.claude/**/*.test.ts` are reached by no script chain (54 under dev-build-emdash/test, 23 under _shared/libraries including subfolders, 20+ under workflow/scripts). Approximate: some may be run by other runners.

## Forks

F1 · What happens to a file that fails or flakes when wired in?
- 1a (pick) Fix the test's isolation in the same leaf when the defect is in the test (page-measure-runtime reads global `/tmp`: scope it to the test's own TMPDIR or compare only entries the test created). Reason: the test guards a real past regression (socket path length, link cleanup); deleting it loses that. Cost: small edit.
- 1b Leave the flaky file out and record it. Cost: the guard stays dead.
- 1c Delete it. Only if another test catches the same bug; none named yet.

F2 · Name the files or use a glob?
- 2a (pick, tentative) Name the 11 files in the script, like every other script in package.json. Reason: explicit, matches repo style; a glob would also run the 5 files already run elsewhere twice.
- 2b A shell glob `./.claude/skills/_shared/libraries/*.test.ts` in the script, and remove the 5 from their current scripts. Reason: a new library test is run without anyone remembering; cost: touches three other scripts, and must check Bun's script shell expands globs.

F3 · Is `test:audit-satellite-network` the right home?
- 3a (pick, tentative) A new script `test:shared-libraries` added to `framework:verify:core`'s list. Reason: these files test shared libraries used by many skills, not the satellite audit; a separate script keeps failures named by owner. But the operator approved "the existing test:audit-satellite-network script"; a new script name in core is the same change to what blocks (the same files block merges at the same point), so no new approval is needed.
- 3b Append to `test:audit-satellite-network` as approved verbatim.
- 3c Fold into `hooks:selftest`. Rejected: its path is `.claude/hooks/tests`.

F4 · Do the slow browser files belong at merge?
- page-measure.test.ts ran past 5 minutes under load; `framework:verify` runtime grows by its wall time only if it is longer than the longest parallel script. Need a quiet-machine measure.
- 4a (pick) Wire all 11, measured; split heavy files with `--timeout` like `test:browser-owner` does.
- 4b Leave page-measure.test.ts out as too slow. Cost: the main capture library has no merge test.

F5 · The wider class (108 files repo-wide)?
- 5a (pick) Recorded only and seeded. Reason: the operator's approval covers these 11 files; wiring more is a new change to what blocks (signposts 4a) and the 54 under dev-build-emdash may be live tests deliberately not run.
- 5b Add a guard test that every `*.test.ts` is reached. A new blocking check: needs a new operator row.

## Pitfalls

- Parallel scripts share `/tmp`, ports and Chrome: page-measure-runtime proves it. Removed by F1 1a and by running the wired files in one `bun test --isolate` call (Bun runs files in one process sequentially unless `--parallel`).
- Wiring a red file blocks every merge: each file must pass at the leaf's head, proven with the exact script.
- A leaf branch editing a test file that another in-flight leaf (label-lines) also edits: merge conflict only, no dependency.

## Other questions

- Does Bun's `bun run` shell expand globs in package.json scripts? (only matters for 2b)
