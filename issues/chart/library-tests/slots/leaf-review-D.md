# Leaf review D: library-test-glob

The picks are carried as written in Taken. Three disagreements, one of them blocking. The first two correct my own map, which recommended the pattern and the move without reading this guard.

## M1. Must-fix: the leaf as drafted turns `hooks:selftest` red at merge

`.claude/hooks/tests/verify-aliases.test.ts` (run by `hooks:selftest`, a `framework:verify:core` member) computes which test files each script runs. Its `expandScriptFiles` accepts a token only when `tree.isFile(entry)` or `tree.isDirectory(entry)` is true. Its comment on any other token reads "a name filter or flag value, not a path". The token `./.claude/skills/_shared/libraries/*.test.ts` is neither, so the guard sees no file behind the pattern.

Test "framework:verify closure preserves fast steps, base verify files and base verify names" then lists as `orphaned` every file the base ran that the current scripts no longer run. After pick 3 that is the five moved files: landing-census, ranked-window, provider-ranking, site-design, site-design-constraint. The test expects `orphaned: []`.

The per-leaf check is `framework:verify:cheap`, which does not run `hooks:selftest`. The worker sees green and the merge goes red.

Evidence is a code read. I did not run it, since that needs an edited `package.json`.

Ways out, A's choice:
- Add `verify-aliases.test.ts` to the owned surfaces: teach `expandScriptFiles` a top-level pattern, with one case proving it and one proving it skips nested files.
- Or switch pick 1 to names. Then no guard edit is needed.

## M2. Must-fix (wrong fact): "a name list would leave the next new file unrun the same way"

The same test already names any tracked test file under `.claude/` that is new since the base and reached by no `framework:verify` step (`unwiredNewTests`, comment "the never-wired class issue #447 shipped"). It binds when `AKROGON_BASE` is set, which is the akrogon merge. So a new top-level library test with no script fails the merge today, under either pick. Pick 1's reason "rejected 1b: repeats the cause" does not hold.

With the pattern and no guard edit, this check also names every new top-level file as unwired, although the pattern runs it.

Given M1 and M2, names plus the existing guard is the option with fewer parts. I withdraw my glob preference and my `test:shared-libraries` dissent.

## O1. Optional: criterion wording

- Criterion 2 cites `framework:verify`. "Run by exactly one package.json script" is true today (no other script names these 16) and drops the merge-check citation.
- Criteria 2 and 3 name test files. They are the subject of the work, so I would leave them.
- Criterion 3's breaks are temporary edits to `page-measure.mjs`, which is not an owned surface. Add one line saying so, reverted before commit.
