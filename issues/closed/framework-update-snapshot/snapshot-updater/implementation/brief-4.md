# Brief 4: refusal, collision, install, check fixtures

## 1. Goal

Cover negative and edge fixtures: refusals, collisions, install triggers, check mode, untouched work. Covers plan D8 and checklist step 3 (second half).

## 2. Numbered acceptance criteria

1. Fixtures pass for: dirty marker refused; each refusal (non-empty index, uncommitted owned change, unfinished merge, unfinished rebase, bad tamdomasource URL, incoming tree with top-level `.spec` or `issues`); nested and prefix collisions for untracked and ignored files; unrelated unstaged project edit untouched; `bun.lock` change triggers install; `--overwrite` of locally changed `bun.lock` triggers install; install failure leaves the printed recoverable state; `--check` with and without a paused merge writes nothing beyond the fetch.
2. Every fixture runs from a scratch consumer without `node_modules`; install-trigger cases assert `node_modules` appears and owned still matches release.
3. Refusal and collision cases assert zero tree change (inventory plus commit count). `--check` cases assert zero commits and zero worktree change beyond the fetch.
4. `bun run test:factory-update` passes all files from this brief plus prior briefs and writes the tmpdir log.

## 3. Read-first list

- `.claude/skills/admin-factory-update/test/fixture-harness.ts` (pair builder, inventory, assertions)
- `.claude/skills/admin-factory-update/test/lifecycle-clean.fixtures.ts` (pattern to copy for setup plus assertions)
- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (refusal exits and check output only, do not edit)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Copy pattern: lifecycle fixture structure from brief 3. Open the grounding index only on a gap.

## 4. Change list and needed interfaces

New files under `.claude/skills/admin-factory-update/test/`:

- `refusals.fixtures.ts`: one case per refusal: dirty marker, non-empty index, uncommitted owned change, paused merge with MERGE_HEAD not equal to release, cherry-pick in progress, rebase in progress, tamdomasource at wrong URL, incoming with top-level `.spec`, incoming with top-level `issues`. Each asserts exit 1 (refusals, not stops) and zero tree change.
- `collisions.fixtures.ts`: untracked file where incoming file lands; ignored file where incoming file lands; untracked dir over incoming file; incoming dir over untracked file; prefix sibling (`foo` vs `foobar`) does not collide. Each asserts exit 1 and zero tree change.
- `install.fixtures.ts`: `bun.lock` changed triggers install (`node_modules` created, owned matches); `--overwrite` with locally changed `bun.lock` triggers install and lists the edit; install failure (broken lock or forced non-zero install via overlay) exits 1, prints the `git restore --source=HEAD --staged --worktree --` line, marker not written, recovery restores the tree.
- `check-mode.fixtures.ts`: `--check` clean prints stat plus edit list, exit 0, zero commits, zero worktree change; `--check` with paused merge reports without aborting (MERGE_HEAD still present), zero commits.
- `untouched.fixtures.ts`: unrelated unstaged edit outside owned plus untracked consumer file survive a successful run byte-identical.

Interfaces (use as-is): harness `runRunner`, inventory and assert helpers; runner exits 0 done, 2 stopped, 1 error; `--check` prints `git diff --stat HEAD <incoming> -- <owned>` plus edit list. Collision rule: equal path or either path a `dir/` prefix of the other. State assertions only, except literal restore line and stat output presence.

## 5. Do-not, reasons and exceptions

- Do not edit the runner, harness, run-fixtures, package keys, docs, forwards, or brief-3 fixtures. Reason: owned elsewhere. Exception: none.
- Do not run fixtures against the live worktree; temp repos only. Reason: a prior leaf destroyed its worktree this way. Exception: none.
- Do not create `test/replay-consumer.ts`. Reason: reserved to update-replay-harness. Exception: none.
- Do not assert message wording beyond literal command strings, the restore line, and exit codes; assert state. Reason: wording checks rot. Exception: none.
- Do not change locked scope or interfaces; return a mismatch with evidence to the plan author instead of changing scope or an interface. Reason: briefs are contracts. Exception: a revised brief from B authorizing that change.
- Restated: five fixture files only; harness gaps are mismatches for B, not local edits, unless B revises the brief.

## 6. Ordered steps

1. Read harness plus one lifecycle fixture pattern (criteria 1-3).
2. Write `refusals.fixtures.ts`, run directly until green (criterion 1, 3).
3. Write `collisions.fixtures.ts` and `untouched.fixtures.ts`, run each directly (criteria 1-3).
4. Write `install.fixtures.ts` and `check-mode.fixtures.ts`, run each directly (criteria 1-3). For install failure, verify the recovery command actually restores before asserting.
5. Run `bun run test:factory-update` and confirm the tmpdir log (criterion 4).

Advisory size: 5 files, under 20 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
AKROGON_BASE=5234db4668636cd438d31e14199d17a2cd65e601 bash -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Targeted checks: `bun .claude/skills/admin-factory-update/test/<file>` per fixture, then `bun run test:factory-update`.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted per-file runs, suite run, and log path.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
