# Brief 1: U1 — copy paths (plan D1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/reference-apply-port-u1`, created detached at commit `01569d27e7c221be005f4dea80df7bfb3678646c`.

## 1. Goal

Write every COPY-listed path of the Buffalo reference range into this worktree, byte-identical to its R1 blob. Plan decisions D1 (derived classification) and the brief's byte-identity criterion 1.

## 2. Acceptance criteria

1. Every path classified `COPY` by the derivation in section 4 exists in the worktree and is byte-identical to `git -C "$BUFFALO" rev-parse 12d61837f6e77a9597b144a3f5ca0b974e924cae:<path>` (same `git hash-object` output).
2. No other file is created or changed; no `MERGE` or `DELETE` path is touched.
3. One commit contains all copies.

## 3. Read-first list

- Plan contract: leaf `plan.md` (constants block, D1, D8) — at `/home/ivan/Work/infra/tamdoma/framework/issues/open/analytics-apply-port/reference-apply-port/plan.md` for context only; the derivation below is authoritative.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — script it, don't hand-edit.
- Buffalo clone (READ ONLY, never write): `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`.

## 4. Change list and needed interfaces

Constants: `BUFFALO=/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`, `R0=f772a0b07028ace3cb50eb28ce0682e71f7f77f3`, `R1=12d61837f6e77a9597b144a3f5ca0b974e924cae`, framework drift base `1533d719d7e2254d2cd61caca4cbff29057b46ae`.

Derive the list inside this worktree (the worktree IS the framework checkout used for drift):

```bash
git -C "$BUFFALO" diff --name-status "$R0".."$R1" | while IFS=$'\t' read -r st p; do
  [ "$st" = "D" ] && continue   # deletes belong to another unit
  drift=$(git log --oneline 1533d719d7..HEAD -- "$p" | wc -l)
  if [ "$drift" -eq 0 ] && [[ "$p" != .claude/workspaces/website/blueprints/* ]] \
     && [[ "$p" != ".claude/hooks/tests/context-loading-coverage.md" ]]; then
    echo "$p"
  fi
done
```

Expected count: **157 paths**. If the count differs, return a mismatch with the derived list — do not proceed on a stale number.

For each path: `mkdir -p "$(dirname "$p")"` then `git -C "$BUFFALO" show "$R1:$p" > "$p"`. This preserves blob bytes exactly (no CR/LF translation through the worktree for identical blobs; `git hash-object` is the arbiter).

Owns: all 157 derived COPY paths. Shared test resource: none. Must land first: nothing; other wave-1 units own disjoint paths.

## 5. Do-not, reasons and exceptions

- Do not edit file contents — copies are byte-exact; any needed adaptation is another unit's job. Exception: none; a file needing adaptation is a mismatch.
- Do not touch `MERGE` or `DELETE` paths (three website blueprints, `context-loading-coverage.md`, the other 11 merged files, the 9 deletions) — other units own them.
- Do not regenerate any fixture under `SK/scripts/fixtures/` — fixtures are copied, never regenerated (a regenerated fixture is a planted defect).
- Do not write into the Buffalo clone — it is read-only evidence.
- Do not run `git stash` — worktrees share one stash; set work aside as a WIP commit, and before returning `git reset --soft 01569d27e7c221be005f4dea80df7bfb3678646c` and commit once.
- Write no test and edit no test file; a planned check that fails is a mismatch with evidence.
- Return a mismatch instead of widening scope: a changed derivation count, a missing R1 blob, or a copy that cannot reach byte identity is a mismatch, not an improvisation.

## 6. Ordered steps

1. Derive the list per section 4; verify the count is 157.
2. Copy every path from its R1 blob; create parent dirs.
3. Verify: for every path compare `git hash-object "$p"` to `git -C "$BUFFALO" rev-parse "$R1:$p"`; report must show 157 identical, 0 differ.
4. `git add -A` the copied paths only; `git status` must show no stray files.
5. Commit once: `feat(analytics-apply): port reference copy paths from Buffalo R1` — include in the final trailer block these lines verbatim, one per modified test-matched path (copied `M` files that were not identical to their old blobs; run `git diff --cached --name-only HEAD | grep -E '\.test\.|/test(s)?/|/fixtures?/'` to enumerate them, then add `Test-Change: <path> copied byte-identical from Buffalo reference R1 12d61837f` for each — expected at minimum `.claude/hooks/tests/analytics-preflight-election.test.ts`, `.claude/skills/arch-create-analytics-config/test/click-selector.test.ts`, `.claude/skills/arch-create-analytics-config/test/declined-import.test.ts`, plus any modified `SK/scripts/fixtures/**` paths your diff lists).
6. Report per section 8.

Advisory size: ~157 files, all mechanical; under 30 turns. Beyond that, return a mismatch.

## 7. Commands

Targeted check (keep output through run-check):

```
akrogon run-check --name u1-byte-identity -- bash -c '<your derived loop comparing git hash-object to rev-parse, exiting nonzero on any mismatch>'
```

No other test command is named; run none.

## 8. Done-when, evidence and report

Done when the check above exits 0 with 157 compared paths, `git status` is clean after the commit, and the commit ID is returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
