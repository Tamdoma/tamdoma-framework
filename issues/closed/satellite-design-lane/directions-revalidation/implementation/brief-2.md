# Brief 2 (U3): planner doc contract for invalid directions

Worktree: /home/ivan/.akrogon/worktrees/framework/directions-revalidation-u3

## 1. Goal

Plan decision D5: teach the network-plan worker contract the repair inputs design-prep will emit for an invalid existing directions file.

## 2. Acceptance criteria

1. `subroutines/units/network-plan.md` frontmatter gains `inputs.optional` with one key: `directions_violations`, `type: array`, `items_type: string`, description "Violation list from the directions validator when the existing file failed it; absent when the file was missing." (precedent for optional + items_type: `.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md`).
2. Its body gains a short repair-mode section after the existing rules: when `directions_violations` is present, the file at `directions_path` already exists and held steering — read it, keep every direction and per-kind idea the violations do not name, rewrite only the violating entries, then run the same gate command until exit 0. State that `directions_path` names the old file and the write target.
3. `SKILL.md` subroutine table row `units/network-plan` use-when text changes from "(directions absent)" to "(directions absent or invalid)" — same sentence, minimal edit.
4. No other file changes; no tests exist for doc prose — no commands beyond a frontmatter sanity read.

## 3. Read-first

- `.claude/skills/design-satellite-homepage/subroutines/units/network-plan.md` (the file itself).
- `.claude/skills/design-satellite-homepage/SKILL.md` lines 44–60 (phase lane + subroutine table).
- `.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md` frontmatter — `optional:`/`items_type` precedent.
- implement-issue skill folder `ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/skills/design-satellite-homepage/subroutines/units/network-plan.md`, `.claude/skills/design-satellite-homepage/SKILL.md`. One commit.

The emitted handoff will carry `inputs.directions_violations: string[]` (bare violation sentences, e.g. `site site-2 missing an idea for sitemap page kind about`) and the network-plan spec `violations` field; the doc must use those exact names.

## 5. Do-not

- Do not document inputs other than `directions_violations`; the old file arrives through the existing `directions_path` input.
- Do not touch `design-prep.ts` or any script — owned by another unit.
- Return a mismatch with evidence rather than changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. Edit `network-plan.md` frontmatter + body (~AC1–2).
2. Edit the `SKILL.md` use-when cell (~AC3).
3. Re-read both diffs for consistent names (~AC4).

Advisory size: 2 files, under 8 turns.

## 7. Commands

None — prose-only unit; verify by re-reading the diff.

## 8. Done-when, evidence and report

Commit on the detached HEAD, message `docs(design-satellite-homepage): network-plan repair inputs for invalid directions`. Return commit id + report lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
