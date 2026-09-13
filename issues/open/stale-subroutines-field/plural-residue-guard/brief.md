# Brief: plural-residue-guard

## What
Add a `plural_residue` finding kind to `.claude/hooks/scripts/scan-skill-shape.ts` beside `singular_residue` (`:461-487`) with two detectors (B): prose or fenced text containing `handoff.subroutines`, and a YAML frontmatter list entry `- key: subroutines` under `inputs` (the shipped defect shape, `test-audit-technical-seo/SKILL.md:65`), parsed from the frontmatter object rather than by line regex. Legitimate uses stay accepted: `context_loading.targets.subroutines` (`arch-create-wireframe/SKILL.md:43`), `routes:` entry lists, and the `subroutines/` folder name. The residue scan surface includes `_template` and `_shared` markdown (B): the directory filter at `:180` excludes them from shape rules, so the residue walk gets its own file list covering every `.md` under `.claude/skills/` while no other rule is applied to those directories. Status is blocking. Update `scan-skill-shape.test.ts` with fixtures: prose positive, frontmatter-input positive, `_template` positive, and negatives for `context_loading.targets.subroutines` and a `routes:` map. Outcome: reintroducing the dead field anywhere under `.claude/skills/`, including the template, fails `bun run skills:scan`.

## Why
The existing residue rule only matches the singular spelling and skips the template directory, so the scanner reported clean while forty files and the template itself carried the plural form. Without a guard the next copied template brings it back.

## Operator inputs
None.

## Done-criteria
1. A fixture skill containing `handoff.subroutines` in prose produces one `plural_residue` finding and a non-zero scanner exit.
2. A fixture skill declaring `- key: subroutines` under frontmatter `inputs.optional` produces one `plural_residue` finding (B).
3. A fixture `_template/SKILL.md` containing the field produces a finding; a fixture with `context_loading.targets.subroutines` and a `routes:` map produces none (B).
4. The shipped skill set produces zero `plural_residue` findings; `bun run skills:scan` exits 0.
5. `bun run hooks:typecheck` exits 0.
