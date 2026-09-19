# Brief 4: visual-validation subroutine run-directory wording

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/impeccable-run-dir

## 1. Goal

Update the two visual-validation subroutines to the run-directory convention and resolve-from-record rule (plan D9; brief done-criterion 4's doc half).

## 2. Acceptance criteria

1. `.claude/skills/design-create-mockup/subroutines/validation/visual-validation.md` step 8 states: the adjacent `test-audit-design-impeccable` phase writes `impeccable-audit.json` and `impeccable-audit.md` into a run directory `<deliverable_dir>/<phase>-<YYYY-MM-DD>-<attempt>/` under `/.spec/workspaces/<ws>/deliverables/testing/test-audit-design-impeccable/`; the gate log records the run directory; a consumer resolves the run directory the gate recorded and requires both artifacts there, halting `MISSING_INPUT` otherwise — never scanning for the newest matching directory.
2. `.claude/skills/design-create-components/subroutines/validation/visual-validation.md` step 6 gets the same statement adapted to its wording.
3. Each file's validation checklist line for the audit artifacts reflects resolve-from-record + `MISSING_INPUT` halt.
4. `bun run hooks:parity && bun run contracts:verify` passes.

## 3. Read-first list

- `.claude/skills/design-create-mockup/subroutines/validation/visual-validation.md` — step 8 and checklist.
- `.claude/skills/design-create-components/subroutines/validation/visual-validation.md` — step 6 and checklist.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

- Edit the two files only. Keep the existing "do not invoke another skill" and waivers sentences intact; replace the "preserves the audit artifacts next to the visual-validation report" claim with the run-directory convention.

## 5. Do-not

- Do not edit `test-audit-design-impeccable` files, hooks, or blueprints — other briefs own them; blueprints are out of scope.
- Do not add new gates or steps beyond the stated wording change.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B.

## 6. Ordered steps

1. Edit mockup `visual-validation.md` (criterion 1, 3).
2. Edit components `visual-validation.md` (criterion 2, 3).
3. Run the commands in section 7.

Advisory size: 2 files, under 10 turns.

## 7. Commands

```
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/impeccable-run-dir
AKROGON_BASE=819b4bc6f29fd3080161a20baa854c0e7fc02811 bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All criteria green with pasted command output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
