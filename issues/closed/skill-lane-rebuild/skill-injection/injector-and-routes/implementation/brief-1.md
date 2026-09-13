# Brief 1: routes frontmatter + docs

## 1. Goal

Author `routes:` on every skill with a `subroutines/` folder and document the field. Plan D6, D10. Criterion 2 of `brief.md`.

## 2. Acceptance criteria

1. Every `.claude/skills/<name>/` with a `subroutines/` dir has a `routes:` map in SKILL.md frontmatter: route name → ordered list of `<partition>/<name>` entries (the subroutine path relative to `subroutines/`, no extension — match whatever convention `context_loading.targets` uses; verify against `dev-build-astro`).
2. `default` present on every such skill: the `whole-skill-*` subroutine where one exists, else the set the SKILL.md local-planning/omitted-target text tells workers to read.
3. Named routes cover every distinct `subroutines:` list found for that skill in `.claude/workspaces/*/blueprints/*.md` phase records and `.claude/extensions/*/extension.yaml`. Names describe the work (e.g. `component-build`); when one skill serves two phases with the same scope but different lists, use a discriminating name — do not derive names mechanically from scope.
4. `routes:` added to `.claude/schemas/skill.schema.yaml` as an optional map field.
5. `skill-shape-contract.md` documents `routes:`: map of route name → ordered subroutine list, `default` required when `subroutines/` exists, blueprint phases reference routes by name.
6. `_template/SKILL.md` frontmatter comments document `routes:`.

## 3. Read-first

`../plan.md` D6/D10; `.claude/skills/dev-build-astro/SKILL.md` (context_loading + subroutine naming convention); `.claude/skills/_template/SKILL.md`; `.claude/schemas/skill.schema.yaml`; `.claude/workflow/skill-shape-contract.md`; `.claude/workspaces/*/blueprints/*.md`; `ponytail.md`.

## 4. Change list

- ~43 SKILL.md frontmatter edits (enumerate with `ls -d .claude/skills/*/subroutines`).
- `skill.schema.yaml`, `skill-shape-contract.md`, `_template/SKILL.md`.

## 5. Do-not

- Do not add `context_loading` tables to flat-`libraries.required` skills — skill-frontmatter-sweep owns that.
- Do not add `!` lines — brief-3 owns them.
- Do not edit blueprint files — blueprint-phase-split owns `route:` keys.
- Route entries must reference existing files under the skill's own `subroutines/`; never `_shared` paths.
- Mismatch → return evidence to B. Restating: these exclusions exist because sibling leaves own those surfaces; the exception is a revised brief from B.

## 6. Ordered steps

1. `ls -d .claude/skills/*/subroutines | xargs -n1 dirname | xargs -n1 basename` → skill list. Extract each blueprint phase's `subroutines:` list grouped by skill (grep/parse the phase frontmatter in `.claude/workspaces/*/blueprints/*.md` and extension yamls).
2. For each skill: write `routes:` — `default` per criterion 2, named routes per criterion 3. (criteria 1–3)
3. Schema + contract + template docs. (criteria 4–6)
4. Run test_changed; fix any frontmatter validation failures.

Advisory: ~46 files, under 60 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=d9116efc8f2dc75cb71a3548e7c003942f24685f`.

## 8. Done-when

All six criteria hold; test_changed output pasted; every `routes:` entry verified to name an existing file (spot-script it: parse each `routes:` map and `test -f` each entry).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
