# Brief R2: scope equality by set in the seal (review-B F2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/copy-review-record-r2` (created at commit `832abb8053` — edit there, commit there). Your base already contains the F1 path-resolution repair; do not re-implement it.

## 1. Goal

Repair review finding F2: the seal's scope comparison must be equality as SETS, so a handoff `inputs.unit_ids` array with repeated ids (legal in framework arrays) can never match a wider record scope and leak out-of-scope entries, while comparing equal to its own deduplicated set. The record writer deduplicates too, per plan D6's "sorted deduplicated unit ids".

## 2. Numbered acceptance criteria

1. The already-committed test "copy review seal refusals > scope equality is by set: repeated handoff ids never write out-of-scope entries" in `.claude/hooks/tests/review-copy-edit.test.ts` passes (red on your base — do NOT edit it or any test; a wrong or red planned test is a mismatch returned to me). It asserts: `[alpha, alpha]` handoff vs record scope `[alpha, beta]` REFUSES `scope_mismatch` writing nothing; `[alpha, alpha]` vs record scope `[alpha]` SEALS.
2. Every other test in that file passes — 24 pass before your change (all green except the one reproduction), 25 pass 0 fail after.
3. `bun test ./.claude/hooks/tests/check-review-edit-selection.test.ts` stays 6 pass 0 fail.
4. `record satellite --units` with a duplicated id stores the scope deduplicated (plan D6). No new test for this; it is the same normalization applied at the record boundary.

## 3. Read-first list

- `.claude/skills/write-review-copy/scripts/seal-copy-review.ts` — the `sameScope` comparison (~L140) you repair.
- `.claude/skills/write-review-copy/scripts/check-review-edit.ts` — the record-side scope write `[...ids].sort()` (~L560) and the check-time scope comparison (~L568). NOTE: the CLI already dedupes `--units` at parse time (L545 `[...new Set(...)]`), so `ids` never repeats there; your record-side change is conformance to D6's stored shape, not a bug fix.
- `.claude/hooks/tests/review-copy-edit.test.ts` — the red reproduction test near the end (read-only).
- `ponytail.md` in `/home/ivan/.pi/agent/skills/implement-issue/`.

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/write-review-copy/scripts/seal-copy-review.ts` and `.claude/skills/write-review-copy/scripts/check-review-edit.ts`. Nothing else.

Binding facts:

- In the seal: compare `unitIds` and `scope` as sets — deduplicate both (e.g. `new Set(...)`) before the length and inclusion test. `[alpha, alpha]` vs `[alpha]` is then equal (seals), `[alpha, alpha]` vs `[alpha, beta]` is unequal (refuses). Nothing else about the comparison changes: both-absent still means the whole lane.
- In `check-review-edit.ts`: the record write `scope: [...ids].sort()` becomes sorted AND deduplicated (`[...new Set(ids)].sort()`), matching plan D6 verbatim. The check-time comparison `ids.length === scope.length && ids.every(...)` may stay as-is or be normalized the same set way — with both sides already deduplicated both forms are equivalent; pick the smaller diff.
- Do not change validation, refuse reasons, or any other behavior.

## 5. Do-not, reasons and exceptions

- Do not write or edit any test file — a wrong or red planned test is a mismatch, return it with evidence. Exception: none.
- Do not touch path resolution — R1 landed it. Exception: none.
- Do not edit any other file. Exception: none.
- Never run any `git stash` subcommand — every worktree shares one stash. To set work aside: commit as WIP and, before returning, `git reset --soft 832abb8053` and make the unit's single returned commit.

## 6. Ordered steps

1. Read the files in section 3.
2. Apply the set-equality repair in the seal and the dedup in the record write.
3. Install deps (`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`), run the section-7 commands, iterate until green.
4. Commit one commit, message starting `fix(copy-review-record): compare review scopes as sets`.

Advisory size: 2 files, under 10 turns.

## 7. Commands

- `bun test --timeout=30000 ./.claude/hooks/tests/review-copy-edit.test.ts` — must end 25 pass 0 fail.
- `bun test ./.claude/hooks/tests/check-review-edit-selection.test.ts` — 6 pass 0 fail.
- `bun run skills:typecheck` — no errors.

Keep command output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Both commands green, one commit exists in your worktree, and you return the commit id plus this report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
