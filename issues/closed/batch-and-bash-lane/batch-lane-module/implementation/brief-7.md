# Brief 7: repair F1 (sync item-local status binding) + regression test

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/batch-lane-module`
Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/batch-and-bash-lane/batch-lane-module/plan.md` (D6 as refined by Repair notes 2026-09-26)
Finding: `review-A.md` F1 (reviewed head `893681429`).

## 1. Goal

Fix the reproducible wrong write: `sync` maps `status:` lines to file-existence by parsed-unit index while recognizing items only on column-0 `- unit_id:` lines, so a non-canonical item (first key not `unit_id`, or flow style) shifts every later `status:` onto the previous unit's existence. Plan criterion 7.

## 2. Numbered acceptance criteria

1. The review's probe input syncs correctly: item `a` (`path:` before `unit_id:`, no file) stays `pending`; item `c` (file exists) stays/writes `complete`; counts printed are `1 complete` and `1 pending`.
2. `status:` lines outside a recognized `- unit_id:`-led item pass through unchanged and are not counted.
3. A unit with empty/missing `path:` inside a recognized item writes `pending`.
4. All existing `batch-scripts.test.ts` sync cases still pass unmodified (canonical path unchanged).
5. One new regression test pins criterion 1 with the reordered-key fixture.

## 3. Read-first list

- `.claude/skills/_shared/scripts/batch-lane.ts` (`sync` function only)
- `review-A.md` F1 in `/home/ivan/Work/infra/tamdoma/framework/issues/open/batch-and-bash-lane/batch-lane-module/review-A.md` (probe input + base-shell behavior)
- `.claude/hooks/tests/batch-scripts.test.ts` (existing sync cases + fixture style)
- Base shell for reference only: `git show e12399723:.claude/skills/_shared/scripts/sync-manifest.sh`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Edit `sync` in `.claude/skills/_shared/scripts/batch-lane.ts`: mirror the awk item-local binding in the line walk. Keep `/^[a-zA-Z_]/` reset and `/^- unit_id:/` recognition; on recognition reset a `unitpath` holder to empty; on `^  path:` inside a recognized item store the trimmed value after `path:`; on `^  status:` inside a recognized item write `complete` iff `unitpath` is non-empty and `<outdir>/<unitpath>` is a file, else `pending`, and count it. Lines outside a recognized item (including any `status:`) pass through untouched. Keep the `updated:` rewrite and the sorted `N status` stdout. Drop the parsed-index `exists[]` mapping (parsed YAML stays only for `output_dir`).
- Edit `.claude/hooks/tests/batch-scripts.test.ts`: add the regression test per criterion 5; do not weaken any existing assertion.
- This test file is covered by `.claude/hooks/checksums.json`; B hand-updates its hash after the final repair edit, so edit normally and never run the generator.

## 5. Do-not, reasons and exceptions

- Do not touch `create`, `repair`, `check-batch-reads.ts`, `inject-context.ts`, guard code, or any doc; this repair is `sync` plus one test. Exception: a revised brief from B.
- Do not change the canonical-path behavior (criteria: existing sync tests pass unmodified). Exception: a mismatch return with evidence.
- Do not address nits N1-N8 / B N1-N2 here; they are recorded and non-blocking. Exception: a revised brief from B.
- Do not regenerate checksums; B does the minimal hand-update last. Exception: none.
- On any conflict between this brief and the plan or live code, return a mismatch with evidence instead of changing scope or an interface; the only way forward on a mismatch is a revised brief from B.
- Reasons restated: the repair diff must stay minimal so re-check inspects only the defect; nits are explicitly out of this round; checksum writes stay with B to avoid walk-order noise.

## 6. Ordered steps

1. Reproduce F1 first: run the review's probe input against the current module, paste the wrong output (red).
2. `batch-lane.ts` `sync` for criteria 1-3: implement item-local binding, rerun the probe to green.
3. `batch-scripts.test.ts` for criteria 4-5: add the regression test, run the whole file green.

Advisory size: 2 files, under 8 turns.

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

Done when criteria 1-5 hold with pasted red-then-green probe output and full-file results, the configured command above passes, and no other file is touched. Report limitations and anything unverified explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
