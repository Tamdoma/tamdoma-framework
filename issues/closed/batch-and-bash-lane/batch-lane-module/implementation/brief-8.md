# Brief 8: repair FR1 (strip inline comments from sync path binding) + test

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/batch-lane-module`
Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/batch-and-bash-lane/batch-lane-module/plan.md` (D6, Repair notes)
Finding: `review-A.md` "Re-check r1" FR1 (repair diff `893681429..2ea065d4d`).

## 1. Goal

Fix the regression introduced by the round-1 repair: `sync` binds `unitpath` to the whole `path:` line tail including inline comments, so `path: c.md  # comment` never matches the file on disk and the unit stays `pending` forever. Comment-bearing `path:` is a documented manifest shape. Plan criterion 7.

## 2. Numbered acceptance criteria

1. A manifest unit with `path: c.md   # output_relpath from unit spec` and the file present on disk syncs to `complete` (the review's live repro).
2. The binding matches awk `$2` parity: first whitespace-delimited token of the `path:` value; quoted paths with internal spaces stay unsupported as under awk.
3. The round-1 regression test still passes unmodified, plus one new assertion or test pinning criterion 1.
4. Full `batch-scripts.test.ts` green; no other behavior changes.

## 3. Read-first list

- `.claude/skills/_shared/scripts/batch-lane.ts` (`sync` function, `unitpath` line only)
- `review-A.md` "Re-check r1" FR1 in `/home/ivan/Work/infra/tamdoma/framework/issues/open/batch-and-bash-lane/batch-lane-module/review-A.md`
- `.claude/hooks/tests/batch-scripts.test.ts` (the round-1 regression test at end of file)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Edit one line in `sync` (`.claude/skills/_shared/scripts/batch-lane.ts`): `unitpath = line.slice('  path:'.length).trim().split(/\s+/)[0]` (first token only; empty stays empty → `pending`).
- Edit `.claude/hooks/tests/batch-scripts.test.ts`: extend coverage for criterion 1 — either add a comment-bearing unit to the round-1 regression fixture or append one small test. Do not weaken any existing assertion.
- This test file is covered by `.claude/hooks/checksums.json`; B hand-updates its hash after the final repair edit, so edit normally and never run the generator.

## 5. Do-not, reasons and exceptions

- Do not touch `create`, `repair`, `check-batch-reads.ts`, `inject-context.ts`, guard code, or any doc; this repair is one `sync` line plus test coverage. Exception: a revised brief from B.
- Do not change canonical-path behavior or counts semantics. Exception: a mismatch return with evidence.
- Do not address nits; they are recorded and non-blocking. Exception: a revised brief from B.
- Do not regenerate checksums; B does the minimal hand-update last. Exception: none.
- On any conflict between this brief and the plan or live code, return a mismatch with evidence instead of changing scope or an interface; the only way forward on a mismatch is a revised brief from B.
- Reasons restated: the repair diff must stay minimal so re-check inspects only the defect; nits are out of this round; checksum writes stay with B to avoid walk-order noise.

## 6. Ordered steps

1. Reproduce FR1 first: sync a fixture with a trailing comment on `path:`, paste the wrong `pending` output (red).
2. `batch-lane.ts` for criteria 1-2: apply the token-split, rerun the probe to green.
3. `batch-scripts.test.ts` for criteria 3-4: add coverage, run the whole file green.

Advisory size: 2 files, under 6 turns.

## 7. Commands

Configured changed-test command (run as work lands):

```bash
export AKROGON_BASE=e1239972329b38c00aa8e99f4e6366e7cafcad5c
bun run hooks:parity && bun run contracts:verify
```

Targeted evidence for this brief:

```bash
bun test ./.claude/hooks/tests/batch-scripts.test.ts
```

Do not run the full suite; B runs it. Do not regenerate checksums; B does that last.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted red-then-green probe output and full-file results, the configured command above passes, and no other file is touched. Report limitations and anything unverified explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
