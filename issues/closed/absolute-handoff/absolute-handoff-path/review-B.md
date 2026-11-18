# Review B: absolute-handoff-path

Date: 2026-11-18. Phase: check.review. Verdict: **fix**.

Base: `f6d78babaae90643224328b13a5a95ee9bab769d`
Reviewed head: `0178f6de0982fc1109d7e796cf8c1eb07a7fd4af`

## Findings

### F1 — Fix: canonical invocation instructions still reject the newly supported path form

Location: `.claude/workflow/orchestrator/invoke-contract.md:121`.

The canonical Step 6 says the handoff argument is marker-rooted or repo-relative and that “native absolute paths are not supported.” This leaf makes absolute paths under the repo or spec root supported, so that instruction is now false.

Realistic source: an orchestrator following this canonical procedure receives the absolute filenames printed by `.claude/skills/_shared/scripts/batch-lane.ts:200`. The procedure tells it those filenames are unsupported, requiring conversion or rejection of the producer's valid output. This contradicts the integration the brief explicitly fixes and leaves the documented invocation contract inconsistent with the implementation.

Trace: `emitHandoffs` prints `join(opts.handoffDirAbs, file)`. Skill normalization passes `toolInput.args` to `prepareHandoffOwnershipForExecution` / `parseHandoffFile` (`infrastructure/enforcement/normalize.ts:70-75`). The changed `handoff.ts:41-52` accepts the absolute in-root filename. Context injection also resolves native absolute paths through `context-build.ts:107-108` and `resolveRepoPathWithOps`. The existing Step 6 sentence was read directly, not inferred from a search result.

Gap: plan D4 and its Docs affected conclusion incorrectly say no agent or human document names this convention. Update Step 6 to describe the supported in-root absolute form and preserve the existing convention forms. No prose assertion test is needed.

## Implementation and criteria

- C1: the saved final run proves identical handoff objects for absolute in-repo, `.spec/...`, and `/.spec/...` spellings. The pre-fix run fails the absolute spelling.
- C2: the outside-repo spec-root override test fails before the fix and passes on the reviewed head.
- C3: sibling-prefix and escaping-symlink inputs return null. The saved deliberate-break runs demonstrate that each assertion catches the corresponding faulty resolver.
- C4: the diff removes only the named lesson line and appends the required Applied line in the same product commit. The shared resolver removes the lesson's absolute-path double-join mechanism for every reader of in-root absolute handoff files.

The `.spec` delegation remains first. Longest-root selection, directory boundaries, realpath containment against the matched root, and the unchanged outside-root convention join match the design. `/seo/...` still takes that same join. The existing null-on-missing contract and all callers remain unchanged. No AREA.md file is changed. No other product defect or Nit found.

## Verification evidence

All cited logs were read back with `akrogon log`.

- Pre-fix: `check handoff-abs-red: 1 implementation/check-handoff-abs-red-1794958987742-2013254.log` reports 8 pass, 2 fail, with failures for C1 absolute and C2.
- Deliberate breaks: `handoff-abs-sibling-violation-1794958993327-2014965.log`, `handoff-abs-symlink-violation-1794958999080-2016112.log`, and `handoff-abs-convention-violation-1794959005960-2017151.log`, all under `implementation/check-`, contain the expected failing assertions. These are discarded product mutations, not changed expectations.
- Reviewed-head proof: `check handoff-abs-final: 0 implementation/check-handoff-abs-final-1794959091269-2032985.log`, 10 pass, 0 fail. The test file and its helpers have no later changes.
- Required checks: verify receipt `a3d157d6-fa0d-4339-a342-6340dcbe331c` records the reviewed SHA, setup 0, and `cheap` exit 0. Log: `implementation/check-cheap-1794959120356-2033148.log`.
- Report correction: `framework:verify:cheap` does not run `hooks:selftest`, contrary to plan D5 and the report's whole-hooks-suite claim (`package.json:180-181`). B filled that missing regression evidence without replacing any required check: `akrogon run-check --name review-b-hooks -- bun run hooks:selftest` produced `check review-b-hooks: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/absolute-handoff/absolute-handoff-path/implementation/check-review-b-hooks-1794959382277-2102694.log`. Result: 5429 pass, 7 skip, 0 fail across 351 files. The skipped recordings are unrelated to this leaf and no runner configuration changed in the diff.
- `git diff --check` passes. Worktree remains clean.

No planned criterion proof was skipped, filtered, or disabled. No proof-command correction changes a criterion's boundary. No paid or live operations, grants, counts, or cleanup obligations apply.

## Test-Change trailers

`fdc33bcb4daa397c0ad8e75e1240246f82f7bb1b`:

> Test-Change: .claude/hooks/tests/handoff.test.ts adds parseHandoffFile cases proving the absolute-handoff-path criteria; red on current code (absolute spelling double-joins), product code unchanged

Accepted: this existing file matches `src/test-files.ts` via its `tests` directory and `.test.ts` basename. The diff adds criterion tests and preserves every existing assertion. The trailer cites the leaf criteria, and the recorded red run supports its reason. The product commit changes no test file. No other Test-Change trailer exists in the reviewed range.

## Operator actions

None.

## 2026-11-18 check.repair

Reviewed both initial reviews at `0178f6de0982fc1109d7e796cf8c1eb07a7fd4af`. A has no Fixes. B's F1 is repaired in its own commit, `a96e40ec13cd9b5f40809d38a3ea4a254c86e4c5` (`docs(handoff): describe supported absolute invocation paths`).

F1 before, `.claude/workflow/orchestrator/invoke-contract.md:121`:

> marker-rooted `/.spec/...` or repo-relative; native absolute paths are not supported.

F1 after, same location:

> marker-rooted `/.spec/...`, repo-relative, or native absolute under the repository root or configured spec root. Native absolute paths must remain inside their matched root after symlink resolution.

The repair changes only this instruction. It preserves convention spellings and documents the resolver's matched-root containment. A search of workflow and documentation Markdown found no other instruction saying absolute handoff paths are unsupported. No test asserts prose wording, and no test file changed.

Verification on repaired head `a96e40ec13cd9b5f40809d38a3ea4a254c86e4c5`:

- Locked setup: `check repair-b-setup: 0 implementation/check-repair-b-setup-1794959491309-2377301.log` (frozen install, no changes).
- The exact planned proof command, written by A, passed: `akrogon run-check --name handoff-abs-paths -- bun test ./.claude/hooks/tests/handoff.test.ts`. Result: `check handoff-abs-paths: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/absolute-handoff/absolute-handoff-path/implementation/check-handoff-abs-paths-1794959496881-2381965.log`, 10 pass, 0 fail. Read back with `akrogon log`.
- C4's lesson diff is unchanged. The earlier whole-hooks evidence remains valid because this repair changes no test, helper, fixture, config, lockfile, or product input to that suite.
- `akrogon verify`: `verify leaf a96e40ec13cd9b5f40809d38a3ea4a254c86e4c5: green`. Receipt `c81c119e-7678-4e29-9066-b6cd880f8518` records setup 0 and cheap exit 0. Log: `implementation/check-cheap-1794959530274-2387522.log`.
- Repair diff passes `git diff --check`. The worktree is clean.

No remaining Fixes, Nits, operator actions, or items handed to A. Ready for merge.
