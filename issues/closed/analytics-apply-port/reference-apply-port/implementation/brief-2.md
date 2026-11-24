# Brief 2: U2 — deletions (plan D1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/reference-apply-port-u2`, created detached at commit `01569d27e7c221be005f4dea80df7bfb3678646c`.

## 1. Goal

Delete the nine paths the R1 range deletes. Plan decision D1; brief criterion 1 (absence half).

## 2. Acceptance criteria

1. All nine paths below are absent from the worktree and removed in one commit.
2. No other file is changed.

Paths (all status `D` in `git -C "$BUFFALO" diff --name-status $R0..$R1`):

```
.claude/skills/_shared/subroutines/connectors/ga4-admin-api.md
.claude/skills/_shared/subroutines/connectors/gtm-api.md
.claude/skills/arch-create-analytics-config/kit/gtm-templates/ga4-config-tag.json
.claude/skills/arch-create-analytics-config/kit/gtm-templates/ga4-event-tag.json
.claude/skills/arch-create-analytics-config/kit/templates/gtm-desired-state.json.j2
.claude/skills/arch-create-analytics-config/kit/templates/outputs.json.j2
.claude/skills/arch-create-analytics-config/subroutines/api/resolve-target.md
.claude/skills/arch-create-analytics-config/subroutines/api/workspace-resolver.md
.claude/skills/arch-create-analytics-config/subroutines/apply/execute-api-sequence.md
```

## 3. Read-first list

- Leaf `plan.md` constants and D1 (context only): `/home/ivan/Work/infra/tamdoma/framework/issues/open/analytics-apply-port/reference-apply-port/plan.md`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: the nine paths above, in this worktree. Shared test resource: none. Must land first: nothing; disjoint from the other wave-1 units.

`git rm` each path. If a path does not exist at HEAD, return a mismatch naming it — do not substitute.

## 5. Do-not, reasons and exceptions

- Do not delete anything else: the diff's `D` set is exactly these nine; more or fewer is a mismatch.
- Do not "fix" references to the deleted files — prose/code cleanup is already inside the copied and merged files owned by other units; this unit removes files only.
- Do not run `git stash` — worktrees share one stash; set work aside as a WIP commit, and before returning `git reset --soft 01569d27e7c221be005f4dea80df7bfb3678646c` and commit once.
- Write no test and edit no test file.
- Return a mismatch for: a path missing at HEAD, or a path in the list that turns out not deleted by R1 (verify each against `git -C "$BUFFALO" diff --name-status f772a0b07028ace3cb50eb28ce0682e71f7f77f3..12d61837f6e77a9597b144a3f5ca0b974e924cae` — Buffalo clone at `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`, read only).

## 6. Ordered steps

1. Verify the nine paths are exactly the `D` rows of the R1 diff.
2. `git rm` all nine; confirm none leaves an empty tracked dir behind.
3. Commit once: `feat(analytics-apply): delete files the reference R1 removes`.
4. Report per section 8.

Advisory size: 9 files, under 10 turns.

## 7. Commands

Targeted check (keep output through run-check):

```
akrogon run-check --name u2-absent -- bash -c 'for p in <nine paths>; do test ! -e "$p" || { echo "PRESENT $p"; exit 1; }; done; echo "9 absent"'
```

## 8. Done-when, evidence and report

Done when all nine paths are absent, the check exits 0, and the commit ID is returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
