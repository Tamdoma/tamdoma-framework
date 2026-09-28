# Brief 1: batch-slot generator, slots, template, scaffolds

## 1. Goal

Plan D6, D8, and the slot/template part of D7: regeneration keeps the pins and new skills start at the W1-A default.

## 2. Numbered acceptance criteria

1. `make-batch-slots.sh` writes `model: claude-opus-5-5` and `effort: medium` into every generated slot.
2. All 5 `.claude/skills/meta-batch-slot-N/SKILL.md` contain those pins and are byte-identical to fresh script output (a rerun changes nothing).
3. `.claude/skills/_template/SKILL.md` has `model: claude-opus-5-5`, keeps `effort: medium`, keeps the trailing `#` comments.
4. The 3 `meta-create-skill` scaffolds emit `claude-opus-5-5` / `medium`.
5. Changed-test command below passes.

## 3. Read-first list

- `.claude/skills/_shared/scripts/make-batch-slots.sh` (heredoc, lines 12-28)
- `.claude/skills/_shared/constants/batch-slot-pool.json`
- `.claude/skills/meta-batch-slot-1/SKILL.md` (frontmatter shape to preserve)
- `.claude/skills/arch-template-build-batch/SKILL.md` lines 1-15 (pin placement pattern: `model`/`effort` after `background: true`, before `allowed-tools`)
- `.claude/skills/_template/SKILL.md` lines 20-30
- `.claude/skills/meta-create-skill/kit/skill-template.md` lines 1-12
- `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md` lines 1-12
- `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md` lines 120-135
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `make-batch-slots.sh`: insert `model: claude-opus-5-5` and `effort: medium` lines in the heredoc after `background: true`. Nothing else in the script changes.
- Run `bash .claude/skills/_shared/scripts/make-batch-slots.sh` from the worktree root. Expect `git diff --stat` on the 5 slots to show only the 2 added lines each.
- `_template/SKILL.md` line 25: `model: claude-opus-4-8` becomes `model: claude-opus-5-5`; keep spacing and the `# pinned default model` comment. Effort line untouched.
- `kit/skill-template.md` lines 7-8 and `kit/partitioned-skill-template.md` lines 7-8: `claude-opus-4-8`/`low` becomes `claude-opus-5-5`/`medium`.
- `whole-skill-default.md` lines 128-129: `claude-opus-4-8`/`medium` becomes `claude-opus-5-5`/`medium`.
- No new interfaces. No test file in this brief; criterion 5 uses the changed-test command.

## 5. Do-not, reasons and exceptions

- Do not hand-edit any `meta-batch-slot-N/SKILL.md`. They are generated; brief criterion 5 of the leaf requires script output to equal the committed files. Exception: none.
- Do not touch live skill pins, retired notices, `contracts-verify.ts`, or test files. Later briefs own them. Exception: none.
- Do not change slot body content or frontmatter key order beyond inserting the 2 pin lines. Exception: none.
- Do not change scope or any interface. Return a mismatch with evidence to the plan author instead. Exception: a revised brief from B authorizing that change.
- Reasons restated: slots stay regenerable, later briefs keep clean ownership, scope stays locked unless B revises the brief.

## 6. Ordered steps

1. Edit `make-batch-slots.sh` (criterion 1).
2. Run the script; check `git diff` on the 5 slots shows only the 2 added lines (criterion 2).
3. Rerun the script; check `git diff` is unchanged (idempotent, criterion 2).
4. Edit `_template/SKILL.md` (criterion 3).
5. Edit the 3 scaffold files (criterion 4).
6. Grep all 5 slots for `^model: claude-opus-5-5` and `^effort: medium`.
7. Run the section 7 command (criterion 5).

Advisory size: about 10 files and under 16 turns.

## 7. Commands

Run from the worktree root, this command only:

`AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c bash -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`

## 8. Done-when, evidence and report

Done when criteria 1-5 hold. Paste the slot diff stat, the pin greps, and the section 7 output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
