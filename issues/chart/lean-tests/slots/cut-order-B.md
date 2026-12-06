# cut-order, slot B

Read only, no tests run. akrogon source read at `~/.akrogon/releases/96d7175c31/src` (written `src/` below). `VAL` is the `verify-area-lanes` branch.

## Picks

- Q1: (c), with a fixed order. `verify-area-lanes` lands first, then `heavy-out` built on it, then the trims. Reason: F1 to F3. `heavy-out` is blocked by `verify-area-lanes` and owns `framework:verify:core`, the dead script lines, `verify-on-demand.txt` and the pin cases in `verify-aliases.test.ts`. `hook-lane-trim-area` rebases its on-demand lines after it.
- Q2: (b). The waiver in (a) does not exist (F4). A leaf that is red only on heavy titles waits for `heavy-out` and re-enters merge.

## Findings

- F1, `heavy-out` cannot leave every test file alone. The heavy tests stay unedited, but the wiring test must change. On main `.claude/hooks/tests/verify-aliases.test.ts:1294-1309` fails when any dev-build-emdash test file is not run by `test:emdash-conversion`, and it does not read the on-demand list. `:1311-1318` fails when that script line carries any extra flag, so an ignore flag is refused. Emdash is the largest heavy lane (1,985 s). Every other lane is fine: the orphan check accepts a file on `verify-on-demand.txt` (`:617-620`), and a script whose files are all listed may leave (`:385-388`).
- F2, `verify-area-lanes` already made the split. On VAL `framework:core-heavy` runs `test:emdash-conversion:serial` (29 files) and `test:satellite-network:serial` (4 files) (VAL `package.json:195`, `:67`, `:139`). Built on it, `heavy-out` for these two areas is: remove one token from `framework:verify:core`, list the 33 files on-demand, and change the two cases that pin the chain (VAL `verify-aliases.test.ts:1365-1376`). The other areas still need the nomination list.
- F3, it collides with `verify-area-lanes`. VAL rewrites `framework:verify:core`, `test:emdash-conversion`, `test:satellite-network` and 107 lines of `verify-aliases.test.ts`. `heavy-out` edits all four. Built on main now it would also rewrite `:1294-1318`, which VAL replaces, so VAL would return with a conflict. `verify-area-lanes` is in merge behind `n1-released-trim-area`, which is landing now (batch applied 19:03Z). Smaller overlap: `hook-lane-trim-area` (check.repair) also edits `verify-on-demand.txt`. `n1-released` and `hook-lane` edit only `framework:verify:rest-b/c/d` lines, which `heavy-out` can leave alone by setting a dead script's own line to `true`.
- F4, `--known-red` is not a waiver. It is a yes/no flag on `akrogon verify` and takes no titles (`src/usage.ts:60`, `src/verify.ts:1327`). It runs the merge base and passes only when the base is red on the same test names (`src/verify.ts:299-304`, `:1373`). A green base means fail. Land already does this by itself when one head is red twice (merge-issue `SKILL.md:34`). A heavy test that fails only under load passes on the base, so the leaf goes to `check.repair`. A failure with no test name never qualifies, and `n1-released`'s second red holds `(unnamed) test:emdash-conversion` (run 192245c4). The operator's `akrogon phase <slug> merged` pushes only a batch that was tested (`SKILL.md:56`, my reading of the text).
- F5, `heavy-out` does not end the reds. `n1-released`'s two reds are heavy (`crawl-compare.test.ts`, runs 9b36c9c6 and 192245c4). The `verify-area-lanes` red (run 55caf656) is in `v2-close-order.test.ts`, `site-nav-routes.test.ts` and `.claude/hooks/tests/fixture-weave-recorder-repair.test.ts`. None of the three names a build, boot or browser call (direct grep, a helper may). The last is the 293 s slow test from my W6. These need the 10 s ceiling (K2), not `heavy-out`.
- F6, taking a whole file out also drops its fast cases, with no replacement until its cut leaf lands. All four cut leaves are in plan.synthesis and chained. The door should say this gap is accepted.

## Wrong facts in the fork

- W1, fork:10 "without deleting or editing any test": the wiring test must be edited (F1).
- W2, fork:10 "its lane's `--path-ignore-patterns`": lane lines hold script names. Ignore flags sit on script lines, and on main only `hooks:selftest` has them (`package.json:8`).
- W3, fork:12 and fork:19 "`--known-red` for those titles (operator recovery)": no titles, no operator form (F4).
- W4, fork:5 "Those tests drive ... the reds under load": true for `n1-released`, not shown for `verify-area-lanes` (F5).
