# Sub-brief U2 — verify-aliases retirement rule for removed `tsc -p` steps

## 1. Goal

Plan decision D5: give `.claude/hooks/tests/verify-aliases.test.ts` a retirement rule that excuses a removed base `tsc -p` step when a surviving `framework:verify` `tsc -p` step's program covers every retired-program file still in the worktree. This makes the real `missingNames` check accept the deleted `hooks:typecheck:state-fixtures` (its 5 files now live inside `tsconfig.hooks.json`'s program).

## 2. Acceptance criteria

1. Three new top-level helpers exist (pure, beside `retiredUnderSkillsTypecheck`):
   - `tscProjectConfigArg(body: string): string | undefined` — the `-p`/`--project` value of a `tsc` segment (both `-p cfg` and `-p=cfg`; `undefined` when no `tsc -p` segment).
   - `tscProgramFiles(config: { include?: string[]; exclude?: string[] }, files: string[]): Set<string>` — expands `include` globs over `files` (a pattern without `*` or `?` gets `/**/*` appended; literal `.ts` paths included verbatim), subtracts `exclude` globs, keeps `.ts`/`.d.ts` entries only.
   - `retiredCoveredBySurvivor(retired: Set<string>, survivor: Set<string>, stillThere: (f: string) => boolean): boolean` — filter `retired` to files where `stillThere(f)` is true; `false` when the filtered set is empty; otherwise `true` iff every filtered file is in `survivor`.
2. `retiredUnderSurvivingTscProject(baseManifest, name, currentManifest, closureRoot, tree)` (plus the base tree the caller already has — match the file's existing parameter style):
   - `false` when `name` exists in `currentManifest.scripts`, or `tscProjectConfigArg(script(baseManifest, name))` is `undefined`, or the retired project's config file still exists in `tree` (worktree) — a kept config means ordinary removal, not a program retirement.
   - Reads the retired config from the **base** tree (`git show <base>:<config>` via the existing `spawnSync` pattern; `manifestAt`-style helper `configAt(ref, path)`), expands it over the base tree's files.
   - For every current script whose body has a `tscProjectConfigArg` and which `effectiveSteps(currentManifest, closureRoot)` contains, reads its config from the **worktree** (`fs.readFileSync` like the existing `tsconfig.skills.json` read) and expands over the worktree tree's files; union into `survivor`.
   - Returns `retiredCoveredBySurvivor(retiredFiles, survivor, (f) => tree.isFile(f))`.
3. The `missingNames` loop accepts the new exemption: the `!runsOnlyDeletedFiles(...) && !retiredUnderSkillsTypecheck(...)` condition gains `&& !retiredUnderSurvivingTscProject(...)` with the same arguments style.
4. The two committed failing tests (`a removed tsc -p step is excused only while a surviving tsc -p step covers its files`, `tsc -p project file expansion honours include globs and exclude`, currently `ReferenceError`) pass unchanged. They pin: covered→true, narrowed survivor→false, deleted-file filtered→true, all-deleted→false; `include`/`exclude` glob expansion; `-p` arg forms.
5. `runsOnlyDeletedFiles`, `retiredUnderSkillsTypecheck`, `tscFileArgs`, `skillsTypecheckInClosure` keep their current behavior (no edits needed beyond what's required; prefer zero changes there).
6. `Bun.Glob` is the matcher (existing file style). Brace globs are NOT supported by the configs involved; no brace expansion needed.

## 3. Read-first list

`.claude/hooks/tests/verify-aliases.test.ts` whole file (the only file this unit owns), `tsconfig.hooks-tests-fixtures.json` (the retired project shape), `tsconfig.hooks.json` and `tsconfig.skills.json` (surviving project shapes), `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned path: `.claude/hooks/tests/verify-aliases.test.ts` only. Prerequisite: U1 (the worktree must already hold the new `tsconfig.hooks.json` and deleted `hooks:typecheck:state-fixtures` for the real-run criterion to pass at wave end — A runs that proof; the unit's own targeted test is self-contained). No shared test resource. Worktree creation commit: filled by A at spawn.

## 5. Do-not

- Do not change any existing test's expectations; the two new tests are already committed — a failing one is a mismatch to A, never an edit.
- Do not edit `package.json`, any tsconfig, or any other file; other units own them.
- Do not weaken the check: an exemption that excuses a step when the surviving program misses covered files is a bug, not a fix.
- Do not run `git stash` (shared stash); WIP commit + `git reset --soft <creation commit>` into one commit before returning instead.
- Do not run `akrogon verify`/`akrogon phase`/framework:verify scripts.
- Restated: one file, three helpers + one wiring line; anything else is a mismatch.

## 6. Ordered steps

1. Read the file's `missingNames` block, `retiredUnderSkillsTypecheck`, `tscFileArgs`, `manifestAt`, `baseTree`, `worktreeTree`.
2. Add `configAt(ref, configPath)` reading worktree or `git show` per ref (mirror `manifestAt`).
3. Add `tscProjectConfigArg`, `tscProgramFiles`, `retiredCoveredBySurvivor`, `retiredUnderSurvivingTscProject`.
4. Wire into the `missingNames` loop per criterion 3.
5. Run section-7 commands; commit as one commit with a `Test-Change: .claude/hooks/tests/verify-aliases.test.ts` trailer naming that helpers/wiring were added and no existing expectation changed.

Advisory size: 1 file, under 25 turns.

## 7. Commands

- `akrogon run-check --name u2-verify-aliases -- env AKROGON_BASE=d96cde15e4dd56df4be5aad6db93b954631658f8 bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts`

Must exit 0 — including the real `missingNames` case: with `AKROGON_BASE` at the pre-change revision and the worktree holding U1's config, `hooks:typecheck:state-fixtures` must NOT appear in `missingNames` while its files sit inside the surviving `tsconfig.hooks.json` program. If the worktree does not yet contain U1's edits, run anyway and report: the two unit tests must pass; report the `missingNames` result either way so A can judge.

## 8. Done-when, evidence and report

Both new tests pass, full file green, `check u2-verify-aliases:` line cited, one commit with the `Test-Change:` trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
