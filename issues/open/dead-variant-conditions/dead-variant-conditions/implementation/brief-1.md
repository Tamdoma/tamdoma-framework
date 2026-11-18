# Brief U1: delete dead subroutines-keyed variants in write-content and design-create-design-system

Worktree: /home/ivan/.akrogon/worktrees/framework/dead-variant-conditions-u1
Leaf: dead-variant-conditions. Base commit for this worktree: 99071519e5.

## 1. Goal

Plan decisions D1 and D2 for two skills: delete every `inputs.variants` entry whose `when` is keyed on `subroutines` (these can never match — the handoff validator rejects `subroutines` in both handoff and inputs), and remove the `variants:` key left empty by the deletions.

## 2. Numbered acceptance criteria

1. `.claude/skills/write-content/SKILL.md` contains no `- when:` block whose condition key is `subroutines` (6 removed: `units/service-page`, `units/location-page`, `units/core-homepage`, `units/core-about`, `units/core-contact`, `units/legal-page`).
2. `.claude/skills/design-create-design-system/SKILL.md` contains no `- when:` block whose condition key is `subroutines` (1 removed: `targeted/apply-change`).
3. Neither file has a `variants:` key under `inputs:` after the deletions (it would be empty).
4. `context_loading.targets.subroutines` maps in `write-content` (lines ~148-155) and `design-create-design-system` (~31-38) are unchanged — they are not variants.
5. No required key from a deleted variant is added anywhere: no edit outside the two `inputs.variants` blocks.
6. The `one_of:` block in `design-create-design-system` (`mode: any_of`, keys `brief_path`/`discovery_answers`) is unchanged.

## 3. Read-first list

- `.claude/skills/write-content/SKILL.md` — `inputs:` at top of front matter, `variants:` at line ~63.
- `.claude/skills/design-create-design-system/SKILL.md` — `variants:` at line ~95.
- Skill folder `ponytail.md` (in this skill's directory) — minimal-diff rule.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/write-content/SKILL.md`, `.claude/skills/design-create-design-system/SKILL.md`.
- Change: delete the named variant blocks and the `variants:` key line each leaves empty. Pure deletion; no interface.
- Chunks that must land first: none (wave 1). Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not touch any other variant, `required`/`optional` list, `one_of`, `context_loading`, `routes`, or prose — the leaf removes only dead variant branches; extra edits fail the binding diff. Exception: none.
- Do not copy a deleted variant's required keys (e.g. `unit_spec_path`, `manifest_path`, `unit_id`, `design_system_path`) into the skill's `required`/`optional` or any subroutine — they are already declared by receiving subroutines or are work-item fields (locked decision). Exception: none.
- Do not edit any test file. A planned test red because its expectation is wrong is a mismatch returned to A, never fixed in the worktree.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- The worker never runs any `git stash` subcommand — every worktree shares one stash and a pop can lift a sibling's edit; to set work aside, commit it as WIP and before returning `git reset --soft <creation commit>` and make the unit's one returned commit.
- Restated: change only the two `inputs.variants` blocks per the acceptance criteria; anything else needs a revised brief or a mismatch return.

## 6. Ordered steps

1. Read both files' front matter; confirm the variant list matches the brief (6 + 1 `subroutines`-keyed entries).
2. Delete each `subroutines`-keyed variant block (the `- when:` item through the end of its `required:` list, stopping before the next `- when:` or the next same-or-shallower-indent key).
3. Remove the now-empty `variants:` key line in each file.
4. Run the commands in section 7; commit both file changes as one commit.

Advisory size: 2 files, under 10 turns.

## 7. Commands

- `grep -A1 -E "^\s+- when:" .claude/skills/write-content/SKILL.md .claude/skills/design-create-design-system/SKILL.md` — must print no `subroutines:` line (expected: no output at all, since no `- when:` remains in these files).
- `grep -n "variants:" .claude/skills/write-content/SKILL.md .claude/skills/design-create-design-system/SKILL.md` — must print nothing.
- `grep -n "subroutines" .claude/skills/write-content/SKILL.md .claude/skills/design-create-design-system/SKILL.md` — must still show the `context_loading.targets.subroutines` maps.

Keep output via `akrogon run-check --name u1-<label> -- <cmd>` for the first command and cite the `check u1-<label>: <exit> <path>` line.

## 8. Done-when, evidence and report

All acceptance criteria hold, the grep checks above pass, and both file changes are committed as one commit whose ID you return.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
