# Brief U2: delete dead subroutines-keyed variants in dev-build-astro

Worktree: /home/ivan/.akrogon/worktrees/framework/dead-variant-conditions-u2
Leaf: dead-variant-conditions. Base commit for this worktree: 99071519e5.

## 1. Goal

Plan decision D1 for one skill: delete every `inputs.variants` entry in `.claude/skills/dev-build-astro/SKILL.md` whose `when` is keyed on `subroutines` (7 entries — they can never match since the validator rejects `subroutines` in handoff and inputs). The `variants:` key STAYS because the `when: {blueprint: [...]}` variant remains.

## 2. Numbered acceptance criteria

1. The 7 `subroutines`-keyed variant blocks are deleted: `prep/offer-reservation`, `phases/mockup-analysis`, `phases/content-extraction`, `targeted/apply-site-annotations`, the 5-target `analytics/*`+`phases/build-mockup` entry, `targeted/apply-change`, `phases/component-library-analysis`.
2. The one `when: {blueprint: ["local-business-website","national-brand-website","ecommerce-website"]}` variant is unchanged — its full `required:` list (`component_library_path`, `composition_maps_path`, `writer_content_path`, `analytics_config_path`, `schema_recommendations_path`, and whatever follows in the same block) stays byte-identical.
3. The `variants:` key remains (it is not empty — criterion 2).
4. `context_loading.targets.subroutines` (~line 194-209) and all prose mentions of `subroutines/` are unchanged.
5. No required key from a deleted variant is added anywhere; no edit outside the `inputs.variants` block.
6. The file shrinks by ~39 lines (stays under its 500-line shape limit — it was 499).

## 3. Read-first list

- `.claude/skills/dev-build-astro/SKILL.md` — `variants:` at line ~90; the kept `blueprint` variant starts at line ~128.
- Skill folder `ponytail.md` — minimal-diff rule.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/dev-build-astro/SKILL.md`.
- Change: delete the 7 named variant blocks only. Pure deletion; no interface.
- Chunks that must land first: none (wave 1). Shared test resource: none.
- Note: another open leaf (`redirect-rebuild-route`) also edits this file — keep the diff minimal, do not rewrap or reorder anything outside the deleted blocks.

## 5. Do-not, reasons and exceptions

- Do not touch the `blueprint`-keyed variant, `required`/`optional` lists, `one_of`, `context_loading`, `routes`, or prose — the leaf removes only dead branches. Exception: none.
- Do not copy a deleted variant's required keys (`offer_slug`, `mockup_path`, `component_map`, `annotations_path`, `project_path`, `component_library_path`) into `required`/`optional` or any subroutine — already declared by receivers or work-item fields (locked decision). Exception: none.
- Do not edit any test file. A planned test red because its expectation is wrong is a mismatch returned to A.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A.
- The worker never runs any `git stash` subcommand — every worktree shares one stash and a pop can lift a sibling's edit; to set work aside, commit it as WIP and before returning `git reset --soft <creation commit>` and make the unit's one returned commit.
- Restated: delete only the 7 `subroutines`-keyed variant blocks; anything else needs a revised brief or a mismatch return.

## 6. Ordered steps

1. Read the `inputs.variants` block; confirm it matches the brief (7 `subroutines`-keyed + 1 `blueprint`-keyed).
2. Delete the 7 `subroutines`-keyed blocks (each `- when:` item through the end of its `required:` list, stopping before the next `- when:` or next key).
3. Verify the `blueprint` variant is intact and `variants:` remains.
4. Run the commands in section 7; commit the change as one commit.

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `grep -A1 -E "^\s+- when:" .claude/skills/dev-build-astro/SKILL.md` — must show exactly one `when:` whose next line is `blueprint:`; no `subroutines:` or `target:` line.
- `grep -n "subroutines" .claude/skills/dev-build-astro/SKILL.md` — must still show `context_loading.targets.subroutines` and prose `subroutines/` references.
- `wc -l .claude/skills/dev-build-astro/SKILL.md` — record the count (expected ~460).

Keep output via `akrogon run-check --name u2-<label> -- <cmd>` for the first command and cite the `check u2-<label>: <exit> <path>` line.

## 8. Done-when, evidence and report

All acceptance criteria hold, the grep checks pass, and the file change is committed as one commit whose ID you return.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
