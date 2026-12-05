# Brief 5 — stop-census check.fix W2: repair the release wiring for F3

## 1. Goal

Repair `.claude/skills/admin-factory-update/scripts/release-build.ts` so a built release tree carries no verification reference to the dropped `.claude/scoreboard` folder, turning the reproduction test A already committed green. The release build strips paths verbatim today; this adds the one file-content rewrite the drop needs.

## 2. Numbered acceptance criteria

1. `a release tree ships no verification reference to the dropped scoreboard and its cheap lane executes` passes in `.claude/scoreboard/release-drop.test.ts` — the release tree's `package.json` has no `test:stop-census` script and `framework:verify:cheap` does not mention it, and `bun run framework:verify:cheap` exits 0 on the release tree with symlinked dependencies.
2. The existing release-drop case (`holds no .claude/scoreboard/ tree entries`) still passes.
3. `bun run test:factory-update` and `bun run test:factory-update-proofs` pass — release-build.ts is those suites' unit under test; run each exactly as written (never plain `bun test` over the factory-update test directory, the proofs need the scripts' timeout).
4. `bun run hooks:typecheck` and `bun run lint` exit 0.

## 3. Read-first list

- `.claude/skills/admin-factory-update/scripts/release-build.ts` — the publish step you extend
- `.claude/scoreboard/release-drop.test.ts` — the reproduction and the existing drop test (read, never edit)
- `.claude/skills/admin-factory-update/scripts/root-files.ts` — the existing package.json merge machinery, as a pattern reference for JSON editing discipline (do not import it; the release rewrite is far narrower)
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

`buildReleaseCommit` currently works in a temp index (`GIT_INDEX_FILE`) with `read-tree` / `rm --cached` / `write-tree`. Extend it so that when `.claude/scoreboard` is among the dropped paths (it is in `RELEASE_DROPS`; make the rewrite conditional on that membership, driven by the `drops` list actually in force), the release tree's `package.json` is rewritten before `write-tree`:

- remove the `test:stop-census` key from `scripts`
- remove the ` test:stop-census` token from the `framework:verify:cheap` command string (single-space-separated removal; the script list is space-separated)

Implementation shape is yours, with these constraints: edit the JSON structurally (parse, mutate, serialize with the repo's existing formatting convention — inspect how package.json is formatted and keep the diff minimal), write the rewritten object into the index (e.g. `hash-object -w` + `update-index --cacheinfo` or an equivalent index-level write — the working tree is not the release tree), and behave correctly when the key or token is absent (no-op, no error). Everything else about the release build (drops, noop detection, parents, env) stays exactly as is.

Paths this unit owns: `.claude/skills/admin-factory-update/scripts/release-build.ts`. You edit nothing else. Creation commit: c2e73f20a2ee2ba8d674648de7a153ae1608df45

## 5. Do-not, reasons and exceptions

- Do not edit any test file — tests are locked; a red or wrong planned test returns as a mismatch with evidence. Exception: none.
- Do not touch `package.json` in the framework checkout — the rewrite happens inside the release build, at release time, never in the source tree. Exception: none.
- Do not strip any other script or path reference — scope is the scoreboard reference alone; if you find another broken reference on the release tree, report it as a known limitation, do not fix it. Exception: none.
- Do not run `git stash` — every worktree shares one stash. To set work aside: commit it as WIP and before returning `git reset --soft <creation commit>` into the unit's one returned commit. Exception: none.
- Run commands unattended: no human waits, no poll or sleep loops, slow commands run once in the foreground with the timeout above their expected time (the cheap-lane execution test takes minutes — size the timeout accordingly); a harness denial is re-expressed inside the same grant, never routed around; a value you need that is undeclared is a mismatch. Exception: none.

## 6. Ordered steps

1. Read the reproduction test and the release build.
2. Implement the conditional package.json rewrite in `buildReleaseCommit`.
3. Run the reproduction: `akrogon run-check --name fix-w2-release-exec -- bun test --isolate --timeout 300000 ./.claude/scoreboard/release-drop.test.ts` — both cases pass (the exec case takes minutes; run once with an adequate timeout).
4. Run the factory suites per criterion 3, then typecheck and lint.
5. Commit everything as ONE commit on top of the creation commit with message `fix(stop-census): release build drops the scoreboard verification reference` — or squash stepwise work per the reset rule.

Advisory size: 1 file, under 20 turns.

## 7. Commands

- `akrogon run-check --name fix-w2-release-exec -- bun test --isolate --timeout 300000 ./.claude/scoreboard/release-drop.test.ts`
- `akrogon run-check --name fix-w2-factory -- bun run test:factory-update`
- `akrogon run-check --name fix-w2-factory-proofs -- bun run test:factory-update-proofs`
- `akrogon run-check --name fix-w2-typecheck -- bun run hooks:typecheck`
- `akrogon run-check --name fix-w2-lint -- bun run lint`
Never `akrogon verify`.

## 8. Done-when, evidence and report

All criteria green with cited `check <label>: <exit> <path>` lines. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
