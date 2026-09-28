# Brief 10: repair round 1 (reviews A+B)

## 1. Goal

Repair the agreed review findings on head `ce2902cb8` without weakening
criteria: the stale SKILL `--check` bullet (A-F1, B-F1), the vacuous clash-pair
tree asserts (B-N2), replay stale wording (B-N1ab), and the glob-sensitive
release-match assert (A-N1, plan N8). This brief supersedes brief 8 M5.

## 2. Numbered acceptance criteria

- R1: `.claude/skills/admin-factory-update/SKILL.md` `--check` bullet no
  longer mentions the diff stat; it names the `write:`/`remove:`/`local-edit:`
  operation lines, e.g. "Prints planned `write:`/`remove:` operations and the
  `local-edit:` list, writes nothing beyond the fetch, never aborts a merge."
  Every other SKILL line byte-identical (`git diff` shows one line).
- R2: `check-output.fixtures.ts` clash pair snapshots the inventory before
  each run and asserts against the pre-run snapshot (no more
  `assertTreeUnchanged(dir, snapshotInventory(dir), pre)`). File exits 0.
- R3: `replay-consumer.ts` comment "owned is the release top-level set"
  corrected to exact file paths, and the `warm-state-ok owned=N tops` print
  uses files, not tops. No behavior change.
- R4: `assertOwnedMatchesRelease` builds no argv pathspec from owned paths:
  run whole-tree `git diff --name-only -z <release> HEAD`, filter names in
  process to the owned set (still excluding `.claude/installed-release`
  exactly), and fail naming the first differing owned paths. Keep the
  status-based worktree check as is. Behavior for all current callers
  unchanged; glob-magic owned paths can no longer mismatch.
- R5: targeted singles exit 0: `check-output`, `collisions`, `untouched`,
  `lifecycle-clean`, `lifecycle-edits`, `install`, `lifecycle-first-adoption`,
  `ownership-files`, `markerless-adoption`. Paste ok lines. (B runs the full
  glob plus gates after.)

## 3. Read-first list

- `.claude/skills/admin-factory-update/SKILL.md` (one bullet)
- `.claude/skills/admin-factory-update/test/check-output.fixtures.ts` (clash pair)
- `.claude/skills/admin-factory-update/test/fixture-harness.ts`
  (`assertOwnedMatchesRelease` only)
- `.claude/skills/admin-factory-update/test/replay-consumer.ts` (comment + print lines only)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/update-ownership/file-ownership/plan.md` N7, N8
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the index only on a gap.

## 4. Change list and needed interfaces

Four files: `SKILL.md` (R1, one line), `check-output.fixtures.ts` (R2),
`replay-consumer.ts` (R3, two lines), `fixture-harness.ts` (R4,
`assertOwnedMatchesRelease` body only). R4 sketch: replace the two
`git diff ... -- ...owned` calls with one `gitTry(dir, ["diff", "--name-only",
"-z", releaseSha, "HEAD"])`, split NUL, drop `.claude/installed-release`,
intersect with the owned set, throw listing offenders when non-empty; keep
the failure message prefix "owned set differs from release: ".

## 5. Do-not, reasons and exceptions

- Do not touch U, the test entry, package.json, or any other fixture (the
  repair diff must stay reviewable; a failure caused elsewhere is a mismatch
  with pasted evidence). Exception: a revised brief from B.
- Do not rework replay's adoption stage (B-N1c deferred: unverifiable without
  a real consumer) and do not remove `emitReserved` from `planUpdate` (A-N2:
  intended self-containment of the exported pure function). Exception: none.
- Do not weaken asserts (R2 strengthens, R4 keeps coverage, R1/R3 are wording
  only). Exception: none.
- Do not run the full `test:factory-update` glob (B runs it). Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope
  or an interface. Exception: a revised brief from B authorizing that change.
- Restated: exclusions stand because the repair must stay minimal and the two
  deferred items are decided, not overlooked; the only exception path is a
  revised brief from B.

## 6. Ordered steps

1. Read the four targets and plan N7/N8 (all criteria).
2. Rewrite the SKILL bullet (R1); `git diff` must show one line.
3. Fix the clash-pair snapshots (R2); run the file.
4. Fix the replay comment and print (R3).
5. Rewrite the assert body (R4); run `untouched` then the remaining R5 files.
6. Run section 7 commands.
- Advisory: 4 files, under 10 turns; beyond it return a mismatch.

## 7. Commands

From the worktree root. Never `bun run test:factory-update` (B runs the full suite).

```
AKROGON_BASE=30eb2e894ceb92ebe98e0fbb92b437875205610b
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun .claude/skills/admin-factory-update/test/check-output.fixtures.ts
bun .claude/skills/admin-factory-update/test/collisions.fixtures.ts
bun .claude/skills/admin-factory-update/test/untouched.fixtures.ts
bun .claude/skills/admin-factory-update/test/lifecycle-clean.fixtures.ts
bun .claude/skills/admin-factory-update/test/lifecycle-edits.fixtures.ts
bun .claude/skills/admin-factory-update/test/install.fixtures.ts
bun .claude/skills/admin-factory-update/test/lifecycle-first-adoption.fixtures.ts
bun .claude/skills/admin-factory-update/test/ownership-files.fixtures.ts
bun .claude/skills/admin-factory-update/test/markerless-adoption.fixtures.ts
```

## 8. Done-when, evidence and report

Done when R1-R4 hold with pasted diffs, R5 files exit 0 singly, and section 7
run. Paste the SKILL one-line diff and the new assert body.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
