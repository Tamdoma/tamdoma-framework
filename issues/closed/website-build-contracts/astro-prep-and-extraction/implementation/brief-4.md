# Brief 4: brand assets + batch-assignments lane

## 1. Goal

Add brand-asset copying to `phases/media-asset-integration.md` and move `prep/compute-batch-assignments.md`'s output to the named `unit-specs` lane. Plan D5, D6. Leaf criteria 3 (copy half) and 4.

## 2. Acceptance criteria

1. `media-asset-integration.md` gains a brand-asset step: copy logo, favicon, and og image from `/.spec/shared/business/brand/assets/` into `public/images/brand/`; when the design-system deliverable (`design_system_path`) records an explicit logo path, that path wins. Missing brand-assets directory is a WARN-skip, not a HALT. The step sits in the single-writer finalize flow and appears in the validation checklist.
2. `compute-batch-assignments.md` Step 4 writes `_batch-assignments.yaml` to `/.spec/workspaces/[workspace]/context/development/[project]/unit-specs/_batch-assignments.yaml` — matching the `unit-specs/_batch-assignments.yaml` pattern in `validate-spec-path.ts` — and frontmatter `outputs.batch_assignments_path` names that lane. The `[output_path]/_batch-assignments.yaml` default is removed.
3. `bun run skills:scan` passes.

## 3. Read-first

- `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md` — where the step lands (alongside provisioning Steps 1A/1B)
- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md` — Step 4 and frontmatter
- `.claude/hooks/validation/validate-spec-path.ts` — the `unit-specs/_batch-assignments.yaml` lane (workspace and root forms)
- `.claude/skills/_shared/scripts/make-batch-handoffs.sh` — takes the path as an argument; no consumer edit needed
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- EDIT `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md`: new "Brand Asset Copy" step (place after Step 1B provisioning, before manifest validation); inputs table gains `design_system_path` note for the logo-path override; validation checklist gains the brand-assets item.
- EDIT `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md`: Step 4 output path; frontmatter `outputs.batch_assignments_path` description names the `unit-specs` lane; validation checklist updated.

## 5. Do-not

- Do not edit `validate-spec-path.ts` — the lane already exists; the doc moves to it.
- Do not edit `make-batch-handoffs.sh` or `dev-assemble-batch` — sibling leaf owns batch-skill wiring.
- Do not copy brand assets anywhere but `public/images/brand/`; do not add a `public/brand/` alternate.
- Do not touch `content-extraction.md`, `compute-content-batch-assignments.md`, the script, SKILL.md, or blueprints — other units own them.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B.

## 6. Ordered steps

1. Read both target docs and the validate-spec-path lane patterns.
2. Edit `media-asset-integration.md` (criterion 1).
3. Edit `compute-batch-assignments.md` (criterion 2).
4. Run `bun run skills:scan` and the changed-test command.

Advisory size: 2 files, under 15 turns.

## 7. Commands

`: "AKROGON_BASE=5ca6ba2030a1ad5a040424f2134ee8c6ee3fd2f5" && bun run hooks:parity && bun run contracts:verify` plus `bun run skills:scan`.

## 8. Done-when, evidence and report

All criteria verified; `skills:scan` and changed-test output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
