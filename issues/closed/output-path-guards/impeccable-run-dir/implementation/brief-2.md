# Brief 2: skill contract docs + canonical handoff example

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/impeccable-run-dir

## 1. Goal

Update the `test-audit-design-impeccable` contract to the run-directory convention (plan D4, D5, D6; brief done-criterion 1).

## 2. Acceptance criteria

1. `SKILL.md` frontmatter: `inputs.run_root` removed; `inputs.required` keeps only `phase_handoff_path`.
2. `SKILL.md` Startup Contract: resolves `handoff.inputs.phase_handoff_path`, optional `previous_phase_handoff_path`, `handoff.outputs.deliverable_dir`, `handoff.outputs.log_path`, and top-level `handoff.phase`; HALT `MISSING_INPUT: <key>` for absent required values (a null/absent `phase` halts `MISSING_INPUT: phase`); then runs `bun .claude/skills/test-audit-design-impeccable/scripts/allocate-run-dir.ts <deliverable_dir> <phase>` to mint the run directory before writing audit artifacts.
3. `SKILL.md` Required Inputs table drops `run_root`. Output table paths become `<run_dir>/impeccable-audit.json` and `<run_dir>/impeccable-audit.md` with the convention stated: `<deliverable_dir>/<phase>-<YYYY-MM-DD>-<attempt>/`.
4. `SKILL.md` states: the execution log carries a `Run directory: <path>` line; the DONE footer prints the run directory; a blocked artifact write ends `VALIDATION_BLOCKED: anti-ai-design-smell: <reason>` and is never `VALIDATION_OK` with JSON embedded in the log. Add `HALT: VALIDATION_BLOCKED: anti-ai-design-smell: <reason>` to HALT Conditions.
5. `kit/quickref.md`: output root line becomes `outputs.deliverable_dir` plus the run-directory rule; `run_root` absent.
6. New `kit/handoff.example.json`: `$schema: handoff-v1`, `mode: blueprint`, `skill: test-audit-design-impeccable`, top-level `phase` (e.g. `mockups-impeccable-audit`), `inputs.phase_handoff_path`, `outputs.deliverable_dir` = `/.spec/workspaces/<workspace>/deliverables/testing/test-audit-design-impeccable/`, `outputs.log_path` under the testing logs lane, `verified_inputs`, `user_confirmation`. No `run_root`.
7. `grep -rn "run_root" .claude/skills/test-audit-design-impeccable/` returns nothing.
8. `bun run hooks:parity && bun run contracts:verify` passes.

## 3. Read-first list

- `.claude/skills/test-audit-design-impeccable/SKILL.md` — file being edited.
- `.claude/skills/test-audit-design-impeccable/kit/quickref.md`
- `.claude/workflow/orchestrator/handoff-schema.md` lines 15–70 — canonical handoff shape for the example.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

- Edit `SKILL.md` (frontmatter inputs, Startup Contract, Required Inputs, Process step 1/6/7/11/12 wording, Output table, HALT Conditions, Validation Checklist where it names `run_root`).
- Edit `kit/quickref.md` (Runtime Contract output root line).
- New `kit/handoff.example.json`.
- Helper scripts (brief 1) are invoked as `bun .claude/skills/test-audit-design-impeccable/scripts/allocate-run-dir.ts <deliverable_dir> <phase>` and `resolve-run-dir.ts <run_dir>`; do not create them here.

## 5. Do-not

- Do not create or edit `scripts/` or `test/` — brief 1 owns them.
- Do not edit hook tests, blueprints, or other skills — briefs 3–4 own theirs; blueprints are out of scope.
- Do not change audit rules, waivers, sanctions, or halt emitter name `anti-ai-design-smell` — design exclusion.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B.

## 6. Ordered steps

1. Edit `SKILL.md` per criteria 1–4.
2. Edit `kit/quickref.md` per criterion 5.
3. Write `kit/handoff.example.json` per criterion 6.
4. Run the grep and commands in section 7.

Advisory size: 3 files, under 15 turns.

## 7. Commands

```
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/impeccable-run-dir
grep -rn "run_root" .claude/skills/test-audit-design-impeccable/
AKROGON_BASE=819b4bc6f29fd3080161a20baa854c0e7fc02811 bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All criteria green with pasted command output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
