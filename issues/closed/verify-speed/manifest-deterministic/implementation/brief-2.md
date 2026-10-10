# Brief-2: determinism and rebase tests (U2)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/manifest-deterministic-u2` (starts from the lane HEAD including U1's generator edit)

## 1. Goal

Add the one test file proving done-criteria 1-3: timestamp-only conflict before the change shape, clean rebase after it, byte-identical regeneration, and kept same-entry conflicts (plan D3, D4).

## 2. Numbered acceptance criteria

1. Legacy case: a synthetic 12-entry manifest with the exact pre-change header bytes (`{\n  "_generated": "<iso>",\n  "_version": "1.0.0",\n  "files": { ...` with 2-space indent) is committed on two branches that change entries 1 and 12 respectively; `git rebase` of one onto the other conflicts, and the conflict hunks touch the timestamp line only.
2. New-format case: the same two entry changes on the new shape (same bytes minus the `_generated` line) rebase cleanly with both changes present.
3. Same-entry case: both branches change entry 5 (either shape) and the rebase still conflicts on that entry.
4. Determinism case: running the real `bun .claude/hooks/scripts/generate-checksums.ts` twice over the live hooks tree produces byte-identical `checksums.json`; the parsed JSON has no `_generated` key and `_version` is still `1.0.0`.
5. Fail-first: with U1's generator edit stashed, case 4 goes red; unstashed, green. (Cases 1-3 use fixture bytes and pass either way; state that in the return.)
6. `bun test --isolate ./.claude/hooks/tests/manifest-deterministic.test.ts` is green (note the `./` prefix; without it Bun matches zero tests and exits green).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/scripts/generate-checksums.ts` (post-U1 shape you assert against)
- `.claude/hooks/tests/shared-promotion.test.ts:130-160,275-285` (pattern to copy: `spawnSync('git', ...)`, local `user.email`/`user.name` config, `mkdtemp` root, `git add` + `commit`)
- `package.json` scripts `hooks:selftest` (runs `bun test --isolate ./.claude/hooks/tests`, which picks up the new file by glob)

## 4. Change list and needed interfaces

- Owns: `.claude/hooks/tests/manifest-deterministic.test.ts` (new file; name confirmed free).
- Needs from U1 (landed before this wave): generator without `_generated`, sorted keys. Consumed output: none besides the edited file.
- Must land first: U1. Shared test resource: live `checksums.json` for case 4 only (the double run converges to identical bytes because U3 regens before gates; file-level run only in this brief).
- Rebase mechanics: `git init` scratch repo in `mkdtemp(os.tmpdir())`, `main` base commit with the manifest, branch A changes entry 1 (or 5), branch B changes entry 12 (or 5), `git rebase main` on the other branch; assert exit code and `git status --porcelain` / conflict markers. Set local identity per the copied pattern. Delete scratch in `afterEach`. Keep scratch under `os.tmpdir()`, never inside the worktree (a removed `.git` would otherwise let Git discover the parent worktree).
- New test file needs no `Test-Change:` trailer and no cited source.

## 5. Do-not, reasons and exceptions

- Do not edit the generator or regenerate `checksums.json`. Reason: U1 owns the edit, U3 the regen; case 4 only shells the generator and reads the file. Exception: none.
- Do not mock git or rebase; the standing design requires a real `git rebase`. Reason: git mechanics are the fact under test. Exception: none.
- Do not assert a count of manifest entries. Reason: locked design forbids it. Exception: none.
- Do not add negative or edge cases beyond criteria 1-4 (for example adjacent-entry conflicts). Reason: the brief states adjacent entries can still conflict; testing it adds no required outcome. Exception: a revised brief from A.
- On anything in this brief contradicting the landed U1 edit, return a mismatch with evidence instead of changing scope. Exception: a revised brief from A.
- Restated: one new test file with the four listed cases plus the stash check; no generator edits, no regen, no mocks, no extra cases, and any conflict with U1's landed shape returns a mismatch rather than a workaround.

## 6. Ordered steps

1. (AC1-3) Write the fixture builder (12-entry manifest, both header shapes) and the three rebase cases. Red/green: legacy conflicts, new-format clean, same-entry conflicts.
2. (AC4) Write the determinism case shelling the real generator twice with `spawnSync`, comparing raw bytes, asserting the parsed shape.
3. (AC5) Fail-first: `git stash` the generator edit (it is committed on the lane, so stash the worktree file by checking out the base copy to a temp path and swapping), run only case 4 expecting red, restore, run the file expecting green. If swap mechanics fight you, copy the base generator from `git show AKROGON_BASE:path` over the file temporarily and restore afterwards; the worktree must end identical to wave start plus the new test file.
4. (AC6) Run the file command from section 2 and the section-7 command. Commit only the new test file.

Advisory size: 1 file, under 8 turns.

## 7. Commands

The changed-test command only, with the supplied base (run after installing dependencies in the worktree):

```sh
export AKROGON_BASE=9a2eaadc195c06c31229ab4c9e572044fb8bf18e
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Plus the file-level proof from criterion 6. A runs criterion proof and every `checks` command separately; do not run full `hooks:selftest` or `framework:verify`.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold, both commands are green, and the new-file commit is returned. Paste the file-level run, the stash red/green pair, the changed-test result, and the commit ID. Link each done-criterion (1, 2, 3) to its test name.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
