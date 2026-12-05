# Sub-brief 2: provider-path-resolve U2 — documentation rewrite to repo-root commands

Worktree: `/home/ivan/.akrogon/worktrees/framework/provider-path-resolve-u2` (detached at `c04295a93a`, the leaf's committed HEAD).

## 1. Goal

Implement plan.md decision D5 for the leaf provider-path-resolve: every documented invocation of an `arch-discover-providers` script runs from the repo root as `bun .claude/skills/arch-discover-providers/scripts/<script>.ts`, and no file under the skill tells the reader to run a script from the skill directory. The two `criterion 5` tests in `provider-paths.test.ts` are red on the branch right now and define the contract.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/arch-discover-providers/test/provider-paths.test.ts -t "criterion 5"` passes in your worktree.
2. Every rewritten command keeps its exact flags, placeholders and order — only the script path and the working-directory instruction change. Exit-code routing prose, halt tables and every other sentence stay byte-identical.
3. Prose references to a script by relative name that are not commands (for example `` `scripts/build-pools.ts` owns the checks``) stay as they are; they name a file inside the skill, not a command.

## 3. Read-first list

- `.claude/skills/arch-discover-providers/test/provider-paths.test.ts` — the `criterion 5` describe block, which defines the two scans you must satisfy.
- `.claude/skills/arch-discover-providers/SKILL.md` — step-2 preflight commands and steps 5-8.
- `.claude/skills/arch-discover-providers/kit/quickref.md` — preflight, probe-source and finalize command references.
- `.claude/skills/arch-discover-providers/subroutines/finalize/{build-providers-file,build-pools-file,dilutor-fit,topic-facts}.md` and `.claude/skills/arch-discover-providers/subroutines/discovery/{about-titles,topic-ownership,search-pools-citations}.md`.
- `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md` — verify it carries no script commands; unchanged.
- `ponytail.md` in the implement-issue skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).

## 4. Change list and needed interfaces

Nine owned files: `SKILL.md`, `kit/quickref.md`, `subroutines/finalize/build-providers-file.md`, `subroutines/finalize/build-pools-file.md`, `subroutines/finalize/dilutor-fit.md`, `subroutines/finalize/topic-facts.md`, `subroutines/discovery/about-titles.md`, `subroutines/discovery/topic-ownership.md`, `subroutines/discovery/search-pools-citations.md`.

Mechanical rewrite rules:

- `bun scripts/<script>.ts` → `bun .claude/skills/arch-discover-providers/scripts/<script>.ts` wherever it is a command (inline or fenced block), for `build-providers.ts`, `build-pools.ts`, `dilutor-fit.ts`, `topic-facts.ts`, `probe-source.ts`.
- "Run from the skill directory", "Run every command from the skill directory", "from the skill directory run" and equivalent instructions are removed; where a lead-in sentence is needed for readability, it says the commands run from the repo root. No page may keep the words "skill directory" in any casing.
- Keep the exact continuation-backslash layout and placeholders of each fenced command.

Depends on: nothing. No shared test resource. Created at leaf commit `c04295a93a`.

## 5. Do-not, reasons and exceptions

- Do not write or edit any test file or any `.ts` file: tests are locked after planning and scripts belong to the parallel unit. Exception: none.
- Do not touch exit-code routing prose, halt descriptions or schema references — the brief locks them. Exception: none.
- Do not edit `subroutines/discovery/search-providers.md`, the schemas folder, or `test/` content. Exception: none.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from me authorizing that change.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft c04295a93a` and make the unit's single returned commit once, so my cherry-pick of that one commit carries all the work.
- Run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout set above its expected run time and wait on its exit inside your turn. Re-express a harness denial of a command inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch to me with the denial text verbatim. Name no env file path on a command line. The reason is that no human answers a seat's command, and you read only this brief; there is no exception.

These exclusions exist because tests are locked, scripts and routing prose are outside this unit's scope, and unattended operation is the only mode a worker has; the only exceptions are the ones stated.

## 6. Ordered steps

1. Read the criterion-5 scan tests so you know exactly what is measured.
2. Grep the skill tree for `skill directory` (case-insensitive) and `bun scripts/` to enumerate every rewrite target; check each hit in context.
3. Rewrite the nine files per section 4.
4. Run the section-7 command until green.
5. Commit once on the detached HEAD with a message naming the unit. Return the commit id.

Advisory size: 9 files, under 40 turns.

## 7. Commands

```bash
akrogon run-check --name u2-tests -- bun test ./.claude/skills/arch-discover-providers/test/provider-paths.test.ts -t "criterion 5"
```

Your worktree needs no `bun install` (the scan tests import only node builtins; the file's other tests are filtered out). Never `akrogon verify`, never the full suite; those are mine. Do not run the unfiltered file and do not treat the other tests' red as yours.

## 8. Done-when, evidence and report

Done when section 2's criteria hold and the commit sits on your detached HEAD. Report back with `hc send t4vt "..."` carrying the four fill-in lines plus your commit id and the cited `check u2-tests: <exit> <path>` line. Keep command output through `akrogon run-check` and cite the printed `check <label>: <exit> <path>` line; at most a short excerpt pasted. Never stop a process by command-line pattern; use `akrogon stop-run <run-id>` for a run you started.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
